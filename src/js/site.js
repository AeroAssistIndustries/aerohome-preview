// Menus, gentle arrivals, and sliders that show how far they have moved.
import { $, $$, reduce } from './_util.js';
const doc = document.documentElement, body = document.body, head = $('.top'), menu = $('.menu');
const topOf = () => doc.style.setProperty('--mega-top', Math.max(0, Math.round(head.getBoundingClientRect().bottom)) + 'px');
topOf(); addEventListener('scroll', topOf, { passive: true }); addEventListener('resize', topOf);

// menus: open on hover with a mouse, on click with anything
const menus = $$('.nav .has').map((has) => {
  const key = $('button', has); let t;
  const open = (o) => { if (o) menus.forEach((m) => m.has !== has && m.open(false)); has.classList.toggle('open', o); key.setAttribute('aria-expanded', o); if (o) $$('.mega img', has).forEach((i) => (i.loading = 'eager')); };
  key.addEventListener('click', () => { open(!has.classList.contains('open') || has.dataset.h === '1'); has.dataset.h = ''; });
  has.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(t); t = setTimeout(() => { if (!has.classList.contains('open')) has.dataset.h = '1'; open(true); }, 90); } });
  has.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { clearTimeout(t); t = setTimeout(() => open(false), 220); } });
  has.addEventListener('focusout', (e) => { if (e.relatedTarget && !has.contains(e.relatedTarget)) open(false); });
  if ($('[aria-current]', has)) has.classList.add('here');
  return { has, key, open };
});
document.addEventListener('click', (e) => menus.forEach((m) => { if (!m.has.contains(e.target)) m.open(false); }));

// search: the word list loads the first time someone looks
const box = $('#srch'), q = $('#srch-q'), list = $('#srch-l'), note = $('#srch-n'); let idx;
const esc = (s) => s.replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';');
const at = (s, w) => { const e = w.replace(/[^\p{L}\p{N}]/gu, '\\$&'); return new RegExp('(^|[^\\p{L}\\p{N}])' + e + '(s|es)?($|[^\\p{L}\\p{N}])', 'u').test(s) ? 1 : s.includes(w) ? .3 : 0; }; // a whole word counts for more than a piece of one
const look = () => {
  const words = q.value.toLowerCase().split(/\s+/).filter((w) => w.length > 1); list.innerHTML = '';
  if (!words.length) { note.textContent = 'Try “battery”, “bedroom”, “neighbors” or “price”.'; return; }
  if (!idx) { note.textContent = 'Loading'; return; }
  const re = new RegExp('(' + words.map((w) => w.replace(/[^\p{L}\p{N}]/gu, '\\$&')).join('|') + ')', 'gi');
  const hits = idx.map((d) => { const h = d[1].toLowerCase(), t = d[3].toLowerCase(); let n = 0; for (const w of words) { const i = at(h, w) ** 2 * 9, k = at(t, w) * 2; if (!i && !k) return null; n += i + k; } return [n, d]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 9);
  list.innerHTML = hits.map(([, d]) => { const i = Math.max(0, Math.min(...words.map((w) => { const k = d[3].toLowerCase().indexOf(w); return k < 0 ? 1e9 : k; }))), s = i > 1e8 ? 0 : Math.max(0, d[3].lastIndexOf(' ', Math.max(0, i - 40))); const cut = d[3].slice(s, s + 130).trim(); return `<li><a href="${d[0]}"><b>${esc(d[1]).replace(re, '<mark>$1</mark>')}</b><span>${s ? '…' : ''}${esc(cut).replace(re, '<mark>$1</mark>')}${d[3].length > s + 130 ? '…' : ''}</span><small>${esc(d[2])}</small></a></li>`; }).join('');
  note.textContent = hits.length ? '' : 'Nothing matches that. Try one plain word.';
};
const find = () => { drawer(false); menus.forEach((m) => m.open(false)); box.showModal(); q.select(); look(); if (!idx) fetch('/assets/js/search.json').then((r) => r.json()).then((d) => { idx = d; look(); }).catch(() => { note.textContent = 'Search did not load. The Help center has everything by topic.'; }); };
$('.find').addEventListener('click', find); q.addEventListener('input', look);
$('.srch-x').addEventListener('click', () => box.close()); box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('li a')) box.close(); });
$('form', box).addEventListener('submit', (e) => { e.preventDefault(); const a = $('a', list); if (a) { box.close(); location.href = a.href; } });
box.addEventListener('keydown', (e) => { if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; const a = $$('a', list), i = a.indexOf(document.activeElement); e.preventDefault(); const n = i + (e.key === 'ArrowDown' ? 1 : -1); n < 0 ? q.focus() : a[n] && a[n].focus(); });
document.addEventListener('keydown', (e) => { if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName) && !box.open) { e.preventDefault(); find(); } });

