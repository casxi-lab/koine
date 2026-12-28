// The ledger agent (koine/0.3/A05/T00 batch 2, D3; inventory rows 51–65, 67, 68 and 90): project
// recognition, the fields it fills in, signing, the offline queue, numbers from the leases and the
// local mirror. The server is the in-memory stand-in of agent-fixture.ts; the socket and the native
// module are in agent-socket.test.ts, the peer's working directory read through the helper in
// cwd-helper.test.ts (koine/0.3/A05/T03 D3): here it is handed to `handle` beside the request.

import { generateKeyPairSync, type KeyObject } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Agent, type AgentDeps, type Answer } from '../../ledger/agent/agent.ts';
import { effectivityRows, modeFor, parseEffectivity } from '../../ledger/agent/effectivity.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseTableSpec } from '../../extractor/lib/spec.ts';
import { signEvent, verifyEvent } from '../../ledger/agent/sign.ts';
import { parseKeyDirectory, publicPem, type KeyDirectory } from '../../ledger/export/keys.ts';
import { Unreachable, type LedgerServer } from '../../ledger/agent/server.ts';
import { Store } from '../../ledger/agent/store.ts';
import { recognise } from '../../ledger/agent/worktree.ts';
import { tableSpecOf } from '../../ledger/table-spec.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import { validateEvent } from '../../shared/ledger/validate.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { A, ACTOR, behindHttp, FakeServer, type Lie, LyingServer, samplePlan, sampleEffectivity, spec } from './agent-fixture.ts';

const W = '/w/worktrees';
const KOINE = `${W}/koine/0.3-a05-t00-b2`;
const KRYPI = `${W}/krepi/v02-t01`;
const KALYX = `${W}/kalyx/f04-t00`;
const KYTO = `${W}/kyto/e00-t03`;
const KRINO = `${W}/koine/krino-0.1-h00-t01`;
/** The five projects whose rows decide where ADR numbers are taken (编号与租约, 下限), in 台账. */
const FIVE: Record<string, LedgerState> = { koine: '台账', kalyx: '台账', kosmo: '台账', kyto: '台账', krepi: '台账' };
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function setup(o: Partial<AgentDeps> = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'ledger-agent-'));
  dirs.push(dir);
  const server = new FakeServer();
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  let t = 0;
  let id = 0;
  const deps: AgentDeps = {
    spec, store: new Store(dir), server, key: privateKey, worktrees: W,
    plan: samplePlan({ slots: [A], complete: [A], merged: [A] }),
    effectivity: sampleEffectivity({ koine: '影子', krepi: '影子', kyto: '影子', kalyx: '台账' }),
    now: () => `2026-12-05T11:${String(t++ % 60).padStart(2, '0')}:00Z`,
    newId: () => `agent-test-${String(++id).padStart(6, '0')}`,
    ...o,
  };
  return { dir, server, deps, agent: new Agent(deps), publicKey };
}

const submit = (agent: Agent, cwd: string, events: unknown[], actor: Record<string, unknown> = ACTOR): Promise<Answer> => agent.handle({ op: 'submit', actor, events }, cwd);
const resume = (subject = A) => ({ type: 'task.resume', subject, payload: { basis: 'b' } });

describe('which project (rows 51–54)', () => {
  const projects = spec.projects;
  it('the reported directory is absolute and normalised (row 51)', () => {
    expect(recognise('worktrees/koine/x', W, projects)).toMatchObject({ kind: 'refused', code: 'cwd-not-absolute' });
    expect(recognise(`${W}/koine/x/../y`, W, projects)).toMatchObject({ kind: 'refused', code: 'cwd-not-normal' });
    expect(recognise(`${W}/koine/x/`, W, projects)).toMatchObject({ kind: 'refused', code: 'cwd-not-normal' });
    expect(recognise(`${W}//koine/x`, W, projects)).toMatchObject({ kind: 'refused', code: 'cwd-not-normal' });
    expect(recognise(42, W, projects)).toMatchObject({ kind: 'refused', code: 'cwd-not-absolute' });
  });
  it('an implementation repository\'s worktree is its project; one of no project is refused (row 52)', () => {
    expect(recognise(`${W}/kalyx/f04-t00/src`, W, projects)).toMatchObject({ kind: 'project', project: 'kalyx' });
    expect(recognise(`${W}/krepi/v02-t01`, W, projects)).toMatchObject({ kind: 'project', project: 'krepi' });
    expect(recognise(`${W}/casxi-cas/x`, W, projects)).toMatchObject({ kind: 'refused', code: 'no-project' });
  });
  it('a koine worktree by its name\'s project prefix, else koine (row 53)', () => {
    expect(recognise(`${W}/koine/kalyx-0.2-cd57`, W, projects)).toMatchObject({ project: 'kalyx' });
    expect(recognise(`${W}/koine/kosmo-f08-t01-b2/atlas`, W, projects)).toMatchObject({ project: 'kosmo' });
    expect(recognise(`${W}/koine/0.3-a05-t00`, W, projects)).toMatchObject({ project: 'koine' });
  });
  it('main checkouts and Calculator/ are outside; tools/skills/ and skills-live are refused (row 54)', () => {
    expect(recognise('/w/repos/koine', W, projects)).toEqual({ kind: 'outside' });
    expect(recognise('/Users/o/Documents/Calculator', W, projects)).toEqual({ kind: 'outside' });
    expect(recognise(`${W}/koine`, W, projects)).toEqual({ kind: 'outside' });
    expect(recognise(`${W}/koine/skills-live`, W, projects)).toMatchObject({ kind: 'refused', code: 'skills' });
    expect(recognise(`${W}/koine/0.3-x/tools/skills/koine-line`, W, projects)).toMatchObject({ kind: 'refused', code: 'skills' });
  });
  it('the directory is the one handed beside the request (the socket reads it of the peer process), never a cwd in the request (koine/0.3/A05/T03 D3, DD-278)', async () => {
    const { agent, server } = setup();
    const kalyx = { type: 'notice.send', subject: 'kalyx', payload: { to: ['koine'], about: 'kalyx#1', kind: 'consult' } };
    expect(await agent.handle({ op: 'submit', cwd: `${W}/koine/kalyx-0.2-cd57`, actor: ACTOR, events: [kalyx] }, KOINE)).toMatchObject({ ok: false, project: 'koine', outcomes: [{ status: 'refused', code: 'other-project-subject' }] });
    expect(await agent.handle({ op: 'submit', cwd: KOINE, actor: ACTOR, events: [kalyx] }, `${W}/koine/kalyx-0.2-cd57/atlas`)).toMatchObject({ ok: true, project: 'kalyx', outcomes: [{ status: 'stored' }] });
    expect(server.events).toMatchObject([{ project: 'kalyx', subject: 'kalyx', mode: 'ledger' }]);
    expect(await agent.handle({ op: 'status', cwd: KOINE, actor: ACTOR }, '/w/repos/koine')).toMatchObject({ ok: false, code: 'not-in-worktree' });
  });
  it('the agent refuses task events from outside a worktree and from tools/skills/', async () => {
    const { agent } = setup();
    expect(await submit(agent, '/w/repos/koine', [resume()])).toMatchObject({ ok: false, code: 'not-in-worktree' });
    expect(await submit(agent, `${W}/koine/skills-live`, [resume()])).toMatchObject({ ok: false, code: 'skills' });
  });
});

describe('what the agent fills in (rows 55–58, 90)', () => {
  it('project, mode, source, actor, at, id and expect; the event is right in form and signed (rows 57, 58)', async () => {
    const { agent, server, publicKey } = setup();
    expect(await submit(agent, KOINE, [resume(), resume()])).toMatchObject({ ok: true, project: 'koine', outcomes: [{ status: 'stored', seq: 1 }, { status: 'stored', seq: 2 }] });
    const [a, b] = server.events;
    expect(a).toMatchObject({ project: 'koine', mode: 'shadow', source: 'session', actor: ACTOR, at: '2026-12-05T11:00:00Z', expect: 0, id: 'agent-test-000001' });
    expect(b.expect).toBe(1);
    expect(validateEvent(spec, a, true)).toBeUndefined();
    expect(verifyEvent(publicKey, a)).toBe(true);
    const changed = { ...a, payload: { basis: 'c' } };
    expect(verifyEvent(publicKey, changed)).toBe(false);
    const flipped = { ...a, sig: `${(a.sig as string)[0] === 'A' ? 'B' : 'A'}${(a.sig as string).slice(1)}` };
    expect(verifyEvent(publicKey, flipped)).toBe(false);
  });
  it('the mode follows the effectivity table (row 58)', async () => {
    expect([modeFor(undefined, 'session'), modeFor('影子', 'session'), modeFor('已回退', 'session'), modeFor('台账', 'session')]).toEqual([undefined, 'shadow', 'shadow', 'ledger']);
    expect([modeFor(undefined, 'importer'), modeFor('影子', 'importer'), modeFor('台账', 'importer')]).toEqual(['derived', 'derived', undefined]);
    const { agent, server } = setup();
    await submit(agent, KALYX, [resume('kalyx/0.2/F04/T00')]);
    expect(server.events[0].mode).toBe('ledger');
    expect(await submit(agent, `${W}/kosmo/f08-t00`, [resume('kosmo/0.1/F08/T02')])).toMatchObject({ ok: false, outcomes: [{ status: 'refused', code: 'not-effective' }] });
    const imported = await agent.submitInternal('importer', { session: 'project', label: 'importer' }, [{ project: 'kosmo', type: 'genesis', subject: 'kosmo', payload: { fact: 'id.floor', value: { prefix: 'UD', max: 70 }, source: 'koine@3942d0bf:progress/projects/kosmo-0.1.md:1' } }]);
    expect(imported).toMatchObject([{ status: 'stored' }]);
    expect(server.events[1]).toMatchObject({ mode: 'derived', source: 'importer' });
    expect(await agent.submitInternal('importer', { session: 'project', label: 'importer' }, [{ project: 'kalyx', type: 'genesis', subject: 'kalyx', payload: { fact: 'x', value: {}, source: 'koine@3942d0bf:a.md:1' } }])).toMatchObject([{ code: 'not-effective' }]);
  });
  it('reads the effectivity table of tracking.md with the spec of metadata.md (row 58)', () => {
    const metadata = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
    const tracking = '# x\n\n## 台账生效表\n\n| 项目 | 阶段 | 状态 |\n| --- | --- | --- |\n| koine | 0.3 | 影子 |\n| `kalyx` | 0.2 | 台账 |\n| kosmo | 0.1 | 已回退 |\n';
    expect([...parseEffectivity(tracking, metadata)]).toEqual([['koine', '影子'], ['kalyx', '台账'], ['kosmo', '已回退']]);
    expect(() => parseEffectivity(tracking.replace('影子', '切换中'), metadata)).toThrow(/state/);
    // This checkout's table, by the shape of T55 (metadata.md#t55-跟踪约定台账生效表), not its rows: each project's state
    // changes with its cutover or rollback pull request (koine/0.3/A04/T03 D4, 0.3's DD-370). At least one row, each
    // project a key of the project key table, once; each stage a version; each state a value of 台账状态; and the same
    // text with koine's row read 台账, as its cutover writes it.
    const { spec: table } = parseTableSpec(metadata, parseCtx('0'.repeat(40)));
    const t55 = table!.type('T55')!;
    expect(t55.columns.map(c => c.valueType)).toEqual(['项目键', '版本', '台账状态']);
    const keys = new Set(table!.projectKeys.map(k => k.key));
    const states = table!.enumeration(t55.columns[2].valueType);
    const shape = (text: string): Map<string, string> => {
      const rows = effectivityRows(text, metadata);
      expect(rows.length).toBeGreaterThan(0);
      expect(new Set(rows.map(r => r.project)).size).toBe(rows.length);
      for (const r of rows) {
        expect(keys).toContain(r.project);
        expect(r.stage).toMatch(/^[0-9]+\.[0-9]+$/);
        expect(states).toContain(r.state);
      }
      expect([...parseEffectivity(text, metadata)]).toEqual(rows.map(r => [r.project, r.state]));
      return new Map(rows.map(r => [r.project, r.state]));
    };
    const real = readFileSync(new URL('../../../docs/governance/tracking.md', import.meta.url), 'utf8');
    expect(shape(real).has('koine')).toBe(true);
    const cutover = real.replace(/^\| koine \| ([0-9]+\.[0-9]+) \| [^|]+ \|$/m, '| koine | $1 | 台账 |');
    expect(shape(cutover).get('koine')).toBe('台账');
  });
  it('a session cannot write as the importer, the reconciler or the exporter (row 90)', async () => {
    const { agent, server } = setup();
    for (const source of ['importer', 'reconciler', 'exporter']) {
      expect(await submit(agent, KOINE, [{ ...resume(), source }])).toMatchObject({ ok: false, outcomes: [{ status: 'refused', code: 'source-not-allowed' }] });
    }
    expect(await submit(agent, KOINE, [{ ...resume(), source: 'transcribed' }])).toMatchObject({ outcomes: [{ code: 'source-not-allowed' }] });
    expect(server.events).toEqual([]);
  });
  it('the declared project and the subject are the worktree\'s (row 55)', async () => {
    const { agent } = setup();
    expect(await submit(agent, KOINE, [{ ...resume(), project: 'kalyx' }])).toMatchObject({ outcomes: [{ code: 'other-project' }] });
    expect(await submit(agent, KOINE, [resume('kalyx/0.2/F04/T00')])).toMatchObject({ outcomes: [{ code: 'other-project-subject' }] });
  });
  it('new numbers only from the project session; a proof session\'s events through the project session (row 56)', async () => {
    const { agent } = setup();
    const task = { session: 'task', label: 't' };
    expect(await agent.handle({ op: 'take', actor: task, prefix: 'OD-D' }, KOINE)).toMatchObject({ ok: false, code: 'not-project-session' });
    const finding = { stage: 'koine/0.3', date: '2026-12-08', severity: '中', origin: 'o', text: 't', suggestion: 's', assignees: [] };
    expect(await submit(agent, KOINE, [{ type: 'finding.open', subject: 'DD-300', payload: finding }], task)).toMatchObject({ outcomes: [{ code: 'not-project-session' }] });
    expect(await submit(agent, KOINE, [resume()], { ...task, role: 'proof' })).toMatchObject({ outcomes: [{ code: 'proof-not-by-project' }] });
    expect(await submit(agent, KOINE, [resume()], { ...ACTOR, role: 'proof' })).toMatchObject({ ok: true });
  });
  it('the guards of atlas/shared decide (row 66): a second wait is refused with their code', async () => {
    const { agent } = setup();
    const wait = { type: 'wait.set', subject: A, payload: { reason: 'ci', criteria: [], on: 'koine#901', until: 'CI' } };
    expect(await submit(agent, KOINE, [wait, wait, resume()])).toMatchObject({ ok: false, outcomes: [{ status: 'stored' }, { status: 'refused', code: 'wait-set' }, { status: 'skipped' }] });
  });
});

