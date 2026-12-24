// The checks of front matter that koine/0.3/A01/T00 batches 2 and 3 moved from scripts/check_metadata.py, which
// batch 3 deleted (docs/governance/metadata.md, ADR-0042, ADR-0057; the port map
// progress/data/koine-0.3/a01-t00-port-map.tsv names each Python function and test and where it went):
//
// - The block (`front-matter-invalid`, error): where it starts (closed, at line 1, no byte-order mark),
//   the writing metadata.md#块的写法 allows (no $, backtick or Markdown link; no comment, anchor, alias,
//   tag, directive or document marker; no nested block mapping, block scalar or single quote; plain
//   values ASCII tokens; a mapping with snake_case keys, none twice), read with YAML 1.2 (parse/).
// - Kinds and keys (`front-matter-kind`, `front-matter-key`, `front-matter-required`, error): a kind used
//   in the document's place, the keys its tables allow, the keys their 必填 cells require (T22's
//   parenthesised additions, ADR-0081, are not required) and exactly one of criteria_checked and
//   criteria_unchecked in the kinds of a criteria line. Keys ADR-0081 added are checked as keys only.
// - The lines after the block (`front-matter-layout`; `record-criteria-line` in the kinds of a
//   criteria line, error): an empty line and the title, or an empty line, the criteria line of
//   metadata.md#批次记录 (CHECKED_LINE, UNCHECKED_LINE; two legacy shapes before REQUIRED_FROM), an
//   empty line and the title; the line agrees with criteria_checked or criteria_unchecked.
// - Paths (`front-matter-path`; `record-context` for context, error): artifacts, basis and the context
//   entries of this repository exist at the first-parent commit that last changed one of these three
//   keys, or added the document (DD-194, OD-D254; the working tree when they are not committed as
//   read), archived files under their original paths; a context entry's anchors, lines, baseline
//   commits and the limit.
// - Relations (`adr-later-change`, error): the relation types and keys of relations, and the target of
//   a noted type (T21) names the relating ADR in its 后续变更 (inference list item 21).
// - Dates (`front-matter-value`, error): a record's date is its file name's and date_end later; an
//   ADR's date is its 日期 bullet's; context only in start records from CONTEXT_FROM.
// - Size (`record-size`): a dated record from SIZE_FROM on above 16 KiB is an error, above 8 KiB info
//   (the rule's warning does not block a merge, TS-19); a single record's section 冻结 and the rest each
//   (ADR-0083 decision 17; shared/single.ts partSizes).
// - A single record in its draft stage (shared/single.ts draftStage: its head holds none of `frozen`,
//   `batch`, `criteria_checked` and `closes`) is judged on its start side only: those keys are not
//   required and it has no criteria line yet (ADR-0083 decision 8; koine/0.3/A03/T00 inventory no 34).
//
// - Where front matter is used and required (`front-matter-place`, `front-matter-required`, error):
//   ADRs (docs/decisions/NNNN-*.md, not the historical alias), proposals (docs/proposals/*.md except
//   the frozen cas-*.md records), dated records in the record directories of progress/history/, the
//   templates (except the frozen CAS proposal record) and the research, architecture, governance and
//   product pages the category table of docs/governance/documents.md places (frozen material carries
//   none). A file in the archive directory is placed by its original path.
// - The values of the keys (`front-matter-value`; `doc-front-matter-value` on the four kinds, error):
//   the reference grammar of metadata.md#引用的写法 and the value cells of the field tables. Finding
//   prefixes and decision letters are the project key table's (ED and DS too), PR, commit and tag
//   references take the repository keys, a code the code shapes of the project key table.
// - Templates (`template-front-matter`, error): values are placeholders, not concrete identifiers,
//   and a context entry is no path. Their keys and layout against the spec (`template-keys`,
//   `template-layout`, error; koine/0.3/A03/T00 D4, inventory no 38–47, `templateProblems`): the head
//   holds every key the spec gives its kind, a record kind's row of the kind table links it, and the
//   single record's template has the headings the tools split it at. The layout is judged as far as
//   tools read it (the head, the criteria line, the title, those headings); the rest of a template is
//   guidance written for people.
// - The four kinds (`doc-front-matter-value`, `research-code-unmatched`, error): lifecycle and successor,
//   the place of research, the date line and snapshot commits of the lead, and the `codes` of a domain
//   document against its code sections and the code table its group's 代码表 cell links (DD-158).
// - Reopened criteria (`record-criteria-reopened`, error): the entries of criteria_reopened and, across
//   the records of a task, that a reopened criterion was checked up to after_batch and checked again
//   before a close.
//
// A document whose kind is missing or not used in its place gets no value check (the kind check
// reports it); an ADR with errors of its own is not checked for later-change notes.
//
// `checkFrontMatter` is pure (files, rules and the spec in, diagnostics out); `extractFrontMatter`
// reads koine at the commit of the run.

import { posix } from 'node:path';
import type { Diagnostic } from '../../shared/model.ts';
import { parseMd, type MdHeading } from '../../parse/md.ts';
import { blockNodes, frontMatterSpan, splitFrontMatter, type BlockNode, type FrontMatter } from '../../parse/frontmatter.ts';
import { ARCHIVE_DIR, originalPath } from '../lib/archive.ts';
import { diag, emptyPart, firstParentHistory, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { ZERO_SHA, type GitChange } from '../lib/git.ts';
import { filesAlong, type PathSet } from '../lib/history.ts';
import { categoriesOf, isFrozenMaterial, readDocumentRules, type DocumentRules } from '../lib/documents.ts';
import { ofBlob, remember } from '../lib/memory.ts';
import { METADATA_PAGE, readMetadataRules, type MetadataRules, type ResearchGroup } from '../lib/metadata.ts';
import { projectNames } from '../lib/projects.ts';
import { historyRun, tableSpec, type TableSpec } from '../lib/spec.ts';
import { CLOSE_SIDE_REQUIRED, draftStage, FREEZE_HEADING, partSizes, SECOND_HEADING } from '../../shared/single.ts';

/** The ADR file name. */
const ADR_FILE = /^(\d{4})-[a-z0-9.-]+\.md$/;
/** The historical decision alias, which carries no front matter (ADR-0009). */
export const DECISION_ALIAS = '0008-native-runtime-providers.md';
/** The frozen CAS proposal record template. */
const FROZEN_TEMPLATE = 'cas-proposal-record.md';
/** A dated record's file name. */
const DATED_FILE = /^(\d{4})-(\d{2})-(\d{2})-[a-z0-9][a-z0-9.-]*\.md$/;
/**
 * The directories of progress/history/ whose dated records carry front matter (metadata.md#历史记录): the staged projects'
 * (the founded ones of the key table and kyma, lib/projects.ts) and maintenance.
 */
export const recordDirs = (): string[] => [...projectNames().staged, 'maintenance'];
/** The first ADR number that requires front matter (every numbered ADR since the backfill of ADR-0042 decision 14). */
export const ADR_REQUIRED_FROM = 1;

const ADR_REF = /^ADR-(\d{4})$/;
const CRITERION_KEY = /^D[1-9]\d*$/;
const PROPOSAL_ID = /^(?:SYS|CAS)-[A-Z0-9]+(?:-[A-Z0-9]+)*-\d{3}$/;
const COUNT = /^(\d+)\/(\d+)$/;
const SYSTEM_ID = /^system\/[MV]\d{2}(?:\/T\d{2})?$/;
const CAS_ID = /^cas\/(?:\d+\.\d+\/[FV]\d{2}|[MFP]\d{2})(?:\/T\d{2})?$/;
/** A template context entry that is a path or a pinned file instead of a placeholder. */
const PATH_LIKE = /[0-9A-Za-z_.-]\/|\.md(?![0-9A-Za-z_])|@[0-9a-f]{7}/;
/** The date line: the first non-empty line of the lead starts with a label ending in 日期 and a date. */
const DATE_LINE = /^(?:- )?[^\s：]*日期：(\d{4}-\d{2}-\d{2})/;
/** A commit the lead names; one followed by ":" is a quotation (repo@commit:path), not a snapshot (ADR-0057 decision 9). */
const LEAD_COMMIT = /@`?([0-9a-f]{7,40})(?![0-9A-Za-z_])`?(:?)/g;
/** Files of a stage split by milestone (ADR-0066). */
const MILESTONE_PAGE = /^([a-z]+-\d+\.\d+)-([a-z]\d{2})\.md$/;
/** Paths whose files may name retired kyto IDs (the directories that keep history and the ID migration ledgers). */
const RETIRED_EXEMPT = new Set(['history', 'decisions', 'archive', 'research', 'proposals']);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A value as the messages quote it. */
function shown(v: unknown): string {
  if (typeof v === 'string') return `'${v}'`;
  if (v === null || v === undefined) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  return JSON.stringify(v);
}

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);

/** What the checks read besides the files: the rules of metadata.md, the category table and the spec. */
export interface FrontMatterInput {
  /** Markdown files of koine by path (the archive directory included), with their text. */
  files: ReadonlyMap<string, string>;
  rules: MetadataRules;
  documents?: DocumentRules;
  spec?: TableSpec;
  /** ADR_REQUIRED_FROM, for tests that keep an ADR without front matter. */
  adrRequiredFrom?: number;
  /** Every file of koine (not only Markdown), for the paths a value names; the Markdown files' paths without it. */
  allPaths?: ReadonlySet<string>;
  /**
   * The files of koine at the commit that last changed a document's artifacts, basis or context on the
   * first-parent history of the commit read, or added it (DD-194, OD-D254): those paths are judged there.
   * Undefined for a document whose three keys are not committed as read (the working tree): `allPaths`.
   */
  treeAt?: (path: string) => PathSet | undefined;
}

/** The patterns that take the spec's keys. */
interface Grammar {
  pr: RegExp;
  commit: RegExp;
  artifact: RegExp;
  tag: RegExp;
  finding: RegExp;
  decision: RegExp;
  /** Anywhere in a template value: what looks like a concrete identifier, reference or date. */
  concrete: RegExp;
  /** A project's code (the shapes of its row in the project key table), or any project's. */
  code: (project?: string) => RegExp;
  /** The projects whose stages have IDs (a row with mainline letters), with their ID pattern. */
  idents: { project: string; ident: RegExp }[];
  /** IDs that kyto retired (kyma's, and kyto's of another mainline). */
  retired: RegExp[];
}

