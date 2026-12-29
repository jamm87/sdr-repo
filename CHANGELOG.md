# Changelog

Everything done in the project since the start, in order. Each entry says what was asked for, what was done and the commit that holds it. Dates are those of the commits.

Commit messages up to 13 December 2026 are in Spanish; here they are translated.

Live site: https://jamm87.github.io/sdr-repo/

---

## 2026-11-29: first release

### Repository and publishing
- **Request:** unzip `sdr-enlaces.zip`, push it to the new repository and publish it.
- **Done:**
  - Content unzipped and pushed to `jamm87/sdr-repo`.
  - GitHub Pages enabled with the `pages.yml` workflow: every push to `main` builds `data/receptores.json` from the CSV and publishes the site.
- Commit: `860b12e` First commit: directory of SDR receivers with a map.

### Regular link checks
- **Request:** check the links from time to time and remove those that ask for private access (for example, sdrbahia.com.ar).
- **Done:**
  - `scripts/verificar_enlaces.py` checks each link and saves the result in `data/estado_enlaces.csv`. The statuses are `ok`, `restringido` (restricted), `caido` (down) and `dudoso` (doubtful).
  - `csv_a_json.py` hides restricted links (those that ask for a login) from the site.
  - The `verificar.yml` workflow runs it regularly and saves the result.
- Commits:
  - `5a4659d` Regular link checks and hiding of private links.
  - Automatic link checks: `9489d3a`, `c371ce7`, `457da39`, `f584b63`.

### Link check adjustments
- **Done:**
  - Answers from anti-bot firewalls (WAF) are marked `dudoso` and not hidden.
  - A link that is down is hidden only after 3 failures in a row, on different days, and at least 14 days down.
  - A brief outage therefore does not remove a receiver.
- Commits:
  - `d93e187` Don't hide links blocked by anti-bot firewalls.
  - `c4b30f4` Hide links that are down only after 3 failures on different days and 14 days.

### Interface style
- **Request:**
  1. Apply what was useful from a reference DESIGN.md.
  2. Then, make sure the filter fields line up.
  3. Finally, a more compact style, closer to a management tool than a consumer app.
- **Done:**
  - Compact interface: Inter typeface, controls of the same height aligned in one row.
  - Dense table, sober colors and type chips.
- Commit: `0daae62` Compact, management-style interface.

### Data review and control actions
- **Request:** review the data issues and set up actions that check whether links are available.
- **Done:**
  - Fixed badly encoded text (mojibake) in names and places.
  - `scripts/validar_datos.py` checks the CSV format: columns, types, bands, coordinates and links.
  - `scripts/informe_enlaces.py` summarizes the status of the links.
  - `validar.yml` workflow: validates the CSV on every change and fails if there are errors.
  - `verificar.yml` now runs on Mondays and Thursdays and rewrites the link status issue (label `informe-enlaces`) with the report.
  - `docs/REVISION_DATOS.md` lists the issues awaiting a decision.
- Commit: `376a6fe` Fix badly encoded text, validate data and report on links.

### Data cleanup
- **Request:** remove duplicates and settle the doubtful country (Switzerland or New Zealand).
- **Done:**
  - Removed 32 exact duplicates.
  - Receiver 1195 stays in Switzerland.
  - Filled in countries and locators where they could be worked out.
- Commits:
  - `0f07e2d` Remove 32 duplicates and complete countries and locators.
  - `059e58b` Update the count in the data review.

### Use on phones
- **Request:** scrolling on a phone was awkward; let people choose between map and list, and frame the map in the mixed view.
- **Done:**
  - «Map and list / Map / List» selector.
  - In the mixed view the map has margins: one finger scrolls the page and two move the map, with a hint when you try with one.
- Commit: `c69d6da` Mobile: choose map, list or both, and scroll the page over the map.

### Notice on phones
- **Request:** tell people arriving on a phone that a large screen works better.
- **Done:** a notice shown only on phones, which goes away for good when you press «Got it».
- Commit: `350c865` Notice on phones: SDR receivers work better on a large screen.

