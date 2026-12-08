// The lock of the frozen CAS material (extractor/sources/cas.ts, `frozen-digest`; koine/0.3/A01/T03 batch 1): the files
// scripts/check_cas_tracks.py, check_cas_stages.py and check_cas_records.py read are locked by their SHA-256 in
// progress/data/koine-0.3/a01-t03-frozen-lock.tsv, so the judgments those checks made on the frozen files themselves
// (their shape, states, dependencies, versions, the records' R1–R7) are replaced by one: a locked file changed, missing,
// or a file their reading rules add. Their Python tests that edited a frozen file are replaced by the case that edits
// each locked file (progress/data/koine-0.3/a01-t03-port-map.tsv maps them).
//
// Inputs: koine's lock and the 26 locked files at this checkout, which the lock keeps as they were at its start commit;
// invented files and locks for the rest.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createContext, isMarkdownDocument, parseCtx } from '../../extractor/lib/context.ts';
import { parseTableSpec, withTableSpec, type TableSpec } from '../../extractor/lib/spec.ts';
import { readTsv } from '../../extractor/lib/tsv.ts';
import { checkFrozenLock, extractCas, FROZEN_LOCK, textSha256 } from '../../extractor/sources/cas.ts';
import { extractLinks } from '../../extractor/sources/links.ts';
import { commitFiles, git, initRepo, tempDir, writeFiles } from '../lib/temp-repo.ts';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const ctx = parseCtx('0'.repeat(40));
const LOCK = readFileSync(join(ROOT, FROZEN_LOCK), 'utf8');
const ROWS = readTsv(LOCK).table.rows.map(r => ({ line: r.line, path: r.fields[0], sha256: r.fields[1], role: r.fields[2], checks: r.fields[3] }));
const KOINE: Record<string, string> = Object.fromEntries(ROWS.map(r => [r.path, readFileSync(join(ROOT, r.path), 'utf8')]));
const TABLE: TableSpec = parseTableSpec(readFileSync(join(ROOT, 'docs/governance/metadata.md'), 'utf8'), ctx).spec!;
const cacheBefore = process.env.ATLAS_CACHE;

beforeAll(() => {
  process.env.ATLAS_CACHE = 'off';
});
afterAll(() => {
  if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = cacheBefore;
});

/** checkFrozenLock on the files `files` (path → text) with the lock `lock` (null: no lock). */
async function check(files: Record<string, string>, lock: string | null = LOCK) {
  const paths = Object.keys(files);
  return checkFrozenLock({
    ...(lock === null ? {} : { lock }), files: paths, docs: new Set(paths.filter(isMarkdownDocument)),
    text: p => Promise.resolve(files[p]),
  }, ctx);
}
/** `code path[:line] message` of every diagnostic. */
const found = (r: Awaited<ReturnType<typeof check>>) => r.diagnostics.map(d => `${d.code} ${d.src?.path}${d.src?.line ? `:${d.src.line}` : ''} ${d.message}`);
/** The end of the messages on locked files: undo the change, do not edit the lock (review 1 M1). */
const UNCHANGED = 'neither the frozen files nor the lock are changed (ADR-0055 decision 7; the lock changes only with a decision ADR)';
const changed = (path: string) => `frozen-digest ${path} frozen file changed: its SHA-256 differs from the locked one; restore it: ${UNCHANGED}`;
/** A file the lock's reading rules cover and the lock lacks. */
const extra = (path: string, what: string, rule: string) =>
  `frozen-digest ${path} ${what}, a file the lock's reading rules cover (${rule}), is not in ${FROZEN_LOCK}; remove it: ${UNCHANGED}`;
/** A lock of `files` (path → text) as the start record's scan wrote koine's. */
const lockOf = (files: Record<string, string>) =>
  ['path\tsha256\trole\tchecks', ...Object.entries(files).map(([p, t]) => `${p}\t${textSha256(t)}\tdefinition\trecords`), ''].join('\n');