function grammar(rules: MetadataRules, spec: TableSpec | undefined): Grammar {
  const repo = `(?:${(rules.repoKeys ?? []).map(escape).join('|') || '(?!)'})`;
  const keys = spec?.projectKeys ?? [];
  const prefixes = keys.flatMap(p => (p.findingPrefix ? [escape(p.findingPrefix)] : []));
  const letters = keys.flatMap(p => (p.decisionLetter ? [escape(p.decisionLetter)] : []));
  const prefix = `(?:${prefixes.join('|') || '(?!)'})`;
  const letter = letters.length > 0 ? `[${letters.join('')}]?` : '';
  const shapes = (project?: string) => keys.filter(p => project === undefined || p.key === project).flatMap(p => p.codeShapes);
  const code = (project?: string) => {
    const s = shapes(project);
    return new RegExp(`^(?:${s.map(x => `(?:${x})`).join('|') || '(?!)'})$`);
  };
  const kyto = keys.find(p => p.key === 'kyto');
  return {
    pr: new RegExp(`^${repo}#[1-9]\\d*$`),
    commit: new RegExp(`^${repo}@[0-9a-f]{7,40}$`),
    artifact: new RegExp(`^(${repo})(?:@[0-9a-f]{7,40})?:(\\S+)$`),
    tag: new RegExp(`^${repo}@(?![0-9a-f]{7,40}$)[A-Za-z0-9][A-Za-z0-9._/-]*$`),
    finding: new RegExp(`^${prefix}-\\d{2,3}$`),
    decision: new RegExp(`^OD-${letter}\\d{2,3}$`),
    concrete: new RegExp(`(?<![0-9A-Za-z_])(?:[a-z]+/\\d+\\.\\d+/[A-Z]\\d{2}|system/[MV]\\d{2}|cas/[MFP]\\d{2}`
      + `|ADR-\\d{4}|${prefix}-\\d|OD-[A-Z]?\\d|D\\d+(?![0-9A-Za-z_])|\\d{4}-\\d{2}-\\d{2})|[a-z]#\\d|@[0-9a-f]{7}`),
    code,
    idents: keys.filter(p => p.streams.length > 0).map(p => ({
      project: p.key,
      ident: new RegExp(`^${escape(p.key)}/(\\d+)\\.(\\d+)/([${p.streams.join('')}])(\\d{2})(?:/T(\\d{2}))?$`),
    })),
    retired: kyto && kyto.streams.length > 0 ? [
      /^kyma\/\d+\.\d+\/[A-Z]\d{2}(?:\/T\d{2})?$/,
      new RegExp(`^kyto/\\d+\\.\\d+/(?![${kyto.streams.join('')}])[A-Z]\\d{2}(?:/T\\d{2})?$`),
    ] : [],
  };
}

// ---- places ----

/** Which kind of document a path is: adr, alias, proposal, record, template or other (the original path of an archived file). */
export function location(path: string): 'adr' | 'alias' | 'proposal' | 'record' | 'template' | 'other' {
  const p = originalPath(path);
  const parts = p.split('/');
  const name = parts.at(-1) ?? '';
  if (parts[0] === 'docs' && parts[1] === 'decisions' && parts.length === 3) {
    if (name === DECISION_ALIAS) return 'alias';
    return ADR_FILE.test(name) ? 'adr' : 'other';
  }
  if (parts[0] === 'docs' && parts[1] === 'proposals' && parts.length === 3 && !name.startsWith('cas-')) return 'proposal';
  if (parts[0] === 'progress' && parts[1] === 'history' && parts.length === 4 && recordDirs().includes(parts[2]) && DATED_FILE.test(name)) return 'record';
  if (parts[0] === 'templates' && parts.length === 2 && name !== FROZEN_TEMPLATE) return 'template';
  return 'other';
}

/** The four kinds: the kind for a file the category table places in one of them, `frozen` for its frozen material, else undefined. */
export function fourKindPlace(path: string, documents: DocumentRules | undefined, fourKinds: readonly string[]): string | undefined {
  if (!documents) return undefined;
  const keys = categoriesOf(path, documents);
  if (keys.length !== 1 || !fourKinds.includes(keys[0])) return undefined;
  return isFrozenMaterial(path, documents) ? 'frozen' : keys[0];
}

/** Where a research path is (ADR-0057 decision 1): a domain document of a group, a group's foundations page, topical research, or a directory that is no group. */
export function researchPlace(path: string, groups: readonly ResearchGroup[]): { role: 'domain' | 'foundations' | 'topical' | 'unknown'; group?: ResearchGroup; dir?: string } {
  const parts = path.split('/');
  const named = (g: ResearchGroup) => g.dir.split('/')[2];
  if (parts.length === 4) {
    const group = groups.find(g => named(g) === parts[2]);
    return group ? { role: 'domain', group } : { role: 'unknown', dir: parts[2] };
  }
  const group = groups.find(g => parts.at(-1) === `${named(g)}-foundations.md`);
  return group ? { role: 'foundations', group } : { role: 'topical' };
}

