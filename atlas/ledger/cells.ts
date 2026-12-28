// The texts a session writes into the cells of a status page's tables (koine/0.3/A05/T06 D4; 0.3's DD-407; koine's
// docs/governance/metadata.md, 发现, 格中文字): a finding's `origin`, `text` and `suggestion` (`finding.open` and its
// corrections) and a `finding.note`'s `text` (written after 建议归属 in the same cell), a decision's question, options
// and answer. The rendered page (ledger/import/render.ts: the export's snapshot status.md and the rollback's status
// page) puts them into table rows, where the extractor reads them as it reads a page of git. The ledger agent checks
// them on each way a session's draft takes (koine/0.4/A05/T01 D1, DD-414): when it is previewed, in a worktree and
// outside one (the local preview of ledger/write/local.ts runs the same code), before it is signed, submitted or having
// waited unsigned, and before it is queued from outside a worktree. What the agent writes itself (the import, the
// reconciler, the export) is not checked. The checks, all but the first with the extractor's own reading:
//
// - line breaks (DD-416): the table's row ends at one, and what follows is read as another row. Refused, naming the cell.
// - pipes: a `|` that GFM reads as a column break (parse/md.ts, the reading of every table; `table-row-width` when a
//   row is wider than its header). Not refused: the table escapes it (`\|`, escapeCell, as KD-239's page writes it;
//   one already escaped stays as written), and the preview shows the cell so written (`rewrites`). The ledger keeps the
//   text as the session wrote it, without a table's escape, which a code span outside a table would show.
// - line citations: a citation of a koine file without a commit (extractor/sources/citations.ts citationsOf, against
//   the files of koine's main the agent read; `citation-unpinned` once the rollback renders the cell into a page of
//   git). Refused, naming the cell and the citation.
// - links, of every cell (DD-415): a link the rendered page resolves to a path that is not a file of koine's main (read
//   as the extractor reads the export's page: extractor/lib/ledger-view.ts pageForm, then extractor/sources/status.ts
//   resolveLink; `join-dangling-ref` for a record not merged yet). Refused, naming the link, the main commit read (a
//   record merged after it is a file once the agent's clone, or the local preview's checkout, fetches) and what to
//   write instead: a record not merged is cited by its pull request, not linked (metadata.md, 发现). Not checked: an
//   external link, one of an anchor alone (`#…`: whether the page has the heading is no question here), and what stands
//   in a code span (the parser reads no link there).
//
// Without the files of main (a test's agent that reads no koine checkout) the last two are not checked.

import { citationsOf, unpinnedMessage } from '../extractor/sources/citations.ts';
import { pageForm, renderedPage, statusPagePath } from '../extractor/lib/ledger-view.ts';
import { resolveLink } from '../extractor/sources/status.ts';
import { parseMd } from '../parse/md.ts';
import { fromRoot } from './import/links.ts';

/** A cell text of an event: the payload field (`payload.options[1]`), the table and column it is written in, the text. */
export interface CellText { field: string; cell: string; text: string }

/** What is refused: the item checked (a link's is `cell-origin` in `origin`, `cell-link` in any other cell), the field and cell, and why. */
export interface CellProblem { code: 'cell-newline' | 'cell-citation' | 'cell-origin' | 'cell-link'; field: string; cell: string; message: string }

/** A cell the table writes otherwise than the text: its pipes escaped. */
export interface CellRewrite { field: string; cell: string; as: string }

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);

/** The cell texts of an event (type and payload), by the tables of metadata.md they go into (T12–T14). */
export function cellTexts(ev: { type: unknown; payload: unknown }): CellText[] {
  const p = isObj(ev.payload) ? ev.payload : {};
  const out: CellText[] = [];
  const add = (field: string, cell: string, v: unknown) => {
    const text = str(v);
    if (text !== undefined) out.push({ field: `payload.${field}`, cell, text });
  };
  switch (ev.type) {
    case 'finding.open':
      add('origin', 'T14 来源', p.origin);
      add('text', 'T14 发现', p.text);
      add('suggestion', 'T14 建议归属', p.suggestion);
      break;
    case 'finding.note':
      add('text', 'T14 建议归属', p.text);
      break;
    case 'decision.open':
      add('question', 'T12 待决定事项', p.question);
      if (Array.isArray(p.options)) p.options.forEach((o, i) => add(`options[${i}]`, 'T12 推荐默认值与决定前的处理', o));
      break;
    case 'decision.answer':
      add('answer', 'T13 结论', p.answer);
      break;
  }
  return out;
}

/** The pipes GFM reads as a column break: a `|` after an even number of backslashes (none included). */
const BREAK = /(?<!\\)((?:\\\\)*)\|/g;

