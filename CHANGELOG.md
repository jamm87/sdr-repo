# Registro de cambios

Todo lo hecho en el proyecto desde el principio, en orden. Cada entrada dice qué se pidió, qué se hizo y en qué commit está. Las fechas son las de los commits.

Sitio publicado: https://jamm87.github.io/sdr-repo/

---

## 2026-11-29 — Puesta en marcha

### Repositorio y publicación
- **Petición:** descomprimir `sdr-enlaces.zip`, subirlo al repositorio nuevo y publicarlo.
- **Hecho:**
  - Contenido descomprimido y subido a `jamm87/sdr-repo`.
  - GitHub Pages activado con el workflow `pages.yml`: en cada push a `main` genera `data/receptores.json` desde el CSV y publica el sitio.
- Commit: `860b12e` Primer commit: directorio de receptores SDR con mapa.

### Verificación periódica de enlaces
- **Petición:** comprobar los enlaces cada cierto tiempo y quitar los que piden acceso privado (por ejemplo, sdrbahia.com.ar).
- **Hecho:**
  - `scripts/verificar_enlaces.py` comprueba cada enlace y guarda el resultado en `data/estado_enlaces.csv`. Los estados son `ok`, `restringido`, `caido` y `dudoso`.
  - `csv_a_json.py` oculta del sitio los enlaces restringidos (que piden login).
  - Workflow `verificar.yml` que lo ejecuta de forma periódica y guarda el resultado.
- Commits:
  - `5a4659d` Verificación periódica de enlaces y ocultación de los privados.
  - Ejecuciones automáticas «Verificación de enlaces»: `9489d3a`, `c371ce7`, `457da39`, `f584b63`.

### Ajustes de la verificación
- **Hecho:**
  - Las respuestas de cortafuegos antibots (WAF) se marcan `dudoso` y no se ocultan.
  - Un enlace caído solo se oculta tras 3 fallos seguidos, en días distintos, y al menos 14 días caído.
  - Así una caída puntual no lo hace desaparecer.
- Commits:
  - `d93e187` No ocultar enlaces bloqueados por cortafuegos antibots.
  - `c4b30f4` Ocultar caídos solo tras 3 fallos en días distintos y 14 días.

### Estilo de la interfaz
- **Petición:**
  1. Aplicar lo útil de un DESIGN.md de referencia.
  2. Después, cuidar que los campos de los filtros queden alineados.
  3. Finalmente, un estilo más compacto, de herramienta de gestión y no de app de consumo.
- **Hecho:**
  - Interfaz compacta: tipografía Inter, controles de la misma altura y alineados en una fila.
  - Tabla densa, colores sobrios y chips de tipo.
- Commit: `0daae62` Interfaz compacta de tipo gestor.

### Revisión de datos y acciones de control
- **Petición:** revisar las incidencias de los datos y montar acciones que revisen la disponibilidad de los enlaces.
- **Hecho:**
  - Corregido el texto mal codificado (mojibake) en nombres y localidades.
  - `scripts/validar_datos.py` comprueba el formato del CSV: columnas, tipos, bandas, coordenadas y enlaces.
  - `scripts/informe_enlaces.py` resume el estado de los enlaces.
  - Workflow `validar.yml`: valida el CSV en cada cambio y falla si hay errores.
  - `verificar.yml` pasa a lunes y jueves y reescribe la issue «Estado de los enlaces» (etiqueta `informe-enlaces`) con el informe.
  - `docs/REVISION_DATOS.md` recoge las incidencias pendientes de decisión.
- Commit: `376a6fe` Corregir texto mal codificado, validar datos e informe de enlaces.

### Limpieza de datos
- **Petición:** eliminar duplicados y decidir el país dudoso (Suiza o Nueva Zelanda).
- **Hecho:**
  - Borrados 32 duplicados exactos.
  - El receptor 1195 queda en Suiza.
  - Completados países y locator donde se podía deducir.
- Commits:
  - `0f07e2d` Borrar 32 duplicados y completar países y locator.
  - `059e58b` Actualizar recuento en la revisión de datos.

### Uso en el móvil
- **Petición:** el desplazamiento en el móvil era incómodo; poder elegir entre mapa y lista, y en la vista mixta dejar el mapa encuadrado.
- **Hecho:**
  - Selector «Mapa y lista / Mapa / Lista».
  - En la vista mixta el mapa tiene márgenes: un dedo desplaza la página y dos mueven el mapa, con aviso al intentarlo con uno.
- Commit: `c69d6da` Móvil: elegir mapa, lista o ambos y desplazar la página sobre el mapa.

### Aviso en teléfonos
- **Petición:** avisar, al entrar desde un teléfono, de que es mejor una pantalla grande.
- **Hecho:** aviso que sale solo en teléfonos y desaparece para siempre al pulsar «Entendido».
- Commit: `350c865` Aviso en móviles: los receptores SDR se ven mejor en pantalla grande.

