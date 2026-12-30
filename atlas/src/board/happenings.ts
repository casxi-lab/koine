// What the timeline shows of the live channel (koine/0.4/A01/T02 D2): the events of the ledger, the pull requests that ended
// in the last day and the checks of the open ones and of each main, as far as the bundle does not have them. Pure functions;
// the time is given. The words are those of the overview (./board.ts, ./github.ts), and what no source gives is left out.

import type { ChangeEvent, EntityId, ProjectId, Time } from '../../shared/model.ts';
import type { Command } from '../../shared/command/command.ts';
import { actionText } from '../../shared/ledger/advance.ts';
import { keyText } from '../../shared/ledger/next.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import type { Atlas } from '../data/atlas.ts';
import { dayOf } from '../lib/format.ts';
import { CLAIM } from './alerts.ts';
import { phaseText, spaced, until, waitText, waitWord } from './board.ts';
import { stepAsked } from './command.ts';
import { ciOf, githubOf, projectOfPull, repoKey, repoName, type GithubTopic, type TopicEnded } from './github.ts';
import { eventsOf, type BoardLive } from './steps.ts';

/** What the bundle has no event for: these come from the live channel alone. */
export type HappeningKind = 'batch-open' | 'batch-phase' | 'task-halt' | 'task-wait' | 'claim-reject' | 'owner-command' | 'ci' | 'pr-ended';

export interface HappeningMark {
  /** Its event of the ledger. */
  seq?: number;
  /** Where GitHub has it, and the name of that: `koine#1842`, `krepi 的 main`. */
  link?: { label: string; href: string };
  /** The phases of the batch the row stands for, the last first. */
  steps?: { seq: number; t: Time; text: string }[];
}
/** An event of the timeline that is of no commit. */
export interface Happening extends Omit<ChangeEvent, 'kind'> { kind: ChangeEvent['kind'] | HappeningKind; live: HappeningMark }

export interface Happenings {
  /** By time, the oldest first. */
  events: Happening[];
  /** How many more ended in the last day than the topic names, as far as the bundle may not have them. */
  moreEnded: number;
  /** What cannot be read, each a few words. */
  unseen: string[];
}

const DAY = 86_400_000;

/** `bundle`: the events of the bundle's timeline; `now`: milliseconds. */
export function happenings(atlas: Atlas, bundle: readonly ChangeEvent[], live: BoardLive, now: number): Happenings {
  const { topic, missing } = githubOf(live);
  // A server without the channel, and a page that has no answer yet, have nothing to say of it.
  if (live.phase === 'off' || live.phase === 'connecting') return { events: [], moreEnded: 0, unseen: [] };
  const fresh = (t: Time) => Date.parse(t) > now - DAY;
  const ended = (topic?.ended ?? []).filter(p => fresh(p.at));
  // Those left out ended before every one that is named. Once one of these is a day old, they are too; once the bundle has
  // the merge of one, it has the merges before that, but never those that were closed without one.
  const more = (ended.length === topic?.ended?.length && (ended.some(p => mergeOf(atlas, p)) ? topic.moreClosed : topic.moreEnded)) || 0;
  return {
    events: [...ofLedger(bundle, live), ...(topic ? ofGithub(atlas, topic, ended) : [])].sort((a, b) => Date.parse(a.t) - Date.parse(b.t)),
    moreEnded: more,
    unseen: [
      ...(!live.projection ? ['还没有读到台账'] : !live.recent && live.projection.seq > 0 ? ['还没有读到最近的事件'] : []),
      ...(missing ? [missing] : topic && timeless(topic) ? ['PR 与 CI 的时刻还没有接上'] : []),
    ],
  };
}

/** Whether the topic is that of an older server, which says neither when checks changed nor what ended. */
const timeless = ({ ended, pulls, mains }: GithubTopic): boolean => {
  const checked = [...pulls, ...mains].filter(x => x.checks.total > 0);
  return !ended && checked.length > 0 && checked.every(x => !x.at);
};

// --- the ledger ---------------------------------------------------------------------------------

/** `about`: the entity it is of, where that is not the event's subject. */
type Said = Pick<Happening, 'kind' | 'from' | 'to' | 'marks'> & { text: string; about?: EntityId };

