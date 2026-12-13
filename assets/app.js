/* Mapa y listado de receptores SDR. Sin dependencias de build: Leaflet + MarkerCluster por CDN. */
(function () {
  "use strict";

  const PAGINA = 200;          // filas de la lista que se pintan de golpe
  const BANDAS = ["VLF", "LF", "MF", "HF", "VHF", "UHF", "SHF"];
  const $ = (id) => document.getElementById(id);
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
  const { t, locale } = window.SDR_I18N;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
  // Solo enlaces http(s): el dato viene de terceros.
  const enlaceSeguro = (u) => (/^https?:\/\//i.test(u) ? u : "#");
  const NUEVA = `<span class="sr">${esc(t("nueva_pestana"))}</span>`;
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
    try { nombre = new Intl.DisplayNames([locale], { type: "region" }).of(iso) || nombre; } catch (e) { /* */ }
    return { iso, csv: paises[iso], nombre };
  }
  const visitante = paisDelVisitante();

  // Los países del CSV van en inglés; en pantalla, en el idioma elegido (Spain -> España).
  const isoDe = {};
  Object.entries(window.SDR_PAISES || {}).forEach(([iso, n]) => { isoDe[n] = iso; });
  let regiones = null;
  try { regiones = new Intl.DisplayNames([locale], { type: "region" }); } catch (e) { /* navegador antiguo */ }
  function nombrePais(csv) {
    const iso = isoDe[csv];
    if (!csv || !iso || !regiones) return csv || "";
    try { const n = regiones.of(iso); return n && n !== iso ? n : csv; } catch (e) { return csv; }
  }

  /* ---------- Mapa ---------- */
  const mapa = L.map("mapa", { worldCopyJump: true }).setView([30, 0], 2);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(mapa);
  const grupo = L.markerClusterGroup({
    chunkedLoading: true, maxClusterRadius: 45,
    spiderLegPolylineOptions: { weight: 1.5, color: "#c2c2c2", opacity: 0.8 },   // visibles sobre el mapa oscuro
  });
  mapa.addLayer(grupo);

  // Nombre accesible para los grupos de marcadores (Leaflet solo pinta el número).
  function nombrarGrupos() {
    $("mapa").querySelectorAll(".marker-cluster").forEach((el) => {
      el.setAttribute("aria-label", t("grupo", { n: el.textContent.trim() }));
    });
  }
  mapa.on("moveend zoomend", () => setTimeout(nombrarGrupos, 300));
  grupo.on("animationend", nombrarGrupos);

  const Leyenda = L.Control.extend({
    options: { position: "bottomleft" },
    onAdd() {
      // En pantallas estrechas empieza plegada para no tapar marcadores.
      const d = L.DomUtil.create("details", "leyenda");
      d.open = !matchMedia("(max-width: 600px)").matches;
      d.innerHTML = `<summary>${esc(t("leyenda"))}</summary><div>` + ["WebSDR", "KiwiSDR", "OpenWebRX"]
        .map((t) => `<span class="chip ${t}">${t}</span>`).join("") + "</div>";
      L.DomEvent.disableClickPropagation(d);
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
    // El punto se ve de 14 px, pero la zona que se puede pulsar mide 28 px (WCAG 2.5.8: al menos 24).
    return L.divIcon({ className: "marcador", html: `<span class="punto ${clase}"></span>`, iconSize: [28, 28] });
  }

  // "0.000–30.000 MHz; 144.0–146.0 MHz" -> cobertura total y número de rangos.
  function resumenFrecuencias(texto) {
    const rangos = [...String(texto || "").matchAll(/(-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)/g)]
      .map((m) => [Math.max(0, parseFloat(m[1])), parseFloat(m[2])]);
    if (!rangos.length) return "";
    const fmt = (n) => (n >= 100 ? n.toFixed(0) : n >= 1 ? n.toFixed(1) : n.toFixed(3)).replace(/\.0+$/, "");
    const min = Math.min(...rangos.map((r) => r[0])), max = Math.max(...rangos.map((r) => r[1]));
    const total = `${fmt(min)}–${fmt(max)} MHz`;
    return rangos.length > 1 ? t("rangos", { r: total, n: rangos.length }) : total;
  }

  function popup(r) {
    return `<div class="popup">
      <h2>${enlace(r, r.nombre || r.enlace)}</h2>
      <p><span class="chip ${esc(r.tipo)}">${esc(r.tipo || "?")}</span> ${esc(r.bandas.join(", "))}</p>
      <p>${esc([r.localidad, r.paisNom].filter(Boolean).join(", "))}${r.locator ? " · " + esc(r.locator) : ""}</p>
      ${!r.frecuencias ? "" : r.frecuencias.split(";").length > 3
        ? `<p>${esc(resumenFrecuencias(r.frecuencias))}</p>
           <details><summary>${esc(t("ver_rangos"))}</summary><p class="frec">${esc(r.frecuencias)}</p></details>`
        : `<p class="frec">${esc(r.frecuencias)}</p>`}
      <p>${enlace(r, r.enlace)}</p>
      ${r.websdr_org ? `<p>${esc(t("tambien_websdr"))}</p>` : ""}
      <p><button type="button" class="ver-ficha" data-id="${r.id}">${esc(t("ver_ficha"))}</button></p>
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
          `<button type="button" data-encuadre="mundo">${esc(t("mundo"))}</button>`;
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
  let modoBanda = "todas";   // "todas": el receptor tiene todas las bandas elegidas; "alguna": al menos una

  function crearMulti(nodo, opciones, extra = "") {
    const campo = nodo.dataset.campo;
    const nombre = t(campo + "_nombre"), textoTodos = t(campo + "_todos");
    const buscar = campo === "pais" ? t("pais_buscar") : "";
    const id = "m-" + campo;
    nodo.innerHTML = `
      <button type="button" class="multi-boton" aria-expanded="false" aria-controls="${id}">
        <span class="sr">${esc(nombre)}: </span><span class="multi-texto">${esc(textoTodos)}</span>
      </button>
      <div class="multi-panel" id="${id}" role="group" aria-label="${esc(nombre)}" hidden>
        ${buscar ? `<input type="search" class="multi-buscar" placeholder="${esc(buscar)}…" aria-label="${esc(buscar)}">` : ""}
        <div class="multi-opciones">
          ${opciones.map(([v, etiqueta, n]) => `<label class="multi-op"><input type="checkbox" value="${esc(v)}" data-etiqueta="${esc(etiqueta)}">
            <span>${esc(etiqueta)}</span><span class="multi-n">${n}</span></label>`).join("")}
        </div>
        <p class="multi-vacio" hidden>${esc(t("sin_resultados"))}</p>${extra}
        <div class="multi-pie"><button type="button" class="multi-quitar">${esc(t("quitar"))}</button><button type="button" class="multi-listo">${esc(t("listo"))}</button></div>
      </div>`;
    const boton = nodo.querySelector(".multi-boton");
    const panel = nodo.querySelector(".multi-panel");
    const casillas = [...nodo.querySelectorAll(".multi-op input")];
    const caja = nodo.querySelector(".multi-buscar");
    const lista = nodo.querySelector(".multi-opciones");
    const etiquetas = casillas.map((c) => c.parentElement);   // orden original
    const m = { valores: new Set(), nodo, boton, panel, casillas };
    // En bandas, con «todas» se lee «HF + VHF»; con «alguna», «HF / VHF».
    const resumen = (marcadas) => {
      if (marcadas.length === 1) return marcadas[0].dataset.etiqueta;
      if (campo === "banda" && marcadas.length <= 3) return marcadas.map((c) => c.value).join(modoBanda === "todas" ? " + " : " / ");
      return t(campo + "_varios", { n: marcadas.length });
    };

    m.pintar = () => {
      const marcadas = casillas.filter((c) => c.checked);
      m.valores = new Set(marcadas.map((c) => c.value));
      nodo.querySelector(".multi-texto").textContent =
        !marcadas.length ? textoTodos : resumen(marcadas);
      boton.classList.toggle("activo", marcadas.length > 0);
    };
    // Recuento de cada opción con los demás filtros aplicados; las que se quedan a 0, atenuadas.
    m.cuentas = (c) => casillas.forEach((cb) => {
      const n = c.get(cb.value) || 0;
      cb.parentElement.querySelector(".multi-n").textContent = n;
      cb.parentElement.classList.toggle("cero", !n);
    });
    m.poner = (vals) => { casillas.forEach((c) => { c.checked = vals.includes(c.value); }); m.pintar(); };
    m.abrir = (abrir) => {
      if (abrir) {
        Object.values(multis).forEach((o) => o !== m && o.abrir(false));
        // Las marcadas, arriba; el resto en su orden.
        etiquetas.filter((l) => l.firstChild.checked).concat(etiquetas.filter((l) => !l.firstChild.checked))
          .forEach((l) => lista.appendChild(l));
        lista.scrollTop = 0;
      }
      panel.hidden = !abrir;
      boton.setAttribute("aria-expanded", String(abrir));
      // En pantallas táctiles no se enfoca el buscador: abriría el teclado.
      if (abrir) ((tactil.matches ? null : caja) || casillas.find((c) => c.checked) || casillas[0])?.focus();
    };

    boton.addEventListener("click", () => m.abrir(panel.hidden));
    panel.addEventListener("change", (e) => {
      if (e.target.name === "modo-banda") { modoBanda = e.target.value; m.pintar(); aplicar(); return; }
      if (e.target.type !== "checkbox") return;
      m.pintar();
      aplicar();
      // Al elegir países, el mapa va a ellos.
      if (campo === "pais" && m.valores.size) encuadrarPais(...m.valores);
    });
    nodo.querySelector(".multi-quitar").addEventListener("click", () => { m.poner([]); aplicar(); (caja || casillas[0]).focus(); });
    nodo.querySelector(".multi-listo").addEventListener("click", () => { m.abrir(false); boton.focus(); });
    if (caja) {
      caja.addEventListener("input", () => {
        const q = caja.value.trim().toLowerCase();
        let hay = 0;
        casillas.forEach((c) => {
          const ve = !q || c.value.toLowerCase().includes(q) || c.dataset.etiqueta.toLowerCase().includes(q);
          c.parentElement.hidden = !ve; hay += ve;
        });
        nodo.querySelector(".multi-vacio").hidden = hay > 0;
      });
    }
    // Teclado: Escape cierra y devuelve el foco; flechas recorren las opciones visibles.
    nodo.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panel.hidden) { e.preventDefault(); m.abrir(false); boton.focus(); return; }
      if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || e.target.type === "radio") return;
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
    if (f.banda.size && !(modoBanda === "todas"
      ? [...f.banda].every((b) => r.bandas.includes(b)) : r.bandas.some((b) => f.banda.has(b)))) return false;
    if (f.websdr && !r.websdr_org) return false;
    if (f.texto && !r._busqueda.includes(f.texto)) return false;
    return true;
  }

  // Varios valores = el parámetro repetido (?pais=Spain&pais=France): hay países con coma.
  function guardarEnUrl(f) {
    const p = new URLSearchParams();
    if (f.texto) p.set("texto", $("f-texto").value.trim());
    ["pais", "tipo", "banda"].forEach((k) => f[k].forEach((v) => p.append(k, v)));
    if (f.banda.size > 1 && modoBanda === "alguna") p.set("bandas", "alguna");
    if (f.websdr) p.set("websdr", "1");
    const q = p.toString();
    history.replaceState(null, "", q ? "?" + q : location.pathname);
  }

  function leerDeUrl() {
    const p = new URLSearchParams(location.search);
    $("f-texto").value = p.get("texto") || "";
    ["pais", "tipo", "banda"].forEach((k) => multis[k].poner(p.getAll(k)));
    modoBanda = p.get("bandas") === "alguna" ? "alguna" : "todas";
    document.querySelectorAll('input[name="modo-banda"]').forEach((i) => { i.checked = i.value === modoBanda; });
    multis.banda.pintar();
    $("f-websdr").checked = p.get("websdr") === "1";
    return [...p.keys()].length > 0;
  }

  /* ---------- Lista ---------- */
  function aplicar() {
    if (!multis.pais) return;   // los datos aún no han llegado
    const f = leerFiltros();
    const activos = f.pais.size + f.tipo.size + f.banda.size + (f.websdr ? 1 : 0);
    $("ver-filtros").textContent = activos ? t("filtros_n", { n: activos }) : t("filtros");
    $("ver-filtros").classList.toggle("activo", activos > 0);
    guardarEnUrl(f);
    visibles = todos.filter((r) => pasa(r, f));
    // Recuentos de cada filtro según los demás (el propio no cuenta: si no, todo lo no marcado saldría a 0).
    ["pais", "tipo", "banda"].forEach((campo) => {
      const sinEste = { ...f, [campo]: new Set() };
      const c = new Map();
      todos.forEach((r) => {
        if (!pasa(r, sinEste)) return;
        (campo === "banda" ? r.bandas : [r[campo]]).forEach((v) => v && c.set(v, (c.get(v) || 0) + 1));
      });
      multis[campo].cuentas(c);
    });

    grupo.clearLayers();
    grupo.addLayers(visibles.filter((r) => marcadores.has(r.id)).map((r) => marcadores.get(r.id)));
    setTimeout(nombrarGrupos, 300);

    const sinCoord = visibles.filter((r) => !marcadores.has(r.id)).length;
    $("contador").textContent =
      t("contador", { v: visibles.length.toLocaleString(locale), t: todos.length.toLocaleString(locale) }) +
      (sinCoord ? t("sin_ubicacion", { n: sinCoord }) : "");

    $("tabla").innerHTML = "";
    pintadas = 0;
    pintarMas();
  }

  function pintarMas() {
    const trozo = visibles.slice(pintadas, pintadas + PAGINA);
    const html = trozo.map((r) => `<tr data-id="${r.id}">
      <td title="${esc(r.nombre || r.enlace)}"><button type="button" class="abrir-ficha">${esc(r.nombre || r.enlace)}</button></td>
      <td title="${esc(r.paisNom)}">${esc(r.paisNom)}</td>
      <td title="${esc(r.localidad)}">${esc(r.localidad)}</td>
      <td><span class="chip ${esc(r.tipo)}" title="${esc(r.tipo)}"><span class="chip-txt">${esc(r.tipo || "?")}</span></span></td>
      <td title="${esc(r.bandas.join(", "))}">${esc(r.bandas.join(", "))}</td>
      <td class="ver">${marcadores.has(r.id)
        ? `<button type="button" class="ver-mapa" aria-label="${esc(t("ver_en_mapa", { x: r.nombre || r.enlace }))}" title="${esc(t("th_ver"))}"></button>`
        : `<span class="sr">${esc(t("sin_ubic"))}</span>`}</td>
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
    const abrir = () => {
      m.openPopup();
      if (desdeTeclado) m.getPopup().getElement()?.querySelector("a")?.focus();
    };
    grupo.zoomToShowLayer(m, () => {
      // Un receptor suelto no se agrupa y el mapa no se acercaría: se acerca a mano.
      if (mapa.getZoom() >= 6) { abrir(); return; }
      mapa.once("moveend", abrir);
      mapa.setView(m.getLatLng(), 8, { animate: !sinMovimiento.matches });
    });
  }

  // Pulsar una fila abre su ficha; el icono de la derecha lleva al receptor en el mapa grande.
  $("tabla").addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (!tr) return;
    const id = Number(tr.dataset.id);
    const boton = e.target.closest(".ver-mapa");
    if (boton) {
      origenFoco = boton;
      // e.detail === 0: pulsado con teclado (Intro o espacio).
      verEnMapa(id, e.detail === 0);
      return;
    }
    abrirFicha(id, tr.querySelector(".abrir-ficha"));
  });
  $("mapa").addEventListener("click", (e) => {
    const b = e.target.closest(".ver-ficha");
    if (b) { mapa.closePopup(); abrirFicha(Number(b.dataset.id), null); }
  });
  function marcarFila(id) {
    document.querySelectorAll("#tabla tr.activa").forEach((tr) => { tr.classList.remove("activa"); tr.removeAttribute("aria-current"); });
    const tr = id != null && document.querySelector(`#tabla tr[data-id="${id}"]`);
    if (tr) { tr.classList.add("activa"); tr.setAttribute("aria-current", "true"); }
  }
  mapa.on("popupopen", (e) => marcarFila(e.popup._source?.options.idReceptor));
  mapa.on("popupclose", () => {
    marcarFila(null);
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
  aviso.textContent = t("dos_dedos");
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
  // En pantallas estrechas los filtros se pliegan tras el botón «Filtros (n)»; el buscador queda a la vista.
  let filtrosAbiertos = false;
  function pintarFiltros() {
    const plegable = estrecha.matches;
    $("filtros-mas").hidden = plegable && !filtrosAbiertos;
    $("ver-filtros").setAttribute("aria-expanded", String(!plegable || filtrosAbiertos));
  }
  $("ver-filtros").addEventListener("click", () => {
    filtrosAbiertos = !filtrosAbiertos;
    pintarFiltros();
    if (filtrosAbiertos) document.querySelector(".multi-boton")?.focus();
  });

  estrecha.addEventListener("change", () => { ponerVista(vista); pintarFiltros(); });
  ponerVista(vista);
  pintarFiltros();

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
  $("aviso-movil-cerrar").addEventListener("click", () => {
    $("aviso-movil").hidden = true;
    try { localStorage.setItem("aviso-movil", "1"); } catch (e) { /* sin almacenamiento */ }
    $("f-texto").focus();
  });

  /* ---------- Bienvenida ---------- */
  // Solo en la primera visita; se vuelve a ver desde el pie. En teléfonos lleva dentro el aviso de pantalla
  // grande, para no enseñar dos mensajes. Sin almacenamiento no se abre sola: saldría en cada visita.
  const bienvenida = $("bienvenida");
  let bienvenidaVista = true;
  try { bienvenidaVista = localStorage.getItem("bienvenida") === "1"; } catch (e) { /* sin almacenamiento */ }
  $("bv-movil").hidden = !esTelefono;
  bienvenida.addEventListener("click", (e) => {
    if (e.target === bienvenida || e.target.closest("button")) bienvenida.close();
  });
  bienvenida.addEventListener("close", () => {
    try {
      localStorage.setItem("bienvenida", "1");
      if (esTelefono) localStorage.setItem("aviso-movil", "1");
    } catch (e) { /* sin almacenamiento */ }
  });
  $("ver-bienvenida").addEventListener("click", () => bienvenida.showModal());
  if (!bienvenidaVista) bienvenida.showModal();
  else if (esTelefono && !avisoVisto) $("aviso-movil").hidden = false;

  /* ---------- Ficha del receptor ---------- */
  // Diálogo modal: enlaces arriba, mapa pequeño y todos los datos. Escape o el fondo la cierran.
  const ficha = $("ficha");
  let miniMapa = null, miniMarca = null, fichaActual = null, fichaOrigen = null;

  function fecha(iso) {
    try { return new Date(iso + "T12:00:00").toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }); }
    catch (e) { return iso; }
  }
  function rangos(texto) {
    const vistos = new Set();
    return String(texto || "").split(";").map((x) => x.trim()).filter((x) => x && !vistos.has(x) && vistos.add(x));
  }

  function abrirFicha(id, origen) {
    const r = todos.find((x) => x.id === id);
    if (!r) return;
    fichaActual = r;
    fichaOrigen = origen || document.activeElement;
    const conMapa = typeof r.lat === "number" && typeof r.lon === "number";
    const lugar = [r.localidad, r.paisNom].filter(Boolean).join(", ");
    const estado = r.estado ? t("estado_" + r.estado) : t("estado_sin");
    const lista = rangos(r.frecuencias);
    const fila = (k, v) => (v ? `<div><dt>${esc(t(k))}</dt><dd>${v}</dd></div>` : "");

    $("ficha-titulo").textContent = r.nombre || r.enlace;
    $("ficha-cuerpo").innerHTML = `
      <div class="ficha-enlaces">
        <a class="boton-principal" href="${esc(enlaceSeguro(r.enlace))}" target="_blank" rel="noopener">${esc(t("abrir_receptor"))}${NUEVA}</a>
        ${conMapa ? `<button type="button" class="boton" data-accion="mapa">${esc(t("th_ver"))}</button>` : ""}
        <button type="button" class="boton" data-accion="copiar">${esc(t("copiar"))}</button>
        <span class="ficha-copiado" role="status"></span>
        <p class="ficha-url">${enlace(r, r.enlace)}</p>
      </div>
      <div class="ficha-reja">
        <div class="ficha-mapa" ${conMapa ? `id="ficha-mapa" role="region" aria-label="${esc(t("mapa_de", { x: lugar || r.nombre }))}"` : ""}>
          ${conMapa ? "" : `<p>${esc(t("sin_ubic"))}</p>`}
        </div>
        <dl class="ficha-datos">
          ${fila("th_tipo", `<span class="chip ${esc(r.tipo)}">${esc(r.tipo || "?")}</span>`)}
          ${fila("th_bandas", esc(r.bandas.join(", ")))}
          ${fila("f_ubicacion", esc(lugar))}
          ${fila("f_locator", esc(r.locator))}
          ${fila("f_coord", conMapa ? esc(`${r.lat.toFixed(4)}, ${r.lon.toFixed(4)}`) : "")}
          ${fila("f_estado", esc(estado) + (r.comprobado ? ` <span class="tenue">· ${esc(t("comprobado", { f: fecha(r.comprobado) }))}</span>` : ""))}
          ${fila("f_websdr", r.websdr_org ? esc(t("si")) : "")}
          ${fila("f_fuente", esc(r.fuente))}
        </dl>
      </div>
      ${lista.length ? `<section class="ficha-frec" aria-labelledby="ficha-frec-t">
        <h3 id="ficha-frec-t">${esc(t("f_frecuencias"))} <span class="tenue">${esc(resumenFrecuencias(r.frecuencias))}</span></h3>
        <ul>${lista.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      </section>` : ""}`;

    ficha.showModal();
    ficha.querySelector(".ficha-cuerpo").scrollTop = 0;
    if (conMapa) {
      const sitio = [r.lat, r.lon];
      if (!miniMapa) {
        miniMapa = L.map("ficha-mapa", { zoomControl: true, attributionControl: true, scrollWheelZoom: false });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(miniMapa);
      } else {
        // El contenedor es nuevo en cada ficha: se vuelve a montar el mapa en él.
        $("ficha-mapa").replaceWith(miniMapa.getContainer());
        miniMapa.getContainer().id = "ficha-mapa";
        miniMapa.getContainer().hidden = false;
        miniMapa.getContainer().setAttribute("role", "region");
        miniMapa.getContainer().setAttribute("aria-label", t("mapa_de", { x: lugar || r.nombre }));
      }
      if (miniMarca) miniMarca.remove();
      miniMarca = L.marker(sitio, { icon: icono(r.tipo), keyboard: false, interactive: false }).addTo(miniMapa);
      miniMapa.invalidateSize();
      miniMapa.setView(sitio, 9, { animate: false });
    }
  }

  ficha.addEventListener("click", (e) => {
    if (e.target === ficha) { ficha.close(); return; }   // pulsar el fondo
    const b = e.target.closest("[data-accion]");
    if (!b || !fichaActual) return;
    if (b.dataset.accion === "mapa") {
      const r = fichaActual;
      ficha.close();
      origenFoco = null;
      verEnMapa(r.id, false);
    } else if (b.dataset.accion === "copiar") {
      const aviso = ficha.querySelector(".ficha-copiado");
      navigator.clipboard?.writeText(fichaActual.enlace).then(() => { aviso.textContent = t("copiado"); },
        () => { aviso.textContent = ""; });
    }
  });
  ficha.querySelector(".ficha-cerrar").addEventListener("click", () => ficha.close());
  ficha.addEventListener("close", () => {
    // El mapa pequeño se guarda fuera para reutilizarlo; el foco vuelve a donde estaba.
    if (miniMapa) document.body.appendChild(Object.assign(miniMapa.getContainer(), { hidden: true }));
    if (fichaOrigen && document.body.contains(fichaOrigen)) fichaOrigen.focus();
    fichaActual = null;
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
      todos = datos.map((r) => {
        const nom = nombrePais(r.pais);
        return {
          ...r,
          paisNom: nom,
          _busqueda: [r.nombre, r.enlace, r.pais, nom, r.localidad, r.locator, r.tipo, r.bandas.join(" ")]
            .join(" ").toLowerCase(),
        };
      });
      // Primero los del país del visitante; los que no tienen país, al final.
      const propio = visitante ? visitante.csv : null;
      todos.sort((a, b) => ((b.pais === propio) - (a.pais === propio)) || (!a.pais - !b.pais) ||
        a.paisNom.localeCompare(b.paisNom, locale) || a.localidad.localeCompare(b.localidad, locale) ||
        a.nombre.localeCompare(b.nombre, locale));
      todos.forEach((r) => {
        if (typeof r.lat === "number" && typeof r.lon === "number") {
          const m = L.marker([r.lat, r.lon], { icon: icono(r.tipo), title: r.nombre || r.enlace, idReceptor: r.id });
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
      const paises = [...porPais].map(([v, n]) => [v, nombrePais(v), n]).sort((a, b) => a[1].localeCompare(b[1], locale));
      if (propio && porPais.has(propio)) paises.unshift(...paises.splice(paises.findIndex((p) => p[0] === propio), 1));
      crearMulti(document.querySelector('.multi[data-campo="pais"]'), paises);
      crearMulti(document.querySelector('.multi[data-campo="tipo"]'),
        [...contar(todos.map((r) => r.tipo))].map(([v, n]) => [v, v, n]).sort((a, b) => a[0].localeCompare(b[0], "es")));
      const porBanda = contar(todos.flatMap((r) => r.bandas));
      crearMulti(document.querySelector('.multi[data-campo="banda"]'),
        BANDAS.filter((b) => porBanda.has(b)).map((b) => [b, b, porBanda.get(b)]),
        `<fieldset class="multi-modo"><legend>${esc(t("banda_modo"))}</legend>
          <label><input type="radio" name="modo-banda" value="todas" checked> ${esc(t("modo_todas"))}</label>
          <label><input type="radio" name="modo-banda" value="alguna"> ${esc(t("modo_alguna"))}</label></fieldset>`);

      // Fecha de la última verificación de enlaces, para el pie.
      const ultima = todos.reduce((m, r) => (r.comprobado > m ? r.comprobado : m), "");
      if ($("pie-fecha")) $("pie-fecha").textContent = ultima ? fecha(ultima) : "—";

      const conFiltros = leerDeUrl();
      aplicar();
      // Con países en el enlace, el mapa va a ellos; sin filtros, al país del visitante.
      if (multis.pais.valores.size) encuadrarPais(...multis.pais.valores);
      else if (!conFiltros && propio) encuadrarPais(propio);
    })
    .catch((err) => {
      $("contador").textContent = t("error_datos", { e: err.message });
    });
})();
