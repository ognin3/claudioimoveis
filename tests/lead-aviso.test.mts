import assert from "node:assert/strict";
import test from "node:test";
import { enviarAvisoLead, montarCorpoAvisoLead } from "../src/lib/lead-aviso.ts";

const URL_WEBHOOK = "https://webhook.exemplo.invalid/lead-secreto";
const DADOS = {
  nome: "Pessoa de Teste",
  whatsapp: "5521900000000",
  imovel: "Residencial Teste",
  pagina: "https://claudioimoveis.com/imovel/residencial-teste",
  linkWhatsapp: "https://api.whatsapp.com/send?phone=5521900000000",
};
const SEM_IMOVEL = {
  nome: DADOS.nome,
  whatsapp: DADOS.whatsapp,
  pagina: DADOS.pagina,
  linkWhatsapp: DADOS.linkWhatsapp,
};

function configurarUrl(
  t: { after: (fn: () => void) => void },
  valor?: string,
) {
  const anterior = process.env.LEAD_AVISO_WEBHOOK_URL;
  if (valor === undefined) delete process.env.LEAD_AVISO_WEBHOOK_URL;
  else process.env.LEAD_AVISO_WEBHOOK_URL = valor;
  t.after(() => {
    if (anterior === undefined) delete process.env.LEAD_AVISO_WEBHOOK_URL;
    else process.env.LEAD_AVISO_WEBHOOK_URL = anterior;
  });
}

function semDadosSensiveis(erro: unknown, extras: string[] = []) {
  assert.ok(erro instanceof Error);
  for (const texto of [
    DADOS.nome,
    DADOS.whatsapp,
    DADOS.imovel,
    DADOS.pagina,
    DADOS.linkWhatsapp,
    URL_WEBHOOK,
    "webhook.exemplo.invalid",
    ...extras,
  ]) {
    assert.ok(!erro.message.includes(texto), `mensagem vazou: ${texto}`);
  }
}

test("sem LEAD_AVISO_WEBHOOK_URL não chama o webhook e não falha", async (t) => {
  configurarUrl(t);
  let chamadas = 0;
  t.mock.method(globalThis, "fetch", async () => {
    chamadas++;
    return new Response(null, { status: 204 });
  });

  await enviarAvisoLead(DADOS);
  assert.equal(chamadas, 0);
});

test("URL inválida não chama o webhook e não mostra o valor no erro", async (t) => {
  const valor = "isto-nao-e-uma-url";
  configurarUrl(t, valor);
  let chamadas = 0;
  t.mock.method(globalThis, "fetch", async () => {
    chamadas++;
    return new Response(null, { status: 204 });
  });

  await assert.rejects(enviarAvisoLead(DADOS), (erro: unknown) => {
    assert.equal(chamadas, 0);
    assert.ok(erro instanceof Error);
    assert.ok(!erro.message.includes(valor));
    semDadosSensiveis(erro);
    return true;
  });
});

test("URL http não chama o webhook e não mostra o endereço no erro", async (t) => {
  const valor = "http://webhook.exemplo.invalid/lead-secreto";
  configurarUrl(t, valor);
  let chamadas = 0;
  t.mock.method(globalThis, "fetch", async () => {
    chamadas++;
    return new Response(null, { status: 204 });
  });

  await assert.rejects(enviarAvisoLead(DADOS), (erro: unknown) => {
    assert.equal(chamadas, 0);
    assert.ok(erro instanceof Error);
    assert.ok(!erro.message.includes(valor));
    assert.ok(!erro.message.includes("webhook.exemplo.invalid"));
    semDadosSensiveis(erro);
    return true;
  });
});

