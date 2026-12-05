// The checks of front matter that koine/0.3/A01/T00 batch 2 moved from scripts/check_metadata.py
// (docs/governance/metadata.md, ADR-0042, ADR-0057; the port map
// progress/data/koine-0.3/a01-t00-port-map.tsv names each Python function and test and where it went):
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
//   and a context entry is no path.
// - The four kinds (`doc-front-matter-value`, `research-code-unmatched`, error): lifecycle and successor,
//   the place of research, the date line and snapshot commits of the lead, and the `codes` of a domain
//   document against its code sections and the code table its group's 代码表 cell links (DD-158).
// - Reopened criteria (`record-criteria-reopened`, error): the entries of criteria_reopened and, across
//   the records of a task, that a reopened criterion was checked up to after_batch and checked again
//   before a close.
//
// Still in scripts/check_metadata.py until batch 3: the parse of the block, its kind and keys, the
// criteria line, the paths of artifacts, basis and context, relations and their later-change notes,
// the record size and the date checks of records and ADRs. A document whose kind is missing or not
// used in its place gets no value check here (the kind check reports it).
//
// `checkFrontMatter` is pure (files, rules and the spec in, diagnostics out); `extractFrontMatter`
// reads koine at the commit of the run.

import { posix } from 'node:path';
import type { Diagnostic } from '../../shared/model.ts';
import { parseMd, type MdDoc } from '../../parse/md.ts';
import { frontMatterSpan, splitFrontMatter, type FrontMatter } from '../../parse/frontmatter.ts';
import { ARCHIVE_DIR, originalPath } from '../lib/archive.ts';
import { diag, emptyPart, type ExtractCtx, type ParseCtx, type Part } from '../lib/context.ts';
import { categoriesOf, isFrozenMaterial, readDocumentRules, type DocumentRules } from '../lib/documents.ts';
import { METADATA_PAGE, readMetadataRules, type MetadataRules, type ResearchGroup } from '../lib/metadata.ts';
import { historyRun, tableSpec, type TableSpec } from '../lib/spec.ts';

/** The ADR file name. */
const ADR_FILE = /^(\d{4})-[a-z0-9.-]+\.md$/;
/** The historical decision alias, which carries no front matter (ADR-0009). */
export const DECISION_ALIAS = '0008-native-runtime-providers.md';
/** The frozen CAS proposal record template. */
const FROZEN_TEMPLATE = 'cas-proposal-record.md';
/** A dated record's file name. */
const DATED_FILE = /^(\d{4})-(\d{2})-(\d{2})-[a-z0-9][a-z0-9.-]*\.md$/;
/** The directories of progress/history/ whose dated records carry front matter (metadata.md#历史记录). */
export const RECORD_DIRS = ['krepi', 'kalyx', 'kosmo', 'kyto', 'koine', 'kyma', 'maintenance'];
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
  if (parts[0] === 'progress' && parts[1] === 'history' && parts.length === 4 && RECORD_DIRS.includes(parts[2]) && DATED_FILE.test(name)) return 'record';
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
function proseLines(text: string): string[] {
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
  return { defined, cancelled, system, adrs, files: new Set(input.files.keys()), codeTables: new Map() };
}

