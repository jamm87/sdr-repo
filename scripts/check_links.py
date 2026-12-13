#!/usr/bin/env python3
"""Check the links in data/receivers.csv and save the result in data/link_status.csv.

Usage:  python3 scripts/check_links.py [--limit N]
Uses only the standard library. Never changes receivers.csv.

Statuses:
  ok          answers normally
  restricted  asks for credentials or denies access (401, 403, login or restricted access page)
  down        does not answer, or returns an error
  doubtful    cannot be decided (anti-bot challenge, invalid certificate, rate limit)

Links that do not answer are tried twice. If many links behind the same IP address fail
together (or many of the rest do), the problem is that server or the network of the
checker: those links keep their previous result, with its date.
"""
import argparse
import concurrent.futures as cf
import csv
import datetime
import html
import http.client
import pathlib
import re
import socket
import ssl
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter, defaultdict

ROOT = pathlib.Path(__file__).resolve().parent.parent
SOURCE = ROOT / "data" / "receivers.csv"
STATUS = ROOT / "data" / "link_status.csv"
FIELDS = ["url", "status", "code", "reason", "consecutive_failures", "down_since", "checked"]

USER_AGENT = "sdr-repo-link-checker/1.0"
TIMEOUT = 20                 # seconds per request
MAX_BYTES = 200_000         # enough to recognize the page
THREADS = 32                 # links checked at the same time
PER_IP = 8                   # of which, at most this many on the same IP address
RETRY_PAUSE = 60             # seconds before trying again the links that failed
GIVE_UP = 40                 # tries on one IP address after which, if most failed, the rest are skipped
SHARED = 20                  # links behind one IP address to judge it as a group
MASS_FAILURE = 0.25          # share of failed links that makes a group inconclusive

CLOSED_TITLE = re.compile(
    r"acceso restringido|restricted access|access (denied|restricted)|forbidden|"
    r"^\W*(log ?in|sign ?in|iniciar sesi[oó]n|anmeld\w*|connexion)\b|"
    r"\b(login|sign in) (required|page)\b|authorization required", re.I)
LOGIN_PATH = re.compile(r"/(log-?in|sign-?in|auth)(\.\w+)?/?$", re.I)
CHALLENGE = re.compile(r"just a moment|cf-chl|challenge-platform|checking your browser", re.I)
# Firewalls that block the checker (for example, by GitHub IP), not the public.
WAF_BLOCK = re.compile(
    r"attention required|sorry, you have been blocked|cf-error-details|cloudflare ray id|"
    r"ddos-guard|sucuri website firewall|request blocked|web application firewall", re.I)


def title_of(text):
    m = re.search(r"<title[^>]*>(.*?)</title>", text, re.I | re.S)
    return " ".join(html.unescape(m.group(1)).split())[:120] if m else ""


def classify(code, headers, text, requested_url, final_url):
    """Return (status, reason) from an HTTP response."""
    title = title_of(text)
    if code == 401:
        return "restricted", "asks for a user name and password (401)"
    if code in (403, 429, 503) and (
            headers.get("cf-mitigated") or CHALLENGE.search(title)):
        return "doubtful", "anti-bot challenge"
    if code in (403, 429, 503) and WAF_BLOCK.search(text):
        return "doubtful", "blocked by an anti-bot firewall"
    if code in (403, 451):
        return "restricted", f"access denied ({code}){': ' + title if title else ''}"
    if code == 429:
        return "doubtful", "rate limit (429)"
    if code >= 400:
        return "down", f"HTTP error {code}"
    if CLOSED_TITLE.search(title):
        return "restricted", f"closed access page: {title}"
    path = urllib.parse.urlsplit(final_url).path
    if LOGIN_PATH.search(path) and not LOGIN_PATH.search(urllib.parse.urlsplit(requested_url).path):
        return "restricted", "redirects to a login page"
    return "ok", ""


def check(url):
    """Return (status, code, reason)."""
    if not re.match(r"https?://", url, re.I):
        return "doubtful", "", "not an http(s) link"
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "text/html,*/*"})
    try:
        try:
            resp = urllib.request.urlopen(request, timeout=TIMEOUT)
        except urllib.error.HTTPError as e:
            resp = e
        with resp:
            code = resp.getcode()
            try:
                text = resp.read(MAX_BYTES).decode("utf-8", "replace")
            except (OSError, http.client.HTTPException):
                text = ""
            status, reason = classify(code, resp.headers, text, url, resp.geturl() or url)
        return status, str(code), reason
    except Exception as e:  # one odd link must not bring down the whole run
        cause = getattr(e, "reason", e)
        if isinstance(cause, ssl.SSLCertVerificationError):
            return "doubtful", "", "invalid certificate"
        return "down", "", f"no answer ({type(cause).__name__})"