test("envio normal usa POST, JSON e corpo exato com imóvel", async (t) => {
  configurarUrl(t, URL_WEBHOOK);
  let recebida: { url: string; init?: RequestInit } | undefined;
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request, init?: RequestInit) => {
    recebida = { url: String(input), init };
    return new Response(null, { status: 204 });
  });

  await enviarAvisoLead(DADOS);
  assert.ok(recebida);
  assert.equal(recebida.url, URL_WEBHOOK);
  assert.equal(recebida.init?.method, "POST");
  assert.equal(new Headers(recebida.init?.headers).get("content-type"), "application/json");
  assert.equal(recebida.init?.redirect, "error");
  assert.equal(recebida.init?.cache, "no-store");
  assert.ok(recebida.init?.signal instanceof AbortSignal);

  const corpo = JSON.parse(String(recebida.init?.body));
  assert.deepEqual(corpo, {
    nome: DADOS.nome,
    whatsapp: "5521900000000",
    imovel: DADOS.imovel,
    pagina: DADOS.pagina,
    linkWhatsapp: DADOS.linkWhatsapp,
  });
  assert.deepEqual(Object.keys(corpo), [
    "nome",
    "whatsapp",
    "imovel",
    "pagina",
    "linkWhatsapp",
  ]);
});

test("envio normal omite imóvel quando não houver", async (t) => {
  configurarUrl(t, URL_WEBHOOK);
  let corpoRecebido: Record<string, unknown> | undefined;
  t.mock.method(globalThis, "fetch", async (_input: string | URL | Request, init?: RequestInit) => {
    corpoRecebido = JSON.parse(String(init?.body));
    return new Response(null, { status: 204 });
  });

  await enviarAvisoLead(SEM_IMOVEL);
  assert.deepEqual(corpoRecebido, {
    nome: DADOS.nome,
    whatsapp: "5521900000000",
    pagina: DADOS.pagina,
    linkWhatsapp: DADOS.linkWhatsapp,
  });
  assert.equal(Object.hasOwn(corpoRecebido ?? {}, "imovel"), false);
  assert.deepEqual(Object.keys(corpoRecebido ?? {}), [
    "nome",
    "whatsapp",
    "pagina",
    "linkWhatsapp",
  ]);
});

test("o corpo ignora dados extras que não fazem parte do aviso", () => {
  const corpo = montarCorpoAvisoLead({
    ...DADOS,
    email: "contato@exemplo.invalid",
    ip: "192.0.2.10",
    fbp: "fb.1.123.456",
    eventId: "id-do-lead",
  } as Parameters<typeof montarCorpoAvisoLead>[0]);

  assert.deepEqual(corpo, {
    nome: DADOS.nome,
    whatsapp: "5521900000000",
    imovel: DADOS.imovel,
    pagina: DADOS.pagina,
    linkWhatsapp: DADOS.linkWhatsapp,
  });
});

test("resposta 500 rejeita sem vazar dados do lead nem o endereço", async (t) => {
  configurarUrl(t, URL_WEBHOOK);
  t.mock.method(globalThis, "fetch", async () => new Response("erro", { status: 500 }));

  await assert.rejects(enviarAvisoLead(DADOS), (erro: unknown) => {
    assert.ok(erro instanceof Error);
    assert.match(erro.message, /500/);
    semDadosSensiveis(erro);
    return true;
  });
});

test("tempo esgotado rejeita sem vazar dados do lead nem o endereço", async (t) => {
  configurarUrl(t, URL_WEBHOOK);
  let tempoLimite = 0;
  t.mock.method(AbortSignal, "timeout", (ms: number) => {
    tempoLimite = ms;
    return AbortSignal.abort(new DOMException("The operation was aborted due to timeout", "TimeoutError"));
  });
  t.mock.method(globalThis, "fetch", async (_input: string | URL | Request, init?: RequestInit) => {
    assert.equal(init?.signal?.aborted, true);
    throw init?.signal?.reason ?? new Error("tempo esgotado");
  });

  await assert.rejects(enviarAvisoLead(DADOS), (erro: unknown) => {
    semDadosSensiveis(erro);
    return true;
  });
  assert.equal(tempoLimite, 5_000);
});
