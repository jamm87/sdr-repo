# Revisión de datos — incidencias pendientes

Revisión hecha el 29/11/2026 sobre `data/receptores.csv` (2.421 receptores). Nada de esto está corregido todavía: cada punto necesita una decisión.

Los números de fila son **líneas del CSV** (la cabecera es la línea 1).

## Errores claros

| Línea | Problema | Detalle |
|---|---|---|
| 1195 | País incoherente | Dice `New Zealand / Waitangi`, pero locator `JN47DA` y coordenadas (47.02, 8.30) caen en Suiza; la IP (178.198.x) también apunta a Europa. |
| 20, 33, 201, 354, 1325, 1577 | Texto con codificación rota (mojibake) | Ej.: `Villa CaÃ±Ã¡s` → `Villa Cañás`, `ItajaÃ­` → `Itajaí`, `âTroykaâ` → `“Troyka”`, `LigniÃ¨res` → `Lignières`. La 354 tiene la bandera de Finlandia y los `•` rotos. |
| 2–8 | Locator `JJ00` y sin coordenadas | `JJ00` es el valor por defecto (0°/0°). Sin país ni ubicación. |
| 748 | Dudoso | `Ghana / Takoradi` con locator `JJ00` y dominio `freeboxos.fr` (proveedor francés). |

## Duplicados (mismo servidor)

`10–11, 1448–1449, 1618–1625, 1869–1982, 565–568, 353–354, 670–672, 797–799, 803–804, 911–912, 1757–1758`

Algunos con localidad distinta para el mismo servidor (Bern: Stettlen/Wohlen; Concord: Allenstown/Concord).
No son duplicados: 506–508 y 665 (DL0HT, mismo host pero rutas distintas = receptores distintos).

## Datos que faltan

- País vacío en 9–15 (Guánica, Kirk Michael, Skopje/Usje). Propuesta sin confirmar: Puerto Rico, Isla de Man, Macedonia del Norte.
- 50 receptores sin bandas ni frecuencias (40 OpenWebRX, 6 WebSDR, 4 KiwiSDR).
- 8 receptores tenían coordenadas `0,0` en la fuente; se han dejado vacías.
- La celda de frecuencias de la línea 179 tiene más de 46.000 caracteres (lista enorme de la fuente).

## Parece error pero no lo es

- Frecuencias negativas (63 filas, p. ej. `-17.400–47.400 MHz`): perfiles que arrancan en 0 MHz; la fuente calcula centro ± media banda.
- KiwiSDR por encima de 30 MHz: Web-888 / RX-888 / FlyDog o conversores.
- Receptores de EE. UU. y Rusia lejos del centro del país: Hawái, Alaska, Siberia.
- Las tres estaciones EA3SPAIN (Esparreguera, Hostalets de Pierola, Collbató) comparten coordenadas: probablemente copiadas; no se puede saber cuál es la buena sin preguntar al club.
