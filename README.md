# Ora

Morning coffee ratios, brew timers, and a daily reading. Works offline on iPhone once added to the Home Screen.

**Open it:** https://tyfrey-droid.github.io/ora/ in Safari, tap Share, then **Add to Home Screen**.

## What's inside
- **Ritual mode:** opening words, pick a brewer, measure, prepare (with the day's Scripture), timed brew (with a quotation), closing prayer.
- **Quick mode:** just the numbers and a timer.
- Brewers: Moccamaster (cups on the tank, grams, tablespoons, or Moccamaster scoops), pour over (1:16), AeroPress, French press, moka pot.
- 366 daily Scripture passages (World English Bible, with "the LORD" for the divine name), 100+ quotations and about 50 prayers, all public domain. Advent, Christmas, Lent, Easter and Pentecost are marked, and Ash Wednesday, Palm Sunday, Good Friday, Easter Day and Pentecost get their own readings.
- Add your own readings and keep favorites in Settings.

## Making changes
- App code: `src/` (`app.js`, `style.css`, `index.html`, `sw.js`)
- Readings: `content/readings.py` (quotations, prayers) and `content/verses.py` (Scripture by date; `verses.json` holds the text)
- Build: `python3 build.py 2026.11.24` writes the finished app to `docs/`. Change the version number every build so phones pick up the update.

GitHub Pages serves the `docs/` folder on `main`.
