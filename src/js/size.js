// inches or centimeters, on every drawing on the page at once
const all = [...document.querySelectorAll('[data-size]')];
const show = (u) => all.forEach((r) => { r.querySelectorAll('[data-in]').forEach((e) => (e.textContent = e.dataset[u])); r.querySelectorAll('[data-u]').forEach((b) => { const on = b.dataset.u === u; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); });
all.forEach((r) => r.addEventListener('click', (e) => { const b = e.target.closest('[data-u]'); if (b) show(b.dataset.u); }));
