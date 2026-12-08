/* =============================================================================
   Atlas 3D · escena de red con proyección en canvas
   Sin dependencias. Lee window.ATLAS (zonas, nodos, enlaces).
   Arrastra el fondo para orbitar · rueda para acercar · arrastra un nodo para moverlo
   clic en nodo o enlace para ver su detalle.
   ========================================================================== */

(function () {
  "use strict";

  const { ZONAS, NODOS, ENLACES, TIPOS_ENLACE } = window.ATLAS;

  const $ = (s, c = document) => c.querySelector(s);
  const overlay = $("#escena3d");
  const lienzo = $("#escena3d-lienzo");
  const ctx = lienzo.getContext("2d");
  const panel = $("#escena3d-panel");
  const botonTrafico = $("#escena3d-trafico");
  const botonVista = $("#escena3d-reset");
  const zoomEtiqueta = $("#escena3d-zoom");

  if (!overlay || !lienzo) return;

  /* ---------------------------------------------------------------- estado */

  const cam = { theta: 0.62, phi: 0.9, dist: 8.5, fov: 620 };
  const camInicial = { ...cam };
  let trafico = true;
  let seleccion = null;
  let arrastre = null;
  let dpr = Math.min(2, window.devicePixelRatio || 1);
  let ancho = 0;
  let alto = 0;
  let punteros = new Map();
  let pinchando = false;
  let distanciaPinch = 0;

  const ALTURAS = {
    firewall: 0.62, switch: 0.34, punto_acceso: 0.26, router: 0.42,
    internet: 0.5, nube: 0.46, usuarios: 0.3, servidor: 0.5,
  };

  const COLOR_ZONA = new Map(ZONAS.map((z) => [z.id, z.color]));
  const COLOR_ENLACE = {
    wan: TIPOS_ENLACE.wan.color,
    internet: TIPOS_ENLACE.internet.color,
    trunk: TIPOS_ENLACE.trunk.color,
    nube: TIPOS_ENLACE.nube.color,
    lan: TIPOS_ENLACE.lan.color,
  };

  // mundo: centrado en el mapa 1280×820, escala 1 unidad = 110 px
  const ESCALA = 110;
  const nodos = NODOS.map((n) => ({
    ...n,
    wx: (n.x - 640) / ESCALA,
    wz: (n.y - 410) / ESCALA,
    wy: ALTURAS[n.icono] ?? 0.35,
    alto: ALTURAS[n.icono] ?? 0.35,
  }));
  const porId = new Map(nodos.map((n) => [n.id, n]));

  /* ---------------------------------------------------------------- cámara */

  function proyectar(p) {
    const ct = Math.cos(cam.theta), st = Math.sin(cam.theta);
    let x = p.x * ct - p.z * st;
    let z = p.x * st + p.z * ct;
    let y = p.y;
    const cp = Math.cos(cam.phi), sp = Math.sin(cam.phi);
    const y2 = y * cp - z * sp;
    const z2 = y * sp + z * cp;
    const zc = z2 + cam.dist;
    if (zc <= 0.2) return null;
    const f = cam.fov / zc;
    return { x: ancho / 2 + x * f, y: alto / 2 - y2 * f + 30, z: zc, s: f };
  }

  function desproyectarPlano(dx, dy) {
    // desplazamiento aproximado en el plano del suelo
    const escala = cam.fov / cam.dist;
    const ct = Math.cos(-cam.theta), st = Math.sin(-cam.theta);
    const ax = dx / escala;
    const az = dy / escala / Math.max(0.25, Math.cos(cam.phi));
    return { dx: ax * ct - az * st, dz: ax * st + az * ct };
  }

  /* ---------------------------------------------------------------- dibujo */

  function ajustarLienzo() {
    const r = lienzo.getBoundingClientRect();
    ancho = Math.max(1, r.width);
    alto = Math.max(1, r.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    lienzo.width = Math.round(ancho * dpr);
    lienzo.height = Math.round(alto * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function pintaFondo() {
    const g = ctx.createLinearGradient(0, 0, 0, alto);
    g.addColorStop(0, "#f8fafc");
    g.addColorStop(1, "#eef3f8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ancho, alto);

    // rejilla del suelo
    ctx.strokeStyle = "rgba(16, 33, 58, 0.07)";
    ctx.lineWidth = 1;
    for (let i = -8; i <= 8; i++) {
      const a = proyectar({ x: i, y: 0, z: -6 });
      const b = proyectar({ x: i, y: 0, z: 6 });
      const c = proyectar({ x: -8, y: 0, z: i });
      const d = proyectar({ x: 8, y: 0, z: i });
      if (a && b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      if (c && d) { ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke(); }
    }
  }

  function pintaZonas() {
    for (const z of ZONAS) {
      const x0 = (z.x - 640) / ESCALA, x1 = (z.x + z.w - 640) / ESCALA;
      const z0 = (z.y - 410) / ESCALA, z1 = (z.y + z.h - 410) / ESCALA;
      const esquinas = [
        proyectar({ x: x0, y: 0, z: z0 }),
        proyectar({ x: x1, y: 0, z: z0 }),
        proyectar({ x: x1, y: 0, z: z1 }),
        proyectar({ x: x0, y: 0, z: z1 }),
      ];
      if (esquinas.some((p) => !p)) continue;
      ctx.beginPath();
      ctx.moveTo(esquinas[0].x, esquinas[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(esquinas[i].x, esquinas[i].y);
      ctx.closePath();
      ctx.fillStyle = hexAlpha(z.color, 0.09);
      ctx.fill();
      ctx.strokeStyle = hexAlpha(z.color, 0.45);
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);

      const centro = proyectar({ x: (x0 + x1) / 2, y: 0, z: z0 + 0.12 });
      if (centro) {
        ctx.font = "600 11px ui-sans-serif, system-ui, sans-serif";
        ctx.fillStyle = hexAlpha(z.color, 0.85);
        ctx.textAlign = "center";
        ctx.fillText(z.nombre.toUpperCase(), centro.x, centro.y);
      }
    }
  }

  function hexAlpha(hex, a) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
  }

  function pintaEnlaces(t) {
    const lista = ENLACES.map((e) => {
      const a = porId.get(e.de), b = porId.get(e.a);
      const pa = proyectar({ x: a.wx, y: a.wy * 0.55, z: a.wz });
      const pb = proyectar({ x: b.wx, y: b.wy * 0.55, z: b.wz });
      return { e, a, b, pa, pb, z: ((pa?.z || 0) + (pb?.z || 0)) / 2 };
    }).filter((x) => x.pa && x.pb).sort((x, y) => y.z - x.z);

    for (const { e, pa, pb } of lista) {
      const activo = seleccion && (e.de === seleccion || e.a === seleccion);
      const color = COLOR_ENLACE[e.tipo] || "#6b7c93";
      ctx.strokeStyle = activo ? color : hexAlpha(color, 0.55);
      ctx.lineWidth = activo ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();

      if (!trafico) continue;
      const fase = (t * 0.00018 + (e.de.charCodeAt(0) + e.a.charCodeAt(0)) * 0.07) % 1;
      const px = pa.x + (pb.x - pa.x) * fase;
      const py = pa.y + (pb.y - pa.y) * fase;
      ctx.beginPath();
      ctx.arc(px, py, activo ? 3.2 : 2.4, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
    return lista;
  }

  function pintaNodo(n) {
    const base = proyectar({ x: n.wx, y: 0, z: n.wz });
    const tope = proyectar({ x: n.wx, y: n.wy, z: n.wz });
    if (!base || !tope) return null;

    const s = Math.min(0.34, 0.2 + n.wy * 0.16);
    const esquinas = [
      { x: n.wx - s, z: n.wz - s }, { x: n.wx + s, z: n.wz - s },
      { x: n.wx + s, z: n.wz + s }, { x: n.wx - s, z: n.wz + s },
    ];
    const abajo = esquinas.map((p) => proyectar({ x: p.x, y: 0, z: p.z }));
    const arriba = esquinas.map((p) => proyectar({ x: p.x, y: n.wy, z: p.z }));

    const color = COLOR_ZONA.get(n.zona) || "#0f5c4f";
    const sel = seleccion === n.id;

    // caras laterales
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      if (!abajo[i] || !abajo[j] || !arriba[i] || !arriba[j]) continue;
      ctx.beginPath();
      ctx.moveTo(abajo[i].x, abajo[i].y);
      ctx.lineTo(abajo[j].x, abajo[j].y);
      ctx.lineTo(arriba[j].x, arriba[j].y);
      ctx.lineTo(arriba[i].x, arriba[i].y);
      ctx.closePath();
      ctx.fillStyle = hexAlpha(color, sel ? 0.55 : 0.3);
      ctx.fill();
    }

    // tapa
    if (arriba.every(Boolean)) {
      ctx.beginPath();
      ctx.moveTo(arriba[0].x, arriba[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(arriba[i].x, arriba[i].y);
      ctx.closePath();
      ctx.fillStyle = hexAlpha(color, sel ? 0.9 : 0.62);
      ctx.fill();
      ctx.strokeStyle = sel ? color : hexAlpha(color, 0.75);
      ctx.lineWidth = sel ? 2.2 : 1.2;
      ctx.stroke();
    }

    // etiqueta sobre el centro de la tapa, sin tapar otras etiquetas
    const f = Math.min(1.15, Math.max(0.8, tope.s / 70));
    ctx.font = `600 ${Math.round(11 * f)}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = "center";
    const texto = n.nombre.length > 24 ? n.nombre.slice(0, 23) + "…" : n.nombre;
    const med = ctx.measureText(texto).width;
    const caja = { x: tope.x - med / 2 - 5, y: tope.y - 34, w: med + 10, h: 16 };

    const choca = etiquetasDibujadas.some(
      (r) => caja.x < r.x + r.w && caja.x + caja.w > r.x && caja.y < r.y + r.h && caja.y + caja.h > r.y,
    );

    if (sel || !choca) {
      etiquetasDibujadas.push(caja);
      ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
      ctx.fillRect(caja.x, caja.y, caja.w, caja.h);
      ctx.strokeStyle = sel ? color : "rgba(16, 33, 58, 0.16)";
      ctx.lineWidth = 1;
      ctx.strokeRect(caja.x, caja.y, caja.w, caja.h);
      ctx.fillStyle = "#0e1b2e";
      ctx.fillText(texto, tope.x, caja.y + 12);

      if (n.riesgo) {
        const bx = caja.x + caja.w + 10;
        const by = caja.y + 8;
        ctx.beginPath();
        ctx.arc(bx, by, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#c62f2a";
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.font = "700 8px ui-sans-serif, system-ui, sans-serif";
        ctx.fillText(n.riesgo, bx, by + 3);
      }
    }

    return { n, x: tope.x, y: tope.y, alto: arriba[0].y, base: base.y, s };
  }

  /* ---------------------------------------------------------------- panel */

  function pintarPanel(n) {
    if (!n) {
      panel.hidden = true;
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
    panel.querySelector(".e3-cerrar").addEventListener("click", () => {
      seleccion = null;
      pintarPanel(null);
    });
  }

  function pintarPanelEnlace(e) {
    const a = porId.get(e.de), b = porId.get(e.a);
    panel.hidden = false;
    panel.innerHTML = `
      <header class="e3-panel-cabeza">
        <span class="e3-punto" style="background:${COLOR_ENLACE[e.tipo] || "#6b7c93"}"></span>
        <div><small>Enlace</small><b>${a.nombre} → ${b.nombre}</b></div>
        <button type="button" class="e3-cerrar" aria-label="Cerrar">✕</button>
      </header>
      <dl class="e3-ficha">
        <div><dt>Tipo</dt><dd>${(TIPOS_ENLACE[e.tipo] || {}).nombre || e.tipo}</dd></div>
        <div><dt>Transporta</dt><dd>${e.etiqueta || "—"}</dd></div>
      </dl>`;
    panel.querySelector(".e3-cerrar").addEventListener("click", () => {
      seleccion = null;
      pintarPanel(null);
    });
  }

  /* ---------------------------------------------------------------- bucle */

  let nodosPantalla = [];
  let etiquetasDibujadas = [];
  let enlacesPantalla = [];
  let ultimo = 0;

  function frame(t) {
    if (overlay.hidden) {
      requestAnimationFrame(frame);
      return;
    }
    if (!ultimo) ultimo = t;
    ultimo = t;

    pintaFondo();
    pintaZonas();

    const lista = pintaEnlaces(t);
    enlacesPantalla = lista.map(({ e, pa, pb }) => ({ e, pa, pb }));

    const dibujados = [];
    for (const n of nodos) {
      const p = proyectar({ x: n.wx, y: n.wy, z: n.wz });
      if (p) dibujados.push({ n, z: p.z });
    }
    dibujados.sort((a, b) => b.z - a.z);
    nodosPantalla = [];
    etiquetasDibujadas = [];
    for (const { n } of dibujados) {
      const info = pintaNodo(n);
      if (info) nodosPantalla.push(info);
    }

    requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------- interacción */

  function pos(e) {
    const r = lienzo.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function nodoEn(p) {
    let mejor = null;
    for (const n of nodosPantalla) {
      const dx = p.x - n.x, dy = p.y - n.y;
      if (Math.hypot(dx, dy) < 30 && (!mejor || n.z < mejor.z)) mejor = n;
    }
    return mejor;
  }

  function enlaceEn(p) {
    let mejor = null;
    let dmin = 7;
    for (const { e, pa, pb } of enlacesPantalla) {
      const d = distanciaSegmento(p, pa, pb);
      if (d < dmin) { dmin = d; mejor = e; }
    }
    return mejor;
  }

  function distanciaSegmento(p, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const l2 = dx * dx + dy * dy;
    if (!l2) return Math.hypot(p.x - a.x, p.y - a.y);
    let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  }

  lienzo.addEventListener("pointerdown", (e) => {
    lienzo.setPointerCapture(e.pointerId);
    punteros.set(e.pointerId, pos(e));
    if (punteros.size === 2) {
      const [a, b] = [...punteros.values()];
      pinchando = true;
      distanciaPinch = Math.hypot(a.x - b.x, a.y - b.y);
      return;
    }
    const p = pos(e);
    const nodo = nodoEn(p);
    arrastre = nodo
      ? { tipo: "nodo", nodo: nodo.n, inicio: p, original: { wx: nodo.n.wx, wz: nodo.n.wz }, movido: false }
      : { tipo: "camara", inicio: p, theta: cam.theta, phi: cam.phi, movido: false };
    lienzo.style.cursor = "grabbing";
  });

  lienzo.addEventListener("pointermove", (e) => {
    if (!punteros.has(e.pointerId)) {
      const p = pos(e);
      lienzo.style.cursor = nodoEn(p) ? "grab" : "default";
      return;
    }
    punteros.set(e.pointerId, pos(e));

    if (pinchando && punteros.size === 2) {
      const [a, b] = [...punteros.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (distanciaPinch > 0) {
        cam.dist = Math.min(26, Math.max(5, cam.dist * (distanciaPinch / d)));
        actualizarZoom();
      }
      distanciaPinch = d;
      return;
    }

    if (!arrastre) return;
    const p = pos(e);
    const dx = p.x - arrastre.inicio.x;
    const dy = p.y - arrastre.inicio.y;
    if (Math.hypot(dx, dy) > 3) arrastre.movido = true;

    if (arrastre.tipo === "camara") {
      cam.theta = arrastre.theta - dx * 0.006;
      cam.phi = Math.min(1.45, Math.max(0.25, arrastre.phi - dy * 0.005));
    } else {
      const d = desproyectarPlano(dx, dy);
      arrastre.nodo.wx = arrastre.original.wx + d.dx;
      arrastre.nodo.wz = arrastre.original.wz + d.dz;
    }
  });

  function soltar(e) {
    if (punteros.has(e.pointerId)) punteros.delete(e.pointerId);
    if (punteros.size < 2) pinchando = false;
    lienzo.style.cursor = "grab";

    if (!arrastre) return;
    if (!arrastre.movido) {
      const p = pos(e);
      if (arrastre.tipo === "nodo") {
        seleccion = arrastre.nodo.id;
        pintarPanel(arrastre.nodo);
      } else {
        const enlace = enlaceEn(p);
        if (enlace) { seleccion = enlace.de; pintarPanelEnlace(enlace); }
        else { seleccion = null; pintarPanel(null); }
      }
    }
    arrastre = null;
  }

  lienzo.addEventListener("pointerup", soltar);
  lienzo.addEventListener("pointercancel", soltar);

  lienzo.addEventListener("wheel", (e) => {
    e.preventDefault();
    cam.dist = Math.min(26, Math.max(5, cam.dist + (e.deltaY > 0 ? 0.6 : -0.6)));
    actualizarZoom();
  }, { passive: false });

  function actualizarZoom() {
    if (zoomEtiqueta) zoomEtiqueta.textContent = `${Math.round((8.5 / cam.dist) * 100)}%`;
  }

  /* ---------------------------------------------------------------- controles */

  document.querySelectorAll("#escena3d-abrir, [data-abrir-3d]").forEach((b) =>
    b.addEventListener("click", abrir),
  );
  construirLeyenda();
  $("#escena3d-cerrar")?.addEventListener("click", cerrar);
  botonVista?.addEventListener("click", () => {
    Object.assign(cam, camInicial);
    nodos.forEach((n) => {
      n.wx = (n.x - 640) / ESCALA;
      n.wz = (n.y - 410) / ESCALA;
    });
    seleccion = null;
    pintarPanel(null);
    actualizarZoom();
  });

  botonTrafico?.addEventListener("click", () => {
    trafico = !trafico;
    botonTrafico.setAttribute("aria-pressed", String(trafico));
  });

  $("#escena3d-menos")?.addEventListener("click", () => {
    cam.dist = Math.min(26, cam.dist + 0.8);
    actualizarZoom();
  });
  $("#escena3d-mas")?.addEventListener("click", () => {
    cam.dist = Math.max(5, cam.dist - 0.8);
    actualizarZoom();
  });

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

  function abrir() {
    overlay.hidden = false;
    document.body.classList.add("con-escena3d");
    ajustarLienzo();
    actualizarZoom();
    if (!overlay.dataset.listo) {
      overlay.dataset.listo = "1";
      requestAnimationFrame(frame);
    }
    $("#escena3d-cerrar")?.focus();
  }

  function cerrar() {
    overlay.hidden = true;
    document.body.classList.remove("con-escena3d");
    $("#escena3d-abrir")?.focus();
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !overlay.hidden) cerrar();
  });

  window.addEventListener("resize", () => {
    if (!overlay.hidden) ajustarLienzo();
  });

  /* ?3d=1 abre la escena directamente (útil para demos y capturas) */
  if (new URLSearchParams(location.search).get("3d") === "1") {
    window.addEventListener("load", () => setTimeout(abrir, 400));
  }

  /* arranque diferido: el canvas necesita tamaño real */
  requestAnimationFrame(() => {
    ajustarLienzo();
    actualizarZoom();
    if (!overlay.hidden) requestAnimationFrame(frame);
  });
})();
