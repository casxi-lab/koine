// The terminal the local commands talk with (koine/0.4/A02/T00). A pasted text comes from the clipboard, which any
// program of the owner's may have changed. So a paste is told from typing by the marks the terminal puts around it
// ("bracketed paste"); it is one line; it is not shown, only counted, for it could draw what it likes; and it does
// not answer a question that is to be typed, which is then asked again. What a command leaves unread, the owner's shell would run: before the
// terminal is given back, however the command ends, the input is read until nothing more comes. That also holds for
// a terminal that gives no marks. An input that is no terminal is read by lines.

import { createInterface, emitKeypressEvents, type Key } from 'node:readline';
import { setTimeout as sleep } from 'node:timers/promises';

/** What a command talks with: a terminal, or a test. */
export interface Terminal {
  say(line: string): void;
  /** The owner's line, '' at the end of the input: a text he pastes, or an answer he types. Throws NoAnswer. */
  ask(question: string, how: 'pasted' | 'typed'): Promise<string>;
}

/** The owner broke off, or gave what the question does not take. */
export class NoAnswer extends Error {}

/** For how long nothing more may come before the input counts as read, in milliseconds. */
const QUIET = 300;

export function openTerminal(): Terminal & { close(): Promise<void> } {
  const { stdin, stdout } = process;
  const say = (line: string) => void stdout.write(`${line}\n`);
  if (!stdin.isTTY) {
    // By lines, not `question()`, which drops a line that comes before it is asked for.
    const lines = createInterface({ input: stdin });
    const each = lines[Symbol.asyncIterator]();
    const ask = async (question: string) => {
      stdout.write(question);
      const l = await each.next();
      return l.done ? '' : l.value.trim();
    };
    return { say, ask, close: async () => lines.close() };
  }

  let keys: Key[] = [], at = 0;
  let taken = false, stopped = false;
  let wake = () => {};
  const stop = () => {
    stopped = true;
    wake();
  };
  /** Take the terminal, at the first question: raw, so that a line may be longer than the system's 1024 bytes. */
  const take = () => {
    taken = true;
    emitKeypressEvents(stdin);
    stdin.on('keypress', (_, key: Key) => {
      keys.push(key);
      wake();
    });
    // The terminal is gone (its window was closed): nothing to give back, and the keys' lock is not to be held on.
    for (const gone of ['end', 'error']) stdin.on(gone, () => process.exit(1));
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, stop);
    stdin.setRawMode(true);
    stdout.write('\x1b[?2004h');
  };
  const next = async () => {
    while (at === keys.length && !stopped) await new Promise<void>(r => (wake = r));
    if (stopped) throw new NoAnswer('stopped: nothing was changed');
    return keys[at++];
  };
  /** Read on, and forget it, until nothing has come for a while. Gives whether anything had. */
  const drain = async () => {
    let some = at < keys.length;
    for (;;) {
      keys = [];
      at = 0;
      await sleep(QUIET);
      if (keys.length === 0) return some;
      some = true;
    }
  };

  const ask: Terminal['ask'] = async (question, how) => {
    if (!taken) take();
    stdout.write(question);
    let line = '', pasting = false, passing = false;
    try {
      for (;;) {
        const { name, ctrl, sequence = '' } = await next();
        if (ctrl && (name === 'c' || name === 'd')) throw new NoAnswer('broken off: nothing was changed');
        if (passing) {
          if (name !== 'paste-end') continue;
          passing = false;
          line = '';
          stdout.write(`\nthat was pasted, and is not taken: type it by hand\n${question}`);
        } else if (name === 'paste-start') {
          if (how === 'typed') passing = true;
          else pasting = true;
        } else if (name === 'paste-end') pasting = false;
        else if ((name === 'return' || name === 'enter') && !pasting) break;
        else if (how === 'pasted') line += sequence;
        else if (name === 'backspace' && line !== '') {
          line = line.slice(0, -1);
          stdout.write('\b \b');
        } else if (/^[ -~]$/.test(sequence)) {
          line += sequence;
          stdout.write(sequence);
        }
      }
    } finally {
      stdout.write('\n');
    }
    line = line.trim();
    if (how === 'pasted') {
      // Inside the marks; or, where there are none, after the Enter that came with the text.
      if (/[\r\n]/.test(line) || (await drain())) throw new NoAnswer('more than one line was pasted: nothing was changed; run the command again');
      say(`${line.length} characters received`);
    }
    return line;
  };
  const close = async () => {
    if (!taken) return;
    await drain();
    stdout.write('\x1b[?2004l');
    stdin.setRawMode(false);
    stdin.pause();
  };
  return { say, ask, close };
}
