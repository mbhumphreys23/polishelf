# Varnish Vault

A nail polish collection app you can install on your phone from GitHub Pages.

- The app itself (this page, its icons and fonts) is saved on the phone so it opens quickly.
- Photos load from this site only while you look at them. The app does not keep them. The last shop lists it loaded are kept, so they still open offline.
- Your collection is saved on the phone. Use the ≡ menu to save a backup file, or to restore one on a new phone.
- A new phone starts with no polishes. Opening the app with `?import=vault224`, or typing the code VAULT224 in Settings, offers to add the 224 polishes in `polishes.json` to whatever is there (`js/import.js`). That link has its own manifest, `manifest-import.webmanifest`; keep it like the main one except for `start_url`.
- `catalog/` holds each brand's shop list and photos, including shades that are no longer sold.

## Files

- `index.html`: the page itself. `css/app.css`: all the styles.
- `version.js`: the version number, in this one place. Raise it with every change, or phones keep the old copy.
- `sw.js`: keeps the app on the phone. A new file in `js/` or `css/` must be added to its `SHELL` list.
- `js/`, loaded in this order and sharing one set of names:
  - `core.js`: saving, backups, photos, colors, search, and `setHTML`, which redraws only what changed
  - `nav.js`: menu, back button, bottom bar, swiping
  - `collection.js`: the list. `home.js`: the home page. `explore.js`: Explore and its screens. `diary.js`: the mani diary, its photos and notes. `stats.js`: Stats. `plates.js`: stamping plates. `themes.js`: settings and themes
  - `nailphotos.js`: where the nail is in each polish's swatch photo. `realnail.js`: cuts that nail out for the layering lab and Try it on, lifts toppers off their photo, and draws a nail when there is no photo
  - `nails.js`: painted nails, drawn one at a time so the screen never freezes. `studio.js`: layering lab and designs
  - `detail.js`: one polish. `places.js`: where each bottle is kept (`loc` and `spot` on a polish). `shop.js`: Add, shop shades, wishlist. `scan.js`: the barcode scanner (`js/vendor/` holds the reader for phones without one: barcode-detector 3.2.6 and zxing-wasm 3.1.9, both MIT). `form.js`: the edit form. `colorcheck.js`: Check color
  - `guide.js`: the intro tour and the About screen. When a feature changes, update its words here
  - `achieve.js`: the secret achievements, what they unlock, and the app icons (each has its own `manifest-<icon>.webmanifest`; keep them like the main one except for `icons`)
  - `start.js`: starts the app and looks after updates. `tryon.js`: Try it on, loaded when first opened
- `img/t/` holds small copies of `img/` for lists. `pipeline/thumbs.py` makes them, and the nightly refresh runs it.
- `catalog/plates.json` lists Maniology's stamping plates, with photos in `plates/` and small ones in `plates/t/`. `pipeline/plates.py` makes them, and the nightly refresh runs it.
- `pipeline/refresh.sh` updates the shop lists. `catalog/barcodes.json` is the scanner's list, made by `pipeline/barcodes.py`; ILNP, Cirque Colors, Atomic Polish and Cracked Polish don't publish barcodes.
