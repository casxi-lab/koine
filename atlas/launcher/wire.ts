// What the launcher and a session's channel server say to each other (koine/0.4/A02/T01, design rows 33 to 35), one JSON line
// after another on the channel server's socket, over one connection that stays. The launcher sends `Message`s; the server answers
// `{"op": "hello"}` with its `ChannelState`, and sends that again each time it changes.

import type net from 'node:net';

/** What a session can say of a command, and nothing else. */
export const RESULTS = ['做了', '停住了', '没有做'] as const;
export type Result = (typeof RESULTS)[number];

/** The kinds a message can be of, of ADR-0072's four; the launcher alone sets it. */
export const KINDS = ['owner-command', 'dispatcher'] as const;

export interface Message {
  op: 'send';
  kind: (typeof KINDS)[number];
  /** The command's number, and how often it is sent with this time. */
  number: string;
  seq: number;
  text: string;
}

export interface ChannelState {
  /** Which channel server this is (files.ts). */
  version: string;
  /** Claude Code has asked it for its tools. */
  listed: boolean;
  /** What the session said of the commands that this server has given it: the first it said of each. */
  results: Record<string, Result>;
}

/** The longest brief as JSON may write it, and how long a line may take from its first byte to its last. */
const LONGEST = 256 << 10, SLOW_MS = 10_000;

/** Hand on each line of a connection as the JSON it is; one that is too long, too slow or none ends the connection, and so does `take` when it throws. */
export function readLines(c: net.Socket, take: (v: unknown) => void): void {
  let kept = '', slow: NodeJS.Timeout | undefined;
  c.on('close', () => clearTimeout(slow));
  c.setEncoding('utf8').on('data', (chunk: string) => {
    const lines = (kept + chunk).split('\n');
    kept = lines.pop()!;
    if (lines.length > 0) slow = void clearTimeout(slow);
    try {
      for (const line of lines) take(JSON.parse(line));
    } catch {
      c.destroy();
    }
    if (kept.length > LONGEST) c.destroy();
    else if (kept !== '') slow ??= setTimeout(() => c.destroy(), SLOW_MS);
  });
}
