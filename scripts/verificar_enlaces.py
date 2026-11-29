#!/usr/bin/env python3
"""Comprueba los enlaces de data/receptores.csv y guarda el resultado en data/estado_enlaces.csv.

Uso:  python3 scripts/verificar_enlaces.py [--limite N]
Solo usa la biblioteca estándar. Nunca modifica receptores.csv.

Estados:
  ok           responde con normalidad
  restringido  exige credenciales o deniega el acceso (401, 403, página de login o de acceso restringido)
  caido        no responde o devuelve error
  dudoso       no se puede decidir (desafío antibots, certificado no válido, límite de peticiones)
"""
import argparse
import concurrent.futures as cf
import csv
import datetime
import html
import http.client
import pathlib
import re
import ssl
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / "data" / "receptores.csv"
ESTADO = RAIZ / "data" / "estado_enlaces.csv"
CAMPOS = ["enlace", "estado", "codigo", "motivo", "fallos_seguidos", "caido_desde", "comprobado"]

AGENTE = "sdr-enlaces-verificador/1.0"
ESPERA = 20                 # segundos por petición
MAX_BYTES = 200_000         # con esto basta para reconocer la página
HILOS = 24                  # servidores distintos en paralelo

TITULO_CERRADO = re.compile(
    r"acceso restringido|restricted access|access (denied|restricted)|forbidden|"
    r"^\W*(log ?in|sign ?in|iniciar sesi[oó]n|anmeld\w*|connexion)\b|"
    r"\b(login|sign in) (required|page)\b|authorization required", re.I)
RUTA_LOGIN = re.compile(r"/(log-?in|sign-?in|auth)(\.\w+)?/?$", re.I)
DESAFIO = re.compile(r"just a moment|cf-chl|challenge-platform|checking your browser", re.I)
# Cortafuegos que bloquean al verificador (p. ej. por IP de GitHub), no al público.
BLOQUEO_WAF = re.compile(
    r"attention required|sorry, you have been blocked|cf-error-details|cloudflare ray id|"
    r"ddos-guard|sucuri website firewall|request blocked|web application firewall", re.I)


def titulo_de(texto):
    m = re.search(r"<title[^>]*>(.*?)</title>", texto, re.I | re.S)
    return " ".join(html.unescape(m.group(1)).split())[:120] if m else ""


def clasificar(codigo, cabeceras, texto, url_pedida, url_final):
    """Devuelve (estado, motivo) a partir de una respuesta HTTP."""
    titulo = titulo_de(texto)
    if codigo == 401:
        return "restringido", "pide usuario y contraseña (401)"
    if codigo in (403, 429, 503) and (
            cabeceras.get("cf-mitigated") or DESAFIO.search(titulo)):
        return "dudoso", "desafío antibots"
    if codigo in (403, 429, 503) and BLOQUEO_WAF.search(texto):
        return "dudoso", "bloqueado por un cortafuegos antibots"
    if codigo in (403, 451):
        return "restringido", f"acceso denegado ({codigo}){': ' + titulo if titulo else ''}"
    if codigo == 429:
        return "dudoso", "límite de peticiones (429)"
    if codigo >= 400:
        return "caido", f"error HTTP {codigo}"
    if TITULO_CERRADO.search(titulo):
        return "restringido", f"página de acceso cerrado: {titulo}"
    ruta = urllib.parse.urlsplit(url_final).path
    if RUTA_LOGIN.search(ruta) and not RUTA_LOGIN.search(urllib.parse.urlsplit(url_pedida).path):
        return "restringido", "redirige a una página de login"
    return "ok", ""


def comprobar(url):
    """Devuelve (estado, codigo, motivo)."""
    if not re.match(r"https?://", url, re.I):
        return "dudoso", "", "no es un enlace http(s)"
    pet = urllib.request.Request(url, headers={"User-Agent": AGENTE, "Accept": "text/html,*/*"})
    try:
        try:
            resp = urllib.request.urlopen(pet, timeout=ESPERA)
        except urllib.error.HTTPError as e:
            resp = e
        with resp:
            codigo = resp.getcode()
            try:
                texto = resp.read(MAX_BYTES).decode("utf-8", "replace")
            except (OSError, http.client.HTTPException):
                texto = ""
            estado, motivo = clasificar(codigo, resp.headers, texto, url, resp.geturl() or url)
        return estado, str(codigo), motivo
    except Exception as e:  # un enlace raro no debe tumbar toda la pasada
        causa = getattr(e, "reason", e)
        if isinstance(causa, ssl.SSLCertVerificationError):
            return "dudoso", "", "certificado no válido"
        return "caido", "", f"sin respuesta ({type(causa).__name__})"


def leer_estado():
    if not ESTADO.exists():
        return {}
    with ESTADO.open(encoding="utf-8", newline="") as f:
        return {r["enlace"]: r for r in csv.DictReader(f)}


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--limite", type=int, help="comprobar solo los N primeros (no guarda)")
    args = ap.parse_args()

    with ORIGEN.open(encoding="utf-8-sig", newline="") as f:
        enlaces = list(dict.fromkeys(r["enlace"].strip() for r in csv.DictReader(f) if r["enlace"].strip()))
    if args.limite:
        enlaces = enlaces[:args.limite]

    # Un servidor se consulta en serie para no lanzarle muchas peticiones a la vez.
    por_servidor = {}
    for u in enlaces:
        por_servidor.setdefault(urllib.parse.urlsplit(u).netloc.lower(), []).append(u)

    resultados = {}
    with cf.ThreadPoolExecutor(HILOS) as ex:
        for lote in ex.map(lambda urls: [(u, comprobar(u)) for u in urls], por_servidor.values()):
            resultados.update(lote)

    recuento = Counter(r[0] for r in resultados.values())
    print(f"{len(enlaces)} enlaces: " + ", ".join(f"{k}={v}" for k, v in sorted(recuento.items())))

    # Si falla casi todo, el problema es la red de quien comprueba, no los receptores.
    if len(enlaces) > 50 and recuento["ok"] < len(enlaces) * 0.3:
        raise SystemExit("Menos del 30 % responde bien: no se guarda nada (¿problema de red?).")
    if args.limite:
        return

    anterior = leer_estado()
    ahora = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    with ESTADO.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, CAMPOS, lineterminator="\n")
        w.writeheader()
        for u in enlaces:
            estado, codigo, motivo = resultados[u]
            previo = anterior.get(u, {})
            fallos, desde = 0, ""
            if estado == "caido":
                if previo.get("estado") == "caido":
                    # Varias pasadas el mismo día cuentan como un solo fallo.
                    fallos = int(previo.get("fallos_seguidos") or 0) + (previo.get("comprobado") != ahora)
                    desde = previo.get("caido_desde") or ahora
                else:
                    fallos, desde = 1, ahora
            w.writerow({"enlace": u, "estado": estado, "codigo": codigo, "motivo": motivo,
                        "fallos_seguidos": fallos, "caido_desde": desde, "comprobado": ahora})


if __name__ == "__main__":
    main()
