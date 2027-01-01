// The writing tool (koine/0.3/A03/T01 D1 and D3; ledger/write/): the commands of the kinds a session
// writes, previewed, written and refused (inventory no 1–18, 34–36), the drafts an agent hands back
// (no 4), the stale expect (no 2), numbers (no 19–24), DD-203 (no 37), DD-207 (no 38) and the modes
// and the offline cases (no 80–87). The ledger agent is the real one (ledger/agent/agent.ts) over the
// in-memory server of agent-fixture.ts, asked in-process; the socket and its peer check run for real
// in the DD-203 cases (native module). DD-337: the agent's user looked up as a name, and a native module
// that cannot be loaded. What a session in the app reports of its batch, as the board shows it (koine/0.4/A02/T02 case 42). DD-320: the answer file of a decision.answer judged by its key table
// (koine/0.4/A05/T03 D4).

import { execFileSync, spawn } from 'node:child_process';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir, userInfo } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { Agent, type AgentDeps, type Answer } from '../../ledger/agent/agent.ts';
import type { MainPages } from '../../ledger/agent/koine-main.ts';
import { Unreachable } from '../../ledger/agent/server.ts';
import { CwdTimeout, listen, loadPeercred, PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import { Store } from '../../ledger/agent/store.ts';
import { nonconformance } from '../../ledger/import/answers.ts';
import type { PlanAt } from '../../ledger/plan.ts';
import { AgentUnreachable, ask, NoSuchUser, PeerMismatch, uidOf } from '../../ledger/write/client.ts';
import { draftOf, OTHER_COMMANDS, parseArgv, SESSION_KINDS } from '../../ledger/write/forms.ts';
import type { Local } from '../../ledger/write/local.ts';
import { batchWarnings, run, worktreesOf } from '../../ledger/write/main.ts';
import { filled, placeholders, verifyNumbers } from '../../ledger/write/numbers.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import type { LedgerState, PlanView } from '../../shared/ledger/guards.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { board, placeText } from '../../src/board/board.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { core } from '../fixtures/board/sample.ts';
import { answerText, behindHttp, FakeServer, samplePlan, sampleEffectivity, spec, stored } from './agent-fixture.ts';
import { NOTICE_KINDS, PHASES, WAIT_REASONS } from '../../shared/ledger/kinds.ts';
import { viewOn } from '../../ledger/plan.ts';

const A = 'koine/0.3/A03/T01';
const SIG = `${'A'.repeat(86)}==`;
const HEX = 'a'.repeat(40);
const built = existsSync(PEERCRED_PATH);
const dirs: string[] = [];
const servers: net.Server[] = [];
afterEach(() => {
  for (const s of servers.splice(0)) s.close();
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

interface Setup { root: string; w: string; koine: string; server: FakeServer; agent: Agent; deps: AgentDeps; local: Local; online: { agent: boolean } }

/** Worktrees under a new directory, the agent over the in-memory server, and the checkout's reading the tool gets. */
function setup(o: { effectivity?: Record<string, LedgerState>; plan?: PlanView; planAt?: PlanAt } = {}): Setup {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'lw-')));
  dirs.push(root);
  const w = path.join(root, 'w');
  for (const d of ['koine/0.3-a03-t01-b2', 'kalyx/f04-t00', 'kosmo/f08-t00', 'kyto/e00-t03', '../repos/koine']) mkdirSync(path.join(w, d), { recursive: true });
  const effectivity = o.effectivity ?? { koine: '影子', krepi: '影子', kalyx: '台账', kosmo: '已回退' };
  const server = new FakeServer();
  let t = 0;
  let id = 0;
  const deps: AgentDeps = {
    spec, store: new Store(path.join(root, 'state')), server, key: generateKeyPairSync('ed25519').privateKey, worktrees: w,
    plan: o.plan ?? samplePlan({ slots: [A], complete: [A], merged: [A], closed: ['koine'], defined: [A] }),
    effectivity: sampleEffectivity(effectivity), now: () => `2026-12-07T11:${String(t++ % 60).padStart(2, '0')}:00Z`,
    newId: () => `write-test-${String(++id).padStart(6, '0')}`,
    // The cutover commit was imported again (koine/0.3/A05/T02 D2): the mirror's answer.
    mirrored: () => true,
  };
  const planAt: PlanAt = o.planAt ?? { commit: HEX, current: new Map([['koine', '0.3']]), stages: [] };
  const local: Local = {
    pages: { spec, effectivity: new Map(Object.entries(effectivity)), stages: new Map([['koine', '0.3'], ['kalyx', '0.2'], ['kosmo', '0.1'], ['krepi', '0.1']]), plan: planAt } as unknown as MainPages,
    events: server.events,
  };
  return { root, w, koine: path.join(w, 'koine/0.3-a03-t01-b2'), server, agent: new Agent(deps), deps, local, online: { agent: true } };
}

/** Events another writer stored (the start of A made effective, OD-D's lease, OD-D01 asked and answered, a notice from krepi to koine). */
async function seed(s: Setup, mode = 'shadow'): Promise<void> {
  const ev = (type: string, subject: string, payload: Record<string, unknown>, o: Record<string, unknown> = {}) =>
    s.server.inject({ id: `seed-${type}-${subject}`.replace(/[^A-Za-z0-9._:-]/g, '-'), type, project: 'koine', subject, mode, source: 'session', actor: { session: 'project', label: 'seed' }, at: '2026-12-07T10:00:00Z', payload, sig: SIG, ...o });
  ev('claim.propose', A, { claim: 'start', record: 'progress/history/koine/2026-12-06-a03-t01-start.md', values: {} });
  ev('claim.confirm', A, { claim: 'start', record: 'progress/history/koine/2026-12-06-a03-t01-start.md', values: {}, commit: HEX }, { source: 'reconciler', id: 'seed-confirm' });
  ev('id.lease', 'OD-D', { from: 1, to: 10 });
  ev('decision.open', 'OD-D01', { question: 'q', options: ['a'], tasks: [A], criteria: [], asked_by: 'seed' });
  ev('decision.answer', 'OD-D01', { answer: 'a', answered_by: 'owner', file: 'f.json', sha256: 'b'.repeat(64) }, { source: 'transcribed' });
  ev('notice.send', 'krepi', { to: ['koine'], about: 'koine#1', kind: 'consult' }, { project: 'krepi' });
  expect(await s.agent.refresh()).toBe(true);
}

interface Ran { code: number; out: string[]; err: string[]; text: string }

/**
 * The tool run in-process as if from `o.cwd` (its process's working directory; default the koine
 * worktree), with npm's INIT_CWD `o.initCwd`. The agent is asked in-process, with the working directory
 * the socket would read of the tool's process: that same directory (koine/0.3/A05/T03 D3; the socket
 * and the helper run for real in cwd-helper.test.ts).
 */
async function tool(s: Setup, argv: string[], o: { cwd?: string; initCwd?: string; env?: Record<string, string>; unreachable?: boolean; sleep?(ms: number): Promise<unknown>; clock?(): number } = {}): Promise<Ran> {
  const out: string[] = [];
  const err: string[] = [];
  const cwd = o.cwd ?? s.koine;
  const code = await run({
    argv, cwd, ...(o.initCwd ? { initCwd: o.initCwd } : {}), now: () => '2026-12-07T12:00:00Z', out: l => out.push(l), err: l => err.push(l),
    env: { ATLAS_SESSION_LABEL: 'calculator-12', ATLAS_LEDGER_SOCKET: path.join(s.root, 'sock'), ATLAS_LEDGER_AGENT_USER: '4242', ...o.env },
    local: async () => s.local,
    ask: async (_o, request) => {
      if (o.unreachable || !s.online.agent) throw new AgentUnreachable('connect ENOENT (test)');
      return s.agent.handle(request, realpathSync(cwd));
    },
    sleep: o.sleep, clock: o.clock,
    readPeer: () => () => ({ uid: 4242, gid: 20, pid: 1 }),
  });
  return { code, out, err, text: [...out, ...err].join('\n') };
}

const withKoine = (s: Setup, argv: string[]) => [...argv, '--koine', s.koine, '--worktrees', s.w];

describe('each command a session writes: preview, write, refusal (inventory no 1, 5–18, 34–36)', () => {
  it('previews by default (the draft and the guards\' answer, nothing sent), writes with --write, and refuses with the guard\'s reason', async () => {
    const s = setup();
    await seed(s);
    writeFileSync(path.join(s.koine, 'answer.json'), answerText());
    const W = (p: string) => path.join(s.w, p);
    // [command and flags, the type stored, a refused variant and the code it gives]; in this order the state builds up.
    const cases: [string[], string, string[] | undefined, string, string?][] = [
      [['batch.open', A, '--batch', '1', '--criteria', 'D1,D3', '--agents', '1+1+0'], 'batch.open', ['batch.open', A, '--batch', '3', '--criteria', 'D1'], 'batch-not-next'],
      [['batch.phase', A, '--batch', '1', '--phase', 'implementing'], 'batch.phase', ['batch.phase', A, '--batch', '2', '--phase', 'review'], 'batch-not-open'],
      [['wait.set', A, '--reason', 'ci', '--criteria=', '--on', 'koine#1', '--until', 'CI'], 'wait.set', ['wait.set', A, '--reason', 'merge', '--criteria=', '--on', 'x', '--until', 'y'], 'wait-set'],
      [['wait.clear', A, '--reason', 'ci'], 'wait.clear', ['wait.clear', A, '--reason', 'not-a-reason'], 'form-'],
      [['slots.set', '--slots', '2', '--decision', 'OD-D01', '--date', '2026-12-07'], 'slots.set', ['slots.set', '--slots', '2', '--decision', 'OD-D09', '--date', '2026-12-07'], 'decision-unanswered'],
      [['slot.assign', A, '--decision', 'OD-D01'], 'slot.assign', ['slot.assign', A, '--decision', 'OD-D07'], 'decision-unanswered'],
      [['slot.release', A, '--decision', 'OD-D01'], 'slot.release', ['slot.release', A, '--decision', 'OD-D07'], 'decision-unanswered'],
      [['decision.open', 'OD-D02', '--question', 'q, with a comma', '--options', 'a, b', '--options', 'c', '--tasks', A, '--criteria', `${A}#D1`, '--asked-by', 'calculator-12'], 'decision.open',
        ['decision.open', 'OD-D11', '--question', 'q', '--options', 'a', '--tasks', A, '--criteria=', '--asked-by', 'x'], 'number-not-leased'],
      [['decision.answer', 'OD-D02', '--answer', 'c', '--answered-by', 'owner', '--file', 'answer.json'], 'decision.answer', ['decision.answer', 'OD-D05', '--answer', 'a', '--answered-by', 'o', '--file', 'answer.json'], 'decision-not-open'],
      [['task.pause', A, '--decision', 'OD-D01', '--record', 'r'], 'task.pause', ['task.pause', A, '--decision', 'X1', '--record', 'r'], 'form-'],
      [['task.unpause', A, '--file', 'answer.json', '--record', 'r'], 'task.unpause', ['task.unpause', A, '--decision', 'X1', '--record', 'r'], 'form-'],
      [['task.stop', A, '--rule', '50', '--record', 'progress/history/koine/x.md', '--until', '—'], 'task.stop', ['task.stop', 'koine/0.3/A03/T02', '--rule', '50', '--record', 'r', '--until', '—'], 'start-not-effective'],
      [['task.resume', A, '--basis', 'OD-D01'], 'task.resume', ['task.resume', A, '--basis='], 'form-'],
      [['id.lease', 'OD-D', '--from', '11', '--to', '20'], 'id.lease', ['id.lease', 'OD-D', '--from', '21', '--to', '25'], 'lease-size'],
      [['id.return', 'OD-D', '--from', '15', '--to', '20'], 'id.return', ['id.return', 'OD-D', '--from', '3', '--to', '4'], 'not-a-leased-tail'],
      [['id.void', 'OD-D', '--from', '5', '--to', '10'], 'id.void', ['id.void', 'KD', '--from', '1', '--to', '2'], 'other-project-subject'],
      // the findings (发现; no 25–30): DD's lease first, then a finding registered, graded, assigned, noted and transferred
      [['id.lease', 'DD', '--from', '1', '--to', '10'], 'id.lease', undefined, ''],
      [['finding.open', 'DD-01', '--stage', 'koine/0.3', '--date', '2026-12-07', '--severity', '中', '--origin', 'koine/0.3/A03/T01 批 3', '--text', '节导言没有渲染', '--suggestion', '改归 koine/0.3/A03/T01', '--assignees', A], 'finding.open',
        ['finding.open', 'DD-02', '--stage', 'koine/0.3', '--date', '2026-12-07', '--severity', '未分级', '--origin', 'o', '--text', 't', '--suggestion', 's', '--assignees='], 'unclassified'],
      [['finding.grade', 'DD-01', '--severity', '高', '--basis', '复核 1'], 'finding.grade', ['finding.grade', 'DD-09', '--severity', '高', '--basis', 'b'], 'no-such-finding'],
      [['finding.assign', 'DD-01', '--assignees', A, '--basis', 'OD-D01'], 'finding.assign', ['finding.assign', 'DD-01', '--assignees', 'kalyx/0.2/F04/T00', '--basis', 'OD-D01'], 'other-project-task'],
      [['finding.note', 'DD-01', '--text', '补的依据', '--basis', 'koine#1'], 'finding.note', ['finding.note', 'DD-01', '--text', 't', '--basis', '复核时'], 'form-'],
      [['finding.transfer', 'DD-01', '--to', 'krepi,kalyx', '--basis', 'OD-D01', '--to-id', '-,CD-40'], 'finding.transfer', ['finding.transfer', 'DD-01', '--to', 'koine', '--basis', 'b'], 'transfer-to-self'],
      [['notice.send', A, '--to', 'krepi,kalyx', '--about', 'koine#999', '--kind', 'pre-merge'], 'notice.send', ['notice.send', A, '--to', 'krepi', '--about', 'x', '--kind', 'gossip'], 'form-'],
      [['notice.ack', '--notice', '6', '--from', 'koine', '--summary', 'read'], 'notice.ack', ['notice.ack', '--notice', '999', '--from', 'koine', '--summary', 's'], 'no-such-notice'],
      [['start', A, '--record', 'progress/history/koine/2026-12-06-a03-t01-start.md'], 'claim.propose', ['start', 'koine/0.3/A03/T02', '--record', 'progress/history/koine/2026-12-08-a03-t02-start.md'], 'dependencies-incomplete'],
      [['cutover', '--stage', '0.2', '--commit', HEX, '--deadline', '2026-12-20'], 'cutover', ['cutover', '--stage', '0.3', '--commit', HEX, '--deadline', '2026-12-20'], 'effectivity', W('kalyx/f04-t00')],
      [['rollback', '--stage', '0.1', '--commit', HEX], 'rollback', ['rollback', '--stage', '0.1', '--commit', HEX], 'effectivity', W('kosmo/f08-t00')],
    ];
    const covered = new Set<string>();
    for (const [argv, type, bad, code, cwd] of cases) {
      const at = s.server.events.length;
      const preview = await tool(s, withKoine(s, argv), cwd ? { cwd } : {});
      expect(preview.code, `${argv[0]}: ${preview.text}`).toBe(0);
      expect(preview.text).toMatch(new RegExp(`preview ${type.replace('.', '\\.')} `));
      expect(s.server.events.length).toBe(at);
      const written = await tool(s, withKoine(s, [...argv, '--write']), cwd ? { cwd } : {});
      expect(written.code, `${argv[0]} --write: ${written.text}`).toBe(0);
      expect(s.server.events.at(-1)).toMatchObject({ type, seq: at + 1, sig: expect.any(String) });
      if (bad) {
        // A refused variant: from koine's worktree, except cutover and rollback (koine's row is 影子).
        const refused = await tool(s, withKoine(s, [...bad, '--write']), argv[0] === 'cutover' || argv[0] === 'rollback' ? {} : cwd ? { cwd } : {});
        expect(refused.code, `${bad[0]} refused: ${refused.text}`).toBe(1);
        expect(refused.text).toContain(`refused: ${code}`);
        expect(s.server.events.length).toBe(at + 1);
      }
      covered.add(argv[0]);
    }
    // finding.reopen: a DEFERRED finding (the reconciler's defers), the decision answered
    s.server.inject({ id: 'seed-defers', type: 'claim.confirm', project: 'koine', subject: 'DD-01', mode: 'shadow', source: 'reconciler', actor: { session: 'project', label: 'seed' }, at: '2026-12-07T10:00:00Z', payload: { claim: 'finding', record: 'progress/history/koine/2026-12-06-a03-t01-start.md', values: { defers: ['DD-01'] }, commit: HEX }, sig: SIG });
    expect(await s.agent.refresh()).toBe(true);
    const reopen = ['finding.reopen', 'DD-01', '--assignees', A, '--decision', 'OD-D01'];
    expect((await tool(s, withKoine(s, ['finding.reopen', 'DD-01', '--assignees', A, '--decision', 'OD-D09', '--write']))).text).toContain('refused: decision-unanswered');
    expect((await tool(s, withKoine(s, [...reopen, '--write']))).code).toBe(0);
    expect(s.server.events.at(-1)).toMatchObject({ type: 'finding.reopen', payload: { assignees: [A], decision: 'OD-D01' } });
    covered.add('finding.reopen');
    expect([...covered].filter(c => c !== 'start').sort()).toEqual([...SESSION_KINDS].sort());
    // the finding as the tool wrote it: a list given for `to` and `to_id` (one value or a list, T61)
    expect(s.server.events.find(e => e.type === 'finding.transfer')?.payload).toEqual({ to: ['krepi', 'kalyx'], basis: 'OD-D01', to_id: ['-', 'CD-40'] });
    expect(s.server.events.find(e => e.type === 'finding.open')?.payload).toEqual({ stage: 'koine/0.3', date: '2026-12-07', severity: '中', origin: 'koine/0.3/A03/T01 批 3', text: '节导言没有渲染', suggestion: '改归 koine/0.3/A03/T01', assignees: [A] });
    // slots.set carries the stage of the project's row (DD-233); the answer file's SHA-256 is its bytes'.
    expect(s.server.events.find(e => e.type === 'slots.set')?.payload).toMatchObject({ slots: 2, stage: '0.3' });
    expect(s.server.events.find(e => e.type === 'decision.answer' && e.subject === 'OD-D02')).toMatchObject({ source: 'transcribed', payload: { file: 'answer.json', sha256: createHash('sha256').update(answerText()).digest('hex') } });
    expect(s.server.events.find(e => e.type === 'batch.open')?.payload).toEqual({ batch: 1, criteria: ['D1', 'D3'], agents: { writers: 1, reviewers: 1, verifiers: 0 } });
    expect(s.server.events.find(e => e.type === 'decision.open' && e.subject === 'OD-D02')?.payload).toMatchObject({ question: 'q, with a comma', options: ['a, b', 'c'], criteria: [`${A}#D1`] });
  });

  it('slots.set: the preview says the stage N is kept for, and, without --stage, that it is the effectivity table\'s (DD-481)', async () => {
    const s = setup();
    await seed(s);
    const argv = ['slots.set', '--slots', '2', '--decision', 'OD-D01', '--date', '2026-12-07'];
    const taken = await tool(s, withKoine(s, argv));
    expect(taken.code, taken.text).toBe(0);
    expect(taken.text).toContain('0: preview slots.set koine: the guards pass; mode shadow, stage 0.3, expect 0');
    expect(taken.text).toContain('stage 0.3 is taken from the effectivity table (台账生效表): to keep N for another stage, give --stage');
    const given = await tool(s, withKoine(s, [...argv, '--stage', '0.4']));
    expect(given.code, given.text).toBe(0);
    expect(given.text).toContain('mode shadow, stage 0.4, expect 0');
    expect(given.text).not.toContain('is taken from the effectivity table');
  });

  it('fills actor and the agent the rest; a proof session\'s event goes through the project session (no 3)', async () => {
    const s = setup();
    await seed(s);
    const r = await tool(s, withKoine(s, ['task.resume', A, '--basis', 'b', '--write', '--role', 'proof', '--label', 'calculator-77']));
    expect(r.code).toBe(0);
    expect(s.server.events.at(-1)).toMatchObject({ actor: { session: 'project', label: 'calculator-77', role: 'proof' }, at: expect.stringMatching(/^2026-12-07T11:/), mode: 'shadow', source: 'session' });
    const task = await tool(s, withKoine(s, ['task.resume', A, '--basis', 'b', '--write', '--role', 'proof', '--session', 'task']));
    expect(task).toMatchObject({ code: 1 });
    expect(task.text).toContain('refused: proof-not-by-project');
    expect((await tool(s, withKoine(s, ['task.resume', A, '--basis', 'b']), { env: { ATLAS_SESSION_LABEL: '' } })).code).toBe(2);
  });

  it('flags a kind does not have, a missing field and a second subject are usage errors (exit 2); replay and status do not exist (no 87)', async () => {
    const s = setup();
    for (const argv of [['task.resume', A], ['task.resume', A, '--basis', 'b', '--reason', 'x'], ['task.resume', A, 'B', '--basis', 'b'], ['replay'], ['status'], ['record.merged', 'x'], ['genesis', 'koine']]) {
      const r = await tool(s, withKoine(s, argv));
      expect(r.code, argv.join(' ')).toBe(2);
    }
    expect((await tool(s, withKoine(s, ['replay']))).text).toContain('no 87');
    expect([...SESSION_KINDS, ...OTHER_COMMANDS]).not.toContain('replay');
    expect([...SESSION_KINDS, ...OTHER_COMMANDS]).not.toContain('status');
  });
});

