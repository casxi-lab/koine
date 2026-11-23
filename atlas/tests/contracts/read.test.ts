// The contract-type documents of an implementation repository as components and sections
// (extractor/sources/contracts.ts), read from invented repositories (tests/lib/temp-repo.ts). The
// last block checks that reading changes nothing in the repository: its status, refs, index and
// files are the same before and after, and the only command run besides the cat-file reader is
// `ls-tree`.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Component, Section } from '../../shared/model.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { contractDoc, contractSections, extractContracts, readContracts } from '../../extractor/sources/contracts.ts';
import { commitFiles, git, GIT_ENV, initRepo, tempDir } from '../lib/temp-repo.ts';

const ARCH = [
  '---',
  'kind: architecture',
  '---',
  '',
  '# Architecture',
  '',
  'Intro.',
  '',
  '## Layers',
  '',
  'Text.',
  '',
  '```sh',
  '# not a heading',
  '```',
  '',
  '### Kernel',
  '',
  'Kernel text with é.',
  '',
  'Setext title',
  '------------',
  '',
  '> ## Quoted',
  '',
  '### Kernel',
  '',
  '## Limits',
  'last line without a newline',
].join('\n');

const CONTRACT = ['# Page tables contract', '', '## Entry points', '', '| a | b |', '| --- | --- |', '', '## State fields', '', 'x', ''].join('\n');

const FILES: Record<string, string> = {
  'docs/architecture.md': ARCH,
  'docs/domains/memory/page-tables/contract.md': CONTRACT,
  'docs/domains/memory/page-tables/requirements.md': '# Requirements\n\n## Scope\n\ntext\n',
  'docs/domains/memory/page-tables/README.md': '# not read\n',
  'docs/domains/memory/README.md': '# domain readme, not read\n',
  'docs/domains/boot-platform/boot/proof.md': '# Proof\n',
  'docs/domains/boot-platform/boot/specification.md': '# Specification\n',
  'docs/other/boot/contract.md': '# Another boot\n',
  'docs/requirements/display.md': '# not one of the four names\n',
  'docs/caps/CONTRACT.md': '# names are case sensitive\n',
  'src/architecture.md': '# only docs/architecture.md\n',
  'contract.md': '# at the root\n',
};

const sha256 = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');