### Visual identity
- **Request:** a minimal visual identity in the header. Then, make it look like SDR and not like a metrics icon.
- **Done:**
  - Logo with a spectrum trace and a waterfall, like the screen of an SDR receiver.
  - It is also the favicon.
- Commits:
  - `7ddd04d` Minimal brand in the header and favicon.
  - `7573c9c` Spectrometer-style logo.

---

## 2026-11-30 to 2026-12-04: automatic checks

- Scheduled runs of `verificar.yml`: `c3f3a3d`, `31df550`.

---

## 2026-12-07: filters, visitor's country, accessibility, languages and screen review

### Multiple-choice filters and the visitor's country
- **Request:**
  - Multiple choice in every filter.
  - When arriving from a country (for example, Spain), show that country on the map straight away.
  - Review accessibility, publish, and put every screen on a Design canvas for comments.
- **Done:**
  - **Multiple-choice filters for country, type and band:**
    - A button that opens a panel of checkboxes, with a search box for countries and a count for each option.
    - Full keyboard use: arrows, Escape, and focus that returns to the button.
    - The selection is kept in the URL: `?pais=Spain&pais=Portugal`.
  - **Visitor's country:**
    - Worked out from the browser time zone, without asking for location or using external services.
    - The map frames that country without its distant territories (Canary Islands, Hawaii) and the list starts with its receivers.
    - «Country / World» buttons on the map.
    - `assets/zonas.js` is generated by `scripts/generar_zonas.py`.
  - **Accessibility (WCAG 2.2 AA):**
    - «Skip to the list» link.
    - «Show on map» button on each row, with focus moving into the popup and back to the row when it closes.
    - Accessible names for markers and groups on the map; notice for links that open a new tab.
    - Gray text contrast ≥ 4.5:1, touch targets ≥ 36 px and support for reduced motion.
    - No errors in an axe review.
  - **Design canvas:** created with nine screenshots (desktop and mobile) and review notes.
- Commit: `661a259` Multiple-choice filters, framing of the visitor's country and accessibility improvements.

### Improvements proposed on the canvas
- **Request:** apply the improvements proposed in the canvas notes.
- **Done:**
  - Country names in the language of the page.
  - Checked options move to the top when a filter opens, and each filter has a «Done» button.
  - The row of the open receiver is highlighted in the list.
  - **Receiver popup:** long frequency lists are summarized («26.9–463 MHz in 10 ranges») with «Show ranges» for the detail, and a lone receiver opens already zoomed in.
  - **Mobile:** filters folded under «Filters (n)», folded legend, shorter notice and footer.
- Commit: `942a942` Apply review improvements: country names in Spanish, folding filters on mobile, active row and summarized popup.

### Canvas comments
- **Request, in comments on the canvas:**
  - An option to require all the bands, on by default.
  - Counts that follow the other filters.
  - The site in several languages.
  - In the mobile list, only name and country.
- **Done:**
  - **Bands:** «all selected bands» by default, or «any of them». The button shows it («HF + VHF» or «HF / VHF») and the «any» mode is kept in the URL (`bandas=alguna`).
  - **Counts** for country, type and band follow the other filters; options left at 0 are dimmed.
  - **Six languages:**
    - Spanish, English, French, Italian, Chinese and Japanese.
    - It starts in the system language (English if it is not one of the six) and can be changed in the header.
    - The browser translates the country names. Texts are in `assets/i18n.js`.
  - **Mobile list:** only name (up to two lines) and country, with the map button.
- Commit: `92114da` Six languages, «all bands» mode, counts that follow the other filters, and mobile list with name and country.

### New screenshots and adjustments
- **Request:** update the canvas screens and close the resolved comments.
- **Done:**
  - **Adjustments found while taking the screenshots:**
    - The band mode options are no longer cut off.
    - On mobile, the language selector sits next to the logo.
    - A link with countries frames the map on them.
  - **Canvas:** nine new screenshots, green notes with what was resolved and the eight comment threads closed.
