// The program that writes one event (writer.ts), a bundle of its own beside the channel server's: what it is given comes as JSON on its
// standard input, and what came of it goes to its standard output. Beside it lies the native module.
//   node ledger-writer.mjs

import { text } from 'node:stream/consumers';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPeercred } from '../ledger/agent/socket.ts';
import { type Given, write } from './writer.ts';

const readPeer = loadPeercred(path.join(path.dirname(fileURLToPath(import.meta.url)), 'peercred.node'));
process.stdout.write(JSON.stringify(await write(JSON.parse(await text(process.stdin)) as Given, { readPeer })));
