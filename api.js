// Cliente del backend de Pulso. Recibe `pedir` (fetch) como parámetro para poder probarlo sin red.

export function urlDe(base, ruta) {
  return String(base).replace(/\/+$/, "") + ruta;
}

async function leer(respuesta) {
  if (respuesta.ok) return respuesta.json();
  let detalle = `HTTP ${respuesta.status}`;
  try {
    const cuerpo = await respuesta.json();
    if (cuerpo.detail) {
      detalle += `: ${typeof cuerpo.detail === "string" ? cuerpo.detail : JSON.stringify(cuerpo.detail)}`;
    }
  } catch {
    // la respuesta no era JSON: basta con el código
  }
  throw new Error(detalle);
}

export async function obtenerPregunta(base, pedir = fetch) {
  return leer(await pedir(urlDe(base, "/pregunta")));
}

export async function obtenerResultados(base, equipo, pedir = fetch) {
  return leer(await pedir(urlDe(base, `/equipos/${encodeURIComponent(equipo)}/resultados`)));
}

export async function votar(base, equipo, opcionId, pedir = fetch) {
  const respuesta = await pedir(urlDe(base, `/equipos/${encodeURIComponent(equipo)}/votos`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ opcion_id: opcionId }),
  });
  return leer(respuesta);
}