- Commit: `7a00790` Adjustments: band options not cut off, language next to the logo on mobile and framing of the countries in the link.

### Automatic check
- Scheduled run of `verificar.yml`: `c010953`.

### Changelog
- **Request:** a changelog since the start, in the repository.
- **Done:** this file.

### Markers that are easier to press
- **Request:** on desktop you had to aim very precisely to hit a point on the map.
- **Done:**
  - The clickable area goes from 12 to 28 px; the dot is drawn at 14 px.
  - The dot grows slightly on hover or keyboard focus.
- Commit: `0591e96`.

### Receiver details
- **Request:** when you press a receiver in the list, open a sheet with what the map popup shows, in more detail, with a small map and the links first.
- **Done:**
  - Pressing a row (or its name) opens the details; the icon on the right still goes to the large map.
  - First in the sheet: «Open the receiver», «Show on map», «Copy link» and the address.
  - Below, a small map with its point and the data: type, bands, location, locator, coordinates, link status with the date of the last check, whether it is on websdr.org, and the source.
  - All the frequencies in a list, with the summary above.
  - The map popup has «Show full details».
  - It is an accessible dialog: Escape or the backdrop closes it and focus returns to the row. On mobile it fills the screen.
  - `csv_a_json.py` adds the link status and the date of the check to the JSON.
- Commit: `1b2e654`.

### Footer
- **Request:** a footer with the author's GitHub and any useful information; update the canvas screenshots with the new details sheet.
- **Done:**
  - First line: «Made by @jamm87», and links to the source on GitHub, the changelog and the issues.
  - Second line: data sources, date of the last link check (taken from the data), a note about approximate locations and how the country is worked out, and map credits.
  - In the six languages.
  - Design canvas: new screenshots and two more screens with the details (desktop and mobile).
- Commit: `89f6154`.

---

## 2026-12-13: dark style, welcome, English repository and license

### Dark style
- **Request:** apply the style of a reference guide («Dimension»): dark, with floating panels and pill buttons.
- **Done:**
  - Near-black background, graphite panels with rounded corners, 1 px borders and no shadows. DM Sans and Geist typefaces.
  - Floating header with an amber to cobalt gradient behind it.
  - Dark map: the same OpenStreetMap tiles, turned gray and inverted with CSS. Receiver groups in white.
  - Where it departs from the guide: the three colors by receiver type stay, lightened, because they carry information; gray text is lighter to reach 4.5:1; and sizes remain those of a tool, not a landing page.
  - Between 900 and 1100 px the list leaves out the location, so that names fit.
- Commit: `cf05685`.

### Welcome
- **Request:** a modal with a short introduction the first time someone visits the site.
- **Done:**
  - What an SDR receiver is, and three steps: find one, check its details and listen. In the six languages.
  - Step numbers on the left (canvas comment).
  - Shown once per browser; «how it works», in the footer, opens it again.
  - On phones it includes the large-screen notice, to avoid two messages.
  - Design canvas: new screenshots with the dark style and two welcome screens (desktop and mobile).
- Commits: `cf05685`, `64527bf`.

### Link check fix
- **Found:** the automatic run of 10 December failed while preparing the report and did not save its results.
- **Cause:** adding the details sheet changed `ocultos()` in `csv_a_json.py`, but not its use in `informe_enlaces.py`.
- **Done:** call corrected.
- Commit: `1513ca6`.

### Repository in English and license
- **Request:** improve the repository on GitHub, all in English, with a fuller README, diagrams and description, and a license that allows free use but not copying the project to sell it.
- **Done:**
  - New README with screenshots, features, diagrams, project layout and license summary.
  - Changelog, documents, workflow names and automatic report in English.
  - PolyForm Noncommercial License 1.0.0. The repository had no license before.
  - `CONTRIBUTING.md` and issue forms.

