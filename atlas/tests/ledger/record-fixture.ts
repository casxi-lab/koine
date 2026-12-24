// The fixture of the `record new` tests (koine/0.3/A03/T00 batch 1): record.test.ts, single-record.test.ts and
// record-extractor.test.ts, which runs the extractor on what the command wrote. koine is an invented repository
// (tests/lib/temp-repo.ts) that holds the live metadata.md and the four templates the command reads, and the files the
// samples' heads name, which the check of the record looks up; the ledger agent is the real one over the in-memory server
// of agent-fixture.ts, asked in-process as in write.test.ts.

import { generateKeyPairSync } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Agent, type AgentDeps, type Answer } from '../../ledger/agent/agent.ts';
import type { MainPages } from '../../ledger/agent/koine-main.ts';
import { Store } from '../../ledger/agent/store.ts';
import type { PlanAt } from '../../ledger/plan.ts';
import { AgentUnreachable, NoAnswer } from '../../ledger/write/client.ts';
import type { Local } from '../../ledger/write/local.ts';
import { run } from '../../ledger/write/main.ts';
import type { Kind } from '../../ledger/write/record.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import { commitFiles, git, initRepo } from '../lib/temp-repo.ts';
import { FakeServer, samplePlan, sampleEffectivity, spec } from './agent-fixture.ts';

export const T = 'koine/0.3/A03/T01';
export const NOW = '2026-12-07T20:00:00Z';
/** NOW's day in America/Los_Angeles. */
export const DAY = '2026-12-07';
export const REVIEW = `round=1,role=review,commit=koine@abcdef12,verdict=pass,sha256=${'a'.repeat(64)}`;
const live = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
/** What the command reads of koine: the live metadata.md and the four templates (RECORD_KINDS; compared in record.test.ts). */
export const PAGES: Record<string, string> = { 'docs/governance/metadata.md': live('docs/governance/metadata.md') };
for (const t of ['templates/task-start.md', 'templates/batch-record.md', 'templates/plan-change-record.md', 'templates/single-record.md']) PAGES[t] = live(t);
/** A record merged into main. */
export const MERGED = `progress/history/koine/${DAY}-a03-t01-batch1.md`;
/** A stage plan of one milestone with `tasks`. */
const plan = (stage: string, milestone: string, tasks: readonly string[]) => [`# ${stage}`, '', '| ID | 名称 | 退出 |', '| --- | --- | --- |', `| ${milestone} | 甲 | 全部 COMPLETE |`, '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |', ...tasks.map(t => `| ${t} | 甲 | — | D1–D4 | — | 2 个 PR |`), ''].join('\n');
/** The files the heads of the samples and of the cases name: the plans that define their tasks, an ADR, two data files. */
const NAMED: Record<string, string> = {
  'plans/koine-0.3.md': plan('koine 0.3', 'koine/0.3/A03', ['koine/0.3/A03/T00', T]), 'plans/krepi-0.1.md': plan('krepi 0.1', 'krepi/0.1/F04', ['krepi/0.1/F04/T08']),
  'docs/decisions/0083-koine-single-record.md': '# ADR-0083：单份记录\n', 'progress/data/koine-0.3/x.tsv': 'a\n1\n', 'progress/data/koine-0.3/y.tsv': 'a\n1\n',
};

const dirs: string[] = [];
/** The invented repositories' directories made since the last call, removed (each test file's afterEach). */
export function removeDirs(): void {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
}

export interface Setup {
  root: string; w: string; koine: string; server: FakeServer; agent: Agent; deps: AgentDeps; local: Local;
}

/**
 * koine (an invented repository at a worktree of koine: `dir` under the worktrees, a worktree of koine's own by default,
 * `koine/krepi-…` one of krepi's), the agent over the in-memory server, and the checkout's reading.
 */
export function setup(o: { state?: LedgerState | null; dir?: string } = {}): Setup {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'rn-')));
  dirs.push(root);
  const w = path.join(root, 'w');
  const koine = path.join(w, o.dir ?? 'koine/0.3-a03-t01-b9');
  for (const d of ['kalyx/f04-t00', '../repos/koine']) mkdirSync(path.join(w, d), { recursive: true });
  initRepo(koine, 'https://github.com/casxi-lab/koine.git');
  commitFiles(koine, { ...PAGES, ...NAMED, [MERGED]: `---\nkind: batch\ntask: ${T}\n---\n\n# b\n` }, 'pages');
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
  return { root, w, koine, server, agent: new Agent(deps), deps, local };
}