describe('contract-type documents', () => {
  const tmp = tempDir('contracts-read');
  const dir = join(tmp.dir, 'krepi');
  let head = '';
  let part: Awaited<ReturnType<typeof readContracts>>;
  beforeAll(async () => {
    initRepo(dir, 'https://github.com/casxi-lab/krepi.git');
    // A committed symbolic link with one of the four names (mode 120000) is not a document.
    mkdirSync(join(dir, 'docs/linked'), { recursive: true });
    symlinkSync('../domains/memory/page-tables/contract.md', join(dir, 'docs/linked/contract.md'));
    head = commitFiles(dir, FILES, 'documents');
    const repo = new GitRepo(dir, 'krepi');
    try {
      part = await readContracts(repo, { key: 'krepi', head });
    } finally {
      repo.close();
    }
  });
  afterAll(() => tmp.remove());

  const components = () => part.entities.filter((e): e is Component => e.kind === 'component');
  const section = (id: string) => part.entities.find((e): e is Section => e.kind === 'section' && e.id === id);

  it('reads docs/architecture.md and the four file names anywhere, nothing else', () => {
    expect(components().flatMap(c => c.documents.map(d => `${d.doc} ${d.path}`))).toEqual([
      'contract contract.md',
      'architecture docs/architecture.md',
      'specification docs/domains/boot-platform/boot/specification.md',
      'proof docs/domains/boot-platform/boot/proof.md',
      'contract docs/domains/memory/page-tables/contract.md',
      'requirements docs/domains/memory/page-tables/requirements.md',
      'contract docs/other/boot/contract.md',
    ]);
    expect(contractDoc('docs/a/requirements.md')).toBe('requirements');
    expect(contractDoc('docs/a/README.md')).toBeUndefined();
    expect(contractDoc('src/architecture.md')).toBeUndefined();
    // The link is in the commit, as a link, and was left out above.
    expect(git(dir, 'ls-tree', head, 'docs/linked/contract.md')).toMatch(/^120000 blob /);
  });

  it('makes a component of each directory and the repository-level architecture, with ids, names and files', () => {
    const cs = components();
    expect(cs.map(c => [c.id, c.name, c.path, c.domain ?? '—'])).toEqual([
      ['component:krepi/.', '.', '.', '—'],
      ['component:krepi/architecture', 'architecture', 'docs/architecture.md', '—'],
      ['component:krepi/boot', 'boot', 'docs/domains/boot-platform/boot', 'boot-platform'],
      ['component:krepi/page-tables', 'page-tables', 'docs/domains/memory/page-tables', 'memory'],
      ['component:krepi/docs/other/boot', 'docs/other/boot', 'docs/other/boot', '—'],
    ]);
    const pt = cs.find(c => c.name === 'page-tables')!;
    expect(pt).toMatchObject({ kind: 'component', title: 'krepi page-tables', project: 'krepi', repo: 'krepi', src: { repo: 'krepi', path: 'docs/domains/memory/page-tables', sha: head } });
    expect(pt.documents).toEqual([
      { path: 'docs/domains/memory/page-tables/contract.md', doc: 'contract', bytes: Buffer.byteLength(CONTRACT), sha256: sha256(CONTRACT) },
      { path: 'docs/domains/memory/page-tables/requirements.md', doc: 'requirements', bytes: 31, sha256: sha256(FILES['docs/domains/memory/page-tables/requirements.md']) },
    ]);
    expect(pt.sections).toEqual([
      'section:krepi:docs/domains/memory/page-tables/contract.md#page-tables-contract',
      'section:krepi:docs/domains/memory/page-tables/contract.md#entry-points',
      'section:krepi:docs/domains/memory/page-tables/contract.md#state-fields',
      'section:krepi:docs/domains/memory/page-tables/requirements.md#requirements',
      'section:krepi:docs/domains/memory/page-tables/requirements.md#scope',
    ]);
    expect(part.entities.filter(e => e.kind === 'section').every(s => pt.sections.includes(s.id) || cs.some(c => c.sections.includes(s.id)))).toBe(true);
  });

  it('names a later component with an earlier one\'s name by its path, with a warning', () => {
    expect(part.diagnostics).toEqual([expect.objectContaining({
      level: 'warning', code: 'component-name-duplicate', src: expect.objectContaining({ repo: 'krepi', path: 'docs/other/boot', sha: head }),
    })]);
  });

  it('makes a section of each ATX heading, to the line before the next one of the same or a higher level', () => {
    const arch = components().find(c => c.name === 'architecture')!;
    const secs = arch.sections.map(id => section(id)!);
    expect(secs.map(s => [s.depth, s.title, s.anchor, s.line, s.endLine])).toEqual([
      [1, 'Architecture', 'architecture', 5, 29],
      [2, 'Layers', 'layers', 9, 27],
      [3, 'Kernel', 'kernel', 17, 25],
      // The setext heading and the quoted one are not sections, but take their anchors first.
      [3, 'Kernel', 'kernel-1', 26, 27],
      [2, 'Limits', 'limits', 28, 29],
    ]);
    const lines = ARCH.split('\n');
    const bytes = (a: number, b: number) => lines.slice(a - 1, b).reduce((n, l) => n + Buffer.byteLength(l) + 1, 0);
    expect(secs.map(s => s.bytes)).toEqual(secs.map(s => bytes(s.line, s.endLine)));
    expect(secs[0].bytes).toBe(Buffer.byteLength(lines.slice(4).join('\n')) + 1);   // the last line counts a newline
    expect(secs[2]).toMatchObject({
      id: 'section:krepi:docs/architecture.md#kernel', kind: 'section', project: 'krepi', component: 'component:krepi/architecture', doc: 'architecture',
      src: { repo: 'krepi', path: 'docs/architecture.md', sha: head, line: 17, endLine: 25, anchor: 'kernel' },
    });
  });

  it('counts the bytes of the lines with their newlines', () => {
    expect(contractSections('# A\n\nb\n## C\nd')).toEqual([
      { depth: 1, title: 'A', anchor: 'a', line: 1, endLine: 5, bytes: 4 + 1 + 2 + 5 + 2 },
      { depth: 2, title: 'C', anchor: 'c', line: 4, endLine: 5, bytes: 5 + 2 },
    ]);
    expect(contractSections('')).toEqual([]);
    expect(contractSections('no heading\n')).toEqual([]);
  });

  it('takes a heading that opens its line inside a list item, not one after a list marker or a quote mark', () => {
    const text = '# A\n\n- item\n\n  ## In the item\n- ## After the marker\n\n> ## Quoted\n';
    expect(contractSections(text).map(s => [s.depth, s.title, s.line, s.endLine])).toEqual([
      [1, 'A', 1, 8],
      [2, 'In the item', 5, 8],
    ]);
  });

  it('reads only the repositories the context has, and says which', async () => {
    const repo = new GitRepo(dir, 'krepi');
    try {
      const out = await extractContracts({ repos: { krepi: repo, kalyx: undefined }, infos: [{ key: 'krepi', owner: 'casxi-lab', name: 'krepi', head, ref: 'origin/main', url: '' }] });
      expect(out.repos).toEqual(['krepi']);
      expect(out.entities.filter(e => e.kind === 'component')).toHaveLength(5);
    } finally {
      repo.close();
    }
  });
});

