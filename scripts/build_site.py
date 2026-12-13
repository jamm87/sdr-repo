#!/usr/bin/env python3
"""Build the published site in _site/: one page per language plus sitemap.xml.

Usage:  python3 scripts/csv_to_json.py && python3 scripts/build_site.py
Uses only the Python standard library.

index.html is the template and assets/i18n.js holds the texts. site.json holds the only
setting that depends on where the site lives: base_url.
"""
import html
import json
import pathlib
import re
import shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "_site"
REPO = "https://github.com/jamm87/sdr-repo"
# Folder of each language -> language tag (same as LANG_HTML in assets/i18n.js).
LANGUAGES = {"es": "es", "en": "en", "fr": "fr", "it": "it", "zh": "zh-Hans", "ja": "ja"}
OG_LOCALES = {"es": "es_ES", "en": "en_US", "fr": "fr_FR", "it": "it_IT", "zh": "zh_CN", "ja": "ja_JP"}
DEFAULT = "en"   # language of the static text at the root


def read_texts():
    """The TEXTS object of assets/i18n.js, converted to JSON."""
    source = (ROOT / "assets" / "i18n.js").read_text(encoding="utf-8")
    found = re.search(r"const TEXTS = (\{.*?\n  \});", source, re.S)
    if not found:
        raise SystemExit("TEXTS not found in assets/i18n.js")
    # Strings are skipped whole; outside them, keys are quoted and trailing commas removed.
    token = re.compile(r'("(?:\\.|[^"\\])*")|([A-Za-z_]\w*)(?=\s*:)|,(?=\s*[}\]])')
    literal = token.sub(lambda m: m[1] or (f'"{m[2]}"' if m[2] else ""), found[1])
    texts = json.loads(literal)
    if list(texts) != list(LANGUAGES):
        raise SystemExit(f"Languages in i18n.js {list(texts)} differ from {list(LANGUAGES)}")
    for code, entries in texts.items():
        odd = set(entries) ^ set(texts[DEFAULT])
        if odd:
            raise SystemExit(f"Keys missing or extra in '{code}': {sorted(odd)}")
    return texts


def fill(text, values):
    return re.sub(r"\{(\w+)\}", lambda m: values.get(m[1], m[0]), text)


def replace_once(page, pattern, new):
    page, count = re.subn(pattern, lambda m: new, page, count=1, flags=re.S)
    if count != 1:
        raise SystemExit(f"Not found in index.html: {pattern}")
    return page


def translate(page, t):
    """Write the texts into the elements marked with data-i18n, data-i18n-html and data-i18n-attr."""
    for kind, convert in (("data-i18n", lambda s: html.escape(s, quote=False)), ("data-i18n-html", str)):
        page = re.sub(
            rf'(<(\w+)\b[^<>]*\b{kind}="(\w+)"[^<>]*>)(.*?)(</\2>)',
            lambda m: m[1] + convert(t[m[3]]) + m[5], page, flags=re.S)

    def attributes(m):
        tag = m[0]
        for pair in m[1].split(","):
            name, key = pair.split(":")
            value = f'{name}="{html.escape(t[key])}"'
            # Set the attribute, or add it if the template does not have it yet (title of the close buttons).
            tag, count = re.subn(rf'(?<=\s){name}="[^"]*"', lambda _: value, tag)
            if not count:
                tag = f"{tag[:-1]} {value}>"
        return tag

    return re.sub(r'<\w+\b[^<>]*\bdata-i18n-attr="([^"]+)"[^<>]*>', attributes, page)


def footer(page, t, checked):
    def a(href, text):
        return f'<a href="{href}" rel="noopener">{text}</a>'

    author = fill(t["footer_author"], {
        "gh": a("https://github.com/jamm87", "@jamm87"),
        "source": a(REPO, t["footer_source"]),
        "changes": a(REPO + "/blob/main/CHANGELOG.md", t["footer_changes"]),
        "report": a(REPO + "/issues", t["footer_report"]),
    })
    data = fill(t["footer_data"], {
        "rx": a("https://rx-tx.info/table-sdr-points", "rx-tx.info"),
        "websdr": a("http://websdr.org/", "websdr.org"),
        "osm": a("https://www.openstreetmap.org/copyright", "OpenStreetMap"),
        "f": f'<span id="checked-date">{checked}</span>',
    })
    page = replace_once(page, r'<p class="footer-author">.*?</p>', f'<p class="footer-author">{author}</p>')
    return replace_once(page, r'<p class="footer-data">.*?</p>', f'<p class="footer-data">{data}</p>')


