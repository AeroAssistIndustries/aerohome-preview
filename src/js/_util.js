export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const usd = (n) => '$' + (Math.round(n * 100) % 100 ? n.toFixed(2) : Math.round(n).toLocaleString('en-US'));

// runs fn(time, seconds since last) only while the element is on screen and the tab is in view
export function whileSeen(el, fn) {
  let seen = false, raf = 0, last = 0;
  const loop = (t) => { raf = 0; if (!seen || document.hidden) return; const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016; last = t; if (fn(t / 1000, dt) !== false) raf = requestAnimationFrame(loop); };
  const wake = () => { if (!raf && seen && !document.hidden) { last = 0; raf = requestAnimationFrame(loop); } };
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(el);
  document.addEventListener('visibilitychange', wake);
  return wake;
}

// ZIP codes inside the two pilot areas
const PHX_NO = [85320, 85321, 85324, 85325, 85328, 85332, 85333, 85334, 85336, 85337, 85341, 85342, 85344, 85346, 85347, 85348, 85349, 85350, 85352, 85356, 85357, 85358, 85359, 85360, 85362, 85364, 85365, 85366, 85367, 85369, 85371, 85390];
const DFW_NO = [75020, 75021, 75090, 75091, 75092, 75110, 75148, 76240, 76241];
export function areaFor(zip) {
  const z = +zip, p = Math.floor(z / 100);
  if (p === 850 || p === 852 || (p === 853 && !PHX_NO.includes(z)) || (z >= 85118 && z <= 85120) || (z >= 85138 && z <= 85143)) return 'Phoenix, AZ';
  if (((p >= 750 && p <= 753) || (p >= 760 && p <= 762)) && !DFW_NO.includes(z)) return 'Dallas–Fort Worth, TX';
  return null;
}