/** The subjects the bundle's timeline has already, by what happened to each. */
const known = new WeakMap<object, Set<string>>();
const what = (e: Pick<Happening, 'kind' | 'marks'>): string => e.marks?.[0] ?? e.kind;
function knownOf(bundle: readonly ChangeEvent[]): Set<string> {
  let of = known.get(bundle);
  if (!of) {
    known.set(bundle, (of = new Set()));
    for (const e of bundle) {
      const id = e.subject ?? e.entity;
      for (const mark of e.marks ?? []) of.add(`${id} ${mark}`);
      if (e.kind === 'od-added' || e.kind === 'od-removed' || e.kind === 'finding-added') of.add(`${id} ${e.kind}`);
    }
  }
  return of;
}

function ofLedger(bundle: readonly ChangeEvent[], { recent }: BoardLive): Happening[] {
  const has = knownOf(bundle);
  // What an event corrects no longer holds: the later one says it anew.
  const corrected = new Set(eventsOf(recent).map(e => e.corrects));
  const batches = new Map<string, Happening>();
  const commands = new Map(eventsOf(recent).flatMap(e => (e.type === 'owner.command' && e.payload.command ? [[e.subject, e.payload.command as Command]] : [])));
  const out: Happening[] = [];
  for (const e of eventsOf(recent)) {
    const said = e.type === 'owner.command' ? ofOwner(e, commands) : saidOf(e);
    if (!said || corrected.has(e.seq) || typeof e.at !== 'string' || has.has(`${e.subject} ${what(said)}`)) continue;
    const { text: says, about = e.subject, ...rest } = said;
    const text = e.corrects ? `（更正）${says}` : says;
    const step = { seq: e.seq, t: e.at, text };
    const batch = e.type === 'batch.phase' ? `${e.subject} ${e.payload.batch}` : '';
    const row = batches.get(batch);
    // The phases of a batch are one row, at the last of them. Its id stays, so that it stays open while it goes on.
    if (row) Object.assign(row, { ...timed(e.at), title: titled(about, text), live: { seq: e.seq, steps: [step, ...row.live.steps!] } });
    else out.push({ ...rest, ...timed(e.at), id: `ledger:${batch || e.seq}`, commit: '', project: e.project, entity: about, title: titled(about, text), live: { seq: e.seq, ...(batch ? { steps: [step] } : {}) } });
    if (batch && !row) batches.set(batch, out.at(-1)!);
  }
  return out;
}

const timed = (t: Time) => ({ t, day: dayOf(t) });
/** The bundle's form: the timeline shows the id as a chip and the rest as the text (`eventDetail`). */
const titled = (id: EntityId, text: string): string => `${id}：${text}`;
const str = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);
/** `：…`, where there is something to say. */
const more = (v: unknown): string => (str(v) ? `：${v as string}` : '');
const EDGE: Readonly<Record<string, string>> = { out: '（已派出）', back: '（已交回）' };

/**
 * What an `owner.command` says, of the task or the stage the command is about: an advance or a dispatch he signed, that he took one back, or
 * that one is void, which nobody signed. A command from before the last events is known by its number alone. Of the board's part,
 * which has neither the command nor that it is void, nothing is said.
 */
function ofOwner({ subject, payload: p }: LedgerEvent, commands: ReadonlyMap<string, Command>): Said | undefined {
  if (!p.command && !p.void) return undefined;
  const own = p.command as Command | undefined, of = own?.kind === 'withdraw' ? own.target.command! : subject, c = commands.get(of);
  const about = c?.target.task ?? c?.target.stage?.replace('/', '@') ?? of;
  const asked = c && stepAsked(c), which = asked ? actionText({ action: asked.action, step: { kind: 'none', batch: asked.batch } }) : '一条推进';
  const text = own === undefined ? `签它的通行密钥吊销了，这条推进自动作废：${which}` : own.kind === 'withdraw' ? `负责人撤销了命令：${which}` : `负责人签了命令：${which}`;
  return { kind: 'owner-command', text, about };
}

