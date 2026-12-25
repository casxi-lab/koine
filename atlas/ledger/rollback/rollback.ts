// The rollback of a switched project (koine/0.3/A05/T02 D5, inventory no 127–131; docs/governance/metadata.md,
// 切换、回退与演练 and 编号与租约; ADR-0076 decision 13): its status page rendered back to the current format from the
// ledger, the floor git takes numbers from after it, the records merged while it was switched, and the voids of its
// unused leases. Pure: the pages, the export's events and the records in, the pages and the events out (main.ts reads
// and writes).
//
// The pages. The template is the stage's page as it was before the cutover (the cutover pull request's first parent),
// else the pointer page: its head, its section intros (the ledger's where it has none; DD-241) and what follows a
// section's table are kept, the seven tables (OD-D285 question 2) are the ledger's (ledger/import/render.ts, its links
// rebased to the page; the findings and decisions from its projection, what it registered, changed, asked or answered
// after the cutover included, 记入 from `recordedIn`; DD-240; a task's work state the active-slot function's, `work`,
// as T56 has it, so an idle reserved row is PLANNED; DD-356; the milestone table derived from the tasks of the plan at
// --rev and the task table listing them, their notes from the claims and the events, `tasks`; koine/0.3/A05/T06 D3,
// 0.3's DD-408), 下一步 is the injected
// function's, and an exception section (指向页的例外节: 版本检查点, 样件登记) is the pointer page's, which its own pull requests
// changed meanwhile, one the pointer page added coming after the template's; so are the head lines the pointer page
// shares with the template by their key (krepi's 每周运行). The head gains `- 更新时间：`, the floor line and, when there are
// any, the records merged from the cutover on (入口可达: the status page links them). A split stage (krepi, ADR-0066) gets
// its milestone pages back the same way, each with its milestone's task table. The pages equal the pages before the
// cutover but for the ledger's values, the differences of writing (no 19), the date, the floor line and the records
// line (no 131).
//
// The numbers (编号与租约, 下限 and 作废; ADR-0076 decision 13). The project's own prefixes: the floor is the largest number
// the ledger ever leased, voided included, and the unused tails of its leases are voided. The shared prefix ADR, once the
// ledger leased ADR numbers (its five projects read 台账; OD-D301 question 2): a rollback of one of the five
// (SHARED_PREFIX_PROJECTS in kinds.ts) takes every project back to git for ADR numbers, from above the larger of the
// ledger's largest (voided included) and main's largest in docs/decisions/. A rollback of another project (krino) changes
// nothing for ADR numbers: the others go on leasing, koine's project session leases that project's, and its page gives
// no floor of ADR (OD-D661). Of either, the ADR numbers the project leased whose file main does not hold are voided
// (OD-D331; DD-243).

import { posix } from 'node:path';
import { SHARED_PREFIX_PROJECTS } from '../../shared/ledger/kinds.ts';
import { floorAfterRollback, type Group, type LedgerEvent } from '../../shared/ledger/projection.ts';
import { isSharedPrefix, type LedgerSpec } from '../../shared/ledger/spec.ts';
import { splitNumber } from '../../shared/ledger/guards.ts';
import { fromRoot, toRoot } from '../import/links.ts';
import { TABLE_HEADING } from '../import/read.ts';
import { renderedPath, renderStatus, type TaskLine } from '../import/render.ts';

/** The head line of the floor (removed before the comparison of no 131). */
export const FLOOR_LINE = '- 取号下限：';
/** The head line of the records merged while the project was switched. */
export const RECORDS_LINE = '- 切换期间合并的记录：';
const NEXT = '## 下一步';
const SEVEN = new Set(Object.values(TABLE_HEADING));
const own = <T>(m: Record<string, T>, k: string): T | undefined => (Object.hasOwn(m, k) ? m[k] : undefined);

