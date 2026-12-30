// The Post in three kinds of weather
import { $$ } from './_util.js';
const b = $$('[data-wx-b]'), p = $$('[data-wx]');
b.forEach((q) => q.addEventListener('click', () => { const k = q.dataset.wxB; b.forEach((o) => o.setAttribute('aria-pressed', o === q)); p.forEach((o) => { const on = o.dataset.wx === k; o.classList.toggle('on', on); if (o.classList.contains('wx-t')) o.hidden = !on; }); }));
