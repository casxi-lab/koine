// The gate's `id` of a new data file on a switched project (koine/0.3/A05/T02 D3; 0.3's DD-230, OD-D294 question 4;
// inventory no 150): the general column `id` must name a finding or an owner decision the bundle defines
// (extractor/record-gate.ts, koine/0.3/A00/T02 D3). A switched project's pointer page has no register and its rendered
// page holds only the imported rows, so a finding or decision the ledger took after the import is defined by the
// export alone (T61 findings.tsv, T57 decisions.tsv), which the gate reads through the extractor's one reading of it
// (lib/ledger-view.ts exportedIds). A project not switched is read as before. The samples and their export are
// fixture-read.ts's; the findings projection that writes T61 (wired by koine/0.3/A03/T01) is injected here.

import { mkdtempSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createContext } from '../../extractor/lib/context.ts';
import { specGate } from '../../extractor/spec-gate.ts';
import type { Entity } from '../../shared/model.ts';
import { extractSample } from '../lib/sample-tree.ts';
import { ReadRepo } from './fixture-read.ts';

const LIMIT = { timeout: 300_000 };
const repos: ReadRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.remove();
});

const DIR = 'progress/data/koine-0.3';
/** The new data file: findings and decisions the ledger took after the import, two of them with four digits (koine/0.4/A00/T00 D5), an imported finding and an undefined number. */
const DATA = ['id\tnote', 'DD-300\t台账新登记的发现', 'OD-D300\t台账新开的决定', 'DD-200\t导入的发现', 'DD-999\t没有定义', 'DD-1000\t台账新登记的发现', 'OD-D1000\t台账新开的决定', ''].join('\n');
const README = ['# koine 0.3 的数据文件', '', '| 文件 | 内容 | 列 | 维护 |', '| --- | --- | --- | --- |', '| [x.tsv](x.tsv) | 样例 | `id`、`note` | 样例 |', ''].join('\n');

/**
 * The samples exported with decisions opened (OD-D300, OD-D1000) and findings registered (DD-300, DD-1000) after the import, koine
 * switched (or not), then a pull request that adds the data file; the gate's `spec-data-value` on it, by line.
 */
async function idsJudged(switched: boolean): Promise<string[]> {
  const r = new ReadRepo();
  repos.push(r);
  const a = r.git('rev-parse', 'HEAD').trim();
  await r.exportAt(a, ['OD-D300', 'OD-D1000'].map(subject => ({ type: 'decision.open', project: 'koine', subject, payload: { question: 'q', options: ['a'], tasks: [], criteria: [], asked_by: 'calculator-1' } })), {
    view: { findings: project => (project === 'koine' ? ['DD-300', 'DD-1000'].map(id => ({ id, stage: 'koine/0.3', date: '2026-12-07', severity: '中', state: 'OPEN', origin: '样例', text: '新登记', seq: 1 })) : undefined) },
  });
  if (switched) r.cutover('koine');
  const commit = r.merge({ [`${DIR}/README.md`]: README, [`${DIR}/x.tsv`]: DATA });
  const out = path.join(mkdtempSync(path.join(tmpdir(), 'rg-')), 'data');
  const entities = (await extractSample(r.work, commit, out)).core.entities as Entity[];
  const root = mkdtempSync(path.join(tmpdir(), 'rg-repos-'));
  symlinkSync(r.work, path.join(root, 'casxi-build'), 'dir');
  const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: root, ATLAS_CACHE: 'off' }, revs: { 'casxi-build': commit } });
  try {
    // judged from the samples' day (the gate's SPEC_GATE_FROM is the day after)
    const ds = await specGate(opened.ctx!, entities, { from: '2026-12-07' });
    return ds.filter(d => d.src?.path === `${DIR}/x.tsv`).map(d => `${d.src?.line} ${d.code} ${d.message.replace(/^.*column id: /, '')}`);
  } finally {
    opened.close();
  }
}

describe('a data file\'s id on a switched project (DD-230, no 150)', () => {
  it('a number the ledger took after the import passes once the project is switched; an undefined one is still reported', LIMIT, async () => {
    expect(await idsJudged(true)).toEqual(['5 spec-data-value DD-999 is not defined (no finding or owner decision of that number)']);
  });

  it('a project not switched is read as before: the export defines nothing, its status page does', LIMIT, async () => {
    expect(await idsJudged(false)).toEqual([
      '2 spec-data-value DD-300 is not defined (no finding or owner decision of that number)',
      '3 spec-data-value OD-D300 is not defined (no finding or owner decision of that number)',
      '5 spec-data-value DD-999 is not defined (no finding or owner decision of that number)',
      '6 spec-data-value DD-1000 is not defined (no finding or owner decision of that number)',
      '7 spec-data-value OD-D1000 is not defined (no finding or owner decision of that number)',
    ]);
  });
});
