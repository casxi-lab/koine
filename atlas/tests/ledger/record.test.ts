// `record new` (koine/0.3/A03/T00 batch 1; ledger/write/record.ts and readback.ts): the seven records of a task
// previewed and written (inventory no 1–8), where it runs and what it refuses (no 9, 10, 12), the three modes (no 11),
// numbers (no 13, 24, 25), the claims and the merged line (no 14–22), the readback (no 23), the pull request's line
// and `pending` (no 26, 27), and the single record's two steps (no 32). koine is an invented repository
// (tests/lib/temp-repo.ts) that holds the live metadata.md and the four templates the command reads; the ledger agent
// is the real one over the in-memory server of agent-fixture.ts, asked in-process as in write.test.ts. The readback is
// injected, but where it runs the extractor on an invented koine with the record held in memory (GitRepo.useOverlay);
// there the extractor's run without the record is taken once per state of the invented koine (`Setup.extract`).

import { createPublicKey, generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Agent, type AgentDeps, type Answer } from '../../ledger/agent/agent.ts';
import type { MainPages } from '../../ledger/agent/koine-main.ts';
import { Store } from '../../ledger/agent/store.ts';
import { KeyDirectory } from '../../ledger/export/keys.ts';
import type { PlanAt } from '../../ledger/plan.ts';
import { pendingClaims } from '../../ledger/reconcile/decide.ts';
import { readHead } from '../../ledger/reconcile/records.ts';
import { AgentUnreachable } from '../../ledger/write/client.ts';
import type { Local } from '../../ledger/write/local.ts';
import { run } from '../../ledger/write/main.ts';
import { extract, readback, type Extract, type Readback } from '../../ledger/write/readback.ts';
import { criteriaLine, headOrder, KEY_FORMS, KINDS, prLine, RECORD_KINDS, sectionOf, seqRange, type Kind } from '../../ledger/write/record.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { splitFrontMatter } from '../../parse/frontmatter.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import type { Diagnostic } from '../../shared/model.ts';
import { commitFiles, git, initRepo } from '../lib/temp-repo.ts';
import { FakeServer, samplePlan, sampleEffectivity, spec } from './agent-fixture.ts';

const T = 'koine/0.3/A03/T01';
const NOW = '2026-12-07T20:00:00Z';
/** NOW's day in America/Los_Angeles. */
const DAY = '2026-12-07';
const REVIEW = `round=1,role=review,commit=koine@abcdef12,verdict=pass,sha256=${'a'.repeat(64)}`;
const live = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
/** What the command reads of koine: the live metadata.md and the four templates (RECORD_KINDS; compared below). */
const PAGES: Record<string, string> = { 'docs/governance/metadata.md': live('docs/governance/metadata.md') };
for (const t of ['templates/task-start.md', 'templates/batch-record.md', 'templates/plan-change-record.md', 'templates/single-record.md']) PAGES[t] = live(t);
/** A record merged into main. */
const MERGED = `progress/history/koine/${DAY}-a03-t01-batch1.md`;
/** koine's plan with T, for the extractor's reading of a record of it (the readback). */
const PLAN = ['# koine 0.3', '', '| ID | 名称 | 退出 |', '| --- | --- | --- |', '| koine/0.3/A03 | 甲 | 全部 COMPLETE |', '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |', `| ${T} | 甲 | — | D1–D4 | — | 2 个 PR |`, ''].join('\n');
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

interface Setup {
  root: string; w: string; koine: string; server: FakeServer; agent: Agent; deps: AgentDeps; local: Local;
  /** What the injected readback was given, and what it answers. */
  reads: Map<string, string>[]; answer: Readback;
  /** The environment of the tool's readback on the invented koine: no component repository, no parse cache. */
  env: NodeJS.ProcessEnv;
  /** readback.ts's run of the extractor, the run without the record shared (`sharedBaseline`). */
  extract: Extract;
  /** The runs without the record that ran (not given again). */
  baselines: number;
}

/**
 * readback.ts's run of the extractor, but the run without the record (no overlay) taken once while the invented koine
 * stays as it was: what that run reads (the files of the working tree, the index, the commits, the refs and the
 * repository's configuration) is the same when HEAD, every ref and the configuration are and the worktree is clean
 * (`git status` lists nothing, ignored files too), so its diagnostics are. A worktree with changes runs again each
 * time. The run with the record runs each time.
 */
function sharedBaseline(s: Pick<Setup, 'baselines'>): Extract {
  let kept: { state: string; diagnostics: Promise<Awaited<ReturnType<Extract>>> } | undefined;
  return async (koine, env, overlay) => {
    if (overlay) return extract(koine, env, overlay);
    const clean = git(koine, 'status', '--porcelain', '--untracked-files=all', '--ignored') === '';
    const state = clean ? [git(koine, 'rev-parse', 'HEAD', '--symbolic-full-name', 'HEAD'), git(koine, 'for-each-ref', '--format=%(refname) %(objectname)'),
      git(koine, 'config', '--local', '--list')].join('\n') : undefined;
    if (state === undefined || kept?.state !== state) {
      s.baselines++;
      const diagnostics = extract(koine, env);
      if (state === undefined) return diagnostics;
      kept = { state, diagnostics };
    }
    return kept.diagnostics;
  };
}

/** koine (an invented repository at a worktree of koine), the agent over the in-memory server, and the checkout's reading. */
function setup(o: { state?: LedgerState | null } = {}): Setup {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'rn-')));
  dirs.push(root);
  const w = path.join(root, 'w');
  const koine = path.join(w, 'koine/0.3-a03-t01-b9');
  for (const d of ['kalyx/f04-t00', '../repos/koine']) mkdirSync(path.join(w, d), { recursive: true });
  initRepo(koine, 'https://github.com/casxi-lab/koine.git');
  commitFiles(koine, { ...PAGES, [MERGED]: `---\nkind: batch\ntask: ${T}\n---\n\n# b\n` }, 'pages');
  git(koine, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  const rows: Record<string, LedgerState> = o.state === null ? {} : { koine: o.state ?? '台账' };
  const server = new FakeServer();
  let t = 0;
  let id = 0;
  const deps: AgentDeps = {
    spec, store: new Store(path.join(root, 'state')), server, key: generateKeyPairSync('ed25519').privateKey, worktrees: w,
    plan: samplePlan({ slots: [T], complete: [T], merged: [T], defined: [T] }),
    effectivity: sampleEffectivity(rows), now: () => `2026-12-07T11:${String(t++ % 60).padStart(2, '0')}:00Z`,
    newId: () => `record-test-${String(++id).padStart(6, '0')}`, mirrored: () => true,
  };
  const planAt: PlanAt = { commit: 'a'.repeat(40), current: new Map([['koine', '0.3']]), stages: [] };
  const local: Local = {
    pages: { spec, effectivity: new Map(Object.entries(rows)), stages: new Map([['koine', '0.3']]), plan: planAt } as unknown as MainPages,
    events: server.events,
  };
  const s: Setup = {
    root, w, koine, server, agent: new Agent(deps), deps, local, reads: [], answer: { ran: true, errors: [], warnings: [], ms: 7, runs: [7], baseline: false },
    env: { ...process.env, CASXI_REPOS: path.join(root, 'no-repos'), ATLAS_CACHE: 'off' }, extract, baselines: 0,
  };
  s.extract = sharedBaseline(s);
  return s;
}

interface Ran { code: number; out: string[]; err: string[]; text: string }

/**
 * The tool in-process from `o.cwd` (default the koine worktree), the agent asked in-process, the readback injected (`real`:
 * readback.ts's on the invented koine, with `Setup.extract`).
 */
