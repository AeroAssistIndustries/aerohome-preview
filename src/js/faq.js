// Search the questions: type a word, the list narrows, matches open.
import { $, $$ } from './_util.js';
const q = $('#fq-q'), qa = $$('.qa'), heads = $$('.fq-l h2'), none = $('#fq-none'), nav = $('.fq-side nav');
const text = qa.map((d) => d.textContent.toLowerCase());
q.addEventListener('input', () => {
  const words = q.value.toLowerCase().split(/\s+/).filter((w) => w.length > 1); let n = 0;
  qa.forEach((d, i) => { const hit = words.every((w) => text[i].includes(w)); d.hidden = !hit; if (hit) n++; d.open = !!words.length && hit && n <= 3; });
  heads.forEach((h) => { let e = h.nextElementSibling, any = false; while (e && e.tagName !== 'H2') { if (!e.hidden) any = true; e = e.nextElementSibling; } h.hidden = !any; });
  none.hidden = n > 0; nav.hidden = !!words.length;
});

// a question opened from search
const want = new URLSearchParams(location.search || location.hash.slice(1)).get('q');
if (want) { const d = qa.find((x) => x.querySelector('summary').textContent.startsWith(want)); if (d) { d.open = true; requestAnimationFrame(() => d.scrollIntoView({ block: 'center' })); } }