const drawer = (o) => { body.classList.toggle('menu-open', o); menu.setAttribute('aria-expanded', o); };
menu.addEventListener('click', () => drawer(!body.classList.contains('menu-open')));
$$('.drawer a').forEach((a) => a.addEventListener('click', () => drawer(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { menus.forEach((m) => { if (m.has.classList.contains('open')) { m.open(false); m.key.focus(); } }); if (body.classList.contains('menu-open')) { drawer(false); menu.focus(); } } });
matchMedia('(min-width:1081px)').addEventListener('change', () => drawer(false));

if (!reduce && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rise').forEach((e) => io.observe(e));
} else $$('.rise').forEach((e) => e.classList.add('in'));

const fill = (r) => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min)) * 100 + '%');
$$('input[type=range]').forEach((r) => { fill(r); r.addEventListener('input', () => fill(r)); r.fill = () => fill(r); });

// phone bar between the opening and the closing call
const bar = $('.pbar');
if (bar) { const seen = new Set(), io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); bar.classList.toggle('on', !seen.size); }); $$('.close,.foot,[data-nobar],main .btn-gold').forEach((e) => bar.contains(e) || io.observe(e)); }

// where you are on a long page
const sub = $('.sub');
if (sub) { const l = $$('a', sub), t = l.map((a) => $(a.getAttribute('href'))), here = () => { const y = innerHeight * 0.35; let k = -1; t.forEach((e, i) => { if (e && e.getBoundingClientRect().top < y) k = i; }); l.forEach((a, i) => { const on = i === k; if (on !== a.hasAttribute('aria-current')) { on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); if (on && innerWidth < 761) a.closest('ul').scrollTo({ left: a.offsetLeft - 40, behavior: reduce ? 'auto' : 'smooth' }); } }); }; addEventListener('scroll', here, { passive: true }); here(); }

// old one-page addresses still land in the right place
const moved = { waitlist: 'start', founders: 'start', build: 'start', finder: 'start', system: 'sentinel', app: 'app', family: 'guardian#home', plans: 'plans', privacy: 'trust', faq: 'faq', how: 'how-it-works' };
if (location.pathname.replace(/index\.html$/, '').endsWith('/') && moved[location.hash.slice(1)]) location.replace('/' + moved[location.hash.slice(1)]);

// ---- short films: play once when seen, hold the last frame
document.querySelectorAll('[data-film]').forEach((f) => {
  const v = f.querySelector('video'), b = f.querySelector('button'), still = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData); let begun = false;
  const go = () => { begun = true; if (v.ended) v.currentTime = 0; const p = v.play(); if (p) p.catch(() => mark()); };
  const mark = () => { const on = !v.paused && !v.ended; f.dataset.on = on; b.querySelector('span').textContent = on ? 'Pause' : v.ended ? 'Play again' : 'Play'; };
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { v.poster = v.dataset.poster; o.disconnect(); } }, { rootMargin: '900px' }).observe(f);
  b.addEventListener('click', () => (!v.paused && !v.ended ? v.pause() : go())); ['play', 'pause', 'ended'].forEach((e) => v.addEventListener(e, mark)); mark();
  if (!still) new IntersectionObserver((e) => { if (e[0].isIntersecting && !begun) go(); else if (!e[0].isIntersecting && !v.paused) { v.pause(); begun = false; } }, { threshold: 0.45 }).observe(f);
});
