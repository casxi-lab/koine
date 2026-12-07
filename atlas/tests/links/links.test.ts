// The link and anchor checks (extractor/sources/links.ts) that koine/0.3/A01/T02 batch 1 moved from scripts/check-docs.py,
// scripts/heading_anchors.py and scripts/check_documents.py: the cases of scripts/test_heading_anchors.py (anchors, now
// the parse layer's), of the LinkTargets tests of scripts/test_check_documents.py and of the test of tests/test_check_docs.py
// on links outside the repository (the describe and test names are the Python classes and tests;
// progress/data/koine-0.3/a01-t02-port-map.tsv maps them), then the rest of the checks.

import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { checkLinks, leavesRepository, linkCountLine, linkFacts } from '../../extractor/sources/links.ts';
import { parseMd } from '../../parse/md.ts';
import { createSlugger, slug } from '../../parse/slug.ts';

const ctx = parseCtx('0'.repeat(40));

/** checkLinks on documents (path → text), other Markdown files and other files of the commit. */
function run(docs: Record<string, string>, others: Record<string, string> = {}, files: string[] = []) {
  const d = new Map(Object.entries(docs)), o = new Map(Object.entries(others));
  return checkLinks({ docs: d, others: o, files: new Set([...d.keys(), ...o.keys(), ...files]) }, ctx);
}
const found = (r: ReturnType<typeof run>) => r.diagnostics.map(d => [d.code, d.src?.path, d.src?.line, d.message]);
const codes = (r: ReturnType<typeof run>) => r.diagnostics.map(d => d.code);
const anchorsOf = (text: string) => new Set(linkFacts(text).anchors);
const heading = (line: string) => parseMd(line).headings[0];

describe('LinkTargets', () => {
  it('outside repository', () => {
    expect(leavesRepository('docs/a.md', '/etc/hosts')).toBe(true);
    expect(leavesRepository('docs/a.md', '/docs/a.md')).toBe(true);
    expect(leavesRepository('docs/a.md', '../../outside.md')).toBe(true);
    expect(leavesRepository('docs/a.md', '../README.md')).toBe(false);
    expect(leavesRepository('docs/a.md', 'b.md')).toBe(false);
    expect(leavesRepository('docs/a.md', '../docs/../README.md')).toBe(false);
    // Leaving the root and coming back through the checkout directory's name depends on that name.
    expect(leavesRepository('docs/a.md', '../../koine/README.md')).toBe(true);
    expect(leavesRepository('docs/a.md', '../../koine/docs/../README.md')).toBe(true);
    expect(leavesRepository('README.md', '../x.md')).toBe(true);
    expect(leavesRepository('README.md', 'a/../../x.md')).toBe(true);
  });

  it('check docs rejects links outside the repository', () => {
    const r = run({
      'README.md': '# Fixture\n\n- [绝对](/private/var/tmp/outside/handoff.md)\n- [内部](docs/a.md)\n- [越出](../escape.md)\n- [绕回](../repo/docs/a.md)\n',
      'docs/a.md': '# A\n',
    });
    const message = (target: string) => `link target ${target} is an absolute path or leaves the repository; write it as inline code (docs/governance/documents.md#链接的目标)`;
    expect(found(r)).toEqual([
      ['link-outside', 'README.md', 3, message('/private/var/tmp/outside/handoff.md')],
      ['link-outside', 'README.md', 5, message('../escape.md')],
      ['link-outside', 'README.md', 6, message('../repo/docs/a.md')],
    ]);
  });
});

describe('PlanningChecks', () => {
  it('links outside the repository are rejected', () => {
    // DD-04: such a link resolves against the local file system, so it passed locally and failed in CI. A link that
    // leaves the root and comes back through the checkout directory's name is rejected too: that name differs between
    // checkouts.
    const r = run({ 'README.md': '# Fixture\n\n- [Absolute](/private/var/tmp/x/handoff.md)\n- [Escape](../fixture/README.md)\n' });
    expect(codes(r)).toEqual(['link-outside', 'link-outside']);
    expect(r.diagnostics[0].message).toContain('/private/var/tmp/x/handoff.md');
    expect(r.diagnostics[1].message).toContain('../fixture/README.md');
  });
});

