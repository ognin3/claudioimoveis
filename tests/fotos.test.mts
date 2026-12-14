// node --test tests/fotos.test.mts
import assert from "node:assert/strict";
import test from "node:test";
import { fotoImovel, fotoZoom } from "../src/lib/sanity/fotos.ts";
import loader from "../src/lib/sanity/image-loader.ts";

const base = "https://cdn.sanity.io/images/test/production/abc";
const original = base + "-1440x900.webp";

test("zoom dobra a resolução e preserva o quadro completo", () => {
  for (const [tamanho, largura] of [
    ["1440x900.webp", "2880"],
    ["1440x500.webp", "2880"],
    ["1920x1080.jpg", "3840"],
    ["4200x2800.jpg", "3840"],
    ["1400x2800.jpg", "1920"],
  ]) {
    const src = base + "-" + tamanho;
    const url = new URL(fotoZoom(src));
    assert.equal(url.origin + url.pathname, src);
    assert.equal(url.searchParams.get("w"), largura);
    assert.equal(url.searchParams.get("auto"), "format");
    assert.equal(url.searchParams.get("fit"), "clip");
    assert.equal(url.searchParams.has("rect"), false);
  }
  assert.equal(fotoZoom(base), base);
});

test("cartões recortam a faixa central sem baixar as bordas de um banner", () => {
  const src = fotoImovel(base + "-1440x500.webp", "cartao");
  const params = new URL(loader({ src, width: 640, quality: 86 })).searchParams;
  assert.equal(params.get("rect"), "310,0,820,500");
  assert.equal(params.get("q"), "86");
  assert.equal(params.get("w"), "640");
  assert.equal(params.get("fit"), "max");
  assert.equal(params.get("auto"), "format");
});

test("vitrine móvel mantém o foco à direita e o zoom não vaza para outros usos", () => {
  const celular = new URL(fotoImovel(original, "celular"));
  assert.equal(celular.searchParams.get("rect"), "428,0,810,900");
  for (const uso of ["cartao", "celular", "vitrine", "galeria", "miniatura"] as const) {
    const src = fotoImovel(original, uso);
    const params = new URL(loader({ src, width: 720, quality: 80 })).searchParams;
    assert.equal(params.get("w"), "720");
    assert.ok(Number(params.get("sharp")) > 0);
    if (uso === "galeria") assert.equal(params.has("rect"), false);
  }
});

test("plantas e retratos continuam sem ampliação e sem filtro", () => {
  const url = new URL(loader({ src: original, width: 1920, quality: 90 }));
  assert.equal(url.searchParams.get("fit"), "max");
  assert.equal(url.searchParams.has("sharp"), false);
});
