// Small pop-up notices in the corner (#toasts in index.html). They never take the focus.
//   toast('Code copied', { icon: 'check' })
//   toast('Saved', { sub: 'Your notes are on this device', kind: 'xp', ms: 4000 })

import { h } from '../lib/util.js';
import { icon as iconEl } from '../lib/icons.js';

export function toast(text, { icon = null, sub = '', kind = '', ms = 2600 } = {}) {
  if (typeof document === 'undefined') return null;
  let host = document.getElementById('toasts');
  if (!host) {
    host = h('div#toasts', { 'aria-live': 'polite', 'aria-atomic': 'false' });
    document.body.appendChild(host);
  }
  const el = h(
    'div.toast' + (kind ? '.is-' + kind : ''),
    { role: 'status' },
    icon ? iconEl(icon, 18) : null,
    h('div.toast-body', h('strong', text), sub ? h('span', sub) : null)
  );
  const close = () => {
    el.classList.remove('in');
    setTimeout(() => el.remove(), 250);
  };
  el.addEventListener('click', close);
  host.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(close, ms);
  return el;
}
