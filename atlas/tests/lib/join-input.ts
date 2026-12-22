// Records as committed (front matter and text), read by parseRecord and joined with the tasks they name: the entities
// and edges the join makes of them, without a repository. The plan rows are invented; a record is given the PR and time
// that added it, as attachRecordGit reads them from git.

import type { Adr, Criterion, Entity, Finding, PullRequest, SourceRef, Task } from '../../shared/model.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import type { ParsedRecord } from '../../extractor/lib/records.ts';
import { join, type JoinInput } from '../../extractor/join.ts';
import { attachRecordGit, parseRecord } from '../../extractor/sources/records.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const ctx = parseCtx(SHA);
const at = (path: string, line = 1): SourceRef => ({ repo: 'casxi-build', path, sha: SHA, line });

/** A task row: its id, its budget as the plan reader reads the cell, its criteria (D1 and D2 when not given). */
export interface TaskRow { id: string; budget?: Task['budget']; criteria?: string[] }
/** A record file, and the koine PR (its number) that added it, with the time. */
export interface RecordFile { path: string; text: string; pr?: number; t?: string }
export interface JoinCase {
  tasks: TaskRow[];
  records: RecordFile[];
  /** PRs besides those that added a record: ids, each merged before them. */
  prs?: string[];
  /** The files a PR changes, by its id. */
  files?: Record<string, string[]>;
  adrs?: Partial<Adr>[];
  findings?: string[];
}

export function joinInput(c: JoinCase): JoinInput {
  const plans: Entity[] = [];
  for (const t of c.tasks) {
    const [project, stage, milestone] = t.id.split('/');
    const mid = `${project}/${stage}/${milestone}`, version = `${project}@${stage}`;
    if (!plans.some(e => e.id === project)) plans.push({ id: project, kind: 'project', title: project, project, displayName: project, role: '', state: 'active', versions: [version] } as unknown as Entity);
    if (!plans.some(e => e.id === version)) plans.push({ id: version, kind: 'version', title: version, project, version: stage, order: 0, phase: 'active', instantiated: true, checkpoints: [], milestones: [mid], scopeItems: [], stages: [], src: at('plans/x.md') } as unknown as Entity);
    let m = plans.find(e => e.id === mid) as (Entity & { tasks: string[] }) | undefined;
    if (!m) plans.push(m = { id: mid, kind: 'milestone', title: mid, project, version, stream: milestone[0], number: milestone.slice(1), outcome: '', closeCondition: '', tasks: [], work: 'PLANNED', result: 'NOT RUN', statusHistory: [], src: at('plans/x.md') } as unknown as Entity & { tasks: string[] });
    m.tasks.push(t.id);
    const keys = t.criteria ?? ['D1', 'D2'];
    plans.push({
      id: t.id, kind: 'task', title: t.id, project, version, milestone: mid, stream: milestone[0], deliverable: '', deps: [], depsRaw: '—',
      criteria: keys.map(k => `${t.id}#${k}`), excludes: '—', budget: t.budget ?? { raw: 'M' }, queue: plans.length, work: 'PLANNED', result: 'NOT RUN',
      statusHistory: [], records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [], src: at('plans/x.md'),
    } as unknown as Task);
    for (const k of keys) plans.push({ id: `${t.id}#${k}`, kind: 'criterion', title: k, project, task: t.id, key: k, text: k, progress: [], src: at('plans/x.md') } as unknown as Criterion);
  }
  const records = c.records.map(r => parseRecord(r.path, r.text, ctx).record!);
  attachRecordGit(records, c.records.flatMap((r, i) => (r.pr === undefined ? [] : [{
    sha: String(i).padStart(40, 'c'), parents: [], t: r.t ?? `2026-12-${String(8 + i).padStart(2, '0')}T12:00:00-08:00`, ct: 1 + i, author: '', authorEmail: '', subject: '', body: '',
    pr: { number: r.pr }, changes: [{ status: 'A' as const, path: r.path, blob: '', oldBlob: '', mode: '100644', oldMode: '000000' }],
  }])));
  const adding = c.records.flatMap(r => (r.pr === undefined ? [] : [`casxi-build#${r.pr}`]));
  const merged = [...new Set([...(c.prs ?? []), ...adding])].map((id): PullRequest => {
    const [repo, n] = id.split('#');
    return { id, kind: 'pr', title: id, repo, number: Number(n), tasks: [], records: [], url: '', mergedAt: `2026-12-${adding.includes(id) ? '08' : '07'}T12:00:00-08:00`, ...(c.files?.[id] ? { files: c.files[id] } : {}) };
  });
  const isBuild = (p: PullRequest) => p.repo === 'casxi-build';
  return {
    generatedAt: '2026-12-22T10:00:00-08:00',
    repos: [{ key: 'casxi-build', owner: 'casxi-lab', name: 'koine', head: SHA, ref: 'origin/main', url: 'https://github.com/casxi-lab/koine' }],
    plans: { entities: plans, edges: [], diagnostics: [] },
    status: {
      entities: (c.findings ?? []).map(id => ({
        id, kind: 'finding', title: id, project: 'koine', number: id, text: id, owner: '', state: 'open', stateSource: 'none', ownerTasks: [], present: true, src: at('progress/x.md'),
      }) as unknown as Finding),
      edges: [], diagnostics: [], status: {}, archived: {}, next: {}, nextItems: [], active: [], checkpoints: {}, pages: [], projects: [], stages: [],
    },
    adrs: {
      entities: (c.adrs ?? []).map(a => ({
        kind: 'adr', title: a.id ?? '', number: Number((a.id ?? '').slice(4)), statusText: '已采纳', status: 'accepted', projects: ['koine'], header: [], relations: [], inbound: [],
        decisions: [], delivers: [], concludes: [], basis: [], amendedBy: [], fromFrontMatter: true, path: `docs/decisions/${(a.id ?? '').slice(4)}-x.md`, src: at('docs/decisions/x.md'), ...a,
      }) as unknown as Adr),
      edges: [], diagnostics: [], adrs: [],
    },
    records: { entities: records as ParsedRecord[], edges: [], diagnostics: [] },
    docs: { part: { entities: [], edges: [], diagnostics: [] }, shards: {}, backlinks: {}, searchDocs: [] },
    components: { part: { entities: merged.filter(p => !isBuild(p)), edges: [], diagnostics: [] }, events: [], repos: [] },
    timeline: {
      timeline: { commits: [], events: [], burnup: {} }, part: { entities: merged.filter(isBuild), edges: [], diagnostics: [] },
      statusHistory: {}, pathTimes: {}, registerTimes: {},
    },
    diagnostics: [],
  } as unknown as JoinInput;
}

/** The core of the bundle the join makes of the case. */
export const joined = (c: JoinCase) => join(joinInput(c)).core;
/** Its entities by id. */
export const entitiesOf = (c: JoinCase): Map<string, Entity> => new Map(joined(c).entities.map(e => [e.id, e]));