describe("koine's lock", () => {
  it('locks 26 files: 17 the three checks read as definitions, 9 archived pages whose references they read', () => {
    expect(ROWS).toHaveLength(26);
    expect(ROWS.filter(r => r.role === 'definition')).toHaveLength(17);
    expect(ROWS.filter(r => r.role === 'reference')).toHaveLength(9);
    expect(ROWS.every(r => r.path.startsWith('archive/'))).toBe(true);
  });

  it('holds the locked files of this checkout', async () => {
    const r = await check(KOINE);
    expect(found(r)).toEqual([]);
    expect(r.locked).toBe(26);
  });

  it('hashes the text of a locked file as its bytes: they are valid UTF-8 without U+FFFD', () => {
    for (const { path, sha256 } of ROWS) {
      const bytes = readFileSync(join(ROOT, path));
      expect(createHash('sha256').update(bytes).digest('hex'), path).toBe(sha256);
      expect(Buffer.from(KOINE[path], 'utf8').equals(bytes), path).toBe(true);
      expect(KOINE[path].includes('�'), path).toBe(false);
    }
  });

  it.each(ROWS.map(r => r.path))('reports an edit of %s', async path => {
    expect(found(await check({ ...KOINE, [path]: `${KOINE[path]}\n` }))).toEqual([changed(path)]);
    expect(found(await check({ ...KOINE, [path]: KOINE[path].replace(/[A-Za-z]/, c => (c === 'a' ? 'b' : 'a')) }))).toEqual([changed(path)]);
  });
});

