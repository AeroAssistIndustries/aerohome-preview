import { $, $$, usd } from './_util.js';
const p = $('#prem'), d = $('#disc'), m = $('#ins-m');
const set = () => { const y = (p.value * d.value) / 100; $('#prem-o').textContent = usd(+p.value) + ' a year'; $('#disc-o').textContent = d.value + '%'; $('#ins-y').textContent = usd(y); m.textContent = usd(Math.max(0, m.dataset.total - y / 12)) + ' a month'; p.setAttribute('aria-valuetext', usd(+p.value)); d.setAttribute('aria-valuetext', d.value + ' percent'); };
[p, d].forEach((i) => i.addEventListener('input', set)); set();
// on a phone the lanes stack, so each one says which plans it is about
$$('.lanes tbody tr').forEach((r) => { let c = 0; const N = ['Essential', 'Plus', 'Total']; $$('td', r).forEach((t) => { const n = t.colSpan; t.dataset.on = n === 3 ? 'Every plan' : N.slice(c, c + n).join(' and '); c += n; }); });