export interface RollbackInput {
  spec: LedgerSpec;
  /** The column names of a table type (the table spec of main's metadata.md). */
  names(type: string): readonly string[];
  project: string;
  stage: string;
  /** The export's events and their main group. */
  events: readonly LedgerEvent[];
  group: Group;
  /** The stage's pages at the commit, path → text: the (pointer) status page and, split, its milestone pages. */
  pages: ReadonlyMap<string, string>;
  /** The same pages before the cutover, where they were there. */
  before: ReadonlyMap<string, string>;
  /** The items of 下一步 (the injected NextStepsFn's text, in order). */
  next: readonly string[];
  /** The records merged since the cutover (paths from the repository root), in the order they were merged. */
  records: readonly string[];
  /** The day of 更新时间 (America/Los_Angeles). */
  day: string;
  /** Main's largest ADR number (docs/decisions/), for the floor of ADR (OD-D331). */
  adrOnMain?: number;
  /** Where a decision the ledger answered is recorded (记入; render.ts RenderOptions.recordedIn, DD-240). */
  recordedIn?(decision: string): string | undefined;
  /**
   * A task's work state as the active-slot function gives it (render.ts RenderOptions.work; DD-356): an idle reserved
   * row PLANNED, a started task out of the slots BLOCKED, as T56 and the export's page say (DD-352); undefined, or
   * without it, the projection's.
   */
  work?(task: string): string | undefined;
  /** A milestone's name in the plan at --rev (render.ts RenderOptions.milestone; DD-418). */
  milestone?(id: string): string | undefined;
  /**
   * The stage's tasks as of the plan at --rev, cancelled ones left out (render.ts RenderOptions.tasks; koine/0.3/A05/T06
   * D3, 0.3's DD-408): the milestone table derived from them and the task table listing them, so that the page rendered
   * back reads against that plan as a page does (T08, T09); without them, the imported rows.
   */
  tasks?: readonly TaskLine[];
}

export const statusPage = (project: string, stage: string) => `progress/projects/${project}-${stage}.md`;

/**
 * The floor of each of the project's prefixes after its rollback: the largest number ever leased, voided included; and,
 * after a rollback of one of SHARED_PREFIX_PROJECTS, of a shared prefix (ADR) the ledger leased numbers of, the larger of
 * that and `adrOnMain`, main's largest ADR number (OD-D331: every project takes ADR numbers in git again from there).
 * Without `adrOnMain`, the ledger's alone (what the second step compares the page's floor with: no lease of ADR comes
 * after such a rollback). Another project's rollback has no floor of ADR (OD-D661): ADR numbers are leased as before, so
 * one written on the page would be lower than the ledger's at the next lease.
 */
export function rollbackFloors(spec: LedgerSpec, g: Group, project: string, adrOnMain?: number): Map<string, number> {
  const out = new Map<string, number>();
  for (const prefix of Object.keys(g.leases).sort()) {
    const shared = isSharedPrefix(spec, prefix);
    if (own(spec.prefixes, prefix) !== project && !shared) continue;
    if (shared && (g.leases[prefix].segments.length === 0 || !SHARED_PREFIX_PROJECTS.includes(project))) continue;
    out.set(prefix, Math.max(floorAfterRollback(g.leases[prefix]), shared ? adrOnMain ?? 0 : 0));
  }
  return out;
}

/**
 * The floor line of `project`'s page: each prefix's floor, and that git takes the numbers after it (ADR's for every
 * project, OD-D331); for a project not of SHARED_PREFIX_PROJECTS, that its rollback leaves the ADR numbers as they were
 * taken (OD-D661).
 */
export function floorLine(floors: ReadonlyMap<string, number>, project: string): string {
  const each = [...floors].map(([p, n]) => `\`${p}\` ${n}`).join('、');
  const five = SHARED_PREFIX_PROJECTS;
  const adr = !five.includes(project) ? `；ADR 号不因本项目回退而改在 git 上取：${five.join('、')} 都为“台账”时照旧从台账领，本项目的由 koine 的项目会话代领，OD-D661`
    : floors.has('ADR') ? '；`ADR` 另取 main 上的最大号中较大的一个，各项目都照它在 git 上取号，OD-D331' : '';
  return `${FLOOR_LINE}${each || '—'}（台账中分配过的最大号，含作废；回退之后在 git 上取号从下一个起，ADR-0076 决策 13${adr}）。`;
}

/** The floors the floor line of a status page gives, prefix → number; undefined when the page has no floor line. */
export function pageFloors(page: string): Map<string, number> | undefined {
  const line = page.split('\n').find(l => l.startsWith(FLOOR_LINE));
  if (line === undefined) return undefined;
  const each = line.slice(FLOOR_LINE.length).split('（')[0];
  return new Map([...each.matchAll(/`([^`]+)` ([0-9]+)/g)].map(m => [m[1], Number(m[2])]));
}

/** The prefixes whose floor on the page (`given`) is lower than the ledger's (`floors`), as `prefix page < ledger`. */
export function lowerFloors(floors: ReadonlyMap<string, number>, given: ReadonlyMap<string, number> | undefined): string[] {
  return [...floors].filter(([p, n]) => (given?.get(p) ?? 0) < n).map(([p, n]) => `\`${p}\` ${given?.get(p) ?? '—'} < ${n}`);
}

