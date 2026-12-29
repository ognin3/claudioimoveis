import assert from "node:assert/strict";
import test from "node:test";
import {
  descricaoDoImovel,
  emLugar,
  jsonLdPerguntas,
  perguntasDoImovel,
  tituloDoImovel,
} from "../src/lib/seo.ts";
import { descreverQuartos } from "../src/lib/utils.ts";

type Imovel = Parameters<typeof tituloDoImovel>[0];

const base: Imovel = {
  nome: "Connect",
  quartos: [2, 1],
  regiao: { slug: "iraja", nome: "Irajá", zona: "zona-norte" },
  construtora: { slug: "cury", nome: "Cury" },
  areaMin: null,
  areaMax: null,
  vagasMax: null,
  diferenciais: null,
  locais: null,
  seo: null,
};
const site = "Cláudio Imóveis";
const fone = "(21) 97685-2128";

test("usa em, no ou na conforme o lugar", () => {
  assert.equal(emLugar("Irajá"), "em Irajá");
  assert.equal(emLugar("Santo Cristo"), "no Santo Cristo");
  assert.equal(emLugar("Barra da Tijuca"), "na Barra da Tijuca");
});

test("quartos no singular e no plural", () => {
  assert.equal(descreverQuartos([1]), "1 quarto");
  assert.equal(descreverQuartos([0, 1]), "Studio e 1 quarto");
  assert.equal(descreverQuartos([1, 2]), "1 e 2 quartos");
  assert.equal(descreverQuartos([0]), "Studio");
});

test("o texto do Sanity ganha sempre", () => {
  const imovel = {
    ...base,
    seo: { titulo: "Título manual", descricao: "Descrição manual", imagem: null },
  };
  assert.equal(tituloDoImovel(imovel, site), "Título manual");
  assert.equal(descricaoDoImovel(imovel, "Lançamento"), "Descrição manual");
});

test("o título corta quartos, depois cidade, e mantém bairro e nome", () => {
  assert.equal(tituloDoImovel(base, ""), "Apartamento em Irajá, Rio de Janeiro: Connect");
  assert.equal(
    tituloDoImovel({ ...base, quartos: [2], nome: "Via" }, ""),
    "Apartamentos de 2 quartos em Irajá, Rio de Janeiro: Via",
  );
  assert.equal(tituloDoImovel(base, site), "Apartamento em Irajá: Connect");
  const longo = "Residencial Pixinguinha - Condomínio Carinhoso";
  assert.equal(
    tituloDoImovel({ ...base, nome: longo }, site),
    `Apartamento em Irajá: ${longo}`,
  );
});

test("não repete a cidade e trata studio e quartos vazios", () => {
  const niteroi = {
    ...base,
    regiao: { slug: "x", nome: "Centro de Niterói", zona: "niteroi" as const },
  };
  assert.doesNotMatch(tituloDoImovel(niteroi, ""), /Niterói, Niterói/);
  assert.match(tituloDoImovel({ ...base, quartos: [0] }, site), /^Studios em Irajá/);
  assert.match(tituloDoImovel({ ...base, quartos: [] }, site), /^Apartamento em Irajá/);
});

test("a descrição usa os campos existentes e cabe no limite", () => {
  assert.equal(
    descricaoDoImovel(base, "Em obras"),
    "Connect, da Cury: apartamentos de 1 e 2 quartos em Irajá, Rio de Janeiro. Em obras.",
  );
  const cheia = descricaoDoImovel(
    {
      ...base,
      areaMin: 45.6,
      areaMax: 124.4,
      vagasMax: 1,
      diferenciais: ["Piscina", "Salão de Festas", "Churrasqueira", "Quadra de esportes"],
    },
    "Lançamento",
  );
  assert.ok(cheia.length <= 155, cheia);
  assert.match(cheia, /Lançamento com 45,6 a 124,4 m², 1 vaga de garagem/);
  assert.match(cheia, /\.$/);
});

test("pergunta sem dado não aparece e o JSON-LD repete a tela", () => {
  const poucas = perguntasDoImovel(base, "Lançamento", fone);
  assert.equal(poucas.length, 3);
  assert.ok(poucas.every((p) => !/garagem|Onde fica/.test(p.pergunta)));

  const todas = perguntasDoImovel(
    {
      ...base,
      vagasMax: 1,
      locais: [
        { tipo: "empreendimento", endereco: "Rua A, 1", waze: null, googleMaps: null },
      ],
    },
    "Lançamento",
    fone,
  );
  assert.equal(todas.length, 5);
  assert.deepEqual(
    jsonLdPerguntas(todas).mainEntity.map((q) => [q.name, q.acceptedAnswer.text]),
    todas.map((p) => [p.pergunta, p.resposta]),
  );
});