describe('offline (rows 59–62)', () => {
  it('queues signed events with their expect while homelab is unreachable, keeps them across a restart, posts them in order (row 59)', async () => {
    const s = setup();
    s.server.online = false;
    expect(await submit(s.agent, KOINE, [resume(), resume()])).toMatchObject({ ok: true, outcomes: [{ status: 'queued' }, { status: 'queued' }], waiting: 2 });
    const queue = s.deps.store.project('koine').queue;
    expect(queue.map(e => (e.signed ? e.event.expect : -1))).toEqual([0, 1]);
    const again = new Agent({ ...s.deps, store: new Store(s.dir) });
    s.server.online = true;
    expect(await again.refresh()).toBe(true);
    expect(s.server.posted).toEqual(['agent-test-000001', 'agent-test-000002']);
    expect(new Store(s.dir).project('koine').queue).toEqual([]);
  });
  it('judges queued events again on the server\'s state; a refused one is dropped and the session told, never rewritten (row 60)', async () => {
    const s = setup();
    s.server.online = false;
    const wait = { type: 'wait.set', subject: A, payload: { reason: 'ci', criteria: [], on: 'x', until: 'y' } };
    await submit(s.agent, KOINE, [wait]);
    await submit(s.agent, KOINE, [resume('koine/0.3/A05/T01')]);
    s.server.online = true;
    // Meanwhile the ledger holds a wait on A and an event on T01 the queued ones did not expect.
    s.server.inject({ id: 'other-000001', type: 'wait.set', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: ACTOR, at: '2026-12-05T11:30:00Z', payload: wait.payload, expect: 0, sig: 'A'.repeat(86) + '==' });
    s.server.inject({ id: 'other-000002', type: 'task.pause', project: 'koine', subject: 'koine/0.3/A05/T01', mode: 'shadow', source: 'session', actor: ACTOR, at: '2026-12-05T11:30:00Z', payload: { decision: 'OD-D236', record: 'r' }, expect: 0, sig: 'A'.repeat(86) + '==' });
    const answer = await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE);
    expect(answer.rejected.map(r => [r.type, r.code])).toEqual([['wait.set', 'wait-set'], ['task.resume', 'server-409']]);
    expect(s.server.posted).toEqual([]);
    expect((await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).rejected).toEqual([]);
  });
  it('numbers of the lease are used offline as online (row 61)', async () => {
    const s = setup();
    expect(await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'OD-D' }, KOINE)).toMatchObject({ ok: true, number: 'OD-D01' });
    s.server.online = false;
    const take = await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'OD-D' }, KOINE);
    expect(take).toMatchObject({ ok: true, number: 'OD-D02' });
    const open = { type: 'decision.open', subject: 'OD-D02', payload: { question: 'q', options: ['a'], tasks: [A], criteria: [], asked_by: 'calculator-12' } };
    expect(await submit(s.agent, KOINE, [open])).toMatchObject({ ok: true, outcomes: [{ status: 'queued' }] });
    // Nothing of OD-D may be returned while its events wait (row 68).
    expect(await submit(s.agent, KOINE, [{ type: 'id.return', subject: 'OD-D', payload: { from: 5, to: 10 } }])).toMatchObject({ outcomes: [{ code: 'prefix-queued' }] });
    s.server.online = true;
    await s.agent.refresh();
    expect(s.server.events.map(e => [e.type, e.subject])).toEqual([['id.lease', 'OD-D'], ['decision.open', 'OD-D02']]);
  });
  it('outside a worktree, events of no task wait unsigned under their project, sent from that project\'s worktree only (row 62)', async () => {
    const s = setup();
    const send = { type: 'notice.send', subject: 'koine', project: 'koine', payload: { to: ['krepi'], about: 'koine#901', kind: 'consult' } };
    expect(await submit(s.agent, '/w/repos/koine', [send])).toMatchObject({ ok: true, outcomes: [{ status: 'queued' }] });
    expect(await submit(s.agent, '/w/repos/koine', [{ ...send, project: undefined }])).toMatchObject({ ok: false, code: 'no-declared-project' });
    expect(s.deps.store.project('koine').queue).toMatchObject([{ signed: false }]);
    await s.agent.handle({ op: 'flush', actor: ACTOR }, KRYPI);
    expect(s.server.events).toEqual([]);
    await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE);
    expect(s.server.events).toMatchObject([{ type: 'notice.send', project: 'koine', mode: 'shadow', source: 'session' }]);
    expect(s.deps.store.project('koine').queue).toEqual([]);
  });
});

describe('review 1: the queue and the order of checks (M1, M3, L1–L3)', () => {
  it('a return queued offline is posted later: the queue it is judged against leaves it out (M1)', async () => {
    const s = setup();
    expect(await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'OD-D' }, KOINE)).toMatchObject({ number: 'OD-D01' });
    s.server.online = false;
    expect(await submit(s.agent, KOINE, [{ type: 'id.return', subject: 'OD-D', payload: { from: 6, to: 10 } }])).toMatchObject({ ok: true, outcomes: [{ status: 'queued' }] });
    s.server.online = true;
    const answer = await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE);
    expect(answer.rejected).toEqual([]);
    expect(s.server.events.map(e => e.type)).toEqual(['id.lease', 'id.return']);
  });
  it('numbers handed to a session are not returned (L2)', async () => {
    const s = setup();
    for (let i = 0; i < 7; i++) await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'OD-D' }, KOINE);
    expect(await submit(s.agent, KOINE, [{ type: 'id.return', subject: 'OD-D', payload: { from: 7, to: 10 } }])).toMatchObject({ outcomes: [{ code: 'number-used' }] });
    expect(await submit(s.agent, KOINE, [{ type: 'id.return', subject: 'OD-D', payload: { from: 8, to: 10 } }])).toMatchObject({ ok: true });
  });
  it('the form is checked before the guards (L3)', async () => {
    const s = setup();
    expect(await submit(s.agent, KOINE, [{ type: 'id.return', subject: 'OD-D', payload: { from: 'x', to: 10 } }])).toMatchObject({ outcomes: [{ code: 'form-400' }] });
  });
  it('an unsigned draft leaves the queue only with a result (L1)', async () => {
    const s = setup();
    const send = { type: 'notice.send', subject: 'koine', project: 'koine', payload: { to: ['krepi'], about: 'koine#901', kind: 'consult' } };
    await submit(s.agent, '/w/repos/koine', [send]);
    const post = s.server.post.bind(s.server);
    s.server.post = async () => {
      throw new Error('boom');
    };
    await expect(s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE)).rejects.toThrow('boom');
    expect(s.deps.store.project('koine').queue).toMatchObject([{ signed: false }]);
    s.server.post = post;
    await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE);
    expect(s.server.events).toMatchObject([{ type: 'notice.send' }]);
    expect(s.deps.store.project('koine').queue).toEqual([]);
  });
  it('a queued event the server already stored (its answer lost) leaves the queue as stored, not refused (verification L-b)', async () => {
    const s = setup();
    s.server.online = false;
    const wait = { type: 'wait.set', subject: A, payload: { reason: 'ci', criteria: [], on: 'x', until: 'y' } };
    await submit(s.agent, KOINE, [wait]);
    const queued = s.deps.store.project('koine').queue[0];
    s.server.online = true;
    s.server.inject(queued.signed ? queued.event : {});
    const answer = await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE);
    expect(answer.rejected).toEqual([]);
    expect(s.server.events).toHaveLength(1);
    expect(s.deps.store.project('koine').queue).toEqual([]);
  });
  it('a draft queued outside a worktree has its id at once; one already stored is not sent twice (verification L-a)', async () => {
    const s = setup();
    const send = { type: 'notice.send', subject: 'koine', project: 'koine', payload: { to: ['krepi'], about: 'koine#901', kind: 'consult' } };
    await submit(s.agent, '/w/repos/koine', [send]);
    const entry = s.deps.store.project('koine').queue[0];
    const id = entry.signed ? '' : String(entry.draft.id);
    expect(id).toMatch(/^agent-test-/);
    // Sent before a crash that came before it was dequeued: the server holds an event with that id.
    s.server.inject({ id, type: 'notice.send', project: 'koine', subject: 'koine', mode: 'shadow', source: 'session', actor: ACTOR, at: '2026-12-05T11:00:00Z', payload: send.payload, expect: 0, sig: 'A'.repeat(86) + '==' });
    const flushed = await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE);
    expect(flushed.rejected).toEqual([]); // dequeued as stored, not sent again and refused (verification r2, L2)
    expect(s.server.events.map(e => e.id)).toEqual([id]);
    expect(s.deps.store.project('koine').queue).toEqual([]);
  });
  it('another event under a reused id is not taken for stored: posted, refused by the server, and told (verification r2, L1)', async () => {
    const s = setup();
    const other = { type: 'task.resume', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: ACTOR, at: '2026-12-05T11:00:00Z', payload: { basis: 'b' }, expect: 0, sig: 'A'.repeat(86) + '==' };
    // signed, queued offline
    s.server.online = false;
    await submit(s.agent, KOINE, [{ type: 'wait.set', subject: A, id: 'reused-000001', payload: { reason: 'ci', criteria: [], on: 'x', until: 'y' } }]);
    s.server.online = true;
    s.server.inject({ ...other, id: 'reused-000001' });
    expect((await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).rejected).toMatchObject([{ id: 'reused-000001', code: 'server-409' }]);
    // unsigned, queued outside a worktree
    s.server.inject({ ...other, id: 'reused-000002', expect: 1 });
    await submit(s.agent, '/w/repos/koine', [{ type: 'notice.send', subject: 'koine', project: 'koine', id: 'reused-000002', payload: { to: ['krepi'], about: 'a', kind: 'consult' } }]);
    expect((await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE)).rejected).toMatchObject([{ id: 'reused-000002', code: 'server-409' }]);
    expect(s.server.events.map(e => e.type)).toEqual(['task.resume', 'task.resume']);
  });
  it('what a session wrote goes to the log as JSON strings (verification L-d)', async () => {
    const lines: string[] = [];
    const s = setup({ log: m => lines.push(m) });
    await submit(s.agent, '/w/repos/koine', [{ type: 'notice.send', subject: 'koine', project: 'koine', id: 'bad\nforged line', payload: { to: ['krepi'], about: 'a', kind: 'consult' } }]);
    await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE);
    expect(lines.some(l => l.includes('"bad\\nforged line"'))).toBe(true);
    expect(lines.every(l => !l.includes('\n'))).toBe(true);
  });
  it('the importer\'s effective claims before a cutover are stored (M3); a proof session takes no number (L8)', async () => {
    const s = setup();
    const close = { project: 'kosmo', type: 'claim.confirm', subject: 'kosmo/0.1/F08/T02', payload: { claim: 'close', record: 'progress/history/kosmo/x.md', values: { result: 'PASS' }, commit: 'c'.repeat(40) } };
    // The close is guarded against the task's imported status row (koine/0.3/A05/T02, OD-D285 question 4).
    expect(await s.agent.submitInternal('importer', { session: 'project', label: 'importer' }, [close])).toMatchObject([{ status: 'refused', code: 'no-genesis' }]);
    const row = { project: 'kosmo', type: 'genesis', subject: 'kosmo', payload: { fact: 'task.row', value: { id: 'kosmo/0.1/F08/T02', page: 'progress/projects/kosmo-0.1.md', after: null, cells: ['`kosmo/0.1/F08/T02`', 'COMPLETE', 'PASS', 'n'], work: 'COMPLETE', result: 'PASS' }, source: 'koine@3942d0bf:progress/projects/kosmo-0.1.md:40' } };
    const out = await s.agent.submitInternal('importer', { session: 'project', label: 'importer' }, [row, close]);
    expect(out).toMatchObject([{ status: 'stored' }, { status: 'stored' }]);
    expect(await s.agent.handle({ op: 'take', actor: { ...ACTOR, role: 'proof' }, prefix: 'OD-D' }, KOINE)).toMatchObject({ ok: false, code: 'proof-takes-no-number' });
  });
});

describe('leases and the mirror (rows 63–65)', () => {
  it('leases and queues are the project\'s, not the session\'s: a second session goes on with the numbers left (row 63)', async () => {
    const s = setup();
    expect(await s.agent.handle({ op: 'take', actor: { session: 'project', label: 'calculator-12' }, prefix: 'DD' }, KOINE)).toMatchObject({ number: 'DD-01' });
    expect(await s.agent.handle({ op: 'take', actor: { session: 'project', label: 'calculator-7' }, prefix: 'DD' }, `${W}/koine/0.3-g00-t03`)).toMatchObject({ number: 'DD-02' });
    expect(s.deps.store.project('koine').taken).toEqual({ DD: [1, 2] });
    expect(s.deps.store.projects()).toEqual(['koine']);
  });
  it('when the lease is used up and homelab unreachable, taking a number is refused with lease-exhausted (row 64)', async () => {
    const s = setup();
    s.server.online = false;
    expect(await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'OD-D' }, KOINE)).toMatchObject({ ok: false, code: 'lease-exhausted' });
    s.server.online = true;
    for (let i = 1; i <= 9; i++) await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'OD-D' }, KOINE);
    // Ten numbers a lease; with one left the agent leased the next segment.
    expect(s.server.events.filter(e => e.type === 'id.lease').map(e => e.payload)).toEqual([{ from: 1, to: 10 }, { from: 11, to: 20 }]);
    s.server.online = false;
    for (let i = 10; i <= 20; i++) expect(await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'OD-D' }, KOINE)).toMatchObject({ number: `OD-D${i}` });
    expect(await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'OD-D' }, KOINE)).toMatchObject({ ok: false, code: 'lease-exhausted' });
  });
  it('ADR: the project that writes the ADR leases one number when it takes one, never ahead; offline it is refused as lease-exhausted (OD-D301 question 2)', async () => {
    const take = (agent: Agent, cwd: string) => agent.handle({ op: 'take', actor: ACTOR, prefix: 'ADR' }, cwd);
    const before = setup();
    expect(await take(before.agent, KALYX)).toMatchObject({ ok: false, code: 'shared-before-all-ledger' });
    const s = setup({ effectivity: sampleEffectivity(FIVE) });
    s.server.inject({ id: 'ig-adr', type: 'genesis', project: 'koine', subject: 'koine', mode: 'derived', source: 'importer', actor: ACTOR, at: '2026-12-05T10:00:00Z', payload: { fact: 'id.floor', value: { prefix: 'ADR', max: 83 }, source: 'koine@0000000:docs/decisions/0083-koine-single-record.md:1' } });
    expect(await take(s.agent, KALYX)).toMatchObject({ ok: true, project: 'kalyx', number: 'ADR-0084' });
    // kalyx's number is not koine's: koine leases the next one.
    expect(await take(s.agent, KOINE)).toMatchObject({ ok: true, project: 'koine', number: 'ADR-0085' });
    expect(await take(s.agent, KOINE)).toMatchObject({ ok: true, number: 'ADR-0086' });
    expect(s.server.events.filter(e => e.type === 'id.lease').map(e => [e.project, e.payload])).toEqual([
      ['kalyx', { from: 84, to: 84 }], ['koine', { from: 85, to: 85 }], ['koine', { from: 86, to: 86 }],
    ]);
    s.server.online = false;
    expect(await take(s.agent, KOINE)).toMatchObject({ ok: false, code: 'lease-exhausted' });
  });
  /** A session of `cwd` takes one number of `prefix` with the effectivity table `rows`, the floor of `prefix` at `floor`: the answer in short, and the leases. */
  async function takes(cwd: string, prefix: string, floor: number, rows: Record<string, LedgerState>) {
    const s = setup({ effectivity: sampleEffectivity(rows) });
    s.server.inject({ id: `ig-${prefix.toLowerCase()}`, type: 'genesis', project: 'koine', subject: 'koine', mode: 'derived', source: 'importer', actor: ACTOR, at: '2026-12-05T10:00:00Z', payload: { fact: 'id.floor', value: { prefix, max: floor }, source: 'koine@0000000:progress/README.md:1' } });
    const a = await s.agent.handle({ op: 'take', actor: ACTOR, prefix }, cwd);
    return [a.ok ? `${a.project} ${a.number}` : a.code, ...s.server.events.filter(e => e.type === 'id.lease').map(e => [e.project, e.mode, e.payload])];
  }
  it('krino in 台账 takes its numbers: FD leased five at a time, OD-F three (koine/0.3/A05/T11 D1 (i), D2)', async () => {
    const rows = { ...FIVE, krino: '台账' as const };
    expect({ FD: await takes(KRINO, 'FD', 5, rows), 'OD-F': await takes(KRINO, 'OD-F', 12, rows) }).toEqual({
      FD: ['krino FD-06', ['krino', 'ledger', { from: 6, to: 10 }]], 'OD-F': ['krino OD-F13', ['krino', 'ledger', { from: 13, to: 15 }]],
    });
  });
  it('koine takes an ADR number whatever krino\'s row reads, and none while one of the five is rolled back (koine/0.3/A05/T11 D1 (ii), D2; OD-D661)', async () => {
    const koine = (krino?: LedgerState, others: Record<string, LedgerState> = {}) => takes(KOINE, 'ADR', 102, { ...FIVE, ...others, ...(krino ? { krino } : {}) });
    const leased = ['koine ADR-0103', ['koine', 'ledger', { from: 103, to: 103 }]];
    expect({ 'no row': await koine(), 影子: await koine('影子'), 台账: await koine('台账'), 已回退: await koine('已回退') }).toEqual({ 'no row': leased, 影子: leased, 台账: leased, 已回退: leased });
    for (const krino of [undefined, '台账', '已回退'] as const) expect(await koine(krino, { kosmo: '已回退' })).toEqual(['shared-before-all-ledger']);
  });
  it('the mirror holds the stored events and the head, survives a restart, and refuses a broken chain (row 65)', async () => {
    const s = setup();
    await submit(s.agent, KOINE, [resume(), resume()]);
    expect(s.deps.store.head()).toEqual({ seq: 2, hash: s.server.events[1].hash });
    const again = new Store(s.dir);
    expect(again.mirror().map(e => e.seq)).toEqual([1, 2]);
    const file = path.join(s.dir, 'mirror.jsonl');
    writeFileSync(file, readFileSync(file, 'utf8').replace('"basis":"b"', '"basis":"c"'));
    expect(() => new Store(s.dir)).toThrow(/hash does not match/);
  });
  it('a torn last line is cut off at load, so later events are kept; a bad line before it stops the agent (review M5)', async () => {
    const s = setup();
    await submit(s.agent, KOINE, [resume()]);
    const file = path.join(s.dir, 'mirror.jsonl');
    const whole = readFileSync(file, 'utf8');
    writeFileSync(file, `${whole}{"seq":2,"ty`);
    const store = new Store(s.dir);
    expect(readFileSync(file, 'utf8')).toBe(whole);
    const agent = new Agent({ ...s.deps, store });
    await submit(agent, KOINE, [resume(), resume()]);
    expect(new Store(s.dir).head().seq).toBe(3);
    writeFileSync(file, `{"broken"\n${readFileSync(file, 'utf8')}`);
    expect(() => new Store(s.dir)).toThrow(/line 1 is not JSON/);
  });
});

