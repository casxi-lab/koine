// What can be done with a task now (shared/ledger/advance.ts; koine/0.4/A01/T01 D2). The conditions are held against the next
// step (next.ts) over an exhaustive set of states: each state of its own, two and two, in three projects whose slots are read
// differently. The full text for the session is compared whole, one for each action, with tests/fixtures/advance/*.txt, which are
// there to be read.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { advanceBrief, advanceOf, crewText, defaultCrew, type Advance, type BriefInput, type ConditionKey } from '../../shared/ledger/advance.ts';
import { WAIT_REASONS } from '../../shared/ledger/kinds.ts';
import { otherBrief, OTHERS, type OtherInput } from '../../shared/ledger/other.ts';
import { nextSteps, type LedgerFacts, type PlanRecord, type PlanStage, type PlanTask, type Step, type StepKind, type TaskFacts } from '../../shared/ledger/next.ts';

const T = 'koine/0.4/A00/T01', DEP = 'koine/0.4/A00/T00';
const facts = (more: Partial<TaskFacts> = {}): TaskFacts => ({
  start: 'effective', batch: null, phase: null, round: null, wait: null, slot: null, stopped: false, paused: false, closed: false, work: 'IN PROGRESS', checked: [], pending: [], ...more,
});

/** One state of the task: batch 1 of 2 merged and nothing in the way, until a case below changes it. */
interface State {
  task: { id: string; queue: number; deps: string[]; criteria: string[]; budget: string; reserved?: boolean; cancelled?: boolean };
  x: TaskFacts;
  /** The ledger has no event about the task. */
  unheard?: boolean;
  records: PlanRecord[];
  decision?: { authorization?: boolean };
  /** Its dependency is not closed. */
  waits?: boolean;
  /** Every active slot is taken by tasks before it. */
  full?: boolean;
  /** An open finding names it. */
  finding?: boolean;
  closed?: boolean;
}
const state = (): State => ({
  task: { id: T, queue: 9, deps: [DEP], criteria: ['D1', 'D2'], budget: 'M，≤3 个 `atlas/` 的 PR；评审级 2' },
  x: facts({ batch: 1, checked: ['D1'] }),
  records: [
    { path: 'progress/history/koine/a00-t01-start.md', kind: 'start', task: T, batches: { 1: ['D1'], 2: ['D2'] }, reviewLimits: { 1: 2, 2: 2 } },
    { path: 'progress/history/koine/a00-t01-batch1.md', kind: 'batch', task: T, batch: 1, checked: ['D1'], budgetUsed: 1 },
  ],
});

const flying = (s: State, more: Partial<TaskFacts>) => void Object.assign(s.x, { batch: 2, ...more });
const lastRecord = (s: State, more: Partial<PlanRecord>) => void (s.records = s.records.map((r, i) => (i === s.records.length - 1 ? { ...r, ...more } : r)));
const CASES: Record<string, (s: State) => void> = {
  'a decision': s => void (s.decision = {}),
  'an authorization': s => void (s.decision = { authorization: true }),
  paused: s => void (s.x.paused = true),
  stopped: s => void (s.x.stopped = true),
  ...Object.fromEntries(Object.keys(WAIT_REASONS).map(reason => [`the wait ${reason}`, (s: State) => void (s.x.wait = { reason, criteria: [], on: 'x', until: null })])),
  'a batch in flight': s => flying(s, { phase: 'implementing' }),
  'its last round': s => flying(s, { phase: 'review', round: 2 }),
  'a round past the limit': s => flying(s, { phase: 'fixing', round: 3 }),
  'past the limit, review over': s => flying(s, { phase: 'ready', round: 3 }),
  'a criterion pending': s => void (s.x.pending = ['D2']),
  'a claim pending': s => void (s.x.claims = ['progress']),
  'the close pending': s => void (s.x.claims = ['close']),
  'the start pending': s => void (s.x.start = 'pending'),
  'budget used up': s => lastRecord(s, { budgetUsed: 3 }),
  'no budget written': s => void (s.task.budget = 'M'),
  'one batch unchecked': s => lastRecord(s, { unchecked: 1 }),
  'two batches unchecked': s => lastRecord(s, { unchecked: 2 }),
  'two unchecked, one counted': s => lastRecord(s, { unchecked: 2, progress: true }),
  'a dependency open': s => void (s.waits = true),
  'no slot free': s => void (s.full = true),
  reserved: s => void (s.task.reserved = true),
  'reserved, named by a finding': s => void Object.assign(s, { finding: true, task: { ...s.task, reserved: true } }),
  'not started': s => void Object.assign(s, { x: facts({ start: 'none' }), records: [] }),
  'unknown to the ledger': s => void Object.assign(s, { unheard: true, records: [] }),
  'every criterion effective': s => void (s.x.checked = ['D1', 'D2']),
  'no criterion': s => void (s.task.criteria = []),
  'the start record not read yet': s => void Object.assign(s, { records: [], x: { ...s.x, batch: null } }),
  closed: s => void (s.x.closed = true),
  cancelled: s => void (s.task.cancelled = true),
};

