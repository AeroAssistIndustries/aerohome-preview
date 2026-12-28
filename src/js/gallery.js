// Full-screen viewer: arrows, keys and swipes.
import { $, $$ } from './_util.js';
const lb = $('#lb'), im = $('img', lb), it = $$('.gal-i'); let k = 0, x0 = null;
const best = (b) => { const i = $('img', b), s = $('source', b), set = (s ? s.srcset : i.srcset || '').split(',').map((q) => q.trim().split(/\s+/)).filter((q) => q[0]).map((q) => [q[0], parseInt(q[1])]).sort((a, c) => a[1] - c[1]), w = innerWidth * Math.min(devicePixelRatio || 1, 2); const c = (set.find((q) => q[1] >= w) || set[set.length - 1] || [i.src])[0]; return [c, i.currentSrc || i.src]; };
const show = (i) => { k = (i + it.length) % it.length; const b = it[k], [hi, lo] = best(b); im.onerror = () => { im.onerror = null; im.src = lo; }; im.src = hi; im.alt = $('img', b).alt; $('#lb-t').textContent = $('span', b).textContent; $('#lb-n').textContent = `${k + 1} / ${it.length}`; };
it.forEach((b, i) => b.addEventListener('click', () => { show(i); lb.showModal(); }));
$('.lb-x').addEventListener('click', () => lb.close()); $('.lb-p').addEventListener('click', () => show(k - 1)); $('.lb-n').addEventListener('click', () => show(k + 1));
lb.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') show(k + 1); if (e.key === 'ArrowLeft') show(k - 1); });
lb.addEventListener('close', () => { it[k].focus(); });
im.addEventListener('pointerdown', (e) => { x0 = e.clientX; }); im.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) show(k + (e.clientX < x0 ? 1 : -1)); x0 = null; });
