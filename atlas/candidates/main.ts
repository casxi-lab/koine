// Candidates command (`npm run candidates -- <four-kinds|assignees>`): the values a backfill writes,
// read from an existing bundle, each with what it rests on. It never runs the extractor and never
// writes to the bundle or a repository.
//
//   four-kinds  the front matter fields of the research, architecture, governance and product
//               documents that can be filled in mechanically (kind, date, baseline, codes), read as
//               koine's scripts/check_metadata.py read them (docs/governance/metadata.md#研究架构治理与产品)
//   assignees   the 承接任务 cell of every row of the two findings tables of each current stage
//               status page, from 建议归属 (docs/governance/metadata.md#计划与状态页的表); on a page
//               that has the column, whether the cell as written matches it
//
// A value the reading cannot decide is `?` (status needs-owner) and the basis says why. Output is
// text, one header line and one tab-separated line per row (target, field, candidate, basis), or
// with --json one object of the types in shared/candidates.ts. The bundle is the directory given by
// --data, else ATLAS_DATA_OUT, else public/data. Snapshot commits are looked up in the local
// checkouts the extractor reads (extractor/lib/repos.ts) with `git rev-parse` only. Exit code 0 with
// the rows (some needing the owner, or none), 1 when --page is not a current stage status page of
// the bundle, 2 on a usage error or when there is no bundle, 3 on any other failure (nothing on
// standard output; the message on one line, then the stack trace, on standard error).

import { posix } from 'node:path';
import { parseArgs } from 'node:util';
import type { Core, Doc, Entity, EntityId, Finding, Project, Version } from '../shared/model.ts';
import { HIDDEN_LIFECYCLES } from '../shared/model.ts';
import type { CandidateKind, CandidateRow, Candidates } from '../shared/candidates.ts';
import { configureIds, idKeys, parseWorkId } from '../shared/ids.ts';
import { originalPath } from '../extractor/lib/archive.ts';
import { parseCtx } from '../extractor/lib/context.ts';
import { DOCUMENTS_PAGE, globMatch, parseDocumentRules, type DocumentRules } from '../extractor/lib/documents.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { GitRepo } from '../extractor/lib/git.ts';
import { parseMd } from '../parse/md.ts';
import { docScopeOf, METADATA_PAGE, parseMetadataRules, type MetadataRules, type ResearchGroup } from '../extractor/lib/metadata.ts';
import { parseTableSpec, withTableSpec } from '../extractor/lib/spec.ts';
import { codeShape, vocab } from '../extractor/lib/vocab.ts';
import { isRepo, REPO_KEYS, repoDir } from '../extractor/lib/repos.ts';
import { createSlugger } from '../parse/slug.ts';
import { assigneesOf, ownerTaskSplit, workIds } from '../extractor/sources/status.ts';
import { dataDir, isCore, NoBundleError, otherFailure, readBundleFile } from '../query/main.ts';
import { shardLines, type Env, type LinesOf } from '../slice/main.ts';

const KIND_SET: Record<CandidateKind, true> = { 'four-kinds': true, assignees: true };
export const KINDS = Object.keys(KIND_SET) as CandidateKind[];

const USAGE = [
  'usage: npm run candidates -- <four-kinds|assignees> [--data <dir>] [--page <path>] [--json]',
  '  four-kinds   kind, date, baseline and codes of the research, architecture, governance and product documents',
  '  assignees    the 承接任务 cell of every findings row of the current stage status pages (--page: one of them)',
].join('\n');

/** The options of `npm run candidates`. */
export interface CandidatesOptions {
  kind: CandidateKind;
  /** `--data <dir>`, as given. */
  data?: string;
  /** `--page <path>` (assignees). */
  page?: string;
  json: boolean;
}

/** A command line `parseCandidatesArgs` rejects; the message says why. */
export class UsageError extends Error {}

