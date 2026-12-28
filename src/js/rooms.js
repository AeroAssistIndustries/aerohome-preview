// Rooms Guardian may enter: tap one and its nightly round changes.
import { $, $$, reduce, whileSeen } from './_util.js';
import { at, ground, sprite, heading, picture, disc, path, ASPECT, PXM, NODE, route } from './_lot.js';
const view = $('#rooms-view');
if (view) {
  const R = [
    { n: 'Living and dining', r: [-6, -9, 4.6, -1], k: ['g', 'b', 'e'] }, { n: 'Kitchen', r: [4.6, -9, 10, -1], k: ['c', 'd'] }, { n: 'Hallway', r: [-12, -2.2, -6, -1], k: ['i'], need: true },
    { n: 'Main bedroom', r: [-12, -5.1, -6, -2.2], k: ['n'], off: true }, { n: 'Kids’ room', r: [-10.8, -1, -6, 3.1], k: ['k'], off: true }, { n: 'Study and guest room', r: [-10.8, 4.75, -6, 8], k: ['m'], off: true }];
  const cv = $('canvas', view), ctx = cv.getContext('2d'), img = $('img', view), list = $('#rooms-list'), say = $('#rooms-say'), rob = picture('/assets/img/sprite-guardian.webp'), Z = 1.72, CX = 0.415, CY = 0.285; // how far the picture is zoomed in, and on what
  img.style.cssText = `width:${Z * 100}%;height:auto;left:${(0.5 - CX * Z) * 100}%;top:${(0.5 - (CY / ASPECT) * Z * ASPECT * 1.6) * 100}%`;
  let W = 0, dpr = 1, road = [], leg = 0, p = [-4.9, -2], h = [1, 0], hot = -1, t = 0;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); const w = Math.round(cv.clientWidth * dpr); if (w && w !== W) { W = w; cv.width = w; cv.height = Math.round(w / 1.6); } };
  const plan = () => { const shut = R.filter((q) => q.off).flatMap((q) => q.k), go = R.filter((q) => !q.off).flatMap((q) => q.k); let at0 = p, out = []; const rest = [...go]; while (rest.length) { rest.sort((a, b) => Math.hypot(NODE[a][0] - at0[0], NODE[a][1] - at0[1]) - Math.hypot(NODE[b][0] - at0[0], NODE[b][1] - at0[1])); const k = rest.shift(), r = route(at0, NODE[k], shut); out.push(...r.slice(out.length ? 1 : 0)); at0 = NODE[k]; } out.push(...route(at0, NODE.a, shut).slice(1)); road = out.length ? out : [NODE.a]; leg = 0; };
  const tell = () => { const n = R.filter((q) => !q.off).length, b = R.filter((q) => q.off).map((q) => q.n.toLowerCase()); say.textContent = b.length ? `Guardian’s round covers ${n} of ${R.length} areas and stays out of the ${b.length > 1 ? b.slice(0, -1).join(', the ') + ' and the ' + b[b.length - 1] : b[0]}.` : 'Guardian checks the whole house. Close its camera cover any time you want privacy.'; };
  R.forEach((q, i) => { const li = document.createElement('li'); li.innerHTML = `<button type="button" aria-pressed="${!!q.off}">${q.n}<em></em></button>`; const b = $('button', li); q.b = b; b.addEventListener('click', () => flip(i)); b.addEventListener('pointerenter', () => { hot = i; wake(); }); b.addEventListener('pointerleave', () => { hot = -1; }); list.append(li); });
  const mark = () => R.forEach((q) => { q.b.setAttribute('aria-pressed', !!q.off); $('em', q.b).textContent = q.off ? 'Off-limits' : 'Allowed'; });
  const flip = (i) => { R[i].off = !R[i].off; if (R[2].off && i === 2) R.slice(3).forEach((q) => (q.off = true)); if (i > 2 && !R[i].off) R[2].off = false; mark(); plan(); tell(); wake(); };
  mark(); plan(); tell();
  const toView = (u, v) => [(u - CX) * Z + 0.5, (v - CY) * Z + 0.5 / 1.6];
  const draw = () => {
    size(); if (!W) return; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, cv.height); const S = W * Z; ctx.setTransform(1, 0, 0, 1, (0.5 - CX * Z) * W, (0.5 / 1.6 - CY * Z) * W);
    R.forEach((q, i) => { const [a, b, c, d] = q.r; path(ctx, [[a, b, 3], [c, b, 3], [c, d, 3], [a, d, 3]], S, true); if (q.off) { ctx.fillStyle = 'rgba(150,26,22,.5)'; ctx.fill(); ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,120,108,.5)'; ctx.lineWidth = 1.4 * dpr; const m = at(a, b, 3), n = at(c, d, 3); ctx.beginPath(); for (let x = Math.min(m[0], n[0]) * S - S * 0.1; x < Math.max(m[0], n[0]) * S + S * 0.2; x += 13 * dpr) { ctx.moveTo(x, 0); ctx.lineTo(x - S * 0.4, S * 0.8); } ctx.stroke(); ctx.restore(); path(ctx, [[a, b, 3], [c, b, 3], [c, d, 3], [a, d, 3]], S, true); } if (i === hot || q.off) { ctx.strokeStyle = q.off ? 'rgba(255,138,128,.95)' : 'rgba(243,220,156,.95)'; ctx.lineWidth = 2 * dpr; ctx.stroke(); } });
    path(ctx, road, S); ctx.strokeStyle = 'rgba(243,220,156,.75)'; ctx.lineWidth = 2 * dpr; ctx.setLineDash([3 * dpr, 6 * dpr]); ctx.lineDashOffset = -t * 14 * dpr; ctx.stroke(); ctx.setLineDash([]);
    disc(ctx, p[0], p[1], 0.62, S); ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.restore(); ctx.fillStyle = 'rgba(255,179,71,.3)'; ctx.fill(); const s = at(p[0], p[1], 0.45); sprite(ctx, rob, heading(h[0], h[1], 16), 8, 240, s[0], s[1], 0.92 * PXM * 1.5, S);
  };
  const wake = whileSeen(view, (_, dt) => { t += dt; const q = road[leg % road.length], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy); if (d < 0.05) leg = (leg + 1) % road.length; else if (!reduce) { const k = Math.min(1, (1.7 * dt) / d); p = [p[0] + dx * k, p[1] + dy * k]; const e = 1 - Math.exp(-dt * 7); h = [h[0] + (dx / d - h[0]) * e, h[1] + (dy / d - h[1]) * e]; } draw(); });
  const pick = (m) => { const b = cv.getBoundingClientRect(), u = (m.clientX - b.left) / b.width, v = (m.clientY - b.top) / b.width, g = ground((u - 0.5) / Z + CX, (v - 0.5 / 1.6) / Z + CY, 2.4); return R.findIndex((q) => g[0] > q.r[0] && g[0] < q.r[2] && g[1] > q.r[1] && g[1] < q.r[3]); };
  cv.addEventListener('pointermove', (m) => { hot = m.pointerType === 'mouse' ? pick(m) : -1; }); cv.addEventListener('pointerleave', () => { hot = -1; }); cv.addEventListener('click', (m) => { const i = pick(m); if (i >= 0) flip(i); });
}
