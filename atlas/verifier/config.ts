// The verifier's config (koine/0.4/A02/T00): where it keeps its state, and whose assertions it takes. The file
// belongs to root or the verifier's user and no one else writes it: whoever writes it chooses the origins, so
// its integrity is the code's. The defaults are ADR-0072 decision 9's; a test writes its own origins, and
// nothing of a test belongs in a default.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { checkInstalledFile } from '../ledger/agent/secrets.ts';
import { checkServerUrl } from '../ledger/agent/server.ts';

export interface Config {
  /** The directory of the state files (state.ts): the verifier's own, 0700, on a disk that keeps owners (not one mounted `noowners`). */
  state: string;
  rpId: string;
  /** The origins a command may be signed on, compared whole. */
  origins: string[];
  /** The one origin a passkey is enrolled on: the internal name. */
  enrolOrigin: string;
  /** Where commands are fetched (loop.ts), which the local commands do without: the address of the site's upload port, and the file with the commands' token (0600). */
  server?: string;
  tokenFile?: string;
  /** The ledger agent's socket for the verifier (ledger.ts). Without it nothing is written to the ledger: what is signed is only tried. */
  ledger?: string;
  /** The launcher's socket (launcher.ts). Without it nothing is carried out. The module that says who is at its other end lies beside the bundle. */
  launcher?: string;
  /** The socket on which the verifier says what the owner answered (answers.ts), and the uid of his user, the only one it says it to. Without the two there is none. */
  answers?: string;
  owner?: number;
}

const DEFAULTS = {
  rpId: 'erthoaers.com',
  origins: ['https://atlas.lab.erthoaers.com', 'https://atlas.erthoaers.com'],
  enrolOrigin: 'https://atlas.lab.erthoaers.com',
};

/** An origin as a browser writes it: no path, no trailing slash. One written otherwise would match nothing. */
const isOrigin = (v: unknown): v is string => typeof v === 'string' && URL.canParse(v) && new URL(v).origin === v;

export function parseConfig(text: string): Config {
  const c = { ...DEFAULTS, ...(JSON.parse(text) as Record<string, unknown>) } as Record<string, unknown>;
  const other = Object.keys(c).filter(k => !['state', 'rpId', 'origins', 'enrolOrigin', 'server', 'tokenFile', 'ledger', 'launcher', 'answers', 'owner'].includes(k));
  if (other.length > 0) throw new Error(`the config has the key ${other.join(', ')}, which it does not know`);
  if (typeof c.state !== 'string' || !path.isAbsolute(c.state)) throw new Error('the config names no absolute path for state');
  if (typeof c.rpId !== 'string' || c.rpId === '') throw new Error('rpId is not a name');
  if (!Array.isArray(c.origins) || c.origins.length === 0 || !c.origins.every(isOrigin)) throw new Error('origins is not a list of origins (https://host, nothing after it)');
  if (!isOrigin(c.enrolOrigin) || !c.origins.includes(c.enrolOrigin)) throw new Error('enrolOrigin is not one of origins');
  if (c.server !== undefined) checkServerUrl(String(c.server));
  if (c.tokenFile !== undefined && (typeof c.tokenFile !== 'string' || !path.isAbsolute(c.tokenFile))) throw new Error('tokenFile is not an absolute path');
  for (const k of ['ledger', 'launcher', 'answers']) if (c[k] !== undefined && (typeof c[k] !== 'string' || !path.isAbsolute(c[k]))) throw new Error(`${k} is not an absolute path`);
  if (c.owner !== undefined && !(Number.isInteger(c.owner) && (c.owner as number) > 0)) throw new Error('owner is not the uid of a user');
  if ((c.answers === undefined) !== (c.owner === undefined)) throw new Error('answers and owner go together');
  return c as unknown as Config;
}

export function readConfig(file: string): Config {
  checkInstalledFile(file, undefined, undefined, 'the verifier\'s');
  return parseConfig(readFileSync(file, 'utf8'));
}
