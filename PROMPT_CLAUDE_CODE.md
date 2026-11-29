# Prompts para Claude Code

Copia y pega cada bloque en Claude Code, desde la carpeta del repo, en este orden. Espera a que termine cada uno antes de pasar al siguiente.

## 1. Arrancar el repo y publicarlo

```
Lee CLAUDE.md y README.md. Este repo es un directorio estático de receptores SDR con mapa para GitHub Pages.
1. Ejecuta scripts/csv_a_json.py y dime el recuento.
2. Levanta un servidor local (python3 -m http.server 8000) y comprueba que index.html carga el JSON sin errores en consola.
3. Inicializa git en la rama main, crea un .gitignore razonable y haz el primer commit.
4. Crea el repositorio en GitHub con gh (público, nombre: sdr-enlaces), súbelo y activa Pages con origen "GitHub Actions".
5. Espera a que termine el workflow y dame la URL publicada.
No cambies datos del CSV en este paso.
```

## 2. Revisar las incidencias de datos

```
Lee docs/REVISION_DATOS.md. Para cada incidencia, muéstrame la fila actual del CSV y tu propuesta de corrección, separando claramente lo que es dato de la fuente de lo que es propuesta tuya.
No apliques nada todavía: espera a que te diga cuáles aprobar. Las correcciones deben ser quirúrgicas (solo la celda afectada).
```

## 3. (Opcional) Script de actualización

```
Crea scripts/actualizar_rxtx.py que descargue https://rx-tx.info/map-sdr-points (todos los marcadores: elementos .geolocation-location con data-lat, data-lng, enlace y texto) y las páginas de https://rx-tx.info/table-sdr-points?page=N (columnas Title/enlace, Band, Country, City, QTH, Type), las una por enlace y genere un CSV con las mismas columnas que data/receptores.csv.
- No sobrescribas data/receptores.csv: escribe data/rxtx_nuevo.csv y un informe de altas, bajas y cambios respecto al actual.
- Respeta el sitio: una petición por segundo y un User-Agent identificable.
- Conserva las filas con fuente "websdr.org".
Pruébalo y enséñame el informe antes de tocar nada más.
```

## 4. (Opcional) Mejoras del mapa

```
Propón 3–5 mejoras para el mapa (por ejemplo: capa día/noche, filtro por rango de frecuencia, exportar la selección a CSV, botón "cerca de mí") con su coste aproximado. No implementes ninguna hasta que elija.
```
