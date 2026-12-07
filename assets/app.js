/* Mapa y listado de receptores SDR. Sin dependencias de build: Leaflet + MarkerCluster por CDN. */
(function () {
  "use strict";

  const PAGINA = 200;          // filas de la lista que se pintan de golpe
  const BANDAS = ["VLF", "LF", "MF", "HF", "VHF", "UHF", "SHF"];
  const $ = (id) => document.getElementById(id);
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
  // Solo enlaces http(s): el dato viene de terceros.
  const enlaceSeguro = (u) => (/^https?:\/\//i.test(u) ? u : "#");
  const NUEVA = '<span class="sr"> (se abre en otra pestaña)</span>';
  const enlace = (r, texto, extra = "") =>
    `<a href="${esc(enlaceSeguro(r.enlace))}" target="_blank" rel="noopener"${extra}>${esc(texto)}${NUEVA}</a>`;

  /* ---------- País del visitante (por zona horaria, sin permisos ni servicios externos) ---------- */
  function paisDelVisitante() {
    const paises = window.SDR_PAISES || {};
    let iso = "";
    try { iso = (window.SDR_ZONAS || {})[Intl.DateTimeFormat().resolvedOptions().timeZone] || ""; } catch (e) { /* */ }
    if (!iso) {
      const idioma = (navigator.languages || [navigator.language]).find((l) => /-[A-Z]{2}$/i.test(l || ""));
      if (idioma) iso = idioma.slice(-2).toUpperCase();
    }
    if (!iso || !paises[iso]) return null;
    let nombre = paises[iso];
    try { nombre = new Intl.DisplayNames(["es"], { type: "region" }).of(iso) || nombre; } catch (e) { /* */ }
    return { iso, csv: paises[iso], nombre };
  }
  const visitante = paisDelVisitante();

  /* ---------- Mapa ---------- */
  const mapa = L.map("mapa", { worldCopyJump: true }).setView([30, 0], 2);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(mapa);
  const grupo = L.markerClusterGroup({ chunkedLoading: true, maxClusterRadius: 45 });
  mapa.addLayer(grupo);

  // Nombre accesible para los grupos de marcadores (Leaflet solo pinta el número).
  function nombrarGrupos() {
    $("mapa").querySelectorAll(".marker-cluster").forEach((el) => {
      el.setAttribute("aria-label", `Grupo de ${el.textContent.trim()} receptores: ampliar`);
    });
  }
  mapa.on("moveend zoomend", () => setTimeout(nombrarGrupos, 300));
  grupo.on("animationend", nombrarGrupos);

  const Leyenda = L.Control.extend({
    options: { position: "bottomleft" },
    onAdd() {
      const d = L.DomUtil.create("div", "leyenda");
      d.innerHTML = ["WebSDR", "KiwiSDR", "OpenWebRX"]
        .map((t) => `<span class="chip ${t}">${t}</span>`).join("");
      return d;
    },
  });
  mapa.addControl(new Leyenda());

  let todos = [];
  let visibles = [];
  let pintadas = 0;
  const marcadores = new Map(); // id -> marker
  let origenFoco = null;        // botón que abrió un popup, para devolverle el foco

  function icono(tipo) {
    const clase = ["WebSDR", "KiwiSDR", "OpenWebRX"].includes(tipo) ? tipo : "otro";
    return L.divIcon({ className: "", html: `<span class="punto ${clase}"></span>`, iconSize: [12, 12] });
  }

  function popup(r) {
    return `<div class="popup">
      <h3>${enlace(r, r.nombre || r.enlace)}</h3>
      <p><span class="chip ${esc(r.tipo)}">${esc(r.tipo || "?")}</span> ${esc(r.bandas.join(", "))}</p>
      <p>${esc([r.localidad, r.pais].filter(Boolean).join(", "))}${r.locator ? " · " + esc(r.locator) : ""}</p>
      ${r.frecuencias ? `<p class="frec">${esc(r.frecuencias)}</p>` : ""}
      <p>${enlace(r, r.enlace)}</p>
      ${r.websdr_org ? "<p>También en websdr.org</p>" : ""}
    </div>`;
  }

  /* Encuadra los receptores de un país, sin dejar que un territorio lejano
     (Hawái, Canarias…) obligue a mostrar medio mundo. */
  function encuadrarPais(...nombres) {
    const puntos = todos.filter((r) => nombres.includes(r.pais) && marcadores.has(r.id)).map((r) => [r.lat, r.lon]);
    if (!puntos.length) return false;
    // Se quedan los puntos cercanos a la mediana: fuera Canarias para España, Hawái para EE. UU.
    const mediana = (v) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)]; };
    const centro = [mediana(puntos.map((p) => p[0])), mediana(puntos.map((p) => p[1]))];
    const dist = puntos.map((p) => Math.hypot(p[0] - centro[0], (p[1] - centro[1]) * Math.cos(centro[0] * Math.PI / 180)));
    const limite = Math.max(3 * mediana(dist), 4);
    const cerca = puntos.filter((p, i) => dist[i] <= limite);
    mapa.fitBounds(L.latLngBounds(cerca).pad(0.1), { maxZoom: 7, animate: !sinMovimiento.matches });
    return true;
  }

  if (visitante) {
    const Encuadre = L.Control.extend({
      options: { position: "topright" },
      onAdd() {
        const d = L.DomUtil.create("div", "leaflet-bar encuadre");
        d.innerHTML = `<button type="button" data-encuadre="pais">${esc(visitante.nombre)}</button>` +
          '<button type="button" data-encuadre="mundo">Mundo</button>';
        L.DomEvent.disableClickPropagation(d);
        d.addEventListener("click", (e) => {
          const b = e.target.closest("button");
          if (!b) return;
          if (b.dataset.encuadre === "pais") encuadrarPais(visitante.csv);
          else mapa.setView([30, 0], 2, { animate: !sinMovimiento.matches });
        });
        return d;
      },
    });
    mapa.addControl(new Encuadre());
  }

  /* ---------- Filtros de selección múltiple ---------- */
  const multis = {};   // campo -> { valores: Set, ... }

  function crearMulti(nodo, opciones) {
    const { campo, nombre, todos: textoTodos, varios, buscar } = nodo.dataset;
    const id = "m-" + campo;
    nodo.innerHTML = `
      <button type="button" class="multi-boton" aria-expanded="false" aria-controls="${id}">
        <span class="sr">${esc(nombre)}: </span><span class="multi-texto">${esc(textoTodos)}</span>
      </button>
      <div class="multi-panel" id="${id}" role="group" aria-label="${esc(nombre)}" hidden>
        ${buscar ? `<input type="search" class="multi-buscar" placeholder="${esc(buscar)}" aria-label="${esc(buscar.replace("…", ""))}">` : ""}
        <div class="multi-opciones">
          ${opciones.map(([v, n]) => `<label class="multi-op"><input type="checkbox" value="${esc(v)}">
            <span>${esc(v)}</span><span class="multi-n" aria-label="${n} receptores">${n}</span></label>`).join("")}
        </div>
        <p class="multi-vacio" hidden>Sin resultados</p>
        <div class="multi-pie"><button type="button" class="multi-quitar">Quitar selección</button></div>
      </div>`;
    const boton = nodo.querySelector(".multi-boton");
    const panel = nodo.querySelector(".multi-panel");
    const casillas = [...nodo.querySelectorAll(".multi-op input")];
    const caja = nodo.querySelector(".multi-buscar");
    const m = { valores: new Set(), nodo, boton, panel, casillas };

    m.pintar = () => {
      const sel = casillas.filter((c) => c.checked).map((c) => c.value);
      m.valores = new Set(sel);
      nodo.querySelector(".multi-texto").textContent =
        !sel.length ? textoTodos : sel.length === 1 ? sel[0] : `${sel.length} ${varios}`;
      boton.classList.toggle("activo", sel.length > 0);
    };
    m.poner = (vals) => { casillas.forEach((c) => { c.checked = vals.includes(c.value); }); m.pintar(); };
    m.abrir = (abrir) => {
      if (abrir) Object.values(multis).forEach((o) => o !== m && o.abrir(false));
      panel.hidden = !abrir;
      boton.setAttribute("aria-expanded", String(abrir));
      if (abrir) (caja || casillas.find((c) => c.checked) || casillas[0])?.focus();
    };

    boton.addEventListener("click", () => m.abrir(panel.hidden));
    panel.addEventListener("change", (e) => {
      if (e.target.type !== "checkbox") return;
      m.pintar();
      aplicar();
      // Al elegir países, el mapa va a ellos.
      if (campo === "pais" && m.valores.size) encuadrarPais(...m.valores);
    });
    nodo.querySelector(".multi-quitar").addEventListener("click", () => { m.poner([]); aplicar(); (caja || casillas[0]).focus(); });
    if (caja) {
      caja.addEventListener("input", () => {
        const q = caja.value.trim().toLowerCase();
        let hay = 0;
        casillas.forEach((c) => { const ve = !q || c.value.toLowerCase().includes(q); c.parentElement.hidden = !ve; hay += ve; });
        nodo.querySelector(".multi-vacio").hidden = hay > 0;
      });
    }
    // Teclado: Escape cierra y devuelve el foco; flechas recorren las opciones visibles.
    nodo.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panel.hidden) { e.preventDefault(); m.abrir(false); boton.focus(); return; }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      if (panel.hidden) { if (e.target === boton && e.key === "ArrowDown") { e.preventDefault(); m.abrir(true); } return; }
      const vis = casillas.filter((c) => !c.parentElement.hidden);
      if (!vis.length) return;
      e.preventDefault();
      const i = vis.indexOf(document.activeElement);
      const j = e.key === "ArrowDown" ? Math.min(i + 1, vis.length - 1) : (i <= 0 ? -1 : i - 1);
      (j < 0 ? (caja || vis[0]) : vis[j]).focus();
    });
    nodo.addEventListener("focusout", (e) => { if (!nodo.contains(e.relatedTarget) && e.relatedTarget) m.abrir(false); });
    multis[campo] = m;
  }
  document.addEventListener("click", (e) => {
    Object.values(multis).forEach((m) => { if (!m.nodo.contains(e.target)) m.abrir(false); });
  });

  function leerFiltros() {
    return {
      texto: $("f-texto").value.trim().toLowerCase(),
      pais: multis.pais.valores,
      tipo: multis.tipo.valores,
      banda: multis.banda.valores,
      websdr: $("f-websdr").checked,
    };
  }

  function pasa(r, f) {
    if (f.pais.size && !f.pais.has(r.pais)) return false;
    if (f.tipo.size && !f.tipo.has(r.tipo)) return false;
    if (f.banda.size && !r.bandas.some((b) => f.banda.has(b))) return false;
    if (f.websdr && !r.websdr_org) return false;
    if (f.texto && !r._busqueda.includes(f.texto)) return false;
    return true;
  }

  // Varios valores = el parámetro repetido (?pais=Spain&pais=France): hay países con coma.
  function guardarEnUrl(f) {
    const p = new URLSearchParams();
    if (f.texto) p.set("texto", $("f-texto").value.trim());
    ["pais", "tipo", "banda"].forEach((k) => f[k].forEach((v) => p.append(k, v)));
    if (f.websdr) p.set("websdr", "1");
    const q = p.toString();
    history.replaceState(null, "", q ? "?" + q : location.pathname);
  }

  function leerDeUrl() {
    const p = new URLSearchParams(location.search);
    $("f-texto").value = p.get("texto") || "";
    ["pais", "tipo", "banda"].forEach((k) => multis[k].poner(p.getAll(k)));
    $("f-websdr").checked = p.get("websdr") === "1";
    return [...p.keys()].length > 0;
  }

  /* ---------- Lista ---------- */
  function aplicar() {
    if (!multis.pais) return;   // los datos aún no han llegado
    const f = leerFiltros();
    guardarEnUrl(f);
    visibles = todos.filter((r) => pasa(r, f));

    grupo.clearLayers();
    grupo.addLayers(visibles.filter((r) => marcadores.has(r.id)).map((r) => marcadores.get(r.id)));
    setTimeout(nombrarGrupos, 300);

    const sinCoord = visibles.filter((r) => !marcadores.has(r.id)).length;
    $("contador").textContent =
      `${visibles.length} de ${todos.length} receptores` +
      (sinCoord ? ` · ${sinCoord} sin ubicación (solo en la lista)` : "");

    $("tabla").innerHTML = "";
    pintadas = 0;
    pintarMas();
  }

  function pintarMas() {
    const trozo = visibles.slice(pintadas, pintadas + PAGINA);
    const html = trozo.map((r) => `<tr data-id="${r.id}">
      <td title="${esc(r.nombre || r.enlace)}">${enlace(r, r.nombre || r.enlace)}</td>
      <td title="${esc(r.pais)}">${esc(r.pais)}</td>
      <td title="${esc(r.localidad)}">${esc(r.localidad)}</td>
      <td><span class="chip ${esc(r.tipo)}">${esc(r.tipo || "?")}</span></td>
      <td title="${esc(r.bandas.join(", "))}">${esc(r.bandas.join(", "))}</td>
      <td class="ver">${marcadores.has(r.id)
        ? `<button type="button" class="ver-mapa" aria-label="Ver ${esc(r.nombre || r.enlace)} en el mapa" title="Ver en el mapa"></button>`
        : '<span class="sr">Sin ubicación</span>'}</td>
    </tr>`).join("");
    $("tabla").insertAdjacentHTML("beforeend", html);
    pintadas += trozo.length;
    $("mas").hidden = pintadas >= visibles.length;
  }

  function verEnMapa(id, desdeTeclado) {
    const m = marcadores.get(id);
    if (!m) return;
    if (document.body.dataset.vista === "lista") ponerVista("mapa");
    else if (document.body.dataset.vista === "mixta") {
      $("mapa").scrollIntoView({ block: "center", behavior: sinMovimiento.matches ? "auto" : "smooth" });
    }
    grupo.zoomToShowLayer(m, () => {
      m.openPopup();
      if (desdeTeclado) m.getPopup().getElement()?.querySelector("a")?.focus();
    });
  }

  $("tabla").addEventListener("click", (e) => {
    const boton = e.target.closest(".ver-mapa");
    if (!boton && e.target.closest("a")) return;
    const tr = e.target.closest("tr[data-id]");
    if (!tr) return;
    origenFoco = boton || null;
    // e.detail === 0: pulsado con teclado (Intro o espacio).
    verEnMapa(Number(tr.dataset.id), Boolean(boton) && e.detail === 0);
  });
  mapa.on("popupclose", () => {
    if (origenFoco && document.body.contains(origenFoco) &&
        (!document.activeElement || document.activeElement === document.body || $("mapa").contains(document.activeElement))) {
      origenFoco.focus();
    }
    origenFoco = null;
  });

  /* ---------- Vistas en pantallas estrechas ---------- */
  // Mapa y lista (mapa encuadrado; un dedo desplaza la página y dos mueven el mapa), solo mapa o solo lista.
  const estrecha = matchMedia("(max-width: 900px)");
  const tactil = matchMedia("(pointer: coarse)");
  const aviso = document.createElement("div");
  aviso.className = "aviso-mapa";
  aviso.setAttribute("aria-hidden", "true");
  aviso.textContent = "Usa dos dedos para mover el mapa";
  $("mapa").appendChild(aviso);
  let vista = "mixta";
  try { vista = localStorage.getItem("vista") || vista; } catch (e) { /* sin almacenamiento */ }

  function ponerVista(v) {
    if (!["mixta", "mapa", "lista"].includes(v)) v = "mixta";
    vista = v;
    try { localStorage.setItem("vista", v); } catch (e) { /* sin almacenamiento */ }
    document.body.dataset.vista = estrecha.matches ? v : "";
    document.querySelectorAll(".vistas button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.vista === v)));
    if (estrecha.matches && v === "mixta" && tactil.matches) mapa.dragging.disable(); else mapa.dragging.enable();
    mapa.invalidateSize();
  }
  document.querySelector(".vistas").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-vista]");
    if (b) { ponerVista(b.dataset.vista); window.scrollTo({ top: 0 }); }
  });
  estrecha.addEventListener("change", () => ponerVista(vista));
  ponerVista(vista);

  let ocultarAviso;
  $("mapa").addEventListener("touchmove", (e) => {
    if (mapa.dragging.enabled() || e.touches.length !== 1) return;
    aviso.classList.add("visible");
    clearTimeout(ocultarAviso);
    ocultarAviso = setTimeout(() => aviso.classList.remove("visible"), 1200);
  }, { passive: true });

  /* ---------- Aviso para teléfonos ---------- */
  const esTelefono = (navigator.userAgentData && navigator.userAgentData.mobile) ||
    /Android.+Mobile|iPhone|iPod|Windows Phone/i.test(navigator.userAgent) ||
    matchMedia("(pointer: coarse) and (max-width: 600px)").matches;
  let avisoVisto = false;
  try { avisoVisto = localStorage.getItem("aviso-movil") === "1"; } catch (e) { /* sin almacenamiento */ }
  if (esTelefono && !avisoVisto) $("aviso-movil").hidden = false;
  $("aviso-movil-cerrar").addEventListener("click", () => {
    $("aviso-movil").hidden = true;
    try { localStorage.setItem("aviso-movil", "1"); } catch (e) { /* sin almacenamiento */ }
    $("f-texto").focus();
  });

  /* ---------- Resto de controles ---------- */
  let espera;
  $("f-texto").addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(aplicar, 250); });
  $("f-websdr").addEventListener("change", aplicar);
  $("f-limpiar").addEventListener("click", () => {
    $("f-texto").value = "";
    Object.values(multis).forEach((m) => m.poner([]));
    $("f-websdr").checked = false;
    aplicar();
  });
  $("mas").addEventListener("click", () => {
    const primera = pintadas;
    pintarMas();
    $("tabla").rows[primera]?.querySelector("a")?.focus();
  });

  /* ---------- Carga ---------- */
  fetch("data/receptores.json")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((datos) => {
      todos = datos.map((r) => ({
        ...r,
        _busqueda: [r.nombre, r.enlace, r.pais, r.localidad, r.locator, r.tipo, r.bandas.join(" ")]
          .join(" ").toLowerCase(),
      }));
      // Primero los del país del visitante; los que no tienen país, al final.
      const propio = visitante ? visitante.csv : null;
      todos.sort((a, b) => ((b.pais === propio) - (a.pais === propio)) || (!a.pais - !b.pais) ||
        a.pais.localeCompare(b.pais, "es") || a.localidad.localeCompare(b.localidad, "es") ||
        a.nombre.localeCompare(b.nombre, "es"));
      todos.forEach((r) => {
        if (typeof r.lat === "number" && typeof r.lon === "number") {
          const m = L.marker([r.lat, r.lon], { icon: icono(r.tipo), title: r.nombre || r.enlace, alt: r.nombre || r.enlace });
          m.bindPopup(() => popup(r), { maxWidth: 320 });
          m.on("add", () => m.getElement()?.setAttribute("aria-label", `${r.nombre || r.enlace} (${r.tipo || "SDR"})`));
          marcadores.set(r.id, m);
        }
      });

      const contar = (vals) => {
        const c = new Map();
        vals.forEach((v) => v && c.set(v, (c.get(v) || 0) + 1));
        return c;
      };
      const porPais = contar(todos.map((r) => r.pais));
      const paises = [...porPais].sort((a, b) => a[0].localeCompare(b[0], "es"));
      if (propio && porPais.has(propio)) paises.unshift(...paises.splice(paises.findIndex((p) => p[0] === propio), 1));
      crearMulti(document.querySelector('.multi[data-campo="pais"]'), paises);
      crearMulti(document.querySelector('.multi[data-campo="tipo"]'),
        [...contar(todos.map((r) => r.tipo))].sort((a, b) => a[0].localeCompare(b[0], "es")));
      const porBanda = contar(todos.flatMap((r) => r.bandas));
      crearMulti(document.querySelector('.multi[data-campo="banda"]'),
        BANDAS.filter((b) => porBanda.has(b)).map((b) => [b, porBanda.get(b)]));

      const conFiltros = leerDeUrl();
      aplicar();
      if (!conFiltros && propio) encuadrarPais(propio);
    })
    .catch((err) => {
      $("contador").textContent = "No se pudieron cargar los datos (" + err.message + ").";
    });
})();
