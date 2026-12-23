// The gate on new bare references: koine's rule for PR and commit references (its
// docs/governance/metadata.md, section 引用的写法) applied to the lines a commit adds or changes.
// The rule's text is the page's; this module is how the extractor checks it.
//
// - Input: the lines `git diff -M` (renames detected) adds between the commit read, R, and its first
//   parent P (lib/git.ts `lineDiff`): for a pull request's test merge commit that is the pull
//   request against main, for a merge queue's merge commit (OD-D461) the pull request against main
//   or the entry ahead of it in the queue, for a push to main the merged change. With `--worktree`,
//   R is the working tree (the files of its index, at their working-tree versions) and P is K of
//   lib/history.ts, the newest commit of origin/main's first-parent chain that HEAD contains. Only
//   koine is read.
// - Not judged: a commit without a parent; a commit whose committer date (America/Los_Angeles) is
//   before BARE_REFS_FROM, so extracting an older commit gives what it gave before (with
//   `--worktree` there is no such date); a line moved as it is (`unpairedLines`); and files other
//   than Markdown documents (`isMarkdownDocument`: `*.md` outside atlas/), of which also the
//   records under progress/history/ (archived ones too) whose file name starts with a day before
//   BARE_REFS_FROM, and symbolic links. Nor, in the commit that rolls a project back to git (its row of the
//   ledger effectivity table reads 台账 at P and 已回退 at R), the status page of the stage the row names and
//   that stage's milestone pages: the command writes them back (ledger/rollback/), so their lines are the
//   registers' as they stood before the cutover or as the ledger took them, not new writing
//   (`restoredPage`; koine/0.3/A04/T07 D3, 0.3's DD-467). Every other page of that commit is judged.
// - The rule (`bareRefs`): a PR is written `<repository key>#<number>` and a commit
//   `<repository key>@<commit>`, the keys being the page's (`MetadataRules.repoKeys`). The error
//   `gate-bare-pr` is a `#<number>` that no repository key directly precedes, or a PR reference the
//   site reads in a repository (`RE_PR_REPO` of shared/ids.ts; no key within a longer name, `homelab-build#145`, 0.2's
//   DD-196) that is not written key, `#`, number;
//   `gate-bare-main` is `main@<commit>`, whatever is written before it; `台账#<seq>` is no PR reference. Not read: the front matter,
//   code blocks and block quotes at any depth, link destinations, reference definitions and URLs
//   (`maskUrls`); link text is read. A `#<number>` that `RE_PR_REPO` does not read is not reported
//   when it is all inside one inline code span.
// - It cannot judge: P is not in the repository (a shallow clone) or there is no K, the error
//   `gate-base-missing`; a PR reference `RE_PR_REPO` reads when the page gives no repository keys,
//   the error `gate-keys-missing` at its line.
//
// The errors fail `npm run sync` and so the extractor step of the CI job `check` (ci/main.ts).

import { parseMd, type MdDoc } from '../parse/md.ts';
import { RE_MAIN_REPO, RE_PR_REPO } from '../shared/ids.ts';
import type { Day, Diagnostic } from '../shared/model.ts';
import { originalPath } from './lib/archive.ts';
import { diag, isMarkdownDocument, sourceRef, type ExtractCtx } from './lib/context.ts';
import type { GitRepo, LineDiff } from './lib/git.ts';
import { EFFECTIVITY_PAGE, effectivityTable, ROLLED_BACK, statusPagePath, SWITCHED } from './lib/ledger-view.ts';
import { METADATA_PAGE, readMetadataRules } from './lib/metadata.ts';
import { maskUrls } from './sources/docs.ts';
import { laDay } from './timeline.ts';

/**
 * The first day (America/Los_Angeles) the gate judges: commits committed on or after it, and
 * records whose file name starts with it or a later day.
 */
export const BARE_REFS_FROM: Day = '2026-12-05';

export type BareRefCode = 'gate-bare-pr' | 'gate-bare-main' | 'gate-keys-missing';

/** One reference the rule rejects (or, without repository keys, cannot judge), in a line of a document. */
export interface BareRef {
  code: BareRefCode;
  /** 1-based line, and the reference's start and end (exclusive) in it. */
  line: number;
  start: number;
  end: number;
  /** The reference as written. */
  text: string;
  /** What to write instead; `<repository>` where the text names no repository key. */
  want: string;
}

/**
 * `#` and a number, not after an ASCII letter, digit, `_`, `-`, `/`, `#` or `&` (`krepi#34`, `a/#1`, `&#8212;`), nor
 * after `台账` (`台账#<seq>`, a ledger fact without a number: koine's metadata.md, 引用的写法; koine/0.3/A05/T02 D3).
 */