/** What the voids of a rollback read beyond the group: main's ADR numbers and the project of a leasing event (by seq). */
export interface VoidInput {
  /** The ADR numbers of main's `docs/decisions/` (merged). */
  adrOnMain: ReadonlySet<number>;
  /** The project of the event at a seq (the lease of a shared prefix is the leasing project's, OD-D301 question 2). */
  projectAt(seq: number): string | undefined;
}

/**
 * The `id.void` of each unused tail of the project's leases in `g` (编号与租约, 作废): per leased segment, the numbers
 * after the largest one an event names; a segment no event names is void whole. With `o`, the ADR numbers the project
 * leased (a segment still leased whose lease is its) that main holds no file of, one void per run in a segment (OD-D331).
 */
export function voidDrafts(spec: LedgerSpec, g: Group, project: string, o?: VoidInput): { type: 'id.void'; subject: string; payload: { from: number; to: number } }[] {
  const used = new Map<string, number[]>();
  for (const subject of Object.keys(g.subjects)) {
    const n = splitNumber(subject);
    if (n) used.set(n.prefix, [...(used.get(n.prefix) ?? []), n.n]);
  }
  const out: { type: 'id.void'; subject: string; payload: { from: number; to: number } }[] = [];
  for (const prefix of Object.keys(g.leases).sort()) {
    if (isSharedPrefix(spec, prefix)) {
      if (o) out.push(...sharedVoids(g.leases[prefix].segments, prefix, project, o));
      continue;
    }
    if (own(spec.prefixes, prefix) !== project) continue;
    for (const s of g.leases[prefix].segments) {
      if (s.state !== 'leased') continue;
      const inside = (used.get(prefix) ?? []).filter(n => n >= s.from && n <= s.to);
      const from = inside.length ? Math.max(...inside) + 1 : s.from;
      if (from <= s.to) out.push({ type: 'id.void', subject: prefix, payload: { from, to: s.to } });
    }
  }
  return out;
}

/** The voids of a shared prefix's segments the project leased: the numbers main holds no file of, in runs. */
function sharedVoids(segments: Group['leases'][string]['segments'], prefix: string, project: string, o: VoidInput): { type: 'id.void'; subject: string; payload: { from: number; to: number } }[] {
  const out: { type: 'id.void'; subject: string; payload: { from: number; to: number } }[] = [];
  for (const s of segments) {
    if (s.state !== 'leased' || o.projectAt(s.seq) !== project) continue;
    let from: number | undefined;
    for (let n = s.from; n <= s.to + 1; n++) {
      const open = n <= s.to && !o.adrOnMain.has(n);
      if (open && from === undefined) from = n;
      if (!open && from !== undefined) {
        out.push({ type: 'id.void', subject: prefix, payload: { from, to: n - 1 } });
        from = undefined;
      }
    }
  }
  return out;
}

interface Section { heading: string; lines: string[] }
interface Doc { head: string[]; sections: Section[] }

