// The extractor's side of the two-parser comparison (ci/compare.ts, `npm run ci-compare`): the
// comparison items read from the bundle the extractor wrote for one koine commit and from that
// commit's docs/governance/metadata.md; and the comparison of each item with the tuples koine's
// scripts/parser_facts.py reads from the same commit.
//
// Each item is a set of tuples (JSON arrays); the two sides match on an item when the sets are
// equal. The items, their tuples and where each side takes them from are listed in README.md
// (Use, "Comparing the two parsers"); ITEMS keeps their order, the same as parser_facts.py's.
// What the bundle gives, by item:
//
// - stage-milestones, stage-tasks, cancelled, deps, queue, work-milestones, work-tasks: the
//   milestone and task entities of the stage plans plans/<project>-<x.y>.md of krepi, kalyx,
//   kosmo, kyto and koine (their source is the plan, or a milestone page
//   plans/<project>-<x.y>-<milestone>.md of a plan split by milestone, ADR-0066); cancelled tasks are those whose work is
//   CANCELLED; deps are the task's dependencies on IDs of its own project;
// - findings, finding-assignees: the finding entities present on the status pages
//   progress/projects/<project>-<x.y>.md of the stages whose plan file is in the bundle (state
//   upper-cased), and their assignees;
// - od-open, od-decided: the owner-decision entities present on those status pages, from an open
//   row and from a `### 已决定` row;
// - overview: the diagnostics readme-record-link, readme-state-value and readme-state-stale at
//   progress/README.md, as (line, verdict);
// - code-table, research-codes, code-unmatched: the code entries of the groups of metadata.md that
//   have a code table, the `codes` of the domain documents of those groups, and the diagnostics
//   research-code-unmatched as (file, code, direction): "codes lists <code>, but" is forward, "the
//   code table links <code> to this file" is reverse; a code the code table lists twice is in
//   neither, as in parser_facts.py: the extractor reports it as `scope-duplicate` (the kosmo and
//   kyto code tables) or, for krepi's code table, which the extractor does not check for repeated
//   codes, as `join-duplicate-id` of the scope item at the code table page;
// - metadata-kinds, metadata-keys, metadata-enums: parseMetadataRules on metadata.md (the ADR
//   status, the lifecycles and the sample events as the page enumerates them, values outside the
//   model's types included);
// - anchors: the heading anchors of every koine Markdown file of the bundle.

import { BUILD, parseCtx } from '../extractor/lib/context.ts';
import { parseMetadataRules, type MetadataRules } from '../extractor/lib/metadata.ts';
import type { Diagnostic, Entity } from '../shared/model.ts';

/** The comparison items, in their order (scripts/parser_facts.py ITEMS). */
export const ITEMS = [
  'stage-milestones', 'stage-tasks', 'deps', 'queue', 'cancelled', 'work-milestones', 'work-tasks',
  'findings', 'finding-assignees', 'od-open', 'od-decided', 'overview', 'code-table', 'research-codes',
  'code-unmatched', 'metadata-kinds', 'metadata-keys', 'metadata-enums', 'anchors',
] as const;
export type Item = (typeof ITEMS)[number];

/** The tuples of each item, as one side gives them. */
export type Facts = Record<Item, unknown[][]>;

/** The projects whose stage plans are compared (the frozen CAS and kyma are not). */
export const COMPARED_PROJECTS = ['krepi', 'kalyx', 'kosmo', 'kyto', 'koine'] as const;

/** A stage plan plans/<project>-<x.y>.md, or a milestone page of one split by milestone (ADR-0066). */
const STAGE_PLAN_PAGE = /^plans\/([a-z]+)-(\d+\.\d+)(?:-[a-z]\d{2})?\.md$/;
/** The four kinds of docs/governance/metadata.md#研究架构治理与产品, as metadata-keys names them. */
const FOUR_KINDS = ['research', 'architecture', 'governance', 'product'] as const;
const OVERVIEW_VERDICTS = new Set(['record-link', 'state-value', 'state-stale']);
const FORWARD = /^\S+: codes lists (\S+), but /;
const REVERSE = /^\S+: the code table links (\S+) to this file /;
const DUPLICATE = /: scope:([a-z]+):(\S+) appears twice$/;
/** join-duplicate-id (extractor/join.ts) of a second code entry of one code, kept out like DUPLICATE. */
const JOINED_DUPLICATE = /^scope:([a-z]+):(\S+) \(scope-item\) from \S+ duplicates an entity of kind scope-item; /;

/** An empty set of facts. */
export function emptyFacts(): Facts {
  return Object.fromEntries(ITEMS.map(i => [i, []])) as unknown as Facts;
}

// The bundle's entities are read by the fields the items use; the model's union is wider than needed.
type Loose = Entity & Record<string, any>;

/**
 * The stage `<project>@<x.y>` whose plan is `path`, when `path` is plans/<project>-<x.y>.md of a compared project or
 * a milestone page plans/<project>-<x.y>-<milestone>.md of it (ADR-0066).
 */
