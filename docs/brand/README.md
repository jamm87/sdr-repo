# Name and logo study

Three options to replace "Receptores SDR en línea" (each one a name plus a logo), with a ranked recommendation. Nothing here touches the live site: the files are proposals only.

![Preview of the three options](preview.png)

## Recommendation

1. **Dialmundi**: the only name with all five domains free and no clash at all. It is short, it says "tuning the world's radio", and it works in the four Latin-script languages. Its weak points are the long Japanese form and a logo that can read as a speedometer (see below).
2. **SDR Atlas**: the clearest name and the best for search, but `.com` and `.org` are taken, and DX Atlas (Afreet Software, VE3NEA) is a well-known ham radio map program, so hams may mix them up.
3. **QRG Map**: distinctive for hams and short-wave listeners and with every domain free, but "QRG" means nothing to newcomers, and as a search term it is crowded ("quick reference guide").

## Research

### Competitors and neighbours

| Site | Name as shown | Logo | Look |
|---|---|---|---|
| websdr.org | WebSDR | Text only | Plain, light grey |
| rx-tx.info | World of Receivers and Transmitters | Small image logo | Drupal, light or dark theme |
| rx.linkfanel.net | KiwiSDR receiver map (no brand) | None | Leaflet map |
| receiverbook.de | Receiverbook, "online receiver directory" | Text only | Bootswatch Darkly (Bootstrap grey) |
| sdr-list.xyz | No readable name (JavaScript map) | None found | Map |
| kiwisdr.com | KiwiSDR | Kiwi bird | Light, product site |
| openwebrx.de | OpenWebRX, "web-based SDR receiver" | SVG wordmark | Bootswatch Darkly, teal #00BC8C |
| radio.garden | Radio Garden, "explore live radio by rotating the globe" | Green globe | Black globe app |
| rtl-sdr.com | RTL-SDR Blog | Wordmark | News blog |
| sdrpp.org | SDR++, "the bloat-free SDR receiver" | Bitmap logo | Plain |
| ab9il.net | The Best Internet SDR List | Text only, waterfall photo | Blog |
| sdrutah.org | Northern Utah WebSDR | A beehive with a Yagi antenna | Plain |

What this shows:

- **Names are descriptive and technical**: WebSDR, KiwiSDR, OpenWebRX, Receiverbook, rx-tx. Nobody owns a short, evocative name: Radio Garden is the only one, and it is about broadcast stations, not receivers.
- **Logos are rare or plain**: most are text only. Nobody uses the waterfall colors as a brand, so the "Cascada" palette is still free to own.
- **Globes are taken by Radio Garden** for "radio around the world", which is a risk for any globe logo (option 2).

### Radio language and symbols

- **Waterfall and spectrum**: the two views every SDR shows. The spectrum peak is the most recognisable sign of "a signal is here" (used in all three logos).
- **Dial**: the tuning dial of old receivers; understood by everyone, not only hams.
- **Q-codes**: QRG ("your exact frequency"), QTH (location), QSL (confirmation), QRV (ready). QSL and QTH are already used by many ham sites and tools; QRG is free.
- **Bands**: ITU names (LF, MF, HF, VHF, UHF) are too generic to be a name.

### Domain check

Checked on 2026-12-27 against each registry's RDAP server (Verisign, PIR, CentralNic). "Free" means the registry has no record; nothing was registered.

| Name | .com | .net | .org | .radio | .fm |
|---|---|---|---|---|---|
| dialmundi | free | free | free | free | free |
| sdratlas | taken | free | taken | free | free |
| qrgmap | free | free | free | free | free |
| rxatlas | taken | taken | taken | free | free |
| kaskado | taken | free | free | free | free |
| syntonia | taken | taken | taken | free | free |
| ondamundi | taken | free | free | free | free |

`.radio` is restricted to the radio community (run by the EBU; radio amateurs are eligible) and costs about 250–380 USD a year, so it is not a good main domain. `.fm` is open but expensive. `.com` or `.net` is the practical choice.

Web searches for each name (exact match) found no product or trademark called "Dialmundi" or "QRG Map". "SDR Atlas" has no direct match, but see DX Atlas above.

## The options