function read(s: State, project: string): { plan: PlanStage; facts: LedgerFacts; advance: Advance } {
  const before: PlanTask[] = s.full ? [1, 2, 3].map(n => ({ id: `koine/0.4/B00/T0${n}`, queue: n, deps: [], criteria: ['D1'] })) : [];
  const plan: PlanStage = { project, stage: '0.4', tasks: [{ id: DEP, queue: 0, deps: [], criteria: ['D1'] }, ...before, s.task], records: s.records };
  const all: LedgerFacts = {
    task: id => (id === T ? (s.unheard ? undefined : s.x) : id === DEP && !s.waits ? facts({ closed: true }) : undefined),
    slots: 3, findings: s.finding ? [{ id: 'DD-1', open: true, assignees: [T] }] : [],
    decisions: [{ id: 'OD-D1', open: false, tasks: [T] }, ...(s.decision ? [{ id: 'OD-D2', open: true, tasks: [T], ...s.decision }] : [])],
  };
  return { plan, facts: all, advance: advanceOf(plan, all, nextSteps(plan, all), T)! };
}
const made = (...cases: string[]): State => {
  const s = state();
  for (const c of cases) CASES[c](s);
  return s;
};
const advance = (...cases: string[]): Advance => read(made(...cases), 'koine').advance;

/** The condition a step's own reason is. */
function reasonOf(s: Step): ConditionKey | undefined {
  switch (s.kind) {
    case 'answer':
    case 'authorize': return 'decisions';
    case 'resume':
    case 'unblock': return 'free';
    case 'in-flight': return 'record';
    case 'write-stop': return s.ts07 === 'rounds' ? 'rounds' : s.ts07 === 1 ? 'budget' : 'checks';
    case 'not-runnable': return s.missing!.some(m => m !== 'slot' && m !== 'finding') ? 'deps' : 'slot';
    case 'none': return 'read';
    default: return undefined;
  }
}

