// The launcher's config (koine/0.4/A02/T01, design row 5): what is this Mac's and is in no repository. The file belongs to
// root or the launcher's user and no one else writes it. A key it does not know is an error: a misspelt limit would be none.

import { lstatSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { checkInstalledFile } from '../ledger/agent/secrets.ts';
import { ANTIGRAVITY } from '../shared/command/stages.ts';
import { isObj } from '../shared/ledger/validate.ts';

export interface Tuned {
  model: string;
  effort: string;
  ultracode: boolean;
}

export interface Config {
  /** The launchd job's label, and the name of the tmux server the sessions run in. */
  label: string;
  /** The launcher's own directory (0700): the roster, the journal, and for each session the socket of its channel server and what its status line said. */
  state: string;
  /** The socket the verifier connects to, in a directory of its own (0750, the group of the verifier's user). */
  socket: string;
  /** The uid of the verifier's user. */
  verifier: number;
  /** Claude Code and tmux, by absolute paths. */
  claude: string;
  tmux: string;
  /** The directory of each account there is, by its number: those too in which no session of a task is opened, for one may be there all the same. */
  accounts: Record<string, string>;
  /** How many tasks may have a session, together and in one account, and the accounts in which none is opened. */
  seats: { total: number; account: number; closed: number[] };
  /** The directory of each workspace, by the name a command has for it. */
  workspaces: Record<string, string>;
  /** What a command may ask for, and what a session gets when it asks for nothing. */
  models: string[];
  efforts: string[];
  defaults: Tuned;
  /** Put before each title. A session with one is not read as its task's (shared/session-names.ts): for a launcher that is only tried. */
  titlePrefix?: string;
  /**
   * The ledger agent's socket, whose user is the verifier's too; the root of the worktrees, from one of which each event is written; the keys of the
   * projects; and koine's main checkout, by whose `origin/main` a batch is opened: without it none is. None: nothing is written into the ledger.
   */
  ledger?: { socket: string; worktrees: string; projects: string[]; koine?: string };
  /** How many notices a task's session may send. */
  notices: Limits;
  /** The Antigravity App (koine/0.4/A02/T04, design row 6). None: nothing of it is asked, and no session is opened in it. */
  antigravity?: AppConfig;
  /**
   * The directory in which the sessions that lead a project's stage leave their notes when they hand over, in one of its own for each stage, and the workspace of one that
   * takes over from a session of the app (koine/0.4/A03/T01, design row 58). None: no handing over is taken.
   */
  handoffs?: { dir: string; workspace: string };
}
export interface AppConfig {
  /** By the number that a command has for an account, the address that the App says is signed in. It is said nowhere else. */
  accounts: Record<string, string>;
  /** The directory whose project in the App the sessions are of. */
  folder: string;
  models: string[];
  /** Where a command names none. */
  model: string;
}
/** In an hour and in 24, to one task in an hour, and how many more are kept on the site in an hour (koine/0.4/A02/T02, design rows 50 and 52). */
export interface Limits { hour: number; day: number; task: number; kept: number }
export const LIMITS: Limits = { hour: 12, day: 40, task: 4, kept: 5 };

export const LABEL = 'casxi.launcher';
const REQUIRED = ['state', 'socket', 'verifier', 'claude', 'tmux', 'accounts', 'seats', 'workspaces', 'models', 'efforts', 'defaults'];
/** A socket's path has room for 103 bytes on macOS, less the name of a channel server's socket. */
const LONGEST = 103 - '/12345678.sock'.length;

const isPath = (v: unknown): v is string => typeof v === 'string' && path.isAbsolute(v) && path.normalize(v) === v && !v.endsWith('/');
const isWord = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9][a-z0-9.-]*$/.test(v);
const all = (v: unknown, key: RegExp, value: (x: unknown) => boolean) => isObj(v) && Object.keys(v).length > 0 && Object.entries(v).every(([k, x]) => key.test(k) && value(x));
const some = (v: unknown): v is string[] => Array.isArray(v) && v.length > 0 && v.every(isWord);
const isAddress = (v: unknown): v is string => typeof v === 'string' && /^[^\s@]+@[^\s@]+$/.test(v);
const areOther = (v: string[]): boolean => new Set(v.map(a => a.toLowerCase())).size === v.length;

