// remark/rehype plugins used by MarkdownView.

import type { Element, Root as HastRoot } from 'hast';
import type { Nodes, Parent, PhrasingContent, Root } from 'mdast';
import { SKIP, visit } from 'unist-util-visit';
import { scanRefs, type Ref } from '@shared/ids';
import { createSlugger } from '../../../parse/slug.ts';
import { headingText } from '../../../parse/text.ts';

/** `<br>` written in a table cell (or any paragraph) becomes a hard line break; other raw HTML
 *  stays text (raw HTML is never enabled). */
export function remarkBr() {
  return (tree: Root) => {
    visit(tree, 'html', (node, index, parent) => {
      if (!parent || index === undefined || parent.type === 'root') return;
      if (/^<br\s*\/?>$/i.test(node.value.trim())) {
        (parent.children as Nodes[]).splice(index, 1, { type: 'break', position: node.position });
      }
    });
  };
}

/**
 * Heading ids identical to GitHub's anchors. `anchors` (line → anchor, from the extracted Doc) is
 * authoritative when given; otherwise the parse layer's anchor of the heading's plain text (as the
 * extractor gives it: parse/text.ts, parse/slug.ts), one slugger per
 * document so duplicates get "-1", "-2" like on GitHub.
 */
export function remarkHeadingIds(opts: { lineOffset: number; anchors?: Map<number, string> }) {
  return (tree: Root) => {
    const slug = createSlugger();
    visit(tree, 'heading', node => {
      const text = headingText(node);
      const line = node.position ? node.position.start.line + opts.lineOffset : undefined;
      const known = line !== undefined ? opts.anchors?.get(line) : undefined;
      // Every heading takes its slug, so repeats are numbered as on GitHub even beside known anchors.
      const fallback = slug(text);
      const id = known || fallback;
      node.data = { ...node.data, hProperties: { ...(node.data?.hProperties ?? {}), id } };
    });
  };
}

export interface LinkTarget {
  href: string;
  internal: boolean;
}

/** The plain text of a node's children (a link's text). */
const plainChildren = (node: Nodes): string =>
  'value' in node && typeof node.value === 'string' ? node.value : 'children' in node ? (node.children as Nodes[]).map(plainChildren).join('') : '';

/**
 * Rewrite link and definition URLs (relative .md links → in-site routes, other files → GitHub). A link's text is
 * given too (`rewrite`'s second argument): a link that names a finding may point at its entry (src/lib/ledger.ts).
 */
export function remarkLinks(opts: { rewrite: (url: string, text?: string) => LinkTarget | undefined }) {
  return (tree: Root) => {
    visit(tree, node => {
      if (node.type !== 'link' && node.type !== 'definition') return;
      const t = opts.rewrite(node.url, node.type === 'link' ? plainChildren(node) : undefined);
      if (!t) return;
      node.url = t.href;
      if (node.type === 'link') {
        node.data = { ...node.data, hProperties: { ...(node.data?.hProperties ?? {}), dataInternal: t.internal ? '1' : '0' } };
      }
    });
  };
}

export interface RefOptions {
  /** True when the id exists in the bundle (unresolved references stay plain text). */
  resolve: (id: string) => boolean;
  prRepo?: string;
  mainRepo?: string;
  /** Where a ledger reference (`台账#<seq>`, a pinned line of the export) points; undefined leaves it text (koine/0.3/A05/T02 D3). */
  ledgerHref?: (id: string) => string | undefined;
}

/** A link to a ledger reference (external: the `ledger` branch on GitHub). */
const ledgerLink = (url: string, child: PhrasingContent): PhrasingContent =>
  ({ type: 'link', url, children: [child], data: { hProperties: { dataInternal: '0', dataLedgerRef: '1' } } }) as PhrasingContent;

function refNode(id: string, label: string, code: boolean, position?: Nodes['position']): PhrasingContent {
  // Unknown node with hName: mdast-util-to-hast turns it into <entity-ref data-id … data-label …>.
  return {
    type: 'entityRef',
    position,
    data: {
      hName: 'entity-ref',
      hProperties: { dataId: id, dataLabel: label, dataCode: code ? '1' : '0' },
      hChildren: [{ type: 'text', value: label }],
    },
  } as unknown as PhrasingContent;
}

const DECISION_AFTER = /^ ?决策 ?(\d+)/;