/** The lines of a text with the front matter and fenced code blanked (as check-docs's prose), 1-based by index + 1. */
export function proseLines(text: string): string[] {
  const lines = text.split(/\r?\n/);
  const span = frontMatterSpan(text);
  if (span) for (let i = 0; i < span.endLine && i < lines.length; i++) lines[i] = '';
  let fence: string | undefined;
  for (let i = 0; i < lines.length; i++) {
    if (fence !== undefined) {
      const close = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(lines[i]);
      if (close && close[1][0] === fence[0] && close[1].length >= fence.length) fence = undefined;
      lines[i] = '';
      continue;
    }
    const open = /^ {0,3}(`{3,}|~{3,})/.exec(lines[i]);
    if (open) {
      fence = open[1];
      lines[i] = '';
    }
  }
  return lines;
}

/** The lead: the lines between the title and the first level-2 heading, with their line numbers. */
export function leadLines(lines: readonly string[]): { line: number; text: string }[] {
  const title = lines.findIndex(l => l.startsWith('# '));
  if (title === -1) return [];
  const out: { line: number; text: string }[] = [];
  for (let i = title + 1; i < lines.length && !lines[i].startsWith('## '); i++) out.push({ line: i + 1, text: lines[i] });
  return out;
}

// ---- the repository's facts ----

interface Facts {
  defined: Set<string>;
  cancelled: Set<string>;
  system: Set<string>;
  adrs: Set<number>;
  files: Set<string>;
  allPaths: ReadonlySet<string>;
  codeTables: Map<string, Map<string, { line: number; linked: string; anchor: string }[]>>;
}

const firstCell = (line: string) => (line.startsWith('|') && line.endsWith('|') ? (line.split(/(?<!\\)\|/)[1] ?? '').trim().replace(/^`+|`+$/g, '') : undefined);

function facts(input: FrontMatterInput, g: Grammar): Facts {
  const defined = new Set<string>();
  const cancelled = new Set<string>();
  const text = (p: string) => input.files.get(p) ?? input.files.get(`${ARCHIVE_DIR}${p}`);
  for (const { project, ident } of g.idents) {
    const stage = new RegExp(`^plans/${escape(project)}-(\\d+)\\.(\\d+)\\.md$`);
    for (const path of [...input.files.keys()].filter(p => stage.test(p)).sort()) {
      const stem = posix.basename(path, '.md');
      const pages = [...input.files.keys()].filter(p => posix.dirname(p) === 'plans' && MILESTONE_PAGE.exec(posix.basename(p))?.[1] === stem).sort();
      [path, ...pages].forEach((p, part) => {
        const lines = proseLines(input.files.get(p) ?? '');
        const start = part === 0 ? lines.findIndex(l => /^##[ \t]+取消的任务[ \t]*$/.test(l)) : -1;
        let end = lines.length;
        if (start !== -1) for (let i = start + 1; i < lines.length; i++) if (/^#{1,2}\s/.test(lines[i])) { end = i; break; }
        lines.forEach((l, i) => {
          const c = firstCell(l);
          if (c === undefined || !ident.test(c)) return;
          (start !== -1 && i > start && i < end ? cancelled : defined).add(c);
        });
      });
    }
  }
  const system = new Set<string>();
  for (const l of proseLines(text('archive/plans/archive/system.md') ?? '')) {
    const c = firstCell(l);
    if (c !== undefined && SYSTEM_ID.test(c)) system.add(c);
  }
  const adrs = new Set<number>();
  for (const p of input.files.keys()) {
    const m = p.startsWith('docs/decisions/') && p.split('/').length === 3 ? ADR_FILE.exec(posix.basename(p)) : null;
    if (m && posix.basename(p) !== DECISION_ALIAS) adrs.add(Number(m[1]));
  }
  const files = new Set(input.files.keys());
  return { defined, cancelled, system, adrs, files, allPaths: input.allPaths ?? files, codeTables: new Map() };
}

/** Whether a value names a Markdown file of this repository (at its path or in the archive directory). */
/** Directories whose files no value names (as scripts/check_metadata.py's IGNORED). */
const IGNORED = new Set(['.git', '.venv', 'artifacts', 'work', '__pycache__', 'node_modules']);

/** Whether a value names a file of this repository in `files` (at its path or in the archive directory, ADR-0055 decision 16). */
function existsIn(files: PathSet, value: string): boolean {
  const parts = value.split('/');
  return value !== '' && !value.startsWith('/') && !parts.includes('..') && !IGNORED.has(parts[0]) && (files.has(value) || files.has(`${ARCHIVE_DIR}${value}`));
}

/** Whether a value names a file of the working tree (successor, a current page's value). */
function exists(f: Facts, value: string): boolean {
  return existsIn(f.allPaths, value);
}

/** A heading as the code checks read it. */
type CodeHeading = Pick<MdHeading, 'depth' | 'text' | 'line' | 'anchor'>;

/** The headings of a document, by its text alone; nobody changes them (lib/memory.ts). */
const headingsOf = (text: string): readonly CodeHeading[] => remember('headings', text, () => parseMd(text).headings.map(({ depth, text, line, anchor }) => ({ depth, text, line, anchor })));

/**
 * A group's code table: code → rows (line, linked file, anchor) of the section its 代码表 cell links,
 * a row "| [CODE](link) |" whose code has the shape of the group's project.
 */
function codeTable(input: FrontMatterInput, f: Facts, g: Grammar, group: ResearchGroup): Map<string, { line: number; linked: string; anchor: string }[]> {
  const known = f.codeTables.get(group.dir);
  if (known) return known;
  const table = new Map<string, { line: number; linked: string; anchor: string }[]>();
  f.codeTables.set(group.dir, table);
  const ref = group.codeTable;
  const text = ref ? input.files.get(ref.path) ?? input.files.get(`${ARCHIVE_DIR}${ref.path}`) : undefined;
  if (!ref || text === undefined) return table;
  const headings = headingsOf(text);
  const heading = headings.find(h => h.anchor === ref.anchor);
  if (!heading) return table;
  const end = headings.find(h => h.line > heading.line && h.depth <= heading.depth)?.line ?? Infinity;
  const shape = g.code(group.project);
  const lines = proseLines(text);
  for (let i = heading.line; i < lines.length && i + 1 < end; i++) {
    const m = /^\| \[([^\]\s]+)\]\(<?([^)\s>]+)>?\) \|/.exec(lines[i]);
    if (!m || !shape.test(m[1])) continue;
    const [target, anchor = ''] = m[2].split(/#(.*)/s);
    const linked = posix.normalize(posix.join(posix.dirname(ref.path), decode(target)));
    (table.get(m[1]) ?? table.set(m[1], []).get(m[1])!).push({ line: i + 1, linked, anchor: decode(anchor) });
  }
  return table;
}

function decode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

// ---- one document ----

class Doc {
  readonly errors: { line: number; message: string }[] = [];
  constructor(
    readonly path: string,
    readonly kind: string,
    readonly data: Record<string, unknown>,
    readonly fm: FrontMatter,
    readonly input: FrontMatterInput,
    readonly f: Facts,
    readonly g: Grammar,
  ) {}

  error(message: string, line = 1): void {
    this.errors.push({ line, message });
  }

  /** Whether the file keeps history (a record or an ADR). */
  history(): boolean {
    const parts = this.path.split('/');
    return parts.includes('history') || parts.includes('decisions');
  }

  retiredExempt(): boolean {
    const parts = this.path.split('/');
    const name = parts.at(-1) ?? '';
    const exempt = parts.filter(x => RETIRED_EXEMPT.has(x) && !(x === 'proposals' && name.startsWith('kyto-')));
    return exempt.length > 0 || name.includes('id-migration');
  }

  taskRef(v: unknown, taskOnly = false): string | undefined {
    if (typeof v !== 'string') return `${shown(v)} is not a task or milestone ID`;
    for (const { project, ident } of this.g.idents) {
      const m = ident.exec(v);
      if (!m) continue;
      if (taskOnly && m[5] === undefined) return `${v} is a milestone, not a task`;
      if (this.f.defined.has(v)) return undefined;
      if (this.f.cancelled.has(v)) return this.history() ? undefined : `cancelled ID ${v} is named only in history and ADRs`;
      return `undefined ${project} stage ID ${v}`;
    }
    if (this.g.retired.some(r => r.test(v))) return this.retiredExempt() ? undefined : `retired ID ${v}`;
    if (taskOnly && !/\/T\d{2}$/.test(v)) return `${v} is not a task ID`;
    if (SYSTEM_ID.test(v)) return this.f.system.has(v) ? undefined : `undefined archived System ID ${v}`;
    if (CAS_ID.test(v)) return this.history() ? undefined : `archived CAS ID ${v} is named only in history and ADRs`;
    return `${shown(v)} is not a task or milestone ID`;
  }

  adrRef(v: unknown): string | undefined {
    const m = typeof v === 'string' ? ADR_REF.exec(v) : null;
    if (!m) return `${shown(v)} is not an ADR reference (ADR-NNNN)`;
    return this.f.adrs.has(Number(m[1])) ? undefined : `${v} does not exist`;
  }

  criterionRef(v: unknown): string | undefined {
    if (typeof v !== 'string' || v.split('#').length !== 2 || !CRITERION_KEY.test(v.split('#')[1])) return `${shown(v)} is not a criterion reference (task ID#Dn)`;
    return this.taskRef(v.split('#')[0], true);
  }

  /** One successor of a legacy document (ADR-0057 decision 4): a document of this repository, a file of another repository, a task or a finding. */
  successorRef(v: unknown): string | undefined {
    if (typeof v !== 'string') return `${shown(v)} is not a successor`;
    if (this.g.finding.test(v)) return undefined;
    if (this.g.idents.some(x => x.ident.test(v))) return this.taskRef(v, true);
    const m = this.g.artifact.exec(v);
    if (m) return m[1] !== 'casxi-build' && m[1] !== 'koine' || v.split(':', 1)[0].includes('@') ? undefined : `${shown(v)}: write files of this repository as repository paths`;
    if (exists(this.f, v)) return undefined;
    return `${shown(v)} is neither a document of this repository, repo:path, a task ID nor a finding ID`;
  }

  pattern(re: RegExp, what: string): (v: unknown) => string | undefined {
    return v => (typeof v === 'string' && re.test(v) ? undefined : `${shown(v)} is not ${what}`);
  }

  oneOf(values: readonly string[] | undefined): ((v: unknown) => string | undefined) | undefined {
    if (!values || values.length === 0) return undefined;
    return v => (typeof v === 'string' && values.includes(v) ? undefined : `${shown(v)} is not one of ${values.join(', ')}`);
  }

  list(key: string, value: unknown, item: (v: unknown) => string | undefined): void {
    if (!Array.isArray(value)) {
      this.error(`${key} must be a list`);
      return;
    }
    if (value.length === 0) this.error(`${key} is empty; a key without content is left out`);
    const seen: string[] = [];
    for (const entry of value) {
      const k = JSON.stringify(entry);
      if (seen.includes(k)) this.error(`${key} lists ${shown(entry)} twice`);
      seen.push(k);
      const message = item(entry);
      if (message) this.error(`${key}: ${message}`);
    }
  }

  scalar(key: string, value: unknown, item: ((v: unknown) => string | undefined) | undefined): void {
    const message = item?.(value);
    if (message) this.error(`${key}: ${message}`);
  }

  /**
   * A mapping of criterion keys to counts (`criteria_progress`, `denominators`); with `refs`, a key
   * may also be a criterion reference of a defined task (`<task>#Dn`: another task's count or
   * denominator, ADR-0081 decisions 7 and 9; 0.3's DD-205).
   */
  counter(key: string, value: unknown, positiveInt: boolean, refs = false): void {
    if (value === null || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length === 0) {
      this.error(`${key} must be a non-empty mapping of criterion keys${refs ? ' or references' : ''}`);
      return;
    }
    for (const [name, count] of Object.entries(value)) {
      if (refs && name.includes('#')) {
        const problem = this.criterionRef(name);
        if (problem) this.error(`${key}: ${problem}`);
      } else if (!CRITERION_KEY.test(name)) this.error(`${key}: ${shown(name)} is not a criterion key${refs ? ' or reference (task ID#Dn)' : ''}`);
      if (positiveInt) {
        if (!isInt(count) || count < 1) this.error(`${key}: ${name} must map to a positive integer`);
      } else {
        const m = typeof count === 'string' ? COUNT.exec(count) : null;
        if (!m || Number(m[1]) > Number(m[2]) || Number(m[2]) < 1) this.error(`${key}: ${name} must map to "k/n" with k at most n`);
      }
    }
  }

  /** criteria_reopened: a list of {task, after_batch, criteria}; each task is one of `tasks`. */
  reopened(value: unknown): void {
    if (!Array.isArray(value) || value.length === 0) {
      this.error('criteria_reopened must be a non-empty list');
      return;
    }
    const tasks = Array.isArray(this.data.tasks) ? this.data.tasks : [];
    const keys = [...(this.input.rules.reopenedKeys ?? [])].sort();
    for (const entry of value) {
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry) || Object.keys(entry).sort().join() !== keys.join()) {
        this.error(`criteria_reopened entry ${shown(entry)} needs exactly the keys ${keys.join(', ')}`);
        continue;
      }
      const e = entry as Record<string, unknown>;
      const problem = this.taskRef(e.task, true);
      if (problem) this.error(`criteria_reopened: ${problem}`);
      else if (!tasks.includes(e.task)) this.error(`criteria_reopened: ${String(e.task)} is not one of tasks`);
      if (!isInt(e.after_batch) || e.after_batch < 1) this.error('criteria_reopened: after_batch must be a positive integer');
      const criteria = e.criteria;
      if (!Array.isArray(criteria) || criteria.length === 0 || new Set(criteria.map(String)).size !== criteria.length
        || !criteria.every(k => typeof k === 'string' && CRITERION_KEY.test(k))) {
        this.error(`criteria_reopened: criteria ${shown(criteria)} must be distinct criterion keys (Dn)`);
      }
    }
  }
}

/** One value of a document that is not a template, against the field tables (scripts/check_metadata.py's check_value, less its four batch-3 branches). */
function checkValue(doc: Doc, key: string, value: unknown, codeProject: string | undefined): void {
  const { g, input } = doc;
  const commit = doc.pattern(g.commit, 'a commit reference (repo@sha)');
  const lists: Record<string, (v: unknown) => string | undefined> = {
    tasks: v => doc.taskRef(v),
    prs: doc.pattern(g.pr, 'a PR reference (repo#n)'),
    merges: commit,
    baseline: commit,
    adrs: v => doc.adrRef(v),
    decided_by: v => doc.adrRef(v),
    findings: doc.pattern(g.finding, 'a finding ID'),
    resolves: v => (typeof v === 'string' && (g.finding.test(v) || g.decision.test(v)) ? undefined : `${shown(v)} is neither a finding nor an owner-decision ID`),
    criteria_checked: doc.pattern(CRITERION_KEY, 'a criterion key (Dn)'),
    criteria: doc.pattern(CRITERION_KEY, 'a criterion key (Dn)'),
    projects: doc.oneOf(input.rules.projectKeys) ?? (() => undefined),
    delivers: v => doc.criterionRef(v),
    concludes: doc.pattern(g.decision, 'an owner-decision ID'),
    successor: v => doc.successorRef(v),
    codes: v => {
      const message = doc.pattern(g.code(codeProject), `a code of ${codeProject ?? 'a project'} (the code shapes of the project key table)`)(v);
      if (!message || typeof v !== 'string') return message;
      // A code of another group's code table: say whose (a document lists the codes of its own group).
      const owners = (input.rules.researchGroups ?? []).filter(o => o.project !== codeProject && codeTable(input, doc.f, g, o).has(v)).map(o => o.project);
      return owners.length > 0 ? `${message}; ${v} is a code of ${owners.join(', ')}, and a document lists the codes of its own group` : message;
    },
  };
  if (key in lists) doc.list(key, value, lists[key]);
  else if (key === 'date' || key === 'date_end') {
    if (!(doc.fm.dates ?? []).includes(key)) doc.error(`${key} must be an unquoted date YYYY-MM-DD`);
  } else if (key === 'task') doc.scalar(key, value, v => doc.taskRef(v));
  else if (key === 'batch' || key === 'criteria_unchecked') {
    if (!isInt(value) || value < 1) doc.error(`${key} must be a positive integer`);
  } else if (key === 'closes') {
    if (value !== true) doc.error('closes must be true');
  } else if (key === 'criteria_progress') doc.counter(key, value, false, true);
  // Another task's denominators are keyed by criterion reference in a plan change only (ADR-0081 decision 7).
  else if (key === 'denominators') doc.counter(key, value, true, doc.data.kind === 'plan-change');
  else if (key === 'status') doc.scalar(key, value, doc.oneOf(doc.kind === 'adr' ? input.rules.adrStatus?.read : input.rules.proposalStatus));
  else if (key === 'criteria_reopened') doc.reopened(value);
  else if (key === 'tag') doc.scalar(key, value, doc.pattern(g.tag, 'a tag reference (repo@tag)'));
  else if (key === 'commit') doc.scalar(key, value, commit);
  else if (key === 'sample') {
    if (!(typeof value === 'string' && value.trim() !== '')) doc.error('sample must be a non-empty string');
  } else if (key === 'event') doc.scalar(key, value, doc.oneOf(input.rules.sampleEvent?.read));
  else if (key === 'lifecycle') doc.scalar(key, value, doc.oneOf(input.rules.lifecycle?.read));
  else if (key === 'id') doc.scalar(key, value, doc.pattern(PROPOSAL_ID, 'a stable proposal ID'));
}

