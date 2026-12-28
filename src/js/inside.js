// Numbers on the taken-apart picture and the list beside it stay in step.
import { $$ } from './_util.js';
$$('[data-inside]').forEach((r) => {
  const all = $$('[data-i]', r), pick = (i) => all.forEach((b) => { const on = b.dataset.i === i; b.classList.toggle('on', on); if (b.hasAttribute('aria-expanded')) b.setAttribute('aria-expanded', on); });
  all.forEach((b) => { b.addEventListener('click', () => pick(b.dataset.i)); b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && pick(b.dataset.i)); b.addEventListener('focus', () => pick(b.dataset.i)); });
  pick(all[0].dataset.i);
});