/** Parse the command line of `npm run candidates`; throws UsageError. */
export function parseCandidatesArgs(argv: readonly string[]): CandidatesOptions {
  let parsed: { values: { data?: string; page?: string; json?: boolean }; positionals: string[] };
  try {
    parsed = parseArgs({
      args: [...argv],
      options: { data: { type: 'string' }, page: { type: 'string' }, json: { type: 'boolean' } },
      strict: true,
      allowPositionals: true,
    });
  } catch (e) {
    throw new UsageError((e as Error).message);
  }
  const { values, positionals } = parsed;
  const [kind, ...extra] = positionals;
  if (kind === undefined) throw new UsageError('missing command');
  if (!Object.hasOwn(KIND_SET, kind)) throw new UsageError(`unknown command ${kind} (known: ${KINDS.join(', ')})`);
  if (extra.length > 0) throw new UsageError(`${kind}: unexpected argument ${extra[0]}`);
  if (values.page !== undefined && kind !== 'assignees') throw new UsageError(`--page is an option of assignees, not of ${kind}`);
  return {
    kind: kind as CandidateKind, json: values.json ?? false,
    ...(values.data !== undefined ? { data: values.data } : {}), ...(values.page !== undefined ? { page: values.page } : {}),
  };
}

// ------------------------------------------------------------------------------------------------
// Reading the documents as check-docs.py and check_metadata.py did (until koine/0.3/A01/T03 batch 2 and A01/T00 batch 3)

/**
 * The lines of a document as check-docs.py handed them to check_metadata.py: the front matter (from
 * a first line `---` to the next line `---`) and fenced code blocks become empty lines, so line n is
 * still element n - 1.
 */
