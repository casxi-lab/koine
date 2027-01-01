// The launcher's connection to a session's channel server (koine/0.4/A02/T01, design row 33). Before a byte is sent the peer has
// to be a child of that session's Claude Code: the socket's file is one that any program of the owner's could replace.

import net from 'node:net';
import { peerOf, type ReadPeer } from '../ledger/agent/socket.ts';
import { isObj } from '../shared/ledger/validate.ts';
import { type ChannelState, type Heard, type Message, readLines, RESULTS } from './wire.ts';

export interface Channel {
  /** What the channel server said last; none before it has answered. */
  readonly state?: ChannelState;
  /** It has ended, or could not be made. */
  readonly closed: boolean;
  send(m: Message): void;
  /** Say what became of a reply; it is no longer in `state` then. */
  heard(number: string, why?: Heard['why']): void;
  close(): void;
}

export interface LinkOptions {
  socket: string;
  /** The pid of the session's Claude Code. */
  claude: number;
  readPeer: ReadPeer;
  parent: (pid: number) => number | undefined;
}

/** One of another version may say something else; what is not understood ends the connection, and a restart brings the new one. */
const isState = (v: unknown): v is ChannelState =>
  isObj(v) && typeof v.version === 'string' && typeof v.listed === 'boolean' && isObj(v.results) && Object.values(v.results).every(r => (RESULTS as readonly unknown[]).includes(r))
  && (v.replies === undefined || (isObj(v.replies) && Object.values(v.replies).every(r => typeof r === 'string')));

export class Link implements Channel {
  state?: ChannelState;
  closed = false;
  private readonly c: net.Socket;

  constructor(o: LinkOptions) {
    this.c = net.createConnection(o.socket);
    this.c.on('error', () => undefined);
    this.c.on('close', () => {
      this.closed = true;
      this.state = undefined;
    });
    this.c.on('connect', () => {
      try {
        if (o.parent(peerOf(this.c, o.readPeer).pid) !== o.claude) return void this.c.destroy();
      } catch {
        return void this.c.destroy();
      }
      readLines(this.c, v => {
        if (!isState(v)) throw new Error('not what a channel server says');
        this.state = v;
      });
      this.c.write('{"op":"hello"}\n');
    });
  }

  send(m: Message): void {
    this.c.write(`${JSON.stringify(m)}\n`);
  }
  heard(number: string, why?: Heard['why']): void {
    delete this.state?.replies?.[number];
    this.c.write(`${JSON.stringify({ op: 'heard', number, why } satisfies Heard)}\n`);
  }
  close(): void {
    this.c.destroy();
  }
}