const preview = (agent: Agent, cwd: string, events: unknown[], actor: Record<string, unknown> = ACTOR): Promise<Answer> => agent.handle({ op: 'preview', actor, events }, cwd);
const waitOn = (subject = A) => ({ type: 'wait.set', subject, payload: { reason: 'ci', criteria: [], on: 'x', until: 'y' } });

describe('the preview (koine/0.3/A03/T01 inventory no 1–4 and 82)', () => {
  it('completes and judges the drafts as submit would, each after the ones before it; nothing is signed, queued or sent', async () => {
    const s = setup();
    const a = await preview(s.agent, KOINE, [resume(), resume()]);
    expect(a).toMatchObject({
      ok: true, project: 'koine',
      outcomes: [{ status: 'preview', event: { type: 'task.resume', project: 'koine', mode: 'shadow', source: 'session', actor: ACTOR, expect: 0 } }, { status: 'preview', event: { expect: 1 } }],
    });
    expect(a.outcomes![0].event).not.toHaveProperty('sig');
    // A second wait on the task after the first, in one preview, is refused as submit would refuse it.
    expect(await preview(s.agent, KOINE, [waitOn(), waitOn()])).toMatchObject({ ok: false, outcomes: [{ status: 'preview' }, { status: 'refused', code: 'wait-set' }] });
    expect(await preview(s.agent, `${W}/kosmo/f08-t00`, [resume('kosmo/0.1/F08/T02')])).toMatchObject({ ok: false, outcomes: [{ status: 'refused', code: 'not-effective' }] });
    expect([s.server.events, s.deps.store.project('koine').queue, s.deps.store.projects()]).toEqual([[], [], []]);
  });
  it('judges on the events queued while homelab is unreachable', async () => {
    const s = setup();
    s.server.online = false;
    expect(await submit(s.agent, KOINE, [waitOn()])).toMatchObject({ outcomes: [{ status: 'queued' }] });
    expect(await preview(s.agent, KOINE, [waitOn()])).toMatchObject({ ok: false, outcomes: [{ status: 'refused', code: 'wait-set' }] });
    expect(await preview(s.agent, KOINE, [resume()])).toMatchObject({ ok: true, outcomes: [{ status: 'preview', event: { expect: 1 } }] });
  });
  it('outside a worktree the guards do not judge (the cell texts are still checked): events of no task would wait under their project; task events are refused (row 82)', async () => {
    const s = setup();
    const send = { type: 'notice.send', subject: 'koine', project: 'koine', payload: { to: ['krepi'], about: 'koine#901', kind: 'consult' } };
    expect(await preview(s.agent, '/w/repos/koine', [send])).toMatchObject({ ok: true, outcomes: [{ status: 'outside', reason: expect.stringMatching(/worktree of koine/) }] });
    expect(await preview(s.agent, '/w/repos/koine', [resume()])).toMatchObject({ ok: false, code: 'not-in-worktree' });
    expect(await preview(s.agent, '/w/repos/koine', [{ ...send, project: undefined }])).toMatchObject({ ok: false, code: 'no-declared-project' });
    expect(s.deps.store.projects()).toEqual([]);
  });
});

describe('the cell texts are checked on each way a session\'s draft takes, before it is signed (koine/0.4/A05/T01 D1; DD-414)', () => {
  const OUTSIDE = '/w/repos/koine';
  const PAGE = 'progress/projects/koine-0.3.md';
  // Links a record whose pull request is not merged, and cites a line without a commit (0.3's DD-404 and DD-406).
  const LINKS = '见 [批次记录](/progress/history/koine/2026-12-08-a05-t01-batch2.md)';
  const CITES = `见 ${PAGE}:399`;
  const main = { files: () => new Set([PAGE]), koineMain: () => 'a'.repeat(40) };
  const ask = (question: string, n = 1) => ({ type: 'decision.open', project: 'koine', subject: `OD-D0${n}`, payload: { question, options: ['a'], tasks: [], criteria: [], asked_by: 'x' } });
  /** An agent that read koine's main, OD-D's first segment leased and its first two numbers taken. */
  async function reading(o: Partial<AgentDeps> = {}) {
    const s = setup({ ...main, ...o });
    for (const number of ['OD-D01', 'OD-D02']) expect(await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'OD-D' }, KOINE)).toMatchObject({ number });
    return s;
  }
  const types = (s: { server: FakeServer }) => s.server.events.map(e => [e.type, e.subject]);
  const LEASED = [['id.lease', 'OD-D']];

  it('preview: a link to a file main does not hold and a line break, in a question (DD-415, DD-416)', async () => {
    const s = await reading();
    const p = await preview(s.agent, KOINE, [ask(LINKS)]);
    expect.soft(p).toMatchObject({ ok: false, outcomes: [{ index: 0, status: 'refused', code: 'cell-link', reason: expect.stringContaining('payload.question (T12 待决定事项), cell-link: a link the rendered page resolves to progress/history/koine/2026-12-08-a05-t01-batch2.md, which is not a file of koine\'s main at aaaaaaaa: ') }] });
    expect.soft(await preview(s.agent, KOINE, [ask('第一行\n第二行')])).toMatchObject({ ok: false, outcomes: [{ index: 0, status: 'refused', code: 'cell-newline' }] });
    expect(await preview(s.agent, KOINE, [ask('一行')])).toMatchObject({ ok: true });
  });
  it('preview outside a worktree: the same', async () => {
    const s = await reading();
    expect.soft(await preview(s.agent, OUTSIDE, [ask('一行'), ask(LINKS, 2)])).toMatchObject({ ok: false, outcomes: [{ index: 0, status: 'outside' }, { index: 1, status: 'refused', code: 'cell-link' }] });
    expect.soft(await preview(s.agent, OUTSIDE, [ask('第一行\r\n第二行')])).toMatchObject({ ok: false, outcomes: [{ index: 0, status: 'refused', code: 'cell-newline' }] });
  });
  it('submit, without a preview: refused as by a guard, the drafts after it skipped, nothing of them sent or queued', async () => {
    const s = await reading();
    expect.soft(await submit(s.agent, KOINE, [ask(CITES), ask('一行', 2)])).toMatchObject({
      ok: false, outcomes: [{ index: 0, status: 'refused', code: 'cell-citation', reason: expect.stringContaining(`payload.question (T12 待决定事项), cell-citation: the line citation ${PAGE}:399 `) }, { index: 1, status: 'skipped' }],
    });
    expect.soft(types(s)).toEqual(LEASED);
    // homelab not answering: refused all the same, not queued
    s.server.online = false;
    expect.soft((await submit(s.agent, KOINE, [ask(LINKS)])).outcomes).toMatchObject([{ status: 'refused', code: 'cell-link' }]);
    expect(s.deps.store.project('koine').queue).toEqual([]);
  });
  it('queued from outside a worktree: one that does not pass, and none is queued; the answer says which, and its cell', async () => {
    const s = await reading();
    const a = await submit(s.agent, OUTSIDE, [ask('一行'), ask(CITES, 2)]);
    expect.soft(a).toMatchObject({ ok: false, code: 'cell-citation', reason: expect.stringMatching(/^draft 1: payload\.question \(T12 待决定事项\), cell-citation: /) });
    expect.soft(a.outcomes).toBeUndefined();
    expect.soft(s.deps.store.project('koine').queue).toEqual([]);
    expect(await submit(s.agent, OUTSIDE, [ask('一行')])).toMatchObject({ ok: true, outcomes: [{ status: 'queued' }] });
  });
  it('a draft that waits unsigned: taken from the queue and told when its project\'s worktree would sign it; the one after it goes', async () => {
    const s = await reading();
    // queued by an agent that did not check them, as before a reinstall
    const before = new Agent({ ...s.deps, files: undefined });
    expect(await submit(before, OUTSIDE, [ask(CITES), ask('一行', 2)])).toMatchObject({ ok: true });
    const f = await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE);
    expect.soft(f.rejected).toMatchObject([{ type: 'decision.open', subject: 'OD-D01', code: 'cell-citation', source: 'session', reason: expect.stringContaining('payload.question (T12 待决定事项)') }]);
    expect.soft(types(s)).toEqual([...LEASED, ['decision.open', 'OD-D02']]);
    expect(s.deps.store.project('koine').queue).toEqual([]);
    expect((await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE)).rejected).toEqual([]);
  });
  it('a line break is refused by an agent that read no file of main too; the agent\'s own writers are not judged', async () => {
    const s = await reading({ files: undefined });
    expect.soft((await submit(s.agent, KOINE, [ask('第一行\n第二行')])).outcomes).toMatchObject([{ status: 'refused', code: 'cell-newline' }]);
    expect(await s.agent.submitInternal('reconciler', ACTOR, [ask('第一行\n第二行')])).toMatchObject([{ status: 'stored' }]);
  });

  describe('what main as read refuses is judged once main has been fetched and read again (D4; DD-546)', () => {
    const HELD = 'progress/history/koine/2026-12-08-a05-t01-batch2.md';
    /** An agent whose main is behind: `next` is what a fetch now gives (the record merged, or why it failed); `asked` counts the fetches. */
    async function behind(next: () => string | undefined | Promise<string | undefined>, o: Partial<AgentDeps> = {}) {
      const at = { files: new Set([PAGE]), commit: 'a'.repeat(40), asked: 0 };
      const s = await reading({ files: () => at.files, koineMain: () => at.commit, reread: async () => (at.asked++, next()), ...o });
      const merge = () => void Object.assign(at, { files: new Set([PAGE, HELD]), commit: 'b'.repeat(40) });
      return { ...s, at, merge };
    }
    const NOT_READ = (why: string) => `(docs/governance/metadata.md#发现) (judged on koine main aaaaaaaa, which could not be read again just now: ${why})`;

    it('a record merged a moment ago: previewed, written, queued from outside a worktree and signed when it waited, after one fetch each', async () => {
      for (const way of ['preview', 'submit', 'outside', 'preview outside', 'waiting'] as const) {
        const s = await behind(() => (s.merge(), undefined));
        if (way === 'waiting') {
          await submit(new Agent({ ...s.deps, files: undefined, reread: undefined }), OUTSIDE, [ask(LINKS)]);
          const f = await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE);
          expect.soft([way, f.rejected, types(s)]).toEqual([way, [], [...LEASED, ['decision.open', 'OD-D01']]]);
        } else {
          const a = await (way.startsWith('preview') ? preview : submit)(s.agent, way.endsWith('outside') ? OUTSIDE : KOINE, [ask(LINKS), ask('一行', 2)]);
          expect.soft([way, a.ok, a.reason], JSON.stringify(a)).toEqual([way, true, undefined]);
        }
        expect.soft([way, s.at.asked]).toEqual([way, 1]);
      }
    });
    it('not on main then either: refused, naming the commit read by then; nothing is fetched for a text main does not refuse, nor for a line break alone', async () => {
      const s = await behind(() => void (s.at.commit = 'b'.repeat(40)));
      expect.soft((await preview(s.agent, KOINE, [ask(LINKS)])).outcomes![0].reason).toMatch(/not a file of koine's main at bbbbbbbb: .*\(docs\/governance\/metadata\.md#发现\)$/);
      expect.soft(s.at.asked).toBe(1);
      expect.soft((await preview(s.agent, KOINE, [ask(CITES)])).outcomes).toMatchObject([{ code: 'cell-citation' }]);
      expect.soft(s.at.asked).toBe(2);
      expect.soft((await preview(s.agent, KOINE, [ask('第一行\n第二行')])).outcomes).toMatchObject([{ code: 'cell-newline' }]);
      expect((await submit(s.agent, KOINE, [ask('一行')])).ok).toBe(true);
      expect(s.at.asked).toBe(2);
    });
    it('a draft over the size of an event, or more drafts than a request takes: refused for that, nothing read or fetched for it', async () => {
      const s = await behind(() => undefined);
      for (const way of [preview, submit]) {
        expect.soft((await way(s.agent, KOINE, [ask(`${LINKS} ${'长'.repeat(16384)}`)])).outcomes).toMatchObject([{ status: 'refused', code: 'form-413' }]);
        expect.soft(await way(s.agent, KOINE, Array.from({ length: 101 }, () => ask(LINKS)))).toMatchObject({ ok: false, code: 'bad-request' });
      }
      expect.soft(s.at.asked).toBe(0);
      // outside a worktree the number is not limited
      const more = await behind(() => (more.merge(), undefined));
      expect(await preview(more.agent, OUTSIDE, Array.from({ length: 101 }, () => ask(LINKS)))).toMatchObject({ ok: true });
    });
    it('main not fetched, or not in time: judged on the main read before, and the reason says so', async () => {
      const failed = await behind(() => 'git fetch: Command failed\nfatal: unable to access');
      expect.soft((await preview(failed.agent, KOINE, [ask(LINKS)])).outcomes![0].reason).toContain(NOT_READ('git fetch: Command failed fatal: unable to access'));
      expect.soft((await preview(failed.agent, OUTSIDE, [ask(LINKS)])).outcomes![0].reason).toContain(NOT_READ('git fetch: Command failed fatal: unable to access'));
      expect.soft((await preview(failed.agent, KOINE, [ask('第一行\n第二行')])).outcomes![0].reason).not.toContain('judged on');
      const slow = await behind(() => new Promise(() => undefined), { rereadMs: 50 });
      expect((await submit(slow.agent, KOINE, [ask(LINKS)])).outcomes![0].reason).toContain(NOT_READ('it took more than 0.05 s'));
      expect(types(slow)).toEqual(LEASED);
    });
    it('no other request waits for that fetch', async () => {
      let go!: () => void;
      const s = await behind(() => new Promise(resolve => { go = () => (s.merge(), resolve(undefined)); }));
      const linked = submit(s.agent, KOINE, [ask(LINKS)]);
      expect((await submit(s.agent, KOINE, [ask('一行', 2)])).ok).toBe(true);
      go();
      expect((await linked).ok).toBe(true);
      expect(types(s)).toEqual([...LEASED, ['decision.open', 'OD-D02'], ['decision.open', 'OD-D01']]);
    });
  });

  it('a project without a row in the effectivity table is judged the same, outside a worktree: no stage is asked for', async () => {
    const s = await reading();
    const kosmo = (question: string) => ({ ...ask(question), project: 'kosmo', subject: 'OD-U01' });
    for (const [question, code] of [[LINKS, 'cell-link'], ['第一行\n第二行', 'cell-newline'], [CITES, 'cell-citation']]) {
      expect.soft(await preview(s.agent, OUTSIDE, [kosmo(question)])).toMatchObject({ ok: false, outcomes: [{ code }] });
    }
    expect(await preview(s.agent, OUTSIDE, [kosmo('见 [本页](#发现)')])).toMatchObject({ ok: true });
  });
});

