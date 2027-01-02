"""Build Ora into dist/: one self-contained index.html + service worker + icons."""
import json, base64, sys, os, shutil, datetime
from PIL import Image
sys.path.insert(0, 'content')
from readings import QUOTES, PRAYERS, OPENING, CLOSING
sys.path.insert(0, 'art')
from scenes import scenes
ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ROOT, 'docs')  # GitHub Pages serves this folder
VERSION = sys.argv[1] if len(sys.argv) > 1 else datetime.date.today().strftime('%Y.%m.%d')
FONTDIR = os.path.join(ROOT, 'fonts')
def b64(p): return base64.b64encode(open(p, 'rb').read()).decode()
fonts = f"""@font-face{{font-family:"Literata";font-style:normal;font-weight:200 900;font-display:swap;
src:url(data:font/woff2;base64,{b64(FONTDIR+'/literata-latin-opsz-normal.woff2')}) format("woff2");}}
@font-face{{font-family:"Atkinson";font-style:normal;font-weight:400;font-display:swap;
src:url(data:font/woff2;base64,{b64(FONTDIR+'/atkinson-hyperlegible-latin-400-normal.woff2')}) format("woff2");}}
@font-face{{font-family:"Atkinson";font-style:normal;font-weight:700;font-display:swap;
src:url(data:font/woff2;base64,{b64(FONTDIR+'/atkinson-hyperlegible-latin-700-normal.woff2')}) format("woff2");}}"""
verses = json.load(open('content/verses.json'))
bene = json.load(open("content/benedictions.json"))
content = {"verses": verses, "benedictions": bene, "quotes": QUOTES, "prayers": PRAYERS, "opening": OPENING, "closing": CLOSING}
content_js = "window.ORA_CONTENT=" + json.dumps(content, ensure_ascii=False, separators=(',', ':')) + ";"
scenes_html, scenes_css = scenes()
html = open('src/index.html').read()
html = (html.replace('/*FONTS*/', fonts).replace('/*CSS*/', open('src/style.css').read() + scenes_css).replace('<!--SCENES-->', scenes_html)
            .replace('/*VERSION*/', VERSION).replace('/*CONTENT*/', content_js.replace('</', '<\\/'))
            .replace('/*JS*/', open('src/app.js').read()))
os.chdir(ROOT)
if os.path.exists(DIST): shutil.rmtree(DIST)
os.makedirs(DIST + '/icons')
open(DIST + '/index.html', 'w').write(html)
open(DIST + '/sw.js', 'w').write(open('src/sw.js').read().replace('/*VERSION*/', VERSION))
manifest = {"name": "Ora", "short_name": "Ora", "description": "Morning coffee ratios, brew timers, and a daily reading.",
            "start_url": "./", "scope": "./", "display": "standalone", "orientation": "portrait",
            "background_color": "#14233A", "theme_color": "#14233A",
            "icons": [{"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
                      {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}]}
json.dump(manifest, open(DIST + '/manifest.webmanifest', 'w'), indent=2)
src = Image.open('art/icon-1024.png').convert('RGB')
for name, size in [('apple-touch-icon', 180), ('icon-192', 192), ('icon-512', 512)]:
    src.resize((size, size), Image.LANCZOS).save(f'{DIST}/icons/{name}.png', optimize=True)
open(DIST + '/.nojekyll', 'w').write('')
print('built', VERSION, f'{len(html)//1024} KB', len(verses), 'verses', len(QUOTES), 'quotes', len(PRAYERS), 'prayers')