describe('reading changes nothing in the repository', () => {
  const tmp = tempDir('contracts-ro');
  const dir = join(tmp.dir, 'kalyx');
  let head = '';
  beforeAll(() => {
    initRepo(dir, 'https://github.com/casxi-lab/kalyx.git');
    head = commitFiles(dir, { 'docs/components/polynomials/contract.md': CONTRACT, 'docs/architecture.md': ARCH }, 'documents');
    // A working tree that differs from HEAD: a modified, an untracked and a linked file.
    writeFileSync(join(dir, 'docs/architecture.md'), `${ARCH}\nmore\n`);
    writeFileSync(join(dir, 'untracked.md'), '# untracked\n');
    symlinkSync('docs/architecture.md', join(dir, 'link.md'));
  });
  afterAll(() => tmp.remove());

  const files = (root: string): Record<string, string> => {
    const out: Record<string, string> = {};
    for (const e of readdirSync(root, { recursive: true, withFileTypes: true })) {
      if (!e.isFile()) continue;
      const p = join(e.parentPath, e.name);
      out[relative(root, p)] = sha256(readFileSync(p));
    }
    return out;
  };
  // Without optional locks, so that looking does not refresh the index either.
  const look = (...args: string[]) => execFileSync('git', ['-c', 'core.fsmonitor=false', ...args], { cwd: dir, env: { ...GIT_ENV, GIT_OPTIONAL_LOCKS: '0' }, encoding: 'utf8' });
  const state = () => ({
    status: look('status', '--porcelain=v1', '--untracked-files=all'),
    refs: look('for-each-ref', '--format=%(refname) %(objectname)'),
    index: statSync(join(dir, '.git', 'index'), { bigint: true }).mtimeNs,
    files: files(dir),
  });

  it('keeps the status, the refs, the index and every file, and runs only ls-tree and the cat-file reader', async () => {
    const before = state();
    expect(before.status).not.toBe('');
    const calls: string[][] = [];
    class Recording extends GitRepo {
      override run(args: string[], input?: string): Promise<string> {
        calls.push(args);
        return super.run(args, input);
      }
    }
    const repo = new Recording(dir, 'kalyx');
    try {
      const part = await readContracts(repo, { key: 'kalyx', head });
      expect(part.entities.filter(e => e.kind === 'component').map(e => e.id)).toEqual(['component:kalyx/architecture', 'component:kalyx/polynomials']);
      // Committed text, not the working tree's.
      expect(part.entities.find((e): e is Component => e.id === 'component:kalyx/architecture')?.documents[0].sha256).toBe(sha256(ARCH));
    } finally {
      repo.close();
    }
    expect(calls.map(a => a[0])).toEqual(['ls-tree']);
    expect(state()).toEqual(before);
  });
});
