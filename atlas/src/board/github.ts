// The topic `github` of the live channel (deploy/README.md, Topics): the open pull requests of our own and the
// heads of main with the checks of their commits; their words on the page, and the task a pull request belongs to.
// What cannot be read is said to be so and never reads as passed.

import type { EntityId, ProjectId } from '../../shared/model.ts';
import { ACTIVE_PROJECTS } from '../../shared/config.ts';
import { normRepo, scanRefs } from '../../shared/ids.ts';
import type { TaskState } from '../../shared/ledger/projection.ts';
import { readSessionName } from '../../shared/session-names.ts';
import type { Atlas } from '../data/atlas.ts';
import type { SessionsTopic } from './sessions.ts';
import type { BoardLive } from './steps.ts';

/** The checks of one commit; `failed`: the names of the first ones of `failures`. */
export interface Checks { total: number; running: number; failed: string[]; failures: number; cancelled: number }
export type RunState = 'running' | 'passed' | 'failed' | 'cancelled' | 'skipped';
/** `at`: when the last of its checks ended or began; an older server gives none. `runs`: its checks one by one, those that failed first; `more`: how many are left out. `review`: the last of a member's that takes a side; `mixed`: an approval after a request for changes that stands. */
export interface TopicPull {
  repo: string; number: number; state: 'open' | 'draft'; branch: string | null; checks: Checks; at?: string;
  /** The first 9 characters of its commit; an older server does not give it. */
  head?: string;
  /** How many lines it adds and removes, in how many files; absent until GitHub has said it of this commit. */
  lines?: [added: number, removed: number, files: number];
  runs?: [name: string, state: RunState][]; more?: number; review?: 'approved' | 'changes_requested' | 'mixed';
}
/** One of our own that was merged or closed, and when. */
export interface TopicEnded { repo: string; number: number; state: 'merged' | 'closed'; at: string }
/** A pull request from a fork: its number, and how many checks of each kind. No word of it comes, for a stranger wrote them. */
export interface TopicFork { repo: string; number: number; state: 'open' | 'draft'; checks: { total: number; running: number; failed: number; cancelled: number } }
export interface GithubTopic {
  state: 'ok' | 'empty' | 'unusable';
  repos: { repo: string; checks: boolean }[];
  pulls: TopicPull[];
  forks?: TopicFork[];
  /** How many more of them there are. */
  moreForks?: number;
  /** Those that ended in the day before the last change of the topic, the last first; how many more, and how many of these were not merged. */
  ended?: TopicEnded[];
  moreEnded?: number;
  moreClosed?: number;
  mains: { repo: string; head: string; checks: Checks; at?: string }[];
}

/** An open pull request as the page shows it. */
export interface PullLine {
  /** `koine#1842`. */
  label: string;
  href: string;
  draft: boolean;
  ci: Ci;
  /** The counts `ci` is made of; absent where GitHub does not give this repository's checks. */
  checks?: Checks;
  head?: string;
  lines?: TopicPull['lines'];
}
export interface Ci { state: 'passed' | 'failed' | 'running' | 'unknown'; text: string }

/**
 * The topic's value, and why there is nothing in it. A server without the run table sends no topic; a page that has not
 * reached the server yet does not know whether there is one.
 */
export function githubOf({ phase, heard, topics }: Pick<BoardLive, 'phase' | 'heard' | 'topics'>): { topic?: GithubTopic; missing?: string } {
  const t = topics.github as GithubTopic | undefined;
  if (t?.state === 'ok') return { topic: t };
  const unheard = heard === null && (phase === 'retrying' || phase === 'expired');
  return { missing: unheard || t?.state === 'unusable' ? 'PR 与 CI 现在读不到' : 'PR 与 CI 还没有接上' };
}

/** `casxi-lab/koine` → `koine`: how the page and the ledger write a repository. */
export const repoName = (repo: string): string => repo.slice(repo.indexOf('/') + 1);

/** The bundle's key of a repository (koine's is `casxi-build`). */
export function repoKey(atlas: Atlas, repo: string): string {
  const full = repo.toLowerCase();
  return atlas.core.repos.find(r => `${r.owner}/${r.name}`.toLowerCase() === full)?.key ?? normRepo(repoName(repo));
}

/** `vitest 等 2 项` */
export const failedText = (c: Checks): string => `${c.failed[0] ?? '检查'}${c.failures > 1 ? ` 等 ${c.failures} 项` : ''}`;

