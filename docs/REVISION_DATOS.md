# Revisión de datos — incidencias

Revisión del 29/11/2026 sobre `data/receptores.csv` (2.421 receptores al empezar). Los números son **líneas del CSV** (la cabecera es la línea 1).

`python3 scripts/validar_datos.py` vuelve a sacar esta lista en cualquier momento, y la acción **Verificar enlaces** la publica en la issue *Estado de los enlaces*.

## Corregido

- **Texto con codificación rota (mojibake)** en el nombre de las líneas 20, 33, 201, 354, 1325 y 1577. Se ha recuperado el texto original deshaciendo la doble codificación, sin reescribir nada a mano: `Villa Cañás`, `Itajaí`, `“Troyka”`, `Lignières`, y en la 354 la bandera 🇫🇮 y los `•`.
- **País de la línea 1195**: era `New Zealand / Waitangi`, pero el locator `JN47DA`, las coordenadas (47.02, 8.30) y la IP (Swisscom) apuntan a Suiza. Ahora `Switzerland`, con la localidad vacía porque no se sabe cuál es.
- **Locator `JJ00`** (valor por defecto, 0°/0°) vaciado en las líneas 2–8 y 748.
- **Países vacíos** rellenados a partir del nombre o la localidad: Balashiha → Russian Federation, Tauranga → New Zealand, Graz → Austria, Belp → Switzerland, Guánica → Puerto Rico, Kirk Michael → Isle of Man, Skopje / Usje → North Macedonia.
- **32 duplicados borrados** (mismo host y ruta; solo cambiaba `http`/`https`, el `:80` o un `#fragmento`). De cada grupo se quedó la fila con mejor estado de enlace, luego la de más bandas y frecuencias, luego la `https`. Quedan 2.389 receptores.

Los números de línea de esta lista y de la siguiente son los de antes del borrado.

## Pendiente de decisión

- **Línea 748**: `Ghana / Takoradi` con dominio `freeboxos.fr` (proveedor francés). Se deja el país en duda.
- **Líneas 2–3**: sin país ni ubicación ni pista en el nombre.
- **Posibles duplicados no borrados** porque el enlace no es idéntico: `10–11` y `1619–1620` (proxy de KiwiSDR con y sin `:8073`), y con host distinto pero mismo nombre y coordenadas `566–567` (DL0HGN), `798` con `797`, `1621–1622` y `1623–1624`.
- No son duplicados: 506–508 y 665 (DL0HT, rutas distintas), 671 (OpenWebRX en el puerto 9999) y 1757–1758 (`/receiverbook/` es otra página).

### Datos que faltan

- 50 receptores sin bandas ni frecuencias (40 OpenWebRX, 6 WebSDR, 4 KiwiSDR). No se pueden rellenar sin consultar cada receptor.
- 8 receptores tenían coordenadas `0,0` en la fuente; se dejaron vacías.
- Celdas de frecuencias de más de 10.000 caracteres en 179 (más de 46.000), 519, 1011 y 1012: listas enormes de la fuente.

## Parece error pero no lo es

- Frecuencias negativas (63 filas, p. ej. `-17.400–47.400 MHz`): perfiles que arrancan en 0 MHz; la fuente calcula centro ± media banda.
- KiwiSDR por encima de 30 MHz: Web-888 / RX-888 / FlyDog o conversores.
- Receptores de EE. UU. y Rusia lejos del centro del país: Hawái, Alaska, Siberia.
- Las tres estaciones EA3SPAIN (Esparreguera, Hostalets de Pierola, Collbató) comparten coordenadas: probablemente copiadas; no se puede saber cuál es la buena sin preguntar al club.