describe('every value of a kind\'s enumerations (no 8, 11, 15, 34)', () => {
  it('batch.phase: the 8 phases, with round and edge (no 8)', async () => {
    const s = setup();
    await seed(s);
    expect((await tool(s, withKoine(s, ['batch.open', A, '--batch', '1', '--criteria', 'D1', '--write']))).code).toBe(0);
    for (const phase of PHASES) {
      const extra = phase === 'review' ? ['--round', '1', '--edge', 'out'] : phase === 'fixing' ? ['--round', '1', '--edge', 'back'] : [];
      const r = await tool(s, withKoine(s, ['batch.phase', A, '--batch', '1', '--phase', phase, ...extra, '--write']));
      expect(r.code, `${phase}: ${r.text}`).toBe(0);
      expect(s.server.events.at(-1)?.payload).toEqual({ batch: 1, phase, ...(extra.length ? { round: 1, edge: extra[3] } : {}) });
    }
  });
  it('koine/0.4/A02/T02, case 42: a session in the app writes each phase of its batch once in its worktree, as the task, and the board shows each', async () => {
    const TASK = 'koine/0.4/A01/T00', s = setup({ effectivity: { koine: '台账' }, plan: samplePlan({ slots: [TASK], merged: [TASK] }) }), cwd = path.join(s.w, 'koine/0.4-a01-t00'), atlas = buildAtlas(core), texts: string[] = [];
    mkdirSync(cwd);
    s.server.inject({ id: 'seed-confirm', type: 'claim.confirm', project: 'koine', subject: TASK, mode: 'ledger', source: 'reconciler', actor: { session: 'project', label: 'seed' }, at: '2026-12-07T10:00:00Z', payload: { claim: 'start', record: 'progress/history/koine/2026-12-06-a01-t00-start.md', values: {}, commit: HEX }, sig: SIG });
    await s.agent.refresh();
    for (const phase of PHASES) {
      const more = phase === 'review' || phase === 'verifying' ? ['--round', '1', '--edge', 'out'] : [];
      const argv = phase === 'opened' ? ['batch.open', TASK, '--batch', '1', '--criteria', 'D1', '--agents', '1+1+1', '--note', '依据：koine-20270101T0221Z'] : ['batch.phase', TASK, '--batch', '1', '--phase', phase, ...more];
      const r = await tool(s, withKoine(s, [...argv, '--session', 'task', '--write']), { cwd });
      expect(r.code, `${phase}: ${r.text}`).toBe(0);
      const { events } = s.server, rows = [...board(atlas, { phase: 'live', heard: null, projection: replay(spec, events), spec, recent: { after: 0, events }, topics: {} }).projects.values()].flatMap(p => p.rows ?? []);
      texts.push(placeText({ ...rows.find(x => x.task === TASK), batches: undefined }));
    }
    expect(texts).toEqual(['开了批', '实现中', '第 1 轮审查', '改正中', '核对中', '等你批准', '可以合并', '写记录'].map(x => `第 1 批 · ${x}`));
    expect(s.server.events.slice(1).map(e => [e.type, e.subject])).toEqual(PHASES.map(p => [p === 'opened' ? 'batch.open' : 'batch.phase', TASK]));
  });
  it('wait.set and wait.clear: the 7 reasons a session writes (no 11)', async () => {
    const s = setup();
    await seed(s);
    const written = Object.keys(WAIT_REASONS).filter(k => WAIT_REASONS[k].written);
    expect(written).toHaveLength(7);
    for (const reason of written) {
      const set = await tool(s, withKoine(s, ['wait.set', A, '--reason', reason, '--criteria', 'D1', '--on', 'OD-D01', '--until', '—', '--write']));
      expect(set.code, `${reason}: ${set.text}`).toBe(0);
      expect((await tool(s, withKoine(s, ['wait.clear', A, '--reason', reason, '--write']))).code).toBe(0);
    }
    expect(s.server.events.filter(e => e.type === 'wait.set').map(e => e.payload.reason)).toEqual(written);
    expect((await tool(s, withKoine(s, ['wait.set', A, '--reason', 'not-in-slot', '--criteria=', '--on', 'x', '--until', 'y', '--write']))).text).toContain('refused: form-');
  });
  it('notice.send: the 6 kinds (no 34)', async () => {
    const s = setup();
    for (const kind of NOTICE_KINDS) expect((await tool(s, withKoine(s, ['notice.send', A, '--to', 'krepi', '--about', `koine#${kind}`, '--kind', kind, '--write']))).code, kind).toBe(0);
    expect(s.server.events.map(e => e.payload.kind)).toEqual([...NOTICE_KINDS]);
  });
  it('decision.answer: transcribed from an answer file, path and SHA-256; a correction carries corrects (no 15)', async () => {
    const s = setup();
    await seed(s);
    const file = path.join(s.koine, 'owner-answers.json');
    const item = { header: '样例', question: 'q', options: [{ label: 'a', description: '样例' }, { label: 'b', description: '样例' }], answer: 'a' };
    writeFileSync(file, answerText({ answers: [item] }));
    await tool(s, withKoine(s, ['decision.open', 'OD-D02', '--question', 'q', '--options', 'a', '--options', 'b', '--tasks', A, '--criteria=', '--asked-by', 'x', '--write']));
    const first = await tool(s, withKoine(s, ['decision.answer', 'OD-D02', '--answer', 'a', '--answered-by', 'owner', '--file', 'owner-answers.json', '--write']));
    expect(first.code).toBe(0);
    const seq = s.server.events.at(-1)!.seq;
    expect(s.server.events.at(-1)).toMatchObject({ source: 'transcribed', payload: { file: 'owner-answers.json', sha256: createHash('sha256').update(readFileSync(file)).digest('hex') } });
    // The owner corrected the answer; the file changed; the transcription is corrected by a new event.
    writeFileSync(file, answerText({ answers: [{ ...item, answer: 'b', first_answer: 'a', correction: '2026-12-07T13:00:00Z 重问' }] }));
    expect((await tool(s, withKoine(s, ['decision.answer', 'OD-D02', '--answer', 'b', '--answered-by', 'owner', '--file', 'owner-answers.json', '--write']))).text).toContain('decision-not-open');
    const fixed = await tool(s, withKoine(s, ['decision.answer', 'OD-D02', '--answer', 'b', '--answered-by', 'owner', '--file', 'owner-answers.json', '--corrects', String(seq), '--write']));
    expect(fixed.code, fixed.text).toBe(0);
    expect(s.server.events.at(-1)).toMatchObject({ corrects: seq, payload: { answer: 'b', sha256: createHash('sha256').update(readFileSync(file)).digest('hex') } });
    expect((await tool(s, withKoine(s, ['decision.answer', 'OD-D02', '--answer', 'b', '--answered-by', 'owner', '--file', 'owner-answers.json', '--sha256', '0'.repeat(64)]))).code).toBe(2);
  });
  it('decision.answer from a worktree: the file is the answer file\'s path in the project group\'s artifacts directory, as 事件 writes it (no 15; the D5 trial)', async () => {
    const s = setup();
    await seed(s);
    // The project group: worktrees/ and artifacts/ side by side (s.w is the worktrees' root).
    const artifacts = path.join(s.w, '..', 'artifacts');
    mkdirSync(path.join(artifacts, 'koine-03'), { recursive: true });
    const file = path.join(artifacts, 'koine-03', 'owner-answers-od-d2.json');
    writeFileSync(file, answerText());
    const sum = createHash('sha256').update(readFileSync(file)).digest('hex');
    await tool(s, withKoine(s, ['decision.open', 'OD-D02', '--question', 'q', '--options', 'a', '--tasks', A, '--criteria=', '--asked-by', 'x', '--write']));
    // As the rule writes it, and as a path from the worktree to the same file: both written as the former.
    for (const given of ['koine-03/owner-answers-od-d2.json', '../../../artifacts/koine-03/owner-answers-od-d2.json']) {
      const p = await tool(s, withKoine(s, ['decision.answer', 'OD-D02', '--answer', 'a', '--answered-by', 'owner', '--file', given, '--json']));
      expect(p.code, p.text).toBe(0);
      expect(p.text).toContain('"file": "koine-03/owner-answers-od-d2.json"');
      expect(p.text).toContain(`"sha256": "${sum}"`);
    }
  });
});

describe('decision.answer: the answer file keeps the key table of 负责人的回答文件 (koine/0.4/A05/T03 D4)', () => {
  const FILE = 'koine-03/owner-answers-koine-20261207T1200Z.json';
  const ANSWER = ['decision.answer', 'OD-D02', '--answer', 'a', '--answered-by', 'owner', '--file', FILE];
  const sha = (text: string) => createHash('sha256').update(text).digest('hex');

  /** OD-D02 asked, and `text` as its answer file in the project group's artifacts directory (beside the worktrees). */
  async function asked(text: string): Promise<{ s: Setup; put(t: string): void }> {
    const s = setup();
    await seed(s);
    const open = await tool(s, withKoine(s, ['decision.open', 'OD-D02', '--question', 'q', '--options', 'a', '--options', 'b', '--tasks', A, '--criteria=', '--asked-by', 'x', '--write']));
    expect(open.code, open.text).toBe(0);
    const at = path.join(s.root, 'artifacts', FILE);
    mkdirSync(path.dirname(at), { recursive: true });
    const put = (t: string) => writeFileSync(at, t);
    put(text);
    return { s, put };
  }
  /** The draft a preview printed with --json for the answer file `text`: before the tool judged the file, or before the file changed. */
  function drafted(s: Setup, text: string): string {
    const event = { type: 'decision.answer', subject: 'OD-D02', id: 'draft-od-d02-000001', payload: { answer: 'a', answered_by: 'owner', file: FILE, sha256: sha(text) } };
    writeFileSync(path.join(s.koine, 'draft.json'), JSON.stringify({ ok: true, outcomes: [{ index: 0, status: 'preview', id: event.id, event }] }));
    return 'draft.json';
  }

  it('a file that lacks a key is refused, the key named, by the preview as by --write; nothing is written (DD-320)', async () => {
    const good = (JSON.parse(answerText()) as { answers: unknown[] }).answers[0];
    // without `task`, as kalyx's files were; and without two keys of its second question
    for (const [text, why] of [[answerText({ task: undefined }), 'task missing or not text'], [answerText({ answers: [good, { header: '第二题', answer: 'b' }] }), 'answers item 2 lacks question, options']] as const) {
      const { s } = await asked(text);
      const at = s.server.events.length;
      for (const write of [[], ['--write']]) {
        const r = await tool(s, withKoine(s, [...ANSWER, ...write]));
        expect(r.code, r.text).toBe(1);
        expect(r.text).toContain(why);
        expect(s.server.events.length).toBe(at);
      }
    }
  });

  it('a draft (submit --draft) of a file that lacks a key is refused alike (DD-320)', async () => {
    const text = answerText({ task: undefined });
    const { s } = await asked(text);
    const at = s.server.events.length;
    for (const write of [[], ['--write']]) {
      const r = await tool(s, withKoine(s, ['submit', '--draft', drafted(s, text), ...write]));
      expect(r.code, r.text).toBe(1);
      expect(r.text).toContain('task missing or not text');
      expect(s.server.events.length).toBe(at);
    }
  });

  it('the refusal names the file, the rule\'s section, every key that does not keep the table with its question and option, one to a line, and what to write (as the table has it: DD-547)', async () => {
    const { s, put } = await asked(answerText({ task: undefined, answers: [{ header: '样例', answer: 'a' }, { header: '样例', question: 'q', options: [{ label: 'a', description: '样例' }, { label: 'b' }], answer: 'a' }] }));
    const r = await tool(s, withKoine(s, ANSWER));
    expect([r.code, r.err]).toEqual([1, [`ledger:write: decision.answer OD-D02: the answer file ${FILE} does not keep the key table (docs/governance/metadata.md#负责人的回答文件):`
      + '\n  - task missing or not text\n  - answers item 1 lacks question, options\n  - answers item 2 options item 2 lacks description\nwhat to write:'
      + '\n  task: one task id as text, the main one, or "-" for none; the tasks a question concerns go into that item\'s `tasks`'
      + '\n  answers: a list of at least one, each with `header`, `question`, `options` (a list of `label` and `description`, [] for none) and `answer`']]);
    // no agent is asked: refused, not `nothing was written` (exit 3), while it does not answer
    const off = await tool(s, withKoine(s, [...ANSWER, '--write']), { unreachable: true });
    expect([off.code, off.err]).toEqual([1, r.err]);
    put('{"answer_id": ');
    expect((await tool(s, withKoine(s, ANSWER))).err).toEqual([expect.stringMatching(/does not keep the key table \(.+\):\n {2}- not JSON$/)]);
  });

  it('a file that keeps the table is previewed and written as before, from the command line and from its draft; a converted one may write 原文无 (`source`)', async () => {
    const source = { path: 'koine-03/STATE.md', locator: '第 2 行', sha256: '0'.repeat(64) };
    const none = { header: '样例', question: '原文无', options: [{ label: 'a', description: '原文无' }], answer: 'a' };
    for (const text of [answerText(), answerText({ tool: '原文无', answered_before: '原文无', answers: [none], source })]) {
      const { s } = await asked(text);
      const p = await tool(s, withKoine(s, [...ANSWER, '--json']));
      expect(p.code, p.text).toBe(0);
      writeFileSync(path.join(s.koine, 'draft.json'), p.out.join('\n'));
      const w = await tool(s, withKoine(s, ['submit', '--draft', 'draft.json', '--write']));
      expect(w.code, w.text).toBe(0);
      expect(s.server.events.at(-1)).toMatchObject({ type: 'decision.answer', subject: 'OD-D02', payload: { file: FILE, sha256: sha(text) } });
    }
    const { s } = await asked(answerText({ answers: [none] }));
    // in any other file, what to write for it is told (as krepi's `question` and kalyx's `description`)
    const { err } = await tool(s, withKoine(s, ANSWER));
    expect(err).toEqual([expect.stringContaining('\n  - answers item 1 question 原文无 outside a converted file\n  - answers item 1 options item 1 description 原文无 outside a converted file\nwhat to write:\n  answers: ')]);
    expect(err[0]).toMatch(/\n {2}原文无: .+ `question` is "（负责人主动说的话，没有提问）"; .+ `description` is ""$/);
    const { s: t } = await asked(answerText({ answers: [{ ...none, question: '（负责人主动说的话，没有提问）', options: [{ label: 'a', description: '' }] }] }));
    expect((await tool(t, withKoine(t, ANSWER))).code).toBe(0);
  });

  it('a file with a `source` that lacks its keys is no converted one: judged as a file a session writes, the keys named, and what to write (DD-541)', async () => {
    const none = { header: '样例', question: '原文无', options: [{ label: 'a', description: '样例' }], answer: 'a' };
    const { s, put } = await asked(answerText({ answers: [none], source: {} }));
    const r = await tool(s, withKoine(s, ANSWER));
    expect([r.code, r.err], r.text).toEqual([1, [expect.stringContaining(':\n  - answers item 1 question 原文无 outside a converted file\n  - source lacks path, locator, sha256\nwhat to write:\n')]]);
    expect(r.err[0]).toMatch(/\n {2}source: only a file converted from an older record has it, .+; leave it out of a file you write\n {2}原文无: /);
    put(answerText({ answers: [none], source: { path: 'koine-03/STATE.md', locator: '第 2 行', sha256: '0'.repeat(64) } }));
    expect((await tool(s, withKoine(s, ANSWER))).code).toBe(0);
  });

  it('the corrected file of a correction (`corrects`) is judged as well', async () => {
    const { s, put } = await asked(answerText());
    expect((await tool(s, withKoine(s, [...ANSWER, '--write']))).code).toBe(0);
    const at = s.server.events.length;
    const corrected = [...ANSWER.map(x => (x === 'a' ? 'b' : x)), '--corrects', String(at), '--write'];
    put(answerText({ number: 'OD-D02' }));
    const bad = await tool(s, withKoine(s, corrected));
    expect([bad.code, bad.err]).toEqual([1, [expect.stringContaining(':\n  - number not a list or -\nwhat to write:\n  number: ')]]);
    expect(s.server.events.length).toBe(at);
    put(answerText({ context: '重问之后改选 b' }));
    expect((await tool(s, withKoine(s, corrected))).code).toBe(0);
    expect(s.server.events.at(-1)).toMatchObject({ seq: at + 1, corrects: at, payload: { answer: 'b' } });
  });

  it('a file that is gone, or not the one drafted, is refused (exit 1)', async () => {
    const text = answerText();
    const { s, put } = await asked(text);
    const draft = drafted(s, text);
    expect((await tool(s, withKoine(s, ['submit', '--draft', draft]))).code).toBe(0);
    // it keeps the table, but it is not what was previewed
    const now = answerText({ context: '改过' });
    put(now);
    const changed = await tool(s, withKoine(s, ['submit', '--draft', draft, '--write']));
    expect([changed.code, changed.err]).toEqual([1, [`ledger:write: decision.answer OD-D02: the answer file ${FILE} is not the one drafted: its SHA-256 is ${sha(now)}, the draft's ${sha(text)}; preview decision.answer again`]]);
    rmSync(path.join(s.root, 'artifacts', FILE));
    for (const argv of [['submit', '--draft', draft], ANSWER]) {
      const gone = await tool(s, withKoine(s, argv));
      expect([gone.code, gone.err]).toEqual([1, [expect.stringMatching(new RegExp(`^ledger:write: the answer file ${FILE.replaceAll('.', '\\.')} cannot be read: ENOENT`))]]);
    }
  });

  it('the file of task.pause and task.unpause is not judged', async () => {
    const { s } = await asked('{"answer":"停一下"}\n');
    for (const kind of ['task.pause', 'task.unpause']) {
      const r = await tool(s, withKoine(s, [kind, A, '--file', FILE, '--record', 'r', '--write']));
      expect(r.code, r.text).toBe(0);
      expect(s.server.events.at(-1)).toMatchObject({ type: kind, payload: { file: FILE, sha256: sha('{"answer":"停一下"}\n') } });
    }
  });

  it('the checked-in sample of what the owner said unasked keeps the table and is previewed', async () => {
    const text = readFileSync(new URL('../fixtures/ledger/owner-answers-owner-message.json', import.meta.url), 'utf8');
    expect(nonconformance(JSON.parse(text))).toBe('');
    expect(JSON.parse(text)).toMatchObject({ tool: '对话', answers: [{ question: '（负责人主动说的话，没有提问）', options: [] }] });
    const { s } = await asked(text);
    const r = await tool(s, withKoine(s, ANSWER));
    expect(r.code, r.text).toBe(0);
    expect(r.text).toContain('preview decision.answer OD-D02: the guards pass');
  });
});

