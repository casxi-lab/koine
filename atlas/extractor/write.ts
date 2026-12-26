// Bundle writer: public/data/{core,timeline,backlinks,search,manifest}.json and docs/<shard>.json,
// the shards being those of the document text (sources/docs.ts) and the search shards
// (docs/search-<name>.json, search-shards.ts), whose manifest is search.json. Beside them lies docs/board.json,
// which is no shard: what of core.json a phone's first screen reads (board-file.ts).
//
// The directory's previous contents are removed first (it may hold the fixture bundle or shards
// of an earlier run). Files are compact JSON; manifest.json lists every other file with its size
// and SHA-256, plus the repository heads that were read, so a deploy step can upload incrementally.
// Two files of one path stop the writer. A session gives the shards of its last bundle (lib/bundle-files.ts): a shard that
// holds the same is then a hard link to the last one's file.

import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { RepoInfo, Time } from '../shared/model.ts';
import { BOARD_FILE, boardFile } from './board-file.ts';
import type { JoinOutput } from './join.ts';
import { BundleFiles, digestFile } from './lib/bundle-files.ts';

export interface ManifestFile {
  file: string;
  bytes: number;
  sha256: string;
}

export interface Manifest {
  schema: 1;
  generatedAt: Time;
  buildHead: string;
  repos: { key: string; ref: string; head: string }[];
  files: ManifestFile[];
}

/** Remove everything inside `dir` (not `dir` itself). Refuses directories not named `data`. */
export async function clearDir(dir: string): Promise<void> {
  if (basename(dir) !== 'data') throw new Error(`refusing to clear ${dir}: the bundle directory must be named data`);
  let names: string[] = [];
  try {
    names = await readdir(dir);
  } catch {
    // missing: nothing to clear
  }
  await Promise.all(names.map(n => rm(join(dir, n), { recursive: true, force: true })));
}

/** Write the bundle into `dir` (after clearing it) and return the manifest; `last`: the shards of the bundle written last. */
export async function writeBundle(dir: string, out: JoinOutput, meta: { generatedAt: Time; repos: RepoInfo[] }, last = new BundleFiles()): Promise<Manifest> {
  await clearDir(dir);
  await mkdir(join(dir, 'docs'), { recursive: true });
  const docs: [string, unknown][] = [
    [BOARD_FILE, boardFile(out.core)],
    ...Object.keys(out.shards).map(name => [`docs/${name}.json`, out.shards[name]] as [string, unknown]),
    ...out.searchShards.manifest.shards.map((s, i) => [s.file, out.searchShards.docs[i]] as [string, unknown]),
  ];
  const files: [string, unknown][] = [
    ['core.json', out.core],
    ['timeline.json', out.timeline],
    ['backlinks.json', out.backlinks],
    ['search.json', out.searchShards.manifest],
    ...docs.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  ];
  const twice = files.find(([file], i) => files.findIndex(([f]) => f === file) !== i);
  if (twice) throw new Error(`two files of the bundle are ${twice[0]}`);
  const manifest: ManifestFile[] = await Promise.all(files.map(async ([file, value]) => {
    const path = join(dir, file);
    if (file.startsWith('docs/')) return { file, ...await last.place(file, value, path, writeFile) };
    const data = Buffer.from(JSON.stringify(value), 'utf8');
    await writeFile(path, data);
    return { file, ...digestFile(data) };
  }));
  last.only(new Set(files.map(([file]) => file)));
  const build = meta.repos.find(r => r.key === 'casxi-build');
  const m: Manifest = {
    schema: 1,
    generatedAt: meta.generatedAt,
    buildHead: build?.head ?? '',
    repos: meta.repos.map(r => ({ key: r.key, ref: r.ref, head: r.head })),
    files: manifest,
  };
  await writeFile(join(dir, 'manifest.json'), `${JSON.stringify(m, null, 2)}\n`);
  return m;
}
