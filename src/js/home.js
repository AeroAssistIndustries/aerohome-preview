// The four pictures of one night, on a dial.
import { $, $$, reduce, clamp, areaFor } from './_util.js';
const n = $('#night');
if (n) {
  const figs = $$('.night-pics figure', n), says = $$('.night-copy>div', n), marks = $$('.night-marks button', n), dial = $('#dial'), names = ['6:41 p.m.', '10:30 p.m.', '2:13 a.m.', '7:05 a.m.']; let raf = 0, touched = false, timer = 0;
  const show = (v) => { const k = Math.round(v); figs.forEach((f, i) => { f.style.opacity = i <= Math.floor(v) ? 1 : clamp((v - i + 1) * 1.6 - 0.3); f.style.zIndex = i - 10; }); says.forEach((s, i) => s.classList.toggle('on', i === k)); marks.forEach((m, i) => m.classList.toggle('on', i === k)); dial.setAttribute('aria-valuetext', names[k]); };
  const glide = (to) => { cancelAnimationFrame(raf); const from = +dial.value, t0 = performance.now(), d = reduce ? 1 : 1100; const step = (t) => { const p = clamp((t - t0) / d), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; dial.value = from + (to - from) * e; dial.fill && dial.fill(); show(+dial.value); if (p < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
  const stop = () => { touched = true; clearInterval(timer); };
  dial.addEventListener('input', () => { stop(); cancelAnimationFrame(raf); show(+dial.value); });
  dial.addEventListener('change', () => glide(Math.round(dial.value)));
  dial.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); stop(); glide(clamp(Math.round(dial.value) + d, 0, 3)); } });
  marks.forEach((m) => m.addEventListener('click', () => { stop(); glide(+m.dataset.n); }));
  figs.forEach((f) => { f.classList.add('on'); }); show(0);
  if (!reduce) new IntersectionObserver((e) => { const on = e[0].isIntersecting; clearInterval(timer); if (on) $$('img', n).forEach((i) => (i.loading = 'eager')); if (on && !touched) timer = setInterval(() => glide((Math.round(dial.value) + 1) % 4), 5200); }, { threshold: 0.45 }).observe(n);
  else $$('img', n).forEach((i) => (i.loading = 'eager'));
}

// the readout under the drone walks the property line
const hud = $('#hud');
if (hud && !reduce) { const legs = ['East wall \u00b7 25 ft', 'Back wall \u00b7 25 ft', 'Pool side \u00b7 25 ft', 'Side gate \u00b7 25 ft', 'All clear \u00b7 returning']; let i = 0; setInterval(() => { if (document.hidden) return; hud.classList.add('out'); setTimeout(() => { hud.textContent = legs[i++ % legs.length]; hud.classList.remove('out'); }, 360); }, 3400); }
// ZIP check in the closing band: the answer shows at once, and the ZIP rides along to the sign-up page after the #
const zc = $('#zc');
if (zc) { const say = $('#zc-say'), go = $('#zipc a'), base = go.getAttribute('href');
  const check = () => { const d = zc.value.replace(/\D/g, '').slice(0, 5); if (d !== zc.value) zc.value = d; const ok = d.length === 5, a = ok ? areaFor(d) : ''; say.classList.toggle('yes', !!a); say.textContent = !ok ? '' : a ? `Yes. ${a.split(',')[0]} is one of our two pilot areas.` : 'Not yet. Join the list and we\u2019ll tell you when we reach you.'; go.setAttribute('href', ok ? base + '#zip=' + d : base); };
  zc.addEventListener('input', check); zc.addEventListener('keydown', (e) => { if (e.key === 'Enter' && zc.value.length === 5) go.click(); }); }
