// The `board` command of `npm run query` (koine/0.3/A02/T01 D4; query/main.ts): for each project with a current version, the
// four classes of facts the work rests on, each value with where it comes from (Core.origins, shared/origins.ts): the
// current version, the active slots and what they are read from, the findings and the owner decisions.
//
// - What is listed is decided by where a row is, not by where a value comes from: of a switched project the findings and
//   decisions the export has a row of (T61, T57), of another the ones its current status page lists. The rest of the
//   project's are counted (`outside`), so that a count of old readings is never taken for one of everything.
// - The projects that are not switched are counted apart: `switched.old` and `switched.oldCallsOutsideD3` are what the
//   stage gate reads (plans/koine-0.3.md), `notSwitched` is what is left.
// - A bundle without the marks says nothing (NoOriginsError), which is not "nothing is read by wording".
//
// Pure: the bundle's core.json in, the answer or its text out, the same bytes for the same bundle.

import type { Core, EntityId, EntityKind, Finding, Origin, Origins, OwnerDecision, Project, Task, Version } from '../shared/model.ts';
import { D3_REASONS, originReader } from '../shared/origins.ts';
import type { BoardAnswer, BoardClass, BoardProject, Sourced } from '../shared/query.ts';
import { initialSlots } from '../shared/ledger/next.ts';

/** The bundle has no origin marks, or none of a field asked for. */
export class NoOriginsError extends Error {}
/** A project key that names no project with a current version. */
export class UnknownProjectError extends Error {}

const ORIGINS: readonly Origin[] = ['ledger', 'column', 'field', 'derived', 'old'];
const short = (sha: string) => sha.slice(0, 8);
const sum = <T>(xs: readonly T[], n: (x: T) => number) => xs.reduce((s, x) => s + n(x), 0);

/** Every value of a project's part of the answer. */
const valuesOf = (p: BoardProject): Sourced<unknown>[] => [
  ...(p.version ? [p.version] : []),
  ...(p.slots ? [p.slots.count, ...p.slots.tasks.flatMap(t => [t.work, t.slot, t.wait])] : []),
  ...(p.findings ?? []).flatMap(f => [f.state, f.tasks]),
  ...(p.decisions ?? []).flatMap(d => [d.state, d.tasks, d.answeredBy, d.recordedIn]),
];

