"""Draws Ora's five outdoor scenes: a forest walk to a mountain lake, from before dawn to full morning.

build.py calls scenes() and puts the result behind the app's text. Everything is original and made of plain shapes,
so it works offline. Coordinates are for a 390 x 844 phone. The app scales them to the screen with the CSS unit --u.
Each layer is its own small picture, so the phone can slide it smoothly when the screen changes.
"""
import math, random, re
W, H = 390, 844
f = lambda v: ('%.1f' % v).rstrip('0').rstrip('.')

# ---------- shapes ----------
def hill(seed, y, amp, n=6, close=H+4):
    """A rolling ridge. Returns its outline and a function giving the ground height at x."""
    r = random.Random(seed); xs = [-40+i*(W+80)/n for i in range(n+1)]; ys = [y+r.uniform(-amp, amp) for _ in xs]
    def at(x):
        x = min(max(x, xs[0]), xs[-1]); i = min(int((x-xs[0])/(xs[1]-xs[0])), n-1); t = (x-xs[i])/(xs[i+1]-xs[i])
        return ys[i]+(ys[i+1]-ys[i])*(3*t*t-2*t**3)
    d = f'M{f(xs[0])} {f(ys[0])}'
    for i in range(n):
        m = (xs[i]+xs[i+1])/2; d += f'C{f(m)} {f(ys[i])} {f(m)} {f(ys[i+1])} {f(xs[i+1])} {f(ys[i+1])}'
    return d+f'V{close}H-40Z', at
def mountains(seed, base, tops, col, lit=None, rough=1):
    """A weathered range. tops: (x, y, slope). Slopes ease out toward the foot, and noise breaks up every ridge."""
    r = random.Random(seed); waves = [(r.uniform(0, 6.3), wl, a) for wl, a in ((74, 3.2), (37, 2.2), (19, 1.5), (9.5, .8))]
    noise = lambda x: rough*sum(a*math.sin(x/w*6.283+p+1.3*math.sin(x/w*2.1+p)) for p, w, a in waves)
    def height(x):
        v = 0
        for tx, ty, s in tops:
            h = base-ty; d = math.sqrt((x-tx)**2+64)-8; v = max(v, h*math.exp(-d*s/h))
        return v
    P = [(x, base-height(x)-noise(x)*min(1, height(x)/30)) for x in range(-40, W+46, 5)]
    o = f'<path fill="{col}" d="M-40 {base+6}L'+' '.join(f'{x} {f(y)}' for x, y in P)+f'V{base+6}Z"/>'
    if not lit: return o
    d = ''
    for tx, ty, s in tops:      # a softly lit face on the right of each summit
        near = [i for i, (x, y) in enumerate(P) if abs(x-tx) <= 14]
        if not near: continue
        i = j = min(near, key=lambda k: P[k][1]); h = base-P[i][1]
        while j < len(P)-1 and P[j][1] < base-h*.62 and j-i < 9: j += 1
        edge = P[i:j+1]; (x0, y0), (x1, y1) = edge[0], edge[-1]; low = y0+h*.46; back = []
        for k in range(1, 7):
            t = k/7; bx = x1+(x0-x1)*t
            by = y1+(low-y1)*math.sin(min(1, t*1.5)*1.57) if t < .67 else low+(y0-low)*((t-.67)/.33)
            back.append((bx+r.uniform(-3, 3), by+r.uniform(-4, 4)*(1-t*.5)))
        d += 'M'+'L'.join(f'{f(a)} {f(b)}' for a, b in edge+back)+'Z'
    return o+f'<path fill="{lit}" d="{d}"/>'
def pine(x, y, h, r):
    w = h*.2; d = f'M{f(x)} {f(y-h)}'; right = []; left = []
    for k in range(1, 5):
        yy = y-h+h*.9*k/4; ww = w*(.3+.7*k/4)*r.uniform(.9, 1.1)
        right.append(f'L{f(x+ww)} {f(yy)}L{f(x+ww*.5)} {f(yy-h*.03)}'); left.append(f'L{f(x-ww*.5)} {f(yy-h*.03)}L{f(x-ww)} {f(yy)}')
    return d+''.join(right)+f'L{f(x+h*.02)} {f(y+3)}H{f(x-h*.02)}'+''.join(reversed(left))+'Z'
