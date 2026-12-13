#!/usr/bin/env python3
"""Informe en Markdown de la última verificación de enlaces.

Resume data/estado_enlaces.csv: recuento por estado, enlaces ocultos en la web,
cambios respecto a la verificación anterior y enlaces dudosos para revisar a mano.

Uso: python3 scripts/informe_enlaces.py [--anterior estado_previo.csv]
"""
import argparse
import csv
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from csv_a_json import ESTADO, ORIGEN, ocultos  # noqa: E402

ORDEN = ["ok", "dudoso", "caido", "restringido"]


def leer(ruta):
    if not ruta or not pathlib.Path(ruta).exists():
        return {}
    with open(ruta, encoding="utf-8", newline="") as f:
        return {r["enlace"]: r for r in csv.DictReader(f)}


def celda(texto):
    return (texto or "").replace("|", "\\|").replace("\n", " ")


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--anterior", help="estado_enlaces.csv de la verificación anterior")
    args = ap.parse_args()

    estado = leer(ESTADO)
    anterior = leer(args.anterior)
    with ORIGEN.open(encoding="utf-8-sig", newline="") as f:
        nombres = {r["enlace"].strip(): (r["nombre"], r["pais"]) for r in csv.DictReader(f)}
    ocultar = ocultos(estado)

    def fila(u, r):
        nombre, pais = nombres.get(u, ("", ""))
        return f"| {celda(nombre)[:60]} | {celda(pais)} | <{u}> | {celda(r.get('motivo'))} |"

    cuenta = {k: sum(r["estado"] == k for r in estado.values()) for k in ORDEN}
    fecha = max((r["comprobado"] for r in estado.values()), default="—")
    print(f"Comprobados {len(estado)} enlaces el {fecha}: "
          + ", ".join(f"{k} {v}" for k, v in cuenta.items()) + f". **{len(ocultar)} ocultos en la web.**\n")

    cambios = [(u, anterior[u]["estado"], r["estado"]) for u, r in estado.items()
               if u in anterior and anterior[u]["estado"] != r["estado"]]
    nuevos = [u for u in estado if anterior and u not in anterior]
    if anterior:
        print(f"### Cambios desde la verificación anterior ({len(cambios)})\n")
        if cambios:
            print("| Receptor | Antes | Ahora | Enlace |\n|---|---|---|---|")
            for u, antes, ahora in sorted(cambios, key=lambda c: (ORDEN.index(c[2]), c[0])):
                print(f"| {celda(nombres.get(u, ('',))[0])[:60]} | {antes} | {ahora} | <{u}> |")
        else:
            print("Ninguno.")
        if nuevos:
            print(f"\n{len(nuevos)} enlaces comprobados por primera vez.")
        print()

    print(f"### Ocultos en la web ({len(ocultar)})\n")
    print("Acceso cerrado (se ocultan al momento) o caídos más de 14 días en 3 comprobaciones.\n")
    if ocultar:
        print("| Receptor | País | Enlace | Motivo |\n|---|---|---|---|")
        for u in sorted(ocultar):
            print(fila(u, estado[u]))
    print()

    for clave, titulo, nota in (
        ("dudoso", "Dudosos", "No se ocultan: antibots, certificados o límites de peticiones. Conviene abrirlos a mano."),
        ("caido", "Caídos todavía visibles", "Se ocultarán si siguen sin responder."),
    ):
        lista = [u for u, r in estado.items() if r["estado"] == clave and u not in ocultar]
        print(f"<details><summary>{titulo} ({len(lista)})</summary>\n\n{nota}\n")
        if lista:
            print("| Receptor | País | Enlace | Motivo |\n|---|---|---|---|")
            for u in sorted(lista):
                print(fila(u, estado[u]))
        print("\n</details>\n")


if __name__ == "__main__":
    main()
