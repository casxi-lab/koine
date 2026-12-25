// The active-slot and next-step functions (atlas/shared/ledger/next.ts; koine/0.3/A03/T01 D2, inventory
// no 45–72 and the plan change's no 130): sample stages and ledgers. The ledger is a list of events
// replayed by the shared projection and read by shared/ledger/facts.ts, as the agent, the export and
// the extractor's switched path read it; the plans are written as PlanStage values (ledger/plan.ts
// reads them from git, tests/ledger/plan.test.ts).

import { describe, expect, it } from 'vitest';
import { factsIndex, ledgerFacts } from '../../shared/ledger/facts.ts';
import {
  activeSlots, batchPlan, budgetText, initialSlots, keyText, nextSteps, planView, readBudget, reviewLimit,
  type LedgerFacts, type NextStepsFn, type PlanRecord, type PlanStage, type PlanTask,
} from '../../shared/ledger/next.ts';
import { guard } from '../../shared/ledger/guards.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { tableSpecOf } from '../../ledger/import/read.ts';
import { ledgerSpec } from '../../ledger/spec-json.ts';
import { ACTOR, KRINO_METADATA, KYKLO_METADATA, spec } from './agent-fixture.ts';

/** The spec with krino's tasks (KRINO_METADATA). */
const KRINO_SPEC = ledgerSpec(tableSpecOf(KRINO_METADATA, '0'.repeat(40)));
/** The same with kyklo founded, a project no table of the code names (KYKLO_METADATA). */
const KYKLO_SPEC = ledgerSpec(tableSpecOf(KYKLO_METADATA, '0'.repeat(40)));

// ---------------------------------------------------------------------------------------------
// The ledger: events of the main group (mode `ledger`), in seq order.

class Ledger {
  readonly events: LedgerEvent[] = [];
  private add(type: string, subject: string, payload: Record<string, unknown>, o: Partial<LedgerEvent> = {}): number {
    const seq = this.events.length + 1;
    const project = subject.includes('/') ? subject.split('/')[0] : /^[a-z]+$/.test(subject) ? subject : 'koine';
    this.events.push({ seq, id: `n-${seq}`, type, project, subject, mode: 'ledger', source: 'session', actor: ACTOR, at: '2026-12-06T10:00:00Z', payload, ...o });
    return seq;
  }
  start(task: string, record = `progress/history/${task.split('/')[0]}/2026-12-01-start.md`): this {
    this.add('claim.propose', task, { claim: 'start', record, values: {} });
    this.add('claim.confirm', task, { claim: 'start', record, values: {}, commit: 'c'.repeat(40) }, { source: 'reconciler' });
    return this;
  }
  proposeStart(task: string): this {
    this.add('claim.propose', task, { claim: 'start', record: `progress/history/${task.split('/')[0]}/2026-12-01-start.md`, values: {} });
    return this;
  }
  check(task: string, crit: string[], verb: 'propose' | 'confirm' = 'confirm'): this {
    this.add(`claim.${verb}`, task, { claim: 'checked', record: `progress/history/${task.split('/')[0]}/2026-12-02-b.md`, values: { criteria_checked: crit } }, verb === 'confirm' ? { source: 'reconciler' } : {});
    return this;
  }
  close(task: string, verb: 'propose' | 'confirm' = 'confirm'): this {
    this.add(`claim.${verb}`, task, { claim: 'close', record: `progress/history/${task.split('/')[0]}/2026-12-03-close.md`, values: { result: 'PASS' } }, verb === 'confirm' ? { source: 'reconciler' } : {});
    return this;
  }
  open(task: string, batch: number): this {
    this.add('batch.open', task, { batch, criteria: [] });
    return this;
  }
  phase(task: string, batch: number, phase: string, round?: number): this {
    this.add('batch.phase', task, { batch, phase, ...(round !== undefined ? { round } : {}) });
    return this;
  }
  wait(task: string, reason: string, o: { on?: string; until?: string; criteria?: string[] } = {}): this {
    this.add('wait.set', task, { reason, criteria: o.criteria ?? [], on: o.on ?? 'koine', until: o.until ?? '答复' });
    return this;
  }
  clear(task: string): this {
    this.add('wait.clear', task, { reason: 'merge' });
    return this;
  }
  stop(task: string, until = '预算追加'): this {
    this.add('task.stop', task, { rule: 1, record: `progress/history/${task.split('/')[0]}/2026-12-04-stop.md`, until });
    return this;
  }
  resume(task: string): this {
    this.add('task.resume', task, { basis: 'OD-D303' });
    return this;
  }
  pause(task: string): this {
    this.add('task.pause', task, { decision: 'OD-D300', record: 'progress/history/koine/2026-12-04-pause.md' });
    return this;
  }
  slots(project: string, n: number, stage = '0.3'): this {
    this.add('slots.set', project, { slots: n, decision: 'OD-D301', date: '2026-12-06', stage });
    return this;
  }
  assign(task: string, release = false): this {
    this.add(release ? 'slot.release' : 'slot.assign', task, { decision: 'OD-D302' });
    return this;
  }
  decision(id: string, tasks: string[]): this {
    this.add('decision.open', id, { question: '问', options: ['甲', '乙'], tasks, criteria: [], asked_by: 'Koine 0.3' });
    return this;
  }
  notice(about: string, to: string[], acked: string[]): this {
    const seq = this.add('notice.send', about.split('/')[0], { to, about, kind: 'shared-page' });
    for (const from of acked) this.add('notice.ack', from, { notice: seq, from, summary: '已读' });
    return this;
  }
  /** The reconciler's `record.merged` of a record path (the order records merged). */
  merged(path: string): this {
    this.add('record.merged', path, { commit: 'c'.repeat(40) }, { project: path.split('/')[2], source: 'reconciler' });
    return this;
  }
  /** An imported finding row (the import's genesis `finding.row`), OPEN unless disposed. */
  finding(project: string, id: string, stage: string, assignees: string[], open = true): this {
    this.add('genesis', project, { fact: 'finding.row', value: { id, table: open ? 'open' : 'disposed', state: open ? 'OPEN' : 'RESOLVED', stage: `${project}/${stage}`, assignees }, source: `koine@0000000:progress/projects/${project}-${stage}.md:1` }, { mode: 'derived', source: 'importer' });
    return this;
  }
  /** An imported row awaiting its backfill record (等补记录): OPEN, but in the table of disposed findings. */
  awaiting(project: string, id: string, stage: string, assignees: string[]): this {
    this.add('genesis', project, { fact: 'finding.row', value: { id, table: 'disposed', state: 'OPEN', stage: `${project}/${stage}`, assignees }, source: `koine@0000000:progress/projects/${project}-${stage}.md:1` }, { mode: 'derived', source: 'importer' });
    return this;
  }
  /** A finding event or a claim on a finding (发现), written after the import. */
  onFinding(id: string, type: 'finding.note' | 'finding.grade' | 'claim.propose' | 'claim.confirm', key = 'resolves'): this {
    const record = 'progress/history/koine/2026-12-07-backfill.md';
    const payload: Record<string, unknown> = type === 'finding.note' ? { text: '补的依据', basis: 'koine#1' } : type === 'finding.grade' ? { severity: '中', basis: 'b' }
      : { claim: 'finding', record, values: { [key]: [id] }, ...(type === 'claim.confirm' ? { commit: 'c'.repeat(40) } : {}) };
    this.add(type, id, payload, type === 'claim.confirm' ? { source: 'reconciler' } : {});
    return this;
  }
  /** The importer's genesis `slots.set` of a status page (its value carries no stage: the page's path gives it). */
  importedSlots(project: string, n: number, page: string): this {
    this.add('genesis', project, { fact: 'slots.set', value: { slots: n, decision: '', date: '2026-11-20', page, cells: [] }, source: `koine@0000000:${page}:1` }, { mode: 'derived', source: 'importer' });
    return this;
  }
  facts(project: string, stage?: string, s = spec): LedgerFacts {
    return ledgerFacts(s, replay(s, this.events).groups.main, project, factsIndex(s, this.events), stage);
  }
}

// ---------------------------------------------------------------------------------------------
// Plans

const T = (stage: string, n: number, stream = 'A') => `${stage}/${stream}0${Math.floor(n / 10)}/T0${n % 10}`;
const task = (id: string, o: Partial<PlanTask> = {}): PlanTask => ({ id, deps: [], criteria: ['D1', 'D2'], budget: 'M；≤3 PR', ...o });
/** A stage whose queue follows the tasks' order. */
const stage = (project: string, s: string, tasks: PlanTask[], records: PlanRecord[] = [], closed = false): PlanStage => ({
  project, stage: s, tasks: tasks.map((t, i) => ({ queue: i + 1, ...t })), records, ...(closed ? { closed } : {}),
});
const rec = (task: string, kind: string, o: Partial<PlanRecord> = {}): PlanRecord => ({ path: `progress/history/${task.split('/')[0]}/2026-12-0${(o.batch ?? 0) + 1}-${kind}${o.batch ?? ''}.md`, kind, task, ...o });

const K = (n: number, stream = 'A') => `koine/${T('0.3', n, stream)}`;