/** Strings and dates in a template value that are not placeholders. */
function concreteValues(g: Grammar, value: unknown, isDate: boolean): string[] {
  if (isDate && typeof value === 'string') return [value];
  if (typeof value === 'string') return g.concrete.test(value) ? [value] : [];
  if (Array.isArray(value)) return value.flatMap(v => concreteValues(g, v, false));
  if (value !== null && typeof value === 'object') return Object.values(value).flatMap(v => concreteValues(g, v, false));
  return [];
}

/** The codes of a domain document of a target group (ADR-0057 decisions 6 and 7; DD-149, DD-158). */
function checkCodes(doc: Doc, headings: readonly CodeHeading[], group: ResearchGroup): { line: number; message: string }[] {
  const out: { line: number; message: string }[] = [];
  const codes = doc.data.codes;
  if (!Array.isArray(codes)) return out;
  const { input, f, g } = doc;
  const path = originalPath(doc.path);
  const name = posix.basename(doc.path);
  const prefix = name.split('-', 1)[0].toUpperCase();
  const shape = g.code(group.project);
  const sections = headings
    .filter(h => h.depth === 2 || h.depth === 3)
    .map(h => ({ line: h.line, code: /^(\S+)(?: |$)/.exec(h.text)?.[1] ?? '', anchor: h.anchor }))
    .filter(s => shape.test(s.code));
  const listed = codes.filter((c): c is string => typeof c === 'string' && shape.test(c));
  const groups = input.rules.researchGroups ?? [];
  for (const code of listed) {
    if (new RegExp(`^${escape(prefix)}[0-9]{1,2}$`).test(code)) continue;
    const owners = groups.filter(o => o !== group && codeTable(input, f, g, o).has(code)).map(o => o.project);
    const other = owners.length > 0 ? `; ${code} is a code of ${owners.join(', ')}, and a document lists the codes of its own group` : '';
    out.push({ line: 1, message: `codes: ${code} is not a code of this document's domain ${prefix}${other}` });
  }
  const bodyCodes = sections.map(s => s.code);
  const seen = new Set<string>();
  for (const s of sections) {
    if (seen.has(s.code)) out.push({ line: s.line, message: `the body has a second code section ${s.code}` });
    else if (!listed.includes(s.code)) out.push({ line: s.line, message: `the code section ${s.code} is not listed in codes` });
    seen.add(s.code);
  }
  for (const code of listed) if (!bodyCodes.includes(code)) out.push({ line: 1, message: `codes lists ${code}, but the body has no code section ${code}` });
  const sameSet = new Set(listed).size === new Set(bodyCodes).size && listed.every(c => bodyCodes.includes(c));
  if (sameSet && listed.length === bodyCodes.length && listed.join() !== bodyCodes.join()) {
    out.push({ line: 1, message: `codes are listed in the order of the code sections: ${bodyCodes.join(', ')}` });
  }
  const ref = group.codeTable;
  if (!ref) return out;
  const table = codeTable(input, f, g, group);
  const section = new Map(sections.map(s => [s.code, s.anchor]));
  const where = `${ref.path}#${ref.anchor}`;
  for (const code of new Set(listed)) {
    const entries = table.get(code) ?? [];
    if (entries.length === 0) out.push({ line: 1, message: `codes: ${code} is missing from the code table of ${group.project} (${where})` });
    else if (entries.length > 1) out.push({ line: 1, message: `codes: the code table of ${group.project} lists ${code} ${entries.length} times (${entries.map(e => `${ref.path}:${e.line}`).join(', ')})` });
    else if (entries[0].linked !== path || entries[0].anchor !== section.get(code)) {
      out.push({ line: 1, message: `codes: the code table entry of ${code} (${ref.path}:${entries[0].line}) links ${entries[0].linked}#${entries[0].anchor}, not the section ${code} of this document` });
    }
  }
  for (const [code, entries] of table) {
    for (const e of entries) {
      if (e.linked === path && !listed.includes(code)) out.push({ line: 1, message: `the code table of ${group.project} (${ref.path}:${e.line}) links ${code} to this document, but codes does not list it` });
    }
  }
  return out;
}

/** The rules of the four kinds that depend on the place, the lead and other keys (ADR-0057). Returns the code errors apart. */
function checkFourKind(doc: Doc, text: string): { line: number; message: string }[] {
  const { data, input } = doc;
  const rules = input.rules;
  const path = originalPath(doc.path);
  const life = data.lifecycle;
  const categories = input.documents ? categoriesOf(path, input.documents) : [];
  const fallback = categories.length === 1 ? input.documents!.categories.find(r => r.key === categories[0])?.lifecycle : undefined;
  if (typeof life === 'string' && (rules.lifecycle?.read ?? []).includes(life) && life === fallback) doc.error(`lifecycle: ${life} is the default of the category ${doc.kind}; leave the key out`);
  if (life === 'legacy' && !('successor' in data)) doc.error('a legacy document names its successors in successor');
  if ('successor' in data && life !== 'legacy') doc.error('successor is given only with lifecycle: legacy');
  if (doc.kind !== 'research') return [];
  const groups = rules.researchGroups ?? [];
  const at = researchPlace(path, groups);
  if (at.role === 'unknown') {
    doc.error(`docs/research/${at.dir}/ is not a target group directory (${groups.map(x => x.dir.split('/')[2]).join(', ')}); a new group is added to the group table of ${METADATA_PAGE} first`);
    return [];
  }
  if (at.role === 'topical' && !('projects' in data)) doc.error('missing keys for topical research: projects');
  if (at.role !== 'topical' && 'projects' in data) doc.error('projects: the directory gives the project of target research; leave the key out');
  let codes: { line: number; message: string }[] = [];
  if (at.role === 'domain' && !('codes' in data)) doc.error('missing keys for a domain document of a target group: codes');
  else if (at.role === 'domain') codes = checkCodes(doc, headingsOf(text), at.group!);
  else if ('codes' in data) doc.error('codes is used only in the domain documents of the target groups (docs/research/<group>/)');
  const lead = leadLines(proseLines(text));
  const first = lead.find(l => l.text.trim() !== '');
  const stated = first ? DATE_LINE.exec(first.text) : null;
  if (stated && (doc.fm.dates ?? []).includes('date') && data.date !== stated[1]) doc.error(`date ${String(data.date)} differs from the date line (${stated[1]})`);
  const snapshots = [...new Set(lead.flatMap(l => [...l.text.matchAll(LEAD_COMMIT)].filter(m => !m[2]).map(m => m[1])))];
  const baseline = data.baseline;
  if (snapshots.length > 0 && baseline === undefined) doc.error(`missing baseline: the lead names the snapshot commits ${snapshots.join(', ')}`);
  if (Array.isArray(baseline)) {
    const written = new Set(baseline.filter((e): e is string => typeof e === 'string' && doc.g.commit.test(e)).map(e => e.split('@')[1]));
    const missing = snapshots.filter(s => !written.has(s));
    const extra = [...written].filter(s => !snapshots.includes(s)).sort();
    if (missing.length > 0) doc.error(`baseline lacks the snapshot commits of the lead: ${missing.join(', ')}`);
    if (extra.length > 0) doc.error(`baseline lists ${extra.join(', ')}, not a snapshot commit of the lead (a quotation repo@commit:path stays in the text)`);
  }
  return codes;
}

/** The kinds a document may have in its place (a template any). */
function allowedKinds(place: string, path: string, rules: MetadataRules): Set<string> {
  if (place === 'adr') return new Set(['adr']);
  if (place === 'proposal') return new Set(['proposal']);
  if (place === 'template') return new Set(['adr', 'proposal', ...(rules.recordSchemas?.keys() ?? []), ...(rules.fourKinds ?? [])]);
  if (place === 'record') {
    const kinds = [...(rules.recordSchemas?.keys() ?? rules.recordKinds ?? [])];
    return new Set(originalPath(path).split('/')[2] === 'maintenance' ? ['maintenance'] : kinds.filter(k => k !== 'maintenance'));
  }
  return new Set([place]);
}

/** The keys a kind allows; undefined when the rules do not give them (no value is checked then). */
function allowedKeys(kind: string, rules: MetadataRules): ReadonlySet<string> | undefined {
  if (kind === 'adr') return rules.adrKeys;
  if (kind === 'proposal') return rules.proposalKeys;
  if ((rules.fourKinds ?? []).includes(kind)) {
    const research = kind === 'research';
    return rules.docFields ? new Set(rules.docFields.filter(r => r.scopes.some(s => (research ? s.startsWith('research') : s === kind))).map(r => r.key)) : undefined;
  }
  return rules.recordSchemas?.get(kind);
}

