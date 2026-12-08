/* =============================================================================
   Atlas · modo «Resolver issues»
   Ejecuta, riesgo por riesgo, la acción de mitigación y deja rastro:
   estado en el panel, sello en el mapa y bitácora de acciones.
   Datos: window.ATLAS.REMEDIACION
   ========================================================================== */

(function () {
  "use strict";

  const { REMEDIACION } = window.ATLAS;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  const dialogo = $("#remediacion");
  const abrir = $("#abrir-remediacion");
  const disparadores = $$("[data-abrir-remediacion]");
  const cerrar = $("#cerrar-remediacion");
  const lista = $("#remediacion-lista");
  const contador = $("#remediacion-contador");
  const bitacora = $("#remediacion-bitacora");
  const botonTodo = $("#remediacion-todo");

  const estado = new Map();
  const hora = () => new Date().toLocaleTimeString("es-CO", { hour12: false });

  function registrar(html) {
    const li = document.createElement("li");
    li.innerHTML = `<span class="hora">${hora()}</span>${html}`;
    bitacora.appendChild(li);
    bitacora.scrollTop = bitacora.scrollHeight;
  }

  function actualizarContador() {
    const hechos = [...estado.values()].filter((v) => v === "resuelto").length;
    contador.textContent = `${hechos} / ${REMEDIACION.length} resueltos`;
    contador.dataset.estado = hechos === REMEDIACION.length ? "completo" : "en-curso";
  }

  /* --- señales en el mapa y en las tarjetas de riesgo --- */

  function sellarMapa(item, activo) {
    for (const id of item.nodos || []) {
      const nodo = $(`.nodo[data-nodo="${id}"]`);
      if (!nodo) continue;
      nodo.classList.toggle("resuelto", activo);
      const badge = $(".badge-riesgo", nodo);
      if (badge) {
        const texto = $("text", badge);
        if (texto) texto.textContent = activo ? "✓" : item.id;
      }
      let chip = $(".sello-nodo", nodo);
      if (activo) {
        if (!chip) {
          chip = document.createElementNS("http://www.w3.org/2000/svg", "text");
          chip.setAttribute("class", "sello-nodo");
          chip.setAttribute("x", "0");
          chip.setAttribute("y", "50");
          chip.setAttribute("text-anchor", "middle");
          nodo.appendChild(chip);
        }
        chip.textContent = `✓ ${item.chip}`;
      } else if (chip) {
        chip.remove();
      }
    }
  }

  function sellarTarjeta(item, activo) {
    const card = $(`.riesgo-card[data-riesgo="${item.id}"]`);
    if (!card) return;
    card.classList.toggle("resuelto", activo);
    const etiqueta = $(".riesgo-estado", card);
    if (etiqueta) {
      etiqueta.textContent = activo ? "Resuelto ✓" : "Abierto";
      etiqueta.dataset.estado = activo ? "resuelto" : "abierto";
    }
  }

  /* --- panel --- */

  function tarjeta(item) {
    const el = document.createElement("article");
    el.className = "rem-item";
    el.dataset.riesgo = item.id;
    el.dataset.estado = estado.get(item.id) || "pendiente";
    el.innerHTML = `
      <header class="rem-cabeza">
        <span class="rem-id">${item.id}</span>
        <div class="rem-titulo">
          <h3>${item.titulo}</h3>
          <p>${item.causa}</p>
          <p class="rem-meta">Impacto ${item.impacto.toLowerCase()} · Prioridad ${item.prioridad.toLowerCase()}</p>
        </div>
        <button class="btn-rem" type="button" data-ejecutar="${item.id}">Ejecutar</button>
      </header>
      <div class="rem-detalle" hidden>
        <dl>
          <div><dt>Acción ejecutada</dt><dd>${item.accion}</dd></div>
          <div><dt>Solución</dt><dd>${item.solucion}</dd></div>
          <div><dt>Elementos obligatorios</dt><dd><ul>${item.elementos.map((e) => `<li>${e}</li>`).join("")}</ul></dd></div>
          <div><dt>Criterio de aceptación</dt><dd>${item.criterio}</dd></div>
        </dl>
      </div>`;
    el.querySelector("[data-ejecutar]").addEventListener("click", () => ejecutar(item.id));
    lista.appendChild(el);
  }

  async function ejecutar(id) {
    const item = REMEDIACION.find((i) => i.id === id);
    if (!item || estado.get(id) !== "pendiente") return;
    const el = $(`.rem-item[data-riesgo="${id}"]`);
    const boton = el.querySelector("[data-ejecutar]");

    estado.set(id, "ejecutando");
    el.dataset.estado = "ejecutando";
    boton.disabled = true;
    boton.textContent = "Ejecutando…";
    registrar(`<b>${id}</b> · ejecutando: ${item.titulo.toLowerCase()}`);

    await new Promise((r) => setTimeout(r, 560));

    estado.set(id, "resuelto");
    el.dataset.estado = "resuelto";
    el.querySelector(".rem-detalle").hidden = false;
    boton.textContent = "Resuelto ✓";
    boton.classList.add("hecho");
    sellarMapa(item, true);
    sellarTarjeta(item, true);
    registrar(`<b>${id}</b> · resuelto: ${item.chip}. ${item.solucion}`);
    actualizarContador();
  }

  async function ejecutarTodo() {
    botonTodo.disabled = true;
    for (const item of REMEDIACION) {
      if (estado.get(item.id) === "pendiente") {
        await ejecutar(item.id);
        await new Promise((r) => setTimeout(r, 240));
      }
    }
    botonTodo.textContent = "Todo resuelto ✓";
    registrar("Recorrido completo: los cinco riesgos quedan con acción, solución y criterio de aceptación.");
  }

  function montar() {
    if (lista.childElementCount) return;
    REMEDIACION.forEach((i) => {
      estado.set(i.id, "pendiente");
      tarjeta(i);
    });
    actualizarContador();
  }

  function mostrar() {
    montar();
    dialogo.hidden = false;
    document.body.classList.add("con-remediacion");
    cerrar.focus();
  }

  function ocultar() {
    dialogo.hidden = true;
    document.body.classList.remove("con-remediacion");
    (disparadores[0] || abrir)?.focus?.();
  }

  disparadores.forEach((b) => b.addEventListener("click", mostrar));
  cerrar?.addEventListener("click", ocultar);
  botonTodo?.addEventListener("click", ejecutarTodo);
  dialogo?.addEventListener("click", (e) => {
    if (e.target === dialogo) ocultar();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !dialogo.hidden) ocultar();
  });

  /* ?remediar=1 abre el panel · ?remediar=1&ejecutar=todo lo resuelve de corrido */
  const params = new URLSearchParams(location.search);
  if (params.get("remediar") === "1") {
    const arrancar = async () => {
      mostrar();
      if (params.get("ejecutar") === "todo") {
        await new Promise((r) => setTimeout(r, 350));
        await ejecutarTodo();
        if (params.get("ver") === "mapa") {
          await new Promise((r) => setTimeout(r, 500));
          ocultar();
        }
      }
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => setTimeout(arrancar, 500));
    } else {
      setTimeout(arrancar, 500);
    }
  }
})();