export function proseLines(lines: readonly string[]): string[] {
  let block = 0;
  if (lines[0] === '---') {
    const end = lines.indexOf('---', 1);
    if (end !== -1) block = end + 1;
  }
  let fence: string | undefined;
  return lines.map((line, i) => {
    if (i < block) return '';
    const m = /^\s{0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (m) {
      if (fence === undefined) fence = m[1];
      else if (m[1][0] === fence[0] && m[1].length >= fence.length && m[2].trim() === '') fence = undefined;
      return '';
    }
    return fence === undefined ? line : '';
  });
}

/** The lead: the lines between the first `# ` title and the first `## ` heading, with their numbers. */
export function leadLines(prose: readonly string[]): { line: number; text: string }[] {
  const title = prose.findIndex(l => l.startsWith('# '));
  if (title === -1) return [];
  const out: { line: number; text: string }[] = [];
  for (let i = title + 1; i < prose.length && !prose[i].startsWith('## '); i++) out.push({ line: i + 1, text: prose[i] });
  return out;
}

const HEADING = /^(#{1,6})\s+(.+?)\s*#*\s*$/u;

/**
 * The anchor of the heading on each line, as check-docs.py made anchors (koine's scripts/heading_anchors.py, deleted in
 * koine/0.3/A01/T02 batch 1): GitHub's, github-slugger on the heading's rendered text, with -1, -2 … for repeats that
 * skip anchors already used. The heading lines are check-docs.py's (ATX headings at the start of a line); their text is
 * the one parse/md.ts renders.
 */
export function headingAnchors(prose: readonly string[]): Map<number, string> {
  const next = createSlugger();
  const out = new Map<number, string>();
  prose.forEach((line, i) => {
    const h = HEADING.exec(line);
    if (h) out.set(i + 1, next(parseMd(line).headings[0]?.text ?? h[2]));
  });
  return out;
}

// The readings of docs/governance/metadata.md#页首的行与对应的字段 and #代码, as check_metadata.py wrote them.
/** The date line: the first non-empty line of the lead opens with a label ending in 日期, a full-width colon and a date. */
const DATE_LINE = /^(?:- )?[^\s：]*日期：(\d{4}-\d{2}-\d{2})/u;
/** A commit in the lead: `@` and 7–40 hexadecimal digits, in backticks or not; followed by `:` it quotes a file. */
const LEAD_COMMIT = /@`?([0-9a-f]{7,40})(?![0-9A-Za-z_])`?(:?)/g;
/**
 * A code section: a level-2 or level-3 heading whose text starts with a code, a word that the code
 * shapes of the group's project match (the project key table, DD-149; extractor/lib/vocab.ts codeShape).
 */
const SECTION_HEADING = /^(#{2,3}) (\S+)(?: |$)/;
/** A row of a code table that links a word, a code when the code shapes match it. */
const LINK_ROW = /^\| \[([^\]\s]+)\]\(<?([^)\s>]+)>?\) \|/;

const FOUR_KINDS: ReadonlySet<string> = new Set(['research', 'architecture', 'governance', 'product']);

const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

/** One line of text for a cell of the output: no tabs or line breaks. */
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
/** A quotation, cut to `n` characters. */
const quote = (s: string, n = 60) => {
  const t = oneLine(s);
  return `"${t.length > n ? `${t.slice(0, n - 1)}…` : t}"`;
};
/** `a–b`, or `a` when they are the same line. */
const span = (a: number, b: number) => (a === b ? `${a}` : `${a}–${b}`);

// ------------------------------------------------------------------------------------------------
// The bundle

/** What a subcommand reads: the entities, the koine documents by path and their lines. */
export interface Input {
  core: Core;
  entities: Map<EntityId, Entity>;
  /** koine documents of the bundle by their path (an archived one also by its original path). */
  docs: Map<string, Doc>;
  linesOf: LinesOf;
  env: Env;
}

const isDoc = (e: Entity): e is Doc => 'contentShard' in e && typeof (e as Doc).path === 'string';

function input(core: Core, linesOf: LinesOf, env: Env): Input {
  const entities = new Map<EntityId, Entity>();
  const docs = new Map<string, Doc>();
  for (const e of core.entities) {
    entities.set(e.id, e);
    if (isDoc(e)) {
      docs.set(e.path, e);
      if (!docs.has(originalPath(e.path))) docs.set(originalPath(e.path), e);
    }
  }
  return { core, entities, docs, linesOf, env };
}

/** A rules page of the bundle parsed with the extractor's reader, or undefined without the page. */
async function rulesPage<T>(inp: Input, path: string, parse: (text: string) => T): Promise<T | undefined> {
  const doc = inp.docs.get(path);
  return doc ? parse((await inp.linesOf(doc)).join('\n')) : undefined;
}

/**
 * Run `fn` with the table spec of the bundle's metadata.md and the identifier grammar of its key tables, as the extractor
 * read them (koine/0.3/A02/T02): the 承接任务 column names the tasks of the founded projects of the project key table
 * (extractor/sources/status.ts assigneesOf). The grammar is restored after; without the page, `fn` runs as it is.
 */
async function withBundleSpec<T>(inp: Input, fn: () => Promise<T>): Promise<T> {
  const ctx = parseCtx(inp.core.repos.find(r => r.key === 'casxi-build')?.head ?? '');
  const spec = await rulesPage(inp, METADATA_PAGE, t => parseTableSpec(t, ctx).spec);
  if (!spec) return fn();
  const before = idKeys();
  configureIds(vocab(spec).ids);
  try {
    return await withTableSpec(spec, fn);
  } finally {
    configureIds(before);
  }
}

// ------------------------------------------------------------------------------------------------
// four-kinds

/** Which repositories' local checkouts have a commit (`git rev-parse --verify <sha>^{commit}`). */
class Checkouts {
  private readonly repos = new Map<string, GitRepo | undefined>();
  private readonly found = new Map<string, Promise<string[]>>();

  constructor(private readonly env: Env) {}

  /** The keys of REPO_KEYS whose checkout has `sha`, in that order. */
  holders(sha: string): Promise<string[]> {
    let p = this.found.get(sha);
    if (!p) {
      p = Promise.all(REPO_KEYS.map(async k => ((await this.repo(k)?.resolveRef(sha)) ? k : undefined)))
        .then(ks => ks.filter((k): k is (typeof REPO_KEYS)[number] => k !== undefined));
      this.found.set(sha, p);
    }
    return p;
  }

  private repo(key: string): GitRepo | undefined {
    if (!this.repos.has(key)) {
      const dir = repoDir(key, this.env as NodeJS.ProcessEnv);
      this.repos.set(key, isRepo(dir) ? new GitRepo(dir, key) : undefined);
    }
    return this.repos.get(key);
  }

  close(): void {
    for (const r of this.repos.values()) r?.close();
  }
}

/** The checkout a repository key of the text is read from: koine is the renamed casxi-build. */
const checkoutOf = (key: string): string | undefined =>
  key === 'koine' ? 'casxi-build' : (REPO_KEYS as readonly string[]).includes(key) ? key : undefined;

interface CodeEntry { line: number; path: string; anchor: string }

/** The rows of a group's code table: code → the rows that link it, with the file and anchor linked. */
async function codeTable(inp: Input, table: NonNullable<ResearchGroup['codeTable']>, project: string): Promise<Map<string, CodeEntry[]> | string> {
  const doc = inp.docs.get(table.path);
  if (!doc) return `the code table ${table.path} is not in the bundle`;
  const prose = proseLines(await inp.linesOf(doc));
  const anchors = headingAnchors(prose);
  const start = [...anchors].find(([, a]) => a === table.anchor)?.[0];
  if (start === undefined) return `${table.path} has no section #${table.anchor}`;
  const level = HEADING.exec(prose[start - 1])![1].length;
  const out = new Map<string, CodeEntry[]>();
  for (let n = start + 1; n <= prose.length; n++) {
    const line = prose[n - 1];
    if (new RegExp(`^#{1,${level}}\\s`).test(line)) break;
    const m = LINK_ROW.exec(line);
    if (!m || !codeShape(project).test(m[1])) continue;
    const hash = m[2].indexOf('#');
    const target = hash === -1 ? m[2] : m[2].slice(0, hash);
    const path = posix.normalize(posix.join(posix.dirname(table.path), decode(target)));
    const list = out.get(m[1]) ?? [];
    list.push({ line: n, path, anchor: hash === -1 ? '' : decode(m[2].slice(hash + 1)) });
    out.set(m[1], list);
  }
  return out;
}

/** The candidate rows of one research, architecture, governance or product document. */
async function documentRows(inp: Input, doc: Doc, docRules: DocumentRules | undefined, meta: MetadataRules | undefined,
  checkouts: Checkouts, tables: Map<string, Promise<Map<string, CodeEntry[]> | string>>): Promise<CandidateRow[]> {
  const target = originalPath(doc.path);
  const category = doc.category!;
  const rows: CandidateRow[] = [];
  const rule = docRules?.categories.find(r => r.key === category);
  const pattern = rule?.patterns.find(p => globMatch(target, p));
  rows.push({
    target, field: 'kind', candidate: category, status: 'mechanical', path: DOCUMENTS_PAGE, ...(rule ? { line: rule.line } : {}),
    basis: rule ? `category table row ${category}${pattern ? `, path rule ${pattern}` : ''}` : `category ${category} of the bundle`,
  });
  if (category !== 'research') return rows;
  const prose = proseLines(await inp.linesOf(doc));
  const lead = leadLines(prose);

  // date: the date line.
  const first = lead.find(l => l.text.trim() !== '');
  const date = first ? DATE_LINE.exec(first.text) : null;
  rows.push(date
    ? { target, field: 'date', candidate: date[1], status: 'mechanical', path: doc.path, line: first!.line, basis: `date line ${first!.line}: ${quote(date[0])}` }
    : {
      target, field: 'date', candidate: '?', status: 'needs-owner', path: doc.path, ...(first ? { line: first.line } : {}),
      basis: `${first ? `the lead's first line ${first.line} is not a date line: ${quote(first.text, 40)}` : 'no lead (no title, or nothing before the first ## heading)'}; research without a date line still writes date (metadata.md)`,
    });

  // baseline: the snapshot commits of the lead, each under the repository its line names and only that checkout has.
  const keys = [...(meta?.repoKeys ?? [])].sort((a, b) => b.length - a.length);
  const keyRe = keys.length > 0 ? new RegExp(`(?<![A-Za-z0-9_-])(${keys.map(k => k.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')).join('|')})(?![A-Za-z0-9_-])`, 'g') : undefined;
  const items: { sha: string; line: number; key?: string; why?: string }[] = [];
  let quotations = 0;
  for (const l of lead) {
    for (const m of l.text.matchAll(LEAD_COMMIT)) {
      if (m[2]) { quotations++; continue; }
      if (items.some(i => i.sha === m[1])) continue;
      const named = keyRe ? [...l.text.slice(0, m.index).matchAll(keyRe)].at(-1)?.[1] : undefined;
      const holders = await checkouts.holders(m[1]);
      const own = named !== undefined ? checkoutOf(named) : undefined;
      let why: string | undefined;
      if (!keyRe) why = 'metadata.md names no repository keys';
      else if (named === undefined) why = `no repository key before it on line ${l.line}`;
      else if (holders.length !== 1 || holders[0] !== own) why = `line ${l.line} names ${named}; checkouts that have it: ${holders.join(', ') || 'none'}`;
      items.push({ sha: m[1], line: l.line, ...(why ? { why } : { key: named }) });
    }
  }
  if (items.length > 0) {
    const open = items.filter(i => i.why).length;
    rows.push({
      target, field: 'baseline', candidate: `[${items.map(i => `${i.key ?? '?'}@${i.sha}`).join(', ')}]`,
      status: open > 0 ? 'needs-owner' : 'mechanical', path: doc.path, line: items[0].line,
      basis: `snapshot commits of the lead: ${items.map(i => `${i.sha} line ${i.line} ${i.key ?? `? (${i.why})`}`).join(', ')}; `
        + `the repository is the key nearest before the commit on its line and the only checkout that has it`
        + `${quotations > 0 ? `; ${quotations} quotation${quotations > 1 ? 's' : ''} repo@commit:path left out` : ''}`,
    });
  }

  // codes: the code sections of a target-research domain document, checked against the group's code table.
  const { scope } = docScopeOf(target, meta?.researchGroups);
  if (scope !== 'research-domain') return rows;
  const group = meta!.researchGroups!.find(g => target.startsWith(g.dir))!;
  const anchors = headingAnchors(prose);
  const sections: { line: number; code: string; anchor: string }[] = [];
  prose.forEach((l, i) => {
    const m = SECTION_HEADING.exec(l);
    if (m && codeShape(group.project).test(m[2])) sections.push({ line: i + 1, code: m[2], anchor: anchors.get(i + 1) ?? '' });
  });
  const problems: string[] = [];
  const prefix = posix.basename(target).split('-')[0].toUpperCase();
  if (sections.length === 0) problems.push('no code section');
  const codes = sections.map(s => s.code);
  for (const s of sections) {
    const again = sections.find(o => o.code === s.code && o.line > s.line);
    if (again && sections.find(o => o.code === s.code) === s) problems.push(`code section ${s.code} twice (lines ${s.line}, ${again.line})`);
    if (!new RegExp(`^${prefix}[0-9]{1,2}$`).test(s.code)) problems.push(`${s.code} (line ${s.line}) is not a code of the domain ${prefix}`);
  }
  const tableRows: number[] = [];
  if (group.codeTable) {
    let t = tables.get(group.codeTable.path);
    if (!t) {
      t = codeTable(inp, group.codeTable, group.project);
      tables.set(group.codeTable.path, t);
    }
    const table = await t;
    if (typeof table === 'string') problems.push(table);
    else {
      const page = group.codeTable.path;
      // Each code once, with the anchor of its last section (as check_metadata.py compared them).
      const anchorOf = new Map(sections.map(s => [s.code, s.anchor]));
      for (const [code, anchor] of anchorOf) {
        const entries = table.get(code) ?? [];
        if (entries.length === 0) problems.push(`${code} is not in the code table ${page}`);
        else if (entries.length > 1) problems.push(`the code table lists ${code} ${entries.length} times (${entries.map(e => `${page}:${e.line}`).join(', ')})`);
        else if (entries[0].path !== target || entries[0].anchor !== anchor) problems.push(`${page}:${entries[0].line} links ${code} to ${entries[0].path}#${entries[0].anchor}, not to its section here (#${anchor})`);
        else tableRows.push(entries[0].line);
      }
      for (const [code, entries] of table) {
        for (const e of entries) if (e.path === target && !codes.includes(code)) problems.push(`${page}:${e.line} links ${code} to this document, which has no such section`);
      }
    }
  }
  tableRows.sort((a, b) => a - b);
  rows.push(problems.length > 0
    ? { target, field: 'codes', candidate: '?', status: 'needs-owner', path: doc.path, ...(sections[0] ? { line: sections[0].line } : {}), basis: problems.join('; ') }
    : {
      target, field: 'codes', candidate: `[${codes.join(', ')}]`, status: 'mechanical', path: doc.path, line: sections[0].line,
      basis: `${codes.length} code section${codes.length > 1 ? 's' : ''}, lines ${span(sections[0].line, sections.at(-1)!.line)}; `
        + (group.codeTable ? `${group.codeTable.path} rows ${span(tableRows[0], tableRows.at(-1)!)} link each to its section` : `${group.dir} has no code table, so codes are read from the body only (metadata.md)`),
    });
  return rows;
}

async function fourKinds(inp: Input): Promise<CandidateRow[]> {
  const ctx = parseCtx(inp.core.repos.find(r => r.key === 'casxi-build')?.head ?? '');
  // documents.md's tables are found by the table spec of metadata.md (extractor/lib/spec.ts).
  const spec = await rulesPage(inp, METADATA_PAGE, t => parseTableSpec(t, ctx).spec);
  const docRules = await rulesPage(inp, DOCUMENTS_PAGE, t => withTableSpec(spec, () => parseDocumentRules(t, ctx).rules));
  const meta = await rulesPage(inp, METADATA_PAGE, t => parseMetadataRules(t, ctx).rules);
  const docs = inp.core.entities.filter((e): e is Doc => isDoc(e) && e.kind === 'doc' && FOUR_KINDS.has(e.category ?? '')
    && !(e.lifecycle && HIDDEN_LIFECYCLES.has(e.lifecycle)))
    .sort((a, b) => (originalPath(a.path) < originalPath(b.path) ? -1 : originalPath(a.path) > originalPath(b.path) ? 1 : 0));
  const checkouts = new Checkouts(inp.env);
  const tables = new Map<string, Promise<Map<string, CodeEntry[]> | string>>();
  try {
    const rows: CandidateRow[] = [];
    // The code shapes are the project key table's (the spec of the bundle's metadata.md).
    for (const d of docs) rows.push(...await withTableSpec(spec, () => documentRows(inp, d, docRules, meta, checkouts, tables)));
    return rows;
  } finally {
    checkouts.close();
  }
}

// ------------------------------------------------------------------------------------------------
// assignees

/** The current stage status pages: the status page of each project's current version, by path. */
export function stagePages(inp: Input): { path: string; column: boolean }[] {
  const out: { path: string; column: boolean }[] = [];
  for (const e of inp.core.entities) {
    if (e.kind !== 'project') continue;
    const v = (e as Project).currentVersion ? inp.entities.get((e as Project).currentVersion!) as Version | undefined : undefined;
    const doc = v?.statusPage ? inp.docs.get(v.statusPage) : undefined;
    if (doc) out.push({ path: doc.path, column: v!.assigneeColumn === true });
  }
  return out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
}

/** `—`, or the tasks backticked and joined by `、` (the column's writing). */
const cell = (tasks: readonly string[]) => (tasks.length === 0 ? '—' : tasks.map(t => `\`${t}\``).join('、'));

/**
 * What 建议归属 gives for the column: the reading of the extractor (ownerTaskSplit) and the column's rules.
 * `mechanical` means the reading alone decides; a task it names is the extractor's inference, which
 * can name a task the cell does not assign the finding to, so koine/0.1/C00/T02 checks each row.
 */
export function fromOwner(owner: string, defined: ReadonlySet<string>): { candidate: string; mechanical: boolean; basis: string } {
  const { owners, rejected } = ownerTaskSplit(owner);
  const named = workIds(owner);
  const examples = named.filter(id => !owners.includes(id) && !rejected.includes(id));
  const text = owner.replace(/\]\([^)]*\)/g, ']').replace(/`/g, '');
  /** The words from 20 characters before `text[i]` to 40 after the `n` characters from there, cut to `max`. */
  const around = (i: number, n: number, max = 80) => quote(`${i > 20 ? '…' : ''}${text.slice(Math.max(0, i - 20), i + n + 40)}`, max);
  /** The words around the ids as written (a range's inner ids are not), else the whole cell. */
  const at = (...ids: string[]) => {
    const found = ids.map(id => ({ i: text.indexOf(id), n: id.length })).filter(x => x.i !== -1);
    if (found.length === 0) return quote(text);
    const from = Math.min(...found.map(x => x.i)), to = Math.max(...found.map(x => x.i + x.n));
    return around(from, to - from, Math.max(80, to - from + 62));
  };
  const tasks = owners.filter(id => parseWorkId(id)?.isTask);
  const others = owners.filter(id => !parseWorkId(id)?.isTask);
  if (others.length > 0) return { candidate: '?', mechanical: false, basis: `建议归属 names ${others.join(', ')}, which is not a task: ${at(others[0])}` };
  // The column names only tasks of the founded projects (assigneesOf, check_krepi_stages.py; koine/0.3/A02/T02).
  const offColumn = tasks.filter(id => assigneesOf(`\`${id}\``).problem !== undefined);
  if (offColumn.length > 0) return { candidate: '?', mechanical: false, basis: `建议归属 names ${offColumn.join(', ')}, which the 承接任务 column cannot name: ${at(offColumn[0])}` };
  const unknown = tasks.filter(id => !defined.has(id));
  if (unknown.length > 0) return { candidate: '?', mechanical: false, basis: `建议归属 names ${unknown.join(', ')}, which no stage plan defines (or it is cancelled): ${at(unknown[0])}` };
  if (tasks.length > 1) return { candidate: '?', mechanical: false, basis: `建议归属 names ${tasks.length} tasks, ${tasks.join(', ')}: which of them handle it is judged row by row (ADR-0056 复核条件): ${at(...tasks)}` };
  if (tasks.length === 1) return { candidate: cell(tasks), mechanical: true, basis: `建议归属 names ${tasks[0]}: ${at(tasks[0])}` };
  if (rejected.length > 0) return { candidate: '—', mechanical: true, basis: `建议归属 names ${rejected.join(', ')} only to say ${rejected.length > 1 ? 'they' : 'it'} did not take it: ${at(rejected[0])}` };
  if (examples.length > 0) return { candidate: '—', mechanical: true, basis: `建议归属 names ${examples.join(', ')} only in an example: ${at(examples[0])}` };
  const left = /交(?:由)?负责人/.exec(text);
  if (left) return { candidate: '—', mechanical: true, basis: `建议归属 names no task and leaves it to the owner: ${around(left.index, left[0].length)}` };
  return { candidate: '—', mechanical: true, basis: `建议归属 names no task${text.trim() ? `: ${quote(text)}` : ''}` };
}