def address(url):
    """IP address of the link, or its host name if it cannot be resolved."""
    host = ""
    try:
        host = urllib.parse.urlsplit(url).hostname or ""
        return socket.gethostbyname(host)
    except (OSError, ValueError):   # ValueError: malformed address or host name
        return host


def failed(result):
    """No answer or access denied: what a blocked or broken network also looks like."""
    status, code, _ = result
    return (status == "down" and not code) or code == "403"


def check_all(urls, ips):
    """Check the links, with at most PER_IP at a time on each address and each host in series.

    If most of the first GIVE_UP links on an address fail, the rest of its links are left out.
    """
    by_ip = defaultdict(lambda: defaultdict(list))
    for u in urls:
        by_ip[ips[u]][urllib.parse.urlsplit(u).netloc.lower()].append(u)
    lanes = []
    for hosts in by_ip.values():
        hosts = list(hosts.values())
        tally = Counter()   # shared by the lanes of this address
        lanes += [(sum(hosts[n::PER_IP], []), tally) for n in range(min(PER_IP, len(hosts)))]
    lanes.sort(key=lambda lane: -len(lane[0]))

    def run(lane):
        batch, tally = lane
        done = {}
        for u in batch:
            if tally["tries"] >= GIVE_UP and tally["failures"] > tally["tries"] / 2:
                break
            done[u] = check(u)
            tally["tries"] += 1
            tally["failures"] += failed(done[u])
        return done

    results = {}
    with cf.ThreadPoolExecutor(THREADS) as ex:
        for done in ex.map(run, lanes):
            results.update(done)
    return results


def inconclusive(results, ips):
    """Failed links whose whole group fails: {url}. Groups are each shared address and the rest."""
    size = Counter(ips[u] for u in results)
    groups = defaultdict(list)
    for u in results:
        groups[ips[u] if size[ips[u]] >= SHARED else "the other servers"].append(u)
    unknown = set()
    for name, group in groups.items():
        bad = [u for u in group if failed(results[u])]
        if len(group) >= SHARED and len(bad) > len(group) * MASS_FAILURE:
            print(f"Inconclusive: {len(bad)} of {len(group)} links fail on {name}")
            unknown.update(bad)
    return unknown


def read_status():
    if not STATUS.exists():
        return {}
    with STATUS.open(encoding="utf-8", newline="") as f:
        return {r["url"]: r for r in csv.DictReader(f)}


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--limit", type=int, help="check only the first N (does not save)")
    args = ap.parse_args()

    with SOURCE.open(encoding="utf-8-sig", newline="") as f:
        urls = list(dict.fromkeys(r["url"].strip() for r in csv.DictReader(f) if r["url"].strip()))
    if args.limit:
        urls = urls[:args.limit]

    with cf.ThreadPoolExecutor(THREADS) as ex:
        ips = dict(zip(urls, ex.map(address, urls)))
    # A skipped link counts as a failure until the second try; its group decides in the end.
    results = dict.fromkeys(urls, ("down", "", "not checked: its server is not answering"))
    results.update(check_all(urls, ips))
    again = [u for u in urls if failed(results[u])]
    if again:
        print(f"{len(again)} links failed: trying again in {RETRY_PAUSE} s")
        time.sleep(RETRY_PAUSE)
        results.update(check_all(again, ips))
    unknown = inconclusive(results, ips)

    counts = Counter(r[0] for u, r in results.items() if u not in unknown)
    print(f"{len(urls)} links, {len(unknown)} inconclusive: " + ", ".join(f"{k}={v}" for k, v in sorted(counts.items())))

    # If almost everything fails, the problem is the network of the checker, not the receivers.
    if len(urls) > 50 and counts["ok"] < (len(urls) - len(unknown)) * 0.3:
        raise SystemExit("Less than 30% answer correctly: nothing is saved (network problem?).")
    if args.limit:
        return

    previous = read_status()
    today = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    with STATUS.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, FIELDS, lineterminator="\n")
        w.writeheader()
        for u in urls:
            status, code, reason = results[u]
            before = previous.get(u, {})
            if u in unknown:
                if before:
                    w.writerow({k: before.get(k, "") for k in FIELDS})
                    continue
                status, reason = "doubtful", "server or network failure during the check"
            failures, since = 0, ""
            if status == "down":
                if before.get("status") == "down":
                    # Several runs on the same day count as a single failure.
                    failures = int(before.get("consecutive_failures") or 0) + (before.get("checked") != today)
                    since = before.get("down_since") or today
                else:
                    failures, since = 1, today
            w.writerow({"url": u, "status": status, "code": code, "reason": reason,
                        "consecutive_failures": failures, "down_since": since, "checked": today})


if __name__ == "__main__":
    main()