All three marks use the "Cascada" palette on `#070a12`. Shapes that carry the meaning use white or the bright colors (contrast against `#070a12`: white 19.8:1, cyan 9.9:1, yellow 15.4:1, mint 16.1:1, blue `#1f4bff` 3.3:1), so they pass the 3:1 rule for graphics. Navy `#0b1f7a` (1.4:1) only appears in decorative gradients.

Files for each option:

- `<name>.svg`: the mark on a 32-unit grid with a rounded tile, for the favicon and the header (24 px).
- `<name>-app-icon.svg`: 180 px app icon (full bleed, the system rounds the corners), with more detail and the wavy threads.
- `png/<name>-16.png`, `-32.png`, `-180.png`: rendered with Chrome.
- `src/make_svgs.py` draws all the SVGs; `src/raster.html` is the page used to render the PNGs.

### 1. Dialmundi

**Idea**: *dial* (the tuning dial) + *mundi* (of the world, as in *mappa mundi*): "the world's dial".

**Logo**: a tuning dial whose scale is the waterfall, from blue to red, with a white needle on the strongest signal. The app icon adds the meridians of a globe inside the dial and the scale ticks.

| Language | How it reads |
|---|---|
| es | "dial-MUN-di". *Dial* and *mundi* are both understood (*mundial*). |
| en | "DIAL-mun-dee". *Dial* is plain English. |
| fr | "dial-mun-di"; *cadran* is the French word, but *dial* is known. |
| it | "dial-MUN-di"; *mondo/mundi* is clear. |
| zh | Kept in Latin letters, with the descriptor 在线 SDR 接收机. |
| ja | ダイヤルムンディ (7 morae, long). Better kept in Latin letters with オンライン SDR 受信機. |

**Strengths**: unique (no search results), every domain free, warm and easy to remember, not tied to one technology (works if the site adds other receiver types).

**Risks**: the dial with a needle can read as a speedometer or a speed test. To reduce it, the scale could become straight (like the window of an old radio) in a later round. *Mundi* sounds slightly Latin and formal. The name does not say "SDR", so the tagline must ("receptores SDR en línea").

**Suggested domain**: `dialmundi.com` (also take `.net` and `.org`).

### 2. SDR Atlas

**Idea**: an atlas of SDR receivers. Says exactly what the site is.

**Logo**: a globe whose parallels are the wavy threads of the site, in waterfall colors; the equator is a white spectrum trace with a peak. The outline is white so the shape holds at 16 px.

| Language | How it reads |
|---|---|
| es | "ese-de-erre Atlas"; *atlas* is the same word. |
| en | "S-D-R Atlas". |
| fr | "S-D-R Atlas". |
| it | "S-D-R Atlante" in Italian, but *Atlas* is understood. |
| zh | SDR 地图集. |
| ja | SDR アトラス, a natural Japanese loanword. |

**Strengths**: the clearest of the three, keeps "SDR" (the search term people use), and works in every language.

**Risks**: `sdratlas.com` and `.org` are taken. DX Atlas (dxatlas.com) is a known ham radio map program: similar name, same audience. "Atlas" is common (MongoDB Atlas, the vintage Atlas Radio receivers). A globe logo is close to Radio Garden's.

**Suggested domain**: `sdratlas.net`.

### 3. QRG Map

**Idea**: QRG is the Q-code for "exact frequency", so "a map of frequencies". It speaks the language of hams and short-wave listeners.

**Logo**: a map pin (the place of the receiver) holding a yellow spectrum peak (its frequency). The pin edge goes from blue at the tip to yellow at the top, like a signal rising. The app icon adds a few waterfall rows under the peak.

| Language | How it reads |
|---|---|
| es | "cu-erre-ge map" (or *mapa* in the tagline). |
| en | "Q-R-G Map". |
| fr | "ku-èr-jé map". |
| it | "cu-erre-gi map". |
| zh | QRG 地图. |
| ja | QRG マップ. |

**Strengths**: every domain free, short, distinctive in its niche, and the pin is the clearest of the three marks at 16 px.

**Risks**: newcomers do not know QRG, and the letters sound different in each language. "QRG" alone is a crowded search term ("quick reference guide"). The name ties the site to the map, which is only one of its views.

**Suggested domain**: `qrgmap.com`.

## Names considered and dropped