/** Split one text value into text + entity reference nodes. Returns undefined when unchanged. */
function splitText(value: string, opts: RefOptions): PhrasingContent[] | undefined {
  const refs = scanRefs(value, { prRepo: opts.prRepo, mainRepo: opts.mainRepo });
  if (refs.length === 0) return undefined;
  const out: PhrasingContent[] = [];
  let pos = 0;
  const text = (s: string) => {
    if (s) out.push({ type: 'text', value: s });
  };
  // Group range members (same start/end) so a range renders as "first–last".
  const groups: Ref[][] = [];
  for (const r of refs) {
    const last = groups[groups.length - 1];
    if (last && last[0].start === r.start && last[0].end === r.end) last.push(r);
    else groups.push([r]);
  }
  let changed = false;
  for (const g of groups) {
    const r = g[0];
    if (r.start < pos) continue;
    // Bare "#N" is too often a queue position or list number; only "PR #N" names a PR.
    if (r.kind === 'pr' && r.inferredRepo && !/^PR /.test(r.raw)) continue;
    if (r.range) {
      const members = g.map(m => m.id);
      const first = members[0];
      const lastId = members[members.length - 1];
      if (!opts.resolve(first) && !opts.resolve(lastId)) continue;
      const dash = r.raw.indexOf('–');
      const left = r.raw.slice(0, dash).replace(/`/g, '');
      const right = r.raw.slice(dash + 1).replace(/`/g, '');
      text(value.slice(pos, r.start));
      out.push(opts.resolve(first) ? refNode(first, left, false) : { type: 'text', value: left });
      text('–');
      out.push(opts.resolve(lastId) ? refNode(lastId, right, false) : { type: 'text', value: right });
      pos = r.end;
      changed = true;
      continue;
    }
    if (r.kind === 'ledger') {
      const href = opts.ledgerHref?.(r.id);
      if (!href) continue;
      text(value.slice(pos, r.start));
      out.push(ledgerLink(href, { type: 'text', value: r.raw }));
      pos = r.end;
      changed = true;
      continue;
    }
    let id = r.id;
    let end = r.end;
    if (r.kind === 'adr') {
      const m = DECISION_AFTER.exec(value.slice(r.end));
      if (m && opts.resolve(`${r.id}#${m[1]}`)) {
        id = `${r.id}#${m[1]}`;
        end = r.end + m[0].length;
      }
    }
    if (!opts.resolve(id)) continue;
    text(value.slice(pos, r.start));
    out.push(refNode(id, value.slice(r.start, end), false));
    pos = end;
    changed = true;
  }
  if (!changed) return undefined;
  text(value.slice(pos));
  return out;
}

/**
 * Entity references in text become chips. Skipped inside links, headings and definitions. Inline
 * code whose whole content is one reference (docs put IDs in backticks) becomes a chip too.
 */
export function remarkEntityRefs(opts: RefOptions) {
  return (tree: Root) => {
    visit(tree, (anyNode, index, parent: Parent | undefined) => {
      const node = anyNode as Nodes;
      if (node.type === 'link' || node.type === 'linkReference' || node.type === 'heading' || node.type === 'definition') return SKIP;
      if (!parent || index === undefined) return;
      if (node.type === 'inlineCode') {
        const v = node.value.trim();
        const refs = scanRefs(v, { prRepo: opts.prRepo, mainRepo: opts.mainRepo, bareNumbers: false });
        const whole = refs.length === 1 && refs[0].start === 0 && refs[0].end === v.length && !refs[0].range;
        const href = whole && refs[0].kind === 'ledger' ? opts.ledgerHref?.(refs[0].id) : undefined;
        if (href) (parent.children as Nodes[])[index] = ledgerLink(href, node) as Nodes;
        else if (whole && refs[0].kind !== 'ledger' && opts.resolve(refs[0].id)) {
          (parent.children as Nodes[])[index] = refNode(refs[0].id, v, true, node.position);
        }
        return SKIP;
      }
      if (node.type === 'text') {
        const parts = splitText(node.value, opts);
        if (parts) {
          (parent.children as Nodes[]).splice(index, 1, ...parts);
          return index + parts.length;
        }
      }
      return;
    });
  };
}

/**
 * A mark after the first cell of table rows: `mark` takes the cell's text (backticks removed) and gives the link to
 * append (the 在台账 mark of a closed koine stage's finding the ledger imported; src/lib/ledger.ts inLedgerMark).
 */
export function remarkRowMarks(opts: { mark: (cell: string) => { href: string; label: string } | undefined }) {
  return (tree: Root) => {
    visit(tree, 'tableRow', row => {
      const first = row.children[0];
      if (!first) return;
      const m = opts.mark(plainChildren(first as Nodes).replace(/`/g, '').trim());
      if (!m) return;
      first.children.push({ type: 'text', value: ' ' }, {
        type: 'link', url: m.href, children: [{ type: 'text', value: m.label }],
        data: { hProperties: { dataInternal: '1', dataLedgerMark: '1' } },
      } as PhrasingContent);
    });
  };
}

const LINE_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'blockquote', 'pre', 'table', 'tr', 'ul', 'ol', 'hr']);
const HL_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'li', 'tr', 'pre', 'hr']);

/** `data-line` / `data-line-end` (source line numbers) on block elements; `md-hl` on highlighted ones. */
export function rehypeLines(opts: { lineOffset: number; highlight?: { start: number; end: number } }) {
  return (tree: HastRoot) => {
    visit(tree, 'element', (node: Element) => {
      if (!LINE_TAGS.has(node.tagName) || !node.position) return;
      const a = node.position.start.line + opts.lineOffset;
      const b = node.position.end.line + opts.lineOffset;
      node.properties.dataLine = a;
      node.properties.dataLineEnd = b;
      const hl = opts.highlight;
      if (hl && HL_TAGS.has(node.tagName) && a <= hl.end && b >= hl.start) {
        const cls = node.properties.className;
        node.properties.className = [...(Array.isArray(cls) ? cls : cls ? [String(cls)] : []), 'md-hl'];
      }
    });
  };
}