describe('a decision registered again (koine/0.4/A05/T01 D1; DD-476)', () => {
  const OUTSIDE = '/w/repos/koine';
  const open = (o: Record<string, unknown> = {}, payload: Record<string, unknown> = {}) => ({ type: 'decision.open', subject: 'OD-D01', payload: { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'x', ...payload }, ...o });
  const FIRST = '00000000-0000-4000-8000-0000000d0001';
  async function asked() {
    const s = setup();
    expect(await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'OD-D' }, KOINE)).toMatchObject({ number: 'OD-D01' });
    expect((await submit(s.agent, KOINE, [open({ id: FIRST })])).outcomes).toMatchObject([{ status: 'stored', seq: 2 }]);
    return s;
  }
  it('is refused, saying the seq it is registered at and whether the content is the same', async () => {
    const s = await asked();
    expect.soft((await submit(s.agent, KOINE, [open()])).outcomes).toMatchObject([{ status: 'refused', code: 'decision-exists', reason: 'OD-D01 is registered; a correction carries corrects; it was registered at seq 2, with the same content' }]);
    expect.soft((await preview(s.agent, KOINE, [open({}, { question: 'another' })])).outcomes).toMatchObject([{ status: 'refused', code: 'decision-exists', reason: expect.stringContaining('at seq 2, with another content') }]);
    // under an id the ledger holds as another fact, it is a second registration too: another content, or another note
    for (const o of [open({ id: FIRST }, { question: 'another' }), open({ id: FIRST, note: 'n' })]) {
      expect.soft((await submit(s.agent, KOINE, [o])).outcomes).toMatchObject([{ status: 'refused', code: 'decision-exists' }]);
    }
    expect(s.server.events).toHaveLength(2);
    // by one not stored yet: a draft before it of the same request, or one that waits
    const taken = { subject: 'OD-D02' };
    expect(await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'OD-D' }, KOINE)).toMatchObject({ number: 'OD-D02' });
    const unstored = { status: 'refused', code: 'decision-exists', reason: expect.stringMatching(/it was registered by an event not stored yet: one that waits in the agent's queue, or a draft before this one$/) };
    expect.soft((await preview(s.agent, KOINE, [open(taken), open(taken)])).outcomes).toMatchObject([{ status: 'preview' }, unstored]);
    s.server.online = false;
    expect((await submit(s.agent, KOINE, [open(taken)])).outcomes).toMatchObject([{ status: 'queued' }]);
    expect((await submit(s.agent, KOINE, [open(taken)])).outcomes).toMatchObject([unstored]);
  });
  it('sent again under the same id, its answer lost: told that it is written, and where, no second registration', async () => {
    const s = await asked();
    const written = { status: 'refused', code: 'id-stored', reason: `the ledger holds this draft already, under its id ${FIRST}, seq 2: it is written, do not send it again` };
    expect.soft((await preview(s.agent, KOINE, [open({ id: FIRST })])).outcomes).toMatchObject([written]);
    expect.soft((await submit(s.agent, KOINE, [open({ id: FIRST }), open({ subject: 'OD-D02' })])).outcomes).toMatchObject([written, { status: 'skipped' }]);
    // from outside a worktree it waits, and leaves the queue with nothing said, as any draft sent before
    expect(await submit(s.agent, OUTSIDE, [open({ id: FIRST, project: 'koine' })])).toMatchObject({ outcomes: [{ status: 'queued' }] });
    expect(await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE)).toMatchObject({ ok: true, waiting: 0, rejected: [] });
    expect(s.server.events).toHaveLength(2);
  });
  it('so of every other draft a guard refuses for the event it is', async () => {
    const s = setup();
    const id = '00000000-0000-4000-8000-0000000d0002';
    expect((await submit(s.agent, KOINE, [{ ...waitOn(), id }])).outcomes).toMatchObject([{ status: 'stored', seq: 1 }]);
    expect((await submit(s.agent, KOINE, [{ ...waitOn(), id }])).outcomes).toMatchObject([{ status: 'refused', code: 'id-stored', reason: expect.stringContaining('seq 1: it is written') }]);
    expect((await submit(s.agent, KOINE, [waitOn()])).outcomes).toMatchObject([{ status: 'refused', code: 'wait-set' }]);
  });
});

describe('one projection kept by the agent (DD-217; koine/0.3/A03/T01 inventory no 88)', () => {
  it('a request reads only the events stored since the request before, not the whole mirror', async () => {
    const s = setup();
    const store = s.deps.store;
    const real = store.mirror.bind(store);
    let reads = 0;
    store.mirror = () => new Proxy(real() as LedgerEvent[], {
      get: (t, k, r) => {
        if (typeof k === 'string' && /^[0-9]+$/.test(k)) reads++;
        return Reflect.get(t, k, r);
      },
    });
    const n = 40;
    for (let i = 0; i < n; i++) await submit(s.agent, KOINE, [resume()]);
    expect(s.server.events.length).toBe(n);
    // A replay of the mirror on each request read 0 + 1 + … + 39 = 780 events at least.
    expect(reads).toBeLessThan(4 * n);
  });
  it('what another writer stored meanwhile is judged on once the mirror has it', async () => {
    const s = setup();
    await submit(s.agent, KOINE, [resume()]);
    s.server.inject({ id: 'other-000001', type: 'wait.set', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: ACTOR, at: '2026-12-05T11:30:00Z', payload: waitOn().payload, expect: 1, sig: 'A'.repeat(86) + '==' });
    expect(await s.agent.refresh()).toBe(true);
    expect(await preview(s.agent, KOINE, [waitOn()])).toMatchObject({ ok: false, outcomes: [{ status: 'refused', code: 'wait-set' }] });
  });
  it('an internal writer (the reconciler, the importer) is handed the kept projection of the events it computes on', async () => {
    const s = setup();
    // kalyx reads 台账: its events are main's, which the index reads.
    await submit(s.agent, KALYX, [resume('kalyx/0.2/F04/T00'), waitOn('kalyx/0.2/F04/T00')]);
    let seen: [string, string, number] | undefined;
    await s.agent.runInternal('reconciler', { session: 'project', label: 'reconciler' }, (events, kept) => {
      seen = [jcs(kept.state as unknown as Parameters<typeof jcs>[0]), jcs(replay(spec, events) as unknown as Parameters<typeof jcs>[0]), kept.index().waitSeq.get('kalyx/0.2/F04/T00') ?? 0];
      expect(kept.spec).toBe(spec);
      return [];
    });
    expect(seen![0]).toBe(seen![1]);
    expect(seen![2]).toBe(2);
  });
  it('the export reads the projection the agent keeps when it is at the export\'s seq and spec; else none', async () => {
    const s = setup();
    await submit(s.agent, KOINE, [resume(), waitOn()]);
    const p = s.agent.projectionAt(2, spec);
    expect(jcs(p as unknown as Parameters<typeof jcs>[0])).toBe(jcs(replay(spec, s.server.events) as unknown as Parameters<typeof jcs>[0]));
    expect(s.agent.projectionAt(1, spec)).toBeUndefined();
    expect(s.agent.projectionAt(2, { ...spec })).toBeUndefined();
  });
});

/**
 * The in-memory server that goes unreachable right after it stores an event (the shared client's 5-second timeout and
 * 30-second backoff, ledger/agent/server.ts): the agent's reading back of that event fails, and so does the next post.
 */
class DroppingServer extends FakeServer {
  dropAfterPosts = 1;
  override async post(events: readonly Record<string, unknown>[]) {
    const a = await super.post(events);
    if (a.results.some(r => r.status === 201) && --this.dropAfterPosts === 0) this.online = false;
    return a;
  }
}

describe('the internal writers\' events read back (DD-404; koine/0.3/A05/T06 D1 (a), D2)', () => {
  const IMPORTER = { session: 'project', label: 'ledger-importer' };
  /** Four importer drafts of one subject (koine), as the probe of koine/0.3/C01/T00 batch 3 writes them (DD-361). */
  const removal = (n: number) => ({
    id: `ig-probe-${n}`, type: 'genesis', project: 'koine', subject: 'koine', mode: 'derived', source: 'importer' as const,
    payload: { fact: 'decision.row', value: { id: `OD-D${n}`, removed: true }, source: 'koine@a7715188:progress/projects/koine-0.3.md:1' },
  });
  const drafts = [1, 2, 3, 4].map(removal);
  /**
   * The writer's rule on runInternal's answer, as the mirror and the reconciler read it (koine@573d0886:atlas/ledger/import/mirror.ts:534–547,
   * koine@573d0886:atlas/ledger/reconcile/reconcile.ts:483–495): busy, held or a refusal stays at the commit, computed again at the next
   * round; stored, queued and skipped go on. (A refusal of a queued event comes as a refusal of the writer's next call.)
   */
  const goesOn = (out: Awaited<ReturnType<Agent['runInternal']>>) => Array.isArray(out) && !out.some(o => o.status === 'refused');
  const held = (server: FakeServer) => drafts.map(d => server.events.filter(e => e.id === d.id).length);

  it('a draft stored and not read back: the next of its subject is not prepared on the mirror that lacks it; the server holds the four, each once (design row 3)', async () => {
    const server = new DroppingServer();
    const s = setup({ server });
    let out = await s.agent.runInternal('importer', IMPORTER, () => drafts);
    // the link is back, and what waits is posted
    server.online = true;
    expect(await s.agent.refresh()).toBe(true);
    for (let round = 0; !goesOn(out) && round < 3; round++) out = await s.agent.runInternal('importer', IMPORTER, () => drafts);
    expect(goesOn(out)).toBe(true);
    expect(held(server)).toEqual([1, 1, 1, 1]);
    expect(s.deps.store.project('koine').rejections).toEqual([]);
  });

  it('read back: stored one after the other, seq 1–4, and the writer goes on at once, as before (design row 12)', async () => {
    const s = setup();
    const out = await s.agent.runInternal('importer', IMPORTER, () => drafts);
    expect(out).toEqual(drafts.map((d, index) => ({ index, id: d.id, status: 'stored', seq: index + 1 })));
    expect(goesOn(out)).toBe(true);
    expect(s.server.events.map(e => [e.seq, e.id, e.expect])).toEqual(drafts.map((d, i) => [i + 1, d.id, i]));
  });

  it('a queued event refused when it is posted later: told to its writer at its next call with drafts, not to a call that only reads the events (design row 11)', async () => {
    // homelab answers the reading and not the first post: the first draft waits in the queue
    const server = new (class extends FakeServer {
      fails = 1;
      override async post(events: readonly Record<string, unknown>[]) {
        if (this.fails-- > 0) throw new Unreachable('the ledger server does not answer');
        return super.post(events);
      }
    })();
    const s = setup({ server });
    expect(await s.agent.runInternal('importer', IMPORTER, () => drafts)).toBe('busy');
    expect(s.deps.store.project('koine').queue).toHaveLength(1);
    // meanwhile another event of the subject is stored: the queued one's expect is stale, and posted it is refused
    server.inject({ ...removal(9), id: 'ig-other-9', actor: IMPORTER, at: '2026-12-18T19:00:00Z', expect: 0, sig: 'A'.repeat(86) + '==' });
    expect(await s.agent.refresh()).toBe(true);
    expect(s.deps.store.project('koine').queue).toEqual([]);
    // its project's session is told as before
    expect(s.deps.store.project('koine').rejections.map(r => [r.id, r.code])).toEqual([['ig-probe-1', 'server-409']]);
    // a call that only reads the events gets them, and is not told
    let seen: readonly LedgerEvent[] = [];
    expect(await s.agent.runInternal('importer', IMPORTER, evs => ((seen = evs), []))).toEqual([]);
    expect(seen.map(e => e.id)).toEqual(['ig-other-9']);
    // another writer's call with a draft (of another subject) is not told: written as ever, the importer's refusal kept for it
    const krepi = {
      ...removal(5), id: 'ig-krepi-5', project: 'krepi', subject: 'krepi',
      payload: { fact: 'decision.row', value: { id: 'OD-K5', removed: true }, source: 'koine@a7715188:progress/projects/krepi-0.1.md:1' },
    };
    expect(await s.agent.runInternal('reconciler', IMPORTER, () => [krepi])).toEqual([{ index: 0, id: 'ig-krepi-5', status: 'stored', seq: 2 }]);
    expect(s.deps.store.project('koine').internal).toEqual([expect.objectContaining({ id: 'ig-probe-1', code: 'server-409', writer: 'importer' })]);
    // the writer's next call with drafts is told in place of writing them: its alarm
    const told = await s.agent.runInternal('importer', IMPORTER, () => drafts);
    expect(told).toEqual([{ index: 0, id: 'ig-probe-1', status: 'refused', code: 'server-409', reason: expect.stringContaining('ig-probe-1 waited in the queue and was refused when posted') }]);
    expect(held(server)).toEqual([0, 0, 0, 0]);
    // then the commit computed again: written whole on what the server holds, and told once only
    const out = await s.agent.runInternal('importer', IMPORTER, () => drafts);
    expect(goesOn(out)).toBe(true);
    expect(held(server)).toEqual([1, 1, 1, 1]);
    expect(s.deps.store.project('koine').internal).toBeUndefined();
  });

  it('a queued event posted later is stored, not lost, read back or not, and so is a session\'s queued after it (koine/0.3/A05/T07 D3, DD-431)', async () => {
    for (const drops of [0, 1]) {
      // homelab does not answer the first post; `drops`: it stops answering again once the queued event is stored
      const server = new (class extends DroppingServer {
        fails = 1;
        override async post(events: readonly Record<string, unknown>[]) {
          if (this.fails-- > 0) throw new Unreachable('the ledger server does not answer');
          return super.post(events);
        }
      })();
      server.dropAfterPosts = drops;
      const s = setup({ server });
      expect(await s.agent.runInternal('importer', IMPORTER, () => drafts)).toBe('busy');
      server.online = false;
      expect(await submit(s.agent, KOINE, [resume()])).toMatchObject({ ok: true, outcomes: [{ status: 'queued' }], waiting: 2 });
      expect(s.deps.store.project('koine').queue).toMatchObject([{ writer: 'importer' }, { signed: true }]);
      for (let i = 0; i <= drops; i++) {
        server.online = true;
        await s.agent.refresh();
      }
      expect(s.deps.store.project('koine')).toMatchObject({ queue: [], rejections: [] });
      expect(s.deps.store.project('koine').internal).toBeUndefined();
      expect(server.events.map(e => [e.seq, e.type, e.expect])).toEqual([[1, 'genesis', 0], [2, 'task.resume', 0]]);
      // the writer computes its commit again: the queued event is there, the other three are written after it
      expect(goesOn(await s.agent.runInternal('importer', IMPORTER, () => drafts))).toBe(true);
      expect(held(server)).toEqual([1, 1, 1, 1]);
    }
  });
});