- **RX Atlas**: every useful domain taken; "RX" is less known than "SDR".
- **Kaskado** (Esperanto for "waterfall"): matches the palette, but says nothing about radio; `.com` taken; a small Swedish company uses the name.
- **Syntonia** (Marconi's "syntonic" tuning): nice story, but every domain taken.
- **Ondamundi / Bandamundi**: too close to Dialmundi; *onda* clashes with Spanish broadcaster Onda Cero.
- **Skywave, Openband, Ether**: existing brands (C. Crane SkyWave radio, OpenBand ISP, Ether cryptocurrency).

## Round 2

The user liked **SDR Atlas** (and considered **SDR Repo**) but none of the round 1 logos. The name must make clear that the site is a collection of links to SDR receivers around the world.

### SDR Atlas or SDR Repo

| | SDR Atlas | SDR Repo |
|---|---|---|
| Says "a collection of receivers from around the world" | Yes: an atlas is a book of maps of the world | Yes, but "repo" mostly says "code repository" |
| Domains (2026-12-27) | `.net` free; `.com` and `.org` taken | `.com`, `.net`, `.org` all free |
| Clashes | DX Atlas (ham radio map program) | None as a name. "SDR" is also the Stanford Digital Repository. People may expect SDR software to download (GitHub repos of SDR code). |
| In the six languages | Atlas is the same word in es, en, fr; *atlante* in it; SDR アトラス, SDR 地图集 | "Repo" is tech slang: clear in en, less so in es, fr, it; リポジトリ and 仓库 read as software |
| Matches the repository name | No | Yes (`sdr-repo`) |

Either way, the tagline should say what the site is, for example "directorio de receptores del mundo" or "enlaces a receptores del mundo". **Recommendation: SDR Atlas** with `sdratlas.net`; SDR Repo is the fallback if a `.com` matters.

### Six new logo directions

![Round 2 preview](r2/preview.png)

Flatter than round 1: white shapes with one or two "Cascada" colors and no gradients. Files are in `r2/` (`<name>.svg`, `<name>-app-icon.svg`, `png/`), drawn by `src/make_svgs_r2.py` and rendered with `src/raster_r2.html`.

| | Direction | Idea | At 16 px |
|---|---|---|---|
| A | Peak A | The A of "Atlas" is a signal peak over the noise floor, with waterfall rows below | Good |
| B | Index grid | A catalogue: one tile per receiver, the bright ones are signals | Very good, but close to an "apps" icon |
| C | Open atlas | A book: one page is a waterfall, the other a peak | Fair: busy |
| D | Pins | Many receivers on the map, in the three marker colors | Good |
| E | Link | A collection of links | Good, but it is the generic "link" icon |
| F | Dot globe | The world in dots; the lit ones are receivers | Fair: dots blur |

## Chosen direction: SDR Atlas with the dot globe

The user chose direction F (dot globe). This is the refined version.

![Dot globe preview](globe/preview.png)

- **Sphere**: the dots are spread evenly over a sphere (Fibonacci lattice) and drawn in orthographic projection, centred on the Atlantic and tilted to show the north. Dots shrink toward the edge, so it reads as a globe, not a flat disc.
- **Receivers**: four dots are lit in "Cascada" colors where receivers cluster: Europe (yellow), eastern North America (cyan), South America (orange) and southern Africa (mint).
- **Ring**: white, so the shape holds on any tab bar (19.8:1 against `#070a12`). The lit colors are 8.4:1 or more; the grey dots (`#6b7bb0`) are texture only.

Files in `globe/`, drawn by `src/make_globe.py` and rendered with `src/raster_globe.html`:

| File | Use |
|---|---|
| `sdr-atlas.svg` | Mark on a 32-unit grid: header (24 px) and SVG favicon |
| `sdr-atlas-16.svg` | 16 px favicon hinted by hand: grey dots are single pixels, receivers are 2×2 squares |
| `sdr-atlas-app-icon.svg` | 180 px app icon (full bleed): finer dots and a halo on each receiver |
| `png/` | Renders at 16, 24, 32 and 180 px |

Proposed taglines (to add to `assets/i18n.js` as `brand_sub` when the name is adopted): es "directorio de receptores del mundo", en "world directory of online receivers", fr "annuaire mondial des récepteurs en ligne", it "elenco mondiale dei ricevitori online", zh "全球在线接收机目录", ja "世界のオンライン受信機ディレクトリ".
