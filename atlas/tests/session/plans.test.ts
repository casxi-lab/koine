// The plan sources as a session remembers them (extractor/sources/plans.ts, its `Leaf`s; koine/0.4/A00/T02), on the pages of
// tests/fixtures/plans/ (tests/plans/plans.test.ts says what each is): a page that has changed is read again and no other,
// a reader that asked for something of another page is read again when the answer is another, and what the pages give
// together is what they give without a session. Every run compares all it gives again with a new reading.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { LeafMemory, withMemory } from '../../extractor/lib/memory.ts';
import { OldReading, type OldReadingCount } from '../../extractor/old-reading/index.ts';
import { parsePlans, type PlansPart } from '../../extractor/sources/plans.ts';

const fixture = (name: string) => readFileSync(new URL(`../fixtures/plans/${name}`, import.meta.url), 'utf8');
const KREPI_SCOPE = 'plans/krepi-target-scope.md', KYTO_SCOPE = 'plans/kyto-target-scope.md';
const FILES: Record<string, string> = {
  ...Object.fromEntries(['krepi', 'kalyx', 'kosmo', 'kyto', 'kalyx-0.1', 'kyto-0.1', 'roadmap'].map(p => [`plans/${p}.md`, fixture(`${p}.md`)])),
  ...Object.fromEntries(['krepi', 'kalyx', 'kosmo', 'kyto'].map(p => [`plans/${p}-target-scope.md`, fixture(`${p}-target-scope-excerpt.md`)])),
  'plans/krepi-target-codes.md': fixture('krepi-target-codes-excerpt.md'), 'plans/archive/cas-target-scope.md': fixture('cas-target-scope-excerpt.md'),
  'docs/product/capabilities.md': fixture('capabilities.md'), 'docs/architecture/interfaces.md': fixture('interfaces-excerpt.md'),
  'progress/README.md': fixture('progress-README.md'), 'docs/governance/repositories.md': fixture('repositories-excerpt.md'),
};
// A row of krepi's 跨项目条目: an entry of kyto, which krepi's page asks for by its name.
FILES[KREPI_SCOPE] += ['', '### 跨项目条目', '', '| 项目 | 条目 | krepi 需要的内容 | krepi 落点 | 时间与决定 |', '| --- | --- | --- | --- | --- |',
  '| kyto | 样件验收 | 样件 | krepi「内存对象 v2」 | — |', ''].join('\n');

/** The runs of one session on these pages alone; each at a commit of its own. */
class Runs {
  private readonly memory = new LeafMemory();
  private n = 0;

  /** How many pages of each reader were read; what they give is what they give without a session. */
  read(files: Record<string, string>, known: string[] = []): Record<string, number> {
    const ctx = parseCtx((++this.n).toString(16).padStart(40, 'a'));
    const parse = (old: OldReading): PlansPart => parsePlans(files, ctx, { legacy: true, known, old });
    const counter: OldReadingCount[] = [], old = new OldReading([], counter), alone: OldReadingCount[] = [];
    this.memory.start(Infinity);
    this.memory.open({ fingerprint: 'tables', old, counter, oldWith: own => new OldReading([], own) });
    const got = withMemory(this.memory, () => parse(old)), want = parse(new OldReading([], alone));
    const { leaves } = this.memory.report();
    this.memory.end();
    expect(this.memory.wrong).toBeUndefined();
    const plain = ({ prereqPermits, ...part }: PlansPart) => ({ ...part, permits: [...prereqPermits ?? []].map(([at, p]) => [at, p.reason, p.file]) });
    expect(plain(got)).toEqual(plain(want));
    expect(JSON.stringify(got.entities)).toBe(JSON.stringify(want.entities));
    expect(new OldReading([], counter).counts()).toEqual(new OldReading([], alone).counts());
    return Object.fromEntries(Object.entries(leaves).flatMap(([name, c]) => (c.read > 0 ? [[name, c.read]] : [])));
  }
}

describe('the plan sources in a session', () => {
  it('are each read once', () => {
    const runs = new Runs();
    expect(runs.read(FILES)).toEqual({
      capabilities: 1, 'code-scope': 1, interfaces: 1, 'kalyx-scope': 1, 'krepi-cross': 1, 'krepi-scope': 1, 'kyto-scope': 1, 'project-plan': 4, roadmap: 1, 'stage-plan': 2,
    });
    expect(runs.read(FILES)).toEqual({});
  });

  it('are read again when their page has changed', () => {
    const runs = new Runs();
    runs.read(FILES);
    const readers: Record<string, string[]> = {
      'plans/krepi.md': ['project-plan'], 'plans/kyto-0.1.md': ['stage-plan'], [KREPI_SCOPE]: ['krepi-cross', 'krepi-scope'], 'plans/krepi-target-codes.md': ['krepi-scope'],
      'plans/kalyx-target-scope.md': ['kalyx-scope'], 'plans/archive/cas-target-scope.md': ['kalyx-scope'], 'plans/kosmo-target-scope.md': ['code-scope'], [KYTO_SCOPE]: ['kyto-scope'],
      'plans/roadmap.md': ['roadmap'], 'docs/product/capabilities.md': ['capabilities'], 'docs/architecture/interfaces.md': ['interfaces'], 'progress/README.md': [],
    };
    for (const [path, names] of Object.entries(readers)) {
      expect(runs.read({ ...FILES, [path]: `${FILES[path]}\n补一句。\n` }), path).toEqual(Object.fromEntries(names.map(n => [n, 1])));
      runs.read(FILES);
    }
  });

  it('are read again when a page they name is there now, or another names its entries otherwise', () => {
    const runs = new Runs();
    runs.read(FILES);
    // The version table of kalyx links the plan of 0.2.
    expect(runs.read(FILES, ['plans/kalyx-0.2.md'])).toEqual({ 'project-plan': 1 });
    expect(runs.read(FILES, ['plans/kalyx-0.2.md', 'docs/other.md'])).toEqual({});
    const renamed = { ...FILES, [KYTO_SCOPE]: FILES[KYTO_SCOPE].replaceAll('| 样件验收 |', '| 样件的验收 |') };
    expect(renamed[KYTO_SCOPE]).not.toBe(FILES[KYTO_SCOPE]);
    expect(runs.read(renamed, ['plans/kalyx-0.2.md'])).toEqual({ 'krepi-cross': 1, 'kyto-scope': 1 });
  });
});