/** The names GitHub's code scanning gives its checks. It alone runs on a pull request that conflicts with its base. */
const SCAN = /^(?:CodeQL|Analyze \(.+\))$/;

/** The words for a commit's checks; `readable`: whether GitHub gives this repository's checks at all; `runs`: one by one, where they are had. */
export function ciOf(c: Checks, readable: boolean, runs: TopicPull['runs'] = []): Ci {
  if (!readable) return { state: 'unknown', text: 'CI 读不到' };
  if (c.failures > 0) return { state: 'failed', text: `CI 没过：${failedText(c)}` };
  if (c.total === 0) return { state: 'unknown', text: '检查还没开始' };
  if (c.running > 0) return { state: 'running', text: `CI 在跑 ${c.total - c.running}/${c.total}` };
  if (c.cancelled > 0) return { state: 'unknown', text: `CI 没跑完：取消了 ${c.cancelled} 项` };
  if (runs.length > 0 && runs.every(([name]) => SCAN.test(name))) return { state: 'unknown', text: '只跑了代码扫描，别的检查没有跑' };
  return { state: 'passed', text: 'CI 通过' };
}

/** So many squares stand for the checks at most. */
export const SQUARES = 12;
/** The kinds of checks as the squares have them, in their order. */
const KINDS = ['passed', 'running', 'cancelled', 'failed'] as const;
export type Square = (typeof KINDS)[number];

/** How many checks passed; one that was skipped counts as passed, as GitHub counts it. */
export const passedOf = (c: Checks): number => c.total - c.running - c.failures - c.cancelled;

/**
 * The checks of a commit as small squares, one each; of more than SQUARES the kinds by their share, and each kind there is has
 * one at the least, so that a single check that failed among many is seen.
 */
export function squaresOf(c: Checks): Square[] {
  const of = { passed: passedOf(c), running: c.running, cancelled: c.cancelled, failed: c.failures };
  const kinds = KINDS.filter(k => of[k] > 0);
  const share = (k: Square) => (of[k] * Math.min(1, SQUARES / c.total));
  const count = new Map(kinds.map(k => [k, Math.max(1, Math.floor(share(k)))]));
  const sum = () => [...count.values()].reduce((a, b) => a + b, 0);
  const furthest = (sign: 1 | -1) => kinds.filter(k => sign === 1 || count.get(k)! > 1).reduce((a, b) => (sign * (share(b) - count.get(b)!) > sign * (share(a) - count.get(a)!) ? b : a));
  for (const all = Math.min(SQUARES, c.total); sum() !== all;) {
    const sign = sum() < all ? 1 : -1, k = furthest(sign);
    count.set(k, count.get(k)! + sign);
  }
  return kinds.flatMap(k => Array<Square>(count.get(k)!).fill(k));
}

/** The checks in words, for who does not see the squares: `20 项检查：18 项通过，1 项在跑，1 项没过：vitest`. */
export function checksText(c: Checks): string {
  const parts = [[passedOf(c), '通过'], [c.running, '在跑'], [c.cancelled, '取消了'], [c.failures, `没过${c.failed.length > 0 ? `：${c.failed.join('、')}${c.failures > c.failed.length ? ' 等' : ''}` : ''}`]] as const;
  return `${c.total} 项检查：${parts.filter(([n]) => n > 0).map(([n, word]) => `${n} 项${word}`).join('，')}`;
}

/** `+120 −8，6 个文件` */
export const linesText = ([added, removed, files]: NonNullable<TopicPull['lines']>): string => `+${added} −${removed}，${files} 个文件`;

/** A branch of koine by its fixed form, `<project>[-/]<stage>-<milestone>-<task>`, with anything before a `/` and after it: `docs/krepi-0.1-f03-t04-batch3`. */
const TASK_BRANCH = /(?:^|\/)([a-z]+)[-/](\d+\.\d+)-([a-z]\d{2})-(t\d{2})(?![0-9a-z])/i;
const STAGE_BRANCH = /(?:^|\/)([a-z]+)[-/]\d+\.\d+(?![0-9])/i;

/** The project a pull request is of: the one its repository is of, and in koine the one its branch names, else koine's own. */
export function projectOfPull(atlas: Atlas, repo: string, branch: string | null): ProjectId {
  const key = repoKey(atlas, repo);
  const stated = key === normRepo('koine') ? STAGE_BRANCH.exec(branch ?? '')?.[1].toLowerCase() : key;
  return stated && ACTIVE_PROJECTS.includes(stated) ? stated : 'koine';
}

