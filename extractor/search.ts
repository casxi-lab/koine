// Search documents (data/search.json): one per entity, with its title, id and key text fields, and
// one per document with its plain text (from sources/docs.ts). An entity that is also a document
// (record, ADR, proposal) gets one SearchDoc whose text is its fields followed by the document
// text. The site builds the MiniSearch index from these (src/data/search.ts).

import type { Entity, EntityId, SearchDoc } from '../shared/model.ts';
import { truncateUtf8 } from './sources/docs.ts';

/** Upper bound of the field text of one entity (UTF-8 bytes). */
export const ENTITY_TEXT_LIMIT = 3 * 1024;
/** Upper bound of one search document in total (fields plus document text). */
export const SEARCH_DOC_LIMIT = 6 * 1024;

/** Markdown source to search text: links to their text, no code ticks, emphasis, `<br>` or math delimiters. */
export function searchPlain(md: string): string {
  return md
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[`*_$\\|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

type Fields = (string | undefined)[];

/** Key text fields of an entity, by kind. `textOf` resolves other entities' text (criteria of a task). */
export function entityFields(e: Entity, textOf: (id: EntityId) => string | undefined): Fields {
  const f: Fields = [e.summary];
  switch (e.kind) {
    case 'project': f.push(e.displayName, e.role); break;
    case 'version': f.push(e.version, e.theme, e.contents, e.gate); break;
    case 'checkpoint': f.push(e.tag, e.content, e.receipt); break;
    case 'milestone': f.push(e.outcome, e.closeCondition, e.exitCondition, e.closesRequirements, e.intro, e.note); break;
    case 'task': f.push(e.queueLabel, e.deliverable, e.excludes, e.note, ...e.criteria.map(textOf)); break;
    case 'criterion': f.push(e.text); break;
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
    default: break;
  }
  return f;
}

/**
 * One SearchDoc per entity (title, id and capped field text) merged with the document search docs
 * of the same id (`docs`, already plain text). Documents without an entity are kept as they are.
 */
export function buildSearchDocs(entities: readonly Entity[], docs: readonly SearchDoc[]): SearchDoc[] {
  const byId = new Map(entities.map(e => [e.id, e]));
  const textOf = (id: EntityId) => {
    const e = byId.get(id);
    return e && e.kind === 'criterion' ? `${e.key} ${e.text}` : undefined;
  };
  const docText = new Map(docs.map(d => [d.id, d.text]));
  const out: SearchDoc[] = [];
  for (const e of entities) {
    const fields = truncateUtf8(searchPlain(entityFields(e, textOf).filter(Boolean).join(' ')), ENTITY_TEXT_LIMIT);
    const doc = docText.get(e.id);
    const text = doc ? truncateUtf8(fields ? `${fields} ${doc}` : doc, SEARCH_DOC_LIMIT) : fields;
    out.push({ id: e.id, kind: e.kind, title: e.title, ...(e.project ? { project: e.project } : {}), text });
  }
  for (const d of docs) if (!byId.has(d.id)) out.push({ ...d, text: truncateUtf8(d.text, SEARCH_DOC_LIMIT) });
  return out;
}