async function assignees(inp: Input, pages: { path: string; column: boolean }[]): Promise<CandidateRow[]> {
  const defined = new Set(inp.core.entities.filter(e => e.kind === 'task' && (e as { work?: string }).work !== 'CANCELLED' && !(e as { cancelled?: unknown }).cancelled).map(e => e.id));
  const rows: CandidateRow[] = [];
  for (const page of pages) {
    const findings = inp.core.entities.filter((e): e is Finding => e.kind === 'finding' && (e as Finding).present && e.src?.path === page.path)
      .sort((a, b) => (a.src!.line ?? 0) - (b.src!.line ?? 0));
    // The 承接任务 cell as written, by row line (the last cell of a table whose last header is the column).
    const written = new Map<number, string>();
    if (page.column) {
      const doc = inp.docs.get(page.path)!;
      for (const t of parseMd((await inp.linesOf(doc)).join('\n')).tables()) {
        if (t.headers.at(-1) !== '承接任务') continue;
        for (const r of t.rows) written.set(r.line, (r.cells[t.headers.length - 1] ?? '').trim());
      }
    }
    for (const f of findings) {
      const g = fromOwner(f.owner, defined);
      const base = { target: f.number, field: '承接任务', candidate: g.candidate, path: page.path, ...(f.src?.line !== undefined ? { line: f.src.line } : {}) };
      if (!page.column) {
        rows.push({ ...base, status: g.mechanical ? 'mechanical' : 'needs-owner', basis: g.basis });
        continue;
      }
      const w = written.get(f.src?.line ?? -1) ?? '';
      const same = w === g.candidate;
      rows.push({ ...base, status: same ? 'matches' : 'differs', written: w, basis: same ? `column as written; ${g.basis}` : `column ${w === '' ? '(empty)' : w}, not as 建议归属 gives; ${g.basis}` });
    }
  }
  return rows;
}

