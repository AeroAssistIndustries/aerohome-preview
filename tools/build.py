"""Builds the AeroHome site from src/ into the repo root.

    python3 tools/build.py            # preview (search engines told not to index)
    python3 tools/build.py --launch   # live build

    python3 tools/build.py --founders # look at the founders pre-sale before its payment links exist

The site has two offers built in. Normally it shows the free pilot waitlist. Set SQUARE_ESSENTIAL, SQUARE_PLUS and
SQUARE_TOTAL (or one SQUARE_LINK) and it switches to the $499 founders pre-sale, with the FCC wording that goes with it.
"""
import hashlib, html as H, json, os, re, shutil, subprocess, sys, time

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..')); SRC = os.path.join(ROOT, 'src')
LAUNCH = '--launch' in sys.argv
SITE = os.environ.get('SITE_URL', 'https://aerohome.us/')
WAITLIST = os.environ.get('WAITLIST_URL', 'https://portal.aeroassist.us/api/aerohome/waitlist')
LINKS = {k: v for k, v in {'Essential': os.environ.get('SQUARE_ESSENTIAL'), 'Plus': os.environ.get('SQUARE_PLUS'), 'Total': os.environ.get('SQUARE_TOTAL'), '*': os.environ.get('SQUARE_LINK')}.items() if v}
FOUNDERS = bool(LINKS) or ('--founders' in sys.argv and not LAUNCH)
ESB = os.path.join(ROOT, 'node_modules', '.bin', 'esbuild'); TARGET = '--target=es2019,safari15,ios15,chrome100,firefox100,edge100'

read = lambda p: open(p, encoding='utf-8').read()
def write(p, s): os.makedirs(os.path.dirname(p) or '.', exist_ok=True); open(p, 'w', encoding='utf-8').write(s)
def ver(rel):
    p = os.path.join(ROOT, rel); return hashlib.sha1(open(p, 'rb').read()).hexdigest()[:9] if os.path.exists(p) else '0'

ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h10M8.5 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>'
CHECK = '<svg class="ck" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.6l4 4 8-9.2" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
WIN = '<span class="win" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'

def pic(name, alt, w, h, sizes='100vw', cls='', lazy=True, prio=False):
    """<picture> with every width that exists in assets/img for that name"""
    d = os.path.join(ROOT, 'assets', 'img'); ws = sorted(int(m.group(1)) for f in os.listdir(d) for m in [re.match(re.escape(name) + r'-(\d+)\.avif$', f)] if m)
    if not ws: ws = [0]
    ss = lambda ext: ', '.join(f'/assets/img/{name}-{x}.{ext} {x}w' for x in ws if os.path.exists(os.path.join(d, f'{name}-{x}.{ext}')))
    big = max((x for x in ws if os.path.exists(os.path.join(d, f'{name}-{x}.jpg'))), default=ws[-1]); ext = 'jpg' if os.path.exists(os.path.join(d, f'{name}-{big}.jpg')) else 'webp'
    return (f'<picture><source type="image/avif" srcset="{ss("avif")}" sizes="{sizes}"><img{f" class={chr(34)}{cls}{chr(34)}" if cls else ""} src="/assets/img/{name}-{big}.{ext}" alt="{H.escape(alt, True)}" width="{w}" height="{h}"'
            f'{" loading=lazy" if lazy and not prio else ""}{" fetchpriority=high" if prio else ""} decoding="async"></picture>')

def curly(s):
    parts = re.split(r'(<script\b.*?</script>|<style\b.*?</style>|<[^>]+>)', s, flags=re.S)
    for i in range(0, len(parts), 2): parts[i] = re.sub(r"(?<=[A-Za-z0-9.])'(?=[A-Za-z])", '\u2019', parts[i])
    return ''.join(parts)

def offer(s): return re.sub(r'<!--if founders-->(.*?)<!--end-->', lambda m: (m.group(1).split('<!--else-->') + [''])[0 if FOUNDERS else 1], s, flags=re.S)

