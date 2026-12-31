// The terminal the local commands talk with (koine/0.4/A02/T00). A pasted text comes from the clipboard, which any
// program of the owner's may have changed. So it is one line of a bounded length; it is not shown, only counted, for
// it could draw what it likes; and it does not answer a question that is to be typed, which is then asked again. A
// paste is told from typing by the marks the terminal puts around it ("bracketed paste") and, as a program that can
// write to the terminal can turn those off, by how much comes in one read.
//
// What a command leaves unread, the owner's shell would run: before the terminal is given back, however the command
// ends, the input is read until nothing more comes. An input that is no terminal is read by lines.

import { createInterface, emitKeypressEvents, type Key } from 'node:readline';
import { setTimeout as sleep } from 'node:timers/promises';

/** What a command talks with: a terminal, or a test. */
export interface Terminal {
  /** Whether a person can be at it: what is read and what is written is a terminal. `recover` runs in no other. */
  readonly tty?: boolean;
  say(line: string): void;
  /** The owner's line, '' at the end of the input: a text he pastes, or an answer he types. Throws NoAnswer. */
  ask(question: string, how: 'pasted' | 'typed'): Promise<string>;
}

/** The owner broke off, or gave what the question does not take. */
export class NoAnswer extends Error {}

/** For how long nothing more may come before the input counts as read, in milliseconds. */
const QUIET = 300;
/** More bytes than this in one read of the terminal are not typed. Bytes, for a paste may be thinned out with characters that are not shown. */
const FEW = 5;
const VISIBLE = /^[ -~]$/;
/** The longest text to be pasted; the page's has about 1,000 characters. */
const LONGEST = 16_384;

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

  let keys: (Key & { pasted: boolean })[] = [];
  let many = false;
  /** `kept`: the keys are for a question; else only that some `came` is noted, for a paste may be longer than memory. */
  let taken = false, stopped = false, kept = false, came = false;
  let wake = () => {};
  const stop = () => {
    stopped = true;
    wake();
  };
  /** Take the terminal, at the first question: raw, so that a line may be longer than the system's 1024 bytes. */
  const take = () => {
    taken = true;
    emitKeypressEvents(stdin);
    // Before the listener that makes the keys of what was read, which comes with the next line.
    stdin.on('data', (read: Buffer) => (many = read.length > FEW));
    stdin.on('keypress', (_, key: Key) => {
      came = true;
      if (kept) keys.push({ ...key, pasted: many });
      wake();
    });
    // The terminal is gone (its window was closed): nothing to give back, and the keys' lock is not to be held on.
    for (const gone of ['end', 'error']) stdin.on(gone, () => process.exit(1));
    for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, stop);
    stdin.setRawMode(true);
    stdout.write('\x1b[?2004h');
  };
  const next = async () => {
    while (keys.length === 0 && !stopped) await new Promise<void>(r => (wake = r));
    if (stopped) throw new NoAnswer('stopped: nothing was changed');
    return keys.shift()!;
  };
  /** Read on, and forget it, until nothing has come for a while. Gives whether anything had. */
  const drain = async () => {
    let some = keys.length > 0;
    kept = false;
    keys = [];
    for (;;) {
      came = false;
      await sleep(QUIET);
      if (!came) return some;
      some = true;
    }
  };

  const ask: Terminal['ask'] = async (question, how) => {
    if (!taken) take();
    stdout.write(question);
    kept = true;
    let line = '', pasting = false;
    try {
      for (;;) {
        const { name, ctrl, sequence = '', pasted } = await next();
        if (ctrl && (name === 'c' || name === 'd')) throw new NoAnswer('broken off: nothing was changed');
        if (how === 'typed' && (name === 'paste-start' || pasted)) {
          await drain();
          kept = true;
          line = '';
          stdout.write(`\nthat came all at once, as a paste does, and is not taken: type it by hand\n${question}`);
        } else if (name === 'paste-start') pasting = true;
        else if (name === 'paste-end') pasting = false;
        else if ((name === 'return' || name === 'enter') && !pasting) break;
        else if (how === 'pasted') {
          line += sequence;
          if (line.length > LONGEST) throw new NoAnswer('too long a text was pasted: nothing was changed; run the command again');
        } else if (name === 'backspace' && line !== '') {
          line = line.slice(0, -1);
          stdout.write('\b \b');
        } else if (VISIBLE.test(sequence)) {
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
  return { tty: stdout.isTTY === true, say, ask, close };
}