// ---- the block, kinds and keys, the criteria line, paths, relations and size (batch 3) ----

/** The first file-name day for which records needed front matter (ADR-0042); earlier ones keep two legacy shapes. */
export const REQUIRED_FROM = '2026-11-13';
/** The first day of the context key of start records (ADR-0056). */
export const CONTEXT_FROM = '2026-11-19';
/** Records dated from this day on are measured (TS-19, ADR-0073). */
export const SIZE_FROM = '2026-12-02';
export const SIZE_WARNING = 8 * 1024;
export const SIZE_LIMIT = 16 * 1024;
/** At most this many context entries (ADR-0056). */
export const CONTEXT_LIMIT = 20;
const KEY_NAME = /^[a-z][a-z0-9_]*$/;
/** A plain (unquoted) scalar is an ASCII token: an identifier, reference, path, date or number. */
const PLAIN_TOKEN = /^[A-Za-z0-9_./@#:-]+$/;
/** The criteria line of TS-09 (docs/governance/metadata.md#批次记录; also what sources/records.ts reads). */
export const CHECKED_LINE = /^本批勾选：(D\d+(?:[、–]D\d+)*)(?=$|[。，；（ ])/;
export const UNCHECKED_LINE = /^本批未勾选（第 (\d+) 次）/;
/** What records before ADR-0042 sometimes say instead (REQUIRED_FROM), with criteria_unchecked. */
const LEGACY_UNCHECKED = '本批未勾选判据';
/** A stop record before ADR-0042 that ticked nothing may say so in this header bullet instead of a criteria line. */
const LEGACY_STOP_BULLET = /^- 已勾选判据：无(?=$|[。，；（ ])/;
const CONTEXT_OTHER = /^([a-z][a-z0-9-]*)(?:@([^:]*))?:(.+)$/s;
const CONTEXT_LINES = /:(\d+)(?:[-–](\d+))?$/;
const CONTEXT_ANCHOR = /^[^\s#]+$/;
const HEX_COMMIT = /^[0-9a-f]{7,40}$/;
const THIS_REPOSITORY = ['casxi-build', 'koine'];

type Coded = { code: string; line: number; message: string };

/** The day of a dated record's file name. */
function fileDay(path: string): string | undefined {
  const m = DATED_FILE.exec(posix.basename(path));
  return m ? `${m[1]}-${m[2]}-${m[3]}` : undefined;
}

const NODE_MESSAGES: Record<Exclude<BlockNode['what'], 'plain'>, string> = {
  alias: 'front matter uses a YAML alias',
  anchor: 'front matter uses a YAML anchor',
  tag: 'front matter uses a YAML tag',
  'nested-block-map': 'nested block mappings are not used; write a flow mapping where the field table allows one',
  'block-scalar': 'block scalars are not used; prose belongs in the body',
  'single-quoted': 'quote strings with double quotes',
  comment: 'front matter contains a YAML comment',
};

/** The front matter of a text and what is wrong with its writing, by the block alone; nobody changes them (lib/memory.ts). */
const readBlock = (block: string) => remember('front-matter', block, () => {
  const fm = splitFrontMatter(block);
  return { fm, problems: blockProblems(fm) };
});

/** Where front matter is written in a way docs/governance/metadata.md#块的写法 does not use (scripts/check_metadata.py's parse). */
function blockProblems(fm: FrontMatter): { line: number; message: string }[] {
  const raw = fm.raw ?? '';
  const out: { line: number; message: string }[] = [];
  raw.split('\n').forEach((l, i) => {
    for (const [token, what] of [['$', 'a dollar sign'], ['`', 'a backtick'], ['](', 'a Markdown link']] as const) {
      if (l.includes(token)) out.push({ line: i + 2, message: `front matter contains ${what}; prose belongs in the body` });
    }
  });
  if (fm.error === 'front matter is not a mapping') return [...out, { line: 2, message: 'front matter must be a mapping' }];
  if (fm.error) {
    const error = /^Map keys must be unique/.test(fm.error) ? `duplicate key (${fm.error})` : fm.error;
    return [...out, { line: fm.errorLine ?? 1, message: `front matter is not valid YAML: ${error}` }];
  }
  raw.split('\n').forEach((l, i) => {
    if (/^%/.test(l)) out.push({ line: i + 2, message: 'front matter uses a YAML directive' });
    if (/^\.\.\.(\s|$)/.test(l)) out.push({ line: i + 2, message: 'front matter uses a YAML documentend' });
  });
  for (const n of blockNodes(raw)) {
    if (n.what === 'plain') {
      if (!PLAIN_TOKEN.test(n.source ?? '')) out.push({ line: n.line, message: `'${n.source}' is not an ASCII token; write it in double quotes` });
    } else out.push({ line: n.line, message: NODE_MESSAGES[n.what] });
  }
  if (out.length > 0) return out;
  const bad = Object.keys(fm.data ?? {}).filter(k => !KEY_NAME.test(k));
  return bad.length > 0 ? [{ line: 2, message: `keys are ASCII snake_case: ${bad.map(k => `'${k}'`).join(', ')}` }] : [];
}

/** The text of the header bullet `- <label>：` (with its continuation lines) between the H1 and the first level-2 heading. */
function headerBullet(lines: readonly string[], label: string): string | undefined {
  let collected: string[] | undefined;
  let seenTitle = false;
  for (const line of lines) {
    if (line.startsWith('# ')) {
      seenTitle = true;
      continue;
    }
    if (!seenTitle) continue;
    if (line.startsWith('## ')) break;
    if (line.startsWith('- ')) {
      if (collected) break;
      if (line.startsWith(`- ${label}：`)) collected = [line];
    } else if (collected) collected.push(line);
  }
  return collected?.join('\n');
}

/** Whether an ADR's 后续变更 header bullet or closing section names ADR-`number`. */
function laterChangeNote(text: string, number: number): boolean {
  const bullet = headerBullet(proseLines(text), '后续变更') ?? '';
  const section = /^## 后续变更\s*$([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text);
  return `${bullet}${section ? section[1] : ''}`.includes(`ADR-${String(number).padStart(4, '0')}`);
}

/**
 * The lines after the block: an empty line, the criteria line and an empty line for the kinds of a
 * criteria line (those of `batch`), then the H1; else an empty line and the H1. The criteria line is
 * metadata.md#批次记录's, with its two legacy shapes for records dated before REQUIRED_FROM.
 */
function checkLayout(doc: Doc, place: string, text: string, size: number, criteria: boolean): Coded[] {
  const out: Coded[] = [];
  const lines = text.split(/\r?\n/);
  const after = lines.slice(size);
  const expected = criteria ? 4 : 2;
  const before = (fileDay(doc.path) ?? '9999') < REQUIRED_FROM;
  if (criteria && after[0] === '' && after.length > 1 && after[1].startsWith('# ') && doc.kind === 'stop' && place === 'record' && before
    && LEGACY_STOP_BULLET.test(headerBullet(proseLines(text), '已勾选判据') ?? '')) {
    if (doc.data.criteria_unchecked === undefined) out.push({ code: 'record-criteria-line', line: size + 1, message: 'the 已勾选判据：无 bullet stands for the criteria line only with criteria_unchecked' });
    return out;
  }
  if (after.length < expected || after[0] !== '' || !after[expected - 1].startsWith('# ')) {
    const layout = expected === 4 ? 'an empty line, the criteria line, an empty line and the title' : 'an empty line and the title';
    out.push({ code: criteria ? 'record-criteria-line' : 'front-matter-layout', line: size + 1, message: `the front matter is followed by ${layout}` });
    return out;
  }
  if (!criteria) return out;
  const line = after[1];
  const number = size + 2;
  const say = (message: string, at = number) => out.push({ code: 'record-criteria-line', line: at, message });
  if (after[2] !== '') say('the criteria line is followed by an empty line', number + 1);
  if (place === 'template') {
    if (!line.startsWith('本批勾选：') && !line.startsWith('本批未勾选')) say('the criteria line starts with 本批勾选： or 本批未勾选');
    return out;
  }
  const checked = doc.data.criteria_checked;
  const unchecked = doc.data.criteria_unchecked;
  const c = CHECKED_LINE.exec(line);
  if (c) {
    const keys: string[] = [];
    for (const part of c[1].split('、')) {
      const [first, last] = part.split('–');
      const low = Number(first.slice(1));
      const high = Number((last ?? first).slice(1));
      if (low > high) say(`invalid criteria range ${part}`);
      for (let n = low; n <= high; n++) keys.push(`D${n}`);
    }
    const ok = Array.isArray(checked) && checked.every(k => typeof k === 'string') && new Set(keys).size === keys.length
      && new Set(keys).size === new Set(checked).size && keys.every(k => checked.includes(k));
    if (!ok) say(`the criteria line ticks ${keys.join(', ')} but criteria_checked is ${shownList(checked)}`);
    return out;
  }
  const u = UNCHECKED_LINE.exec(line);
  if (u) {
    if (unchecked !== Number(u[1])) say(`the criteria line says 本批未勾选（第 ${u[1]} 次） but criteria_unchecked is ${shown(unchecked)}`);
    return out;
  }
  if (line.startsWith(LEGACY_UNCHECKED) && before && unchecked !== undefined) return out;
  say('the first line after the front matter is the criteria line: 本批勾选：Dk… or 本批未勾选（第 n 次） (TS-09)');
  return out;
}

const shownList = (v: unknown) => (Array.isArray(v) ? `[${v.map(shown).join(', ')}]` : shown(v));

/** One entry of a start record's context (ADR-0056 decisions 2 and 3, ADR-0070 decision 4); `files` are those of the record's commit (DD-194). */
function contextRef(doc: Doc, v: unknown, files: PathSet): string | undefined {
  if (typeof v !== 'string') return `${shown(v)} is not a context entry (a repository path or repo@commit:path, as a string)`;
  const hash = v.indexOf('#');
  const target0 = hash === -1 ? v : v.slice(0, hash);
  const anchor = hash === -1 ? undefined : v.slice(hash + 1);
  if (anchor !== undefined && !CONTEXT_ANCHOR.test(anchor)) return `${shown(v)}: the anchor after # is a heading anchor without spaces`;
  let target = target0;
  const lines = CONTEXT_LINES.exec(target);
  if (lines) {
    if (anchor !== undefined) return `${shown(v)}: an entry names lines or a section, not both`;
    const first = Number(lines[1]);
    const last = Number(lines[2] ?? lines[1]);
    if (first < 1 || last < first) return `${shown(v)}: the lines are a line number or an ascending range`;
    target = target.slice(0, lines.index);
  }
  const other = CONTEXT_OTHER.exec(target);
  let path: string;
  if (other) {
    const [, repo, commit, p] = other;
    path = p;
    if (!(doc.input.rules.repoKeys ?? []).includes(repo)) return `${shown(v)}: ${repo} is not a repository key`;
    if (THIS_REPOSITORY.includes(repo) && !lines) return `${shown(v)}: write files of this repository as repository paths; pin a commit only to name lines`;
    if (commit === undefined) {
      return THIS_REPOSITORY.includes(repo) ? `${shown(v)}: write lines of this repository's file as ${repo}@commit:path:lines` : `${shown(v)}: write another repository's file as repo@commit:path`;
    }
    if (!HEX_COMMIT.test(commit)) return `${shown(v)}: the commit is 7–40 lowercase hexadecimal digits`;
    const baseline = doc.data.baseline;
    if (!Array.isArray(baseline) || !baseline.includes(`${repo}@${commit}`)) return `${shown(v)}: ${repo}@${commit} is not one of baseline`;
    if (path.startsWith('/') || path.split('/').includes('..') || path.endsWith('/')) return `${shown(v)}: the path is a file path inside ${repo}`;
    if (THIS_REPOSITORY.includes(repo) && !existsIn(files, path)) return `${shown(v)}: ${path} is not an existing file of this repository`;
  } else {
    path = target;
    if (path.startsWith('/') || path.split('/').includes('..')) return `${shown(v)} is not a path inside this repository`;
    if (path.endsWith('/')) return `${shown(v)} names a directory; list its files`;
    if (lines) return `${shown(v)}: write lines of this repository's file as koine@commit:path:lines, the commit one of baseline`;
    if (!existsIn(files, path)) return `${shown(v)} is not an existing file of this repository`;
  }
  if (anchor !== undefined && !path.endsWith('.md')) return `${shown(v)}: anchors are used only with Markdown files`;
  return undefined;
}

/** One artifact: another repository's file, a file of this repository pinned to a commit, or a path of this repository in `files`. */
function artifactRef(doc: Doc, v: unknown, files: PathSet): string | undefined {
  if (typeof v !== 'string') return `${shown(v)} is not an artifact reference`;
  const m = doc.g.artifact.exec(v);
  if (m) return !THIS_REPOSITORY.includes(m[1]) || v.split(':', 1)[0].includes('@') ? undefined : `${shown(v)}: write files of this repository as repository paths`;
  return existsIn(files, v) ? undefined : `${shown(v)} is neither repo@sha:path, repo:path nor an existing file of this repository`;
}

/** relations: a non-empty list of flow mappings {type, adr, part} (the ADR key table and T21). */
function checkRelations(doc: Doc, value: unknown, template: boolean, number: number | undefined): string[] {
  const out: string[] = [];
  const rules = doc.input.rules;
  if (!Array.isArray(value) || (value.length === 0 && !template)) return ['relations must be a non-empty list'];
  const keys = rules.relationKeys;
  for (const entry of value) {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      out.push('relations: each entry is a flow mapping {type, adr, part}');
      continue;
    }
    const e = entry as Record<string, unknown>;
    if (keys) {
      const unknown = Object.keys(e).filter(k => !keys.all.has(k)).sort();
      if (unknown.length > 0) out.push(`relations: unknown keys ${unknown.join(', ')}`);
      if (!keys.required.every(k => k in e)) out.push(`relations: each entry has ${keys.required.join(' and ')}`);
    }
    if (template) continue;
    if ('type' in e && rules.adrRelationTypes && !(typeof e.type === 'string' && rules.adrRelationTypes.has(e.type))) out.push(`relations: ${shown(e.type)} is not a relation type`);
    if ('adr' in e) {
      const problem = doc.adrRef(e.adr);
      if (problem) out.push(`relations: ${problem}`);
      else if (Number(String(e.adr).slice(4)) === number) out.push('relations: an ADR does not relate to itself');
    }
    if ('part' in e && !(typeof e.part === 'string' && e.part.trim() !== '')) out.push('relations: part is a non-empty string');
  }
  return out;
}

/**
 * The keys the spec gives a template's kind, which its head shows (koine/0.3/A03/T00 D4): a record kind's keys of the
 * table of keys by kind (T24) and the keys it requires (T22's 必填的键, `date` included), the common keys (T23) aside; all
 * the keys of the ADR (T19) and proposal (T20) key tables; all the fields of the four kinds (T25, the one template of
 * the four). Undefined when the rules do not give them.
 */
export function templateKeys(kind: string, rules: MetadataRules): ReadonlySet<string> | undefined {
  if (kind === 'adr') return rules.adrKeys;
  if (kind === 'proposal') return rules.proposalKeys;
  if ((rules.fourKinds ?? []).includes(kind)) return rules.docFields && new Set(rules.docFields.map(f => f.key));
  if (!rules.recordSchemas?.has(kind) || !rules.kindKeys) return undefined;
  return new Set(['kind', ...(rules.kindKeys.get(kind) ?? []), ...(rules.requiredKeys?.get(kind) ?? [])]);
}

/**
 * A template against the spec (koine/0.3/A03/T00 D4, inventory no 38–47), as far as tools read its layout (设计定, batch
 * 3): the YAML block, the kind, the keys the kind allows and requires, the criteria line and the title are judged above
 * as for any template; here
 * - `template-keys`: the head lacks a key `templateKeys` gives its kind (a template shows each key of its kind; the
 *   writer deletes the ones without content);
 * - `template-layout`: its kind's 模板 cell of the kind table (T22) links another template or none, or a kind's cell links
 *   this template while its head's kind is none of those that link it; a single record's template without its section
 *   冻结 once, and the next heading of level 1 or 2 after it the second section's first heading (the extractor, the gate,
 *   the slice and `record new` split a single record there: shared/single.ts). A kind table whose 模板 cells link no
 *   template at all (a page with its links written as text, as the invented repositories of the tests commit it,
 *   tests/lib/spec-setup.ts `withoutLinksOut`) gives nothing to compare, and the cells are not judged.
 * The other headings, the lists and the prose are guidance for people and not judged (ADR-0083 decision 3's "照开工记录
 * 模板的各项" is not read as the same headings: the single record's template merges 预算 and 停止条件).
 */
export function templateProblems(path: string, kind: string, data: Readonly<Record<string, unknown>>, text: string, rules: MetadataRules): Coded[] {
  const out: Coded[] = [];
  const want = templateKeys(kind, rules);
  const missing = want ? [...want].filter(k => !(k in data)).sort() : [];
  if (missing.length > 0) out.push({ code: 'template-keys', line: 1, message: `the head lacks ${missing.join(', ')}, which ${METADATA_PAGE} gives kind ${kind}: a template shows each key of its kind` });
  const templates = rules.recordTemplates?.size ? rules.recordTemplates : undefined;
  if (templates && rules.recordSchemas?.has(kind)) {
    const linked = templates.get(kind);
    if (linked !== path) out.push({ code: 'template-layout', line: 1, message: `kind ${kind}'s 模板 cell in ${METADATA_PAGE}'s kind table links ${linked ?? 'no template'}, not this one` });
  }
  const linking = templates ? [...templates].filter(([, p]) => p === path).map(([k]) => k) : [];
  if (linking.length > 0 && !linking.includes(kind)) out.push({ code: 'template-layout', line: 1, message: `${METADATA_PAGE}'s kind table links this template for ${linking.join(', ')}, but its head's kind is ${kind}` });
  if (kind === 'single') {
    const lines = text.split(/\r?\n/);
    const at = lines.flatMap((l, i) => (l === FREEZE_HEADING ? [i] : []));
    const say = (message: string, line: number) => out.push({ code: 'template-layout', line, message });
    if (at.length !== 1) say(`the single record's template has the heading ${FREEZE_HEADING} ${at.length === 0 ? 'nowhere' : `${at.length} times`}; once, where the tools split the record (shared/single.ts)`, at.length > 1 ? at[1] + 1 : 1);
    else {
      // The section runs to the next heading of level 1 or 2 (shared/single.ts sectionLines); the second section starts there.
      const next = lines.findIndex((l, i) => i > at[0] && /^#{1,2} /.test(l));
      if (next === -1 || lines[next] !== SECOND_HEADING) say(`the section ${FREEZE_HEADING.slice(3)} of the single record's template is followed by ${next === -1 ? 'no heading' : lines[next]}, not ${SECOND_HEADING} (the first heading of the second section, which record new --complete writes)`, next === -1 ? at[0] + 1 : next + 1);
    }
  }
  return out;
}

/** The kind, keys and layout of one document with front matter, its batch-3 values, and the rules of its place. */
function checkDocument(doc: Doc, place: string, text: string, size: number, files: PathSet): Coded[] {
  const out: Coded[] = [];
  const say = (code: string, message: string, line = 1) => out.push({ code, line, message });
  const { data, kind } = doc;
  const rules = doc.input.rules;
  const template = place === 'template';
  const allowed = allowedKeys(kind, rules);
  if (allowed) {
    const unknown = Object.keys(data).filter(k => k !== 'kind' && !allowed.has(k)).sort();
    if (unknown.length > 0) say('front-matter-key', `unknown keys for kind ${kind}: ${unknown.join(', ')}`);
  }
  // A single record in its draft stage: its start side only (no close side's required key, no criteria line yet).
  const draft = place === 'record' && draftStage(data);
  const closeSide = new Set<string>(draft ? CLOSE_SIDE_REQUIRED : []);
  const required = rules.requiredKeys?.get(kind);
  if (required) {
    const missing = [...required].filter(k => !(k in data) && !closeSide.has(k)).sort();
    if (missing.length > 0) say('front-matter-required', `missing keys for kind ${kind}: ${missing.join(', ')}`);
  }
  const criteria = (rules.batchKinds ?? new Set()).has(kind) && !draft;
  if (criteria) {
    const present = ['criteria_checked', 'criteria_unchecked'].filter(k => k in data);
    if (present.length !== 1 && !(template && present.length > 0)) say('front-matter-key', 'exactly one of criteria_checked and criteria_unchecked is given (TS-09)');
  }
  out.push(...checkLayout(doc, place, text, size, criteria));
  const number = place === 'adr' ? Number(posix.basename(doc.path).slice(0, 4)) : undefined;
  if (template) {
    if ('relations' in data) for (const m of checkRelations(doc, data.relations, true, number)) say('adr-later-change', m);
    out.push(...templateProblems(doc.path, kind, data, text, rules));
    return out;
  }
  const keep = (key: string) => key in data && (!allowed || allowed.has(key));
  const list = (key: string, code: string | ((message: string) => string), item: (v: unknown) => string | undefined) => {
    const before = doc.errors.length;
    doc.list(key, data[key], item);
    for (const e of doc.errors.splice(before)) say(typeof code === 'string' ? code : code(e.message), e.message, e.line);
  };
  // A path of this repository that does not exist (where DD-194 reads it) is front-matter-path; the shape of a value front-matter-value.
  const path = (message: string) => (/(?:is not|nor) an existing file/.test(message) ? 'front-matter-path' : 'front-matter-value');
  if (keep('artifacts')) list('artifacts', path, v => artifactRef(doc, v, files));
  if (keep('basis')) list('basis', path, v => (typeof v === 'string' && existsIn(files, v) ? undefined : `${shown(v)} is not an existing file`));
  if (keep('context')) {
    list('context', 'record-context', v => contextRef(doc, v, files));
    if (Array.isArray(data.context) && data.context.length > CONTEXT_LIMIT) say('record-context', `context lists ${data.context.length} entries; at most ${CONTEXT_LIMIT}`);
  }
  if (keep('relations')) for (const m of checkRelations(doc, data.relations, false, number)) say('adr-later-change', m);
  const dates = doc.fm.dates ?? [];
  if (place === 'record') {
    const day = fileDay(doc.path)!;
    if (dates.includes('date') && data.date !== day) say('front-matter-value', `date must be the file name's date ${day}`);
    if (dates.includes('date') && dates.includes('date_end') && String(data.date_end) <= String(data.date)) say('front-matter-value', 'date_end is later than date');
    if (kind === 'start' && 'context' in data && day < CONTEXT_FROM) say('record-context', `context is used in start records dated ${CONTEXT_FROM} or later; earlier ones are not backfilled (ADR-0056)`);
  }
  if (kind === 'adr') {
    const stated = /\d{4}-\d{2}-\d{2}/.exec(headerBullet(proseLines(text), '日期') ?? '');
    if (!stated) say('front-matter-value', 'the ADR has no 日期 header bullet with a date');
    else if (dates.includes('date') && data.date !== stated[0]) say('front-matter-value', `date ${String(data.date)} differs from the 日期 bullet (${stated[0]})`);
  }
  if (kind === 'proposal') {
    if (data.status === 'decided' && !(Array.isArray(data.decided_by) && data.decided_by.length > 0)) say('front-matter-value', 'a decided proposal names the ADRs in decided_by');
    if (Array.isArray(data.decided_by) && data.decided_by.length > 0 && data.status !== 'decided' && data.status !== 'superseded') say('front-matter-value', 'decided_by is given only for decided or superseded proposals');
    if (('batch' in data || 'criteria' in data) && !('task' in data)) say('front-matter-value', 'batch and criteria are given only with task');
  }
  return out;
}

/** How the size finding names a single record's two parts (review 1 R1-7: each a phrase of its own). */
const SINGLE_PARTS = {
  frozen: 'the single record\'s section 冻结',
  rest: 'the rest of the single record (its head, the criteria line, the title and the other sections)',
} as const;

/**
 * The size of a dated record (TS-19, ADR-0073): from SIZE_FROM on, more than SIZE_LIMIT bytes is an error, more than
 * SIZE_WARNING an info (the warning of the rule does not block a merge). A single record's two parts are counted
 * apart (ADR-0083 decision 17; metadata.md 体量): its section 冻结, and the rest with the YAML head, the criteria line
 * and the other headings; one without a section 冻结 is counted whole. Each part over a limit is one finding.
 */
function recordSizes(path: string, text: string, kind: unknown): { level: Diagnostic['level']; part?: string; size: number }[] {
  const day = fileDay(path);
  if (!day || day < SIZE_FROM) return [];
  const parts = kind === 'single' ? partSizes(text) : undefined;
  const sizes: [string | undefined, number][] = parts
    ? [[SINGLE_PARTS.frozen, parts.frozen], [SINGLE_PARTS.rest, parts.rest]]
    : [[undefined, Buffer.byteLength(text, 'utf8')]];
  const out: { level: Diagnostic['level']; part?: string; size: number }[] = [];
  for (const [part, size] of sizes) {
    const level = size > SIZE_LIMIT ? 'error' : size > SIZE_WARNING ? 'info' : undefined;
    if (level) out.push({ level, ...(part ? { part } : {}), size });
  }
  return out;
}

/**
 * The records the size check names, one line each as the run's log writes them (`path: N bytes`, with
 * the level when it is an error), so that the rule's warning above 8 KiB shows which record in the
 * logs of sync and ci-extract (TS-19, OD-D237), though the diagnostic is info.
 */
export function recordSizeLines(diagnostics: readonly Diagnostic[]): string[] {
  // A single record's part (recordSizes): which of the two.
  const part = (m: string) => (m.includes(`${SINGLE_PARTS.frozen} has `) ? ' (section 冻结)' : m.includes(`${SINGLE_PARTS.rest} has `) ? ' (the rest)' : '');
  return diagnostics.filter(d => d.code === 'record-size')
    .map(d => `${d.src?.path ?? '?'}: ${/has (\d+) bytes/.exec(d.message)?.[1] ?? '?'} bytes${part(d.message)}${d.level === 'error' ? ' (error, more than 16 KiB)' : ''}`)
    .sort();
}

/**
 * The checks of front matter (docs/governance/metadata.md) of every Markdown file of `input.files`
 * outside atlas/ and node_modules (scripts/check-docs.py's documents).
 */
export function checkFrontMatter(input: FrontMatterInput, ctx: ParseCtx): Diagnostic[] {
  const rules = input.rules;
  const out: Diagnostic[] = [];
  const g = grammar(rules, input.spec ?? tableSpec());
  const f = facts(input, g);
  const fourKinds = rules.fourKinds ?? [];
  const records: Doc[] = [];
  const adrs: { doc: Doc; number: number }[] = [];
  const at = (path: string, line: number) => ctx.src(path, line);
  const push = (level: Diagnostic['level'], code: string, path: string, line: number, message: string) =>
    out.push(diag(level, code, `${path}:${line}: ${message}`, at(path, line)));
  for (const path of [...input.files.keys()].sort()) {
    if (path.startsWith('atlas/') || path.split('/').includes('node_modules')) continue;
    const text = input.files.get(path)!;
    let place: string = location(path);
    if (place === 'other') place = fourKindPlace(path, input.documents, fourKinds) ?? 'other';
    const span = frontMatterSpan(text);
    if (!span) {
      const first = text.split(/\r?\n/)[0];
      if (span === null) push('error', 'front-matter-invalid', path, 1, 'unclosed front matter');
      else if (first !== '---' && first.replace(/^﻿/, '') === '---') push('error', 'front-matter-invalid', path, 1, 'front matter starts at line 1 without a byte-order mark');
      else if (text.split(/\r?\n/).find(l => l.trim() !== '') === '---') push('error', 'front-matter-invalid', path, 1, 'front matter starts at line 1; nothing precedes it');
      else {
        const adr = place === 'adr' && Number(posix.basename(path).slice(0, 4)) >= (input.adrRequiredFrom ?? ADR_REQUIRED_FROM);
        if (adr || place === 'proposal' || place === 'record' || place === 'template') {
          out.push(diag('error', 'front-matter-required', `${path}: missing front matter (ADR-0042; see ${METADATA_PAGE})`, at(path, 1)));
        } else if (fourKinds.includes(place)) {
          out.push(diag('error', 'front-matter-required', `${path}: missing front matter (ADR-0057; see ${METADATA_PAGE}#哪里必需)`, at(path, 1)));
        }
      }
      continue;
    }
    if (place === 'alias') {
      out.push(diag('error', 'front-matter-place', `${path}: the historical decision alias carries no front matter`, at(path, 1)));
      continue;
    }
    if (place === 'frozen') {
      out.push(diag('error', 'front-matter-place', `${path}: frozen material carries no front matter (docs/governance/documents.md#冻结清单, ADR-0055)`, at(path, 1)));
      continue;
    }
    // Without the category table no page can be placed among the four kinds (documents-rules-missing says
    // so): a page outside the other places is not judged then.
    if (place === 'other' && !input.documents) continue;
    if (place === 'other') {
      out.push(diag('error', 'front-matter-place', `${path}: front matter is used only in ADRs, proposals other than cas-*.md, dated records in progress/history/{${recordDirs().join(',')}}/, templates and research, architecture, governance and product pages that are not frozen (${METADATA_PAGE})`, at(path, 1)));
      continue;
    }
    const { fm, problems } = readBlock(text.slice(0, span.bodyStart));
    for (const p of problems) push('error', 'front-matter-invalid', path, p.line, p.message);
    if (problems.length > 0 || !fm.data) continue;
    const kind = fm.data.kind;
    if (kind === undefined) {
      push('error', 'front-matter-kind', path, 1, 'front matter has no kind');
      continue;
    }
    const kinds = allowedKinds(place, path, rules);
    if (typeof kind !== 'string' || !kinds.has(kind)) {
      push('error', 'front-matter-kind', path, 1, `kind ${shown(kind)} is not used here; expected ${[...kinds].sort().join(', ')}`);
      continue;
    }
    const doc = new Doc(path, kind, fm.data, fm, input, f, g);
    const files = input.treeAt?.(path) ?? f.allPaths;
    const coded = checkDocument(doc, place, text, span.endLine, files);
    const four = fourKinds.includes(kind);
    const code = place === 'template' ? 'template-front-matter' : four ? 'doc-front-matter-value' : 'front-matter-value';
    let codeErrors: { line: number; message: string }[] = [];
    let reopened: { line: number; message: string }[] = [];
    if (place === 'template') {
      for (const [key, value] of Object.entries(fm.data)) {
        for (const found of concreteValues(g, value, (fm.dates ?? []).includes(key))) doc.error(`${key}: template values are placeholders, not concrete identifiers: ${shown(found)}`);
        if (key === 'context' && Array.isArray(value)) {
          for (const entry of value) if (typeof entry === 'string' && PATH_LIKE.test(entry) && !g.concrete.test(entry)) doc.error(`context: template values are placeholders, not paths: ${shown(entry)}`);
        }
      }
    } else {
      const keys = allowedKeys(kind, rules);
      const project = four && kind === 'research' ? researchPlace(originalPath(path), rules.researchGroups ?? []).group?.project : undefined;
      for (const key of Object.keys(fm.data).sort()) {
        if (key === 'kind' || (keys && !keys.has(key))) continue;
        if (key === 'criteria_reopened') {
          const before = doc.errors.length;
          checkValue(doc, key, fm.data[key], project);
          reopened = doc.errors.splice(before);
        } else checkValue(doc, key, fm.data[key], project);
      }
      if (four) codeErrors = checkFourKind(doc, text);
    }
    for (const e of coded) push('error', e.code, path, e.line, e.message);
    for (const e of doc.errors) push('error', code, path, e.line, e.message);
    for (const e of codeErrors) push('error', 'research-code-unmatched', path, e.line, e.message);
    for (const e of reopened) push('error', 'record-criteria-reopened', path, e.line, e.message);
    const errors = coded.length + doc.errors.length + codeErrors.length + reopened.length;
    if (place === 'record') {
      records.push(Object.assign(doc, { valueErrors: doc.errors.length + reopened.length }));
      for (const { level, part, size } of recordSizes(path, text, kind)) {
        const what = `${part ?? 'the record'} has ${size} bytes`;
        const counted = part ? ', the two parts counted apart (ADR-0083 decision 17)' : '';
        push(level, 'record-size', path, 1, `${what}, more than ${level === 'error' ? `${SIZE_LIMIT} (16 KiB)` : `${SIZE_WARNING} (8 KiB)`}${counted}; write one line of evidence per criterion, move long tables and frozen lists to a data file under progress/data/ and leave run details to the PR (TS-19, ADR-0073; ${METADATA_PAGE}#历史记录)`);
      }
    }
    if (kind === 'adr' && errors === 0) adrs.push({ doc, number: Number(posix.basename(path).slice(0, 4)) });
  }
  // The notes of the relations that require one (T21): the related ADR's 后续变更 names the relating ADR (D4; inference list item 21).
  const noted = rules.notedRelations ?? new Set<string>();
  const adrText = new Map<number, string>();
  for (const [p, t] of input.files) {
    const m = p.startsWith('docs/decisions/') && p.split('/').length === 3 ? ADR_FILE.exec(posix.basename(p)) : null;
    if (m && posix.basename(p) !== DECISION_ALIAS) adrText.set(Number(m[1]), t);
  }
  for (const { doc, number } of adrs) {
    for (const entry of Array.isArray(doc.data.relations) ? doc.data.relations as Record<string, unknown>[] : []) {
      const target = Number(String(entry.adr).slice(4));
      const text = adrText.get(target);
      if (typeof entry.type !== 'string' || !noted.has(entry.type) || text === undefined || laterChangeNote(text, number)) continue;
      const own = `ADR-${String(number).padStart(4, '0')}`;
      push('error', 'adr-later-change', doc.path, 1, `${String(entry.adr)} has no 后续变更 note naming ${own} (${entry.type}); add the note to its 后续变更 bullet in the same PR`);
    }
  }
  out.push(...reopenedCriteria(records, rules, ctx));
  return out;
}

/**
 * Across records (MD-19): a plan change reopens only criteria a record of the task up to after_batch
 * checked, and once the task has a close record every reopened criterion was checked again by a later
 * batch. Batch numbers order a task's records; a plan change with errors here is not checked.
 */
function reopenedCriteria(records: (Doc & { valueErrors?: number })[], rules: MetadataRules, ctx: ParseCtx): Diagnostic[] {
  const ticking = rules.batchKinds ?? new Set<string>();
  const ticks = new Map<string, { batch: number; checked: Set<string>; closes: boolean }[]>();
  for (const d of records) {
    const { task, batch, criteria_checked: checked } = d.data;
    if (!ticking.has(d.kind) || typeof task !== 'string' || !isInt(batch)) continue;
    const list = ticks.get(task) ?? ticks.set(task, []).get(task)!;
    list.push({ batch, checked: new Set(Array.isArray(checked) ? checked.filter((k): k is string => typeof k === 'string') : []), closes: d.kind === 'close' });
  }
  const out: Diagnostic[] = [];
  for (const d of records) {
    if (d.kind !== 'plan-change' || (d.valueErrors ?? 0) > 0 || !Array.isArray(d.data.criteria_reopened)) continue;
    const say = (message: string) => out.push(diag('error', 'record-criteria-reopened', `${d.path}:1: ${message}`, ctx.src(d.path, 1)));
    for (const entry of d.data.criteria_reopened as { task: string; after_batch: number; criteria: string[] }[]) {
      const own = ticks.get(entry.task) ?? [];
      if (!own.some(t => t.batch === entry.after_batch)) {
        say(`criteria_reopened: ${entry.task} has no batch ${entry.after_batch} record`);
        continue;
      }
      for (const key of entry.criteria) {
        if (!own.some(t => t.batch <= entry.after_batch && t.checked.has(key))) say(`criteria_reopened: no record of ${entry.task} up to batch ${entry.after_batch} checked ${key}`);
        else if (own.some(t => t.closes) && !own.some(t => t.batch > entry.after_batch && t.checked.has(key))) {
          say(`criteria_reopened: ${entry.task} is closed, but ${key}, reopened after batch ${entry.after_batch}, was not checked again by a later batch`);
        }
      }
    }
  }
  return out;
}

/** The checks at the commit of the run: koine's Markdown files, the rules of metadata.md and the category table; none on a head read as history. */
export async function extractFrontMatter(ctx: ExtractCtx): Promise<Part> {
  const part = emptyPart();
  // A head read as history (before the spec) was checked by the checker of its time.
  if (historyRun()) return part;
  const [{ rules }, documents] = await Promise.all([readMetadataRules(ctx), readDocumentRules(ctx)]);
  if (!rules) return part;
  const paths = await ctx.snap.listMarkdown();
  const texts = await Promise.all(paths.map(p => ctx.snap.readText(p)));
  const files = new Map<string, string>();
  paths.forEach((p, i) => {
    if (texts[i] !== undefined) files.set(p, texts[i]!);
  });
  const allPaths = new Set(await ctx.snap.list());
  const trees = await committedTrees(ctx, files);
  part.diagnostics.push(...checkFrontMatter({ files, rules, ...(documents.rules ? { documents: documents.rules } : {}), allPaths, treeAt: p => trees.get(p) }, ctx));
  return part;
}

/** The raw block of a text's front matter, or undefined. */
function blockOf(text: string | undefined): string | undefined {
  const span = text === undefined ? undefined : frontMatterSpan(text);
  return span ? text!.slice(span.rawStart, span.rawEnd) : undefined;
}

/** The keys whose paths of this repository must exist (DD-194, OD-D254). */
const PATH_KEYS = ['artifacts', 'basis', 'context'] as const;

/** The values of the three path keys of a front matter block, as one comparable text (the block itself when it does not parse). */
function pathKeys(block: string | undefined): string | undefined {
  if (block === undefined) return undefined;
  const data = splitFrontMatter(`---\n${block}---\n`).data;
  return data ? JSON.stringify(PATH_KEYS.map(k => data[k] ?? null)) : block;
}

/**
 * DD-194 as OD-D254 reads it: for each document whose front matter names paths (artifacts, basis,
 * context), the files of koine at the commit of the first-parent history read that last changed one
 * of these three keys, or added the document when none did. The history is walked from the newest
 * commit back, following a rename to the old path; a change of other keys (a backfill of
 * criteria_checked, an ADR's status) does not move the commit. A document whose three keys in the
 * working tree read differ from those committed at HEAD, or that is not committed, is judged in the
 * working tree (no entry).
 */
async function committedTrees(ctx: ExtractCtx, files: ReadonlyMap<string, string>): Promise<Map<string, PathSet>> {
  const out = new Map<string, PathSet>();
  const wanted = [...files].filter(([, t]) => /^(artifacts|basis|context):/m.test(blockOf(t) ?? '')).map(([p]) => p);
  if (wanted.length === 0) return out;
  const log = await firstParentHistory(ctx);
  // By path, the changes that leave a file there, newest first, at most one of a commit, each with its commit's index in the log.
  const changes = new Map<string, { at: number; change: GitChange }[]>();
  for (let at = log.length - 1; at >= 0; at--) {
    for (const change of log[at].changes) {
      if (change.status === 'D') continue;
      const list = changes.get(change.path) ?? [];
      if (list.at(-1)?.at !== at) list.push({ at, change });
      changes.set(change.path, list);
    }
  }
  const keysOf = new Map<string, Promise<string | undefined>>();
  const keys = (sha: string) => {
    if (sha === ZERO_SHA) return Promise.resolve(undefined);
    let k = keysOf.get(sha);
    if (!k) keysOf.set(sha, k = ofBlob('path-keys', sha, () => ctx.build.readBlob(sha, true), t => pathKeys(blockOf(t))));
    return k;
  };
  /** The index in the log of the commit the document at `path` is judged at. */
  const judgedAt = async (path: string): Promise<number | undefined> => {
    let from = path, before = log.length;
    for (;;) {
      const next = changes.get(from)?.find(x => x.at < before);
      if (!next) return undefined;
      const { at, change } = next;
      if (change.status === 'A' || change.status === 'C' || await keys(change.blob) !== await keys(change.oldBlob)) return at;
      if (change.oldPath) from = change.oldPath;
      before = at;
    }
  };
  // The files at a commit come from the log up to the last commit whose changes it gives in full: a branch that merged
  // main in is replayed after K without what main changed (lib/history.ts), and the files of its commits are git's.
  const inFull = ctx.branch?.mergesMain ? log.findIndex(c => c.sha === ctx.branch!.base) : log.length - 1;
  const along = filesAlong(log);
  const trees = new Map<string, Promise<PathSet>>();
  const tree = (sha: string) => {
    let t = trees.get(sha);
    if (!t) trees.set(sha, t = ctx.build.lsTree(sha).then(es => new Set(es.map(e => e.path))));
    return t;
  };
  await Promise.all(wanted.map(async path => {
    if (ctx.snap.worktree) {
      const committed = await ctx.build.readFile(ctx.buildHead, path);
      if (committed === undefined || pathKeys(blockOf(committed)) !== pathKeys(blockOf(files.get(path)))) return;
    }
    const at = await judgedAt(path);
    if (at !== undefined) out.set(path, at <= inFull ? along(at) : await tree(log[at].sha));
  }));
  return out;
}