describe('frozen-digest', () => {
  it('reports a locked file that is missing', async () => {
    const rest = Object.fromEntries(Object.entries(KOINE).filter(([p]) => p !== ROWS[3].path));
    expect(found(await check(rest))).toEqual([`frozen-digest ${FROZEN_LOCK}:${ROWS[3].line} locked file is missing: ${ROWS[3].path}; restore it: ${UNCHANGED}`]);
  });

  it('reports the files the reading rules of the three checks add, and no other', async () => {
    const added = {
      // check_cas_records: every Markdown document archive/docs/proposals/cas-*.md.
      'archive/docs/proposals/cas-new.md': '# CAS-X-001 新\n',
      // check_cas_stages: archive/plans/archive/cas-<n>.<n>.md (Python's \d) and the status page of the same name.
      'archive/plans/archive/cas-0.6.md': '# CAS 0.6\n',
      'archive/progress/archive/cas-0.6.md': '# CAS 0.6 状态\n',
      'archive/plans/archive/cas-１.０.md': '# CAS 1.0\n',
      // Not read: a status page without its plan, another name or directory, a file that is not a document.
      'archive/progress/archive/cas-0.7.md': '# CAS 0.7 状态\n',
      'archive/plans/archive/cas-0.6-old.md': '# old\n',
      'archive/plans/archive/cas-later.md': '# later\n',
      'archive/docs/proposals/sub/cas-x.md': '# x\n',
      'archive/docs/proposals/cas-x.txt': 'x\n',
      'archive/docs/proposals/other.md': '# other\n',
      'docs/proposals/cas-y.md': '# y\n',
    };
    expect(found(await check({ ...KOINE, ...added }))).toEqual([
      extra('archive/docs/proposals/cas-new.md', 'a CAS proposal record', 'archive/docs/proposals/cas-*.md'),
      extra('archive/plans/archive/cas-0.6.md', 'a CAS stage plan', 'archive/plans/archive/cas-<n>.<n>.md'),
      extra('archive/progress/archive/cas-0.6.md', 'the status page of a CAS stage plan', "archive/progress/archive/, with the plan's name"),
      extra('archive/plans/archive/cas-１.０.md', 'a CAS stage plan', 'archive/plans/archive/cas-<n>.<n>.md'),
    ]);
  });

  it('reports a lock that is missing or cannot be read', async () => {
    expect(found(await check(KOINE, null))).toEqual([`frozen-digest ${FROZEN_LOCK} missing; it lists the frozen CAS files and their SHA-256`]);
    const files = { 'archive/a.md': '# a\n', 'archive/b.md': '# b\n' };
    const good = lockOf(files);
    expect(found(await check(files, good))).toEqual([]);
    expect(found(await check(files, good.replace('path\tsha256\trole\tchecks', 'path\tdigest\trole\tchecks')))).toEqual([
      `frozen-digest ${FROZEN_LOCK}:1 cannot be read: the header is not path, sha256, role, checks`,
    ]);
    const lines = good.split('\n');
    expect(found(await check(files, [lines[0], lines[1].replace(/\t[0-9a-f]{64}\t/, '\tABC\t'), lines[2], lines[2], '-\t-\t-\t-', ''].join('\n')))).toEqual([
      `frozen-digest ${FROZEN_LOCK}:2 cannot be read: archive/a.md has no SHA-256 of 64 lower-case hexadecimal digits`,
      `frozen-digest ${FROZEN_LOCK}:4 cannot be read: archive/b.md is locked twice`,
      `frozen-digest ${FROZEN_LOCK}:5 cannot be read: no path`,
    ]);
    expect(found(await check(files, good.slice(0, -1)))).toEqual([`frozen-digest ${FROZEN_LOCK} cannot be read: the file does not end with LF`]);
  });

  it('reads the commit of the run and a working tree, not a head read as history nor a run without a table spec', async () => {
    const tmp = tempDir('frozen-lock');
    try {
      const dir = join(tmp.dir, 'repos', 'casxi-build');
      initRepo(dir, 'https://github.com/casxi-lab/koine.git');
      const frozen = { 'archive/docs/proposals/cas-a.md': '# CAS-A-001 a\n', 'archive/plans/archive/cas-0.5.md': '# CAS 0.5\n' };
      const held = commitFiles(dir, { 'README.md': '# R\n', ...frozen, [FROZEN_LOCK]: lockOf(frozen) }, 'locked');
      const edited = commitFiles(dir, { 'archive/docs/proposals/cas-a.md': '# CAS-A-001 b\n' }, 'edited');
      const judged = async (read: { rev: string } | { worktree: true }, spec: TableSpec | null = TABLE, history = false) => {
        const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: join(tmp.dir, 'repos') },
          ...('rev' in read ? { revs: { 'casxi-build': read.rev } } : { worktree: dir }) });
        try {
          return await withTableSpec(spec ?? undefined, async () => {
            const { part, counts } = await extractCas(opened.ctx!, await extractLinks(opened.ctx!));
            return [...part.diagnostics.map(d => `${d.level} ${d.code} ${d.src?.path}`), ...counts];
          }, history);
        } finally {
          opened.close();
        }
      };
      const counts = 'cas_milestones=0, cas_tasks=0, cas_aliases=0, cas_stage_milestones=0, cas_stage_tasks=0, cas_locked=2';
      expect(await judged({ rev: held })).toEqual([counts]);
      expect(await judged({ rev: edited })).toEqual(['error frozen-digest archive/docs/proposals/cas-a.md', counts]);
      expect(await judged({ rev: edited }, null)).toEqual([]);
      expect(await judged({ rev: edited }, TABLE, true)).toEqual([]);
      // A working tree: its tracked files as they are, a staged new one too.
      git(dir, 'checkout', '-q', held);
      expect(await judged({ worktree: true })).toEqual([counts]);
      writeFiles(dir, { 'archive/plans/archive/cas-0.5.md': '# CAS 0.5 changed\n', 'archive/docs/proposals/cas-b.md': '# CAS-B-001 b\n' });
      expect(await judged({ worktree: true })).toEqual(['error frozen-digest archive/plans/archive/cas-0.5.md', counts]);
      git(dir, 'add', 'archive/docs/proposals/cas-b.md');
      expect(await judged({ worktree: true })).toEqual(['error frozen-digest archive/plans/archive/cas-0.5.md', 'error frozen-digest archive/docs/proposals/cas-b.md', counts]);
    } finally {
      tmp.remove();
    }
  });
});
