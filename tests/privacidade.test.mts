import assert from "node:assert/strict";
import test from "node:test";
import { validarLead, enderecoCliente } from "../src/lib/lead-validacao.ts";
import {
  createLeadReceipt,
  verifyLeadReceipt,
  LEAD_RECEIPT_MAX_AGE,
} from "../src/lib/lead-receipt.ts";
import {
  limparPagina,
  paginaSeguraParaPixel,
  limparAtribuicao,
} from "../src/lib/meta/attribution.ts";
import { destinoMapa } from "../src/lib/mapas.ts";
import { documentoWebhook, limitarFluxo } from "../src/lib/sanity/webhook.ts";

function contato() {
  const form = new FormData();
  form.set("nome", "Contato de teste");
  form.set("whatsapp", "(00) 00000-0000");
  form.set("consentimento", "on");
  form.set("iniciadoEm", String(Date.now()));
  return form;
}

test("contato exige consentimento e não presume marketing", () => {
  const form = contato();
  const resultado = validarLead(form);
  assert.ok(resultado.success);
  assert.equal(resultado.data.marketing, "denied");
  assert.equal(resultado.data.whatsapp, "5500000000000");
  form.set("marketing", "granted-v1");
  form.delete("consentimento");
  assert.equal(validarLead(form).success, false);
});

test("validação de texto e tamanho também ocorre no servidor", () => {
  for (const [chave, valor] of [
    ["nome", "Nome\nSobrenome"],
    ["nome", "A".repeat(81)],
    ["email", "a".repeat(255)],
    ["empresa", "preenchido"],
    ["whatsapp", "0".repeat(33)],
    ["pagina", "a".repeat(501)],
  ]) {
    const form = contato();
    form.set(chave, valor);
    assert.equal(validarLead(form).success, false, chave);
  }
});

test("endereço segue o provedor e normaliza IPv6", () => {
  const h = new Headers({
    "x-vercel-forwarded-for": "192.0.2.1",
    "x-forwarded-for": "192.0.2.2, 2001:0db8::1",
  });
  assert.equal(enderecoCliente(h, true), "192.0.2.1");
  assert.equal(enderecoCliente(h, false), "2001:db8::1");
  assert.equal(enderecoCliente(new Headers(), false), "local");
});

test("recibo tem validade curta e só confirma o imóvel", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1000000000000 });
  const imovel = { nome: "Residencial Teste", bairro: "Centro" };
  const recibo = createLeadReceipt(imovel);
  assert.deepEqual(verifyLeadReceipt(recibo)?.imovel, imovel);
  assert.equal(verifyLeadReceipt(undefined), null);
  t.mock.timers.tick(1000 * LEAD_RECEIPT_MAX_AGE);
  assert.equal(verifyLeadReceipt(recibo), null);
});

test("termos livres de busca não entram na origem do contato ou nos eventos do Pixel", () => {
  const base = "https://site.example";
  const url = base + "/imoveis?q=centro";
  assert.equal(limparPagina(url, base), base + "/imoveis");
  assert.equal(paginaSeguraParaPixel(url, base), false);
  assert.equal(paginaSeguraParaPixel(base + "/contato", base), true);
  assert.equal(limparAtribuicao({ utmSource: "livre" }).utmSource, undefined);
});

test("atalhos de mapas usam destinos HTTPS do serviço escolhido", () => {
  assert.equal(
    destinoMapa("https://maps.google.com/?q=Centro", "Centro", "google"),
    "https://maps.google.com/?q=Centro",
  );
  assert.equal(
    destinoMapa("https://waze.com/ul", "Centro", "waze"),
    "https://waze.com/ul",
  );
  assert.equal(destinoMapa("https://outro.example/", "Centro", "google"), null);
  assert.equal(destinoMapa("indisponível", "Centro", "waze"), null);
});

test("webhook preserva os bytes assinados e aceita documentos sem slug", async () => {
  const corpo = JSON.stringify({ _type: "configuracoes", slug: null });
  const bytes = new TextEncoder().encode(corpo);
  const repassado = await new Response(
    new Blob([bytes]).stream().pipeThrough(limitarFluxo(bytes.length)),
  ).text();
  assert.equal(repassado, corpo);
  assert.ok(documentoWebhook.safeParse(JSON.parse(repassado)).success);
  assert.equal(documentoWebhook.safeParse({ _type: 123 }).success, false);
});

test("o limite de tamanho considera a soma das partes do corpo", async () => {
  const fluxo = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(new Uint8Array(3));
      c.enqueue(new Uint8Array(3));
      c.close();
    },
  });
  await assert.rejects(
    new Response(fluxo.pipeThrough(limitarFluxo(5))).text(),
    RangeError,
  );
});