describe('the conditions and the next step', () => {
  it('agree in every state: the first condition that fails is the reason, and none fails exactly where a task can go on', () => {
    const names = Object.keys(CASES);
    const seen = new Set<StepKind>();
    const wrong: string[] = [];
    for (const project of ['koine', 'krepi', 'kosmo']) {
      for (const [i, a] of names.entries()) {
        for (const b of names.slice(i)) {
          const { step, action, conditions } = read(a === b ? made(a) : made(a, b), project).advance;
          seen.add(step.kind);
          const failing = conditions.find(c => !c.holds)?.key;
          const over = step.kind === 'complete' || step.kind === 'cancelled' || step.kind === 'close-pending';
          const goes = action === 'start' || action === 'open-batch' || action === 'close';
          if (failing !== reasonOf(step) || (over ? conditions.length > 0 : goes !== (failing === undefined))) wrong.push(`${project}: ${a} + ${b}: ${step.kind}, ${failing}`);
        }
      }
    }
    expect(wrong).toEqual([]);
    const kinds: StepKind[] = [
      'complete', 'cancelled', 'close-pending', 'answer', 'authorize', 'resume', 'unblock', 'in-flight', 'write-stop', 'not-runnable', 'start', 'open-batch', 'close', 'start-reserved', 'none',
    ];
    expect([...seen].sort()).toEqual([...kinds].sort());
  });

  it('lists what applies to the step, in the order of the rules, and what each rests on', () => {
    const keys = (a: Advance) => a.conditions.map(c => c.key).join(' ');
    expect(keys(advance())).toBe('decisions free rounds record budget checks deps slot');
    expect(keys(advance('not started'))).toBe('decisions free deps slot');
    expect(keys(advance('every criterion effective'))).toBe('decisions free record deps slot effective');
    const of = (key: ConditionKey, ...cases: string[]) => advance(...cases).conditions.find(c => c.key === key);
    expect(of('decisions', 'a decision')).toMatchObject({ on: ['OD-D2'] });
    expect(of('free', 'the wait prerequisite')).toMatchObject({ holds: false, reason: 'prerequisite', on: ['x'] });
    expect(of('free', 'the wait ci')).toMatchObject({ holds: true, reason: 'ci' }); // does not block
    expect(of('rounds', 'a round past the limit')).toMatchObject({ holds: false, batch: 2, round: 3, limit: 2 });
    expect(of('rounds')).toMatchObject({ holds: true, batch: 2, round: null, limit: 2 });
    expect(of('record')).toMatchObject({ on: ['progress/history/koine/a00-t01-batch1.md'], batch: 1 });
    expect(of('budget', 'budget used up')).toMatchObject({ holds: false, used: 3, limit: 3, on: ['progress/history/koine/a00-t01-batch1.md'] });
    expect(of('checks', 'two batches unchecked')).toMatchObject({ holds: false, misses: 2 });
    expect(of('deps', 'a dependency open')).toMatchObject({ on: [DEP] });
    expect(of('slot', 'no slot free')).toMatchObject({ holds: false, rank: 4, slots: 3 });
    expect(of('slot', 'not started', 'reserved')).toMatchObject({ holds: false, idle: true });
  });

  it('has the stage gate as the action of a closed task once the whole stage is closed', () => {
    expect(advance('closed')).toMatchObject({ action: 'gate', conditions: [] });
    expect(advance('closed', 'no slot free').action).toBeNull();
  });
});

describe('the agents to suggest', () => {
  const said = (project: string, last?: Record<string, unknown> | null) => {
    const c = defaultCrew(project, last);
    return [crewText(c), c.basis.agents, c.basis.tiers];
  };
  const HIGHEST = '一般的取法（这一批是哪一级机器读不出，先照最高一级）';

  it('are the last batch\'s, else the usual ones, and say which', () => {
    expect(said('koine')).toEqual(['写作 1 名（强）、复核 1 名（强）、核对 1 名（强）', '一般的取法', HIGHEST]);
    expect(said('kalyx', { agents: { writers: 2, reviewers: 1, verifiers: 0 } })).toEqual(['写作 2 名（强）、复核 1 名（强）、核对 0 名', '照上一批', HIGHEST]);
    expect(said('kalyx', { agents: { total: 4 } })).toEqual(['写作 1 名（强）、复核 1 名（强）、核对 1 名（中）', '一般的取法（上一批只写了一共 4 名）', HIGHEST]);
    expect(said('kalyx', null)[1]).toBe('一般的取法（上一批的人数没有读到）');
  });

  it('have the tiers of the last batch where it names them (ADR-0084 decision 16)', () => {
    const agents = { writers: 1, reviewers: 1, verifiers: 0 };
    expect(said('kalyx', { agents, tiers: { writers: '中', reviewers: '强' } })).toEqual(['写作 1 名（中）、复核 1 名（强）、核对 0 名', '照上一批', '照上一批']);
    expect(said('kalyx', { agents, tiers: { writers: '轻' } })[2]).toBe(`照上一批；复核没有写，照${HIGHEST}`);
  });
});

