// The shards a session's bundles share (extractor/lib/bundle-files.ts; koine/0.4/A00/T02): a shard that holds the same is
// a link to the file written last, with its digest; one that does not, or whose file is not as it was written, is written.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { BundleFiles, sameData } from '../../extractor/lib/bundle-files.ts';
import { tempDir } from './temp-repo.ts';

const tmp = tempDir('bundle-files');
afterAll(() => tmp.remove());
let dirs = 0;
/** A directory of its own for a bundle. */
const dir = () => {
  const d = join(tmp.dir, `${++dirs}`);
  mkdirSync(d);
  return d;
};
const inode = (path: string) => statSync(path).ino;
const digest = (value: unknown) => {
  const text = JSON.stringify(value);
  return { bytes: Buffer.byteLength(text), sha256: createHash('sha256').update(text).digest('hex') };
};

/** Write `value` as docs.json into a new directory; its path, and whether the writer was called. */
async function put(files: BundleFiles, value: unknown): Promise<{ path: string; wrote: boolean }> {
  const path = join(dir(), 'docs.json');
  let wrote = false;
  const got = await files.place('docs.json', value, path, async (to, data) => {
    wrote = true;
    await writeFile(to, data);
  });
  expect(got).toEqual(digest(value));
  expect(readFileSync(path, 'utf8')).toBe(JSON.stringify(value));
  return { path, wrote };
}

describe('the shards of a session', () => {
  it('are linked while they hold the same, and written when they do not', async () => {
    const files = new BundleFiles();
    const one = await put(files, { a: '甲', b: '乙' }), two = await put(files, { a: '甲', b: '乙' });
    expect([one.wrote, two.wrote, inode(two.path) === inode(one.path)]).toEqual([true, false, true]);
    const changed = await put(files, { a: '甲', b: '丙' });
    expect([changed.wrote, inode(changed.path) === inode(one.path)]).toEqual([true, false]);
    // A bundle is removed file by file: the links that are left stay as they are.
    rmSync(one.path);
    expect(readFileSync(two.path, 'utf8')).toBe('{"a":"甲","b":"乙"}');
  });

  it('are linked where the last bundle was moved to', async () => {
    const files = new BundleFiles(), value = { a: 'x' };
    const one = await put(files, value), to = dir();
    renameSync(one.path, join(to, 'docs.json'));
    files.moved(to);
    const two = await put(files, value);
    expect([two.wrote, inode(two.path) === inode(join(to, 'docs.json'))]).toEqual([false, true]);
    // Where nothing is, it is written.
    files.moved(join(to, 'none'));
    expect((await put(files, value)).wrote).toBe(true);
  });

  it('are written when the last file is gone or was changed since', async () => {
    const files = new BundleFiles(), value = { a: 'x' };
    const one = await put(files, value);
    rmSync(one.path);
    const two = await put(files, value);
    expect(two.wrote).toBe(true);
    writeFileSync(two.path, '{"a":"y"}');
    utimesSync(two.path, 1, 1);
    const three = await put(files, value);
    expect([three.wrote, (await put(files, value)).wrote]).toEqual([true, false]);
  });

  it('are digested once, before they are written or after', async () => {
    const files = new BundleFiles(), value = { a: 'x' };
    expect(files.digest('docs.json', value)).toEqual(digest(value));
    expect((await put(files, value)).wrote).toBe(true);
    expect(files.digest('docs.json', { a: 'x' })).toEqual(digest(value));
    expect((await put(files, { a: 'x' })).wrote).toBe(false);
    expect(files.digest('docs.json', { a: 'z' })).toEqual(digest({ a: 'z' }));
  });

  it('are forgotten when a bundle has none of the name; a fork goes on apart', async () => {
    const files = new BundleFiles();
    await put(files, { a: 'x' });
    const fork = files.copy();
    await put(fork, { a: 'y' });
    expect((await put(files, { a: 'x' })).wrote).toBe(false);
    files.only(new Set(['other.json']));
    expect([files.size, fork.size, (await put(files, { a: 'x' })).wrote]).toEqual([0, 1, true]);
  });
});

describe('sameData', () => {
  it('is whether the JSON is the same', () => {
    const values: unknown[] = [{ a: 1, b: 2 }, { b: 2, a: 1 }, { a: 1 }, [1, 2], [1], { 0: 1 }, null, 'a', 1, { a: { b: ['x'] } }, { a: { b: ['y'] } }, {}, []];
    for (const [i, a] of values.entries()) for (const [j, b] of values.entries()) expect(sameData(a, structuredClone(b)), `${i} ${j}`).toBe(JSON.stringify(a) === JSON.stringify(b));
  });
});
