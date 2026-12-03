#!/usr/bin/env node
// Comprueba una publicación de Pulso como lo haría una persona con el navegador, pero sin navegador:
//   1. la página ya muestra la versión esperada
//   2. la página y TODOS los archivos que pide (JS, CSS) responden 200
//   3. config.js apunta a un backend de verdad (HTTPS, no localhost)
//   4. el backend está sano
//   5. un voto real desde el origen de la página funciona (incluye CORS)
//
// Uso:
//   node scripts/comprobar-publicacion.mjs <url-de-la-página> [--version v1.0.0] [--esperar 180] [--local]
// Termina con código 0 si todo pasa y 1 si algo falla. Sin dependencias: Node 20 o más reciente.
import { appendFileSync } from "node:fs";
import vm from "node:vm";

const argumentos = process.argv.slice(2);
const opcion = (nombre, porDefecto) => {
  const i = argumentos.indexOf(nombre);
  return i >= 0 ? argumentos[i + 1] : porDefecto;
};
const direccion = argumentos.find((a) => /^https?:\/\//.test(a));
const versionEsperada = opcion("--version", "");
const esperarSegundos = Number(opcion("--esperar", "180"));
// --local: ensayo en tu equipo antes de publicar; acepta un backend en localhost por http.
const ensayoLocal = argumentos.includes("--local");

if (!direccion) {
  console.error("Uso: node scripts/comprobar-publicacion.mjs <url-de-la-página> [--version v1.0.0] [--esperar 180] [--local]");
  process.exit(2);
}

const pagina = new URL(/\/$|\.html?$/.test(direccion) ? direccion : `${direccion}/`);
const pasos = [];
const paso = (ok, texto) => {
  pasos.push({ ok, texto });
  console.log(`${ok ? "✔" : "✘"} ${texto}`);
  return ok;
};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// GitHub Pages pasa por una CDN con caché: un parámetro único fuerza la copia más reciente.
const sinCache = (url) => {
  const u = new URL(url);
  u.searchParams.set("comprobacion", Date.now().toString());
  return u;
};
const traer = (url, opciones = {}) =>
  fetch(url, { cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(10000), ...opciones });

function leerConfig(texto) {
  const contexto = { window: {} };
  vm.runInNewContext(texto, contexto, { timeout: 1000 });
  return contexto.window.PULSO_CONFIG;
}

function terminar() {
  const fallos = pasos.filter((p) => !p.ok).length;
  console.log(fallos ? `\nFALLÓ: ${fallos} comprobación(es) no pasaron.` : "\nOK: la publicación funciona.");
  if (process.env.GITHUB_STEP_SUMMARY) {
    const filas = pasos.map((p) => `| ${p.ok ? "✅" : "❌"} | ${p.texto.replace(/\|/g, "\\|")} |`).join("\n");
    appendFileSync(
      process.env.GITHUB_STEP_SUMMARY,
      `### Comprobación de ${pagina.href}${versionEsperada ? ` (${versionEsperada})` : ""}\n\n| | Paso |\n|---|---|\n${filas}\n\n`
    );
  }
  process.exit(fallos ? 1 : 0);
}

async function principal() {
  console.log(`Comprobando ${pagina.href}${versionEsperada ? ` · versión esperada ${versionEsperada}` : ""}\n`);

  // 1. Esperar a que la publicación llegue (Pages tarda un poco en servir la versión nueva).
  const urlConfig = new URL("config.js", pagina);
  const limite = Date.now() + esperarSegundos * 1000;
  let config;
  let ultimoProblema = "";
  while (true) {
    try {
      const r = await traer(sinCache(urlConfig));
      if (r.ok) {
        config = leerConfig(await r.text());
        if (!versionEsperada || config?.version === versionEsperada) break;
        ultimoProblema = `config.js dice versión ${config?.version ?? "(sin versión)"}`;
      } else {
        ultimoProblema = `config.js → HTTP ${r.status}`;
      }
    } catch (e) {
      ultimoProblema = `config.js → ${e.message}`;
    }
    if (Date.now() > limite) {
      paso(false, `La página no sirvió ${versionEsperada || "config.js"} en ${esperarSegundos} s (${ultimoProblema})`);
      return terminar();
    }
    await dormir(10000);
  }
  paso(true, `config.js publicado${versionEsperada ? ` con la versión ${versionEsperada}` : ""}`);

  // 2. La página y cada archivo que pide.
  const rPagina = await traer(sinCache(pagina));
  if (!paso(rPagina.ok, `Página → HTTP ${rPagina.status}`)) return terminar();
  const html = await rPagina.text();
  const recursos = [...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi)].map((m) => m[1]);
  for (const ruta of recursos) {
    const url = new URL(ruta, pagina);
    let estado;
    try {
      estado = (await traer(sinCache(url))).status;
    } catch (e) {
      estado = e.message;
    }
    const pista = estado !== 200 && ruta.startsWith("/")
      ? ` · ruta absoluta: en GitHub Pages el sitio vive en ${pagina.pathname}, no en /`
      : "";
    paso(estado === 200, `Recurso ${ruta} → ${estado} (${url.pathname})${pista}`);
  }

  // 3. Configuración apunta a un backend de verdad.
  const api = String(config?.apiUrl || "").replace(/\/+$/, "");
  const equipo = config?.equipo;
  if (!paso(Boolean(api && equipo), `config.js trae apiUrl (${api || "vacío"}) y equipo (${equipo || "vacío"})`)) {
    return terminar();
  }
  const local = !ensayoLocal && /localhost|127\.0\.0\.1/.test(api);
  const mixto = pagina.protocol === "https:" && api.startsWith("http:");
  if (!paso(!local && !mixto, local
    ? "apiUrl apunta a localhost: desde el navegador de otra persona eso no existe"
    : mixto
      ? "apiUrl usa http:// en una página https://: el navegador bloquea esas llamadas"
      : ensayoLocal ? `apiUrl ${api} (ensayo local)` : "apiUrl es una dirección pública con HTTPS")) {
    return terminar();
  }

  // 4. Backend sano.
  try {
    const r = await traer(`${api}/salud`);
    const cuerpo = await r.json().catch(() => ({}));
    if (!paso(r.ok && cuerpo.estado === "ok", `Backend /salud → ${r.status} ${cuerpo.estado ?? ""} ${cuerpo.version ?? ""}`)) {
      return terminar();
    }
  } catch (e) {
    paso(false, `Backend /salud → ${e.message}`);
    return terminar();
  }

  // 5. Un voto real con el api.js PUBLICADO (el mismo código que corre en el navegador),
  //    enviado con el origen de la página para que el backend aplique CORS como con una persona.
  let respuestaVoto;
  const pedirComoNavegador = async (url, op = {}) => {
    const r = await traer(url, { ...op, headers: { ...(op.headers || {}), Origin: pagina.origin } });
    if (op.method === "POST") respuestaVoto = r;
    return r;
  };
  try {
    const pregunta = await (await traer(`${api}/pregunta`)).json();
    const opcionId = pregunta.opciones[0].id;
    const rApi = await traer(sinCache(new URL("api.js", pagina)));
    if (!paso(rApi.ok, `api.js publicado → ${rApi.status}`)) return terminar();
    const cliente = await import(`data:text/javascript,${encodeURIComponent(await rApi.text())}`);
    const cuerpo = await cliente.votar(api, equipo, opcionId, pedirComoNavegador);
    paso(true, `Voto real del equipo ${equipo} con el api.js publicado → ${respuestaVoto.status} (total ${cuerpo.total})`);
  } catch (e) {
    paso(false, `Voto real con el api.js publicado → ${e.message}`);
  }
  if (respuestaVoto) {
    const permitido = respuestaVoto.headers.get("access-control-allow-origin");
    paso(permitido === pagina.origin, `CORS: el backend acepta el origen ${pagina.origin} (${permitido ?? "sin cabecera"})`);
  }

  terminar();
}

principal().catch((e) => {
  paso(false, `Error inesperado: ${e.message}`);
  terminar();
});