export function parseConfig(text: string): Config {
  const must = (ok: boolean, why: string) => {
    if (!ok) throw new Error(`the launcher's config: ${why}`);
  };
  let c: unknown;
  try {
    c = JSON.parse(text);
  } catch {
    must(false, 'it is no JSON'); // the error itself has a piece of the file in it, which may be an address
  }
  if (!isObj(c)) throw new Error('the launcher\'s config is no JSON object');
  const other = Object.keys(c).filter(k => ![...REQUIRED, 'label', 'titlePrefix', 'ledger', 'notices', 'antigravity', 'handoffs'].includes(k));
  must(other.length === 0, `it does not know the key ${other.join(', ')}`);
  const missing = REQUIRED.filter(k => c[k] === undefined);
  must(missing.length === 0, `${missing.join(', ')} is missing`);
  for (const k of ['state', 'socket', 'claude', 'tmux']) must(isPath(c[k]), `${k} is no absolute path`);
  must(Buffer.byteLength(c.state as string) <= LONGEST, `state is longer than ${LONGEST} bytes, so no socket fits in it`);
  must(Number.isSafeInteger(c.verifier) && (c.verifier as number) > 0, 'verifier is no uid');
  must(all(c.accounts, /^[1-9]$/, isPath), 'accounts does not give an absolute path for each number from 1 to 9');
  const s = c.seats, isCount = (v: unknown) => Number.isSafeInteger(v) && (v as number) > 0;
  must(isObj(s) && Object.keys(s).sort().join() === 'account,closed,total' && isCount(s.total) && isCount(s.account), 'seats is not total and account, each a number of tasks, and closed');
  const closed = (s as Record<string, unknown>).closed;
  must(Array.isArray(closed) && new Set(closed).size === closed.length && closed.every(n => typeof n === 'number' && Object.hasOwn(c.accounts as object, String(n))), 'seats.closed is no list of numbers of accounts');
  must(all(c.workspaces, /^[a-z][a-z0-9.-]{0,63}$/, isPath), 'workspaces does not give an absolute path for each name');
  must(some(c.models), 'models is no list of names');
  must(some(c.efforts), 'efforts is no list of names');
  const d = c.defaults;
  must(isObj(d) && Object.keys(d).sort().join() === 'effort,model,ultracode' && typeof d.ultracode === 'boolean', 'defaults is not model, effort and ultracode');
  must((c.models as unknown[]).includes((d as unknown as Tuned).model) && (c.efforts as unknown[]).includes((d as unknown as Tuned).effort), 'defaults names what models and efforts do not');
  must(c.label === undefined || isWord(c.label), 'label is no name');
  must(c.titlePrefix === undefined || (typeof c.titlePrefix === 'string' && /^[^\x00-\x1f\x7f]+$/.test(c.titlePrefix)), 'titlePrefix is no text');
  const l = c.ledger, n = c.notices;
  must(l === undefined || (isObj(l) && Object.keys(l).filter(k => k !== 'koine').sort().join() === 'projects,socket,worktrees' && isPath(l.socket) && isPath(l.worktrees) && some(l.projects) && (l.koine === undefined || isPath(l.koine))), 'ledger is not the absolute paths socket and worktrees, koine if one is given, and projects, a list of keys');
  must(n === undefined || (isObj(n) && Object.entries(n).every(([k, v]) => Object.hasOwn(LIMITS, k) && isCount(v))), `notices is not ${Object.keys(LIMITS).join(', ')}, each a number of notices`);
  const a = c.antigravity;
  must(a === undefined || (isObj(a) && Object.keys(a).sort().join() === 'accounts,folder,model,models' && all(a.accounts, /^[1-9]$/, isAddress) && areOther(Object.values(a.accounts as object)) && isPath(a.folder) && some(a.models) && a.models.includes(a.model as string)),
    'antigravity is not accounts, an address for each number from 1 to 9 and none twice, folder, an absolute path, models, a list of names, and model, one of them');
  must(a === undefined || !Object.hasOwn(c.workspaces as object, ANTIGRAVITY), `workspaces has the name ${ANTIGRAVITY}, by which a command says that it is for the App`);
  const h = c.handoffs;
  must(h === undefined || (isObj(h) && Object.keys(h).sort().join() === 'dir,workspace' && isPath(h.dir) && typeof h.workspace === 'string' && Object.hasOwn(c.workspaces as object, h.workspace)),
    'handoffs is not dir, an absolute path, and workspace, a name that workspaces has');
  return { label: LABEL, ...c, notices: { ...LIMITS, ...(n as Partial<Limits>) } } as unknown as Config;
}

export function readConfig(file: string): Config {
  checkInstalledFile(file, undefined, undefined, 'the launcher\'s');
  return parseConfig(readFileSync(file, 'utf8'));
}

/** Whether a workspace is there: a directory, and where it is on a volume of its own, that volume and not the empty place for it. */
export function isMounted(dir: string): boolean {
  const volume = /^\/Volumes\/[^/]+/.exec(dir)?.[0];
  try {
    return statSync(dir).isDirectory() && (volume === undefined || lstatSync(volume).isSymbolicLink() || statSync(volume).dev !== statSync('/Volumes').dev);
  } catch {
    return false;
  }
}
