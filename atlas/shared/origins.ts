// The marks of where a value comes from (Core.origins, shared/model.ts Origins; koine/0.3/A02/T01 D4): the fields that
// are marked, and how one is read. The extractor writes them (extractor/lib/origins.ts), the query command reads them.

import type {
  Adr, Capability, Checkpoint, Commit, Component, Core, Criterion, Decision, Doc, Edge, EdgeKind, Entity, EntityId, EntityKind, Finding, HistoryRecord, Milestone,
  Origin, Origins, OwnerDecision, Project, PullRequest, Sample, ScopeItem, Section, Stage, Tag, Task, Version,
} from './model.ts';

/** The name `except` gives an edge: `<kind> <from> → <to>`, its one field `edge`. */
export const edgeKey = (e: Pick<Edge, 'kind' | 'from' | 'to'>): string => `${e.kind} ${e.from} → ${e.to}`;
export const EDGE_FIELD = 'edge';

/**
 * The reasons D3 of koine/0.3/A02/T01 lets the old reading be called for, once every project is switched (the frozen files
 * without front matter, the archive's bare references, what lies before the switch); `not-switched` is counted apart, by
 * project (extractor/old-reading/permit.ts).
 */
export const D3_REASONS: readonly string[] = ['no-front-matter', 'archived-reference', 'before-switch', 'pr-before-switch'];

interface Kinds {
  project: Project; version: Version; checkpoint: Checkpoint; milestone: Milestone; task: Task; criterion: Criterion; stage: Stage;
  capability: Capability; interface: Capability; 'scope-item': ScopeItem; adr: Adr; decision: Decision; finding: Finding;
  'owner-decision': OwnerDecision; sample: Sample; record: HistoryRecord; doc: Doc; pr: PullRequest; commit: Commit; tag: Tag;
  component: Component; section: Section;
}
/** The fields every entity has, and `ledger`, which is a source itself: no origin. */
type Own = 'id' | 'kind' | 'title' | 'src' | 'ledger';
/** The parts of `ledger` that are values of their own (markedValue). */
interface Parts { task: 'wait'; 'owner-decision': 'answeredBy' }
/**
 * What a field is: a value with one origin, whatever is read; one whose origin depends on what was read (`*`: the origin most
 * have, each value marked by the code that assigns it); `text`, a text shown as written; `own`, the entity's name or how it was
 * read. A field of shared/model.ts without an entry does not type-check, nor an entry without a field.
 */
type Field = Origin | `${Origin}*` | 'text' | 'own';
type Table = { [K in EntityKind]: Record<Exclude<keyof Kinds[K], Own> | (K extends keyof Parts ? Parts[K] : never), Field> };

/** The fields of a file (DocFields). */
const FILE = {
  path: 'derived', docKind: 'derived', category: 'derived', lifecycle: 'derived', headings: 'derived', bytes: 'derived', lastChanged: 'derived',
  created: 'derived', contentShard: 'derived', frontMatter: 'field', successor: 'field',
} as const;