def grove(at, spans, hmin, hmax, seed, step=.24):
    """Pines along a ridge, smaller toward the ends of each span."""
    r = random.Random(seed); d = ''
    for a, b in spans:
        x = a
        while x < b:
            e = min(1, (min(x-a, b-x)+6)/((b-a)/2+6)); h = (hmin+(hmax-hmin)*e)*r.uniform(.75, 1.1)
            d += pine(x, at(x)+3, h, r); x += h*step*r.uniform(.8, 1.5)
    return f'<path d="{d}"/>'
def roll(seed, y, amp, col, n=3, close=H+4): return f'<path fill="{col}" d="{hill(seed, y, amp, n, close)[0]}"/>'
def wood(seed, y, amp, col, spans, h0, h1, n=4, tree_seed=None, step=.2):
    d, at = hill(seed, y, amp, n); return f'<g fill="{col}"><path d="{d}"/>{grove(at, spans, h0, h1, tree_seed or seed, step)}</g>'
def shore(y, lift, h0, h1, seed, col): return f'<g fill="{col}"><rect y="{y-lift}" width="{W}" height="{lift}"/>{grove(lambda x: y-2, [(-20, 410)], h0, h1, seed, .2)}</g>'
def trail(pts, col):
    """pts: (x, y, width) from far to near. An S-curve that widens as it comes closer."""
    def side(k, rev):
        q = [(x+k*w/2, y) for x, y, w in pts]; q = q[::-1] if rev else q; o = ''
        for (x0, y0), (x1, y1) in zip(q, q[1:]): m = (y0+y1)/2; o += f'C{f(x0)} {f(m)} {f(x1)} {f(m)} {f(x1)} {f(y1)}'
        return q[0], o
    (a, b), l = side(-1, False); (c, d), r = side(1, True)
    return f'<path fill="{col}" d="M{f(a)} {f(b)}{l}L{f(c)} {f(d)}{r}Z"/>'
def reeds(x0, x1, at, h, n, col, seed):
    r = random.Random(seed); o = c = ''
    for _ in range(n):
        x = r.uniform(x0, x1); hh = h*r.uniform(.55, 1.1); b = r.uniform(-.22, .22)*hh; y = at(x)+4
        o += f'M{f(x)} {f(y)}Q{f(x)} {f(y-hh*.6)} {f(x+b)} {f(y-hh)}'
        if r.random() < .35: c += f'<rect x="{f(x+b-1.9)}" y="{f(y-hh-2)}" width="3.8" height="11" rx="1.9" transform="rotate({f(b)} {f(x+b)} {f(y-hh)})"/>'
    return f'<path d="{o}" fill="none" stroke="{col}" stroke-width="1.7" stroke-linecap="round"/><g fill="{col}">{c}</g>'
def ripples(y0, y1, n, col, seed, o=.5):
    r = random.Random(seed); out = ''
    for i in range(n):
        t = (i+.5)/n; y = y0+(y1-y0)*t**1.3; w = (14+46*t)*r.uniform(.6, 1.3); x = r.uniform(10, 380-w)
        out += f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(.8+1.1*t)}" rx="1" opacity="{f(o*r.uniform(.5, 1))}"/>'
    return f'<g fill="{col}">{out}</g>'
def duck(x, y, s, col): return f'<g transform="translate({x} {y}) scale({s})"><path fill="{col}" d="M-14 -4C-10 -2 -7 -7 0 -7C4 -7 6 -8 6 -12C6 -17 13 -18 14 -13L19 -12L14 -10.5C13 -7 14 -4 12 -1C10 1 -8 1 -11 -1Z"/><path d="M-16 3H18M-26 6.5H6" stroke="#F4F7EC" stroke-opacity=".7" stroke-width="1.2" stroke-linecap="round"/></g>'
def bird(x, y, s, col): return f'<path d="M{f(x-9*s)} {f(y-3*s)}Q{f(x-4*s)} {f(y-6*s)} {x} {y}Q{f(x+4*s)} {f(y-6*s)} {f(x+9*s)} {f(y-3*s)}" fill="none" stroke="{col}" stroke-width="1.6" stroke-linecap="round"/>'
def fade(pid, y, h, col, o):
    """Haze that thickens toward the foot of a layer."""
    return f'<linearGradient id="{pid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{col}" stop-opacity="0"/><stop offset="1" stop-color="{col}" stop-opacity="{o}"/></linearGradient><rect y="{y}" width="{W}" height="{h}" fill="url(#{pid})"/>'
def mist(pid, y, col, o, h=34, w=250):
    return f'<radialGradient id="{pid}"><stop offset="0" stop-color="{col}" stop-opacity="{o}"/><stop offset=".55" stop-color="{col}" stop-opacity="{f(o*.6)}"/><stop offset="1" stop-color="{col}" stop-opacity="0"/></radialGradient><ellipse cx="170" cy="{y}" rx="{w}" ry="{h}" fill="url(#{pid})"/>'