/** The key of a pull request here: its repository as the bundle has it, and its number: `casxi-build#1842`, `krepi#189`. */
export const pullKey = (atlas: Atlas, p: { repo: string; number: number }): string => `${repoKey(atlas, p.repo)}#${p.number}`;

/**
 * The tasks whose sessions opened a pull request, by its key: a session's title says its task, the one that writes a task's
 * proofs included, and the Mac tells which pull requests it opened (deploy/README.md, Collector). The session that leads a
 * project has no task. Nothing is there where the Mac is not heard of, or its collector does not know or tell it: that a
 * pull request is missing here does not say that no session opened it.
 */
export function openedBy({ topics }: Pick<BoardLive, 'topics'>): Map<string, EntityId[]> {
  const topic = topics.sessions as SessionsTopic | undefined;
  const out = new Map<string, EntityId[]>();
  if (!topic || topic.state === 'unknown') return out;
  for (const s of topic.sessions) {
    const task = s.pulls?.length ? readSessionName(s.name, ACTIVE_PROJECTS)?.task : undefined;
    if (task === undefined) continue;
    for (const [repo, number] of s.pulls!.map(p => p.split('#'))) {
      const key = `${normRepo(repo)}#${number}`;
      if (!out.get(key)?.includes(task)) push(out, key, task);
    }
  }
  return out;
}

export interface MatchedPulls {
  /** By task, for the tasks of `shown`. */
  tasks: Map<EntityId, PullLine[]>;
  /** The others, by project. */
  rest: Map<ProjectId, PullLine[]>;
  /** Of these the ones that belong to no task the ledger holds, whether it is shown or not. */
  loose: Map<ProjectId, PullLine[]>;
}

/**
 * The open pull requests by the task they belong to, which three places say: the `on` of a task's wait (`koine#1842`), a
 * branch of koine named by the form above, and a session of the task that opened it (`opened`, as of openedBy), each for a
 * task the ledger holds. Where they say different ones it is with each. Nothing is read from titles of pull requests.
 * `shown`: the tasks that have a row.
 */
export function matchPulls(atlas: Atlas, topic: GithubTopic | undefined, tasks: Readonly<Record<EntityId, TaskState>>, shown: ReadonlySet<EntityId>, opened: ReadonlyMap<string, EntityId[]>): MatchedPulls {
  const out: MatchedPulls = { tasks: new Map(), rest: new Map(), loose: new Map() };
  if (!topic) return out;
  const awaited = new Map<string, EntityId[]>();
  for (const id of Object.keys(tasks)) for (const pr of pullsOn(tasks[id])) push(awaited, pr, id);
  const readable = new Map(topic.repos.map(r => [r.repo, r.checks]));
  for (const p of topic.pulls) {
    const key = pullKey(atlas, p);
    const line: PullLine = {
      label: `${repoName(p.repo)}#${p.number}`, href: `https://github.com/${p.repo}/pull/${p.number}`,
      draft: p.state === 'draft', ci: ciOf(p.checks, readable.get(p.repo) ?? false, p.runs), ...(readable.get(p.repo) ? { checks: p.checks } : {}),
      ...(p.head ? { head: p.head } : {}), ...(p.lines ? { lines: p.lines } : {}),
    };
    const named = repoKey(atlas, p.repo) === normRepo('koine') ? TASK_BRANCH.exec(p.branch ?? '') : null;
    const byBranch = named ? [`${named[1].toLowerCase()}/${named[2]}/${named[3].toUpperCase()}/${named[4].toUpperCase()}`] : [];
    const all = new Set([...(awaited.get(key) ?? []), ...byBranch, ...(opened.get(key) ?? [])].filter(id => Object.hasOwn(tasks, id)));
    const of = [...all].filter(id => shown.has(id));
    for (const task of of) push(out.tasks, task, line);
    const project = projectOfPull(atlas, p.repo, p.branch);
    if (of.length === 0) push(out.rest, project, line);
    if (all.size === 0) push(out.loose, project, line);
  }
  return out;
}

/** The pull requests a task's wait names, by the bundle's keys: `casxi-build#1842`. */
export const pullsOn = (x: TaskState | undefined): string[] =>
  (x?.wait?.on?.includes('#') ? scanRefs(x.wait.on).filter(r => r.kind === 'pr').map(r => r.id) : []);

function push<K, V>(m: Map<K, V[]>, k: K, v: V): void {
  const a = m.get(k);
  if (a) a.push(v);
  else m.set(k, [v]);
}
