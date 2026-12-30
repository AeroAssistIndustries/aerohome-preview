// Where can the Post go? Drag it round a back yard; each rule from the site survey answers for itself. Feet, y towards the house.
import { $, $$, clamp, reduce } from './_util.js';
const root = $('#spot');
if (root) {
  const svg = $('svg', root), post = $('#sp-post', root), li = $$('[data-r]', root), say = $('#sp-say'), W = 60, H = 42, P = 28 / 24, half = 46 / 24 + 4 / 12; // half the body, half the open roof plus four inches
  const PATIO = [8, 21, 35, 33.4], BASE = [47, 27, 54, 32.6], POOL = [38, 7, 56, 17], WINS = [[13, 34, 18, 34], [23, 34, 30, 34], [48, 34, 53, 34]], EAVE = 32, TREE = [25, 7, 4], GRILL = [32.6, 30.8], GAS = [57.4, 33.4], PLAY = [3, 4, 14, 14], WALK = [0, 17.4, 8, 20.4], PLUG = [20.4, 34];
  let x = 27, y = 29;
  const box = (px, py, b) => Math.hypot(Math.max(b[0] - px, 0, px - b[2]), Math.max(b[1] - py, 0, py - b[3])), pt = (px, py, q) => Math.hypot(px - q[0], py - q[1]), ft = (n) => (n < 0.75 ? 'right beside' : Math.round(n) + (Math.round(n) === 1 ? ' foot' : ' feet'));
  const inside = (px, py, b) => px - P >= b[0] && px + P <= b[2] && py - P >= b[1] && py + P <= b[3];
  function rules(px, py) {
    const o = {}, wd = Math.min(...WINS.map((w) => box(px, py, [w[0], w[1], w[2], w[3]]))) - P, eave = EAVE - py - P, tree = pt(px, py, TREE) - TREE[2] - P, pool = box(px, py, POOL) - P, gr = pt(px, py, GRILL) - P, gas = pt(px, py, GAS) - P, play = box(px, py, PLAY) - P, walk = box(px, py, WALK) - P;
    const hard = inside(px, py, PATIO) || inside(px, py, BASE); o.ground = [hard, hard ? 'Level and solid.' : 'That’s gravel. A set base would fix it.'];
    const sky = eave > 5.2 && tree > 8.4; o.sky = [sky, sky ? 'Nothing overhead, and nothing leaning in.' : eave <= 5.2 ? 'Too close under the roof edge.' : 'The tree is in the way.'];
    o.glass = [wd >= 5, wd >= 5 ? `The nearest one is ${ft(wd)} away.` : `One is ${wd < 0.75 ? 'right beside it' : 'only ' + ft(wd) + ' away'}.`];
    const f = [[pool, 'the pool'], [gr, 'the grill'], [gas, 'the gas meter']].sort((a, b) => a[0] - b[0])[0]; o.fire = [f[0] >= 10, f[0] >= 10 ? `The nearest is ${f[1]}, ${ft(f[0])} away.` : `It’s ${f[0] < 0.75 ? 'right beside' : 'only ' + ft(f[0]) + ' from'} ${f[1]}.`];
    const n = Math.min(play, walk); o.feet = [n >= 4, n >= 4 ? 'Out of everyone’s way.' : play < walk ? 'The kids play here.' : 'People come through the gate here.'];
    const room = px - half >= 1 && px + half <= W - 1 && py + P < 33.4; o.roof = [room, room ? 'Both halves can open.' : 'One half would hit the wall.']; return o;
  }
  const good = (px, py) => Object.values(rules(px, py)).every((r) => r[0]);
  function show() {
    post.setAttribute('transform', `translate(${x} ${y})`); const r = rules(x, y); let bad = 0; li.forEach((e) => { const q = r[e.dataset.r]; e.className = q[0] ? 'ok' : 'no'; $('span', e).textContent = q[1]; if (!q[0]) bad++; });
    root.dataset.ok = bad === 0; const d = Math.hypot(x - PLUG[0], y - PLUG[1]); $('#sp-line').setAttribute('d', `M${PLUG[0]} ${PLUG[1]}V${Math.min(33, y + 3)}L${x} ${y}`);
    say.innerHTML = bad ? `<b>Not here.</b> ${bad === 1 ? 'One thing' : ['', '', 'Two', 'Three', 'Four', 'Five', 'Six'][bad] + ' things'} to sort out.` : `<b>This spot works.</b> The outlet is ${ft(d)} away.`; post.setAttribute('aria-valuetext', say.textContent);
  }
  const at = (e) => { const m = svg.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y]; };
  const move = (nx, ny) => { x = clamp(nx, 1.4, W - 1.4); y = clamp(ny, 1.4, 32.6); show(); }; let grab = null, fly = 0;
  svg.addEventListener('pointerdown', (e) => { const p = at(e); cancelAnimationFrame(fly); const near = Math.hypot(p[0] - x, p[1] - y) < 5; if (!near && e.pointerType === 'touch') return; grab = near ? [x - p[0], y - p[1]] : [0, 0]; svg.setPointerCapture(e.pointerId); move(p[0] + grab[0], p[1] + grab[1]); root.classList.add('held'); });
  svg.addEventListener('pointermove', (e) => { if (!grab) return; const p = at(e); move(p[0] + grab[0], p[1] + grab[1]); }); ['pointerup', 'pointercancel'].forEach((k) => svg.addEventListener(k, () => { grab = null; root.classList.remove('held'); }));
  svg.addEventListener('click', (e) => { const p = at(e); if (Math.hypot(p[0] - x, p[1] - y) > 5) move(p[0], p[1]); });
  post.addEventListener('keydown', (e) => { const s = e.shiftKey ? 3 : 1, k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key]; if (k) { e.preventDefault(); move(x + k[0], y + k[1]); } });
  const zone = $('#sp-zone'); let d = ''; for (let j = 1.5; j < 33; j += 0.25) { let a = null; for (let i = 1.5; i <= W; i += 0.25) { const g = good(i, j); if (g && a === null) a = i; if (!g && a !== null) { d += `M${a - 0.13} ${j - 0.13}H${i - 0.13}v.26H${a - 0.13}z`; a = null; } } } zone.setAttribute('d', d);
  $('#sp-show').addEventListener('click', (e) => { const on = root.classList.toggle('zones'); e.currentTarget.setAttribute('aria-pressed', on); });
  $('#sp-best').addEventListener('click', () => { const a = [x, y], b = [15.5, 24.2], t0 = performance.now(); if (reduce) return move(...b); const go = (t) => { const k = clamp((t - t0) / 700), q = 1 - Math.pow(1 - k, 3); move(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q); if (k < 1) fly = requestAnimationFrame(go); }; fly = requestAnimationFrame(go); });
  show();
}
