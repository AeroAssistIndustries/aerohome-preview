// Small helpers for the company and owner pages: timeline, window lights, the failure yard, ZIP check, contact, checklist.
import { $, $$, reduce, areaFor, whileSeen, clamp, mix } from './_util.js';
const press = (b, all) => all.forEach((x) => x.setAttribute('aria-pressed', x === b));
const copy = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } };

const tl = $('.tl'); // the gold runs down to where we are now
if (tl) { const now = $('.now', tl), fit = () => tl.style.setProperty('--done', now.offsetTop + 'px'); fit(); new ResizeObserver(fit).observe(tl); }

$$('[data-find]').forEach((b) => b.addEventListener('click', () => $('.find').click()));
$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => { const w = b.textContent; b.textContent = (await copy($(b.dataset.copy).textContent)) ? 'Copied' : 'Select the text to copy it'; setTimeout(() => { b.textContent = w; }, 1800); }));

const lamp = $('#lamp');
if (lamp) { const T = [['All secure', 'Everything is connected and on watch. You don’t need to do anything.'], ['Something is happening', 'Look at your phone. It shows what was found and where, with live video. If you’re in danger, call 911.'], ['It’s off', 'AeroHome is turned off, or the power is out and the battery is empty. Turn it on in the app, or check the outlet.']], b = $$('button', lamp); b.forEach((x, i) => x.addEventListener('click', () => { press(x, b); $('#lamp-p').dataset.s = i; $('#lamp-h').textContent = T[i][0]; $('#lamp-t').textContent = T[i][1]; })); }

const yard = $('#yard');
if (yard) {
  // each leg: x, y, seconds to get there, and what starts when it arrives
  const P = [601, 213], S = {
    net: ['It keeps flying.', 'The Hub switches to its cellular connection and your phone hears about it within about 30 seconds. The patrol carries on.', [[601, 90, 1], [360, 84, 1.8, 'net'], [90, 84, 2], [90, 436, 2.4], [700, 436, 3.6], [700, 213, 1.4], [...P, 1]]],
    power: ['The Post opens on its own battery.', 'Sentinel is out when the lights go. The Post has a backup battery, so the roof still opens and Sentinel comes in as usual.', [[601, 90, 1], [360, 84, 1.8, 'power'], [90, 84, 2], [90, 300, 1.6], [180, 120, 1.6], [601, 120, 2.8], [...P, 1]]],
    gps: ['It steers by what it can see.', 'Cameras take over from the satellites. Sentinel holds still, gets its bearings, then comes home, or lands inside your line if it can’t.', [[601, 90, 1], [360, 84, 1.8, 'gps'], [360, 84, 2], [601, 110, 2.6], [...P, 1.2]]],
    wind: ['It stops ten feet inside.', 'A gust pushes it toward the edge. Sentinel leans into the wind and holds its margin. If it can’t, it comes home.', [[660, 260, 1], [660, 410, 1.4, 'wind'], [722, 410, .7], [712, 410, .5], [724, 410, .5], [690, 410, .8], [690, 213, 1.6], [...P, 1]]],
    low: ['It comes home early.', 'The battery drops in the far corner. Sentinel turns back in time to land with at least a fifth still in hand.', [[601, 90, 1], [90, 84, 3.2], [90, 430, 2.2, 'low'], [200, 400, 1], [470, 410, 1.8], [590, 300, 1.2], [...P, .9]]],
    person: ['It waits above.', 'Someone is standing at the Post. Sentinel holds about ten feet up and doesn’t come down until they’ve moved.', [[700, 90, 1], [700, 160, .6, 'person'], [650, 150, .8], [650, 150, 2.6, '-'], [...P, 1.2]]],
    roof: ['It lands next door.', 'If the roof can’t open, the Post reports it and Sentinel lands on a marked spare spot beside it.', [[700, 90, 1], [700, 160, .6, 'roof'], [650, 180, .8, 'spare'], [650, 180, 1.2], [601, 269, 1.2]]],
  };
  const d = $('#y-d'), g = $('#y-g'), t = $('#yard-t'), btn = $$('#yard-l button'); let k = 'net', leg = 0, u = 0, from = P, trail = '', rest = 0;
  const fx = (n) => $$('.fx', yard).forEach((e) => { if (n === '-') e.classList.remove('on'); else if (e.dataset.x === n) e.classList.add('on'); });
  const put = (x, y) => d.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  const start = () => { leg = 0; u = 0; rest = 0; from = P; trail = 'M' + P; fx('-'); d.classList.remove('bad'); g.setAttribute('d', trail); put(...P); };
  const still = () => { start(); S[k][2].forEach((l) => { trail += 'L' + l[0] + ' ' + l[1]; if (l[3]) fx(l[3]); }); g.setAttribute('d', trail); const e = S[k][2][S[k][2].length - 1]; put(e[0], e[1]); };
  const show = (key) => { k = key; t.innerHTML = `<b>${S[k][0]}</b> ${S[k][1]}`; reduce ? still() : start(); };
  btn.forEach((b) => b.addEventListener('click', () => { press(b, btn); show(b.dataset.k); })); show('net');
  if (!reduce) whileSeen(yard, (now, dt) => {
    const L = S[k][2]; if (leg >= L.length) { rest += dt; if (rest > 2.6) start(); return; }
    const l = L[leg]; u += dt / l[2]; const e = clamp(u), q = e * e * (3 - 2 * e), x = mix(from[0], l[0], q), y = mix(from[1], l[1], q);
    put(x, y); g.setAttribute('d', trail + `L${x.toFixed(1)} ${y.toFixed(1)}`);
    if (u >= 1) { trail += `L${l[0]} ${l[1]}`; from = l; if (l[3]) { fx(l[3]); d.classList.toggle('bad', l[3] !== '-'); } leg++; u = 0; }
  });
}

