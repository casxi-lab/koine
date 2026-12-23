// The prose readings of the timeline (old-reading/index.ts says when they may run): the tasks a record or an ADR without
// front matter names in its H1, the project and tasks a casxi-build PR names in its title and branch, and the state the
// 建议归属 cell of a finding words. Moved from
// timeline.ts by koine/0.3/A02/T01 with the function bodies unchanged; no rule is added here.

import type { RecordHead } from '../timeline.ts';
import { splitFrontMatter } from '../../parse/frontmatter.ts';
import { plainText } from '../../parse/md.ts';
import { parseWorkId, scanRefs } from '../../shared/ids.ts';
import type { EntityId, FindingState, ProjectId } from '../../shared/model.ts';
import { proseState } from './status.ts';

/** Title and tasks of a history record or ADR (front matter first; older krepi close records put the H1 on line 3). */
export function parseRecordHead(text: string): RecordHead {
  const fm = splitFrontMatter(text);
  const lines = fm.body.split('\n').slice(0, 30);
  const h1 = lines.find(l => /^# \S/.test(l))?.slice(2).trim();
  const out: RecordHead = { tasks: [], fromFrontMatter: false };
  if (h1) out.title = plainText(h1);
  const data = fm.data;
  if (data && (data.task !== undefined || data.tasks !== undefined)) {
    const list = [data.task, ...(Array.isArray(data.tasks) ? data.tasks : [data.tasks])]
      .filter((x): x is string => typeof x === 'string');
    out.tasks = [...new Set(list.filter(x => parseWorkId(x)?.isTask))];
    out.fromFrontMatter = true;
    return out;
  }
  if (h1) {
    out.tasks = [...new Set(scanRefs(h1)
      .filter(r => r.kind === 'work' && parseWorkId(r.id)?.isTask)
      .map(r => r.id))];
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Pull request inference (pure)

const PROJECT_TOKENS: Record<string, ProjectId> = {
  krepi: 'krepi', kalyx: 'kalyx', kosmo: 'kosmo', kyto: 'kyto', koine: 'koine', kyma: 'kyma', system: 'system', cas: 'cas',
  kamp: 'kamp', krino: 'krino', kyklo: 'kyklo',
  foundation: 'cas', rewrite: 'cas', field: 'cas', runtime: 'system', shared: 'system', kernel: 'system',
};

/** Project token of a casxi-build branch (`docs/kalyx-f03-t00-close` → kalyx, `docs/adr-0026-kalyx-sums` → kalyx). */
export function branchProject(branch: string | undefined): { project?: ProjectId; rest: string } {
  const m = /^(?:docs|chore|feat|fix)\/(.+)$/.exec(branch ?? '');
  if (!m) return { rest: '' };
  const name = m[1];
  const adr = /^adr-\d{4}-([a-z]+)(?:-|$)/.exec(name);
  if (adr && PROJECT_TOKENS[adr[1]]) return { project: PROJECT_TOKENS[adr[1]], rest: name.slice(adr[0].length) };
  const tok = /^([a-z]+)(?:-(.*))?$/.exec(name);
  if (tok && PROJECT_TOKENS[tok[1]]) return { project: PROJECT_TOKENS[tok[1]], rest: tok[2] ?? '' };
  return { rest: name };
}

/** Project scope of a Conventional Commits title (`docs(kalyx): …` → kalyx). */
export function titleProject(title: string | undefined): ProjectId | undefined {
  const m = /^[a-z]+\(([a-z0-9._/-]+)\)!?:/.exec(title ?? '');
  return m ? PROJECT_TOKENS[m[1]] : undefined;
}

export interface PrTaskInput {
  title?: string;
  branch?: string;
  project?: ProjectId;
  /**
   * Stages to try for bare ids: those of the project's status pages or stage plans the PR touched
   * ("0.2"; "" for an unstaged page such as cas-features.md), else every stage the project had by
   * then. A bare id is kept only when exactly one candidate is `known`.
   */
  stages: string[];
  /** Tasks named by the history records the PR added (explicit ids). */
  recordTasks: EntityId[];
  /** Whether an inferred (not fully written) id existed on first-parent main by this PR. */
  known: (id: EntityId) => boolean;
}

// Titles are free text: a range may use an EN DASH (the plans' rule) or an ASCII hyphen (`F01/T03-T04`).
const BARE_TASK = /(?<![0-9A-Za-z_/])([A-Z])(\d{2})\/T(\d{2})(?:[–-]T(\d{2}))?(?![0-9A-Za-z_])/g;
const CHAIN = /^(?:,\s*|\s+and\s+|、|，|\s*与\s*|和)T(\d{2})(?![0-9A-Za-z_/])/;
const BRANCH_TASK = /(?:^|-)([fpvemh]\d{2})-(t\d{2})(?=-|$)/g;

const pad2 = (n: number) => String(n).padStart(2, '0');

/**
 * Tasks a casxi-build PR acts on: fully written ids in the title (ranges expanded), bare
 * `F04/T02` forms and `T00, T01 and T06` lists in the title, `fNN-tNN` tokens in the branch, and
 * the tasks of the records it added. Bare and branch forms get the project and stage from the PR
 * (touched status page) and are kept only when the id existed by then (`known`); ambiguous stages
 * are dropped rather than guessed.
 */
export function inferPrTasks(input: PrTaskInput): EntityId[] {
  const out: EntityId[] = [];
  const add = (id: string) => { if (!out.includes(id)) out.push(id); };
  const title = input.title ?? '';
  const resolveBare = (stream: string, ms: string, task: string): string | undefined => {
    if (!input.project) return undefined;
    const cands = input.stages.map(s => (s === '' ? `${input.project}/${stream}${ms}/T${task}` : `${input.project}/${s}/${stream}${ms}/T${task}`));
    const hits = [...new Set(cands)].filter(c => parseWorkId(c) && input.known(c));
    return hits.length === 1 ? hits[0] : undefined;
  };
  const chain = (milestone: string, from: number) => {
    let rest = title.slice(from);
    for (;;) {
      const m = CHAIN.exec(rest);
      if (!m) break;
      const id = `${milestone}/T${m[1]}`;
      if (input.known(id)) add(id);
      rest = rest.slice(m[0].length);
    }
  };

  for (const r of scanRefs(title)) {
    if (r.kind !== 'work') continue;
    const w = parseWorkId(r.id);
    if (!w?.isTask) continue;
    add(r.id);
    if (!r.range) chain(w.milestone, r.end);
  }
  for (const m of title.matchAll(BARE_TASK)) {
    const [, stream, ms, t0, t1] = m;
    const last = t1 !== undefined ? Number(t1) : Number(t0);
    for (let i = Number(t0); i <= last && i - Number(t0) < 50; i++) {
      const id = resolveBare(stream, ms, pad2(i));
      if (id) add(id);
    }
    const first = resolveBare(stream, ms, t0);
    if (first) chain(parseWorkId(first)!.milestone, m.index! + m[0].length);
  }
  const { rest } = branchProject(input.branch);
  for (const m of rest.matchAll(BRANCH_TASK)) {
    const id = resolveBare(m[1][0].toUpperCase(), m[1].slice(1), m[2].slice(1));
    if (id) add(id);
  }
  for (const id of input.recordTasks) add(id);
  return out;
}

/** The project the file name of an ADR names (its first project token): the events of a commit without a PR. */
export function slugProject(slug: string): ProjectId | undefined {
  return slug.split('-').map(w => PROJECT_TOKENS[w]).find(x => x !== undefined);
}

/** Finding state written in prose at the start of 建议归属 (status.md §6; the rules of status.ts proseState). */
export function proseFindingState(owner: string): FindingState | undefined {
  return proseState(owner);
}