def lake(pid, y, h, top, bot, land, mirror=.55):
    """land is drawn above the waterline y, then again upside down in the water."""
    return f'''<linearGradient id="{pid}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/><stop offset="1" stop-color="{bot}"/></linearGradient><clipPath id="{pid}c"><rect y="{y}" width="{W}" height="{h}"/></clipPath>
<g id="{pid}m">{land}</g><rect x="-40" y="{y}" width="{W+80}" height="{h}" fill="url(#{pid}w)"/><g clip-path="url(#{pid}c)" opacity="{mirror}"><use href="#{pid}m" transform="translate(0 {2*y}) scale(1 -1)"/></g>'''

# ---------- putting a scene together ----------
def layer(cls, y0, y1, body, under=None):
    """One sliding picture covering y0 to y1. under: a color that carries on below it."""
    u = f'<i style="top:100%;background:{under}"></i>' if under else ''
    return f'<div class="layer {cls}" style="top:calc({y0}*var(--u));height:calc({y1-y0}*var(--u))"><svg viewBox="0 {y0} {W} {y1-y0}">{body}</svg>{u}</div>'
def scene(name, horizon, sky, layers, from_top=False, ground=None):
    """Most scenes rest on the bottom of the page. from_top scenes hang from the top, with open ground below."""
    at = (lambda y: f'calc({f(y)}*var(--u) + var(--lower))') if from_top else (lambda y: f'calc(100% - {f(H-y)}*var(--u) + var(--drop))')
    stops = ','.join(f'{c} {at(o*H)}' for o, c in sky)
    g = f'<div class="ground" style="top:calc({ground[0]}*var(--u) + var(--lower));background:{ground[1]}"></div>' if ground else ''
    return f'<div class="scene" data-scene="{name}" data-horizon="{horizon}"{" data-top" if from_top else ""}><div class="sky" style="background:linear-gradient({stops})"></div><div class="land">{"".join(layers)}</div>{g}</div>'

def opening():
    r = random.Random(5); pts = [(r.uniform(6, 384), r.uniform(20, 440)) for _ in range(300)]
    pts = [(x, y) for x, y in pts if not (y > 48 and 20 < x < 366)]
    stars = ''.join(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r.choice([.7, .8, 1, 1.3]))}" opacity="{f(r.uniform(.35, .9))}"/>' for x, y in pts)
    return scene('opening', 650, [(0, '#14233A'), (.3, '#1F3853'), (.5, '#52698A'), (.6, '#B98F96'), (.68, '#F0B48C')], [
        layer('still', 0, 470, f'<g fill="#F3EFE2">{stars}</g><path fill="#FBEBCB" d="M322 436A13 13 0 1 0 336 456A15 15 0 0 1 322 436Z"/>'),
        layer('far', 495, 650, mountains(5, 620, [(30, 532, .55), (108, 514, .6), (238, 505, .6), (300, 524, .55), (392, 512, .5)], '#9A8CA2', None, .8)
              + mountains(12, 640, [(-10, 548, .55), (70, 560, .55), (166, 520, .53), (212, 546, .53), (330, 540, .55)], '#62759A', '#717CA0') + fade('o1', 520, 130, '#E3A98F', .55)),
        layer('mid', 590, 760, roll(37, 606, 14, '#566B8F', close=760) + wood(11, 630, 12, '#455A7C', [(-20, 410)], 10, 22) + fade('o2', 600, 90, '#6E7F98', .5)
              + wood(23, 676, 12, '#2C4160', [(-20, 172), (226, 410)], 26, 60, 4, 8, .22)),
        layer('drift', 670, 742, mist('o3', 706, '#8C9AB0', .6)),
        layer('near', 600, H, wood(4, 742, 10, '#121F33', [(-26, 96), (286, 416)], 56, 136, 3, 9, .26)
              + trail([(200, 690, 3), (226, 712, 7), (176, 744, 16), (214, 800, 46), (150, 860, 96)], '#5C6C86'), '#121F33')])