describe('Slugs', () => {
  it('characters github slugger drops', () => {
    // K8: other numbers (circled digits, superscripts) are dropped.
    expect(slug('① 项表示')).toBe('-项表示');
    expect(slug('分立 I²C')).toBe('分立-ic');
    expect(slug('两处写法㊳')).toBe('两处写法');
    // Letters, marks, digits, "_" and "-" stay; circled Latin letters are alphabetic and stay too.
    expect(slug('Ⓐ x_y-z é 漢 ٣')).toBe('ⓐ-x_y-z-é-漢-٣');
    expect(slug('a\u00a0b\u3000c')).toBe('abc');
  });

  it('repeated anchors skip used ones', () => {
    // K8: github-slugger skips a suffixed anchor that a heading already has.
    let next = createSlugger();
    expect(['a', 'a', 'a-1', 'a'].map(next)).toEqual(['a', 'a-1', 'a-1-1', 'a-2']);
    next = createSlugger();
    expect(['a-1', 'a', 'a'].map(next)).toEqual(['a-1', 'a', 'a-2']);
    expect(parseMd('# 改动\n\n## 改动\n\n## 改动\n').headings.map(h => [h.line, h.anchor])).toEqual([[1, '改动'], [3, '改动-1'], [5, '改动-2']]);
  });
});

describe('HeadingText', () => {
  it('angle brackets that are no tag stay', () => {
    // R1: archive/templates/cas-proposal-record.md:1; <主题> is no HTML tag and GitHub shows it as text.
    expect(heading('# CAS-<主题>-<序号>：<标题>')).toMatchObject({ text: 'CAS-<主题>-<序号>：<标题>', anchor: 'cas-主题-序号标题' });
    expect(heading('# a < b > c').anchor).toBe('a--b--c');
  });

  it('html is dropped', () => {
    // <br> is a line break of the rendered text, which github-slugger drops as it drops other controls.
    const h = heading('# <a id="x"></a>甲<br/>乙<!-- 注 --><span class=\'k\'>丙</span>');
    expect([h.text.replace(/\n/g, ''), h.anchor]).toEqual(['甲乙丙', '甲乙丙']);
    expect(heading('# <?php x ?>甲<!DOCTYPE html><![CDATA[y]]>')).toMatchObject({ text: '甲', anchor: '甲' });
  });

  it('links code and escapes', () => {
    expect(heading('# [ADR-0042](../decisions/0042.md) 与 ![图](x.png)').text).toBe('ADR-0042 与 图');
    expect(heading('# `Vec<T>` 与 `` a`b ``').text).toBe('Vec<T> 与 a`b');
    expect(heading('# <https://example.com/a> 与 <x@example.com>').text).toBe('https://example.com/a 与 x@example.com');
    expect(heading('# \\<b> 与 \\*').text).toBe('<b> 与 *');
    expect(heading('# `Vec<T>`').anchor).toBe('vect');
  });
});

