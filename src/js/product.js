// Product viewers: load the 3D stage when one comes near, wire its switches, sliders and points.
import { $, $$, reduce } from './_util.js';
const PINS = {
  sentinel: [
    { part: 'eye', at: [0, -0.039, 0.206], n: [0, 0, 1], t: 'Camera eye', d: 'A stabilized 4K camera in the middle, thermal beside it, 8× zoom. It tilts to look straight down or out to the wall.', face: [0.25, 0.1, 1] },
    { part: 'eye', at: [0.034, -0.05, 0.206], n: [0.2, 0, 1], t: 'Spotlight', d: '1,200 lumens, about as bright as a car’s low beam. It locks onto whoever the Hub has flagged.', face: [0.5, 0.05, 1] },
    { part: 'shell', at: [0.21, 0.031, 0.21], n: [0.4, 0.8, 0.4], t: 'Guarded propellers', d: 'Each propeller spins inside its own ring, so there’s no open blade near people, pets or branches.', face: [0.9, 0.75, 0.7] },
    { part: 'shell', at: [0, 0.047, 0.05], n: [0, 1, 0.1], t: 'Speaker and microphone', d: 'You can talk through it from the app, and so can an agent on the Total plan.', face: [0.1, 1.1, 0.7] },
    { part: 'lower', at: [-0.224, -0.076, 0.199], n: [-0.6, 0, 0.6], t: 'Charging feet', d: 'Gold contacts on all four feet start charging the moment it lands on the Post.', face: [-0.9, 0.05, 0.9] },
  ],
  guardian: [
    { part: 'head', at: [0, 0.568, 0.02], n: [0, 0, 1], t: 'Mast camera', d: 'Rises to see over counters and beds. The gold shutter is a physical cover.', face: [0.3, 0.3, 1] },
    { part: 'body', at: [0, 0.25, 0.112], n: [0, 0, 1], t: 'Window light', d: 'The same sign as the Hub. Warm means all secure, red means look at your phone.', face: [0.2, 0.1, 1] },
    { part: 'body', at: [0, 0.158, 0.116], n: [0, 0, 1], t: 'Voice, siren and strobe', d: 'Two-way video calls for family. Very loud for anyone who isn’t.', face: [-0.3, 0.1, 1] },
    { part: 'body', at: [0.118, 0.05, 0.0], n: [1, 0, 0], t: 'Quiet wheels', d: 'Rubber tires that cross rugs and door sills without waking the house.', face: [1.2, 0.2, 0.4] },
  ],
};
const DRIVE = { roof: 'roof', mast: 'mast' };
$$('.viewer').forEach((box) => {
  const name = box.dataset.model, cv = $('canvas', box), card = $('.pin-card', box), wrap = $('.pins', box), wait = $('.v-wait', box), still = box.dataset.still; let api = null, busy = false;
  const pre = document.createElement('picture'); pre.className = 'v-still'; pre.innerHTML = `<source type="image/avif" srcset="/assets/img/${still}-960.avif"><img src="/assets/img/${still}-1440.jpg" alt="" decoding="async">`; box.prepend(pre);
  const pins = (wrap && PINS[name] ? PINS[name] : []).map((p) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.innerHTML = '<i></i><span></span>'; $('span', b).textContent = p.t; wrap.append(b); const o = { ...p, el: b, move: (x, y, f) => { b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.classList.toggle('away', f < 0.12); } }; b.addEventListener('click', () => { const on = b.classList.contains('sel'); $$('.pin', wrap).forEach((q) => q.classList.remove('sel')); if (on) { card.hidden = true; return; } b.classList.add('sel'); $('b', card).textContent = p.t; $('p', card).textContent = p.d; card.hidden = false; api && api.face(...p.face); }); return o; });
  const start = async () => {
    if (busy) return; busy = true;
    try { if (!window.AeroStage) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = '/assets/js/stage.js?v=' + STAGE_V; s.onload = ok; s.onerror = no; document.head.append(s); });
      const st = {}; $$('[data-drive]').forEach((i) => (st[i.dataset.drive] = +i.value)); api = await window.AeroStage(cv, name, { still: reduce, pins, start: st }); box.classList.add('live'); wait && wait.remove(); box.dispatchEvent(new CustomEvent('stage', { detail: api, bubbles: true })); }
    catch (e) { box.classList.add('flat'); wait && wait.remove(); $$('.pin', box).forEach((p) => p.remove()); }
  };
  // on a phone the model waits for a tap: it's a couple of megabytes, and the picture already shows the machine
  const small = matchMedia('(pointer:coarse), (max-width:760px)').matches;
  const go = document.createElement('button');
  if (small) { box.classList.add('tap'); if (wait) wait.hidden = true; go.type = 'button'; go.className = 'v-go btn btn-line'; go.textContent = 'Turn it in 3D'; box.append(go); go.addEventListener('click', () => open3d()); }
  else new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); (window.requestIdleCallback || setTimeout)(start, { timeout: 600 }); } }, { rootMargin: '500px' }).observe(box);
  const open3d = async () => { if (busy) return; go.remove(); box.classList.remove('tap'); if (wait) wait.hidden = false; await start(); };
  const scope = box.closest('section');
  $$('[data-do]', scope).forEach((b) => b.addEventListener('click', async () => { if (!api && small) await open3d(); if (!api) return; const k = b.dataset.do, on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); api.set(k, on ? 1 : 0); if (on && (k === 'fly' || k === 'apart')) { const o = $(`[data-do=${k === 'fly' ? 'apart' : 'fly'}]`, scope); o && o.setAttribute('aria-pressed', false); } if (card) { card.hidden = true; $$('.pin', box).forEach((q) => q.classList.remove('sel')); } box.classList.toggle('busy', on && (k === 'fly' || k === 'apart')); }));
  $$('[data-drive]', scope).forEach((i) => i.addEventListener('input', () => { if (api) api.set(DRIVE[i.dataset.drive], +i.value); else if (small) open3d().then(() => api && api.set(DRIVE[i.dataset.drive], +i.value)); }));
});
// before and after
$$('.wipe').forEach((w) => { const r = $('input', w), set = () => w.style.setProperty('--w', r.value + '%'); r.addEventListener('input', set); set(); });

// how loud: the target at 25 feet, falling by six decibels each time the distance doubles
{ const r = $('#ld-r'); if (r) { const set = () => { const d = +r.value, v = Math.round(65 - 20 * Math.log10(d / 25)); $('#ld-o').textContent = d + ' ft'; r.setAttribute('aria-valuetext', d + ' feet'); $('#ld-d').textContent = (d === 25 ? 'Under ' : 'About ') + v + ' dB'; $('#ld-s').textContent = v >= 63 ? 'Like a washing machine in the same room.' : v >= 58 ? 'Like people talking.' : v >= 50 ? 'Quieter than people talking.' : 'A little louder than a refrigerator.'; $('#ld-i').style.left = ((v - 36) / 40) * 100 + '%'; }; r.addEventListener('input', set); set(); } }
