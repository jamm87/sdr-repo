# SDR Skin

A Chrome extension (Manifest V3) that puts an accessible, keyboard-friendly
control deck on top of public SDR receivers: **KiwiSDR**, **OpenWebRX /
OpenWebRX+** and **WebSDR** (PA3FWM). It is a companion to the
[SDR directory](https://jamm87.github.io/sdr-repo/) and uses its "Cascada"
palette.

![Before / after on three live receivers](docs/before-after.png)

Status: **prototype 0.1.0**. Not published to the Chrome Web Store.

## What it does

- **One compact control deck for all three platforms** (288 px wide, as tall
  as its content):
  - a large frequency readout (tabular digits) with the mode tag, and a
    screen-reader announcement when the frequency or mode settles;
  - one tuning row: − / "Tune to" box / + / Tune. The box understands `7100`,
    `7.1 MHz`, `145.5M`, `433920k`; arrow keys step, Page keys step ×10; the
    step size sits under it;
  - mode buttons built from the receiver's own list, with `aria-pressed` and a
    plain-language hint ("Lower sideband — amateur voice below 10 MHz").
    Everyday modes (AM, SAM, LSB, USB, CW, FM, WFM) show first; the rest
    (DMR, D-Star, IQ…) fold under "More modes (n)", which names the active one
    when it is folded away;
  - volume and squelch that mirror the page's own sliders (WebSDR's squelch is
    an on/off switch);
  - "Start audio" when the page is waiting for a click;
  - favourites per receiver (stored only in this browser);
  - bands: the receiver's own band or profile list, plus curated HF presets
    (KiwiSDR, WebSDR);
  - waterfall zoom in/out;
  - Favourites, Bands, Waterfall, View and position, and Keyboard shortcuts
    are folding sections; each remembers whether it was open.
- **Move it anywhere.** Drag the title bar (or the ⠿ grip) and the deck
  floats where you drop it; it stays inside the window and re-fits when the
  window resizes. Keyboard: focus the grip, arrow keys move 16 px, Shift+arrow
  64 px, Home docks left, End docks right. "View and position" has Left /
  Right / Floating buttons. The position is saved. "−" minimises the deck to a
  small "SDR Skin" tab in the same place.
- **Page fixes**, all scoped under `html.sdrskin-on`:
  - a visible 3 px yellow focus ring;
  - names (`aria-label`) for unlabelled native sliders and selects;
  - clickable `<div>` buttons made reachable with Tab and operable with
    Enter/Space;
  - darker, higher-contrast panels; the selected mode in mint;
  - OpenWebRX's `user-scalable=no` viewport lifted so people can pinch-zoom;
  - WebSDR restyled dark, with 36 px buttons and fields.
- **One set of controls, not two.** On KiwiSDR and OpenWebRX the deck replaces
  the receiver's own control panel (`#id-control`, `#openwebrx-panel-receiver`)
  so the same data is not shown twice. "Receiver's own panel" brings it back
  for what the deck does not cover (digital decoders, AGC, noise reduction,
  waterfall colours). WebSDR keeps its inline controls, which mix tuning with
  filters and recording.
- **Simple mode** hides clutter (KiwiSDR top bar, label rows and DX labels;
  OpenWebRX log and status bars; WebSDR intro blocks) and lets the receiver
  re-fit its canvases.
- **High contrast** and **Larger text** toggles.
- **Off with one toggle** (panel, popup or Alt+Shift+O): every class and
  attribute the skin added is removed and the original page is back.

### Keyboard shortcuts

| Keys | Action |
| --- | --- |
| Alt+Shift+K | Focus "Tune to" |
| Alt+Shift+↑ / ↓ | Tune one step |
| Alt+Shift+M | Next mode |
| Alt+Shift+R | Read frequency and mode aloud |
| Alt+Shift+F | Save favourite |
| Alt+Shift+1…9 | Go to favourite |
| Alt+Shift+S | Simple mode |
| Alt+Shift+H | High contrast |
| Alt+Shift+P | Minimise or restore the panel |
| Alt+Shift+O | Turn the skin on or off |

Alt+Shift avoids the single-key shortcuts that KiwiSDR and WebSDR already use.