def seo(base, url, code, texts, verification):
    """Canonical, language alternates, social cards and structured data of one page."""
    t = texts[code]
    title, description = html.escape(t["page_title"]), html.escape(t["page_description"])
    image = base + "assets/social.png"
    lines = [f'<link rel="canonical" href="{url}">']
    lines += [f'<link rel="alternate" hreflang="{tag}" href="{base}{c}/">' for c, tag in LANGUAGES.items()]
    lines.append(f'<link rel="alternate" hreflang="x-default" href="{base}">')

    def og(prop, value):
        lines.append(f'<meta property="og:{prop}" content="{value}">')

    og("type", "website")
    og("site_name", html.escape(re.sub(r"<[^>]+>", "", texts[DEFAULT]["brand"])))
    og("title", title)
    og("description", description)
    og("url", url)
    og("locale", OG_LOCALES[code])
    for other, locale in OG_LOCALES.items():
        if other != code:
            og("locale:alternate", locale)
    og("image", image)
    og("image:width", "1200")
    og("image:height", "630")
    og("image:alt", title)
    lines += [
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:title" content="{title}">',
        f'<meta name="twitter:description" content="{description}">',
        f'<meta name="twitter:image" content="{image}">',
    ]
    if verification:
        lines.append(f'<meta name="google-site-verification" content="{html.escape(verification)}">')
    data = {
        "@context": "https://schema.org",
        "@graph": [
            {"@type": "WebSite", "@id": base + "#website", "url": base,
             "name": re.sub(r"<[^>]+>", "", texts[DEFAULT]["brand"]),
             "inLanguage": list(LANGUAGES.values()),
             "author": {"@type": "Person", "name": "jamm87", "url": "https://github.com/jamm87"}},
            {"@type": "CollectionPage", "@id": url + "#page", "url": url, "name": t["page_title"],
             "description": t["page_description"], "inLanguage": LANGUAGES[code],
             "isPartOf": {"@id": base + "#website"}, "primaryImageOfPage": image},
        ],
    }
    encoded = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    lines.append(f'<script type="application/ld+json">{encoded}</script>')
    return "\n  ".join(lines)


def build_page(template, base, texts, settings, checked, folder):
    """folder is "" for the root, which adapts to the visitor's language, or a language code."""
    code = folder or DEFAULT
    t = texts[code]
    up = "../" if folder else "./"
    url = base + (folder + "/" if folder else "")
    fixed = f' data-lang="{folder}"' if folder else ""

    page = replace_once(template, r'<html lang="en">', f'<html lang="{LANGUAGES[code]}"{fixed} data-root="{up}">')
    page = replace_once(page, r"<title>.*?</title>", f'<title>{html.escape(t["page_title"], quote=False)}</title>')
    page = replace_once(page, r'<meta name="description" content="[^"]*">',
                        f'<meta name="description" content="{html.escape(t["page_description"])}">')
    page = replace_once(page, r"<!-- seo -->",
                        seo(base, url, code, texts, settings.get("google_site_verification", "")))
    page = translate(page, t)
    page = footer(page, t, checked)
    # Plain links to every language, so that search engines can follow them.
    links = "".join(
        f'<a href="{up}{c}/" hreflang="{tag}" lang="{tag}"'
        f'{" aria-current=" + chr(34) + "page" + chr(34) if c == folder else ""}>{texts[c]["language_name"]}</a>'
        for c, tag in LANGUAGES.items())
    page = replace_once(page, r"<!-- languages -->", links)
    if folder:
        page = re.sub(r'\b(href|src)="assets/', r'\1="../assets/', page)
    return page


def main():
    settings = json.loads((ROOT / "site.json").read_text(encoding="utf-8"))
    base = settings["base_url"].rstrip("/") + "/"
    texts = read_texts()
    template = (ROOT / "index.html").read_text(encoding="utf-8")
    receivers = json.loads((ROOT / "data" / "receivers.json").read_text(encoding="utf-8"))
    checked = max((r["checked"] for r in receivers), default="")

    shutil.rmtree(OUTPUT, ignore_errors=True)
    shutil.copytree(ROOT / "assets", OUTPUT / "assets")
    (OUTPUT / "data").mkdir()
    for name in ("receivers.json", "receivers.csv"):
        shutil.copy(ROOT / "data" / name, OUTPUT / "data" / name)
    (OUTPUT / ".nojekyll").touch()

    folders = ["", *LANGUAGES]
    for folder in folders:
        target = OUTPUT / folder / "index.html"
        target.parent.mkdir(exist_ok=True)
        target.write_text(build_page(template, base, texts, settings, checked, folder),
                          encoding="utf-8", newline="\n")

    alternates = "".join(
        f'<xhtml:link rel="alternate" hreflang="{tag}" href="{base}{c}/"/>' for c, tag in LANGUAGES.items())
    alternates += f'<xhtml:link rel="alternate" hreflang="x-default" href="{base}"/>'
    lastmod = f"<lastmod>{checked}</lastmod>" if checked else ""
    urls = "\n".join(
        f"<url><loc>{base}{folder + '/' if folder else ''}</loc>{lastmod}{alternates}</url>" for folder in folders)
    (OUTPUT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
        f"{urls}\n</urlset>\n", encoding="utf-8", newline="\n")
    # Crawlers only read robots.txt at the root of a host: it counts once the site has its own domain.
    (OUTPUT / "robots.txt").write_text(
        f"User-agent: *\nAllow: /\n\nSitemap: {base}sitemap.xml\n", encoding="utf-8", newline="\n")
    print(f"{len(folders)} pages -> {OUTPUT.relative_to(ROOT)}/ (base URL {base})")


if __name__ == "__main__":
    main()
