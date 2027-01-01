// What `live:bench --ask <sessions>` times (koine/0.4/A02/T03, case 2; ./live-bench.ts): a question of a session's to the owner, from just before its `ask` is called until the page
// 待你决定 has it. The channel servers, the program that writes and what the launcher does of it (launcher/questions.ts) are the real ones, with the launcher's own half second
// between two rounds; what stands for Claude Code is that program's `Reporter`. All the sessions ask in the same time, one question at a time, each with pauses of its own. A task may
// have eight questions that nobody has answered, so a session goes on with another task after that, and with a channel server anew, whose start is not timed.

import { mkdirSync } from 'node:fs';
import path from 'node:path';
import type { Browser } from '@playwright/test';
import type { Link } from '../launcher/link.ts';
import { Questions } from '../launcher/questions.ts';
import type { Session } from '../launcher/roster.ts';
import { type Ask, OPEN } from '../shared/ask.ts';
import { CONTEXT, git, install, LIMIT, open, pauses, Reporter, sleep, summary, together } from './live-bench.ts';
import { peerReading } from './write/client.ts';

/** Between two rounds of the launcher's (launcher/main.ts). */
const TICK_MS = 500;
/** What may pass until the page has a question (D1). */
const LATEST = 10_000;

/** The tasks that so many sessions need to ask `count` questions each. */
export const tasksFor = (sessions: number, count: number): string[] => Array.from({ length: sessions * Math.ceil(count / OPEN) }, (_, i) => `koine/0.4/A09/T${String(i + 1).padStart(2, '0')}`);
/** The task of the session `k`, of so many, when it asks for the `n`-th time. */
export const taskOf = (tasks: readonly string[], sessions: number, k: number, n: number): string => tasks[k + sessions * Math.floor(n / OPEN)];
export const numberIn = (said: string): string | undefined => /编号 (OD-[A-Z][0-9]+)/.exec(said)?.[1];

/** A question: when it was asked, and what the session was told of it, and when. */
export interface Question { start: number; told: number; said: string }
/** Each with the time that the page first had it (null: never, or it was not written), by what the page had when. */
export const timesOf = (asked: readonly Question[], shown: Readonly<Record<string, number>>): (Question & { ms: number | null })[] => asked.map(q => {
  const number = numberIn(q.said), at = number === undefined ? undefined : shown[number];
  return { ...q, ms: at === undefined ? null : at - q.start };
});

// A string: this program has no DOM types.
const WATCH = `(() => {
  const shown = (window.liveBench = {});
  const look = () => {
    const at = Date.now();
    for (const e of document.querySelectorAll('[data-testid="asks"] [data-id]')) shown[e.dataset.id] ??= at;
  };
  look();
  new MutationObserver(look).observe(document.body, { subtree: true, childList: true });
})()`;

interface Of { dir: string; count: number; seed: number; socket: string; sessions: number }
/** All that the sessions do; `tasks`: see `tasksFor`. */
export async function askAll(tasks: readonly string[], { dir, count, seed, socket, sessions }: Of): Promise<Question[][]> {
  const lib = install(path.join(dir, 'lib')), plan = path.join(dir, 'plan'), worktrees = path.join(dir, 'w'), state = path.join(dir, 'l'), readPeer = peerReading();
  mkdirSync(state, { mode: 0o700 });
  for (const t of tasks) git('-C', plan, 'worktree', 'add', '-q', '--detach', path.join(worktrees, 'koine', t.split('/').slice(1).join('-').toLowerCase()));
  const ledger = { socket, agent: process.getuid!(), worktrees, projects: ['koine'], koine: plan }, links = new Map<string, Link>(), all: Session[] = [];
  // No answer comes here, which alone wants to know more of a session.
  const none = () => undefined, sight = { sessions: () => all, channelOf: (s: Session) => links.get(s.id), fileOf: none, recordOf: none, written: () => 0, hinders: none, isStopped: () => false, hasOldChannel: () => false, again: none, isAwaited: () => false, isPaused: () => false };
  const questions = new Questions({ state, sight, now: () => Date.now(), clock: () => performance.now() }), ticking = setInterval(() => questions.tick(), TICK_MS);
  const there = new Set<Reporter>();
  try {
    return await Promise.all(Array.from({ length: sessions }, async (_, k) => {
      const asked: Question[] = [];
      let r: Reporter | undefined;
      for (const [n, pause] of pauses(seed + k, count).entries()) {
        const task = taskOf(tasks, sessions, k, n);
        if (n % OPEN === 0) {
          r?.stop();
          const at = path.join(dir, `c${tasks.indexOf(task)}`);
          there.add((r = await new Reporter(lib, at).start(at, task, ledger, readPeer)));
          links.set(task, r.link!);
          all.push({ id: task, task, account: 1, workspace: 'bench', asked: { model: null, effort: null, ultracode: null } } as unknown as Session);
        }
        await sleep(pause);
        const q: Ask = { question: `时延读数：第 ${k + 1} 个会话的第 ${n + 1} 题`, options: [{ label: '甲', description: '样例' }, { label: '乙' }], multiple: n % 2 === 1, recommended: '甲', criteria: ['D1'] };
        const { start, told, said } = await r!.call('ask', { questions: [q] });
        asked.push({ start, told, said });
      }
      return asked;
    }));
  } finally {
    clearInterval(ticking);
    there.forEach(r => r.stop());
  }
}

/** What an open page 待你决定 has of them, and when. */
export async function asks(browser: Browser, url: string, head: number, tasks: readonly string[], of: Of) {
  const page = await (await browser.newContext(CONTEXT)).newPage();
  await open(page, new URL('/decisions', url).href, head);
  await page.evaluate(WATCH);
  const all = await askAll(tasks, of), read = async () => {
    const shown = (await page.evaluate('window.liveBench')) as Record<string, number>;
    return all.map(q => timesOf(q, shown));
  };
  for (const end = Date.now() + LIMIT; Date.now() < end && (await read()).flat().some(q => q.ms === null); ) await sleep(200);
  const events = await read(), whole = summary(events.flat()), same = together(events);
  return { sessions: of.sessions, ...whole, told: summary(events.flat().map(q => ({ ms: q.told }))), together: { count: same.length, ...summary(same) }, events, failed: whole.missing > 0 || whole.p95 > LATEST };
}
