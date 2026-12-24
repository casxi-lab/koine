// Search documents (data/docs/search-<name>.json, extractor/search-shards.ts): one per entity that
// has text to search beyond its id and title. The site indexes every entity's id, title, kind and
// project from core.json itself, so a SearchDoc holds only what those do not: the entity's key text
// fields and, for an entity that is also a document (record, ADR, proposal, any other Markdown
// file), the document's plain text (sources/docs.ts). `project` is left out (core.json has it).
//
// Frozen and archived documents (lifecycle `frozen` or `archived`, HIDDEN_LIFECYCLES) and every
// entity of a frozen or archived project (Project.state: system, cas and kyma) have none: the site
// finds them by their id and title only (`titleOnly`). Their text still counts in the document
// frequencies below, so leaving them out changes nothing in the other search documents.
//
// A task's criteria are searched as part of the task (criteria have no SearchDoc; their ids and
// titles are indexed from core.json), so a criterion's words find its task; likewise a component's
// section titles are searched as part of the component (sections have none); an ADR's decisions
// that have their own SearchDocs are left out of the ADR's text.
//
// The text is compacted (lib/search-terms.ts): Markdown markup dropped, every term once in order of
// first appearance, and the terms of the id and title left out. A text over its cap (UTF-8 bytes,
// looser for tasks with their criteria; for history records RECORD_TEXT, fixed at 1024 bytes so a
// larger budget does not fill up with record text) keeps its beginning and then its rarest terms
// across the texts of all entities and documents, title-only ones included (`PieceChoice`). The
// documents are then split into shards, each checked against SEARCH_SHARD_LIMIT (the diagnostic
// search-budget per shard, a warning when over; extractor/search-shards.ts). The site merges the
// shards into its MiniSearch index in a Web Worker when the palette opens (src/data/search.ts).

import { HIDDEN_LIFECYCLES, type DocFields, type Entity, type EntityId, type EntityKind, type ProjectId, type ProjectState, type SearchDoc } from '../shared/model.ts';
import { remember } from './lib/memory.ts';
import { LEAD, PieceChoice, piecesBytes, termPieces, tokenize, unitTerms } from './lib/search-terms.ts';

/**
 * Upper bound of the compacted text of one search document (UTF-8 bytes), by kind. History records
 * have theirs in RECORD_TEXT.
 */
export const SEARCH_TEXT_LIMITS: Partial<Record<EntityKind, number>> & { default: number } = {
  default: 2048,
  task: 4096,
};

/**
 * Bounds of the per-record text cap: the largest cap in them that keeps the search documents within a
 * budget (`buildSearch`). Both are 1024, so the cap is fixed and does not grow with the budget.
 */
export const RECORD_TEXT = { min: 1024, max: 1024 } as const;

/** Project states whose entities are indexed by id and title only. */
const TITLE_ONLY_STATES: ReadonlySet<ProjectState> = new Set<ProjectState>(['frozen', 'archived']);

/** Kinds searched as part of their parent (no SearchDoc of their own). */
const FOLDED: ReadonlySet<EntityKind> = new Set(['criterion', 'section']);

/**
 * Whether an entity of `entities` gets no SearchDoc and is found by its id and title only: a frozen
 * or archived document (HIDDEN_LIFECYCLES), or any entity of a project whose Project entity is
 * frozen or archived (TITLE_ONLY_STATES).
 */
export function titleOnly(entities: readonly Entity[]): (e: Entity) => boolean {
  const projects = new Set<ProjectId>(entities.flatMap(e => (e.kind === 'project' && TITLE_ONLY_STATES.has(e.state) ? [e.project] : [])));
  return e => {
    const lifecycle = (e as Partial<DocFields>).lifecycle;
    return (lifecycle !== undefined && HIDDEN_LIFECYCLES.has(lifecycle)) || (e.project !== undefined && projects.has(e.project));
  };
}

