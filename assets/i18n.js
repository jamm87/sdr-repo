/* Textos de la interfaz en seis idiomas. Se elige el del sistema y se puede cambiar en la cabecera.
   Los nombres de países los da el navegador (Intl.DisplayNames). */
(function () {
  "use strict";

  const TEXTOS = {
    es: {
      nombre_idioma: "Español",
      titulo: "Receptores SDR en línea — mapa y enlaces",
      descripcion: "Mapa y listado de receptores SDR públicos (WebSDR, KiwiSDR, OpenWebRX) de todo el mundo.",
      saltar: "Saltar al listado",
      marca: "Receptores <b>SDR</b>", marca_sub: "en línea",
      idioma: "Idioma",
      cargando: "Cargando…",
      aviso_titulo: "Mejor en pantalla grande.",
      aviso: "Los receptores SDR se manejan mal en un móvil; para escuchar, usa un ordenador o una tableta.",
      entendido: "Entendido",
      filtros_aria: "Filtros",
      buscar_ph: "Buscar nombre, lugar…", buscar_aria: "Buscar por nombre, lugar o enlace",
      filtros: "Filtros", filtros_n: "Filtros ({n})",
      pais_nombre: "País", pais_todos: "Todos los países", pais_varios: "{n} países", pais_buscar: "Buscar país",
      tipo_nombre: "Tipo", tipo_todos: "Todos los tipos", tipo_varios: "{n} tipos",
      banda_nombre: "Banda", banda_todos: "Todas las bandas", banda_varios: "{n} bandas",
      banda_modo: "Mostrar receptores con", modo_todas: "todas las bandas elegidas", modo_alguna: "alguna de ellas",
      solo_websdr: "Solo websdr.org", limpiar: "Limpiar filtros",
      sin_resultados: "Sin resultados", quitar: "Quitar selección", listo: "Listo",
      n_receptores: "{n} receptores",
      vista_aria: "Vista", vista_mixta: "Mapa y lista", vista_mapa: "Mapa", vista_lista: "Lista",
      mapa_aria: "Mapa de receptores. El listado contiene la misma información.",
      lista_titulo: "Listado de receptores",
      th_nombre: "Nombre", th_pais: "País", th_loc: "Localidad", th_tipo: "Tipo", th_bandas: "Bandas", th_ver: "Ver en el mapa",
      mostrar_mas: "Mostrar más",
      pie: "Datos: {rx} y {websdr} · ubicaciones aproximadas · el mapa se encuadra en tu país por la zona horaria, sin pedir tu ubicación · mapa © {osm}",
      nueva_pestana: " (se abre en otra pestaña)",
      grupo: "Grupo de {n} receptores: ampliar",
      leyenda: "Leyenda", mundo: "Mundo",
      rangos: "{r} en {n} rangos", ver_rangos: "Ver rangos", tambien_websdr: "También en websdr.org",
      contador: "{v} de {t} receptores", sin_ubicacion: " · {n} sin ubicación (solo en la lista)",
      ver_en_mapa: "Ver {x} en el mapa", sin_ubic: "Sin ubicación",
      dos_dedos: "Usa dos dedos para mover el mapa",
      error_datos: "No se pudieron cargar los datos ({e}).",
    },
    en: {
      nombre_idioma: "English",
      titulo: "Online SDR receivers — map and links",
      descripcion: "Map and list of public SDR receivers (WebSDR, KiwiSDR, OpenWebRX) around the world.",
      saltar: "Skip to the list",
      marca: "<b>SDR</b> receivers", marca_sub: "online",
      idioma: "Language",
      cargando: "Loading…",
      aviso_titulo: "Best on a large screen.",
      aviso: "SDR receivers are hard to use on a phone; to listen, use a computer or a tablet.",
      entendido: "Got it",
      filtros_aria: "Filters",
      buscar_ph: "Search name, place…", buscar_aria: "Search by name, place or link",
      filtros: "Filters", filtros_n: "Filters ({n})",
      pais_nombre: "Country", pais_todos: "All countries", pais_varios: "{n} countries", pais_buscar: "Search country",
      tipo_nombre: "Type", tipo_todos: "All types", tipo_varios: "{n} types",
      banda_nombre: "Band", banda_todos: "All bands", banda_varios: "{n} bands",
      banda_modo: "Show receivers with", modo_todas: "all selected bands", modo_alguna: "any of them",
      solo_websdr: "websdr.org only", limpiar: "Clear filters",
      sin_resultados: "No results", quitar: "Clear selection", listo: "Done",
      n_receptores: "{n} receivers",
      vista_aria: "View", vista_mixta: "Map and list", vista_mapa: "Map", vista_lista: "List",
      mapa_aria: "Receiver map. The list contains the same information.",
      lista_titulo: "List of receivers",
      th_nombre: "Name", th_pais: "Country", th_loc: "Location", th_tipo: "Type", th_bandas: "Bands", th_ver: "Show on map",
      mostrar_mas: "Show more",
      pie: "Data: {rx} and {websdr} · approximate locations · the map is centred on your country using your time zone, without asking for your location · map © {osm}",
      nueva_pestana: " (opens in a new tab)",
      grupo: "Group of {n} receivers: zoom in",
      leyenda: "Legend", mundo: "World",
      rangos: "{r} in {n} ranges", ver_rangos: "Show ranges", tambien_websdr: "Also on websdr.org",
      contador: "{v} of {t} receivers", sin_ubicacion: " · {n} without location (list only)",
      ver_en_mapa: "Show {x} on the map", sin_ubic: "No location",
      dos_dedos: "Use two fingers to move the map",
      error_datos: "The data could not be loaded ({e}).",
    },
    fr: {
      nombre_idioma: "Français",
      titulo: "Récepteurs SDR en ligne — carte et liens",
      descripcion: "Carte et liste des récepteurs SDR publics (WebSDR, KiwiSDR, OpenWebRX) du monde entier.",
      saltar: "Aller à la liste",
      marca: "Récepteurs <b>SDR</b>", marca_sub: "en ligne",
      idioma: "Langue",
      cargando: "Chargement…",
      aviso_titulo: "Mieux sur grand écran.",
      aviso: "Les récepteurs SDR sont peu pratiques sur un téléphone ; pour écouter, utilisez un ordinateur ou une tablette.",
      entendido: "Compris",
      filtros_aria: "Filtres",
      buscar_ph: "Chercher nom, lieu…", buscar_aria: "Chercher par nom, lieu ou lien",
      filtros: "Filtres", filtros_n: "Filtres ({n})",
      pais_nombre: "Pays", pais_todos: "Tous les pays", pais_varios: "{n} pays", pais_buscar: "Chercher un pays",
      tipo_nombre: "Type", tipo_todos: "Tous les types", tipo_varios: "{n} types",
      banda_nombre: "Bande", banda_todos: "Toutes les bandes", banda_varios: "{n} bandes",
      banda_modo: "Afficher les récepteurs avec", modo_todas: "toutes les bandes choisies", modo_alguna: "l’une d’elles",
      solo_websdr: "Seulement websdr.org", limpiar: "Effacer les filtres",
      sin_resultados: "Aucun résultat", quitar: "Tout décocher", listo: "OK",
      n_receptores: "{n} récepteurs",
      vista_aria: "Affichage", vista_mixta: "Carte et liste", vista_mapa: "Carte", vista_lista: "Liste",
      mapa_aria: "Carte des récepteurs. La liste contient les mêmes informations.",
      lista_titulo: "Liste des récepteurs",
      th_nombre: "Nom", th_pais: "Pays", th_loc: "Localité", th_tipo: "Type", th_bandas: "Bandes", th_ver: "Voir sur la carte",
      mostrar_mas: "Afficher plus",
      pie: "Données : {rx} et {websdr} · positions approximatives · la carte se centre sur votre pays d’après le fuseau horaire, sans demander votre position · carte © {osm}",
      nueva_pestana: " (s’ouvre dans un nouvel onglet)",
      grupo: "Groupe de {n} récepteurs : zoomer",
      leyenda: "Légende", mundo: "Monde",
      rangos: "{r} en {n} plages", ver_rangos: "Voir les plages", tambien_websdr: "Aussi sur websdr.org",
      contador: "{v} sur {t} récepteurs", sin_ubicacion: " · {n} sans position (liste seulement)",
      ver_en_mapa: "Voir {x} sur la carte", sin_ubic: "Sans position",
      dos_dedos: "Utilisez deux doigts pour déplacer la carte",
      error_datos: "Impossible de charger les données ({e}).",
    },
    it: {
      nombre_idioma: "Italiano",
      titulo: "Ricevitori SDR online — mappa e link",
      descripcion: "Mappa ed elenco dei ricevitori SDR pubblici (WebSDR, KiwiSDR, OpenWebRX) di tutto il mondo.",
      saltar: "Vai all’elenco",
      marca: "Ricevitori <b>SDR</b>", marca_sub: "online",
      idioma: "Lingua",
      cargando: "Caricamento…",
      aviso_titulo: "Meglio su schermo grande.",
      aviso: "I ricevitori SDR sono scomodi da usare sul telefono; per ascoltare, usa un computer o un tablet.",
      entendido: "Ho capito",
      filtros_aria: "Filtri",
      buscar_ph: "Cerca nome, luogo…", buscar_aria: "Cerca per nome, luogo o link",
      filtros: "Filtri", filtros_n: "Filtri ({n})",
      pais_nombre: "Paese", pais_todos: "Tutti i paesi", pais_varios: "{n} paesi", pais_buscar: "Cerca paese",
      tipo_nombre: "Tipo", tipo_todos: "Tutti i tipi", tipo_varios: "{n} tipi",
      banda_nombre: "Banda", banda_todos: "Tutte le bande", banda_varios: "{n} bande",
      banda_modo: "Mostra ricevitori con", modo_todas: "tutte le bande scelte", modo_alguna: "almeno una",
      solo_websdr: "Solo websdr.org", limpiar: "Azzera filtri",
      sin_resultados: "Nessun risultato", quitar: "Deseleziona", listo: "Fatto",
      n_receptores: "{n} ricevitori",
      vista_aria: "Vista", vista_mixta: "Mappa ed elenco", vista_mapa: "Mappa", vista_lista: "Elenco",
      mapa_aria: "Mappa dei ricevitori. L’elenco contiene le stesse informazioni.",
      lista_titulo: "Elenco dei ricevitori",
      th_nombre: "Nome", th_pais: "Paese", th_loc: "Località", th_tipo: "Tipo", th_bandas: "Bande", th_ver: "Vedi sulla mappa",
      mostrar_mas: "Mostra altri",
      pie: "Dati: {rx} e {websdr} · posizioni approssimative · la mappa si centra sul tuo paese in base al fuso orario, senza chiedere la tua posizione · mappa © {osm}",
      nueva_pestana: " (si apre in una nuova scheda)",
      grupo: "Gruppo di {n} ricevitori: ingrandisci",
      leyenda: "Legenda", mundo: "Mondo",
      rangos: "{r} in {n} intervalli", ver_rangos: "Vedi intervalli", tambien_websdr: "Anche su websdr.org",
      contador: "{v} di {t} ricevitori", sin_ubicacion: " · {n} senza posizione (solo nell’elenco)",
      ver_en_mapa: "Vedi {x} sulla mappa", sin_ubic: "Senza posizione",
      dos_dedos: "Usa due dita per spostare la mappa",
      error_datos: "Impossibile caricare i dati ({e}).",
    },
    zh: {
      nombre_idioma: "中文",
      titulo: "在线 SDR 接收机 — 地图和链接",
      descripcion: "全球公共 SDR 接收机（WebSDR、KiwiSDR、OpenWebRX）的地图和列表。",
      saltar: "跳到列表",
      marca: "<b>SDR</b> 接收机", marca_sub: "在线",
      idioma: "语言",
      cargando: "正在加载…",
      aviso_titulo: "建议使用大屏幕。",
      aviso: "SDR 接收机在手机上不便操作；收听时请使用电脑或平板。",
      entendido: "知道了",
      filtros_aria: "筛选",
      buscar_ph: "搜索名称、地点…", buscar_aria: "按名称、地点或链接搜索",
      filtros: "筛选", filtros_n: "筛选（{n}）",
      pais_nombre: "国家/地区", pais_todos: "所有国家/地区", pais_varios: "{n} 个国家/地区", pais_buscar: "搜索国家/地区",
      tipo_nombre: "类型", tipo_todos: "所有类型", tipo_varios: "{n} 种类型",
      banda_nombre: "波段", banda_todos: "所有波段", banda_varios: "{n} 个波段",
      banda_modo: "显示接收机：", modo_todas: "包含所有所选波段", modo_alguna: "包含其中任一波段",
      solo_websdr: "仅 websdr.org", limpiar: "清除筛选",
      sin_resultados: "无结果", quitar: "取消选择", listo: "完成",
      n_receptores: "{n} 台接收机",
      vista_aria: "视图", vista_mixta: "地图和列表", vista_mapa: "地图", vista_lista: "列表",
      mapa_aria: "接收机地图。列表包含相同的信息。",
      lista_titulo: "接收机列表",
      th_nombre: "名称", th_pais: "国家/地区", th_loc: "地点", th_tipo: "类型", th_bandas: "波段", th_ver: "在地图上查看",
      mostrar_mas: "显示更多",
      pie: "数据：{rx} 和 {websdr} · 位置为近似值 · 地图根据时区定位到你的国家，不会请求你的位置 · 地图 © {osm}",
      nueva_pestana: "（在新标签页中打开）",
      grupo: "{n} 台接收机：放大",
      leyenda: "图例", mundo: "全球",
      rangos: "{r}，共 {n} 段", ver_rangos: "查看频段", tambien_websdr: "也在 websdr.org 上",
      contador: "{v} / {t} 台接收机", sin_ubicacion: " · {n} 台无位置（仅在列表中）",
      ver_en_mapa: "在地图上查看 {x}", sin_ubic: "无位置",
      dos_dedos: "用两根手指移动地图",
      error_datos: "无法加载数据（{e}）。",
    },
    ja: {
      nombre_idioma: "日本語",
      titulo: "オンライン SDR 受信機 — 地図とリンク",
      descripcion: "世界中の公開 SDR 受信機（WebSDR、KiwiSDR、OpenWebRX）の地図と一覧。",
      saltar: "一覧へ移動",
      marca: "<b>SDR</b> 受信機", marca_sub: "オンライン",
      idioma: "言語",
      cargando: "読み込み中…",
      aviso_titulo: "大きな画面がおすすめです。",
      aviso: "SDR 受信機はスマートフォンでは操作しにくいため、パソコンかタブレットで聴いてください。",
      entendido: "OK",
      filtros_aria: "絞り込み",
      buscar_ph: "名前・場所で検索…", buscar_aria: "名前、場所、リンクで検索",
      filtros: "絞り込み", filtros_n: "絞り込み（{n}）",
      pais_nombre: "国・地域", pais_todos: "すべての国・地域", pais_varios: "{n} か国・地域", pais_buscar: "国・地域を検索",
      tipo_nombre: "種類", tipo_todos: "すべての種類", tipo_varios: "{n} 種類",
      banda_nombre: "バンド", banda_todos: "すべてのバンド", banda_varios: "{n} バンド",
      banda_modo: "表示する受信機：", modo_todas: "選んだバンドをすべて含む", modo_alguna: "いずれかを含む",
      solo_websdr: "websdr.org のみ", limpiar: "条件をクリア",
      sin_resultados: "該当なし", quitar: "選択を解除", listo: "完了",
      n_receptores: "{n} 台",
      vista_aria: "表示", vista_mixta: "地図と一覧", vista_mapa: "地図", vista_lista: "一覧",
      mapa_aria: "受信機の地図。一覧にも同じ情報があります。",
      lista_titulo: "受信機一覧",
      th_nombre: "名前", th_pais: "国・地域", th_loc: "場所", th_tipo: "種類", th_bandas: "バンド", th_ver: "地図で見る",
      mostrar_mas: "さらに表示",
      pie: "データ：{rx}、{websdr} · 位置はおおよそ · 地図はタイムゾーンからあなたの国を表示し、位置情報は求めません · 地図 © {osm}",
      nueva_pestana: "（新しいタブで開きます）",
      grupo: "{n} 台のグループ：拡大",
      leyenda: "凡例", mundo: "世界",
      rangos: "{r}（{n} 区間）", ver_rangos: "区間を表示", tambien_websdr: "websdr.org にも掲載",
      contador: "{t} 台中 {v} 台", sin_ubicacion: " · 位置不明 {n} 台（一覧のみ）",
      ver_en_mapa: "{x} を地図で見る", sin_ubic: "位置不明",
      dos_dedos: "地図は 2 本指で動かします",
      error_datos: "データを読み込めませんでした（{e}）。",
    },
  };
  const IDIOMAS = Object.keys(TEXTOS);
  const LANG_HTML = { es: "es", en: "en", fr: "fr", it: "it", zh: "zh-Hans", ja: "ja" };

  // Primero el elegido en la página; si no, el del sistema; si no está entre los seis, inglés.
  function elegir() {
    try { const g = localStorage.getItem("idioma"); if (TEXTOS[g]) return g; } catch (e) { /* sin almacenamiento */ }
    for (const l of navigator.languages || [navigator.language]) {
      const base = String(l || "").toLowerCase().split("-")[0];
      if (TEXTOS[base]) return base;
    }
    return "en";
  }
  const idioma = elegir();
  const dic = TEXTOS[idioma];

  // t("contador", {v: 3, t: 10}) -> "3 de 10 receptores"
  function t(clave, vars) {
    const s = dic[clave] ?? TEXTOS.es[clave] ?? clave;
    return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m)) : s;
  }

  /* Textos fijos de la página: data-i18n (texto), data-i18n-html (marcado propio, nunca datos de terceros)
     y data-i18n-attr="placeholder:clave,aria-label:clave". */
  document.documentElement.lang = LANG_HTML[idioma];
  document.title = t("titulo");
  document.querySelector('meta[name="description"]')?.setAttribute("content", t("descripcion"));
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
    el.dataset.i18nAttr.split(",").forEach((par) => { const [a, k] = par.split(":"); el.setAttribute(a, t(k)); });
  });
  const pie = document.getElementById("pie");
  if (pie) {
    const a = (href, txt) => `<a href="${href}" rel="noopener">${txt}</a>`;
    pie.innerHTML = t("pie", {
      rx: a("https://rx-tx.info/table-sdr-points", "rx-tx.info"),
      websdr: a("http://websdr.org/", "websdr.org"),
      osm: a("https://www.openstreetmap.org/copyright", "OpenStreetMap"),
    });
  }

  const selector = document.getElementById("idioma");
  if (selector) {
    selector.innerHTML = IDIOMAS.map((c) =>
      `<option value="${c}" lang="${LANG_HTML[c]}"${c === idioma ? " selected" : ""}>${TEXTOS[c].nombre_idioma}</option>`).join("");
    selector.addEventListener("change", () => {
      try { localStorage.setItem("idioma", selector.value); } catch (e) { /* sin almacenamiento */ }
      location.reload();   // los filtros siguen en la URL
    });
  }

  window.SDR_I18N = { idioma, locale: LANG_HTML[idioma], t };
})();
