import { obtenerPregunta, obtenerResultados, votar } from "./api.js";
import { porcentajes, textoTotal } from "./vista.js";

const config = window.PULSO_CONFIG || {};
const $ = (id) => document.getElementById(id);

function mostrarEstado(texto, tipo = "") {
  $("estado").textContent = texto;
  $("estado").className = `estado ${tipo}`;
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
  $("total").textContent = textoTotal(resultados.total);
}

function pintarPregunta(pregunta) {
  $("pregunta").textContent = pregunta.texto;
  $("opciones").replaceChildren(
    ...pregunta.opciones.map((o) => {
      const boton = document.createElement("button");
      boton.textContent = o.texto;
      boton.addEventListener("click", () => enviarVoto(o.id, boton));
      return boton;
    })
  );
}

async function enviarVoto(opcionId, boton) {
  boton.disabled = true;
  try {
    await votar(config.apiUrl, config.equipo, opcionId);
    document.querySelectorAll("#opciones button").forEach((b) => b.classList.toggle("elegida", b === boton));
    mostrarEstado("¡Voto registrado!", "ok");
    pintarResultados(await obtenerResultados(config.apiUrl, config.equipo));
  } catch (e) {
    mostrarEstado(`No se pudo votar: ${e.message}`, "error");
  } finally {
    boton.disabled = false;
  }
}

async function iniciar() {
  $("equipo").textContent = config.equipo || "sin equipo";
  $("version").textContent = config.version || "local";
  if (!config.apiUrl || !config.equipo) {
    mostrarEstado("Falta configurar apiUrl y equipo en config.js", "error");
    return;
  }
  try {
    pintarPregunta(await obtenerPregunta(config.apiUrl));
    pintarResultados(await obtenerResultados(config.apiUrl, config.equipo));
    setInterval(refrescar, 5000);
  } catch (e) {
    mostrarEstado(`No hay conexión con el backend (${config.apiUrl}): ${e.message}`, "error");
  }
}

// Los resultados se actualizan solos: así se ven llegar los votos de los demás.
async function refrescar() {
  try {
    pintarResultados(await obtenerResultados(config.apiUrl, config.equipo));
  } catch {
    // un fallo momentáneo no debe borrar lo que ya se ve; se reintenta en 5 s
  }
}

iniciar();
