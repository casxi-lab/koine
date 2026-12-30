// The launcher's connection to a session's channel server (koine/0.4/A02/T01, design row 33). Before a byte is sent the peer has
// to be a child of that session's Claude Code: the socket's file is one that any program of the owner's could replace.

import net from 'node:net';
import { peerOf, type ReadPeer } from '../ledger/agent/socket.ts';
import { type ChannelState, type Message, readLines } from './wire.ts';

export interface Channel {
  /** What the channel server said last; none before it has answered. */
  readonly state?: ChannelState;
  /** It has ended, or could not be made. */
  readonly closed: boolean;
  send(m: Message): void;
  close(): void;
}

export interface LinkOptions {
  socket: string;
  /** The pid of the session's Claude Code. */
  claude: number;
  readPeer: ReadPeer;
  parent: (pid: number) => number | undefined;
}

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
      readLines(this.c, v => (this.state = v as ChannelState));
      this.c.write('{"op":"hello"}\n');
    });
  }

  send(m: Message): void {
    this.c.write(`${JSON.stringify(m)}\n`);
  }
  close(): void {
    this.c.destroy();
  }
}
