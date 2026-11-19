// Document browser model: the casxi-build file tree (documents, proposals and ADR files; the
// history records are a separate grouped list) with per-directory totals, flattened for a
// virtualized list according to the folded directories and the text / kind filters; and the
// history records grouped by project and month.

import type { Doc, DocKind, Entity, HistoryRecord, Time } from '@shared/model';
import type { Atlas } from '@/data';
import { dayOfTime } from '@/data/asof';
import { mdToPlain } from '@/lib/format';
import { byProject } from '../bits';

export const HISTORY_DIR = 'progress/history';

/**
 * Whether a document is a history record. Records are told by their kind, not their path: a record
 * in the archive directory keeps its id and kind but is at archive/progress/history/….
 */
export const isHistoryRecord = (doc: Doc): boolean => doc.kind === 'record';

export interface FileItem {
  type: 'file';
  key: string;
  /** Canonical entity of the file (an ADR for ADR files, else the Doc). */
  id: string;
  doc: Doc;
  entity: Entity;
  name: string;
  depth: number;
  hay: string;
}

export interface DirItem {
  type: 'dir';
  key: string;
  path: string;
  name: string;
  depth: number;
  files: number;
  bytes: number;
  last?: { t: Time; pr?: string };
  /** The history directory: a link to the records list instead of children. */
  records?: number;
}

export type TreeItem = FileItem | DirItem;

interface Dir {
  path: string;
  name: string;
  dirs: Map<string, Dir>;
  files: FileItem[];
  files_n: number;
  bytes: number;
  last?: { t: Time; pr?: string };
  records?: number;
}

const newer = (a: { t: Time } | undefined, b: { t: Time } | undefined) => (!a ? b : !b ? a : Date.parse(a.t) >= Date.parse(b.t) ? a : b);

/**
 * The tree of every document that is not a history record (isHistoryRecord); the records, archived
 * ones included, are counted in its HISTORY_DIR entry, which opens the records list.
 */
export function buildTree(atlas: Atlas): Dir {
  const root: Dir = { path: '', name: '', dirs: new Map(), files: [], files_n: 0, bytes: 0 };
  const dirOf = (parts: string[]): Dir => {
    let d = root;
    let path = '';
    for (const p of parts) {
      path = path ? `${path}/${p}` : p;
      let next = d.dirs.get(p);
      if (!next) d.dirs.set(p, (next = { path, name: p, dirs: new Map(), files: [], files_n: 0, bytes: 0 }));
      d = next;
    }
    return d;
  };
  let records = 0;
  let recBytes = 0;
  let recLast: { t: Time; pr?: string } | undefined;
  for (const doc of atlas.docs.values()) {
    if (isHistoryRecord(doc)) {
      records++;
      recBytes += doc.bytes ?? 0;
      recLast = newer(recLast, doc.lastChanged);
      continue;
    }
    const parts = doc.path.split('/');
    const name = parts.pop()!;
    const d = dirOf(parts);
    const entity = atlas.get(doc.id) ?? doc;
    d.files.push({
      type: 'file',
      key: doc.id,
      id: entity.id,
      doc,
      entity,
      name,
      depth: parts.length,
      hay: `${doc.path} ${doc.title} ${entity.id} ${doc.proposal?.id ?? ''}`.toLowerCase(),
    });
  }
  if (records) {
    const h = dirOf(HISTORY_DIR.split('/'));
    h.records = records;
    h.bytes = recBytes;
    h.last = recLast;
  }
  // Totals bottom-up.
  const total = (d: Dir): void => {
    for (const c of d.dirs.values()) total(c);
    d.files_n = d.files.length + [...d.dirs.values()].reduce((s, c) => s + c.files_n, 0) + (d.records ?? 0);
    d.bytes = (d.records ? d.bytes : 0) + d.files.reduce((s, f) => s + (f.doc.bytes ?? 0), 0) + [...d.dirs.values()].reduce((s, c) => s + c.bytes, 0);
    let last = d.last;
    for (const f of d.files) last = newer(last, f.doc.lastChanged);
    for (const c of d.dirs.values()) last = newer(last, c.last);
    d.last = last;
  };
  total(root);
  return root;
}

