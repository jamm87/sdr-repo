"""Writes the hand-drawn logo SVGs for the three naming options.

Each option has a 32-unit mark (favicon and header) and a 180 px app icon.
Palette "Cascada": the colors of an SDR waterfall, on the site background.
"""
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent
BG = "#070a12"
PANEL = "#111624"
CASCADA = ["#0b1f7a", "#1f4bff", "#19c6ff", "#7dffd2", "#ffe34a", "#ff8a1f", "#e8382c"]


def gradient(gid, colors, x1=0, y1=0, x2=1, y2=0):
    n = len(colors) - 1
    stops = "".join(f'<stop offset="{i / n:.3f}" stop-color="{c}"/>' for i, c in enumerate(colors))
    return f'<linearGradient id="{gid}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{stops}</linearGradient>'


# --- Option A: Dialmundi. A tuning dial: the scale is the waterfall, the needle sits on the strongest signal.
def dial(p, detail):
    g = gradient(f"{p}scale", CASCADA[1:])
    extra = ""
    if detail:  # meridians of the world inside the dial, only where there is room
        extra = (f'<g fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width=".5">'
                 f'<circle cx="16" cy="17" r="7.2"/><ellipse cx="16" cy="17" rx="3.4" ry="7.2"/>'
                 f'<path d="M8.8,17 H23.2 M9.9,13.2 H22.1 M9.9,20.8 H22.1"/></g>'
                 f'<g stroke="#ededed" stroke-width=".6" stroke-linecap="round">'
                 + "".join(f'<path d="M{16 + 13.2 * c:.2f},{17 + 13.2 * s:.2f} L{16 + 14.4 * c:.2f},{17 + 14.4 * s:.2f}"/>'
                           for c, s in ticks()) + '</g>')
    return (f"<defs>{g}</defs>{extra}"
            f'<path d="M8.58,24.42 A10.5,10.5 0 1 1 23.42,24.42" fill="none" stroke="url(#{p}scale)" '
            f'stroke-width="4" stroke-linecap="round"/>'
            f'<path d="M16,17 L20.6,9.3" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>'
            f'<circle cx="16" cy="17" r="2.5" fill="#ffffff"/>')


def ticks():
    import math
    for k in range(10):
        a = math.radians(135 + k * 30)
        yield math.cos(a), math.sin(a)


# --- Option B: SDR Atlas. A globe whose parallels are the wavy threads; the equator carries a signal peak.
def globe(p, detail):
    g = gradient(f"{p}thr", CASCADA, 0, 0, 1, .35)
    clip = f'<clipPath id="{p}disc"><circle cx="16" cy="16" r="10.6"/></clipPath>'
    meridian = ('<ellipse cx="16" cy="16" rx="4.6" ry="10.6" fill="none" stroke="#ffffff" stroke-opacity=".22" stroke-width=".6"/>'
                if detail else "")
    return (f"<defs>{g}{clip}</defs>"
            f'<circle cx="16" cy="16" r="11.4" fill="{PANEL}"/>'
            f'<g clip-path="url(#{p}disc)">{meridian}'
            f'<g fill="none" stroke="url(#{p}thr)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">'
            f'<path d="M3,10.2 C8,8.4 12,11.6 17,10 S25,8.6 29,10.4"/>'
            f'<path d="M3,22.4 C8,20.8 12,23.8 17,22.2 S25,21 29,22.8"/></g>'
            f'<path d="M3,16.6 L8,16 10,16.8 12.5,15.9 14.6,16.5 16.2,15.6 17.4,8.2 18.6,15.6 20.6,16.6 23,15.9 26,16.6 29,16.1" '
            f'fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></g>'
            f'<circle cx="16" cy="16" r="11.4" fill="none" stroke="#ededed" stroke-width="1.6"/>')


# --- Option C: QRG Map. A map pin (the receiver's place) holding a spectrum peak (its exact frequency, QRG).
def pin(p, detail):
    g = gradient(f"{p}edge", CASCADA[1:5], 0, 1, 0, 0)  # blue at the tip, yellow at the top, like a rising signal
    rows = ""
    if detail:  # a few waterfall rows under the trace
        rows = "".join(f'<rect x="9" y="{18.2 + i * 1.3:.1f}" width="14" height=".5" fill="{c}" opacity=".55"/>'
                       for i, c in enumerate(["#1f4bff", "#19c6ff", "#1f4bff"]))
    return (f"<defs>{g}<clipPath id='{p}head'><circle cx='16' cy='13.2' r='7.6'/></clipPath></defs>"
            f'<path d="M16,29.2 C16,29.2 6.8,20.6 6.8,13.2 A9.2,9.2 0 0 1 25.2,13.2 C25.2,20.6 16,29.2 16,29.2 Z" '
            f'fill="{PANEL}" stroke="url(#{p}edge)" stroke-width="2.4" stroke-linejoin="round"/>'
            f'<g clip-path="url(#{p}head)">{rows}'
            f'<path d="M7,16.4 L10,15.7 11.6,16.5 13.4,15.8 16,6.6 18.6,15.8 20.4,16.4 22,15.8 25,16.4" '
            f'fill="none" stroke="#ffe34a" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></g>')


OPTIONS = {"dialmundi": dial, "sdr-atlas": globe, "qrg-map": pin}


def threads(p):
    """Background for the app icon: the site's wavy threads, faint."""
    g = gradient(f"{p}bgthr", CASCADA, 0, 0, 1, .4)
    paths = "".join(
        f'<path d="M-10,{y} C40,{y - 18} 80,{y + 22} 120,{y + 2} S170,{y - 14} 190,{y - 4}"/>' for y in (150, 158, 166, 174))
    return f'<defs>{g}</defs><g fill="none" stroke="url(#{p}bgthr)" stroke-width="1.6" opacity=".55">{paths}</g>'


def write(name, body):
    (OUT / name).write_text(body + "\n", encoding="utf-8")


for key, draw in OPTIONS.items():
    write(f"{key}.svg",
          f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'
          f'<rect width="32" height="32" rx="7" fill="{BG}"/>{draw("m", False)}</svg>')
    write(f"{key}-app-icon.svg",
          f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">'
          f'<rect width="180" height="180" fill="{BG}"/>{threads("a")}'
          f'<g transform="translate(26,12) scale(4)">{draw("a", True)}</g></svg>')
print("ok")
