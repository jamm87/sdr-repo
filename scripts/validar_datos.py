#!/usr/bin/env python3
"""Revisa data/receptores.csv y lista las incidencias por número de línea.

Errores (salida 1): datos que rompen el sitio o el formato pactado en CLAUDE.md.
Avisos: cosas que hay que mirar a mano (duplicados, país vacío, texto roto…).
No modifica nada.

Uso: python3 scripts/validar_datos.py [--markdown]
"""
import argparse
import csv
import pathlib
import re
import sys
import urllib.parse
from collections import defaultdict

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / "data" / "receptores.csv"

COLUMNAS = ["nombre", "enlace", "pais", "localidad", "tipo", "bandas", "frecuencias",
            "locator", "lat", "lon", "en_websdr_org", "fuente"]
TIPOS = {"WebSDR", "KiwiSDR", "OpenWebRX"}
BANDAS = {"VLF", "LF", "MF", "HF", "VHF", "UHF", "SHF"}
PUERTO_POR_DEFECTO = {"http": 80, "https": 443}
# Restos típicos de UTF-8 leído como Latin-1 / cp1252 («Ã±», «â€œ», «ðŸ»).
MOJIBAKE = re.compile(r"Ã[\x80-\xbfŒ-™]|Â[\x80-\xbf]|â[\x80-\x9f€]|ðŸ|ğŸ")
CELDA_LARGA = 10_000


def servidor(url):
    """Clave para detectar el mismo receptor con enlaces escritos de otra forma."""
    p = urllib.parse.urlsplit(url.strip())
    puerto = p.port if p.port and p.port != PUERTO_POR_DEFECTO.get(p.scheme.lower()) else None
    host = (p.hostname or "") + (f":{puerto}" if puerto else "")
    return host, p.path.rstrip("/") or "/"


def revisar():
    errores, avisos = [], []
    with ORIGEN.open(encoding="utf-8-sig", newline="") as f:
        lector = csv.reader(f)
        cabecera = next(lector)
        if cabecera != COLUMNAS:
            errores.append((1, f"unexpected header: {cabecera}"))
            return errores, avisos
        filas = [(lector.line_num, fila) for fila in lector]

    vistos = defaultdict(list)
    for linea, fila in filas:
        if len(fila) != len(COLUMNAS):
            errores.append((linea, f"{len(fila)} columns instead of {len(COLUMNAS)}"))
            continue
        r = dict(zip(COLUMNAS, fila))
        enlace = r["enlace"].strip()
        if not re.match(r"https?://[^/\s]+", enlace, re.I):
            errores.append((linea, f"invalid link (http/https only): {enlace!r}"))
        else:
            vistos[servidor(enlace)].append(linea)
        if r["tipo"] not in TIPOS:
            errores.append((linea, f"unknown type: {r['tipo']!r}"))
        malas = [b for b in (x.strip() for x in r["bandas"].split(",")) if b and b not in BANDAS]
        if malas:
            errores.append((linea, f"unknown bands: {', '.join(malas)}"))
        if r["en_websdr_org"] not in ("Sí", "No"):
            errores.append((linea, f"en_websdr_org must be Sí or No: {r['en_websdr_org']!r}"))

        lat, lon = r["lat"].strip(), r["lon"].strip()
        if bool(lat) != bool(lon):
            errores.append((linea, "lat and lon: one has a value and the other does not"))
        elif lat:
            try:
                la, lo = float(lat), float(lon)
            except ValueError:
                errores.append((linea, f"non-numeric coordinates: {lat}, {lon}"))
            else:
                if not (-90 <= la <= 90 and -180 <= lo <= 180):
                    errores.append((linea, f"coordinates out of range: {lat}, {lon}"))
                elif la == 0 and lo == 0:
                    errores.append((linea, "0,0 coordinates (leave them empty)"))

        roto = [c for c in COLUMNAS if MOJIBAKE.search(r[c])]
        if roto:
            avisos.append((linea, f"badly encoded text in {', '.join(roto)}"))
        if not r["pais"].strip():
            avisos.append((linea, "empty country"))
        if r["locator"].strip().upper() == "JJ00":
            avisos.append((linea, "locator JJ00 (default value, not a location)"))
        if not r["bandas"].strip() and not r["frecuencias"].strip():
            avisos.append((linea, "no bands or frequencies"))
        largas = [c for c in COLUMNAS if len(r[c]) > CELDA_LARGA]
        if largas:
            avisos.append((linea, f"cell longer than {CELDA_LARGA} characters in {', '.join(largas)}"))

    for (host, ruta), lineas in vistos.items():
        if len(lineas) > 1:
            otras = ", ".join(map(str, lineas[1:]))
            avisos.append((lineas[0], f"same server as line(s) {otras} ({host}{ruta})"))

    return sorted(errores), sorted(avisos), len(filas)


def agrupar(incidencias):
    """{"empty country": [9, 10, …]} para que el informe no tenga cien líneas iguales."""
    grupos = defaultdict(list)
    for linea, texto in incidencias:
        clave = texto if not texto.startswith("same server") else None
        grupos[clave or f"{texto}"].append(linea)
    return grupos


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--markdown", action="store_true", help="salida en Markdown para el informe")
    args = ap.parse_args()
    errores, avisos, total = revisar()

    if args.markdown:
        print(f"{total} receivers in `data/receptores.csv`: "
              f"**{len(errores)} errors**, {len(avisos)} warnings.\n")
        for titulo, lista in (("Errors", errores), ("Warnings", avisos)):
            if not lista:
                continue
            print(f"<details{' open' if titulo == 'Errors' else ''}><summary>{titulo} ({len(lista)})</summary>\n")
            print("| Lines | Issue |\n|---|---|")
            for texto, lineas in sorted(agrupar(lista).items(), key=lambda kv: kv[1][0]):
                ls = ", ".join(map(str, lineas[:40])) + (f" … (+{len(lineas) - 40})" if len(lineas) > 40 else "")
                texto = texto.replace("|", "\\|")
                print(f"| {ls} | {texto} |")
            print("\n</details>\n")
    else:
        for linea, texto in errores:
            print(f"ERROR line {linea}: {texto}")
        for linea, texto in avisos:
            print(f"warning line {linea}: {texto}")
        print(f"{total} receivers: {len(errores)} errors, {len(avisos)} warnings")
    sys.exit(1 if errores else 0)


if __name__ == "__main__":
    main()
