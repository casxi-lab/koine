// Small bundles for the slice command's tests: documents (entity and text), history records, and a
// writer for core.json and the text shards. Everything is invented; no repository is read here.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Core, Entity, RepoInfo } from '../../shared/model.ts';
import { parseContextEntry } from '../../extractor/sources/records.ts';

export const SHA = '0123456789abcdef0123456789abcdef01234567';

/** A source reference in koine (`casxi-build`) at `sha`. */
export const at = (path: string, line?: number, sha = SHA) => ({ repo: 'casxi-build', path, sha, ...(line !== undefined ? { line } : {}) });

/** A document of the bundle: its entity (with the Doc fields; `fields` adds or overrides) and text. */
export interface DocSpec { entity: Entity; text: string }

/** Headings of Markdown lines as the extractor gives them (ATX only; the anchor is the lowercased text). */
export function headingsOf(lines: readonly string[]) {
  return lines.flatMap((l, i) => {
    const m = /^(#{1,6}) (.*)$/.exec(l);
    return m ? [{ depth: m[1].length, text: m[2], anchor: m[2].toLowerCase().replace(/ /g, '-'), line: i + 1 }] : [];
  });
}

export function doc(id: string, lines: string[], fields: Record<string, unknown> = {}, path = id): DocSpec {
  const text = `${lines.join('\n')}\n`;
  const entity = {
    id, kind: 'doc', title: id, path, docKind: 'other', headings: headingsOf(lines), bytes: Buffer.byteLength(text),
    contentShard: path.startsWith('progress/history/') ? 'history-0' : 'docs-0', src: at(path), ...fields,
  } as unknown as Entity;
  return { entity, text };
}

/** A history record: front matter (`extra` lines added to it), then the H1, then (when given) the criteria line.
 *  A `context` list in `frontMatter` is also the record's `context`, as the extractor reads it. */
export function record(path: string, kind: string, day: string, task: string, criteria?: string, frontMatter: Record<string, unknown> = {}, extra: string[] = []): DocSpec {
  const lines = ['---', `kind: ${kind}`, `date: ${day}`, `task: ${task}`, ...extra, '---', '', `# ${kind} record of ${task}`, ''];
  const h1 = lines.indexOf(`# ${kind} record of ${task}`) + 1;
  if (criteria) lines.push(criteria, '');
  lines.push('Body.');
  return doc(path, lines, {
    kind: 'record', dir: 'krepi', day, recordKind: kind, task, tasks: [task], checked: [], progress: {}, closes: false,
    prs: [], merges: [], baseline: [], artifacts: [], adrs: [], findings: [], resolves: [], amendedBy: [],
    fromFrontMatter: true, confidence: 'front-matter', src: at(path, h1), ...(criteria ? { criteriaLine: h1 + 2 } : {}),
    frontMatter: { kind, date: day, task, ...frontMatter },
    ...(Array.isArray(frontMatter.context) ? { context: frontMatter.context.map(e => parseContextEntry(String(e))) } : {}),
  });
}

/** koine's RepoInfo at `head` (`ref` origin/main unless given). */
export const koineRepo = (head = SHA, ref = 'origin/main'): RepoInfo =>
  ({ key: 'casxi-build', owner: 'casxi-lab', name: 'koine', head, ref, url: 'https://github.com/casxi-lab/koine' });

/** Write core.json and the text shards of `docs` into `dir` (created). */
export async function writeBundle(dir: string, entities: Entity[], docs: DocSpec[], repos: RepoInfo[] = [koineRepo()]): Promise<string> {
  await mkdir(join(dir, 'docs'), { recursive: true });
  const core: Core = { schema: 1, generatedAt: '2026-11-19T00:00:00-08:00', edges: [], diagnostics: [], entities, repos };
  await writeFile(join(dir, 'core.json'), JSON.stringify(core));
  const shards: Record<string, Record<string, string>> = {};
  for (const d of docs) {
    const shard = (d.entity as unknown as { contentShard: string }).contentShard;
    (shards[shard] ??= {})[d.entity.id] = d.text;
  }
  for (const [name, shard] of Object.entries(shards)) await writeFile(join(dir, 'docs', `${name}.json`), JSON.stringify(shard));
  return dir;
}