function planStage(project: string, path: string | undefined): string | undefined {
  const m = STAGE_PLAN_PAGE.exec(path ?? '');
  return m && m[1] === project && (COMPARED_PROJECTS as readonly string[]).includes(project) ? `${project}@${m[2]}` : undefined;
}

/** The stage `<project>@<x.y>` whose status page is `path`, when it is progress/projects/<project>-<x.y>.md. */
function pageStage(project: string, path: string | undefined): string | undefined {
  const m = /^progress\/projects\/([a-z]+)-(\d+\.\d+)\.md$/.exec(path ?? '');
  return m && m[1] === project ? `${project}@${m[2]}` : undefined;
}

/**
 * The extractor's side: the items read from the bundle (`entities`, `diagnostics`) and the
 * metadata rules `rules` (parseMetadataRules on the same commit's docs/governance/metadata.md).
 */
export function extractorFacts(entities: readonly Entity[], diagnostics: readonly Diagnostic[], rules: MetadataRules): Facts {
  const f = emptyFacts();
  const es = entities as readonly Loose[];
  const fromBuild = (e: { src?: { repo?: string } }) => e.src?.repo === BUILD;

  // The stages are the stage plan files the bundle has (as parser_facts.py globs plans/), not only those
  // whose milestones and tasks were read.
  const stages = new Set<string>();
  for (const e of es) {
    const m = fromBuild(e) ? STAGE_PLAN_PAGE.exec(e.src?.path ?? '') : null;
    if (m && (COMPARED_PROJECTS as readonly string[]).includes(m[1])) stages.add(`${m[1]}@${m[2]}`);
  }
  for (const e of es) {
    if ((e.kind !== 'milestone' && e.kind !== 'task') || !fromBuild(e) || planStage(e.project, e.src?.path) !== e.version) continue;
    if (e.kind === 'task' && e.work === 'CANCELLED') {
      f.cancelled.push([e.version, e.id]);
      continue;
    }
    f[e.kind === 'task' ? 'stage-tasks' : 'stage-milestones'].push([e.version, e.id]);
    f[e.kind === 'task' ? 'work-tasks' : 'work-milestones'].push([e.id, e.work]);
    if (e.kind !== 'task') continue;
    for (const dep of e.deps ?? []) if (String(dep).startsWith(`${e.project}/`)) f.deps.push([e.id, dep]);
    if (e.queue !== undefined && e.queue !== null) f.queue.push([e.version, e.queue, e.id]);
  }
  for (const e of es) {
    if (!fromBuild(e) || !e.present) continue;
    if (e.kind === 'finding' && stages.has(String(e.version)) && pageStage(e.project, e.src?.path) === e.version) {
      f.findings.push([e.version, e.number, String(e.state).toUpperCase()]);
      if (Array.isArray(e.assignees)) f['finding-assignees'].push([e.version, e.number, e.assignees]);
    } else if (e.kind === 'owner-decision' && stages.has(pageStage(e.project, e.src?.path) ?? '')) {
      if (e.stateSource === 'table') f['od-open'].push([e.project, e.number]);
      else if (e.stateSource === 'decided-table') f['od-decided'].push([e.project, e.number]);
    }
  }

  for (const d of diagnostics) {
    if (d.src?.repo !== BUILD || d.src.path !== 'progress/README.md' || !d.code.startsWith('readme-')) continue;
    const verdict = d.code.slice('readme-'.length);
    if (OVERVIEW_VERDICTS.has(verdict)) f.overview.push([d.src.line ?? null, verdict]);
  }

  const groups = (rules.researchGroups ?? []).filter(g => g.codeTable);
  const tabled = new Set<string>(groups.map(g => g.project));
  const groupOf = (path: string) => groups.find(g => path.startsWith(g.dir) && !path.slice(g.dir.length).includes('/'));
  for (const e of es) {
    if (e.kind === 'scope-item' && fromBuild(e) && tabled.has(e.project) && e.code && e.research) {
      f['code-table'].push([e.project, e.code, e.research.path, e.research.anchor ?? '']);
    }
    if (e.kind === 'doc' && fromBuild(e) && e.fields?.codes !== undefined && groupOf(e.src?.path ?? '')) {
      f['research-codes'].push([e.src!.path, e.fields.codes]);
    }
  }
  const duplicated = new Set<string>();
  for (const d of diagnostics) {
    const m = d.code === 'scope-duplicate' ? DUPLICATE.exec(d.message)
      : d.code === 'join-duplicate-id' && groups.some(g => g.codeTable?.path === d.src?.path) ? JOINED_DUPLICATE.exec(d.message)
        : null;
    if (m) duplicated.add(`${m[1]}:${m[2]}`);
  }
  for (const d of diagnostics) {
    if (d.code !== 'research-code-unmatched' || d.src?.repo !== BUILD) continue;
    const forward = FORWARD.exec(d.message);
    const reverse = forward ? null : REVERSE.exec(d.message);
    const group = groupOf(d.src.path);
    const code = (forward ?? reverse)?.[1];
    if (!code || !group || duplicated.has(`${group.project}:${code}`)) continue;
    f['code-unmatched'].push([d.src.path, code, forward ? 'forward' : 'reverse']);
  }

  f['metadata-kinds'] = [...(rules.recordKinds ?? [])].map(k => ['record-kind', k]);
  const keys: unknown[][] = [
    ...[...(rules.adrKeys ?? [])].map(k => ['adr', k]),
    ...[...(rules.recordKeys ?? [])].map(k => ['record', k]),
  ];
  for (const field of rules.docFields ?? []) {
    for (const kind of FOUR_KINDS) {
      const applies = kind === 'research' ? field.scopes.some(s => s.startsWith('research')) : (field.scopes as string[]).includes(kind);
      if (applies) keys.push([kind, field.key]);
    }
  }
  f['metadata-keys'] = keys;
  f['metadata-enums'] = [
    ...[...(rules.adrRelationTypes ?? [])].map(t => ['relation-type', t]),
    ...(rules.repoKeys ?? []).map(k => ['repo-key', k]),
    ...(rules.researchGroups ?? []).map(g => ['research-group', `${g.dir.replace(/^docs\/research\//, '').replace(/\/$/, '')}=${g.project}:${g.codeTable?.path ?? '-'}`]),
    ...(rules.adrStatus?.read ?? []).map(v => ['adr-status', v]),
    ...(rules.lifecycle?.read ?? []).map(v => ['lifecycle', v]),
    ...(rules.sampleEvent?.read ?? []).map(v => ['sample-event', v]),
    ...(rules.projectKeys ?? []).map(k => ['project-key', k]),
  ];

  for (const e of es) {
    const headings = (e as { headings?: { anchor: string }[] }).headings;
    if (headings && fromBuild(e)) f.anchors.push([e.src!.path, headings.map(h => h.anchor)]);
  }
  return f;
}