describe('the active slots (no 59–68)', () => {
  it('no 59 koine: the first N runnable items; the first decision task to arrive at owner-decision or after-decision is listed without a slot; a runnable reserved row takes a slot first', () => {
    const tasks = [task(K(0)), task(K(1)), task(K(2)), task(K(3)), task(K(4)), task(K(5), { reserved: true })];
    const l = new Ledger().slots('koine', 2).start(K(2)).wait(K(2), 'after-decision').start(K(1)).wait(K(1), 'owner-decision');
    // K(2) set its wait first: it is passed over; K(1), waiting too, holds a slot like any other.
    const s = activeSlots(stage('koine', '0.3', tasks), l.facts('koine'));
    expect(s.slots).toBe(2);
    expect(s.passedOver).toBe(K(2));
    expect(s.active).toEqual([K(0), K(1), K(2)]);
    expect(s.tasks.get(K(2))).toMatchObject({ active: true, inSlot: false, passedOver: true, work: 'IN PROGRESS', wait: { reason: 'after-decision' } });
    // An OPEN finding of 0.3 names the reserved row: it takes a slot ahead of the queue.
    l.finding('koine', 'DD-500', '0.3', [K(5)]);
    expect(activeSlots(stage('koine', '0.3', tasks), l.facts('koine')).active).toEqual([K(5), K(0), K(2)]);
    // Only the two waits of koine's cell are passed over; a counterpart wait holds its slot.
    const c = new Ledger().slots('koine', 2).start(K(0)).wait(K(0), 'counterpart');
    expect(activeSlots(stage('koine', '0.3', tasks), c.facts('koine')).active).toEqual([K(0), K(1)]);
  });

  it('no 60 krepi: by place; a reserved row runs only while an OPEN finding of its stage names it, without priority', () => {
    const R = 'krepi/0.1/F03/T10';
    const tasks = [task('krepi/0.1/F00/T00'), task(R, { reserved: true }), task('krepi/0.1/F00/T01'), task('krepi/0.1/F00/T02'), task('krepi/0.1/F00/T03')];
    const l = new Ledger().finding('krepi', 'KD-90', '0.0', [R]).finding('krepi', 'KD-91', '0.1', [R], false);
    const s = activeSlots(stage('krepi', '0.1', tasks), l.facts('krepi'));
    expect(s.active).toEqual(['krepi/0.1/F00/T00', 'krepi/0.1/F00/T01', 'krepi/0.1/F00/T02']);
    expect(s.tasks.get(R)).toMatchObject({ idle: true, active: false, work: 'PLANNED', wait: null });
    l.finding('krepi', 'KD-92', '0.1', [R]);
    expect(activeSlots(stage('krepi', '0.1', tasks), l.facts('krepi')).active).toEqual(['krepi/0.1/F00/T00', R, 'krepi/0.1/F00/T01']);
  });

  it('an imported row awaiting its backfill record (等补记录) runs no reserved row, after a note, a grade or a claim on it too; its confirmation is read (review 1, H-2)', () => {
    const R = K(5);
    const ts = [task(K(0)), task(K(1)), task(R, { reserved: true })];
    const runs = (l: Ledger) => activeSlots(stage('koine', '0.3', ts), l.facts('koine')).tasks.get(R)?.active;
    const awaiting = () => new Ledger().slots('koine', 2).awaiting('koine', 'DD-800', '0.3', [R]);
    expect(runs(awaiting())).toBe(false);
    for (const type of ['finding.note', 'finding.grade', 'claim.propose'] as const) {
      const l = awaiting().onFinding('DD-800', type);
      expect(runs(l), type).toBe(false);
      expect(l.facts('koine').findings.find(f => f.id === 'DD-800'), type).toEqual({ id: 'DD-800', open: false, stage: '0.3', assignees: [R] });
    }
    // the backfill record's confirmation disposes of it; an OPEN row of the open table runs the reserved row, after a note too
    expect(awaiting().onFinding('DD-800', 'claim.confirm').facts('koine').findings.find(f => f.id === 'DD-800')).toMatchObject({ open: false });
    expect(runs(new Ledger().slots('koine', 2).finding('koine', 'DD-801', '0.3', [R]).onFinding('DD-801', 'finding.note'))).toBe(true);
  });

  it('no 61 kalyx: by place, a waiting task holds its slot (owner-decision, counterpart, merge, ci)', () => {
    const ts = [0, 1, 2, 3, 4].map(n => `kalyx/0.2/F0${n}/T00`);
    const l = new Ledger().start(ts[0]).wait(ts[0], 'owner-decision').start(ts[1]).wait(ts[1], 'counterpart').start(ts[2]).wait(ts[2], 'ci');
    const s = activeSlots(stage('kalyx', '0.2', ts.map(id => task(id))), l.facts('kalyx'));
    expect(s.active).toEqual(ts.slice(0, 3));
    expect(s.passedOver).toBeUndefined();
    expect([...s.tasks.values()].slice(0, 3).map(x => x.work)).toEqual(['IN PROGRESS', 'IN PROGRESS', 'IN PROGRESS']);
  });

  it('no 62 kosmo: a waiting decision, countersign or participation task out of the first N yields at once; a task finishing its batch stays (TS-18)', () => {
    const ts = [0, 1, 2, 3].map(n => `kosmo/0.1/F0${n}/T00`);
    const l = new Ledger().start(ts[0]).start(ts[1]).start(ts[2]).start(ts[3]).open(ts[2], 1).open(ts[3], 1).wait(ts[3], 'counterpart').slots('kosmo', 2);
    const s = activeSlots(stage('kosmo', '0.1', ts.map(id => task(id))), l.facts('kosmo'));
    // ts[2]'s batch 1 is in flight: listed; ts[3] waits on its counterpart: no batch in flight by kosmo's cell, out at once.
    expect(s.active).toEqual([ts[0], ts[1], ts[2]]);
    expect(s.tasks.get(ts[2])).toMatchObject({ finishing: true, inSlot: false, work: 'IN PROGRESS' });
    expect(s.tasks.get(ts[3])).toMatchObject({ active: false, work: 'BLOCKED', wait: { reason: 'counterpart' } });
    // The same in kalyx: the waiting task finishing its batch stays too.
    const k = ts.map(id => id.replace('kosmo/0.1', 'kalyx/0.2'));
    const lk = new Ledger().start(k[0]).start(k[1]).start(k[2]).start(k[3]).open(k[2], 1).open(k[3], 1).wait(k[3], 'counterpart').slots('kalyx', 2);
    expect(activeSlots(stage('kalyx', '0.2', k.map(id => task(id))), lk.facts('kalyx')).active).toEqual(k);
  });

  it('krino as kosmo: a started task out of the first N with its batch in flight yields at once while it waits on the owner or its counterpart, and stays for any other wait (koine/0.3/A05/T11 D1 (iv), D3; OD-D661)', () => {
    /** Four started tasks, two slots, the batches of the third and the fourth in flight, the fourth waiting for `reason`: whether the fourth is listed, its work state and the wait shown. */
    const fourth = (project: string, reason?: string) => {
      const ts = [0, 1, 2, 3].map(n => `${project}/0.1/${project === 'krino' ? 'H' : project === 'kyto' ? 'E' : 'F'}0${n}/T00`);
      const l = new Ledger().slots(project, 2);
      for (const id of ts) l.start(id);
      l.open(ts[2], 1).open(ts[3], 1);
      if (reason) l.wait(ts[3], reason);
      const s = activeSlots(stage(project, '0.1', ts.map(id => task(id))), l.facts(project, undefined, KRINO_SPEC));
      expect(s.active.slice(0, 3)).toEqual(ts.slice(0, 3));
      const x = s.tasks.get(ts[3])!;
      return [s.active.includes(ts[3]), x.work, x.wait?.reason ?? null];
    };
    const waits = (project: string) => ['owner-decision', 'counterpart'].map(reason => fourth(project, reason));
    const out = [[false, 'BLOCKED', 'owner-decision'], [false, 'BLOCKED', 'counterpart']];
    // a project without the cell (kyto) keeps it listed
    expect({ krino: waits('krino'), kosmo: waits('kosmo'), kyto: waits('kyto') })
      .toEqual({ krino: out, kosmo: out, kyto: [[true, 'IN PROGRESS', 'owner-decision'], [true, 'IN PROGRESS', 'counterpart']] });
    for (const reason of [undefined, 'merge', 'after-decision']) {
      expect(fourth('krino', reason), reason).toEqual([true, 'IN PROGRESS', reason ?? null]);
      expect(fourth('kosmo', reason), reason).toEqual([true, 'IN PROGRESS', reason ?? null]);
    }
  });

  it('(iv) a project founded later, which the code does not name, as kosmo: a batch in flight that waits on the owner or its counterpart leaves the slots at once, for any other wait it stays (koine/0.4/A05/T02 D1)', () => {
    /** Four started tasks, two slots, the batches of the third and the fourth in flight, the fourth waiting for `reason`: whether the fourth is listed, its work state and the wait shown. */
    const fourth = (reason?: string) => {
      const ts = [0, 1, 2, 3].map(n => `kyklo/0.1/F0${n}/T00`);
      const l = new Ledger().slots('kyklo', 2);
      for (const id of ts) l.start(id);
      l.open(ts[2], 1).open(ts[3], 1);
      if (reason) l.wait(ts[3], reason);
      const s = activeSlots(stage('kyklo', '0.1', ts.map(id => task(id))), l.facts('kyklo', undefined, KYKLO_SPEC));
      const x = s.tasks.get(ts[3])!;
      return [s.active.includes(ts[3]), x.work, x.wait?.reason ?? null];
    };
    expect([undefined, 'merge', 'after-decision', 'owner-decision', 'counterpart'].map(fourth)).toEqual([
      [true, 'IN PROGRESS', null], [true, 'IN PROGRESS', 'merge'], [true, 'IN PROGRESS', 'after-decision'], [false, 'BLOCKED', 'owner-decision'], [false, 'BLOCKED', 'counterpart'],
    ]);
  });

  it('no 63 kyto: a decision task waiting on the owner holds its slot; one waiting on a criterion\'s prerequisite takes none and is BLOCKED', () => {
    const ts = ['kyto/0.1/E00/T00', 'kyto/0.1/E00/T01', 'kyto/0.1/M00/T00', 'kyto/0.1/M00/T01'];
    const l = new Ledger().start(ts[0]).wait(ts[0], 'owner-decision').start(ts[1]).wait(ts[1], 'prerequisite', { on: 'krepi/0.1/F01/T04', until: 'ADR 合入' });
    const s = activeSlots(stage('kyto', '0.1', ts.map(id => task(id))), l.facts('kyto'));
    expect(s.active).toEqual([ts[0], ts[2], ts[3]]);
    expect(s.tasks.get(ts[1])).toMatchObject({ active: false, runnable: false, work: 'BLOCKED', wait: { reason: 'prerequisite', on: 'krepi/0.1/F01/T04', until: 'ADR 合入' } });
  });

  it('no 64 N is the project\'s slots.set, else its initial value (koine 0.3: 4; every other stage: 3)', () => {
    expect([initialSlots('koine', '0.3'), initialSlots('koine', '0.4'), initialSlots('krepi', '0.1'), initialSlots('kyto', '0.1')]).toEqual([4, 3, 3, 3]);
    const ts = [0, 1, 2, 3, 4, 5].map(n => K(n));
    const plan = stage('koine', '0.3', ts.map(id => task(id)));
    expect(activeSlots(plan, new Ledger().facts('koine')).active).toEqual(ts.slice(0, 4));
    expect(activeSlots(plan, new Ledger().slots('koine', 6).facts('koine')).active).toEqual(ts);
    // Another project's slots.set is not this one's.
    expect(activeSlots(plan, new Ledger().slots('kalyx', 1).facts('koine')).slots).toBe(4);
  });

  it('no 65 the ten wait reasons: which hold a slot and which are BLOCKED, shown one at a time as wait.ts shows them', () => {
    const ts = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `kalyx/0.2/F0${n}/T00`);
    const l = new Ledger().slots('kalyx', 5);
    for (const id of ts) l.start(id);
    l.wait(ts[0], 'owner-decision').wait(ts[1], 'after-decision').wait(ts[2], 'counterpart').pause(ts[4]).stop(ts[5], '追加预算')
      .wait(ts[6], 'not-run').wait(ts[7], 'prerequisite').wait(ts[8], 'merge').wait(ts[9], 'ci');
    // Six are runnable (the four that block are not); with N = 5 the sixth, ts[9], is left out.
    const plan = stage('kalyx', '0.2', ts.map(id => task(id)));
    const s = activeSlots(plan, l.facts('kalyx'));
    const row = (i: number) => {
      const x = s.tasks.get(ts[i])!;
      return [x.wait?.reason ?? null, x.active, x.work];
    };
    expect(ts.map((_, i) => row(i))).toEqual([
      ['owner-decision', true, 'IN PROGRESS'], ['after-decision', true, 'IN PROGRESS'], ['counterpart', true, 'IN PROGRESS'],
      [null, true, 'IN PROGRESS'],
      ['owner-pause', false, 'BLOCKED'], ['stopped', false, 'BLOCKED'], ['not-run', false, 'BLOCKED'], ['prerequisite', false, 'BLOCKED'],
      ['merge', true, 'IN PROGRESS'], ['ci', false, 'BLOCKED'],
    ]);
    // ts[9] (ci) is left out: not-in-slot is its reason too, but its own wait is shown first (wait.ts); it is BLOCKED (TS-18).
    expect(s.tasks.get(ts[5])!.wait).toEqual({ reason: 'stopped', on: null, until: '追加预算' });
    // not-in-slot: a started task without a wait left out of the slots.
    const t = activeSlots(stage('kalyx', '0.2', [task(ts[3]), task(ts[0])]), { ...new Ledger().start(ts[0]).start(ts[3]).facts('kalyx'), slots: 1 });
    expect(t.tasks.get(ts[0])).toMatchObject({ active: false, work: 'BLOCKED', wait: { reason: 'not-in-slot' } });
  });

  it('no 66 0.2\'s DD-167: the slots read only the ledger\'s wait reasons and the owner\'s designations, never a status note', () => {
    // koine: the decision task passed over is the one whose wait reason is owner-decision; no note says so.
    const ts = [0, 1, 2, 3].map(n => K(n));
    const l = new Ledger().slots('koine', 2).start(ts[0]).wait(ts[0], 'counterpart').start(ts[1]).wait(ts[1], 'owner-decision');
    const s = activeSlots(stage('koine', '0.3', ts.map(id => task(id))), l.facts('koine'));
    expect(s.passedOver).toBe(ts[1]);
    expect(s.active).toEqual([ts[0], ts[1], ts[2]]);
    // A started task out of the slots is not-in-slot by the function (no TS-18 in a note); it comes back when N grows.
    const m = new Ledger().slots('koine', 1).start(ts[0]).start(ts[1]);
    const out = activeSlots(stage('koine', '0.3', ts.map(id => task(id))), m.facts('koine'));
    expect(out.tasks.get(ts[1])).toMatchObject({ active: false, runnable: true, work: 'BLOCKED', wait: { reason: 'not-in-slot' } });
    expect(activeSlots(stage('koine', '0.3', ts.map(id => task(id))), m.slots('koine', 2).facts('koine')).active).toEqual([ts[0], ts[1]]);
    // A stop (task.stop) takes the task out whatever any note might say; the owner's designation holds a slot ahead of the queue.
    const d = new Ledger().slots('koine', 2).start(ts[0]).stop(ts[0]).assign(ts[3]);
    expect(activeSlots(stage('koine', '0.3', ts.map(id => task(id))), d.facts('koine')).active).toEqual([ts[3], ts[1]]);
  });

  it('no 66 OD-D293 question 1: a release only undoes an earlier designation; the slots then follow the queue, and a release takes away no slot the queue gives', () => {
    const ts = [0, 1, 2].map(n => K(n));
    const plan = stage('koine', '0.3', ts.map(id => task(id)));
    // The queue's first task, started, designated and then released, with N = 2: back in its slot by the queue (review 1, probe P1).
    const back = activeSlots(plan, new Ledger().slots('koine', 2).start(ts[0]).assign(ts[0]).assign(ts[0], true).facts('koine'));
    expect(back.active).toEqual([ts[0], ts[1]]);
    expect(back.tasks.get(ts[0])).toMatchObject({ active: true, inSlot: true, runnable: true, work: 'IN PROGRESS', wait: null });
    // Designated and released is no designation: the same slots as with neither.
    expect(activeSlots(plan, new Ledger().slots('koine', 1).start(ts[0]).start(ts[2]).assign(ts[2]).assign(ts[2], true).facts('koine')).active)
      .toEqual(activeSlots(plan, new Ledger().slots('koine', 1).start(ts[0]).start(ts[2]).facts('koine')).active);
    // A release without a designation takes nothing away: the queue's slot stays.
    expect(activeSlots(plan, new Ledger().slots('koine', 1).start(ts[0]).assign(ts[0], true).facts('koine')).active).toEqual([ts[0]]);
    // While designated, the task holds a slot ahead of the queue.
    expect(activeSlots(plan, new Ledger().slots('koine', 1).start(ts[0]).start(ts[2]).assign(ts[2]).facts('koine')).active).toEqual([ts[2]]);
  });

  it('no 68 0.3\'s DD-197: after N is reduced, a started task whose batch is in flight stays listed until the batch merges, then yields (not-in-slot)', () => {
    const ts = [0, 1, 2].map(n => `kalyx/0.2/F0${n}/T00`);
    const l = new Ledger().start(ts[0]).start(ts[1]).start(ts[2]).open(ts[0], 1).open(ts[1], 1).open(ts[2], 1).slots('kalyx', 2);
    const before = activeSlots(stage('kalyx', '0.2', ts.map(id => task(id)), [rec(ts[2], 'start')]), l.facts('kalyx'));
    expect(before.active).toEqual(ts);
    expect(before.tasks.get(ts[2])).toMatchObject({ finishing: true, inSlot: false, work: 'IN PROGRESS', wait: null });
    // Batch 1 of ts[2] merged (its record is in the plan's records): it yields.
    const after = activeSlots(stage('kalyx', '0.2', ts.map(id => task(id)), [rec(ts[2], 'start'), rec(ts[2], 'batch', { batch: 1 })]), l.facts('kalyx'));
    expect(after.active).toEqual(ts.slice(0, 2));
    expect(after.tasks.get(ts[2])).toMatchObject({ active: false, finishing: false, work: 'BLOCKED', wait: { reason: 'not-in-slot' } });
  });

  it('no 130 0.3\'s DD-227: an idle reserved row reads PLANNED although its start is effective; it takes no slot and is not BLOCKED', () => {
    const R = K(0, 'A').replace('A00', 'A04');
    const ts = [task(K(1)), task(K(2)), task(R, { reserved: true, criteria: ['D1'] })];
    const records = [rec(R, 'start'), rec(R, 'batch', { batch: 1 })];
    const l = new Ledger().slots('koine', 2).start(R).open(R, 1).finding('koine', 'DD-227', '0.3', [R], false);
    const idle = activeSlots(stage('koine', '0.3', ts, records), l.facts('koine'));
    expect(idle.tasks.get(R)).toEqual(expect.objectContaining({ idle: true, active: false, inSlot: false, work: 'PLANNED', wait: null }));
    expect(idle.active).toEqual([K(1), K(2)]);
    // The projection's own work state is IN PROGRESS: the function's reading is what T56 and 下一步 show.
    expect(replay(spec, l.events).groups.main.tasks[R].work).toBe('IN PROGRESS');
    // A new OPEN finding names it: it runs again, ahead of the queue.
    l.finding('koine', 'DD-600', '0.3', [R]);
    expect(activeSlots(stage('koine', '0.3', ts, records), l.facts('koine')).tasks.get(R)).toMatchObject({ idle: false, active: true, work: 'IN PROGRESS' });
    // Its batch in flight keeps it listed even without an OPEN finding (the record of the batch disposing of the last one is not merged yet).
    const flying = new Ledger().slots('koine', 2).start(R).open(R, 2);
    expect(activeSlots(stage('koine', '0.3', ts, records), flying.facts('koine')).tasks.get(R)).toMatchObject({ idle: false, active: true });
    // Idle only while neither stopped nor paused: a stopped reserved row without an OPEN finding is BLOCKED (review 1, probe P3).
    const stopped = activeSlots(stage('koine', '0.3', ts, records), new Ledger().slots('koine', 2).start(R).open(R, 1).stop(R, '预算追加').facts('koine'));
    expect(stopped.tasks.get(R)).toMatchObject({ idle: false, active: false, work: 'BLOCKED', wait: { reason: 'stopped', until: '预算追加' } });
    const paused = activeSlots(stage('koine', '0.3', ts, records), new Ledger().slots('koine', 2).start(R).open(R, 1).pause(R).facts('koine'));
    expect(paused.tasks.get(R)).toMatchObject({ idle: false, active: false, work: 'BLOCKED', wait: { reason: 'owner-pause' } });
  });
});

