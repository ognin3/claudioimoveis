import test from "node:test";
import assert from "node:assert/strict";
import {
  pendencias,
  material,
  resumo,
  slugDe,
  modelos,
  type Cadastro,
} from "../sanity/imoveis/campanha.ts";
import { site } from "../src/lib/site.ts";
const documento: Cadastro = {
  nome: "Residencial Jardim",
  status: "obras",
  regiao: { _ref: "r" },
  construtora: { _ref: "c" },
  slug: { current: "residencial-jardim" },
  capa: { asset: { _ref: "capa" } },
  tipologias: [
    { rotulo: "Tipo", quartos: 1, areaPrivativa: 41.2 },
    { rotulo: "Garden", quartos: 2, areaPrivativa: 90 },
  ],
  diferenciais: ["Piscina", "Quadra"],
};
test("cadastro rápido confere os sete itens, inclusive studio", () => {
  assert.equal(pendencias({}).length, 7);
  assert.deepEqual(pendencias(documento), []);
  assert.equal(pendencias({ ...documento, tipologias: [] }).length, 1);
  assert.equal(slugDe(" Praça São João / RJ "), "praca-sao-joao-rj");
  assert.equal(resumo({ tipologias: [{ quartos: 0 }] }, "Centro").quartos, "Studio");
});
test("as peças mantêm quartos e metragem da mesma planta", () => {
  const r = resumo(documento, "Centro");
  assert.equal(r.opcao, "Apartamento de 1 quarto com 41,2 m²");
  assert.equal(
    resumo(documento, "Centro", 1).opcao,
    "Apartamento de 2 quartos com 90 m²",
  );
  assert.equal(resumo({ ...documento, tipologias: [{ quartos: 1 }] }, "Centro").area, "");
});
test("material usa a ficha e o canal correto, sem travessões ou preços inventados", () => {
  const r = resumo(documento, "Centro");
  for (const modelo of modelos)
    for (const origem of ["instagram", "facebook"] as const) {
      const m = material(documento, r, site, modelo, origem);
      const url = new URL(m.url);
      assert.equal(url.pathname, "/imovel/residencial-jardim");
      assert.equal(url.searchParams.get("utm_medium"), "paid_social");
      assert.equal(url.searchParams.get("utm_source"), origem);
      assert.ok(m.legenda.includes(site.creci));
      assert.ok(m.legenda.includes(site.whatsappExibicao));
      assert.doesNotMatch(m.briefing, /[\u2013\u2014]|R\$/);
    }
  assert.equal(material({}, r, site, "Visita", "instagram").url, "");
});
