// A real fingerprint (SHA-256) of the picture on the page, worked out again each time a dot changes.
import { $ } from './_util.js';
const r = $('#seal-d');
if (r) {
  const cv = $('canvas', r), c = cv.getContext('2d', { willReadFrequently: true }), im = new Image(); let first = '', base = null, n = 0;
  const hash = async () => { const d = await crypto.subtle.digest('SHA-256', c.getImageData(0, 0, cv.width, cv.height).data); return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join(''); };
  const group = (h, k) => h.match(/.{8}/g).map((g, i) => (k && k.slice(i * 8, i * 8 + 8) !== g ? `<i>${g}</i>` : g)).join(' ');
  const show = async () => { const h = await hash(); if (!first) { first = h; $('#se-a').textContent = group(h); } $('#se-b').innerHTML = group(h, first); const ok = h === first; r.classList.toggle('bad', !ok); $('#se-say').textContent = ok ? 'They match. Nothing has been touched.' : n > 1 ? `They don’t match. ${n} dots out of 256,000 did that.` : 'They don’t match. One dot out of 256,000 did that.'; };
  im.onload = () => { c.drawImage(im, 0, 0, cv.width, cv.height); base = c.getImageData(0, 0, cv.width, cv.height); show(); };
  $('#se-one').addEventListener('click', () => { if (!base) return; n++; const x = 120 + Math.floor(Math.random() * 400), y = 80 + Math.floor(Math.random() * 240), d = c.getImageData(x, y, 1, 1); d.data[0] ^= 1; c.putImageData(d, x, y); show(); const p = document.createElement('span'); p.className = 'dot-at'; p.style.cssText = `left:${(x / cv.width) * 100}%;top:${(y / cv.height) * 100}%`; let w = $('.seal-c', r); w.append(p); setTimeout(() => p.remove(), 1600); });
  $('#se-back').addEventListener('click', () => { if (!base) return; n = 0; c.putImageData(base, 0, 0); show(); });
  const w = document.createElement('div'); w.className = 'seal-c'; cv.before(w); w.append(cv);
  if (!(crypto && crypto.subtle)) { $('#se-say').textContent = ''; } else new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { im.src = r.dataset.src; o.disconnect(); } }, { rootMargin: '500px' }).observe(r);
}
