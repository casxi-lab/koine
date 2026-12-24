// The front matter of every history record against the entity, key by key (scripts/compare-record-heads.ts; koine/0.3/A02/T01
// D2): the comparison itself on invented heads, then over the records of this repository as the reader gives them. The
// same over a whole bundle, after git and the join, is `npm run -s record:heads`.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { parseRecord } from '../../extractor/sources/records.ts';
import { splitFrontMatter } from '../../parse/frontmatter.ts';
import { headDifferences, KEYS, NO_FIELD } from '../../scripts/compare-record-heads.ts';
import type { HistoryRecord } from '../../shared/model.ts';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const ctx = parseCtx('0'.repeat(40));
const { rules } = parseMetadataRules(readFileSync(join(ROOT, 'docs/governance/metadata.md'), 'utf8'), ctx);
const read = (path: string, text: string) => {
  const r = parseRecord(path, text, ctx, { rules }).record!;
  return { ...r, ...r.extra } as unknown as HistoryRecord;
};

describe('headDifferences', () => {
  const PATH = 'progress/history/koine/2026-12-08-a02-t00-batch2.md';
  const FRONT = 'kind: batch\ndate: 2026-12-08\ntask: koine/0.3/A02/T00\nbatch: 2\ncriteria_unchecked: 1\nprs: [koine#1045]\nbaseline: [koine@5df9d298]\nartifacts: [progress/data/x.tsv, "krepi@0123abc:docs/y.md"]\n';
  const text = `---\n${FRONT}---\n\n# 记录\n`;
  const head = splitFrontMatter(text).data!;

  it('finds nothing where the entity holds what the front matter writes', () => {
    expect(headDifferences(head, read(PATH, text))).toEqual([]);
    // What git adds is none: a commit id by its first 7 digits, the commit an artifact written without one was found at.
    const r = read(PATH, text);
    expect(headDifferences(head, { ...r, baseline: ['casxi-build@5df9d29'], artifacts: r.artifacts.map((a, i) => (i === 0 ? { ...a, sha: '89abcde' } : a)) })).toEqual([]);
  });

  it('finds a value that is not the key\'s, a field no key gives, and a key without a field', () => {
    const r = read(PATH, text);
    const keys = (h: Record<string, unknown>, over: Partial<HistoryRecord>) => headDifferences(h, { ...r, ...over }).map(d => [d.key, d.head, d.entity]);
    expect(keys(head, { batch: 3 })).toEqual([['batch', '2', '3']]);
    expect(keys(head, { resolves: ['DD-14'], merges: ['krepi@0123abc'] })).toEqual([['merges', '[]', '["krepi@0123abc"]'], ['resolves', '[]', '["DD-14"]']]);
    expect(keys(head, { prs: [...r.prs, 'casxi-build#1046'] })).toEqual([['prs', '["casxi-build#1045"]', '["casxi-build#1045","casxi-build#1046"]']]);
    expect(keys(head, { artifacts: r.artifacts.slice(1) }).map(k => k[0])).toEqual(['artifacts']);
    expect(keys({ ...head, reviewer: 'x' }, {})).toEqual([['reviewer', '"x"', 'no field']]);
  });

  it('takes the tag and the commit of a checkpoint by their ids: koine is casxi-build, a commit its first 7 digits (0.3\'s DD-524)', () => {
    const path = 'progress/history/koine/2026-12-24-checkpoint-v0.4.0.md';
    const written = '---\nkind: checkpoint\ndate: 2026-12-24\ntag: koine@v0.4.0\ncommit: koine@386aa19b\n---\n\n# 检查点记录\n';
    const keys = splitFrontMatter(written).data!;
    const r = read(path, written);
    expect(headDifferences(keys, r)).toEqual([]);
    // as the bundle has it, once git gave the commit
    expect(headDifferences(keys, { ...r, commit: 'casxi-build@386aa19' })).toEqual([]);
    expect(headDifferences(keys, { ...r, tag: 'casxi-build@v0.3.0', commit: 'casxi-build@386aa20' }).map(d => [d.key, d.head, d.entity])).toEqual([
      ['tag', '"casxi-build@v0.4.0"', '"casxi-build@v0.3.0"'], ['commit', '"casxi-build@386aa19"', '"casxi-build@386aa20"'],
    ]);
  });

  it('compares every key docs/governance/metadata.md gives a record, but those no field holds', () => {
    const keys = new Set([...rules.recordSchemas!.values()].flatMap(s => [...s]));
    expect([...keys].filter(k => !Object.hasOwn(KEYS, k) && !NO_FIELD.has(k))).toEqual([]);
    expect([...Object.keys(KEYS), ...NO_FIELD].filter(k => !keys.has(k))).toEqual([]);
  });
});

describe('the records of this repository', () => {
  it('each key of each front matter is the entity\'s field, and no field holds what no key says: 0 different', { timeout: 60_000 }, () => {
    const dirs = ['progress/history', 'archive/progress/history'];
    const paths = dirs.flatMap(d => readdirSync(join(ROOT, d), { recursive: true, withFileTypes: true }).filter(e => e.isFile() && e.name.endsWith('.md')).map(e => join(e.parentPath, e.name).slice(ROOT.length)));
    let compared = 0;
    const differences: unknown[] = [];
    for (const path of paths) {
      const text = readFileSync(join(ROOT, path), 'utf8');
      const head = splitFrontMatter(text).data;
      if (!head) continue;
      compared++;
      differences.push(...headDifferences(head, read(path, text)));
    }
    expect(compared).toBeGreaterThan(1000);
    expect(differences).toEqual([]);
  });
});