/** What an event says; undefined for those the timeline does not show. */
function saidOf({ type, payload: p }: LedgerEvent): Said | undefined {
  switch (type) {
    case 'batch.open': {
      const criteria = Array.isArray(p.criteria) ? (p.criteria as string[]) : [];
      return { kind: 'batch-open', text: `开第 ${p.batch} 批${criteria.length > 0 ? more(keyText(criteria)) : ''}` };
    }
    case 'batch.phase':
      return { kind: 'batch-phase', text: `第 ${p.batch} 批${more(phaseText({ phase: str(p.phase) ?? null, round: typeof p.round === 'number' ? p.round : null }))}${EDGE[String(p.edge)] ?? ''}` };
    case 'task.stop': return { kind: 'task-halt', text: `停下了${until(str(p.until))}` };
    case 'task.resume': return { kind: 'task-halt', text: `停下后恢复${more(p.basis)}` };
    case 'task.pause': return { kind: 'task-halt', text: `已暂停${more(p.decision)}` };
    case 'task.unpause': return { kind: 'task-halt', text: `暂停后恢复${more(p.decision)}` };
    case 'wait.set': return { kind: 'task-wait', text: waitText(str(p.reason), str(p.on), str(p.until)) };
    case 'wait.clear': return { kind: 'task-wait', text: `不再等${spaced(waitWord(str(p.reason)))}` };
    case 'claim.reject': return { kind: 'claim-reject', text: `${CLAIM[String(p.claim)] ?? String(p.claim)}被驳回${more(p.reason)}` };
    case 'claim.confirm':
      if (p.claim === 'start') return { kind: 'task-status', text: '开工', from: 'PLANNED / NOT RUN', to: 'IN PROGRESS / NOT RUN', marks: ['task-started'] };
      if (p.claim === 'close') {
        const result = str((p.values as Record<string, unknown> | undefined)?.result) ?? 'NOT RUN';
        return { kind: 'task-status', text: '关闭', from: 'IN PROGRESS / NOT RUN', to: `COMPLETE / ${result}`, marks: ['task-closed'] };
      }
      return undefined;
    case 'decision.open': return { kind: 'od-added', text: str(p.question) ?? '提了问题', to: 'open' };
    case 'decision.answer': return { kind: 'od-removed', text: `已回答${more(p.answer)}`, from: 'open', to: 'decided' };
    case 'finding.open': return { kind: 'finding-added', text: `（${str(p.severity) ?? '未分级'}）${str(p.text) ?? ''}`, to: 'open' };
    default: return undefined;
  }
}

// --- GitHub -------------------------------------------------------------------------------------

/** When the bundle has it that a pull request was merged. */
const mergeOf = (atlas: Atlas, p: { repo: string; number: number }): Time | undefined => atlas.getAs(`${repoKey(atlas, p.repo)}#${p.number}`, 'pr')?.mergedAt;

function ofGithub(atlas: Atlas, topic: GithubTopic, ended: readonly TopicEnded[]): Happening[] {
  const readable = new Map(topic.repos.map(r => [r.repo, r.checks]));
  const event = (kind: HappeningKind, entity: EntityId, t: Time, project: ProjectId | undefined, text: string, label: string, href: string): Happening => ({
    id: `${kind}:${entity}`, kind, ...timed(t), commit: '', project, entity, title: titled(entity, text), live: { link: { label, href } },
  });
  const pull = (p: { repo: string; number: number }) => ({
    id: `${repoKey(atlas, p.repo)}#${p.number}`, label: `${repoName(p.repo)}#${p.number}`, href: `https://github.com/${p.repo}/pull/${p.number}`,
  });
  return [
    ...topic.pulls.flatMap(p => {
      const { id, label, href } = pull(p);
      return p.at ? [event('ci', id, p.at, projectOfPull(atlas, p.repo, p.branch), ciOf(p.checks, readable.get(p.repo) ?? false, p.runs).text, label, href)] : [];
    }),
    ...topic.mains.flatMap(m => (m.at ? [event(
      'ci', `main:${repoKey(atlas, m.repo)}`, m.at, projectOfPull(atlas, m.repo, null), ciOf(m.checks, readable.get(m.repo) ?? false).text,
      `${repoName(m.repo)} 的 main`, `https://github.com/${m.repo}/commit/${m.head}`,
    )] : [])),
    ...ended.flatMap(p => {
      const { id, label, href } = pull(p);
      const own = atlas.getAs(id, 'pr'), project = projectOfPull(atlas, p.repo, null);
      // The bundle's timeline has it once it knows when it was merged; one that was only closed it never has.
      if (mergeOf(atlas, p)) return [];
      // Of koine's no branch says here which project's it was.
      return [event('pr-ended', id, p.at, own?.project ?? (project === 'koine' ? undefined : project), p.state === 'merged' ? '已合并' : '已关闭，没有合并', label, href)];
    }),
  ];
}