export const FIELDS = {
  project: {
    project: 'own', summary: 'text', displayName: 'column', role: 'column*', state: 'column*', readmeState: 'column', repo: 'column', currentVersion: 'column*',
    versions: 'column', frozenAt: 'column', successor: 'column', stateDay: 'column', repos: 'column',
  },
  version: {
    project: 'own', version: 'own', summary: 'text', theme: 'text', contents: 'text', gate: 'text', queueChanges: 'text', order: 'column', instantiated: 'column',
    plan: 'column', statusPage: 'column', checkpoints: 'column', milestones: 'column', scopeItems: 'column', scopeCodes: 'column', stages: 'column',
    relationsCell: 'column', planCell: 'column', floating: 'column', phase: 'derived', counts: 'derived', cancelled: 'derived', tag: 'derived',
    phaseHistory: 'derived', assigneeColumn: 'derived', activeSlots: 'ledger*',
  },
  checkpoint: {
    project: 'own', version: 'own', summary: 'text', content: 'text', tag: 'column', order: 'column', tasks: 'column', queueRange: 'column',
    receipt: 'column', receiptRecords: 'column', tagged: 'derived', counts: 'derived', retracted: 'field',
  },
  milestone: {
    project: 'own', version: 'own', summary: 'text', intro: 'text', outcome: 'text', closeCondition: 'text', exitCondition: 'text', closesRequirements: 'text',
    stream: 'column', number: 'column', tasks: 'column', work: 'ledger*', result: 'ledger*', note: 'ledger*', counts: 'derived', statusHistory: 'derived', records: 'derived*',
  },
  task: {
    project: 'own', version: 'own', summary: 'text', deliverable: 'text', depsRaw: 'text', depsNote: 'text', excludes: 'text', criteriaLead: 'text',
    milestone: 'column', stream: 'column', deps: 'column', criteria: 'column', budget: 'column', queue: 'column', queueLabel: 'column', queueLine: 'column',
    queueReserved: 'column', checkpoint: 'column', cancelled: 'column', reserved: 'derived', activeComputed: 'derived*', statusHistory: 'derived',
    work: 'ledger*', result: 'ledger*', note: 'ledger*', active: 'ledger*', wait: 'ledger*', activeLabel: 'old*', next: 'old*', findingEvents: 'old*',
    started: 'derived*', closed: 'derived*', records: 'derived*', batches: 'derived*', prs: 'derived*', adrs: 'derived*', adrLinks: 'derived*',
    budgetUse: 'derived*', findings: 'derived*', artifacts: 'derived*', components: 'derived*',
  },
  criterion: { project: 'own', summary: 'text', text: 'text', task: 'column', key: 'column', denominator: 'derived*', checked: 'derived*', progress: 'derived*' },
  stage: {
    project: 'own', summary: 'text', key: 'column', goal: 'column', start: 'column', acceptance: 'column', work: 'column', result: 'column', evidence: 'column',
    resultText: 'column', legacyKey: 'column', versions: 'derived', statusHistory: 'derived',
  },
  capability: { project: 'own', summary: 'text', text: 'text', key: 'column', group: 'column', acceptance: 'column' },
  interface: { project: 'own', summary: 'text', text: 'text', key: 'column', group: 'column', acceptance: 'column' },
  'scope-item': {
    project: 'own', summary: 'text', text: 'text', name: 'column', version: 'column', versions: 'column', prerequisites: 'column', code: 'column', landing: 'column',
    status: 'column', covers: 'column', domain: 'column', instantiatedAs: 'column', level: 'column', items: 'column', attachedText: 'column', assurance: 'column',
    research: 'column', codes: 'column', codeParts: 'column', cells: 'column',
  },
  adr: {
    ...FILE, project: 'own', summary: 'text', statusText: 'text', header: 'text', laterChanges: 'text', dateText: 'text', fromFrontMatter: 'own',
    day: 'field', status: 'field*', projects: 'field*', relations: 'field*', delivers: 'field*', basis: 'field*', concludes: 'field*', concludesLinks: 'field*',
    decisions: 'column', baselines: 'column', authorities: 'column', basisDocs: 'column', basisAdrs: 'column', processRecords: 'column', ownerDecisions: 'column',
    redirectTo: 'column', number: 'derived', inbound: 'derived', pr: 'derived', amendedBy: 'derived', scheme: 'derived', decisionCount: 'derived', projectsFrom: 'derived',
  },
  decision: {
    project: 'own', summary: 'text', text: 'text', note: 'text', adr: 'column', key: 'column', group: 'column', tag: 'column', number: 'column', parent: 'column',
    aliases: 'column', steps: 'column', anchor: 'derived', scheme: 'derived', truncated: 'derived',
  },
  finding: {
    project: 'own', number: 'own', summary: 'text', stateSource: 'own', present: 'own', day: 'ledger*', text: 'ledger*', owner: 'ledger*', state: 'ledger*',
    ownerTasks: 'ledger*', assignees: 'ledger*', rejectedBy: 'ledger*', sameAs: 'old*', transferredTo: 'ledger*', transferredAlso: 'ledger', resolvedTable: 'ledger*',
    sourceText: 'ledger*', sourceTask: 'ledger*', sourcePr: 'ledger*', sourceRecord: 'derived*', sourceFrom: 'own', stateFrom: 'old*', sourceBatch: 'field',
    version: 'derived', addedIn: 'derived', removedIn: 'derived', stateHistory: 'derived*',
  },
  'owner-decision': {
    project: 'own', number: 'own', summary: 'text', stateSource: 'own', present: 'own', fromRow: 'own', question: 'ledger*', concerns: 'ledger*', recommendation: 'ledger*',
    state: 'ledger*', tasks: 'ledger*', decidedBy: 'ledger*', decidedByLinks: 'ledger*', decidedDay: 'ledger*', decidedText: 'ledger*', answeredBy: 'ledger*',
    addedIn: 'derived', removedIn: 'derived', stateHistory: 'derived',
  },
  sample: { project: 'own', summary: 'text', basis: 'column', quantity: 'column', state: 'column', records: 'column' },
  record: {
    ...FILE, project: 'own', summary: 'text', nature: 'text', fromFrontMatter: 'own', confidence: 'own', fieldConfidence: 'own',
    dir: 'derived', fileDay: 'derived', slug: 'derived', addedBy: 'derived', addedAt: 'derived', addedCommit: 'derived', amendedBy: 'derived', criteriaLine: 'derived*',
    mentionedPrs: 'derived*', citedAdrs: 'derived*',
    recordKind: 'field*', day: 'field*', dayEnd: 'field*', task: 'field*', tasks: 'field*', batch: 'field*', checked: 'field*', unchecked: 'field*', progress: 'field*',
    closes: 'field*', prs: 'field*', merges: 'field*', baseline: 'field*', artifacts: 'field*', adrs: 'field*', findings: 'field*', resolves: 'field*',
    denominators: 'field*', projects: 'field*', tag: 'field*', commit: 'field*', sample: 'field*', event: 'field*', criteriaState: 'field*',
    criteriaReopened: 'field', criteriaOthers: 'field', budgetUsed: 'field', budgetPrs: 'field', gateRunsUsed: 'field', artifactRows: 'field', artifactSha256: 'field',
    absorbs: 'field', rejects: 'field', defers: 'field', batchPlan: 'field', reviewLimits: 'field', reviews: 'field', result: 'field', answers: 'field', commands: 'field', context: 'field',
    looseProgress: 'old*', budgetStated: 'old*', ticks: 'old*', findingTasks: 'old*',
  },
  doc: { ...FILE, project: 'own', summary: 'text', fields: 'field', proposal: 'field' },
  pr: {
    project: 'derived*', summary: 'text', url: 'own', repo: 'derived', number: 'derived', branch: 'derived', mergedAt: 'derived', mergeCommit: 'derived', files: 'derived',
    titleFrom: 'derived', tasks: 'derived*', records: 'derived*',
  },
  commit: { project: 'derived*', summary: 'text', url: 'own', repo: 'derived', sha: 'derived', t: 'derived', pr: 'derived' },
  tag: { project: 'own', summary: 'text', url: 'own', repo: 'derived', name: 'derived', sha: 'derived', t: 'derived', annotated: 'derived', object: 'derived', onMain: 'derived' },
  component: { project: 'own', summary: 'text', repo: 'derived', name: 'derived', path: 'derived', domain: 'derived', documents: 'derived', sections: 'derived' },
  section: { project: 'own', summary: 'text', component: 'derived', doc: 'derived', depth: 'derived', anchor: 'derived', line: 'derived', endLine: 'derived', bytes: 'derived' },
} as const satisfies Table;

