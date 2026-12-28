// Set off an alarm: Sentinel and Guardian answer on the cutaway of the home.
import { $, $$, reduce, clamp, mix, ease, whileSeen } from './_util.js';
import { at, ground, LOT, POST, inHouse, sprite, heading, picture, disc, path, ASPECT, PXM, NODE, nearest, route } from './_lot.js';

const root = $('#sim');
if (root) {
  const cv = $('canvas', root), ctx = cv.getContext('2d'), base = $('.sim-base', root), list = $('#sim-steps'), win = $('#sim-win'), state = $('#sim-state'), sub = $('#sim-sub'), clock = $('#sim-clock');
  const A = {}; const load = () => { if (A.air) return; const big = innerWidth > 900; A.lit = picture(big ? '/assets/img/cut-lit-1600.webp' : '/assets/img/cut-lit-1000.webp'); A.air = picture(big ? '/assets/img/sprite-sentinel.webp' : '/assets/img/sprite-sentinel-s.webp'); A.rob = picture('/assets/img/sprite-guardian.webp'); A.man = picture('/assets/img/sprite-person.webp'); A.coon = picture('/assets/img/sprite-raccoon.webp'); };
  let W = 0, dpr = 1; const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); const w = Math.round(cv.clientWidth * dpr); if (w && w !== W) { W = w; cv.width = w; cv.height = Math.round(w * ASPECT); } };
  new ResizeObserver(() => { size(); wake(); }).observe(cv);
  const off = document.createElement('canvas'), ox = off.getContext('2d');

  // where everything is
  const air = { p: [...POST], h: [0, -1], up: 0, beam: 0 }, rob = { p: [-4.9, -2], h: [1, 0], i: 0 };
  const ROUND = [[-4.9, -2], [0, -2], [4.8, -2], [4.8, -5.9], [0, -5.9], [-2.6, -6.1], [-4.6, -6.1], [-5.1, -4]];
  let ev = null, T = 0, seat = 0; // T = seconds since the event began
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const wallPoint = (x, y) => { const L = LOT, c = [[L.x0, clamp(y, -8.5, L.y1 - 1)], [L.x1, clamp(y, -8.5, L.y1 - 1)], [clamp(x, L.x0 + 1, L.x1 - 1), L.y1], [clamp(x, L.x0 + 1, L.x1 - 1), L.y0]]; return c.sort((a, b) => near(a, [x, y]) - near(b, [x, y]))[0]; };
  const outward = (p) => (Math.abs(p[0]) > 17.9 ? [Math.sign(p[0]), 0] : [0, Math.sign(p[1])]);
  const side = (p) => (p[0] > 17.9 ? 'east wall' : p[0] < -17.9 ? 'west wall' : p[1] > 14.9 ? 'back wall' : 'front of the property');
  const time = (s) => { const t = 2 * 3600 + 13 * 60 + 7 + s, m = Math.floor(t / 60) % 60, q = Math.floor(t % 60); return `2:${String(m).padStart(2, '0')}:${String(q).padStart(2, '0')} a.m.`; };

  const SCRIPT = {
    person: (e) => { const s = e.spot; return { steps: [
      [0, 'A sensor trips', `Something moved at the ${s}.`], [1.2, 'Sentinel launches', 'The Post opens and it lifts straight out.'], [e.eta, 'The Hub takes a look', 'It’s a person. 98% sure.'],
      [e.eta + 1.6, 'Light on, voice on', '“You’re on camera. Police contact is ready.”'], [e.eta + 3.6, 'Your phone rings through', 'Live video, and 911 one tap away. On Total, an agent is already watching.'], [e.eta + 6.2, 'They leave', 'Nobody got in. The video is saved and sealed.']],
      state: [[0, 'Checking', 'off'], [e.eta, 'Person at the ' + s, 'red'], [e.eta + 7.4, 'All secure', '']], end: e.eta + 13, done: 'Nobody got inside, and you got one alert that mattered.' }; },
    raccoon: (e) => ({ steps: [
      [0, 'A sensor trips', 'Something warm is moving by the pool.'], [1.2, 'Sentinel launches', 'The Post opens and it lifts straight out.'], [e.eta, 'The Hub takes a look', 'It’s an animal. A raccoon, in fact.'], [e.eta + 1.8, 'It lets you sleep', 'No alert, no siren. The visit goes in the log.'], [e.eta + 3.2, 'Sentinel goes home', 'Back to the Post to charge.']],
      state: [[0, 'Checking', 'off'], [e.eta + 1.2, 'All secure', '']], end: e.eta + 9, done: 'You slept through it, which is the point.' }),
    glass: (e) => ({ steps: [
      [0, 'Guardian hears glass break', 'The sound came from the ' + e.room + '.'], [0.9, 'It rolls over to look', 'The mast camera goes up on the way.'], [e.eta, 'The Hub takes a look', 'There’s a person inside.'], [e.eta + 1.4, 'Siren and strobe', 'Guardian makes it loud and bright.'], [e.eta + 3, 'Your phone rings through', 'Live video, and 911 one tap away.'], [e.eta + 4.6, 'Everything is recorded', 'Video from inside and out, ready for police.']],
      state: [[0, 'Checking', 'off'], [e.eta, 'Person in the ' + e.room, 'red'], [e.eta + 9.5, 'All secure', '']], end: e.eta + 13, done: 'Sentinel covers the doors outside while Guardian holds the room.' }),
  };

  const ROOMS = [['kitchen', 4.6, 10, -9, -1], ['dining room', 0.2, 4.6, -9, -1], ['living room', -6, 0.2, -9, -1], ['main bedroom', -12, -6, -9, -2.2], ['hallway', -12, -6, -2.2, -1], ['bedroom', -12, -6, -1, 4], ['bedroom', -12, -6, 4, 8]];
  const roomAt = (x, y) => (ROOMS.find((r) => x >= r[1] && x <= r[2] && y >= r[3] && y <= r[4]) || ROOMS[2])[0];

  function run(kind, spot) {
    load(); const e = { kind };
    if (kind === 'glass') { e.at = spot || [6.9, -2]; e.room = roomAt(...e.at); e.road = [[...rob.p], ...route(rob.p, e.at)]; let l = 0; for (let i = 1; i < e.road.length; i++) l += near(e.road[i - 1], e.road[i]); e.len = l; e.eta = 0.9 + Math.max(1.6, l / 3.6); e.hold = [4, 9]; }
    else {
      if (kind === 'raccoon') { e.at = spot || [2.4, 10.2]; e.spot = 'pool'; e.hold = [e.at[0] + 2.2, e.at[1] - 1.6]; }
      else { e.at = spot || [18, 1.8]; const o = outward(e.at); e.out = o; e.spot = !spot || (e.at[0] > 17.9 && Math.abs(e.at[1] - 1.8) < 1.6) ? 'side gate' : side(e.at); e.hold = [e.at[0] - o[0] * 3.4 + o[1] * 0.8, e.at[1] - o[1] * 3.4 + o[0] * 0.8]; }
    }
    e.from = [...air.p]; e.dist = near(e.from, e.hold); if (kind !== 'glass') e.eta = 2.4 + Math.max(1.5, e.dist / 9.5);
    Object.assign(e, SCRIPT[kind](e)); e.k = 0; e.s = 0; ev = e; T = 0; list.innerHTML = ''; list.classList.remove('done'); $$('[data-run]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.run === kind && !spot)); wake();
    if (reduce) { T = e.end - 4; }
  }
  const say = (i) => { const s = ev.steps[i], li = document.createElement('li'); li.innerHTML = `<time class="num">${time(s[0] * 2.4)}</time><div><b></b><span></span></div>`; $('b', li).textContent = s[1]; $('span', li).textContent = s[2]; list.append(li); requestAnimationFrame(() => li.classList.add('in')); };

  // ---- one step of time
  const go = (p, q, sp, dt) => { const d = near(p, q); if (d < 0.02) return 0; const k = Math.min(1, (sp * dt) / d); p[0] += (q[0] - p[0]) * k; p[1] += (q[1] - p[1]) * k; return d; };
  const turn = (h, d, dt) => { const l = Math.hypot(...d) || 1, k = 1 - Math.exp(-dt * 6); h[0] = mix(h[0], d[0] / l, k); h[1] = mix(h[1], d[1] / l, k); };
  function patrol(dt) { const q = ROUND[rob.i], d = go(rob.p, q, 1.15, dt); if (d < 0.05) rob.i = (rob.i + 1) % ROUND.length; else turn(rob.h, [q[0] - rob.p[0], q[1] - rob.p[1]], dt); }
  function step(dt) {
    seat += dt;
    if (!ev) { patrol(dt); air.up = Math.max(0, air.up - dt); return; }
    T += dt; const e = ev, back = e.kind === 'raccoon' ? e.eta + 3 : e.eta + (e.kind === 'glass' ? 8.6 : 8.2);
    while (e.k < e.steps.length && T >= e.steps[e.k][0]) say(e.k++);
    while (e.s < e.state.length && T >= e.state[e.s][0]) { const s = e.state[e.s++]; state.textContent = s[1]; win.className = 'hub ' + s[2]; sub.textContent = s[1] === 'All secure' ? e.done : s[2] === 'red' ? 'AeroHome is on it.' : 'Something happened. Finding out what.'; }
    clock.textContent = time(Math.min(T, e.end) * 2.4);
    // Sentinel
    const start = e.kind === 'glass' ? 1.6 : 1.2, t = clamp((T - start) / (Math.max(e.eta, 3.4) - start)), r = clamp((T - back) / 3.6);
    if (T < start) { air.p = [...e.from]; } else if (r <= 0) { const lift = clamp(t / 0.3), mv = ease(clamp((t - 0.16) / 0.84)); air.up = Math.max(air.up, ease(lift)); air.p[0] = mix(e.from[0], e.hold[0], mv); air.p[1] = mix(e.from[1], e.hold[1], mv); const look = mv < 0.7 && e.dist > 0.5 ? [e.hold[0] - e.from[0], e.hold[1] - e.from[1]] : e.kind === 'glass' ? [-0.4, -1] : [e.at[0] - air.p[0], e.at[1] - air.p[1]]; turn(air.h, look, dt); if (!e.stay) e.stay = null; }
    else { const mv = ease(clamp(r / 0.8)); air.p[0] = mix(e.hold[0], POST[0], mv); air.p[1] = mix(e.hold[1], POST[1], mv); air.up = 1 - ease(clamp((r - 0.72) / 0.28)); turn(air.h, r < 0.7 ? [POST[0] - e.hold[0], POST[1] - e.hold[1]] : [0, -1], dt); }
    const want = e.kind === 'person' ? T > e.eta + 1.5 && T < e.eta + 6.6 : e.kind === 'raccoon' ? T > e.eta - 0.5 && T < e.eta + 1.9 : false; air.beam = clamp(air.beam + (want ? dt * 5 : -dt * 4));
    // Guardian
    if (e.kind === 'glass' && T < back) { const s = clamp((T - 0.9) / (e.eta - 0.9)) * e.len; let a = 0; for (let i = 1; i < e.road.length; i++) { const l = near(e.road[i - 1], e.road[i]); if (s <= a + l || i === e.road.length - 1) { const k = l ? clamp((s - a) / l) : 1; rob.p = [mix(e.road[i - 1][0], e.road[i][0], k), mix(e.road[i - 1][1], e.road[i][1], k)]; if (l > 0.05) turn(rob.h, k < 1 ? [e.road[i][0] - e.road[i - 1][0], e.road[i][1] - e.road[i - 1][1]] : [e.at[0] - rob.p[0] + 0.01, e.at[1] - rob.p[1]], dt); break; } a += l; } rob.i = ROUND.map((q, i) => [near(q, rob.p), i]).sort((a, b) => a[0] - b[0])[0][1]; }
    else patrol(dt);
    if (T > e.end) { ev = null; air.p = [...POST]; air.up = 0; list.classList.add('done'); }
  }

  // ---- drawing
  const ring = (x, y, r, col, w = 2, dash) => { disc(ctx, x, y, r, W); ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.restore(); ctx.strokeStyle = col; ctx.lineWidth = w * dpr; ctx.setLineDash(dash ? dash.map((d) => d * dpr) : []); ctx.stroke(); ctx.setLineDash([]); };
  function reveal(x, y, r, k) { // the searchlight shows the yard as it looks in full light
    if (!A.lit || !A.lit.complete || !A.lit.naturalWidth || k <= 0) return; const c = at(x, y), R = r * PXM * W * 1.12, bx = Math.max(0, Math.floor(c[0] * W - R)), by = Math.max(0, Math.floor(c[1] * W - R)), bw = Math.min(W, Math.ceil(c[0] * W + R)) - bx, bh = Math.min(cv.height, Math.ceil(c[1] * W + R)) - by; if (bw < 2 || bh < 2) return;
    if (off.width < bw || off.height < bh) { off.width = Math.max(off.width, bw); off.height = Math.max(off.height, bh); } ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalCompositeOperation = 'source-over'; ox.clearRect(0, 0, off.width, off.height);
    const o = at(x, y), X = at(x + r, y), Y = at(x, y + r); ox.setTransform((X[0] - o[0]) * W, (X[1] - o[1]) * W, (Y[0] - o[0]) * W, (Y[1] - o[1]) * W, o[0] * W - bx, o[1] * W - by); const g = ox.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#000'); g.addColorStop(0.62, 'rgba(0,0,0,.96)'); g.addColorStop(0.84, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'transparent'); ox.fillStyle = g; ox.beginPath(); ox.arc(0, 0, 1, 0, 7); ox.fill();
    ox.setTransform(1, 0, 0, 1, 0, 0); ox.globalCompositeOperation = 'source-in'; const s = A.lit.naturalWidth / W; ox.drawImage(A.lit, bx * s, by * s, bw * s, bh * s, 0, 0, bw, bh); ctx.globalAlpha = k; ctx.drawImage(off, 0, 0, bw, bh, bx, by, bw, bh); ctx.globalAlpha = 1;
  }
  const label = (x, y, z, txt, col) => { const p = at(x, y, z); ctx.font = `600 ${13 * dpr}px "IBM Plex Sans",system-ui,sans-serif`; const w = ctx.measureText(txt).width + 18 * dpr, h = 26 * dpr, X = clamp(p[0] * W - w / 2, 4, W - w - 4), Y = p[1] * W - h; ctx.fillStyle = 'rgba(6,8,12,.86)'; ctx.fillRect(X, Y, w, h); ctx.fillStyle = col; ctx.fillRect(X, Y, 3 * dpr, h); ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(txt, X + 11 * dpr, Y + h / 2 + dpr * 0.5); };
  function draw() {
    if (!W) size(); if (!W) return; ctx.clearRect(0, 0, W, cv.height); const e = ev, big = W / dpr < 560 ? 1.35 : 1;
    // property line, always kept to
    const L = LOT; path(ctx, [[L.x0, L.y0], [L.x1, L.y0], [L.x1, L.y1], [L.x0, L.y1]], W, true); ctx.strokeStyle = 'rgba(243,220,156,.34)'; ctx.lineWidth = 1.5 * dpr; ctx.setLineDash([5 * dpr, 7 * dpr]); ctx.lineDashOffset = -seat * 9 * dpr; ctx.stroke(); ctx.setLineDash([]);
    const alt = 7.6 * air.up, A0 = [air.p[0], air.p[1], POST[2] + alt]; let who = null;
    if (e) {
      if (e.kind === 'person') { const o = e.out, gone = clamp((T - e.eta - 4.2) / 3.4), come = clamp(T / 1.6), x = e.at[0] + o[0] * (1.0 + (1 - come) * 2.4 + gone * 7), y = e.at[1] + o[1] * (1.0 + (1 - come) * 2.4 + gone * 7); who = [x, y, 1 - gone, gone > 0 ? o : [-o[0], -o[1]]]; }
      if (e.kind === 'raccoon') { const w = T * 0.42, gone = clamp((T - e.eta - 2) / 5); who = [e.at[0] - w * 0.5, e.at[1] + Math.sin(T * 0.8) * 0.3, 1 - gone, [-1, Math.cos(T * 0.8) * 0.3]]; }
      if (e.kind === 'glass') who = [clamp(e.at[0] + 0.9, -11.4, 9.4), clamp(e.at[1] + 0.2, -8.4, 7.4), 1 - clamp((T - e.eta - 5) / 2.5), [-1, 0]];
      if (T < e.eta) { const k = (T % 1.3) / 1.3; ring(e.at[0], e.at[1], 0.5 + k * 3.2, `rgba(255,179,71,${1 - k})`, 2); }
    }
    // light on the ground and the beam to it
    const tgt = who || [air.p[0], air.p[1]]; if (air.beam > 0 && who) { reveal(tgt[0], tgt[1], 3.5, air.beam * (e.kind === 'raccoon' ? 0.8 : 1)); disc(ctx, tgt[0], tgt[1], 3.3, W); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(255,238,204,${0.42 * air.beam})`); g.addColorStop(0.6, `rgba(255,236,200,${0.2 * air.beam})`); g.addColorStop(1, 'rgba(255,236,200,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.fill(); ctx.restore(); }
    if (who && who[2] > 0) { const p = at(who[0], who[1], e.kind === 'raccoon' ? 0.16 : 0.72); if (e.kind === 'raccoon') sprite(ctx, A.coon, heading(who[3][0], who[3][1], 8), 4, 240, p[0], p[1], 1.1 * PXM * 2.1 * big, W, who[2]); else { const g = at(who[0], who[1], 0.9), R = 1.5 * PXM * W, gr = ctx.createRadialGradient(g[0] * W, g[1] * W, 0, g[0] * W, g[1] * W, R); gr.addColorStop(0, `rgba(255,110,60,${0.34 * who[2]})`); gr.addColorStop(1, 'transparent'); ctx.fillStyle = gr; ctx.fillRect(g[0] * W - R, g[1] * W - R, R * 2, R * 2); sprite(ctx, A.man, heading(who[3][0], who[3][1], 8), 4, 280, p[0], p[1], 2.3 * PXM * 1.35 * big, W, who[2]); } }
    // Guardian
    { const p = at(rob.p[0], rob.p[1], 0.27 * 1.9); if (e && e.kind === 'glass' && T > e.eta + 1.3 && T < e.eta + 7.5 && Math.floor(T * 6) % 2) { const g = at(rob.p[0], rob.p[1], 0.8), R = 3.2 * PXM * W, gr = ctx.createRadialGradient(g[0] * W, g[1] * W, 0, g[0] * W, g[1] * W, R); gr.addColorStop(0, 'rgba(255,250,240,.75)'); gr.addColorStop(1, 'transparent'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.fillRect(g[0] * W - R, g[1] * W - R, R * 2, R * 2); ctx.globalCompositeOperation = 'source-over'; } if (e && e.kind === 'glass') ring(rob.p[0], rob.p[1], 0.75, 'rgba(255,179,71,.8)', 2); sprite(ctx, A.rob, heading(rob.h[0], rob.h[1], 16), 8, 240, p[0], p[1], 0.92 * PXM * 1.9 * big, W); }
    // Sentinel with its shadow, height line and light
    if (air.up > 0.01) {
      disc(ctx, A0[0], A0[1], 1.1, W); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'transparent'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, 7); ctx.fill(); ctx.restore();
      const a = at(A0[0], A0[1], 0), b = at(...A0); ctx.strokeStyle = 'rgba(243,220,156,.5)'; ctx.lineWidth = dpr; ctx.setLineDash([2 * dpr, 4 * dpr]); ctx.beginPath(); ctx.moveTo(a[0] * W, a[1] * W); ctx.lineTo(b[0] * W, b[1] * W); ctx.stroke(); ctx.setLineDash([]);
      if (air.beam > 0 && who) { const q = at(tgt[0], tgt[1], 0), r = 3 * PXM * W, dx = q[0] * W - b[0] * W, dy = q[1] * W - b[1] * W, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, gr = ctx.createLinearGradient(b[0] * W, b[1] * W, q[0] * W, q[1] * W); gr.addColorStop(0, `rgba(255,244,218,${0.6 * air.beam})`); gr.addColorStop(0.55, `rgba(255,240,206,${0.17 * air.beam})`); gr.addColorStop(1, 'rgba(255,240,206,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(b[0] * W, b[1] * W); ctx.lineTo(q[0] * W + nx * r, q[1] * W + ny * r * 0.8); ctx.lineTo(q[0] * W - nx * r, q[1] * W - ny * r * 0.8); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      sprite(ctx, A.air, heading(air.h[0], air.h[1], 24), 6, 340, b[0], b[1], 0.66 * PXM * mix(2.2, 6.4, air.up) * big, W);
      if (Math.floor(seat * 0.9) !== Math.floor((seat - 0.09) * 0.9)) { const R = 10 * dpr, gr = ctx.createRadialGradient(b[0] * W, b[1] * W - 6 * dpr, 0, b[0] * W, b[1] * W - 6 * dpr, R); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'transparent'); ctx.fillStyle = gr; ctx.fillRect(b[0] * W - R, b[1] * W - R - 6 * dpr, R * 2, R * 2); }
    }
    if (who && e.kind !== 'raccoon' && T > e.eta && who[2] > 0.3) label(who[0], who[1], 2.7, e.kind === 'glass' ? 'Person inside' : 'Person, 98%', '#ff5a4e');
    if (who && e.kind === 'raccoon' && T > e.eta && who[2] > 0.3) label(who[0], who[1], 1.5, 'Raccoon', '#ffb347');
  }
  const wake = whileSeen(root, (t, dt) => { step(dt); draw(); });
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { load(); o.disconnect(); } }, { rootMargin: '400px' }).observe(root);

  cv.addEventListener('click', (m) => { const b = cv.getBoundingClientRect(), u = (m.clientX - b.left) / b.width, v = ((m.clientY - b.top) / b.height) * ASPECT, g = ground(u, v), hi = ground(u, v, 1.6); if (inHouse(...hi)) run('glass', NODE[nearest(hi)].slice()); else run('person', wallPoint(...g)); });
  $$('[data-run]').forEach((b) => b.addEventListener('click', () => { run(b.dataset.run); if (innerWidth < 900) root.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }));
  // the first alarm goes off by itself once the picture has been in view for a moment
  let first = 0; new IntersectionObserver((e, o) => { clearTimeout(first); if (e[0].isIntersecting) first = setTimeout(() => { o.disconnect(); if (!ev && !list.children.length) run('person'); }, 1500); }, { threshold: 0.55 }).observe(root);
}
