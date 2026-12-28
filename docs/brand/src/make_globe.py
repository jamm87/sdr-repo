"""Final direction: the dot globe for "SDR Atlas".

A sphere of evenly spread dots (Fibonacci lattice, orthographic projection, smaller dots toward the edge) inside a white ring;
a few dots are lit in "Cascada" colors: receivers. Three drawings:
- globe/sdr-atlas.svg: 32-unit mark for the header and the SVG favicon.
- globe/sdr-atlas-16.svg: a 16 px version hinted by hand to the pixel grid.
- globe/sdr-atlas-app-icon.svg: 180 px app icon, finer dots and a halo on each receiver.
"""
import math
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "globe"
BG, WHITE, DOT = "#070a12", "#ffffff", "#6b7bb0"
YELLOW, CYAN, ORANGE, MINT = "#ffe34a", "#19c6ff", "#ff8a1f", "#7dffd2"

LAT0, LON0 = math.radians(28), math.radians(-25)   # the view: the Atlantic, tilted to show the north
# Receivers (lat, lon, color): Europe, eastern North America, South America, southern Africa.
LIT = [(50, 10, YELLOW), (40, -75, CYAN), (-20, -48, ORANGE), (-28, 25, MINT)]


def project(lat, lon):
    """Orthographic projection: returns x, y (unit sphere, y down) and z (towards the viewer)."""
    la, lo = math.radians(lat), math.radians(lon)
    x = math.cos(la) * math.sin(lo - LON0)
    y = math.cos(LAT0) * math.sin(la) - math.sin(LAT0) * math.cos(la) * math.cos(lo - LON0)
    z = math.sin(LAT0) * math.sin(la) + math.cos(LAT0) * math.cos(la) * math.cos(lo - LON0)
    return x, -y, z


def fibonacci(n):
    """n points spread evenly over the sphere (Fibonacci lattice), as (lat, lon) in degrees."""
    golden = math.pi * (3 - math.sqrt(5))
    for i in range(n):
        y = 1 - 2 * (i + .5) / n
        yield math.degrees(math.asin(y)), math.degrees((i * golden) % (2 * math.pi)) - 180


def sphere(cx, cy, R, n, r_dot, r_lit, halo):
    pts = []
    for lat, lon in fibonacci(n):
        x, y, z = project(lat, lon)
        if z >= .2:
            pts.append((lat, lon, cx + R * x, cy + R * y, z))
    lit = {}
    for la, lo, c in LIT:  # each receiver takes the nearest visible point
        x0, y0, _ = project(la, lo)
        k = min(range(len(pts)), key=lambda i: (pts[i][2] - cx - R * x0) ** 2 + (pts[i][3] - cy - R * y0) ** 2)
        lit[k] = c
    dots = "".join(f'<circle cx="{p[2]:.2f}" cy="{p[3]:.2f}" r="{r_dot * (.45 + .55 * p[4]):.2f}"/>'
                   for i, p in enumerate(pts) if i not in lit)
    out = [f'<g fill="{DOT}">{dots}</g>']
    for i, c in lit.items():
        px, py = pts[i][2], pts[i][3]
        if halo:
            out.append(f'<circle cx="{px:.2f}" cy="{py:.2f}" r="{r_lit * 2:.2f}" fill="none" stroke="{c}" '
                       f'stroke-opacity=".45" stroke-width="{r_lit * .35:.2f}"/>')
        out.append(f'<circle cx="{px:.2f}" cy="{py:.2f}" r="{r_lit:.2f}" fill="{c}"/>')
    return "".join(out)


def mark():
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">'
            f'<rect width="32" height="32" rx="7" fill="{BG}"/>'
            f'<circle cx="16" cy="16" r="12.6" fill="none" stroke="{WHITE}" stroke-width="1.8"/>'
            f'{sphere(16, 16, 10.2, 150, .95, 1.9, False)}</svg>')


def favicon16():
    """Pixel-hinted: grey dots are single pixels, receivers are 2x2 pixel squares."""
    grey = [(x, y) for y in (4, 6, 9, 11) for x in (4, 6, 9, 11)]
    lit = {(9, 4): YELLOW, (4, 6): CYAN, (6, 10): ORANGE, (10, 9): MINT}
    taken = set()
    for (x, y) in lit:
        taken |= {(x + i, y + j) for i in (0, 1) for j in (0, 1)}
    px = "".join(f'<rect x="{x}" y="{y}" width="1" height="1"/>' for x, y in grey if (x, y) not in taken)
    lt = "".join(f'<rect x="{x}" y="{y}" width="2" height="2" fill="{c}"/>' for (x, y), c in lit.items())
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">'
            f'<rect width="16" height="16" rx="3.5" fill="{BG}" shape-rendering="auto"/>'
            f'<circle cx="8" cy="8" r="6.5" fill="none" stroke="{WHITE}" stroke-width="1" shape-rendering="auto"/>'
            f'<g fill="{DOT}">{px}</g>{lt}</svg>')


def app_icon():
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">'
            f'<rect width="180" height="180" fill="{BG}"/>'
            f'<circle cx="90" cy="90" r="62" fill="none" stroke="{WHITE}" stroke-width="7"/>'
            f'{sphere(90, 90, 51, 420, 2.9, 5.6, True)}</svg>')


for name, body in [("sdr-atlas.svg", mark()), ("sdr-atlas-16.svg", favicon16()), ("sdr-atlas-app-icon.svg", app_icon())]:
    (OUT / name).write_text(body + "\n", encoding="utf-8")
print("ok")