describe('SharedAlgorithm', () => {
  it('check docs uses it', () => {
    const page = '# 甲\n\n<a id="x"></a>\n\n## ① 乙\n\n## ① 乙\n\n## -乙-1\n';
    expect(anchorsOf(page)).toEqual(new Set(['甲', 'x', '-乙', '-乙-1', '-乙-1-1']));
    const links = ['甲', 'x', '-乙', '-乙-1', '-乙-1-1'].map(a => `[a](page.md#${a})`).join('\n');
    expect(run({ 'page.md': page, 'README.md': `# R\n\n${links}\n` }).diagnostics).toEqual([]);
  });

  it('the headings of this repository', () => {
    // The headings of koine whose anchors the start commit of koine/0.2/A00/T01 computed otherwise than github-slugger
    // (progress/data/koine-0.2/a00-t01-d3-differences.tsv, K8 and R1): the heading, GitHub's anchor and the earlier one.
    const real: [string, string, string][] = [
      ['### ① 项表示', '-项表示', '①-项表示'],
      ['### ② 系数域 trait', '-系数域-trait', '②-系数域-trait'],
      ['### ③ 上下文 API', '-上下文-api', '③-上下文-api'],
      ['### ④ 错误种类', '-错误种类', '④-错误种类'],
      ['### 分立 I²C：Kailh CPG135001D01 加 Texas Instruments TCA8418', '分立-ickailh-cpg135001d01-加-texas-instruments-tca8418', '分立-i²ckailh-cpg135001d01-加-texas-instruments-tca8418'],
      ['### 分立 I²C 的输入路径', '分立-ic-的输入路径', '分立-i²c-的输入路径'],
      ['### 分立 I²C：Alps Alpine SKQGABE010 加 Texas Instruments TCA8418', '分立-icalps-alpine-skqgabe010-加-texas-instruments-tca8418', '分立-i²calps-alpine-skqgabe010-加-texas-instruments-tca8418'],
      ['#### S3 筛选 1.0：串数（R01 ⑥，计算）', 's3-筛选-10串数r01-计算', 's3-筛选-10串数r01-⑥计算'],
      ['## 两处写法（㊳）', '两处写法', '两处写法㊳'],
      ['## 新任务 koine/0.1/G02/T00（㊴㊷㊹㊺）', '新任务-koine01g02t00', '新任务-koine01g02t00㊴㊷㊹㊺'],
      ['## A02 的两行（㊵㊶㊼㊽(52)(53)）', 'a02-的两行5253', 'a02-的两行㊵㊶㊼㊽5253'],
      ['## DD-36 与 DD-61（㊻㊾㊸）', 'dd-36-与-dd-61', 'dd-36-与-dd-61㊻㊾㊸'],
      ['### 探针（G-46.1，决定 3⑤）', '探针g-461决定-3', '探针g-461决定-3⑤'],
      ['# CAS-<主题>-<序号>：<标题>', 'cas-主题-序号标题', 'cas--'],
    ];
    for (const [line, github, earlier] of real) {
      const anchors = anchorsOf(line);
      expect(anchors.has(github), line).toBe(true);
      expect(anchors.has(earlier), line).toBe(false);
    }
  });
});