### Identidad visual
- **Petición:** una identidad visual mínima en la cabecera. Después, que pareciera de SDR y no un icono de métricas.
- **Hecho:**
  - Logotipo con traza de espectro y cascada, como la pantalla de un receptor SDR.
  - Se usa también como favicon.
- Commits:
  - `7ddd04d` Marca mínima en la cabecera y favicon.
  - `7573c9c` Logotipo con estilo de espectrómetro.

---

## 2026-11-30 a 2026-12-04 — Verificaciones automáticas

- Ejecuciones programadas de `verificar.yml`: `c3f3a3d`, `31df550`.

---

## 2026-12-07 — Filtros, país del visitante, accesibilidad, idiomas y revisión de pantallas

### Filtros de selección múltiple y encuadre en el país del visitante
- **Petición:**
  - Filtros de selección múltiple en todos los campos.
  - Al entrar desde un país (por ejemplo, España), ver ese país en el mapa directamente.
  - Revisar la accesibilidad, publicar y volcar todas las pantallas en un lienzo de Design para comentarlas.
- **Hecho:**
  - **Filtros de país, tipo y banda de selección múltiple:**
    - Botón con panel de casillas, buscador en país y recuento por opción.
    - Teclado completo: flechas, Escape y foco que vuelve al botón.
    - La selección se guarda en la URL: `?pais=Spain&pais=Portugal`.
  - **País del visitante:**
    - Se deduce de la zona horaria del navegador, sin pedir permiso de ubicación ni usar servicios externos.
    - El mapa se encuadra en ese país sin territorios lejanos (Canarias, Hawái) y la lista empieza por sus receptores.
    - Botones «España / Mundo» en el mapa.
    - `assets/zonas.js` se genera con `scripts/generar_zonas.py`.
  - **Accesibilidad (WCAG 2.2 AA):**
    - Enlace «Saltar al listado».
    - Botón «ver en el mapa» en cada fila, con el foco entrando en la ficha y volviendo a la fila al cerrarla.
    - Nombres accesibles en marcadores y grupos del mapa; aviso de enlaces que abren otra pestaña.
    - Contraste del texto gris ≥ 4,5:1, objetivos táctiles ≥ 36 px y respeto a «reducir movimiento».
    - Revisión con axe sin errores.
  - **Lienzo de Design:** creado con nueve capturas (escritorio y móvil) y notas de revisión: https://claude.ai/artifact/6nn7ZX4w787DRu5kkDkM4w
- Commit: `661a259` Filtros de selección múltiple, encuadre en el país del visitante y mejoras de accesibilidad.

### Mejoras propuestas en el lienzo
- **Petición:** aplicar las mejoras propuestas en las notas del lienzo.
- **Hecho:**
  - Países en el idioma de la página (España, no Spain).
  - Las opciones marcadas suben arriba al abrir un filtro, y cada filtro tiene un botón «Listo».
  - La fila del receptor abierto queda resaltada en la lista.
  - **Ficha del receptor:** las frecuencias largas se resumen («26.9–463 MHz en 10 rangos») con «Ver rangos» para el detalle, y un receptor suelto se abre ya acercado.
  - **Móvil:** filtros plegados tras «Filtros (n)», leyenda plegada, aviso y pie más cortos.
- Commit: `942a942` Aplicar mejoras de la revisión: países en español, filtros plegables en móvil, fila activa y ficha resumida.

### Comentarios del lienzo
- **Petición, en comentarios sobre el lienzo:**
  - Opción de exigir todas las bandas, activa por defecto.
  - Recuentos según los demás filtros.
  - Web en varios idiomas.
  - En la lista del móvil, solo nombre y país.
- **Hecho:**
  - **Bandas:** «todas las bandas elegidas» por defecto, o «alguna de ellas». El botón lo indica («HF + VHF» o «HF / VHF») y el modo «alguna» se guarda en la URL (`bandas=alguna`).
  - **Recuentos** de país, tipo y banda según los demás filtros; las opciones que quedan a 0 se atenúan.
  - **Seis idiomas:**
    - Español, inglés, francés, italiano, chino y japonés.
    - Arranca en el idioma del sistema (si no está entre esos seis, en inglés) y se cambia en la cabecera.
    - Los nombres de países los traduce el navegador. Textos en `assets/i18n.js`.
  - **Lista del móvil:** solo nombre (hasta dos líneas) y país, con el botón del mapa.
- Commit: `92114da` Seis idiomas, modo «todas las bandas», recuentos según los demás filtros y lista móvil con nombre y país.