export interface Ran { code: number; out: string[]; err: string[]; text: string }

/** The tool in-process from `o.cwd` (default the koine worktree), the agent asked in-process. */
export async function tool(s: Setup, argv: string[], o: { cwd?: string; unreachable?: boolean; singleFrom?: string; now?: string; submit?: 'unreachable' | 'taken' | 'dropped' | ((a: Answer) => Answer); preview?: Answer } = {}): Promise<Ran> {
  const out: string[] = [];
  const err: string[] = [];
  const cwd = o.cwd ?? s.koine;
  const code = await run({
    argv: [...argv, '--koine', s.koine, '--worktrees', s.w], cwd, now: () => o.now ?? NOW, out: l => out.push(l), err: l => err.push(l),
    env: { ATLAS_SESSION_LABEL: 'calculator-12', ATLAS_LEDGER_SOCKET: path.join(s.root, 'sock'), ATLAS_LEDGER_AGENT_USER: '4242' },
    local: async () => s.local,
    ask: async (_o, request) => {
      if (o.unreachable) throw new AgentUnreachable('connect ENOENT (test)');
      if (o.preview && request.op === 'preview') return o.preview;
      // The agent answers the preview, not the write (or the write's answer changed).
      if (o.submit === 'unreachable' && request.op === 'submit') throw new AgentUnreachable('connect ECONNRESET (test)');
      // The write sent and not answered (client.ts NoAnswer), taken by the agent or not (koine/0.3/A05/T08).
      if (request.op === 'submit' && (o.submit === 'taken' || o.submit === 'dropped')) {
        if (o.submit === 'taken') await s.agent.handle(request, realpathSync(cwd));
        throw new NoAnswer('the ledger agent did not answer within 60 s (test)', request);
      }
      const a = await s.agent.handle(request, realpathSync(cwd));
      return typeof o.submit === 'function' && request.op === 'submit' ? o.submit(a) : a;
    },
    readPeer: () => () => ({ uid: 4242, gid: 20, pid: 1 }),
    ...(o.singleFrom ? { singleFrom: o.singleFrom } : {}),
  });
  return { code, out, err, text: [...out, ...err].join('\n') };
}

export const status = (s: Setup) => git(s.koine, 'status', '--porcelain');

/** Each kind with the keys it must have (metadata.md's kind table and key tables) and its file name. */
export const SAMPLES: Record<Kind, { argv: string[]; file: string; title: string }> = {
  start: { argv: [T, '--baseline', 'koine@abcdef12', '--context', 'docs/governance/metadata.md', '--batches', '1=D1,D2', '--batches', '2=D3,D4'], file: `${DAY}-a03-t01-start.md`, title: `开工记录：${T}` },
  batch: { argv: [T, '--batch', '2', '--criteria-checked', 'D1,D2,D3', '--budget-used', '2', '--reviews', REVIEW], file: `${DAY}-a03-t01-batch2.md`, title: `批次记录：${T} 批 2` },
  close: { argv: [T, '--batch', '3', '--criteria-checked', 'D4', '--result', 'PASS', '--budget-used', '3', '--reviews', REVIEW], file: `${DAY}-a03-t01-close.md`, title: `关闭记录：${T}` },
  stop: { argv: [T, '--batch', '3', '--criteria-unchecked', '2'], file: `${DAY}-a03-t01-stop.md`, title: `停止记录：${T} 批 3` },
  decision: { argv: [T, '--batch', '3', '--criteria-unchecked', '1', '--adrs', 'ADR-0083'], file: `${DAY}-a03-t01-decision.md`, title: `决策记录：${T} 批 3` },
  'plan-change': { argv: ['--title', 'A03 拆分', '--slug', 'a03-split', '--tasks', T], file: `${DAY}-a03-split-plan-change.md`, title: '计划变更记录：A03 拆分' },
  single: { argv: [T, '--freeze', '--baseline', 'koine@abcdef12'], file: `${DAY}-a03-t01-single.md`, title: `单份记录：${T}` },
};
