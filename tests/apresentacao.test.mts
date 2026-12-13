import { strict as assert } from "node:assert";
import test from "node:test";
import { prepararConteudo } from "../src/lib/sanity/apresentacao.ts";
import { fotoImovel, fotoZoom } from "../src/lib/sanity/fotos.ts";

test("ajusta o conteúdo editorial sem alterar o cadastro ou os links", () => {
  const original = {
    descricao: [{ children: [{ text: "Visite hoje \u2014 perto do metrô." }] }],
    diferenciais: ["2\u20133 quartos", "Guarda-roupa"],
    endereco: "Centro \u2013 CEP 20070-022",
    url: "https://exemplo.com/a\u2014b",
  };
  const item = prepararConteudo(original);
  assert.equal(item.descricao[0].children[0].text, "Visite hoje, perto do metrô.");
  assert.deepEqual(item.diferenciais, ["2 a 3 quartos", "Guarda-roupa"]);
  assert.equal(item.endereco, "Centro, CEP 20070-022");
  assert.equal(item.url, original.url);
  assert.equal(original.diferenciais[0], "2\u20133 quartos");
});

test("a piscina tem o mesmo recorte na capa, na galeria e no zoom", () => {
  const url =
    "https://cdn.sanity.io/images/znisst36/production/6388016400c81c7dfcc386dfee57994dc1c20dc9-1920x1080.jpg";
  const normal = {
    url: url.replace("638801", "888888"),
    aspecto: 16 / 9,
    lqip: "preview",
  };
  const dados = prepararConteudo({ capa: { ...normal, url }, galeria: [normal] });
  const src = dados.capa.url;
  assert.equal(dados.capa.lqip, null);
  assert.equal(dados.capa.aspecto, 16 / 9);
  assert.deepEqual(dados.galeria[0], normal);
  for (const foto of [
    fotoImovel(src, "cartao"),
    fotoImovel(src, "miniatura"),
    fotoImovel(src, "galeria"),
    fotoZoom(src),
  ]) {
    assert.equal(new URL(foto).searchParams.get("rect"), "144,81,1632,918");
  }
  assert.equal(new URL(fotoZoom(src)).searchParams.get("w"), "3264");
});