async function tool(s: Setup, argv: string[], o: { cwd?: string; unreachable?: boolean; singleFrom?: string; now?: string; real?: boolean; submit?: 'unreachable' | ((a: Answer) => Answer) } = {}): Promise<Ran> {
  const out: string[] = [];
  const err: string[] = [];
  const cwd = o.cwd ?? s.koine;
  const code = await run({
    argv: [...argv, '--koine', s.koine, '--worktrees', s.w], cwd, now: () => o.now ?? NOW, out: l => out.push(l), err: l => err.push(l),
    env: { ATLAS_SESSION_LABEL: 'calculator-12', ATLAS_LEDGER_SOCKET: path.join(s.root, 'sock'), ATLAS_LEDGER_AGENT_USER: '4242' },
    local: async () => s.local,
    ask: async (_o, request) => {
      if (o.unreachable) throw new AgentUnreachable('connect ENOENT (test)');
      // The agent answers the preview, not the write (or the write's answer changed).
      if (o.submit === 'unreachable' && request.op === 'submit') throw new AgentUnreachable('connect ECONNRESET (test)');
      const a = await s.agent.handle(request, realpathSync(cwd));
      return typeof o.submit === 'function' && request.op === 'submit' ? o.submit(a) : a;
    },
    readPeer: () => () => ({ uid: 4242, gid: 20, pid: 1 }),
    readback: o.real ? (k, files) => readback(k, files, s.env, s.extract) : async (_k, files) => {
      s.reads.push(new Map(files));
      return s.answer;
    },
    ...(o.singleFrom ? { singleFrom: o.singleFrom } : {}),
  });
  return { code, out, err, text: [...out, ...err].join('\n') };
}

/** The record a `--json` run printed on the standard output. */
const printed = (r: Ran) => (JSON.parse(r.out.join('\n')) as { record: { path: string; text: string; sha256: string } }).record;
const status = (s: Setup) => git(s.koine, 'status', '--porcelain');
const claimsOf = (s: Setup) => s.server.events.filter(e => e.type === 'claim.propose').map(e => [e.seq, e.mode, e.payload.claim, e.payload.record, e.payload.values]);

/** Each kind with the keys it must have (metadata.md's kind table and key tables) and its file name. */
const SAMPLES: Record<Kind, { argv: string[]; file: string; title: string }> = {
  start: { argv: [T, '--baseline', 'koine@abcdef12', '--context', 'docs/governance/metadata.md', '--batches', '1=D1,D2', '--batches', '2=D3,D4'], file: `${DAY}-a03-t01-start.md`, title: `开工记录：${T}` },
  batch: { argv: [T, '--batch', '2', '--criteria-checked', 'D1,D2,D3', '--budget-used', '2', '--reviews', REVIEW], file: `${DAY}-a03-t01-batch2.md`, title: `批次记录：${T} 批 2` },
  close: { argv: [T, '--batch', '3', '--criteria-checked', 'D4', '--result', 'PASS', '--budget-used', '3', '--reviews', REVIEW], file: `${DAY}-a03-t01-close.md`, title: `关闭记录：${T}` },
  stop: { argv: [T, '--batch', '3', '--criteria-unchecked', '2'], file: `${DAY}-a03-t01-stop.md`, title: `停止记录：${T} 批 3` },
  decision: { argv: [T, '--batch', '3', '--criteria-unchecked', '1', '--adrs', 'ADR-0083'], file: `${DAY}-a03-t01-decision.md`, title: `决策记录：${T} 批 3` },
  'plan-change': { argv: ['--title', 'A03 拆分', '--slug', 'a03-split', '--tasks', T], file: `${DAY}-a03-split-plan-change.md`, title: '计划变更记录：A03 拆分' },
  single: { argv: [T, '--freeze', '--baseline', 'koine@abcdef12'], file: `${DAY}-a03-t01-single.md`, title: `单份记录：${T}` },
};