### Capturas nuevas y ajustes
- **Petición:** actualizar las pantallas del lienzo y cerrar los comentarios resueltos.
- **Hecho:**
  - **Ajustes encontrados al capturar:**
    - Las opciones del modo de bandas ya no se cortan.
    - En el móvil, el selector de idioma va junto al logo.
    - Un enlace con países encuadra el mapa en ellos.
  - **Lienzo:** nueve capturas nuevas, notas en verde con lo resuelto y los ocho hilos de comentarios cerrados.
- Commit: `7a00790` Ajustes: opciones de bandas sin cortes, idioma junto al logo en móvil y encuadre de los países del enlace.

### Verificación automática
- Ejecución programada de `verificar.yml`: `c010953`.

### Registro de cambios
- **Petición:** un registro de cambios desde el principio, en el repositorio.
- **Hecho:** este archivo.

### Marcadores más fáciles de pulsar
- **Petición:** en escritorio había que afinar mucho con el cursor para acertar en un punto del mapa.
- **Hecho:**
  - La zona que se puede pulsar pasa de 12 a 28 px; el punto se ve de 14 px.
  - Al pasar el ratón o con el foco del teclado, el punto crece un poco.

### Ficha del receptor
- **Petición:** al pulsar un receptor en el listado, abrir una ficha con lo que enseña el popover del mapa, más detallada, con un mapa pequeño y los enlaces al principio.
- **Hecho:**
  - Pulsar una fila (o su nombre) abre la ficha; el icono de la derecha sigue llevando al mapa grande.
  - En la ficha, primero: «Abrir el receptor», «Ver en el mapa», «Copiar enlace» y la dirección.
  - Debajo, un mapa pequeño con su punto y los datos: tipo, bandas, ubicación, locator, coordenadas, estado del enlace con la fecha de la última comprobación, si está en websdr.org y la fuente.
  - Todas las frecuencias en una lista, con el resumen arriba.
  - El popover del mapa tiene «Ver ficha completa».
  - Es un diálogo accesible: Escape o el fondo la cierran y el foco vuelve a la fila. En móvil ocupa toda la pantalla.
  - `csv_a_json.py` añade al JSON el estado del enlace y la fecha de la comprobación.

### Pie de página
- **Petición:** un pie con el GitHub del autor y la información que haga falta; actualizar las capturas del lienzo con la ficha nueva.
- **Hecho:**
  - Izquierda: «Hecho por @jamm87», enlace al código en GitHub, al registro de cambios y a las issues para avisar de un error.
  - Derecha: fuentes de los datos, fecha de la última verificación de enlaces (sale de los datos), aviso de ubicaciones aproximadas y de cómo se deduce el país, y créditos del mapa.
  - En los seis idiomas.
  - Lienzo de Design: capturas nuevas y dos pantallas más con la ficha (escritorio y móvil).

### Estilo oscuro
- **Petición:** aplicar el estilo de una guía de referencia («Dimension»): oscuro, paneles flotantes y botones en píldora.
- **Hecho:**
  - Fondo casi negro, paneles grafito con esquinas redondeadas, bordes de 1 px y sin sombras. Letras DM Sans y Geist.
  - Cabecera flotante con un degradado de ámbar a cobalto detrás; es el único fondo de color.
  - Mapa oscuro: los mismos mapas de OpenStreetMap, en gris e invertidos por CSS. Grupos de receptores en blanco.
  - Lo que se aparta de la guía: se mantienen los tres colores por tipo de receptor, aclarados, porque son información; los textos grises son más claros para llegar a 4.5:1; y los tamaños siguen siendo de herramienta, no de portada.
  - Entre 900 y 1100 px la lista no enseña la localidad, para que quepan los nombres.

### Bienvenida
- **Petición:** un modal con un pequeño onboarding al llegar a la web por primera vez.
- **Hecho:**
  - Qué es un receptor SDR y tres pasos: encontrar uno, mirar su ficha y escuchar. En los seis idiomas.
  - La numeración de los pasos va a la izquierda (comentario en el lienzo).
  - Sale una sola vez por navegador; se vuelve a abrir con «cómo funciona», en el pie.
  - En teléfonos incluye el aviso de pantalla grande, para no enseñar dos mensajes.

- Lienzo de Design: capturas nuevas con el estilo oscuro y dos pantallas de bienvenida (escritorio y móvil).

### Arreglo de la verificación de enlaces
- **Detectado:** la pasada automática del 10 de diciembre falló al preparar el informe y no guardó sus resultados.
- **Causa:** al añadir la ficha cambió `ocultos()` en `csv_a_json.py`, pero no su uso en `informe_enlaces.py`.
- **Hecho:** corregida la llamada.

---

## Pendiente o descartado

- La revisión del chino y el japonés por una persona nativa.
- Las incidencias de datos que siguen abiertas están en `docs/REVISION_DATOS.md`.
