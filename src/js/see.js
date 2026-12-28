// See what Sentinel sees: one view, three zoom steps, three kinds of camera.
import { $, $$, clamp, mix, reduce } from './_util.js';
const box = $('#see');
if (box) {
  const pics = $('.see-pics', box), tags = $('.see-tags', box), zoom = $('#zoom'), zo = $('#zoom-o'), say = $('.see-say', box), view = $('.see-view', box), F = [24 * 1, 70, 190], SET = [1, 3, 8];
  // where the closer pictures sit inside the wider one, worked out from the camera itself: [centre x, centre y, share of width, turn]
  const G = JSON.parse(document.getElementById('see-map').textContent); let lens = 'pov', z = 0, goal = 0, raf = 0; const layers = {};
  const make = (k) => { if (layers[k]) return layers[k]; const g = document.createElement('div'); g.className = 'set'; SET.forEach((s) => { const p = document.createElement('picture'); p.innerHTML = `<source type="image/avif" srcset="${[800, 1400, 2000].map((w) => `/assets/img/${k}-${s}-${w}.avif ${w}w`).join(', ')}" sizes="(max-width:900px) 100vw, 64vw"><img src="/assets/img/${k}-${s}-1400.jpg" alt="" decoding="async">`; g.append(p); }); pics.append(g); return (layers[k] = g); };
  const TAGS = [['Person', 'red', G.person], ['Raccoon', 'amber', G.raccoon], ['Car, parked', '', G.car]].map(([t, c, p]) => { const e = document.createElement('div'); e.className = 'tag ' + c; e.innerHTML = '<i></i><b></b>'; $('b', e).textContent = t; tags.append(e); return { e, p }; });
  const mag = (v) => (v < 0.5 ? mix(1, 3, v / 0.5) : mix(3, 8, (v - 0.5) / 0.5));
  function draw() {
    const v = z, a = v < 0.5 ? 0 : 1, t = a ? (v - 0.5) / 0.5 : v / 0.5, near = G.steps[a], s = Math.pow(1 / near[2], t); // scale of the wider picture while moving in
    const cx = near[0], cy = near[1], k = (s - 1) / (1 / near[2] - 1 || 1), tx = -(cx - 0.5) * s * clamp(k * (1 / near[2]) / s), ty = -(cy - 0.5) * s * clamp(k * (1 / near[2]) / s), blend = clamp((t - 0.55) / 0.35);
    Object.values(layers).forEach((g) => [...g.children].forEach((im, i) => { const on = i === a || i === a + 1; im.style.visibility = on ? 'visible' : 'hidden'; if (i === a) { im.style.opacity = 1; im.style.transform = `translate(${tx * 100}%,${ty * 100}%) scale(${s})`; } else if (i === a + 1) { const q = s * near[2]; im.style.opacity = blend; im.style.transform = `translate(${((cx - 0.5) * s + tx) * 100}%,${((cy - 0.5) * s + ty) * 100}%) scale(${q})`; } }));
    const m = mag(v); zo.textContent = (m < 9.95 && m % 1 > 0.04 ? m.toFixed(1) : Math.round(m)) + '×'; $('#hud-z').textContent = m.toFixed(1) + '×'; zoom.setAttribute('aria-valuetext', m.toFixed(1) + ' times');
    TAGS.forEach(({ e, p }) => { const q = p[a]; if (!q) { e.style.opacity = 0; return; } const x = 0.5 + (q[0] - 0.5) * s + tx, y = 0.5 + (q[1] - 0.5) * s + ty, w = q[2] * s, h = q[3] * s, vis = x > 0.02 && x < 0.98 && y > 0.05 && y < 0.95; e.style.opacity = vis ? 1 : 0; e.style.left = x * 100 + '%'; e.style.top = y * 100 + '%'; e.style.width = w * 100 + '%'; e.style.height = h * 160 + '%'; });
    const c = m > 5 ? ['Person at the side gate.', 'Hood up, hands empty. The Hub is 98% sure, so Sentinel turns its light on and your phone rings.'] : m > 2 ? ['There they are.', 'Standing behind the side gate, just outside the wall. Keep going.'] : lens === 'pov' ? ['Three things out there.', 'A parked car, something small in the gravel, and someone by the gate. Try thermal.'] : ['Now it’s obvious.', 'Warm bodies glow. The small one is a raccoon, so nobody gets woken up for it. The tall one is not.'];
    if (say.dataset.k !== c[0]) { say.dataset.k = c[0]; $('b', say).textContent = c[0]; $('span', say).textContent = c[1]; }
  }
  const run = () => { raf = 0; const d = goal - z; z = Math.abs(d) < 0.0008 || reduce ? goal : z + d * 0.16; draw(); if (z !== goal) raf = requestAnimationFrame(run); };
  const kick = () => { if (!raf) raf = requestAnimationFrame(run); };
  zoom.addEventListener('input', () => { goal = +zoom.value; kick(); });
  const to = (v) => { goal = clamp(v); zoom.value = goal; zoom.fill && zoom.fill(); kick(); };
  $$('[data-lens]', box).forEach((b) => b.addEventListener('click', () => { lens = b.dataset.lens; make(lens); $$('[data-lens]', box).forEach((o) => o.setAttribute('aria-pressed', o === b)); Object.entries(layers).forEach(([k, g]) => g.classList.toggle('on', k === lens)); view.dataset.lens = lens; say.dataset.k = ''; draw(); }));
  view.addEventListener('click', () => to(goal > 0.75 ? 0 : goal >= 0.45 ? 1 : 0.5));
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); make('pov').classList.add('on'); draw(); setTimeout(() => make('heat'), 900); } }, { rootMargin: '500px' }).observe(box);
}
