// Moving a task on by one step (koine/0.4/A01/T01 D2): what can be done now, what stands in the way, and the full text
// for the session that will do it. Pure functions, without I/O. The step itself is next.ts's alone; here its rules are
// only taken apart, one condition for each, with the same exported functions over the same inputs, so that the page can
// say what holds and what does not. tests/ledger/advance.test.ts holds the two together: the first condition that fails
// is the step's reason, and none fails exactly where a task can be started, its next batch opened or it closed.
//
// The task page shows it, the page 命令 has the owner sign it, and the dispatcher is to use the same functions. The ledger agent does
// not import this file (ledger/agent/main.ts, and what ledger/agent/bundle.mjs bundles from it), so a change here needs
// no new installation of the agent.

import {
  BATCH_KINDS, blocks, budgetText, budgetUsed, currentBatch, inFlightOf, keyText, READING, readBudget, recordsOf, REVIEW_PHASES, reviewLimit,
  type LedgerFacts, type NextResult, type PlanRecord, type PlanStage, type PlanTask, type Reading, type Step, type StepKind,
} from './next.ts';
import { ANTIGRAVITY } from '../command/stages.ts';
import { ROLES, TIERS } from './kinds.ts';

/** What can be done: to start the task, open its next batch, close it, write its stop record, or check the stage gate. */
export type Action = 'start' | 'open-batch' | 'close' | 'write-stop' | 'gate';

const ACTION: Partial<Record<StepKind, Action>> = {
  start: 'start', 'start-reserved': 'start', 'open-batch': 'open-batch', close: 'close', 'write-stop': 'write-stop',
};
/** What can be done where this is the next step, if anything: of `complete` the gate, once no task of the stage is left. */
export const actionOf = (step: StepKind): Action | undefined => ACTION[step];
/** The steps of rule 1: the task is over, or its close waits to be judged. */
const OVER: readonly StepKind[] = ['complete', 'cancelled', 'close-pending'];

export type ConditionKey =
  | 'decisions'   // no open decision names the task
  | 'free'        // not paused, not stopped, no wait that blocks
  | 'rounds'      // the batch's review is within its limit
  | 'record'      // no batch in flight, no claim to be judged
  | 'budget'      // budget left
  | 'checks'      // not two batches in a row without a criterion
  | 'deps'        // every dependency closed
  | 'slot'        // in an active slot
  | 'effective'   // every criterion effective
  | 'read';       // what the step rests on could be read (listed only when it could not)

/** One condition of the step, and what it rests on. */
export interface Condition {
  key: ConditionKey;
  holds: boolean;
  /** The decisions, the tasks, the criteria or the paths of the records it rests on; of `free`, what the wait is on. */
  on: string[];
  /** free: `paused`, `stopped`, or the reason of a wait, which may be one that does not block. */
  reason?: string;
  until?: string | null;
  /** rounds, record: the batch in flight, else the next one (rounds) or the last recorded (record). */
  batch?: number | null;
  /** rounds: the round the batch in flight is in; null: no batch is. */
  round?: number | null;
  /** record: the claims not judged yet. */
  pending?: string[];
  /** rounds, budget: the most there may be; undefined: none is written. */
  limit?: number;
  /** budget: what the records have used; undefined: they do not say. */
  used?: number;
  /** checks: the batches in a row without a criterion. */
  misses?: number;
  /** slot: the place in the queue; among the runnable tasks, where the step gives it; N; `idle`: a reserved row that no finding names. */
  queue?: number | null;
  rank?: number | null;
  slots?: number;
  idle?: boolean;
}

export interface Advance {
  /** As nextSteps gives it: with the batch and its criteria (open-batch), the item of TS-07 (write-stop), what is missing. */
  step: Step;
  /** What can be done now; null: nothing. */
  action: Action | null;
  /** The conditions that apply to the step, in the order of the rules; none for a task that is over. */
  conditions: Condition[];
}

/** What can be done of `id` in its stage; undefined for a task the stage's plan does not have. `next`: of the same plan and facts. */
export function advanceOf(plan: PlanStage, facts: LedgerFacts, next: NextResult, id: string, reading: Reading = READING): Advance | undefined {
  const t = plan.tasks.find(x => x.id === id);
  const step = next.tasks.get(id)?.step;
  if (!t || !step) return undefined;
  return {
    step,
    action: step.kind === 'complete' && next.gate ? 'gate' : actionOf(step.kind) ?? null,
    conditions: OVER.includes(step.kind) ? [] : conditionsOf(plan, facts, next, t, step, reading),
  };
}

