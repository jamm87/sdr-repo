#!/usr/bin/env python3
"""Convert data/receivers.csv into data/receivers.json (what the map reads).

Usage:  python3 scripts/csv_to_json.py
Uses only the Python standard library.
"""
import csv
import datetime
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "receivers.csv"
TARGET = ROOT / "data" / "receivers.json"
STATUS = ROOT / "data" / "link_status.csv"
MAX_FAILURES = 3   # checks in a row (on different days) without an answer
MIN_DAYS = 14      # and at least this many days down before hiding a link

COLUMNS = [
    "name", "url", "country", "place", "type", "bands",
    "frequencies", "locator", "lat", "lon", "on_websdr_org", "source",
]


def number(value):
    value = (value or "").strip()
    if not value:
        return None
    try:
        return round(float(value), 6)
    except ValueError:
        return None


def read_status():
    """Latest check of each link: {url: row of link_status.csv}."""
    if not STATUS.exists():
        return {}
    with STATUS.open(encoding="utf-8", newline="") as f:
        return {r["url"]: r for r in csv.DictReader(f)}


def hidden_links(status):
    """Links that are not published, according to the latest check."""
    limit = (datetime.date.today() - datetime.timedelta(days=MIN_DAYS)).isoformat()

    def down_for_long(r):
        since = r.get("down_since") or ""
        return (int(r.get("consecutive_failures") or 0) >= MAX_FAILURES
                and bool(since) and since <= limit)

    return {
        url for url, r in status.items()
        if r["status"] == "restricted"
        or (r["status"] == "down" and down_for_long(r))
    }


def main():
    with SOURCE.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        missing = [c for c in COLUMNS if c not in (reader.fieldnames or [])]
        if missing:
            sys.exit(f"Columns missing from the CSV: {missing}")
        rows = list(reader)

    status = read_status()
    excluded = hidden_links(status)
    output = []
    for i, r in enumerate(rows, start=1):
        url = r["url"].strip()
        if url in excluded:
            continue
        output.append({
            "id": i,
            "name": r["name"].strip(),
            "url": url,
            "country": r["country"].strip(),
            "place": r["place"].strip(),
            "type": r["type"].strip(),
            "bands": [b.strip() for b in r["bands"].split(",") if b.strip()],
            "frequencies": r["frequencies"].strip(),
            "locator": r["locator"].strip(),
            "lat": number(r["lat"]),
            "lon": number(r["lon"]),
            "websdr_org": r["on_websdr_org"].strip().lower() in ("yes", "true", "1"),
            "source": r["source"].strip(),
            # For the details sheet: result and date of the latest link check.
            "status": status.get(url, {}).get("status", ""),
            "checked": status.get(url, {}).get("checked", ""),
        })

    TARGET.write_text(
        json.dumps(output, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    located = sum(1 for r in output if r["lat"] is not None)
    print(f"{len(output)} receivers -> {TARGET.relative_to(ROOT)} ({located} with coordinates, "
          f"{len(rows) - len(output)} hidden by the link check)")


if __name__ == "__main__":
    main()