const fileOrder = (a: FileItem, b: FileItem) =>
  Number(!/^readme\.md$/i.test(a.name)) - Number(!/^readme\.md$/i.test(b.name)) || a.name.localeCompare(b.name, undefined, { numeric: true });

/** Rows for the list: directories (when they contain a match) and files, depth-first. */
export function flattenTree(root: Dir, folded: Set<string>, match: ((f: FileItem) => boolean) | undefined): { items: TreeItem[]; files: number } {
  const items: TreeItem[] = [];
  let files = 0;
  const visit = (d: Dir, depth: number): TreeItem[] => {
    const out: TreeItem[] = [];
    const dirs = [...d.dirs.values()].sort((a, b) => a.name.localeCompare(b.name));
    for (const c of dirs) {
      const inner = visit(c, depth + 1);
      const hasMatch = inner.length > 0 || (c.records !== undefined && !match);
      if (!hasMatch) continue;
      out.push({ type: 'dir', key: `d:${c.path}`, path: c.path, name: c.name, depth, files: c.files_n, bytes: c.bytes, last: c.last, records: c.records });
      if (!folded.has(c.path) || match) out.push(...inner);
    }
    for (const f of [...d.files].sort(fileOrder)) {
      if (match && !match(f)) continue;
      files++;
      out.push(f);
    }
    return out;
  };
  // Count matches independently of folding.
  items.push(...visit(root, 0));
  return { items, files };
}

/** Every directory path (for "fold all"). */
export function allDirs(root: Dir): string[] {
  const out: string[] = [];
  const walk = (d: Dir) => {
    for (const c of d.dirs.values()) {
      out.push(c.path);
      walk(c);
    }
  };
  walk(root);
  return out;
}

// ------------------------------------------------------------------------------------------------
// History records

export interface RecordRow {
  id: string;
  r: HistoryRecord;
  day?: string;
  month: string;
  title: string;
  hay: string;
}

/** "2026-10-09：参数方程…" → "参数方程…" (the day has its own column). */
export function recordTitle(r: HistoryRecord): string {
  return r.title.replace(/^\d{4}-\d{2}-\d{2}(?:\s*[–-]\s*\d{2}(?:-\d{2})?)?\s*[：:]\s*/, '');
}

export function buildRecordRows(atlas: Atlas): RecordRow[] {
  return atlas.ofKind('record').map(r => {
    const day = r.day ?? r.fileDay ?? (r.created ? dayOfTime(r.created.t) : undefined);
    return {
      id: r.id,
      r,
      day,
      month: day ? day.slice(0, 7) : '',
      title: recordTitle(r),
      hay: `${r.id} ${r.title} ${r.task ?? ''} ${r.tasks.join(' ')} ${mdToPlain(r.summary)} ${r.nature ?? ''}`.toLowerCase(),
    };
  });
}

export const recordProject = (r: HistoryRecord) => r.project ?? 'build';

/** Group key "project|month", ordered by project lane, then month (newest first). */
export function recordGroups(rows: RecordRow[]): [string, RecordRow[]][] {
  const m = new Map<string, RecordRow[]>();
  for (const x of rows) {
    const k = `${recordProject(x.r)}|${x.month}`;
    (m.get(k) ?? m.set(k, []).get(k)!).push(x);
  }
  for (const list of m.values()) list.sort((a, b) => (b.day ?? '').localeCompare(a.day ?? '') || b.id.localeCompare(a.id));
  return [...m].sort((a, b) => {
    const [pa, ma] = a[0].split('|');
    const [pb, mb] = b[0].split('|');
    return byProject(pa, pb) || mb.localeCompare(ma);
  });
}

export const DOC_KIND_ORDER: DocKind[] = [
  'readme', 'governance', 'roadmap', 'project-plan', 'stage-plan', 'target-scope', 'status', 'progress', 'adr', 'proposal',
  'research', 'architecture', 'product', 'migration', 'template', 'data', 'archive', 'record', 'other',
];