function conditionsOf(plan: PlanStage, facts: LedgerFacts, next: NextResult, t: PlanTask, step: Step, reading: Reading): Condition[] {
  const x = facts.task(t.id);
  const records = recordsOf(plan, t.id, facts);
  const started = x?.start === 'effective';
  const left = t.criteria.length === 0 || t.criteria.some(c => !x?.checked.includes(c));
  const flying = inFlightOf(plan, t.id, x);
  const at = currentBatch(plan, t.id, x?.batch);
  const out: Condition[] = [];

  const open = (facts.decisions ?? []).filter(d => d.open && d.tasks.includes(t.id)).map(d => d.id);
  out.push({ key: 'decisions', holds: open.length === 0, on: open });

  const halted = x?.paused ? 'paused' : x?.stopped ? 'stopped' : undefined;
  const wait = halted ? null : x?.wait;
  out.push({
    key: 'free', holds: !halted && !blocks(reading, wait?.reason), on: wait?.on ? [wait.on] : [],
    reason: halted ?? wait?.reason, until: halted === 'stopped' ? x?.stopUntil ?? null : wait?.until ?? null,
  });

  if (started && left) {
    const batch = flying ? x!.batch : (at ?? 0) + 1;
    const round = flying ? x!.round : null;
    const limit = batch === null ? undefined : reviewLimit(plan, t.id, batch, facts);
    const past = limit !== undefined && round !== null && round > limit && REVIEW_PHASES.includes(x!.phase ?? '');
    out.push({ key: 'rounds', holds: !past, on: paths(records.findLast(r => r.reviewLimits)), batch, round, limit });
  }

  // Listed also before the start when a claim waits: a start not judged yet is what holds the task then.
  const pending = [...(x?.start === 'pending' ? ['start'] : []), ...(x?.pending.length ? ['checked'] : []), ...(x?.claims ?? [])];
  if (started || pending.length > 0) {
    out.push({ key: 'record', holds: !flying && pending.length === 0, on: paths(records.at(-1)), batch: flying ? x!.batch : at, pending: [...new Set(pending)].sort() });
  }

  if (started && left) {
    const limit = readBudget(t.budget)?.limit;
    const { used } = budgetUsed(plan, t.id, facts);
    out.push({ key: 'budget', holds: limit === undefined || used === undefined || used < limit, on: paths(records.findLast(r => r.budgetUsed !== undefined)), limit, used });
    const last = records.findLast(r => BATCH_KINDS.has(r.kind));
    const misses = last?.progress ? 0 : last?.unchecked ?? 0;
    out.push({ key: 'checks', holds: misses < 2, on: paths(last), misses });
  }

  const missing = t.deps.filter(d => !facts.task(d)?.closed);
  out.push({ key: 'deps', holds: missing.length === 0, on: missing.length > 0 ? missing : [...t.deps] });

  const slot = next.tasks.get(t.id)!.slot;
  out.push({ key: 'slot', holds: slot.active, on: [], queue: t.queue ?? null, rank: step.rank ?? null, slots: next.slots.slots, ...(slot.idle ? { idle: true } : {}) });

  if (started && !left) out.push({ key: 'effective', holds: true, on: [...t.criteria] });
  // Its last record is newer than the plan that was read, or whether its close is claimed could not be told.
  if (step.kind === 'none') out.push({ key: 'read', holds: false, on: [] });
  return out;
}

const paths = (r: { path: string } | undefined): string[] => (r ? [r.path] : []);

// --- the agents ---------------------------------------------------------------------------------

export { ROLES, TIERS };
export type Role = (typeof ROLES)[number];
export const ROLE_NAME: Readonly<Record<Role, string>> = { writers: '写作', reviewers: '复核', verifiers: '核对' };
export type Tier = (typeof TIERS)[number];

/** How many agents of each role a batch gets, their tiers, and what each of the two is taken from. */
export interface Crew {
  agents: Record<Role, number>;
  tiers: Record<Role, Tier>;
  basis: { agents: string; tiers: string };
}

