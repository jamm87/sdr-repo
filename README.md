# Receptores SDR en línea

Mapa y listado de receptores SDR públicos —WebSDR, KiwiSDR y OpenWebRX— de todo el mundo, con filtros por país, tipo y banda.

- **2.389 receptores** de 81 países (diciembre de 2026). La web oculta los que no responden: hoy muestra 2.381.
- Fuentes: [rx-tx.info](https://rx-tx.info/table-sdr-points) (tabla y mapa) y [websdr.org](http://websdr.org/).
- Sitio estático (HTML + JS) publicado con GitHub Pages. Sin build ni dependencias que instalar.
- Historial de lo hecho, petición a petición: [`CHANGELOG.md`](CHANGELOG.md).

## Ver en local

```bash
python3 scripts/csv_a_json.py      # genera data/receptores.json
python3 -m http.server 8000        # y abre http://localhost:8000
```

## Verificación de enlaces

El workflow `verificar.yml` comprueba todos los enlaces los lunes y jueves (y a mano desde **Actions → Verificar enlaces → Run workflow**), guarda el resultado en `data/estado_enlaces.csv` y vuelve a publicar la web.

| Estado | Significado | ¿Se oculta en la web? |
|---|---|---|
| ok | Responde con normalidad | No |
| restringido | 401, 403, login o acceso restringido (también por país) | Sí, desde la primera detección |
| caido | No responde o devuelve error | Sí, tras 3 comprobaciones fallidas en días distintos y al menos 14 días caído |
| dudoso | Desafío antibots, certificado no válido, límite de peticiones | No |

No se borra nada de `receptores.csv`: un enlace oculto reaparece cuando vuelve a responder. Las restricciones por país dependen del lugar desde el que se comprueba (los servidores de GitHub, normalmente en EE. UU.).

En local: `python3 scripts/verificar_enlaces.py`

Tras cada pasada, la acción reescribe la issue **Estado de los enlaces** (etiqueta `informe-enlaces`): cambios desde la pasada anterior, enlaces ocultos, dudosos y caídos, y las incidencias de los datos. El mismo informe queda en el resumen de cada ejecución.

## Validación de datos

`python3 scripts/validar_datos.py` revisa `data/receptores.csv` y lista incidencias por número de línea. Los **errores** (columnas, tipo o bandas desconocidos, enlaces que no son http/https, coordenadas imposibles o `0,0`) hacen fallar la acción `validar.yml`, que corre en cada cambio del CSV o de los scripts. Los **avisos** (duplicados del mismo servidor, país vacío, locator `JJ00`, texto con codificación rota, celdas enormes) solo se informan: hay que decidirlos a mano.

## Publicar en GitHub Pages

1. Sube el repo a GitHub (rama `main`).
2. En el repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Cada push a `main` regenera el JSON y publica. La URL aparece en la pestaña **Actions** y en **Settings → Pages**.

## Editar los datos

Los datos viven en `data/receptores.csv` (se abre con cualquier hoja de cálculo). Columnas:

| Columna | Contenido |
|---|---|
| nombre | Título del receptor tal como lo publica la fuente |
| enlace | URL del receptor |
| pais, localidad | Ubicación declarada |
| tipo | WebSDR, KiwiSDR u OpenWebRX |
| bandas | VLF, LF, MF, HF, VHF, UHF, SHF (separadas por comas) |
| frecuencias | Rangos en MHz separados por `; ` |
| locator | Cuadrícula Maidenhead |
| lat, lon | Coordenadas decimales (vacías si se desconocen) |
| en_websdr_org | Sí/No |
| fuente | Origen de la fila |

Las incidencias conocidas están en [`docs/REVISION_DATOS.md`](docs/REVISION_DATOS.md).

## Créditos

Datos recopilados de rx-tx.info y websdr.org; cada receptor pertenece a su operador. Mapa © colaboradores de OpenStreetMap. Librerías: Leaflet y Leaflet.markercluster.
