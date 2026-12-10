// Shared request/console adapter for runnable lesson blocks and inline questions.
import { stdinLines } from '../lib/doc.js';
import { runner } from '../py/runner.js';
import { consoleHandlers } from './console.js';

export const INPUT_RE = /\\binput\\s*\\(/;

export function requestFor({
  code = '',
  stdin = '',
  files = {},
  mode = 'run',
  extra = {},
  interactive = true,
} = {}) {
  return {
    mode,
    code: String(code || ''),
    stdin: stdinLines(stdin),
    files: { ...(files || {}) },
    interactive,
    ...extra,
  };
}

export async function runInto({ con, editor = null, request, timeoutMs = 10000 } = {}) {
  const source = editor ? editor.getValue() : String(request?.code || '');
  con?.begin();
  try {
    const result = await runner.run(request || { mode:'run', code:source }, {
      ...consoleHandlers(con),
      timeoutMs,
    });
    con?.end(result, { source });
    return result;
  } catch (error) {
    const result = {
      error: {
        kind:'engine',
        type:'EngineError',
        message:String(error?.message || error),
      },
    };
    con?.end(result, { source });
    return result;
  }
}
