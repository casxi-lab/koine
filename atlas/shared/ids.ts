// Identifier grammar shared by the extractor and the site (no Node APIs here).
//
// Ported from casxi-build scripts/check_krepi_stages.py: identifiers are delimited by ASCII word
// characters only (CJK characters around an ID must not cut it), ranges use an EN DASH (U+2013) and
// may name the last member by its last segment (`kyto/0.1/E00/T00`–`T02`).

const NONE = '(?!)';
const alt = (xs: readonly string[]) => (xs.length > 0 ? [...xs].sort((a, b) => b.length - a.length || a.localeCompare(b)).map(x => x.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')).join('|') : NONE);
const NB = '(?<![0-9A-Za-z_])';   // no ASCII word character before
const NA = '(?![0-9A-Za-z_])';    // no ASCII word character after
const NR = '(?<![0-9A-Za-z_-])';  // before a repository key, nor a hyphen: `homelab-build#12` is not build's (0.2's DD-196)
// The staged work IDs are those of the projects IdKeys.staged names (configureIds, configureStaged); the frozen System's
// and CAS's keep their own shapes. A grammar that is not configured, or configured with keys that have no `staged`,
// stages no project: a run of the extractor configures its spec's (none without a spec); the site and the commands
// slice and query configure the bundle's Core.ids, and a bundle that does not name its staged projects (an atlas/ before
// koine/0.3/A02/T02 wrote it: no Core.ids, or one without `staged`) has them read from its own version entities
// (src/data/atlas.ts buildAtlas, stagedProjectsOf); candidates assignees configures the bundle's metadata.md.
const SYSTEM = `system/[MV]\\d{2}(?:/T\\d{2})?`;
const CAS = `cas/(?:\\d+\\.\\d+/)?[MFPV]\\d{2}(?:/T\\d{2})?`;
const workPattern = (staged: string) => `(?:${staged === NONE ? '' : `(?:${staged})/\\d+\\.\\d+/[A-Z]\\d{2}(?:/T\\d{2})?|`}${SYSTEM}|${CAS})`;
const workParse = (staged: string) => new RegExp(`^(${staged === NONE ? '' : `${staged}|`}system|cas)\\/(?:(\\d+\\.\\d+)\\/)?([A-Z])(\\d{2})(?:\\/T(\\d{2}))?$`);
/** Whether a project's work IDs keep their own shapes (SYSTEM, CAS above) whatever the keys: never a staged project. */
export const ownWorkShape = (project: string): boolean => project === 'system' || project === 'cas';

export interface WorkId {
  id: string;
  project: string;
  stage?: string;       // "0.1"
  stream: string;       // "F"
  ms: string;           // "00"
  task?: string;        // "02"
  milestone: string;    // "krepi/0.1/F00"
  isTask: boolean;
}

let WORK_PARSE = workParse(NONE);

export function parseWorkId(s: string): WorkId | undefined {
  const m = WORK_PARSE.exec(s);
  if (!m) return undefined;
  const [, project, stage, stream, ms, task] = m;
  const milestone = stage ? `${project}/${stage}/${stream}${ms}` : `${project}/${stream}${ms}`;
  return { id: s, project, stage, stream, ms, task, milestone, isTask: task !== undefined };
}

/** Version entity id of a staged work id: "krepi/0.1/F00/T02" → "krepi@0.1". */
export function versionOf(id: string): string | undefined {
  const w = parseWorkId(id);
  return w?.stage ? `${w.project}@${w.stage}` : undefined;
}

/**
 * Expand a range. `last` is a full ID with the same parent or the bare last segment ("T03", "V11",
 * "F08"). Returns undefined when the two ends do not share a parent or the order is reversed.
 */
export function expandRange(first: string, last: string): string[] | undefined {
  const a = parseWorkId(first);
  if (!a) return undefined;
  let b: WorkId | undefined;
  if (/^T\d{2}$/.test(last)) {
    if (!a.isTask) return undefined;
    b = parseWorkId(`${a.milestone}/${last}`);
  } else if (/^[A-Z]\d{2}$/.test(last)) {
    b = parseWorkId(a.stage ? `${a.project}/${a.stage}/${last}${a.isTask ? `/T${a.task}` : ''}` : `${a.project}/${last}`);
    if (a.isTask) return undefined; // "F00/T02–F03" is not a valid range shape
  } else {
    b = parseWorkId(last);
  }
  if (!b || a.project !== b.project || a.stage !== b.stage || a.isTask !== b.isTask) return undefined;
  const out: string[] = [];
  if (a.isTask) {
    if (a.milestone !== b.milestone) return undefined;
    const from = Number(a.task), to = Number(b.task);
    if (to < from) return undefined;
    for (let i = from; i <= to; i++) out.push(`${a.milestone}/T${String(i).padStart(2, '0')}`);
  } else {
    if (a.stream !== b.stream) return undefined;
    const from = Number(a.ms), to = Number(b.ms);
    if (to < from) return undefined;
    const base = a.stage ? `${a.project}/${a.stage}/${a.stream}` : `${a.project}/${a.stream}`;
    for (let i = from; i <= to; i++) out.push(`${base}${String(i).padStart(2, '0')}`);
  }
  return out;
}

export type RefKind =
  | 'work' | 'adr' | 'finding' | 'owner-decision' | 'capability' | 'interface' | 'stage' | 'pr' | 'commit' | 'ledger';

export interface Ref {
  kind: RefKind;
  id: string;          // entity id (for ranges, one Ref per member, all with the same start/end)
  start: number;       // offset in the scanned text
  end: number;
  raw: string;
  range?: boolean;     // member of an expanded range
  /** A pr or commit whose repository the text does not write: the one of the options (the old reading's). */
  inferredRepo?: boolean;
}

const rangePattern = (work: string) => new RegExp(`${NB}(${work})\`?–\`?((?:${work})|[A-Z]\\d{2}|T\\d{2})${NA}`, 'g');
let RE_RANGE = rangePattern(workPattern(NONE));
let RE_WORK = new RegExp(`${NB}${workPattern(NONE)}${NA}`, 'g');
const RE_ADR = new RegExp(`${NB}ADR-(\\d{4})${NA}`, 'g');
const RE_CAP = new RegExp(`${NB}CAP-\\d{2}${NA}`, 'g');
const RE_IF = new RegExp(`${NB}IF-\\d{2}${NA}`, 'g');
const RE_STAGE = new RegExp(`${NB}R0[0-6]${NA}`, 'g');
// Requirement ids of a component contract ("FDT-R01", "`TRM-R02`") and the members a range or a
// list names by their last segment ("FDT-R01–R10", "`TRM-R01`–`R05`", "CTX-R01、R02、R03",
// "FLD-R01 至 R04 与 R12", "POWER-R05/R06"): no member is a roadmap stage.
const RE_REQUIREMENT = new RegExp(`${NB}[A-Z][0-9A-Z]*-R\\d{2,3}${NA}(?:\`?(?:–|、|/|\\s*(?:至|与)\\s*)\`?R\\d{2,3}${NA})*`, 'g');
const RE_PR_BARE = new RegExp(`(?<![0-9A-Za-z_/#-])(?:PR )?#(\\d{1,4})${NA}`, 'g');
// A ledger fact without a number (koine's docs/governance/metadata.md, 引用的写法 “台账事实”; koine/0.3/A05/T02 D3):
// `台账#<seq>`, its id as written; never a bare PR number.
const RE_LEDGER_SEQ = new RegExp(`台账#(\\d+)${NA}`, 'g');

// koine is casxi-build transferred and renamed (casxi-build ADR-0054): one repository, one PR and commit
// sequence, so its references keep the casxi-build ids that 3,900 earlier references already use.
// `build` and `system` are the old short names of casxi-build and casxi-system in the text.
const REPO_ALIAS: Record<string, string> = { build: 'casxi-build', system: 'casxi-system', koine: 'casxi-build' };
export const normRepo = (r: string) => REPO_ALIAS[r] ?? r;

/**
 * The keys the grammar takes from the table spec (koine's docs/governance/metadata.md: the
 * repository key table and the project key table). The extractor reads them at the commit it reads
 * and writes them into the bundle (`Core.ids`); the site and the commands that read a bundle
 * configure the grammar from there (`configureIds`). Before that no repository key, finding prefix or
 * decision letter is known, and no such reference is found, and no project is staged: of the work IDs only System's and
 * CAS's, with their own shapes, are read.
 */
export interface IdKeys {
  /** Repository keys (the repository key table's first column). */
  repos: string[];
  /** Finding number prefixes (KD, …: the project key table's 发现编号的前缀). */
  findings: string[];
  /** Decision number letters (K, …: its 决定编号的字母). */
  decisions: string[];
  /**
   * The projects whose work IDs are staged (`<p>/<x.y>/<M><nn>`, `…/T<nn>`): the founded projects of the project key
   * table (主线字母 not "—") and the archived ones whose IDs history writes (extractor/lib/projects.ts). Keys without it
   * stage none. A bundle written before koine/0.3/A02/T02 has none: the site, slice and query then take the projects of
   * its version entities (src/data/atlas.ts buildAtlas, stagedProjectsOf).
   */
  staged?: string[];
}

let keys: Required<IdKeys> = { repos: [], findings: [], decisions: [], staged: [] };
let RE_FINDING = /(?!)/g;
let RE_OD = /(?!)/g;
let FINDING_KIND = /(?!)/;
// "krepi PR #34", "krepi #34", "krepi#34", "casxi-build #319".
// Exported (with RE_MAIN_REPO) for the gate (extractor/gate.ts): ES module bindings are live, so an
// importer reads the pattern configureIds last set.
export let RE_PR_REPO = /(?!)/g;
// "krepi@`dc973a0`", "krepi@dc973a0", "main@`c7bdb98`" (its repository written before it, RE_MAIN_REPO).
let RE_COMMIT = /(?!)/g;
// A line of the export pinned to a commit of the `ledger` branch (引用的写法 “台账事实”): `koine@<commit>:events/<UTC
// day>.jsonl:<line>` or a snapshot's `koine@<commit>:snapshot/<project>-<stage>/<file>:<line>`, maybe in backticks; its
// id `<repository key>@<commit>:<path>:<line>`, the commit as written (koine/0.3/A05/T02 D3).
let RE_LEDGER_LINE = /(?!)/g;
// The repository written before `main@` ("krepi main@…", "`casxi-lab/kyto` 的 main@…", "kalyx
// origin/main@…"): a name (an owner prefix such as `casxi-lab/` before it is allowed), then only
// whitespace, backticks, "的" and "origin/" up to `main@`.
export let RE_MAIN_REPO = /(?!)/;

/**
 * Set the keys (the repository keys with the old short names of REPO_ALIAS, the finding prefixes,
 * the decision letters and the staged projects). A decision number may also have no letter: the
 * frozen System's and krepi's numbers before its migration (the extractor's table of old writings,
 * extractor/lib/legacy.ts).
 */
export function configureIds(k: IdKeys): void {
  keys = { repos: [...k.repos], findings: [...k.findings], decisions: [...k.decisions], staged: [] };
  configureStaged(k.staged ?? []);
  const repos = alt([...new Set([...keys.repos, ...Object.keys(REPO_ALIAS)])]);
  RE_FINDING = new RegExp(`${NB}(?:${alt(keys.findings)})-\\d{2,3}${NA}`, 'g');
  RE_OD = new RegExp(`${NB}OD-(?:${alt(keys.decisions)})?\\d{2,3}${NA}`, 'g');
  FINDING_KIND = new RegExp(`^(?:${alt(keys.findings)})-\\d+$`);
  RE_PR_REPO = new RegExp(`${NR}(${repos})(?: PR)? ?#(\\d+)${NA}`, 'g');
  RE_COMMIT = new RegExp(`${NR}(${repos}|main)@\`?([0-9a-f]{7,40})\`?${NA}`, 'g');
  RE_LEDGER_LINE = new RegExp(`${NR}(${repos})@\`?([0-9a-f]{7,40})\`?:((?:events/[0-9]{4}-[0-9]{2}-[0-9]{2}\\.jsonl)|(?:snapshot/[a-z][a-z0-9-]*-[0-9]+\\.[0-9]+/[a-z]+\\.(?:tsv|md))):([0-9]+)${NA}`, 'g');
  RE_MAIN_REPO = new RegExp(`${NR}(${repos})(?:\\s|\`|的|origin/)+$`);
}

/**
 * Set the staged projects only, the other keys as they are (configured or not): for a bundle without Core.ids, whose
 * staged projects src/data/atlas.ts buildAtlas reads from its version entities (stagedProjectsOf).
 */
export function configureStaged(staged: readonly string[]): void {
  keys = { ...keys, staged: [...staged] };
  const work = workPattern(alt(keys.staged));
  WORK_PARSE = workParse(alt(keys.staged));
  RE_RANGE = rangePattern(work);
  RE_WORK = new RegExp(`${NB}${work}${NA}`, 'g');
}

/** The keys in use (a copy). */
export function idKeys(): Required<IdKeys> {
  return { repos: [...keys.repos], findings: [...keys.findings], decisions: [...keys.decisions], staged: [...keys.staged] };
}

function overlaps(taken: [number, number][], s: number, e: number) {
  return taken.some(([a, b]) => s < b && e > a);
}

/**
 * Find references in plain text (Markdown source is fine: backticks around IDs are tolerated). A PR
 * is one whose repository the text writes, and so is a commit (`main@sha` after a repository,
 * RE_MAIN_REPO: "krepi main@…"; koine and build are casxi-build): a bare `#N`, `PR #N` or `main@sha`
 * names no repository and is text (koine/0.3/A02/T01, inference 22; `bareReferences` finds them).
 * Only the old reading (extractor/old-reading/) gives the repository a page's context stands for:
 * `prRepo` that of the bare numbers, `mainRepo` that of the bare `main@sha`.
 */
export function scanRefs(text: string, opts: { prRepo?: string; mainRepo?: string } = {}): Ref[] {
  const out: Ref[] = [];
  const taken: [number, number][] = [];
  const push = (r: Ref) => { out.push(r); };
  const claim = (s: number, e: number) => taken.push([s, e]);

  for (const m of text.matchAll(RE_RANGE)) {
    const members = expandRange(m[1], m[2]);
    if (!members) continue;
    const s = m.index!, e = s + m[0].length;
    for (const id of members) push({ kind: 'work', id, start: s, end: e, raw: m[0], range: true });
    claim(s, e);
  }
  for (const m of text.matchAll(RE_REQUIREMENT)) claim(m.index!, m.index! + m[0].length);
  // Ledger references first: their digits are no PR, their commit no commit of main.
  for (const m of text.matchAll(RE_LEDGER_SEQ)) {
    push({ kind: 'ledger', id: `台账#${m[1]}`, start: m.index!, end: m.index! + m[0].length, raw: m[0] });
    claim(m.index!, m.index! + m[0].length);
  }
  for (const m of text.matchAll(RE_LEDGER_LINE)) {
    push({ kind: 'ledger', id: `${normRepo(m[1])}@${m[2]}:${m[3]}:${m[4]}`, start: m.index!, end: m.index! + m[0].length, raw: m[0] });
    claim(m.index!, m.index! + m[0].length);
  }
  const simple: [RegExp, RefKind, (m: RegExpMatchArray) => string][] = [
    [RE_WORK, 'work', m => m[0]],
    [RE_ADR, 'adr', m => `ADR-${m[1]}`],
    [RE_FINDING, 'finding', m => m[0]],
    [RE_OD, 'owner-decision', m => m[0]],
    [RE_CAP, 'capability', m => m[0]],
    [RE_IF, 'interface', m => m[0]],
    [RE_STAGE, 'stage', m => m[0]],
  ];
  for (const [re, kind, id] of simple) {
    for (const m of text.matchAll(re)) {
      const s = m.index!, e = s + m[0].length;
      if (overlaps(taken, s, e)) continue;
      push({ kind, id: id(m), start: s, end: e, raw: m[0] });
      claim(s, e);
    }
  }
  for (const m of text.matchAll(RE_PR_REPO)) {
    const s = m.index!, e = s + m[0].length;
    if (overlaps(taken, s, e)) continue;
    push({ kind: 'pr', id: `${normRepo(m[1])}#${m[2]}`, start: s, end: e, raw: m[0] });
    claim(s, e);
  }
  if (opts.prRepo !== undefined) {
    const repo = opts.prRepo;
    for (const m of text.matchAll(RE_PR_BARE)) {
      const s = m.index!, e = s + m[0].length;
      if (overlaps(taken, s, e)) continue;
      push({ kind: 'pr', id: `${repo}#${m[1]}`, start: s, end: e, raw: m[0], inferredRepo: true });
      claim(s, e);
    }
  }
  for (const m of text.matchAll(RE_COMMIT)) {
    const s = m.index!, e = s + m[0].length;
    if (overlaps(taken, s, e)) continue;
    const written = m[1] === 'main' ? RE_MAIN_REPO.exec(text.slice(0, s))?.[1] : m[1];
    const repo = written === undefined ? opts.mainRepo : normRepo(written);
    if (repo === undefined) continue;
    push({ kind: 'commit', id: `${repo}@${m[2].slice(0, 7)}`, start: s, end: e, raw: m[0], inferredRepo: written === undefined });
    claim(s, e);
  }
  return out.sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
}

/** The references of a text that name no repository (`PR #12`, `#12`, `main@c7bdb98`), in order: none is an entity. */
export function bareReferences(text: string): Pick<Ref, 'start' | 'end' | 'raw'>[] {
  return scanRefs(text, { prRepo: '', mainRepo: '' }).filter(r => r.inferredRepo).map(({ start, end, raw }) => ({ start, end, raw }));
}

/** Entity kind of an entity id (best effort from its shape). */
export function kindOfId(id: string): string {
  if (/^ADR-\d{4}#/.test(id)) return 'decision';
  if (/^ADR-\d{4}$/.test(id)) return 'adr';
  if (FINDING_KIND.test(id)) return 'finding';
  if (/^OD-/.test(id)) return 'owner-decision';
  if (/^CAP-/.test(id)) return 'capability';
  if (/^IF-/.test(id)) return 'interface';
  if (/^R0\d$/.test(id)) return 'stage';
  if (/^[a-z-]+#\d+$/.test(id)) return 'pr';
  if (/^[a-z-]+@[0-9a-f]{7,40}$/.test(id)) return 'commit';
  if (id.startsWith('tag:')) return 'tag';
  if (/^[a-z]+@v\d/.test(id)) return 'checkpoint';
  if (/^[a-z]+@\d/.test(id)) return 'version';
  if (/#D\d+$/.test(id)) return 'criterion';
  if (id.startsWith('scope:')) return 'scope-item';
  if (id.startsWith('sample:')) return 'sample';
  const w = parseWorkId(id);
  if (w) return w.isTask ? 'task' : 'milestone';
  if (id.endsWith('.md')) return id.startsWith('progress/history/') ? 'record' : id.startsWith('docs/decisions/') ? 'adr' : 'doc';
  return 'project';
}