/** Of an edge: its kind's, `concludes` marked one by one; an aggregate (Edge.aggregate) is `derived`, whatever its kind. */
export const EDGES = {
  depends: 'column', 'criterion-prereq': 'column', handoff: 'column', 'cross-ref': 'column', pairs: 'column', 'version-prereq': 'column', locks: 'column',
  sequence: 'column', adr: 'field', delivers: 'field', basis: 'field', concludes: 'field*',
} as const satisfies Record<Exclude<EdgeKind, 'mentions'>, Field>;

/** The fields of `kind` whose values are marked one by one, and its texts. */
const entries = (kind: EntityKind): [string, Field][] => Object.entries(FIELDS[kind]);
export const varying = (kind: EntityKind): string[] => entries(kind).filter(([, o]) => o.endsWith('*')).map(([f]) => f);
export const texts = (kind: EntityKind): string[] => entries(kind).filter(([, o]) => o === 'text').map(([f]) => f);
/** The origin of each value field of `kind`, or of most of its values. */
export const defaults = (kind: EntityKind): Record<string, Origin> =>
  Object.fromEntries(entries(kind).filter(([, o]) => o !== 'text' && o !== 'own').map(([f, o]) => [f, o.replace('*', '') as Origin]));
const EVERY: ReadonlySet<string> = new Set(['id', 'kind', 'title', 'src', 'ledger']);

/** A marked value of an entity: the field of the name, `wait` and `answeredBy` in the entity's `ledger`. */
export function markedValue(e: Entity, field: string): unknown {
  if (field === 'wait') return e.kind === 'task' ? e.ledger?.wait : undefined;
  if (field === 'answeredBy') return e.kind === 'owner-decision' ? e.ledger?.answeredBy : undefined;
  return (e as unknown as Record<string, unknown>)[field];
}

/**
 * The origin of each value of `core`: a field `default` names for the entity's kind has the origin `except` gives it, else the
 * default. Undefined for a field without one: a text shown as written (`text`), or the entity's name or how it was read.
 */
export function originReader(origins: Origins): { of(kind: EntityKind, id: EntityId, field: string): Origin | undefined; edge(e: Pick<Edge, 'kind' | 'from' | 'to' | 'aggregate'>): Origin | undefined } {
  const except = new Map<string, Record<string, Origin>>();
  for (const x of origins.except) for (const id of x.ids) except.set(id, x.fields);
  return {
    of: (kind, id, field) => except.get(id)?.[field] ?? origins.default[kind]?.[field],
    edge: e => e.aggregate ? 'derived' : except.get(edgeKey(e))?.[EDGE_FIELD] ?? origins.edges[e.kind],
  };
}

/** What `core` holds without an origin: a value or an edge whose origin varies and that no code marked, and a field FIELDS has no entry of. */
export function unmarked(core: Pick<Core, 'entities' | 'edges'>, has: (id: string, field: string) => boolean): string[] {
  const vary = new Map((Object.keys(FIELDS) as EntityKind[]).map(k => [k, varying(k)]));
  return [
    ...core.entities.flatMap(e => [
      ...Object.keys(e).filter(f => !EVERY.has(f) && !(f in FIELDS[e.kind])).map(f => `${e.id} ${f} (not in FIELDS)`),
      ...vary.get(e.kind)!.filter(f => markedValue(e, f) !== undefined && !has(e.id, f)).map(f => `${e.id} ${f}`),
    ]),
    ...core.edges.filter(e => !e.aggregate && EDGES[e.kind as keyof typeof EDGES].endsWith('*') && !has(edgeKey(e), EDGE_FIELD)).map(edgeKey),
  ];
}
