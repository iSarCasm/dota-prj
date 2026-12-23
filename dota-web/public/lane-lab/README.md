# Lane review versions

- `archive-01/` preserves the mockups as they existed when V5 became the base. It does not contain superseded revisions.
- `v5-base/` preserves the previous V5 base.
- `background-base/` is the current base, copied from Graph · Background with stacked, faded graphs that reveal progressively.
- Preserve all older versions and the current base. For each new iteration, copy `background-base/` into a fresh directory with its own HTML, JS and CSS. Keep Navy and Purple. Add links to the new version in `index.html`.

- All mockups share PNGs in `../lanes/` (portraits), `../lanes/mini/` (hero badges), and `../lanes/events/` (items and abilities). Image URLs resolve from the HTML page. Keep existing images unchanged so archived versions retain their appearance.
