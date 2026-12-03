import { test } from "node:test";
import assert from "node:assert/strict";
import { porcentajes, textoTotal } from "../vista.js";

test("porcentajes reparte el 100 % según los votos", () => {
  const r = porcentajes([{ texto: "A", votos: 1 }, { texto: "B", votos: 3 }]);
  assert.deepEqual(r.map((o) => o.porcentaje), [25, 75]);
});

test("porcentajes sin votos muestra 0 % en todas las opciones", () => {
  const r = porcentajes([{ texto: "A", votos: 0 }, { texto: "B", votos: 0 }]);
  assert.deepEqual(r.map((o) => o.porcentaje), [0, 0]);
});

test("porcentajes conserva el texto y los votos de cada opción", () => {
  const [a] = porcentajes([{ id: 7, texto: "A", votos: 2 }]);
  assert.equal(a.id, 7);
  assert.equal(a.texto, "A");
  assert.equal(a.votos, 2);
});

test("textoTotal usa singular y plural", () => {
  assert.equal(textoTotal(0), "0 votos");
  assert.equal(textoTotal(1), "1 voto");
  assert.equal(textoTotal(5), "5 votos");
});