### Code and data in English
- **Request:** move everything to English.
- **Done:**
  - File, column and variable names, comments, link statuses, text keys and CSS classes. Entries above keep the names of their time.
  - Only names change in the data: the 2,389 receivers are the same.
  - URL parameters are now `text`, `country`, `type`, `band` and `bands=any`. Old links (`?pais=Spain&banda=HF`) still work.
  - Saved preferences (language, view, welcome) move to their new names.
  - The page loads in English before applying the visitor's language.

| Before | Now |
|---|---|
| `data/receptores.csv`, `.json` | `data/receivers.csv`, `.json` |
| `data/estado_enlaces.csv` | `data/link_status.csv` |
| `scripts/csv_a_json.py` | `scripts/csv_to_json.py` |
| `scripts/verificar_enlaces.py` | `scripts/check_links.py` |
| `scripts/informe_enlaces.py` | `scripts/link_report.py` |
| `scripts/validar_datos.py` | `scripts/validate_data.py` |
| `scripts/generar_zonas.py`, `assets/zonas.js` | `scripts/build_timezones.py`, `assets/timezones.js` |
| `verificar.yml`, `validar.yml` | `check-links.yml`, `validate-data.yml` |
| `docs/REVISION_DATOS.md`, `PROMPT_CLAUDE_CODE.md` | `docs/DATA_REVIEW.md`, `docs/PROMPTS.md` |

### Mass failures in the link check
- **Found:** about 490 receivers on `proxy.kiwisdr.com` were marked as down on 7 and 13 December, and answered ten minutes later. All 735 links there share one IP address. On 30 November most of GitHub's network access failed and 1,512 links were marked as down.
- **Request:** fix it, so that working receivers are not hidden.
- **Done:**
  - At most 8 links at a time on the same IP address, and a second try for those that fail. If most of the first 40 fail, the rest are skipped, so that the run does not take an hour.
  - If more than 25% of the links on a shared IP address fail together, or of all the other servers, they keep their previous result and date. They do not add failures or get hidden.
  - The report says how many links keep an earlier result.
  - Restored the Spanish pattern for closed pages («acceso restringido»), broken when the code moved to English. It had not changed any result.

### Welcome without a scroll bar
- **Request:** remove the ugly scroll bar from the welcome dialog.
- **Done:**
  - More compact on low windows, such as laptops, so that it fits whole.
  - If it still does not fit, only the steps scroll: the header and the button stay in place.
  - Scroll bars in the whole site are dark and have no light track.

### Language selector
- **Request:** its arrow was too close to the edge and did not match the other selectors.
- **Done:** same arrow, margins and text size as the filters.

### Corners and scroll bars
- **Request:** the scroll bar did not fit the design; set every radius to 8.
- **Done:**
  - 8 px corners on cards, dialogs, buttons, fields and popups. Map dots and clusters stay round.
  - Scroll bars without arrow buttons or track: a thin thumb that stays clear of the corners.

### «websdr.org only» checkbox removed
- **Request:** comment on the design: not needed, the filters are enough.
- **Done:**
  - Removed the checkbox and its text in the six languages. Old links with `websdr=1` open without that filter.
  - On medium screens the clear button moves next to the filters and saves a row; on phones it takes the full width.
  - The details and the map popup still say whether a receiver is on websdr.org.

### Thread style
- **Request:** apply the style of a reference image (wavy colored lines), keeping the dark site.
- **Done:**
  - Wavy threads in cream, orange, red and blue behind the header and at the top of the welcome dialog (`assets/threads.svg`, `assets/threads-welcome.svg`), instead of the amber to cobalt gradient.
  - The header is slightly translucent, so the threads show faintly through it; its text keeps a contrast of at least 4.5:1.
  - New social card and README screenshots.

### Cascada palette
- **Request:** research the colors of radio and SDR sites and propose justified palettes; the user chose "Cascada".
- **Done:**
  - Colors taken from the SDR waterfall (KiwiSDR, WebSDR): the threads now go navy, blue, cyan, mint, yellow, orange and red.
  - Neutrals with a slight blue tint (background `#070a12`, panels `#111624`); text and controls keep their contrast.
  - Dot colors: WebSDR yellow, KiwiSDR cyan, OpenWebRX coral (all above 6.5:1 against the map).
  - The line under the details title glows cyan instead of violet. New social card and README screenshots.