def expand(s, ctx):
    s = offer(s)
    s = re.sub(r'<!--#(\w[\w-]*)-->', lambda m: expand(read(os.path.join(SRC, 'parts', m.group(1) + '.html')), ctx), s)
    def pics(m):
        a = json.loads('{' + m.group(1) + '}'); return pic(**a)
    s = re.sub(r'\{\{pic (.*?)\}\}', pics, s, flags=re.S)
    def inside(m):
        a = json.loads('{' + m.group(1) + '}'); pins = json.load(open(os.path.join(SRC, 'data', a['pins'] + '.json'))); x0, x1, y0, y1 = CROP[a['pins']]; cw, ch = x1 - x0, y1 - y0; r = cw * a['w'] / (ch * a['h'])
        dots = ''.join(f'<button type="button" class="in-pin" data-i="{i}" style="left:{pins[str(i)][0] * 100:.2f}%;top:{pins[str(i)][1] * 100:.2f}%" aria-label="{n} {t}"><span aria-hidden="true">{n}</span></button>' for n, (i, t, d) in enumerate(a['parts'], 1))
        rows = ''.join(f'<li><button type="button" data-i="{i}" aria-expanded="false"><b><i aria-hidden="true">{n}</i>{t}</b><span>{d}</span></button></li>' for n, (i, t, d) in enumerate(a['parts'], 1))
        return f'<div class="inside" data-inside><div class="in-pic" style="aspect-ratio:{r:.4f};max-width:min({820 * r:.0f}px,100%)"><div style="width:{100 / cw:.2f}%;left:{-100 * x0 / cw:.2f}%;top:{-100 * y0 / ch:.2f}%">{pic(a["pins"], a["alt"], a["w"], a["h"], sizes="(max-width:1000px) 150vw, 80vw")}{dots}</div></div><ol class="in-list">{rows}</ol></div>'
    s = re.sub(r'\{\{size (\w+)\}\}', lambda m: sizes.figure(m.group(1)), s)
    s = re.sub(r'\{\{inside (.*?)\n\}\}', inside, s, flags=re.S)
    s = re.sub(r'\{\{gold "([^"]+)" "([^"]+)"(?: "([^"]*)")?\}\}', lambda m: f'<a class="btn btn-gold {m.group(3) or ""}" href="{m.group(1)}">{m.group(2)}<span class="plate">{ARROW}</span></a>', s)
    s = s.replace('{{plate}}', f'<span class="plate">{ARROW}</span>').replace('{{check}}', CHECK).replace('{{win}}', WIN)
    cell = lambda v: {'y': f'<td>{CHECK}<span class="sr">Included</span></td>', 'n': '<td class="no"><span aria-hidden="true">–</span><span class="sr">Not included</span></td>'}.get(v, f'<td>{v}</td>')
    s = re.sub(r'\{\{rows\n(.*?)\n\}\}', lambda m: '\n'.join('<tr><th scope="row">' + r.split('|')[0] + '</th>' + ''.join(cell(v) for v in r.split('|')[1:]) + '</tr>' for r in m.group(1).split('\n')), s, flags=re.S)
    for k, v in ctx.items(): s = s.replace('{{' + k + '}}', v)
    return s

CROP = {'x-sentinel': (.15, .84, .155, .92), 'x-post': (.19, .80, .175, .93), 'x-guardian': (.185, .80, .06, 1.), 'x-hub': (.21, .775, 0., 1.)}  # the part of each taken-apart picture that has something in it
import sizes