/** A page cut at its `##` and `###` headings. */
function cut(text: string): Doc {
  const doc: Doc = { head: [], sections: [] };
  for (const l of text.replace(/\n+$/, '').split('\n')) {
    if (/^#{2,3} /.test(l)) doc.sections.push({ heading: l.trim(), lines: [] });
    else if (doc.sections.length) doc.sections[doc.sections.length - 1].lines.push(l);
    else doc.head.push(l);
  }
  return doc;
}

const isTable = (l: string) => l.trimStart().startsWith('|');
/** A section's lines before its first table line (or list item), and after its last. */
function around(lines: readonly string[], item: (l: string) => boolean): { intro: string[]; outro: string[] } {
  const first = lines.findIndex(item);
  if (first === -1) return { intro: trimBlank(lines), outro: [] };
  let last = first;
  while (last + 1 < lines.length && item(lines[last + 1])) last++;
  return { intro: trimBlank(lines.slice(0, first)), outro: trimBlank(lines.slice(last + 1)) };
}
function trimBlank(lines: readonly string[]): string[] {
  let a = 0, b = lines.length;
  while (a < b && lines[a].trim() === '') a++;
  while (b > a && lines[b - 1].trim() === '') b--;
  return lines.slice(a, b);
}
/** The pointer page's sentence of a section (本节的内容在 atlas 台账) is not a section intro. */
const pointerSentence = (l: string) => l.includes('atlas 台账') || l.includes('指向页');
const key = (l: string) => (/^- ([^：]+)：/.exec(l)?.[1]);

/** `lines` moved from the rendered page's place to `page`'s (links rebased). */
const rebase = (lines: readonly string[], page: string, from: string) => lines.map(l => fromRoot(toRoot(l, from), page));

/** The pages of the rollback pull request, path → text. */
export function rollbackPages(i: RollbackInput): Map<string, string> {
  const here = renderedPath(i.project, i.stage);
  const index = statusPage(i.project, i.stage);
  const rendered = cut(renderStatus({ spec: i.spec, names: i.names, ...(i.recordedIn ? { recordedIn: i.recordedIn } : {}), ...(i.work ? { work: i.work } : {}), ...(i.milestone ? { milestone: i.milestone } : {}), ...(i.tasks ? { tasks: i.tasks } : {}) }, i.project, i.stage, i.events, i.group));
  const renderedOf = new Map(rendered.sections.map(s => [s.heading, s.lines]));
  const pointer = cut(i.pages.get(index) ?? '');
  const template = i.before.has(index) ? cut(i.before.get(index)!) : pointer;
  const fromPointer = template === pointer;
  const out = new Map<string, string>();

  // The head: the template's, 更新时间 of the day, the pointer's lines of the same key, the floor and the records.
  const pointerHead = new Map(pointer.head.filter(l => key(l) !== undefined && !pointerSentence(l)).map(l => [key(l)!, l]));
  const head: string[] = [];
  let updatedAt = -1;
  for (const l of template.head) {
    const k = key(l);
    if (l.startsWith('# ')) head.push(l.replace(/（指向页）$/, ''));
    else if (fromPointer && l.trim() !== '' && (pointerSentence(l) || k === undefined)) continue;
    else if (k === '更新时间') updatedAt = head.length;
    else head.push(k !== undefined && pointerHead.has(k) ? pointerHead.get(k)! : l);
  }
  const bullet = (n: number) => key(head[n] ?? '') !== undefined;
  if (updatedAt === -1) updatedAt = head.findIndex((_, n) => bullet(n));
  const updated = `- 更新时间：${i.day}（America/Los_Angeles）。`;
  if (updatedAt === -1) head.splice(head.findIndex(l => l.startsWith('# ')) + 1, 0, '', updated);
  else head.splice(updatedAt, 0, updated);
  const last = head.reduce((at, _, n) => (bullet(n) ? n : at), -1);
  head.splice(last + 1, 0, floorLine(rollbackFloors(i.spec, i.group, i.project, i.adrOnMain), i.project),
    ...(i.records.length ? [`${RECORDS_LINE}${i.records.map(r => `[${r.slice(r.lastIndexOf('/') + 1, -3)}](${posix.relative(posix.dirname(index), r)})`).join('、')}。`] : []));
  const page: string[] = [...trimBlank(head), ''];

  const split = [...i.pages.keys()].some(p => p !== index);
  const pointerSections = new Map(pointer.sections.map(s => [s.heading, s.lines]));
  for (const s of template.sections) {
    if (SEVEN.has(s.heading)) {
      const r = renderedOf.get(s.heading);
      // a stage the ledger gives no slots has no 活动位数
      if (!r) continue;
      // the rendered section: the ledger's intro (DD-241), then the table; the intro written is the page's before the
      // cutover, the ledger's where there is none (the same text: the ledger imported it, and it does not change while
      // the project is switched: the mirror does not read the pointer page at the cutover's merge, DD-264)
      const rendered = trimBlank(r);
      const first = rendered.findIndex(isTable);
      const rows = first === -1 ? [] : rendered.slice(first);
      const { intro, outro } = fromPointer
        ? { intro: rebase(trimBlank(first === -1 ? rendered : rendered.slice(0, first)), index, here), outro: [] }
        : around(s.lines, isTable);
      // a split stage's tasks are on its milestone pages: the index keeps the section's intro (krepi's list of them)
      if (split && s.heading === TABLE_HEADING.tasks) {
        if (intro.length) page.push(s.heading, '', ...intro, '');
        continue;
      }
      if (rows.length === 0) continue;
      page.push(s.heading, '', ...(intro.length ? [...intro, ''] : []), ...rebase(rows, index, here), '', ...(outro.length ? [...outro, ''] : []));
    } else if (s.heading === NEXT) {
      const { intro, outro } = fromPointer ? { intro: [], outro: [] } : around(s.lines, l => /^\d+\. /.test(l));
      page.push(NEXT, '', ...(intro.length ? [...intro, ''] : []), ...i.next.map((t, n) => `${n + 1}. ${t}`), '', ...(outro.length ? [...outro, ''] : []));
    } else {
      // an exception section: the pointer page's, as its own pull requests left it
      page.push(s.heading, '', ...trimBlank(pointerSections.get(s.heading) ?? s.lines), '');
    }
  }
  // an exception section the pointer page added while the project was switched (a first 版本检查点, a sample
  // register): after the template's, in the pointer page's order
  const inTemplate = new Set(template.sections.map(s => s.heading));
  for (const s of pointer.sections) {
    if (inTemplate.has(s.heading) || SEVEN.has(s.heading) || s.heading === NEXT) continue;
    page.push(s.heading, '', ...trimBlank(s.lines), '');
  }
  out.set(index, `${page.join('\n').replace(/\n+$/, '')}\n`);

  // A split stage's milestone pages: the template's title and intro, the milestone's task table.
  for (const [path, text] of i.pages) {
    if (path === index) continue;
    const m = /-([a-z])([0-9]{2})\.md$/.exec(path);
    const rows = m ? renderedOf.get(`### ${i.project}/${i.stage}/${m[1].toUpperCase()}${m[2]}`) : undefined;
    if (!rows) continue;
    const t = (i.before.get(path) ?? text).replace(/\n+$/, '').split('\n');
    const first = t.findIndex(isTable);
    const top = first === -1 ? t.filter(l => l.startsWith('# ') || !pointerSentence(l)) : t.slice(0, first);
    const intro = trimBlank(top).length > 1 ? trimBlank(top)
      : [...trimBlank(top), '', `[${i.project} ${i.stage} 阶段：当前状态](${posix.relative(posix.dirname(path), index)}) 的里程碑页；里程碑行、下一步、待负责人决定与发现登记见该页。`];
    const after = first === -1 ? [] : around(t.slice(first), isTable).outro;
    out.set(path, `${[...intro, '', ...rebase(trimBlank(rows), path, here), ...(after.length ? ['', ...after] : [])].join('\n')}\n`);
  }
  return out;
}

/** The effectivity table (T55) with the project's row reading 已回退. */
export function rolledBackRow(tracking: string, project: string): string {
  const re = new RegExp(`^(\\| ${project} \\| [^|]+ \\| )台账( \\|)$`, 'm');
  if (!re.test(tracking)) throw new Error(`docs/governance/tracking.md: ${project}'s row in the effectivity table does not read 台账`);
  return tracking.replace(re, '$1已回退$2');
}

/**
 * The overview's (progress/README.md) project row with its work state 见台账 back to IN PROGRESS (T16; DD-405): the
 * cell under 工作状态 in the header of the row's table, so the header of now (`Project|状态|工作状态|…`) and the variant
 * before the migration (`Project|工作状态|当前权威记录`, koine/0.3/C00/T00) both read; the other cells as written.
 * Undefined when the project has no row whose 工作状态 reads 见台账.
 */
export function overviewRow(readme: string, project: string): string | undefined {
  const lines = readme.split('\n');
  // a table line's cells, split at the pipes a backslash does not escape: the first and last parts are outside the table
  const parts = (l: string) => l.split(/(?<!\\)\|/);
  let column = -1;
  for (let n = 0; n < lines.length; n++) {
    if (!isTable(lines[n])) {
      column = -1;
      continue;
    }
    const cells = parts(lines[n]);
    // the first line of a table is its header
    if (n === 0 || !isTable(lines[n - 1])) {
      column = cells.findIndex(c => c.trim() === '工作状态');
      continue;
    }
    if (column === -1 || cells[1]?.trim() !== `casξ · ${project}` || cells[column]?.trim() !== '见台账') continue;
    cells[column] = cells[column].replace('见台账', 'IN PROGRESS');
    lines[n] = cells.join('|');
    return lines.join('\n');
  }
  return undefined;
}
