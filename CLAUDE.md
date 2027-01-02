# Ora

Tyler's offline iPhone web app (PWA) for his morning coffee ritual: brew ratios, timers, and a daily Scripture reading, quotation, prayer and blessing. The name comes from *ora et labora*.

## Layout
- `src/`: app source (`app.js`, `style.css`, `index.html`, `sw.js`)
- `content/`: readings
  - `verses.py`: Scripture references by date; the text is in `verses.json`
  - `benedictions.json`: closing blessings
  - `readings.py`: quotations and prayers, all public domain
- `fonts/`: Literata and Atkinson Hyperlegible (OFL)
- `art/scenes.py`: draws the five outdoor scenes and their colors (light and dark). `build.py` runs it.
- `art/icon.svg` and `art/icon-1024.png`: app icon (cloister arch)
- `docs/`: **built output**, served by GitHub Pages. Don't edit by hand.

## Build
`python3 build.py <version>` (needs Pillow) writes a self-contained `docs/index.html` with fonts, CSS, JS and content inlined, plus `sw.js`, the manifest and icons.
Bump the version on every build, e.g. `2026.12.03`. The service worker's cache name comes from it, and that's how phones pick up updates.

## Publish
- Repo: https://github.com/tyfrey-droid/ora (public). Pages serves `main` → `/docs`.
- Live app: https://tyfrey-droid.github.io/ora/. On iPhone: open it in Safari, then Share → Add to Home Screen.
- To update: build with a new version, commit, `git push`. Pages rebuilds in about a minute.
- `gh` is installed at `~/.local/bin/gh` (not on PATH by default), logged in as tyfrey-droid.

## Notes
- Tyler is new to coding and mildly dyslexic. Keep explanations short and plain.
- Design direction: "Morning walk". A walk through a forest to a mountain lake, from before dawn (opening) to full morning (end). Nature only: no chapel or buildings. Mountains are soft and weathered, never sharp, with hills in front and a paler range behind.
- Words sit on open sky or dark ground, never over the trees. The land rests at the bottom of the page, and long readings push it down. On the brew page the sun is the timer.
- Changing pages moves you through the land: near trees slide past and the shorelines line up. Reduce Motion gets a simple fade. Dark theme shows the same scenes by moonlight.
- Keep plenty of empty space. At most one short reading per page (opening: quotation; brew: prayer; end: Scripture, or a blessing if Scripture is turned off). Original art only.
- Scripture is the World English Bible (public domain), with "the LORD" in place of "Yahweh". Only add public-domain quotations and prayers; Tyler can add copyrighted favorites himself in the app's Settings.
- The quick check is a local server plus a phone-sized browser: `python3 -m http.server -d docs`.
