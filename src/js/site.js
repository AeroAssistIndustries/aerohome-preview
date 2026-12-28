// Menus, gentle arrivals, and sliders that show how far they have moved.
import { $, $$, reduce } from './_util.js';
const doc = document.documentElement, body = document.body, head = $('.top'), menu = $('.menu');
const topOf = () => doc.style.setProperty('--mega-top', Math.max(0, Math.round(head.getBoundingClientRect().bottom)) + 'px');
topOf(); addEventListener('scroll', topOf, { passive: true }); addEventListener('resize', topOf);

// product menu: opens on hover with a mouse, on click with anything
const has = $('.nav .has'), key = $('button', has); let t;
const open = (o) => { has.classList.toggle('open', o); key.setAttribute('aria-expanded', o); if (o) $$('.mega img').forEach((i) => (i.loading = 'eager')); };
key.addEventListener('click', (e) => { e.stopPropagation(); open(!has.classList.contains('open') || has.dataset.h === '1'); has.dataset.h = ''; });
has.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { clearTimeout(t); t = setTimeout(() => { if (!has.classList.contains('open')) has.dataset.h = '1'; open(true); }, 90); } });
has.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { clearTimeout(t); t = setTimeout(() => open(false), 220); } });
has.addEventListener('focusout', (e) => { if (!has.contains(e.relatedTarget)) open(false); });
document.addEventListener('click', (e) => { if (!has.contains(e.target)) open(false); });

const drawer = (o) => { body.classList.toggle('menu-open', o); menu.setAttribute('aria-expanded', o); };
menu.addEventListener('click', () => drawer(!body.classList.contains('menu-open')));
$$('.drawer a').forEach((a) => a.addEventListener('click', () => drawer(false)));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (has.classList.contains('open')) { open(false); key.focus(); } if (body.classList.contains('menu-open')) { drawer(false); menu.focus(); } } });
matchMedia('(min-width:1081px)').addEventListener('change', () => drawer(false));

if (!reduce && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rise').forEach((e) => io.observe(e));
} else $$('.rise').forEach((e) => e.classList.add('in'));

const fill = (r) => r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min)) * 100 + '%');
$$('input[type=range]').forEach((r) => { fill(r); r.addEventListener('input', () => fill(r)); r.fill = () => fill(r); });

// phone bar between the opening and the closing call
const bar = $('.pbar');
if (bar) { const seen = new Set(), io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))); bar.classList.toggle('on', !seen.size); }); $$('.hero,.close,.foot,[data-nobar]').forEach((e) => io.observe(e)); }

// old one-page addresses still land in the right place
const moved = { waitlist: 'start', founders: 'start', build: 'start', finder: 'start', system: 'sentinel', app: 'hub#app', family: 'guardian#home', plans: 'plans', privacy: 'trust', faq: 'faq', how: 'how-it-works' };
if (location.pathname.replace(/index\.html$/, '').endsWith('/') && moved[location.hash.slice(1)]) location.replace('/' + moved[location.hash.slice(1)]);
