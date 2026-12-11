// The fixture bundle (scripts/write-fixture-bundle.ts, which e2e/global-setup.ts writes for the e2e smoke test)
// has the shape the join gives a bundle (shared/model.ts, Conventions): one entity per id; a document entity is
// a Doc of kind 'doc', an Adr whose id is ADR-NNNN or the HistoryRecord whose id is its path (an ADR or record
// file is no Doc of its own), and every Adr and HistoryRecord carries its file's fields; each text is in
// docs/<contentShard>.json under its entity's id; the join's final check (checkReferences) reports no missing
// entity above info.
// Input: the bundle the writer writes into a temporary directory; no repository is read.

import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkReferences } from '../../extractor/join.ts';
import type { Backlinks, Core, DocFields, DocShard, Entity, Timeline } from '../../shared/model.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const TSX = join(ROOT, 'node_modules', '.bin', 'tsx');

describe('the fixture bundle', () => {
  let tmp: string;
  let data: string;
  const json = async <T>(file: string) => JSON.parse(await readFile(join(data, file), 'utf8')) as T;

  beforeAll(async () => {
    tmp = await mkdtemp(join(tmpdir(), 'atlas-fixture-'));
    data = join(tmp, 'data');
    await promisify(execFile)(TSX, ['scripts/write-fixture-bundle.ts', data], { cwd: ROOT });
  });
  afterAll(async () => {
    await rm(tmp, { recursive: true, force: true });
  });

  it('has the shape of a joined bundle: one entity per id, ADR and record files folded into their entities', async () => {
    const core = await json<Core>('core.json');
    const ids = core.entities.map(e => e.id);
    expect(new Set(ids).size).toBe(ids.length);

    const docs = core.entities.filter(e => 'contentShard' in e) as (Entity & DocFields)[];
    const stray = docs.filter(d => !(d.kind === 'doc' || (d.kind === 'adr' && /^ADR-\d{4}$/.test(d.id)) || (d.kind === 'record' && d.id === d.path)));
    expect(stray.map(d => `${d.kind} ${d.id}`)).toEqual([]);
    const bare = core.entities.filter(e => (e.kind === 'adr' || e.kind === 'record') && !('contentShard' in e));
    expect(bare.map(e => e.id)).toEqual([]);

    for (const d of docs) {
      const shard = await json<DocShard>(`docs/${d.contentShard}.json`);
      expect(typeof shard[d.id], d.id).toBe('string');
    }

    const [timeline, backlinks] = await Promise.all([json<Timeline>('timeline.json'), json<Backlinks>('backlinks.json')]);
    expect(checkReferences(core.entities, core.edges, timeline, backlinks).filter(d => d.level !== 'info')).toEqual([]);
  });
});
