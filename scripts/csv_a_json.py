#!/usr/bin/env python3
"""Convierte data/receptores.csv en data/receptores.json (lo que lee el mapa).

Uso:  python3 scripts/csv_a_json.py
Solo usa la biblioteca estándar de Python.
"""
import csv
import datetime
import json
import pathlib
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / "data" / "receptores.csv"
DESTINO = RAIZ / "data" / "receptores.json"
ESTADO = RAIZ / "data" / "estado_enlaces.csv"
MAX_FALLOS = 3   # comprobaciones (en días distintos) seguidas sin respuesta
MIN_DIAS = 14    # y al menos estos días caído antes de ocultar un enlace

COLUMNAS = [
    "nombre", "enlace", "pais", "localidad", "tipo", "bandas",
    "frecuencias", "locator", "lat", "lon", "en_websdr_org", "fuente",
]


def num(valor):
    valor = (valor or "").strip()
    if not valor:
        return None
    try:
        return round(float(valor), 6)
    except ValueError:
        return None


def leer_estado():
    """Última verificación de cada enlace: {enlace: fila de estado_enlaces.csv}."""
    if not ESTADO.exists():
        return {}
    with ESTADO.open(encoding="utf-8", newline="") as f:
        return {r["enlace"]: r for r in csv.DictReader(f)}


def ocultos(estado):
    """Enlaces que no se publican según la última verificación."""
    limite = (datetime.date.today() - datetime.timedelta(days=MIN_DIAS)).isoformat()

    def caido_hace_tiempo(r):
        desde = r.get("caido_desde") or ""
        return (int(r.get("fallos_seguidos") or 0) >= MAX_FALLOS
                and bool(desde) and desde <= limite)

    return {
        e for e, r in estado.items()
        if r["estado"] == "restringido"
        or (r["estado"] == "caido" and caido_hace_tiempo(r))
    }


def main():
    with ORIGEN.open(encoding="utf-8-sig", newline="") as f:
        lector = csv.DictReader(f)
        faltan = [c for c in COLUMNAS if c not in (lector.fieldnames or [])]
        if faltan:
            sys.exit(f"Faltan columnas en el CSV: {faltan}")
        filas = list(lector)

    estado = leer_estado()
    excluir = ocultos(estado)
    salida = []
    for i, f in enumerate(filas, start=1):
        if f["enlace"].strip() in excluir:
            continue
        salida.append({
            "id": i,
            "nombre": f["nombre"].strip(),
            "enlace": f["enlace"].strip(),
            "pais": f["pais"].strip(),
            "localidad": f["localidad"].strip(),
            "tipo": f["tipo"].strip(),
            "bandas": [b.strip() for b in f["bandas"].split(",") if b.strip()],
            "frecuencias": f["frecuencias"].strip(),
            "locator": f["locator"].strip(),
            "lat": num(f["lat"]),
            "lon": num(f["lon"]),
            "websdr_org": f["en_websdr_org"].strip().lower() in ("sí", "si", "yes", "true", "1"),
            "fuente": f["fuente"].strip(),
            # Para la ficha: resultado y fecha de la última comprobación del enlace.
            "estado": estado.get(f["enlace"].strip(), {}).get("estado", ""),
            "comprobado": estado.get(f["enlace"].strip(), {}).get("comprobado", ""),
        })

    DESTINO.write_text(
        json.dumps(salida, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    con_coord = sum(1 for s in salida if s["lat"] is not None)
    print(f"{len(salida)} receptores -> {DESTINO.relative_to(RAIZ)} ({con_coord} con coordenadas, "
          f"{len(filas) - len(salida)} ocultos por la verificación de enlaces)")


if __name__ == "__main__":
    main()
