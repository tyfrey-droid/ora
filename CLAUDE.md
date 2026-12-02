# Ora

Tyler's offline iPhone web app (PWA) for his morning coffee ritual: brew ratios, timers, and a daily Scripture reading, quotation, prayer and blessing. The name comes from *ora et labora*.

## Layout
- `src/`: app source (`app.js`, `style.css`, `index.html`, `sw.js`)
- `content/`: readings
  - `verses.py`: Scripture references by date; the text is in `verses.json`
  - `benedictions.json`: closing blessings
  - `readings.py`: quotations and prayers, all public domain
- `fonts/`: Literata and Atkinson Hyperlegible (OFL)
- `art/icon.svg` and `art/icon-1024.png`: app icon (cloister arch)
- `docs/`: **built output**, served by GitHub Pages. Don't edit by hand.

## Build
`python3 build.py <version>` (needs Pillow) writes a self-contained `docs/index.html` with fonts, CSS, JS and content inlined, plus `sw.js`, the manifest and icons.
Bump the version on every build, e.g. `2026.12.03`. The service worker's cache name comes from it, and that's how phones pick up updates.

## Publish (not done yet)
1. Create the public GitHub repo `tyfrey-droid/ora`.
2. Push `main`.
3. Turn on Pages from the `main` branch, `/docs` folder.
4. The app will be at https://tyfrey-droid.github.io/ora/. On iPhone: open it in Safari, then Share → Add to Home Screen.

## Notes
- Tyler is new to coding and mildly dyslexic. Keep explanations short and plain.
- Design direction: clean and minimal. Detailed design is still to come.
- Scripture is the World English Bible (public domain), with "the LORD" in place of "Yahweh". Only add public-domain quotations and prayers; Tyler can add copyrighted favorites himself in the app's Settings.
- The quick check is a local server plus a phone-sized browser: `python3 -m http.server -d docs`.
