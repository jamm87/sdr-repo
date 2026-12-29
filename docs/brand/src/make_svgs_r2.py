"""Round 2: six flatter logo directions for "SDR Atlas" (or "SDR Repo").

Each direction has a 32-unit mark (favicon and header) and a 180 px app icon.
Mostly white shapes with one or two "Cascada" colors, on the site background.
"""
import math
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "r2"
BG, PANEL, WHITE = "#070a12", "#111624", "#ffffff"
NAVY, BLUE, CYAN, MINT, YELLOW, ORANGE, RED = "#0b1f7a", "#1f4bff", "#19c6ff", "#7dffd2", "#ffe34a", "#ff8a1f", "#e8382c"


# 1. Peak A: the letter A of "Atlas" is a signal peak over the noise floor, with waterfall rows below.
def peak_a(d):
    rows = ""
    for i, (base, hot) in enumerate([(CYAN, YELLOW), (BLUE, CYAN), (BLUE, BLUE)]):
        y = 22 + i * 2.6
        rows += (f'<rect x="5" y="{y}" width="22" height="1.7" rx=".85" fill="{base}"/>'
                 f'<rect x="13.6" y="{y}" width="4.8" height="1.7" rx=".85" fill="{hot}"/>')
    return (rows +
            f'<path d="M4,18.8 L7.5,18.2 10.5,18.9 13.1,18.4 16,5.2 18.9,18.4 21.5,18.9 24.5,18.2 28,18.8" fill="none" '
            f'stroke="{WHITE}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="M14.3,13 H17.7" stroke="{YELLOW}" stroke-width="1.8" stroke-linecap="round"/>')


# 2. Index grid: a catalogue of receivers, one tile each; the bright tiles are signals.
def grid(d):
    colors = [BLUE, CYAN, BLUE, CYAN, YELLOW, MINT, BLUE, ORANGE, CYAN]
    out = ""
    for i, c in enumerate(colors):
        x, y = 3.5 + (i % 3) * 9, 3.5 + (i // 3) * 9
        out += f'<rect x="{x}" y="{y}" width="7" height="7" rx="1.8" fill="{c}"/>'
        if d and c == YELLOW:  # a tiny peak in the centre tile at large sizes
            out += (f'<path d="M{x + .8},{y + 5} L{x + 2.6},{y + 4.6} {x + 3.5},{y + 1.4} {x + 4.4},{y + 4.6} {x + 6.2},{y + 5}" '
                    f'fill="none" stroke="{BG}" stroke-width=".6" stroke-linejoin="round"/>')
    return out


# 3. Open atlas: a book; one page is a waterfall, the other a spectrum peak.
def book(d):
    return (f'<path d="M16,9.5 C12.5,7.6 8.5,7.4 4,8.4 V25 C8.5,24 12.5,24.2 16,26.2 C19.5,24.2 23.5,24 28,25 V8.4 '
            f'C23.5,7.4 19.5,7.6 16,9.5 Z" fill="{PANEL}" stroke="{WHITE}" stroke-width="1.7" stroke-linejoin="round"/>'
            f'<path d="M16,9.5 V26" stroke="{WHITE}" stroke-width="1.4"/>'
            f'<g stroke-width="1.7" stroke-linecap="round"><path d="M7,13 H13" stroke="{CYAN}"/>'
            f'<path d="M7,16.4 H13" stroke="{MINT}"/><path d="M7,19.8 H13" stroke="{BLUE}"/></g>'
            f'<path d="M18.4,20 L20.4,19.5 22,11.4 23.6,19.5 25.6,20" fill="none" stroke="{YELLOW}" stroke-width="1.7" '
            f'stroke-linecap="round" stroke-linejoin="round"/>')


# 4. Pins: many receivers on the map, of different kinds (yellow, cyan and orange like the site's markers).
def pin_path(cx, top, r):
    cy = top + r
    tip = cy + r * 1.75
    return (f'M{cx},{tip:.2f} C{cx},{tip:.2f} {cx - r:.2f},{cy + r * .9:.2f} {cx - r:.2f},{cy:.2f} '
            f'A{r},{r} 0 0 1 {cx + r:.2f},{cy:.2f} C{cx + r:.2f},{cy + r * .9:.2f} {cx},{tip:.2f} {cx},{tip:.2f} Z')


def pins(d):
    out = ""
    for cx, top, r, c in [(7.6, 9.4, 4.4, CYAN), (24.4, 9.4, 4.4, ORANGE), (16, 3.4, 6, YELLOW)]:
        out += (f'<path d="{pin_path(cx, top, r)}" fill="{c}" stroke="{BG}" stroke-width="1.6" stroke-linejoin="round"/>'
                f'<circle cx="{cx}" cy="{top + r}" r="{r * .38:.2f}" fill="{BG}"/>')
    return out


# 5. Linked receivers: a chain link (a collection of links) sending a signal.
def link(d):
    return (f'<g fill="none" stroke-width="2.4" stroke-linecap="round">'
            f'<rect x="3.2" y="12.2" width="15" height="8.4" rx="4.2" transform="rotate(-45 10.7 16.4)" stroke="{WHITE}"/>'
            f'<rect x="12.6" y="12.2" width="15" height="8.4" rx="4.2" transform="rotate(-45 20.1 16.4)" stroke="{CYAN}"/>'
            f'</g>')


# 6. Dot globe: a globe of dots, a few of them lit as receivers.
def dots(d):
    out = ""
    lit = {(0, -2): YELLOW, (-2, 1): CYAN, (2, 1): ORANGE, (1, -1): MINT, (-1, 3): CYAN}
    step = 3.4
    for i in range(-4, 5):
        for j in range(-4, 5):
            x, y = 16 + i * step, 16 + j * step
            if math.hypot(x - 16, y - 16) > 10.6:
                continue
            c = lit.get((i, j))
            out += (f'<circle cx="{x:.2f}" cy="{y:.2f}" r="1.6" fill="{c}"/>' if c else
                    f'<circle cx="{x:.2f}" cy="{y:.2f}" r=".85" fill="#5a6a9a"/>')
    return f'<circle cx="16" cy="16" r="13" fill="none" stroke="{WHITE}" stroke-width="1.6"/>' + out


OPTIONS = {"peak-a": peak_a, "index-grid": grid, "open-atlas": book, "pins": pins, "link": link, "dot-globe": dots}

for key, draw in OPTIONS.items():
    (OUT / f"{key}.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="{BG}"/>'
        f'{draw(False)}</svg>\n', encoding="utf-8")
    (OUT / f"{key}-app-icon.svg").write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><rect width="180" height="180" fill="{BG}"/>'
        f'<g transform="translate(26,26) scale(4)">{draw(True)}</g></svg>\n', encoding="utf-8")
print("ok")
