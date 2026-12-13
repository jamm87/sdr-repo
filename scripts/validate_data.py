#!/usr/bin/env python3
"""Review data/receivers.csv and list the issues by line number.

Errors (exit 1): data that breaks the site or the format agreed in CLAUDE.md.
Warnings: things to look at by hand (duplicates, empty country, broken text…).
Changes nothing.

Usage: python3 scripts/validate_data.py [--markdown]
"""
import argparse
import csv
import pathlib
import re
import sys
import urllib.parse
from collections import defaultdict

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "receivers.csv"

COLUMNS = ["name", "url", "country", "place", "type", "bands", "frequencies",
            "locator", "lat", "lon", "on_websdr_org", "source"]
TYPES = {"WebSDR", "KiwiSDR", "OpenWebRX"}
BANDS = {"VLF", "LF", "MF", "HF", "VHF", "UHF", "SHF"}
DEFAULT_PORT = {"http": 80, "https": 443}
# Typical leftovers of UTF-8 read as Latin-1 / cp1252 («Ã±», «â€œ», «ðŸ»).
MOJIBAKE = re.compile(r"Ã[\x80-\xbfŒ-™]|Â[\x80-\xbf]|â[\x80-\x9f€]|ðŸ|ğŸ")
LONG_CELL = 10_000


def server_key(url):
    """Key to spot the same receiver behind links written in another way."""
    p = urllib.parse.urlsplit(url.strip())
    port = p.port if p.port and p.port != DEFAULT_PORT.get(p.scheme.lower()) else None
    host = (p.hostname or "") + (f":{port}" if port else "")
    return host, p.path.rstrip("/") or "/"


def review():
    errors, warnings = [], []
    with SOURCE.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f)
        header = next(reader)
        if header != COLUMNS:
            errors.append((1, f"unexpected header: {header}"))
            return errors, warnings
        rows = [(reader.line_num, row) for row in reader]

    seen = defaultdict(list)
    for line, row in rows:
        if len(row) != len(COLUMNS):
            errors.append((line, f"{len(row)} columns instead of {len(COLUMNS)}"))
            continue
        r = dict(zip(COLUMNS, row))
        url = r["url"].strip()
        if not re.match(r"https?://[^/\s]+", url, re.I):
            errors.append((line, f"invalid link (http/https only): {url!r}"))
        else:
            seen[server_key(url)].append(line)
        if r["type"] not in TYPES:
            errors.append((line, f"unknown type: {r['type']!r}"))
        bad = [b for b in (x.strip() for x in r["bands"].split(",")) if b and b not in BANDS]
        if bad:
            errors.append((line, f"unknown bands: {', '.join(bad)}"))
        if r["on_websdr_org"] not in ("Yes", "No"):
            errors.append((line, f"on_websdr_org must be Yes or No: {r['on_websdr_org']!r}"))

        lat, lon = r["lat"].strip(), r["lon"].strip()
        if bool(lat) != bool(lon):
            errors.append((line, "lat and lon: one has a value and the other does not"))
        elif lat:
            try:
                la, lo = float(lat), float(lon)
            except ValueError:
                errors.append((line, f"non-numeric coordinates: {lat}, {lon}"))
            else:
                if not (-90 <= la <= 90 and -180 <= lo <= 180):
                    errors.append((line, f"coordinates out of range: {lat}, {lon}"))
                elif la == 0 and lo == 0:
                    errors.append((line, "0,0 coordinates (leave them empty)"))

        broken = [c for c in COLUMNS if MOJIBAKE.search(r[c])]
        if broken:
            warnings.append((line, f"badly encoded text in {', '.join(broken)}"))
        if not r["country"].strip():
            warnings.append((line, "empty country"))
        if r["locator"].strip().upper() == "JJ00":
            warnings.append((line, "locator JJ00 (default value, not a location)"))
        if not r["bands"].strip() and not r["frequencies"].strip():
            warnings.append((line, "no bands or frequencies"))
        long_cells = [c for c in COLUMNS if len(r[c]) > LONG_CELL]
        if long_cells:
            warnings.append((line, f"cell longer than {LONG_CELL} characters in {', '.join(long_cells)}"))

    for (host, path), lines in seen.items():
        if len(lines) > 1:
            others = ", ".join(map(str, lines[1:]))
            warnings.append((lines[0], f"same server as line(s) {others} ({host}{path})"))

    return sorted(errors), sorted(warnings), len(rows)


def group(issues):
    """{"empty country": [9, 10, …]}, so the report does not have a hundred equal lines."""
    groups = defaultdict(list)
    for line, text in issues:
        key = text if not text.startswith("same server") else None
        groups[key or f"{text}"].append(line)
    return groups


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--markdown", action="store_true", help="Markdown output for the report")
    args = ap.parse_args()
    errors, warnings, total = review()

    if args.markdown:
        print(f"{total} receivers in `data/receivers.csv`: "
              f"**{len(errors)} errors**, {len(warnings)} warnings.\n")
        for title, items in (("Errors", errors), ("Warnings", warnings)):
            if not items:
                continue
            print(f"<details{' open' if title == 'Errors' else ''}><summary>{title} ({len(items)})</summary>\n")
            print("| Lines | Issue |\n|---|---|")
            for text, lines in sorted(group(items).items(), key=lambda kv: kv[1][0]):
                ls = ", ".join(map(str, lines[:40])) + (f" … (+{len(lines) - 40})" if len(lines) > 40 else "")
                text = text.replace("|", "\\|")
                print(f"| {ls} | {text} |")
            print("\n</details>\n")
    else:
        for line, text in errors:
            print(f"ERROR line {line}: {text}")
        for line, text in warnings:
            print(f"warning line {line}: {text}")
        print(f"{total} receivers: {len(errors)} errors, {len(warnings)} warnings")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
