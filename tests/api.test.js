import { test } from "node:test";
import assert from "node:assert/strict";
import { obtenerResultados, urlDe, votar } from "../api.js";

// Un fetch falso que guarda lo que se le pidió y responde lo que le digamos.
function fetchFalso(estado = 200, cuerpo = {}) {
  const llamadas = [];
  const pedir = async (url, opciones = {}) => {
    llamadas.push({ url, opciones });
    return { ok: estado >= 200 && estado < 300, status: estado, json: async () => cuerpo };
  };
  return { pedir, llamadas };
}

test("urlDe no duplica la barra final de la dirección base", () => {
  assert.equal(urlDe("https://api.ejemplo.com/", "/pregunta"), "https://api.ejemplo.com/pregunta");
  assert.equal(urlDe("https://api.ejemplo.com", "/pregunta"), "https://api.ejemplo.com/pregunta");
});

test("votar envía un POST con opcion_id, como lo pide el backend", async () => {
  const { pedir, llamadas } = fetchFalso(201, { total: 1 });
  await votar("https://api.ejemplo.com", "equipo-uno", 3, pedir);
  assert.equal(llamadas[0].url, "https://api.ejemplo.com/equipos/equipo-uno/votos");
  assert.equal(llamadas[0].opciones.method, "POST");
  assert.deepEqual(JSON.parse(llamadas[0].opciones.body), { opcion_id: 3 });
});

test("votar lanza un error con el detalle cuando el backend rechaza el voto", async () => {
  const { pedir } = fetchFalso(422, { detail: "La opción 99 no pertenece a la pregunta activa." });
  await assert.rejects(votar("https://api.ejemplo.com", "equipo-uno", 99, pedir), /422.*no pertenece/);
});

test("obtenerResultados pide los resultados del equipo configurado", async () => {
  const { pedir, llamadas } = fetchFalso(200, { total: 0, opciones: [] });
  await obtenerResultados("https://api.ejemplo.com", "equipo-uno", pedir);
  assert.equal(llamadas[0].url, "https://api.ejemplo.com/equipos/equipo-uno/resultados");
});
