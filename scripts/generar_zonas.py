#!/usr/bin/env python3
"""Genera assets/zonas.js: zona horaria del navegador -> país, para encuadrar el mapa.

El sitio deduce el país del visitante por su zona horaria (Europe/Madrid -> Spain),
sin pedir permisos ni consultar servicios externos. Solo hace falta regenerarlo si
cambian las zonas horarias o los nombres de país del CSV.

Necesita el paquete tzdata (pip install tzdata), que trae zone.tab e iso3166.tab.
Uso: python3 scripts/generar_zonas.py
"""
import json
import pathlib

import tzdata

RAIZ = pathlib.Path(__file__).resolve().parent.parent
DESTINO = RAIZ / "assets" / "zonas.js"
TABLAS = pathlib.Path(tzdata.__file__).parent / "zoneinfo"

# Nombres de iso3166.tab que en receptores.csv se escriben de otra forma.
NOMBRE_CSV = {
    "BA": "Bosnia and Herzegovina",
    "BQ": "Bonaire, Sint Eustatius and Saba",
    "GB": "United Kingdom",
    "KR": "Korea, Republic of",
    "RE": "Reunion",
    "RU": "Russian Federation",
    "VA": "Holy See",
    "US": "United States",
}
# Nombres antiguos que algunos navegadores siguen devolviendo.
ALIAS = {
    "Asia/Calcutta": "IN", "Asia/Katmandu": "NP", "Asia/Rangoon": "MM", "Asia/Saigon": "VN",
    "Europe/Kiev": "UA", "America/Buenos_Aires": "AR", "America/Godthab": "GL",
    "America/Indianapolis": "US", "America/Louisville": "US", "Atlantic/Faeroe": "FO",
    "Pacific/Truk": "FM", "Pacific/Ponape": "FM", "Pacific/Enderbury": "KI",
    "Australia/ACT": "AU", "Australia/NSW": "AU", "Europe/Belfast": "GB",
    "US/Eastern": "US", "US/Central": "US", "US/Mountain": "US", "US/Pacific": "US",
    "US/Alaska": "US", "US/Hawaii": "US", "Canada/Eastern": "CA", "Canada/Pacific": "CA",
}


def tabla(nombre):
    for linea in (TABLAS / nombre).read_text(encoding="utf-8").splitlines():
        if linea and not linea.startswith("#"):
            yield linea.split("\t")


def main():
    paises = {c: NOMBRE_CSV.get(c, n) for c, n in tabla("iso3166.tab")}
    zonas = {z: c for c, _, z, *_ in tabla("zone.tab")}
    zonas.update(ALIAS)
    zonas = dict(sorted(zonas.items()))
    js = ("/* Generado por scripts/generar_zonas.py. No editar a mano. */\n"
          f"window.SDR_PAISES = {json.dumps(paises, ensure_ascii=False, separators=(',', ':'))};\n"
          f"window.SDR_ZONAS = {json.dumps(zonas, separators=(',', ':'))};\n")
    DESTINO.write_text(js, encoding="utf-8")
    print(f"{len(zonas)} zonas, {len(paises)} países -> {DESTINO.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
