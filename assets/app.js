/* Mapa y listado de receptores SDR. Sin dependencias de build: Leaflet + MarkerCluster por CDN. */
(function () {
  "use strict";

  const PAGINA = 200;          // filas de la lista que se pintan de golpe
  const $ = (id) => document.getElementById(id);

  const mapa = L.map("mapa", { worldCopyJump: true }).setView([30, 0], 2);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(mapa);
  const grupo = L.markerClusterGroup({ chunkedLoading: true, maxClusterRadius: 45 });
  mapa.addLayer(grupo);

  let todos = [];
  let visibles = [];
  let pintadas = 0;
  const marcadores = new Map(); // id -> marker

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));

  // Solo enlaces http(s): el dato viene de terceros.
  const enlaceSeguro = (u) => (/^https?:\/\//i.test(u) ? u : "#");

  function icono(tipo) {
    const clase = ["WebSDR", "KiwiSDR", "OpenWebRX"].includes(tipo) ? tipo : "otro";
    return L.divIcon({
      className: "",
      html: `<span class="punto ${clase}"></span>`,
      iconSize: [12, 12],
    });
  }

  function popup(r) {
    return `<div class="popup">
      <h3><a href="${esc(enlaceSeguro(r.enlace))}" target="_blank" rel="noopener">${esc(r.nombre || r.enlace)}</a></h3>
      <p><span class="chip ${esc(r.tipo)}">${esc(r.tipo || "?")}</span> ${esc(r.bandas.join(", "))}</p>
      <p>${esc([r.localidad, r.pais].filter(Boolean).join(", "))}${r.locator ? " · " + esc(r.locator) : ""}</p>
      ${r.frecuencias ? `<p class="frec">${esc(r.frecuencias)}</p>` : ""}
      <p><a href="${esc(enlaceSeguro(r.enlace))}" target="_blank" rel="noopener">${esc(r.enlace)}</a></p>
      ${r.websdr_org ? "<p>También en websdr.org</p>" : ""}
    </div>`;
  }

  function rellenarSelect(sel, valores) {
    [...new Set(valores)].filter(Boolean).sort((a, b) => a.localeCompare(b, "es"))
      .forEach((v) => sel.add(new Option(v, v)));
  }

  function leerFiltros() {
    return {
      texto: $("f-texto").value.trim().toLowerCase(),
      pais: $("f-pais").value,
      tipo: $("f-tipo").value,
      banda: $("f-banda").value,
      websdr: $("f-websdr").checked,
    };
  }

  function pasa(r, f) {
    if (f.pais && r.pais !== f.pais) return false;
    if (f.tipo && r.tipo !== f.tipo) return false;
    if (f.banda && !r.bandas.includes(f.banda)) return false;
    if (f.websdr && !r.websdr_org) return false;
    if (f.texto && !r._busqueda.includes(f.texto)) return false;
    return true;
  }

  function guardarEnUrl(f) {
    const p = new URLSearchParams();
    Object.entries(f).forEach(([k, v]) => { if (v) p.set(k, v === true ? "1" : v); });
    const q = p.toString();
    history.replaceState(null, "", q ? "?" + q : location.pathname);
  }

  function leerDeUrl() {
    const p = new URLSearchParams(location.search);
    $("f-texto").value = p.get("texto") || "";
    $("f-pais").value = p.get("pais") || "";
    $("f-tipo").value = p.get("tipo") || "";
    $("f-banda").value = p.get("banda") || "";
    $("f-websdr").checked = p.get("websdr") === "1";
  }

  function aplicar() {
    const f = leerFiltros();
    guardarEnUrl(f);
    visibles = todos.filter((r) => pasa(r, f));

    grupo.clearLayers();
    grupo.addLayers(visibles.filter((r) => marcadores.has(r.id)).map((r) => marcadores.get(r.id)));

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
      <td title="${esc(r.nombre || r.enlace)}"><a href="${esc(enlaceSeguro(r.enlace))}" target="_blank" rel="noopener">${esc(r.nombre || r.enlace)}</a></td>
      <td title="${esc(r.pais)}">${esc(r.pais)}</td>
      <td title="${esc(r.localidad)}">${esc(r.localidad)}</td>
      <td><span class="chip ${esc(r.tipo)}">${esc(r.tipo || "?")}</span></td>
      <td title="${esc(r.bandas.join(", "))}">${esc(r.bandas.join(", "))}</td>
    </tr>`).join("");
    $("tabla").insertAdjacentHTML("beforeend", html);
    pintadas += trozo.length;
    $("mas").hidden = pintadas >= visibles.length;
  }

  /* Aviso al entrar desde un teléfono: los receptores SDR se usan mal en pantallas pequeñas. */
  const esTelefono = (navigator.userAgentData && navigator.userAgentData.mobile) ||
    /Android.+Mobile|iPhone|iPod|Windows Phone/i.test(navigator.userAgent) ||
    matchMedia("(pointer: coarse) and (max-width: 600px)").matches;
  let avisoVisto = false;
  try { avisoVisto = localStorage.getItem("aviso-movil") === "1"; } catch (e) { /* sin almacenamiento */ }
  if (esTelefono && !avisoVisto) $("aviso-movil").hidden = false;
  $("aviso-movil-cerrar").addEventListener("click", () => {
    $("aviso-movil").hidden = true;
    try { localStorage.setItem("aviso-movil", "1"); } catch (e) { /* sin almacenamiento */ }
  });

  /* Vistas en pantallas estrechas: mapa y lista (mapa encuadrado, la página desplaza
     con un dedo y el mapa se mueve con dos), solo mapa o solo lista. */
  const estrecha = matchMedia("(max-width: 900px)");
  const tactil = matchMedia("(pointer: coarse)");
  const aviso = document.createElement("div");
  aviso.className = "aviso-mapa";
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
    // En la vista mixta con pantalla táctil, un dedo desplaza la página.
    const mixtaTactil = estrecha.matches && v === "mixta" && tactil.matches;
    if (mixtaTactil) mapa.dragging.disable(); else mapa.dragging.enable();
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

  $("tabla").addEventListener("click", (e) => {
    if (e.target.closest("a")) return;
    const tr = e.target.closest("tr[data-id]");
    if (!tr) return;
    const m = marcadores.get(Number(tr.dataset.id));
    if (!m) return;
    if (document.body.dataset.vista === "lista") ponerVista("mapa");
    else if (document.body.dataset.vista === "mixta") $("mapa").scrollIntoView({ block: "center", behavior: "smooth" });
    grupo.zoomToShowLayer(m, () => m.openPopup());
  });

  let espera;
  $("f-texto").addEventListener("input", () => { clearTimeout(espera); espera = setTimeout(aplicar, 200); });
  ["f-pais", "f-tipo", "f-banda", "f-websdr"].forEach((id) => $(id).addEventListener("change", aplicar));
  $("f-limpiar").addEventListener("click", () => {
    $("f-texto").value = ""; $("f-pais").value = ""; $("f-tipo").value = "";
    $("f-banda").value = ""; $("f-websdr").checked = false;
    aplicar();
  });
  $("mas").addEventListener("click", pintarMas);

  fetch("data/receptores.json")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((datos) => {
      todos = datos.map((r) => ({
        ...r,
        _busqueda: [r.nombre, r.enlace, r.pais, r.localidad, r.locator, r.tipo, r.bandas.join(" ")]
          .join(" ").toLowerCase(),
      }));
      // Los que no tienen país, al final de la lista.
      todos.sort((a, b) => (!a.pais - !b.pais) ||
        a.pais.localeCompare(b.pais, "es") || a.localidad.localeCompare(b.localidad, "es") ||
        a.nombre.localeCompare(b.nombre, "es"));
      todos.forEach((r) => {
        if (typeof r.lat === "number" && typeof r.lon === "number") {
          const m = L.marker([r.lat, r.lon], { icon: icono(r.tipo), title: r.nombre });
          m.bindPopup(() => popup(r), { maxWidth: 320 });
          marcadores.set(r.id, m);
        }
      });
      rellenarSelect($("f-pais"), todos.map((r) => r.pais));
      rellenarSelect($("f-tipo"), todos.map((r) => r.tipo));
      ["VLF", "LF", "MF", "HF", "VHF", "UHF", "SHF"].forEach((b) => $("f-banda").add(new Option(b, b)));
      leerDeUrl();
      aplicar();
    })
    .catch((err) => {
      $("contador").textContent = "No se pudieron cargar los datos (" + err.message + ").";
    });
})();