describe('the next step: decision 17 in order (no 45–58)', () => {
  const A = K(0), B = K(1), C = K(2), D = K(3);
  const plan4 = (o: Partial<Record<string, Partial<PlanTask>>> = {}, records: PlanRecord[] = []) =>
    stage('koine', '0.3', [A, B, C, D].map(id => task(id, o[id] ?? {})), records);

  it('no 45 a pure function of the plan and the ledger: the same input gives the same result, and neither input is changed', () => {
    const plan = plan4({ [B]: { deps: [A] } }, [rec(A, 'start')]);
    const l = new Ledger().start(A).check(A, ['D1']);
    const facts = l.facts('koine');
    const frozen = JSON.stringify(plan);
    const one = nextSteps(plan, facts);
    const two = nextSteps(plan, facts);
    expect(JSON.stringify([...two.tasks])).toBe(JSON.stringify([...one.tasks]));
    expect(two.items).toEqual(one.items);
    expect(JSON.stringify(plan)).toBe(frozen);
    const f: NextStepsFn = nextSteps;
    expect(f(plan, facts).items.map(i => i.task)).toEqual([A, C, D]);
  });

  it('no 46 COMPLETE effective or cancelled: nothing; a pending close shows 关闭待证', () => {
    const plan = stage('koine', '0.3', [task(A), task(B), task(C, { cancelled: true })]);
    const l = new Ledger().start(A).close(A).start(B).close(B, 'propose');
    const r = nextSteps(plan, l.facts('koine'));
    expect(r.tasks.get(A)!.step).toEqual({ kind: 'complete' });
    expect(r.tasks.get(C)!.step).toEqual({ kind: 'cancelled' });
    expect(r.tasks.get(B)!.step).toMatchObject({ kind: 'close-pending', pending: ['close'] });
  });

  it('no 47 an open decision names the task: the answer card (the authorization card for an authorization)', () => {
    const l = new Ledger().start(A).decision('OD-D400', [A]).decision('OD-D401', [B]);
    const facts = l.facts('koine');
    const r = nextSteps(plan4(), facts);
    expect(r.tasks.get(A)!.step).toEqual({ kind: 'answer', decisions: ['OD-D400'] });
    expect(r.tasks.get(B)!.step).toEqual({ kind: 'answer', decisions: ['OD-D401'] });
    const auth = nextSteps(plan4(), { ...facts, decisions: [{ id: 'S-1', open: true, tasks: [C], authorization: true }] });
    expect(auth.tasks.get(C)!.step).toEqual({ kind: 'authorize', decisions: ['S-1'] });
  });

  it('no 48 paused, stopped or a blocking wait: 恢复, or the card that unblocks with what it waits on', () => {
    const l = new Ledger().start(A).pause(A).start(B).stop(B, '预算追加').start(C).wait(C, 'not-run', { on: 'raspberry-pi-5-a', until: '实验台可用', criteria: ['D2'] });
    const r = nextSteps(plan4(), l.facts('koine'));
    expect(r.tasks.get(A)!.step).toEqual({ kind: 'resume' });
    expect(r.tasks.get(B)!.step).toEqual({ kind: 'unblock', reason: 'stopped', on: null, until: '预算追加' });
    expect(r.tasks.get(C)!.step).toEqual({ kind: 'unblock', reason: 'not-run', on: 'raspberry-pi-5-a', until: '实验台可用' });
  });

  it('no 49 a batch in flight or a pending claim (a record not merged): its phase and whom it waits on', () => {
    const l = new Ledger().start(A).open(A, 1).phase(A, 1, 'review', 2).wait(A, 'counterpart', { on: 'krepi', until: '会签' }).proposeStart(B).start(C).check(C, ['D1'], 'propose');
    const r = nextSteps(plan4({}, [rec(A, 'start'), rec(C, 'start')]), l.facts('koine'));
    expect(r.tasks.get(A)!.step).toEqual({ kind: 'in-flight', batch: 1, phase: 'review', round: 2, reason: 'counterpart', on: 'krepi', until: '会签', pending: [] });
    expect(r.tasks.get(B)!.step).toMatchObject({ kind: 'in-flight', batch: null, pending: ['start'] });
    expect(r.tasks.get(C)!.step).toMatchObject({ kind: 'in-flight', pending: ['checked'] });
  });

  it('no 50 budget used up with criteria left, or two batches without a check: write a stop record (TS-07 items 1, 2); the review rounds of a batch whose record is merged are not judged', () => {
    const records = [
      rec(A, 'start'), rec(A, 'batch', { batch: 1, budgetUsed: 3 }),
      rec(B, 'start'), rec(B, 'batch', { batch: 1, unchecked: 1 }), rec(B, 'batch', { batch: 2, unchecked: 2 }),
      rec(C, 'start'), rec(C, 'batch', { batch: 1, unchecked: 2, progress: true }),
      rec(D, 'start', { reviewLimits: { 1: 3 } }), rec(D, 'batch', { batch: 1 }),
    ];
    const l = new Ledger().start(A).open(A, 1).start(B).open(B, 2).start(C).open(C, 1).start(D).open(D, 1).phase(D, 1, 'review', 4);
    const r = nextSteps(plan4({}, records), l.facts('koine'));
    expect(r.tasks.get(A)!.step).toEqual({ kind: 'write-stop', ts07: 1 });
    expect(r.tasks.get(B)!.step).toEqual({ kind: 'write-stop', ts07: 2 });
    // A counted criterion moved in the last batch: not a stop.
    expect(r.tasks.get(C)!.step).toMatchObject({ kind: 'open-batch', batch: 2 });
    // Its batch is merged, so its review passed: the rounds are judged while a batch is in flight (review_limits, below).
    expect(r.tasks.get(D)!.step).toMatchObject({ kind: 'open-batch', batch: 2 });
  });

  it('no 51 not in an active slot, or a dependency not effective COMPLETE: its place in the queue and what is missing', () => {
    const plan = stage('koine', '0.3', [task(A), task(B, { deps: [A] }), task(C), task(D), task(K(4)), task(K(5))]);
    const l = new Ledger().slots('koine', 2).start(A);
    const r = nextSteps(plan, l.facts('koine'));
    expect(r.tasks.get(B)!.step).toEqual({ kind: 'not-runnable', queue: 2, rank: null, missing: [A] });
    expect(r.tasks.get(K(4))!.step).toEqual({ kind: 'not-runnable', queue: 5, rank: 4, missing: ['slot'] });
  });

  it('no 52 in a slot, dependencies effective, not started: start, after asking the number of agents', () => {
    const r = nextSteps(plan4({ [B]: { deps: [A] } }), new Ledger().start(A).close(A).facts('koine'));
    expect(r.tasks.get(B)!.step).toEqual({ kind: 'start', askAgents: true });
  });

  it('no 53 started, its last record effective, budget left, no batch open: open batch k with its criteria from `batches`', () => {
    const records = [rec(A, 'start', { batches: { 1: ['D1'], 2: ['D2'] } }), rec(A, 'batch', { batch: 1, budgetUsed: 1, checked: ['D1'] })];
    const r = nextSteps(plan4({}, records), new Ledger().start(A).open(A, 1).check(A, ['D1']).facts('koine'));
    expect(r.tasks.get(A)!.step).toEqual({ kind: 'open-batch', batch: 2, criteria: ['D2'], askAgents: true });
    // Without `batches` in any merged record: the batch without its criteria.
    expect(nextSteps(plan4({}, [rec(A, 'start')]), new Ledger().start(A).facts('koine')).tasks.get(A)!.step).toEqual({ kind: 'open-batch', batch: 1, criteria: null, askAgents: true });
  });

  it('no 54 every criterion effective and no close claim: close; criteria left NOT RUN are a not-run wait, which stops first (TS-11)', () => {
    const records = [rec(A, 'start'), rec(A, 'batch', { batch: 1 })];
    const r = nextSteps(plan4({}, records), new Ledger().start(A).open(A, 1).check(A, ['D1', 'D2']).facts('koine'));
    expect(r.tasks.get(A)!.step).toEqual({ kind: 'close' });
    const nr = nextSteps(plan4({}, records), new Ledger().start(A).open(A, 1).check(A, ['D1']).wait(A, 'not-run', { on: '实验台', until: '实验台可用', criteria: ['D2'] }).facts('koine'));
    expect(nr.tasks.get(A)!.step).toEqual({ kind: 'unblock', reason: 'not-run', on: '实验台', until: '实验台可用' });
    expect(nr.tasks.get(A)!.slot.work).toBe('BLOCKED');
  });

  it('no 55 every task of the stage effective COMPLETE (or cancelled): check the stage gate, until its close record is merged', () => {
    const plan = stage('koine', '0.3', [task(A), task(B, { cancelled: true })]);
    const l = new Ledger().start(A).close(A);
    expect(nextSteps(plan, l.facts('koine')).gate).toBe(true);
    expect(nextSteps({ ...plan, closed: true }, l.facts('koine')).gate).toBe(false);
    expect(nextSteps(plan, new Ledger().start(A).close(A, 'propose').facts('koine')).gate).toBe(false);
  });

  it('no 56 a reserved row an OPEN finding names, not started: start, ahead of the queue', () => {
    const R = 'koine/0.3/A04/T00';
    const plan = stage('koine', '0.3', [task(A), task(B), task(R, { reserved: true })]);
    const r = nextSteps(plan, new Ledger().slots('koine', 1).finding('koine', 'DD-700', '0.3', [R]).facts('koine'));
    expect(r.tasks.get(R)!.step).toEqual({ kind: 'start-reserved', askAgents: true });
    expect(r.slots.active).toEqual([R]);
    expect(r.tasks.get(A)!.step).toMatchObject({ kind: 'not-runnable', missing: ['slot'] });
  });

  it('no 57 a shared-page notice about the task not acknowledged by all: shown as 已告知 n/m, the step unchanged', () => {
    const r = nextSteps(plan4({}, [rec(A, 'start')]), new Ledger().start(A).notice(A, ['krepi', 'kalyx', 'kosmo', 'kyto'], ['krepi']).notice(B, ['krepi'], ['krepi']).facts('koine'));
    expect(r.tasks.get(A)!.notices).toEqual([{ about: A, acked: 1, of: 4 }]);
    expect(r.tasks.get(A)!.step.kind).toBe('open-batch');
    expect(r.tasks.get(B)!.notices).toEqual([]);
  });

  it('no 58 a pending claim satisfies no condition: a pending close is not COMPLETE for a dependency, pending criteria are not effective', () => {
    const plan = stage('koine', '0.3', [task(A), task(B, { deps: [A] }), task(C)], [rec(C, 'start'), rec(C, 'batch', { batch: 1 })]);
    const l = new Ledger().start(A).close(A, 'propose').start(C).open(C, 1).check(C, ['D1']).check(C, ['D2'], 'propose');
    const r = nextSteps(plan, l.facts('koine'));
    expect(r.tasks.get(B)!.step).toMatchObject({ kind: 'not-runnable', missing: [A] });
    expect(r.tasks.get(C)!.step).toMatchObject({ kind: 'in-flight', pending: ['checked'] });
    // Once confirmed, C closes; once A's close is confirmed, B may start.
    const m = new Ledger().start(A).close(A).start(C).open(C, 1).check(C, ['D1', 'D2']);
    const s = nextSteps(plan, m.facts('koine'));
    expect(s.tasks.get(C)!.step).toEqual({ kind: 'close' });
    expect(s.tasks.get(B)!.step).toEqual({ kind: 'start', askAgents: true });
  });
});

