import assert from "node:assert/strict";
import test from "node:test";
import {
  ID_GA,
  limparReferencia,
  medirEvento,
  medirPagina,
  pararAnalytics,
} from "../src/lib/google/analytics.ts";
import { escolherMarketing, lerEscolha } from "../src/lib/meta/consent.ts";

const V1 = "claudio-marketing-v1";
const base = "https://site.example";

function navegador(caminho: string, guardado: Record<string, string> = {}) {
  pararAnalyticsSeguro();
  const itens = new Map(Object.entries(guardado));
  const armazenamento = {
    getItem: (chave: string) => itens.get(chave) ?? null,
    setItem: (chave: string, valor: string) => void itens.set(chave, valor),
    removeItem: (chave: string) => void itens.delete(chave),
  };
  const cookies = new Map<string, string>();
  const scripts: string[] = [];
  const janela = Object.assign(new EventTarget(), {}) as unknown as Window;
  Object.assign(globalThis, {
    window: janela,
    localStorage: armazenamento,
    sessionStorage: armazenamento,
    location: new URL(caminho, base),
    document: {
      referrer: "https://www.google.com/search?q=segredo",
      get cookie() {
        return [...cookies].map(([nome, valor]) => `${nome}=${valor}`).join("; ");
      },
      set cookie(texto: string) {
        const [nome, valor] = texto.split(";")[0].split("=");
        if (/Max-Age=0/.test(texto)) cookies.delete(nome);
        else cookies.set(nome, valor);
      },
      createElement: () => ({}),
      head: { appendChild: (el: { src: string }) => scripts.push(el.src) },
    },
  });
  const comandos = () =>
    (janela.dataLayer ?? []).map((item) => Array.from(item as ArrayLike<unknown>));
  return { scripts, cookies, comandos, janela };
}

/** Zera a última página medida, que fica no módulo entre um teste e outro. */
function pararAnalyticsSeguro() {
  if ("window" in globalThis) pararAnalytics();
}

test("sem autorização nada do Google é carregado ou enfileirado", () => {
  const { scripts, janela } = navegador("/");
  assert.equal(lerEscolha(), "unknown");
  medirPagina();
  medirEvento("clique_whatsapp", { origem: "home" });
  assert.deepEqual(scripts, []);
  assert.equal(janela.dataLayer, undefined);
});

test("autorização antiga da Meta não liga o Google e a recusa antiga continua", () => {
  const { scripts } = navegador("/", { [V1]: "granted" });
  assert.equal(lerEscolha(), "unknown");
  medirPagina();
  assert.deepEqual(scripts, []);
  navegador("/", { [V1]: "denied" });
  assert.equal(lerEscolha(), "denied");
});

test("URL e referência saem sem query, com um page_view por página", () => {
  const { scripts, comandos } = navegador("/imoveis?q=segredo#segredo");
  escolherMarketing(true);
  medirPagina();
  medirPagina();
  Object.assign(globalThis, { location: new URL("/imovel/teste?q=segredo", base) });
  medirPagina();
  medirEvento("generate_lead", { origem: "pagina-imovel", imovel: "teste" });

  assert.deepEqual(scripts, [`https://www.googletagmanager.com/gtag/js?id=${ID_GA}`]);
  assert.doesNotMatch(JSON.stringify(comandos()), /segredo/);
  const paginas = comandos().filter((c) => c[1] === "page_view");
  assert.deepEqual(
    paginas.map((c) => c[2]),
    [
      { page_location: `${base}/imoveis`, page_referrer: "https://www.google.com/" },
      { page_location: `${base}/imovel/teste`, page_referrer: `${base}/imoveis` },
    ],
  );
  const nomes = comandos().map((c) => c[0]);
  const inicial = comandos()[nomes.indexOf("set")][1] as Record<string, unknown>;
  assert.ok(nomes.indexOf("set") < nomes.indexOf("js"), "URL limpa antes do js");
  assert.equal(inicial.page_location, `${base}/imoveis`);
  assert.equal(inicial.send_page_view, false);
  const config = comandos().find((c) => c[0] === "config")?.[2] as Record<
    string,
    unknown
  >;
  assert.equal(config.send_page_view, false);
  assert.equal(config.allow_google_signals, false);
  assert.equal(config.allow_ad_personalization_signals, false);
  assert.deepEqual(comandos().at(-1), [
    "event",
    "generate_lead",
    { origem: "pagina-imovel", imovel: "teste" },
  ]);
  assert.equal(limparReferencia("inválida", base), "");
});

test("retirar a autorização para a medição e apaga só os cookies do Google", () => {
  const { cookies, comandos, janela } = navegador("/");
  escolherMarketing(true);
  medirPagina();
  cookies.set("_ga", "1").set("_ga_Y7Y0TQK76W", "2").set("outro", "3");
  const antes = comandos().length;

  escolherMarketing(false);
  pararAnalytics();
  medirPagina();
  medirEvento("clique_whatsapp", { origem: "home" });
  assert.equal(janela[`ga-disable-${ID_GA}`], true);
  assert.deepEqual([...cookies.keys()], ["outro"]);
  assert.equal(comandos().length, antes);
});
