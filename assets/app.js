/* =============================================================================
   Atlas · Red y seguridad Fortinet — comportamiento de la demo
   Sin dependencias. Se ejecuta como script clásico para funcionar también
   abriendo index.html directamente (file://).
   ========================================================================== */

(function () {
  "use strict";

  const { META, ZONAS, NODOS, ENLACES, TIPOS_ENLACE, RIESGOS, BOM, FILTROS } = window.ATLAS;

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const NS = "http://www.w3.org/2000/svg";

  const estado = {
    filtro: "todo",
    seleccion: null,
    flujos: true,
    etiquetas: false,
    panel: true,
    tipoBom: "todo",
  };

  const zonaPorId = new Map(ZONAS.map((z) => [z.id, z]));
  const nodoPorId = new Map(NODOS.map((n) => [n.id, n]));
  const riesgoPorId = new Map(RIESGOS.map((r) => [r.id, r]));

  const COLOR_ENLACE = {
    wan: TIPOS_ENLACE.wan.color,
    internet: TIPOS_ENLACE.internet.color,
    trunk: TIPOS_ENLACE.trunk.color,
    nube: TIPOS_ENLACE.nube.color,
    lan: TIPOS_ENLACE.lan.color,
  };

  /* ---------------------------------------------------------------- utilidades */

  function svg(tag, attrs = {}, texto) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined) continue;
      el.setAttribute(k, String(v));
    }
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function html(tag, attrs = {}, texto) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else el.setAttribute(k, v);
    }
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function icono(nombre, tamano = 24) {
    const s = svg("svg", { width: tamano, height: tamano, "aria-hidden": "true" });
    s.appendChild(svg("use", { href: `#i-${nombre}` }));
    return s;
  }

  function curva(a, b) {
    const x1 = a.x, y1 = a.y, x2 = b.x, y2 = b.y;
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const off = Math.min(46, Math.max(16, len * 0.16));
    const mx = (x1 + x2) / 2 - (dy / len) * off;
    const my = (y1 + y2) / 2 + (dx / len) * off;
    const d = `M ${x1} ${y1} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2} ${y2}`;
    const px = (x1 + 2 * mx + x2) / 4;
    const py = (y1 + 2 * my + y2) / 4;
    return { d, mx: px, my: py };
  }

  /* ---------------------------------------------------------------- cifras */

  function pintarCifras() {
    const unidades = BOM.reduce((t, l) => t + l.cant, 0);
    const valores = {
      zonas: ZONAS.length,
      nodos: NODOS.length,
      enlaces: ENLACES.length,
      bom: BOM.length,
      unidades,
      riesgos: RIESGOS.length,
    };
    $$("[data-cifra]").forEach((el) => {
      el.textContent = valores[el.dataset.cifra] ?? 0;
    });
    const esc = $("#escenario");
    const pie = $("#pie-escenario");
    if (esc) esc.textContent = META.escenario;
    if (pie) pie.textContent = META.escenario;
  }

  /* ---------------------------------------------------------------- mapa */

  const mapa = { svg: null, zonas: new Map(), nodos: new Map(), enlaces: new Map() };

  function pintarMapa() {
    const raiz = $("#mapa-svg");
    mapa.svg = raiz;
    raiz.classList.add("mapax");
    raiz.innerHTML = "";

    // 1. fondos de zona
    const gZonas = svg("g", { class: "zonas" });
    ZONAS.forEach((z) => {
      const g = svg("g", { class: "zona", "data-zona": z.id, style: `color:${z.color}` });
      g.appendChild(svg("rect", { class: "fondo", x: z.x, y: z.y, width: z.w, height: z.h, rx: 22 }));
      gZonas.appendChild(g);
      mapa.zonas.set(z.id, g);
    });
    raiz.appendChild(gZonas);

    // 2. enlaces
    const gEnlaces = svg("g", { class: "enlaces" });
    ENLACES.forEach((e, i) => {
      const a = nodoPorId.get(e.de);
      const b = nodoPorId.get(e.a);
      const { d, mx, my } = curva(a, b);
      const color = COLOR_ENLACE[e.tipo] || "#7b8ca3";
      const g = svg("g", { class: "enlace-g", "data-enlace": i, style: `color:${color}` });

      const base = svg("path", { class: "enlace", d, "data-de": e.de, "data-a": e.a });
      const flujo = svg("path", { class: "flujo", d, id: `flujo-${i}` });
      g.appendChild(base);
      g.appendChild(flujo);

      // paquete: arranca sobre el equipo origen, así un fallo de SMIL no deja puntos sueltos
      const paquete = svg("circle", { class: "paquete", r: 2.9, cx: a.x, cy: a.y, fill: color });
      const motion = svg("animateMotion", {
        dur: `${(3.4 + (i % 4) * 0.35).toFixed(2)}s`,
        repeatCount: "indefinite",
        begin: `${(i * 0.28).toFixed(2)}s`,
        rotate: "auto",
      });
      const mpath = svg("mpath", {});
      mpath.setAttribute("href", `#flujo-${i}`);
      mpath.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", `#flujo-${i}`);
      motion.appendChild(mpath);
      paquete.appendChild(motion);
      g.appendChild(paquete);

      const etiqueta = svg("text", { class: "etiqueta", x: mx.toFixed(1), y: (my - 8).toFixed(1), "text-anchor": "middle" }, e.etiqueta || "");
      g.appendChild(etiqueta);

      gEnlaces.appendChild(g);
      mapa.enlaces.set(i, { g, base, flujo, etiqueta, de: e.de, a: e.a });
    });
    raiz.appendChild(gEnlaces);

    // 3. nodos
    const gNodos = svg("g", { class: "nodos" });
    NODOS.forEach((n) => {
      const z = zonaPorId.get(n.zona);
      const g = svg("g", {
        class: "nodo",
        "data-nodo": n.id,
        tabindex: "0",
        role: "button",
        "aria-label": `${n.nombre}. ${n.rol}`,
        style: `color:${z.color}`,
        transform: `translate(${n.x} ${n.y})`,
      });
      const W = 196, H = 64;
      g.appendChild(svg("rect", { class: "halo", x: -W / 2 - 5, y: -H / 2 - 5, width: W + 10, height: H + 10, rx: 18 }));
      g.appendChild(svg("rect", { class: "tarjeta", x: -W / 2, y: -H / 2, width: W, height: H, rx: 14 }));
      g.appendChild(svg("rect", { class: "marca-zona", x: -W / 2, y: -H / 2 + 14, width: 3, height: H - 28, rx: 2 }));

      const uso = svg("use", { href: `#i-${n.icono}`, x: -W / 2 + 16, y: -14, width: 28, height: 28 });
      uso.setAttribute("class", "icono");
      g.appendChild(uso);

      g.appendChild(svg("text", { class: "nombre", x: -W / 2 + 54, y: -4 }, n.nombre));
      g.appendChild(svg("text", { class: "rol", x: -W / 2 + 54, y: 13 }, n.rol.length > 34 ? n.rol.slice(0, 33) + "…" : n.rol));

      if (n.riesgo) {
        const badge = svg("g", { class: "badge-riesgo", transform: `translate(${W / 2 - 10} ${-H / 2 + 4})` });
        badge.appendChild(svg("circle", { r: 11 }));
        badge.appendChild(svg("text", { "text-anchor": "middle", y: 3 }, n.riesgo));
        g.appendChild(badge);
      }

      g.addEventListener("click", () => seleccionar(n.id, { saltar: true }));
      g.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); seleccionar(n.id, { saltar: true }); }
      });
      g.addEventListener("pointerenter", (ev) => mostrarTooltip(ev, n));
      g.addEventListener("pointermove", moverTooltip);
      g.addEventListener("pointerleave", ocultarTooltip);

      gNodos.appendChild(g);
      mapa.nodos.set(n.id, g);
    });
    raiz.appendChild(gNodos);

    // 4. títulos de zona por encima de enlaces, con fondo opaco
    const gTitulos = svg("g", { class: "titulos-zona" });
    ZONAS.forEach((z) => {
      const g = svg("g", { style: `color:${z.color}` });
      const texto = svg("text", { class: "titulo-zona", x: z.x + 26, y: z.y + 24 }, z.nombre.toUpperCase());
      g.appendChild(texto);
      gTitulos.appendChild(g);
      raiz.appendChild(gTitulos);
      const caja = texto.getBBox();
      const fondo = svg("rect", {
        class: "titulo-fondo",
        x: (caja.x - 10).toFixed(1),
        y: (caja.y - 5).toFixed(1),
        width: (caja.width + 20).toFixed(1),
        height: (caja.height + 10).toFixed(1),
        rx: 7,
      });
      g.insertBefore(fondo, texto);
    });
    raiz.appendChild(gTitulos);
  }

  /* ---------------------------------------------------------------- tooltip */

  const tooltip = $("#tooltip");

  function mostrarTooltip(ev, n) {
    if (window.matchMedia("(hover: none)").matches) return;
    tooltip.innerHTML = "";
    const b = html("b", {}, n.nombre);
    tooltip.appendChild(b);
    tooltip.appendChild(document.createTextNode(n.rol));
    tooltip.hidden = false;
    moverTooltip(ev);
  }

  function moverTooltip(ev) {
    if (tooltip.hidden) return;
    tooltip.style.left = `${ev.clientX}px`;
    tooltip.style.top = `${ev.clientY - 14}px`;
  }

  function ocultarTooltip() { tooltip.hidden = true; }

  /* ---------------------------------------------------------------- panel */

  function relaciones(id) {
    return ENLACES.filter((e) => e.de === id || e.a === id).map((e) => {
      const otroId = e.de === id ? e.a : e.de;
      const otro = nodoPorId.get(otroId);
      return { otro, etiqueta: e.etiqueta, tipo: e.tipo, salida: e.de === id };
    });
  }

  function pintarPanel(id) {
    const cont = $("#panel-contenido");
    const vacio = $("#panel-vacio");
    if (!id) {
      cont.hidden = true;
      vacio.hidden = false;
      cont.innerHTML = "";
      return;
    }
    const n = nodoPorId.get(id);
    const z = zonaPorId.get(n.zona);
    vacio.hidden = true;
    cont.hidden = false;
    cont.innerHTML = "";

    const cabeza = html("div", { class: "panel-cabeza" });
    const cajaIcono = html("div", { class: "panel-icono" });
    cajaIcono.appendChild(icono(n.icono, 22));
    const bloque = html("div");
    bloque.appendChild(html("h3", {}, z.nombre));
    bloque.appendChild(html("b", {}, n.nombre));
    cabeza.appendChild(cajaIcono);
    cabeza.appendChild(bloque);
    cont.appendChild(cabeza);

    cont.appendChild(html("p", { class: "panel-rol" }, n.rol));

    if (n.ficha && n.ficha.length) {
      const dl = html("dl", { class: "ficha" });
      n.ficha.forEach(([k, v]) => {
        const fila = html("div");
        fila.appendChild(html("dt", {}, k));
        fila.appendChild(html("dd", {}, v));
        dl.appendChild(fila);
      });
      cont.appendChild(dl);
    }

    const rel = relaciones(id);
    cont.appendChild(html("p", { class: "panel-sub" }, `Conexiones (${rel.length})`));
    const chips = html("div", { class: "chips" });
    rel.forEach((r) => {
      const c = html("span", { class: "chip" }, `${r.salida ? "→" : "←"} ${r.otro.nombre}${r.etiqueta ? " · " + r.etiqueta : ""}`);
      chips.appendChild(c);
    });
    cont.appendChild(chips);

    if (n.riesgo && riesgoPorId.has(n.riesgo)) {
      const r = riesgoPorId.get(n.riesgo);
      const nota = html("p", { class: "panel-nota" });
      nota.innerHTML = `<b>${r.id} · ${r.titulo}.</b> ${r.texto}`;
      cont.appendChild(nota);
    }
  }

  function seleccionar(id, { saltar = false } = {}) {
    estado.seleccion = estado.seleccion === id ? null : id;
    mapa.nodos.forEach((g, nid) => g.classList.toggle("seleccionado", nid === estado.seleccion));
    const activo = estado.seleccion;
    mapa.enlaces.forEach((e) => {
      const toca = activo && (e.de === activo || e.a === activo);
      e.g.classList.toggle("destacado", !!toca);
    });
    pintarPanel(estado.seleccion);
    $(".escenario").classList.toggle("con-seleccion", !!estado.seleccion);
    if (activo && saltar) {
      const nodo = nodoPorId.get(activo);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      $("#mapa").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      if (window.matchMedia("(max-width: 760px)").matches) {
        $("#panel").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
      }
    }
  }

  /* ---------------------------------------------------------------- filtros */

  function aplicarFiltro(id) {
    estado.filtro = id;
    const def = FILTROS.find((f) => f.id === id) || FILTROS[0];
    const set = def.nodos ? new Set(def.nodos) : null;

    $$("#filtros .filtro").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filtro === id)));

    mapa.nodos.forEach((g, nid) => g.classList.toggle("atenuado", !!set && !set.has(nid)));

    mapa.enlaces.forEach((e) => {
      const activo = !set || (set.has(e.de) && set.has(e.a));
      e.g.classList.toggle("atenuado", !activo);
      e.base.classList.toggle("activo", activo && !!set);
    });

    ZONAS.forEach((z) => {
      const nodosZona = NODOS.filter((n) => n.zona === z.id).map((n) => n.id);
      const alguna = !set || nodosZona.some((n) => set.has(n));
      mapa.zonas.get(z.id).classList.toggle("atenuada", !alguna);
      mapa.zonas.get(z.id).classList.toggle("destacada", alguna && !!set);
    });
  }

  function pintarFiltros() {
    const cont = $("#filtros");
    cont.innerHTML = "";
    FILTROS.forEach((f, i) => {
      const b = html("button", { class: "filtro", type: "button", "data-filtro": f.id }, f.nombre);
      b.setAttribute("aria-pressed", String(i === 0));
      b.addEventListener("click", () => {
        aplicarFiltro(f.id);
        if (f.id === "riesgos") seleccionar("isp");
      });
      cont.appendChild(b);
    });
  }

  /* ---------------------------------------------------------------- interruptores */

  function pintarInterruptores() {
    const flujos = $("#toggle-flujos");
    const etiquetas = $("#toggle-etiquetas");
    const panel = $("#toggle-panel");

    const sincronizar = () => {
      flujos.setAttribute("aria-pressed", String(estado.flujos));
      etiquetas.setAttribute("aria-pressed", String(estado.etiquetas));
      panel.setAttribute("aria-pressed", String(estado.panel));
      mapa.svg.classList.toggle("sin-flujos", !estado.flujos);
      mapa.svg.classList.toggle("con-etiquetas", estado.etiquetas);
      $(".escenario").classList.toggle("sin-panel", !estado.panel);
    };

    flujos.addEventListener("click", () => { estado.flujos = !estado.flujos; sincronizar(); });
    etiquetas.addEventListener("click", () => { estado.etiquetas = !estado.etiquetas; sincronizar(); });
    panel.addEventListener("click", () => { estado.panel = !estado.panel; sincronizar(); });
    sincronizar();
  }

  /* ---------------------------------------------------------------- leyenda */

  function pintarLeyenda() {
    const cont = $("#leyenda");
    cont.innerHTML = "";

    const gZonas = html("div", { class: "leyenda-grupo" });
    gZonas.appendChild(html("h4", {}, "Zonas"));
    ZONAS.forEach((z) => {
      const item = html("span", { class: "leyenda-item", style: `color:${z.color}` });
      item.appendChild(html("span", { class: "cuadro" }));
      const txt = html("span", { style: "color:var(--txt-suave)" }, z.nombre);
      item.appendChild(txt);
      gZonas.appendChild(item);
    });
    cont.appendChild(gZonas);

    const gEnlaces = html("div", { class: "leyenda-grupo" });
    gEnlaces.appendChild(html("h4", {}, "Enlaces"));
    Object.entries(TIPOS_ENLACE).forEach(([, t]) => {
      const item = html("span", { class: "leyenda-item", style: `color:${t.color}` });
      item.appendChild(html("span", { class: "muestra" }));
      item.appendChild(html("span", { style: "color:var(--txt-suave)" }, t.nombre));
      gEnlaces.appendChild(item);
    });
    cont.appendChild(gEnlaces);

    const gRiesgo = html("div", { class: "leyenda-grupo" });
    gRiesgo.appendChild(html("h4", {}, "Riesgo"));
    const item = html("span", { class: "leyenda-item", style: "color:var(--peligro)" });
    item.innerHTML = '<span class="chip riesgo" style="padding:2px 8px">R#</span><span style="color:var(--txt-suave)">Riesgo declarado en el nodo</span>';
    gRiesgo.appendChild(item);
    cont.appendChild(gRiesgo);
  }

  /* ---------------------------------------------------------------- mapa móvil */

  function pintarMapaMovil() {
    const cont = $("#mapa-movil");
    cont.innerHTML = "";
    ZONAS.forEach((z, i) => {
      const nodos = NODOS.filter((n) => n.zona === z.id);
      const det = document.createElement("details");
      det.className = "zona-movil";
      if (i === 0) det.open = true;
      const sum = document.createElement("summary");
      sum.innerHTML = `<span class="muestra-zona" style="color:${z.color}"></span>${z.nombre}<span style="margin-left:8px;color:var(--muted);font-weight:400;font-size:12px">${nodos.length}</span>`;
      det.appendChild(sum);
      const ul = document.createElement("ul");
      nodos.forEach((n) => {
        const li = document.createElement("li");
        li.tabIndex = 0;
        li.setAttribute("role", "button");
        li.setAttribute("aria-label", `${n.nombre}. ${n.rol}`);
        li.appendChild(icono(n.icono, 22));
        const txt = document.createElement("div");
        txt.innerHTML = `<b>${n.nombre}</b><small>${n.rol}</small>`;
        li.appendChild(txt);
        if (n.riesgo) {
          const badge = document.createElement("span");
          badge.className = "mini-riesgo";
          badge.textContent = n.riesgo;
          li.appendChild(badge);
        } else {
          li.appendChild(document.createElement("span"));
        }
        const abrir = () => {
          const target = document.getElementById("mapa");
          target.scrollIntoView({ behavior: "smooth", block: "start" });
          seleccionar(n.id);
        };
        li.addEventListener("click", abrir);
        li.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); abrir(); }
        });
        ul.appendChild(li);
      });
      det.appendChild(ul);
      cont.appendChild(det);
    });
  }

  /* ---------------------------------------------------------------- BOM */

  function pintarBom() {
    const tbody = $("#tabla-bom tbody");
    const cont = $("#filtros-bom");
    tbody.innerHTML = "";

    const tipos = [
      ["todo", "Todo"],
      ["hardware", "Equipos"],
      ["servicio", "Suscripciones"],
      ["optica", "Óptica y PoE"],
    ];

    const render = (tipo) => {
      tbody.innerHTML = "";
      const filas = tipo === "todo" ? BOM : BOM.filter((l) => l.tipo === tipo);
      filas.forEach((l) => {
        const tr = document.createElement("tr");
        tr.innerHTML = `
          <td class="c-num">${l.n}</td>
          <td>${l.equipo}</td>
          <td><span class="sku">${l.sku}</span></td>
          <td class="desc">${l.desc}</td>
          <td class="c-cant">${l.cant}</td>`;
        tbody.appendChild(tr);
      });
    };

    cont.innerHTML = "";
    tipos.forEach(([id, nombre], i) => {
      const li = document.createElement("li");
      const b = html("button", { class: "filtro", type: "button" }, nombre);
      b.setAttribute("aria-pressed", String(i === 0));
      b.addEventListener("click", () => {
        estado.tipoBom = id;
        $$("#filtros-bom .filtro").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        render(id);
      });
      li.appendChild(b);
      cont.appendChild(li);
    });

    const resumen = $("#bom-resumen");
    const unidades = BOM.reduce((t, l) => t + l.cant, 0);
    const hardware = BOM.filter((l) => l.tipo === "hardware");
    const servicios = BOM.filter((l) => l.tipo === "servicio");
    const optica = BOM.filter((l) => l.tipo === "optica");
    [
      ["Líneas", BOM.length],
      ["Unidades", unidades],
      ["Equipos", hardware.reduce((t, l) => t + l.cant, 0)],
      ["Suscripciones", servicios.reduce((t, l) => t + l.cant, 0)],
      ["Óptica y PoE", optica.reduce((t, l) => t + l.cant, 0)],
    ].forEach(([k, v]) => {
      const p = html("span", { class: "pastilla" });
      p.innerHTML = `<b>${v}</b> ${k}`;
      resumen.appendChild(p);
    });

    render("todo");
  }

  /* ---------------------------------------------------------------- riesgos */

  function pintarRiesgos() {
    const cont = $("#riesgos-lista");
    cont.innerHTML = "";
    RIESGOS.forEach((r) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "riesgo-card";
      card.dataset.riesgo = r.id;
      card.innerHTML = `
        <span class="riesgo-id">${r.id}</span>
        <span class="riesgo-estado" data-estado="abierto">Abierto</span>
        <h3>${r.titulo}</h3>
        <p>${r.texto}</p>
        <span class="ver">${r.nodos.length ? "Ver el equipo en el mapa →" : "Sin equipo asociado en el mapa"}</span>`;
      card.addEventListener("click", () => {
        const destino = r.nodos[0];
        document.getElementById("mapa").scrollIntoView({ behavior: "smooth", block: "start" });
        if (destino) {
          estado.seleccion = null;
          seleccionar(destino);
        } else {
          aplicarFiltro("todo");
        }
      });
      cont.appendChild(card);
    });
  }

  /* ---------------------------------------------------------------- revelado */

  function activarRevelado() {
    if (!("IntersectionObserver" in window)) return;
    const objetivos = $$(".seccion-cabeza, .tablero, .bom-resumen, .tabla-wrap, .riesgo-card, .acerca > *");
    objetivos.forEach((el) => el.classList.add("revelar"));
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("visible"); obs.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    objetivos.forEach((el) => obs.observe(el));
  }

  /* ---------------------------------------------------------------- arranque */

  function iniciar() {
    pintarCifras();
    pintarMapa();
    pintarFiltros();
    pintarInterruptores();
    pintarLeyenda();
    pintarMapaMovil();
    pintarBom();
    pintarRiesgos();
    activarRevelado();
    aplicarFiltro("todo");

    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        if (estado.seleccion) seleccionar(estado.seleccion);
        ocultarTooltip();
      }
    });

    // la pista desaparece cuando el usuario interactúa
    const pista = $(".pista");
    if (pista) {
      const ocultar = () => { pista.style.opacity = "0"; };
      $("#mapa-svg").addEventListener("pointerdown", ocultar, { once: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