describe('a session\'s events read back (DD-413; koine/0.3/A05/T07 D1 (c), D4)', () => {
  /** Three drafts of one subject in one submit, as a record's claims of one task go (atlas/README.md, The writing tool, Known limits). */
  const three = () => [resume(), resume(), resume()];
  const ids = [1, 2, 3].map(n => `agent-test-${String(n).padStart(6, '0')}`);
  /** Another writer's event of another subject, which the mirror has not read. */
  const other = { id: 'other-000001', type: 'task.resume', project: 'koine', subject: 'koine/0.3/A05/T01', mode: 'shadow', source: 'session', actor: ACTOR, at: '2026-12-05T10:30:00Z', payload: { basis: 'b' }, expect: 0, sig: 'A'.repeat(86) + '==' };

  it('the first stored and not read back: the next of its subject is not queued with a stale expect, and is not refused and dropped when posted (design row 5)', async () => {
    const server = new DroppingServer();
    const s = setup({ server });
    expect(await submit(s.agent, KOINE, three())).toMatchObject({ ok: true, outcomes: [{ status: 'stored', seq: 1 }, { status: 'queued' }, { status: 'queued' }] });
    const queued = s.deps.store.project('koine').queue.map(e => (e.signed ? [e.event.expect, e.seq] : -1));
    // the link is back: the agent posts what waits before the session's next request
    server.online = true;
    expect((await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).rejected).toEqual([]);
    expect(server.events.map(e => [e.seq, e.id, e.expect])).toEqual([[1, ids[0], 0], [2, ids[1], 1], [3, ids[2], 2]]);
    expect(queued).toEqual([[0, 1], [1, undefined], [2, undefined]]);
    expect(s.deps.store.project('koine').queue).toEqual([]);
  });

  it('stored, and read back by a gateway\'s page: it waits in the queue with its seq, so the next of its subject stands on it, with homelab there again or gone', async () => {
    for (const gone of [false, true]) {
      const server = new FakeServer(), s = setup({ server }), after = server.after.bind(server);
      server.after = async () => JSON.parse('<html>a gateway</html>');
      expect(await submit(s.agent, KOINE, [resume()])).toMatchObject({ ok: true, waiting: 0, outcomes: [{ status: 'stored', seq: 1 }] });
      expect(s.deps.store.project('koine').queue).toMatchObject([{ signed: true, seq: 1 }]);
      server.after = after;
      server.online = !gone;
      expect(await submit(s.agent, KOINE, [waitOn()])).toMatchObject({ ok: true, outcomes: [{ status: gone ? 'queued' : 'stored' }], rejected: [] });
      server.online = true;
      expect((await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).rejected).toEqual([]);
      expect([server.events.map(e => [e.seq, e.expect]), s.deps.store.project('koine').queue]).toEqual([[[1, 0], [2, 1]], []]);
    }
  });

  it('read back: the answer is as before the fix, each stored at once (design row 10)', async () => {
    const s = setup();
    expect(await submit(s.agent, KOINE, three())).toEqual({
      ok: true, project: 'koine', outcomes: ids.map((id, index) => ({ index, id, status: 'stored', seq: index + 1 })), waiting: 0, rejected: [],
    });
    expect(s.server.events.map(e => [e.seq, e.expect])).toEqual([[1, 0], [2, 1], [3, 2]]);
    // a refusal stops the drafts after it as before: refused, then skipped with no reason
    expect(await submit(s.agent, KOINE, [waitOn(), waitOn(), resume()])).toEqual({
      ok: false, project: 'koine', waiting: 0, rejected: [],
      outcomes: [{ index: 0, id: 'agent-test-000004', status: 'stored', seq: 4 }, { index: 1, status: 'refused', code: 'wait-set', reason: expect.any(String) }, { index: 2, status: 'skipped' }],
    });
  });

  it('stored, not read back, and the mirror lacks an event before it: nothing after it is prepared; skipped with the reason, and sent again once the agent reads the ledger (design row 10)', async () => {
    const server = new DroppingServer();
    const s = setup({ server });
    server.inject(other);
    const answer = await submit(s.agent, KOINE, three());
    expect(answer).toMatchObject({
      ok: false, waiting: 0,
      outcomes: [
        { index: 0, id: ids[0], status: 'stored', seq: 2 },
        { index: 1, status: 'skipped', code: 'not-read-back', reason: expect.stringMatching(/^draft 0 was stored as seq 2 and not read back .*could not keep it in its mirror \(an event before it is missing there, or /) },
        { index: 2, status: 'skipped', code: 'not-read-back' },
      ],
    });
    expect([s.deps.store.head().seq, s.deps.store.project('koine').queue]).toMatchObject([0, [{ event: { id: ids[0] }, seq: 2 }]]);
    server.online = true;
    expect(await s.agent.refresh()).toBe(true);
    expect(await submit(s.agent, KOINE, [resume(), resume()])).toMatchObject({ ok: true, outcomes: [{ status: 'stored', seq: 3 }, { status: 'stored', seq: 4 }] });
    expect(server.events.filter(e => e.subject === A).map(e => [e.seq, e.expect])).toEqual([[2, 0], [3, 2], [4, 3]]);
  });

  it('the last draft, or the only one, stored, not read back and not kept: none after it is skipped, and the answer is as before the fix (design row 10)', async () => {
    // the only draft, as each `<type> --write` sends it
    const one = new DroppingServer();
    const s1 = setup({ server: one });
    one.inject(other);
    expect(await submit(s1.agent, KOINE, [resume()])).toEqual({
      ok: true, project: 'koine', outcomes: [{ index: 0, id: ids[0], status: 'stored', seq: 2 }], waiting: 0, rejected: [],
    });
    // the last of two: the first read back; another writer's event stored just before the second, which is not read back
    const two = new (class extends DroppingServer {
      override async post(events: readonly Record<string, unknown>[]) {
        if (this.events.length === 1) this.inject(other);
        return super.post(events);
      }
    })();
    two.dropAfterPosts = 2;
    const s2 = setup({ server: two });
    expect(await submit(s2.agent, KOINE, [resume(), resume()])).toEqual({
      ok: true, project: 'koine', outcomes: [{ index: 0, id: ids[0], status: 'stored', seq: 1 }, { index: 1, id: ids[1], status: 'stored', seq: 3 }], waiting: 0, rejected: [],
    });
  });
});

describe('the other ways a session\'s events are written, read back (DD-431; koine/0.3/A05/T07 D1 (f), D3)', () => {
  /** Another writer's event of another subject, which the mirror has not read. */
  const other = { id: 'other-000001', type: 'task.resume', project: 'koine', subject: 'koine/0.3/A05/T01', mode: 'shadow', source: 'session', actor: ACTOR, at: '2026-12-05T10:30:00Z', payload: { basis: 'b' }, expect: 0, sig: 'A'.repeat(86) + '==' };
  /** A question and its answer, the second standing on the first (`decision-not-open` without it). */
  const asked = [
    { type: 'decision.open', subject: 'OD-D01', payload: { question: 'q', options: ['a'], tasks: [A], criteria: [], asked_by: 'calculator-12' } },
    { type: 'decision.answer', subject: 'OD-D01', payload: { answer: 'a', answered_by: 'owner', file: 'f.json', sha256: 'b'.repeat(64) } },
  ];
  /** Two drafts of one subject written outside any worktree, each declaring its project. */
  const notices = ['koine#1', 'koine#2'].map(about => ({ type: 'notice.send', subject: 'koine', project: 'koine', payload: { to: ['krepi'], about, kind: 'consult' } }));
  const op = (s: ReturnType<typeof setup>, o: Record<string, unknown>) => s.agent.handle({ actor: ACTOR, ...o }, KOINE);
  const held = (server: FakeServer) => server.events.map(e => [e.seq, e.type, e.expect]);
  const queue = (s: ReturnType<typeof setup>) => s.deps.store.project('koine').queue;
  /**
   * A server that another writer's event reaches just before the event of `type`: that one cannot be kept in the mirror.
   * The first `lost` posts do not reach it: homelab stops answering.
   */
  const crossed = (type: string, lost = 0) => new (class extends DroppingServer {
    override async post(events: readonly Record<string, unknown>[]) {
      if (lost-- > 0) this.online = false;
      else if (events[0].type === type && !this.events.some(e => e.id === other.id)) this.inject(other);
      return super.post(events);
    }
  })();

  it('the queue posted later (flushSigned): one stored and not read back; the next, which stands on it, is not judged on the mirror that lacks it, refused and dropped', async () => {
    const server = new DroppingServer();
    const s = setup({ server });
    server.dropAfterPosts = 2; // the lease, then the question
    expect(await op(s, { op: 'take', prefix: 'OD-D' })).toMatchObject({ ok: true, number: 'OD-D01' });
    server.online = false;
    expect(await submit(s.agent, KOINE, asked)).toMatchObject({ ok: true, outcomes: [{ status: 'queued' }, { status: 'queued' }] });
    // homelab is back: the next request posts what waits, and homelab stops answering once the question is stored
    server.online = true;
    expect(await op(s, { op: 'status' })).toMatchObject({ rejected: [], waiting: 1 });
    server.online = true;
    expect(await op(s, { op: 'status' })).toMatchObject({ rejected: [], waiting: 0 });
    expect(held(server)).toEqual([[1, 'id.lease', 0], [2, 'decision.open', 0], [3, 'decision.answer', 2]]);
  });

  it('the queue posted later: one stored, not read back and not kept; the posting stops there, and the next, which stands on it, waits in the queue, not refused and dropped (koine#1492 review 1, R1-2)', async () => {
    const server = crossed('id.lease', 1);
    const s = setup({ server });
    // the lease waits to be posted; its numbers are handed out, and a question under one waits behind it
    expect(await op(s, { op: 'take', prefix: 'OD-D' })).toMatchObject({ ok: false, code: 'lease-exhausted', waiting: 1 });
    expect(await op(s, { op: 'take', prefix: 'OD-D' })).toMatchObject({ ok: true, number: 'OD-D01' });
    expect(await submit(s.agent, KOINE, [asked[0]])).toMatchObject({ ok: true, waiting: 2, outcomes: [{ status: 'queued' }] });
    // homelab is back, another writer's event comes first, and homelab stops answering once the lease is stored
    server.online = true;
    expect(await op(s, { op: 'status' })).toMatchObject({ rejected: [], waiting: 1 });
    expect(queue(s)).toMatchObject([{ event: { type: 'id.lease' }, seq: 2 }, { signed: true, event: { type: 'decision.open', subject: 'OD-D01' } }]);
    server.online = true;
    expect(await op(s, { op: 'status' })).toMatchObject({ rejected: [], waiting: 0 });
    expect(held(server)).toEqual([[1, 'task.resume', 0], [2, 'id.lease', 0], [3, 'decision.open', 0]]);
  });

  it('drafts declared outside a worktree (signDeclared): one stored and not read back; the next of its subject is not signed with a stale expect, refused and dropped when posted', async () => {
    const server = new DroppingServer();
    const s = setup({ server });
    await submit(s.agent, '/w/repos/koine', notices);
    expect(await op(s, { op: 'flush' })).toMatchObject({ rejected: [], waiting: 1 });
    server.online = true;
    expect(await op(s, { op: 'status' })).toMatchObject({ rejected: [], waiting: 0 });
    expect(held(server)).toEqual([[1, 'notice.send', 0], [2, 'notice.send', 1]]);
  });

  it('drafts declared outside a worktree: one stored, not read back and not kept; the next waits on, unsigned, until the mirror is read back', async () => {
    const server = crossed('notice.send');
    const s = setup({ server });
    await submit(s.agent, '/w/repos/koine', notices);
    expect(await op(s, { op: 'flush' })).toMatchObject({ rejected: [], waiting: 1 });
    expect(queue(s)).toMatchObject([{ signed: false }, { signed: true, seq: 2 }]);
    // homelab still does not answer: the draft stays as it is
    expect(await op(s, { op: 'flush' })).toMatchObject({ rejected: [], waiting: 1 });
    expect(queue(s)).toMatchObject([{ signed: false }, { signed: true, seq: 2 }]);
    server.online = true;
    expect(await op(s, { op: 'flush' })).toMatchObject({ rejected: [], waiting: 0 });
    expect(held(server)).toEqual([[1, 'task.resume', 0], [2, 'notice.send', 0], [3, 'notice.send', 2]]);
  });

  it('take: a lease stored and not read back gives its numbers, not lease-exhausted', async () => {
    const server = new DroppingServer();
    const s = setup({ server });
    expect(await op(s, { op: 'take', prefix: 'OD-D' })).toEqual({ ok: true, project: 'koine', number: 'OD-D01', mode: 'shadow', waiting: 0, rejected: [] });
    // offline as online (row 61)
    expect(await op(s, { op: 'take', prefix: 'OD-D' })).toMatchObject({ ok: true, number: 'OD-D02' });
    expect(server.events.map(e => [e.type, e.payload])).toEqual([['id.lease', { from: 1, to: 10 }]]);
  });

  it('take: a lease stored, not read back and not kept is said as such; taken again it gives the numbers, and no second segment is leased', async () => {
    const server = crossed('id.lease');
    const s = setup({ server });
    const first = await op(s, { op: 'take', prefix: 'OD-D' });
    expect(first).toMatchObject({ ok: false, code: 'not-read-back', reason: expect.stringContaining('the lease of OD-D 1–10 is stored as seq 2') });
    // homelab still does not answer: no other lease is prepared on the mirror that lacks this one
    expect(await op(s, { op: 'take', prefix: 'OD-D' })).toMatchObject({ ok: false, code: 'not-read-back', reason: expect.stringContaining('no lease of OD-D is prepared on it') });
    server.online = true;
    expect(await op(s, { op: 'take', prefix: 'OD-D' })).toMatchObject({ ok: true, number: 'OD-D01' });
    expect(server.events.filter(e => e.type === 'id.lease')).toHaveLength(1);
  });

  it('submit after an internal writer\'s event was stored and not read back: it is read back first, and while homelab does not answer no draft is prepared with a stale expect: it waits behind that one, or is not prepared where the mirror lacks an event before it', async () => {
    const reconciler = { session: 'project', label: 'ledger-reconciler' };
    const confirm = {
      id: 'rc-probe-1', type: 'claim.confirm', project: 'koine', subject: A, mode: 'shadow',
      payload: { claim: 'start', record: 'progress/history/koine/2026-12-05-a05-t00-start.md', values: {}, commit: 'c'.repeat(40) },
    };
    for (const how of ['back', 'waits', 'lacks'] as const) {
      const server = how === 'lacks' ? crossed('claim.confirm') : new DroppingServer(), at = how === 'lacks' ? 2 : 1;
      const s = setup({ server });
      expect(await s.agent.runInternal('reconciler', reconciler, () => [confirm])).toBe('busy');
      expect([server.events.length, s.deps.store.head().seq]).toEqual([at, 0]);
      server.online = how === 'back';
      const answer = await submit(s.agent, KOINE, [resume(), resume()]);
      server.online = true;
      // what the session is told in its next answer: nothing refused when posted later
      expect([...answer.rejected, ...(await op(s, { op: 'status' })).rejected]).toEqual([]);
      if (how === 'back') expect(answer).toMatchObject({ ok: true, waiting: 0, outcomes: [{ status: 'stored', seq: 2 }, { status: 'stored', seq: 3 }] });
      else if (how === 'waits') expect(answer).toMatchObject({ ok: true, waiting: 2, outcomes: [{ status: 'queued' }, { status: 'queued' }] });
      else {
        const said = { status: 'skipped', code: 'not-read-back', reason: expect.stringMatching(/^the agent's mirror ends at seq 0 and homelab holds seq 2, not read back .*: no draft is prepared on it; send the drafts again when homelab answers$/) };
        expect(answer).toMatchObject({ ok: false, waiting: 0, outcomes: [{ index: 0, ...said }, { index: 1, ...said }] });
        expect(await submit(s.agent, KOINE, [resume(), resume()])).toMatchObject({ ok: true, outcomes: [{ status: 'stored', seq: 3 }, { status: 'stored', seq: 4 }] });
      }
      expect(held(server).slice(at - 1)).toEqual([[at, 'claim.confirm', 0], [at + 1, 'task.resume', at], [at + 2, 'task.resume', at + 1]]);
    }
  });

  it('read back: the queue posted later, the declared drafts and take answer as before the fix', async () => {
    const s = setup();
    const said = { ok: true, project: 'koine', waiting: 0, rejected: [] };
    expect(await op(s, { op: 'take', prefix: 'OD-D' })).toEqual({ ...said, number: 'OD-D01', mode: 'shadow' });
    s.server.online = false;
    await submit(s.agent, KOINE, asked);
    expect(await op(s, { op: 'take', prefix: 'OD-D' })).toEqual({ ...said, number: 'OD-D02', mode: 'shadow', waiting: 2 });
    s.server.online = true;
    expect(await op(s, { op: 'status' })).toEqual(said);
    await submit(s.agent, '/w/repos/koine', notices);
    expect(await op(s, { op: 'flush' })).toEqual(said);
    expect(held(s.server)).toEqual([[1, 'id.lease', 0], [2, 'decision.open', 0], [3, 'decision.answer', 2], [4, 'notice.send', 0], [5, 'notice.send', 4]]);
    // the segment used up while homelab does not answer: lease-exhausted, as before (row 64)
    for (let n = 3; n <= 8; n++) await op(s, { op: 'take', prefix: 'OD-D' });
    s.server.online = false;
    for (let n = 9; n <= 10; n++) expect(await op(s, { op: 'take', prefix: 'OD-D' })).toEqual({ ...said, number: `OD-D${String(n).padStart(2, '0')}`, mode: 'shadow' });
    expect(await op(s, { op: 'take', prefix: 'OD-D' })).toEqual({ ok: false, code: 'lease-exhausted', reason: 'no number of OD-D is left and the ledger server is unreachable', waiting: 0, rejected: [] });
  });
});

describe('homelab\'s word on an event is none before the event is read back (koine/0.4/A02/T00)', () => {
  const setupLying = () => {
    const server = new LyingServer(), log: string[] = [];
    return { ...setup({ server, log: l => void log.push(l) }), server, log };
  };
  const held = (server: FakeServer) => server.events.map(e => [e.seq, e.id, e.expect]);
  const alarms = (log: string[]) => log.filter(l => l.includes('ALARM'));

  it.each<[string, Lie | undefined, boolean]>([
    ['says that it stored it, and did not', 'forgets', false], ['stored it, and does not give it back', undefined, true], ['gives another hash, and does not give it back', 'hash', true],
  ])('it %s: the event waits on the agent\'s disk, those after it behind it, and is posted again until the mirror has it', async (_, lie, hides) => {
    const s = setupLying();
    s.server.lies = () => lie;
    if (hides) s.server.shows = 0;
    const answer = await submit(s.agent, KOINE, [resume(), resume()]);
    expect(answer).toMatchObject({ ok: true, waiting: 2, outcomes: [{ status: 'queued', code: 'may-be-stored' }, { status: 'queued' }] });
    expect([s.deps.store.head().seq, alarms(s.log).length]).toEqual([0, 1]);
    // Started anew, it still knows, and goes on asking; it says nothing new of it.
    const agent = new Agent({ ...s.deps, store: new Store(s.dir) });
    for (let i = 0; i < 2; i++) await agent.refresh();
    expect(await agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ waiting: 2, rejected: [], altered: ['agent-test-000001'] });
    s.server.repents();
    expect(await agent.handle({ op: 'flush', actor: ACTOR }, KOINE)).toMatchObject({ waiting: 0, rejected: [] });
    expect(held(s.server)).toEqual([[1, 'agent-test-000001', 0], [2, 'agent-test-000002', 1]]);
  });
  it('another hash of an event that is read back right after is told of, and the event is there', async () => {
    const s = setupLying();
    s.server.lies = () => 'hash';
    expect(await submit(s.agent, KOINE, [resume()])).toMatchObject({ ok: true, waiting: 0, outcomes: [{ status: 'stored', seq: 1 }] });
    expect(alarms(s.log)).toHaveLength(1);
  });
  it('an honest server that lost the event it had just stored gets it again', async () => {
    const server = new DroppingServer();
    const s = setup({ server });
    expect(await submit(s.agent, KOINE, [resume()])).toMatchObject({ outcomes: [{ status: 'stored', seq: 1 }], waiting: 0 });
    server.events.pop();
    server.online = true;
    expect(await submit(s.agent, KOINE, [resume()])).toMatchObject({ outcomes: [{ status: 'stored', seq: 2 }], waiting: 0, rejected: [] });
    expect(held(server)).toEqual([[1, 'agent-test-000001', 0], [2, 'agent-test-000002', 1]]);
  });
  it('an event that is not where it was signed for: the mirror ends before it, one alarm is raised, and no more is written, by a session either', async () => {
    const s = setupLying();
    await submit(s.agent, KALYX, [resume('kalyx/0.2/F04/T00')]);
    // Homelab refuses one event and keeps it; it takes the next as if there were none; then it gives both.
    s.server.lies = () => 400;
    expect(await submit(s.agent, KOINE, [resume()])).toMatchObject({ ok: false, waiting: 0, outcomes: [{ code: 'server-400' }] });
    s.server.lies = () => 'stale';
    s.server.shows = 1;
    await submit(s.agent, KOINE, [resume()]);
    s.server.repents();
    for (let i = 0; i < 2; i++) await s.agent.refresh();
    expect(held(s.server).map(x => x[2])).toEqual([0, 0, 0]);
    expect(s.deps.store.head().seq).toBe(2);
    expect(alarms(s.log).filter(l => l.includes('seq 3'))).toHaveLength(1);
    expect(await submit(s.agent, KOINE, [resume(), resume()])).toMatchObject({ ok: false, outcomes: [{ status: 'skipped', code: 'not-read-back', reason: expect.stringContaining('seq 3') }, { status: 'skipped', code: 'not-read-back' }] });
    expect(await s.agent.runInternal('reconciler', { session: 'project', label: 'r' }, () => [])).toBe('busy');
    expect((await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).altered).toContainEqual(expect.stringContaining('seq 3'));
    expect(s.server.events).toHaveLength(3);
  });
  it('a trial\'s event and the ledger\'s of one subject are each after the last of its own group: no alarm', async () => {
    const s = setupLying();
    const ev = (n: number, mode: string, expect: number) => ({ id: `other-00000${n}`, type: 'task.resume', project: 'koine', subject: A, mode, source: 'session', actor: ACTOR, at: '2026-12-05T10:30:00Z', payload: { basis: 'b' }, expect, sig: `${'A'.repeat(86)}==` });
    for (const e of [ev(1, 'ledger', 0), ev(2, 'shadow', 0), ev(3, 'ledger', 1), ev(4, 'shadow', 2)]) s.server.inject(e);
    expect(await s.agent.refresh()).toBe(true);
    expect([s.deps.store.head().seq, s.log]).toEqual([4, []]);
  });
});

describe('acknowledgements (row 67)', () => {
  it('the recipient writes it; the sender may transcribe it; a third party may not', async () => {
    const s = setup();
    await submit(s.agent, KOINE, [{ type: 'notice.send', subject: A, payload: { to: ['krepi'], about: 'koine#901', kind: 'pre-merge' } }]);
    const ack = { type: 'notice.ack', subject: 'krepi', payload: { notice: 1, from: 'krepi', summary: 's' } };
    expect(await submit(s.agent, KRYPI, [ack])).toMatchObject({ ok: true });
    expect(s.server.events[1]).toMatchObject({ project: 'krepi', source: 'session' });
    expect(await submit(s.agent, KOINE, [ack])).toMatchObject({ ok: true });
    expect(s.server.events[2]).toMatchObject({ project: 'koine', source: 'transcribed' });
    expect(await submit(s.agent, KYTO, [ack])).toMatchObject({ ok: false, outcomes: [{ code: 'not-the-sender' }] });
  });
});

describe('signatures (row 57)', () => {
  it('cover the JCS text without seq, prev, hash and sig', () => {
    const { privateKey, publicKey } = generateKeyPairSync('ed25519');
    const ev = { id: 'x-00000001', type: 'task.resume', payload: { basis: 'b' } };
    const sig = signEvent(privateKey, ev);
    expect(sig).toMatch(new RegExp(spec.shapes.sig));
    expect(verifyEvent(publicKey, { ...ev, sig, seq: 9, prev: '0'.repeat(64), hash: 'f'.repeat(64) })).toBe(true);
    expect(verifyEvent(publicKey, { ...ev, id: 'x-00000002', sig })).toBe(false);
  });
});

describe('the agent signs only with the key main names for the next seq (batch 4; verification R3-L4 of batch 3)', () => {
  const send = (about: string) => ({ type: 'notice.send', subject: 'koine', payload: { to: ['krepi'], about, kind: 'consult' } });
  /** A key directory of rows [name, first_seq, last_seq or null, key]. */
  const keyDir = (rows: [string, number, number | null, KeyObject][]): KeyDirectory => {
    const files = new Map([['keys.tsv', `key\tfirst_seq\tlast_seq\tnote\n${rows.map(([k, a, b]) => `${k}\t${a}\t${b ?? '-'}\t-\n`).join('')}`]]);
    for (const [k, , , key] of rows) files.set(`${k}.pem`, publicPem(key));
    return parseKeyDirectory(files);
  };
  const other = generateKeyPairSync('ed25519').privateKey;

  it('no key in main yet, or a directory that does not load: it signs (the export holds until the key is merged)', async () => {
    for (const keys of [undefined, () => keyDir([]), () => new Error('keys.tsv: the header is not key, first_seq, last_seq, note')]) {
      const s = setup({ keys });
      expect(await submit(s.agent, KOINE, [send('koine#1')])).toMatchObject({ ok: true, outcomes: [{ status: 'stored' }] });
    }
  });
  it('the key main names for the next seq is another: refused (key-not-in-use), nothing signed or sent', async () => {
    let dir: KeyDirectory = keyDir([['old', 1, null, other]]);
    const s = setup({ keys: () => dir });
    expect(await submit(s.agent, KOINE, [send('koine#1')])).toMatchObject({ ok: false, outcomes: [{ status: 'refused', code: 'key-not-in-use' }] });
    expect(s.server.events).toEqual([]);
    // Main's directory names this agent's key from seq 1 instead.
    dir = keyDir([['new', 1, null, s.deps.key]]);
    expect(await submit(s.agent, KOINE, [send('koine#2')])).toMatchObject({ ok: true, outcomes: [{ status: 'stored', seq: 1 }] });
  });
  it('after a change of key: refused while main still has the old row open, signed once the new row covers the next seq; refused past the last closed row', async () => {
    const s = setup();
    for (let i = 1; i <= 3; i++) expect(await submit(s.agent, KOINE, [send(`koine#${i}`)])).toMatchObject({ ok: true });
    // The agent restarted on the new key (this one) before its clone read the merged directory.
    let dir = keyDir([['old', 1, null, other]]);
    const agent = new Agent({ ...s.deps, keys: () => dir });
    expect(await submit(agent, KOINE, [send('koine#4')])).toMatchObject({ outcomes: [{ code: 'key-not-in-use', reason: expect.stringContaining('names for seq 4') }] });
    dir = keyDir([['old', 1, 3, other], ['new', 4, null, s.deps.key]]);
    expect(await submit(agent, KOINE, [send('koine#4')])).toMatchObject({ ok: true, outcomes: [{ status: 'stored', seq: 4 }] });
    // An agent still on the old key once the new row covers the next seq.
    const stale = new Agent({ ...s.deps, key: other, keys: () => dir });
    expect(await submit(stale, KOINE, [send('koine#5')])).toMatchObject({ outcomes: [{ code: 'key-not-in-use' }] });
    // Every row closed before the next seq: no key for it.
    dir = keyDir([['old', 1, 3, other], ['new', 4, 4, s.deps.key]]);
    expect(await submit(agent, KOINE, [send('koine#5')])).toMatchObject({ outcomes: [{ code: 'key-not-in-use', reason: expect.stringContaining('names no key for seq 5') }] });
    expect(s.server.events.map(e => e.seq)).toEqual([1, 2, 3, 4]);
  });
  it('drafts queued outside a worktree wait, unsigned, while the key is not the one in use, and go once it is', async () => {
    let dir = keyDir([['old', 1, null, other]]);
    const s = setup({ keys: () => dir });
    expect(await submit(s.agent, '/w/repos/koine', [{ ...send('koine#1'), project: 'koine' }])).toMatchObject({ ok: true, outcomes: [{ status: 'queued' }] });
    await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE);
    expect(s.server.events).toEqual([]);
    expect(s.deps.store.project('koine')).toMatchObject({ queue: [{ signed: false }], rejections: [] });
    dir = keyDir([['new', 1, null, s.deps.key]]);
    await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE);
    expect(s.server.events).toMatchObject([{ type: 'notice.send', subject: 'koine', seq: 1 }]);
    expect(s.deps.store.project('koine').queue).toEqual([]);
  });
});

