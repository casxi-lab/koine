// The topic `sessions` of the live channel as the server gives it (koine/0.4/A03/T00), over the ledger of
// tests/fixtures/board/sample.ts: each way a session can stand and each reason to wait at least once. Invented.

import { readFileSync } from 'node:fs';
import type { AccountReading, Asked, SessionReading, SessionsTopic } from '../../../src/board/sessions.ts';

const LINK = 'session_01';
let n = 0;
/** A session of 账号 1 in the background, at work since 11:00; `more` says what is otherwise. */
export function session(name: string, more: Partial<SessionReading> = {}): SessionReading {
  n++;
  return {
    id: n.toString(16).padStart(8, '0'), account: '账号 1', name, kind: 'background', status: 'busy', state: 'working', waitingFor: null,
    since: '2026-12-24T11:00:00Z', link: `${LINK}${'x'.repeat(10)}${n}`, ...more,
  };
}
const blocked = { status: 'busy', state: 'blocked' } as const;
const idle = { kind: 'interactive', status: 'idle', state: null } as const;
const prompt = (waitingFor: SessionReading['waitingFor'], since: string) => ({ status: 'waiting', state: 'blocked', waitingFor, since }) as const;

export const accounts: AccountReading[] = [
  { name: '账号 1', read: 'ok', week: 43, resets: '2026-12-28T12:00Z', usageAt: '2026-12-24T11:58:00Z', usageWhy: null },
  { name: '账号 2', read: 'ok', week: 86.5, resets: '2026-12-26T03:00Z', usageAt: '2026-12-24T11:58:00Z', usageWhy: null },
  { name: '账号 3', read: 'failed', week: 97, resets: null, usageAt: '2026-12-24T11:58:00Z', usageWhy: null },
  { name: '账号 4', read: 'ok', week: null, resets: null, usageAt: null, usageWhy: 'expired' }, // no reading of its usage
];

/** Two questions asked at once: one with a choice of one, one with a choice of several. */
export const asks: Asked[] = [
  {
    question: '实证要开一个测试会话，用哪个账号？\n测试完就停掉它。', multi: false,
    options: [{ label: '账号 4（推荐）', description: '这一周用得最少。' }, { label: '先不开', description: '这一条留到下一批。' }],
  },
  { question: '哪些事要通知你？', multi: true, options: [{ label: '等你批准', description: '' }, { label: '检查失败', description: '只在合并队列里的。' }] },
];

export const topic: Extract<SessionsTopic, { state: 'ok' }> = {
  state: 'ok',
  accounts,
  sessions: [
    session('Koine 0.4', idle),
    session('Koine 0.4 A01/T01'), // at work in the second round of review
    session('Koine 0.4 A01/T02', { ...blocked, account: '账号 2' }), // its task waits for the checks
    session('Koine 0.4 A00/T02', { ...blocked, account: '账号 2' }), // stands still, and the ledger has no reason
    session('Koine 0.4 A00/T00', idle), // its task is closed
    session('Koine 0.4 A09/T09', idle), // no such task
    session('Krepi 0.1 F00/T04 证明', { account: '账号 2', since: '2026-12-24T09:00:00Z' }), // at work, and its merge waits for the owner
    session('Krepi 0.1 F00/T03', { ...blocked, since: '2026-12-24T08:00:00Z' }), // its task is stopped
    session('Kalyx 0.2 F03/T01', prompt('permission', '2026-12-24T11:49:00Z')),
    session('Kosmo 0.1 F00/T00', idle), // a project that is not switched: the bundle has its task in progress
    session('Kosmo 0.1 实例化', idle),
    session('repository-90', { ...prompt('input', '2026-12-24T10:00:00Z'), account: '账号 4', link: null }),
    session('整理笔记', { status: 'none', state: null, since: null, account: '账号 4' }),
  ],
  questions: [],
  heavy: {
    slots: 3, short: 1, pressure: 2, swapMiB: 4949,
    held: [{ slot: '1', project: 'kosmo', since: '2026-12-24T11:45:00Z' }, { slot: 's1', project: null, since: '2026-12-24T11:59:00Z' }],
    queue: [
      { project: 'krepi', need: 1, short: true, since: '2026-12-24T11:50:00Z' }, { project: 'krepi', need: 2, short: false, since: '2026-12-24T11:52:00Z' },
      { project: 'koine', need: 1, short: true, since: '2026-12-24T11:59:00Z' },
    ],
  },
};

const TIME = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?Z$/;
/**
 * The topic that a whole report of the collector makes, as the server publishes it: report-v1.json was printed by the
 * collector of koine@87c902ee8, before it knew short names, hours and Antigravity, report-v2.json by the one that does, both
 * of the same invented Mac. `now` (milliseconds): when it is to have been sent, all its times moved as far.
 */
export function published(version: 1 | 2, now?: number): Extract<SessionsTopic, { state: 'ok' }> {
  const text = readFileSync(new URL(`./report-v${version}.json`, import.meta.url), 'utf8');
  const by = now === undefined ? 0 : now - Date.parse((JSON.parse(text) as { at: string }).at);
  const { v, at, ...parts } = JSON.parse(text, (_, x: unknown) =>
    (typeof x === 'string' && TIME.test(x) ? `${new Date(Date.parse(x) + by).toISOString().slice(0, x.length - 1)}Z` : x));
  return { state: 'ok', ...parts };
}

/** A text as the page has it: no line ends within `账号 1 · alpha`. */
export const tied = (text: string): string =>
  text.replace(/(?<=\d) · (?=[a-z])/g, '\u00a0·\u00a0').replace(/(?<=账号|Antigravity) (?=\d\u00a0)/g, '\u00a0').replace(/(?<=·\u00a0[a-z]+)-/g, '-\u2060');