describe('the seven records previewed and written (inventory no 1–8)', () => {
  it('each kind: its file, head, criteria line, title and the template\'s sections; a preview leaves the worktree as it was', async () => {
    const s = setup();
    for (const kind of KINDS) {
      const r = await tool(s, ['record', 'new', kind, ...SAMPLES[kind].argv, '--json'], { singleFrom: DAY });
      expect(r.code, `${kind}: ${r.text}`).toBe(0);
      const rec = printed(r);
      expect(rec.path).toBe(`progress/history/koine/${SAMPLES[kind].file}`);
      const head = readHead(rec.text)!;
      expect(head.kind).toBe(kind);
      expect(head.date).toBe(DAY);
      if (kind !== 'plan-change') expect(head.task).toBe(T);
      expect(rec.text).toContain(`\n# ${SAMPLES[kind].title}\n`);
      // The template's headings, in its order (the single record at --freeze: its section 冻结 only).
      const template = PAGES[RECORD_KINDS[kind].template];
      const headings = template.split('\n').filter(l => /^#{2,3} /.test(l));
      const want = kind === 'single' ? headings.slice(headings.indexOf('## 冻结'), headings.indexOf('## 本批的改动')) : headings;
      expect(rec.text.split('\n').filter(l => /^#{2,3} /.test(l)), kind).toEqual(want);
      expect(r.err.join('\n')).toContain('(preview)');
    }
    expect(s.reads.length).toBe(KINDS.length);
    expect(status(s)).toBe('');
    expect(s.server.events).toEqual([]);
  });

  it('each kind reads back with no new error: the extractor on an invented koine, from the gate\'s effective day (SPEC_GATE_FROM)', async () => {
    const s = setup();
    const adr = 'docs/decisions/0083-koine-single-record.md';
    commitFiles(s.koine, { 'plans/koine-0.3.md': PLAN, [adr]: live(adr) }, 'plan and the ADR the decision names');
    git(s.koine, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
    const lifted = new Map<string, string[]>();
    for (const kind of KINDS) {
      const r = await tool(s, ['record', 'new', kind, ...SAMPLES[kind].argv], { singleFrom: '2026-12-18', now: '2026-12-18T20:00:00Z', real: true });
      expect(r.code, `${kind}: ${r.text}`).toBe(0);
      // The invented koine has errors of its own (pages it lacks): the run without the record takes them away.
      expect(r.text, kind).toMatch(/readback: [0-9.]+ s \(two runs, with the record [0-9.]+ s and without it [0-9.]+ s\), 0 new error\(s\), 0 warning\(s\) of progress\/history\/koine\/2026-12-18-[a-z0-9-]+\.md/);
      lifted.set(kind, r.text.split('\n').filter(l => l.includes('not judged at the draft stage')).map(l => l.replace(/.*batch 2\): ([a-z-]+): .*/, '$1')));
    }
    // At --freeze, the close side's keys and the criteria line are not judged yet (metadata.md 单份记录, 草稿阶段).
    expect(Object.fromEntries([...lifted].filter(([, v]) => v.length > 0).map(([k, v]) => [k, [...new Set(v)].sort()])))
      .toEqual({ single: ['front-matter-key', 'front-matter-required', 'record-criteria-line', 'spec-record-required'] });
    expect(status(s)).toBe('');
    // The previews change nothing: the seven runs with a record, the run without one once.
    expect(s.baselines).toBe(1);
  }, 240_000);

  it('each kind\'s head, key by key and in order: the template\'s, the keys it lacks placed (R1-6)', async () => {
    const s = setup();
    // The two below carry findings the ledger has not: a project without a row hands no claim.
    const none = setup({ state: null });
    const headOf = (r: Ran) => {
      expect(r.code, r.text).toBe(0);
      const text = printed(r).text;
      return text.slice(0, text.indexOf('\n---\n', 4) + 5);
    };
    const R = `reviews: [{round: 1, role: review, commit: koine@abcdef12, verdict: pass, sha256: ${'a'.repeat(64)}}]`;
    const want: Record<Kind, string[]> = {
      start: ['kind: start', `date: ${DAY}`, `task: ${T}`, 'baseline: [koine@abcdef12]', 'batches: {1: [D1, D2], 2: [D3, D4]}', 'context:', '  - docs/governance/metadata.md'],
      batch: ['kind: batch', `date: ${DAY}`, `task: ${T}`, 'batch: 2', 'criteria_checked: [D1, D2, D3]', 'budget_used: 2', R],
      close: ['kind: close', `date: ${DAY}`, `task: ${T}`, 'batch: 3', 'closes: true', 'result: PASS', 'criteria_checked: [D4]', 'budget_used: 3', R],
      stop: ['kind: stop', `date: ${DAY}`, `task: ${T}`, 'batch: 3', 'criteria_unchecked: 2'],
      decision: ['kind: decision', `date: ${DAY}`, `task: ${T}`, 'batch: 3', 'criteria_unchecked: 1', 'adrs: [ADR-0083]'],
      'plan-change': ['kind: plan-change', `date: ${DAY}`, `tasks: [${T}]`],
      single: ['kind: single', `date: ${DAY}`, `task: ${T}`, 'baseline: [koine@abcdef12]'],
    };
    for (const kind of KINDS) expect(headOf(await tool(s, ['record', 'new', kind, ...SAMPLES[kind].argv, '--json'], { singleFrom: DAY })), kind).toBe(['---', ...want[kind], '---', ''].join('\n'));
    // A close and a plan change with every key they may have. SHA-256s and other strings YAML would read as numbers are quoted.
    const DATA = 'progress/data/koine-0.3/x.tsv';
    const close = headOf(await tool(none, ['record', 'new', 'close', T, '--reviews', REVIEW, '--defers', 'DD-2', '--resolves', 'DD-1', '--findings', 'DD-5', '--adrs', 'ADR-0083',
      '--artifact-sha256', `${DATA}=1e${'0'.repeat(62)}`, '--artifact-rows', `${DATA}=4`, '--artifacts', DATA, '--gate-runs-used', '1', '--budget-prs', 'koine#12', '--budget-used', '3', '--merges', 'koine@1234abcd',
      '--prs', 'koine#11', '--baseline', 'koine@abcdef12', '--criteria-others', 'koine/0.3/A03/T00#D1', '--denominators', 'D3=10', '--criteria-progress', 'D3=10/10', '--criteria-checked', 'D4',
      '--result', 'PASS', '--batch', '3', '--tasks', 'koine/0.3/A03/T00', '--date-end', '2026-12-08', '--json']));
    expect(close).toBe(['---', 'kind: close', `date: ${DAY}`, 'date_end: 2026-12-08', `task: ${T}`, 'tasks: [koine/0.3/A03/T00]', 'batch: 3', 'closes: true', 'result: PASS',
      'criteria_checked: [D4]', 'criteria_progress: {D3: "10/10"}', 'denominators: {D3: 10}', 'criteria_others: [koine/0.3/A03/T00#D1]', 'baseline: [koine@abcdef12]', 'prs: [koine#11]',
      'merges: [koine@1234abcd]', 'budget_used: 3', 'budget_prs: [koine#12]', 'gate_runs_used: 1', `artifacts: [${DATA}]`, `artifact_rows: {${DATA}: 4}`, `artifact_sha256: {${DATA}: "1e${'0'.repeat(62)}"}`,
      'adrs: [ADR-0083]', 'findings: [DD-5]', 'resolves: [DD-1]', 'defers: [DD-2]', R, '---', ''].join('\n'));
    expect((readHead(close)!.artifact_sha256 as Record<string, unknown>)[DATA]).toBe(`1e${'0'.repeat(62)}`);
    const pc = headOf(await tool(none, ['record', 'new', 'plan-change', T, '--title', 'A03 拆分', '--slug', 'a03-split', '--merges', 'koine@1234abcd', '--prs', 'koine#11', '--resolves', 'DD-1', '--findings', 'DD-5',
      '--adrs', 'ADR-0083', '--artifact-sha256', `${DATA}=${'7'.repeat(64)}`, '--artifact-rows', `${DATA}=4`, '--artifacts', DATA, '--criteria-reopened', `${T}:1:D1`, '--reviews', REVIEW,
      '--defers', 'DD-2', '--absorbs', 'DD-3', '--criteria-others', 'koine/0.3/A03/T00#D2', '--batches', '3=D3', '--batches', '4=D4,D5', '--denominators', 'D3=11', '--baseline', 'koine@abcdef12',
      '--tasks', T, '--date-end', '2026-12-08', '--json']));
    expect(pc).toBe(['---', 'kind: plan-change', `date: ${DAY}`, 'date_end: 2026-12-08', `task: ${T}`, `tasks: [${T}]`, 'baseline: [koine@abcdef12]', 'denominators: {D3: 11}',
      'batches: {3: [D3], 4: [D4, D5]}', 'criteria_others: [koine/0.3/A03/T00#D2]', 'absorbs: [DD-3]', 'defers: [DD-2]', R, `criteria_reopened: [{task: ${T}, after_batch: 1, criteria: [D1]}]`,
      `artifacts: [${DATA}]`, `artifact_rows: {${DATA}: 4}`, `artifact_sha256: {${DATA}: "${'7'.repeat(64)}"}`, 'adrs: [ADR-0083]', 'findings: [DD-5]', 'resolves: [DD-1]', 'prs: [koine#11]',
      'merges: [koine@1234abcd]', '---', ''].join('\n'));
    expect(readHead(pc)).toMatchObject({ batches: { 3: ['D3'], 4: ['D4', 'D5'] }, artifact_sha256: { [DATA]: '7'.repeat(64) } });
    // Every key metadata.md lets a kind have and the command writes has its place.
    const schemas = parseMetadataRules(PAGES['docs/governance/metadata.md'], parseCtx('0'.repeat(40))).rules.recordSchemas!;
    for (const kind of KINDS) {
      const order = headOrder(Object.keys(splitFrontMatter(PAGES[RECORD_KINDS[kind].template]).data ?? {}));
      const keys = [...schemas.get(kind)!].filter(k => Object.hasOwn(KEY_FORMS, k) || ['kind', 'task', 'closes'].includes(k));
      expect(keys.filter(k => !order.includes(k)), kind).toEqual([]);
    }
  });

  it('the batch kinds\' criteria line follows the head (TS-09), runs of three as D1–D3', async () => {
    const s = setup();
    const batch = printed(await tool(s, ['record', 'new', 'batch', ...SAMPLES.batch.argv, '--json']));
    expect(batch.text).toContain('---\n\n本批勾选：D1–D3\n\n# 批次记录');
    const stop = printed(await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--json']));
    expect(stop.text).toContain('---\n\n本批未勾选（第 2 次）\n\n# 停止记录');
    expect(criteriaLine(['D1', 'D2', 'D4', 'D5', 'D6', 'D8'], undefined)).toBe('本批勾选：D1、D2、D4–D6、D8');
    expect((await tool(s, ['record', 'new', 'batch', T, '--batch', '2', '--budget-used', '2', '--reviews', REVIEW])).code).toBe(2);
    expect((await tool(s, ['record', 'new', 'batch', T, '--batch', '2', '--criteria-checked', 'D1', '--criteria-unchecked', '1', '--budget-used', '2', '--reviews', REVIEW])).code).toBe(2);
  });

  it('the file names and titles are the templates\' (templates/batch-record.md\'s table; the other three templates\' titles)', () => {
    const table = PAGES['templates/batch-record.md'].split('\n').filter(l => /^\| [^|]+ \| `[a-z]+` \| `-/.test(l));
    expect(table.length).toBe(4);
    for (const row of table) {
      const [, , kind, ending, title] = row.split('|').map(c => c.trim());
      const k = kind.replace(/`/g, '') as Kind;
      expect(`-${RECORD_KINDS[k].ending(7)}.md`).toBe(ending.replace(/`/g, '').replace('<n>', '7'));
      expect(RECORD_KINDS[k].title('Task ID', 7)).toBe(title.replace(/ n$/, ' 7'));
      expect(RECORD_KINDS[k].template).toBe('templates/batch-record.md');
    }
    for (const k of ['start', 'single'] as const) expect(PAGES[RECORD_KINDS[k].template]).toContain(`\n# ${RECORD_KINDS[k].title('待填写 Task ID')}\n`);
    expect(PAGES[RECORD_KINDS['plan-change'].template]).toContain(`\n# ${RECORD_KINDS['plan-change'].title('', undefined, '待填写')}\n`);
    expect(PAGES['docs/governance/metadata.md']).toContain('文件名 `<日期>-<任务短名>-single.md`');
    expect([...new Set(Object.values(RECORD_KINDS).map(k => k.template))].sort()).toEqual(Object.keys(PAGES).filter(p => p.startsWith('templates/')).sort());
  });

  it('--write writes the file (not committed) as previewed; --body gives the text after the title', async () => {
    const s = setup({ state: null });
    const body = path.join(s.root, 'body.md');
    writeFileSync(body, '- 日期：2026-12-07\n\n## 本批的改动\n\n做了。\n');
    const argv = ['record', 'new', 'batch', ...SAMPLES.batch.argv, '--body', body];
    const preview = printed(await tool(s, [...argv, '--json']));
    expect(preview.text).toMatch(/# 批次记录：koine\/0\.3\/A03\/T01 批 2\n\n- 日期：2026-12-07\n\n## 本批的改动\n\n做了。\n$/);
    const r = await tool(s, [...argv, '--write']);
    expect(r.code, r.text).toBe(0);
    expect(readFileSync(path.join(s.koine, preview.path), 'utf8')).toBe(preview.text);
    expect(r.text).toContain(`written: ${preview.path} (${Buffer.byteLength(preview.text)} bytes, SHA-256 ${preview.sha256}); not committed`);
    expect(status(s)).toBe(`?? ${preview.path}\n`);
    expect(git(s.koine, 'log', '--format=%s')).toBe('pages\n');
  });
});

describe('where it runs and what it refuses (inventory no 9, 10)', () => {
  it('refused from tools/skills/, from a worktree of another repository, for another project\'s task, for a merged record, and for a file there without --replace', async () => {
    const s = setup();
    mkdirSync(path.join(s.koine, 'tools/skills/koine-record'), { recursive: true });
    const skills = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv], { cwd: path.join(s.koine, 'tools/skills/koine-record') });
    expect(skills.code).toBe(1);
    expect(skills.text).toContain('the writer runs from tools/skills/ or skills-live');
    const kalyx = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv], { cwd: path.join(s.w, 'kalyx/f04-t00') });
    expect(kalyx.code).toBe(1);
    expect(kalyx.text).toContain('a record is written from a koine worktree of its project');
    // A koine worktree of the project, but not the one --koine names (main.ts: the record goes where the tool runs).
    const elsewhere = path.join(s.w, 'koine/0.3-other');
    mkdirSync(elsewhere, { recursive: true });
    const other0 = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv], { cwd: elsewhere });
    expect(other0.code).toBe(1);
    expect(other0.text).toContain(`${elsewhere} is not in ${s.koine}: the record is written in the worktree the tool runs in`);
    const other = await tool(s, ['record', 'new', 'stop', 'kalyx/0.2/F04/T00', '--batch', '1', '--criteria-unchecked', '1']);
    expect(other.code).toBe(1);
    expect(other.text).toContain('kalyx/0.2/F04/T00 is kalyx\'s; this is a worktree of koine');
    const merged = await tool(s, ['record', 'new', 'batch', T, '--batch', '1', '--criteria-checked', 'D1', '--budget-used', '1', '--reviews', REVIEW]);
    expect(merged.code).toBe(1);
    expect(merged.text).toMatch(/progress\/history\/koine\/2026-12-07-a03-t01-batch1\.md is merged \(origin\/main [0-9a-f]{8}\): a merged record is not rewritten/);
    expect((await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--write'])).code).toBe(0);
    const again = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv]);
    expect(again.code).toBe(1);
    expect(again.text).toContain('is in the worktree already: --replace to write it again');
    expect((await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--replace'])).code).toBe(0);
    expect(s.server.events.length).toBe(1);
  });

  it('usage: a key the kind does not have, the command\'s own keys, a missing key, --no-readback with --write, a record switch on another command', async () => {
    const s = setup();
    const usage = async (argv: string[], text: string) => {
      const r = await tool(s, argv);
      expect(r.code, r.text).toBe(2);
      expect(r.text).toContain(text);
    };
    await usage(['record', 'new', 'stop', ...SAMPLES.stop.argv, '--result', 'PASS'], 'a stop record has no result');
    await usage(['record', 'new', 'stop', ...SAMPLES.stop.argv, '--closes', 'true'], 'closes is written by the command');
    // The keys metadata.md's kind table requires; those required from an effective day on (result, budget_used, reviews) the readback judges.
    await usage(['record', 'new', 'start', T, '--context', 'docs/governance/metadata.md'], 'a start record needs --baseline');
    await usage(['record', 'new', 'stop', ...SAMPLES.stop.argv, '--write', '--no-readback'], '--no-readback is for a preview');
    await usage(['record', 'new', 'nothing', T], 'the kind is one of start, batch, close, stop, decision, plan-change, single');
    await usage(['batch.open', T, '--batch', '1', '--criteria', 'D1', '--agents', '1+1+0', '--no-claims'], '--no-claims is an option of record new');
  });
});

describe('the modes and the claims (inventory no 11, 14–22, 26)', () => {
  it('no row: the record only; 影子: the claims as shadow; 台账: as ledger; record.merged is the reconciler\'s', async () => {
    const none = setup({ state: null });
    const r0 = await tool(none, ['record', 'new', 'batch', ...SAMPLES.batch.argv, '--write']);
    expect(r0.code, r0.text).toBe(0);
    expect(r0.text).toContain('koine: no row in the effectivity table: the record only, no claim');
    expect(r0.text).toContain('it carries checked koine/0.3/A03/T01');
    expect(r0.text).toContain('merged: the reconciler does not read koine\'s records (no row): no record.merged');
    expect(r0.text).toContain('台账：不交宣称（koine 不在台账生效表，只写记录）');
    expect(none.server.events).toEqual([]);

    for (const [state, mode, line] of [['影子', 'shadow', '台账（影子）：'], ['台账', 'ledger', '台账：']] as const) {
      const s = setup({ state });
      const p = await tool(s, ['record', 'new', 'close', ...SAMPLES.close.argv]);
      expect(p.code, p.text).toBe(0);
      expect(p.text).toContain(`claim: checked ${T} {"criteria_checked":["D4"]}`);
      expect(p.text).toContain(`claim: close ${T} {"result":"PASS"}`);
      expect(p.text).toContain(`the guards pass; mode ${mode}`);
      expect(p.text).toContain(`merged: at the merge the reconciler writes record.merged progress/history/koine/${SAMPLES.close.file} (commit: the merge commit), in koine's ${mode} group; the session does not propose it (OD-D602)`);
      expect(p.text).toContain(`${line}待证 2 条（预演；写入后给出 seq）`);
      expect(s.server.events).toEqual([]);
      const w = await tool(s, ['record', 'new', 'close', ...SAMPLES.close.argv, '--write']);
      expect(w.code, w.text).toBe(0);
      const rec = `progress/history/koine/${SAMPLES.close.file}`;
      expect(claimsOf(s)).toEqual([[1, mode, 'checked', rec, { criteria_checked: ['D4'] }], [2, mode, 'close', rec, { result: 'PASS' }]]);
      expect(s.server.events.some(e => e.type === 'record.merged')).toBe(false);
      expect(w.text).toContain(`${line}待证 seq 1–2；合并后由对账器写 \`record.merged\`（${rec}）`);
    }
  });

  it('the start record carries no claim of the command: `start --record` proposes it (no 14)', async () => {
    const s = setup();
    const r = await tool(s, ['record', 'new', 'start', ...SAMPLES.start.argv, '--write']);
    expect(r.code, r.text).toBe(0);
    expect(r.text).toContain(`\`start ${T} --record progress/history/koine/${SAMPLES.start.file}\` proposes it when the pull request opens`);
    expect(r.text).toContain('台账：本记录没有要交的宣称；合并后由对账器写');
    expect(s.server.events).toEqual([]);
  });

  it('the findings\' claims: resolves, defers, rejects with the task; one the ledger has not is refused by the guards (no 16, 18–21)', async () => {
    const s = setup();
    expect((await tool(s, ['id.lease', 'DD', '--from', '1', '--to', '10', '--write'])).code).toBe(0);
    for (const n of [1, 2]) {
      const f = await tool(s, ['finding.open', `DD-${n}`, '--stage', 'koine/0.3', '--date', DAY, '--severity', '中', '--origin', `${T} 批 1`, '--text', '缺一例', '--suggestion', '补上', '--assignees', T, '--write']);
      expect(f.code, f.text).toBe(0);
    }
    const b = await tool(s, ['record', 'new', 'batch', ...SAMPLES.batch.argv, '--criteria-progress', 'D4=1/3', '--resolves', 'DD-1', '--defers', 'DD-2']);
    expect(b.code, b.text).toBe(0);
    expect(b.text).toContain(`claim: progress ${T} {"criteria_progress":{"D4":"1/3"}}`);
    expect(b.text).toContain('claim: finding DD-1 {"resolves":["DD-1"]}');
    expect(b.text).toContain('claim: finding DD-2 {"defers":["DD-2"]}');
    // Absorbed (no 18): a finding the ledger has passes the guards.
    const ab = await tool(s, ['record', 'new', 'start', ...SAMPLES.start.argv, '--absorbs', 'DD-1']);
    expect(ab.code, ab.text).toBe(0);
    expect(ab.text).toMatch(/claim: finding DD-1 \{"absorbs":\["DD-1"\][^}]*\}/);
    expect(ab.text).toContain('the guards pass');
    const st = await tool(s, ['record', 'new', 'start', ...SAMPLES.start.argv, '--rejects', 'DD-2', '--absorbs', 'DD-9', '--write']);
    expect(st.code).toBe(1);
    expect(st.text).toContain(`claim: finding DD-2 {"rejects":["DD-2"],"task":"${T}"}`);
    expect(st.text).toContain('no-such-finding');
    expect(st.text).toContain('a claim of the record is refused by the guards; nothing written');
    expect(status(s)).toBe('');
  });

  it('--no-claims writes the file only; the agent unreachable: a preview is local, a write with claims writes nothing (exit 3)', async () => {
    const s = setup();
    const off = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv], { unreachable: true });
    expect(off.code, off.text).toBe(0);
    expect(off.text).toContain('the claims are previewed locally');
    const w = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--write'], { unreachable: true });
    expect(w.code).toBe(3);
    expect(status(s)).toBe('');
    const nc = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--write', '--no-claims'], { unreachable: true });
    expect(nc.code, nc.text).toBe(0);
    expect(nc.text).toContain('台账：未交宣称（--no-claims，只写文件；本记录载有 1 条）');
    expect(s.server.events).toEqual([]);
  });

  it('the agent answering the preview and not the write: the record is written, its claims not; handed again with --replace --write, the latest proposal is the one waited on (R1-4)', async () => {
    const s = setup();
    const rec = `progress/history/koine/${SAMPLES.stop.file}`;
    const w = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--write'], { submit: 'unreachable' });
    expect(w.code, w.text).toBe(3);
    expect(w.text).not.toContain('nothing was written');
    expect(w.text).toContain(`written: ${rec} (`);
    expect(w.err).toContain(`ledger:write: record new: ${rec} is written; its claims are not handed, or not all: the ledger agent does not answer (connect ECONNRESET (test)). When the agent answers, hand them with the same \`record new … --replace --write\` (a claim proposed again for the same record is the one the ledger waits on, the latest), or write the drafts a \`--json\` preview prints with \`submit --draft <file> --write\`.`);
    expect(w.out.at(-1)).toBe(`台账：宣称未交或未交全（记录已写，台账代理不可达；补交见上）；合并后由对账器写 \`record.merged\`（${rec}）`);
    expect(status(s)).toBe(`?? ${rec}\n`);
    expect(s.server.events).toEqual([]);
    // Handed again, twice: the ledger waits on the latest proposal of each claim of the record.
    for (const seq of [1, 2]) {
      const again = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--replace', '--write']);
      expect(again.code, again.text).toBe(0);
      expect(again.text).toContain(`台账：待证 seq ${seq}；合并后由对账器写`);
    }
    expect([...pendingClaims(s.server.events).values()].map(p => [p.seq, p.claim, p.subject, p.record])).toEqual([[2, 'unchecked', T, rec]]);
  });

  it('a claim the write does not store: the record is written, the claim handed again as the message says (R1-4)', async () => {
    const s = setup();
    const refuse = (a: Answer): Answer => ({ ...a, ok: false, outcomes: (a.outcomes ?? []).map((o, i) => (i === 1 ? { index: 1, status: 'refused', code: 'server-500', reason: 'refused (test)' } : o)) });
    const r = await tool(s, ['record', 'new', 'close', ...SAMPLES.close.argv, '--write'], { submit: refuse });
    expect(r.code, r.text).toBe(1);
    expect(r.text).toContain(`台账：待证 seq 1，1 条未存入（见上）；合并后由对账器写`);
    expect(r.text).toContain('the record is written; 1 claim(s) were not stored: correct what the reason says, then hand them with the same `record new … --replace --write`');
    expect(status(s)).toBe(`?? progress/history/koine/${SAMPLES.close.file}\n`);
  });

  it('--json --write: the preview with the record on the standard output, then the write\'s answer', async () => {
    const s = setup();
    const r = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--json', '--write']);
    expect(r.code, r.text).toBe(0);
    const docs = r.out.join('\n').split(/\n(?=\{)/).map(d => JSON.parse(d) as { record?: { path: string }; outcomes: { status: string }[] });
    expect(docs.map(d => [d.record?.path, d.outcomes.map(o => o.status)])).toEqual([[`progress/history/koine/${SAMPLES.stop.file}`, ['preview']], [undefined, ['stored']]]);
    expect(r.err.join('\n')).toContain('台账：待证 seq 1；合并后由对账器写');
  });

  it('the line of the pull request\'s body', () => {
    const p = { project: 'koine', hasRow: true, mode: 'ledger', claims: 3, noClaims: false, written: true, file: 'f.md' };
    expect(prLine({ ...p, stored: [9, 7, 8] })).toBe('台账：待证 seq 7–9；合并后由对账器写 `record.merged`（f.md）');
    expect(prLine({ ...p, stored: [7], queued: 2 })).toBe('台账：待证 seq 7，另 2 条在台账代理的待发队列中（补交后以 `pending --pr <编号>` 读 seq）；合并后由对账器写 `record.merged`（f.md）');
    expect(prLine({ ...p, queued: 3 })).toBe('台账：待证 3 条在台账代理的待发队列中（补交后以 `pending --pr <编号>` 读 seq）；合并后由对账器写 `record.merged`（f.md）');
    expect(prLine({ ...p, stored: [7, 8], refused: 1 })).toBe('台账：待证 seq 7–8，1 条未存入（见上）；合并后由对账器写 `record.merged`（f.md）');
    expect(prLine({ ...p, unreachable: true })).toBe('台账：宣称未交或未交全（记录已写，台账代理不可达；补交见上）；合并后由对账器写 `record.merged`（f.md）');
    expect(seqRange([3, 5, 4, 9])).toBe('3、4、5、9');
  });

  it('a record changed after its claims were proposed: record new and pending say where they differ (no 27)', async () => {
    const s = setup();
    expect((await tool(s, ['record', 'new', 'batch', ...SAMPLES.batch.argv, '--write'])).code).toBe(0);
    const argv = ['record', 'new', 'batch', T, '--batch', '2', '--criteria-checked', 'D1,D2', '--budget-used', '2', '--reviews', REVIEW, '--replace'];
    const r = await tool(s, argv);
    expect(r.text).toContain('warning: checked koine/0.3/A03/T01 is proposed (seq 1) as {"criteria_checked":["D1","D2","D3"]}, the record carries {"criteria_checked":["D1","D2"]}');
    expect((await tool(s, [...argv, '--write', '--no-claims'])).code).toBe(0);
    git(s.koine, 'checkout', '-q', '-b', 'topic');
    git(s.koine, 'add', '-A');
    git(s.koine, 'commit', '-q', '--no-verify', '-m', 'record');
    // The pull request's number found from the branch (OD-D603): origin is the repository itself here.
    git(s.koine, 'remote', 'set-url', 'origin', s.koine);
    git(s.koine, 'update-ref', 'refs/pull/77/head', 'topic');
    for (const argv of [['pending', '--rev', 'topic'], ['pending', '--pr', '77']]) {
      const p = await tool(s, [...argv, '--base', 'origin/main']);
      expect(p.code, p.text).toBe(0);
      expect(p.text).toContain(`progress/history/koine/${SAMPLES.batch.file}`);
      expect(p.text).toContain(`claims checked ${T} {"criteria_checked":["D1","D2"]}`);
      expect(p.text).toContain(`proposed in the ledger, not yet confirmed: checked ${T} (seq 1)`);
      expect(p.text).toContain('differs: checked koine/0.3/A03/T01 is proposed (seq 1) as');
    }
  });
});

describe('numbers (inventory no 13, 24, 25)', () => {
  it('a placeholder is told; in 台账 a new number outside the lease and a reference above the floor are refused, as CI\'s step 台账引用', async () => {
    const s = setup();
    const body = (text: string) => {
      writeFileSync(path.join(s.root, 'body.md'), `${text}\n`);
      return ['--body', path.join(s.root, 'body.md')];
    };
    const ph = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, ...body('问了 {{OD-D:slots}}。')]);
    expect(ph.code, ph.text).toBe(0);
    expect(ph.text).toContain(`{{OD-D:slots}}: a number to take, filled by the project session with \`fill progress/history/koine/${SAMPLES.stop.file} --write\``);
    // Without the export's branch or a key at main: information only, as the CI step.
    const info = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, ...body('见 OD-D11。')]);
    expect(info.code, info.text).toBe(0);
    expect(info.text).toContain('numbers: origin/ledger is not in the checkout: judged as information only');
    // The lease written by the agent (signed with its key), the key at main, the branch there.
    expect((await tool(s, ['id.lease', 'OD-D', '--from', '1', '--to', '10', '--write'])).code).toBe(0);
    s.local = { ...s.local, ledger: { tip: 'b'.repeat(40), at: NOW }, pages: { ...s.local.pages, keys: new KeyDirectory([{ key: 'test', first: 1, last: null, public: createPublicKey(s.deps.key) }]) } };
    const fresh = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, ...body('登了 OD-D11。')]);
    expect(fresh.code).toBe(1);
    expect(fresh.text).toContain('refused: ledger-ref-unleased: OD-D11 is new');
    expect(fresh.text).toContain('a number of the record is not this project\'s to write');
    expect((await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, ...body('登了 OD-D3。')])).code).toBe(0);
    // A number taken, given as the key's argument.
    expect((await tool(s, ['id.lease', 'DD', '--from', '1', '--to', '10', '--write'])).code).toBe(0);
    expect((await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--findings', 'DD-3'])).code).toBe(0);
    const arg = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--findings', 'DD-12']);
    expect(arg.code).toBe(1);
    expect(arg.text).toContain('refused: ledger-ref-unleased: DD-12 is new');
    // A number main holds: a reference, refused above the floor (no import gave one).
    commitFiles(s.koine, { 'progress/projects/koine-0.3.md': '# koine 0.3\n\nOD-D20 问过。\n' }, 'page');
    git(s.koine, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
    const ref = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, ...body('照 OD-D20。')]);
    expect(ref.code).toBe(1);
    expect(ref.text).toContain('refused: ledger-ref-unknown: OD-D20 is neither in the ledger nor at most the floor of OD-D');
    expect(status(s)).toBe('');
  });
});