/** The text as a table cell writes it: each pipe GFM would read as a column break escaped (`\|`); escaped ones as written. */
export function escapeCell(text: string): string {
  return text.replace(BREAK, '$1\\|');
}

/**
 * Markdown that reads as the characters of `text`: no link, code, emphasis, mathematics, HTML or column break in it, nor a
 * line citation (`path\:12`). For what the owner signed (koine/0.4/A02/T00): no session checked it, and it cannot be handed
 * back to be written otherwise. Two things look for their marks after the escapes are gone, and only look otherwise: GitHub
 * still sets `$x$` as mathematics, and the site makes a bare address a link to itself.
 */
export const plainText = (text: string): string => text.replace(/[\\`*_[\]<>|~&$]|(?<=\])\(|:(?=[0-9]|\/\/)|(?<=\bwww)\./g, '\\$&');

/** The rows of a one-column table whose cells are `lines`, as the extractor reads a table (parse/md.ts). */
function readRows(lines: readonly string[]) {
  const t = parseMd(['| h |', '| --- |', ...lines.map(l => `| ${l} |`), ''].join('\n')).tables()[0];
  return t?.rows ?? [];
}

/** How many column breaks the extractor reads in `text` written into a table cell (one row per line). */
export function columnBreaks(text: string): number {
  return readRows(text.split('\n')).reduce((n, r) => n + Math.max(0, r.cells.length - 1), 0);
}

/**
 * The stage on whose pages a cell is read: of no project, as every stage's rendered page and status page stand at the
 * same depth, so a link and a citation resolve to the same path on each (a decision and a note carry no stage). What
 * resolves to its status page is an anchor alone.
 */
const ANY = { project: 'any', stage: '0.0' };
const PAGE = statusPagePath(ANY.project, ANY.stage);

/**
 * The links of a cell's text that the export's rendered page resolves to no file of `files`: the cell as the export
 * writes it (its root links relative to snapshot/<project>-<stage>/status.md, its pipes escaped, render.ts) and as the
 * extractor reads it back (pageForm, the status page's place), each link resolved as the extractor resolves a link of a finding's row
 * (resolveLink); external links and those leaving the repository are not the repository's.
 */
export function danglingLinks(text: string, files: ReadonlySet<string>): { path: string }[] {
  const read = pageForm(fromRoot(text, renderedPage(ANY.project, ANY.stage)), ANY.project, ANY.stage);
  const out: { path: string }[] = [];
  for (const r of readRows(escapeCell(read).split('\n'))) {
    for (const l of r.links) {
      const to = resolveLink(PAGE, l.url);
      if (to && to.path !== PAGE && !files.has(to.path)) out.push({ path: to.path.replace(`${ANY.project}-${ANY.stage}`, '<project>-<stage>') });
    }
  }
  return out;
}

/**
 * The check of an event's cell texts. `files`: the files of koine's main the agent read; without them the citations and
 * the links are not checked. `commit`: that main's commit, named (short) in a link's refusal. The citing page of a cell
 * is the status page the rollback renders it into (progress/projects/…).
 */
export function checkCells(ev: { type: unknown; payload: unknown }, o: { files?: ReadonlySet<string>; commit?: string }): { problems: CellProblem[]; rewrites: CellRewrite[] } {
  const problems: CellProblem[] = [];
  const rewrites: CellRewrite[] = [];
  for (const c of cellTexts(ev)) {
    const problem = (code: CellProblem['code'], message: string) => problems.push({ code, field: c.field, cell: c.cell, message });
    if (/[\r\n]/.test(c.text)) problem('cell-newline', 'a line break ends the table\'s row there: write the text on one line (docs/governance/metadata.md#发现)');
    if (columnBreaks(c.text) > 0) rewrites.push({ field: c.field, cell: c.cell, as: escapeCell(c.text) });
    if (!o.files) continue;
    for (const x of citationsOf(PAGE, c.text.split('\n'), o.files)) problem('cell-citation', unpinnedMessage(x));
    for (const d of danglingLinks(c.text, o.files)) {
      problem(c.field === 'payload.origin' ? 'cell-origin' : 'cell-link',
        `a link the rendered page resolves to ${d.path}, which is not a file of koine's main${o.commit ? ` at ${o.commit.slice(0, 8)}` : ''}: link only a file main holds, from the root (/<path>); a record not merged yet is cited by its pull request (koine#<number>), not linked (docs/governance/metadata.md#发现)`);
    }
  }
  return { problems, rewrites };
}

/** The refusal's reason: each problem with its cell. */
export const cellReason = (problems: readonly CellProblem[]): string => problems.map(x => `${x.field} (${x.cell}), ${x.code}: ${x.message}`).join('; ');