## Principles

- **Never break the receiver.** The skin only operates the page's own
  controls: it sets a value and fires the same DOM events a person would
  (`change`, `input`, `click`, `submit`, Enter). It never opens a connection,
  never touches the WebSocket, audio or waterfall streams, and never changes a
  receiver's settings. Every action is wrapped so a failure shows a message and
  leaves the native controls working.
- **On top, reversible.** The panel lives in a Shadow DOM, so page CSS cannot
  leak in and ours cannot leak out. Page rules are scoped to one class on
  `<html>`.
- **No tracking, no remote code.** No network requests, no analytics. All code
  ships in the package. Settings and favourites use `chrome.storage.local`.
- **Least permission.** Static host access only for `*.kiwisdr.com` (the
  KiwiSDR proxy service). Any other receiver is enabled per site from the
  popup: "Try on this tab" uses `activeTab` (no lasting permission); "Always on
  this site" asks Chrome for that one host and registers the content script for
  it. Detection is by DOM signature, so the script does nothing on a page that
  is not a receiver.

## Install (Load unpacked)

1. Open `chrome://extensions`.
2. Turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose this `sdr-skin` folder.
4. Open a KiwiSDR on `*.proxy.kiwisdr.com`, or any receiver and use the
   toolbar icon → **Try on this tab** / **Always on this site**.

Requires Chrome 111 or later.

## Files

```
manifest.json        MV3 manifest
src/content.js       adapters (kiwi, owrx, websdr), page patches, control deck
src/page.css         page-level fixes, scoped to html.sdrskin-on
dev/mock-owrx.html   local test bed (OpenWebRX-like DOM) that loads src/ as is
src/background.js    registers the content script for hosts the person enables
popup/               toolbar popup: on/off, enable for this site
icons/               Cascada icons (16–128 px)
docs/                before/after image and audit screenshots
```

## Audit (WCAG 2.2 AA)

Seven live receivers were opened on 2026-12-27 in a desktop browser
(1211 × 908) and measured with an in-page script: text contrast against its
solid background (text over images not counted), control sizes, focusability,
labels, viewport and landmarks. Numbers count elements in the first viewport.

### KiwiSDR (v1.902) — Graz (`websdr.iks.tugraz.at/kw/`) and Isle of Man (`21793.proxy.kiwisdr.com`)

| Check | Graz | Isle of Man | WCAG |
| --- | --- | --- | --- |
| Text below 4.5:1 | 25 of 128 (top bar 3.19:1) | 25 of 128 (top bar 2.70:1) | 1.4.3 |
| Controls under 24 px | 108 of 126 | 110 of 127 | 2.5.8 |
| Controls under 36 px (project rule) | 120 | 121 | — |
| Clickable `<div>`s not focusable | 26 of 26 (mode buttons, zoom icons) | 11 of 11 | 2.1.1 |
| Unlabelled sliders/selects | 7 (volume, squelch, waterfall) | 7 | 1.3.1, 4.1.2 |
| Smallest text | 10.7 px; 74 elements under 12 px | same | 1.4.4 (usability) |
| Selected mode shown only by text colour (lime) | yes | yes | 1.4.1 |
| `<h1>` / landmarks | 0 / 1 | 0 / 1 | 1.3.1, 2.4.6 |

Other findings: the control panel is a fixed 375 × 376 px box that covers the
waterfall; seven tiny icon tabs (RF, WF, Audio, AGC, User, Stat, Off) hide most
settings; jargon everywhere ("WF ceil", "Spec Δ", "IIR", "P1/P2"). Three more
KiwiSDRs in the directory showed only a password page, an "all channels busy,
queue or camp" page, or a "30 minutes per 24 hours" notice, in small text on
cyan with no next step (`docs/screens/audit-kiwi-busy.jpg`).

DOM hooks: `#id-freq-input` (kHz, `onchange=freqset_complete`),
`.id-button-{am,sam,drm,lsb,usb,cw,nbfm,iq}` (active one has inline
`color: lime`), `#id-select-band`, `.id-input-volume`, `.id-squelch-value`,
`.id-zoom-in` / `.id-zoom-out`, `#id-control`, `#id-top-container`,
`#id-band-container`, `#id-dx-container`.