describe('a batch opens on its previous record merged, whatever the merge order (no 7)', () => {
  it('batch 2\'s record merged before batch 1\'s: batch 3 opens; with batch 2\'s record unmerged it does not', async () => {
    const records = (paths: [string, number][]): PlanAt => ({
      commit: HEX, current: new Map([['koine', '0.3']]),
      stages: [{ project: 'koine', stage: '0.3', tasks: [{ id: A, queue: 1, deps: [], criteria: ['D1', 'D2', 'D3'] }], records: [
        { path: 'progress/history/koine/2026-12-06-a03-t01-start.md', kind: 'start', task: A, batch: 0 },
        ...paths.map(([p, batch]) => ({ path: p, kind: 'batch', task: A, batch })),
      ] }],
    });
    for (const [plan, code, text] of [
      [records([['progress/history/koine/2026-12-07-a03-t01-batch2.md', 2], ['progress/history/koine/2026-12-07-a03-t01-batch1.md', 1]]), 0, 'preview batch.open'],
      [records([['progress/history/koine/2026-12-07-a03-t01-batch1.md', 1]]), 1, 'refused: record-unmerged'],
    ] as const) {
      // In 台账 the task's events are main's, which the plan view reads.
      const s = setup({ planAt: plan, effectivity: { koine: '台账' } });
      s.deps.plan = (state, events) => viewOn(spec, plan, state, events);
      s.agent = new Agent(s.deps);
      await seed(s, 'ledger');
      for (const b of [1, 2]) s.server.inject({ id: `seed-open-${b}`, type: 'batch.open', project: 'koine', subject: A, mode: 'ledger', source: 'session', actor: { session: 'project', label: 'seed' }, at: '2026-12-07T10:00:00Z', payload: { batch: b, criteria: ['D1'] }, sig: SIG });
      await s.agent.refresh();
      const r = await tool(s, withKoine(s, ['batch.open', A, '--batch', '3', '--criteria', 'D1']));
      expect(r.code, r.text).toBe(code);
      expect(r.text).toContain(text);
    }
  });
});

describe('drafts and the stale expect (no 2, 4)', () => {
  it('a preview printed with --json is a draft: the standard output is the draft alone (the mode on the standard error; the D5 trial); written from it, the stored event is the previewed one', async () => {
    const s = setup();
    await seed(s);
    const p = await tool(s, withKoine(s, ['wait.set', A, '--reason', 'owner-decision', '--criteria', 'D1', '--on', 'OD-D01', '--until', '—', '--json']));
    expect(p.code).toBe(0);
    expect(p.err).toContain('koine: 影子 in the effectivity table, mode shadow');
    // The output as a shell writes it to a file (`> draft.json`), nothing taken off.
    const json = p.out.join('\n');
    writeFileSync(path.join(s.koine, 'draft.json'), json);
    const previewed = (JSON.parse(json) as Answer).outcomes![0].event!;
    expect(s.server.events.length).toBe(6);
    const w = await tool(s, withKoine(s, ['submit', '--draft', 'draft.json', '--write']));
    expect(w.code, w.text).toBe(0);
    const stored = s.server.events.at(-1)!;
    for (const k of ['id', 'type', 'project', 'subject', 'mode', 'source', 'actor', 'payload', 'expect']) expect(stored[k as keyof typeof stored], k).toEqual(previewed[k]);
  });

  it('two writers interleaved: a write refused for a stale expect is previewed again on what the ledger now holds and sent once more', async () => {
    const s = setup();
    await seed(s);
    // Another writer stores an event on A after the agent last read the server.
    const real = s.agent.handle.bind(s.agent);
    let injected = false;
    s.agent.handle = async (req: unknown, cwd: string) => {
      if (!injected && (req as { op?: string }).op === 'submit') {
        injected = true;
        s.server.inject({ id: 'other-writer-1', type: 'task.resume', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: { session: 'project', label: 'other' }, at: '2026-12-07T11:59:00Z', payload: { basis: 'x' }, expect: 2, sig: SIG });
      }
      return real(req, cwd);
    };
    const w = await tool(s, withKoine(s, ['task.resume', A, '--basis', 'b', '--write']));
    expect(w.code, w.text).toBe(0);
    expect(w.text).toContain('refused: server-409');
    expect(w.text).toContain('previewed again');
    expect(s.server.events.slice(-2).map(e => [e.id, e.expect])).toEqual([['other-writer-1', 2], [expect.stringMatching(/^write-test-/), 7]]);
    // When the other writer's event makes the guard refuse, the second preview says so and nothing is sent.
    injected = false;
    s.agent.handle = async (req: unknown, cwd: string) => {
      if (!injected && (req as { op?: string }).op === 'submit') {
        injected = true;
        s.server.inject({ id: 'other-writer-2', type: 'wait.set', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: { session: 'project', label: 'other' }, at: '2026-12-07T11:59:00Z', payload: { reason: 'ci', criteria: [], on: 'x', until: 'y' }, expect: 8, sig: SIG });
      }
      return real(req, cwd);
    };
    const n = s.server.events.length;
    const refused = await tool(s, withKoine(s, ['wait.set', A, '--reason', 'merge', '--criteria=', '--on', 'x', '--until', 'y', '--write']));
    expect(refused.code).toBe(1);
    expect(refused.text).toContain('refused: wait-set');
    expect(s.server.events.length).toBe(n + 1);
  });

  it('the drafts after one stored and not read back, which the agent cannot keep, are not sent: their lines give the agent\'s reason (DD-413)', async () => {
    const s = setup();
    await seed(s);
    // Two previews of A, written to one draft file.
    const preview = async (basis: string) => JSON.parse((await tool(s, withKoine(s, ['task.resume', A, '--basis', basis, '--json']))).out.join('\n')) as Answer;
    const [a, b] = [await preview('a'), await preview('b')];
    writeFileSync(path.join(s.koine, 'draft.json'), JSON.stringify({ ...a, outcomes: [...a.outcomes!, ...b.outcomes!] }));
    // Another writer's event the agent has not read, then homelab stops answering right after the next store.
    s.server.inject({ id: 'other-writer-3', type: 'task.resume', project: 'koine', subject: 'koine/0.3/A05/T01', mode: 'shadow', source: 'session', actor: { session: 'project', label: 'other' }, at: '2026-12-07T11:59:00Z', payload: { basis: 'x' }, sig: SIG });
    const post = s.server.post.bind(s.server);
    s.server.post = async events => {
      const answer = await post(events);
      if (answer.results.some(r => r.status === 201)) s.server.online = false;
      return answer;
    };
    const w = await tool(s, withKoine(s, ['submit', '--draft', 'draft.json', '--write']));
    expect(w.code, w.text).toBe(1);
    expect(w.out).toContain(`  0: stored as seq 8 (${String(a.outcomes![0].id)})`);
    expect(w.out).toContainEqual(expect.stringMatching(/^ {2}1: not sent \(draft 0 was stored as seq 8 and not read back .*could not keep it in its mirror .*send it again when homelab answers\)$/));
    expect(s.server.events.map(e => e.id)).not.toContain(b.outcomes![0].id);
  });
});

describe('numbers (no 16–24)', () => {
  it('take: only with --write; in a shadow trial the number is marked for comparison only (no 19, 85)', async () => {
    const s = setup();
    expect((await tool(s, withKoine(s, ['take', 'OD-D']))).text).toContain('preview: with --write');
    const t = await tool(s, withKoine(s, ['take', 'OD-D', '--write']));
    expect(t.code, t.text).toBe(0);
    expect(t.out.at(-1)).toBe('OD-D01 (shadow: a trial for comparison; it does not go into a record, 三种模式)');
    // The shadow trial lease is in the shadow group: main's leases hold nothing (no 85).
    expect(s.server.events).toMatchObject([{ type: 'id.lease', mode: 'shadow', subject: 'OD-D' }]);
  });

  it('fill: placeholders, one number per label however often written; only where the project writes ledger (no 19)', async () => {
    const s = setup({ effectivity: { koine: '台账', krepi: '影子', kalyx: '台账', kosmo: '已回退' } });
    const rec = path.join(s.koine, 'r.md');
    const text = '# r\n\n- {{OD-D:q1}} and {{OD-D:q2}}; again {{OD-D:q1}}.\n- {{DD:f}}\n';
    writeFileSync(rec, text);
    const p = await tool(s, withKoine(s, ['fill', 'r.md']));
    expect(p.code).toBe(0);
    expect(p.out).toContain('{{OD-D:q1}}: 2 place(s) in r.md');
    expect(readFileSync(rec, 'utf8')).toBe(text);
    const w = await tool(s, withKoine(s, ['fill', 'r.md', '--write']));
    expect(w.code, w.text).toBe(0);
    expect(readFileSync(rec, 'utf8')).toBe('# r\n\n- OD-D01 and OD-D02; again OD-D01.\n- DD-01\n');
    expect(s.server.events.map(e => [e.type, e.subject, e.mode])).toEqual([['id.lease', 'OD-D', 'ledger'], ['id.lease', 'DD', 'ledger']]);
    // In a shadow trial nothing is taken for a record.
    const sh = setup();
    writeFileSync(path.join(sh.koine, 'r.md'), text);
    const refused = await tool(sh, withKoine(sh, ['fill', 'r.md', '--write']));
    expect(refused.code).toBe(1);
    expect(refused.text).toContain('numbers of a shadow trial do not go into a record');
    expect(sh.server.events).toEqual([]);
    expect(placeholders(spec, new Map([['f', '{{XX:a}}']]))).toBeInstanceOf(Error);
    expect(filled(new Map([['f', '{{DD:a}} {{DD:b}}']]), new Map([['DD:a', 'DD-03']])).get('f')).toBe('DD-03 {{DD:b}}');
  });

  it('fill: what is written like a placeholder and is none (a Chinese label, a full-width colon, a lower-case prefix, spaces) is refused with its file and line; nothing taken, no file changed (DD-481)', async () => {
    const s = setup({ effectivity: { koine: '台账', krepi: '影子', kalyx: '台账', kosmo: '已回退' } });
    const texts = { 'a.md': '# a\n\n- {{DD:good}}\n- 见 {{DD:标签}}。\n- {{DD：x}} 与 {{dd:y}}\n', 'b.md': '{{ OD-D: q1 }}\n' };
    for (const [f, text] of Object.entries(texts)) writeFileSync(path.join(s.koine, f), text);
    for (const argv of [['a.md', 'b.md'], ['a.md', 'b.md', '--write'], ['b.md']]) {
      const r = await tool(s, withKoine(s, ['fill', ...argv]));
      expect(r.code, r.text).toBe(1);
      const said = r.err.join('\n');
      for (const at of argv.includes('a.md') ? ['a.md:4: {{DD:标签}}', 'a.md:5: {{DD：x}}', 'a.md:5: {{dd:y}}', 'b.md:1: {{ OD-D: q1 }}'] : ['b.md:1: {{ OD-D: q1 }}']) expect(said).toContain(at);
      expect(said).not.toContain('{{DD:good}}');
    }
    expect(s.server.events).toEqual([]);
    for (const [f, text] of Object.entries(texts)) expect(readFileSync(path.join(s.koine, f), 'utf8')).toBe(text);
    // Not attempts at one: a workflow's expression, no colon, the form as the pages write it.
    writeFileSync(path.join(s.koine, 'c.md'), '${{ matrix.n || a:b }} {{x}} {{ always() }} `{{<prefix>:<label>}}` {{"slots":[]}}\n');
    const none = await tool(s, withKoine(s, ['fill', 'c.md']));
    expect([none.code, none.err], none.text).toEqual([0, []]);
  });

  it('a project in 台账 takes numbers only from its own lease; ADR numbers wait for every project (no 20)', async () => {
    const s = setup({ effectivity: { koine: '台账', krepi: '影子', kalyx: '台账', kosmo: '已回退' } });
    expect((await tool(s, withKoine(s, ['take', 'KD', '--write']))).text).toContain('other-project-subject');
    const adr = await tool(s, withKoine(s, ['take', 'ADR', '--write']));
    expect(adr.code).toBe(1);
    expect(adr.text).toContain('shared-before-all-ledger');
  });

  it('when the lease is used up and homelab unreachable, the tool says 租约用尽 (no 86)', async () => {
    const s = setup();
    s.server.online = false;
    const r = await tool(s, withKoine(s, ['take', 'OD-D', '--write']));
    expect(r.code).toBe(1);
    expect(r.text).toContain('lease-exhausted: 租约用尽');
  });
});

