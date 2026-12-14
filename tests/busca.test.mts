import assert from "node:assert/strict";
import test from "node:test";
import { aplicarFiltros, buscarPorTexto, filtrosVazios } from "../src/lib/filtros.ts";
import type { CardImovel } from "../src/types/imovel.ts";

const imoveis = [
  {
    nome: "The Pier",
    regiao: { nome: "Niterói", zona: "niteroi" },
    construtora: { nome: "Cury" },
    quartos: [1, 2],
  },
  {
    nome: "Alto São Cristóvão",
    regiao: { nome: "São Cristóvão", zona: "zona-norte" },
    construtora: { nome: "Cury" },
    quartos: [2],
  },
] as CardImovel[];

test("busca ignora acentos, espaços e ordem dos termos", () => {
  assert.deepEqual(buscarPorTexto(imoveis, "  niteroi PIER  "), [imoveis[0]]);
  assert.deepEqual(buscarPorTexto(imoveis, "CURY cristovao"), [imoveis[1]]);
  assert.deepEqual(buscarPorTexto(imoveis, "zona norte"), [imoveis[1]]);
  assert.deepEqual(buscarPorTexto(imoveis, "   "), imoveis);
});
test("busca respeita filtros e não altera o catálogo", () => {
  const filtrados = aplicarFiltros(imoveis, { ...filtrosVazios, quartos: [1] });
  assert.deepEqual(buscarPorTexto(filtrados, "alto"), []);
  assert.deepEqual(buscarPorTexto(filtrados, "cury"), [imoveis[0]]);
  assert.equal(imoveis.length, 2);
});