/** Whether a value names a Markdown file of this repository (at its path or in the archive directory). */
function exists(f: Facts, value: string): boolean {
  const parts = value.split('/');
  return value !== '' && !value.startsWith('/') && !parts.includes('..') && (f.files.has(value) || f.files.has(`${ARCHIVE_DIR}${value}`));
}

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
  const md = parseMd(text);
  const heading = md.headings.find(h => h.anchor === ref.anchor);
  if (!heading) return table;
  const end = md.headings.find(h => h.line > heading.line && h.depth <= heading.depth)?.line ?? Infinity;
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

  counter(key: string, value: unknown, positiveInt: boolean): void {
    if (value === null || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length === 0) {
      this.error(`${key} must be a non-empty mapping of criterion keys`);
      return;
    }
    for (const [name, count] of Object.entries(value)) {
      if (!CRITERION_KEY.test(name)) this.error(`${key}: ${shown(name)} is not a criterion key`);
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
  } else if (key === 'criteria_progress') doc.counter(key, value, false);
  else if (key === 'denominators') doc.counter(key, value, true);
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
function checkCodes(doc: Doc, md: MdDoc, group: ResearchGroup): { line: number; message: string }[] {
  const out: { line: number; message: string }[] = [];
  const codes = doc.data.codes;
  if (!Array.isArray(codes)) return out;
  const { input, f, g } = doc;
  const path = originalPath(doc.path);
  const name = posix.basename(doc.path);
  const prefix = name.split('-', 1)[0].toUpperCase();
  const shape = g.code(group.project);
  const sections = md.headings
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
  else if (at.role === 'domain') codes = checkCodes(doc, parseMd(text), at.group!);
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

/**
 * The batch-2 checks of every Markdown file of `input.files` outside atlas/ and node_modules
 * (scripts/check-docs.py's documents).
 */
export function checkFrontMatter(input: FrontMatterInput, ctx: ParseCtx): Diagnostic[] {
  const rules = input.rules;
  const out: Diagnostic[] = [];
  const g = grammar(rules, input.spec ?? tableSpec());
  const f = facts(input, g);
  const fourKinds = rules.fourKinds ?? [];
  const records: Doc[] = [];
  const at = (path: string, line: number) => ctx.src(path, line);
  for (const path of [...input.files.keys()].sort()) {
    if (path.startsWith('atlas/') || path.split('/').includes('node_modules')) continue;
    const text = input.files.get(path)!;
    let place: string = location(path);
    if (place === 'other') place = fourKindPlace(path, input.documents, fourKinds) ?? 'other';
    const span = frontMatterSpan(text);
    if (!span) {
      // An unclosed block, a byte-order mark or lines before the block are the parse's (scripts/check_metadata.py until batch 3).
      if (span === null || text.startsWith('﻿---') || text.split('\n').find(l => l.trim() !== '') === '---') continue;
      const adr = place === 'adr' && Number(posix.basename(path).slice(0, 4)) >= (input.adrRequiredFrom ?? ADR_REQUIRED_FROM);
      if (adr || place === 'proposal' || place === 'record' || place === 'template') {
        out.push(diag('error', 'front-matter-required', `${path}: missing front matter (ADR-0042; see ${METADATA_PAGE})`, at(path, 1)));
      } else if (fourKinds.includes(place)) {
        out.push(diag('error', 'front-matter-required', `${path}: missing front matter (ADR-0057; see ${METADATA_PAGE}#哪里必需)`, at(path, 1)));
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
      out.push(diag('error', 'front-matter-place', `${path}: front matter is used only in ADRs, proposals other than cas-*.md, dated records in progress/history/{${RECORD_DIRS.join(',')}}/, templates and research, architecture, governance and product pages that are not frozen (${METADATA_PAGE})`, at(path, 1)));
      continue;
    }
    const fm = splitFrontMatter(text);
    if (!fm.data || fm.error) continue;
    const kind = fm.data.kind;
    if (typeof kind !== 'string' || !allowedKinds(place, path, rules).has(kind)) continue;
    const doc = new Doc(path, kind, fm.data, fm, input, f, g);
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
    for (const e of doc.errors) out.push(diag('error', code, `${path}:${e.line}: ${e.message}`, at(path, e.line)));
    for (const e of codeErrors) out.push(diag('error', 'research-code-unmatched', `${path}:${e.line}: ${e.message}`, at(path, e.line)));
    for (const e of reopened) out.push(diag('error', 'record-criteria-reopened', `${path}:${e.line}: ${e.message}`, at(path, e.line)));
    if (place === 'record') records.push(Object.assign(doc, { valueErrors: doc.errors.length + reopened.length }));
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
  part.diagnostics.push(...checkFrontMatter({ files, rules, ...(documents.rules ? { documents: documents.rules } : {}) }, ctx));
  return part;
}
