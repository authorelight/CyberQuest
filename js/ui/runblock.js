// A live Python example in a lesson: an editable copy of the code, Run / Stop / Reset, an input
// box when the program calls input(), and the output panel. The learner is encouraged to change
// the code and run it again; Reset puts the original back.
//
//   createRunBlock({ code, stdin, files, failsOnPurpose, label, caption })

import { h, copyText } from '../lib/util.js';
import { icon } from '../lib/icons.js';
import { runner } from '../py/runner.js';
import { createEditor } from './editor.js';
import { createConsole } from './console.js';
import { runInto, requestFor, INPUT_RE } from './run.js';
import { toast } from './toast.js';

export function createRunBlock({ code = '', stdin = '', files = {}, failsOnPurpose = false, label = 'main.py', caption = '' } = {}) {
  const original = String(code).replace(/\n+$/, '');
  const ed = createEditor({
    value: original,
    minLines: Math.min(Math.max(original.split('\n').length, 2), 18),
    maxLines: 24,
    ariaLabel: `Python example: ${label}`,
    onRun: () => run(),
    onFocus: () => runner.warm(),
  });
  const con = createConsole({ title: 'Output', placeholder: failsOnPurpose ? 'This example stops with an error on purpose. Run it to read the message.' : 'Press Run to see what this code prints.' });

  const stdinArea = h('textarea.stdin-area', { rows: 2, spellcheck: 'false', 'aria-label': 'Program input, one line per input() call' });
  stdinArea.value = stdin;
  const stdinBox = h('div.stdin', { hidden: !INPUT_RE.test(original) }, h('label', 'Program input'), h('span.muted', ' One line per input() call. Leave it empty to type answers when the program asks.'), stdinArea);

  const runBtn = h('button.btn.btn-primary.btn-sm', { type: 'button', onclick: () => run(), onpointerenter: () => runner.warm() }, icon('play', 15), 'Run');
  const stopBtn = h('button.btn.btn-danger.btn-sm', { type: 'button', hidden: true, onclick: () => runner.stop() }, icon('stop', 14), 'Stop');
  const resetBtn = h('button.btn.btn-ghost.btn-sm', { type: 'button', title: 'Put the original code back', disabled: true, onclick: () => reset() }, icon('reset', 15), 'Reset');
  const note = h('span.rb-note', failsOnPurpose ? 'This one fails on purpose.' : 'Change the code and run it again.');
  const copyBtn = h(
    'button.btn.btn-ghost.btn-icon.btn-sm',
    {
      type: 'button',
      title: 'Copy code',
      'aria-label': 'Copy code',
      onclick: async () => {
        if (await copyText(ed.getValue())) toast('Code copied', { icon: 'check' });
      },
    },
    icon('copy', 15)
  );

  const fig = h(
    'figure.runblock' + (failsOnPurpose ? '.is-fails' : ''),
    h('div.rb-head', h('span.rb-file', icon('code', 15), label), h('span.rb-tools', copyBtn)),
    ed.el,
    caption ? h('figcaption', caption) : null,
    stdinBox,
    h('div.rb-bar', runBtn, stopBtn, resetBtn, note),
    con.el
  );

  ed.onChange((v) => {
    resetBtn.disabled = v === original;
    stdinBox.hidden = !INPUT_RE.test(v) && !stdinArea.value;
  });

  let busy = false;
  async function run() {
    if (busy) return;
    busy = true;
    runBtn.disabled = true;
    stopBtn.hidden = false;
    ed.clearMarks();
    try {
      const result = await runInto({ con, editor: ed, request: requestFor({ code: ed.getValue(), stdin: stdinArea.value, files }) });
      const err = result && result.error;
      if (err && err.line && err.kind !== 'stopped' && err.kind !== 'timeout') ed.setMark('error', err.line);
    } finally {
      busy = false;
      runBtn.disabled = false;
      stopBtn.hidden = true;
    }
  }

  function reset() {
    ed.setValue(original);
    stdinArea.value = stdin;
    con.reset();
    resetBtn.disabled = true;
    ed.focus();
  }

  fig.runBlock = { run, reset, editor: ed, console: con };
  return fig;
}
