// `record new` (koine/0.3/A03/T00 D1, D2 and D3's inventory no 32; ADR-0074 decision 8; koine's docs/governance/metadata.md,
// 历史记录, 单份记录 and 宣称与证据键): the writing tool writes the seven records of a task (start, batch, close, stop,
// decision, plan change and the single record of an S task) and hands their claims to the ledger.
//
// `npm run -s ledger:write -- record new <kind> [<task>] --<key> <value> … [--body <file>] [--write] [--no-claims] [--json]`
//
// - The record (inventory no 1–7): the file `progress/history/<project>/<date>-<slug>-<ending>.md` (RECORD_KINDS), its
//   YAML head from the flags, one per key (`--criteria-checked D1,D2`; KEY_FORMS), the keys the kind may have as
//   metadata.md's kind table and key tables give them (read from the worktree, extractor/lib/metadata.ts), in the order of
//   the kind's template head; the criteria line (TS-09) of the batch kinds; the title; and the template's sections as a
//   skeleton (`skeleton`), or the text of `--body <file>` after the title. The date is the day in America/Los_Angeles.
// - Preview and write (no 8): without `--write` the record is printed and nothing written; with it the file is written
//   in the worktree, nothing committed or pushed. A merged record (its path in origin/main's first-parent history) is
//   refused (no 10: a section appended to a merged record is written by hand); a file the worktree holds is refused
//   unless `--replace`, and is the single record's file when it is completed.
// - Where it runs (no 9): the project is recognised from the tool's working directory with the ledger agent's function
//   (ledger/agent/worktree.ts): from tools/skills/ or skills-live it is refused, outside a worktree too (a record is
//   written in the project's koine worktree); the task must be the worktree's project's.
// - Modes (no 11): the effectivity table read as the agent reads it (effectivity.ts): a project without a row writes the
//   record only; 影子 and 已回退 hand its claims as `shadow`, 台账 as `ledger`. `--no-claims` writes the file only and
//   previews the claims (a probe pull request on the real koine, no 72).
// - single (no 12, no 32, no 37): only for a project in 台账 and from SINGLE_FROM on (shared/single.ts; refused otherwise,
//   saying to write a start and a close record instead), the day judged the earlier of the record's and today
//   (`startDay`); in two steps: `--freeze` writes the head's start side and the section 冻结, `--complete --frozen
//   <commit>` completes it after the section was compared, byte for byte, with the one at `frozen`. `start` (and
//   `submit`) refuse a start claim on a path ending `-single.md` the same way (`singleStartRefusal`, koine#1394 review 1
//   R1-1).
// - Size (0.2's DD-162): a batch or close record of a project in SIZE_READINGS, and a single record's second section, get
//   the line of the two readings of size in their skeleton (`withSizeLine`).
// - Numbers (no 13, 24, 25): a new number is a placeholder `{{<prefix>:<label>}}`, filled by the project session with
//   `fill`, or given as taken. For a project in 台账 each number of the record is judged as CI's step 台账引用 judges it
//   (ci/ledger-refs.ts numberProblem): a new one outside the project's lease, a reference neither in the ledger nor at
//   most its prefix's floor, is refused. What is written like a placeholder and is none is refused as `fill` refuses it.
// - Claims (no 14–22): what the record claims as the reconciler reads it (ledger/reconcile/records.ts readRecord), as
//   `claim.propose` drafts with the record's path: the start's claim is made by `start <task> --record <path>`, not here
//   (no 14); `merged` is never proposed, the reconciler writes `record.merged` at the merge (OD-D602; no 22), which the
//   preview shows. The claims are previewed by the agent (its guards), or locally while it does not answer.
// - The check (check.ts; koine/0.4/A05/T03 D1): before writing, and in a preview, the record is checked by itself with the
//   extractor's checks of front matter; an error refuses it, a warning is said. Nothing is extracted: the rest is judged by
//   CI's job `extractor` on the pull request (OD-D648). `--no-readback` is taken, for the commands written with it, and
//   does nothing.
// - The pull request (no 26, OD-D603): the line 台账：待证 seq a–b for its body is printed (`prLine`); the ledger holds no
//   pull request number: `pending --pr <n>` finds the claims proposed for the record's path on the pull request's branch.
// - A record changed after its claims were proposed (no 27): `pending` and `record new` say where the record and the
//   proposed claims differ (numbers.ts claimMismatches).

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { leasedPrefixes, numbersInGit, numberProblem, numberTokens, type LedgerView, type NumberToken } from '../../ci/ledger-refs.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { parseTableSpec, tableSpec, type TableSpec } from '../../extractor/lib/spec.ts';
import { splitFrontMatter } from '../../parse/frontmatter.ts';
import { numberListProblem } from '../../shared/command/numbers.ts';
import type { Diagnostic } from '../../shared/model.ts';
import { FREEZE_HEADING, SECOND_HEADING, sectionOf, SINGLE_FROM, singleEnding } from '../../shared/single.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { ownerOf, replay } from '../../shared/ledger/projection.ts';
import { sharedInGit, type LedgerSpec } from '../../shared/ledger/spec.ts';
import type { Answer } from '../agent/agent.ts';
import { KeyDirectory } from '../export/keys.ts';
import { readHead, readRecord, type ClaimDraft } from '../reconcile/records.ts';
import { checkRecord, type PageRules, type RecordCheck } from './check.ts';
import { AgentFailed, AgentUnreachable, NoAnswer, noAnswer } from './client.ts';
import { one, UsageError, type Args } from './forms.ts';
import type { Local } from './local.ts';
import { claimMismatches, malformedPlaceholders, placeholders, PLACEHOLDER_FORM, proposedFor } from './numbers.ts';

type Day = string;

/** The effective day of S05 (shared/single.ts, where the gate reads it too); tests inject a day (`RecordRun.singleFrom`). */
export { SINGLE_FROM };

/** The kinds `record new` writes. */
export const KINDS = ['start', 'batch', 'close', 'stop', 'decision', 'plan-change', 'single'] as const;
export type Kind = (typeof KINDS)[number];

/**
 * Each kind's template, file name ending and title (设计定): the four batch kinds as templates/batch-record.md's table gives
 * them; start, single and plan-change after their templates' titles, and the endings `-start` and `-plan-change` after the
 * precedents (metadata.md 引用的写法), `-single` after metadata.md 单份记录. tests/ledger/record.test.ts compares them with
 * the templates.
 */
export const RECORD_KINDS: Record<Kind, { template: string; ending(batch?: number): string; title(task: string, batch?: number, title?: string): string }> = {
  start: { template: 'templates/task-start.md', ending: () => 'start', title: t => `开工记录：${t}` },
  batch: { template: 'templates/batch-record.md', ending: n => `batch${n}`, title: (t, n) => `批次记录：${t} 批 ${n}` },
  close: { template: 'templates/batch-record.md', ending: () => 'close', title: t => `关闭记录：${t}` },
  stop: { template: 'templates/batch-record.md', ending: () => 'stop', title: (t, n) => `停止记录：${t} 批 ${n}` },
  decision: { template: 'templates/batch-record.md', ending: () => 'decision', title: (t, n) => `决策记录：${t} 批 ${n}` },
  'plan-change': { template: 'templates/plan-change-record.md', ending: () => 'plan-change', title: (_t, _n, title) => `计划变更记录：${title ?? ''}` },
  single: { template: 'templates/single-record.md', ending: () => 'single', title: t => `单份记录：${t}` },
};