### OpenWebRX+ (v1.2.134) — Skopje (`sdr.dot.mk`, `sdr.null.mk`)

| Check | sdr.dot.mk | sdr.null.mk | WCAG |
| --- | --- | --- | --- |
| Text below 4.5:1 | 12 of 87 (section headings 3.11:1) | 14 of 102 (log links 2.92:1) | 1.4.3 |
| Controls under 24 px | 27 of 41 | 28 of 46 | 2.5.8 |
| Mode buttons focusable | 0 of 19 (`<div>`, no role) | 0 of 19 | 2.1.1, 4.1.2 |
| `aria-pressed` on modes / live regions | 0 / 0 | 0 / 0 | 4.1.2, 4.1.3 |
| Focus indicator on sliders | `outline: none` | same | 2.4.7 |
| Viewport | `user-scalable=no, maximum-scale=0.9` | same | 1.4.4, 1.4.10 |
| `lang` / landmarks | none / 0 | none / 0 | 3.1.1, 1.3.1 |

Other findings: two more OpenWebRX+ receivers showed "Too many clients" in a
modal over a dimmed page; one (LU5DA) overlays its own logo text on the header
so both are unreadable (`docs/screens/audit-owrx-overlap.jpg`). Classic
OpenWebRX (HomPit, Melbourne) loaded an empty blue page.

DOM hooks: `.webrx-actual-freq` (click opens `.input-group` with a number input
and unit select; Enter keydown tunes; `location.hash` holds
`freq=…,mod=…`), `.openwebrx-demodulator-button[data-modulation]`
(`.highlighted` = active), `#openwebrx-panel-volume`,
`.openwebrx-squelch-slider`, `#openwebrx-sdr-profiles-listbox`,
`[onclick^=zoomInOneStep]`, `#openwebrx-autoplay-overlay`,
`#openwebrx-panel-log`, `#openwebrx-panel-status`.

Gotcha: a synthetic **keyup** Enter after tuning reaches OpenWebRX+'s global
shortcut handler and collapses the receiver panel; the skin sends keydown only.

### WebSDR (PA3FWM) — Twente (`websdr.ewi.utwente.nl:8901`) and Andorra (`sdr.radioandorra.org`)

| Check | Twente | Andorra | WCAG |
| --- | --- | --- | --- |
| Where the controls start | 739 px down | 1 897 px down a 4 259 px page | 2.4.3, usability |
| Unlabelled inputs | 38 | 45 | 1.3.1, 4.1.2 |
| Controls under 24 px | 66 of 70 | 85 of 124 | 2.5.8 |
| Text below 4.5:1 | 0 | 5 (3.3–4.0:1) | 1.4.3 |
| Smallest text | 9–11 px (4 elements) | 9 px; 38 elements under 12 px | — |
| Viewport meta | none (desktop layout on phones) | present | 1.4.10 |
| `lang` / landmarks | none / 0 | none / 0 | 3.1.1 |
| Horizontal scroll at 1211 px | yes | yes | 1.4.10 |

Other findings: band switches are bare radio buttons; mode buttons differ per
site (`set_mode('usb')` vs `setmf('usb', 0.3, 2.7)`, "CW-wide", "USB-nrw");
leftover "Java" choices; logbook iframes and photos push the receiver down.

DOM hooks: `form[name=freqform] input[name=frequency]` (kHz, `onsubmit`
tunes), mode buttons found by `onclick` containing `set_mode(` or `setmf(`,
`#volumecontrol2`, `#squelchcheckbox`, `#audiostartbutton`, `#maincontrols`,
`#waterfalls` / `canvas[id^=wf]`, band radios `[onclick*=setband]`.

### Common problems

1. Tiny targets everywhere (most controls under 24 px).
2. Controls built from `<div>`s: no keyboard, no role, no state.
3. State shown by colour only (selected mode).
4. No live announcement of frequency or mode for screen readers.
5. Low-contrast grey-on-grey chrome.
6. Jargon with no explanation.
7. Clutter: logs, label rows, photos and news compete with the three things
   people do most (tune, pick a mode, set the volume).

