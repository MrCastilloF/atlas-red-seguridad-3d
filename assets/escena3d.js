/* =============================================================================
   Atlas 3D · profundidad ligera sobre el mapa original
   No redibuja nada: clona el SVG real del mapa (mismas cajas, mismos nombres,
   mismas posiciones) y lo separa en capas con un parallax mínimo.
   ========================================================================== */

(function () {
  "use strict";

  const { NODOS, ENLACES, ZONAS, TIPOS_ENLACE } = window.ATLAS;
  const $ = (s, c = document) => c.querySelector(s);

  const overlay = $("#escena3d");
  const escena = $("#e3-escena");
  const lienzo = $("#escena3d-lienzo");
  const panel = $("#escena3d-panel");
  const zoomEtiqueta = $("#escena3d-zoom");
  const botonProfundidad = $("#escena3d-profundidad");

  if (!overlay || !escena) return;

  const estado = { escala: 1, profundidad: true, montado: false };
  const porId = new Map(NODOS.map((n) => [n.id, n]));

  const CAPAS = [
    { clase: "capa-zonas", z: 0, oculta: [".enlaces", ".nodos", ".titulos-zona"] },
    { clase: "capa-enlaces", z: 9, oculta: [".zonas", ".nodos", ".titulos-zona"] },
    { clase: "capa-nodos", z: 20, oculta: [".zonas", ".enlaces", ".titulos-zona"] },
    { clase: "capa-titulos", z: 30, oculta: [".zonas", ".enlaces", ".nodos"] },
  ];

  /* ---------------------------------------------------------------- montaje */

  function montar() {
    if (estado.montado) return;
    const original = $("#mapa-svg");
    if (!original) return;

    escena.innerHTML = "";
    for (const capa of CAPAS) {
      const clon = original.cloneNode(true);
      clon.removeAttribute("id");
      clon.setAttribute("aria-hidden", "true");
      clon.classList.add("capa-svg", capa.clase);
      for (const sel of capa.oculta) {
        clon.querySelectorAll(sel).forEach((el) => el.remove());
      }
      const marco = document.createElement("div");
      marco.className = `e3-capa ${capa.clase}`;
      marco.style.setProperty("--z", `${capa.z}px`);
      marco.appendChild(clon);
      escena.appendChild(marco);

      if (capa.clase === "capa-nodos") {
        clon.querySelectorAll(".nodo").forEach((g) => {
          const id = g.getAttribute("data-nodo");
          g.style.cursor = "pointer";
          g.addEventListener("click", () => {
            const n = porId.get(id);
            if (n) pintarPanel(n);
          });
        });
      }
    }

    estado.montado = true;
    aplicarProfundidad();
    aplicarEscala();
  }

  function construirLeyenda() {
    const caja = $("#escena3d-leyenda");
    if (!caja) return;
    const zonas = ZONAS.map(
      (z) => `<span class="e3-item"><i style="background:${z.color}"></i>${z.nombre}</span>`,
    ).join("");
    const enlaces = Object.values(TIPOS_ENLACE)
      .map((x) => `<span class="e3-item"><i class="linea" style="background:${x.color}"></i>${x.nombre}</span>`)
      .join("");
    caja.innerHTML = `<div class="e3-grupo"><b>Zonas</b>${zonas}</div><div class="e3-grupo"><b>Enlaces</b>${enlaces}</div>`;
  }

  /* ---------------------------------------------------------------- panel */

  function pintarPanel(n) {
    if (!n) {
      panel.hidden = true;
      panel.innerHTML = "";
      return;
    }
    const zona = ZONAS.find((z) => z.id === n.zona);
    const rel = ENLACES.filter((e) => e.de === n.id || e.a === n.id);
    panel.hidden = false;
    panel.innerHTML = `
      <header class="e3-panel-cabeza">
        <span class="e3-punto" style="background:${zona.color}"></span>
        <div><small>${zona.nombre}</small><b>${n.nombre}</b></div>
        <button type="button" class="e3-cerrar" aria-label="Cerrar">✕</button>
      </header>
      <p class="e3-rol">${n.rol}</p>
      <dl class="e3-ficha">${(n.ficha || []).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
      <p class="e3-sub">Conexiones (${rel.length})</p>
      <div class="e3-chips">${rel.map((e) => {
        const otro = e.de === n.id ? porId.get(e.a) : porId.get(e.de);
        return `<span class="e3-chip">${e.de === n.id ? "→" : "←"} ${otro.nombre}${e.etiqueta ? " · " + e.etiqueta : ""}</span>`;
      }).join("")}</div>`;
    panel.querySelector(".e3-cerrar").addEventListener("click", () => pintarPanel(null));
  }

  /* ---------------------------------------------------------------- profundidad */

  const REPOSO = { rx: 1.6, ry: -2.6 };
  let objetivo = { ...REPOSO };
  let actual = { rx: 0, ry: 0 };
  let animando = false;

  function animar() {
    const suave = 0.12;
    actual.rx += (objetivo.rx - actual.rx) * suave;
    actual.ry += (objetivo.ry - actual.ry) * suave;
    aplicarTransformacion();
    const quieto = Math.abs(objetivo.rx - actual.rx) < 0.01 && Math.abs(objetivo.ry - actual.ry) < 0.01;
    if (quieto) {
      animando = false;
      return;
    }
    requestAnimationFrame(animar);
  }

  function aplicarTransformacion() {
    escena.style.transform =
      `rotateX(${actual.rx.toFixed(2)}deg) rotateY(${actual.ry.toFixed(2)}deg) scale(${estado.escala})`;
  }

  function inclinar(e) {
    if (!estado.profundidad) return;
    const r = lienzo.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    objetivo.ry = nx * 7;   // grados máximos
    objetivo.rx = -ny * 5.5;
    if (!animando) {
      animando = true;
      requestAnimationFrame(animar);
    }
  }

  function centrar() {
    objetivo = estado.profundidad ? { ...REPOSO } : { rx: 0, ry: 0 };
    if (!animando) {
      animando = true;
      requestAnimationFrame(animar);
    }
  }

  lienzo.addEventListener("pointermove", inclinar);
  lienzo.addEventListener("pointerleave", centrar);

  /* ---------------------------------------------------------------- controles */

  function aplicarProfundidad() {
    escena.classList.toggle("sin-profundidad", !estado.profundidad);
    botonProfundidad?.setAttribute("aria-pressed", String(estado.profundidad));
    centrar();
  }

  function aplicarEscala() {
    if (zoomEtiqueta) zoomEtiqueta.textContent = `${Math.round(estado.escala * 100)}%`;
    if (!animando) {
      animando = true;
      requestAnimationFrame(animar);
    }
  }

  $("#escena3d-reset")?.addEventListener("click", () => {
    estado.escala = 1;
    aplicarEscala();
    centrar();
  });

  $("#escena3d-menos")?.addEventListener("click", () => {
    estado.escala = Math.max(0.8, estado.escala - 0.08);
    aplicarEscala();
  });

  $("#escena3d-mas")?.addEventListener("click", () => {
    estado.escala = Math.min(1.35, estado.escala + 0.08);
    aplicarEscala();
  });

  botonProfundidad?.addEventListener("click", () => {
    estado.profundidad = !estado.profundidad;
    aplicarProfundidad();
  });

  /* ---------------------------------------------------------------- abrir/cerrar */

  function abrir() {
    overlay.hidden = false;
    document.body.classList.add("con-escena3d");
    montar();
    construirLeyenda();
    centrar();
    $("#escena3d-cerrar")?.focus();
  }

  function cerrar() {
    overlay.hidden = true;
    document.body.classList.remove("con-escena3d");
    pintarPanel(null);
    document.querySelectorAll("#escena3d-abrir, [data-abrir-3d]").forEach((b) => b.focus());
  }

  document.querySelectorAll("#escena3d-abrir, [data-abrir-3d]").forEach((b) =>
    b.addEventListener("click", abrir),
  );
  $("#escena3d-cerrar")?.addEventListener("click", cerrar);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !overlay.hidden) cerrar();
  });

  // ?3d=1 abre directo
  if (new URLSearchParams(location.search).get("3d") === "1") {
    window.addEventListener("load", () => setTimeout(abrir, 400));
  }
})();
