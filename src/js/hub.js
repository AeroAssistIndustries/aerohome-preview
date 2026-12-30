import { $, $$ } from './_util.js';
// the light
let hub = null; document.addEventListener('stage', (e) => { hub = e.detail; });
const SAY = { secure: 'Warm light. Doors are locked, patrols are running, nothing needs you.', event: 'Red light. Your phone is already ringing with live video.', off: 'Dark. You’ve turned AeroHome off, and the Hub makes that obvious.' };
$$('[data-light]').forEach((b) => b.addEventListener('click', () => { $$('[data-light]').forEach((o) => o.setAttribute('aria-pressed', o === b)); $('#light-say').textContent = SAY[b.dataset.light]; hub && hub.state(b.dataset.light); }));
// cut the wires
const cut = { power: false, net: false }, put = (k, v, s) => { const e = $(`[data-c=${k}]`); e.textContent = v; e.classList.toggle('swap', s); };
$$('[data-cut]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.cut; cut[k] = !cut[k]; b.setAttribute('aria-pressed', cut[k]); b.textContent = (cut[k] ? 'Restore the ' : 'Cut the ') + (k === 'power' ? 'power' : 'internet'); put('power', cut.power ? 'Battery backup' : 'Wall outlet', cut.power); put('net', cut.net ? 'Cellular backup' : 'Home internet', cut.net); put('alert', cut.net ? 'Getting through on cellular' : 'Getting through', cut.net); $('#cut-state').textContent = cut.power && cut.net ? 'Still running, on its own' : cut.power || cut.net ? 'Still running' : 'Running normally'; }));