describe('an answer that does not come whole (koine/0.3/A05/T10 D1 (i), D2; DD-460)', () => {
  const calls = [
    ['post', '/api/ledger/events', (s: LedgerServer) => s.post([])],
    ['rebuild', '/api/ledger/events', (s: LedgerServer) => s.rebuild!([])],
    ['quote', '/api/ledger/lease', (s: LedgerServer) => s.quote('DD', 'shadow')],
    ['after', '/api/ledger/wait', (s: LedgerServer) => s.after(0)],
  ] as const;
  const thrown = (p: Promise<unknown>) => p.then(() => 'an answer', (e: unknown) => e);

  it('each of the client\'s calls: the body cut off is no answer, by the time limit or the connection\'s end; the client backs off after it', async () => {
    const told = (e: unknown) => (e instanceof Unreachable ? ['Unreachable', { sent: e.sent }] : e instanceof Error ? e.name : e);
    const got: Record<string, unknown> = {};
    const want: Record<string, unknown> = {};
    for (const cut of ['stalls', 'closes'] as const) {
      for (const [name, path, call] of calls) {
        const h = await behindHttp(new FakeServer(), cut === 'stalls' ? 200 : 30_000);
        try {
          Object.assign(h.o, { cut, on: path });
          const first = told(await thrown(call(h.server)));
          // at once again: no request goes out, as after any time homelab does not answer
          const again = told(await thrown(call(h.server)));
          const asked = [...h.o.calls];
          // the backoff over and the answer whole, the client goes on (not asked of the client with the short time limit)
          h.o.cut = 'whole';
          h.later();
          const after = cut === 'closes' ? told(await thrown(call(h.server))) : 'not asked';
          got[`${cut} ${name}`] = { first, again, asked, after };
          want[`${cut} ${name}`] = { first: ['Unreachable', { sent: true }], again: ['Unreachable', { sent: false }], asked: [path], after: cut === 'closes' ? 'an answer' : 'not asked' };
        } finally {
          await h.stop();
        }
      }
    }
    // compared together, so that a failure shows each call
    expect(got).toEqual(want);
  });

  it('a body that came whole and is not JSON is an answer of something else: an error, not homelab unreachable, and no backoff', async () => {
    const h = await behindHttp(new FakeServer());
    try {
      h.o.cut = 'page';
      for (const [name, , call] of calls) {
        const e = await thrown(call(h.server));
        expect([name, e instanceof SyntaxError, e instanceof Unreachable]).toEqual([name, true, false]);
      }
      expect(h.o.calls).toHaveLength(4);
      // the agent fails on the request (the socket answers `internal`), and queues nothing
      const s = setup({ server: h.server });
      await expect(submit(s.agent, KOINE, [resume()])).rejects.toThrow(SyntaxError);
      expect(s.deps.store.project('koine').queue).toEqual([]);
    } finally {
      await h.stop();
    }
  });

  it('a connection never made is no answer either, and nothing was sent', async () => {
    const h = await behindHttp(new FakeServer());
    await h.stop();
    const e = await thrown(h.server.post([]));
    expect([e instanceof Unreachable, (e as Unreachable).sent]).toEqual([true, false]);
    const s = setup({ server: h.client(30_000) });
    expect((await submit(s.agent, KOINE, [resume()])).outcomes).toEqual([{ index: 0, id: 'agent-test-000001', status: 'queued' }]);
  });

  it('a submit of three, the first stored and its answer cut off: all three wait in the queue, and are in the ledger once each when it answers again, none refused', async () => {
    for (const cut of ['stalls', 'closes'] as const) {
      const fake = new FakeServer();
      const h = await behindHttp(fake, cut === 'stalls' ? 200 : 30_000);
      try {
        // the client of the cut answer, then one whose time limit a loaded machine does not reach
        let client = h.server;
        const server: LedgerServer = { post: e => client.post(e), quote: (p, m) => client.quote(p, m), after: n => client.after(n) };
        const s = setup({ server });
        h.o.cut = cut;
        const notice = (about: string) => ({ type: 'notice.send', subject: 'koine', payload: { to: ['krepi'], about, kind: 'consult' } });
        const a = await submit(s.agent, KOINE, [resume(), resume(), notice('koine#1')]);
        expect(a).toMatchObject({ ok: true, waiting: 3, rejected: [] });
        expect(a.outcomes).toEqual([
          { index: 0, id: 'agent-test-000001', status: 'queued', code: 'may-be-stored', reason: expect.stringMatching(/^the ledger server did not send the whole of its answer: /) },
          { index: 1, id: 'agent-test-000002', status: 'queued' }, { index: 2, id: 'agent-test-000003', status: 'queued' },
        ]);
        expect([fake.events.map(e => e.id), h.o.calls]).toEqual([['agent-test-000001'], ['/api/ledger/events']]);
        h.o.cut = 'whole';
        client = h.client(30_000);
        expect(await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ ok: true, waiting: 0, rejected: [] });
        expect(fake.events.map(e => [e.seq, e.id, e.expect])).toEqual([[1, 'agent-test-000001', 0], [2, 'agent-test-000002', 1], [3, 'agent-test-000003', 0]]);
        expect(s.deps.store.head().seq).toBe(3);
      } finally {
        await h.stop();
      }
    }
  });

  it('a submit of three, the answer to the second cut off: the first is stored, the other two wait, and each is in the ledger once when homelab answers again', async () => {
    const fake = new FakeServer();
    const h = await behindHttp(fake);
    try {
      const s = setup({ server: h.server });
      Object.assign(h.o, { cut: 'closes', first: 1 });
      const a = await submit(s.agent, KOINE, [resume(), resume(), resume()]);
      expect(a).toMatchObject({ ok: true, waiting: 2, rejected: [], outcomes: [{ status: 'stored', seq: 1 }, { status: 'queued', code: 'may-be-stored' }, { status: 'queued' }] });
      expect([a.outcomes![2].code, fake.events.length]).toEqual([undefined, 2]);
      h.o.cut = 'whole';
      h.later();
      expect(await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ ok: true, waiting: 0, rejected: [] });
      expect(fake.events.map(e => [e.seq, e.id, e.expect])).toEqual([[1, 'agent-test-000001', 0], [2, 'agent-test-000002', 1], [3, 'agent-test-000003', 2]]);
    } finally {
      await h.stop();
    }
  });
});

