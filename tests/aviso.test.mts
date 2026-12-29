import assert from "node:assert/strict";
import test from "node:test";
import {
  avisoFoiFechado,
  deveMostrarAviso,
  lembrarAvisoFechado,
} from "../src/lib/meta/aviso.ts";

test("pergunta só a quem ainda não escolheu", () => {
  for (const caminho of ["/", "/imoveis", "/imovel/exemplo", "/contato"]) {
    assert.equal(deveMostrarAviso("unknown", false, caminho), true);
    assert.equal(deveMostrarAviso("granted", false, caminho), false);
    assert.equal(deveMostrarAviso("denied", false, caminho), false);
  }
});

test("não aparece no servidor, na hidratação nem sobre a política", () => {
  assert.equal(deveMostrarAviso(null, false, "/"), false);
  assert.equal(deveMostrarAviso("unknown", false, "/privacidade"), false);
});

test("fechar vale para a sessão e não registra escolha", () => {
  const sessao = new Map<string, string>();
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: (c: string) => sessao.get(c) ?? null,
      setItem: (c: string, v: string) => sessao.set(c, v),
    },
  });
  assert.equal(avisoFoiFechado(), false);
  lembrarAvisoFechado();
  assert.equal(avisoFoiFechado(), true);
  assert.deepEqual([...sessao.keys()], ["claudio-aviso-medicao-fechado"]);
  assert.equal(deveMostrarAviso("unknown", avisoFoiFechado(), "/"), false);
});
