"""Outline drawings with real dimensions, in millimetres, so the numbers and the picture can't disagree."""
import json, os
LN = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src', 'data', 'lines.json')))
GOLD, M = '#9a6a14', 3
def both(mm): return f'data-in="{mm / 25.4:.1f} in" data-cm="{mm / 10:.1f} cm"', f'{mm / 25.4:.1f} in'
def draw(n, x, y): w, h = LN[n]; return f'<image href="/assets/img/ln-{n.replace("_", "-")}.webp" x="{x - M:.1f}" y="{y - M:.1f}" width="{w + 2 * M}" height="{h + 2 * M}"/>'
class Fig:
    def __init__(s, w, h, k): s.w, s.h, s.k, s.o = w, h, k, []          # k: millimetres per label pixel at the figure's normal width
    def add(s, n, x, y): s.o.append(draw(n, x, y))
    def line(s, *p): s.o.append(f'<path d="M{p[0]:.1f} {p[1]:.1f}L{p[2]:.1f} {p[3]:.1f}"/>')
    def hd(s, x0, x1, y, mm, frm=None):
        k = s.k; s.line(x0, y, x1, y); [s.line(x, y - 5 * k, x, y + 5 * k) for x in (x0, x1)]; s.label((x0 + x1) / 2, y + 21 * k, mm)
    def vd(s, y0, y1, x, mm):
        k = s.k; s.line(x, y0, x, y1); [s.line(x - 5 * k, y, x + 5 * k, y) for y in (y0, y1)]; s.label(x + 11 * k, (y0 + y1) / 2 + 5 * k, mm, 'start')
    def label(s, x, y, mm, a='middle'): d, t = both(mm); s.o.append(f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="{a}" font-size="{15 * s.k:.1f}" {d}>{t}</text>')
    def svg(s, alt, cls=''): return f'<svg class="{cls}" viewBox="0 0 {s.w:.0f} {s.h:.0f}" role="img" aria-label="{alt}"><g fill="none" stroke="{GOLD}" stroke-width="{1.1 * s.k:.2f}">{"".join(q for q in s.o if q.startswith("<path"))}</g>{"".join(q for q in s.o if not q.startswith("<path"))}</svg>'
def wrap(inner, lb, note=''):
    return f'<div class="size" data-size>{inner}<p class="size-w"><span data-in="{lb} lb" data-cm="{lb / 2.20462:.1f} kg">{lb} lb</span>{note}</p><div class="seg" role="group" aria-label="Units"><button type="button" class="chip on" data-u="in" aria-pressed="true">Inches</button><button type="button" class="chip" data-u="cm" aria-pressed="false">Centimeters</button></div></div>'
def figure(n):
    if n == 'sentinel':
        w, h = LN['s_top']; k = 1.45; f = Fig(w + 100 * k, h + 78 * k + 120 + 10, k); f.add('s_top', 6, 6); f.vd(6, 6 + h, 6 + w + 20 * k, 473); y = h + 46 * k; f.add('s_front', 6, y); f.vd(y, y + 119.7, 6 + w + 20 * k, 120); f.hd(6, 6 + w, y + 119.7 + 0 * k, 523) if False else None
        f.h = y + 120 + 36 * k; f.hd(6, 6 + w, y + 120 + 12 * k, 523); return wrap(f.svg('Sentinel from above and from the front. 20.6 inches wide, 18.6 inches long, 4.7 inches high.'), 4.5)
    if n == 'post':
        w, h = LN['p_open']; k = 2.9; f = Fig(w + 100 * k, h + 40 * k, k); f.add('p_open', 6, 6); f.vd(6, 6 + h, 6 + w + 20 * k, 555); f.hd(6, 6 + w, h + 14 * k, 1164); f.h = h + 40 * k
        w2, h2 = LN['p_front']; x = 6 + (w - w2) / 2; y = f.h + 24 * k; f.add('p_front', x, y); f.vd(y, y + h2, x + w2 + 22 * k, 339); f.hd(x, x + w2, y + h2 + 14 * k, 708); f.h = y + h2 + 40 * k
        return wrap(f.svg('The Post open and closed. Open, 45.8 inches wide and 21.9 inches high. Closed, 27.9 inches wide and 13.3 inches high.'), 36)
    if n == 'guardian':
        w, h = LN['g_front']; W, Hh = LN['g_up']; k = 2.5; f = Fig(2 * w + 190 * k, Hh + 42 * k, k); f.add('g_front', 6, 6 + Hh - h); f.vd(6 + Hh - h, 6 + Hh, 6 + w + 18 * k, 598); x = 6 + w + 92 * k; f.add('g_up', x, 6); f.vd(6, 6 + Hh, x + w + 18 * k, 1068); f.hd(6, 6 + w, Hh + 18 * k, 259)
        return wrap(f.svg('Guardian with its mast down and up. 10.2 inches wide, 23.5 inches high with the mast down and 42 inches high with it up.'), 18.5)
    if n == 'hub':
        w, h = LN['h_front']; k = .5; f = Fig(w + LN['h_side'][0] + 150 * k, h + 44 * k, k); f.add('h_front', 3, 3); f.hd(3, 3 + w, h + 16 * k, 128); x = 3 + w + 56 * k; f.add('h_side', x, 3); f.hd(x, x + LN['h_side'][0], h + 16 * k, 120); f.vd(3, 3 + h, x + LN['h_side'][0] + 18 * k, 138)
        return wrap(f.svg('The Hub from the front and the side. 5 inches wide, 4.7 inches deep and 5.4 inches high.'), 4.3)
    # everything on one floor, beside a table
    G = 1130; o = []; x = 30
    def put(n, y=0):
        nonlocal x; w, h = LN[n]; o.append(draw(n, x, G - h - y)); c = x; x += w + 190; return c
    put('p_front'); put('g_up'); t = x; o.append(f'<path d="M{t} {G - 762}h1060v34h-1060zM{t + 40} {G - 728}v728h36v-728M{t + 984} {G - 728}v728h36v-728" fill="#eceef0" stroke="#30353c" stroke-width="3"/>'); w, h = LN['h_front']; o.append(draw('h_front', t + 160, G - 762 - h)); w, h = LN['s_front']; o.append(draw('s_front', t + 420, G - 762 - h)); x = t + 1090
    svg = f'<svg viewBox="0 0 {x} {G + 12}" role="img" aria-label="The Post, Guardian with its mast up, and the Hub and Sentinel on a 30-inch table, drawn to the same scale."><path d="M0 {G + 4}H{x}" stroke="{GOLD}" stroke-width="4"/>{"".join(o)}</svg>'
    q = lambda *v: ' × '.join(f'{i / 25.4:.1f}' for i in v) + ' in'; c = lambda *v: ' × '.join(f'{i / 10:.0f}' for i in v) + ' cm'
    R = (('The Post', (708, 702, 339), 36, 'Roof open, it needs 46 inches side to side.', 'Roof open, it needs 117 cm side to side.'), ('Guardian', (259, 243, 598), 18.5, '42 inches high with the mast up.', '107 cm high with the mast up.'), ('Hub', (128, 120, 138), 4.3, 'Fits on a bookshelf.', ''), ('Sentinel', (523, 473, 120), 4.5, 'Lives in the Post.', ''))
    li = ''.join(f'<li><b>{n}</b><span data-in="{q(*d)}" data-cm="{c(*d)}">{q(*d)}</span><span data-in="{lb} lb" data-cm="{lb / 2.20462:.1f} kg">{lb} lb</span><i' + (f' data-in="{a}" data-cm="{b}"' if b else '') + f'>{a}</i></li>' for n, d, lb, a, b in R)
    return f'<div class="size size-all" data-size>{svg}<ul>{li}</ul><p class="fine">Width, depth and height. The table is 30 inches high.</p><div class="seg" role="group" aria-label="Units"><button type="button" class="chip on" data-u="in" aria-pressed="true">Inches</button><button type="button" class="chip" data-u="cm" aria-pressed="false">Centimeters</button></div></div>'
