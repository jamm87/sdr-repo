#!/usr/bin/env python3
"""Markdown report on the latest link check.

Summarizes data/link_status.csv: count by status, links hidden on the site,
changes since the previous check and doubtful links to review by hand.

Usage: python3 scripts/link_report.py [--previous previous_status.csv]
"""
import argparse
import csv
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from csv_to_json import STATUS, SOURCE, hidden_links  # noqa: E402

ORDER = ["ok", "doubtful", "down", "restricted"]


def read(path):
    if not path or not pathlib.Path(path).exists():
        return {}
    with open(path, encoding="utf-8", newline="") as f:
        return {r["url"]: r for r in csv.DictReader(f)}


def cell(text):
    return (text or "").replace("|", "\\|").replace("\n", " ")


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--previous", help="link_status.csv from the previous check")
    args = ap.parse_args()

    status = read(STATUS)
    previous = read(args.previous)
    with SOURCE.open(encoding="utf-8-sig", newline="") as f:
        names = {r["url"].strip(): (r["name"], r["country"]) for r in csv.DictReader(f)}
    hidden = hidden_links(status)

    def row(u, r):
        name, country = names.get(u, ("", ""))
        return f"| {cell(name)[:60]} | {cell(country)} | <{u}> | {cell(r.get('reason'))} |"

    counts = {k: sum(r["status"] == k for r in status.values()) for k in ORDER}
    date = max((r["checked"] for r in status.values()), default="—")
    print(f"{len(status)} links checked on {date}: "
          + ", ".join(f"{k} {v}" for k, v in counts.items()) + f". **{len(hidden)} hidden on the site.**\n")
    kept = sum(r["checked"] < date for r in status.values())
    if kept:
        print(f"{kept} links keep an earlier result: too many failed together on the same server or network.\n")

    changes = [(u, previous[u]["status"], r["status"]) for u, r in status.items()
               if u in previous and previous[u]["status"] != r["status"]]
    new = [u for u in status if previous and u not in previous]
    if previous:
        print(f"### Changes since the previous check ({len(changes)})\n")
        if changes:
            print("| Receiver | Before | Now | Link |\n|---|---|---|---|")
            for u, before, now in sorted(changes, key=lambda c: (ORDER.index(c[2]), c[0])):
                print(f"| {cell(names.get(u, ('',))[0])[:60]} | {before} | {now} | <{u}> |")
        else:
            print("None.")
        if new:
            print(f"\n{len(new)} links checked for the first time.")
        print()

    print(f"### Hidden on the site ({len(hidden)})\n")
    print("Closed access (hidden at once), or down for at least 14 days and 3 checks.\n")
    if hidden:
        print("| Receiver | Country | Link | Reason |\n|---|---|---|---|")
        for u in sorted(hidden):
            print(row(u, status[u]))
    print()

    for key, title, note in (
        ("doubtful", "Doubtful", "Not hidden: anti-bot pages, certificates or rate limits. Worth opening by hand."),
        ("down", "Down but still visible", "They will be hidden if they keep failing."),
    ):
        items = [u for u, r in status.items() if r["status"] == key and u not in hidden]
        print(f"<details><summary>{title} ({len(items)})</summary>\n\n{note}\n")
        if items:
            print("| Receiver | Country | Link | Reason |\n|---|---|---|---|")
            for u in sorted(items):
                print(row(u, status[u]))
        print("\n</details>\n")


if __name__ == "__main__":
    main()
