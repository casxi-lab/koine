import { existsSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { regex as githubSluggerRegex } from 'github-slugger/regex.js';
import { afterAll, describe, expect, it } from 'vitest';
import { GitRepo } from '../../extractor/lib/git.ts';
import { parseMd, type MdDoc } from '../../extractor/lib/md.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import { createSlugger, headingAnchors, normalizeFragment, slug } from '../../extractor/lib/slug.ts';

describe('slug', () => {
  it('matches the anchors casxi-build links use', () => {
    // plans/krepi-target-scope.md:369, linked from plans/krepi-id-migration.md:750
    expect(slug('0.2 前复核的已定输入（负责人 2026-11-08）')).toBe('02-前复核的已定输入负责人-2026-11-08');
    // docs/decisions/0033-kosmo-long-term-plan.md:254 (EN DASH dropped), linked from plans/kosmo.md:93
    expect(slug('推荐默认（B01–B74）')).toBe('推荐默认b01b74');
    // docs/decisions/0033-kosmo-long-term-plan.md:87, linked from plans/kosmo-0.1.md
    expect(slug('0.1 的重新实例化')).toBe('01-的重新实例化');
    expect(slug('kyto/0.1/H00 HIL 首版')).toBe('kyto01h00-hil-首版');
    expect(slug('ADR-0036：kyma 并入 kyto，HIL 归入 kyto')).toBe('adr-0036kyma-并入-kytohil-归入-kyto');
    expect(slug('Feature index')).toBe('feature-index');
  });

  it('suffixes repeated headings per document', () => {
    expect(headingAnchors(['改动', '改动', '改动', '其他'])).toEqual(['改动', '改动-1', '改动-2', '其他']);
    const a = createSlugger(), b = createSlugger();
    expect([a('x'), a('x'), b('x')]).toEqual(['x', 'x-1', 'x']);
  });

  it('decodes fragments', () => {
    expect(normalizeFragment('#%E6%94%B9%E5%8A%A8-1')).toBe('改动-1');
    expect(normalizeFragment('改动')).toBe('改动');
    expect(normalizeFragment('%E0%A4%A')).toBe('%E0%A4%A');
  });
});

// koine's scripts/heading_anchors.py, which check-docs.py and check_metadata.py use, keeps the code
// points github-slugger drops as a list of ranges (REMOVED). It must be this github-slugger's set:
// every code point is checked against regex.js (the whole of it, surrogate pairs included).
const PY_ANCHORS = new URL('../../../scripts/heading_anchors.py', import.meta.url);

describe.skipIf(!existsSync(PY_ANCHORS))('scripts/heading_anchors.py', () => {
  it('drops exactly the code points github-slugger drops', () => {
    const source = readFileSync(PY_ANCHORS, 'utf8');
    const block = /^REMOVED = \(\n([\s\S]*?)\n\)$/m.exec(source)?.[1];
    expect(block).toBeDefined();
    const listed = [...block!.matchAll(/"([^"]*)"/g)].map(m => m[1]).join('').split(/\s+/).filter(x => x !== '');
    const ranges = listed.map(item => {
      const [first, last = first] = item.split('-').map(x => parseInt(x, 16));
      return [first, last] as const;
    });
    const removed = (cp: number) => {
      let lo = 0, hi = ranges.length - 1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (cp < ranges[mid][0]) hi = mid - 1;
        else if (cp > ranges[mid][1]) lo = mid + 1;
        else return true;
      }
      return false;
    };
    const whole = new RegExp(`^(?:${githubSluggerRegex.source})$`);
    const differ: string[] = [];
    for (let cp = 0; cp <= 0x10ffff; cp++) {
      if (cp >= 0xd800 && cp <= 0xdfff) continue;
      if (whole.test(String.fromCodePoint(cp)) !== removed(cp)) differ.push(cp.toString(16));
    }
    expect(differ.slice(0, 20)).toEqual([]);
    expect(ranges.length).toBeGreaterThan(700);
  });
});

const BUILD_DIR = repoDir('casxi-build');

describe.skipIf(!isRepo(BUILD_DIR))('anchors of every casxi-build link (c7bdb98)', () => {
  const repo = new GitRepo(BUILD_DIR, 'casxi-build');
  afterAll(() => repo.close());
  const SHA = 'c7bdb985e364e31b0faf4fe334e566c271d4307e';

  it('plans/krepi-target-scope.md has the anchor plans/krepi-id-migration.md links to', async () => {
    const scope = parseMd((await repo.readFile(SHA, 'plans/krepi-target-scope.md'))!);
    const h = scope.headings.find(x => x.text === '0.2 前复核的已定输入（负责人 2026-11-08）')!;
    expect(h.line).toBe(369);
    expect(h.anchor).toBe('02-前复核的已定输入负责人-2026-11-08');
    const migration = parseMd((await repo.readFile(SHA, 'plans/krepi-id-migration.md'))!);
    expect(migration.links().some(l => l.url === 'krepi-target-scope.md#02-前复核的已定输入负责人-2026-11-08')).toBe(true);
  });

  it('resolves every relative Markdown link with a fragment', async () => {
    const entries = (await repo.lsTree(SHA)).filter(e => e.path.endsWith('.md'));
    const docs = new Map<string, MdDoc>();
    await Promise.all(entries.map(async e => { docs.set(e.path, parseMd((await repo.readBlob(e.blob))!)); }));
    let checked = 0;
    const missing: string[] = [];
    for (const [path, doc] of docs) {
      for (const link of doc.links()) {
        const hash = link.url.indexOf('#');
        if (hash === -1 || /^[a-z][a-z0-9+.-]*:/i.test(link.url)) continue;
        const file = link.url.slice(0, hash);
        const target = file ? posix.normalize(posix.join(posix.dirname(path), decodeURIComponent(file))) : path;
        const targetDoc = docs.get(target);
        if (!targetDoc) continue;
        checked++;
        if (!targetDoc.anchors.has(normalizeFragment(link.url.slice(hash + 1)))) missing.push(`${path}:${link.line} ${link.url}`);
      }
    }
    expect(missing).toEqual([]);
    expect(checked).toBeGreaterThan(2000);
  });
});