def method():
    return scene('method', 650, [(0, '#AEC0CD'), (.3, '#D2CBD3'), (.52, '#F0CFC2'), (.68, '#FADDB6')], [
        layer('far', 510, 660, mountains(21, 630, [(20, 544, .5), (132, 530, .55), (214, 552, .55), (318, 522, .5), (372, 540, .55)], '#DFC3C4', None, .8)
              + mountains(31, 640, [(-20, 566, .5), (84, 560, .48), (128, 574, .5), (246, 546, .52), (352, 574, .5)], '#BBA6B6', '#C8AFB9') + fade('c1', 560, 100, '#F8D9C0', .75)),
        layer('mid', 600, 780, roll(44, 616, 12, '#AC9CAF', close=780) + wood(31, 640, 12, '#948CA5', [(-20, 410)], 14, 34) + fade('c2', 640, 90, '#B9A5B2', .5)
              + wood(42, 694, 10, '#5D6884', [(-20, 160), (214, 410)], 44, 96, 4, 12, .22)),
        layer('drift', 684, 764, mist('c3', 724, '#E6CFCB', .75, 38)),
        layer('near', 590, H, wood(8, 770, 10, '#26344D', [(-30, 104), (276, 420)], 90, 190, 3, 15, .24)
              + trail([(188, 706, 4), (166, 728, 9), (222, 764, 24), (166, 812, 56), (214, 870, 110)], '#A18D9A'), '#26344D')])

def measure():
    wl = 708
    land = (mountains(41, 690, [(24, 636, .48), (150, 620, .5), (226, 640, .5), (308, 616, .5), (384, 634, .5)], '#E9C9AB', None, .7)
            + mountains(52, wl, [(-16, 650, .5), (62, 658, .48), (190, 636, .5), (236, 654, .5), (346, 646, .5)], '#D0AE9E', '#DAB8A4', .8)
            + roll(58, 682, 7, '#B99C97', 3, wl) + roll(63, 692, 6, '#A38E95', 3, wl) + shore(wl, 5, 8, 20, 5, '#877D8C'))
    return scene('measure', wl, [(0, '#C6D5D9'), (.4, '#EADFD3'), (.72, '#F9DDB0'), (.82, '#FBD08C')], [
        layer('still', 600, 660, '<circle class="lamp" cx="88" cy="630" r="24" fill="#FFF4D2"/>'),
        layer('mid', 600, 770, lake('m', wl, 62, '#F9DDAA', '#D9B9A0', land, .5), '#D9B9A0'),
        layer('drift', 708, 752, ripples(712, 750, 8, '#FFF6DC', 3, .8)),
        layer('near', 620, H, wood(17, 752, 8, '#3B4A5E', [(-26, 92), (282, 416)], 46, 124, 3, 6), '#3B4A5E')])

def brew():
    wl = 432; d, at = hill(19, 508, 6, 3)
    land = (mountains(61, wl, [(-10, 388, .4), (104, 376, .4), (170, 394, .4), (276, 378, .4), (372, 370, .4)], '#DBDBBB', None, .6)
            + mountains(72, wl, [(20, 402, .4), (140, 392, .4), (232, 398, .4), (330, 378, .45), (408, 392, .4)], '#B4C1B1', '#BFC9B4', .7)
            + roll(75, 410, 6, '#98B09F', 3, wl) + roll(83, 419, 5, '#7C9C8C', 3, wl) + shore(wl, 4, 7, 18, 5, '#5F8577'))
    glint = ''.join(f'<rect x="{f(-w/2+o)}" y="{y}" width="{w}" height="2.2" rx="1.1"/>' for y, w, o in
                    [(437, 20, 0), (443, 30, 2), (449, 24, -4), (456, 40, 3), (463, 30, -3), (470, 48, 2), (478, 34, 5), (487, 54, -3), (496, 38, 2)])
    return scene('brew', wl, [(0, '#B5D5DE'), (.2, '#DCE6DC'), (.4, '#FBE3AE'), (.5, '#FBD58E')], [
        layer('still', 90, 432, '<path class="sunpath" d="M43 400V286A152 152 0 0 1 347 286V400"/><g id="sun-steps"></g>'
              '<radialGradient id="sun-glow"><stop class="lamp" offset=".3" stop-color="#FFE9A8" stop-opacity=".95"/><stop class="lamp" offset="1" stop-color="#FFE3A0" stop-opacity="0"/></radialGradient>'
              '<g id="sun" transform="translate(43 378)"><circle r="42" fill="url(#sun-glow)"/><circle class="lamp" r="17" fill="#FFF8DF"/><circle class="lamp" r="17" fill="none" stroke="#E58F2E" stroke-width="3"/></g>'),
        layer('mid', 360, 520, lake('b', wl, 88, '#F7DDA0', '#7FA79C', land), '#7FA79C'),
        layer('drift', 432, 500, ripples(440, 498, 8, '#FFF6DA', 6, .55)),
        layer('still', 432, 500, f'<g id="glint" class="lamp" fill="#FFF6D2" opacity=".9" transform="translate(43 0)">{glint}</g>'),
        layer('near', 400, 540, f'<g fill="#1E3B36"><path d="{d}"/>{grove(at, [(-26, 44), (330, 416)], 44, 104, 6, .26)}</g>'
              + reeds(52, 122, at, 26, 15, '#1E3B36', 2) + reeds(286, 322, at, 22, 8, '#1E3B36', 4), '#1E3B36')], True, (530, '#1E3B36'))

