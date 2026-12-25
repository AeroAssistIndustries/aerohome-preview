// The product viewer. site.js loads this file only when it is wanted: by itself near the viewer on a computer with strong graphics, with the key everywhere else.
import { initViewer } from './viewer.js';

window.AeroHome3D = async function start(canvas, opts) {
  const viewer = await initViewer(canvas, opts);
  const sel = document.querySelector('.sys-tabs [aria-selected="true"]');
  if (sel) viewer.show(sel.getAttribute('data-product'));
  document.addEventListener('aerohome:product', (e) => viewer.show(e.detail));
  document.documentElement.classList.add('viewer-live');
  return viewer;
};
