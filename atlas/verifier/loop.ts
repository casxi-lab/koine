// The verifier's way to the site (koine/0.4/A02/T00 D3; ADR-0072 decision 8): one long poll after another on the upload
// port's POST /api/commands/next (deploy/atlas_server/commands.py). Each says what became of commands and what the
// verifier holds, and is answered with commands to judge: at once when there are any, after 25 seconds when not. The
// Mac calls the site, never the reverse.
//
// The server is not trusted with more than being there:
// - a result counts as taken only once the whole answer to the request that carried it is here; else it is said again,
//   and the server knows the command by its digest;
// - whatever goes wrong (no connection, a 401, a 503, an answer of something else), the loop waits a little longer each
//   time, up to 30 seconds, and goes on by itself. No redirect is followed: the token goes to the one address given;
// - every arrival is a line in the audit log, so what is no new command of the owner's is judged at a limited rate: the
//   server could otherwise fill the disk, and a full disk stops the verifier.
// With a launcher, a second loop beside it has what is accepted carried out (carry.ts): every 2 seconds while there is something to do,
// every 5 when not. What comes of that the site hears at once: the request that hangs is given up and another one made; a command
// that was on its way with the first is given again. What is new before a request is made does not keep that back: the site is asked
// not to hold it (`hurried`). The reports then have the launcher and how far each command is besides, or that there
// is none any more. A server that refuses one (400) is an older one, and one that finds it too long (413) is dealt with in the same way: it gets the same without when a session in
// the Antigravity App was put away (carry.ts, `withoutPutAway`), then without the sessions that lead a stage and what each has used of its context (`withoutLeads`), then without the Antigravity App (`withoutApp`; none of the three where it is
// too long, for that is not what makes it so, nor where there is no such thing in it), then without what came before that (`withoutTalk`), then without what was before that (`asBefore`), and if it refuses that too, one without any of it, and all of it again after a while. What the
// sessions answered to the owner, and the notices that they sent one another, are in the report too, and with the launcher until the site has them. How far an answer is (koine/0.4/A02/T03) stands with its result like any stage: a server that takes the
// stage of a command takes it, and nothing is left out for it alone. That something was left out a header says, which an
// older server passes over: not to have been told of the launcher is not the same as that there is none.
// What goes wrong with one thing that an answer brings does not keep the rest of it back: a stop may be among it.
//
// While the verifier is stopped (`Halt`), the loop goes on, says why, and takes nothing. In days without a command it has the
// time put in the audit once an hour, by which a clock that is set back is seen.

import { setTimeout as sleep } from 'node:timers/promises';
import { readSecret } from '../ledger/agent/secrets.ts';
import { checkServerUrl } from '../ledger/agent/server.ts';
import { isObj } from '../shared/ledger/validate.ts';
import { asBefore, hasLeads, hasPutAway, type LauncherReport, withoutApp, withoutLeads, withoutPutAway, withoutTalk } from './carry.ts';
import type { Config } from './config.ts';
import { MAX_ANSWER } from './ledger.ts';
import type { Delivery, Report, Verifier } from './verifier.ts';

/** Seconds the server holds a request it has nothing for. */
export const WAIT = 25;
/** What an answer may take beyond that: the server writes the results to its disk first, which may be slow. */
export const SLOW_MS = 30_000;
export const LONGEST_MS = 30_000;
/** Results, and commands held, in one request: the server's bound (LISTED). */
const LISTED = 100;
/** Arrivals that are no new command of the owner's: so many at once, and then one a minute. */
const SPARE = 20, SPARE_MS = 60_000;
/** Between two rounds of carrying out: while there is something to do, and while not. */
const BUSY_MS = 2000, IDLE_MS = 5000;
/** How long a server that refused a report gets less of the launcher's part. */
const LESS_MS = 10 * 60_000;
/** How much of it a report has: all, all but when a session in the App was put away, without what is for handing over too, without the Antigravity App too, without what the sessions said too, what a server of koine/0.4/A02/T01's third batch knows, or none. */
const ALL = 0, NO_PUT_AWAY = 1, NO_LEADS = 2, NO_APP = 3, MUTE = 4, KNOWN = 5, NONE = 6;
const LESS: Record<number, (r: LauncherReport) => LauncherReport> = { [NO_PUT_AWAY]: withoutPutAway, [NO_LEADS]: withoutLeads, [NO_APP]: withoutApp, [MUTE]: withoutTalk, [KNOWN]: asBefore };
/** What the first three leave out, in the order in which it is to go: where there is no such thing in a report, one without it is the same once more. */
const HAS: readonly [much: number, has: (r: LauncherReport) => boolean][] = [[NO_PUT_AWAY, hasPutAway], [NO_LEADS, hasLeads], [NO_APP, r => r.antigravity !== undefined]];
/** With a report that has nothing of the launcher though there is something to tell (deploy/atlas_server/commands.py, UNTOLD). */
const UNTOLD = { 'atlas-untold': 'launcher' };