def amen():
    wl = 632; d, at = hill(3, 752, 7, 3)
    land = (mountains(91, 610, [(6, 534, .5), (118, 520, .5), (176, 540, .5), (286, 514, .5), (372, 532, .5)], '#C3DCDC', None, .8)
            + mountains(106, wl, [(-20, 556, .5), (66, 548, .5), (112, 566, .5), (226, 532, .5), (268, 556, .5), (362, 554, .5)], '#9CC0C8', '#AFCFD1')
            + roll(95, 594, 10, '#92BBB6', 3, wl) + roll(99, 607, 9, '#7FAFA2', 3, wl) + shore(wl, 6, 10, 26, 3, '#659D89')
            + f'<g fill="#3F7C62">{grove(lambda x: wl-2, [(-26, 104), (310, 416)], 24, 58, 5, .22)}</g>')
    rocks = '<g transform="translate(6 -9)"><path fill="#8FA39A" d="M262 758C262 742 276 736 290 737C306 738 316 746 318 760Z"/><path fill="#B9C8BA" d="M262 758C262 742 276 736 290 737C298 738 303 740 307 743C292 742 276 746 268 758Z"/><path fill="#7C9188" d="M238 760C239 750 248 747 256 748C265 749 270 754 271 761Z"/></g>'
    return scene('amen', wl, [(0, '#A5D2DF'), (.35, '#CFE8E6'), (.62, '#F4F2D6'), (.72, '#F8EDC2')], [
        layer('far', 480, 540, bird(336, 506, .8, '#2C5552') + bird(354, 497, .6, '#2C5552')),
        layer('mid', 500, 776, lake('e', wl, 144, '#DDEBDD', '#6FAFB4', land), '#6FAFB4'),
        layer('drift', 636, 744, ripples(640, 742, 13, '#F7FAEE', 12, .65) + duck(214, 690, .95, '#274A47') + duck(174, 702, .7, '#274A47')),
        layer('near', 590, H, f'<path fill="#2A6148" d="{d}"/><g fill="#1D4A38">{grove(at, [(-26, 30), (352, 418)], 70, 150, 7, .26)}</g>' + rocks
              + reeds(40, 112, at, 40, 20, '#1D4A38', 2), '#2A6148')])

# ---------- colors ----------
def moonlit(c):
    """The dark theme's version of a daytime color: dimmer and bluer."""
    return '#'+''.join('%02X' % round(int(c[i:i+2], 16)*k) for i, k in ((1, .27), (3, .33), (5, .45)))
def scenes():
    """Returns the scenes' HTML, and CSS holding every color in a light and a dark version."""
    night, day = opening(), method()+measure()+brew()+amen(); names = {}
    def swap(html, kind):
        def one(m):
            c, lamp = m[0], kind
            return f'var({names.setdefault((c, lamp), f"--c{len(names)}")})'
        html = re.sub(r'(<[^>]*class="[^"]*\blamp\b[^>]*>)', lambda m: m[0].replace('#F', '#\0F').replace('#E5', '#\0E5'), html) if kind == 'day' else html
        html = re.sub(r'#[0-9A-F]{6}', one, html).replace('\0', '')
        # Color names only work inside style="", not in plain SVG attributes.
        return re.sub(r'\b(fill|stroke|stop-color)="(var\(--c\d+\))"', r'style="\1:\2"', html)
    html = swap(night, 'night')+swap(day, 'day')
    light = ''.join(f'{n}:{c};' for (c, k), n in names.items())
    dark = ''.join(f'{n}:{moonlit(c)};' for (c, k), n in names.items() if k == 'day')
    return re.sub(r'<svg ', '<svg aria-hidden="true" ', html), f':root{{{light}}}\n:root[data-theme="dark"]{{{dark}}}'

if __name__ == '__main__':
    h, c = scenes(); print(len(h)//1024, 'KB of scenes', len(c), 'bytes of color')