/** The board of `core`: of the projects `keys` names (all of them without one), with the classes `classes` names (all four). */
export function board(core: Core, keys: readonly string[], classes: readonly BoardClass[]): BoardAnswer {
  const { origins, ledger } = core;
  if (!origins) throw new NoOriginsError('the bundle has no origins (extracted before koine/0.3/A02/T01 batch 3)');
  const { of } = originReader(origins);
  const sourced = <T>(kind: EntityKind, id: EntityId, field: string, value: T | null | undefined, seq?: number): Sourced<T> => {
    const source = of(kind, id, field);
    if (source === undefined) throw new NoOriginsError(`the bundle marks no origin of ${kind}.${field} (extracted by another atlas/)`);
    return { value: value ?? null, source, ...(source === 'ledger' && seq !== undefined ? { seq } : {}) };
  };
  const all = <T extends { kind: EntityKind }>(kind: T['kind']) => core.entities.filter(e => e.kind === kind) as unknown as T[];
  const switched = new Set((ledger?.switched ?? []).map(s => s.project as string));
  const current = all<Project>('project').filter(p => p.currentVersion !== undefined);
  for (const k of keys) {
    if (!current.some(p => p.id === k)) throw new UnknownProjectError(`unknown project, or one without a current version: ${k} (known: ${current.map(p => p.id).join(', ')})`);
  }
  const want = (c: BoardClass) => classes.length === 0 || classes.includes(c);

  const project = (p: Project): BoardProject => {
    const version = p.currentVersion!;
    const stage = version.slice(version.indexOf('@') + 1);
    const v = core.entities.find(e => e.kind === 'version' && e.id === version) as Version | undefined;
    const inLedger = switched.has(p.id);
    // Whether the finding or decision is in the range: a row of the export, or of the current status page.
    const page = v?.statusPage ?? `progress/projects/${p.id}-${stage}.md`;
    const listed = (e: Finding | OwnerDecision) => (inLedger ? e.ledger?.seq !== undefined : e.present && e.src?.path === page);
    const findings = all<Finding>('finding').filter(f => f.project === p.id);
    const decisions = all<OwnerDecision>('owner-decision').filter(d => d.project === p.id);
    const slots = v?.activeSlots;
    const out: BoardProject = {
      project: p.id as BoardProject['project'], switched: inLedger, stage,
      ...(want('versions') ? { version: sourced('project', p.id, 'currentVersion', version) } : {}),
      ...(want('slots') ? {
        slots: {
          count: slots ? sourced('version', version, 'activeSlots', slots.count, slots.seq) : { value: initialSlots(p.id, stage), source: 'derived' as const },
          tasks: all<Task>('task').filter(t => t.version === version && t.work !== 'CANCELLED').map(t => ({
            id: t.id, work: sourced('task', t.id, 'work', t.work, t.ledger?.seq), slot: sourced('task', t.id, 'active', t.active, t.ledger?.seq),
            wait: sourced('task', t.id, 'wait', t.ledger?.wait, t.ledger?.seq),
          })),
        },
      } : {}),
      ...(want('findings') ? {
        findings: findings.filter(listed).map(f => ({
          id: f.id, state: sourced<string>('finding', f.id, 'state', f.state, f.ledger?.seq), tasks: sourced('finding', f.id, 'ownerTasks', f.ownerTasks, f.ledger?.seq),
        })),
      } : {}),
      ...(want('decisions') ? {
        decisions: decisions.filter(listed).map(d => ({
          id: d.id, state: sourced<string>('owner-decision', d.id, 'state', d.state, d.ledger?.seq), tasks: sourced('owner-decision', d.id, 'tasks', d.tasks, d.ledger?.seq),
          answeredBy: sourced('owner-decision', d.id, 'answeredBy', d.ledger?.answeredBy, d.ledger?.seq),
          recordedIn: sourced('owner-decision', d.id, 'decidedBy', d.decidedBy?.length ? d.decidedBy : null, d.ledger?.seq),
        })),
      } : {}),
      outside: { findings: findings.filter(f => !listed(f)).length, decisions: decisions.filter(d => !listed(d)).length },
      sources: { ledger: 0, column: 0, field: 0, derived: 0, old: 0 },
    };
    for (const x of valuesOf(out)) out.sources[x.source]++;
    return out;
  };
  const chosen = keys.length === 0 ? current : current.filter(p => keys.includes(p.id));
  const projects = [...chosen.filter(p => switched.has(p.id)), ...chosen.filter(p => !switched.has(p.id))].map(project);
  const calls = (pred: (c: Origins['old'][number]) => boolean) => sum(origins.old.filter(pred), c => c.calls);
  const koine = core.repos.find(r => r.key === 'casxi-build');
  return {
    command: 'board', classes: [...classes],
    bundle: { koine: koine?.head ?? '', ...(ledger ? { ledger: ledger.sha, seq: ledger.seq } : {}) },
    projects,
    switched: {
      old: sum(projects.filter(p => p.switched), p => p.sources.old), oldCallsRolledBack: calls(c => c.reason === 'rolled-back'),
      oldCallsOutsideD3: calls(c => c.reason !== 'not-switched' && c.reason !== 'rolled-back' && !D3_REASONS.includes(c.reason)),
    },
    notSwitched: projects.filter(p => !p.switched).map(p => ({ project: p.project, old: p.sources.old, oldCalls: calls(c => c.reason === 'not-switched' && c.project === p.project) })),
    oldCalls: origins.old,
  };
}

// ---- text

const mark = (x: Sourced<unknown>) => `[${x.source}${x.seq !== undefined ? ` #${x.seq}` : ''}]`;
/** The origins of a class: one name when all its values have it, else each with its count. */
const marks = (xs: readonly Sourced<unknown>[]) => {
  const n = ORIGINS.map(o => [o, xs.filter(x => x.source === o).length] as const).filter(([, c]) => c > 0);
  return `[${n.length === 1 ? n[0][0] : n.length === 0 ? 'none' : n.map(([o, c]) => `${o} ${c}`).join(', ')}]`;
};
const counted = (xs: readonly string[]) => [...new Set(xs)].sort((a, b) => (a < b ? -1 : 1)).map(x => `${xs.filter(y => y === x).length} ${x}`).join(', ');