/** How a key is given on the command line and written in the head. */
type Form = 'date' | 'scalar' | 'int' | 'list' | 'texts' | 'counts' | 'quoted' | 'strings' | 'batches' | 'limits' | 'reviews' | 'reopened';

/**
 * The keys `record new` writes, by form (metadata.md's two key tables). `list`: comma-separated or the flag again;
 * `texts`: the flag once per item; `counts`: `key=integer`; `quoted`/`strings`: `key=text` (criteria_progress's values
 * quoted, as the key table asks); `batches`: `<batch>=<criteria>` (`2=` for none); `limits`: `<batch>=integer`;
 * `reviews`: `round=1,role=review,…` once per report; `reopened`: `<task>:<after_batch>:<criteria>`.
 */
export const KEY_FORMS: Readonly<Record<string, Form>> = {
  date: 'date', date_end: 'date', baseline: 'list', frozen: 'scalar', denominators: 'counts', context: 'texts', batches: 'batches', review_limits: 'limits',
  batch: 'int', criteria_checked: 'list', criteria_unchecked: 'int', criteria_progress: 'quoted', criteria_others: 'list', result: 'scalar',
  budget_used: 'int', budget_prs: 'list', gate_runs_used: 'int', prs: 'list', merges: 'list', artifacts: 'list', artifact_rows: 'counts',
  artifact_sha256: 'strings', adrs: 'list', findings: 'list', resolves: 'list', absorbs: 'list', rejects: 'list', defers: 'list',
  reviews: 'reviews', answers: 'list', commands: 'list', tasks: 'list', criteria_reopened: 'reopened',
};

/**
 * Where the keys go that a kind's template head lacks (设计定; batch 1, review 1 R1-6), each placed after the first key of
 * its list that the order holds, in this order (a key placed is a place for the next): `date_end` after `date` and `tasks`
 * after `task`, as metadata.md's table of the keys all kinds share lists them (and the single and plan-change templates);
 * a close's `closes` and `result` after `batch`, as the precedents (progress/history/koine/2026-12-16-a04-t05-close.md);
 * a plan change's `baseline` after `tasks`, as the plan changes of progress/history/ have it; the rest in
 * templates/batch-record.md's order: `batches`, `review_limits` and `criteria_others` after `denominators`, a start's `prs` … `resolves`
 * after `rejects` (before `defers`), a plan change's `merges` after `prs`, its `artifacts` … after `criteria_reopened`
 * (before `adrs`) and `findings`, `resolves` after `adrs`. A key no place takes goes last (none of metadata.md's, a test
 * checks).
 */
const PLACES: readonly (readonly [string, readonly string[]])[] = [
  ['date_end', ['date']], ['tasks', ['task']], ['closes', ['batch']], ['result', ['closes']], ['baseline', ['tasks']],
  ['batches', ['denominators']], ['review_limits', ['batches']], ['criteria_others', ['review_limits']], ['prs', ['rejects']], ['merges', ['prs']],
  ['artifacts', ['criteria_reopened', 'merges']], ['artifact_rows', ['artifacts']], ['artifact_sha256', ['artifact_rows']],
  ['adrs', ['artifact_sha256']], ['findings', ['adrs']], ['resolves', ['findings']],
];

/** The order of a kind's head: `kind`, its template head's keys (`template`), and the keys that lack placed (PLACES). */
export function headOrder(template: readonly string[]): string[] {
  const order = [...new Set(['kind', ...template])];
  for (const [key, after] of PLACES) {
    const at = after.find(k => order.includes(k));
    if (!order.includes(key) && at !== undefined) order.splice(order.indexOf(at) + 1, 0, key);
  }
  return order;
}

/** The single record's start side (ADR-0083 decision 3; templates/single-record.md), written at `--freeze`, and its data files. */
const FREEZE_KEYS = new Set(['date', 'task', 'baseline', 'denominators', 'context', 'absorbs', 'rejects', 'defers', 'artifacts', 'artifact_rows', 'artifact_sha256']);
/**
 * Keys of the start side that `--complete` adds to: the data files, listed at `--freeze` for those frozen and at
 * `--complete` for the close side's. A list's new items are appended; a map's path the head at `frozen` holds keeps its
 * value (another is a usage error), another path takes the value given (`addTo`).
 */
const COMPLETE_ADDS = new Set(['artifacts', 'artifact_rows', 'artifact_sha256']);

/** Switches of `record new` beside --write, --json and --help. */
export const RECORD_SWITCHES = ['no-claims', 'no-readback', 'replace', 'freeze', 'complete'] as const;
/** Flags of `record new` that are not keys. */
const RECORD_FLAGS = new Set(['body', 'title', 'slug', 'socket', 'agent-user', 'koine', 'worktrees', 'label', 'session', 'role']);

const flagOf = (key: string) => key.replace(/_/g, '-');
const keyOf = (flag: string) => flag.replace(/-/g, '_');

/** Today in America/Los_Angeles, from an ISO time. */
export function laDayOf(iso: string): Day {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso));
}

/**
 * The day a single record's start is judged by (ADR-0083 decision 20; koine#1394 verification 1 V1-1): the earlier of the
 * record's day (its `date`, the freeze day of its file name) and today. A start is proposed on the day it is made (the
 * draft pull request opens, decision 4; `start` proposes today): a record named with a later day does not start later
 * than today, and one named with an earlier day froze then, so a task frozen before the effective day writes two
 * records (decision 20: started before it, it writes both). `record new single` and `start` read it alike: a `--date`
 * later than today is judged as today.
 */
export function startDay(named: Day | undefined, today: Day): Day {
  return named !== undefined && named < today ? named : today;
}

/**
 * Why a single record of `task` started on `day` (`startDay`) is not written (ADR-0083 decisions 13 and 20), or undefined
 * when it is: only for a project in 台账 (`state`, its row of the effectivity table) and from S05's effective day on
 * (`from`: SINGLE_FROM, or a test's day). `record new single` judges its record with it, and `start` a start claim on a
 * single record's path (`singleStartRefusal`).
 */
export function singleRefusal(o: { task: string; project: string; state: LedgerState | undefined; day: Day; from: Day }): string | undefined {
  const instead = `write two records instead: record new start ${o.task} …, and at the close record new close ${o.task} … (metadata.md 单份记录)`;
  if (o.state !== '台账') return `a single record is written only for a project in 台账 (ADR-0083 decision 13); ${o.project} reads ${o.state ?? 'no row'} in the effectivity table: ${instead}`;
  if (o.day < o.from) return `a single record is written from the effective day of S05 on (ADR-0083 decision 20), ${o.from}, and this one starts ${o.day}: ${instead}`;
  return undefined;
}

