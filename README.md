<div align="center">

<img src="assets/logo.svg" width="88" alt="">

# Online SDR Receivers

**A world map and directory of public software-defined radio receivers you can tune from your browser.**

[![Live site](https://img.shields.io/badge/live-jamm87.github.io%2Fsdr--repo-2b57d6)](https://jamm87.github.io/sdr-repo/)
[![Publish](https://github.com/jamm87/sdr-repo/actions/workflows/pages.yml/badge.svg)](https://github.com/jamm87/sdr-repo/actions/workflows/pages.yml)
[![Check links](https://github.com/jamm87/sdr-repo/actions/workflows/check-links.yml/badge.svg)](https://github.com/jamm87/sdr-repo/actions/workflows/check-links.yml)
[![Validate data](https://github.com/jamm87/sdr-repo/actions/workflows/validate-data.yml/badge.svg)](https://github.com/jamm87/sdr-repo/actions/workflows/validate-data.yml)
[![License: PolyForm Noncommercial](https://img.shields.io/badge/license-PolyForm%20Noncommercial%201.0.0-e8735a)](LICENSE.md)

[**Open the map →**](https://jamm87.github.io/sdr-repo/)

<img src="docs/images/home.png" alt="Map of SDR receivers next to the filterable list, in dark mode" width="860">

</div>

## What it is

An SDR receiver is a radio connected to the internet that anyone can tune remotely. This project gathers more than 2,300 public [WebSDR](http://websdr.org/), [KiwiSDR](http://kiwisdr.com/) and [OpenWebRX](https://www.openwebrx.de/) receivers in some 80 countries, checks them twice a week and puts them on one map. Nothing to install and no account needed.

## Features

- **Map and list together**, with clustered markers and a details sheet for each receiver.
- **Filters** by country, type and band, with live counts. Bands can match all or any of your selection.
- **Shareable searches**: filters live in the URL, for example [`?country=Spain&band=HF`](https://jamm87.github.io/sdr-repo/?country=Spain&band=HF).
- **Starts in your country**, worked out from the browser time zone. It never asks for your location.
- **Links checked automatically**: closed receivers, and those that stay offline, are hidden until they come back.
- **Six languages**: English, Spanish, French, Italian, Chinese and Japanese.
- **Accessible**: full keyboard use, named controls and WCAG 2.2 AA as the target.
- **Light**: a static site with no build step, no cookies and no analytics.

<div align="center">
<img src="docs/images/details.png" alt="Receiver details: links, small map, status and frequencies" width="620">
<img src="docs/images/mobile.png" alt="Map and list on a phone" width="190">
</div>

## How it works

```mermaid
flowchart TD
    A["rx-tx.info + websdr.org"] --> C[("receivers.csv<br/>source of truth")]
    C --> V["Validate data<br/>on every change"]
    C --> K["Check links<br/>Mondays and Thursdays"]
    K --> I["Status report<br/>(GitHub issue)"]
    K --> S[("link_status.csv<br/>link status")]
    C --> J["csv_to_json.py"]
    S --> J
    J --> D[("receivers.json")]
    D --> P["GitHub Pages"]
```

Everything starts from one CSV file. On every push to `main`, GitHub Actions joins it with the latest link status, generates the JSON and publishes the site.

### When a receiver is hidden

```mermaid
flowchart TD
    A["Check the link"] --> B{"Does it answer?"}
    B -- "No answer or error" --> C["down"]
    B -- "Yes, normally" --> OK["ok: visible"]
    B -- "Login or access denied" --> R["restricted: hidden at once"]
    B -- "Anti-bot, certificate or rate limit" --> D["doubtful: visible"]
    C --> E{"3 failed days and<br/>14 days down?"}
    E -- No --> V["Still visible"]
    E -- Yes --> H["Hidden until it answers again"]
```

| Status | Meaning | Hidden on the site? |
|---|---|---|
| `ok` | Answers normally | No |
| `restricted` | 401, 403, login page or regional block | Yes, at once |
| `down` | No answer, or an error | After 3 failed checks on different days and at least 14 days down |
| `doubtful` | Anti-bot challenge, invalid certificate or rate limit | No |

Links that fail are tried twice. When many links on the same server fail together, the run proves nothing about them, so they keep their previous result.

Nothing is deleted from the CSV: a hidden receiver returns when it answers again. Checks run from GitHub's servers, so a regional block there may not affect you. Each run rewrites the [link status report](https://github.com/jamm87/sdr-repo/issues?q=is%3Aissue+label%3Alink-report).

## Run it locally

You need Python 3 and nothing else.

```bash
git clone https://github.com/jamm87/sdr-repo.git
cd sdr-repo
python3 scripts/csv_to_json.py      # builds data/receivers.json
python3 scripts/build_site.py       # builds the published site in _site/
python3 -m http.server 8000        # then open http://localhost:8000/_site/
```

| Command | What it does |
|---|---|
| `python3 scripts/validate_data.py` | Checks the CSV format and lists issues by line |
| `python3 scripts/check_links.py` | Checks every link (takes several minutes) |
| `python3 scripts/link_report.py` | Prints the link status report |
| `python3 scripts/build_timezones.py` | Rebuilds the time zone to country table (needs `tzdata`) |

## Project layout

```text
index.html               The page (template of every language page)
site.json                Base URL of the site and Search Console token
assets/                  Styles, app, translations and logo
data/receivers.csv      Receivers: the only data file edited by hand
data/link_status.csv  Link status, generated
data/receivers.json     What the site loads, generated
scripts/                 Python tools, standard library only
docs/                    Data review notes and images
.github/workflows/       Publish, check links, validate data
```

### Data columns

| Column | Content |
|---|---|
| `name` | Receiver title, as published by the source |
| `url` | Receiver URL |
| `country`, `place` | Declared country (in English) and place |
| `type` | `WebSDR`, `KiwiSDR` or `OpenWebRX` |
| `bands` | `VLF, LF, MF, HF, VHF, UHF, SHF`, comma-separated |
| `frequencies` | Ranges in MHz, separated by `; ` |
| `locator` | Maidenhead grid square |
| `lat`, `lon` | Decimal degrees, empty if unknown |
| `on_websdr_org` | Listed on websdr.org: `Yes` or `No` |
| `source` | Where the row comes from |

Known data issues are in [`docs/DATA_REVIEW.md`](docs/DATA_REVIEW.md).

## Contributing

Is a receiver missing, wrong or yours? [Open an issue](https://github.com/jamm87/sdr-repo/issues/new/choose) or read [CONTRIBUTING.md](CONTRIBUTING.md). The project history is in [CHANGELOG.md](CHANGELOG.md).

## License

**Free for noncommercial use.** The code, design and texts are under the [PolyForm Noncommercial License 1.0.0](LICENSE.md):

| You may | You may not |
|---|---|
| Use it, study it and run your own copy | Sell it or a modified version |
| Change it and share your changes, keeping the license and the copyright notice | Use it in a paid product or service, or for commercial advantage |
| Use it in schools, clubs, charities and public bodies | Sublicense it or remove the notice |

For commercial use, [open an issue](https://github.com/jamm87/sdr-repo/issues/new/choose) to ask for permission. The table is a summary: the license text is what counts. This is source-available software, not open source as the OSI defines it.

The license does not cover third-party material: receiver names, links and technical details come from the sources below and belong to their owners, and libraries, fonts and map data keep their own licenses.

## Credits

- Receiver data: [rx-tx.info](https://rx-tx.info/table-sdr-points) and [websdr.org](http://websdr.org/). Each receiver belongs to its operator; please use them considerately.
- Map: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.
- Libraries: [Leaflet](https://leafletjs.com/) and [Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster). Fonts: DM Sans and Geist.

Made by [@jamm87](https://github.com/jamm87).
