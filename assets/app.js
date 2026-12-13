/* Map and list of SDR receivers. No build dependencies: Leaflet + MarkerCluster from a CDN. */
(function () {
  "use strict";

  const PAGE_SIZE = 200;          // list rows painted in one go
  const BANDS = ["VLF", "LF", "MF", "HF", "VHF", "UHF", "SHF"];
  const $ = (id) => document.getElementById(id);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const { t, locale } = window.SDR_I18N;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
  // Only http(s) links: the data comes from third parties.
  const safeUrl = (u) => (/^https?:\/\//i.test(u) ? u : "#");
  const NEW_TAB = `<span class="sr">${esc(t("new_tab"))}</span>`;
  const linkTo = (r, text, extra = "") =>
    `<a href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener"${extra}>${esc(text)}${NEW_TAB}</a>`;

  /* ---------- Visitor's country (from the time zone, no permissions or external services) ---------- */
  function visitorCountry() {
    const countries = window.SDR_COUNTRIES || {};
    let iso = "";
    try { iso = (window.SDR_TIMEZONES || {})[Intl.DateTimeFormat().resolvedOptions().timeZone] || ""; } catch (e) { /* */ }
    if (!iso) {
      const language = (navigator.languages || [navigator.language]).find((l) => /-[A-Z]{2}$/i.test(l || ""));
      if (language) iso = language.slice(-2).toUpperCase();
    }
    if (!iso || !countries[iso]) return null;
    let name = countries[iso];
    try { name = new Intl.DisplayNames([locale], { type: "region" }).of(iso) || name; } catch (e) { /* */ }
    return { iso, csv: countries[iso], name };
  }
  const visitor = visitorCountry();

  // Countries are in English in the CSV; on screen, in the chosen language (Spain -> España).
  const isoOf = {};
  Object.entries(window.SDR_COUNTRIES || {}).forEach(([iso, n]) => { isoOf[n] = iso; });
  let regions = null;
  try { regions = new Intl.DisplayNames([locale], { type: "region" }); } catch (e) { /* old browser */ }
  function countryNameOf(csv) {
    const iso = isoOf[csv];
    if (!csv || !iso || !regions) return csv || "";
    try { const n = regions.of(iso); return n && n !== iso ? n : csv; } catch (e) { return csv; }
  }

  /* ---------- Map ---------- */
  const map = L.map("map", { worldCopyJump: true }).setView([30, 0], 2);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  const clusters = L.markerClusterGroup({
    chunkedLoading: true, maxClusterRadius: 45,
    spiderLegPolylineOptions: { weight: 1.5, color: "#c2c2c2", opacity: 0.8 },   // visible on the dark map
  });
  map.addLayer(clusters);

  // Accessible name for marker clusters (Leaflet only paints the number).
  function nameClusters() {
    $("map").querySelectorAll(".marker-cluster").forEach((el) => {
      el.setAttribute("aria-label", t("cluster", { n: el.textContent.trim() }));
    });
  }
  map.on("moveend zoomend", () => setTimeout(nameClusters, 300));
  clusters.on("animationend", nameClusters);

  const Legend = L.Control.extend({
    options: { position: "bottomleft" },
    onAdd() {
      // On narrow screens it starts folded, so it does not cover markers.
      const d = L.DomUtil.create("details", "legend");
      d.open = !matchMedia("(max-width: 600px)").matches;
      d.innerHTML = `<summary>${esc(t("legend"))}</summary><div>` + ["WebSDR", "KiwiSDR", "OpenWebRX"]
        .map((t) => `<span class="chip ${t}">${t}</span>`).join("") + "</div>";
      L.DomEvent.disableClickPropagation(d);
      return d;
    },
  });
  map.addControl(new Legend());

  let receivers = [];
  let shown = [];
  let painted = 0;
  const markers = new Map(); // id -> marker
  let focusOrigin = null;        // button that opened a popup, to give it the focus back

  function iconFor(type) {
    const kind = ["WebSDR", "KiwiSDR", "OpenWebRX"].includes(type) ? type : "other";
    // The dot looks 14 px wide, but the clickable area is 28 px (WCAG 2.5.8: at least 24).
    return L.divIcon({ className: "marker", html: `<span class="dot ${kind}"></span>`, iconSize: [28, 28] });
  }

  // "0.000–30.000 MHz; 144.0–146.0 MHz" -> total coverage and number of ranges.
  function summarizeFrequencies(text) {
    const ranges = [...String(text || "").matchAll(/(-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)/g)]
      .map((m) => [Math.max(0, parseFloat(m[1])), parseFloat(m[2])]);
    if (!ranges.length) return "";
    const fmt = (n) => (n >= 100 ? n.toFixed(0) : n >= 1 ? n.toFixed(1) : n.toFixed(3)).replace(/\.0+$/, "");
    const min = Math.min(...ranges.map((r) => r[0])), max = Math.max(...ranges.map((r) => r[1]));
    const total = `${fmt(min)}–${fmt(max)} MHz`;
    return ranges.length > 1 ? t("ranges", { r: total, n: ranges.length }) : total;
  }

  function popup(r) {
    return `<div class="popup">
      <h2>${linkTo(r, r.name || r.url)}</h2>
      <p><span class="chip ${esc(r.type)}">${esc(r.type || "?")}</span> ${esc(r.bands.join(", "))}</p>
      <p>${esc([r.place, r.countryName].filter(Boolean).join(", "))}${r.locator ? " · " + esc(r.locator) : ""}</p>
      ${!r.frequencies ? "" : r.frequencies.split(";").length > 3
        ? `<p>${esc(summarizeFrequencies(r.frequencies))}</p>
           <details><summary>${esc(t("show_ranges"))}</summary><p class="freq">${esc(r.frequencies)}</p></details>`
        : `<p class="freq">${esc(r.frequencies)}</p>`}
      <p>${linkTo(r, r.url)}</p>
      ${r.websdr_org ? `<p>${esc(t("also_websdr"))}</p>` : ""}
      <p><button type="button" class="show-sheet" data-id="${r.id}">${esc(t("show_details"))}</button></p>
    </div>`;
  }

  /* Frame the receivers of a country, without letting a distant territory
     (Hawaii, Canary Islands…) force half the world into view. */
  function frameCountry(...names) {
    const points = receivers.filter((r) => names.includes(r.country) && markers.has(r.id)).map((r) => [r.lat, r.lon]);
    if (!points.length) return false;
    // Points near the median stay: no Canary Islands for Spain, no Hawaii for the US.
    const median = (v) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor((s.length - 1) / 2)]; };
    const center = [median(points.map((p) => p[0])), median(points.map((p) => p[1]))];
    const dist = points.map((p) => Math.hypot(p[0] - center[0], (p[1] - center[1]) * Math.cos(center[0] * Math.PI / 180)));
    const limit = Math.max(3 * median(dist), 4);
    const near = points.filter((p, i) => dist[i] <= limit);
    map.fitBounds(L.latLngBounds(near).pad(0.1), { maxZoom: 7, animate: !reducedMotion.matches });
    return true;
  }

  if (visitor) {
    const Framing = L.Control.extend({
      options: { position: "topright" },
      onAdd() {
        const d = L.DomUtil.create("div", "leaflet-bar frame");
        d.innerHTML = `<button type="button" data-frame="country">${esc(visitor.name)}</button>` +
          `<button type="button" data-frame="world">${esc(t("world"))}</button>`;
        L.DomEvent.disableClickPropagation(d);
        d.addEventListener("click", (e) => {
          const b = e.target.closest("button");
          if (!b) return;
          if (b.dataset.frame === "country") frameCountry(visitor.csv);
          else map.setView([30, 0], 2, { animate: !reducedMotion.matches });
        });
        return d;
      },
    });
    map.addControl(new Framing());
  }

  /* ---------- Multiple-choice filters ---------- */
  const multis = {};   // field -> { values: Set, ... }
  let bandMode = "all";   // "all": the receiver has every selected band; "any": at least one

  function createMulti(node, options, extra = "") {
    const field = node.dataset.field;
    const name = t(field + "_name"), allText = t(field + "_all");
    const search = field === "country" ? t("country_search") : "";
    const id = "m-" + field;
    node.innerHTML = `
      <button type="button" class="multi-button" aria-expanded="false" aria-controls="${id}">
        <span class="sr">${esc(name)}: </span><span class="multi-text">${esc(allText)}</span>
      </button>
      <div class="multi-panel" id="${id}" role="group" aria-label="${esc(name)}" hidden>
        ${search ? `<input type="search" class="multi-search" placeholder="${esc(search)}…" aria-label="${esc(search)}">` : ""}
        <div class="multi-options">
          ${options.map(([v, label, n]) => `<label class="multi-op"><input type="checkbox" value="${esc(v)}" data-label="${esc(label)}">
            <span>${esc(label)}</span><span class="multi-n">${n}</span></label>`).join("")}
        </div>
        <p class="multi-empty" hidden>${esc(t("no_results"))}</p>${extra}
        <div class="multi-footer"><button type="button" class="multi-clear">${esc(t("clear_selection"))}</button><button type="button" class="multi-done">${esc(t("done"))}</button></div>
      </div>`;
    const button = node.querySelector(".multi-button");
    const panel = node.querySelector(".multi-panel");
    const boxes = [...node.querySelectorAll(".multi-op input")];
    const searchBox = node.querySelector(".multi-search");
    const list = node.querySelector(".multi-options");
    const labels = boxes.map((c) => c.parentElement);   // original order
    const m = { values: new Set(), node, button, panel, boxes };
    // For bands, "all" reads "HF + VHF"; "any", "HF / VHF".
    const summary = (checkedBoxes) => {
      if (checkedBoxes.length === 1) return checkedBoxes[0].dataset.label;
      if (field === "band" && checkedBoxes.length <= 3) return checkedBoxes.map((c) => c.value).join(bandMode === "all" ? " + " : " / ");
      return t(field + "_many", { n: checkedBoxes.length });
    };

    m.paint = () => {
      const checkedBoxes = boxes.filter((c) => c.checked);
      m.values = new Set(checkedBoxes.map((c) => c.value));
      node.querySelector(".multi-text").textContent =
        !checkedBoxes.length ? allText : summary(checkedBoxes);
      button.classList.toggle("active", checkedBoxes.length > 0);
    };
    // Count for each option with the other filters applied; those left at 0 are dimmed.
    m.setCounts = (c) => boxes.forEach((cb) => {
      const n = c.get(cb.value) || 0;
      cb.parentElement.querySelector(".multi-n").textContent = n;
      cb.parentElement.classList.toggle("zero", !n);
    });
    m.set = (vals) => { boxes.forEach((c) => { c.checked = vals.includes(c.value); }); m.paint(); };
    m.open = (open) => {
      if (open) {
        Object.values(multis).forEach((o) => o !== m && o.open(false));
        // Checked ones on top; the rest in their order.
        labels.filter((l) => l.firstChild.checked).concat(labels.filter((l) => !l.firstChild.checked))
          .forEach((l) => list.appendChild(l));
        list.scrollTop = 0;
      }
      panel.hidden = !open;
      button.setAttribute("aria-expanded", String(open));
      // On touch screens the search box is not focused: it would open the keyboard.
      if (open) ((touch.matches ? null : searchBox) || boxes.find((c) => c.checked) || boxes[0])?.focus();
    };

    button.addEventListener("click", () => m.open(panel.hidden));
    panel.addEventListener("change", (e) => {
      if (e.target.name === "mode-band") { bandMode = e.target.value; m.paint(); apply(); return; }
      if (e.target.type !== "checkbox") return;
      m.paint();
      apply();
      // When countries are chosen, the map goes to them.
      if (field === "country" && m.values.size) frameCountry(...m.values);
    });
    node.querySelector(".multi-clear").addEventListener("click", () => { m.set([]); apply(); (searchBox || boxes[0]).focus(); });
    node.querySelector(".multi-done").addEventListener("click", () => { m.open(false); button.focus(); });
    if (searchBox) {
      searchBox.addEventListener("input", () => {
        const q = searchBox.value.trim().toLowerCase();
        let found = 0;
        boxes.forEach((c) => {
          const matches = !q || c.value.toLowerCase().includes(q) || c.dataset.label.toLowerCase().includes(q);
          c.parentElement.hidden = !matches; found += matches;
        });
        node.querySelector(".multi-empty").hidden = found > 0;
      });
    }
    // Keyboard: Escape closes and returns the focus; arrows move through the visible options.
    node.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panel.hidden) { e.preventDefault(); m.open(false); button.focus(); return; }
      if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || e.target.type === "radio") return;
      if (panel.hidden) { if (e.target === button && e.key === "ArrowDown") { e.preventDefault(); m.open(true); } return; }
      const vis = boxes.filter((c) => !c.parentElement.hidden);
      if (!vis.length) return;
      e.preventDefault();
      const i = vis.indexOf(document.activeElement);
      const j = e.key === "ArrowDown" ? Math.min(i + 1, vis.length - 1) : (i <= 0 ? -1 : i - 1);
      (j < 0 ? (searchBox || vis[0]) : vis[j]).focus();
    });
    node.addEventListener("focusout", (e) => { if (!node.contains(e.relatedTarget) && e.relatedTarget) m.open(false); });
    multis[field] = m;
  }
  document.addEventListener("click", (e) => {
    Object.values(multis).forEach((m) => { if (!m.node.contains(e.target)) m.open(false); });
  });

  function readFilters() {
    return {
      text: $("f-text").value.trim().toLowerCase(),
      country: multis.country.values,
      type: multis.type.values,
      band: multis.band.values,
      websdr: $("f-websdr").checked,
    };
  }

  function passes(r, f) {
    if (f.country.size && !f.country.has(r.country)) return false;
    if (f.type.size && !f.type.has(r.type)) return false;
    if (f.band.size && !(bandMode === "all"
      ? [...f.band].every((b) => r.bands.includes(b)) : r.bands.some((b) => f.band.has(b)))) return false;
    if (f.websdr && !r.websdr_org) return false;
    if (f.text && !r._search.includes(f.text)) return false;
    return true;
  }

  // Several values = the parameter repeated (?country=Spain&country=France): some countries contain a comma.
  function saveToUrl(f) {
    const p = new URLSearchParams();
    if (f.text) p.set("text", $("f-text").value.trim());
    ["country", "type", "band"].forEach((k) => f[k].forEach((v) => p.append(k, v)));
    if (f.band.size > 1 && bandMode === "any") p.set("bands", "any");
    if (f.websdr) p.set("websdr", "1");
    const q = p.toString();
    history.replaceState(null, "", q ? "?" + q : location.pathname);
  }

  function readFromUrl() {
    // Links shared before the parameters were renamed to English still work.
    const OLD = { texto: "text", pais: "country", tipo: "type", banda: "band", bandas: "bands" };
    const p = new URLSearchParams();
    new URLSearchParams(location.search).forEach((v, k) => p.append(OLD[k] || k, k === "bandas" && v === "alguna" ? "any" : v));
    $("f-text").value = p.get("text") || "";
    ["country", "type", "band"].forEach((k) => multis[k].set(p.getAll(k)));
    bandMode = p.get("bands") === "any" ? "any" : "all";
    document.querySelectorAll('input[name="mode-band"]').forEach((i) => { i.checked = i.value === bandMode; });
    multis.band.paint();
    $("f-websdr").checked = p.get("websdr") === "1";
    return [...p.keys()].length > 0;
  }

  /* ---------- List ---------- */
  function apply() {
    if (!multis.country) return;   // the data has not arrived yet
    const f = readFilters();
    const activeCount = f.country.size + f.type.size + f.band.size + (f.websdr ? 1 : 0);
    $("show-filters").textContent = activeCount ? t("filters_n", { n: activeCount }) : t("filters");
    $("show-filters").classList.toggle("active", activeCount > 0);
    saveToUrl(f);
    shown = receivers.filter((r) => passes(r, f));
    // Counts of each filter follow the others (its own does not count: everything unchecked would show 0).
    ["country", "type", "band"].forEach((field) => {
      const withoutThis = { ...f, [field]: new Set() };
      const c = new Map();
      receivers.forEach((r) => {
        if (!passes(r, withoutThis)) return;
        (field === "band" ? r.bands : [r[field]]).forEach((v) => v && c.set(v, (c.get(v) || 0) + 1));
      });
      multis[field].setCounts(c);
    });

    clusters.clearLayers();
    clusters.addLayers(shown.filter((r) => markers.has(r.id)).map((r) => markers.get(r.id)));
    setTimeout(nameClusters, 300);

    const unlocated = shown.filter((r) => !markers.has(r.id)).length;
    $("counter").textContent =
      t("counter", { v: shown.length.toLocaleString(locale), t: receivers.length.toLocaleString(locale) }) +
      (unlocated ? t("without_location", { n: unlocated }) : "");

    $("rows").innerHTML = "";
    painted = 0;
    paintMore();
  }

  function paintMore() {
    const chunk = shown.slice(painted, painted + PAGE_SIZE);
    const html = chunk.map((r) => `<tr data-id="${r.id}">
      <td title="${esc(r.name || r.url)}"><button type="button" class="open-sheet">${esc(r.name || r.url)}</button></td>
      <td title="${esc(r.countryName)}">${esc(r.countryName)}</td>
      <td title="${esc(r.place)}">${esc(r.place)}</td>
      <td><span class="chip ${esc(r.type)}" title="${esc(r.type)}"><span class="chip-txt">${esc(r.type || "?")}</span></span></td>
      <td title="${esc(r.bands.join(", "))}">${esc(r.bands.join(", "))}</td>
      <td class="show">${markers.has(r.id)
        ? `<button type="button" class="show-map" aria-label="${esc(t("show_on_map", { x: r.name || r.url }))}" title="${esc(t("th_show"))}"></button>`
        : `<span class="sr">${esc(t("no_location"))}</span>`}</td>
    </tr>`).join("");
    $("rows").insertAdjacentHTML("beforeend", html);
    painted += chunk.length;
    $("more").hidden = painted >= shown.length;
  }

  function showOnMap(id, fromKeyboard) {
    const m = markers.get(id);
    if (!m) return;
    if (document.body.dataset.view === "list") setView("map");
    else if (document.body.dataset.view === "both") {
      $("map").scrollIntoView({ block: "center", behavior: reducedMotion.matches ? "auto" : "smooth" });
    }
    const open = () => {
      m.openPopup();
      if (fromKeyboard) m.getPopup().getElement()?.querySelector("a")?.focus();
    };
    clusters.zoomToShowLayer(m, () => {
      // A lone receiver is not clustered and the map would not zoom in: do it by hand.
      if (map.getZoom() >= 6) { open(); return; }
      map.once("moveend", open);
      map.setView(m.getLatLng(), 8, { animate: !reducedMotion.matches });
    });
  }

  // Pressing a row opens its details; the icon on the right goes to the receiver on the large map.
  $("rows").addEventListener("click", (e) => {
    const tr = e.target.closest("tr[data-id]");
    if (!tr) return;
    const id = Number(tr.dataset.id);
    const button = e.target.closest(".show-map");
    if (button) {
      focusOrigin = button;
      // e.detail === 0: pressed with the keyboard (Enter or space).
      showOnMap(id, e.detail === 0);
      return;
    }
    openSheet(id, tr.querySelector(".open-sheet"));
  });
  $("map").addEventListener("click", (e) => {
    const b = e.target.closest(".show-sheet");
    if (b) { map.closePopup(); openSheet(Number(b.dataset.id), null); }
  });
  function markRow(id) {
    document.querySelectorAll("#rows tr.current").forEach((tr) => { tr.classList.remove("current"); tr.removeAttribute("aria-current"); });
    const tr = id != null && document.querySelector(`#rows tr[data-id="${id}"]`);
    if (tr) { tr.classList.add("current"); tr.setAttribute("aria-current", "true"); }
  }
  map.on("popupopen", (e) => markRow(e.popup._source?.options.receiverId));
  map.on("popupclose", () => {
    markRow(null);
    if (focusOrigin && document.body.contains(focusOrigin) &&
        (!document.activeElement || document.activeElement === document.body || $("map").contains(document.activeElement))) {
      focusOrigin.focus();
    }
    focusOrigin = null;
  });

  /* ---------- Views on narrow screens ---------- */
  // Map and list (framed map; one finger scrolls the page and two move the map), map only or list only.
  const narrow = matchMedia("(max-width: 900px)");
  const touch = matchMedia("(pointer: coarse)");
  const hint = document.createElement("div");
  hint.className = "hint-map";
  hint.setAttribute("aria-hidden", "true");
  hint.textContent = t("two_fingers");
  $("map").appendChild(hint);
  let view = "both";
  try { view = localStorage.getItem("view") || view; } catch (e) { /* no storage */ }

  function setView(v) {
    if (!["both", "map", "list"].includes(v)) v = "both";
    view = v;
    try { localStorage.setItem("view", v); } catch (e) { /* no storage */ }
    document.body.dataset.view = narrow.matches ? v : "";
    document.querySelectorAll(".views button").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.view === v)));
    if (narrow.matches && v === "both" && touch.matches) map.dragging.disable(); else map.dragging.enable();
    map.invalidateSize();
  }
  document.querySelector(".views").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-view]");
    if (b) { setView(b.dataset.view); window.scrollTo({ top: 0 }); }
  });
  // On narrow screens the filters fold behind the "Filters (n)" button; the search box stays in view.
  let filtersOpen = false;
  function paintFilters() {
    const foldable = narrow.matches;
    $("filters-more").hidden = foldable && !filtersOpen;
    $("show-filters").setAttribute("aria-expanded", String(!foldable || filtersOpen));
  }
  $("show-filters").addEventListener("click", () => {
    filtersOpen = !filtersOpen;
    paintFilters();
    if (filtersOpen) document.querySelector(".multi-button")?.focus();
  });

  narrow.addEventListener("change", () => { setView(view); paintFilters(); });
  setView(view);
  paintFilters();

  let hideHint;
  $("map").addEventListener("touchmove", (e) => {
    if (map.dragging.enabled() || e.touches.length !== 1) return;
    hint.classList.add("visible");
    clearTimeout(hideHint);
    hideHint = setTimeout(() => hint.classList.remove("visible"), 1200);
  }, { passive: true });

  /* ---------- Notice for phones ---------- */
  const isPhone = (navigator.userAgentData && navigator.userAgentData.mobile) ||
    /Android.+Mobile|iPhone|iPod|Windows Phone/i.test(navigator.userAgent) ||
    matchMedia("(pointer: coarse) and (max-width: 600px)").matches;
  let noticeSeen = false;
  try { noticeSeen = localStorage.getItem("phone-notice") === "1"; } catch (e) { /* no storage */ }
  $("phone-notice-close").addEventListener("click", () => {
    $("phone-notice").hidden = true;
    try { localStorage.setItem("phone-notice", "1"); } catch (e) { /* no storage */ }
    $("f-text").focus();
  });

  /* ---------- Welcome ---------- */
  // Only on the first visit and on large screens; the footer opens it again. On phones it does not cover
  // the page (search engines penalize that): the short large-screen notice is shown instead.
  // Without storage it does not open by itself: it would on every visit.
  const welcome = $("welcome");
  let welcomeSeen = true;
  try { welcomeSeen = localStorage.getItem("welcome") === "1"; } catch (e) { /* no storage */ }
  $("welcome-phone").hidden = !isPhone;
  welcome.addEventListener("click", (e) => {
    if (e.target === welcome || e.target.closest("button")) welcome.close();
  });
  welcome.addEventListener("close", () => {
    try {
      localStorage.setItem("welcome", "1");
      if (isPhone) localStorage.setItem("phone-notice", "1");
    } catch (e) { /* no storage */ }
  });
  $("show-welcome").addEventListener("click", () => welcome.showModal());
  const smallScreen = isPhone || matchMedia("(max-width: 600px)").matches;
  if (!welcomeSeen && !smallScreen) welcome.showModal();
  else if (isPhone && !noticeSeen) $("phone-notice").hidden = false;

  /* ---------- Receiver details ---------- */
  // Modal dialog: links on top, small map and all the data. Escape or the backdrop closes it.
  const sheet = $("sheet");
  let miniMap = null, miniMarker = null, currentReceiver = null, sheetOpener = null;

  function formatDate(iso) {
    try { return new Date(iso + "T12:00:00").toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" }); }
    catch (e) { return iso; }
  }
  function ranges(text) {
    const seen = new Set();
    return String(text || "").split(";").map((x) => x.trim()).filter((x) => x && !seen.has(x) && seen.add(x));
  }

  function openSheet(id, opener) {
    const r = receivers.find((x) => x.id === id);
    if (!r) return;
    currentReceiver = r;
    sheetOpener = opener || document.activeElement;
    const hasMap = typeof r.lat === "number" && typeof r.lon === "number";
    const where = [r.place, r.countryName].filter(Boolean).join(", ");
    const status = r.status ? t("status_" + r.status) : t("status_none");
    const list = ranges(r.frequencies);
    const row = (k, v) => (v ? `<div><dt>${esc(t(k))}</dt><dd>${v}</dd></div>` : "");

    $("sheet-title").textContent = r.name || r.url;
    $("sheet-body").innerHTML = `
      <div class="sheet-links">
        <a class="button-primary" href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener">${esc(t("open_receiver"))}${NEW_TAB}</a>
        ${hasMap ? `<button type="button" class="button" data-action="map">${esc(t("th_show"))}</button>` : ""}
        <button type="button" class="button" data-action="copy">${esc(t("copy_link"))}</button>
        <span class="sheet-copied" role="status"></span>
        <p class="sheet-url">${linkTo(r, r.url)}</p>
      </div>
      <div class="sheet-grid">
        <div class="sheet-map" ${hasMap ? `id="sheet-map" role="region" aria-label="${esc(t("map_of", { x: where || r.name }))}"` : ""}>
          ${hasMap ? "" : `<p>${esc(t("no_location"))}</p>`}
        </div>
        <dl class="sheet-data">
          ${row("th_type", `<span class="chip ${esc(r.type)}">${esc(r.type || "?")}</span>`)}
          ${row("th_bands", esc(r.bands.join(", ")))}
          ${row("f_location", esc(where))}
          ${row("f_locator", esc(r.locator))}
          ${row("f_coordinates", hasMap ? esc(`${r.lat.toFixed(4)}, ${r.lon.toFixed(4)}`) : "")}
          ${row("f_status", esc(status) + (r.checked ? ` <span class="dim">· ${esc(t("checked_on", { f: formatDate(r.checked) }))}</span>` : ""))}
          ${row("f_websdr", r.websdr_org ? esc(t("yes")) : "")}
          ${row("f_source", esc(r.source))}
        </dl>
      </div>
      ${list.length ? `<section class="sheet-freq" aria-labelledby="sheet-freq-t">
        <h3 id="sheet-freq-t">${esc(t("f_frequencies"))} <span class="dim">${esc(summarizeFrequencies(r.frequencies))}</span></h3>
        <ul>${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      </section>` : ""}`;

    sheet.showModal();
    sheet.querySelector(".sheet-body").scrollTop = 0;
    if (hasMap) {
      const spot = [r.lat, r.lon];
      if (!miniMap) {
        miniMap = L.map("sheet-map", { zoomControl: true, attributionControl: true, scrollWheelZoom: false });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(miniMap);
      } else {
        // The container is new each time: the map is mounted in it again.
        $("sheet-map").replaceWith(miniMap.getContainer());
        miniMap.getContainer().id = "sheet-map";
        miniMap.getContainer().hidden = false;
        miniMap.getContainer().setAttribute("role", "region");
        miniMap.getContainer().setAttribute("aria-label", t("map_of", { x: where || r.name }));
      }
      if (miniMarker) miniMarker.remove();
      miniMarker = L.marker(spot, { icon: iconFor(r.type), keyboard: false, interactive: false }).addTo(miniMap);
      miniMap.invalidateSize();
      miniMap.setView(spot, 9, { animate: false });
    }
  }

  sheet.addEventListener("click", (e) => {
    if (e.target === sheet) { sheet.close(); return; }   // backdrop pressed
    const b = e.target.closest("[data-action]");
    if (!b || !currentReceiver) return;
    if (b.dataset.action === "map") {
      const r = currentReceiver;
      sheet.close();
      focusOrigin = null;
      showOnMap(r.id, false);
    } else if (b.dataset.action === "copy") {
      const hint = sheet.querySelector(".sheet-copied");
      navigator.clipboard?.writeText(currentReceiver.url).then(() => { hint.textContent = t("link_copied"); },
        () => { hint.textContent = ""; });
    }
  });
  sheet.querySelector(".sheet-close").addEventListener("click", () => sheet.close());
  sheet.addEventListener("close", () => {
    // The small map is kept outside to reuse it; the focus returns to where it was.
    if (miniMap) document.body.appendChild(Object.assign(miniMap.getContainer(), { hidden: true }));
    if (sheetOpener && document.body.contains(sheetOpener)) sheetOpener.focus();
    currentReceiver = null;
  });

  /* ---------- Other controls ---------- */
  let timer;
  $("f-text").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(apply, 250); });
  $("f-websdr").addEventListener("change", apply);
  $("f-clear").addEventListener("click", () => {
    $("f-text").value = "";
    Object.values(multis).forEach((m) => m.set([]));
    $("f-websdr").checked = false;
    apply();
  });
  $("more").addEventListener("click", () => {
    const first = painted;
    paintMore();
    $("rows").rows[first]?.querySelector("a")?.focus();
  });

  /* ---------- Loading ---------- */
  // Language pages live one folder down: data-root leads back to the root of the site.
  fetch((document.documentElement.dataset.root || "") + "data/receivers.json")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => {
      receivers = data.map((r) => {
        const shownName = countryNameOf(r.country);
        return {
          ...r,
          countryName: shownName,
          _search: [r.name, r.url, r.country, shownName, r.place, r.locator, r.type, r.bands.join(" ")]
            .join(" ").toLowerCase(),
        };
      });
      // Those in the visitor's country first; those without a country, last.
      const own = visitor ? visitor.csv : null;
      receivers.sort((a, b) => ((b.country === own) - (a.country === own)) || (!a.country - !b.country) ||
        a.countryName.localeCompare(b.countryName, locale) || a.place.localeCompare(b.place, locale) ||
        a.name.localeCompare(b.name, locale));
      receivers.forEach((r) => {
        if (typeof r.lat === "number" && typeof r.lon === "number") {
          const m = L.marker([r.lat, r.lon], { icon: iconFor(r.type), title: r.name || r.url, receiverId: r.id });
          m.bindPopup(() => popup(r), { maxWidth: 320 });
          m.on("add", () => m.getElement()?.setAttribute("aria-label", `${r.name || r.url} (${r.type || "SDR"})`));
          markers.set(r.id, m);
        }
      });

      const countValues = (vals) => {
        const c = new Map();
        vals.forEach((v) => v && c.set(v, (c.get(v) || 0) + 1));
        return c;
      };
      const byCountry = countValues(receivers.map((r) => r.country));
      const countries = [...byCountry].map(([v, n]) => [v, countryNameOf(v), n]).sort((a, b) => a[1].localeCompare(b[1], locale));
      if (own && byCountry.has(own)) countries.unshift(...countries.splice(countries.findIndex((p) => p[0] === own), 1));
      createMulti(document.querySelector('.multi[data-field="country"]'), countries);
      createMulti(document.querySelector('.multi[data-field="type"]'),
        [...countValues(receivers.map((r) => r.type))].map(([v, n]) => [v, v, n]).sort((a, b) => a[0].localeCompare(b[0], "en")));
      const byBand = countValues(receivers.flatMap((r) => r.bands));
      createMulti(document.querySelector('.multi[data-field="band"]'),
        BANDS.filter((b) => byBand.has(b)).map((b) => [b, b, byBand.get(b)]),
        `<fieldset class="multi-mode"><legend>${esc(t("band_mode"))}</legend>
          <label><input type="radio" name="mode-band" value="all" checked> ${esc(t("mode_all"))}</label>
          <label><input type="radio" name="mode-band" value="any"> ${esc(t("mode_any"))}</label></fieldset>`);

      // Date of the latest link check, for the footer.
      const latest = receivers.reduce((m, r) => (r.checked > m ? r.checked : m), "");
      if ($("checked-date")) $("checked-date").textContent = latest ? formatDate(latest) : "—";

      const hasFilters = readFromUrl();
      apply();
      // With countries in the link, the map goes to them; without filters, to the visitor's country.
      if (multis.country.values.size) frameCountry(...multis.country.values);
      else if (!hasFilters && own) frameCountry(own);
    })
    .catch((err) => {
      $("counter").textContent = t("data_error", { e: err.message });
    });
})();
