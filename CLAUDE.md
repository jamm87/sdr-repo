# CLAUDE.md — Repo de enlaces SDR

Directorio estático de receptores SDR públicos (WebSDR, KiwiSDR, OpenWebRX) con mapa, publicado en GitHub Pages.

## Estructura

- `data/receptores.csv` — **fuente de verdad**. Una fila por receptor. Se edita a mano o con scripts.
- `data/receptores.json` — generado desde el CSV con `scripts/csv_a_json.py`. No editarlo a mano.
- `index.html`, `assets/app.js`, `assets/style.css` — sitio estático. Leaflet + Leaflet.markercluster por CDN. Sin build, sin npm.
- `assets/zonas.js` — zona horaria → país, para encuadrar el mapa en el país del visitante sin pedir ubicación. Generado con `scripts/generar_zonas.py` (necesita `pip install tzdata`). No editarlo a mano.
- `assets/i18n.js` — textos de la interfaz en español, inglés, francés, italiano, chino y japonés. Se elige el idioma del sistema (si no está, inglés) y se cambia en la cabecera. Todo texto nuevo va con su clave en los seis idiomas.
- `.github/workflows/pages.yml` — genera el JSON y publica en Pages en cada push a `main`.
- `data/estado_enlaces.csv` — generado por `scripts/verificar_enlaces.py`. No editarlo a mano. `csv_a_json.py` oculta los enlaces `restringido` y los `caido` con 3 fallos seguidos (en días distintos) y al menos 14 días caídos.
- `.github/workflows/verificar.yml` — verificación de enlaces (lunes y jueves); reescribe la issue `informe-enlaces` con `scripts/informe_enlaces.py` y `scripts/validar_datos.py`.
- `.github/workflows/validar.yml` — `scripts/validar_datos.py` en cada cambio del CSV o de los scripts; falla si hay errores de formato.
- `CHANGELOG.md` — registro de cambios desde el principio. Cada cambio añade su entrada (petición, qué se hizo y commit).
- `docs/REVISION_DATOS.md` — incidencias detectadas en los datos, pendientes de decisión.

## Columnas del CSV (en este orden)

`nombre, enlace, pais, localidad, tipo, bandas, frecuencias, locator, lat, lon, en_websdr_org, fuente`

- `tipo`: `WebSDR` | `KiwiSDR` | `OpenWebRX` (respetar mayúsculas).
- `bandas`: lista separada por comas de `VLF, LF, MF, HF, VHF, UHF, SHF`.
- `frecuencias`: rangos `A–B MHz` separados por `; ` (guion largo `–`).
- `lat`/`lon`: grados decimales. Vacíos si no hay ubicación (nunca `0,0`).
- `en_websdr_org`: `Sí` / `No`.
- `fuente`: de dónde sale la fila (`rx-tx.info (tabla + mapa)`, `websdr.org (locator)`…).

## Reglas de trabajo

- Las correcciones de datos son **quirúrgicas**: cambiar solo la celda afectada, nunca recortar filas o columnas para "arreglar" algo.
- No inventar datos. Si falta un país, ubicación o banda, se deja vacío y se anota en `docs/REVISION_DATOS.md`.
- Toda propuesta (p. ej. el país probable de un receptor) se marca como propuesta y no se aplica sin confirmación.
- Antes de borrar duplicados, listarlos y pedir confirmación.
- Tras tocar el CSV: `python3 scripts/validar_datos.py` (0 errores) y `python3 scripts/csv_a_json.py`, y revisar el recuento que imprime.
- Probar en local con `python3 -m http.server 8000` y abrir http://localhost:8000 (el `fetch` del JSON no funciona abriendo el HTML como archivo).
- Los enlaces son de terceros: en el front se escapan siempre y solo se aceptan `http(s)://`.
- Accesibilidad (WCAG 2.2 AA): todo usable con teclado, nombres accesibles en controles y marcadores, contraste ≥ 4.5:1, objetivos táctiles ≥ 36 px y respeto a `prefers-reduced-motion`.
- Mensajes de commit en español, breves.