// ------------------------------------------------------------------------------------------------
// Output and entry point

/** The text output: a header line, then one tab-separated line per row. */
export function formatText(c: Candidates): string {
  const lines = ['target\tfield\tcandidate\tbasis', ...c.rows.map(r => [r.target, r.field, r.candidate, r.basis].map(oneLine).join('\t'))];
  return `${lines.join('\n')}\n`;
}

/** What a run writes and its exit code. */
export interface CandidatesRun {
  code: number;
  stdout: string;
  stderr: string;
}

/** `npm run candidates` with `argv` (the arguments after the script) and `env`; any other failure is exit code 3. */
export async function candidates(argv: readonly string[], env: Env = process.env): Promise<CandidatesRun> {
  try {
    return await runCandidates(argv, env);
  } catch (e) {
    return otherFailure(e);
  }
}

async function runCandidates(argv: readonly string[], env: Env): Promise<CandidatesRun> {
  let opts: CandidatesOptions;
  try {
    opts = parseCandidatesArgs(argv);
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    return { code: 2, stdout: '', stderr: `${e.message}\n${USAGE}\n` };
  }
  const dir = dataDir(opts.data, env);
  try {
    const core = await readBundleFile(dir, 'core.json', isCore, 'an object with the lists repos, entities, edges and diagnostics');
    const inp = input(core, shardLines(dir), env);
    let rows: CandidateRow[];
    let page: string | undefined;
    if (opts.kind === 'four-kinds') rows = await fourKinds(inp);
    else {
      const pages = stagePages(inp);
      let chosen = pages;
      if (opts.page !== undefined) {
        const p = posix.normalize(opts.page.replace(/^\.\//, ''));
        chosen = pages.filter(x => x.path === p);
        if (chosen.length === 0) return { code: 1, stdout: '', stderr: `not a current stage status page: ${opts.page} (pages: ${pages.map(x => x.path).join(', ')})\n` };
        page = chosen[0].path;
      }
      rows = await withBundleSpec(inp, () => assignees(inp, chosen));
    }
    const out: Candidates = { kind: opts.kind, repos: core.repos.map(r => ({ key: r.key, head: r.head })), ...(page ? { page } : {}), rows };
    return { code: 0, stdout: opts.json ? `${JSON.stringify(out, null, 2)}\n` : formatText(out), stderr: '' };
  } catch (e) {
    if (!(e instanceof NoBundleError)) throw e;
    return { code: 2, stdout: '', stderr: `${e.message}\n` };
  }
}

// Run only as the entry point (tests import candidates and its helpers).
if (isEntryPoint(import.meta.url)) {
  const run = await candidates(process.argv.slice(2));
  process.stdout.write(run.stdout);
  process.stderr.write(run.stderr);
  process.exitCode = run.code;
}