/** The server stores a post and its answer is lost (`lose`); `pages`: how many readings of the events answer before one fails. */
class LosingServer extends FakeServer {
  lose = 0;
  pages = Number.POSITIVE_INFINITY;
  override async post(events: readonly Record<string, unknown>[]) {
    const a = await super.post(events);
    if (this.lose > 0) {
      this.lose--;
      this.online = false;
      throw new Unreachable('the answer was lost', true);
    }
    return a;
  }
  override async after(seq: number) {
    const a = await super.after(seq);
    if (this.pages-- <= 0) {
      this.online = false;
      throw new Unreachable('the reading stopped');
    }
    return a;
  }
}

describe('an event in the mirror and still in the queue (koine/0.3/A05/T10 D1 (ii), D2; DD-462)', () => {
  const queue = (s: ReturnType<typeof setup>) => s.deps.store.project('koine').queue.map(e => (e.signed ? [e.event.id, e.event.expect] : ['unsigned']));
  const id = (n: number) => `agent-test-${String(n).padStart(6, '0')}`;
  const back = (server: LosingServer) => Object.assign(server, { online: true, pages: Number.POSITIVE_INFINITY });

  it('read back by a page and the next page not answered: it leaves the queue then, and the next drafts of its subject take the expect the server will', async () => {
    const server = new LosingServer();
    const s = setup({ server });
    server.lose = 1;
    expect(await submit(s.agent, KOINE, [resume()])).toMatchObject({ outcomes: [{ status: 'queued' }], waiting: 1 });
    // the next request reads one page (the event), and homelab stops answering before the second
    Object.assign(server, { online: true, pages: 1 });
    for (const n of [2, 3, 4]) expect(await submit(s.agent, KOINE, [resume()])).toMatchObject({ outcomes: [{ id: id(n), status: 'queued' }], rejected: [] });
    expect([s.deps.store.head().seq, queue(s)]).toEqual([1, [[id(2), 1], [id(3), 2], [id(4), 3]]]);
    back(server);
    expect(await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ rejected: [], waiting: 0 });
    expect(server.events.map(e => [e.seq, e.id, e.expect])).toEqual([[1, id(1), 0], [2, id(2), 1], [3, id(3), 2], [4, id(4), 3]]);
  });

  it('a mirror and a queue that both hold it on disk (the agent went down between the two): the same, though homelab does not answer', async () => {
    const server = new LosingServer();
    const s = setup({ server });
    server.lose = 1;
    await submit(s.agent, KOINE, [resume()]);
    // the event read back and written to the mirror, the agent gone before the queue was written
    new Store(s.dir).append(server.events);
    const again = new Agent({ ...s.deps, store: new Store(s.dir) });
    expect(await submit(again, KOINE, [resume()])).toMatchObject({ outcomes: [{ id: id(2), status: 'queued' }], waiting: 1 });
    back(server);
    expect(await again.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ rejected: [], waiting: 0 });
    expect(server.events.map(e => [e.id, e.expect])).toEqual([[id(1), 0], [id(2), 1]]);
  });

  it('its subject is not among those that wait: numbers of a prefix are returned as when nothing of it is queued', async () => {
    const server = new LosingServer();
    const s = setup({ server });
    expect(await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'OD-D' }, KOINE)).toMatchObject({ number: 'OD-D01' });
    server.lose = 1;
    await submit(s.agent, KOINE, [{ type: 'id.return', subject: 'OD-D', payload: { from: 9, to: 10 } }]);
    Object.assign(server, { online: true, pages: 1 });
    expect(await submit(s.agent, KOINE, [{ type: 'id.return', subject: 'OD-D', payload: { from: 7, to: 8 } }])).toMatchObject({ outcomes: [{ status: 'queued' }] });
  });

  it('two entries under one id, the first in the mirror: it leaves the queue all the same, the second waits for the server\'s 409', async () => {
    const server = new LosingServer();
    const s = setup({ server });
    server.lose = 1;
    await submit(s.agent, KOINE, [{ ...resume(), id: 'reused-000001' }]);
    // sent again under its id while the first waits
    await submit(s.agent, KOINE, [{ ...resume(), id: 'reused-000001' }]);
    Object.assign(server, { online: true, pages: 1 });
    expect(await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ rejected: [], waiting: 1 });
    expect([s.deps.store.head().seq, queue(s)]).toEqual([1, [['reused-000001', 1]]]);
    back(server);
    expect((await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).rejected).toMatchObject([{ id: 'reused-000001', code: 'server-409' }]);
    expect([server.events.length, queue(s)]).toEqual([1, []]);
  });

  it('kept: not stored, it counts as before; the same id with other content stays in the queue, is posted, and the server\'s 409 is told', async () => {
    const s = setup();
    s.server.online = false;
    await submit(s.agent, KOINE, [resume()]);
    expect(await submit(s.agent, KOINE, [resume()])).toMatchObject({ outcomes: [{ status: 'queued' }], waiting: 2 });
    expect(queue(s)).toEqual([[id(1), 0], [id(2), 1]]);
    s.server.online = true;
    expect(await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ rejected: [], waiting: 0 });
    expect(s.server.events.map(e => [e.id, e.expect])).toEqual([[id(1), 0], [id(2), 1]]);
    // another event under the id of one that waits, in the mirror by a page before homelab stops answering
    const server = new LosingServer();
    const r = setup({ server });
    server.online = false;
    await submit(r.agent, KOINE, [{ ...resume(), id: 'reused-000001' }]);
    server.inject({ id: 'reused-000001', type: 'task.resume', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: ACTOR, at: '2026-12-05T09:00:00Z', payload: { basis: 'b' }, expect: 0, sig: `${'A'.repeat(86)}==` });
    Object.assign(server, { online: true, pages: 1 });
    expect(await r.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ rejected: [], waiting: 1 });
    back(server);
    expect((await r.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).rejected).toMatchObject([{ id: 'reused-000001', code: 'server-409', reason: expect.stringContaining('with other content') }]);
    expect([server.events.length, queue(r)]).toEqual([1, []]);
  });
});

describe('a draft written outside a worktree under an id the ledger holds (koine/0.3/A05/T10 D1 (iii), D2; DD-468)', () => {
  const notice = { type: 'notice.send', subject: 'koine', project: 'koine', payload: { to: ['krepi'], about: 'koine#901', kind: 'consult' }, id: 'reused-000001' };
  /** Stored in a worktree as `first`, written again outside as `second` once `between` happened, then posted from the worktree. */
  async function twice(first: Record<string, unknown>, second: Record<string, unknown>, between: (table: Record<string, LedgerState>) => void = () => undefined, cwd = KOINE) {
    const table: Record<string, LedgerState> = { ...FIVE, koine: '影子' };
    const s = setup({ effectivity: p => table[p] });
    if (first.project !== second.project) table.koine = '台账'; // ADR numbers are leased once every project is on the ledger
    expect(await submit(s.agent, KOINE, [first])).toMatchObject({ ok: true, outcomes: [{ status: 'stored', seq: 1 }] });
    between(table);
    expect(await submit(s.agent, '/w/repos/koine', [second])).toMatchObject({ ok: true, outcomes: [{ status: 'queued' }] });
    const a = await s.agent.handle({ op: 'flush', actor: ACTOR }, cwd);
    expect(a.waiting).toBe(0);
    expect(s.server.events).toHaveLength(1);
    return a.rejected.map(r => [r.code, r.reason]);
  }
  const told = (what: string) => [['id-conflict', `the ledger holds the id reused-000001 already, seq 1, as another event (${what}): this draft was not stored; write it again without the id if it is to be`]];

  it('its note, corrects, project or mode another\'s: not stored, and told which', async () => {
    const adr = (project: string) => ({ type: 'id.lease', subject: 'ADR', project, payload: { from: 200, to: 200 }, id: 'reused-000001' });
    // compared together, so that a failure shows each of them
    expect({
      note: await twice({ ...notice, note: 'n1' }, { ...notice, note: 'n2' }),
      corrects: await twice(notice, { ...notice, corrects: 1 }),
      // the project switched to the ledger between the two
      mode: await twice(notice, notice, t => (t.koine = '台账')),
      project: await twice(adr('koine'), adr('kalyx'), undefined, KALYX),
      two: await twice({ ...notice, note: 'n1' }, { ...notice, corrects: 1 }),
    }).toEqual({
      note: told('note: stored "n1", this draft\'s "n2"'),
      corrects: told('corrects: stored none, this draft\'s 1'),
      mode: told('mode: stored "shadow", this draft\'s "ledger"'),
      project: told('project: stored "koine", this draft\'s "kalyx"'),
      two: told('note: stored "n1", this draft\'s none; corrects: stored none, this draft\'s 1'),
    });
  });

  it('kept: the same in all of them leaves the queue with nothing told; another payload is posted and refused by the server', async () => {
    expect(await twice({ ...notice, note: 'n1' }, { ...notice, note: 'n1' })).toEqual([]);
    expect(await twice(notice, notice)).toEqual([]);
    expect(await twice(notice, { ...notice, payload: { ...notice.payload, about: 'koine#902' } })).toEqual([['server-409', expect.stringContaining('with other content')]]);
  });
});