describe('the full text for the session', () => {
  const input = (s: State, more: Partial<BriefInput> = {}): [Advance, BriefInput] => {
    const { plan, facts: all, advance: a } = read(s, 'koine');
    return [a, {
      plan, facts: all, task: T, title: '导出的门', texts: { D1: '导出落后时写明。', D2: '阈值从配置读；超过即报警。' }, row: 'plans/koine-0.4.md', stagePlan: 'plans/koine-0.4.md', seq: 41,
      commit: '1a2b3c4d5', last: s.records.length > 0 ? { agents: { writers: 1, reviewers: 2, verifiers: 1 } } : undefined, ...more,
    }];
  };
  const brief = (s: State, more?: Partial<BriefInput>) => advanceBrief(...input(s, more));
  const TEXTS: Record<string, State> = {
    start: made('not started'), 'open-batch': made(), close: made('every criterion effective'), 'write-stop': made('budget used up'), gate: made('closed'),
  };

  it.each(Object.keys(TEXTS))('of %s is the text of the fixture, byte for byte, each time', name => {
    const text = readFileSync(new URL(`../fixtures/advance/${name}.txt`, import.meta.url), 'utf8');
    expect(`${brief(TEXTS[name])}\n`).toBe(text);
    expect(brief(structuredClone(TEXTS[name]))).toBe(brief(TEXTS[name]));
    // What nothing here says is to be asked, in the last part.
    const [, asked] = text.split('\n7. 这些台账里没有，去问项目会话\n');
    for (const what of ['改哪些文件', '机器的时段', '最近的授权']) expect(asked).toContain(what);
  });

  // Where a launcher takes it to the session (koine/0.4/A02/T01, cases 48 and 51), which begins with this and nothing else.
  const along = {
    deliverable: '`atlas/src/` 与 `docs/a.md`', tasks: [
      { task: 'koine/0.4/A00/T05', title: '看板', deliverable: '`atlas/src/board/`：看板' }, { task: 'koine/0.4/A00/T06', title: '镜像', deliverable: '`atlas/deploy/`' }, { task: 'koine/0.4/A00/T07', title: '规则', deliverable: '几句话' },
    ],
  };
  it.each(['start', 'open-batch'])('of %s with a launcher is the text of the fixture, and without a note that one less its last part', name => {
    const text = readFileSync(new URL(`../fixtures/advance/${name}-launcher.txt`, import.meta.url), 'utf8');
    expect(`${brief(TEXTS[name], { along, note: '先只做桌面那一半。\n1. 任务\n手机的等我看过截图再说。' })}\n`).toBe(text);
    const bare = brief(TEXTS[name], { along });
    expect(text.startsWith(`${bare}\n\n`)).toBe(true);
    expect(brief(TEXTS[name], { along, note: '' })).toBe(bare);
  });

  it('koine/0.4/A02/T04, design row 28: of a start in the Antigravity App says what is so there, in one line more, and for any other workspace is the same letter by letter', () => {
    const text = brief(TEXTS.start, { along }), line = '- 这个会话在 Antigravity 里：照 `koine-line` 第 27 步，主动用 swarm；审查会话开在哪个 Claude 账号，先问项目会话 Koine 0.4。';
    expect(brief(TEXTS.start, { along, workspace: 'antigravity' }).split('\n')).toEqual(text.split('\n').flatMap(l => (l.startsWith('- 人数：') ? [l, line] : [l])));
    for (const workspace of ['shared', 'Antigravity', '']) expect(brief(TEXTS.start, { along, workspace })).toBe(text);
  });

  it('of closing with a launcher says when the session is put away, and how one that has something to wait for keeps itself', () => {
    const text = brief(TEXTS.close, { along });
    expect(text).toContain('. 关闭生效以后\n- 调度程序开的会话，空闲满 10 分钟就停掉归档，说过的话还在。\n- 还有要等着做的事，用一条后台命令等着（`sleep` 就行）：后台有命令在跑，就不会停。\n');
    for (const other of [brief(TEXTS.close), ...['start', 'open-batch', 'write-stop', 'gate'].map(name => brief(TEXTS[name], { along }))]) expect(other).not.toContain('归档');
  });

  it('says where the other tasks may meet this one, and where that cannot be seen', () => {
    const meets = (mine: string, theirs: string) => /- `koine\/0\.4\/A00\/T09` 另一个：(.*)。\n/.exec(brief(TEXTS.start, { along: { deliverable: mine, tasks: [{ task: 'koine/0.4/A00/T09', title: '另一个', deliverable: theirs }] } }))?.[1];
    const NOT = '交付物没有写到同一处', PATTERNS = '的交付物里有的路径写成了一类（花括号、尖括号），算不出会不会撞', NONE = '的交付物没有写明文件或目录，算不出会不会撞';
    // A directory, whether or not it ends with a slash, and what is in it; and no more than begins alike.
    expect([meets('`tools/bench`', '`tools/bench/run.ts`'), meets('`tools/bench/a/`', '`tools/bench`'), meets('`tools/bench`', '`tools/bench/`')]).toEqual(['tools/bench', 'tools/bench/a/', 'tools/bench'].map(p => `可能撞，都写到 \`${p}\``));
    expect(meets('`tools/bench`', '`tools/bench-more/run.ts`')).toBe(NOT);
    // The number of a task, of now or of before, is no path.
    expect([meets('`src/a.ts`，承 `system/M17/T08`', '`src/b.ts`，承 `system/M17/T08`'), meets('`src/a.ts`，承 `kosmo/0.1/F00/T01`', '`src/b.ts`，承 `kosmo/0.1/F00/T01`')]).toEqual([NOT, NOT]);
    expect(meets('承 `system/V04/T04`', '`src/b.ts`')).toBe(`本任务${NONE}`);
    // A name without its directory may be another file of that name.
    expect(meets('`contract.md`', '`contract.md`')).toBe('都提到 `contract.md`，是不是同一份看不出');
    expect(meets('`src/a.ts`、`contract.md`', '`src/`、`contract.md`')).toBe('可能撞，都写到 `src/a.ts`；都提到 `contract.md`，是不是同一份看不出');
    // A pattern hides where it is, unless they meet elsewhere.
    expect([meets('`src/a.ts`、`src/{b, c}/x.ts`', '`tools/`'), meets('`src/a.ts`', '`tools/`、`mockups/<name>/`'), meets('`src/<name>.ts`', '几句话')]).toEqual([`本任务${PATTERNS}`, `它${PATTERNS}`, `本任务${PATTERNS}`]);
    expect(meets('`src/a.ts`、`mockups/<name>/`', '`src/`')).toBe('可能撞，都写到 `src/a.ts`');
    expect(meets('`Vec<T>` 与 `src/a.ts`', '`tools/`')).toBe(NOT);
  });

  const other = (more: Partial<OtherInput> = {}): OtherInput => {
    const { facts: _, texts: __, last: ___, ...x } = input(made())[1];
    return {
      ...x, notices: [{ about: 'koine#1843', of: 3, waits: ['kosmo'] }],
      halts: [{ kind: 'stopped', what: '它停下了', until: '负责人定拆不拆', record: 'progress/history/koine/a00-t01-stop.md' }, { kind: 'wait', what: '在等前提', on: 'kosmo/0.1/F00/T01', until: '对方合并' }], ...more,
    };
  };
  it.each(OTHERS)('of %s, which is no step, is the text of the fixture', name => {
    const text = readFileSync(new URL(`../fixtures/advance/${name}.txt`, import.meta.url), 'utf8');
    expect(`${otherBrief(name, other(name === 'plan-change' ? { note: 'D2 的阈值改成 80%。' } : {}))}\n`).toBe(text);
  });
  it('of what holds a task up says that a condition was not read, and never makes one up', () => {
    expect(otherBrief('unblock', other({ halts: [{ kind: 'stopped', what: '它停下了' }] }))).toContain('- 它停下了。\n  - 解除条件：没有读到，去台账里看\n');
    expect(otherBrief('unblock', other({ halts: [{ kind: 'paused', what: '负责人暂停着它' }] }))).toMatch(/解除条件：台账里没有写\n.*`task\.unpause`.*先问他要/);
    expect(otherBrief('notify', other({ notices: [] }))).toContain('台账里没有还没答完的告知');
  });

  it('is empty while nothing can be done', () => {
    expect(brief(made('a batch in flight'))).toBe('');
  });

  it('says what no record writes, and why a task is to stop', () => {
    const unplanned = made();
    unplanned.records = unplanned.records.map(({ batches: _, reviewLimits: __, ...r }) => r);
    expect(brief(unplanned)).toContain('- 开工记录没有写批次划分，照剩下的判据定：\n  - D2：阈值从配置读；超过即报警。');
    expect(brief(unplanned)).toContain('没有哪份记录写了这一批至多几轮');
    expect(brief(made('two batches unchecked'))).toContain('这次就是停下：连续两批没有勾判据。');
    expect(brief(made('a round past the limit'))).toContain('这次就是停下：第 2 批到了第 3 轮审查，超过上限 2 轮。');
    expect(brief(made(), { row: 'plans/krepi-0.1-f00.md' })).toContain('- 计划页 `plans/krepi-0.1-f00.md`：本任务的一行。\n- 阶段计划 `plans/koine-0.4.md`：有“共用判据”一节的看那一节。');
    expect(brief(made('the wait ci'))).toContain('- 动作：开第 2 批\n- 台账里另有一条等待，不挡这一步：CI（x）\n');
    expect(brief(made(), { texts: {} })).toContain('- D2：数据包里没有这条的原文');
  });
});
