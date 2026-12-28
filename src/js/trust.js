import { $, $$ } from './_util.js';
const f = $('#flow'), SAY = [
  ['Sentinel and Guardian send their video to the Hub. It sorts what it sees, keeps the recording there, and encrypts it.', { phone: [1, 'You, whenever you want to look'], agent: [0, 'Sees nothing'], police: [0, 'See nothing'] }],
  ['The Hub is sure it’s a person. It opens a live, encrypted feed to the people who need it.', { phone: [1, 'Live video, and 911 one tap away'], agent: [1, 'Live video while the event lasts, on the Total plan'], police: [0, 'See nothing yet'] }],
  ['It’s over. The Hub packs the video and the timeline into one file and waits for you.', { phone: [1, 'You choose whether to send it'], agent: [0, 'No longer watching'], police: [1, 'The one event you chose to share'] }]];
const set = (i) => { const [t, o] = SAY[i]; $('#fl-say').textContent = t; for (const k in o) { const li = $(`.fl-to [data-l=${k}]`); li.classList.toggle('on', !!o[k][0]); $('p', li).textContent = o[k][1]; $(`path[data-l=${k}]`, f).classList.toggle('on', !!o[k][0]); } $('.hub', f).classList.toggle('red', i === 1); $$('[data-w]:not(.flow)').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.w === i)); };
$$('[data-w]:not(.flow)').forEach((b) => b.addEventListener('click', () => set(+b.dataset.w))); set(0);