/** Markdown source to search text: links to their text, no code ticks, emphasis, `<br>`, HTML or math delimiters. */
export function searchPlain(md: string): string {
  return md
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[`*_$\\|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

interface Draft {
  readonly text: string;
  /** The numbers of its terms, each once: what it counts for in the document frequencies. */
  readonly terms: Uint32Array;
  /** The numbers of the terms it is cut by (`unitTerms`); `terms` itself where they are the same, as they nearly always are. */
  readonly units: Uint32Array;
}

/**
 * The text `parts` make, compacted without the terms of `exclude`: its pieces (lib/search-terms.ts `termPieces`; none has a
 * space) joined by spaces, with the numbers of their terms. Nobody changes them (lib/memory.ts).
 */
const draftOf = (parts: readonly string[], exclude: readonly string[]): Draft => remember('search', [...parts, '', ...exclude], () => {
  const pieces = termPieces(parts.join(' '), exclude);
  const terms = Uint32Array.from([...new Set(pieces.flatMap(tokenize))].map(numberOf)), units = Uint32Array.from(pieces.flatMap(unitTerms).map(numberOf));
  return { text: pieces.join(' '), terms, units: units.length === terms.length && units.every((n, i) => n === terms[i]) ? terms : units };
});

/**
 * The number of each term seen in this process, so that counting the documents of every term is adding in an array. It is
 * never cleared, not when a session starts over either: the drafts another session or a fork remembers hold its numbers.
 * It grows with the words new to koine, by some 60 a merge on 216,000 (some 14 MB), so a process may keep it.
 */
const NUMBERS = new Map<string, number>();
const numberOf = (term: string): number => {
  let n = NUMBERS.get(term);
  if (n === undefined) NUMBERS.set(term, n = NUMBERS.size);
  return n;
};

/** The choice made of each draft over its limit, for a run that is given the same draft again. */
const CHOICES = new WeakMap<Draft, { limit: number; choice?: PieceChoice }>();

/** The text of `draft` cut to `limit` bytes, for the document frequencies `df` by the numbers of the terms. */
function cut(draft: Draft, limit: number, df: Uint32Array): string {
  const { text, units } = draft;
  const pieces = () => text.split(' ');
  let had = CHOICES.get(draft);
  if (had?.limit !== limit) CHOICES.set(draft, had = { limit, ...(piecesBytes(pieces()) > limit ? { choice: new PieceChoice(pieces(), limit, LEAD) } : {}) });
  return had.choice ? had.choice.text(place => df[units[place]], pieces) : text;
}

/** The bytes held for the choices of `drafts`, values remembered as `search`, and how many terms have a number. */
export function searchStore(drafts: readonly unknown[]): { choices: number; bytes: number; terms: number } {
  const sizes = drafts.flatMap(d => CHOICES.get(d as Draft)?.choice?.size ?? []);
  return { choices: sizes.length, bytes: sizes.reduce((n, b) => n + b, 0), terms: NUMBERS.size };
}

type Fields = (string | undefined)[];

/** Key text fields of an entity, by kind (`textOf` gives the text of a folded child: a task's criteria, a component's sections). */
export function entityFields(e: Entity, textOf: (id: EntityId) => string | undefined = () => undefined): Fields {
  const f: Fields = [e.summary];
  switch (e.kind) {
    case 'project': f.push(e.displayName, e.role); break;
    case 'version': f.push(e.version, e.theme, e.contents, e.gate); break;
    case 'checkpoint': f.push(e.tag, e.content, e.receipt); break;
    case 'milestone': f.push(e.outcome, e.closeCondition, e.exitCondition, e.closesRequirements, e.intro, e.note); break;
    case 'task': f.push(e.queueLabel, e.deliverable, e.criteriaLead, ...e.criteria.map(textOf), e.excludes, e.note); break;
    case 'criterion': f.push(e.key, e.text); break;
    case 'adr': if ('statusText' in e) f.push(e.statusText, e.laterChanges); break;
    case 'decision': f.push(e.group, e.tag, e.text); break;
    case 'finding': f.push(e.text, e.owner, e.sourceText); break;
    case 'owner-decision': f.push(e.question, e.concerns, e.recommendation, e.decidedText); break;
    case 'record': if ('recordKind' in e) f.push(e.nature, e.task, ...e.tasks); break;
    case 'pr': f.push(e.branch, ...e.tasks); break;
    case 'commit': f.push(e.sha.slice(0, 7)); break;
    case 'tag': f.push(e.name); break;
    case 'stage': f.push(e.goal, e.start, e.acceptance, e.evidence); break;
    case 'capability': case 'interface': f.push(e.text, e.acceptance); break;
    case 'scope-item': f.push(e.name, e.code, e.text, e.landing, ...e.prerequisites); break;
    case 'sample': f.push(e.basis, e.quantity, e.state); break;
    case 'component': f.push(e.name, e.path, e.domain, ...e.documents.map(x => x.path), ...e.sections.map(textOf)); break;
    default: break;
  }
  return f;
}

/**
 * Search documents: per entity its compacted fields and document text (`docs`, plain text by
 * document id), without the terms of its id and title and of the decisions of an ADR; entities left
 * with no text, and those `titleOnly` gives, get none (the site indexes their id and title).
 * Documents without an entity are kept. History records get the largest common cap within
 * RECORD_TEXT that keeps the whole within `budget` bytes (never below RECORD_TEXT.min, so a budget
 * too small for that is exceeded). There is no budget for the whole by default: the shards are
 * bounded one by one (extractor/search-shards.ts), and the record cap is RECORD_TEXT.max.
 */
export function buildSearchDocs(entities: readonly Entity[], docs: readonly SearchDoc[], budget = Infinity): SearchDoc[] {
  return buildSearch(entities, docs, budget).docs;
}

/** buildSearchDocs plus the record cap it chose and the bytes of the result (as one JSON array). */
export function buildSearch(entities: readonly Entity[], docs: readonly SearchDoc[], budget = Infinity): { docs: SearchDoc[]; recordCap: number; bytes: number } {
  const byId = new Map(entities.map(e => [e.id, e]));
  const hidden = titleOnly(entities);
  const docText = new Map(docs.map(d => [d.id, d.text]));
  const textOf = (id: EntityId) => {
    const e = byId.get(id);
    return e?.kind === 'criterion' ? `${e.key} ${e.text}` : e?.kind === 'section' ? e.title : undefined;
  };
  // Texts an ADR's decisions index themselves (not a title-only decision's under an ADR that is not).
  const childText = new Map<EntityId, string[]>();
  for (const e of entities) {
    if (e.kind !== 'decision' || !byId.has(e.adr) || (hidden(e) && !hidden(byId.get(e.adr)!))) continue;
    (childText.get(e.adr) ?? childText.set(e.adr, []).get(e.adr)!).push(searchPlain([e.group, e.tag, e.text].filter(Boolean).join(' ')));
  }
  // Every document's pieces, then the document frequency of every term over all of them, the
  // title-only ones included; those are then left out.
  const drafts: { doc: Omit<SearchDoc, 'text'>; draft: Draft; limit: number; titleOnly?: true }[] = [];
  for (const e of entities) {
    if (FOLDED.has(e.kind)) continue;
    const fields = searchPlain(entityFields(e, textOf).filter(Boolean).join(' '));
    const doc = docText.get(e.id);
    const draft = draftOf(doc ? [fields, doc] : [fields], [e.id, e.title, ...(childText.get(e.id) ?? [])]);
    if (draft.text === '') continue;
    drafts.push({ doc: { id: e.id, kind: e.kind, title: e.title }, draft, limit: SEARCH_TEXT_LIMITS[e.kind] ?? SEARCH_TEXT_LIMITS.default, ...(hidden(e) ? { titleOnly: true as const } : {}) });
  }
  for (const d of docs) {
    if (byId.has(d.id)) continue;
    const { text, ...rest } = d;
    drafts.push({ doc: rest, draft: draftOf([text], [d.id, d.title]), limit: SEARCH_TEXT_LIMITS.doc ?? SEARCH_TEXT_LIMITS.default });
  }
  const df = new Uint32Array(NUMBERS.size);
  for (const d of drafts) for (const t of d.draft.terms) df[t]++;
  const kept = drafts.filter(d => !d.titleOnly);
  type Done = { doc: SearchDoc; bytes: number };
  const done = (d: (typeof drafts)[number], limit: number): Done => {
    const doc = { ...d.doc, text: cut(d.draft, limit, df) };
    return { doc, bytes: Buffer.byteLength(JSON.stringify(doc), 'utf8') + 1 };   // with its comma
  };

  const out = new Map<(typeof drafts)[number], Done>();
  let used = 2;
  for (const d of kept) {
    if (d.doc.kind === 'record') continue;
    const made = done(d, d.limit);
    out.set(d, made);
    used += made.bytes;
  }
  // The largest record cap (to 64 bytes) whose records fit in what is left.
  const records = kept.filter(d => d.doc.kind === 'record');
  let last: { cap: number; made: Done[] } | undefined;
  const at = (cap: number) => (last?.cap === cap ? last : last = { cap, made: records.map(d => done(d, cap)) }).made;
  const fits = (cap: number) => at(cap).reduce((n, m) => n + m.bytes, used) <= budget;
  let lo: number = RECORD_TEXT.min, hi: number = RECORD_TEXT.max;
  if (fits(hi)) lo = hi;
  else while (hi - lo > 64) {
    const mid = Math.floor((lo + hi) / 2);
    if (fits(mid)) lo = mid;
    else hi = mid;
  }
  const fitted = at(lo);
  records.forEach((d, i) => out.set(d, fitted[i]));
  const all = kept.map(d => out.get(d)!);
  return { docs: all.map(m => m.doc), recordCap: lo, bytes: all.reduce((n, m) => n + m.bytes, 1) };
}