describe('the readback (inventory no 23)', () => {
  const error = (code: string, file: string): Diagnostic => ({ level: 'error', code, message: `${code} of ${file}`, src: { repo: 'casxi-build', path: file, line: 3 } } as Diagnostic);

  it('reads back the record as it would be written; a new error refuses the write, a warning is told', async () => {
    const s = setup();
    const rec = `progress/history/koine/${SAMPLES.stop.file}`;
    s.answer = { ran: true, errors: [error('link-target-missing', rec)], warnings: [], ms: 7, runs: [7], baseline: false };
    const r = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--write']);
    expect(r.code).toBe(1);
    expect(r.text).toContain(`error: link-target-missing: link-target-missing of ${rec} (${rec}:3)`);
    expect(r.text).toContain('the readback finds new errors');
    expect(status(s)).toBe('');
    expect(s.server.events).toEqual([]);
    expect([...s.reads[0].keys()]).toEqual([rec]);
    expect(s.reads[0].get(rec)).toMatch(/^---\nkind: stop\n/);
    s.answer = { ran: true, errors: [], warnings: [{ ...error('record-front-matter-differs', rec), level: 'warning' }], ms: 7, runs: [7], baseline: false };
    const ok = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--write']);
    expect(ok.code, ok.text).toBe(0);
    expect(ok.text).toContain('warning (CI\'s register of warnings lists it, or CI fails): record-front-matter-differs');
    s.answer = { ran: false, why: 'casxi-build cannot be read', ms: 1 };
    expect((await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--replace'])).text).toContain('the readback did not run: casxi-build cannot be read');
  });

  it('the extractor on an invented koine, the record held in memory: its new errors, not the old ones of a file there, nothing written', async () => {
    const s = setup();
    commitFiles(s.koine, { 'plans/koine-0.3.md': PLAN }, 'plan');
    const rec = `progress/history/koine/${SAMPLES.batch.file}`;
    const good = `---\nkind: batch\ndate: ${DAY}\ntask: ${T}\nbatch: 2\ncriteria_checked: [D1]\nbudget_used: 2\nreviews: [{round: 1, role: review, commit: koine@abcdef12, verdict: pass, sha256: ${'a'.repeat(64)}}]\n---\n\n本批勾选：D1\n\n# 批次记录：${T} 批 2\n\n- 日期：${DAY}\n`;
    const bad = `${good.replace('本批勾选：D1', '本批勾选：D2')}\n见 [x](../../nowhere.md)。\n`;
    // Not committed yet, the file has no first-parent commit that adds it: that warning (timeline-path-unknown) is not told.
    // The invented koine's own errors (pages it lacks) are the run without the record's too: not new.
    const g = await readback(s.koine, new Map([[rec, good]]), s.env, s.extract);
    expect(g.ran && [g.errors, g.warnings, g.baseline, g.runs.length]).toEqual([[], [], true, 2]);
    const b = await readback(s.koine, new Map([[rec, bad]]), s.env, s.extract);
    expect(b.ran && b.errors.map(d => d.code).sort()).toEqual(['link-target-missing', 'record-criteria-line']);
    expect(b.ran && b.warnings.map(d => d.code)).toEqual(['record-front-matter-differs']);
    expect(status(s)).toBe('');
    // The file there with the broken link: only the criteria line's error is new.
    commitFiles(s.koine, { [rec]: good.replace('- 日期', '见 [x](../../nowhere.md)。\n\n- 日期') }, 'record');
    const again = await readback(s.koine, new Map([[rec, bad]]), s.env, s.extract);
    expect(again.ran && [again.errors.map(d => d.code), again.baseline]).toEqual([['record-criteria-line'], true]);
    // The run without the record ran once before the commit, for the two above, and once after it.
    expect(s.baselines).toBe(2);
  }, 120_000);

  it('one run when the worktree has no error, two when it has errors of other files or the file is there; the errors compared as multisets by source, code and message (R1-1)', async () => {
    const s = setup();
    const rec = `progress/history/koine/${SAMPLES.stop.file}`;
    const at = (code: string, file: string, message = code, level: 'error' | 'warning' = 'error') => ({ level, code, message, src: { repo: 'casxi-build', path: file, line: 1 } } as Diagnostic);
    const runs: string[] = [];
    const fake = (withRecord: Diagnostic[], without: Diagnostic[]): Extract => async (_k, _env, overlay) => {
      runs.push(overlay ? `with ${[...overlay.keys()].join(',')}` : 'without');
      return overlay ? withRecord : without;
    };
    const read = async (files: Map<string, string>, withRecord: Diagnostic[], without: Diagnostic[]) => {
      runs.length = 0;
      const rb = await readback(s.koine, files, {}, fake(withRecord, without));
      if (!rb.ran) throw new Error(rb.why);
      return { errors: rb.errors.map(d => `${d.code} ${d.src?.path}`), warnings: rb.warnings.map(d => d.code), runs: [...runs], baseline: rb.baseline, times: rb.runs.length };
    };
    const mine = new Map([[rec, 'text']]);
    // No error: one run; the file's warnings only, not timeline-path-unknown.
    expect(await read(mine, [at('w', rec, 'w', 'warning'), at('timeline-path-unknown', rec, 't', 'warning'), at('w2', 'docs/a.md', 'w2', 'warning')], []))
      .toEqual({ errors: [], warnings: ['w'], runs: [`with ${rec}`], baseline: false, times: 1 });
    // Errors of the file only, a file the worktree does not list: one run, each new.
    expect(await read(mine, [at('e', rec), at('e', rec)], [])).toEqual({ errors: [`e ${rec}`, `e ${rec}`], warnings: [], runs: [`with ${rec}`], baseline: false, times: 1 });
    // Errors of other files: the run without the record; what it has (of any file, as many times) is not new.
    const pc = 'progress/history/koine/2026-12-07-x-plan-change.md';
    expect(await read(mine, [at('old', 'docs/a.md'), at('old', 'docs/a.md'), at('old', 'docs/a.md'), at('reopened', pc, 'D1 not checked again'), at('e', rec)], [at('old', 'docs/a.md'), at('old', 'docs/a.md'), at('reopened', pc, 'D9 not checked again')]))
      .toEqual({ errors: ['old docs/a.md', `reopened ${pc}`, `e ${rec}`], warnings: [], runs: [`with ${rec}`, 'without'], baseline: true, times: 2 });
    expect(await read(mine, [at('old', 'docs/a.md')], [at('old', 'docs/a.md')])).toEqual({ errors: [], warnings: [], runs: [`with ${rec}`, 'without'], baseline: true, times: 2 });
    // A file the worktree lists (tracked): its errors there are not new.
    const tracked = new Map([['templates/task-start.md', 'text']]);
    expect(await read(tracked, [at('e', 'templates/task-start.md')], [at('e', 'templates/task-start.md')])).toEqual({ errors: [], warnings: [], runs: ['with templates/task-start.md', 'without'], baseline: true, times: 2 });
  });

  it('an error the record brings to another file refuses the write, named with its file; the branch\'s errors before do not (R1-1)', async () => {
    const s = setup();
    const b1 = `---\nkind: batch\ndate: ${DAY}\ntask: ${T}\nbatch: 1\ncriteria_checked: [D1]\nbudget_used: 1\nreviews: [{round: 1, role: review, commit: koine@abcdef12, verdict: pass, sha256: ${'a'.repeat(64)}}]\n---\n\n本批勾选：D1\n\n# 批次记录：${T} 批 1\n\n- 日期：${DAY}\n`;
    const pc = `progress/history/koine/${DAY}-a03-t01-reopen-plan-change.md`;
    commitFiles(s.koine, {
      'plans/koine-0.3.md': PLAN, [MERGED]: b1,
      [pc]: `---\nkind: plan-change\ndate: ${DAY}\ntask: ${T}\ntasks: [${T}]\ncriteria_reopened: [{task: ${T}, after_batch: 1, criteria: [D1]}]\n---\n\n# 计划变更记录：重开 D1\n\n- 日期/时区：${DAY}\n`,
      // An error of the branch that the record has nothing to do with.
      'docs/broken.md': '# 断链\n\n见 [x](nowhere.md)。\n',
    }, 'a batch, a plan change reopening D1, a broken link');
    git(s.koine, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
    const close = (checked: string) => ['record', 'new', 'close', T, '--batch', '2', '--criteria-checked', checked, '--result', 'PASS', '--budget-used', '2', '--reviews', REVIEW, '--write'];
    // The close leaves D1 unchecked: criteria_reopened of the plan change fails, reported at the plan change.
    const r = await tool(s, close('D2,D3,D4'), { real: true });
    expect(r.code, r.text).toBe(1);
    expect(r.text).toMatch(/readback: [0-9.]+ s \(two runs, [^)]*\), 1 new error\(s\), 0 warning\(s\) of progress\/history\/koine\/2026-12-07-a03-t01-close\.md/);
    const errors = r.err.filter(l => l.startsWith('  error: '));
    expect(errors.length, r.text).toBe(1);
    expect(errors[0]).toMatch(new RegExp(`^  error: record-criteria-reopened: .*${T}.* D1, reopened after batch 1, was not checked again .*\\(${pc}(:[0-9]+)?\\)$`));
    expect(r.text).toContain('the readback finds new errors the record brings (1 of other files); nothing written');
    expect(r.text).not.toContain('link-target-missing');
    expect(s.server.events).toEqual([]);
    expect(status(s)).toBe('');
    // Checking D1 again: no new error; the broken link (the branch's) does not refuse it.
    const ok = await tool(s, close('D1,D2,D3,D4'), { real: true });
    expect(ok.code, ok.text).toBe(0);
    expect(ok.text).toMatch(/readback: [0-9.]+ s \(two runs, [^)]*\), 0 new error\(s\), 0 warning\(s\)/);
    expect(status(s)).toBe('?? progress/history/koine/2026-12-07-a03-t01-close.md\n');
    // Nothing was written before the second readback: one run without the record for the two.
    expect(s.baselines).toBe(1);
  }, 120_000);

  it('GitRepo.useOverlay: the working tree read with files from memory, the disk and the index untouched', async () => {
    const s = setup();
    writeFileSync(path.join(s.koine, 'templates/batch-record.md'), 'changed on disk\n');
    const repo = new GitRepo(s.koine, 'casxi-build');
    try {
      repo.useOverlay(new Map([['templates/task-start.md', 'one\ntwo\n'], ['progress/new.md', 'new\n']]));
      const entries = await repo.worktreeEntries();
      expect(entries.filter(e => e.path === 'progress/new.md' || e.path === 'templates/task-start.md').map(e => e.mode)).toEqual(['100644', '100644']);
      expect(entries.at(-1)!.path).toBe('progress/new.md');
      expect(await repo.readWorktreeText('templates/task-start.md')).toBe('one\ntwo\n');
      expect(await repo.readWorktreeText('templates/batch-record.md')).toBe('changed on disk\n');
      const diff = await repo.lineDiff('HEAD');
      expect(diff.files.map(f => f.path).sort()).toEqual(['progress/new.md', 'templates/batch-record.md', 'templates/task-start.md']);
      expect(diff.files.find(f => f.path === 'templates/task-start.md')!.added.map(a => a.text)).toEqual(['one', 'two']);
    } finally {
      repo.close();
    }
    expect(existsSync(path.join(s.koine, 'progress/new.md'))).toBe(false);
    expect(readFileSync(path.join(s.koine, 'templates/task-start.md'), 'utf8')).toBe(PAGES['templates/task-start.md']);
    expect(status(s)).toBe(' M templates/batch-record.md\n');
  });
});

describe('the single record (inventory no 12, 32)', () => {
  it('refused outside 台账 and before the effective day, saying to write two records', async () => {
    const shadow = setup({ state: '影子' });
    const r1 = await tool(shadow, ['record', 'new', 'single', ...SAMPLES.single.argv], { singleFrom: DAY });
    expect(r1.code).toBe(1);
    expect(r1.text).toContain('a single record is written only for a project in 台账 (ADR-0083 decision 13); koine reads 影子');
    expect(r1.text).toContain(`write two records instead: record new start ${T}`);
    const s = setup();
    const r2 = await tool(s, ['record', 'new', 'single', ...SAMPLES.single.argv]);
    expect(r2.code).toBe(1);
    expect(r2.text).toContain('which koine/0.3/A03/T00 has not written yet');
    const r3 = await tool(s, ['record', 'new', 'single', ...SAMPLES.single.argv], { singleFrom: '2026-12-08' });
    expect(r3.text).toContain('from the effective day of S05 on (ADR-0083 decision 20), 2026-12-08');
  });

  it('--freeze writes the start side and 冻结; --complete --frozen compares 冻结 byte for byte and adds the close side', async () => {
    const s = setup();
    const rec = `progress/history/koine/${SAMPLES.single.file}`;
    const file = path.join(s.koine, rec);
    // The draft stage: the close side's codes do not block at --freeze.
    s.answer = { ran: true, errors: [{ level: 'error', code: 'front-matter-required', message: 'frozen is required', src: { repo: 'casxi-build', path: rec } } as Diagnostic], warnings: [], ms: 7, runs: [7], baseline: false };
    const f = await tool(s, ['record', 'new', 'single', ...SAMPLES.single.argv, '--denominators', 'D2=4', '--write'], { singleFrom: DAY });
    expect(f.code, f.text).toBe(0);
    expect(f.text).toContain('not judged at the draft stage (metadata.md 单份记录; the gate\'s own reading is batch 2): front-matter-required');
    expect(f.text).toContain(`\`start ${T} --record ${rec}\` proposes it`);
    expect((await tool(s, ['record', 'new', 'single', T, '--freeze', '--batch', '1'], { singleFrom: DAY })).text).toContain('at --freeze a single record holds the head\'s start side only');
    s.answer = { ran: true, errors: [], warnings: [], ms: 7, runs: [7], baseline: true };
    const frozen = readFileSync(file, 'utf8').replace('### 冻结判据\n\n待填写', '### 冻结判据\n\nD1：写七种记录。');
    writeFileSync(file, frozen);
    git(s.koine, 'checkout', '-q', '-b', 'draft');
    const at = commitFiles(s.koine, {}, 'single: frozen');
    const complete = ['record', 'new', 'single', T, '--complete', '--frozen', `koine@${at.slice(0, 12)}`, '--criteria-checked', 'D1,D2', '--criteria-progress', 'D2=4/4', '--result', 'PASS', '--budget-used', '1', '--reviews', REVIEW];
    const c = await tool(s, [...complete, '--json'], { singleFrom: DAY });
    expect(c.code, c.text).toBe(0);
    const text = printed(c).text;
    const head = readHead(text)!;
    expect(head).toMatchObject({ kind: 'single', date: DAY, baseline: ['koine@abcdef12'], denominators: { D2: 4 }, frozen: `koine@${at.slice(0, 12)}`, batch: 1, closes: true, result: 'PASS' });
    expect(sectionOf(text, '## 冻结')).toBe(sectionOf(frozen, '## 冻结'));
    expect(text).toContain('本批勾选：D1、D2\n\n# 单份记录');
    expect(text).toContain('\n## 本批的改动\n');
    // The reconciler reads a single record's claims from batch 2 on (inventory no 30): the command hands what it reads.
    expect(c.text).toContain('claims: the record carries none');
    // A frozen key is not given again; 冻结 changed after `frozen` is refused.
    expect((await tool(s, [...complete, '--baseline', 'koine@123456789'], { singleFrom: DAY })).code).toBe(2);
    writeFileSync(file, frozen.replace('D1：写七种记录。', 'D1：写八种记录。'));
    const changed = await tool(s, complete, { singleFrom: DAY });
    expect(changed.code).toBe(1);
    expect(changed.text).toContain(`the section 冻结 of ${rec} differs from koine@${at.slice(0, 12)}'s`);
  });

  /** A single record frozen with a data file, committed on a draft branch: its path, file, `frozen` and --complete's argv. */
  async function frozenSingle(s: Setup) {
    const rec = `progress/history/koine/${SAMPLES.single.file}`;
    const f = await tool(s, ['record', 'new', 'single', ...SAMPLES.single.argv, '--artifacts', DATA, '--artifact-rows', `${DATA}=73`, '--artifact-sha256', `${DATA}=${'b'.repeat(64)}`, '--write'], { singleFrom: DAY });
    expect(f.code, f.text).toBe(0);
    git(s.koine, 'checkout', '-q', '-b', 'draft');
    const at = `koine@${commitFiles(s.koine, {}, 'single: frozen').slice(0, 12)}`;
    const complete = ['record', 'new', 'single', T, '--complete', '--frozen', at, '--criteria-checked', 'D1,D2', '--result', 'PASS'];
    return { rec, file: path.join(s.koine, rec), at, complete };
  }
  const DATA = 'progress/data/koine-0.3/x.tsv';

  it('--complete: a frozen data file given again with another value is a usage error, with the same it stays; another file is added (R1-2)', async () => {
    const s = setup();
    const { complete } = await frozenSingle(s);
    const changed = await tool(s, [...complete, '--budget-used', '1', '--reviews', REVIEW, '--artifact-rows', `${DATA}=99`], { singleFrom: DAY });
    expect(changed.code, changed.text).toBe(2);
    expect(changed.text).toContain(`--artifact-rows ${DATA}=99: ${DATA} is a data file frozen with 73 at frozen (ADR-0083 decision 3)`);
    const sha = await tool(s, [...complete, '--budget-used', '1', '--reviews', REVIEW, '--artifact-sha256', `${DATA}=${'c'.repeat(64)}`], { singleFrom: DAY });
    expect(sha.code, sha.text).toBe(2);
    const NEW = 'progress/data/koine-0.3/y.tsv';
    const ok = await tool(s, [...complete, '--budget-used', '1', '--reviews', REVIEW, '--artifacts', `${DATA},${NEW}`, '--artifact-rows', `${DATA}=73`, '--artifact-rows', `${NEW}=5`, '--json'], { singleFrom: DAY });
    expect(ok.code, ok.text).toBe(0);
    expect(readHead(printed(ok).text)).toMatchObject({ artifacts: [DATA, NEW], artifact_rows: { [DATA]: 73, [NEW]: 5 }, artifact_sha256: { [DATA]: 'b'.repeat(64) } });
  });

  it('--complete again after the record is completed: the close side takes the new values, the second section is kept, a start-side key is refused even when the head lacks it (R1-3)', async () => {
    const s = setup();
    const { rec, file, complete } = await frozenSingle(s);
    const first = await tool(s, [...complete, '--budget-used', '1', '--reviews', REVIEW, '--artifacts', 'progress/data/koine-0.3/y.tsv', '--artifact-rows', 'progress/data/koine-0.3/y.tsv=5', '--write'], { singleFrom: DAY });
    expect(first.code, first.text).toBe(0);
    const completed = readFileSync(file, 'utf8');
    expect(completed).toContain('\n## 本批的改动\n\n- 日期：待填写\n');
    writeFileSync(file, completed.replace('## 本批的改动\n\n- 日期：待填写', '## 本批的改动\n\n- 日期：2026-12-07，写了七种记录。'));
    // A second round of review: budget_used and reviews given again, a close-side data file's rows corrected.
    const round2 = `round=2,role=review,commit=koine@abcdef13,verdict=pass,sha256=${'d'.repeat(64)}`;
    const again = await tool(s, [...complete, '--budget-used', '2', '--reviews', REVIEW, '--reviews', round2, '--artifact-rows', 'progress/data/koine-0.3/y.tsv=6', '--write'], { singleFrom: DAY });
    expect(again.code, again.text).toBe(0);
    const text = readFileSync(file, 'utf8');
    const head = readHead(text)!;
    expect(head).toMatchObject({ budget_used: 2, artifact_rows: { [DATA]: 73, 'progress/data/koine-0.3/y.tsv': 6 }, artifacts: [DATA, 'progress/data/koine-0.3/y.tsv'] });
    expect((head.reviews as { round: number }[]).map(r => r.round)).toEqual([1, 2]);
    expect(text).toContain('\n## 本批的改动\n\n- 日期：2026-12-07，写了七种记录。\n');
    expect(sectionOf(text, '## 冻结')).toBe(sectionOf(completed, '## 冻结'));
    // The start side, whatever the worktree's head holds: baseline (there) and context (not there).
    for (const [flag, value] of [['--baseline', 'koine@123456789'], ['--context', 'docs/governance/metadata.md']]) {
      const r = await tool(s, [...complete, '--budget-used', '2', '--reviews', REVIEW, flag, value], { singleFrom: DAY });
      expect(r.code, r.text).toBe(2);
      expect(r.text).toContain(`${flag}: ${flag.slice(2)} is of the start side, which --freeze wrote and which is not changed from frozen on (ADR-0083 decision 3)`);
    }
    expect(status(s)).toBe(` M ${rec}\n`);
  });

  it('--frozen names a commit without the file, or without the section 冻结: refused (inventory no 32)', async () => {
    const s = setup();
    const { rec, file, complete } = await frozenSingle(s);
    const tail = ['--budget-used', '1', '--reviews', REVIEW];
    const main = git(s.koine, 'rev-parse', 'origin/main').trim();
    const before = await tool(s, [...complete.slice(0, 5), '--frozen', `koine@${main.slice(0, 12)}`, ...complete.slice(7), ...tail], { singleFrom: DAY });
    expect(before.code, before.text).toBe(1);
    expect(before.text).toContain(`${rec} is not at koine@${main.slice(0, 12)}: frozen names the commit of the draft pull request that holds the section 冻结`);
    const frozen = readFileSync(file, 'utf8');
    const none = `koine@${commitFiles(s.koine, { [rec]: frozen.replace('## 冻结', '## 草稿') }, 'no section').slice(0, 12)}`;
    writeFileSync(file, frozen);
    const r = await tool(s, [...complete.slice(0, 5), '--frozen', none, ...complete.slice(7), ...tail], { singleFrom: DAY });
    expect(r.code, r.text).toBe(1);
    expect(r.text).toContain(`${rec} at ${none} has no section 冻结`);
  });
});