describe('下一步: the items (no 67, 69–72)', () => {
  const A = K(0), B = K(1), C = K(2), D = K(3), E = K(4);

  it('no 69 each item: the Task ID, its tags, the batch\'s criteria and the remaining budget, written as T10', () => {
    const plan = stage('koine', '0.3', [task(A, { budget: 'M；≤4 个 `atlas/` 的 PR（探测 PR 不计入）；用尽按 TS-07 停止' }), task(B)], [rec(A, 'start', { batches: { 1: ['D2'] } })]);
    const r = nextSteps(plan, new Ledger().start(A).open(A, 1).facts('koine'));
    expect(r.items).toEqual([
      { task: A, tags: ['活动', '已开工'], criteria: '批 1，D2', budget: 'M，≤4 个 `atlas/` 的 PR（探测 PR 不计入），用尽按 TS-07 停止，用 0', text: `\`${A}\`（活动，已开工）：批 1，D2；剩余预算 M，≤4 个 \`atlas/\` 的 PR（探测 PR 不计入），用尽按 TS-07 停止，用 0。` },
      { task: B, tags: ['活动', '未开工'], criteria: '本批判据待开工记录', budget: 'M，≤3 PR，用 0', text: `\`${B}\`（活动，未开工）：本批判据待开工记录；剩余预算 M，≤3 PR，用 0。` },
    ]);
  });

  it('no 70 the items are the listed tasks and the task passed over, at most N + 2', () => {
    const plan = stage('koine', '0.3', [A, B, C, D, E].map(id => task(id)));
    const l = new Ledger().slots('koine', 1).start(A).wait(A, 'owner-decision').start(B).start(C).open(C, 1).start(D).open(D, 1).start(E).open(E, 1);
    const r = nextSteps(plan, l.facts('koine'));
    expect(r.slots.active).toEqual([A, B, C, D, E]);
    expect(r.items.map(i => [i.task, i.tags.join('，')])).toEqual([[A, '纯等待负责人决定'], [B, '活动，已开工'], [C, '活动，已开工']]);
  });

  it('no 71 the remaining budget: budget_used and gate_runs_used of the latest records that write them, then the cell\'s other clauses as written', () => {
    expect(readBudget('M；≤4 PR（陈述 PR 1 个，证明 PR 与登记 PR ≤3 个），完整门 ≤2 次，陈述审查 ≤3 轮（审查时长单列）')).toEqual({
      size: 'M', limit: 4, first: 'M，≤4 PR（陈述 PR 1 个，证明 PR 与登记 PR ≤3 个）', rest: ['完整门 ≤2 次，陈述审查 ≤3 轮（审查时长单列）'],
    });
    expect(readBudget('L，≤5 PR（kalyx 4 个，koine 1 个）；完整门 ≤1 次；用尽按 TS-07 停止')).toMatchObject({ size: 'L', limit: 5, first: 'L，≤5 PR（kalyx 4 个，koine 1 个）', rest: ['完整门 ≤1 次', '用尽按 TS-07 停止'] });
    expect(readBudget('S；1 批（只改 casxi-build）')).toMatchObject({ limit: 1, first: 'S，1 批（只改 casxi-build）' });
    expect(budgetText('L，≤5 PR；完整门 ≤1', { used: 4, gate: 0 })).toBe('L，≤5 PR，完整门 ≤1，用 4、0');
    const records = [rec(A, 'start'), rec(A, 'batch', { batch: 1, budgetUsed: 1, gateRunsUsed: 1 }), rec(A, 'batch', { batch: 2, budgetUsed: 2 }), rec(B, 'start'), rec(B, 'batch', { batch: 1 })];
    const plan = stage('koine', '0.3', [task(A, { budget: 'M；≤4 PR，完整门 ≤2 次' }), task(B)], records);
    const r = nextSteps(plan, new Ledger().start(A).open(A, 2).start(B).open(B, 1).facts('koine'));
    expect(r.items.map(i => i.budget)).toEqual(['M，≤4 PR，完整门 ≤2 次，用 2、1', 'M，≤3 PR，用量未声明']);
  });

  it('no 72 0.3\'s DD-207: the batch\'s criteria come from the latest merged record that writes `batches`, the start record or a later one', () => {
    const start = rec(A, 'start', { batches: { 1: ['D1'], 2: ['D2'], 3: ['D3'] } });
    const later = rec(A, 'batch', { batch: 1, checked: ['D1'], batches: { 2: ['D2', 'D3'], 3: ['D4'] } });
    const plan = (rs: PlanRecord[]) => stage('koine', '0.3', [task(A, { criteria: ['D1', 'D2', 'D3', 'D4'] })], rs);
    const facts = new Ledger().start(A).open(A, 1).check(A, ['D1']).facts('koine');
    expect(nextSteps(plan([start, { ...later, batches: undefined }]), facts).items[0].criteria).toBe('批 2，D2');
    expect(nextSteps(plan([start, later]), facts).items[0].criteria).toBe('批 2，D2、D3');
    expect(nextSteps(plan([start, later]), facts).tasks.get(A)!.step).toMatchObject({ kind: 'open-batch', batch: 2, criteria: ['D2', 'D3'] });
    // Without any `batches`: the criteria not yet effective (T10's <判据键>).
    expect(nextSteps(plan([rec(A, 'start')]), facts).items[0].criteria).toBe('D2–D4');
    expect(keyText(['D1', 'D2', 'D3', 'D5', 'D6'])).toBe('D1–D3、D5、D6');
  });

  it('no 72 0.3\'s DD-207: "latest" is the order the records merged, by the ledger\'s record.merged, not by the plan\'s order (batch numbers and merges may run opposite)', () => {
    // Review 1, probe P2: the plan's order (file name, batch number) puts a same-day plan change before batch 1's record;
    // it merged after it and re-plans batch 2.
    const start = { ...rec(A, 'start', { batches: { 1: ['D1'], 2: ['D2'], 3: ['D3'] } }), path: 'progress/history/koine/2026-12-01-a00-t00-start.md' };
    const b1 = { ...rec(A, 'batch', { batch: 1, batches: { 2: ['D2', 'D3'] } }), path: 'progress/history/koine/2026-12-05-a00-t00-batch1.md' };
    const pc = { ...rec(A, 'plan-change', { batches: { 2: ['D3'] } }), path: 'progress/history/koine/2026-12-05-a00-t00-plan-change.md' };
    const plan = stage('koine', '0.3', [task(A, { criteria: ['D1', 'D2', 'D3'] })], [start, pc, b1]);
    const l = new Ledger().start(A).open(A, 1).check(A, ['D1']).merged(start.path).merged(b1.path).merged(pc.path);
    const r = nextSteps(plan, l.facts('koine'));
    expect(r.items[0].criteria).toBe('批 2，D3');
    expect(r.tasks.get(A)!.step).toMatchObject({ kind: 'open-batch', batch: 2, criteria: ['D3'] });
    // Where the ledger lacks a record's record.merged, the plan's order stands (ledger/plan.ts: git's add order).
    const partial = new Ledger().start(A).open(A, 1).check(A, ['D1']).merged(b1.path).merged(pc.path);
    expect(nextSteps(plan, partial.facts('koine')).items[0].criteria).toBe('批 2，D2、D3');
  });

  it('no 67 0.3\'s DD-183: a batch that checks no criterion reads 批 n，不勾判据', () => {
    const plan = stage('koine', '0.3', [task(A)], [rec(A, 'start', { batches: { 1: [], 2: ['D1', 'D2'] } })]);
    const r = nextSteps(plan, new Ledger().start(A).open(A, 1).facts('koine'));
    expect(r.items[0].criteria).toBe('批 1，不勾判据');
    expect(r.items[0].text).toBe(`\`${A}\`（活动，已开工）：批 1，不勾判据；剩余预算 M，≤3 PR，用 0。`);
  });
});

