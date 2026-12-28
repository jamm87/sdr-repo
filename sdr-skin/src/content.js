/*
 * SDR Skin — content script.
 *
 * Adds an accessible control deck on top of a receiver's own web interface
 * (KiwiSDR, OpenWebRX/OpenWebRX+, WebSDR). It never talks to the receiver's
 * server and never touches audio or waterfall streams: every action is done by
 * operating the page's own controls (setting a value and firing the same DOM
 * events a user would). Everything is reversible with one toggle.
 *
 * Licensed under PolyForm Noncommercial 1.0.0.
 */
(() => {
  'use strict';
  if (window.__sdrSkin) return; // already injected in this page
  window.__sdrSkin = { version: '0.1.0' };

  // ---------------------------------------------------------------- utils --
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const isVisible = (el) => !!el && el.getClientRects().length > 0 &&
    getComputedStyle(el).visibility !== 'hidden';
  const fire = (el, ...types) => types.forEach((t) =>
    el.dispatchEvent(new Event(t, { bubbles: true, cancelable: true })));
  // keydown only: a trailing keyup reaches OpenWebRX+'s global shortcut
  // handler after the editor closes and toggles its receiver panel.
  const pressEnter = (el) => el.dispatchEvent(new KeyboardEvent('keydown', {
    key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true,
  }));
  const setRange = (el, v) => { el.value = String(v); fire(el, 'input', 'change'); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const safe = (fn, fallback = null) => { try { return fn(); } catch (e) { return fallback; } };
  const labelOf = (el) => (el.value && el.tagName === 'INPUT' ? el.value : el.textContent).trim();

  /** Format kHz for display: "7 100.00". */
  function fmtKHz(k) {
    if (k == null || !isFinite(k)) return '—';
    const [i, d] = k.toFixed(2).split('.');
    return i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u2009') + '.' + d;
  }
  /** Words for screen readers: "7 100 kilohertz" or "145.6 megahertz". */
  function speakKHz(k) {
    if (k == null) return 'unknown frequency';
    if (k >= 30000) return `${+(k / 1000).toFixed(4)} megahertz`;
    return `${+k.toFixed(2)} kilohertz`;
  }

  /**
   * Parse what a person types into kHz. Accepts "7100", "7.1 MHz", "145.5M",
   * "433920k", "999". Without a unit, the value that falls inside the receiver's
   * range wins; numbers under 1000 with a decimal point are read as MHz.
   */
  function parseFreq(text, range) {
    const m = String(text).trim().replace(',', '.').match(/^([\d.]+)\s*([kmg]?)(?:hz)?$/i);
    if (!m) return null;
    const n = parseFloat(m[1]);
    if (!isFinite(n)) return null;
    const unit = m[2].toLowerCase();
    if (unit === 'k') return n;
    if (unit === 'm') return n * 1000;
    if (unit === 'g') return n * 1e6;
    const [lo, hi] = range;
    const asK = n, asM = n * 1000;
    const inR = (v) => v >= lo && v <= hi;
    const preferM = n < 1000 && m[1].includes('.');
    if (preferM && inR(asM)) return asM;
    if (inR(asK)) return asK;
    if (inR(asM)) return asM;
    return asK;
  }

  // ------------------------------------------------------------- storage --
  // chrome.storage.local in the extension; an in-memory fallback when the
  // script is injected by hand for testing (never the receiver's storage).
  const mem = {};
  const hasStore = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  const store = {
    async get(key, def) {
      if (hasStore) { const o = await chrome.storage.local.get(key); return o[key] ?? def; }
      return key in mem ? mem[key] : def;
    },
    async set(key, val) {
      if (hasStore) return chrome.storage.local.set({ [key]: val });
      mem[key] = val;
    },
  };

  // ------------------------------------------------------------ adapters --
  // One adapter per platform. Each knows how to read and drive the page's own
  // controls. Selectors come from the audit in README.md.

  const MODE_HINTS = {
    am: 'AM — broadcast stations and aviation.',
    sam: 'Synchronous AM — AM with less fading distortion.',
    amsync: 'Synchronous AM — AM with less fading distortion.',
    lsb: 'Lower sideband — amateur voice below 10 MHz.',
    usb: 'Upper sideband — amateur voice above 10 MHz, digital modes.',
    cw: 'CW — Morse code.',
    nbfm: 'Narrow FM — VHF/UHF voice, repeaters.',
    nfm: 'Narrow FM — VHF/UHF voice, repeaters.',
    fm: 'FM — VHF/UHF voice.',
    wfm: 'Wide FM — FM broadcast radio.',
    drm: 'DRM — digital shortwave broadcasting.',
    iq: 'IQ — raw signal, for experts.',
    dmr: 'DMR — digital voice (needs a digital decoder).',
  };

  // Curated HF presets (kHz). Shown for HF receivers only.
  const HF_PRESETS = [
    { name: '160 m', f: 1840, mode: 'lsb', what: 'amateur' },
    { name: '80 m', f: 3700, mode: 'lsb', what: 'amateur' },
    { name: '60 m', f: 5357, mode: 'usb', what: 'amateur' },
    { name: '49 m', f: 6000, mode: 'am', what: 'broadcast' },
    { name: '40 m', f: 7100, mode: 'lsb', what: 'amateur' },
    { name: '41 m', f: 7300, mode: 'am', what: 'broadcast' },
    { name: '31 m', f: 9650, mode: 'am', what: 'broadcast' },
    { name: 'Time 10 MHz', f: 10000, mode: 'am', what: 'time signal' },
    { name: '30 m', f: 10136, mode: 'usb', what: 'amateur, FT8' },
    { name: '25 m', f: 11800, mode: 'am', what: 'broadcast' },
    { name: '20 m', f: 14200, mode: 'usb', what: 'amateur' },
    { name: '19 m', f: 15400, mode: 'am', what: 'broadcast' },
    { name: '17 m', f: 18130, mode: 'usb', what: 'amateur' },
    { name: '15 m', f: 21250, mode: 'usb', what: 'amateur' },
    { name: '10 m', f: 28500, mode: 'usb', what: 'amateur' },
  ];

  const kiwi = {
    id: 'kiwi',
    name: 'KiwiSDR',
    range: [0, 32000],
    detect: () => !!$('#id-freq-input') && !!$('[class*="id-button-"][class*="id-mode-"]'),
    getFreq() { const v = parseFloat($('#id-freq-input')?.value); return isFinite(v) ? v : null; },
    setFreq(k) {
      const i = $('#id-freq-input');
      i.value = k.toFixed(2);
      fire(i, 'change'); // onchange="freqset_complete(1)"
    },
    modes() {
      return $$('[class*="id-button-"][class*="id-mode-"]').map((b) => ({
        id: (b.className.match(/id-button-(\w+)/) || [])[1], label: b.textContent.trim(), el: b,
      })).filter((m) => m.id);
    },
    getMode() {
      // Kiwi marks the active mode with an inline colour (lime).
      const b = this.modes().find((m) => m.el.style.color && m.el.style.color !== 'white');
      return b ? b.id : null;
    },
    setMode(id) { $(`.id-button-${id}`)?.click(); },
    volume: () => $$('.id-input-volume').find(isVisible) || $('.id-input-volume'),
    squelch: () => $('.id-squelch-value'),
    zoom(dir) { $(dir > 0 ? '.id-zoom-in' : '.id-zoom-out')?.click(); },
    startAudio: () => $$('#id-play-button-container, .id-play-button-container').find(isVisible),
    nativeBands: () => $('#id-select-band'),
    presets: () => HF_PRESETS,
    // The deck replaces this panel; the person can bring it back.
    nativePanel: ['#id-control'],
    clutter: ['#id-top-container', '#id-band-container', '#id-dx-container', '#id-readme',
      '.id-readme', '#id-ext-controls'],
    labels: {
      '#id-freq-input': 'Frequency in kHz',
      '#id-select-band': 'Band',
      '#id-select-ext': 'Extension',
      '.id-input-volume': 'Volume',
      '.id-squelch-value': 'Squelch',
      '.id-pan-value': 'Stereo pan',
      '.id-input-ceildb': 'Waterfall ceiling',
      '.id-input-floordb': 'Waterfall floor',
      '.id-slider-rate': 'Waterfall rate',
      '.id-ident-input1': 'Your name or callsign',
    },
    clickables: '.class-button, .class-icon, [onclick].w3-btn',
  };

  const owrx = {
    id: 'owrx',
    name: 'OpenWebRX',
    range: [0, 1e7],
    detect: () => !!$('.webrx-actual-freq') && !!$('.openwebrx-demodulator-button'),
    getFreq() {
      const m = location.hash.match(/freq=(\d+)/);
      if (m) return +m[1] / 1000;
      const t = $('.webrx-actual-freq > div')?.textContent || '';
      const n = parseFloat(t.replace(/[^\d,.]/g, '').replace(',', '.'));
      if (!isFinite(n)) return null;
      return /GHz/.test(t) ? n * 1e6 : /MHz/.test(t) ? n * 1000 : /kHz/.test(t) ? n : n / 1000;
    },
    async setFreq(k) {
      // Open the page's own frequency editor, enter kHz, confirm with Enter.
      const box = $('.webrx-actual-freq');
      box.firstElementChild.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      await sleep(50);
      const input = $('.input-group input', box);
      const unit = $('.input-group select', box);
      if (!input) throw new Error('frequency editor not found');
      if (unit) { unit.value = '3'; fire(unit, 'change'); }
      input.value = String(+k.toFixed(3));
      pressEnter(input);
    },
    modes() {
      // Not filtered by visibility: the deck must work while the native
      // receiver panel is collapsed. Unsupported modes are hidden inline.
      return $$('.openwebrx-demodulator-button[data-modulation]').filter((b) => b.style.display !== 'none')
        .map((b) => ({ id: b.dataset.modulation, label: b.textContent.trim(), el: b }));
    },
    getMode() {
      const b = $('.openwebrx-demodulator-button.highlighted[data-modulation]');
      return b ? b.dataset.modulation : (location.hash.match(/mod=(\w+)/) || [])[1] || null;
    },
    setMode(id) { $(`.openwebrx-demodulator-button[data-modulation="${id}"]`)?.click(); },
    volume: () => $('#openwebrx-panel-volume'),
    squelch: () => $('.openwebrx-squelch-slider'),
    zoom(dir) { $(dir > 0 ? '[onclick^="zoomInOneStep"]' : '[onclick^="zoomOutOneStep"]')?.click(); },
    startAudio: () => [$('#openwebrx-autoplay-overlay')].find(isVisible),
    nativeBands: () => $('#openwebrx-sdr-profiles-listbox'),
    presets: () => [],
    nativePanel: ['#openwebrx-panel-receiver'],
    clutter: ['#openwebrx-panel-log', '#openwebrx-panel-status', '#openwebrx-panel-chat'],
    labels: {
      '#openwebrx-sdr-profiles-listbox': 'Receiver profile',
      '.openwebrx-secondary-demod-listbox': 'Digital decoder',
      '#openwebrx-panel-volume': 'Volume',
      '.openwebrx-squelch-slider': 'Squelch',
      '#openwebrx-tuning-step-listbox': 'Tuning step',
      '#openwebrx-panel-nr': 'Noise reduction',
      '#openwebrx-waterfall-color-min': 'Waterfall minimum',
      '#openwebrx-waterfall-color-max': 'Waterfall maximum',
      '#openwebrx-chat-name': 'Chat name',
      '#openwebrx-chat-message': 'Chat message',
    },
    clickables: '.openwebrx-button, .openwebrx-panel-line > .openwebrx-button, [onclick].openwebrx-square-button',
  };

  const websdr = {
    id: 'websdr',
    name: 'WebSDR',
    range: [0, 1e7],
    lastMode: null,
    detect: () => !!$('input[name="frequency"]') &&
      !!$('#waterfalls, [id^="wfdiv"], canvas[id^="wf"], #wfcontainer'),
    getFreq() { const v = parseFloat($('input[name="frequency"]')?.value); return isFinite(v) ? v : null; },
    setFreq(k) {
      const i = $('input[name="frequency"]');
      i.value = k.toFixed(2);
      if (i.form) fire(i.form, 'submit'); // onsubmit="setfreqif(...); return false;"
      else fire(i, 'change');
    },
    modes() {
      const seen = new Set();
      return $$('button[onclick], input[type="button"][onclick]')
        .filter((b) => /set_mode\s*\(|setmf\s*\(/.test(b.getAttribute('onclick')))
        .map((b) => {
          const m = b.getAttribute('onclick').match(/(?:set_mode|setmf)\s*\(\s*['"](\w+)['"]/);
          return { id: labelOf(b).toLowerCase(), base: m ? m[1] : '', label: labelOf(b), el: b };
        })
        .filter((m) => !seen.has(m.id) && seen.add(m.id));
    },
    getMode() { return this.lastMode; },
    setMode(id) { const m = this.modes().find((x) => x.id === id); if (m) { m.el.click(); this.lastMode = id; } },
    volume: () => $('#volumecontrol2') || $$('input[type="range"]').find((r) => /volume/i.test(r.getAttribute('onchange') || r.getAttribute('oninput') || r.name || '')),
    squelch: () => $('#squelchcheckbox'),
    zoom(dir) {
      const want = dir > 0 ? 'zoom in' : 'zoom out';
      $$('input[type="button"], button').find((b) => labelOf(b).toLowerCase() === want)?.click();
    },
    startAudio: () => [$('#audiostartbutton')].concat(
      $$('input[type="button"], button').filter((b) => /audio\s*start/i.test(labelOf(b)))).find(isVisible),
    nativeBands: () => null,
    bandRadios: () => $$('input[type="radio"][onclick*="setband"]'),
    presets() {
      // Keep the HF presets whose band names this receiver offers.
      const names = this.bandRadios().map((r) =>
        (r.nextSibling?.textContent || r.parentElement?.textContent || '').trim().toLowerCase().replace(/\s+/g, ''));
      const offered = HF_PRESETS.filter((p) => names.some((n) => n.startsWith(p.name.replace(/\s+/g, ''))));
      return offered.length ? offered : HF_PRESETS;
    },
    // WebSDR controls are inline with filters and recording: keep them.
    nativePanel: [],
    clutter: [],
    labels: {
      'input[name="frequency"]': 'Frequency in kHz',
      'input[name="username"]': 'Your name or callsign',
      '#volumecontrol2': 'Volume',
      '#mutecheckbox': 'Mute',
      '#squelchcheckbox': 'Squelch',
      '#autonotchcheckbox': 'Auto notch',
      '#noiseredcheckbox': 'Noise reduction',
    },
    clickables: '[onclick]:is(div, span, b, td, img)',
  };

  const ADAPTERS = [kiwi, owrx, websdr];

  // ---------------------------------------------------------------- state --
  const DEFAULTS = {
    enabled: true, simple: false, contrast: false, large: false,
    pos: 'left', x: 8, y: 8, open: { fav: true }, collapsed: false, step: 1, native: false,
  };
  let A = null; // active adapter
  let S = { ...DEFAULTS };
  let favs = [];
  const favKey = () => 'fav:' + location.host;
  const root = document.documentElement;
  let host = null, ui = null;
  let last = { f: null, m: null };
  let announceTimer = 0;
  const added = []; // attributes we added to the page, to undo on "off"

  // ---------------------------------------------------- page-level patches --
  function patchPage() {
    root.classList.add('sdrskin-on', 'sdrskin-' + A.id);
    root.classList.toggle('sdrskin-simple', S.simple);
    root.classList.toggle('sdrskin-hc', S.contrast);
    // Names for unlabeled native controls.
    for (const [sel, name] of Object.entries(A.labels)) {
      for (const el of $$(sel)) {
        if (!el.getAttribute('aria-label') && !el.labels?.length) {
          el.setAttribute('aria-label', name); added.push([el, 'aria-label']);
        }
      }
    }
    // Make clickable divs reachable by keyboard.
    for (const el of $$(A.clickables)) {
      if (el.tabIndex < 0 && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
        el.setAttribute('tabindex', '0'); added.push([el, 'tabindex']);
        if (!el.getAttribute('role')) { el.setAttribute('role', 'button'); added.push([el, 'role']); }
        el.setAttribute('data-sdrskin-key', ''); added.push([el, 'data-sdrskin-key']);
      }
    }
    // Simple mode: mark clutter.
    const clutter = A.clutter.flatMap((s) => $$(s));
    if (A.id === 'websdr') clutter.push(...websdrClutter());
    for (const el of clutter) { el.setAttribute('data-sdrskin-clutter', ''); added.push([el, 'data-sdrskin-clutter']); }
    // Native control panel: hidden while the deck shows the same controls.
    for (const el of A.nativePanel.flatMap((s) => $$(s))) { el.setAttribute('data-sdrskin-native', ''); added.push([el, 'data-sdrskin-native']); }
    root.classList.toggle('sdrskin-native', S.native);
    // Allow pinch zoom (OpenWebRX sets user-scalable=no).
    const vp = $('meta[name="viewport"]');
    if (vp && /user-scalable\s*=\s*no|maximum-scale/i.test(vp.content)) {
      vp.dataset.sdrskinOriginal = vp.content;
      vp.content = 'width=device-width, initial-scale=1';
    }
  }

  function unpatchPage() {
    root.classList.remove('sdrskin-on', 'sdrskin-' + A.id, 'sdrskin-simple', 'sdrskin-hc', 'sdrskin-native');
    for (const [el, attr] of added.splice(0)) el.removeAttribute(attr);
    const vp = $('meta[name="viewport"][data-sdrskin-original]');
    if (vp) { vp.content = vp.dataset.sdrskinOriginal; delete vp.dataset.sdrskinOriginal; }
  }

  // WebSDR pages are hand-made: hide the top-level blocks that hold none of
  // the controls we need (logos, photos, news), keep everything else.
  function websdrClutter() {
    const keep = [$('input[name="frequency"]'), $('#waterfalls, [id^="wfdiv"], canvas[id^="wf"]'),
      websdr.volume(), ...websdr.modes().map((m) => m.el), websdr.startAudio(),
      $('#please'), $('#maincontrols')].filter(Boolean);
    const body = document.body;
    const tops = new Set(keep.map((el) => { while (el.parentElement && el.parentElement !== body) el = el.parentElement; return el; }));
    return [...body.children].filter((c) => !tops.has(c) && !/^(SCRIPT|STYLE)$/.test(c.tagName) && c !== host);
  }

  // Enter/Space on the div-buttons we made focusable.
  function onPageKey(e) {
    if (!S.enabled || !(e.target instanceof Element) || !e.target.hasAttribute('data-sdrskin-key')) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.target.click(); }
  }

  // ------------------------------------------------------------------- UI --
  const ICON_WAVE = '<svg aria-hidden="true" viewBox="0 0 120 12" preserveAspectRatio="none"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#0b1f7a"/><stop offset=".2" stop-color="#1f4bff"/><stop offset=".4" stop-color="#19c6ff"/><stop offset=".6" stop-color="#7dffd2"/><stop offset=".75" stop-color="#ffe34a"/><stop offset=".88" stop-color="#ff8a1f"/><stop offset="1" stop-color="#e8382c"/></linearGradient></defs><path d="M0 6 C10 0 20 12 30 6 S50 0 60 6 80 12 90 6 110 0 120 6" fill="none" stroke="url(#g)" stroke-width="2.5"/></svg>';

  function buildUI() {
    host = document.createElement('sdr-skin');
    host.setAttribute('data-sdrskin-host', '');
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `<style>${PANEL_CSS}</style>
<button class="tab" type="button" aria-expanded="false" aria-controls="panel" title="Open SDR Skin (Alt+Shift+P)">SDR&nbsp;Skin</button>
<aside id="panel" class="panel" role="region" aria-label="SDR Skin receiver controls">
  <header class="bar">
    <button type="button" class="grip" aria-label="Move panel" aria-describedby="grip-hint" title="Drag to move. Arrow keys move it too.">&#x283F;</button>
    <span id="grip-hint" class="sr-only">Arrow keys move the panel, Shift moves it further. Home docks it left, End docks it right.</span>
    <h2>SDR Skin<span class="plat"></span></h2>
    <button type="button" class="icon collapse" aria-label="Minimise panel" aria-expanded="true" aria-controls="panel" title="Minimise (Alt+Shift+P)">&minus;</button>
  </header>
  <div class="wave">${ICON_WAVE}</div>

  <section class="freq" aria-label="Frequency">
    <p class="readout" aria-hidden="true"><span class="num">—</span><span class="unit">kHz</span><span class="mode-tag"></span></p>
    <p class="sr" role="status" aria-live="polite" aria-atomic="true"></p>
    <form class="tune" autocomplete="off">
      <label for="f" class="sr-only">Tune to frequency</label>
      <div class="row">
        <button type="button" data-step="-1" aria-label="Down one step">&minus;</button>
        <input id="f" name="f" inputmode="decimal" spellcheck="false" placeholder="7100 or 7.1M" aria-describedby="f-hint">
        <button type="button" data-step="1" aria-label="Up one step">+</button>
        <button type="submit" class="primary">Tune</button>
      </div>
      <p id="f-hint" class="sr-only">Type kilohertz, or add M for megahertz. Arrow keys step, Page Up and Page Down step ten times.</p>
      <p class="error" role="alert" hidden></p>
    </form>
    <div class="steprow">
      <label for="step">Step</label>
      <select id="step">
        <option value="0.01">10 Hz</option><option value="0.1">100 Hz</option><option value="0.5">500 Hz</option>
        <option value="1">1 kHz</option><option value="5">5 kHz</option><option value="9">9 kHz</option>
        <option value="10">10 kHz</option><option value="12.5">12.5 kHz</option><option value="25">25 kHz</option>
        <option value="100">100 kHz</option><option value="1000">1 MHz</option>
      </select>
    </div>
  </section>

  <section aria-labelledby="h-mode">
    <h3 id="h-mode">Mode</h3>
    <div class="modes main" role="group" aria-labelledby="h-mode"></div>
    <div class="modes more" id="more-modes" role="group" aria-label="More modes" hidden></div>
    <button type="button" class="link more-btn" aria-expanded="false" aria-controls="more-modes" hidden></button>
    <p class="hint mode-hint"></p>
  </section>

  <section class="audio" aria-label="Audio">
    <button type="button" class="primary start" hidden>Start audio</button>
    <div class="slider vol"><label for="vol">Volume</label><input id="vol" type="range"></div>
    <div class="slider sq"></div>
  </section>

  <details class="sec" data-sec="fav">
    <summary>Favourites <span class="count"></span></summary>
    <button type="button" class="save">Save this frequency</button>
    <ol class="favs"></ol>
    <p class="hint empty">Saved per receiver, only in this browser.</p>
  </details>

  <details class="sec bands-box" data-sec="bands">
    <summary>Bands</summary>
    <div class="native"></div>
    <ul class="presets"></ul>
  </details>

  <details class="sec" data-sec="wf">
    <summary>Waterfall</summary>
    <div class="row two"><button type="button" data-zoom="1">Zoom in</button><button type="button" data-zoom="-1">Zoom out</button></div>
  </details>

  <details class="sec" data-sec="view">
    <summary>View and position</summary>
    <div class="seg" role="group" aria-label="Panel position">
      <button type="button" data-pos="left" aria-pressed="false">Left</button>
      <button type="button" data-pos="right" aria-pressed="false">Right</button>
      <button type="button" data-pos="float" aria-pressed="false">Floating</button>
    </div>
    <div class="toggles">
      <button type="button" aria-pressed="false" data-set="simple">Simple mode</button>
      <button type="button" aria-pressed="false" data-set="contrast">High contrast</button>
      <button type="button" aria-pressed="false" data-set="large">Larger text</button>
      <button type="button" aria-pressed="false" data-set="native" title="Show the receiver's own control panel, for decoders, AGC, noise reduction and waterfall colours">Receiver panel</button>
    </div>
    <button type="button" class="off">Turn SDR Skin off</button>
  </details>

  <details class="sec keys" data-sec="keys">
    <summary>Keyboard shortcuts</summary>
    <dl>
      <dt>Alt+Shift+K</dt><dd>Type a frequency</dd>
      <dt>Alt+Shift+↑ / ↓</dt><dd>Tune one step</dd>
      <dt>Alt+Shift+M</dt><dd>Next mode</dd>
      <dt>Alt+Shift+R</dt><dd>Read frequency aloud</dd>
      <dt>Alt+Shift+F</dt><dd>Save favourite</dd>
      <dt>Alt+Shift+1…9</dt><dd>Go to favourite</dd>
      <dt>Alt+Shift+S</dt><dd>Simple mode</dd>
      <dt>Alt+Shift+H</dt><dd>High contrast</dd>
      <dt>Alt+Shift+P</dt><dd>Minimise or restore</dd>
      <dt>Alt+Shift+O</dt><dd>Turn the skin on or off</dd>
    </dl>
  </details>
</aside>`;
    document.body.appendChild(host);
    ui = (s) => shadow.querySelector(s);
    ui.all = (s) => [...shadow.querySelectorAll(s)];
    ui.root = shadow;
    wireUI();
  }

  function wireUI() {
    ui('.plat').textContent = A.name;
    ui('#step').value = String(S.step);
    ui('[data-set="native"]').hidden = !A.nativePanel.length;

    ui('.tune').addEventListener('submit', (e) => { e.preventDefault(); tuneFromInput(); });
    ui('#f').addEventListener('keydown', (e) => {
      const mult = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key];
      if (!mult) return;
      e.preventDefault();
      const base = parseFreq(ui('#f').value, A.range) ?? A.getFreq();
      if (base == null) return;
      const nf = Math.max(0, base + mult * S.step);
      ui('#f').value = nf.toFixed(2);
      tune(nf);
    });
    ui.all('[data-step]').forEach((b) => b.addEventListener('click', () => step(+b.dataset.step)));
    ui('#step').addEventListener('change', () => { S.step = +ui('#step').value; save(); });

    ui('.collapse').addEventListener('click', () => setCollapsed(true));
    ui('.tab').addEventListener('click', () => setCollapsed(false));
    ui.all('[data-set]').forEach((b) => b.addEventListener('click', () => toggleSetting(b.dataset.set)));
    ui.all('[data-pos]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.pos === 'float' && S.pos !== 'float') {
        const r = ui('.panel').getBoundingClientRect(); S.x = r.left + 24; S.y = r.top + 24;
      }
      S.pos = b.dataset.pos; save(); render();
    }));
    wireMove();
    // Sections remember whether they are open.
    for (const d of ui.all('details[data-sec]')) {
      d.open = !!S.open[d.dataset.sec];
      d.addEventListener('toggle', () => { S.open = { ...S.open, [d.dataset.sec]: d.open }; save(); });
    }
    ui('.more-btn').addEventListener('click', () => {
      const more = ui('.modes.more');
      more.hidden = !more.hidden;
      S.open = { ...S.open, modes: !more.hidden }; save();
      updateMoreLabel();
    });
    ui('.off').addEventListener('click', () => setEnabled(false));
    ui.all('[data-zoom]').forEach((b) => b.addEventListener('click', () => act(() => A.zoom(+b.dataset.zoom))));
    ui('.start').addEventListener('click', () => act(() => { A.startAudio()?.click(); }));
    ui('.save').addEventListener('click', saveFav);

    // Volume mirrors the page's own slider.
    const nv = A.volume();
    if (nv) {
      const v = ui('#vol');
      v.min = nv.min || 0; v.max = nv.max || 100; v.step = nv.step || 1; v.value = nv.value;
      v.addEventListener('input', () => act(() => setRange(A.volume(), v.value)));
    } else ui('.vol').hidden = true;

    // Squelch: a slider (Kiwi, OpenWebRX) or an on/off switch (WebSDR).
    const nq = A.squelch(), box = ui('.sq');
    if (!nq) box.hidden = true;
    else if (nq.type === 'checkbox') {
      box.classList.add('check');
      box.innerHTML = '<button type="button" class="sqbtn" aria-pressed="false" title="Mutes the noise between transmissions">Squelch</button>';
      box.querySelector('button').addEventListener('click', () => act(() => A.squelch().click()));
    } else {
      box.innerHTML = '<label for="sq">Squelch</label><input id="sq" type="range" aria-describedby="sq-hint" title="Higher = only strong signals are heard"><span id="sq-hint" class="sr-only">Higher means only strong signals are heard.</span>';
      const q = box.querySelector('input');
      q.min = nq.min || 0; q.max = nq.max || 100; q.step = nq.step || 1; q.value = nq.value;
      q.addEventListener('input', () => act(() => setRange(A.squelch(), q.value)));
    }

    buildModes();
    buildBands();
    renderFavs();
  }

  // Everyday modes stay in view; the rest (digital voice, IQ…) fold away.
  const PRIMARY_MODES = ['am', 'sam', 'amsync', 'lsb', 'usb', 'cw', 'nfm', 'nbfm', 'fm', 'wfm'];
  function buildModes() {
    const main = ui('.modes.main'), more = ui('.modes.more');
    main.textContent = ''; more.textContent = '';
    const seen = new Set();
    let extra = 0;
    for (const m of A.modes()) {
      const key = (m.base || m.id).toLowerCase();
      const isMain = PRIMARY_MODES.includes(key) && !seen.has(key) && main.childElementCount < 8;
      if (isMain) seen.add(key); else extra++;
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = m.label; b.dataset.mode = m.id;
      b.setAttribute('aria-pressed', String(m.id === last.m));
      const hint = MODE_HINTS[key] || MODE_HINTS[m.id.replace(/[-_].*$/, '')];
      if (hint) b.title = hint;
      b.addEventListener('click', () => act(() => { A.setMode(m.id); last.m = null; }));
      (isMain ? main : more).appendChild(b);
    }
    const btn = ui('.more-btn');
    btn.hidden = !extra;
    btn.dataset.n = String(extra);
    more.hidden = !extra || !S.open.modes;
    updateMoreLabel();
  }
  function updateMoreLabel() {
    const btn = ui('.more-btn'), open = !ui('.modes.more').hidden;
    const active = ui('.modes.more [aria-pressed="true"]');
    btn.textContent = `${open ? 'Fewer' : 'More'} modes (${btn.dataset.n})${!open && active ? ' · ' + active.textContent + ' on' : ''}`;
    btn.setAttribute('aria-expanded', String(open));
  }

  function buildBands() {
    const native = A.nativeBands?.();
    const nbox = ui('.bands-box .native');
    nbox.textContent = '';
    if (native) {
      const id = 'nb';
      const label = document.createElement('label');
      label.htmlFor = id; label.textContent = A.id === 'owrx' ? 'Receiver profile' : 'Receiver band list';
      const sel = document.createElement('select');
      sel.id = id;
      for (const o of native.options) {
        const opt = new Option(o.textContent, o.value, false, o.selected);
        // Kiwi uses dummy options as group headings (e.g. "AMATEUR").
        if (/^[A-Z]{3,}$/.test(o.textContent.trim()) || o.value === '0') opt.disabled = true;
        sel.add(opt);
      }
      sel.addEventListener('change', () => act(() => { native.value = sel.value; fire(native, 'change'); }));
      nbox.append(label, sel);
    }
    const list = ui('.presets');
    list.textContent = '';
    const presets = A.presets().filter((p) => p.f >= A.range[0] && p.f <= A.range[1]);
    for (const p of presets) {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = `<strong></strong><span></span>`;
      b.querySelector('strong').textContent = p.name;
      b.querySelector('span').textContent = `${fmtKHz(p.f)} kHz · ${p.mode.toUpperCase()} · ${p.what}`;
      b.addEventListener('click', () => goTo(p.f, p.mode));
      li.appendChild(b); list.appendChild(li);
    }
    ui('.bands-box').hidden = !native && !presets.length;
  }

  function renderFavs() {
    const ol = ui('.favs');
    ol.textContent = '';
    favs.forEach((fv, i) => {
      const li = document.createElement('li');
      const go = document.createElement('button');
      go.type = 'button'; go.className = 'go';
      const ml = fv.m ? (A.modes().find((x) => x.id === fv.m)?.label || fv.m.toUpperCase()) : '';
      go.textContent = `${i < 9 ? i + 1 + '. ' : ''}${fmtKHz(fv.f)} kHz${ml ? ' ' + ml : ''}`;
      go.setAttribute('aria-label', `Go to ${speakKHz(fv.f)}${ml ? ', ' + ml : ''}`);
      go.addEventListener('click', () => goTo(fv.f, fv.m));
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'icon del'; del.textContent = '×';
      del.setAttribute('aria-label', `Remove ${speakKHz(fv.f)}`);
      del.addEventListener('click', () => { favs.splice(i, 1); store.set(favKey(), favs); renderFavs(); ui('.save').focus(); });
      li.append(go, del); ol.appendChild(li);
    });
    ui('.empty').hidden = favs.length > 0;
    ui('[data-sec="fav"] .count').textContent = favs.length ? `(${favs.length})` : '';
  }

  function render() {
    if (!host) return;
    host.classList.toggle('collapsed', S.collapsed);
    const p = ui('.panel');
    p.classList.toggle('hc', S.contrast);
    p.classList.toggle('large', S.large);
    ui('.tab').classList.toggle('hc', S.contrast);
    ui('.tab').setAttribute('aria-expanded', String(!S.collapsed));
    for (const b of ui.all('[data-set]')) b.setAttribute('aria-pressed', String(!!S[b.dataset.set]));
    for (const b of ui.all('[data-pos]')) b.setAttribute('aria-pressed', String(b.dataset.pos === S.pos));
    placePanel();
    root.classList.toggle('sdrskin-simple', S.simple);
    root.classList.toggle('sdrskin-native', S.native);
    root.classList.toggle('sdrskin-hc', S.contrast);
  }

  // ------------------------------------------------------------ position --
  // Docked left, docked right, or floating at S.x/S.y (kept inside the window).
  function placePanel() {
    const p = ui('.panel'), t = ui('.tab');
    p.classList.toggle('right', S.pos === 'right');
    t.classList.toggle('right', S.pos === 'right');
    p.classList.toggle('float', S.pos === 'float');
    if (S.pos === 'float') {
      const w = p.offsetWidth || 288, h = Math.min(p.offsetHeight || 120, 120);
      S.x = Math.max(0, Math.min(S.x, innerWidth - w));
      S.y = Math.max(0, Math.min(S.y, innerHeight - h));
      p.style.left = t.style.left = S.x + 'px';
      p.style.top = t.style.top = S.y + 'px';
      // Never run off the bottom of the window: scroll inside instead.
      p.style.maxHeight = Math.max(120, innerHeight - S.y - 8) + 'px';
    } else {
      p.style.left = p.style.top = t.style.left = t.style.top = p.style.maxHeight = '';
    }
  }

  function wireMove() {
    const bar = ui('.bar'), grip = ui('.grip'), p = ui('.panel');
    // Drag by the grip or the title; the other header buttons keep their clicks.
    bar.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button:not(.grip)')) return;
      const r = p.getBoundingClientRect();
      const dx = e.clientX - r.left, dy = e.clientY - r.top;
      bar.setPointerCapture(e.pointerId);
      p.classList.add('dragging');
      const move = (ev) => { S.pos = 'float'; S.x = ev.clientX - dx; S.y = ev.clientY - dy; placePanel(); };
      const up = () => {
        bar.removeEventListener('pointermove', move);
        bar.removeEventListener('pointerup', up);
        bar.removeEventListener('pointercancel', up);
        p.classList.remove('dragging');
        save(); render();
      };
      bar.addEventListener('pointermove', move);
      bar.addEventListener('pointerup', up);
      bar.addEventListener('pointercancel', up);
      e.preventDefault();
    });
    // Keyboard alternative to dragging (WCAG 2.5.7).
    grip.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (e.key === 'Home' || e.key === 'End') {
        S.pos = e.key === 'Home' ? 'left' : 'right';
        say(`Panel docked ${S.pos}.`);
      } else if (d) {
        if (S.pos !== 'float') { const r = p.getBoundingClientRect(); S.x = r.left; S.y = r.top; S.pos = 'float'; }
        const k = e.shiftKey ? 64 : 16;
        S.x += d[0] * k; S.y += d[1] * k;
      } else return;
      e.preventDefault();
      render(); save();
    });
    window.addEventListener('resize', () => { if (S.pos === 'float') placePanel(); });
  }

  // -------------------------------------------------------------- actions --
  function act(fn) {
    try { const r = fn(); if (r && r.catch) r.catch(showError); hideError(); } catch (e) { showError(e); }
  }
  function showError() {
    const el = ui('.error');
    el.textContent = 'The receiver page did not respond. Its own controls still work.';
    el.hidden = false;
  }
  function hideError() { ui('.error').hidden = true; }

  function tune(k) {
    if (k == null || !isFinite(k)) return;
    act(() => A.setFreq(k));
  }
  function tuneFromInput() {
    const k = parseFreq(ui('#f').value, A.range);
    if (k == null) {
      const el = ui('.error');
      el.textContent = 'Type a number, like 7100 or 7.1 MHz.';
      el.hidden = false;
      ui('#f').setAttribute('aria-invalid', 'true');
      return;
    }
    ui('#f').removeAttribute('aria-invalid');
    tune(k);
  }
  function step(dir) {
    const f = A.getFreq();
    if (f == null) return;
    tune(Math.max(0, Math.round((f + dir * S.step) * 100) / 100));
  }
  async function goTo(f, m) {
    if (m) {
      const mode = A.modes().find((x) => x.id === m || x.base === m || x.label.toLowerCase() === m);
      if (mode) act(() => A.setMode(mode.id));
      await sleep(80);
    }
    tune(f);
  }
  function cycleMode() {
    const ms = A.modes();
    if (!ms.length) return;
    const i = ms.findIndex((x) => x.id === A.getMode());
    const next = ms[(i + 1) % ms.length];
    act(() => A.setMode(next.id));
  }
  async function saveFav() {
    const f = A.getFreq();
    if (f == null) return;
    const m = A.getMode();
    if (!favs.some((x) => Math.abs(x.f - f) < 0.005 && x.m === m)) {
      favs.push({ f, m });
      await store.set(favKey(), favs);
    }
    renderFavs();
    say(`Saved ${speakKHz(f)}${m ? ', ' + m.toUpperCase() : ''}.`);
  }

  function say(text) {
    const live = ui('.sr');
    live.textContent = '';
    setTimeout(() => { live.textContent = text; }, 30);
  }

  function setCollapsed(v) {
    S.collapsed = v; save(); render();
    (v ? ui('.tab') : ui('#f')).focus();
  }
  function toggleSetting(key) {
    S[key] = !S[key]; save(); render();
    // Receivers size their canvases on resize; let them re-fit after hiding clutter.
    if (key === 'native') setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
    if (key === 'simple') {
      setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
      // WebSDR pages keep loose intro text in <body>; bring the controls into view.
      if (S.simple && A.id === 'websdr') $('#maincontrols, input[name="frequency"]')?.scrollIntoView({ block: 'start' });
    }
  }

  async function setEnabled(v) {
    S.enabled = v; await save();
    applyEnabled();
  }
  function applyEnabled() {
    if (S.enabled) { if (!host) buildUI(); host.hidden = false; patchPage(); render(); }
    else { if (host) host.hidden = true; unpatchPage(); }
    setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
  }

  function save() {
    const { enabled, simple, contrast, large, pos, x, y, open, collapsed, step, native } = S;
    return store.set('settings', { enabled, simple, contrast, large, pos, x, y, open, collapsed, step, native });
  }

  // ----------------------------------------------------------- sync loop --
  // Reads the page's state twice a second so the deck follows changes made
  // with the receiver's own controls (clicks on the waterfall, etc.).
  function sync() {
    if (!S.enabled || !host) return;
    const f = A.getFreq(), m = A.getMode();
    if (f !== last.f || m !== last.m) {
      last = { f, m };
      ui('.readout .num').textContent = fmtKHz(f);
      // Show the receiver's own label (OpenWebRX calls nfm "FM").
      const label = m ? (A.modes().find((x) => x.id === m)?.label || m.toUpperCase()) : '';
      ui('.readout .mode-tag').textContent = label;
      for (const b of ui.all('.modes [data-mode]')) b.setAttribute('aria-pressed', String(b.dataset.mode === m));
      updateMoreLabel();
      const mode = A.modes().find((x) => x.id === m);
      ui('.mode-hint').textContent = (mode && (MODE_HINTS[mode.base || mode.id] || MODE_HINTS[mode.id])) || '';
      if (ui.root.activeElement !== ui('#f')) ui('#f').value = f == null ? '' : f.toFixed(2);
      clearTimeout(announceTimer);
      announceTimer = setTimeout(() => say(`${speakKHz(f)}${label ? ', ' + label : ''}`), 900);
    }
    const nv = A.volume(), v = ui('#vol');
    if (nv && ui.root.activeElement !== v && v.value !== nv.value) v.value = nv.value;
    const nq = A.squelch();
    if (nq?.type === 'checkbox') ui('.sqbtn')?.setAttribute('aria-pressed', String(nq.checked));
    else if (nq) { const q = ui('#sq'); if (q && ui.root.activeElement !== q && q.value !== nq.value) q.value = nq.value; }
    const start = safe(() => A.startAudio());
    ui('.start').hidden = !start;
    if (A.modes().length !== ui.all('.modes [data-mode]').length) buildModes();
  }

  // ------------------------------------------------------------ shortcuts --
  function onShortcut(e) {
    if (!e.altKey || !e.shiftKey || e.ctrlKey || e.metaKey) return;
    if (!S.enabled && e.code !== 'KeyO') return;
    const digit = e.code.match(/^Digit([1-9])$/);
    const run = {
      KeyK: () => { if (S.collapsed) setCollapsed(false); ui('#f').focus(); ui('#f').select(); },
      ArrowUp: () => step(1),
      ArrowDown: () => step(-1),
      KeyM: cycleMode,
      KeyR: () => say(`${speakKHz(A.getFreq())}${A.getMode() ? ', ' + A.getMode().toUpperCase() : ''}`),
      KeyF: saveFav,
      KeyS: () => toggleSetting('simple'),
      KeyH: () => toggleSetting('contrast'),
      KeyP: () => setCollapsed(!S.collapsed),
      KeyO: () => setEnabled(!S.enabled),
    }[e.code] || (digit && (() => { const fv = favs[+digit[1] - 1]; if (fv) goTo(fv.f, fv.m); }));
    if (!run) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    run();
  }

  // ----------------------------------------------------------------- boot --
  async function boot() {
    // Receivers build their UI after the page loads; wait up to 30 s.
    for (let i = 0; i < 60 && !A; i++) {
      A = ADAPTERS.find((a) => safe(() => a.detect(), false)) || null;
      if (!A) await sleep(500);
    }
    if (!A) { window.__sdrSkin.platform = null; return; }
    window.__sdrSkin.platform = A.id;
    const stored = await store.get('settings', {});
    S = { ...DEFAULTS, ...stored };
    if (stored.dock && !stored.pos) S.pos = stored.dock; // settings saved by 0.1.0
    favs = await store.get(favKey(), []);
    window.addEventListener('keydown', onShortcut, true);
    document.addEventListener('keydown', onPageKey, true);
    applyEnabled();
    setInterval(sync, 500);
    sync();
    if (hasStore) {
      chrome.storage.onChanged.addListener((changes) => {
        if (changes.settings) {
          const was = S.enabled;
          S = { ...DEFAULTS, ...changes.settings.newValue };
          if (was !== S.enabled) applyEnabled(); else render();
        }
      });
      chrome.runtime.onMessage.addListener((msg, _s, reply) => {
        if (msg?.type === 'sdrskin:status') reply({ platform: A.id, name: A.name, enabled: S.enabled });
      });
    }
  }

  // Exposed for manual testing from DevTools.
  window.__sdrSkin.setEnabled = (v) => setEnabled(v);

  // ------------------------------------------------------------ panel CSS --
  const PANEL_CSS = `
:host { all: initial; }
:host([hidden]) { display: none !important; }
* { box-sizing: border-box; }
[hidden] { display: none !important; }
.panel, .tab {
  --bg: #070a12; --surface: #0e1530; --navy: #0b1f7a; --blue: #1f4bff; --cyan: #19c6ff;
  --mint: #7dffd2; --yellow: #ffe34a; --orange: #ff8a1f; --red: #e8382c;
  --text: #e8ecf7; --muted: #b4bfd9; --line: rgba(25,198,255,.35); --rule: rgba(255,255,255,.08);
  font: 14px/1.4 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--text);
}
.panel {
  position: fixed; z-index: 2147483646; top: 8px; left: 8px; width: 288px;
  max-height: calc(100vh - 16px); overflow: auto; overscroll-behavior: contain;
  background: rgba(7,10,18,.96); border: 1px solid var(--line); border-radius: 8px;
  box-shadow: 0 8px 28px rgba(0,0,0,.55); padding: 6px 10px 8px;
  scrollbar-width: thin; scrollbar-color: var(--blue) transparent;
}
.panel.right { left: auto; right: 8px; }
.panel.float { right: auto; }
.panel.dragging { opacity: .9; user-select: none; }
:host(.collapsed) .panel { display: none; }
.tab {
  position: fixed; z-index: 2147483646; top: 8px; left: 8px; display: none;
  min-height: 36px; padding: 0 14px; border-radius: 8px; cursor: pointer;
  background: var(--navy); color: #fff; border: 2px solid var(--cyan); font-weight: 700;
}
.tab.right { left: auto; right: 8px; }
:host(.collapsed) .tab { display: block; }

.bar { display: flex; align-items: center; gap: 4px; cursor: grab; touch-action: none; }
.panel.dragging .bar { cursor: grabbing; }
.grip { width: 36px; padding: 0; background: transparent; border-color: transparent; color: var(--muted); font-size: 18px; cursor: grab; }
h2 { flex: 1; margin: 0; font-size: 1em; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.plat { margin-left: 6px; color: var(--cyan); font-size: .85em; font-weight: 500; }
.wave svg { display: block; width: 100%; height: 8px; margin: 0 0 6px; }

h3 { margin: 8px 0 4px; font-size: .75em; text-transform: uppercase; letter-spacing: .08em; color: var(--muted); }
p { margin: 4px 0; }
.hint { color: var(--muted); font-size: .85em; }
.mode-hint:empty { display: none; }
.error { color: #fff; background: rgba(232,56,44,.25); border: 1px solid var(--red); border-radius: 8px; padding: 4px 8px; font-size: .9em; }
.sr, .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.readout { display: flex; align-items: baseline; gap: 6px; margin: 0 0 6px;
  font: 700 1.75em/1.1 ui-monospace, "Cascadia Mono", Consolas, monospace;
  color: var(--mint); font-variant-numeric: tabular-nums; }
.readout .unit { font-size: .45em; color: var(--muted); font-weight: 600; }
.readout .mode-tag { margin-left: auto; align-self: center; font: 700 .42em system-ui, sans-serif;
  color: #070a12; background: var(--yellow); padding: 3px 8px; border-radius: 8px; }
.readout .mode-tag:empty { display: none; }

label { font-weight: 600; }
.row { display: flex; gap: 4px; align-items: center; }
.row.two > * { flex: 1; }
button, select, input { font: inherit; color: inherit; }
button {
  min-height: 36px; min-width: 36px; padding: 0 10px; border-radius: 8px; cursor: pointer;
  background: var(--navy); color: #fff; border: 1px solid var(--line);
}
button:hover { border-color: var(--cyan); }
button.primary { background: var(--blue); border-color: var(--blue); font-weight: 700; }
button[aria-pressed="true"] { background: var(--mint); color: #070a12; border-color: var(--mint); font-weight: 700; }
button.icon { width: 36px; padding: 0; background: transparent; border-color: transparent; font-size: 1.3em; line-height: 1; }
button.link { background: transparent; border-color: transparent; color: var(--cyan); padding: 0 2px; text-decoration: underline; text-underline-offset: 3px; }
input[inputmode], select {
  min-height: 36px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface); color: #fff; padding: 0 8px;
}
#f { flex: 1; min-width: 0; font: 600 1.05em ui-monospace, Consolas, monospace; }
#f::placeholder { color: #8f9bbd; }
#f[aria-invalid="true"] { border-color: var(--red); }
.steprow { display: flex; align-items: center; justify-content: flex-end; gap: 6px; margin-top: 4px; font-size: .85em; color: var(--muted); }

.modes { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; }
.modes button { padding: 0 4px; font-size: .9em; overflow-wrap: anywhere; }
.modes.more { margin-top: 4px; }

.audio { margin-top: 6px; }
.audio .start { width: 100%; margin-bottom: 4px; }
.slider { display: grid; grid-template-columns: 64px 1fr; align-items: center; gap: 6px; }
.slider label { font-size: .85em; color: var(--muted); }
.slider.check { display: block; }
.slider.check button { width: 100%; }
input[type="range"] { width: 100%; height: 32px; margin: 0; accent-color: var(--cyan); background: transparent; }

details.sec { border-top: 1px solid var(--rule); }
details.sec:first-of-type { margin-top: 6px; }
summary { min-height: 36px; display: flex; align-items: center; gap: 6px; cursor: pointer; font-weight: 600; list-style: none; }
summary::-webkit-details-marker { display: none; }
summary::before { content: "▸"; color: var(--cyan); width: 1em; }
details[open] > summary::before { content: "▾"; }
details[open] { padding-bottom: 6px; }
.count { color: var(--muted); font-weight: 400; }

.save { width: 100%; }
ol.favs, ul.presets { list-style: none; margin: 4px 0 0; padding: 0; display: grid; gap: 4px; }
ol.favs li { display: flex; gap: 4px; }
ol.favs .go { flex: 1; text-align: left; font-family: ui-monospace, Consolas, monospace; }
ul.presets { grid-template-columns: 1fr 1fr; }
ul.presets button { width: 100%; text-align: left; padding: 4px 8px; display: grid; line-height: 1.25; }
ul.presets span { font-size: .8em; color: var(--muted); }
details .native select { width: 100%; margin-bottom: 4px; }
details .native label { display: block; font-size: .85em; color: var(--muted); margin: 2px 0; }

.seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin-bottom: 4px; }
.toggles { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; }
.toggles button { font-size: .9em; padding: 0 6px; }
.off { width: 100%; margin-top: 6px; background: transparent; border-color: var(--orange); }

dl { display: grid; grid-template-columns: auto 1fr; gap: 2px 10px; margin: 0; font-size: .85em; }
dt { font-family: ui-monospace, Consolas, monospace; color: var(--yellow); }
dd { margin: 0; }

:focus-visible { outline: 3px solid var(--yellow); outline-offset: 2px; }
.large { font-size: 17px; width: 336px; }
.hc { --surface: #000; --navy: #000; --blue: #000; --muted: #fff; --line: #fff; --rule: #fff;
  background: #000; border: 2px solid var(--yellow); }
.hc button, .hc select, .hc input { border-width: 2px; }
.hc button.primary { border-color: var(--yellow); }
.hc .readout { color: var(--yellow); }
@media (max-width: 600px) {
  .panel, .panel.right, .panel.float { top: auto !important; left: 0 !important; right: 0 !important; bottom: 0;
    width: auto; max-height: 60vh; border-radius: 8px 8px 0 0; }
  .tab, .tab.right { top: auto !important; left: 8px !important; right: auto; bottom: 8px; }
  .grip { display: none; }
}
@media (prefers-reduced-motion: no-preference) { button { transition: background-color .15s, border-color .15s; } }
@media (forced-colors: active) { button[aria-pressed="true"] { outline: 3px solid Highlight; } }
`;

  if (document.body) boot();
  else document.addEventListener('DOMContentLoaded', boot, { once: true });
})();