const zf = $('#zip-f');
if (zf) { const z = $('#z'), s = $('#z-s'), go = $('#z-go'); const say = () => { const v = z.value.replace(/\D/g, '').slice(0, 5); if (v !== z.value) z.value = v; if (v.length < 5) { s.textContent = ''; s.className = ''; return; } const a = areaFor(v); s.className = a ? 'yes' : ''; s.textContent = a ? `Yes. You’re in the ${a.split(',')[0]} pilot area.` : 'Not yet. Join the list with this ZIP code and we’ll tell you when we get there.'; go.href = '/start?zip=' + v; }; z.addEventListener('input', say); zf.addEventListener('submit', (e) => { e.preventDefault(); say(); }); }

const ct = $('#ct');
if (ct) {
  const H = { pilot: ['The pilot', 'The pilot opens in Phoenix and Dallas–Fort Worth. <a class="lnk" href="/service-areas#zip">Check your ZIP code</a> or read <a class="lnk" href="/service-areas#steps">how it goes</a>.'], privacy: ['Privacy', 'Who can see your video, and when, is on one page: <a class="lnk" href="/trust">privacy and trust</a>.'], safety: ['Flight safety', 'See <a class="lnk" href="/safety#failures">what Sentinel does</a> when the power, signal or weather goes wrong.'], neighbor: ['I’m a neighbor', 'Sentinel stays inside its owner’s property and blurs what’s beyond the line before saving. <a class="lnk" href="/trust">See how it looks</a>. If something worries you, tell us where and when.'], press: ['Press', 'Facts, logos and full-size pictures are in the <a class="lnk" href="/press">press kit</a>.'], partner: ['Partners and installers', 'Builders, electricians, security dealers and monitoring centers: tell us where you work and what you do.'], work: ['Working here', 'Tell us what you’ve built and what you’d want to work on.'] };
  const b = $$('#ct-k button'), n = $('#c-n'), z = $('#c-z'), m = $('#c-m'), go = $('#c-go'); let k = 'pilot';
  const text = () => m.value.trim() + (n.value.trim() ? `\n\n${n.value.trim()}` : '') + (z.value.trim() ? `\nZIP ${z.value.trim()}` : '');
  const draw = () => { $('#ct-h').innerHTML = H[k][1]; go.href = `mailto:info@aerohome.us?subject=${encodeURIComponent(H[k][0])}&body=${encodeURIComponent(text())}`; };
  const pick = (key) => { const x = b.find((q) => q.dataset.k === key); if (x) { k = key; press(x, b); draw(); } };
  b.forEach((x) => x.addEventListener('click', () => pick(x.dataset.k))); [n, z, m].forEach((i) => i.addEventListener('input', draw)); draw(); pick(new URLSearchParams(location.search || location.hash.slice(1)).get('about'));
  $('#c-cp').addEventListener('click', async () => { $('#c-s').textContent = (await copy(`To: info@aerohome.us\nSubject: ${H[k][0]}\n\n${text()}`)) ? 'Copied. Paste it into any email.' : 'Your browser didn’t allow copying. Select the text instead.'; });
  ct.addEventListener('submit', (e) => e.preventDefault());
}

const ck = $('#ck');
if (ck) {
  const c = $$('input', ck); let on = []; try { on = JSON.parse(localStorage.getItem('ah-check') || '[]'); } catch { /* private window */ }
  c.forEach((i) => { i.checked = on.includes(i.dataset.i); });
  const draw = () => { const n = c.filter((i) => i.checked).length, l = c.length - n; $('#ck-n').textContent = n; $('#ck-b').style.width = (n / c.length) * 100 + '%'; $('#ck-t').textContent = !n ? 'Tick what’s already true. It stays on this device.' : !l ? 'That’s all of them. Do it again in the spring.' : l === 1 ? 'One left.' : `${l} left. Start with the cheapest one.`; try { localStorage.setItem('ah-check', JSON.stringify(c.filter((i) => i.checked).map((i) => i.dataset.i))); } catch { /* private window */ } };
  c.forEach((i) => i.addEventListener('change', draw)); draw();
  $('#ck-p').addEventListener('click', () => print()); $('#ck-r').addEventListener('click', () => { c.forEach((i) => { i.checked = false; }); draw(); c[0].focus(); });
}