### Everything in the repository
- **Request:** move all the local work into the repository and stop working locally.
- **Done:**
  - `sdr-skin/`: the SDR Skin Chrome extension, until now only in a local folder.
  - `scripts/screenshots.py`: the screenshot script used for the README images and the design review.
  - `.claude/launch.json` for the local preview server; `_shots/` ignored.

---

## Pending

- Review of the Chinese and Japanese texts by a native speaker.
- Open data issues are in `docs/DATA_REVIEW.md`.

## 2026-12-13: SEO, first phase

- **Request:** review competing directories and do the first SEO phase.
- **Done:**
  - One URL per language (`/es/`, `/en/`, `/fr/`, `/it/`, `/zh/`, `/ja/`), built by `scripts/build_site.py` from `index.html` and `assets/i18n.js`. The root still adapts to the visitor's language, without redirecting; shared links keep working.
  - Canonical, reciprocal `hreflang` with `x-default`, `sitemap.xml`, Open Graph and Twitter cards with `assets/social.png` (source: `docs/images/social.html`) and JSON-LD.
  - Base URL and Search Console token in `site.json`.
  - Language links in the footer.
  - The welcome dialog no longer opens by itself on phones and small screens, so it does not cover the page for visitors coming from a search.
  - `robots.txt` is generated but has no effect while the site lives under a path of `github.io`.
- Commit: SEO phase 1: a page per language, sitemap and social cards.

## 2026-12-14: new logo

- **Request:** replace the logo; research the SDR world and propose 8 options. Chosen: "passband".
- **Done:** `assets/logo.svg` is now a spectrum peak framed by the tuning passband, in the cyan of the waterfall palette (`--glow`). Used as favicon, header logo and welcome image. `assets/social.png` rebuilt with the new logo (source updated in `docs/images/social.html`).
- Commits: New logo: passband; Social card with the new logo.

## 2026-12-28: map over the view selector on phones

- **Request:** on iPhone, in "Map and list", the map covered the sticky view selector while scrolling (screen recording).
- **Done:** the map gets its own stacking context (`position: relative; z-index: 0`), so Leaflet's panes stay under the selector; its height uses `svh` so it does not change while Safari's bars hide and show.
- Commit: Mobile: map under the sticky view selector.

## 2026-12-28: new name and logo, "SDR Atlas"

- **Request:** an in-depth naming and logo study (3 names, 3 logos), then a second round of logos. Chosen: the name "SDR Atlas" and the dot globe.
- **Done:**
  - The study, with competitors, domain checks, the rounds of logos and their sources, is in `docs/brand/`.
  - `assets/logo.svg` is a globe of dots inside a white ring; four lit dots in the waterfall colors are receivers. Used in the header and the welcome dialog.
  - New `assets/favicon.svg`: a 16 px version drawn to the pixel grid. New `assets/apple-touch-icon.png` (180 px).
  - The brand is "SDR Atlas" in the six languages, with a tagline that says what the site is ("directorio de receptores del mundo"…); the page titles start with "SDR Atlas". `og:site_name` and JSON-LD follow from the brand.
  - The tagline in the header shortens with an ellipsis when space runs out and hides below 480 px, so the language selector stays in place.
  - `assets/social.png` rebuilt (source in `docs/images/social.html`); README title updated.
- Commit: Rename to SDR Atlas with the dot globe logo.

## 2026-12-28: quick SEO improvements

- **Request:** apply the quick wins of the SEO audit.
- **Done:**
  - Longer page titles and descriptions that name WebSDR, KiwiSDR and OpenWebRX, in the six languages.
  - "About SDR receivers" block in the footer with an introduction and four questions, closed by default, in the six languages.
- Commit: SEO: descriptive titles and FAQ block.