export interface LoopOptions {
  verifier: Verifier;
  /** The address of the site's upload port, and the commands' token. */
  server: string;
  token: string;
  log: (line: string) => void;
  /** For tests: the wait between two requests or two rounds of carrying out, and a clock that never goes back, both in milliseconds. */
  pause?: (ms: number) => Promise<unknown>;
  clock?: () => number;
}

/** The address and the token the config names. */
export function serverOf(config: Config): Pick<LoopOptions, 'server' | 'token'> {
  if (config.server === undefined || config.tokenFile === undefined) throw new Error('the config names no server and tokenFile, which fetching commands needs');
  return { server: config.server, token: readSecret(config.tokenFile) };
}

/** Fetch and judge until `signal`. The verifier is to be closed only once this has ended: it is not used after that. */
export async function fetchCommands(o: LoopOptions, signal: AbortSignal): Promise<void> {
  const { verifier, log } = o;
  const url = new URL('/api/commands/next', checkServerUrl(o.server));
  const pause = o.pause ?? (ms => sleep(ms, undefined, { signal }));
  const clock = o.clock ?? (() => performance.now());
  /** What `receive` said and the site has not taken. The verifier's own list lacks a command refused before its signature held, and one that came again. */
  const results = new Map<string, Report>();
  /** How much of the launcher's part the server gets, and until when no more than that; and the request that hangs, which something new ends. */
  let much = ALL, lessUntil = -Infinity, hanging = new AbortController(), kicked = () => {};
  /**
   * There was something new before the request was made, or while the one before it was, which was given up: it is made all the same, for a stop may wait
   * at the site, and with something new each time it would wait on. The site is not to hold it, and nothing ends it: what is new is for the next round,
   * which begins once it is answered.
   */
  let hurried = false, gaveUp = false;
  /** Whether the server has taken all of that part before. */
  let known = false;
  let spare = SPARE, since = clock();
  /** Why no command is taken, as the log has it last: the line that says it has started has it first (main.ts). */
  let halted = verifier.halt?.code;
  /** What nobody foresaw, by its name alone: its words could be a command's. */
  const failed = new Map<string, string>();
  const fails = (what: string, { name }: Error) => {
    if (failed.get(what) !== name) log(`${what} failed: ${name}`);
    failed.set(what, name);
  };
  const spares = () => {
    const now = clock();
    spare = Math.min(SPARE, spare + (now - since) / SPARE_MS);
    since = now;
    return spare;
  };

  async function round(): Promise<void> {
    // From here on what comes of a command is news to the request that this round makes. It is so before what waits is judged, for that goes by
    // how far a command is: a withdrawal judged right before the launcher's word would else wait until the site has held the request. And what goes
    // wrong here is not taken for the request before, given up.
    hanging = new AbortController();
    hurried = false;
    await verifier.tick();
    await verifier.noteTime();
    if (verifier.halt?.code !== halted) log(verifier.halt ? `takes no command (${verifier.halt.code}): ${verifier.halt.message}` : 'takes commands again');
    halted = verifier.halt?.code;
    const [reports, holds] = [await verifier.reports(), await verifier.holds()];
    if (!('halt' in reports)) for (const r of reports) results.set(r.digest, r);
    const began = clock(), { launcher: whole } = verifier;
    if (began >= lessUntil) much = ALL;
    // To a server of the third batch it says that there is no launcher any more to leave it out.
    const plain = much === NONE, launcher = much === ALL ? whole : plain || !whole ? undefined : LESS[much](whole);
    const sent = [...results.values()].slice(0, LISTED);
    hurried = gaveUp || hanging.signal.aborted;
    gaveUp = false;
    const report = {
      ...('halt' in holds ? { keys: verifier.stillCounts(), halt: holds.halt.code, held: [] } : { keys: holds.keys, halt: null, held: holds.held.slice(-LISTED).map(({ digest, number, status }) => ({ digest, number, status })) }),
      results: plain ? sent.map(({ stage: _, of: __, ...r }) => r) : sent, ...(launcher !== undefined && { launcher }), wait: hurried ? 0 : WAIT,
    };
    let given: Delivery[];
    try {
      given = await ask(report, launcher === undefined && whole !== undefined ? UNTOLD : {});
    } catch (e) {
      // 413: it is too long, and then it is what the sessions said that is left out first. No command comes before a report is taken.
      if (!(e instanceof Status && (e.status === 400 || e.status === 413) && !plain && (whole !== undefined || sent.some(r => r.stage || r.of)))) throw e;
      if (known || much === ALL || much === KNOWN) log(e.status === 413 ? 'the site finds a report too long (413): it is told less'
        : known ? 'the site refuses the part of a report that is about the launcher (400), which it has taken before: it is told less'
        : much === ALL ? 'the site does not know all of the launcher\'s part of a report: it is told what one before it knew' : 'the site does not know the launcher yet: it is told what it knows');
      if (much === ALL) lessUntil = clock() + LESS_MS;
      const refused = e.status === 400 && whole;
      much = (refused && HAS.find(([n, has]) => much < n && has(refused))?.[0]) || (much < MUTE ? (whole?.talk === undefined ? KNOWN : MUTE) : much + 1);
      return;
    }
    if (launcher) verifier.replied((launcher.talk ?? []).map(r => r.number), launcher.notices?.list);
    known ||= whole !== undefined && much === ALL;
    for (const r of sent) {
      results.delete(r.digest);
      // One that it had to be told less of is said again until a server has it whole.
      if (!plain || !(r.stage || r.of)) await verifier.delivered(r).catch(e => fails('noting a result as taken', e as Error));
    }
    // A server that is stopping answers those who wait; one that always does would have the loop turn without a rest.
    if (given.length === 0 && !hurried && clock() - began < 1000) throw new Error('it answers before its time');
    for (const one of given) {
      if (signal.aborted || spares() < 1) return;
      const before = verifier.taken;
      const said = await verifier.receive(one);
      if ('halt' in said) return;
      if (verifier.taken === before) spare -= 1;
      results.set(said.digest, said);
      kicked();
    }
  }

  /** Have what is accepted carried out, round after round. */
  async function carry(): Promise<void> {
    const round = 'a round of carrying out';
    while (!signal.aborted) {
      let ms = IDLE_MS;
      const kick = new Promise<void>(resolve => (kicked = resolve));
      try {
        const said = await verifier.carry();
        if (!('halt' in said)) {
          if (said.news) hanging.abort();
          if (said.busy) ms = BUSY_MS;
        }
        failed.delete(round);
      } catch (e) {
        fails(round, e as Error);
      }
      if (!signal.aborted) await Promise.race([pause(ms).catch(() => undefined), kick]);
    }
  }

  async function ask(report: Record<string, unknown>, said: Record<string, string>): Promise<Delivery[]> {
    const value = await post(url, o.token, report, AbortSignal.any([signal, ...(hurried ? [] : [hanging.signal]), AbortSignal.timeout((hurried ? 0 : WAIT * 1000) + SLOW_MS)]), said);
    if (!isObj(value) || !Array.isArray(value.commands) || !value.commands.every(isDelivery)) throw new Error('its answer is not one of commands');
    return value.commands;
  }

  const carrying = verifier.launcher ? carry() : undefined;
  let failures = 0, said = '';
  while (!signal.aborted) {
    let ms = 0;
    try {
      await round();
      if (failures > 0) log('the site answers again');
      failures = 0;
      said = '';
      if (spares() < 1) ms = Math.ceil((1 - spare) * SPARE_MS);
    } catch (e) {
      if (signal.aborted) break;
      if (hanging.signal.aborted && !hurried) {
        gaveUp = true;
        continue;
      }
      ms = Math.min(1000 * 2 ** failures++, LONGEST_MS);
      const why = reasonOf(e);
      if (why !== said) log(`no commands from the site: ${why}`);
      said = why;
    }
    if (ms > 0) await pause(ms).catch(() => undefined); // it ends early when `signal` does
  }
  await carrying;
}

/** What the site answers to this; `Status` where it is no 200. */
export async function post(url: URL, token: string, report: object, signal: AbortSignal, more: Record<string, string> = {}): Promise<unknown> {
  const res = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', ...more }, body: JSON.stringify(report), redirect: 'error', signal });
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of res.body ?? []) {
    if ((size += chunk.length) > MAX_ANSWER) throw new Error('its answer is too long');
    chunks.push(chunk);
  }
  if (res.status !== 200) throw new Status(res.status);
  return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;
}

/** The site answers, and with nothing that was asked for. */
export class Status extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`it answers ${status}`);
    this.status = status;
  }
}

const isDelivery = (v: unknown): v is Delivery => isObj(v) && typeof v.command === 'string' && Object.keys(v).every(k => ['command', 'assertion', 'brief'].includes(k));

/** An error in words; of a failed fetch, whose own say nothing, those of its cause. */
export function reasonOf(e: unknown): string {
  const { message, cause } = e as { message: string; cause?: { code?: string; message?: string } };
  return cause ? cause.code ?? cause.message ?? message : message;
}
