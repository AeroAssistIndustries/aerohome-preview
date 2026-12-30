// Three steps: what it covers, who answers, where you are. The total keeps up as you choose.
import { $, $$, usd, areaFor } from './_util.js';
const form = $('#start-form'), founders = document.body.dataset.offer === 'founders', preview = document.body.hasAttribute('data-preview');
const KIT = { guardian: ['Guardian Kit', 999], sentinel: ['Sentinel Kit', 1499], complete: ['AeroHome Complete', 2299] }, PLAN = { essential: ['Essential', 49, 39], plus: ['Plus', 89, 69], total: ['Total', 149, 119] };
const val = (n) => ($(`input[name=${n}]:checked`, form) || {}).value, zip = $('#f-zip'), steps = $$('.st-step', form), row = (a, b, c = '') => `<div class="${c}"><dt>${a}</dt><dd>${b}</dd></div>`;
let area = '';
const deal = () => founders && val('kit') === 'complete' && val('plan') && area !== null; // the founders price is for the full kit in the pilot areas
const draw = () => {
  $$('.opt', form).forEach((o) => o.classList.toggle('on', $('input', o).checked)); const k = KIT[val('kit')], p = PLAN[val('plan')], sum = $('#sum'), l = $('#sum-l'); $$('.sum-pic>div').forEach((d) => d.classList.toggle('on', d.dataset.kit === (val('kit') || 'complete')));
  $('#sum-t').textContent = k && p ? `${k[0]} with ${p[0]}` : k ? k[0] : p ? `${p[0]} plan` : 'Your setup'; $('#sum-hint').hidden = !!(k || p); l.hidden = !(k || p); sum.classList.toggle('has', !!(k || p)); let h = '';
  if (deal()) { h = row('Today, refundable', '$499') + row('Months 1 to 24', usd(62.5 + p[2]) + ' a month') + row('After that', usd(p[2]) + ' a month') + row('You save in two years', usd(300 + (p[1] - p[2]) * 24), 'big'); }
  else { if (k) h += row(k[0] + ', one time', usd(k[1])); if (p) h += row(p[0] + ' plan', usd(p[1]) + ' a month'); if (k && p) h += row('First year', usd(k[1] + p[1] * 12), 'big') + row('Each year after', usd(p[1] * 12)); }
  l.innerHTML = h; steps[0].classList.toggle('done', !!k); steps[1].classList.toggle('done', !!p);
  if (founders) { const f = area !== null && (!k || val('kit') === 'complete'); $$('.plan-o .opt').forEach((o) => { const q = PLAN[$('input', o).value]; $('em', o).textContent = usd(f ? q[2] : q[1]) + ' a month'; }); $('#go-t').textContent = deal() || !k ? 'Reserve for $499' : 'Join the waitlist'; $('#go-n').hidden = !!k && !deal(); }
};
const say = (f, t, bad) => { const b = $(`[data-f=${f}]`), i = $('input', b), s = $('.f-say', b); b.classList.toggle('bad', !!bad); s.classList.toggle('yes', !bad && !!t && f === 'zip' && !!area); s.textContent = t || ''; if (bad) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); };
const where = () => { area = /^\d{5}$/.test(zip.value) ? areaFor(zip.value) : ''; say('zip', area === '' ? '' : area ? `You’re in the ${area.split(',')[0]} pilot area.` : 'We’re not in your area yet. Sign up and we’ll tell you when we are.'); draw(); done3(); };
const good = { name: () => $('#f-name').value.trim().length > 1, email: () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('#f-email').value.trim()), zip: () => /^\d{5}$/.test(zip.value) }, done3 = () => steps[2].classList.toggle('done', good.zip() && good.name() && good.email());
zip.addEventListener('input', () => { const d = zip.value.replace(/\D/g, '').slice(0, 5); if (d !== zip.value) zip.value = d; where(); });
['name', 'email'].forEach((f) => $('#f-' + f).addEventListener('input', () => { say(f, ''); done3(); }));
form.addEventListener('change', (e) => e.target.type === 'radio' && draw());
// on a phone the running total sits just above the last step
const narrow = matchMedia('(max-width:1000px)'), side = $('#sum'), grid = $('.st-grid'), nx = $('.nx'), place = () => { if (narrow.matches) { steps[2].before(side); grid.append(nx); } else { grid.append(side); side.append(nx); } }; narrow.addEventListener('change', place); place();
const q = new URLSearchParams(location.search || location.hash.slice(1)); if (/^\d{5}$/.test(q.get('zip') || '')) { zip.value = q.get('zip'); where(); } ['kit', 'plan'].forEach((n) => { const i = $(`input[name=${n}][value="${(q.get(n) || '').replace(/[^a-z]/g, '')}"]`, form); if (i) i.checked = true; }); draw();
{ const z = (q.get('zip') || '').replace(/\D/g, '').slice(0, 5); if (z.length === 5) { zip.value = z; where(); } }

form.addEventListener('submit', async (e) => {
  e.preventDefault(); const bad = ['zip', 'name', 'email'].filter((f) => { const ok = good[f](); if (!ok) say(f, { zip: 'Add a 5-digit ZIP code.', name: 'Add your name.', email: 'Add a valid email address, like name@example.com.' }[f], true); return !ok; });
  if (bad.length) { $('#f-' + bad[0]).focus(); return; }
  const go = $('.st-go'), label = $('#go-t'), was = label.textContent, err = $('#st-err'), first = $('#f-name').value.trim().split(/\s+/)[0], links = JSON.parse(form.dataset.links || '{}'), k = KIT[val('kit')], p = PLAN[val('plan')], pay = deal() && area && (links[p[0]] || links['*']);
  const body = { name: $('#f-name').value.trim(), email: $('#f-email').value.trim(), zip: zip.value, metro: area || 'Elsewhere, notify me', hw: k ? k[0] : 'Not sure yet', plan: p ? p[0] : 'Not sure yet', website: $('#f-web').value, source: location.hostname };
  go.disabled = true; go.setAttribute('aria-busy', 'true'); label.textContent = 'One moment'; err.hidden = true;
  try {
    if (!preview) { const r = await fetch(form.dataset.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'failed'); }
    if (pay) { location.href = pay; return; }
    $('.st-grid').hidden = true; const ok = $('#ok'); $('#ok-h').textContent = `You’re on the list, ${first}.`; $('#ok-p').textContent = area ? `We’ll email ${body.email} when installation opens in ${area.split(',')[0]}, along with your founder pricing.` : `We’ll email ${body.email} when AeroHome reaches your area.`; $('#ok-pre').hidden = !preview; ok.hidden = false; ok.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'auto' });
  } catch (x) {
    const known = /ZIP|email|name|Too many/i.test(x.message); err.textContent = known ? x.message : 'That didn’t go through. Try again in a minute, or email info@aerohome.us and we’ll add you by hand.'; err.hidden = false; err.focus(); if (/ZIP/i.test(x.message)) say('zip', 'Check this ZIP code.', true);
  }
  go.disabled = false; go.removeAttribute('aria-busy'); label.textContent = was;
});
$('#share').addEventListener('click', async (e) => { const d = { title: 'AeroHome', text: 'Home security with a patrol drone outside and a robot inside.', url: new URL($('link[rel=canonical]').href).origin + '/' }, b = e.currentTarget; try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); b.textContent = 'Link copied'; } } catch (x) { if (x.name !== 'AbortError') b.textContent = 'aerohome.us'; } });