/** A repository with main, a branch and the two numbering precedents. */
function precedentRepo(root: string): { repo: string; git: (...a: string[]) => string } {
  const repo = path.join(root, 'repo');
  mkdirSync(repo);
  const git = (...a: string[]) => execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@x', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@x', GIT_AUTHOR_DATE: '2026-12-07T00:00:00Z', GIT_COMMITTER_DATE: '2026-12-07T00:00:00Z' } });
  const put = (p: string, t: string) => {
    mkdirSync(path.dirname(path.join(repo, p)), { recursive: true });
    writeFileSync(path.join(repo, p), t);
  };
  git('init', '-q', '-b', 'main');
  put('progress/projects/koine-0.1.md', '# koine 0.1\n\n- OD-D53：已决定\n');
  put('docs/decisions/0036-x.md', '# ADR-0036\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'base');
  git('checkout', '-q', '-b', 'topic');
  put('progress/history/koine/2026-11-24-a01-t03-start.md', '# start\n\n- 待负责人决定：OD-D54 (the next free number when drafted)\n');
  put('docs/decisions/0038-kalyx-term.md', '# ADR-0038\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'topic');
  git('checkout', '-q', 'main');
  // Meanwhile another branch merged OD-D54 (koine/0.1/C00/T01 group 2); 0037 stays free.
  put('progress/history/koine/2026-11-24-c00-t01-group2.md', '# group 2\n\n- OD-D54：回答\n');
  git('add', '-A');
  git('commit', '-q', '-m', 'other');
  return { repo, git };
}

describe('id verify and pending (no 21–24)', () => {
  it('the two precedents: OD-D54 taken on main meanwhile → OD-D55; ADR 0038 with 0037 free on main → 0037', async () => {
    const s = setup();
    const { repo } = precedentRepo(s.root);
    const v = await verifyNumbers(new GitRepo(repo), spec, 'topic', 'main');
    expect(v.fresh.map(x => x.token).sort()).toEqual(['ADR-0038', 'OD-D54']);
    expect(v.collisions.map(c => [c.token, c.path, c.message.replace(/.*: take /, 'take ')])).toEqual([
      ['OD-D54', 'progress/history/koine/2026-11-24-a01-t03-start.md', 'take OD-D55'],
      ['ADR-0038', 'docs/decisions/0038-kalyx-term.md', 'take ADR-0037'],
    ]);
    const r = await tool(s, ['id', 'verify', '--rev', 'topic', '--base', 'main', '--koine', repo, '--worktrees', s.w]);
    expect(r.code).toBe(1);
    expect(r.text).toContain('OD-D54 is new here and on main since the branch left it (progress/history/koine/2026-11-24-c00-t01-group2.md:3): take OD-D55');
    expect(r.text).toContain('ADR-0038 leaves ADR-0037 free on main');
  });

  it('the number it names is written as the ledger writes it: FD-06 taken on main meanwhile → FD-07, OD-F08 → OD-F09 (DD-494)', async () => {
    const s = setup();
    const { repo, git } = precedentRepo(s.root);
    const page = '# krino\n\n- FD-06、OD-F08\n';
    for (const [branch, file] of [['topic', 'a'], ['main', 'b']]) {
      git('checkout', '-q', branch);
      writeFileSync(path.join(repo, `progress/projects/krino-${file}.md`), page);
      git('add', '-A');
      git('commit', '-q', '-m', file);
    }
    const v = await verifyNumbers(new GitRepo(repo), spec, 'topic', 'main');
    expect(v.collisions.map(c => c.message.replace(/.*: take /, '')).sort()).toEqual(['ADR-0037', 'FD-07', 'OD-D55', 'OD-F09']);
  });

  it('a number of a project in 台账: told to take one from its lease, not the next after git\'s largest, which the ledger may have given; a project not switched, as before (DD-533)', async () => {
    const s = setup();
    const { repo, git } = precedentRepo(s.root);
    for (const [branch, file] of [['topic', 'a'], ['main', 'b']]) {
      git('checkout', '-q', branch);
      writeFileSync(path.join(repo, `progress/projects/${file}.md`), '# x\n\nFD-06、DD-318\n');
      mkdirSync(path.join(repo, 'plans'), { recursive: true });
      // a number a page writes as an example, git's largest
      writeFileSync(path.join(repo, `plans/${file}.md`), '例：`DD-1000`\n');
      git('add', '-A');
      git('commit', '-q', '-m', file);
    }
    const said = async (effectivity: Record<string, LedgerState>) => {
      s.local = { ...s.local, pages: { ...s.local.pages, effectivity: new Map(Object.entries(effectivity)) } };
      const r = await tool(s, ['id', 'verify', '--rev', 'topic', '--base', 'main', '--koine', repo, '--worktrees', s.w]);
      expect(r.code, r.text).toBe(1);
      return Object.fromEntries(r.out.flatMap(l => {
        const m = /: ((?:[A-Z]+-|OD-[A-Z])\d+) (?:is new here|leaves) .*?: (take .*)$/.exec(l);
        return m ? [[m[1], m[2]]] : [];
      }));
    };
    const lease = (prefix: string) => `take the next number of the lease, \`take ${prefix} --write\``;
    expect.soft(await said({ koine: '台账', krino: '影子' })).toEqual({ 'OD-D54': lease('OD-D'), 'DD-318': lease('DD'), 'DD-1000': lease('DD'), 'FD-06': 'take FD-07', 'ADR-0038': 'take ADR-0037' });
    // ADR's come from the ledger while its five projects all read 台账, whatever the others read
    const five: Record<string, LedgerState> = { koine: '台账', kalyx: '台账', kosmo: '台账', kyto: '台账', krepi: '台账' };
    expect.soft((await said({ ...five, krino: '影子' }))['ADR-0038']).toBe(lease('ADR'));
    // rolled back, a project takes its numbers in git again
    expect(await said({ ...five, koine: '已回退' })).toMatchObject({ 'OD-D54': 'take OD-D55', 'DD-1000': 'take DD-1001', 'ADR-0038': 'take ADR-0037' });
  });

  it('no collision: exit 0', async () => {
    const s = setup();
    const { repo, git } = precedentRepo(s.root);
    git('checkout', '-q', '-b', 'clean', 'main');
    writeFileSync(path.join(repo, 'docs/decisions/0037-y.md'), '# ADR-0037\n');
    git('add', '-A');
    git('commit', '-q', '-m', 'clean');
    const r = await tool(s, ['id', 'verify', '--rev', 'clean', '--base', 'main', '--koine', repo, '--worktrees', s.w]);
    expect(r.code, r.text).toBe(0);
    expect(r.text).toContain('no collision');
  });

  it('a number the ledger has is no collision when the branch and main both use it first: neither is told to take another (DD-426)', async () => {
    const s = setup();
    const { repo, git } = precedentRepo(s.root);
    // A second branch refers to OD-D54, asked in the ledger, as main does since the branch left it.
    git('checkout', '-q', '-b', 'refers', git('merge-base', 'topic', 'main').trim());
    mkdirSync(path.join(repo, 'progress/history/koine'), { recursive: true });
    writeFileSync(path.join(repo, 'progress/history/koine/2026-11-24-a02-t00-start.md'), '# start\n\n照 OD-D54。\n');
    git('add', '-A');
    git('commit', '-q', '-m', 'refers');
    s.local = { ...s.local, ledger: { tip: HEX }, events: [stored(1, 'decision.open', 'OD-D54', { question: 'q', options: ['a'], tasks: [A], criteria: [], asked_by: 'x' }, { mode: 'ledger' })] };
    const r = await tool(s, ['id', 'verify', '--rev', 'refers', '--base', 'main', '--koine', repo, '--worktrees', s.w]);
    expect(r.code, r.text).toBe(0);
    expect(r.text).not.toContain('take OD-D55');
    expect(r.text).toContain('no collision');
    expect(r.text).toContain('origin/ledger read at seq 1: 1 number(s) skipped that the ledger holds (OD-D54)');
    // Not in main's group (nothing registered, or a shadow trial's), or no export to read: reported as git has it.
    for (const [events, says] of [[[], 'origin/ledger read at seq 0: 0 number(s) skipped'], [[{ ...s.local.events[0], mode: 'shadow' }], 'origin/ledger read at seq 1: 0 number(s) skipped'], [undefined, 'origin/ledger is not in the checkout: only git is compared']] as const) {
      const { ledger: _l, ...rest } = s.local;
      s.local = events ? { ...rest, ledger: { tip: HEX }, events: [...events] } : { ...rest, events: [] };
      const old = await tool(s, ['id', 'verify', '--rev', 'refers', '--base', 'main', '--koine', repo, '--worktrees', s.w]);
      expect(old.code, old.text).toBe(1);
      expect(old.text).toContain('OD-D54 is new here and on main since the branch left it (progress/history/koine/2026-11-24-c00-t01-group2.md:3): take OD-D55');
      expect(old.text).toContain(says);
    }
  });

  it('a number the ledger holds as a row imported at the cutover is no collision; a row mirrored from main of a project not cut over is no reason to pass one (DD-426)', async () => {
    const s = setup();
    const { repo, git } = precedentRepo(s.root);
    const page = '# 引用\n\n照 OD-D54 与 DD-318。\n';
    git('checkout', '-q', '-b', 'refers', git('merge-base', 'topic', 'main').trim());
    for (const [branch, file] of [['refers', 'a'], ['main', 'b']]) {
      git('checkout', '-q', branch);
      writeFileSync(path.join(repo, `progress/projects/${file}.md`), page);
      git('add', '-A');
      git('commit', '-q', '-m', file);
    }
    const row = (seq: number, fact: string, id: string) => stored(seq, 'genesis', 'koine', { fact, value: { id, table: 'open' }, location: `koine@${HEX}:progress/projects/koine-0.1.md:1` }, { mode: 'derived', source: 'importer' });
    const rows = [row(1, 'decision.row', 'OD-D54'), row(2, 'finding.row', 'DD-318')];
    const change = (seq: number, type: string) => stored(seq, type, 'koine', { stage: '0.3', commit: HEX, deadline: '2026-12-20' }, { mode: 'ledger' });
    const verify = async (events: LedgerEvent[]) => {
      const v = await verifyNumbers(new GitRepo(repo), spec, 'refers', 'main', events);
      return [v.collisions.map(c => c.token).sort(), v.held.sort()];
    };
    const both = ['DD-318', 'OD-D54'];
    expect(await verify([...rows, change(3, 'cutover')])).toEqual([[], both]);
    expect(await verify(rows)).toEqual([both, []]);
    expect(await verify([...rows, change(3, 'cutover'), change(4, 'rollback')])).toEqual([both, []]);
  });

  it('an ADR number is judged by the ledger\'s floor and leases, and a new ADR file by whether main has it (DD-426)', async () => {
    const s = setup();
    const { repo, git } = precedentRepo(s.root);
    const lease = (seq: number, type: string, from: number, to = from) => stored(seq, type, 'ADR', { from, to }, { mode: 'ledger' });
    const floor = stored(1, 'genesis', 'koine', { fact: 'id.floor', value: { prefix: 'ADR', max: 36 }, location: `koine@${HEX}:docs/decisions/0036-x.md:1` }, { mode: 'derived', source: 'importer' });
    const collisions = async (events: LedgerEvent[], rev = 'topic') => {
      const v = await verifyNumbers(new GitRepo(repo), spec, rev, 'main', events);
      return [v.collisions.filter(c => c.token.startsWith('ADR')).map(c => c.message.replace(/ \(.*/, '')), v.held];
    };
    // The topic's 0038 with 0037 free: leased, it waits for none; not leased, returned or void, as before.
    expect(await collisions([floor, lease(2, 'id.lease', 37), lease(3, 'id.lease', 38)])).toEqual([[], ['ADR-0038']]);
    const gap = 'ADR-0038 leaves ADR-0037 free on main';
    expect(await collisions([floor])).toEqual([[gap], []]);
    for (const type of ['id.return', 'id.void']) expect(await collisions([floor, lease(2, 'id.lease', 38), lease(3, type, 38)]), type).toEqual([[gap], []]);
    // A page of main names 0038, no file there: the topic's file has the number leased, and keeps it.
    writeFileSync(path.join(repo, 'progress/projects/koine-0.3.md'), '# koine 0.3\n\n等 ADR-0038。\n');
    git('add', '-A');
    git('commit', '-q', '-m', 'names 0038');
    expect(await collisions([floor, lease(2, 'id.lease', 38)])).toEqual([[], ['ADR-0038']]);
    expect((await collisions([floor]))[0]).toEqual(['ADR-0038 is new here and on main since the branch left it', gap]);
    // Main has taken 0038 meanwhile: the file is a collision though the number is leased; a branch that only refers to it is none.
    git('checkout', '-q', '-b', 'refers', git('merge-base', 'topic', 'main').trim());
    writeFileSync(path.join(repo, 'progress/projects/koine-0.2.md'), '# koine 0.2\n\n照 ADR-0038。\n');
    git('add', '-A');
    git('commit', '-q', '-m', 'refers');
    git('checkout', '-q', 'main');
    writeFileSync(path.join(repo, 'docs/decisions/0038-other.md'), '# ADR-0038\n');
    git('add', '-A');
    git('commit', '-q', '-m', 'other 0038');
    const leased = [floor, lease(2, 'id.lease', 38)];
    const taken = await collisions(leased);
    expect(taken).toEqual([['ADR-0038 is on main already'], []]);
    expect(await collisions(leased, 'refers')).toEqual([[], ['ADR-0038']]);
    expect(await collisions([{ ...floor, payload: { ...floor.payload, value: { prefix: 'ADR', max: 38 } } }], 'refers')).toEqual([[], ['ADR-0038']]);
    expect((await collisions([floor], 'refers'))[0]).toEqual(['ADR-0038 is new here and on main since the branch left it']);
  });

  it('pending: per record of a branch or a pull request, its claims, those proposed in the ledger, and the new numbers', async () => {
    const s = setup();
    const { repo, git } = precedentRepo(s.root);
    git('checkout', '-q', 'topic');
    const rec = 'progress/history/koine/2026-12-07-a03-t01-batch2.md';
    mkdirSync(path.join(repo, 'progress/history/koine'), { recursive: true });
    writeFileSync(path.join(repo, rec), `---\nkind: batch\ntask: ${A}\nbatch: 2\ncriteria_checked: [D3]\n---\n\n# b\n`);
    git('add', '-A');
    git('commit', '-q', '-m', 'record');
    git('update-ref', 'refs/pull/77/head', 'topic');
    git('remote', 'add', 'origin', repo);
    git('checkout', '-q', 'main');
    s.local = { ...s.local, events: [] };
    s.local.events.push({ seq: 1, id: 'p1', type: 'claim.propose', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: { session: 'project', label: 'x' }, at: '2026-12-07T10:00:00Z', payload: { claim: 'checked', record: rec, values: { criteria_checked: ['D3'] } } } as never);
    for (const argv of [['pending', '--rev', 'topic'], ['pending', '--pr', '77']]) {
      const r = await tool(s, [...argv, '--base', 'main', '--koine', repo, '--worktrees', s.w]);
      expect(r.code, r.text).toBe(0);
      expect(r.text).toContain(`claims checked ${A} {"criteria_checked":["D3"]}`);
      expect(r.text).toContain('proposed in the ledger (shadow), not yet confirmed: checked koine/0.3/A03/T01 (seq 1)');
      expect(r.text).toMatch(/new numbers: .*OD-D54 \(progress\/history\/koine\/2026-11-24-a01-t03-start\.md:3\)/);
    }
    expect((await tool(s, ['pending', '--pr', '77', '--rev', 'x', '--koine', repo, '--worktrees', s.w])).code).toBe(2);
  });
});

describe('DD-203: the socket\'s peer is the agent\'s user before anything is sent (no 37)', () => {
  it.skipIf(!built)('the agent\'s uid: the request goes; another uid: disconnected, nothing sent, exit 4', { timeout: 20_000 }, async () => {
    const d = realpathSync(mkdtempSync(path.join(tmpdir(), 'lp-')));
    dirs.push(d);
    const sock = path.join(d, 's');
    const s0 = setup();
    const got: unknown[] = [];
    const readPeer = loadPeercred(PEERCRED_PATH);
    // The peer's working directory is not what this case is about: a stand-in for the helper (cwd-helper.test.ts has it for real).
    const peer = { started: () => 's', cwd: async () => s0.koine };
    servers.push(await listen({ path: sock, owner: process.getuid!(), readPeer, peer, handle: async r => (got.push(r), { ok: true, rejected: [] }) }));
    expect(await ask({ socket: sock, agentUid: process.getuid!(), readPeer }, { op: 'flush' })).toEqual({ ok: true, rejected: [] });
    expect(got).toHaveLength(1);
    await expect(ask({ socket: sock, agentUid: process.getuid!() + 1, readPeer }, { op: 'flush' })).rejects.toBeInstanceOf(PeerMismatch);
    await new Promise(r => setTimeout(r, 100));
    expect(got).toHaveLength(1);
    await expect(ask({ socket: path.join(d, 'none'), agentUid: process.getuid!(), readPeer }, { op: 'flush' })).rejects.toBeInstanceOf(AgentUnreachable);
    // Through the tool: exit 4, and the reason.
    const s = setup();
    const out: string[] = [];
    const code = await run({
      argv: withKoine(s, ['task.resume', A, '--basis', 'b', '--write']), cwd: s.koine, now: () => '2026-12-07T12:00:00Z', out: l => out.push(l), err: l => out.push(l),
      env: { ATLAS_SESSION_LABEL: 'x', ATLAS_LEDGER_SOCKET: sock, ATLAS_LEDGER_AGENT_USER: String(process.getuid!() + 1) }, local: async () => s.local,
    });
    expect(code).toBe(4);
    expect(out.join('\n')).toMatch(/runs as uid [0-9]+, not the ledger agent's [0-9]+; disconnected, nothing was sent/);
    expect(got).toHaveLength(1);
  });
});

describe('DD-337: the agent\'s user and the native module, where the tool and the rollback take them', () => {
  /** `uidOf(user)` in a process of its own (tsx), with `env`: what it printed and what reached its standard error. */
  function uidIn(dir: string, user: string, env: Record<string, string> = {}): Promise<{ status: number | null; stdout: string; stderr: string }> {
    const script = path.join(dir, 'uid.ts');
    writeFileSync(script, [
      `import { uidOf } from ${JSON.stringify(new URL('../../ledger/write/client.ts', import.meta.url).href)};`,
      'try {',
      '  process.stdout.write(String(uidOf(process.env.DD337_USER ?? "")));',
      '} catch (e) {',
      '  process.stdout.write(`${(e as Error).constructor.name}: ${(e as Error).message}`);',
      '}',
    ].join('\n'));
    const tsx = fileURLToPath(new URL('../../node_modules/.bin/tsx', import.meta.url));
    return new Promise((resolve, reject) => {
      const child = spawn(tsx, [script], { env: { ...process.env, DD337_USER: user, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
      let stdout = '';
      let stderr = '';
      child.stdout.setEncoding('utf8').on('data', (x: string) => (stdout += x));
      child.stderr.setEncoding('utf8').on('data', (x: string) => (stderr += x));
      child.on('error', reject);
      child.on('close', status => resolve({ status, stdout, stderr }));
    });
  }

  it('a user is looked up as a name (`id -u -- <user>`), never as an option of id; a uid or a usage error, and id\'s own error stays in', { timeout: 60_000 }, async () => {
    // `id -u -n` prints the user's name (a NaN uid, so every check failed), `id -u --` this user's uid
    expect(() => uidOf('-n')).toThrow(NoSuchUser);
    expect(() => uidOf('--')).toThrow(NoSuchUser);
    expect(uidOf(userInfo().username)).toBe(process.getuid!());
    expect(uidOf('root')).toBe(0);
    const s = setup();
    for (const user of ['-n', '--']) {
      const r = await tool(s, withKoine(s, ['task.resume', A, '--basis', 'b']), { env: { ATLAS_LEDGER_AGENT_USER: user } });
      expect(r.code, r.text).toBe(2);
      expect(r.err).toContain(`ledger:write: no user ${user}`);
    }
    // In a process of its own: what id says of an option it does not know is not passed on.
    const d = realpathSync(mkdtempSync(path.join(tmpdir(), 'lu-')));
    dirs.push(d);
    const x = await uidIn(d, '-x');
    expect(x.stderr).toBe('');
    expect(x.stdout).toBe('NoSuchUser: no user -x');
    // An id that answers what is not a uid (found first on PATH): no uid, a usage error.
    mkdirSync(path.join(d, 'bin'));
    writeFileSync(path.join(d, 'bin', 'id'), '#!/bin/sh\necho not-a-uid\n', { mode: 0o755 });
    const odd = await uidIn(d, 'root', { PATH: `${path.join(d, 'bin')}:${process.env.PATH ?? ''}` });
    expect(odd.stderr).toBe('');
    expect(odd.stdout).toBe('NoSuchUser: no uid for user root: id answered "not-a-uid"');
  });

  it('the native module that cannot be loaded (not built): a usage error, exit 2, that says how to build it; no stack, nothing sent', async () => {
    const s = setup();
    const missing = path.join(s.root, 'not-built', 'peercred.node');
    for (const write of [false, true]) {
      const asked: unknown[] = [];
      const err: string[] = [];
      const code = await run({
        argv: withKoine(s, ['task.resume', A, '--basis', 'b', ...(write ? ['--write'] : [])]), cwd: s.koine, now: () => '2026-12-07T12:00:00Z', out: () => undefined, err: l => err.push(l),
        env: { ATLAS_SESSION_LABEL: 'x', ATLAS_LEDGER_SOCKET: path.join(s.root, 'sock'), ATLAS_LEDGER_AGENT_USER: String(process.getuid!()) }, local: async () => s.local,
        ask: async (_o, request) => (asked.push(request), { ok: true, outcomes: [], rejected: [] }),
        // the default, loadPeercred(PEERCRED_PATH), where nothing is built
        readPeer: () => loadPeercred(missing),
      });
      expect(code, err.join('\n')).toBe(2);
      expect(err.join('\n')).toMatch(/^ledger:write: the native module atlas\/native\/peercred cannot be loaded \(.*peercred\.node.*\): build it with `npm run -s native:build` in atlas\/; nothing was sent$/);
      expect(err.join('\n')).not.toMatch(/\n\s+at /);
      expect(asked).toEqual([]);
    }
  });
});

describe('DD-207: a batch open is compared with the latest merged record that writes batches (no 38)', () => {
  const stage = (batches?: Record<string, string[]>): PlanAt => ({
    commit: HEX, current: new Map([['koine', '0.3']]),
    stages: [{ project: 'koine', stage: '0.3', tasks: [{ id: A, queue: 1, deps: [], criteria: ['D1', 'D2', 'D3'] }], records: [
      { path: 'progress/history/koine/2026-12-06-a03-t01-start.md', kind: 'start', task: A, batch: 0, batches: { 1: ['D2'], 2: ['D3'] } },
      { path: 'progress/history/koine/2026-12-07-a03-t01-batch1.md', kind: 'batch', task: A, batch: 1, ...(batches ? { batches } : {}) },
    ] }],
  });
  it('the same criteria: no warning; others: a warning, and the event is still written', async () => {
    const s = setup({ planAt: stage() });
    await seed(s);
    const same = await tool(s, withKoine(s, ['batch.open', A, '--batch', '1', '--criteria', 'D2']));
    expect(same.err.filter(l => l.startsWith('warning'))).toEqual([]);
    const other = await tool(s, withKoine(s, ['batch.open', A, '--batch', '1', '--criteria', 'D1,D3', '--write']));
    expect(other.code).toBe(0);
    expect(other.err).toContain(`warning: ${A}: batch 1 opens with D1,D3; the latest record that writes batches gives D2 (DD-207)`);
    expect(s.server.events.at(-1)?.type).toBe('batch.open');
  });
  it('a later record that writes batches is the one read (batch 1\'s record moved D3 to batch 3)', async () => {
    const s = setup({ planAt: stage({ 2: ['D1'], 3: ['D3'] }) });
    await seed(s);
    await tool(s, withKoine(s, ['batch.open', A, '--batch', '1', '--criteria', 'D2', '--write']));
    const r = await tool(s, withKoine(s, ['batch.open', A, '--batch', '2', '--criteria', 'D3']));
    expect(r.err).toContain(`warning: ${A}: batch 2 opens with D3; the latest record that writes batches gives D1 (DD-207)`);
  });
  it('after a stopped batch: compared with the criteria it left, as the 下一步 item gives them, and the warning names the stop (DD-411, OD-D637; koine/0.3/A05/T07 D3)', () => {
    const [k] = stage().stages;
    const stop = { path: 'progress/history/koine/2026-12-07-a03-t01-stop.md', kind: 'stop', task: A, batch: 1, unchecked: 1 };
    const local = { pages: { plan: { stages: [{ ...k, records: [k.records[0], stop] }] } } } as unknown as Parameters<typeof batchWarnings>[0];
    const open = (batch: number, criteria: string[]) => batchWarnings(local, [{ type: 'batch.open', subject: A, payload: { batch, criteria } }]);
    expect(open(2, ['D2'])).toEqual([]);
    expect(open(3, ['D3'])).toEqual([]);
    expect(open(2, ['D3'])).toEqual([`${A}: batch 2 opens with D3; the latest record that writes batches gives D2, moved on by the stop of batch 1 (DD-207)`]);
    expect(open(4, ['D3'])).toEqual([`${A}: the latest record that writes batches gives no batch 4, moved on by the stop of batch 1 (DD-207)`]);
  });
  it('after an ordinary batch that left a criterion: compared with the next batch\'s and that one, and the warning names the batch it comes from (DD-459; koine/0.4/A01/T01 D4)', () => {
    const [k] = stage().stages;
    const one = { path: 'progress/history/koine/2026-12-07-a03-t01-batch1.md', kind: 'batch', task: A, batch: 1, unchecked: 1 };
    const local = { pages: { plan: { stages: [{ ...k, records: [k.records[0], one] }] } } } as unknown as Parameters<typeof batchWarnings>[0];
    const open = (batch: number, criteria: string[]) => batchWarnings(local, [{ type: 'batch.open', subject: A, payload: { batch, criteria } }]);
    expect(open(2, ['D2', 'D3'])).toEqual([]);
    expect(open(2, ['D3'])).toEqual([`${A}: batch 2 opens with D3; the latest record that writes batches gives D2,D3, with what batch 1 left unchecked (DD-207)`]);
    expect(open(3, ['D3'])).toEqual([`${A}: the latest record that writes batches gives no batch 3 (DD-207)`]);
  });
});

describe('modes and offline (no 80–87)', () => {
  it('the mode is the effectivity table\'s: no row, preview only; 影子 and 已回退 shadow; 台账 ledger (no 83)', async () => {
    const s = setup();
    await seed(s);
    const kyto = await tool(s, withKoine(s, ['task.resume', 'kyto/0.1/E00/T03', '--basis', 'b', '--write']), { cwd: path.join(s.w, 'kyto/e00-t03') });
    expect(kyto.code).toBe(1);
    expect(kyto.text).toContain('kyto has no row in the effectivity table: preview only');
    expect((await tool(s, withKoine(s, ['task.resume', A, '--basis', 'b']))).out[0]).toBe('koine: 影子 in the effectivity table, mode shadow');
    expect((await tool(s, withKoine(s, ['task.resume', 'kosmo/0.1/F08/T00', '--basis', 'b']), { cwd: path.join(s.w, 'kosmo/f08-t00') })).out[0]).toBe('kosmo: 已回退 in the effectivity table, mode shadow');
    const k = await tool(s, withKoine(s, ['task.resume', 'kalyx/0.2/F04/T00', '--basis', 'b', '--write']), { cwd: path.join(s.w, 'kalyx/f04-t00') });
    expect(k.out[0]).toBe('kalyx: 台账 in the effectivity table, mode ledger');
    expect(s.server.events.at(-1)).toMatchObject({ project: 'kalyx', mode: 'ledger' });
  });

  it('writes events only: no page of the old format, nothing twice (no 84)', async () => {
    const s = setup();
    await seed(s);
    execFileSync('git', ['init', '-q'], { cwd: s.koine });
    const before = execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: s.koine, encoding: 'utf8' });
    const n = s.server.events.length;
    expect((await tool(s, withKoine(s, ['task.resume', A, '--basis', 'b', '--write']))).code).toBe(0);
    expect(execFileSync('git', ['status', '--porcelain', '--untracked-files=all'], { cwd: s.koine, encoding: 'utf8' })).toBe(before);
    expect(s.server.events.length).toBe(n + 1);
  });

  it('homelab unreachable: the agent queues, the tool reports what waits; posted later, a refused one is reported (no 80)', async () => {
    const s = setup();
    await seed(s);
    s.server.online = false;
    const q = await tool(s, withKoine(s, ['wait.set', A, '--reason', 'ci', '--criteria=', '--on', 'x', '--until', 'y', '--write']));
    expect(q.code).toBe(0);
    expect(q.text).toContain('queued');
    expect(q.text).toContain('1 event(s) of this project wait in the agent\'s queue');
    // With --json the standard output stays the draft alone; what waits is said on the standard error (the D5 trial).
    const j = await tool(s, withKoine(s, ['wait.clear', A, '--reason', 'ci', '--json']));
    expect((JSON.parse(j.out.join('\n')) as Answer).waiting).toBe(1);
    expect(j.err.join('\n')).toContain('1 event(s) of this project wait in the agent\'s queue');
    // Meanwhile another writer set a wait on A: posting later, the queued one is refused and reported.
    s.server.online = true;
    s.server.inject({ id: 'other-wait', type: 'wait.set', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: { session: 'project', label: 'o' }, at: '2026-12-07T11:59:00Z', payload: { reason: 'merge', criteria: [], on: 'x', until: 'y' }, expect: 2, sig: SIG });
    const f = await tool(s, withKoine(s, ['flush']));
    expect(f.text).toMatch(/refused when posted later: wait\.set koine\/0\.3\/A03\/T01 \(write-test-[0-9]+\): wait-set/);
    expect(f.text).not.toContain('wait in the agent\'s queue');
  });

  it('an option the ledger agent or the site does not know yet: the preview says so and what to do meanwhile, and nothing is written without it (koine/0.4/A02/T00)', async () => {
    const s = setup();
    await seed(s);
    const n = s.server.events.length, old = JSON.parse(readFileSync(new URL('../fixtures/ledger/older-agent.json', import.meta.url), 'utf8')) as { spec: typeof spec };
    const open = ['batch.open', A, '--batch', '1', '--criteria', 'D1', '--agents', '1+1+0'], ask = ['decision.open', 'OD-D02', '--question', 'q', '--options', 'a', '--tasks', A, '--criteria=', '--asked-by', 'x'];
    const says = (key: string, instead: string) => `  the ledger agent or the site is still of a version that does not know \`${key}\` (atlas/deploy/README.md, deployment item 27). Until it is replaced: ${instead}`;
    const tiers = says('tiers', 'leave --tiers out and write the tiers in --note, as before');
    const agent = s.agent;
    s.agent = new Agent({ ...s.deps, spec: old.spec });
    for (const [argv, words] of [
      [[...open, '--tiers', '强+中+-'], tiers],
      [[...open, '--command', 'cmd-20270115T081500Z-1a2b3c4d'], says('command', 'leave --command out')],
      [[...ask, '--earlier', 'koine-20261224T0435Z'], says('earlier', 'leave --earlier out')],
    ] as const) {
      for (const more of [[], ['--write'], ['--json']]) {
        const r = await tool(s, withKoine(s, [...argv, ...more]));
        expect([r.code, r.err.filter(l => l.includes('is still of a version'))], more.join()).toEqual([1, [words]]);
      }
    }
    // The agent is new and the site is not: at once, and of an event that waited for homelab.
    s.agent = agent;
    const post = s.server.post.bind(s.server);
    s.server.post = async events => (s.server.online ? { status: 400, results: [{ index: 0, status: 400, error: 'payload has an unknown key tiers' }], seq: n, hash: String(s.server.events.at(-1)!.hash) } : post(events));
    expect((await tool(s, withKoine(s, [...open, '--tiers', '强+中+-', '--write']))).err).toContain(tiers);
    s.server.online = false;
    expect((await tool(s, withKoine(s, [...open, '--tiers', '强+中+-', '--write']))).code).toBe(0);
    s.server.online = true;
    expect((await tool(s, withKoine(s, ['flush']))).err).toEqual([expect.stringMatching(/^refused when posted later: batch\.open .*unknown key tiers/), tiers]);
    expect(s.server.events).toHaveLength(n);
  });

  it('the agent unreachable: why, exit 3, nothing written; the preview is local, on the exported events (no 81)', async () => {
    const s = setup();
    await seed(s);
    s.local = { ...s.local, events: [...s.server.events], ledger: { tip: HEX, at: '2026-12-07T10:05:00Z' } };
    const n = s.server.events.length;
    const p = await tool(s, withKoine(s, ['wait.set', A, '--reason', 'ci', '--criteria=', '--on', 'x', '--until', 'y']), { unreachable: true });
    expect(p.code).toBe(0);
    expect(p.text).toContain('the ledger agent does not answer: connect ENOENT (test)');
    expect(p.text).toContain('local preview on origin/ledger at seq 6, exported at 2026-12-07T10:05:00Z');
    expect(p.text).toMatch(/preview wait\.set koine\/0\.3\/A03\/T01: the guards pass; mode shadow, expect 2/);
    const w = await tool(s, withKoine(s, ['wait.set', A, '--reason', 'ci', '--criteria=', '--on', 'x', '--until', 'y', '--write']), { unreachable: true });
    expect(w.code).toBe(3);
    expect(w.text).toContain('nothing was written');
    expect(s.server.events.length).toBe(n);
    // No socket given: the preview is local too, and --write is a usage error.
    expect((await tool(s, withKoine(s, ['task.resume', A, '--basis', 'b']), { env: { ATLAS_LEDGER_SOCKET: '' } })).code).toBe(0);
    expect((await tool(s, withKoine(s, ['task.resume', A, '--basis', 'b', '--write']), { env: { ATLAS_LEDGER_SOCKET: '' } })).code).toBe(2);
  });

  it('the local preview too names the commit of main it judges on, in a refusal that rests on main\'s plan or records (DD-546)', async () => {
    const s = setup();
    await seed(s);
    s.local = { ...s.local, pages: { ...s.local.pages, commit: HEX }, events: [...s.server.events] };
    const r = await tool(s, withKoine(s, ['batch.open', A, '--batch', '3', '--criteria', 'D1']), { unreachable: true });
    expect([r.code, r.text], r.text).toEqual([1, expect.stringMatching(/refused: [a-z-]+: .* \(judged on koine main a{8}\)$/m)]);
  });

  it('outside a worktree: drafts of no task are not judged and wait under their project, written from its worktree (no 82)', async () => {
    const s = setup();
    const outside = path.join(s.root, 'repos/koine');
    const send = ['notice.send', 'koine', '--project', 'koine', '--to', 'krepi', '--about', 'koine#1', '--kind', 'consult'];
    const p = await tool(s, withKoine(s, send), { cwd: outside });
    expect(p.code).toBe(0);
    expect(p.text).toContain('in no worktree');
    expect(p.text).toContain('waits unjudged and unsigned until the writing tool runs in a worktree of koine');
    expect((await tool(s, withKoine(s, [...send, '--write']), { cwd: outside })).text).toContain('queued');
    expect(s.server.events).toEqual([]);
    expect((await tool(s, withKoine(s, ['flush']))).code).toBe(0);
    expect(s.server.events).toMatchObject([{ type: 'notice.send', project: 'koine' }]);
  });
});

describe('a request sent and not answered (DD-427; koine/0.3/A05/T08 D1 (b), D3)', () => {
  const CLEAR = ['wait.clear', A, '--reason', 'ci'];
  /** The ids of the fact's events in the ledger. */
  const cleared = (s: Setup) => s.server.events.filter(e => e.type === 'wait.clear').map(e => String(e.id));

  /** How a request gets no answer: handled and the client left waiting, read and never handled, or handled and the connection ended. */
  type How = 'taken' | 'dropped' | 'closed';

  /**
   * The agent behind a socket of its own, asked through the tool's client. `silence(how, op)`: the requests of `op` get no
   * answer from then on; the promise is of the first of them handled. A request carries its `how` itself and only one left
   * waiting has a short time limit, so nothing depends on which comes first, the limit or the agent. `before` runs as a
   * request is made; `uid` is the peer's.
   */
  async function onSocket(s: Setup) {
    const o = {
      sock: path.join(s.root, 'sock'), seen: [] as unknown[], uid: (_q: Record<string, unknown>) => 4242, before: (_q: Record<string, unknown>): void => undefined,
      how: (_q: Record<string, unknown>): How | undefined => undefined, handled: (): void => undefined,
    };
    const silence = (how?: How, op?: string): Promise<void> => {
      o.how = q => (op === undefined || q.op === op ? how : undefined);
      return new Promise(r => (o.handled = r));
    };
    const server = net.createServer(c => {
      let buf = '';
      c.setEncoding('utf8').on('error', () => undefined).on('data', (x: string) => {
        buf += x;
        if (!buf.endsWith('\n')) return;
        const { how, ...q } = JSON.parse(buf) as Record<string, unknown> & { how?: How };
        o.seen.push(q.op);
        if (how === 'dropped') return;
        void s.agent.handle(q, realpathSync(s.koine)).then(a => {
          if (how) o.handled();
          if (how !== 'taken') c.end(how === 'closed' ? '' : `${JSON.stringify(a)}\n`);
        });
      });
    });
    servers.push(server);
    await new Promise<void>(r => server.listen(o.sock, r));
    const cli = async (argv: string[], cwd = s.koine): Promise<Ran> => {
      const out: string[] = [];
      const err: string[] = [];
      const code = await run({
        argv: withKoine(s, argv), cwd, now: () => '2026-12-07T12:00:00Z', out: l => out.push(l), err: l => err.push(l), local: async () => s.local,
        env: { ATLAS_SESSION_LABEL: 'calculator-12', ATLAS_LEDGER_SOCKET: o.sock, ATLAS_LEDGER_AGENT_USER: '4242' },
        ask: (c, q) => {
          o.before(q);
          const how = o.how(q);
          return ask({ ...c, readPeer: () => ({ uid: o.uid(q), gid: 20, pid: 1 }), timeoutMs: how === 'taken' || how === 'dropped' ? 200 : 60_000 }, how ? { ...q, how } : q);
        },
        readPeer: () => () => ({ uid: 4242, gid: 20, pid: 1 }),
      });
      return { code, out, err, text: [...out, ...err].join('\n') };
    };
    return { o, cli, silence, stop: () => new Promise<void>(r => server.close(() => r())) };
  }
  /** What a session does with the report: told nothing was written, it runs the command again; else it looks for the ids given, and sends those not stored again with them. */
  const again = (s: Setup, r: Ran): string[] | undefined => {
    if (r.text.includes('nothing was written')) return [];
    const id = /^ {2}wait\.clear \S+, id (\S+)$/m.exec(r.text)![1];
    return s.server.events.some(e => e.id === id) ? undefined : ['--id', id];
  };

  it('taken and stored, the client gone before an answer: not "nothing was written"; done as the report says, and even sent again, the fact is in the ledger once (design rows 4, 9)', async () => {
    const s = setup();
    await seed(s);
    const { o, cli, silence } = await onSocket(s);
    const taken = silence('taken', 'submit');
    const w = await cli([...CLEAR, '--write']);
    await taken;
    expect(cleared(s)).toHaveLength(1);
    expect.soft(w.code).toBe(5);
    expect.soft(w.text).not.toContain('nothing was written');
    expect.soft(w.err.join('\n')).toContain(`ledger:write: no answer: the ledger agent on ${o.sock} did not answer within 0.2 s. The request was sent, and the agent may have taken it: these may be stored, or wait in its queue:\n  wait.clear ${A}, id ${cleared(s)[0]}\n`);
    void silence();
    const next = again(s, w);
    if (next) await cli([...CLEAR, ...next, '--write']);
    expect(cleared(s)).toHaveLength(1);
    // sent again all the same: the server holds the id, and no new id is given to it
    const r = await cli([...CLEAR, '--id', cleared(s)[0], '--write']);
    expect(r.code, r.text).toBe(0);
    expect(r.err).toEqual([`the ledger holds the id ${cleared(s)[0]} already, seq 7, and it is this event: sent before, it is written, nothing to do`]);
    expect(cleared(s)).toHaveLength(1);
  });

  it('read by the agent and never handled: sent again with the id the report gives, it is stored once, under that id (DD-427, seq 7993)', async () => {
    const s = setup();
    await seed(s);
    const { cli, silence } = await onSocket(s);
    void silence('dropped', 'submit');
    const w = await cli([...CLEAR, '--write']);
    expect(w.code, w.text).toBe(5);
    expect(cleared(s)).toEqual([]);
    void silence();
    const next = again(s, w)!;
    const r = await cli([...CLEAR, ...next, '--write']);
    expect(r.code, r.text).toBe(0);
    expect(cleared(s)).toEqual([next[1]]);
  });

  it('a draft file sent again keeps its ids, stored before or not, stale or not: `submit --draft` as the report says', async () => {
    const s = setup();
    await seed(s);
    const { o, cli, silence } = await onSocket(s);
    const draft = async (file: string, argv: string[]) => {
      writeFileSync(path.join(s.koine, file), (await cli([...argv, '--json'])).out.join('\n'));
      return ['submit', '--draft', path.join(s.koine, file), '--write'];
    };
    const stored = await draft('stored.json', CLEAR);
    void silence('closed', 'submit');
    const w = await cli(stored);
    expect.soft(w.code, w.text).toBe(5);
    expect.soft(w.text).toContain('gave no answer. The request was sent');
    expect.soft(w.text).toContain('Not found, and nothing waiting: the same `submit --draft <file> --write`, the file as it is but for the drafts found (it keeps the ids); an id the ledger holds is refused, not stored again.');
    void silence();
    const same = await cli(stored);
    expect.soft(same.code, same.text).toBe(0);
    expect.soft(cleared(s)).toHaveLength(1);
    // not stored, and its expect stale by the time it is sent again: previewed again under the same id
    const lost = await draft('lost.json', ['task.resume', A, '--basis', 'b']);
    void silence('dropped', 'submit');
    expect.soft((await cli(lost)).code).toBe(5);
    void silence();
    o.before = q => {
      if (q.op !== 'submit') return;
      o.before = () => undefined;
      s.server.inject({ id: 'other-writer-9', type: 'task.resume', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: { session: 'project', label: 'other' }, at: '2026-12-07T11:59:00Z', payload: { basis: 'x' }, expect: s.server.events.length, sig: SIG });
    };
    const r = await cli(lost);
    expect(r.code, r.text).toBe(0);
    expect(r.text).toContain('the expect was stale: previewed again');
    const id = (JSON.parse(readFileSync(path.join(s.koine, 'lost.json'), 'utf8')) as Answer).outcomes![0].id;
    expect(s.server.events.filter(e => e.type === 'task.resume').map(e => e.id)).toEqual(['other-writer-9', id]);
  });

  it('a preview not answered hands nothing over: exit 3, nothing written; `take` and `flush` have no ids to give; outside a worktree the tool gives them', async () => {
    const s = setup();
    await seed(s);
    const { o, cli, silence } = await onSocket(s);
    const n = s.server.events.length;
    const previewed = silence('taken', 'preview');
    const p = await cli([...CLEAR, '--write']);
    await previewed;
    expect(p.code, p.text).toBe(3);
    expect(p.err.at(-1)).toBe(`ledger:write: nothing was written: the ledger agent on ${o.sock} did not answer within 0.2 s`);
    await expect(ask({ socket: path.join(s.root, 'none'), agentUid: 4242, readPeer: () => ({ uid: 4242, gid: 20, pid: 1 }) }, { op: 'submit' })).rejects.toThrow(/does not answer: ENOENT; nothing was sent$/);
    expect(s.server.events.length).toBe(n);
    for (const [op, argv, then] of [['flush', ['flush'], 'run `flush` again'], ['take', ['take', 'OD-D', '--write'], '`take` again gives the next number; one taken without an answer goes unused']] as const) {
      const handled = silence('taken', op);
      const r = await cli([...argv]);
      await handled;
      expect(r.code, r.text).toBe(5);
      expect(r.err.at(-1)).toBe(`ledger:write: no answer: the ledger agent on ${o.sock} did not answer within 0.2 s. The request was sent, and the agent may have done it: ${then}`);
    }
    // outside a worktree: the draft waits unsigned under the id the tool gave, sent again under it once at most
    const send = ['notice.send', 'koine', '--project', 'koine', '--to', 'krepi', '--about', 'koine#1', '--kind', 'consult', '--write'];
    const outside = path.join(s.root, 'repos/koine');
    const real = s.agent.handle.bind(s.agent);
    s.agent.handle = async (q: unknown) => real(q, outside);
    const taken = silence('taken', 'submit');
    const w = await cli(send, outside);
    await taken;
    expect(w.code, w.text).toBe(5);
    const id = /^ {2}notice\.send koine, id (\S+)$/m.exec(w.text)![1];
    void silence();
    // the report's first step, `flush`, is of a worktree of the draft's project: refused here, it signs the draft there (review 1 R1-3)
    expect.soft(w.text).toContain('In a worktree of koine, run `ledger:write flush` until it answers (it signs and sends the drafts that wait, and says what still waits and what was refused; outside a worktree it is refused); then look for each id in the export');
    expect((await cli(['flush'], outside)).text).toContain('refused: not-in-worktree');
    expect((await cli([...send, '--id', id], outside)).code).toBe(0);
    s.agent.handle = real;
    // it waits twice; signed while homelab is down, both are posted when it is back, and the second is refused: it says what the
    // id is (the refusal keeps no payload to compare)
    s.server.online = false;
    expect((await cli(['flush'])).text).toContain('2 event(s) of this project wait');
    s.server.online = true;
    const f = await cli(['flush']);
    expect(f.code, f.text).toBe(0);
    expect(s.server.events.filter(e => e.type === 'notice.send' && e.project === 'koine').map(e => e.id)).toEqual([id]);
    expect(f.err).toHaveLength(2);
    expect(f.err[1]).toBe(`  the ledger holds the id ${id} already, seq 7: notice.send koine {"to":["krepi"],"about":"koine#1","kind":"consult"}. The same payload, and the same project, mode, \`note\` and \`corrects\` (\`git fetch origin ledger && git grep -F ${id} origin/ledger -- :/events\`): sent before, it is written, nothing to do. Otherwise this one was NOT written: write it without \`--id\`, or without the \`id\` in the draft file`);
  });

  /** The server's own words for an id it holds (deploy/atlas_server/ledger.py `_checked`), which name the seq. */
  const serverWords = (s: Setup): void => {
    const post = s.server.post.bind(s.server);
    s.server.post = async events => {
      const a = await post(events);
      for (const r of a.results) if (r.error === 'id already stored with other content') r.error = `id ${String(events[0].id)} is already the id of seq ${s.server.events.find(e => e.id === events[0].id)!.seq} with other content`;
      return a;
    };
  };

  it('an id the ledger holds: the same event is written before (exit 0), another is NOT written, one the export does not show is told with both cases (review 1 R1-1)', async () => {
    const s = setup();
    await seed(s);
    serverWords(s);
    const { cli } = await onSocket(s);
    const file = path.join(s.koine, 'd.json');
    const submit = ['submit', '--draft', file, '--write'];
    const cmd = ['task.resume', A, '--basis', 'first fact'];
    writeFileSync(file, (await cli([...cmd, '--json'])).out.join('\n'));
    expect((await cli(submit)).text).toContain('stored as seq 7');
    const id = String(s.server.events.at(-1)!.id);
    const held = `the ledger holds the id ${id} already, seq 7`;
    const notWritten = 'this one was NOT written: write it without `--id`, or without the `id` in the draft file';
    const same = await cli(submit);
    expect.soft(same.code, same.text).toBe(0);
    expect.soft(same.err).toEqual([`${held}, and it is this event: sent before, it is written, nothing to do`]);
    // the draft edited, its id kept; the same payload with another note; the id of another type's event
    writeFileSync(file, readFileSync(file, 'utf8').replace('first fact', 'a second fact'));
    const edited = await cli(submit);
    expect.soft(edited.code, edited.text).toBe(1);
    expect.soft(edited.err).toEqual([`${held}, another event (payload): task.resume ${A} {"basis":"first fact"}. So ${notWritten}`]);
    const noted = await cli([...cmd, '--id', id, '--note', 'n', '--write']);
    expect.soft(noted.code, noted.text).toBe(1);
    expect.soft(noted.err).toEqual([expect.stringContaining(`${held}, another event (note): `)]);
    const other = await cli(['task.resume', A, '--basis', 'x', '--id', 'seed-confirm', '--write']);
    expect.soft(other.code, other.text).toBe(1);
    expect.soft(other.err).toEqual([expect.stringMatching(/^the ledger holds the id seed-confirm already, seq 2, another event \(type, payload\): claim\.confirm \S+ \{.*\}\. So this one was NOT written: /)]);
    // the checkout's export ends before seq 7: not decided, both cases told
    s.local = { ...s.local, events: s.server.events.slice(0, 6) };
    const unknown = await cli([...cmd, '--id', id, '--write']);
    expect.soft(unknown.code, unknown.text).toBe(1);
    expect.soft(unknown.err).toEqual([`${held}, which this checkout's export does not show yet: read it with \`git fetch origin ledger && git grep -F ${id} origin/ledger -- :/events\`. The same type, project, subject, mode, payload, \`note\` and \`corrects\`: sent before, it is written, nothing to do. Otherwise ${notWritten}`]);
    expect(s.server.events.slice(6).map(e => e.payload)).toEqual([{ basis: 'first fact' }]);
    // as it says: without the id, the second fact is written
    const d = JSON.parse(readFileSync(file, 'utf8')) as { outcomes: { event: { id?: string } }[] };
    delete d.outcomes[0].event.id;
    writeFileSync(file, JSON.stringify(d));
    expect((await cli(submit)).code).toBe(0);
    expect(s.server.events.slice(6).map(e => e.payload)).toEqual([{ basis: 'first fact' }, { basis: 'a second fact' }]);
    // the ids of events with the fact's type and payload, each another in one field only
    s.local = { ...s.local, events: s.server.events };
    for (const [field, value] of [['project', 'krepi'], ['subject', 'koine/0.3/A03/T02'], ['mode', 'ledger'], ['corrects', 7]] as const) {
      s.server.inject({ id: `other-${field}`, type: 'task.resume', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: { session: 'project', label: 'other' }, at: '2026-12-07T11:59:00Z', payload: { basis: 'first fact' }, sig: SIG, [field]: value });
      const n = s.server.events.length;
      const r = await cli([...cmd, '--id', `other-${field}`, '--write']);
      expect.soft(r.code, `${field}: ${r.text}`).toBe(1);
      expect.soft(r.err, field).toEqual([`the ledger holds the id other-${field} already, seq ${n}, another event (${field}): task.resume ${field === 'subject' ? value : A} {"basis":"first fact"}. So ${notWritten}`]);
      expect.soft(s.server.events.length, field).toBe(n);
    }
  });

  it('several drafts, the agent lost after the first was written: the report names what is written and what is left, never "nothing was written" nor exit 3 (review 1 R1-2)', async () => {
    const cases = [
      ['the second preview is not answered', 'preview', 'taken', 1], ['the second write is not sent', 'submit', undefined, 1], ['the second write is not answered', 'submit', 'dropped', 5],
    ] as const;
    for (const [name, op, how, code] of cases) {
      const s = setup();
      await seed(s);
      serverWords(s);
      const { o, cli } = await onSocket(s);
      const file = path.join(s.koine, 'two.json');
      const outcomes = [];
      for (const c of [['notice.send', 'koine', '--to', 'krepi', '--about', 'koine#1', '--kind', 'consult'], ['task.resume', A, '--basis', 'b']]) {
        outcomes.push(...(JSON.parse((await cli([...c, '--json'])).out.join('\n')) as Answer).outcomes!);
      }
      writeFileSync(file, JSON.stringify({ outcomes }));
      // another writer makes the second draft's expect stale as it is posted
      const post = s.server.post.bind(s.server);
      let raced = false;
      s.server.post = async events => {
        if (!raced && events[0].type === 'task.resume') {
          raced = true;
          s.server.inject({ id: 'other-writer-9', type: 'task.resume', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: { session: 'project', label: 'other' }, at: '2026-12-07T11:59:00Z', payload: { basis: 'x' }, expect: 2, sig: SIG });
        }
        return post(events);
      };
      let n = 0;
      const second = (q: Record<string, unknown>) => q.op === op && ++n === 2;
      if (how) o.how = q => (second(q) ? how : undefined);
      else {
        o.before = q => {
          if (second(q)) throw new AgentUnreachable('connect ENOENT (test); nothing was sent');
        };
      }
      const r = await cli(['submit', '--draft', file, '--write']);
      expect.soft(r.code, `${name}: ${r.text}`).toBe(code);
      expect.soft(r.text, name).not.toContain('nothing was written');
      const [first, left] = outcomes.map(x => x.id);
      const said = r.err.at(-1)!;
      if (code === 1) {
        expect.soft(said, name).toMatch(/^ledger:write: only part of the drafts was written: /);
        expect.soft(said, name).toContain(`\nWritten or queued:\n  0: notice.send koine, id ${first}: stored as seq 7\nNot written:\n  1: task.resume ${A}, id ${left}\nOnce the agent answers, send those not written with the same`);
      } else {
        expect.soft(said, name).toContain(`may be stored, or wait in its queue:\n  task.resume ${A}, id ${left}\nDo not write`);
        expect.soft(said, name).toContain(`\nWritten or queued before that, to be taken out of the file too:\n  0: notice.send koine, id ${first}: stored as seq 7`);
      }
      // done as it says: what is left is written, each fact once
      o.how = () => undefined;
      o.before = () => undefined;
      // the whole file: the first is written before, and the one after it is still to be sent
      const whole = await cli(['submit', '--draft', file, '--write']);
      expect.soft(whole.code, whole.text).toBe(1);
      expect.soft(whole.err.at(-1), name).toBe(`the ledger holds the id ${first} already, seq 7, and it is this event: sent before, it is written, nothing to do; the drafts after it were not sent: send the file again without it and those before it`);
      writeFileSync(file, JSON.stringify({ outcomes: outcomes.slice(1) }));
      expect.soft((await cli(['submit', '--draft', file, '--write'])).code, name).toBe(0);
      expect.soft(s.server.events.slice(6).map(e => e.id), name).toEqual([first, 'other-writer-9', left]);
    }
  });

  it('guard: a write not sent (no socket, a peer of another uid) reports why and writes nothing, exit 3 and 4, as before (design row 10)', async () => {
    const s = setup();
    await seed(s);
    const { o, cli, stop } = await onSocket(s);
    const n = s.server.events.length;
    // the peer is another user's by the time the write connects
    o.uid = q => (q.op === 'submit' ? 4243 : 4242);
    const other = await cli([...CLEAR, '--write']);
    expect(other.code, other.text).toBe(4);
    expect(other.err).toEqual([`ledger:write: the process on ${o.sock} runs as uid 4243, not the ledger agent's 4242; disconnected, nothing was sent`]);
    // the socket is gone by the time the write connects: the agent answered the preview and stopped
    o.uid = () => 4242;
    const real = s.agent.handle.bind(s.agent);
    let stopped: Promise<void> | undefined;
    s.agent.handle = async (q: unknown, cwd: string) => {
      const a = await real(q, cwd);
      stopped = stop();
      return a;
    };
    const gone = await cli([...CLEAR, '--write']);
    await stopped;
    expect(gone.code, gone.text).toBe(3);
    expect(gone.err).toEqual([expect.stringMatching(/^ledger:write: nothing was written: the ledger agent's socket \S+ does not answer: (ENOENT|ECONNREFUSED)(; nothing was sent)?$/)]);
    expect(o.seen).toEqual(['preview', 'preview']);
    expect(s.server.events.length).toBe(n);
  });

  it('guard: the agent answering in time, a write says what it said before, stale expect and new id included (design row 10)', async () => {
    const s = setup();
    await seed(s);
    const { cli } = await onSocket(s);
    const mode = 'koine: 影子 in the effectivity table, mode shadow';
    expect(await cli([...CLEAR, '--write'])).toMatchObject({ code: 0, err: [], out: [
      mode, `  0: preview wait.clear ${A}: the guards pass; mode shadow, expect 2, id write-test-000001`, '  0: stored as seq 7 (write-test-000001)',
    ] });
    // homelab down: queued
    s.server.online = false;
    expect(await cli([...CLEAR, '--write'])).toMatchObject({ code: 0, err: [], out: [
      mode, `  0: preview wait.clear ${A}: the guards pass; mode shadow, expect 7, id write-test-000002`,
      '  0: queued (write-test-000002): homelab is not reachable; the agent posts it when it is', '1 event(s) of this project wait in the agent\'s queue; it posts them when homelab answers',
    ] });
    s.server.online = true;
    // another writer's event between the preview and the write: previewed again under a new id, and stored
    const post = s.server.post.bind(s.server);
    let raced = false;
    s.server.post = async events => {
      if (!raced && events[0].id === 'write-test-000003') {
        raced = true;
        s.server.inject({ id: 'other-writer-8', type: 'task.resume', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: { session: 'project', label: 'other' }, at: '2026-12-07T11:59:00Z', payload: { basis: 'x' }, expect: 8, sig: SIG });
      }
      return post(events);
    };
    expect(await cli([...CLEAR, '--write'])).toMatchObject({ code: 0, err: ['the expect was stale: previewed again on what the ledger holds now'], out: [
      mode, `  0: preview wait.clear ${A}: the guards pass; mode shadow, expect 8, id write-test-000003`, '  0: refused: server-409: expect 8 is stale: 9',
      `  0: preview wait.clear ${A}: the guards pass; mode shadow, expect 9, id write-test-000004`, '  0: stored as seq 10 (write-test-000004)',
    ] });
  });
});

describe('an event that may be stored is not said to be refused (koine/0.3/A05/T10 D2; DD-460)', () => {
  const INTERNAL: Answer = { ok: false, code: 'internal', reason: 'internal error', rejected: [] };
  const CMD = ['task.resume', A, '--basis', 'b', '--write'];
  /** The agent fails on `op`, once it did it (`after`) or before; the socket then answers `internal` (ledger/agent/socket.ts). */
  function fails(s: Setup, op: string, after: boolean): () => void {
    const real = s.agent.handle.bind(s.agent);
    s.agent.handle = async (q: unknown, cwd: string) => {
      if ((q as Record<string, unknown>).op !== op) return real(q, cwd);
      if (after) await real(q, cwd);
      return INTERNAL;
    };
    return () => (s.agent.handle = real);
  }
  const resumed = (s: Setup) => s.server.events.filter(e => e.type === 'task.resume').map(e => String(e.id));

  it('a submit answered internal, its event stored or not: exit 5, with the id, how to look for it and how to send it again; done so, it is in the ledger once', async () => {
    for (const after of [true, false]) {
      const s = setup();
      await seed(s);
      const mend = fails(s, 'submit', after);
      const w = await tool(s, withKoine(s, CMD));
      mend();
      expect(w.code, w.text).toBe(5);
      expect(w.text).not.toMatch(/refused:|nothing was written/);
      const id = /^ {2}task\.resume \S+, id (\S+)$/m.exec(w.text)![1];
      expect(resumed(s)).toEqual(after ? [id] : []);
      expect(w.err).toEqual([[
        'ledger:write: the ledger agent answered internal (internal error): it failed on the request and does not say how far it went. These may be stored, or wait in its queue:',
        `  task.resume ${A}, id ${id}`,
        'Do not write them again under new ids: what is stored would be in the ledger twice. Once the agent answers `ledger:write flush` (it says what waits, and what was refused when posted later), look for each id in the export, which holds a stored event within half a minute:',
        '  git fetch origin ledger && git grep -F <id> origin/ledger -- :/events',
        'Found: it is written, nothing to do. Not found, and nothing waiting: the same command with `--id <id>`; an id the ledger holds is refused, not stored again.',
      ].join('\n')]);
      expect((await tool(s, withKoine(s, [...CMD, '--id', id]))).code).toBe(0);
      expect(resumed(s)).toEqual([id]);
    }
  });

  it('a file of three drafts, the agent failing at the second: the text says to take those found out of the file first; done so, each is in the ledger once', async () => {
    const s = setup();
    await seed(s);
    const file = path.join(s.koine, 'three.json');
    const drafts = ['a', 'b', 'c'].map((basis, i) => ({ type: 'task.resume', subject: A, payload: { basis }, id: `three-00000${i}` }));
    const save = (ds: unknown[]) => writeFileSync(file, JSON.stringify({ outcomes: ds.map(event => ({ status: 'preview', event })) }));
    save(drafts);
    const real = s.agent.handle.bind(s.agent);
    // the first two are stored; the answer to the second makes the agent fail, and the third is not sent
    s.agent.handle = async (q: unknown, cwd: string) => {
      const r = q as { op: string; events: unknown[] };
      if (r.op !== 'submit') return real(q, cwd);
      await real({ ...r, events: r.events.slice(0, 2) }, cwd);
      return INTERNAL;
    };
    const w = await tool(s, withKoine(s, ['submit', '--draft', file, '--write']));
    s.agent.handle = real;
    expect(w.code, w.text).toBe(5);
    expect(w.text).toContain('Not found, and nothing waiting: the same `submit --draft <file> --write`, the file as it is but for the drafts found (it keeps the ids); first take out of the file those of its 3 drafts that are found: at one the ledger holds, the drafts after it are not sent, or none of them; an id the ledger holds is refused, not stored again.');
    for (const d of drafts) expect(w.text).toContain(`\n  task.resume ${A}, id ${d.id}\n`);
    const found = resumed(s);
    expect(found).toEqual(['three-000000', 'three-000001']);
    save(drafts.filter(d => !found.includes(d.id)));
    expect((await tool(s, withKoine(s, ['submit', '--draft', file, '--write']))).code).toBe(0);
    expect(resumed(s)).toEqual(drafts.map(d => d.id));
  });

  it('posted and not answered to the end: queued, with the id, that the server may hold it, and not to write it again; exit 0; in the ledger once, nothing refused later', async () => {
    const s = setup();
    await seed(s);
    const h = await behindHttp(s.server);
    try {
      s.agent = new Agent({ ...s.deps, server: h.server });
      const real = s.agent.handle.bind(s.agent);
      // what the agent throws on, the socket answers `internal` (ledger/agent/socket.ts)
      s.agent.handle = (q: unknown, cwd: string) => real(q, cwd).catch(() => INTERNAL);
      h.o.cut = 'closes';
      const w = await tool(s, withKoine(s, CMD));
      h.o.cut = 'whole';
      h.later();
      // then as a session does on what it is told: refused, it writes the event again; queued, it lets the agent post
      const then = await tool(s, withKoine(s, w.code === 0 ? ['flush'] : CMD));
      expect({ code: w.code, err: w.err, then: [then.code, then.err], ledger: resumed(s) }).toEqual({ code: 0, err: [], then: [0, []], ledger: ['write-test-000001'] });
      expect(w.out.slice(2)).toEqual([
        '  0: queued (write-test-000001): sent, and the ledger server did not send the whole of its answer: terminated; the server may have stored it already. The agent reads the ledger again when homelab answers, and takes it out of its queue, or posts it when it is not there: do not write it again under a new id',
        '1 event(s) of this project wait in the agent\'s queue; it posts them when homelab answers',
      ]);
      // one cut off again, and the next one waits without having been sent, as before
      h.o.cut = 'closes';
      expect((await tool(s, withKoine(s, CMD))).out).toContainEqual(expect.stringMatching(/^ {2}0: queued \(write-test-000002\): sent, and /));
      expect((await tool(s, withKoine(s, CMD))).out).toContain('  0: queued (write-test-000003): homelab is not reachable; the agent posts it when it is');
      expect(resumed(s)).toEqual(['write-test-000001', 'write-test-000002']);
      h.o.cut = 'whole';
      h.later();
      const f = await tool(s, withKoine(s, ['flush']));
      expect([f.code, f.err, f.out.slice(1)]).toEqual([0, [], []]);
      expect(resumed(s)).toEqual(['write-test-000001', 'write-test-000002', 'write-test-000003']);
    } finally {
      await h.stop();
    }
  });

  it('kept: a guard\'s refusal exits 1 as refused; the other commands\' internal is said as before', async () => {
    const s = setup();
    await seed(s);
    const g = await tool(s, withKoine(s, ['slot.assign', A, '--decision', 'OD-D07', '--write']));
    expect([g.code, g.text.includes('refused: decision-unanswered')]).toEqual([1, true]);
    // refused by the guards at the write, the preview having passed
    const real = s.agent.handle.bind(s.agent);
    const wait = ['wait.set', A, '--reason', 'ci', '--criteria', 'D1', '--on', 'x', '--until', 'y', '--write'];
    s.agent.handle = async (q: unknown, cwd: string) => {
      if ((q as Record<string, unknown>).op === 'submit') s.server.inject({ id: 'other-writer-7', type: 'wait.set', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: { session: 'project', label: 'other' }, at: '2026-12-07T11:59:00Z', payload: { reason: 'ci', criteria: [], on: 'x', until: 'y' }, sig: SIG });
      await s.agent.refresh();
      return real(q, cwd);
    };
    const r = await tool(s, withKoine(s, wait));
    expect([r.code, r.out.at(-1)], r.text).toEqual([1, expect.stringMatching(/^ {2}0: refused: wait-set: /)]);
    s.agent.handle = real;
    for (const [op, argv] of [['flush', ['flush']], ['take', ['take', 'OD-D', '--write']], ['preview', CMD]] as const) {
      const mend = fails(s, op, false);
      const n = s.server.events.length;
      const i = await tool(s, withKoine(s, [...argv]));
      mend();
      expect([op, i.code, i.err, s.server.events.length]).toEqual([op, 1, ['refused: internal: internal error'], n]);
    }
  });
});

describe('a request the agent refused unread is sent again (koine/0.4/A05/T01 D4; DD-528)', () => {
  const WHY = 'the working directory of pid 7 cannot be read: the working-directory helper on /x did not answer within 5 s';
  const MODE = 'koine: 影子 in the effectivity table, mode shadow';
  /** The tool over an agent that refuses, unread and with `code`, the first `times` requests of each kind; what was waited, in seconds, instead of waiting. */
  async function unread(s: Setup, argv: string[], times: number, code = 'peer-cwd-timeout'): Promise<Ran & { waited: number[]; asked: string[] }> {
    const real = s.agent.handle.bind(s.agent);
    const asked: string[] = [];
    const waited: number[] = [];
    s.agent.handle = async (q: unknown, cwd: string) => {
      const { op } = q as { op: string };
      asked.push(op);
      return asked.filter(x => x === op).length <= times ? { ok: false, code, reason: WHY, rejected: [] } : real(q, cwd);
    };
    try {
      return { ...await tool(s, withKoine(s, argv), { sleep: async ms => waited.push(ms / 1000) }), waited, asked };
    } finally {
      s.agent.handle = real;
    }
  }
  const WAIT = ['wait.set', A, '--reason', 'ci', '--criteria=', '--on', 'x', '--until', 'y'];

  it('refused twice with peer-cwd-timeout, then taken: the preview, the write and `take` go through, each done once, and print what they print when taken at once', async () => {
    const s = setup();
    await seed(s);
    const n = s.server.events.length;
    const j = await unread(s, [...WAIT, '--json'], 2);
    expect([j.code, j.asked, j.waited], j.text).toEqual([0, ['preview', 'preview', 'preview'], [2, 4]]);
    expect(JSON.parse(j.out.join('\n'))).toMatchObject({ ok: true, outcomes: [{ status: 'preview' }] });
    expect(j.err).toEqual([MODE]);
    const w = await unread(s, [...WAIT, '--write'], 2);
    expect([w.code, w.asked], w.text).toEqual([0, ['preview', 'preview', 'preview', 'submit', 'submit', 'submit']]);
    expect(w.err).toEqual([]);
    expect(s.server.events.slice(n)).toMatchObject([{ type: 'wait.set', subject: A }]);
    const t = await unread(s, ['take', 'DD', '--write'], 1);
    expect([t.code, t.waited], t.text).toEqual([0, [2]]);
    expect(t.out.at(-1)).toMatch(/^DD-01 /);
    expect(s.server.events.slice(n)).toMatchObject([{ type: 'wait.set' }, { type: 'id.lease', subject: 'DD' }]);
    // sessions' scripts take the code or the reason in the output for "nothing was written": neither is printed beside a
    // write that went through, nor beside what a guard refused at last
    const guarded = await unread(s, ['take', 'KD', '--write'], 1);
    expect([guarded.code, guarded.waited, guarded.err.some(l => l.startsWith('refused: '))], guarded.text).toEqual([1, [2], true]);
    expect(guarded.err).toHaveLength(1);
    for (const r of [j, w, t, guarded]) expect(r.text).not.toMatch(/peer-cwd|cannot be read|did not answer/);
  });

  it('through the agent\'s socket: nothing of a request refused so reaches the agent, and the one sent again is stored once', async () => {
    const s = setup();
    await seed(s);
    const n = s.server.events.length;
    const got: unknown[] = [];
    const readPeer = () => ({ uid: 4242, gid: 20, pid: 7 });
    let k = 0;
    // every other connection finds the helper silent
    const cwd = async () => {
      if (k++ % 2 === 0) throw new CwdTimeout('silent');
      return s.koine;
    };
    const sock = path.join(s.root, 'sock');
    servers.push(await listen({ path: sock, owner: 4242, readPeer, peer: { started: () => 's', cwd }, handle: (q, from) => (got.push((q as { op: string }).op), s.agent.handle(q, from)) }));
    const err: string[] = [];
    const code = await run({
      argv: withKoine(s, [...WAIT, '--write']), cwd: s.koine, now: () => '2026-12-07T12:00:00Z', out: () => undefined, err: l => err.push(l), local: async () => s.local,
      env: { ATLAS_SESSION_LABEL: 'x', ATLAS_LEDGER_SOCKET: sock, ATLAS_LEDGER_AGENT_USER: '4242' }, readPeer: () => readPeer, sleep: async () => undefined,
    });
    expect([code, k, got], err.join('\n')).toEqual([0, 4, ['preview', 'submit']]);
    expect(s.server.events.slice(n)).toMatchObject([{ type: 'wait.set', subject: A }]);
  });

  it('refused with peer-cwd-timeout each time: six times within a minute, then exit 1 with the code, the reason and that nothing was written', async () => {
    const s = setup();
    await seed(s);
    const n = s.server.events.length;
    const reason = `${WHY}; sent 6 times and never read by the agent: this preview wrote nothing`;
    for (const json of [false, true]) {
      const r = await unread(s, [...WAIT, json ? '--json' : '--write'], 99);
      expect([r.code, r.asked.length, r.waited.length], r.text).toEqual([1, 6, 5]);
      expect(r.waited).toEqual(r.waited.toSorted((a, b) => a - b));
      expect(r.waited.reduce((a, b) => a + b)).toBeLessThanOrEqual(60);
      expect(r.err.filter(l => l !== MODE)).toEqual([`refused: peer-cwd-timeout: ${reason}`]);
      if (json) expect(JSON.parse(r.out.join('\n'))).toMatchObject({ ok: false, code: 'peer-cwd-timeout', reason });
      else expect(r.out).toEqual([MODE]);
    }
    // the preview read, the submit never
    const real = s.agent.handle.bind(s.agent);
    s.agent.handle = async (q: unknown, cwd: string) => ((q as { op: string }).op === 'submit' ? { ok: false, code: 'peer-cwd-timeout', reason: WHY, rejected: [] } : real(q, cwd));
    const w = await tool(s, withKoine(s, [...WAIT, '--write']), { sleep: async () => undefined });
    expect([w.code, w.text.includes(`peer-cwd-timeout: ${WHY}; sent 6 times and never read by the agent: this submit wrote nothing`)], w.text).toEqual([1, true]);
    expect(s.server.events).toHaveLength(n);
  });

  it('the minute counts the agent\'s time for each refusal: when they take longer than its 5 seconds, it is sent fewer times, and none whose answer would come later', async () => {
    const s = setup();
    await seed(s);
    let at = 0;
    const asked: number[] = [];
    s.agent.handle = async () => (asked.push(at), at += 12, { ok: false, code: 'peer-cwd-timeout', reason: WHY, rejected: [] });
    const r = await tool(s, withKoine(s, WAIT), { sleep: async ms => (at += ms / 1000), clock: () => at * 1000 });
    // refused at 12, 26, 42 and 60 s; sent again 8 s later, it would be refused a minute after the first at the earliest
    expect([r.code, asked], r.text).toEqual([1, [0, 14, 30, 48]]);
    expect(r.err.at(-1)).toBe(`refused: peer-cwd-timeout: ${WHY}; sent 4 times and never read by the agent: this preview wrote nothing`);
  });

  it('peer-cwd and every other refusal are said at once, not sent again', async () => {
    const s = setup();
    await seed(s);
    for (const code of ['peer-cwd', 'peer-gone', 'peer-unknown', 'internal']) {
      const r = await unread(s, WAIT, 99, code);
      expect([r.code, r.asked, r.waited, r.err]).toEqual([1, ['preview'], [], [`refused: ${code}: ${WHY}`]]);
    }
  });
});

describe('a decision\'s registration corrected (koine/0.3/A05/T10 D1 (iv), D3; DD-464)', () => {
  it('previewed by the agent and by the local preview while it does not answer, and written: an open decision only the import holds', async () => {
    const s = setup({ effectivity: { koine: '台账' } });
    s.server.inject({ id: 'import-000001', type: 'genesis', project: 'koine', subject: 'koine', mode: 'derived', source: 'importer', actor: { session: 'project', label: 'importer' }, at: '2026-12-07T09:00:00Z', sig: SIG,
      payload: { fact: 'decision.row', value: { id: 'OD-D02', table: 'open', cells: ['OD-D02', '2026-11-08', 'q', '-', A] }, source: 'koine@a7715188:progress/projects/koine-0.3.md:1' } });
    await s.agent.refresh();
    const cmd = ['decision.open', 'OD-D02', '--question', 'q', '--options', 'a', '--options', 'b', '--tasks', A, '--criteria', `${A}#D3`, '--asked-by', 'x'];
    for (const unreachable of [false, true]) {
      const p = await tool(s, withKoine(s, [...cmd, '--corrects', '1']), { unreachable });
      expect([p.code, p.text.includes(`0: preview decision.open OD-D02: the guards pass; mode ledger, expect 0`)], p.text).toEqual([0, true]);
      const no = await tool(s, withKoine(s, cmd), { unreachable });
      expect([no.code, no.text.includes('refused: decision-exists')], no.text).toEqual([1, true]);
    }
    const w = await tool(s, withKoine(s, [...cmd, '--corrects', '1', '--write']));
    expect([w.code, w.out.at(-1)], w.text).toEqual([0, expect.stringMatching(/^ {2}0: stored as seq 2 /)]);
  });
});

describe('a decision registered under an id the ledger holds (koine/0.4/A05/T01 D1, DD-476; batch 1, review 1 R1-2)', () => {
  it('sent again as it was: written before, exit 0, as where the server says so; with another draft beside it, which is not sent, or with another content, exit 1', async () => {
    const s = setup({ effectivity: { koine: '台账' } });
    await seed(s);
    for (const number of ['OD-D01', 'OD-D02']) expect((await tool(s, withKoine(s, ['take', 'OD-D', '--write']))).text).toContain(number);
    const asks = (id: string, question = 'q') => ['decision.open', id, '--question', question, '--options', 'a', '--tasks', A, '--criteria=', '--asked-by', 'x'];
    const file = path.join(s.koine, 'd.json');
    const draft = async (argv: string[]) => (JSON.parse((await tool(s, withKoine(s, [...argv, '--json']))).out.join('\n')) as Answer).outcomes![0];
    const [one, two] = [await draft(asks('OD-D01')), await draft(asks('OD-D02'))];
    const submit = async (...outcomes: unknown[]) => (writeFileSync(file, JSON.stringify({ outcomes })), tool(s, withKoine(s, ['submit', '--draft', file, '--write'])));
    const first = await submit(one);
    expect(first.code, first.text).toBe(0);
    const n = s.server.events.length;
    const again = await submit(one);
    expect([again.code, again.text.includes(`refused: id-stored: the ledger holds this draft already, under its id ${one.id}, seq ${n}: it is written`)], again.text).toEqual([0, true]);
    // of a file with one not written yet, after it or before it, nothing is sent: not done, and the one to take out is said
    for (const [i, file2] of [[one, two], [two, one]].entries()) {
      const both = await submit(...file2);
      expect.soft([both.code, both.text.includes('refused: id-stored: '), both.err.at(-1)], both.text).toEqual([1, true, `draft ${i} is written already, and nothing was sent: take it out of the file and send the file again`]);
    }
    const other = await tool(s, withKoine(s, [...asks('OD-D01', 'another'), '--id', String(one.id), '--write']));
    expect([other.code, other.text.includes('refused: decision-exists: ')], other.text).toEqual([1, true]);
    expect(s.server.events).toHaveLength(n);
    expect((await submit(two)).code).toBe(0);
    expect(s.server.events.slice(n).map(e => e.subject)).toEqual(['OD-D02']);
  });

  it('found so only when a stale expect has the rest previewed again: exit 1, and those stored before are to be taken out of the file too (batch 1, verification 2 V2-2)', async () => {
    const s = setup({ effectivity: { koine: '台账' } });
    await seed(s);
    for (const number of ['OD-D01', 'OD-D02']) expect((await tool(s, withKoine(s, ['take', 'OD-D', '--write']))).text).toContain(number);
    const file = path.join(s.koine, 'd.json');
    const draft = async (argv: string[]) => (JSON.parse((await tool(s, withKoine(s, [...argv, '--json']))).out.join('\n')) as Answer).outcomes![0];
    const asks = (id: string) => draft(['decision.open', id, '--question', 'q', '--options', 'a', '--tasks', A, '--criteria=', '--asked-by', 'x']);
    const [one, stale, two] = [await asks('OD-D01'), await draft(['task.resume', A, '--basis', 'b']), await asks('OD-D02')];
    const submit = async (...outcomes: unknown[]) => (writeFileSync(file, JSON.stringify({ outcomes })), tool(s, withKoine(s, ['submit', '--draft', file, '--write'])));
    // as the second is posted, another writer has moved its subject, and the third was stored by the same file sent beside
    const post = s.server.post.bind(s.server);
    s.server.post = async events => {
      if (events[0].type !== 'task.resume') return post(events);
      s.server.post = post;
      s.server.inject({ ...stale.event, id: 'other-writer-9', payload: { basis: 'other' }, sig: SIG });
      s.server.inject({ ...two.event, sig: SIG });
      return post(events);
    };
    const r = await submit(one, stale, two);
    expect([r.code, r.err.at(-1)], r.text).toEqual([1, 'draft 2 is written already, and nothing was sent after draft 0: take it and those up to 0 out of the file and send the file again']);
    expect((await submit(stale)).code).toBe(0);
    expect(s.server.events.slice(-4).map(e => [e.subject, e.id === stale.id])).toEqual([['OD-D01', false], [A, false], ['OD-D02', false], [A, true]]);
  });
});

describe('what was refused when posted later says when, and whose event it was (DD-435; koine/0.3/A05/T08 D1 (c), D4)', () => {
  const IMPORTER = { session: 'project', label: 'importer' };
  /** An importer's event of koine and a session's, both queued while homelab is down, and both stale when it is back. */
  async function twoRefused(s: Setup): Promise<void> {
    await seed(s);
    const draft = { type: 'genesis', project: 'koine', subject: 'koine', mode: 'derived', payload: { fact: 'decision.row', value: { id: 'OD-D09', removed: true }, source: 'koine@a7715188:progress/projects/koine-0.3.md:1' } };
    const post = s.server.post.bind(s.server);
    // homelab answers the importer's reading and not its post
    s.server.post = async () => {
      s.server.post = post;
      throw new Unreachable('the ledger server does not answer');
    };
    expect(await s.agent.runInternal('importer', IMPORTER, () => [{ ...draft, id: 'ig-probe-1' }])).toBe('busy');
    s.server.online = false;
    expect((await tool(s, withKoine(s, ['wait.set', A, '--reason', 'ci', '--criteria=', '--on', 'x', '--until', 'y', '--write']))).text).toContain('queued');
    s.server.online = true;
    s.server.inject({ ...draft, id: 'ig-other-9', source: 'importer', actor: IMPORTER, at: '2026-12-07T11:58:00Z', sig: SIG });
    s.server.inject({ id: 'other-wait', type: 'wait.set', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: { session: 'project', label: 'o' }, at: '2026-12-07T11:59:00Z', payload: { reason: 'merge', criteria: [], on: 'x', until: 'y' }, expect: 2, sig: SIG });
  }
  const told = (r: Ran) => r.err.filter(l => l.startsWith('refused when posted later'));

  it('an importer\'s event and a session\'s refused when posted: each line with the time the agent refused it and its source; told once (design rows 5, 11)', async () => {
    const s = setup();
    await twoRefused(s);
    const f = await tool(s, withKoine(s, ['flush']));
    const lines = told(f);
    expect(lines).toHaveLength(2);
    expect.soft(lines[0]).toMatch(/^refused when posted later: genesis koine \(ig-probe-1\): server-409: .* \[refused at 2026-12-07T11:\d\d:00Z; an event of the import or the mirror, not a session's\]$/);
    expect.soft(lines[1]).toMatch(/^refused when posted later: wait\.set \S+ \(write-test-\d+\): wait-set: .* \[refused at 2026-12-07T11:\d\d:00Z; a session's event\]$/);
    // told once to the session; the importer is told at its next write as ever (DD-404)
    expect(told(await tool(s, withKoine(s, ['flush'])))).toEqual([]);
    expect(s.deps.store.project('koine').internal).toMatchObject([{ id: 'ig-probe-1', writer: 'importer' }]);
  });

  it('with --json each refusal carries both; one the agent kept without a source says it is not recorded, in the line and in the JSON', async () => {
    const s = setup();
    await twoRefused(s);
    // refused before the agent recorded whose event it was, and not told yet
    const kept = { id: 'ig-4292d21efbca-8339d2d5e591bf86', type: 'genesis', subject: 'koine', code: 'server-409', reason: 'stale expect 4447', at: '2026-12-13T23:01:00Z' };
    s.deps.store.saveProject('koine', { ...s.deps.store.project('koine'), rejections: [kept] });
    const j = await tool(s, withKoine(s, ['task.resume', A, '--basis', 'b', '--json']));
    expect(j.code, j.text).toBe(0);
    expect.soft((JSON.parse(j.out.join('\n')) as Answer).rejected.map(r => [r.id.replace(/\d{6}$/, ''), r.at.slice(0, 13), r.source])).toEqual([
      [kept.id, '2026-12-13T23', 'not-recorded'], ['ig-probe-1', '2026-12-07T11', 'importer'], ['write-test-', '2026-12-07T11', 'session'],
    ]);
    expect.soft(told(j)[0]).toBe(`refused when posted later: genesis koine (${kept.id}): server-409: stale expect 4447 [refused at 2026-12-13T23:01:00Z; whose event is not recorded (refused by an agent that did not record it yet)]`);
  });
});

describe('the project is the one of the process\'s working directory (koine/0.3/A05/T03 D3, DD-278)', () => {
  it('--cwd is gone: a usage error, nothing asked or written; the bypass of DD-278 from a koine worktree to a kalyx- one fails', async () => {
    const s = setup();
    await seed(s);
    const kalyx = path.join(s.w, 'koine/kalyx-0.2-f04-t00');
    mkdirSync(kalyx, { recursive: true });
    const real = s.agent.handle.bind(s.agent);
    let asked = 0;
    s.agent.handle = async (req: unknown, cwd: string) => (asked++, real(req, cwd));
    const n = s.server.events.length;
    // DD-278: a process in a koine worktree naming a kalyx- worktree with --cwd, writing kalyx's subject.
    for (const flag of [['--cwd', kalyx], [`--cwd=${kalyx}`]]) {
      const r = await tool(s, withKoine(s, ['task.resume', 'kalyx/0.2/F04/T00', '--basis', 'b', ...flag, '--write']));
      expect(r.code, r.text).toBe(2);
      expect(r.text).toContain('there is no --cwd');
    }
    expect(asked).toBe(0);
    // Without it, from the koine worktree: koine's, and kalyx's subject is refused.
    const k = await tool(s, withKoine(s, ['task.resume', 'kalyx/0.2/F04/T00', '--basis', 'b', '--write']));
    expect(k.code, k.text).toBe(1);
    expect(k.out[0]).toBe('koine: 影子 in the effectivity table, mode shadow');
    expect(k.text).toContain('other-project-subject');
    expect(s.server.events.length).toBe(n);
    // Run in the kalyx- worktree: kalyx's.
    const ok = await tool(s, withKoine(s, ['task.resume', 'kalyx/0.2/F04/T00', '--basis', 'b', '--write']), { cwd: kalyx });
    expect(ok.code, ok.text).toBe(0);
    expect(ok.out[0]).toBe('kalyx: 台账 in the effectivity table, mode ledger');
    expect(s.server.events.at(-1)).toMatchObject({ project: 'kalyx', subject: 'kalyx/0.2/F04/T00', mode: 'ledger' });
  });

  it('the request carries no cwd; the agent is handed the tool process\'s own directory', async () => {
    const s = setup();
    await seed(s);
    const seen: [unknown, string][] = [];
    const real = s.agent.handle.bind(s.agent);
    s.agent.handle = async (req: unknown, cwd: string) => (seen.push([req, cwd]), real(req, cwd));
    expect((await tool(s, withKoine(s, ['task.resume', A, '--basis', 'b']))).code).toBe(0);
    expect(seen).toHaveLength(1);
    expect(seen[0][0]).not.toHaveProperty('cwd');
    expect(seen[0][1]).toBe(realpathSync(s.koine));
  });

  it('npm\'s INIT_CWD is only where relative paths are read from (--draft, --file, fill), never the project', async () => {
    const s = setup();
    await seed(s);
    // INIT_CWD a kalyx worktree, the process in the koine worktree: koine's, with the files read from INIT_CWD.
    const elsewhere = path.join(s.w, 'kalyx/f04-t00');
    const p = await tool(s, withKoine(s, ['task.resume', A, '--basis', 'b', '--json']), { initCwd: elsewhere });
    expect(p.err).toContain('koine: 影子 in the effectivity table, mode shadow');
    writeFileSync(path.join(elsewhere, 'draft.json'), p.out.join('\n'));
    const w = await tool(s, withKoine(s, ['submit', '--draft', 'draft.json', '--write']), { initCwd: elsewhere });
    expect(w.code, w.text).toBe(0);
    expect(w.out[0]).toBe('koine: 影子 in the effectivity table, mode shadow');
    expect(s.server.events.at(-1)).toMatchObject({ project: 'koine', subject: A, type: 'task.resume' });
    // The same relative name is not found from the process's directory.
    expect(existsSync(path.join(s.koine, 'draft.json'))).toBe(false);
    // --file: the artifacts directory first, then INIT_CWD.
    writeFileSync(path.join(elsewhere, 'answer.json'), '{"answer":"c"}\n');
    expect((await tool(s, withKoine(s, ['task.pause', A, '--decision', 'OD-D01', '--record', 'r', '--write']))).code).toBe(0);
    const u = await tool(s, withKoine(s, ['task.unpause', A, '--file', 'answer.json', '--record', 'r', '--write']), { initCwd: elsewhere });
    expect(u.code, u.text).toBe(0);
    expect(s.server.events.at(-1)).toMatchObject({ type: 'task.unpause', project: 'koine', payload: { file: 'answer.json', sha256: createHash('sha256').update('{"answer":"c"}\n').digest('hex') } });
    // fill: the file named relative to INIT_CWD.
    const rec = path.join(elsewhere, 'r.md');
    writeFileSync(rec, '- {{OD-D:q}}\n');
    const f = await tool(s, withKoine(s, ['fill', 'r.md']), { initCwd: elsewhere });
    expect(f.code, f.text).toBe(0);
    expect(f.out).toContain('{{OD-D:q}}: 1 place(s) in r.md');
  });
});

/**
 * The files of koine's main the agent read (koine-main.ts MainPages.files), handed to the agent and to the local preview:
 * what a line citation names (ledger/cells.ts).
 */
const MAIN_FILES: ReadonlySet<string> = new Set(['progress/projects/koine-0.3.md', 'atlas/ledger/rollback/rollback.ts', 'progress/history/koine/2026-12-06-a03-t01-start.md']);

/** The agent and the local preview with main's files and its commit (HEX, named in a link's refusal); DD's lease for the findings. */
async function withFiles(s: Setup): Promise<void> {
  s.deps.files = () => MAIN_FILES;
  s.deps.koineMain = () => HEX;
  s.agent = new Agent(s.deps);
  s.local = { ...s.local, pages: { ...s.local.pages, files: MAIN_FILES, commit: HEX } };
  await seed(s);
  expect((await tool(s, withKoine(s, ['id.lease', 'DD', '--from', '1', '--to', '10', '--write']))).code).toBe(0);
}

/** A finding.open (DD-01, or `o.id`) with `text` and the other cells as given; no assignee (the local preview's plan has no stage). */
const findingOpen = (text: string, o: { id?: string; origin?: string; suggestion?: string } = {}) => ['finding.open', o.id ?? 'DD-01', '--stage', 'koine/0.3', '--date', '2026-12-07', '--severity', '中',
  '--origin', o.origin ?? 'koine/0.3/A03/T01 批 3', '--text', text, '--suggestion', o.suggestion ?? '改归 koine/0.3/A03/T01', '--assignees='];

/** An `origin` linking a record not merged yet (DD-404–DD-406's first registrations, seq 6608–6610). */
const OUTSIDE_UNMERGED = '`koine/0.3/C01/T00` [关闭](/progress/history/koine/2026-12-18-c01-t00-close.md#发现)';

describe('the cell texts the preview checks (koine/0.3/A05/T06 D1 (d), D4; DD-407)', () => {
  // DD-405's first registration (seq 6609): two code spans with pipes, as the overview's rows are written.
  const piped = '`overviewRow` 只认迁移之前的变体（`| casξ · <项目> | 见台账 |`）；main 上的总览多“状态”一列（`| casξ · koine | 进行 | 见台账 |`）';
  const escaped = '`overviewRow` 只认迁移之前的变体（`\\| casξ · <项目> \\| 见台账 \\|`）；main 上的总览多“状态”一列（`\\| casξ · koine \\| 进行 \\| 见台账 \\|`）';

  it('a pipe the table reads as a column break: the preview shows the cell as the table writes it, escaped; the ledger keeps the text as written (d, the pipe; design row 6)', async () => {
    const s = setup();
    await withFiles(s);
    for (const o of [{}, { unreachable: true }]) {
      const p = await tool(s, withKoine(s, findingOpen(piped)), o);
      expect(p.code, p.text).toBe(0);
      if (o.unreachable) expect(p.text).toContain('local preview on origin/ledger');
      expect(p.text).toContain(`     payload.text (T14 发现): a | the table reads as a column break is written \\|: ${escaped}`);
      const j = await tool(s, withKoine(s, [...findingOpen(piped), '--json']), o);
      expect((JSON.parse(j.out.join('\n')) as Answer).outcomes![0].rewrites).toEqual([{ field: 'payload.text', cell: 'T14 发现', as: escaped }]);
    }
    // written: the event holds the text as the session wrote it; the table escapes it (render.ts)
    expect((await tool(s, withKoine(s, [...findingOpen(piped), '--write']))).code).toBe(0);
    expect(s.server.events.at(-1)).toMatchObject({ type: 'finding.open', subject: 'DD-01', payload: { text: piped } });
    // a pipe already escaped (KD-239's page) is no column break: nothing shown
    const again = await tool(s, withKoine(s, ['finding.note', 'DD-01', '--text', 'KD-239 的格写 `\\|\\|`', '--basis', 'koine#1', '--json']));
    expect(again.code, again.text).toBe(0);
    expect((JSON.parse(again.out.join('\n')) as Answer).outcomes![0]).not.toHaveProperty('rewrites');
  });

  it('a line citation of a koine file without a commit: refused, naming the cell and the citation, by the agent and by the local preview; pinned it passes (d, the citation; design row 7)', async () => {
    const s = setup();
    await withFiles(s);
    // DD-406's first registration: the status page's line, unpinned.
    const cited = '`记入` 写“—”（D5 探测提交上的 OD-D588，`progress/projects/koine-0.3.md:399`）';
    const why = 'refused: cell-citation: payload.text (T14 发现), cell-citation: the line citation progress/projects/koine-0.3.md:399 names progress/projects/koine-0.3.md without a commit; write it pinned, koine@<commit>:progress/projects/koine-0.3.md:399 (docs/governance/metadata.md#引用的写法)';
    const n = s.server.events.length;
    for (const o of [{}, { unreachable: true }]) {
      const p = await tool(s, withKoine(s, findingOpen(cited)), o);
      expect(p.code, p.text).toBe(1);
      expect(p.text).toContain(why);
    }
    const w = await tool(s, withKoine(s, [...findingOpen(cited), '--write']));
    expect(w.code).toBe(1);
    expect(w.text).toContain(why);
    expect(s.server.events.length).toBe(n);
    // pinned (as the correction of seq 6624 wrote it), or naming no file of main: it passes
    for (const text of [cited.replace('`progress/projects/koine-0.3.md:399`', '`koine@b7923f02:progress/projects/koine-0.3.md:399`'), '`atlas/ledger/no-such.ts:12` 不是 main 上的文件']) {
      const p = await tool(s, withKoine(s, findingOpen(text)));
      expect(p.code, p.text).toBe(0);
    }
  });

  it('every cell text of the four kinds is checked, each named by its field and cell (the 发现 three, finding.note, the decision\'s question, options and answer)', async () => {
    const s = setup();
    await withFiles(s);
    const bad = '见 atlas/ledger/rollback/rollback.ts:300';
    const named = (r: Ran, field: string, cell: string) => expect(r.text).toContain(`refused: cell-citation: ${field} (${cell}), cell-citation: the line citation atlas/ledger/rollback/rollback.ts:300`);
    named(await tool(s, withKoine(s, findingOpen('t', { origin: bad }))), 'payload.origin', 'T14 来源');
    named(await tool(s, withKoine(s, findingOpen('t', { suggestion: bad }))), 'payload.suggestion', 'T14 建议归属');
    expect((await tool(s, withKoine(s, [...findingOpen('t'), '--write']))).code).toBe(0);
    named(await tool(s, withKoine(s, ['finding.note', 'DD-01', '--text', bad, '--basis', 'koine#1'])), 'payload.text', 'T14 建议归属');
    named(await tool(s, withKoine(s, ['decision.open', 'OD-D02', '--question', bad, '--options', 'a', '--tasks', A, '--criteria=', '--asked-by', 'x'])), 'payload.question', 'T12 待决定事项');
    named(await tool(s, withKoine(s, ['decision.open', 'OD-D02', '--question', 'q', '--options', 'a', '--options', bad, '--tasks', A, '--criteria=', '--asked-by', 'x'])), 'payload.options[1]', 'T12 推荐默认值与决定前的处理');
    expect((await tool(s, withKoine(s, ['decision.open', 'OD-D02', '--question', 'q', '--options', 'a', '--tasks', A, '--criteria=', '--asked-by', 'x', '--write']))).code).toBe(0);
    writeFileSync(path.join(s.koine, 'answer.json'), answerText());
    named(await tool(s, withKoine(s, ['decision.answer', 'OD-D02', '--answer', bad, '--answered-by', 'owner', '--file', 'answer.json'])), 'payload.answer', 'T13 结论');
    // two problems: both named, the first's item the code
    const two = await tool(s, withKoine(s, findingOpen(bad, { id: 'DD-02', suggestion: '另见 progress/projects/koine-0.3.md:3' })));
    expect(two.text).toMatch(/refused: cell-citation: payload\.text \(T14 发现\), cell-citation: .*; payload\.suggestion \(T14 建议归属\), cell-citation: the line citation progress\/projects\/koine-0\.3\.md:3 /);
  });

  // Outside a worktree (a project session between two batches, metadata.md 写入者): the preview checks the cell texts
  // too, as the project the draft declares (batch 2 review 1 R1-1). Each item soft, so a run before the fix shows all three.
  const outsideCase = async (s: Setup, o: { unreachable?: boolean }) => {
    const at = { cwd: path.join(s.root, 'repos/koine'), ...o };
    // a decision asked from the main checkout: its question cites a line unpinned
    const c = await tool(s, withKoine(s, ['decision.open', 'OD-D02', '--project', 'koine', '--question', '见 atlas/ledger/rollback/rollback.ts:300', '--options', 'a', '--tasks', A, '--criteria=', '--asked-by', 'x']), at);
    expect(c.text).toContain('is in no worktree');
    if (o.unreachable) expect(c.text).toContain('local preview on origin/ledger');
    expect.soft([c.code, c.text]).toEqual([1, expect.stringContaining('refused: cell-citation: payload.question (T12 待决定事项), cell-citation: the line citation atlas/ledger/rollback/rollback.ts:300 names atlas/ledger/rollback/rollback.ts without a commit')]);
    // a finding whose origin links a record not merged yet
    const g = await tool(s, withKoine(s, [...findingOpen('t', { origin: OUTSIDE_UNMERGED }), '--project', 'koine']), at);
    expect.soft([g.code, g.text]).toEqual([1, expect.stringContaining('refused: cell-origin: payload.origin (T14 来源), cell-origin: a link the rendered page resolves to progress/history/koine/2026-12-18-c01-t00-close.md, which is not a file of koine\'s main at aaaaaaaa: ')]);
    // a pipe: it waits, the cell shown as the table writes it
    const p = await tool(s, withKoine(s, [...findingOpen(piped), '--project', 'koine', '--json']), at);
    expect.soft([p.code, (JSON.parse(p.out.join('\n')) as Answer).outcomes]).toEqual([0, [{ index: 0, status: 'outside', reason: expect.stringContaining('waits unjudged'), rewrites: [{ field: 'payload.text', cell: 'T14 发现', as: escaped }] }]]);
    expect.soft((await tool(s, withKoine(s, [...findingOpen(piped), '--project', 'koine']), at)).text).toContain(`  0: waits unjudged and unsigned until the writing tool runs in a worktree of koine\n     payload.text (T14 发现): a | the table reads as a column break is written \\|: ${escaped}`);
  };

  it('outside a worktree, the ledger agent\'s preview: a citation and an origin refused, a pipe shown escaped; what it refuses is not queued (batch 2 review 1 R1-1)', async () => {
    const s = setup();
    await withFiles(s);
    await outsideCase(s, {});
    // written from outside: the drafts the preview refuses are not queued; the one it passes waits
    const outside = { cwd: path.join(s.root, 'repos/koine') };
    for (const argv of [['decision.open', 'OD-D02', '--project', 'koine', '--question', '见 atlas/ledger/rollback/rollback.ts:300', '--options', 'a', '--tasks', A, '--criteria=', '--asked-by', 'x'], [...findingOpen('t', { origin: OUTSIDE_UNMERGED }), '--project', 'koine']]) {
      expect.soft((await tool(s, withKoine(s, [...argv, '--write']), outside)).code).toBe(1);
    }
    expect.soft(s.deps.store.project('koine').queue).toEqual([]);
    expect((await tool(s, withKoine(s, [...findingOpen(piped), '--project', 'koine', '--write']), outside)).text).toContain('queued');
    expect(s.deps.store.project('koine').queue.filter(e => !e.signed)).toHaveLength(1);
  });

  it('outside a worktree, the local preview while the agent does not answer: the same (batch 2 review 1 R1-1)', async () => {
    const s = setup();
    await withFiles(s);
    await outsideCase(s, { unreachable: true });
  });
});

describe('the links of the cells (koine/0.3/A05/T06 D1 (d), D4, DD-407; koine/0.4/A05/T01 D1, DD-415; metadata.md#发现, 格中文字)', () => {
  it('a link to a record not merged yet is refused, naming the link and saying to cite the pull request; a merged file, a pull request, an external link and the page\'s own heading pass (d, origin; design rows 8, 21)', async () => {
    const s = setup();
    await withFiles(s);
    // DD-404–DD-406's first registrations (seq 6608–6610): the close record of koine#1369, linked before its merge
    const unmerged = '`koine/0.3/C01/T00` [关闭](/progress/history/koine/2026-12-18-c01-t00-close.md#发现)（批 3 写作者）';
    const why = 'refused: cell-origin: payload.origin (T14 来源), cell-origin: a link the rendered page resolves to progress/history/koine/2026-12-18-c01-t00-close.md, which is not a file of koine\'s main at aaaaaaaa: link only a file main holds, from the root (/<path>); a record not merged yet is cited by its pull request (koine#<number>), not linked (docs/governance/metadata.md#发现)';
    const n = s.server.events.length;
    for (const o of [{}, { unreachable: true }]) {
      const p = await tool(s, withKoine(s, findingOpen('t', { origin: unmerged })), o);
      expect(p.code, p.text).toBe(1);
      expect(p.text).toContain(why);
    }
    expect((await tool(s, withKoine(s, [...findingOpen('t', { origin: unmerged }), '--write']))).code).toBe(1);
    expect(s.server.events.length).toBe(n);
    // a relative link is read from the snapshot's place, where it names no file of main: written from the root it passes
    const relative = await tool(s, withKoine(s, findingOpen('t', { origin: '[开工](../history/koine/2026-12-06-a03-t01-start.md)' })));
    expect(relative.code).toBe(1);
    expect(relative.text).toContain('cell-origin: a link the rendered page resolves to snapshot/history/koine/2026-12-06-a03-t01-start.md, which is not a file of koine\'s main');
    for (const origin of [
      '`koine/0.3/C01/T00` 批 3 关闭记录（koine#1369，合并前登记；记录合并后由其 `findings` 记入）', // as the corrections (seq 6613–6615) wrote it
      '`koine/0.3/A03/T01` [开工](/progress/history/koine/2026-12-06-a03-t01-start.md#负责人的决定)',
      '[run](https://github.com/casxi-lab/koine/actions/runs/1)、[本页](#发现登记)',
    ]) {
      const p = await tool(s, withKoine(s, findingOpen('t', { origin })));
      expect(p.code, `${origin}: ${p.text}`).toBe(0);
    }
  });

  it('every cell, not only `origin`: a link to a record not merged yet is refused, `cell-link`, by the agent and by the local preview (DD-415)', async () => {
    const s = setup();
    await withFiles(s);
    writeFileSync(path.join(s.koine, 'answer.json'), answerText());
    const to = '[关闭](/progress/history/koine/2026-12-18-c01-t00-close.md#发现)';
    const asks = (o: { question?: string; option?: string }) => ['decision.open', 'OD-D02', '--question', o.question ?? 'q', '--options', o.option ?? 'a', '--tasks', A, '--criteria=', '--asked-by', 'x'];
    const refusedAs = async (argv: string[], field: string, cell: string) => {
      for (const o of [{}, { unreachable: true }]) {
        const r = await tool(s, withKoine(s, argv), o);
        expect.soft([field, r.code, r.text]).toEqual([field, 1, expect.stringContaining(`refused: cell-link: ${field} (${cell}), cell-link: a link the rendered page resolves to progress/history/koine/2026-12-18-c01-t00-close.md, which is not a file of koine's main at aaaaaaaa: link only a file main holds`)]);
      }
    };
    await refusedAs(findingOpen(to), 'payload.text', 'T14 发现');
    await refusedAs(findingOpen('t', { suggestion: to }), 'payload.suggestion', 'T14 建议归属');
    // no `stage` in the payload
    await refusedAs(asks({ question: to }), 'payload.question', 'T12 待决定事项');
    await refusedAs(asks({ option: to }), 'payload.options[0]', 'T12 推荐默认值与决定前的处理');
    expect((await tool(s, withKoine(s, [...findingOpen('t'), '--write']))).code).toBe(0);
    expect((await tool(s, withKoine(s, [...asks({}), '--write']))).code).toBe(0);
    await refusedAs(['finding.note', 'DD-01', '--text', to, '--basis', 'koine#1'], 'payload.text', 'T14 建议归属');
    await refusedAs(['decision.answer', 'OD-D02', '--answer', to, '--answered-by', 'owner', '--file', 'answer.json'], 'payload.answer', 'T13 结论');
  });

  it('only a link to a file of the repository: an anchor alone, an external link and what code quotes pass in any cell, by the agent and by the local preview', async () => {
    const s = setup();
    await withFiles(s);
    const asks = (question: string) => ['decision.open', 'OD-D02', '--question', question, '--options', 'a', '--tasks', A, '--criteria=', '--asked-by', 'x'];
    for (const text of [
      '见 [本页](#发现登记)', '见 [状态页](/progress/projects/koine-0.3.md)、[一节](/progress/projects/koine-0.3.md#发现登记)', '见 [PR](https://github.com/casxi-lab/koine/pull/1)',
      '读 `a[i](x)`，不是链接', '写作 `[记录](/progress/history/koine/none.md)`', '跑 `a | b[0](c)` 与 `x|y[1](z)|w`',
    ]) {
      for (const o of [{}, { unreachable: true }]) {
        for (const argv of [asks(text), findingOpen(text), findingOpen('t', { origin: text })]) {
          const r = await tool(s, withKoine(s, argv), o);
          expect.soft([text, argv[0], r.code, r.text]).toEqual([text, argv[0], 0, expect.anything()]);
        }
      }
    }
  });
});

describe('a link in a cell is read as the page has it, and the reason says where it leads (koine/0.4/A05/T01 batch 1, review 1 R1-1 and R1-5)', () => {
  it('a | in its label does not hide it; one not written from the root leads into the snapshot\'s directory, of no one stage', async () => {
    const s = setup();
    await withFiles(s);
    for (const [text, to] of [['见 [a|b](/none.md)', 'none.md'], ['见 [规则页](docs/governance/metadata.md)', 'snapshot/<project>-<stage>/docs/governance/metadata.md']]) {
      const r = await tool(s, withKoine(s, findingOpen(text)));
      expect.soft([text, r.code, r.text]).toEqual([text, 1, expect.stringContaining(`cell-link: a link the rendered page resolves to ${to}, which is not a file of koine's main`)]);
    }
  });
});

describe('a line break in a cell (koine/0.4/A05/T01 D1; DD-416)', () => {
  it('is refused, `cell-newline`, naming the cell, by the agent and by the local preview: the table\'s row would end at it', async () => {
    const s = setup();
    await withFiles(s);
    const n = s.server.events.length;
    for (const text of ['line1\nline2 | x', 'line1\rline2', 'line1\r\nline2', 'line1\n']) {
      for (const o of [{}, { unreachable: true }]) {
        const p = await tool(s, withKoine(s, findingOpen(text)), o);
        expect.soft([text, p.code, p.text]).toEqual([text, 1, expect.stringContaining('refused: cell-newline: payload.text (T14 发现), cell-newline: a line break ends the table\'s row there: write the text on one line (docs/governance/metadata.md#发现)')]);
      }
    }
    // beside another problem both are named
    expect.soft((await tool(s, withKoine(s, findingOpen('见 atlas/ledger/rollback/rollback.ts:300\n第二行')))).text).toMatch(/refused: cell-newline: payload\.text \(T14 发现\), cell-newline: .*; payload\.text \(T14 发现\), cell-citation: /);
    expect.soft((await tool(s, withKoine(s, [...findingOpen('line1\nline2'), '--write']))).code).toBe(1);
    expect(s.server.events.length).toBe(n);
  });
});

describe('the command line', () => {
  it('a usage error says its reason again after the usage: it is the last line of the standard error (DD-519)', async () => {
    const s = setup();
    // The case of the finding: only the last lines were read, which spoke of a request sent and not answered.
    const r = await tool(s, withKoine(s, ['decision.open', 'OD-D02', '--question', 'q', '--options', 'a', '--asked-by', 'x']));
    expect(r.code).toBe(2);
    const lines = r.err.join('\n').split('\n');
    const why = 'ledger:write: decision.open needs --tasks, --criteria';
    expect([lines[0], lines.at(-1)]).toEqual([why, why]);
    expect(lines).toContain('usage: npm run -s ledger:write -- <command> [<subject>] [flags] [--write] [--json]');
  });

  it('lists, maps and switches', () => {
    const a = parseArgv(['decision.open', 'OD-D02', '--options', 'a', '--options=b, c', '--criteria', 'x#D1,y#D2', '--question', 'q', '--tasks', A, '--asked-by', 'x', '--write']);
    expect(a).toMatchObject({ command: 'decision.open', positionals: ['OD-D02'], switches: new Set(['write']) });
    expect(draftOf('decision.open', a, { spec, pathsFrom: '/' }).payload).toMatchObject({ options: ['a', 'b, c'], criteria: ['x#D1', 'y#D2'] });
    expect(parseArgv(['id', 'verify', '--rev', 'x']).command).toBe('id verify');
    expect(draftOf('batch.open', parseArgv(['batch.open', A, '--batch', '2', '--criteria', 'D1', '--agents', '4']), { spec, pathsFrom: '/' }).payload).toMatchObject({ agents: { total: 4 } });
    expect(worktreesOf('/x/projects/calculator/worktrees/koine/0.3-a')).toBe('/x/projects/calculator/worktrees');
    expect(worktreesOf('/x/projects/calculator/repos/koine')).toBe('/x/projects/calculator/worktrees');
  });
});
