// The simulated lab terminal in a lesson. The lines of a ```shell sim block are suggested
// commands: the first is typed in for the learner, each one is offered as a button, and the
// learner can type anything else the lab understands (help lists it). All answers come from
// js/lib/labshell.js, so nothing touches a real network.
//
//   createShellBlock({ code: 'whoami\ncat scope.txt', label: 'lab-ws', host: 'lab' })

import { h } from '../lib/util.js';
import { icon } from '../lib/icons.js';
import { createLabShell } from '../lib/labshell.js';

export function createShellBlock({ code = '', label = '', host = 'lab' } = {}) {
  const suggestions = String(code)
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'));
  const shell = createLabShell({ host });
  const out = h('pre.shell-out', { role: 'log', 'aria-live': 'polite', 'aria-label': 'Terminal output', tabindex: '0' });
  const promptEl = h('span.shell-prompt');
  const input = h('input.shell-input', {
    type: 'text',
    autocomplete: 'off',
    autocapitalize: 'off',
    autocorrect: 'off',
    spellcheck: 'false',
    enterkeyhint: 'go',
    'aria-label': 'Type a lab command, then press Enter',
  });
  const runBtn = h('button.btn.btn-primary.btn-sm.shell-run', { type: 'submit' }, icon('play', 14), 'Run');
  const form = h('form.shell-form', { onsubmit: (e) => (e.preventDefault(), submit()) }, promptEl, input, runBtn);
  const chips = h('div.shell-suggest', { hidden: !suggestions.length }, h('span.shell-suggest-label', 'Try:'));
  const chipButtons = suggestions.map((cmd) =>
    h('button.btn.btn-ghost.btn-sm.shell-chip', { type: 'button', title: 'Put this command in the terminal', onclick: () => {
      input.value = cmd;
      input.focus();
    } }, cmd)
  );
  chips.append(...chipButtons);

  const block = h(
    'figure.shellblock',
    { dataset: { host } },
    h('div.shell-head', icon('terminal', 16), h('span.shell-label', label || 'cyber-lab-shell'), h('span.shell-badge', 'Simulated lab')),
    out,
    chips,
    form
  );

  let used = 0;
  let back = -1;
  const typed = [];

  const write = (text, cls = '') => {
    if (!text) return;
    out.appendChild(cls ? h('span.' + cls, text) : document.createTextNode(text));
  };
  const refreshPrompt = () => {
    promptEl.textContent = shell.prompt();
  };
  const offerNext = () => {
    const next = suggestions[used];
    input.value = next || '';
    chipButtons.forEach((b, i) => b.classList.toggle('is-done', i < used));
  };

  write('Simulated lab terminal. Nothing here touches a real network.\nPress Enter (or Run) to try the suggested command. Type help to see what this lab understands.\n', 'sh-note');
  refreshPrompt();
  offerNext();

  function submit() {
    const line = input.value.trim();
    if (!line) return;
    const promptText = shell.prompt();
    const res = shell.run(line);
    if (res.clear) {
      out.replaceChildren();
    } else {
      if (out.textContent && !out.textContent.endsWith('\n')) write('\n');
      write(promptText + ' ', 'sh-prompt');
      write(line + '\n', 'sh-cmd');
      const text = res.output || '';
      const notes = text.split('\n');
      // Lab notes (lines that start with "lab:") explain the simulation; show them dimmed.
      notes.forEach((l, i) => {
        const piece = l + (i < notes.length - 1 ? '\n' : '');
        if (!piece) return;
        write(piece, l.startsWith('lab: ') ? 'sh-note' : res.code && res.code !== 0 && i < notes.length - 1 ? 'sh-err' : '');
      });
      if (text && !text.endsWith('\n')) write('\n');
    }
    typed.push(line);
    back = -1;
    if (suggestions[used] === line) used++;
    else {
      const k = suggestions.indexOf(line);
      if (k >= used) used = k + 1;
    }
    refreshPrompt();
    offerNext();
    out.scrollTop = out.scrollHeight;
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowUp') {
      if (!typed.length) return;
      e.preventDefault();
      back = back < 0 ? typed.length - 1 : Math.max(0, back - 1);
      input.value = typed[back];
    } else if (e.key === 'ArrowDown') {
      if (back < 0) return;
      e.preventDefault();
      back = back + 1;
      if (back >= typed.length) {
        back = -1;
        input.value = suggestions[used] || '';
      } else input.value = typed[back];
    }
  });

  block.shell = { run: (line) => ((input.value = line), submit()), suggestions };
  return block;
}