/** parseMetadataRules on the text of docs/governance/metadata.md at `sha`, with its diagnostics. */
export function metadataRules(text: string, sha: string) {
  return parseMetadataRules(text, parseCtx(sha));
}

/** The comparison of one item. */
export interface ItemComparison {
  item: Item;
  python: number;
  extractor: number;
  /** Tuples only one side gives, as canonical JSON, sorted. */
  onlyPython: string[];
  onlyExtractor: string[];
}

/** Canonical JSON of a tuple: object keys sorted, so that equal tuples have equal text. */
export function tupleText(t: unknown): string {
  return JSON.stringify(t, (_k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v));
}

const byCodePoint = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Compare the two sides item by item, in the order of ITEMS. */
export function compareFacts(python: Facts, extractor: Facts): ItemComparison[] {
  return ITEMS.map(item => {
    const a = new Set((python[item] ?? []).map(tupleText));
    const b = new Set((extractor[item] ?? []).map(tupleText));
    return {
      item, python: a.size, extractor: b.size,
      onlyPython: [...a].filter(t => !b.has(t)).sort(byCodePoint),
      onlyExtractor: [...b].filter(t => !a.has(t)).sort(byCodePoint),
    };
  });
}

/** Whether every item is the same on both sides. */
export const allSame = (c: readonly ItemComparison[]) => c.every(i => i.onlyPython.length === 0 && i.onlyExtractor.length === 0);

/**
 * The log lines of a comparison: one line per item with the two sizes and the numbers of tuples
 * only one side gives, then, per item that differs, each such tuple; then the number of items that
 * differ.
 */
export function comparisonLines(c: readonly ItemComparison[]): string[] {
  const lines = c.map(i => `${i.item}: python ${i.python}, extractor ${i.extractor}, only python ${i.onlyPython.length}, only extractor ${i.onlyExtractor.length}`);
  for (const i of c) {
    for (const t of i.onlyPython) lines.push(`  ${i.item}: only python: ${t}`);
    for (const t of i.onlyExtractor) lines.push(`  ${i.item}: only extractor: ${t}`);
  }
  const differ = c.filter(i => i.onlyPython.length > 0 || i.onlyExtractor.length > 0).length;
  lines.push(`items that differ: ${differ} of ${c.length}`);
  return lines;
}

/** The Python side's output (parser_facts.py writes `{"items": {...}}`), or why it cannot be read. */
export function parsePythonFacts(text: string): Facts | { problem: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { problem: `not JSON (${(e as Error).message})` };
  }
  const items = (data as { items?: unknown } | null)?.items;
  if (!items || typeof items !== 'object') return { problem: 'no "items" object' };
  const f = emptyFacts();
  const missing: string[] = [];
  for (const item of ITEMS) {
    const v = (items as Record<string, unknown>)[item];
    if (!Array.isArray(v) || !v.every(Array.isArray)) missing.push(item);
    else f[item] = v as unknown[][];
  }
  const extra = Object.keys(items).filter(k => !(ITEMS as readonly string[]).includes(k));
  if (missing.length > 0 || extra.length > 0) {
    return { problem: [missing.length ? `items missing or not lists of tuples: ${missing.join(', ')}` : '', extra.length ? `unknown items: ${extra.join(', ')}` : ''].filter(Boolean).join('; ') };
  }
  return f;
}
