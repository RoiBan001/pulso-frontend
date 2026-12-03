import { porcentajes, textoTotal } from "./vista.js";

const config = window.PULSO_CONFIG || {};
const $ = (id) => document.getElementById(id);
const base = (config.apiUrl || "").replace(/\/+$/, "");

function mostrarEstado(texto, tipo = "") {
  $("estado").textContent = texto;
  $("estado").className = `estado ${tipo}`;
}

async function pedir(ruta, opciones) {
  const r = await fetch(base + ruta, opciones);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

function pintarResultados(resultados) {
  $("resultados").replaceChildren(
    ...porcentajes(resultados.opciones).map((o) => {
      const li = document.createElement("li");
      const etiqueta = document.createElement("div");
      etiqueta.className = "etiqueta";
      etiqueta.innerHTML = "<span></span><span></span>";
      etiqueta.children[0].textContent = o.texto;
      etiqueta.children[1].textContent = `${o.porcentaje}% · ${o.votos}`;
      const barra = document.createElement("div");
      barra.className = "barra";
      const relleno = document.createElement("div");
      relleno.style.width = `${o.porcentaje}%`;
      barra.append(relleno);
      li.append(etiqueta, barra);
      return li;
    })
  );
  $("total").textContent = `· ${textoTotal(resultados.total)}`;
}

async function enviarVoto(opcionId, boton) {
  boton.disabled = true;
  try {
    await pedir(`/equipos/${config.equipo}/votos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ opcion_id: opcionId }),
    });
    mostrarEstado("¡Voto registrado!", "ok");
    pintarResultados(await pedir(`/equipos/${config.equipo}/resultados`));
  } catch (e) {
    mostrarEstado(`No se pudo votar: ${e.message}`, "error");
  } finally {
    boton.disabled = false;
  }
}

async function iniciar() {
  $("equipo").textContent = config.equipo || "sin equipo";
  $("version").textContent = config.version || "local";
  const pregunta = await pedir("/pregunta");
  $("pregunta").textContent = pregunta.texto;
  $("opciones").replaceChildren(
    ...pregunta.opciones.map((o) => {
      const boton = document.createElement("button");
      boton.textContent = o.texto;
      boton.addEventListener("click", () => enviarVoto(o.id, boton));
      return boton;
    })
  );
  pintarResultados(await pedir(`/equipos/${config.equipo}/resultados`));
}

iniciar().catch((e) => mostrarEstado(`No hay conexión con el backend (${base}): ${e.message}`, "error"));