describe('the criteria of the batch after one that left some unchecked: a stopped one (DD-411, OD-D637; koine/0.3/A05/T07 D1 (b), D3), an ordinary one (DD-459; koine/0.4/A01/T01 D4)', () => {
  const A = K(0);
  const start = rec(A, 'start', { batches: { 1: ['D1', 'D2'], 2: ['D3'], 3: ['D5'] } });
  const b1 = rec(A, 'batch', { batch: 1, budgetUsed: 1, checked: ['D1', 'D2'] });
  /** kyto/0.1/M00/T02's stop: batch 2, nothing checked, `batches` not written. */
  const stop2 = rec(A, 'stop', { batch: 2, unchecked: 1 });
  /** The 下一步 item's criteria and open-batch's after `records`: batch 1 opened, D1 and D2 (and `more`) checked, the task stopped and resumed. */
  const next = (records: PlanRecord[], more: string[] = []) => {
    const plan = stage('koine', '0.3', [task(A, { criteria: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6'], budget: 'M；≤9 PR' })], records);
    const r = nextSteps(plan, new Ledger().start(A).open(A, 1).check(A, ['D1', 'D2', ...more]).stop(A).resume(A).facts('koine'));
    const step = r.tasks.get(A)!.step;
    expect(step.kind).toBe('open-batch');
    return [r.items[0].criteria, step.batch, step.criteria];
  };

  it('a stopped batch that checked none: its criteria go to the next batch and the batches after it move one on (design row 4)', () => {
    expect(next([start, b1, stop2])).toEqual(['批 3，D3', 3, ['D3']]);
    // batch 3 checks them: batch 4 is the plan's batch 3
    expect(next([start, b1, stop2, rec(A, 'batch', { batch: 3, checked: ['D3'] })], ['D3'])).toEqual(['批 4，D5', 4, ['D5']]);
    // once batch 3 is open (its record not merged), the item gives the same criteria
    const open3 = new Ledger().start(A).open(A, 1).check(A, ['D1', 'D2']).stop(A).resume(A).open(A, 3);
    expect(nextSteps(stage('koine', '0.3', [task(A)], [start, b1, stop2]), open3.facts('koine')).items[0].criteria).toBe('批 3，D3');
  });

  it('a record that writes `batches` again since the stop, or the stop record itself: as it writes them, as before (design row 9)', () => {
    const again = { 3: ['D5'], 4: ['D3'] };
    expect(next([start, b1, stop2, { ...rec(A, 'plan-change', { batches: again }), path: 'progress/history/koine/2026-12-04-plan-change.md' }])).toEqual(['批 3，D5', 3, ['D5']]);
    expect(next([start, b1, { ...stop2, batches: again }])).toEqual(['批 3，D5', 3, ['D5']]);
  });

  it('a stopped batch that checked some: only those left go on', () => {
    const plan = { ...start, batches: { 1: ['D1', 'D2'], 2: ['D3', 'D4'], 3: ['D5'] } };
    const some = rec(A, 'stop', { batch: 2, checked: ['D3'] });
    expect(next([plan, b1, some], ['D3'])).toEqual(['批 3，D4', 3, ['D4']]);
    expect(next([plan, b1, some, rec(A, 'batch', { batch: 3, checked: ['D4'] })], ['D3', 'D4'])).toEqual(['批 4，D5', 4, ['D5']]);
    // all of them checked, or one checked early by batch 1: nothing, or only the rest, is left
    expect(next([plan, b1, rec(A, 'stop', { batch: 2, checked: ['D3', 'D4'] })], ['D3', 'D4'])).toEqual(['批 3，D5', 3, ['D5']]);
    expect(next([plan, { ...b1, checked: ['D1', 'D2', 'D3'] }, stop2], ['D3'])).toEqual(['批 3，D4', 3, ['D4']]);
  });

  it('a decision record of the stopped batch\'s number, merged after the stop: what it checks is not left (koine#1492 review 1, R1-1)', () => {
    const decided = rec(A, 'decision', { batch: 2, checked: ['D3'] });
    expect(next([start, b1, stop2, decided], ['D3'])).toEqual(['批 3，D5', 3, ['D5']]);
    // of two criteria, only the one it does not check goes on
    expect(next([{ ...start, batches: { 1: ['D1', 'D2'], 2: ['D3', 'D4'], 3: ['D5'] } }, b1, stop2, decided], ['D3'])).toEqual(['批 3，D4', 3, ['D4']]);
    // of the next batch's number: it checks what the stopped batch left, and that number, which only it has, is used: the next batch takes its criteria
    expect(next([start, b1, stop2, { ...decided, batch: 3 }], ['D3'])).toEqual(['批 4，D5', 4, ['D5']]);
  });

  it('several stopped batches, one after another or not: each moves the batches after it once', () => {
    const stop3 = rec(A, 'stop', { batch: 3, unchecked: 2, progress: true });
    expect(next([start, b1, stop2, stop3])).toEqual(['批 4，D3', 4, ['D3']]);
    const b3 = rec(A, 'batch', { batch: 3, checked: ['D3'] });
    expect(next([start, b1, stop2, b3, rec(A, 'stop', { batch: 4, unchecked: 1 })], ['D3'])).toEqual(['批 5，D5', 5, ['D5']]);
    // two stop records of one batch are one stopped batch, and a decision record of its number is not the batch going on
    expect(next([start, b1, stop2, { ...stop2, path: 'progress/history/koine/2026-12-04-again-stop.md' }])).toEqual(['批 3，D3', 3, ['D3']]);
    expect(next([start, b1, stop2, rec(A, 'decision', { batch: 2, unchecked: 1 })])).toEqual(['批 3，D3', 3, ['D3']]);
    // after a stop, an ordinary batch that checks nothing: the stop moves the plan, what that batch leaves joins the next
    expect(next([start, b1, stop2, rec(A, 'batch', { batch: 3, unchecked: 1 })])).toEqual(['批 4，D3、D5', 4, ['D3', 'D5']]);
  });

  it('what moves nothing: a stopped batch planned to check none or not planned, a batch that went on under its number after the stop', () => {
    expect(next([{ ...start, batches: { 1: ['D1', 'D2'], 2: [], 3: ['D5'] } }, b1, stop2])).toEqual(['批 3，D5', 3, ['D5']]);
    expect(next([{ ...start, batches: { 1: ['D1', 'D2'], 3: ['D5'] } }, b1, stop2])).toEqual(['批 3，D5', 3, ['D5']]);
    // krepi/0.1/V06/T00: batch 1 stopped, then its record under the same number
    expect(next([start, b1, stop2, rec(A, 'batch', { batch: 2, checked: ['D3'] })], ['D3'])).toEqual(['批 3，D5', 3, ['D5']]);
  });

  it('an ordinary batch: what it left unchecked joins the next batch, the others stay (koine/0.4/A00/T02, DD-459\'s first shape)', () => {
    const plan = { ...start, batches: { 1: ['D1', 'D5'], 2: ['D2'], 3: ['D3', 'D4', 'D6'] } };
    const one = rec(A, 'batch', { batch: 1, checked: ['D1'] }), two = rec(A, 'batch', { batch: 2, checked: ['D2'] });
    // the criteria it opened batches 2 and 3 with; D5, left by batch 1 and by batch 2 again, comes first
    expect(next([plan, one])).toEqual(['批 2，D2、D5', 2, ['D5', 'D2']]);
    expect(next([plan, one, two])).toEqual(['批 3，D3–D6', 3, ['D5', 'D3', 'D4', 'D6']]);
    expect(batchPlan(stage('koine', '0.3', [task(A)], [plan, one, two]), A)).toMatchObject({ moved: [], joined: [1, 2] });
    // batch 2 checks it: batch 3 as planned
    expect(next([plan, one, { ...two, checked: ['D2', 'D5'] }], ['D5'])).toEqual(['批 3，D3、D4、D6', 3, ['D3', 'D4', 'D6']]);
    // a batch that checks nothing leaves all of its own; after a stop under the same number too (V06/T00), which then moves nothing
    const none = rec(A, 'batch', { batch: 2, unchecked: 1 });
    expect(next([start, b1, none])).toEqual(['批 3，D3、D5', 3, ['D3', 'D5']]);
    expect(next([start, b1, stop2, none])).toEqual(['批 3，D3、D5', 3, ['D3', 'D5']]);
  });

  it('an ordinary batch: a criterion planned for a later batch is not added again; without a next batch what is left makes one; a record that writes `batches` is read as it writes them', () => {
    const one = rec(A, 'batch', { batch: 1, checked: ['D1'] });
    const plan = (batches: Record<string, string[]>) => ({ ...start, batches });
    expect(next([plan({ 1: ['D1', 'D2'], 2: ['D3'], 3: ['D2', 'D5'] }), one])).toEqual(['批 2，D3', 2, ['D3']]);
    expect(next([plan({ 1: ['D1', 'D4'] }), one])).toEqual(['批 2，D4', 2, ['D4']]);
    expect(batchPlan(stage('koine', '0.3', [task(A)], [plan({ 1: ['D1', 'D4'], 3: ['D5'] }), one]), A)?.batches).toEqual({ 1: ['D1', 'D4'], 2: ['D4'], 3: ['D5'] });
    expect(next([plan({ 1: ['D1', 'D4'], 2: ['D3'], 3: ['D5'] }), { ...one, batches: { 2: ['D3'], 3: ['D4', 'D5'] } }])).toEqual(['批 2，D3', 2, ['D3']]);
  });

  it('a decision record counts for a batch only when it merged before the next batch\'s record, whatever its number (DD-459\'s second shape, V1-1)', () => {
    const plan = { ...start, batches: { 1: ['D1', 'D2'], 2: ['D3'], 3: ['D5'], 4: ['D6'] } };
    const b3 = rec(A, 'batch', { batch: 3, unchecked: 1 });
    const decided = rec(A, 'decision', { batch: 2, checked: ['D3'] });
    // batch 2 stopped (D3 to batch 3, D5 to 4, D6 to 5), batch 3 leaves D3 to batch 4
    expect(next([plan, b1, stop2, b3])).toEqual(['批 4，D3、D5', 4, ['D3', 'D5']]);
    // the decision record then checks D3: too late to undo the stop's move, in time for batch 3
    expect(next([plan, b1, stop2, b3, decided], ['D3'])).toEqual(['批 4，D5', 4, ['D5']]);
    expect(batchPlan(stage('koine', '0.3', [task(A)], [plan, b1, stop2, b3, decided]), A)?.batches).toMatchObject({ 4: ['D5'], 5: ['D6'] });
    // merged before batch 3's record, it is what the stopped batch checked: nothing moves
    expect(next([plan, b1, stop2, decided, rec(A, 'batch', { batch: 3, checked: ['D5'] })], ['D3', 'D5'])).toEqual(['批 4，D6', 4, ['D6']]);
    // an ordinary batch alike: what a decision record checks before the next batch's record is not left
    const one = rec(A, 'batch', { batch: 1, checked: ['D1'] }), late = rec(A, 'decision', { batch: 1, checked: ['D2'] });
    expect(next([plan, one, late])).toEqual(['批 2，D3', 2, ['D3']]);
    expect(next([plan, one, rec(A, 'batch', { batch: 2, checked: ['D3'] }), late], ['D3'])).toEqual(['批 3，D5', 3, ['D5']]);
  });

  it('a decision record of a batch whose own record is, or came before, the one that writes `batches`: that batch is done with, what it checked is not left again (koine#1925 review 1)', () => {
    const none = rec(A, 'decision', { batch: 1, unchecked: 1 });
    // the batch record writes its own number too (kyto/0.2/E00/T00), or a plan change after it writes the plan whole
    expect(next([start, { ...b1, batches: start.batches }, none])).toEqual(['批 2，D3', 2, ['D3']]);
    expect(next([start, b1, { ...rec(A, 'plan-change', { batches: start.batches }), path: 'progress/history/koine/2026-12-02-plan-change.md' }, none])).toEqual(['批 2，D3', 2, ['D3']]);
    // a decision record that is all batch 1 has, and writes the plan whole itself
    expect(next([start, rec(A, 'decision', { batch: 1, checked: ['D1', 'D2'], batches: start.batches }), rec(A, 'batch', { batch: 2, checked: ['D3'] })], ['D3'])).toEqual(['批 3，D5', 3, ['D5']]);
  });

  it('a batch number that no record has is an ordinary batch: what the batches before it left goes on past it (koine#1925 review 1)', () => {
    const plan = { ...start, batches: { 1: ['D1', 'D2', 'D4'], 2: ['D3'], 3: ['D5'], 4: ['D6'] } };
    const three = rec(A, 'batch', { batch: 3, checked: ['D3', 'D5'] });
    expect(next([plan, { ...b1, checked: ['D1', 'D2'] }, three], ['D3', 'D5'])).toEqual(['批 4，D4、D6', 4, ['D4', 'D6']]);
    // after a stopped batch: D4 passes batch 2, which has no record, and batch 3; the plan's batch 3 is batch 4
    expect(next([plan, rec(A, 'stop', { batch: 1, checked: ['D1', 'D2'] }), { ...three, checked: ['D3'] }], ['D3'])).toEqual(['批 4，D4、D5', 4, ['D4', 'D5']]);
    expect(next([plan, b1, { ...three, checked: ['D3', 'D4', 'D5'] }], ['D3', 'D4', 'D5'])).toEqual(['批 4，D6', 4, ['D6']]);
    // a number mistyped: what is left waits after it, and the numbers between are not gone through one by one
    expect(batchPlan(stage('koine', '0.3', [task(A)], [plan, b1, rec(A, 'batch', { batch: 20261224, checked: ['D3'] })]), A)?.batches).toMatchObject({ 20261225: ['D4', 'D5', 'D6'] });
  });

  it('since is by the records\' merge order: a stop merged before the plan change that writes `batches` moves nothing (DD-207)', () => {
    // by the plan's order the plan change comes before the stop; by the ledger's record.merged it merged after it
    const pc = { ...rec(A, 'plan-change', { batches: { 2: ['D5'], 3: ['D3'] } }), path: 'progress/history/koine/2026-12-03-a00-t00-plan-change.md' };
    const plan = stage('koine', '0.3', [task(A, { criteria: ['D1', 'D2', 'D3', 'D5'] })], [start, b1, pc, stop2]);
    const l = new Ledger().start(A).open(A, 1).check(A, ['D1', 'D2']);
    expect(nextSteps(plan, l.facts('koine')).items[0].criteria).toBe('批 3，D5');
    expect(nextSteps(plan, l.merged(start.path).merged(b1.path).merged(stop2.path).merged(pc.path).facts('koine')).items[0].criteria).toBe('批 3，D3');
    expect(batchPlan(plan, A)).toEqual({ batches: { 2: ['D5'], 3: ['D5'], 4: ['D3'] }, moved: [2], joined: [] });
    expect(batchPlan(plan, A, l.facts('koine'))).toEqual({ batches: { 2: ['D5'], 3: ['D3'] }, moved: [], joined: [] });
    expect(batchPlan({ ...plan, records: [b1, stop2] }, A)).toBeUndefined();
  });
});

describe('the review rounds a batch may have (`review_limits`; DD-232; koine/0.4/A01/T01 D3)', () => {
  const A = K(0);
  const start = rec(A, 'start', { batches: { 1: ['D1'], 2: ['D2'], 3: ['D3'] }, reviewLimits: { 1: 3, 2: 2, 3: 4 } });
  const b1 = rec(A, 'batch', { batch: 1, checked: ['D1'] });
  const stop2 = rec(A, 'stop', { batch: 2, unchecked: 1 });
  const plan = (records: PlanRecord[]) => stage('koine', '0.3', [task(A, { criteria: ['D1', 'D2', 'D3'], budget: 'M；≤9 PR' })], records);
  /** The step of the task after `records`, its batch `batch` open and in `phase`, the review in round `round`, `checked` effective. */
  const step = (records: PlanRecord[], batch: number, phase: string, round: number, checked: string[] = []) =>
    nextSteps(plan(records), new Ledger().start(A).open(A, batch).phase(A, batch, 'review', round).phase(A, batch, phase).check(A, checked).facts('koine')).tasks.get(A)!.step;

  it('round limit + 1 of the batch in flight: write a stop record, before 在途, while the round is reviewed, fixed or checked', () => {
    for (const phase of ['review', 'fixing', 'verifying']) expect(step([start], 1, phase, 4), phase).toEqual({ kind: 'write-stop', ts07: 'rounds', batch: 1, round: 4, limit: 3 });
    expect(step([start, b1], 2, 'review', 3, ['D1'])).toEqual({ kind: 'write-stop', ts07: 'rounds', batch: 2, round: 3, limit: 2 });
  });

  it('the last round, its fixes and their check: in flight, with the limit; past the review, or with every criterion effective, no stop', () => {
    for (const phase of ['review', 'fixing', 'verifying']) expect(step([start], 1, phase, 3), phase).toMatchObject({ kind: 'in-flight', batch: 1, phase, round: 3, limit: 3 });
    for (const phase of ['awaiting-owner', 'ready', 'recording']) expect(step([start], 1, phase, 4), phase).toMatchObject({ kind: 'in-flight', phase, round: 4, limit: 3 });
    expect(step([start], 1, 'review', 4, ['D1', 'D2', 'D3'])).toMatchObject({ kind: 'in-flight', round: 4 });
  });

  it('the second pull request of a batch begins at round 1 again: the rounds of the two are not added', () => {
    const l = new Ledger().start(A).open(A, 1).phase(A, 1, 'review', 3).phase(A, 1, 'fixing').phase(A, 1, 'review', 1);
    expect(nextSteps(plan([start]), l.facts('koine')).tasks.get(A)!.step).toMatchObject({ kind: 'in-flight', round: 1, limit: 3 });
    expect(nextSteps(plan([start]), l.phase(A, 1, 'review', 2).facts('koine')).tasks.get(A)!.step).toMatchObject({ kind: 'in-flight', round: 2, limit: 3 });
  });

  it('no record gives the batch a limit: nothing is judged', () => {
    for (const s of [step([{ ...start, reviewLimits: undefined }], 1, 'review', 9), step([{ ...start, reviewLimits: { 2: 2 } }], 1, 'review', 9)]) {
      expect(s).toMatchObject({ kind: 'in-flight', round: 9 });
      expect(s).not.toHaveProperty('limit');
    }
  });

  it('the latest merged record that writes `review_limits` gives them, whole', () => {
    const later = { ...b1, reviewLimits: { 2: 3 } };
    expect(step([start, later], 2, 'review', 3, ['D1'])).toMatchObject({ kind: 'in-flight', limit: 3 });
    expect([2, 3].map(n => reviewLimit(plan([start, later]), A, n))).toEqual([3, undefined]);
    // by the order the records merged, as `batches` (DD-207)
    const facts = new Ledger().merged(later.path).merged(start.path).facts('koine');
    expect([2, 3].map(n => reviewLimit(plan([start, later]), A, n, facts))).toEqual([2, 4]);
  });

  it('they move on with the batches by the stops merged after that record: the next batch takes the stopped one\'s', () => {
    expect(step([start, b1, stop2], 3, 'review', 3, ['D1'])).toEqual({ kind: 'write-stop', ts07: 'rounds', batch: 3, round: 3, limit: 2 });
    const of = (...records: PlanRecord[]) => [3, 4].map(n => reviewLimit(plan([start, ...records]), A, n));
    expect(of(b1, stop2)).toEqual([2, 4]);
    // where the stop moves no batch, or the record that writes them merged with or after it, or no batch stopped: as written
    expect(of(b1, { ...stop2, unchecked: undefined, checked: ['D2'] })).toEqual([4, undefined]);
    expect(of(b1, { ...stop2, reviewLimits: { 3: 1, 4: 2 } })).toEqual([1, 2]);
    expect(of(b1, rec(A, 'batch', { batch: 2, unchecked: 1 }))).toEqual([4, undefined]);
    // a stopped batch without a limit leaves the next one without
    expect([3, 4].map(n => reviewLimit(plan([{ ...start, reviewLimits: { 3: 4 } }, b1, stop2]), A, n))).toEqual([undefined, 4]);
  });

  it('a record after the stop, or the stop record itself, that writes `batches` and not `review_limits` leaves them moved on (koine#1925 review 1)', () => {
    const more = { ...start, batches: { ...start.batches, 4: ['D4'] }, reviewLimits: { 1: 3, 2: 2, 3: 4, 4: 5 } };
    const of = (...records: PlanRecord[]) => [3, 4, 5].map(n => reviewLimit(plan([more, b1, ...records]), A, n));
    const moved = { 3: ['D2'], 4: ['D3'], 5: ['D4'] };
    expect(of(stop2)).toEqual([2, 4, 5]);
    expect(of(stop2, rec(A, 'plan-change', { batches: moved }))).toEqual([2, 4, 5]);
    expect(of({ ...stop2, batches: moved })).toEqual([2, 4, 5]);
    // each stop moves them once, those before and after that record alike
    const b3 = rec(A, 'batch', { batch: 3, checked: ['D2'], batches: { 4: ['D3'], 5: ['D4'] } }), stop4 = rec(A, 'stop', { batch: 4, unchecked: 1 });
    expect(of(stop2, b3)).toEqual([2, 4, 5]);
    expect([4, 5, 6].map(n => reviewLimit(plan([more, b1, stop2, b3, stop4]), A, n))).toEqual([4, 4, 5]);
    // batch 2 went on under its number after that record, or was stopped again: no move by its first stop
    const kept = rec(A, 'plan-change', { batches: { 2: ['D2'], 3: ['D3'], 4: ['D4'] } }), b2 = rec(A, 'batch', { batch: 2, checked: ['D2'] });
    expect(of(stop2, kept, b2)).toEqual([4, 5, undefined]);
    expect(of({ ...stop2, batches: kept.batches }, b2)).toEqual([4, 5, undefined]);
    expect(of(stop2, kept, stop2)).toEqual([2, 4, 5]);
    // stopped twice, the plan moved on between: once, whichever record wrote it; with nothing left by the second, not at all
    expect(of(stop2, rec(A, 'plan-change', { batches: moved }), stop2)).toEqual([2, 4, 5]);
    expect(of({ ...stop2, batches: moved }, stop2)).toEqual([2, 4, 5]);
    expect(of(stop2, kept, rec(A, 'stop', { batch: 2, checked: ['D2'] }))).toEqual([4, 5, undefined]);
    // limits written after the stop have the numbers it led to, and a second stop record of the batch does not move them again
    const cut = { 3: 1, 4: 4, 5: 2 };
    expect(of({ ...stop2, reviewLimits: cut }, stop2)).toEqual([1, 4, 2]);
    expect(of(stop2, rec(A, 'plan-change', { reviewLimits: cut }), stop2)).toEqual([1, 4, 2]);
    // batch 3 in round 3: over the stopped batch's limit, within the one the start record gave batch 3
    expect(step([start, b1, { ...stop2, batches: { 3: ['D2'], 4: ['D3'] } }], 3, 'review', 3, ['D1'])).toMatchObject({ kind: 'write-stop', round: 3, limit: 2 });
  });

  it('a plan change raises the limit of the batch in review: in flight again, then judged by the new one (koine#1925 review 1)', () => {
    const raise = rec(A, 'plan-change', { reviewLimits: { 1: 4, 2: 2, 3: 4 } });
    expect(step([start], 1, 'review', 4)).toMatchObject({ kind: 'write-stop', limit: 3 });
    expect(step([start, raise], 1, 'review', 4)).toMatchObject({ kind: 'in-flight', batch: 1, round: 4, limit: 4 });
    expect(step([start, raise], 1, 'review', 5)).toMatchObject({ kind: 'write-stop', batch: 1, round: 5, limit: 4 });
  });
});

describe('the plan view of the guards and the reconciler (no 73–75)', () => {
  it('answers each question from the plan and the ledger; undefined only for a stage the plan does not hold', () => {
    const A = K(0), B = K(1), C = K(2);
    const plan = stage('koine', '0.3', [task(A), task(B, { deps: [A] }), task(C, { cancelled: true, criteria: [] })], [rec(A, 'start'), rec(A, 'batch', { batch: 1 })]);
    const l = new Ledger().slots('koine', 1).start(A).open(A, 1);
    const v = planView([plan], p => l.facts(p), new Map([['koine', '0.3']]));
    expect([v.inActiveSlot(A), v.inActiveSlot(B), v.inActiveSlot('koine/0.3/X99/T00')]).toEqual([true, false, false]);
    expect([v.dependenciesComplete(A), v.dependenciesComplete(B)]).toEqual([true, false]);
    expect([v.previousRecordMerged(A), v.previousRecordMerged(B)]).toEqual([true, false]);
    expect([v.criteria(A), v.criteria(C), v.cancelled(C), v.cancelled(A), v.cancelled('koine/0.3/X99/T00')]).toEqual([['D1', 'D2'], [], true, false, undefined]);
    expect([v.stageClosed('koine'), v.stageClosed('krepi')]).toEqual([false, undefined]);
    expect(v.inActiveSlot('krepi/0.1/F00/T00')).toBeUndefined();
    expect(planView([{ ...plan, closed: true }], p => l.facts(p), new Map([['koine', '0.3']])).stageClosed('koine')).toBe(true);
  });

  it('a task whose batches ran before the import (records, no batch event) opens the batch after its last record: the function, the plan view and the guard agree (批号连续; the D5 trial, batch 6)', () => {
    const A = K(0);
    // Five batches merged before the import: the ledger holds the start (replayed from the start record) and no batch.open.
    const records = [rec(A, 'start', { batches: { 5: [], 6: ['D2'] } }), ...[1, 2, 3, 4, 5].map(b => rec(A, 'batch', { batch: b }))];
    const plan = stage('koine', '0.3', [task(A)], records);
    const l = new Ledger().slots('koine', 1).start(A).check(A, ['D1']);
    const r = nextSteps(plan, l.facts('koine'));
    expect(r.tasks.get(A)!.step).toMatchObject({ kind: 'open-batch', batch: 6, criteria: ['D2'] });
    expect(r.items[0].criteria).toBe('批 6，D2');
    const v = planView([plan], p => l.facts(p), new Map([['koine', '0.3']]));
    expect([v.previousRecordMerged(A), v.lastRecordedBatch(A), v.lastRecordedBatch('krepi/0.1/F00/T00')]).toEqual([true, 5, undefined]);
    const judge = (events: LedgerEvent[], batch: number, mode: string) => guard({
      spec, state: replay(spec, events), plan: v, effectivity: () => (mode === 'shadow' ? '影子' : '台账'), writer: 'koine',
    }, { type: 'batch.open', project: 'koine', subject: A, mode, source: 'session', actor: ACTOR, payload: { batch, criteria: ['D2'] } })?.reason ?? null;
    // After the cutover (main group) and in a shadow trial (the reconciler's start in the shadow group) alike.
    const shadow = l.events.map(e => (e.type === 'slots.set' ? e : { ...e, mode: 'shadow' }));
    for (const [events, mode] of [[l.events, 'ledger'], [shadow, 'shadow']] as const) {
      expect(judge(events, 6, mode)).toBeNull();
      expect(judge(events, 1, mode)).toBe(`${A}'s next batch is 6, not 1`);
    }
    // A batch the ledger opened after the import counts as before: once batch 6 is open, 7 follows its record.
    const opened = new Ledger().slots('koine', 1).start(A).open(A, 6);
    expect(nextSteps(stage('koine', '0.3', [task(A)], [...records, rec(A, 'batch', { batch: 6 })]), opened.facts('koine')).tasks.get(A)!.step).toMatchObject({ kind: 'open-batch', batch: 7 });
    expect(nextSteps(plan, opened.facts('koine')).tasks.get(A)!.step).toMatchObject({ kind: 'in-flight', batch: 6 });
  });
});

describe('N of a stage after the next stage is instantiated (DD-233, the plan change of 2026-12-07)', () => {
  const plans = [stage('koine', '0.3', [task(K(0))]), stage('koine', '0.4', [task('koine/0.4/A00/T00')])];
  const current = new Map([['koine', '0.4']]);
  it('a `slots.set` holds for the stage it names; the next stage starts from its initial value (TS-17)', () => {
    const l = new Ledger().slots('koine', 6, '0.3');
    const v = planView(plans, (p, s) => l.facts(p, s), current);
    expect(v.slots('koine', '0.3')!.slots).toBe(6);
    expect(v.slots('koine', '0.4')!.slots).toBe(initialSlots('koine', '0.4'));
    // A later `slots.set` of 0.4 holds for 0.4 only; 0.3 keeps its own (review 1, M-2).
    l.slots('koine', 2, '0.4');
    const w = planView(plans, (p, s) => l.facts(p, s), current);
    expect([w.slots('koine', '0.3')!.slots, w.slots('koine', '0.4')!.slots]).toEqual([6, 2]);
  });
  it('the owner presets the next stage\'s N while the current stage runs: the current stage keeps its own (review 1, M-2)', () => {
    const l = new Ledger().slots('koine', 6, '0.3').slots('koine', 2, '0.4');
    const v = planView(plans, (p, s) => l.facts(p, s), new Map([['koine', '0.3']]));
    expect([v.slots('koine', '0.3')!.slots, v.slots('koine', '0.4')!.slots]).toEqual([6, 2]);
    expect(activeSlots(plans[0], l.facts('koine', '0.3')).slots).toBe(6);
  });
  it('an imported value holds for the stage of the page it was read from', () => {
    const l = new Ledger().importedSlots('koine', 5, 'progress/projects/koine-0.3.md');
    const v = planView(plans, (p, s) => l.facts(p, s), current);
    expect([v.slots('koine', '0.3')!.slots, v.slots('koine', '0.4')!.slots]).toEqual([5, 3]);
    expect(replay(spec, l.events).groups.main.slots.koine['0.3']).toMatchObject({ slots: 5 });
    // A value whose stage cannot be told (not read from a status page) changes nothing.
    expect(new Ledger().importedSlots('koine', 5, 'progress/projects/README.md').facts('koine', '0.3').slots).toBeUndefined();
  });
});