/**
 * The agents to suggest: as the payload of the task's last `batch.open` (`last`; null: there was one and it could not be
 * read) says, else what is usual. The usual tiers are those of the highest class of review of the project's plan (koine:
 * strong for all three; the others: ADR-0084 decision 8), for nothing the machine reads says which class a batch is of.
 */
export function defaultCrew(project: string, last?: Readonly<Record<string, unknown>> | null): Crew {
  const part = (key: string, r: string): unknown => {
    const v = last?.[key];
    return isObj(v) ? v[r] : undefined;
  };
  const number = (v: unknown) => (typeof v === 'number' ? v : undefined);
  const count = (r: Role) => number(part('agents', r)), total = number(part('agents', 'total'));
  const tier = (r: Role) => TIERS.find(t => t === part('tiers', r));
  const counted = ROLES.some(r => count(r) !== undefined);
  const usual: Record<Role, Tier> = { writers: '强', reviewers: '强', verifiers: project === 'koine' ? '强' : '中' };
  const each = <T>(f: (r: Role) => T) => ({ writers: f('writers'), reviewers: f('reviewers'), verifiers: f('verifiers') });
  // A role a `batch.open` with counts leaves out had no agent, and one without an agent has no tier.
  const agents = each(r => (counted ? count(r) ?? 0 : 1));
  const untold = ROLES.filter(r => agents[r] > 0 && !tier(r));
  const usually = (why?: string) => `一般的取法${why ? `（${why}）` : ''}`;
  const highest = usually('这一批是哪一级机器读不出，先照最高一级');
  return {
    agents,
    tiers: each(r => tier(r) ?? usual[r]),
    basis: {
      agents: counted ? '照上一批' : usually(last === null ? '上一批的人数没有读到' : total !== undefined ? `上一批只写了一共 ${total} 名` : undefined),
      tiers: !ROLES.some(tier) ? highest : untold.length === 0 ? '照上一批' : `照上一批；${untold.map(r => ROLE_NAME[r]).join('、')}没有写，照${highest}`,
    },
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

/** `写作 1 名（强）、复核 1 名（强）、核对 1 名（中）` */
export const crewText = (c: Crew): string => ROLES.map(r => `${ROLE_NAME[r]} ${c.agents[r]} 名${c.agents[r] > 0 ? `（${c.tiers[r]}）` : ''}`).join('、');

// --- the full text ------------------------------------------------------------------------------

/** What the text needs beside the advance: the plan and the facts it was worked out from, and where they were read. */
export interface BriefInput {
  plan: PlanStage;
  facts: LedgerFacts;
  task: string;
  title: string;
  /** The criteria's full texts by key. */
  texts: Readonly<Record<string, string>>;
  /** The path of the stage's plan, and of the page with the task's row (mostly the same). */
  stagePlan: string;
  row: string;
  /** The ledger's last event and the commit of koine's main that were read. */
  seq: number;
  commit: string;
  /** As defaultCrew takes it. */
  last?: Readonly<Record<string, unknown>> | null;
  /** The agents the owner has set on the page 命令, in place of the default. */
  crew?: Crew;
  /** The records that are merged and not in the plan that was read, as `第 2 批的记录`. */
  unread?: string;
  /** What is under way beside it. Given where a launcher takes the text to the session, and only then: without one the text is what it always was. */
  along?: Along;
  /** The workspace that is signed with a start. Of a session in the Antigravity App (koine/0.4/A02/T04, design row 28) the text says what is so there; for any other it is the same with this and without. */
  workspace?: string;
  /** What the owner adds in his own words, as `noteText` leaves it. */
  note?: string;
}

/** The task's own deliverable (交付物 of its row), and the project's other tasks in progress with theirs. */
export interface Along { deliverable: string; tasks: readonly { task: string; title: string; deliverable: string }[] }

/** What the owner wrote, as it goes into the text: line breaks of one kind, and nothing around it. */
export const noteText = (text: string): string => text.replace(/\r\n?/g, '\n').trim();

const FILE = /^[\w.@-]+\.[a-z]{1,5}$/, PATH = /^\.?[\w@-][\w.@*-]*(?:\/[\w.@*-]+)*\/?$/;
/** A task's number, as now or as in the repositories of before: `system/M17/T08`. */
const TASK_ID = /^[a-z][a-z0-9-]*\/(?:\d+\.\d+\/|[A-Z]\d+\/T\d+)/, PATTERN = /[{}<>]/;
interface Places { at: string[]; /** One is written as a pattern, with braces or angle brackets, and is not among them. */ more: boolean }
/** The files and directories that a deliverable names, in code or as a link. */
export function placesIn(md: string): Places {
  const named = [...md.matchAll(/`([^`]+)`|\]\(([^)\s#]+)/g)].map(m => (m[1] ?? m[2]).replace(/^(?:\.\.?\/)+/, ''));
  return { at: [...new Set(named.filter(p => (p.includes('/') ? PATH.test(p) && !TASK_ID.test(p) : FILE.test(p))))], more: named.some(p => PATTERN.test(p) && /[/.]/.test(p)) };
}
const isIn = (x: string, y: string): boolean => x === y || x.startsWith(y.endsWith('/') ? y : `${y}/`);
/** The places of `a` that are among those of `b`, or in one of them, or have one of them inside. */
const meeting = (a: readonly string[], b: readonly string[]): string[] => a.filter(x => b.some(y => isIn(x, y) || isIn(y, x)));

/** The session that leads a stage, by the name such a one has (shared/session-names.ts): `Koine 0.4`. */
export const leadName = (project: string, stage: string): string => `${project[0].toUpperCase()}${project.slice(1)} ${stage}`;

/** The action in words, as the button has it: `开第 3 批`. */
export function actionText({ action, step }: Pick<Advance, 'action' | 'step'>): string {
  switch (action) {
    case 'start': return step.kind === 'start-reserved' ? '开工（预留行）' : '开工';
    case 'open-batch': return `开第 ${step.batch} 批`;
    case 'close': return '关闭任务';
    case 'write-stop': return '写停止记录';
    case 'gate': return '核对阶段门';
    default: return '推进';
  }
}

/** Why the task is to stop. */
export function stopText(step: Step, used?: number, limit?: number): string {
  if (step.ts07 === 1) return `预算用完了${used !== undefined && limit !== undefined ? `（用了 ${used}，上限 ${limit}）` : ''}，还有判据没有勾`;
  return step.ts07 === 2 ? '连续两批没有勾判据' : `第 ${step.batch} 批到了第 ${step.round} 轮审查，超过上限 ${step.limit} 轮`;
}

/** What a wait that does not hold the step up is for. */
const BESIDE: Readonly<Record<string, string>> = { 'owner-decision': '负责人的决定', 'after-decision': '决定后的收尾', counterpart: '对方答复', merge: '合并', ci: 'CI' };

/** Where the task stands, in one line. */
function standing({ action, step }: Advance, first: PlanRecord | undefined, latest: PlanRecord | undefined): string {
  const merged = latest && latest !== first ? `最近一份记录 \`${latest.path}\` 已合并` : '开工记录已合并';
  switch (action) {
    case 'start': return '还没有开工，前置都已关闭';
    case 'open-batch': return `${merged}，第 ${step.batch} 批还没有开`;
    case 'close': return `${merged}，判据都已生效，还没有关闭`;
    case 'write-stop': return `${merged}，到了停下的条件，停止记录还没有写`;
    default: return '任务都已关闭，阶段门还没有核对';
  }
}

/** The files to change: of a start those of the row, and from then on those that the start record has. */
const filesOf = (deliverable: string, action: Action, first: PlanRecord | undefined): string[] =>
  (action === 'start' || !first
    ? [`- 照计划行的“交付物”：${deliverable || '数据包里没有这一格'}`, action === 'start' ? '- 细到哪几个文件，由开工记录写。' : '- 细到哪几个文件，看开工记录；它不在数据包里。']
    : [`- 照开工记录 \`${first.path}\` 所写的。`]);

/** What the other tasks in progress change, and whether that is where this one does. */
function beside({ deliverable, tasks }: Along, lead: string): string[] {
  const own = placesIn(deliverable), code = (places: string[]) => places.map(p => `\`${p}\``).join('、');
  const said = (theirs: Places): string => {
    const both = meeting(own.at, theirs.at), dirs = both.filter(p => p.includes('/')), bare = both.filter(p => !p.includes('/'));
    if (both.length > 0) return [...(dirs.length > 0 ? [`可能撞，都写到 ${code(dirs)}`] : []), ...(bare.length > 0 ? [`都提到 ${code(bare)}，是不是同一份看不出`] : [])].join('；');
    if (own.more || theirs.more) return `${own.more ? '本任务' : '它'}的交付物里有的路径写成了一类（花括号、尖括号），算不出会不会撞`;
    if (own.at.length === 0 || theirs.at.length === 0) return `${own.at.length === 0 ? '本任务' : '它'}的交付物没有写明文件或目录，算不出会不会撞`;
    return '交付物没有写到同一处';
  };
  return [
    ...(tasks.length === 0 ? ['- 台账里本项目没有别的任务在做。'] : tasks.map(t => `- \`${t.task}\` ${t.title}：${said(placesIn(t.deliverable))}。`)),
    `- 上面只照交付物一格算。写着可能撞的、看不出的、算不出的，合并之前先问项目会话 ${lead}。`,
  ];
}

const SKILL_PART: Readonly<Record<Action, string | undefined>> = { start: '开工记录', 'open-batch': '批次记录', close: '关闭记录', 'write-stop': '停止记录', gate: undefined };

/**
 * The full text for the session that is to do it, '' when nothing can be done. The same input gives the same text byte for
 * byte (it is to be signed): it has no time in it. What neither the ledger nor the plan says is listed as something to ask,
 * never filled in.
 */
export function advanceBrief(a: Advance, x: BriefInput): string {
  const { action, step } = a;
  if (!action) return '';
  const { plan, facts } = x;
  const t = plan.tasks.find(p => p.id === x.task);
  const records = recordsOf(plan, x.task, facts);
  const first = records.find(r => r.kind === 'start' || r.kind === 'single'), latest = records.at(-1);
  const use = budgetUsed(plan, x.task, facts);
  const checked = facts.task(x.task)?.checked ?? [];
  const listed = (keys: readonly string[], indent = '') => keys.map(k => `${indent}- ${k}：${x.texts[k] || '数据包里没有这条的原文'}`);
  const remaining = listed((t?.criteria ?? []).filter(k => !checked.includes(k)), '  ');

  const about = action === 'gate'
    ? [`- 版本：${plan.project} ${plan.stage}，任务都已关闭`]
    : [`- 任务：\`${x.task}\` ${x.title}`];
  const wait = a.conditions.find(c => c.key === 'free' && c.holds && c.reason);
  const waiting = wait ? [`- 台账里另有一条等待，不挡这一步：${BESIDE[wait.reason!] ?? wait.reason}${wait.on[0] ? `（${wait.on[0]}）` : ''}${wait.until ? `，直到：${wait.until}` : ''}`] : [];

  const criteria: string[] = [];
  if (action === 'start') criteria.push('- 还没有开工记录，批次划分由它写。全部判据：', ...listed(t?.criteria ?? [], '  '));
  else if (action === 'open-batch') {
    if (!step.criteria) criteria.push('- 开工记录没有写批次划分，照剩下的判据定：', ...remaining);
    else criteria.push(...(step.criteria.length > 0 ? listed(step.criteria) : ['- 这一批不勾判据。']));
  } else if (action === 'write-stop') criteria.push('- 还没有勾的判据：', ...remaining);
  else if (action === 'close') criteria.push(`- 判据都已生效：${keyText(t?.criteria ?? [])}。`);
  else criteria.push('- 没有判据要勾，照阶段计划“阶段门”一节逐项核对。');
  if (action !== 'gate') criteria.push(`- 剩余预算：${budgetText(t?.budget, use)}`);
  if (action === 'start') criteria.push('- 审查：每一批至多几轮，由开工记录写。');
  if (action === 'open-batch') {
    const limit = reviewLimit(plan, x.task, step.batch!, facts);
    criteria.push(limit === undefined ? '- 审查：没有哪份记录写了这一批至多几轮。' : `- 审查：这一批至多 ${limit} 轮。`);
  }

  const crew = x.crew ?? defaultCrew(plan.project, x.last);
  const agents = action === 'start' || action === 'open-batch'
    ? [`- ${crewText(crew)}。`, `- 人数：${crew.basis.agents}。档位：${crew.basis.tiers}。`]
    : ['- 只有开工与开批有默认的人数与档位；这一步要派代理的，先问项目会话。'];
  const { along } = x, lead = leadName(plan.project, plan.stage);
  const there = x.workspace === ANTIGRAVITY ? [`- 这个会话在 Antigravity 里：照 \`koine-line\` 第 27 步，主动用 swarm；审查会话开在哪个 Claude 账号，先问项目会话 ${lead}。`] : [];

  const part = SKILL_PART[action];
  const read = action === 'gate'
    ? [`- 阶段计划 \`${x.stagePlan}\` 的“阶段门”一节。`]
    : [
      ...(x.row === x.stagePlan ? [`- 计划页 \`${x.row}\`：本任务的一行；有“共用判据”一节的一并看。`] : [`- 计划页 \`${x.row}\`：本任务的一行。`, `- 阶段计划 \`${x.stagePlan}\`：有“共用判据”一节的看那一节。`]),
      `- 开工记录：${first ? `\`${first.path}\`` : action === 'start' ? '还没有，这次写' : '数据包里没有'}`,
      ...(latest && latest !== first ? [`- 最近一份记录：\`${latest.path}\``] : []),
      ...(x.unread ? [`- ${x.unread}已合并，写这段话时还没有读到：去 koine 的 main 上读，上面的剩余预算没有算它写的。`] : []),
    ];
  read.push(`- skill \`koine-line\`${part ? `，再看 \`koine-record\` 的“${part}”一节` : ''}。`);

  const stop = action === 'write-stop'
    ? [`- 这次就是停下：${stopText(step, use.used, readBudget(t?.budget)?.limit)}。`, '- 写完停止记录就停，等负责人处置。']
    : [
      '- TS-07 的各项（`docs/governance/task-scoping.md#开工与执行`）。',
      ...(action === 'gate' ? [] : [action === 'start' ? '- 本任务自己的停止条件，由开工记录写。' : '- 开工记录里写的停止条件；没有另写的，照任务行。']),
      '- 要改任务行、判据或预算。',
    ];

  const parts: [string, string[]][] = [
    ['任务', [...about, `- 动作：${actionText(a)}`, ...(along ? [`- 停在：${standing(a, first, latest)}。`] : []), ...waiting, `- 依据：\`台账#${x.seq}\`、\`koine@${x.commit}\``]],
    [action === 'open-batch' ? '本批判据' : '判据', criteria],
    ...(along && action !== 'gate' ? [['要改的文件', filesOf(along.deliverable, action, first)] satisfies [string, string[]]] : []),
    ['代理', [...agents, ...there, '- 重任务经 `heavy.sh` 排队运行。', '- CI 会跑的检查以 CI 为准，不在本机跑。']],
    ['先读', read],
    ...(along && action !== 'gate' ? [['同时在做的任务', beside(along, lead)] satisfies [string, string[]]] : []),
    ['停下的条件', stop],
    ['合并之前', [`- 照 \`plans/${plan.project}.md#任务行与执行\` 的“合并”一条，先问${along ? `项目会话 ${lead}` : ` ${plan.project} 的项目会话`}。`, '- 改了共享页面的，先告知受影响的项目。']],
    ...(along && action === 'close' ? [['关闭生效以后', ['- 调度程序开的会话，空闲满 10 分钟就停掉归档，说过的话还在。', '- 还有要等着做的事，用一条后台命令等着（`sleep` 就行）：后台有命令在跑，就不会停。']] satisfies [string, string[]]] : []),
    ['这些台账里没有，去问项目会话', [along ? '- 别的项目与没有进台账的会话，在改哪些文件。' : '- 同时有谁在改哪些文件，会不会撞。', '- 这台机器的时段。', '- 负责人最近的授权。']],
  ];
  return fullText(`${action === 'gate' ? `${plan.project} ${plan.stage}` : x.task}：${actionText(a)}`, parts, x.note);
}

/** A text of these parts, numbered. What the owner adds is the last of all, and says so: what looks like a part of its own in it is his writing still. */
export function fullText(first: string, parts: readonly [head: string, lines: string[]][], note?: string): string {
  const all = note ? [...parts, ['负责人另外写的（从下一行到末尾）', [note]] as const] : parts;
  return [first, ...all.map(([head, lines], i) => [`${i + 1}. ${head}`, ...lines].join('\n'))].join('\n\n');
}
