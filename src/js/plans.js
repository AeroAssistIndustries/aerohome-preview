import { $, $$, usd } from './_util.js';
const p = $('#prem'), d = $('#disc'), m = $('#ins-m');
const set = () => { const y = (p.value * d.value) / 100; $('#prem-o').textContent = usd(+p.value) + ' a year'; $('#disc-o').textContent = d.value + '%'; $('#ins-y').textContent = usd(y); m.textContent = usd(Math.max(0, m.dataset.total - y / 12)) + ' a month'; p.setAttribute('aria-valuetext', usd(+p.value)); d.setAttribute('aria-valuetext', d.value + ' percent'); };
[p, d].forEach((i) => i.addEventListener('input', set)); set();
// on a phone the lanes stack, so each one says which plans it is about
$$('.lanes tbody tr').forEach((r) => { let c = 0; const N = ['Essential', 'Plus', 'Total']; $$('td', r).forEach((t) => { const n = t.colSpan; t.dataset.on = n === 3 ? 'Every plan' : N.slice(c, c + n).join(' and '); c += n; }); });

// what it costs over time
const ot = $('#ot');
if (ot) { const R = ot.dataset.rate.split(',').map(Number), y = $('#ot-y'), v = (n) => +$(`[name=${n}]:checked`, ot).value;
  const go = () => { const k = v('ot-k'), m = R[v('ot-p')], n = +y.value, pl = m * 12 * n, t = k + pl; $('#ot-yo').textContent = n + (n > 1 ? ' years' : ' year'); $('#ot-v1').textContent = usd(k); $('#ot-v2').textContent = usd(pl); $('#ot-t').textContent = usd(t); $('#ot-d').textContent = '$' + (t / (365.25 * n)).toFixed(2); $('#ot-b1').style.flexGrow = k; $('#ot-b2').style.flexGrow = pl; y.setAttribute('aria-valuetext', $('#ot-yo').textContent); };
  ot.addEventListener('input', go); go(); }
