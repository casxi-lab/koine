import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { frontMatterSpan, splitFrontMatter } from '../../extractor/lib/frontmatter.ts';

describe('splitFrontMatter', () => {
  it('parses a valid block (docs/governance/metadata.md#块的写法)', () => {
    const text = readFileSync(new URL('../fixtures/lib/record-front-matter.md', import.meta.url), 'utf8');
    const fm = splitFrontMatter(text);
    expect(fm.error).toBeUndefined();
    expect(fm.warnings).toBeUndefined();
    expect(fm.data).toEqual({
      kind: 'batch', date: '2026-11-11', task: 'kalyx/0.2/F03/T00', batch: 1,
      criteria_checked: ['D2'], criteria_progress: { D3: '8/16' }, prs: ['kalyx#33', 'casxi-build#334'],
    });
    expect(fm.endLine).toBe(9);
    expect(fm.bodyLine).toBe(10);
    expect(fm.body.startsWith('\n本批勾选：D2\n')).toBe(true);
    expect(text.split('\n').slice(fm.bodyLine - 1).join('\n')).toBe(fm.body);
    expect(fm.raw?.startsWith('kind: batch\n')).toBe(true);
  });

  it('keeps dates as YYYY-MM-DD strings and flow mappings as objects', () => {
    const fm = splitFrontMatter('---\nkind: adr\ndate: 2026-11-11\nrelations:\n  - {type: revises, adr: ADR-0020, part: "决策 3 的 P2"}\nclosed: yes\n---\n\n# ADR\n');
    expect(fm.data).toEqual({ kind: 'adr', date: '2026-11-11', relations: [{ type: 'revises', adr: 'ADR-0020', part: '决策 3 的 P2' }], closed: 'yes' });
    expect(fm.bodyLine).toBe(8);
    expect(fm.body).toBe('\n# ADR\n');
  });

  it('returns the body unchanged when there is no block', () => {
    const text = '# Title\n\n---\n\nBody\n';
    expect(splitFrontMatter(text)).toEqual({ body: text, bodyLine: 1 });
    expect(splitFrontMatter('')).toEqual({ body: '', bodyLine: 1 });
    expect(splitFrontMatter('\n---\na: 1\n---\n')).toEqual({ body: '\n---\na: 1\n---\n', bodyLine: 1 });
    expect(frontMatterSpan('# x\n')).toBeUndefined();
  });

  it('reports invalid YAML with a file line, without throwing', () => {
    const fm = splitFrontMatter('---\nkind: batch\ntask: [kalyx/0.2/F03/T00\n---\n# T\n');
    expect(fm.data).toBeUndefined();
    expect(fm.error).toBeTruthy();
    expect(fm.errorLine).toBeGreaterThanOrEqual(3);
    expect(fm.bodyLine).toBe(5);
    expect(fm.body).toBe('# T\n');

    const dup = splitFrontMatter('---\nkind: a\nkind: b\n---\n');
    expect(dup.error).toMatch(/unique/);
    expect(dup.errorLine).toBe(3);
  });

  it('rejects unterminated blocks and non-mappings', () => {
    const open = splitFrontMatter('---\nkind: adr\n# T\n');
    expect(open.error).toMatch(/not terminated/);
    expect(open.data).toBeUndefined();
    expect(open.body).toBe('---\nkind: adr\n# T\n');
    expect(splitFrontMatter('---\n- a\n- b\n---\nx\n').error).toBe('front matter is not a mapping');
    expect(splitFrontMatter('---\n---\nx\n')).toEqual(expect.objectContaining({ error: 'front matter is not a mapping', bodyLine: 3, body: 'x\n' }));
  });

  it('warns about anchors, aliases, tags and comments', () => {
    const fm = splitFrontMatter('---\na: &x 1\nb: *x\nc: !!str 3\n# note\nd: 4\n---\n');
    expect(fm.data).toEqual({ a: 1, b: 1, c: '3', d: 4 });
    expect(fm.warnings).toEqual(expect.arrayContaining(['anchor', 'alias', 'comment']));
    expect(fm.warnings?.some(w => w.startsWith('tag'))).toBe(true);
  });

  it('accepts CRLF line ends', () => {
    const fm = splitFrontMatter('---\r\nkind: adr\r\n---\r\n# T\r\n');
    expect(fm.data).toEqual({ kind: 'adr' });
    expect(fm.bodyLine).toBe(4);
    expect(fm.body).toBe('# T\r\n');
  });
});
