# Revisión de datos — incidencias

Revisión del 29/11/2026 sobre `data/receptores.csv` (2.421 receptores). Los números son **líneas del CSV** (la cabecera es la línea 1).

`python3 scripts/validar_datos.py` vuelve a sacar esta lista en cualquier momento, y la acción **Verificar enlaces** la publica en la issue *Estado de los enlaces*.

## Corregido

- **Texto con codificación rota (mojibake)** en el nombre de las líneas 20, 33, 201, 354, 1325 y 1577. Se ha recuperado el texto original deshaciendo la doble codificación, sin reescribir nada a mano: `Villa Cañás`, `Itajaí`, `“Troyka”`, `Lignières`, y en la 354 la bandera 🇫🇮 y los `•`.

## Pendiente de decisión

### Errores claros

| Línea | Problema | Propuesta (sin aplicar) |
|---|---|---|
| 1195 | Dice `New Zealand / Waitangi`, pero el locator `JN47DA`, las coordenadas (47.02, 8.30) y la IP (178.198.x, Swisscom) apuntan a Suiza. | País `Switzerland`; localidad vacía (no se sabe cuál es). |
| 2–8 | Locator `JJ00` (valor por defecto, 0°/0°), sin país ni coordenadas. | Vaciar el locator. En 6 y 7 el nombre dice el país (`Tauranga, New Zealand`, `Graz, Austria`): rellenar `pais` con eso. |
| 748 | `Ghana / Takoradi` con locator `JJ00` y dominio `freeboxos.fr` (proveedor francés). | Vaciar el locator; dejar el país en duda. |

### País vacío (9–15)

Propuesta: 9 Guánica → `Puerto Rico`; 10–11 Kirk Michael → `Isle of Man`; 12–15 Skopje / Usje → `North Macedonia`.

### Duplicados (mismo servidor)

Mismo host y ruta; la diferencia es solo `http`/`https`, el puerto por defecto (`:80`) o un `#fragmento`. Propuesta: conservar una fila por servidor (la `https` si existe).

`40–41, 155–156, 193–194, 289–290, 353–354, 395–396, 486–487, 492–493, 541–542, 564–565–568, 604–605, 670–672, 677–747, 787–788, 797–799, 803–804, 911–912, 1034–1036, 1334–1335, 1384–1385, 1448–1449, 1475–1476, 1527–1528, 1570–1572, 1618–1625, 1760–1761, 1826–1827, 1869–1982, 1989–1991, 2011–2012, 2197–2198`

Probables, con puerto distinto en el proxy de KiwiSDR: `10–11, 1619–1620`. Otros con host distinto pero mismo receptor según nombre y coordenadas: `566–567` (DL0HGN), `798` con `797/799`, `1621–1622`, `1623–1624`.

Algunos tienen localidad distinta para el mismo servidor (Bern: Stettlen/Wohlen; Concord: Allenstown/Concord; Amersfoort/Amsterdam; Pockau/Zöblitz; Hünenberg/Ingenbohl): habría que elegir una.

No son duplicados: 506–508 y 665 (DL0HT, mismo host con rutas distintas), 671 (OpenWebRX en el puerto 9999, distinto del KiwiSDR de 670/672), 1757–1758 (`/receiverbook/` es otra página).

### Datos que faltan

- 50 receptores sin bandas ni frecuencias (40 OpenWebRX, 6 WebSDR, 4 KiwiSDR). No se pueden rellenar sin consultar cada receptor.
- 8 receptores tenían coordenadas `0,0` en la fuente; se dejaron vacías.
- Celdas de frecuencias de más de 10.000 caracteres en 179 (más de 46.000), 519, 1011 y 1012: listas enormes de la fuente.

## Parece error pero no lo es

- Frecuencias negativas (63 filas, p. ej. `-17.400–47.400 MHz`): perfiles que arrancan en 0 MHz; la fuente calcula centro ± media banda.
- KiwiSDR por encima de 30 MHz: Web-888 / RX-888 / FlyDog o conversores.
- Receptores de EE. UU. y Rusia lejos del centro del país: Hawái, Alaska, Siberia.
- Las tres estaciones EA3SPAIN (Esparreguera, Hostalets de Pierola, Collbató) comparten coordenadas: probablemente copiadas; no se puede saber cuál es la buena sin preguntar al club.