FOUND = []
def index(slug, meta, s):
    """one search entry for each part of a page that has a heading"""
    if slug == '404': return
    m = s[s.index('<main'):s.index('</main>')]; m = re.sub(r'<(script|style|svg|dialog)\b.*?</\1>|<!--.*?-->', ' ', m, flags=re.S); clean = lambda t: H.unescape(re.sub(r'\s+([.,?])', r'\1', re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', t)))).strip(); name = clean(meta['title']).split(' | ')[0]
    for q, a in re.findall(r'<details class="qa"[^>]*><summary>(.*?)</summary><div>(.*?)</div></details>', m, re.S): FOUND.append([f'/{slug}?q=' + H.escape(clean(q)[:40]).replace(' ', '%20') if slug == 'faq' else f'/{slug}', clean(q), name, clean(a)[:400]])
    m = re.sub(r'<details class="qa".*?</details>', ' ', m, flags=re.S)
    for sec in re.split(r'(?=<section\b)', m):
        h = re.search(r'<h[12]\b[^>]*>(.*?)</h[12]>', sec, re.S)
        if not h or 'class="close' in sec[:80]: continue
        i = re.match(r'<section[^>]*\bid="([^"]+)"', sec); first = '<h1' in h.group(0); FOUND.append([('/' + ('' if slug == 'index' else slug)) + ('#' + i.group(1) if i and not first else ''), clean(h.group(1)), name, clean(sec.replace(h.group(0), ' '))[:700]])

def page(path):
    raw = read(path); m = re.match(r'---\n(.*?)\n---\n', raw, re.S); meta = dict(l.split(': ', 1) for l in m.group(1).splitlines() if ': ' in l); body = raw[m.end():]; meta = {k: offer(v) for k, v in meta.items()}; slug = os.path.splitext(os.path.basename(path))[0]
    url = SITE + ('' if slug == 'index' else slug)
    ctx = {'SITE': SITE, 'URL': url, 'TITLE': H.escape(meta['title'], True), 'DESC': H.escape(meta['desc'], True), 'OG': SITE + meta.get('og', 'og.jpg'), 'OGALT': H.escape(meta.get('ogalt', 'Sentinel, the AeroHome patrol drone, over an Arizona home at dusk'), True), 'WAITLIST': WAITLIST, 'LINKS': H.escape(json.dumps(LINKS), True), 'YEAR': time.strftime('%Y'), 'OFFER': 'founders' if FOUNDERS else 'waitlist', 'CTA': 'Reserve yours' if FOUNDERS else 'Join the waitlist', 'CTAS': 'Reserve' if FOUNDERS else 'Join the waitlist', 'PREVIEW': '' if LAUNCH else ' data-preview',
           'FCC': ('This equipment is subject to the FCC rules. Reservations are conditional: delivery to you depends on the equipment receiving FCC authorization. If it is not authorized, you get your full deposit back. FCC rules do not address the applicability of consumer protection, contractual or other legal provisions under federal or state law.' if FOUNDERS else
                   'This device has not been authorized as required by the rules of the Federal Communications Commission. This device is not, and may not be, offered for sale or lease, or sold or leased, until authorization is obtained.')}
    s = expand(read(os.path.join(SRC, 'parts', 'shell.html')).replace('{{BODY}}', body), ctx)
    s = s.replace('<!--robots-->', '' if LAUNCH and meta.get('index', 'yes') == 'yes' else '<meta name="robots" content="noindex, nofollow">')
    s = s.replace('{{BODYCLASS}}', meta.get('class', '')).replace('{{STYLES}}', ''.join(f'<link rel="stylesheet" href="/assets/css/{c}.css">' for c in meta.get('css', '').split())).replace('{{SCRIPTS}}', ''.join(f'<script src="/assets/js/{j}.js" defer></script>' for j in meta.get('js', '').split())).replace('{{PRELOAD}}', meta.get('preload', ''))
    if slug == '404': s = s.replace('<link rel="canonical" href="' + url + '">', '')
    s = re.sub(r'(<a [^>]*href="/' + ('' if slug == 'index' else re.escape(slug)) + r'")', r'\1 aria-current="page"', s) if slug != 'index' else s
    qas = re.findall(r'<details class="qa"><summary>(.*?)</summary><div>(.*?)</div></details>', s, re.S)
    if qas and slug == 'faq':
        clean = lambda t: H.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', t))).strip()
        s = s.replace('</head>', '<script type="application/ld+json">' + json.dumps({'@context': 'https://schema.org', '@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': clean(q), 'acceptedAnswer': {'@type': 'Answer', 'text': clean(a)}} for q, a in qas]}, ensure_ascii=False) + '</script>\n</head>', 1)
    if slug not in ('index', '404'):
        name = meta['title'].split(' | ')[0]; trail = [('Home', SITE)] + ([('Guides', SITE + 'guides')] if slug.startswith('guide-') else []) + [(name, url)]
        data = [{'@context': 'https://schema.org', '@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'name': n, 'item': u} for i, (n, u) in enumerate(trail)]}]
        if meta.get('kind') == 'article': data.append({'@context': 'https://schema.org', '@type': 'Article', 'headline': name, 'description': meta['desc'], 'datePublished': '2026-12-28', 'dateModified': '2026-12-28', 'mainEntityOfPage': url, 'image': SITE + meta.get('og', 'og.jpg'), 'author': {'@type': 'Organization', 'name': 'AeroHome'}, 'publisher': {'@type': 'Organization', 'name': 'AeroHome', 'url': SITE}})
        s = s.replace('</head>', ''.join('<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + '</script>\n' for d in data) + '</head>', 1)
    s = curly(s); s = re.sub(r'(/assets/(?:css|js|film|3d)/[\w.-]+)(?=["\'])', lambda m: m.group(1) + '?v=' + ver(m.group(1)[1:]), s); s = re.sub(r'>\s*\n\s*<', '>\n<', s)
    if LAUNCH: s = re.sub(r'(?<![\w/.])(/assets/(?:img|docs)/[\w.-]+\.(?:avif|webp|jpg|png|svg|pdf))(?![\w?])', lambda m: m.group(1) + '?v=' + ver(m.group(1)[1:]), s)   # a changed picture shows at once, not after a week
    write(os.path.join(ROOT, slug + '.html'), s); index(slug, meta, s); return slug, meta

def clash():
    """two stylesheets on one page must not both restyle the same bare class: that once broke the home page"""
    bare = lambda f: set(re.findall(r'(?:^|[},])\s*(\.[a-z][\w-]*)(?=\s*[{,])', re.sub(r'/\*.*?\*/|@media[^{]*\{', '', read(os.path.join(SRC, 'css', f + '.css')), flags=re.S)))
    for p in sorted(os.listdir(os.path.join(SRC, 'pages'))):
        m = re.search(r'^css: (.*)$', read(os.path.join(SRC, 'pages', p)), re.M); L = m.group(1).split() if m else []
        for i, a in enumerate(L):
            for b in L[i + 1:]:
                both = bare(a) & bare(b)
                if both: sys.exit(f'{p}: {a}.css and {b}.css both style {sorted(both)}')

def main():
    clash()
    for d in ('css', 'js'): os.makedirs(os.path.join(ROOT, 'assets', d), exist_ok=True)
    for f in sorted(os.listdir(os.path.join(SRC, 'css'))): subprocess.run([ESB, os.path.join(SRC, 'css', f), '--minify', TARGET.replace('es2019,', ''), '--outfile=' + os.path.join(ROOT, 'assets', 'css', f), '--log-level=warning', '--allow-overwrite'], check=True)
    models = hashlib.sha1(''.join(ver(f'assets/3d/{m}.glb') for m in ('sentinel', 'post', 'guardian', 'hub')).encode()).hexdigest()[:6]
    for f in sorted((f for f in os.listdir(os.path.join(SRC, 'js')) if not f.startswith('_')), key=lambda f: (f != 'stage.js', f)):  # the stage first, so the pages can carry its version
        subprocess.run([ESB, os.path.join(SRC, 'js', f), '--bundle', '--minify', '--format=iife', TARGET, '--outfile=' + os.path.join(ROOT, 'assets', 'js', f), '--log-level=warning', '--allow-overwrite', '--define:MODELS_V="' + models + '"', '--define:STAGE_V="' + ver('assets/js/stage.js')[:6] + '"'], check=True, env=dict(os.environ, NODE_PATH=os.path.join(ROOT, 'node_modules')))
    done = [page(os.path.join(SRC, 'pages', f)) for f in sorted(os.listdir(os.path.join(SRC, 'pages')))]
    write(os.path.join(ROOT, 'assets', 'js', 'search.json'), json.dumps(FOUND, ensure_ascii=False, separators=(',', ':')))
    idx = [s for s, m in done if m.get('index', 'yes') == 'yes' and s != '404']
    if LAUNCH:
        write(os.path.join(ROOT, 'robots.txt'), f'User-agent: *\nAllow: /\n\nSitemap: {SITE}sitemap.xml\n'); day = time.strftime('%Y-%m-%d')
        write(os.path.join(ROOT, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f"  <url><loc>{SITE}{'' if s == 'index' else s}</loc><lastmod>{day}</lastmod></url>\n" for s in sorted(idx, key=lambda x: (x != 'index', x))) + '</urlset>\n')
    else:
        write(os.path.join(ROOT, 'robots.txt'), 'User-agent: *\nDisallow: /\n'); p = os.path.join(ROOT, 'sitemap.xml'); os.path.exists(p) and os.remove(p)
    print('built', 'LIVE' if LAUNCH else 'PREVIEW', len(done), 'pages,', 'founders pre-sale' if FOUNDERS else 'free waitlist')

if __name__ == '__main__': main()
