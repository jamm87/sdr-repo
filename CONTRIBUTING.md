# Contributing

Thanks for helping to keep the directory useful. The easiest way is to [open an issue](https://github.com/jamm87/sdr-repo/issues/new/choose).

## Add or fix a receiver

Use the **Add or fix a receiver** form. If you prefer a pull request:

1. Edit only `data/receptores.csv`. The columns are explained in the [README](README.md#data-columns).
2. Change only the cells that need it, and don't reorder rows.
3. Don't guess. If a country, location or band is unknown, leave it empty.
4. Run `python3 scripts/validar_datos.py`. It must report 0 errors.
5. Don't edit `data/estado_enlaces.csv` or `data/receptores.json`: they are generated.

Only public receivers are listed. If you run one and want it removed, open an issue.

## Change the site

- It is plain HTML, CSS and JavaScript, with no build step. Please don't add one.
- Every new text needs its key in the six languages of `assets/i18n.js`.
- Keep it usable with a keyboard, with a text contrast of at least 4.5:1.
- Data comes from third parties: always escape it, and accept only `http(s)` links.
- Add an entry to `CHANGELOG.md`.

## License of contributions

The project uses the [PolyForm Noncommercial License 1.0.0](LICENSE.md). By contributing, you confirm the work is yours to share, and you allow the project owner to use and license it as part of the project, including under other terms.
