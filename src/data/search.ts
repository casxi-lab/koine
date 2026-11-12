// Full-text search over entities and documents (MiniSearch). The index is built in the browser
// from search.json plus every entity's id and title.
//
// Tokenizer: Latin/digit words (lower-cased; IDs split on their separators, so "F00/T02" finds
// "krepi/0.1/F00/T02") and CJK character bigrams (Chinese has no spaces; a single CJK character
// is kept as a unigram and matched as a prefix of bigrams at query time).

import MiniSearch, { type SearchResult } from 'minisearch';
import type { EntityId, EntityKind, ProjectId, SearchDoc } from '@shared/model';
import type { Atlas } from './atlas';

const CJK = /[぀-ヿ㐀-䶿一-鿿豈-﫿가-힯]/;
const TOKEN = /[぀-ヿ㐀-䶿一-鿿豈-﫿가-힯]+|[\p{L}\p{N}]+/gu;

export function tokenize(text: string): string[] {
  const out: string[] = [];
  for (const m of text.toLowerCase().matchAll(TOKEN)) {
    const w = m[0];
    if (CJK.test(w[0])) {
      const chars = Array.from(w);
      if (chars.length === 1) out.push(w);
      for (let i = 0; i + 1 < chars.length; i++) out.push(chars[i] + chars[i + 1]);
    } else {
      out.push(w);
    }
  }
  return out;
}

const isCjkTerm = (t: string) => CJK.test(t);

interface IndexedDoc {
  id: EntityId;
  kind: EntityKind;
  title: string;
  project?: ProjectId;
  text: string;
}

export interface SearchHit {
  id: EntityId;
  kind: EntityKind;
  title: string;
  project?: ProjectId;
  score: number;
}

export interface SearchIndex {
  search(query: string, limit?: number): SearchHit[];
  size: number;
}

/** Build the index (async in chunks, so the UI stays responsive on large bundles). */
export async function buildSearchIndex(atlas: Atlas, docs: SearchDoc[]): Promise<SearchIndex> {
  const ms = new MiniSearch<IndexedDoc>({
    idField: 'id',
    fields: ['id', 'title', 'text'],
    storeFields: ['kind', 'title', 'project'],
    tokenize,
    processTerm: t => t,
    searchOptions: {
      tokenize,
      processTerm: t => t.toLowerCase(),
      boost: { id: 3, title: 2 },
      combineWith: 'AND',
      prefix: (term, i, terms) => i === terms.length - 1 || (isCjkTerm(term) && Array.from(term).length === 1),
      fuzzy: term => (!isCjkTerm(term) && term.length > 4 ? 0.15 : false),
    },
  });
  const byId = new Map<EntityId, IndexedDoc>();
  for (const d of docs) byId.set(d.id, { id: d.id, kind: d.kind, title: d.title, project: d.project, text: d.text });
  for (const e of atlas.byId.values()) {
    if (byId.has(e.id)) continue;
    byId.set(e.id, { id: e.id, kind: e.kind, title: e.title, project: e.project, text: '' });
  }
  await ms.addAllAsync([...byId.values()], { chunkSize: 500 });

  return {
    size: byId.size,
    search(query, limit = 60) {
      const q = query.trim();
      if (!q) return [];
      const exact = atlas.get(q) ?? atlas.get(q.replace(/\s+/g, ''));
      const results: SearchResult[] = ms.search(q);
      const hits: SearchHit[] = results.slice(0, limit).map(r => ({
        id: r.id as EntityId,
        kind: r.kind as EntityKind,
        title: r.title as string,
        project: r.project as ProjectId | undefined,
        score: r.score,
      }));
      if (exact) {
        const i = hits.findIndex(h => h.id === exact.id);
        if (i >= 0) hits.splice(i, 1);
        hits.unshift({ id: exact.id, kind: exact.kind, title: exact.title, project: exact.project, score: Infinity });
      }
      return hits;
    },
  };
}
