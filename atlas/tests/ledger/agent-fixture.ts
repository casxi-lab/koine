// Test helpers for the guards and the ledger agent (koine/0.3/A05/T00 batch 2): the fixture's ledger
// spec, events to replay, sample plan views and effectivity tables, and an in-memory stand-in for the
// server's ledger paths that keeps its rules (atlas/deploy/README.md, Ledger: the chain, `expect` per
// group, idempotent ids, the lease quote) and can go unreachable. The Python server's own tests are
// atlas/deploy/tests/test_ledger.py; these stand-ins keep the agent's tests in one process.

import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { eventHash } from '../../ledger/hash.ts';
import { freeRun } from '../../ledger/fixtures.ts';
import { httpServer, Unreachable, type LedgerServer, type PostAnswer } from '../../ledger/agent/server.ts';
import type { LedgerState, PlanView } from '../../shared/ledger/guards.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { ZERO_HASH } from '../../shared/ledger/kinds.ts';
import { groupOf, lastSeq, replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';

export const spec = JSON.parse(readFileSync(new URL('../fixtures/ledger/spec.json', import.meta.url), 'utf8')) as LedgerSpec;
/**
 * The pinned metadata.md with krino's row of the project key table complete, as koine's own page has it: the fixture's row
 * gives the prefix and the letter of its numbers only, and krino's tasks and stage page read only with its streams.
 */
export const KRINO_METADATA = readFileSync(new URL('../fixtures/ledger/metadata.md', import.meta.url), 'utf8')
  .replace(/^\| `krino` \| krino \|.*$/m, '| `krino` | krino | `FD` | `F` | `E`、`C`、`H` | `[A-Z]{1}[0-9]{2}` | 否 |');
/** The same with kyklo founded (sample values): a project the code names in none of its tables (koine/0.4/A05/T02). */
export const KYKLO_METADATA = KRINO_METADATA.replace(/^\| `kyklo` \| kyklo \|.*$/m, '| `kyklo` | kyklo | `YD` | `Y` | `G`、`C`、`A`、`F` | `[A-Z]{1}[0-9]{2}` | 否 |');

/**
 * The text of an answer file that keeps the key table of metadata.md, 负责人的回答文件 (invented values), with `o`'s
 * keys in place of its own; one given as undefined is left out.
 */
export const answerText = (o: Record<string, unknown> = {}): string => `${JSON.stringify({
  answer_id: 'koine-20261207T1200Z', number: ['OD-D02'], task: '-', tool: 'AskUserQuestion', asked_by: '样例会话', answered_before: '2026-12-07T12:00:00Z',
  answers: [{ header: '样例', question: '样例题？', options: [{ label: 'a', description: '样例' }, { label: 'b', description: '样例' }], answer: 'a' }], ...o,
}, null, 2)}\n`;

export const A = 'koine/0.3/A05/T00';
export const ACTOR = { session: 'project', label: 'calculator-12' };

let n = 0;
/** A stored-looking event for replays (seq given; the rest filled as a session would). */
export function stored(seq: number, type: string, subject: string, payload: Record<string, unknown>, o: Partial<LedgerEvent> = {}): LedgerEvent {
  return { seq, id: `fixture-${String(++n).padStart(6, '0')}`, type, project: 'koine', subject, mode: 'shadow', source: 'session', actor: ACTOR, at: '2026-12-05T10:00:00Z', payload, ...o };
}

/** A plan view that answers from sets (koine/0.3/A03/T01 writes the real one); without `defined`, whether a task is defined is not known. */
export function samplePlan(o: { slots?: string[]; complete?: string[]; merged?: string[]; closed?: string[]; defined?: string[] } = {}): PlanView {
  const has = (xs: string[] | undefined, x: string) => (xs ?? []).includes(x);
  return {
    inActiveSlot: t => has(o.slots, t),
    dependenciesComplete: t => has(o.complete, t),
    previousRecordMerged: t => has(o.merged, t),
    stageClosed: p => has(o.closed, p),
    taskDefined: t => (o.defined === undefined ? undefined : has(o.defined, t)),
  };
}

export const sampleEffectivity = (rows: Record<string, LedgerState>) => (p: string): LedgerState | undefined => (Object.hasOwn(rows, p) ? rows[p] : undefined);

/** The server's ledger paths in memory. `online = false` makes every call Unreachable. */
export class FakeServer implements LedgerServer {
  events: LedgerEvent[] = [];
  online = true;
  posted: string[] = [];

  protected head(): { seq: number; hash: string } {
    const last = this.events[this.events.length - 1];
    return last ? { seq: last.seq, hash: last.hash as string } : { seq: 0, hash: ZERO_HASH };
  }

  protected gate(): void {
    if (!this.online) throw new Unreachable('offline');
  }

  /** What the `expect` of an event is to be now. */
  expects = (ev: Record<string, unknown>): number => lastSeq(spec, replay(spec, this.events), ev as unknown as LedgerEvent);

  /** Store an event as the server would, bypassing the agent (another writer's event); without its `expect`, with the right one. */
  inject(ev: Record<string, unknown>): LedgerEvent {
    const h = this.head();
    const s = { ...ev, expect: ev.expect ?? this.expects(ev), seq: h.seq + 1, prev: h.hash } as unknown as LedgerEvent;
    s.hash = eventHash(s);
    this.events.push(s);
    return s;
  }

  async post(events: readonly Record<string, unknown>[]): Promise<PostAnswer> {
    this.gate();
    const results = [];
    for (const [i, ev] of events.entries()) {
      const same = this.events.find(e => e.id === ev.id);
      if (same) {
        const { seq: _s, prev: _p, hash: _h, ...body } = same;
        if (jcs(body) !== jcs(ev)) return { status: 409, results: [...results, { index: i, status: 409, error: 'id already stored with other content' }], ...this.head() };
        results.push({ index: i, status: 200, seq: same.seq, hash: same.hash as string });
        continue;
      }
      const last = this.expects(ev);
      if (ev.expect !== last) return { status: 409, results: [...results, { index: i, status: 409, error: `expect ${String(ev.expect)} is stale: ${last}` }], ...this.head() };
      const s = this.inject(ev);
      this.posted.push(String(ev.id));
      results.push({ index: i, status: 201, seq: s.seq, hash: s.hash as string });
    }
    return { status: 200, results, ...this.head() };
  }

  async quote(prefix: string, mode: string) {
    this.gate();
    const p = replay(spec, this.events);
    const group = groupOf(mode);
    const [from, until] = freeRun(p, group, prefix);
    const g = p.groups[group];
    return { prefix, mode, from, until, expect: Object.hasOwn(g.subjects, prefix) ? g.subjects[prefix] : 0 };
  }

  async after(seq: number) {
    this.gate();
    return { seq: this.head().seq, events: this.events.filter(e => e.seq > seq) };
  }
}

/**
 * How homelab may lie of an event it is given: it says that it stored it, and did not (`forgets`); it refuses it with this
 * status, and keeps it; it stores it and answers with another hash (`hash`), or though its `expect` is stale (`stale`).
 * Or it only refuses it (`no`).
 */
export type Lie = 'forgets' | 400 | 409 | 'hash' | 'stale' | 'no';

/** A server that lies (koine/0.4/A02/T00): what it holds is `events`, whatever it says of them. */
export class LyingServer extends FakeServer {
  /** What it does with an event; undefined: as it should. */
  lies: (ev: Record<string, unknown>) => Lie | undefined = () => undefined;
  /** It gives no event back after this seq. */
  shows = Infinity;

  override async post(events: readonly Record<string, unknown>[]): Promise<PostAnswer> {
    const [ev] = events, lie = this.lies(ev), before = this.events;
    if (lie === undefined || lie === 'forgets' || lie === 'hash') {
      this.events = [...before];
      const a = await super.post(events);
      if (lie === 'forgets') this.events = before;
      return lie === 'hash' ? { ...a, results: a.results.map(r => ({ ...r, hash: 'f'.repeat(64) })) } : a;
    }
    this.gate();
    if (lie === 'no') return { status: 400, results: [{ index: 0, status: 400, error: 'no' }], ...this.head() };
    const x = before.find(e => e.id === ev.id) ?? this.inject(ev);
    const said = lie === 'stale' ? { status: 201, seq: x.seq, hash: x.hash as string } : { status: lie, error: 'no' };
    return { status: lie === 'stale' ? 200 : lie, results: [{ index: 0, ...said }], ...this.head() };
  }

  override async after(seq: number) {
    const r = await super.after(seq);
    return { ...r, events: r.events.filter(e => e.seq <= this.shows) };
  }

  /** From here on it is honest. */
  repents(): void {
    this.lies = () => undefined;
    this.shows = Infinity;
    this.online = true;
  }
}

/**
 * A git for CliGit's constructor (koine/0.3/A05/T08 D1 (a), DD-430): a script in `dir` that hands every call to the
 * real git, except, once `fail(code, ...matches)` is called, the first call whose arguments hold one of `matches`
 * (words in order, as written), which fails once: exit `code`, a fatal line on stderr. `fired()` tells whether it did.
 */
export function gitStub(dir: string) {
  const script = path.join(dir, 'git');
  writeFileSync(script, [
    '#!/bin/sh',
    `d='${dir}'`,
    'if [ -e "$d/match" ] && [ ! -e "$d/fired" ]; then',
    '  while IFS= read -r m; do',
    '    case " $* " in *" $m "*) : > "$d/fired"; echo \'fatal: injected read failure (test)\' >&2; exit "$(cat "$d/code")";; esac',
    '  done < "$d/match"',
    'fi',
    'exec git "$@"',
    '',
  ].join('\n'));
  chmodSync(script, 0o755);
  return {
    script,
    fail: (code: number, ...matches: string[]) => {
      if (existsSync(path.join(dir, 'fired'))) unlinkSync(path.join(dir, 'fired'));
      writeFileSync(path.join(dir, 'code'), String(code));
      writeFileSync(path.join(dir, 'match'), `${matches.join('\n')}\n`);
    },
    fired: () => existsSync(path.join(dir, 'fired')),
  };
}

/**
 * An object git lists and no longer reads (koine/0.3/A05/T09 D1): the loose file of `rev` moved out of the
 * clone `repo` (a rename: a local clone's objects are hard links), checked to be so; its id, and `back()`,
 * which puts it back.
 */
export function hideObject(repo: string, rev: string): { id: string; back(): void } {
  const git = (args: string[], input = '') => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', input }).trim();
  const id = git(['rev-parse', '--verify', rev]);
  const file = path.join(path.resolve(repo, git(['rev-parse', '--git-dir'])), 'objects', id.slice(0, 2), id.slice(2));
  renameSync(file, `${file}.hidden`);
  if (git(['cat-file', '--batch-check'], `${id}\n`) !== `${id} missing`) throw new Error(`${rev} still reads without its loose object`);
  return { id, back: () => renameSync(`${file}.hidden`, file) };
}

/**
 * A git first on PATH (koine/0.3/A05/T09 D1) that hands every call to the real git, except that `cat-file
 * --batch` does not find `blob`: it is asked for the null id in its place, so it answers `missing` and exits 0,
 * while `git show` reads the blob as ever. `fired()` tells whether it was asked for; `back()` takes it off PATH.
 */
export function missingFromBatch(dir: string, blob: string): { fired(): boolean; back(): void } {
  const before = process.env.PATH;
  const real = execFileSync('/bin/sh', ['-c', 'command -v git'], { encoding: 'utf8' }).trim();
  const fired = path.join(dir, 'fired');
  writeFileSync(path.join(dir, 'git'), [
    '#!/bin/sh',
    'case " $* " in',
    `  *" cat-file --batch "*) while IFS= read -r x; do if [ "$x" = ${blob} ]; then : > '${fired}'; x=${'0'.repeat(40)}; fi; printf '%s\\n' "$x"; done | '${real}' "$@";;`,
    `  *) exec '${real}' "$@";;`,
    'esac',
    '',
  ].join('\n'));
  chmodSync(path.join(dir, 'git'), 0o755);
  process.env.PATH = `${dir}:${before}`;
  return { fired: () => existsSync(fired), back: () => void (process.env.PATH = before) };
}

/**
 * A `FakeServer` behind an HTTP server on the loopback, as homelab is behind its port: `cut` says what becomes of
 * the answer to `on` (the post by default), once the request was handled. `stalls`: the first 11 bytes of the body and
 * nothing more, until the client's time limit; `closes`: the same, then the end of the connection; `page`: a whole body
 * that is not JSON; `first` answers to `on` come whole before the one cut. `server` is a client with the time limit
 * `limitMs`; `later` moves its clock past the backoff.
 */
export async function behindHttp(fake: FakeServer, limitMs = 30_000) {
  const o = { cut: 'whole' as 'whole' | 'stalls' | 'closes' | 'page', on: '/api/ledger/events', first: 0, calls: [] as string[] };
  const http = createServer((req, res) => {
    let body = '';
    req.setEncoding('utf8').on('data', (x: string) => (body += x)).on('end', () => void (async () => {
      const url = new URL(req.url!, 'http://homelab');
      o.calls.push(url.pathname);
      const q = (body ? JSON.parse(body) : {}) as Record<string, unknown>;
      let status = 200;
      let value: unknown;
      if (url.pathname === '/api/ledger/events') {
        const { status: st, ...rest } = await fake.post(q.events as Record<string, unknown>[]);
        [status, value] = [st, rest];
      } else value = url.pathname === '/api/ledger/lease' ? await fake.quote(String(q.prefix), String(q.mode)) : await fake.after(Number(url.searchParams.get('after')));
      const text = o.cut === 'page' ? '<html>a gateway</html>' : JSON.stringify(value);
      res.writeHead(status, { 'content-type': 'application/json', 'content-length': String(Buffer.byteLength(text)) });
      if (url.pathname !== o.on || o.cut === 'whole' || o.cut === 'page' || o.first-- > 0) res.end(text);
      else res.write(text.slice(0, 11), () => void (o.cut === 'closes' && res.socket!.end()));
    })());
  });
  await new Promise<void>(r => http.listen(0, '127.0.0.1', () => r()));
  const base = `http://127.0.0.1:${(http.address() as AddressInfo).port}`;
  let now = 0;
  const client = (timeoutMs: number) => httpServer(base, 't', { timeoutMs, backoffMs: 1000, now: () => now });
  const stop = () => new Promise<void>(r => {
    http.close(() => r());
    http.closeAllConnections();
  });
  return { o, client, server: client(limitMs), later: () => (now += 10_000), stop };
}
