// Vista para proyectar: solo resultados, en grande, actualizándose cada 3 segundos.
import { obtenerPregunta, obtenerResultados } from "./api.js";
import { porcentajes, textoTotal } from "./vista.js";

const config = window.PULSO_CONFIG || {};
const $ = (id) => document.getElementById(id);

async function actualizar() {
  try {
    const resultados = await obtenerResultados(config.apiUrl, config.equipo);
    $("pregunta").textContent = resultados.pregunta.texto;
    $("resultados").replaceChildren(
      ...porcentajes(resultados.opciones).map((o) => {
        const li = document.createElement("li");
        li.innerHTML = '<div class="etiqueta"><span></span><span></span></div><div class="barra"><div></div></div>';
        li.querySelector(".etiqueta span:first-child").textContent = o.texto;
        li.querySelector(".etiqueta span:last-child").textContent = `${o.porcentaje}% · ${o.votos}`;
        li.querySelector(".barra > div").style.width = `${o.porcentaje}%`;
        return li;
      })
    );
    $("total").textContent = textoTotal(resultados.total);
  } catch (e) {
    $("total").textContent = `Sin conexión con el backend: ${e.message}`;
  }
}

$("equipo").textContent = config.equipo || "";
$("version").textContent = config.version || "local";
obtenerPregunta(config.apiUrl).then((p) => ($("pregunta").textContent = p.texto)).catch(() => {});
actualizar();
setInterval(actualizar, 3000);