/**
 * Why a drafted start claim on a single record's path is refused (koine#1394 review 1 R1-1), or undefined: a
 * `claim.propose` of `start` whose record's file name ends `-single.md` (shared/single.ts `singleEnding`), from `start
 * <task> --record <path>` or a `submit --draft`, is judged as `record new single` judges the record (`singleRefusal`:
 * the task's project in 台账, from S05's effective day on), the day `startDay` of the file name's date and today. The
 * ledger agent's guards and the reconciler tell a single record's task by that path alone and do not read the effective
 * day (README, The writing tool, Known limits): this keeps the session's side from proposing a start the exemption of
 * batch 1 (ADR-0083 decision 4) would read as a single record's before S05 is in effect.
 */
export function singleStartRefusal(draft: Readonly<Record<string, unknown>>, o: { spec: LedgerSpec; effectivity: ReadonlyMap<string, LedgerState>; today: Day; from: Day }): string | undefined {
  const payload = draft.payload as { claim?: unknown; record?: unknown } | undefined;
  if (draft.type !== 'claim.propose' || payload?.claim !== 'start' || typeof payload.record !== 'string' || !singleEnding(payload.record)) return undefined;
  const task = String(draft.subject);
  const project = ownerOf(o.spec, task) ?? task;
  const named = /^([0-9]{4}-[0-9]{2}-[0-9]{2})-/.exec(path.posix.basename(payload.record))?.[1];
  const why = singleRefusal({ task, project, state: o.effectivity.get(project), day: startDay(named, o.today), from: o.from });
  return why && `start ${task} --record ${payload.record}: a start claim on a single record's path is judged as record new single judges the record: ${why}`;
}

// --- the head --------------------------------------------------------------------------------

const PLAIN = /^[A-Za-z][A-Za-z0-9@#._/+-]*$/;
const RESERVED = /^(?:true|false|null|yes|no|on|off|y|n)$/i;

/** A scalar as the head writes it: plain when YAML reads it back as the same string, else double-quoted (JSON's quoting is YAML's). */
function scalar(v: unknown, quote = false): string {
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  const s = String(v);
  return !quote && PLAIN.test(s) && !RESERVED.test(s) ? s : JSON.stringify(s);
}

const flow = (items: readonly string[]) => `[${items.join(', ')}]`;
/** A flow mapping; `bare`: its keys are batch numbers, written as integers (the templates' and the precedents' `{1: [D1]}`). */
const mapping = (entries: readonly [string, string][], bare = false) => `{${entries.map(([k, v]) => `${bare && /^[1-9][0-9]*$/.test(k) ? k : scalar(k)}: ${v}`).join(', ')}}`;

/** One key's line(s) of the head. */
function headLine(key: string, value: unknown): string {
  const form = KEY_FORMS[key];
  if (key === 'kind' || key === 'task' || form === 'scalar') return `${key}: ${scalar(value)}`;
  if (key === 'closes') return `${key}: ${String(value)}`;
  switch (form) {
    case 'date':
      return `${key}: ${String(value)}`;
    case 'int':
      return `${key}: ${String(value)}`;
    case 'list':
      return `${key}: ${flow((value as unknown[]).map(x => scalar(x)))}`;
    case 'texts':
      return [`${key}:`, ...(value as string[]).map(x => `  - ${scalar(x)}`)].join('\n');
    case 'counts':
    case 'strings':
    case 'quoted':
    case 'limits':
      return `${key}: ${mapping(Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, scalar(v, form === 'quoted')]), form === 'limits')}`;
    case 'batches':
      return `${key}: ${mapping(Object.entries(value as Record<string, string[]>).map(([k, v]) => [k, flow(v.map(x => scalar(x)))]), true)}`;
    case 'reviews':
      return `${key}: ${flow((value as Record<string, unknown>[]).map(r => mapping(Object.entries(r).map(([k, v]) => [k, scalar(v)]))))}`;
    case 'reopened':
      return `${key}: ${flow((value as { task: string; after_batch: number; criteria: string[] }[]).map(r => mapping([['task', scalar(r.task)], ['after_batch', String(r.after_batch)], ['criteria', flow(r.criteria.map(x => scalar(x)))]])))}`;
    default:
      throw new Error(`no form for ${key}`);
  }
}

/** The head's text, keys in `order` (then as given); read back, it must give the same values (a bug otherwise). */
export function headText(values: ReadonlyMap<string, unknown>, order: readonly string[]): string {
  const ord = [...new Set(order)];
  const keys = [...ord.filter(k => values.has(k)), ...[...values.keys()].filter(k => !ord.includes(k))];
  const text = ['---', ...keys.map(k => headLine(k, values.get(k))), '---', ''].join('\n');
  const back = splitFrontMatter(text).data;
  const want = Object.fromEntries(keys.map(k => [k, values.get(k)]));
  if (!back || jcs(back) !== jcs(want)) throw new Error(`the head does not read back as written: ${JSON.stringify(back)} for ${JSON.stringify(want)}`);
  return text;
}

/** A flag's values as its key's form (usage errors on a malformed value). */
export function keyValue(key: string, raw: readonly string[]): unknown {
  const form = KEY_FORMS[key];
  const flag = `--${flagOf(key)}`;
  const single = () => {
    if (raw.length > 1) throw new UsageError(`${flag} is given ${raw.length} times`);
    return raw[0];
  };
  const int = (v: string, what = flag) => {
    if (!/^[0-9]+$/.test(v)) throw new UsageError(`${what} ${v} is not a whole number`);
    return Number(v);
  };
  const items = (v: readonly string[]) => v.flatMap(x => x.split(',')).map(x => x.trim()).filter(Boolean);
  const pairs = (f: (v: string, k: string) => unknown) => Object.fromEntries(raw.map(x => {
    const eq = x.indexOf('=');
    if (eq < 1) throw new UsageError(`${flag} ${x}: key=value`);
    return [x.slice(0, eq), f(x.slice(eq + 1), x.slice(0, eq))];
  }));
  switch (form) {
    case 'date': {
      const v = single();
      if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(v)) throw new UsageError(`${flag} ${v} is not a day YYYY-MM-DD`);
      return v;
    }
    case 'scalar':
      return single();
    case 'int':
      return int(single());
    case 'list':
      return items(raw);
    case 'texts':
      return [...raw];
    case 'counts':
      return pairs((v, k) => int(v, `${flag} ${k}=`));
    case 'quoted':
    case 'strings':
      return pairs(v => v);
    case 'batches':
      return pairs((v, k) => {
        int(k, `${flag} batch`);
        return items([v]);
      });
    case 'limits':
      return pairs((v, k) => {
        int(k, `${flag} batch`);
        return int(v, `${flag} ${k}=`);
      });
    case 'reviews':
      return raw.map(x => Object.fromEntries(x.split(',').map(kv => {
        const eq = kv.indexOf('=');
        if (eq < 1) throw new UsageError(`${flag} ${x}: key=value,… (round, role, commit or draft_sha256, verdict, sha256, and lens, pr)`);
        const k = kv.slice(0, eq).trim();
        const v = kv.slice(eq + 1).trim();
        return [k, k === 'round' ? int(v, `${flag} round=`) : v];
      })));
    case 'reopened':
      return raw.map(x => {
        const m = /^([^:]+):([0-9]+):(.*)$/.exec(x);
        if (!m) throw new UsageError(`${flag} ${x}: <task>:<after_batch>:<criteria>`);
        return { task: m[1], after_batch: Number(m[2]), criteria: items([m[3]]) };
      });
    default:
      throw new UsageError(`${flag} cannot be given on the command line`);
  }
}