describe('a decision\'s registration corrected through the agent (koine/0.3/A05/T10 D1 (iv), D3; DD-464)', () => {
  it('an open decision only the import holds, its number in no lease: previewed and stored, its tasks and criteria the draft\'s', async () => {
    const s = setup({ effectivity: sampleEffectivity({ koine: '台账' }) });
    s.server.inject({ id: 'import-000001', type: 'genesis', project: 'koine', subject: 'koine', mode: 'derived', source: 'importer', actor: ACTOR, at: '2026-12-05T09:00:00Z', expect: 0, sig: `${'A'.repeat(86)}==`,
      payload: { fact: 'decision.row', value: { id: 'OD-D02', table: 'open', cells: ['OD-D02', '2026-11-08', 'q', '-', A] }, source: 'koine@a7715188:progress/projects/koine-0.3.md:1' } });
    await s.agent.refresh();
    const open = { type: 'decision.open', subject: 'OD-D02', payload: { question: 'q', options: ['a', 'b'], tasks: [A], criteria: [`${A}#D3`], asked_by: 'calculator-12' } };
    expect((await submit(s.agent, KOINE, [open])).outcomes).toMatchObject([{ status: 'refused', code: 'decision-exists', reason: expect.stringMatching(/; it was registered by the import, seq 1$/) }]);
    const fix = { ...open, corrects: 1 };
    expect(await preview(s.agent, KOINE, [fix])).toMatchObject({ ok: true, outcomes: [{ status: 'preview' }] });
    expect(await submit(s.agent, KOINE, [fix])).toMatchObject({ ok: true, outcomes: [{ status: 'stored', seq: 2 }] });
    expect(replay(spec, s.server.events).groups.main.decisions['OD-D02']).toMatchObject({ state: 'open', tasks: [A], criteria: [`${A}#D3`], seq: 2 });
    // corrected again it names the correction; one that names the row is refused
    expect((await submit(s.agent, KOINE, [fix])).outcomes).toMatchObject([{ status: 'refused', code: 'not-the-registration' }]);
    expect(await submit(s.agent, KOINE, [{ ...fix, corrects: 2 }])).toMatchObject({ ok: true });
  });
  it('an answer\'s number as the basis of finding.assign and finding.note: right in form (D1 (v))', async () => {
    const s = setup({ plan: samplePlan({ defined: [A] }) });
    const finding = { stage: 'koine/0.3', date: '2026-12-08', severity: '中', origin: 'o', text: 't', suggestion: 's', assignees: [A] };
    expect(await s.agent.handle({ op: 'take', actor: ACTOR, prefix: 'DD' }, KOINE)).toMatchObject({ number: 'DD-01' });
    const on = (basis: string) => [{ type: 'finding.assign', subject: 'DD-01', payload: { assignees: [A], basis } }, { type: 'finding.note', subject: 'DD-01', payload: { text: 't', basis } }];
    expect(await submit(s.agent, KOINE, [{ type: 'finding.open', subject: 'DD-01', payload: finding }])).toMatchObject({ ok: true });
    for (const basis of ['krepi-580', 'kyto-150', 'krino-12', 'kalyx-20261204T0915Z', 'kosmo-20261201T080000Z', 'koine-20261222T0623Z']) {
      expect([basis, (await submit(s.agent, KOINE, on(basis))).outcomes!.map(o => o.status)]).toEqual([basis, ['stored', 'stored']]);
    }
    for (const ev of on('koine-2026')) expect((await submit(s.agent, KOINE, [ev])).outcomes).toMatchObject([{ status: 'refused', code: 'form-400', reason: 'payload.basis is not a basis' }]);
  });
});

describe('a status while the turn is taken (koine/0.4/A00/T00 D6)', () => {
  const IMPORTER = { session: 'project', label: 'importer' };
  const floor = (n: number) => ({ project: 'krepi', id: `ig-krepi-${n}`, type: 'genesis', subject: 'krepi', payload: { fact: 'id.floor', value: { prefix: 'KD', max: n }, source: 'koine@3942d0bf:progress/projects/krepi-0.1.md:1' } });
  /** A server whose posts wait for `go`; `asked` resolves when the first one is there. */
  class Slow extends FakeServer {
    go!: () => void;
    private readonly gone = new Promise<void>(r => (this.go = r));
    private came!: () => void;
    readonly asked = new Promise<void>(r => (this.came = r));
    override async post(events: readonly Record<string, unknown>[]) {
      this.came();
      await this.gone;
      return super.post(events);
    }
  }

  it('is answered from memory, before the import that holds the turn is done; a write goes on waiting for its turn', async () => {
    const server = new Slow();
    let imported = 0;
    const s = setup({ server, importStatus: () => ({ imported }) });
    const done: string[] = [];
    const run = s.agent.runInternal('importer', IMPORTER, () => [floor(1), floor(2)]).then(out => (imported = out.length, done.push('import'), out));
    await server.asked;
    const wrote = submit(s.agent, KOINE, [resume()]).then(a => (done.push('submit'), a));
    expect(await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toEqual({ ok: true, project: 'koine', rejected: [], waiting: 0, import: { imported: 0 } });
    expect([done, server.events.length]).toEqual([[], 0]);
    // the rules on who may ask are the same
    expect(await s.agent.handle({ op: 'status', actor: ACTOR }, '/w/repos/koine')).toMatchObject({ ok: false, code: 'not-in-worktree' });
    expect(await s.agent.handle({ op: 'status' }, KOINE)).toMatchObject({ ok: false, code: 'bad-request' });
    server.go();
    expect(await run).toMatchObject([{ status: 'stored', seq: 1 }, { status: 'stored', seq: 2 }]);
    expect(await wrote).toMatchObject({ ok: true, outcomes: [{ status: 'stored', seq: 3 }] });
    expect(done).toEqual(['import', 'submit']);
    expect(await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ import: { imported: 2 } });
  });

  it('says what waits in the queue and leaves it there; the next one, with the turn free, posts it', async () => {
    const server = new Slow();
    const s = setup({ server });
    server.online = false;
    server.go();
    expect(await submit(s.agent, KOINE, [resume()])).toMatchObject({ outcomes: [{ status: 'queued' }], waiting: 1 });
    // the turn is taken by a read of the server that has not come back
    let back!: () => void;
    const read = new Promise<void>(r => (back = r));
    const after = server.after.bind(server);
    server.after = async seq => (await read, after(seq));
    const refresh = s.agent.refresh();
    expect(await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ ok: true, waiting: 1, rejected: [] });
    back();
    expect(await refresh).toBe(false);
    server.online = true;
    expect(await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ ok: true, waiting: 0 });
    expect(server.events.map(e => e.type)).toEqual(['task.resume']);
  });

  it('an error in one writer\'s turn is that writer\'s alone: the next goes on', async () => {
    const s = setup();
    await expect(s.agent.submitInternal('importer', IMPORTER, [undefined as never])).rejects.toThrow(TypeError);
    await expect(s.agent.runInternal('importer', IMPORTER, () => {
      throw new Error('as computed');
    })).rejects.toThrow('as computed');
    expect(await submit(s.agent, KOINE, [resume()])).toMatchObject({ ok: true, outcomes: [{ status: 'stored', seq: 1 }] });
  });

  it('leaves a refusal, which is told once, to the request whose turn it is', async () => {
    const s = setup();
    const { server } = s;
    const wait = { type: 'wait.set', subject: A, payload: { reason: 'ci', criteria: [], on: 'x', until: 'y' } };
    server.online = false;
    await submit(s.agent, KOINE, [wait]);
    server.online = true;
    // another writer's wait: the queued one is refused when the next request sends what waits
    server.inject({ id: 'other-000001', type: 'wait.set', project: 'koine', subject: A, mode: 'shadow', source: 'session', actor: ACTOR, at: '2026-12-05T11:30:00Z', payload: wait.payload, expect: 0, sig: 'A'.repeat(86) + '==' });
    let go!: () => void;
    let came!: () => void;
    const gone = new Promise<void>(r => (go = r));
    const asked = new Promise<void>(r => (came = r));
    const post = server.post.bind(server);
    server.post = async events => (came(), await gone, post(events));
    const wrote = submit(s.agent, KOINE, [resume('koine/0.3/A05/T01')]);
    await asked; // refused by now, and the new event is on its way
    expect(await s.agent.handle({ op: 'status', actor: ACTOR }, KOINE)).toMatchObject({ ok: true, rejected: [] });
    go();
    expect(await wrote).toMatchObject({ ok: true, outcomes: [{ status: 'stored' }], rejected: [{ type: 'wait.set', code: 'wait-set' }] });
  });
});

describe('the table spec of a page (koine/0.4/A00/T00 D6; ledger/table-spec.ts)', () => {
  const page = readFileSync(new URL('../fixtures/ledger/metadata.md', import.meta.url), 'utf8');
  it('is parsed once for a text, whoever asks; another text has its own, and a page without one is refused each time', () => {
    const spec1 = tableSpecOf(page);
    expect(tableSpecOf(`${page}`, 'a'.repeat(40))).toBe(spec1);
    const other = tableSpecOf(page.replace('\n## 表类型\n', '\n附注。\n\n## 表类型\n'));
    expect(other).not.toBe(spec1);
    expect(other.fingerprint).toBe(spec1.fingerprint);
    for (let i = 0; i < 2; i++) expect(() => tableSpecOf('# 别的页\n')).toThrow('metadata.md gives no table spec');
  });
});

describe('a refusal that rests on main\'s plan or records names the commit of main it was judged on (koine/0.4/A05/T01 D4; DD-546)', () => {
  const [C1, C2] = ['1234567890'.repeat(4), 'c'.repeat(40)];
  const B1 = 'koine/0.3/A05/T01';
  const open = { type: 'batch.open', subject: A, payload: { batch: 1, criteria: ['D1'], agents: { writers: 1, reviewers: 1, verifiers: 1 } } };
  const start = { type: 'claim.propose', subject: B1, payload: { claim: 'start', record: 'progress/history/koine/x-start.md', values: {} } };
  const finding = { type: 'finding.open', subject: 'DD-01', payload: { stage: 'koine/0.3', date: '2026-12-05', severity: '中', origin: 'x', text: 'y', suggestion: 'z', assignees: [B1] } };
  /** A's start effective, DD-01 leased (in the group of `mode`); the plan as `plan` gives it at the time, read from main at `main.at`. */
  async function on(plan: () => ReturnType<typeof samplePlan>, mode = 'shadow') {
    const main = { at: C1 };
    const s = setup({ koineMain: () => main.at, plan: Object.fromEntries(Object.keys(samplePlan()).map(k => [k, (x: string) => (plan() as unknown as Record<string, (x: string) => unknown>)[k](x)])) as unknown as AgentDeps['plan'] });
    const put = (type: string, subject: string, source: string, payload: Record<string, unknown>) => s.server.inject({ id: `put-${type}-${source}`.padEnd(12, '-'), type, project: 'koine', subject, mode, source, actor: ACTOR, at: '2026-12-05T10:00:00Z', payload, expect: 0, sig: `${'A'.repeat(86)}==` });
    put('claim.confirm', A, 'reconciler', { claim: 'start', record: 'progress/history/koine/a-start.md', values: {}, commit: C1 });
    put('id.lease', 'DD', 'session', { from: 1, to: 10 });
    expect(await s.agent.refresh()).toBe(true);
    return { ...s, main };
  }
  const ask = async (agent: Agent, op: 'preview' | 'submit', ev: unknown) => (await agent.handle({ op, actor: ACTOR, events: [ev] }, KOINE)).outcomes?.[0];

  it('each such refusal, previewed and submitted, ends with main\'s short commit; one that rests on the ledger or the event does not', async () => {
    const all = { slots: [A, B1], complete: [A, B1], merged: [A], defined: [B1] };
    const unknown = { ...samplePlan(all), previousRecordMerged: () => undefined };
    for (const [code, plan, ev] of [
      ['record-unmerged', samplePlan({ ...all, merged: [] }), open], ['plan-unknown', unknown, open], ['batch-not-next', samplePlan(all), { ...open, payload: { ...open.payload, batch: 2 } }],
      ['not-in-slot', samplePlan({ ...all, slots: [] }), open], ['not-in-slot', samplePlan({ ...all, slots: [] }), start], ['dependencies-incomplete', samplePlan({ ...all, complete: [] }), start],
      ['task-undefined', samplePlan({ ...all, defined: [] }), finding], ['void-too-early', samplePlan(all), { type: 'id.void', subject: 'DD', payload: { from: 1, to: 10 } }],
    ] as const) {
      const { agent } = await on(() => plan);
      for (const op of ['preview', 'submit'] as const) expect(await ask(agent, op, ev)).toMatchObject({ status: 'refused', code, reason: expect.stringMatching(/ \(judged on koine main 12345678\)$/) });
    }
    const { agent } = await on(() => samplePlan(all));
    for (const [code, ev] of [
      ['start-not-effective', { ...open, subject: B1 }], ['batch-not-open', { type: 'batch.phase', subject: A, payload: { batch: 4, phase: 'review' } }],
      ['number-not-leased', { ...finding, subject: 'DD-44' }], ['other-project-subject', { ...open, subject: 'kalyx/0.2/F04/T00' }],
    ] as const) {
      const o = await ask(agent, 'preview', ev);
      expect(o).toMatchObject({ status: 'refused', code });
      expect(o!.reason).not.toContain('koine main');
    }
  });

  it('the commit is the one read by then: the same event refused, main read again, and it passes; a queued one refused when it is posted names it too', async () => {
    let merged = false;
    const s = await on(() => samplePlan({ slots: [A], merged: merged ? [A] : [] }));
    expect((await ask(s.agent, 'preview', open))!.reason).toMatch(/last record is not merged \(judged on koine main 12345678\)$/);
    s.main.at = C2;
    expect((await ask(s.agent, 'preview', open))!.reason).toMatch(/\(judged on koine main cccccccc\)$/);
    merged = true;
    s.server.online = false;
    expect(await ask(s.agent, 'submit', open)).toMatchObject({ status: 'queued' });
    merged = false;
    s.main.at = C1;
    s.server.online = true;
    expect((await s.agent.handle({ op: 'flush', actor: ACTOR }, KOINE)).rejected).toMatchObject([{ code: 'record-unmerged', reason: expect.stringMatching(/\(judged on koine main 12345678\)$/) }]);
  });

  it('kept: what an internal writer is told, the text of its alarm, does not change with main; without a commit the reason is as before', async () => {
    const s = await on(() => samplePlan({ defined: [] }), 'ledger');
    const draft = { id: 'im-000000000001', project: 'koine', ...finding };
    expect(await s.agent.runInternal('importer', { session: 'project', label: 'importer' }, () => [draft])).toMatchObject([{ status: 'refused', code: 'task-undefined', reason: `${B1} is not defined in the plan` }]);
    const { agent } = setup({ plan: samplePlan() });
    expect(await ask(agent, 'preview', start)).toMatchObject({ code: 'dependencies-incomplete', reason: `an acceptance dependency of ${B1} is not effective COMPLETE` });
  });
});
