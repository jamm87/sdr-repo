# Data review: known issues

Review of 29 November 2026 of `data/receptores.csv` (2,421 receivers at the start). Numbers are **CSV lines** (the header is line 1).

`python3 scripts/validar_datos.py` produces this list again at any time, and the **Check links** action publishes it in the *Link status report* issue.

## Fixed

- **Badly encoded text (mojibake)** in the names on lines 20, 33, 201, 354, 1325 and 1577. The original text was recovered by undoing the double encoding, with nothing rewritten by hand: `Villa Cañás`, `Itajaí`, `“Troyka”`, `Lignières`, and on line 354 the 🇫🇮 flag and the `•`.
- **Country on line 1195**: it was `New Zealand / Waitangi`, but the locator `JN47DA`, the coordinates (47.02, 8.30) and the IP (Swisscom) point to Switzerland. Now `Switzerland`, with an empty location because it is not known.
- **Locator `JJ00`** (default value, 0°/0°) emptied on lines 2–8 and 748.
- **Empty countries** filled in from the name or place: Balashiha → Russian Federation, Tauranga → New Zealand, Graz → Austria, Belp → Switzerland, Guánica → Puerto Rico, Kirk Michael → Isle of Man, Skopje / Usje → North Macedonia.
- **32 duplicates removed** (same host and path; only `http`/`https`, `:80` or a `#fragment` differed). Each group kept the row with the best link status, then the one with more bands and frequencies, then the `https` one. 2,389 receivers remain.

Line numbers in this list and the next are those from before the removal.

## Awaiting a decision

- **Line 748**: `Ghana / Takoradi` with a `freeboxos.fr` domain (a French provider). The country is left in doubt.
- **Lines 2–3**: no country, no location and no hint in the name.
- **Possible duplicates not removed** because the link is not identical: `10–11` and `1619–1620` (KiwiSDR proxy with and without `:8073`), and with a different host but the same name and coordinates `566–567` (DL0HGN), `798` with `797`, `1621–1622` and `1623–1624`.
- Not duplicates: 506–508 and 665 (DL0HT, different paths), 671 (OpenWebRX on port 9999) and 1757–1758 (`/receiverbook/` is another page).

### Missing data

- 49 receivers without bands or frequencies (most of them OpenWebRX). They cannot be filled in without querying each receiver.
- 8 receivers had `0,0` coordinates in the source; they were left empty.
- Frequency cells of more than 10,000 characters on 179 (more than 46,000), 519, 1011 and 1012: huge lists from the source.

## Looks like an error but is not

- Negative frequencies (63 rows, for example `-17.400–47.400 MHz`): profiles that start at 0 MHz; the source computes center ± half the bandwidth.
- KiwiSDR above 30 MHz: Web-888 / RX-888 / FlyDog, or converters.
- Receivers in the US and Russia far from the center of the country: Hawaii, Alaska, Siberia.
- The three EA3SPAIN stations (Esparreguera, Hostalets de Pierola, Collbató) share coordinates: probably copied; there is no way to know which is right without asking the club.