const BARE_PR = /(?<![0-9A-Za-z_\-/#&])(?<!台账)#(\d+)(?![0-9A-Za-z_])/g;
/** `main@` and a commit, maybe in backticks, not after an ASCII letter, digit, `_` or `-` (as RE_COMMIT reads it). */
const BARE_MAIN = /(?<![0-9A-Za-z_-])main@`?([0-9a-f]{7,40})`?(?![0-9A-Za-z_])/g;

/**
 * The rejected references of one line, its link destinations and URLs already masked (`maskUrls`).
 * `inCode(start, end)` says whether that part of the line is all inside one inline code span.
 * Without `keys`, a PR reference RE_PR_REPO reads cannot be judged: `gate-keys-missing`.
 */
export function lineBareRefs(line: number, masked: string, keys: ReadonlySet<string> | undefined, inCode: (start: number, end: number) => boolean): BareRef[] {
  const out: BareRef[] = [];
  const read: [number, number][] = [];
  for (const m of masked.matchAll(RE_PR_REPO)) {
    const start = m.index!, end = start + m[0].length;
    read.push([start, end]);
    const [, repo, n] = m;
    if (!keys) {
      out.push({ code: 'gate-keys-missing', line, start, end, text: m[0], want: `<repository>#${n}` });
      continue;
    }
    if (keys.has(repo) && m[0] === `${repo}#${n}`) continue;
    out.push({ code: 'gate-bare-pr', line, start, end, text: m[0], want: keys.has(repo) ? `${repo}#${n}` : `<repository>#${n}` });
  }
  for (const m of masked.matchAll(BARE_PR)) {
    const at = m.index!, end = at + m[0].length;
    if (read.some(([s, e]) => at >= s && end <= e) || inCode(at, end)) continue;
    const pr = /PR ?$/.exec(masked.slice(0, at))?.[0] ?? '';
    out.push({ code: 'gate-bare-pr', line, start: at - pr.length, end, text: pr + m[0], want: `<repository>#${m[1]}` });
  }
  for (const m of masked.matchAll(BARE_MAIN)) {
    // A closing backtick without an opening one after `@` closes a code span around the reference.
    const token = m[0].endsWith('`') && !m[0].startsWith('main@`') ? m[0].slice(0, -1) : m[0];
    const at = m.index!, end = at + token.length;
    const named = RE_MAIN_REPO.exec(masked.slice(0, at));
    const repo = named && keys?.has(named[1]) ? named[1] : undefined;
    const start = named ? named.index : at;
    out.push({ code: 'gate-bare-main', line, start, end, text: masked.slice(start, end), want: `${repo ?? '<repository>'}@${m[1]}` });
  }
  return out.sort((a, b) => a.start - b.start);
}

/**
 * The rejected references of `doc`, in the lines `lines` (every line when omitted), in line order:
 * the front matter, code blocks and block quotes are not read; link destinations, reference
 * definitions and URLs are masked.
 */
export function bareRefs(doc: MdDoc, keys: ReadonlySet<string> | undefined, lines?: ReadonlySet<number>): BareRef[] {
  const skip = doc.blockLines('code', 'blockquote');
  const spans = doc.codeSpans();
  const out: BareRef[] = [];
  doc.lines.forEach((raw, i) => {
    const line = i + 1;
    if (line <= doc.frontMatterEnd || skip.has(line) || (lines && !lines.has(line))) return;
    const here = spans.filter(c => c.line <= line && line <= c.endLine);
    const inCode = (start: number, end: number) => here.some(c => (line > c.line || start >= c.start) && (line < c.endLine || end <= c.end));
    out.push(...lineBareRefs(line, maskUrls(raw), keys, inCode));
  });
  return out;
}

/** The day a record's file name starts with, for a file under progress/history/ (archived too). */
export function recordDay(path: string): Day | undefined {
  return /^progress\/history\/(?:[^/]+\/)*(\d{4}-\d{2}-\d{2})[^/]*$/.exec(originalPath(path))?.[1];
}

/** Whether the gate reads `path` (a regular file of mode `mode`): a Markdown document, not a record from before `from`. */
export function gateReads(path: string, mode: string, from: Day): boolean {
  if (!isMarkdownDocument(path) || (mode !== '' && mode !== '100644' && mode !== '100755')) return false;
  const day = recordDay(path);
  return day === undefined || day >= from;
}

/**
 * The added lines of the files `reads` accepts that no deleted line pairs with, by path. A line
 * moved as it is pairs: each deleted line of the diff (of any file) pairs with at most one added
 * line of exactly the same text, the added lines taken in order of their path and line number.
 */
export function unpairedLines(diff: LineDiff, reads: (path: string, mode: string) => boolean): Map<string, Set<number>> {
  const left = new Map<string, number>();
  for (const t of diff.deleted) left.set(t, (left.get(t) ?? 0) + 1);
  const files = diff.files.filter(f => reads(f.path, f.mode)).sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const out = new Map<string, Set<number>>();
  for (const f of files) {
    for (const a of f.added) {
      const n = left.get(a.text) ?? 0;
      if (n > 0) {
        left.set(a.text, n - 1);
        continue;
      }
      let set = out.get(f.path);
      if (!set) out.set(f.path, (set = new Set()));
      set.add(a.line);
    }
  }
  return out;
}

/**
 * Whether a path is a status page the commit read writes back from the ledger, `base` and `head` being tracking.md at P
 * and at R: the page of a project's stage, or one of its milestone pages, whose row of the effectivity table reads 台账
 * at P and 已回退 at R. A table the run's spec does not read names none (its error is lib/ledger-view.ts's).
 */
export function restoredPage(base: string | undefined, head: string | undefined): (path: string) => boolean {
  const rows = (text: string | undefined) => effectivityTable(text, line => sourceRef('', '', EFFECTIVITY_PAGE, line)).rows;
  const was = new Set(rows(base).filter(r => r.state === SWITCHED).map(r => r.project));
  const stems = rows(head).filter(r => r.state === ROLLED_BACK && was.has(r.project)).map(r => statusPagePath(r.project, r.stage).slice(0, -'.md'.length));
  return path => stems.some(stem => path.startsWith(stem) && /^(?:-[a-z][0-9]{2})?\.md$/.test(path.slice(stem.length)));
}

/** The parents and the committer time of a commit, from its object (so a shallow clone's cut-off parents are still named). */
export async function commitHeader(repo: GitRepo, sha: string): Promise<{ parents: string[]; time: number } | undefined> {
  const o = await repo.readObject(sha);
  if (!o || o.type !== 'commit') return undefined;
  const text = o.data.toString('utf8');
  const head = text.slice(0, text.indexOf('\n\n') === -1 ? text.length : text.indexOf('\n\n'));
  const time = /^committer .* (\d+) [+-]\d{4}$/m.exec(head);
  return { parents: [...head.matchAll(/^parent ([0-9a-f]{40,64})$/gm)].map(m => m[1]), time: time ? Number(time[1]) : 0 };
}

function message(r: BareRef): string {
  if (r.code === 'gate-keys-missing') return `"${r.text}" cannot be judged: ${METADATA_PAGE} gives no repository keys here`;
  if (r.code === 'gate-bare-main') {
    return r.want.startsWith('<')
      ? `"${r.text}" names no repository: write ${r.want}, the repository key before the commit (as krepi@dc973a0)`
      : `"${r.text}" writes the repository apart from the commit: write ${r.want}`;
  }
  if (!r.want.startsWith('<')) return `"${r.text}" is not written <repository>#<number>: write ${r.want}`;
  const named = /^([a-z-]+)(?: PR)? ?#/.exec(r.text);
  return named
    ? `"${r.text}": ${named[1]} is not a repository key; write ${r.want} with a key of ${METADATA_PAGE}`
    : `"${r.text}" names no repository: write ${r.want}, the repository key before the number (as krepi#34)${r.text.startsWith('PR') ? '' : '; a number that is not a PR goes in inline code or is reworded'}`;
}

/**
 * The gate's diagnostics on koine as `ctx` reads it (see the head of this file). `from` replaces
 * BARE_REFS_FROM (tests).
 */
export async function bareRefGate(ctx: ExtractCtx, opts: { from?: Day } = {}): Promise<Diagnostic[]> {
  const from = opts.from ?? BARE_REFS_FROM;
  let base: string, head: string | undefined;
  if (ctx.snap.worktree) {
    if (!ctx.branch) {
      return [diag('error', 'gate-base-missing', `the working tree's HEAD ${ctx.buildHead.slice(0, 8)} contains no commit of origin/main's (or main's) first-parent chain: the lines it changes cannot be read`)];
    }
    base = ctx.branch.base;
  } else {
    const c = await commitHeader(ctx.build, ctx.buildHead);
    if (c && c.parents.length === 0) return [];
    if (c && laDay(c.time) < from) return [];
    if (!c || !(await ctx.build.readObject(c.parents[0]))) {
      const what = c ? `its first parent ${c.parents[0].slice(0, 8)} is not in the repository (a shallow clone?)` : 'it cannot be read';
      return [diag('error', 'gate-base-missing', `the commit read, ${ctx.buildHead.slice(0, 8)}: ${what}, so the lines it changes cannot be read`)];
    }
    base = c.parents[0];
    head = ctx.buildHead;
  }
  const keys = (await readMetadataRules(ctx)).rules?.repoKeys;
  const keySet = keys ? new Set(keys) : undefined;
  const lines = unpairedLines(await ctx.build.lineDiff(base, head), (path, mode) => gateReads(path, mode, from));
  const restored = restoredPage(await ctx.build.readFile(base, EFFECTIVITY_PAGE), await ctx.snap.readText(EFFECTIVITY_PAGE));
  for (const path of [...lines.keys()].filter(restored)) lines.delete(path);
  const out: Diagnostic[] = [];
  for (const [path, set] of lines) {
    const text = await ctx.snap.readText(path);
    if (text === undefined) continue;
    for (const r of bareRefs(parseMd(text), keySet, set)) out.push(diag('error', r.code, message(r), ctx.src(path, r.line)));
  }
  return out;
}
