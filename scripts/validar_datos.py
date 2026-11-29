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
            errores.append((1, f"cabecera distinta de la esperada: {cabecera}"))
            return errores, avisos
        filas = [(lector.line_num, fila) for fila in lector]

    vistos = defaultdict(list)
    for linea, fila in filas:
        if len(fila) != len(COLUMNAS):
            errores.append((linea, f"{len(fila)} columnas en vez de {len(COLUMNAS)}"))
            continue
        r = dict(zip(COLUMNAS, fila))
        enlace = r["enlace"].strip()
        if not re.match(r"https?://[^/\s]+", enlace, re.I):
            errores.append((linea, f"enlace no válido (solo http/https): {enlace!r}"))
        else:
            vistos[servidor(enlace)].append(linea)
        if r["tipo"] not in TIPOS:
            errores.append((linea, f"tipo desconocido: {r['tipo']!r}"))
        malas = [b for b in (x.strip() for x in r["bandas"].split(",")) if b and b not in BANDAS]
        if malas:
            errores.append((linea, f"bandas desconocidas: {', '.join(malas)}"))
        if r["en_websdr_org"] not in ("Sí", "No"):
            errores.append((linea, f"en_websdr_org debe ser Sí o No: {r['en_websdr_org']!r}"))

        lat, lon = r["lat"].strip(), r["lon"].strip()
        if bool(lat) != bool(lon):
            errores.append((linea, "lat y lon: una tiene valor y la otra no"))
        elif lat:
            try:
                la, lo = float(lat), float(lon)
            except ValueError:
                errores.append((linea, f"coordenadas no numéricas: {lat}, {lon}"))
            else:
                if not (-90 <= la <= 90 and -180 <= lo <= 180):
                    errores.append((linea, f"coordenadas fuera de rango: {lat}, {lon}"))
                elif la == 0 and lo == 0:
                    errores.append((linea, "coordenadas 0,0 (dejarlas vacías)"))

        roto = [c for c in COLUMNAS if MOJIBAKE.search(r[c])]
        if roto:
            avisos.append((linea, f"texto con codificación rota en {', '.join(roto)}"))
        if not r["pais"].strip():
            avisos.append((linea, "país vacío"))
        if r["locator"].strip().upper() == "JJ00":
            avisos.append((linea, "locator JJ00 (valor por defecto, no es una ubicación)"))
        if not r["bandas"].strip() and not r["frecuencias"].strip():
            avisos.append((linea, "sin bandas ni frecuencias"))
        largas = [c for c in COLUMNAS if len(r[c]) > CELDA_LARGA]
        if largas:
            avisos.append((linea, f"celda de más de {CELDA_LARGA} caracteres en {', '.join(largas)}"))

    for (host, ruta), lineas in vistos.items():
        if len(lineas) > 1:
            otras = ", ".join(map(str, lineas[1:]))
            avisos.append((lineas[0], f"mismo servidor que la(s) línea(s) {otras} ({host}{ruta})"))

    return sorted(errores), sorted(avisos), len(filas)


def agrupar(incidencias):
    """{"país vacío": [9, 10, …]} para que el informe no tenga cien líneas iguales."""
    grupos = defaultdict(list)
    for linea, texto in incidencias:
        clave = texto if not texto.startswith("mismo servidor") else None
        grupos[clave or f"{texto}"].append(linea)
    return grupos


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--markdown", action="store_true", help="salida en Markdown para el informe")
    args = ap.parse_args()
    errores, avisos, total = revisar()

    if args.markdown:
        print(f"{total} receptores en `data/receptores.csv`: "
              f"**{len(errores)} errores**, {len(avisos)} avisos.\n")
        for titulo, lista in (("Errores", errores), ("Avisos", avisos)):
            if not lista:
                continue
            print(f"<details{' open' if titulo == 'Errores' else ''}><summary>{titulo} ({len(lista)})</summary>\n")
            print("| Líneas | Incidencia |\n|---|---|")
            for texto, lineas in sorted(agrupar(lista).items(), key=lambda kv: kv[1][0]):
                ls = ", ".join(map(str, lineas[:40])) + (f" … (+{len(lineas) - 40})" if len(lineas) > 40 else "")
                texto = texto.replace("|", "\\|")
                print(f"| {ls} | {texto} |")
            print("\n</details>\n")
    else:
        for linea, texto in errores:
            print(f"ERROR línea {linea}: {texto}")
        for linea, texto in avisos:
            print(f"aviso línea {linea}: {texto}")
        print(f"{total} receptores: {len(errores)} errores, {len(avisos)} avisos")
    sys.exit(1 if errores else 0)


if __name__ == "__main__":
    main()
