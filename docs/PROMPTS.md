# Prompts for Claude Code

The prompts the project started from, kept for reference. The first two are done; the last two are optional ideas. File names are those of the time; the changelog lists the current ones.

## 1. Set up the repository and publish it

```
Read CLAUDE.md and README.md. This repo is a static directory of SDR receivers with a map, for GitHub Pages.
1. Run scripts/csv_a_json.py and tell me the count.
2. Start a local server (python3 -m http.server 8000) and check that index.html loads the JSON with no console errors.
3. Initialize git on the main branch, create a sensible .gitignore and make the first commit.
4. Create the GitHub repository with gh (public, name: sdr-enlaces), push it and enable Pages with "GitHub Actions" as the source.
5. Wait for the workflow to finish and give me the published URL.
Do not change any CSV data in this step.
```

## 2. Review the data issues

```
Read docs/REVISION_DATOS.md. For each issue, show me the current CSV row and your proposed correction, clearly separating what comes from the source and what is your proposal.
Do not apply anything yet: wait until I tell you which ones to approve. Corrections must be surgical (only the affected cell).
```

## 3. (Optional) Update script

```
Create scripts/update_rxtx.py, which downloads https://rx-tx.info/map-sdr-points (all the markers: .geolocation-location elements with data-lat, data-lng, link and text) and the pages of https://rx-tx.info/table-sdr-points?page=N (columns Title/link, Band, Country, City, QTH, Type), joins them by link and generates a CSV with the same columns as data/receptores.csv.
- Do not overwrite data/receptores.csv: write data/rxtx_new.csv and a report of additions, removals and changes against the current one.
- Respect the site: one request per second and an identifiable User-Agent.
- Keep the rows whose source is "websdr.org".
Test it and show me the report before touching anything else.
```

## 4. (Optional) Map improvements

```
Propose 3–5 improvements for the map (for example: day/night layer, filter by frequency range, export the selection to CSV, "near me" button) with their approximate cost. Do not implement any until I choose.
```