describe('the links of a document', () => {
  it('reports full references whose label the page does not define, outside code, math and HTML', () => {
    const page = [
      '# P', '', '[a][x] and [b][Y] and [c][ z ]', '', '[d][undefined]', '', '`[e][code]` and $[f][math]$', '',
      '<div>', '[g][html]', '</div>', '', '[x]: a.md', '[y]: a.md', '[Z]: a.md', '',
    ].join('\n');
    expect(found(run({ 'p.md': page, 'a.md': '# A\n' })).filter(d => d[0] === 'link-label-undefined'))
      .toEqual([['link-label-undefined', 'p.md', 5, 'undefined reference label [undefined]']]);
  });

  it('resolves targets to files and directories of the commit', () => {
    const page = [
      '# P', '', '[a](a.md) [b](missing.md) [c](dir/) [d](dir) [e](../) [f](a.md?x=1) [g](a%20b.md) [h](<a b.md>)',
      '[i](https://example.com/x.md) [j](mailto:x@example.com) [k](//host/x.md) [l](#p) [m](?x) [n](dir/sub/)',
      '![img](missing.png) [o](./a.md "title")', '', '[def]: other.md', '',
    ].join('\n');
    const r = run({ 'docs/p.md': page, 'docs/a.md': '# A\n', 'docs/a b.md': '# AB\n' }, {}, ['docs/dir/x.txt', 'docs/dir/sub/y.txt']);
    expect(found(r)).toEqual([
      ['link-target-missing', 'docs/p.md', 3, 'missing link target missing.md'],
      ['link-target-missing', 'docs/p.md', 5, 'missing link target missing.png'],
      ['link-target-missing', 'docs/p.md', 7, 'missing link target other.md'],
    ]);
    expect(r.counts).toEqual({ markdown: 3, links: 14, anchors: 1 });
  });

  it('checks anchors with the parse layer, the anchor and path unquoted', () => {
    const r = run({
      'p.md': '# P\n\n## 改动\n\n<a name="n"></a>\n',
      'README.md': '# R\n\n[a](p.md#改动) [b](p.md#%E6%94%B9%E5%8A%A8) [c](p.md#n) [d](p.md#nope) [e](#r) [f](#nope) [g](p.md#)\n',
    });
    expect(found(r)).toEqual([
      ['link-anchor-missing', 'README.md', 3, 'missing anchor p.md#nope'],
      ['link-anchor-missing', 'README.md', 3, 'missing anchor #nope'],
    ]);
    expect(linkCountLine(r.counts)).toBe('markdown=2, links=7, anchors=6');
  });

  it('reads the definitions in list items and block quotes, and every definition of a label', () => {
    // The checker read only definitions at the start of a line, one per label (the last); CommonMark reads these too, and
    // a reference uses the first definition of its label; each definition's target is judged (review 1 of batch 1, M1;
    // verification 1, L1).
    const page = [
      '# P', '', '- [a][in-list]', '', '  [in-list]: missing-list.md', '', '> [b][in-quote]', '>', '> [in-quote]: missing-quote.md', '',
      '[c][twice]', '', '[twice]: missing-first.md', '[twice]: missing-second.md', '',
    ].join('\n');
    expect(found(run({ 'p.md': page, 'a.md': '# A\n' }))).toEqual([
      ['link-target-missing', 'p.md', 5, 'missing link target missing-list.md'],
      ['link-target-missing', 'p.md', 9, 'missing link target missing-quote.md'],
      ['link-target-missing', 'p.md', 13, 'missing link target missing-first.md'],
      ['link-target-missing', 'p.md', 14, 'missing link target missing-second.md'],
    ]);
  });

  it('reads no link in a footnote definition\'s label, an escaped bracket, a lone closing bracket or nested brackets', () => {
    // The checker read `[^n]: 见` as a definition whose target is 见, and `](x)` after any of these as a link. A footnote
    // definition of one word alone on its line, `[^m]: 见`, is a link reference definition to CommonMark without GFM's
    // footnotes; the parse layer reads it as a footnote (verification 1, L2).
    const page = [
      '# P', '', 'a](missing-a.md) and \\[b](missing-b.md)', '', '[c [d](a.md)](missing-outer.md)', '', 'note[^n] and note[^m]', '',
      '[^n]: 见 [e](a.md)', '', '[^m]: 见', '',
    ].join('\n');
    const r = run({ 'p.md': page, 'a.md': '# A\n' });
    expect(found(r)).toEqual([]);
    expect(r.counts.links).toBe(2);
  });

  it('reads no link in code, and anchors of no heading in code', () => {
    const page = '# P\n\n`[a](missing.md)`\n\n```\n[b](missing.md)\n## Code\n```\n\n    [c](missing.md)\n\n[d](#code)\n';
    expect(found(run({ 'p.md': page }))).toEqual([['link-anchor-missing', 'p.md', 12, 'missing anchor #code']]);
  });

  it('reads the anchors of a Markdown file outside the documents, and judges its lines as check-docs did', () => {
    const r = run(
      { 'README.md': '# R\n\n[a](atlas/README.md#use) [b](atlas/README.md#nope) [c](atlas/README.md#use)\n' },
      { 'atlas/README.md': '# Atlas \n\n## Use\n\n```\nopen\n' },
    );
    expect(found(r)).toEqual([
      ['link-target-whitespace', 'atlas/README.md', 1, 'trailing whitespace'],
      ['link-target-fence', 'atlas/README.md', undefined, 'unclosed code fence'],
      ['link-anchor-missing', 'README.md', 3, 'missing anchor atlas/README.md#nope'],
    ]);
    // Without an anchor, the file is not read.
    expect(found(run({ 'README.md': '# R\n\n[a](atlas/README.md)\n' }, { 'atlas/README.md': '# Atlas \n' }))).toEqual([]);
  });
});