/** The text of a board: each project's classes, with the tasks in a slot or waiting, the open findings and the open decisions. */
export function boardText(a: BoardAnswer): string {
  const out = [`board: koine ${short(a.bundle.koine)}${a.bundle.ledger !== undefined ? `, ledger ${short(a.bundle.ledger)} seq ${a.bundle.seq}` : ', no ledger read'}`];
  const row = (label: string, text: string, items: readonly string[] = []) => out.push(`  ${label.padEnd(9)}  ${text}`, ...items.map(x => `             ${x}`));
  const say = (p: BoardProject) => {
    out.push(`${p.project} ${p.stage}${p.switched ? ' (switched)' : ''}`);
    if (p.version) row('version', `${p.version.value} ${mark(p.version)}`);
    if (p.slots) {
      const { count, tasks } = p.slots;
      const shown = tasks.filter(t => t.slot.value === true || t.wait.value !== null);
      row('slots', `${count.value} ${mark(count)}; ${tasks.length} tasks, ${tasks.filter(t => t.slot.value === true).length} in a slot, ${tasks.filter(t => t.wait.value !== null).length} waiting ${marks(tasks.flatMap(t => [t.work, t.slot, t.wait]))}`,
        shown.map(t => `${t.id} ${t.work.value} ${mark(t.work)}${t.slot.value === true ? `, in a slot ${mark(t.slot)}` : ''}${t.wait.value ? `, waits: ${t.wait.value.reason}${t.wait.value.on ? ` on ${t.wait.value.on}` : ''}${t.wait.value.until ? ` until ${t.wait.value.until}` : ''} ${mark(t.wait)}` : ''}`));
    }
    if (p.findings) {
      const open = p.findings.filter(f => f.state.value === 'open');
      row('findings', `${p.findings.length}: ${counted(p.findings.map(f => f.state.value ?? 'unknown')) || 'none'}; ${open.filter(f => !f.tasks.value?.length).length} open without a task ${marks(p.findings.flatMap(f => [f.state, f.tasks]))}`,
        open.map(f => `${f.id} open ${mark(f.state)} → ${f.tasks.value?.length ? f.tasks.value.join(', ') : 'no task'} ${mark(f.tasks)}`));
    }
    if (p.decisions) {
      const ds = p.decisions;
      row('decisions', `${ds.length}: ${counted(ds.map(d => d.state.value ?? 'unknown')) || 'none'}; ${ds.filter(d => d.tasks.value?.length).length} name tasks, ${ds.filter(d => d.answeredBy.value !== null).length} with who answered, ${ds.filter(d => d.recordedIn.value !== null).length} recorded ${marks(ds.flatMap(d => [d.state, d.tasks, d.answeredBy, d.recordedIn]))}`,
        ds.filter(d => d.state.value === 'open').map(d => `${d.id} open ${mark(d.state)} → ${d.tasks.value?.length ? d.tasks.value.join(', ') : 'no task'} ${mark(d.tasks)}`));
    }
    row('outside', `${p.outside.findings} findings, ${p.outside.decisions} decisions ${p.switched ? 'without a row in the export' : 'not on the current status page'}`);
    row('sources', ORIGINS.map(o => `${o} ${p.sources[o]}`).join(', '));
  };
  for (const p of a.projects.filter(x => x.switched)) {
    out.push('');
    say(p);
  }
  out.push('', `switched: old values ${a.switched.old}; old calls outside D3 ${a.switched.oldCallsOutsideD3}, for a project rolled back ${a.switched.oldCallsRolledBack}`);
  const apart = a.projects.filter(x => !x.switched);
  if (apart.length > 0) out.push('', 'not switched, counted apart');
  for (const p of apart) {
    say(p);
    row('old calls', `${a.notSwitched.find(n => n.project === p.project)?.oldCalls ?? 0}`);
  }
  return `${out.join('\n')}\n`;
}