// --- the body --------------------------------------------------------------------------------

/** The criteria line (TS-09; metadata.md 批次记录): `本批勾选：D1、D2`, a run of three or more as `D4–D6`; or `本批未勾选（第 n 次）`. */
export function criteriaLine(checked: readonly string[] | undefined, unchecked: number | undefined): string | undefined {
  if (unchecked !== undefined) return `本批未勾选（第 ${unchecked} 次）`;
  if (!checked) return undefined;
  const n = (c: string) => (/^D([0-9]+)$/.exec(c) ? Number(c.slice(1)) : NaN);
  const out: string[] = [];
  for (let i = 0; i < checked.length;) {
    let j = i;
    while (j + 1 < checked.length && n(checked[j + 1]) === n(checked[j]) + 1) j++;
    if (j - i >= 2) out.push(`${checked[i]}–${checked[j]}`);
    else for (let k = i; k <= j; k++) out.push(checked[k]);
    i = j + 1;
  }
  return `本批勾选：${out.join('、')}`;
}

/**
 * The template's sections as a skeleton: its headings (## and ###), each with the labels of its plain list items
 * (`- 基线：待填写`) and the header of its tables (with one row of 待填写), or 待填写; under the title, the labels of
 * the list before the first heading. The template's instructions (paragraphs, items that start with bold, the tables
 * before the first heading) are not copied. `part`: the sections from `from` (a heading) to `to` (excluded).
 */