## Design

- **Core tasks first**, in this order: frequency → mode → audio, always open;
  then favourites → bands → waterfall → view as folding sections, so the deck
  covers as little of the waterfall as possible. Long hints moved into
  `aria-describedby` and tooltips.
- **Cascada palette** on `#070a12`: navy `#0b1f7a` surfaces with white text
  (14:1), blue `#1f4bff` primary buttons with white bold text (6:1), cyan
  `#19c6ff` accents (10:1), mint `#7dffd2` for the readout and the selected
  state (dark text on mint, 16:1), muted text `#b4bfd9` (10.7:1), yellow `#ffe34a` for focus and the mode tag,
  orange `#ff8a1f` for the off button border, red `#e8382c` only on error
  borders. Radius 8 px. A wavy Cascada thread under the title, as on the
  directory site.
- **Targets**: 36 px in the deck and for WebSDR's native buttons (the project
  minimum; WCAG 2.5.8 asks for 24 px). Larger text raises the deck to 17 px
  type and 336 px width.
- **Moving** has a single-pointer-free alternative (WCAG 2.5.7): the grip
  takes arrow keys, and the dock buttons need one click.
- **Motion**: only colour transitions, and only under
  `prefers-reduced-motion: no-preference`. `forced-colors` keeps the pressed
  state visible.
- **Mobile**: under 600 px the deck becomes a bottom sheet (60 vh) and the
  grip hides; position settings are ignored there.

## How it was tested

The built-in browser cannot load unpacked extensions, so the content script
and CSS were injected into the live pages by hand (pasting the script into the
page; the pages block loading it from localhost) on KiwiSDR Graz, OpenWebRX+
sdr.null.mk and WebSDR Twente. Verified on each:

- the platform is detected and the deck appears;
- typing a frequency tunes the receiver (checked against the page's own
  field, `location.hash`, or WebSDR's `nominalfreq()`); step buttons and
  Alt+Shift+↓ step;
- mode buttons switch the native mode and reflect it;
- the volume slider moves the native slider;
- favourites save; the live region announces "7100 kilohertz, USB";
- simple mode hides the clutter (and the receiver re-fits after a resize);
- "Turn SDR Skin off" removes every class and attribute, and Alt+Shift+O brings
  it back.

Tuning on these platforms is per listener and ends when the page closes; no
receiver setting was changed, and on OpenWebRX+ the frequency and mode were
set back anyway. The final files were syntax-checked in the browser;
`manifest.json` parses.

On 2026-12-28 the extension was loaded unpacked in Chrome and confirmed
working on OpenWebRX+ sdr.null.mk (deck shown, mode and frequency in sync
with the receiver). **Not yet tested:** each popup path on its own (per-site
registration after reload, favourites after reload), screen readers (NVDA,
VoiceOver), and phones.

The compact, movable deck (same day) was tested on `dev/mock-owrx.html`,
served from localhost so the real `src/content.js` and `src/page.css` load
unchanged: drag to float, arrow and Shift+arrow moves, clamping at the window
edge, Home/End docking, the Left/Right/Floating buttons, minimise and restore,
"More modes" with a folded active mode (DMR), tuning `145.5M`, favourites,
high contrast while floating near the bottom (the deck scrolls inside), and the
375 px bottom sheet. Not yet checked in Chrome on a live receiver.

## Next steps

1. Check per-site registration and favourites survive a reload; test on a
   `*.proxy.kiwisdr.com` receiver and a WebSDR in Chrome.
2. Screen-reader pass with NVDA and VoiceOver; tune the live-region wording.
3. Phone test of the bottom sheet; consider a mobile-first "simple" layout.
4. KiwiSDR "busy / time limit / password" pages: a friendly card that links
   back to the directory with similar receivers.
5. Customisable shortcuts via `chrome.commands`.
6. More adapters (classic OpenWebRX, PhantomSDR, Spyserver web, UberSDR).
7. Optional: the directory site could offer "open with SDR Skin" hints and
   import favourites.

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md). The receivers' own interfaces
belong to their authors; this extension only runs alongside them.