export function skeleton(template: string, part: { from?: string; to?: string } = {}): string {
  const lines = splitFrontMatter(template).body.split('\n');
  const sections: { heading?: string; kept: string[] }[] = [{ kept: [] }];
  let table = false;
  let on = part.from === undefined;
  for (const l of lines) {
    if (/^# /.test(l)) continue;
    const h = /^(#{2,3}) /.exec(l);
    if (h) {
      if (part.from !== undefined && l === part.from) on = true;
      else if (part.to !== undefined && l === part.to) on = false;
      if (on) sections.push({ heading: l, kept: [] });
      table = false;
      continue;
    }
    if (!on) continue;
    const s = sections[sections.length - 1];
    const row = /^\|/.test(l);
    if (row && s.heading !== undefined && !table) {
      // A table of a section: its header, and one row to fill.
      const cells = l.split('|').length - 2;
      s.kept.push(l, `| ${Array(cells).fill('---').join(' | ')} |`, `| ${Array(cells).fill('待填写').join(' | ')} |`);
    }
    table = row;
    const item = /^- (?!\*\*)([^：\n]+)：/.exec(l);
    if (item) s.kept.push(`- ${item[1].trim()}：待填写`);
  }
  const out: string[] = [];
  for (const s of sections) {
    if (s.heading === undefined) {
      if (s.kept.length > 0) out.push(...s.kept, '');
      continue;
    }
    out.push(s.heading, '', ...(s.kept.length > 0 ? s.kept : ['待填写']), '');
  }
  return out.join('\n');
}

/**
 * The projects whose batch and close records report two readings of size, net (insertions less deletions) and inserted
 * lines, by the rows of the line caps table of the task's start record, and where that rule is (0.2's DD-162; krepi:
 * plans/krepi.md 任务行与执行, 规模上限的读法, KD-250). Settled by koine/0.3/A03/T00 batch 3 (设计定): the command gives the
 * line in the skeleton of a batch, a close and a single record's second section, the readings being the record's text
 * (one per row of that table), not a key of the key tables; a `--body` gets the rule said instead (`finish`).
 */
export const SIZE_READINGS: ReadonlyMap<string, string> = new Map([['krepi', 'plans/krepi.md#任务行与执行, 规模上限的读法']]);

/** The line of the two readings (DD-162), a label of the skeleton's form (`- <label>：待填写`). */
export const SIZE_LINE = '- 规模的两种读数（净增与插入行，按开工记录行数上限表的各行；plans/krepi.md“规模上限的读法”）：待填写';

/** `skel` with SIZE_LINE after its `- 判据：待填写` line (at its head when it has none), for a project of SIZE_READINGS (`rule`). */
export function withSizeLine(skel: string, rule: string | undefined): string {
  if (rule === undefined) return skel;
  const lines = skel.split('\n');
  const at = lines.indexOf('- 判据：待填写');
  lines.splice(at === -1 ? 0 : at + 1, 0, SIZE_LINE);
  return lines.join('\n');
}

// --- the command -----------------------------------------------------------------------------

/** What `record new` needs from the tool (main.ts). */
export interface RecordRun {
  args: Args;
  out(line: string): void;
  err(line: string): void;
  now(): string;
  /** The koine worktree the record is written into (`--koine`, else the checkout of this atlas/). */
  koine: string;
  /** Where relative paths of `--body` are read from (npm's INIT_CWD). */
  pathsFrom: string;
  project: string;
  state?: LedgerState;
  mode?: 'shadow' | 'ledger';
  local: Local;
  /** The agent's preview of drafts, or the local one while it does not answer (`unreachable` then says why). */
  preview(drafts: Record<string, unknown>[]): Promise<{ answer: Answer; unreachable?: string }>;
  /**
   * Write previewed drafts (ids kept; the stale `expect` previewed and sent again); the answers in order. Throws
   * AgentUnreachable when the agent does not answer (the record is written then: `finish` says how to hand its claims),
   * NoAnswer when the claims were sent (DD-427), AgentFailed among them when the agent answered `internal` (DD-460).
   */
  write(drafts: Record<string, unknown>[], first: Answer): Promise<Answer[]>;
  /** Print an answer's outcomes and what waits (main.ts print). */
  print(a: Answer): void;
  /** SINGLE_FROM unless a test injects a day. */
  singleFrom?: Day;
}

class Refusal extends Error {}

const readTextOr = (p: string): string | undefined => (existsSync(p) ? readFileSync(p, 'utf8') : undefined);

/**
 * The last metadata.md read, its rules and its table spec, with the table spec in force then (`tableSpec()`, by which a page
 * without a spec of its own is read): the page is about 186 kB, and a process that runs the command many times (the
 * tests, where a parse takes about 0.3 s) parses it once while the text and that spec stay the same.
 */
let lastRules: { readonly text: string; readonly spec: TableSpec | undefined; readonly page: Readonly<PageRules> } | undefined;

/** The worktree's metadata.md (the kind table, the two key tables and its table spec); only read, never changed (the type says so: V2-2). */
function rulesOf(koine: string): Readonly<PageRules> {
  const text = readTextOr(path.join(koine, 'docs/governance/metadata.md'));
  if (text === undefined) throw new Refusal(`${koine} has no docs/governance/metadata.md`);
  const spec = tableSpec();
  if (lastRules?.text !== text || lastRules.spec !== spec) {
    const ctx = parseCtx('0'.repeat(40));
    lastRules = { text, spec, page: { rules: parseMetadataRules(text, ctx).rules, table: parseTableSpec(text, ctx).spec ?? spec } };
  }
  return lastRules.page;
}

/**
 * `record new`: 0 done; 1 refused, or the record written and its claims not handed (or not all): the agent answered the
 * preview and could not be reached for the write; 3 the agent did not answer the preview of claims to be written: nothing
 * written; 5 the record written, its claims sent and no answer: they may be in the ledger (DD-427).
 */
export async function recordNew(r: RecordRun): Promise<number> {
  try {
    return await run(r);
  } catch (e) {
    if (e instanceof Refusal) {
      r.err(`ledger:write: record new: ${e.message}`);
      return 1;
    }
    throw e;
  }
}

async function run(r: RecordRun): Promise<number> {
  const { args, local } = r;
  const spec = local.pages.spec;
  const kind = args.positionals[0] as Kind | undefined;
  if (!kind || !(KINDS as readonly string[]).includes(kind)) throw new UsageError(`record new <kind> [<task>] …: the kind is one of ${KINDS.join(', ')}`);
  if (args.positionals.length > 2) throw new UsageError('record new takes the kind and one task');
  const freeze = args.switches.has('freeze');
  const complete = args.switches.has('complete');
  if ((freeze || complete) && kind !== 'single') throw new UsageError('--freeze and --complete are the two steps of a single record');
  if (kind === 'single' && freeze === complete) throw new UsageError('a single record is written in two steps: --freeze, then --complete --frozen <commit> (metadata.md 单份记录)');

  // The flags: the keys the kind may have, the tool's.
  const page = rulesOf(r.koine);
  const rules = page.rules;
  const allowed = rules.recordSchemas?.get(kind);
  if (!allowed) throw new Refusal(`metadata.md's kind table gives no keys of ${kind}`);
  const values = new Map<string, unknown>();
  for (const [flag, raw] of args.flags) {
    if (RECORD_FLAGS.has(flag)) continue;
    const key = keyOf(flag);
    if (key === 'kind' || key === 'task' || key === 'closes') throw new UsageError(`--${flag}: ${key === 'task' ? 'the task is the argument after the kind' : `${key} is written by the command`}`);
    if (!allowed.has(key)) throw new UsageError(`a ${kind} record has no ${key} (metadata.md, 历史记录)`);
    if (!Object.hasOwn(KEY_FORMS, key)) throw new UsageError(`--${flag} cannot be given on the command line`);
    if (kind === 'single' && freeze && !FREEZE_KEYS.has(key)) throw new UsageError(`--${flag}: at --freeze a single record holds the head's start side only (${[...FREEZE_KEYS].join(', ')}); the rest is written at --complete`);
    const value = keyValue(key, raw);
    if (key === 'answers' || key === 'commands') {
      const why = numberListProblem(key, value, (page.table?.projectKeys ?? []).map(p => p.key));
      if (why) throw new UsageError(`--${flag}: ${why}`);
    }
    values.set(key, value);
  }
  for (const s of args.switches) if (!['write', 'json', 'help', ...RECORD_SWITCHES].includes(s)) throw new UsageError(`record new has no --${s}`);

  // The task and the project (no 9: the worktree's).
  const task = args.positionals[1];
  const taskShape = new RegExp(spec.shapes.task);
  if (task !== undefined && !taskShape.test(task)) throw new UsageError(`${task} is not a task`);
  if (task === undefined && kind !== 'plan-change') throw new UsageError(`a ${kind} record names its task: record new ${kind} <task>`);
  if (task !== undefined && ownerOf(spec, task) !== r.project) throw new Refusal(`${task} is ${ownerOf(spec, task)}'s; this is a worktree of ${r.project} (写入者, 认项目): write it from a worktree of ${ownerOf(spec, task)}`);
  const title = one(args, 'title');
  if (kind === 'plan-change' && !title) throw new UsageError('a plan change has a title: --title <text> (计划变更记录：<title>)');
  const slug = one(args, 'slug') ?? (task ? task.split('/').slice(2).join('-').toLowerCase() : undefined);
  if (!slug || !/^[a-z0-9][a-z0-9.-]*$/.test(slug)) throw new UsageError(`the file name's part after the date: --slug <lowercase letters, digits, . and -> (${slug ?? 'none given'})`);
  const today = laDayOf(r.now());
  // A single record keeps the freeze day as its date and file name; the day the second section is written is date_end.
  const date = (values.get('date') as string | undefined) ?? (kind === 'single' && complete ? frozenDay(r.koine, r.project, slug) : today);
  values.set('date', date);
  if (kind === 'single' && complete && today !== date && !values.has('date_end')) values.set('date_end', today);
  const batchKinds = rules.batchKinds ?? new Set();
  if (kind === 'single' && complete) values.set('batch', 1);
  const batch = values.get('batch') as number | undefined;
  if (batchKinds.has(kind) && kind !== 'single' && batch === undefined) throw new UsageError(`a ${kind} record has its batch: --batch <n>`);
  if (batchKinds.has(kind) && !(kind === 'single' && freeze) && values.has('criteria_checked') === values.has('criteria_unchecked')) {
    throw new UsageError('exactly one of --criteria-checked and --criteria-unchecked (TS-09)');
  }
  const file = `progress/history/${r.project}/${date}-${slug}-${RECORD_KINDS[kind].ending(batch)}.md`;

  // single (no 12, no 37): only in 台账, from the effective day on, the day the earlier of the record's and today (V1-1).
  if (kind === 'single') {
    const why = singleRefusal({ task: task!, project: r.project, state: r.state, day: startDay(date, today), from: r.singleFrom ?? SINGLE_FROM });
    if (why) throw new Refusal(why);
  }

  // Where it goes (no 8, 10).
  const git = new GitRepo(r.koine, 'casxi-build');
  const full = path.join(r.koine, file);
  let existing: string | undefined;
  try {
    const main = await git.resolveRef('origin/main');
    if (!main) throw new Refusal(`origin/main does not resolve in ${r.koine}: whether ${file} is merged cannot be told`);
    const merged = (await git.tryRun(['log', '--first-parent', '-1', '--format=%H', main, '--', file]))?.trim();
    if (merged) throw new Refusal(`${file} is merged (origin/main ${merged.slice(0, 8)}): a merged record is not rewritten; a section appended to it is written by hand (metadata.md 追加的一节)`);
    existing = readTextOr(full);
    if (existing !== undefined && !complete && !args.switches.has('replace')) throw new Refusal(`${file} is in the worktree already: --replace to write it again`);
    if (complete && existing === undefined) throw new Refusal(`${file} is not in the worktree: a single record is completed where --freeze wrote it`);

    // The text.
    const template = readTextOr(path.join(r.koine, RECORD_KINDS[kind].template));
    if (template === undefined) throw new Refusal(`${RECORD_KINDS[kind].template} is not in ${r.koine}`);
    const order = Object.keys(splitFrontMatter(template).data ?? {});
    const bodyFile = one(args, 'body');
    const given = bodyFile === undefined ? undefined : readFileSync(path.resolve(r.pathsFrom, bodyFile), 'utf8').replace(/\s*$/, '\n');
    const head = new Map<string, unknown>([['kind', kind], ['date', date], ...(task ? [['task', task] as [string, unknown]] : [])]);
    let freezeText: string | undefined;
    if (complete) {
      const frozen = await frozenCheck(git, file, existing!, values.get('frozen'));
      freezeText = frozen.section;
      const old = readHead(existing) ?? {};
      for (const [k, v] of Object.entries(old)) if (k !== 'kind') head.set(k, v);
      // The start side is not given again (FREEZE_KEYS, whatever the worktree's head holds); the close side's keys take the
      // values given, also at a second --complete; the data files add to the frozen ones (addTo).
      for (const [k, v] of values) {
        if (k === 'date') continue;
        if (FREEZE_KEYS.has(k) && !COMPLETE_ADDS.has(k)) throw new UsageError(`--${flagOf(k)}: ${k} is of the start side, which --freeze wrote and which is not changed from frozen on (ADR-0083 decision 3): a value to correct is written in the second section`);
        head.set(k, COMPLETE_ADDS.has(k) ? addTo(k, head.get(k), v, frozen.head[k]) : v);
      }
      head.set('date', old.date ?? date);
    } else for (const [k, v] of values) head.set(k, v);
    if (kind === 'close' || (kind === 'single' && complete)) head.set('closes', true);
    if (kind === 'single' && complete && !head.has('frozen')) throw new UsageError('--complete --frozen <commit>');
    const required = [...(rules.requiredKeys?.get(kind) ?? [])].filter(k => !(kind === 'single' && freeze && !FREEZE_KEYS.has(k)));
    const missing = required.filter(k => !head.has(k)).map(k => `--${flagOf(k)}`);
    if (missing.length > 0) throw new UsageError(`a ${kind} record needs ${missing.join(', ')} (metadata.md, 历史记录)`);

    const line = batchKinds.has(kind) && !(kind === 'single' && freeze) ? criteriaLine(head.get('criteria_checked') as string[] | undefined, head.get('criteria_unchecked') as number | undefined) : undefined;
    const titled = `# ${RECORD_KINDS[kind].title(task ?? '', batch, title)}\n\n`;
    // DD-162: the two readings of size of a batch, a close and a single record's second section, for the projects that report them.
    const sizes = (kind === 'batch' || kind === 'close' || (kind === 'single' && complete)) ? SIZE_READINGS.get(r.project) : undefined;
    let body: string;
    if (kind === 'single' && freeze) body = given ?? skeleton(template, { from: FREEZE_HEADING, to: SECOND_HEADING });
    // At --complete: after 冻结, the text of --body, or the second section a first --complete wrote (from its heading on), or the skeleton.
    else if (kind === 'single') body = `${freezeText!.replace(/\s*$/, '')}\n\n${given ?? fromHeading(existing!, SECOND_HEADING) ?? withSizeLine(skeleton(template, { from: SECOND_HEADING }), sizes)}`;
    else body = given ?? withSizeLine(skeleton(template), sizes);
    const text = `${headText(head, headOrder(order))}\n${line ? `${line}\n\n` : ''}${titled}${body.replace(/\s*$/, '\n')}`;

    return await finish(r, { kind, file, full, text, git, page, existing, freeze, ...(sizes && given !== undefined ? { sizes } : {}) });
  } finally {
    git.close();
  }
}

/** The day of the single record of `slug` that --freeze wrote in the worktree (its file name's). */
function frozenDay(koine: string, project: string, slug: string): Day {
  const dir = path.join(koine, 'progress/history', project);
  const re = new RegExp(`^([0-9]{4}-[0-9]{2}-[0-9]{2})-${slug.replace(/[.]/g, '\\.')}-single\\.md$`);
  const days = (existsSync(dir) ? readdirSync(dir) : []).map(f => re.exec(f)?.[1]).filter((d): d is string => d !== undefined);
  if (days.length === 0) throw new Refusal(`no single record of ${slug} in progress/history/${project}/: --freeze writes it first`);
  if (days.length > 1) throw new UsageError(`several single records of ${slug} (${days.join(', ')}): --date <the freeze day>`);
  return days[0];
}

/**
 * A data-file key at --complete (COMPLETE_ADDS): `artifacts`' new items after the head's; a map's path that the head at
 * `frozen` holds keeps its value (given again with another, a usage error: ADR-0083 decision 3), another path takes the
 * value given.
 */
function addTo(key: string, now: unknown, given: unknown, frozen: unknown): unknown {
  if (Array.isArray(given)) {
    const had = Array.isArray(now) ? now : [];
    return [...had, ...given.filter(x => !had.includes(x))];
  }
  const out: Record<string, unknown> = { ...(now !== null && typeof now === 'object' ? now : {}) };
  const kept = frozen !== null && typeof frozen === 'object' ? (frozen as Record<string, unknown>) : {};
  for (const [p, v] of Object.entries(given as Record<string, unknown>)) {
    if (Object.hasOwn(kept, p) && jcs(kept[p]) !== jcs(v)) throw new UsageError(`--${flagOf(key)} ${p}=${String(v)}: ${p} is a data file frozen with ${String(kept[p])} at frozen (ADR-0083 decision 3): it is not changed; a value to correct is written in the second section`);
    out[p] = v;
  }
  return out;
}

/** `text` from the line `heading` to its end, when it has that line. */
function fromHeading(text: string, heading: string): string | undefined {
  const lines = text.split('\n');
  const at = lines.indexOf(heading);
  return at === -1 ? undefined : lines.slice(at).join('\n');
}

/**
 * Inventory no 32 (ADR-0083 decision 3; metadata.md 单份记录): before a single record is completed, its section 冻结 in the
 * worktree reads byte for byte as at `frozen` (`koine@<commit>`); returns that section and the head at `frozen`.
 */
async function frozenCheck(git: GitRepo, file: string, existing: string, frozen: unknown): Promise<{ section: string; head: Record<string, unknown> }> {
  if (typeof frozen !== 'string') throw new UsageError('--complete --frozen <commit> (koine@<commit>: the commit the start was approved on)');
  const sha = await git.resolveRef(frozen.replace(/^koine@/, ''));
  if (!sha) throw new Refusal(`--frozen ${frozen} is no commit of ${git.dir}`);
  const then = await git.readFile(sha, file);
  if (then === undefined) throw new Refusal(`${file} is not at ${frozen}: frozen names the commit of the draft pull request that holds the section ${FREEZE_HEADING.slice(3)}`);
  const was = sectionOf(then, FREEZE_HEADING);
  const now = sectionOf(existing, FREEZE_HEADING);
  if (was === undefined) throw new Refusal(`${file} at ${frozen} has no section ${FREEZE_HEADING.slice(3)}`);
  if (now !== was) throw new Refusal(`the section ${FREEZE_HEADING.slice(3)} of ${file} differs from ${frozen}'s (ADR-0083 decision 3: from frozen on it is not changed; a value to correct is written in the second section)${now === undefined ? ': the worktree\'s has none' : ''}`);
  return { section: now, head: readHead(then) ?? {} };
}

interface Built {
  kind: Kind; file: string; full: string; text: string; git: GitRepo; page: Readonly<PageRules>; existing?: string; freeze: boolean;
  /** The rule of the two readings of size (SIZE_READINGS) when --body gave the text: said, not written (DD-162). */
  sizes?: string;
}

async function finish(r: RecordRun, b: Built): Promise<number> {
  const { args, local } = r;
  const spec = local.pages.spec;
  const json = args.switches.has('json');
  const say = json ? r.err : r.out;
  const write = args.switches.has('write');
  const noClaims = args.switches.has('no-claims');

  // The claims (no 14–22), as the reconciler reads the record; the start's is `start`'s.
  const head = readHead(b.text) ?? {};
  const reading = readRecord(spec, b.file, head);
  const claims = reading.claims.filter(c => c.claim !== 'start');
  const drafts = claims.map(c => ({ type: 'claim.propose', subject: c.subject, payload: { claim: c.claim, record: b.file, values: c.values } }));
  const hasRow = r.state !== undefined;

  say(`record new ${b.kind}: ${b.file}${write ? '' : ' (preview)'}`);
  if (!json) r.out(b.text.replace(/\n$/, ''));
  if (b.kind === 'start' || (b.kind === 'single' && b.freeze)) say(`the start's claim is not this command's: \`start ${String(head.task)} --record ${b.file}\` proposes it when the pull request opens (inventory no 14)`);
  if (b.sizes) say(`size: the record reports the two readings of size, net and inserted lines, by the rows of the start record's table of line caps (${b.sizes}; 0.2's DD-162): --body gave the text, the line \`${SIZE_LINE.slice(2, SIZE_LINE.indexOf('：'))}\` is not added`);

  // Numbers (no 13, 24, 25).
  const texts = new Map([[b.file, b.text]]);
  const malformed = malformedPlaceholders(texts);
  if (malformed.length > 0) {
    for (const m of malformed) r.err(`refused: ${m.file}:${m.line}: ${m.text}`);
    throw new Refusal(`${malformed.length} place(s) of the record are written like a placeholder and are none; nothing written: ${PLACEHOLDER_FORM}`);
  }
  const ps = placeholders(spec, texts);
  if (ps instanceof Error) throw new Refusal(ps.message);
  for (const p of ps) say(`{{${p.prefix}:${p.label}}}: a number to take, filled by the project session with \`fill ${b.file} --write\` before committing`);
  if (r.mode === 'ledger') {
    const problems = await numberProblems(b.git, spec, local, r.project, b.text);
    for (const l of problems.info) say(`numbers: ${l}`);
    if (problems.refused.length > 0) {
      for (const p of problems.refused) r.err(`refused: ${p.code}: ${p.message} (${b.file}:${p.line})`);
      throw new Refusal('a number of the record is not this project\'s to write (编号与租约); nothing written');
    }
  }

  // The claims previewed (the agent's guards), and where the record differs from claims proposed earlier (no 27).
  let answer: Answer = { ok: true, outcomes: [], rejected: [] };
  let unreachable: string | undefined;
  if (!hasRow) say(`claims: ${r.project} has no row in the effectivity table: the record is written, no claim is handed (三种模式)${claims.length ? `; it carries ${claims.map(c => `${c.claim} ${c.subject}`).join(', ')}` : ''}`);
  else if (drafts.length > 0) {
    for (const c of claims) say(`claim: ${c.claim} ${c.subject} ${JSON.stringify(c.values)}`);
    ({ answer, unreachable } = await r.preview(drafts));
    if (!json) r.print(answer);
    if (!answer.ok) {
      if (json) r.out(JSON.stringify({ ...answer, record: recordJson(b) }, null, 2));
      throw new Refusal(whyRefused(answer, claims));
    }
  } else say('claims: the record carries none');
  const mismatches = claimMismatches(reading.claims, proposedFor(spec, local.events, b.file));
  for (const m of mismatches) r.err(`warning: ${m}`);
  if (hasRow) say(`merged: at the merge the reconciler writes record.merged ${b.file} (commit: the merge commit), in ${reading.project}'s ${r.mode} group; the session does not propose it (OD-D602)`);
  else say(`merged: the reconciler does not read ${r.project}'s records (no row): no record.merged`);

  // The check of the record by itself (check.ts), a preview's too.
  if (args.switches.has('no-readback')) say('--no-readback does nothing: no extraction runs here, with it or without');
  const check = await checkRecord(b.git, b.file, b.text, b.page, ps);
  say(`check: ${b.file} by itself: ${check.errors.length} error(s), ${check.warnings.length} warning(s); its links and quotations, the checks across records and the join are judged by CI's job \`extractor\` on the pull request (OD-D648)`);
  for (const d of check.errors) r.err(`  error: ${d.code}: ${d.message}${lineOf(d)}`);
  for (const d of check.warnings) say(`  warning: ${d.code}: ${d.message}${lineOf(d)}`);
  if (check.errors.length > 0) {
    if (json) r.out(JSON.stringify({ ...answer, record: recordJson(b, check) }, null, 2));
    throw new Refusal(`the record has ${check.errors.length} error(s) of its own; nothing written`);
  }

  if (!write) {
    say(prLine({ project: r.project, hasRow, mode: r.mode, claims: drafts.length, noClaims, written: false, file: b.file }));
    if (json) r.out(JSON.stringify({ ...answer, record: recordJson(b, check) }, null, 2));
    return 0;
  }
  const send = hasRow && drafts.length > 0 && !noClaims;
  if (send && unreachable) {
    r.err(`ledger:write: nothing was written: ${unreachable}`);
    return 3;
  }
  mkdirSync(path.dirname(b.full), { recursive: true });
  writeFileSync(b.full, b.text);
  say(`written: ${b.file} (${Buffer.byteLength(b.text)} bytes, SHA-256 ${createHash('sha256').update(b.text).digest('hex')}); not committed`);
  if (!send) {
    say(prLine({ project: r.project, hasRow, mode: r.mode, claims: drafts.length, noClaims, written: true, file: b.file }));
    if (json) r.out(JSON.stringify({ ...answer, record: recordJson(b, check) }, null, 2));
    return 0;
  }
  // With --json: the preview with the record, then the write's answers (main.ts print), as the other commands give them.
  if (json) r.out(JSON.stringify({ ...answer, record: recordJson(b, check) }, null, 2));
  let answers: Answer[];
  try {
    answers = await r.write(drafts, answer);
  } catch (e) {
    // The agent answered the preview, not the write: the file is there, its claims are not handed (or not all).
    if (!(e instanceof AgentUnreachable)) throw e;
    if (e instanceof NoAnswer) {
      // The claims were sent: handed again only with the ids they have, as `submit --draft` keeps them (DD-427).
      r.err(`ledger:write: record new: ${b.file} is written; its claims were handed${e instanceof AgentFailed ? ', and' : ' with'} ${noAnswer(e, 'save the JSON below (on the standard output) to a file, without the drafts found, and `submit --draft <file> --write` (not `record new … --replace`, which gives new ids)')}`);
      r.out(JSON.stringify({ outcomes: (e.request.events as unknown[]).map(event => ({ status: 'preview', event })) }));
      say(prLine({ project: r.project, hasRow, mode: r.mode, claims: drafts.length, noClaims, written: true, file: b.file, unanswered: e instanceof AgentFailed ? 'internal' : true }));
      return 5;
    }
    r.err(`ledger:write: record new: ${b.file} is written; its claims are not handed, or not all: the ledger agent does not answer (${e.message}). ${HAND_AGAIN}`);
    say(prLine({ project: r.project, hasRow, mode: r.mode, claims: drafts.length, noClaims, written: true, file: b.file, unreachable: true }));
    return 1;
  }
  const outcomes = answers.flatMap(a => a.outcomes ?? []);
  const stored = outcomes.filter(o => o.status === 'stored').map(o => o.seq!);
  const queued = outcomes.filter(o => o.status === 'queued').length;
  // Refused: by the last answer (a stale expect refused at first is previewed and sent again; main.ts writePreviewed).
  const final = answers.at(-1)!;
  const refused = (final.outcomes ?? []).filter(o => o.status === 'refused' || o.status === 'skipped').length;
  say(prLine({ project: r.project, hasRow, mode: r.mode, claims: drafts.length, noClaims, written: true, file: b.file, stored, queued, refused }));
  if (refused > 0) r.err(`the record is written; ${refused} claim(s) were not stored: correct what the reason says, then ${HAND_AGAIN.replace(/^When the agent answers, /, '')}`);
  return final.ok ? 0 : 1;
}

/**
 * Why the preview of the claims failed, ending with the agent's code and reason (DD-535): the guards refused a claim, or
 * the agent did not take the request (`peer-cwd`, say) and no guard judged any.
 */
function whyRefused(a: Answer, claims: readonly ClaimDraft[]): string {
  const o = a.outcomes?.find(x => x.status === 'refused');
  if (!o) return `the ledger agent did not take the preview of the claims, so the guards judged none; nothing written: ${a.code}: ${a.reason}`;
  const c = claims[o.index];
  return `a claim of the record is refused by the guards; nothing written: ${c.claim} ${c.subject}: ${o.code}: ${o.reason}`;
}

/**
 * How the claims of a written record are handed when they were not (batch 1, review 1 R1-4): proposed again, a claim of
 * the same record replaces the pending one (ledger/reconcile/decide.ts pendingClaims keeps the latest by group, subject,
 * claim and record).
 */
const HAND_AGAIN = 'When the agent answers, hand them with the same `record new … --replace --write` (a claim proposed again for the same record is the one the ledger waits on, the latest), or write the drafts a `--json` preview prints with `submit --draft <file> --write`.';

const lineOf = (d: Diagnostic) => (d.src ? ` (${d.src.path}${d.src.line ? `:${d.src.line}` : ''})` : '');

const recordJson = (b: Built, check?: RecordCheck) => ({ path: b.file, text: b.text, sha256: createHash('sha256').update(b.text).digest('hex'), ...(check ? { check } : {}) });

/** The seqs as the line writes them: `a–b` when consecutive, else each. */
export function seqRange(seqs: readonly number[]): string {
  const s = [...seqs].sort((a, b) => a - b);
  if (s.length === 0) return '';
  return s.every((x, i) => i === 0 || x === s[i - 1] + 1) ? (s.length === 1 ? String(s[0]) : `${s[0]}–${s.at(-1)}`) : s.join('、');
}

/**
 * The line of the pull request's body (inventory no 26; OD-D603): 台账：待证 seq a–b, what waits in the agent's queue as
 * such, and what the reconciler writes at the merge (OD-D602). The ledger keeps no pull request number: `pending --pr`
 * finds the claims by the record's path.
 */
export function prLine(p: { project: string; hasRow: boolean; mode?: string; claims: number; noClaims: boolean; written: boolean; file: string; stored?: readonly number[]; queued?: number; refused?: number; unreachable?: boolean; unanswered?: boolean | 'internal' }): string {
  if (!p.hasRow) return `台账：不交宣称（${p.project} 不在台账生效表，只写记录）`;
  const head = `台账${p.mode === 'shadow' ? '（影子）' : ''}：`;
  const merged = `；合并后由对账器写 \`record.merged\`（${p.file}）`;
  if (p.claims === 0) return `${head}本记录没有要交的宣称${merged}`;
  if (p.noClaims) return `${head}未交宣称（--no-claims，只写文件；本记录载有 ${p.claims} 条）${merged}`;
  if (!p.written) return `${head}待证 ${p.claims} 条（预演；写入后给出 seq）${merged}`;
  if (p.unanswered) return `${head}宣称已发出、${p.unanswered === 'internal' ? '代理答 `internal`' : '没有得到答复'}，可能已存入（记录已写；怎样查证与补交见上）${merged}`;
  if (p.unreachable) return `${head}宣称未交或未交全（记录已写，台账代理不可达；补交见上）${merged}`;
  const parts: string[] = [];
  if (p.stored && p.stored.length > 0) parts.push(`待证 seq ${seqRange(p.stored)}`);
  if (p.queued) parts.push(`${p.stored?.length ? '另' : '待证'} ${p.queued} 条在台账代理的待发队列中（补交后以 \`pending --pr <编号>\` 读 seq）`);
  if (p.refused) parts.push(`${p.refused} 条未存入（见上）`);
  return `${head}${parts.join('，')}${merged}`;
}

/** The numbers of the record judged as CI's step 台账引用 judges them (ci/ledger-refs.ts), on the exported events and main's key directory. */
async function numberProblems(git: GitRepo, spec: Local['pages']['spec'], local: Local, project: string, text: string): Promise<{ refused: { code: string; message: string; line: number }[]; info: string[] }> {
  const prefixes = leasedPrefixes(spec, p => local.pages.effectivity.has(p));
  const allLedger = sharedInGit(p => local.pages.effectivity.get(p)).length === 0;
  const tokens = new Map<string, { t: NumberToken; line: number }>();
  text.split('\n').forEach((l, i) => {
    for (const t of numberTokens(l, prefixes, allLedger)) if (!tokens.has(t.token)) tokens.set(t.token, { t, line: i + 1 });
  });
  if (tokens.size === 0) return { refused: [], info: [] };
  const keys = local.pages.keys instanceof KeyDirectory && local.pages.keys.ranges.length > 0 ? local.pages.keys : undefined;
  const view: LedgerView = {
    projection: replay(spec, local.events), events: new Map(local.events.map(ev => [ev.seq, ev])), ...(keys ? { keys } : {}),
    head: { seq: local.events.at(-1)?.seq ?? 0, ...(local.ledger?.at ? { at: local.ledger.at } : {}) },
  };
  const inGit = await numbersInGit(git, 'origin/main', [...tokens.keys()], prefixes, allLedger);
  const found = [...tokens.values()].flatMap(({ t, line }) => {
    const p = numberProblem(t, project, view, inGit);
    return p ? [{ ...p, line }] : [];
  });
  // As the CI step: without the export or a key at main, what it finds is told, not refused (ADR-0076 decision 10).
  const why = !local.ledger ? 'origin/ledger is not in the checkout' : !keys ? 'main\'s key directory holds no key' : undefined;
  if (why) return { refused: [], info: [`${why}: judged as information only`, ...found.map(p => `${p.code}: ${p.message} (line ${p.line})`)] };
  return { refused: found, info: [] };
}

export type { ClaimDraft };
