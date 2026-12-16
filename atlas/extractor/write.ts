// Bundle writer: public/data/{core,timeline,backlinks,search,manifest}.json and docs/<shard>.json,
// the shards being those of the document text (sources/docs.ts) and the search shards
// (docs/search-<name>.json, search-shards.ts), whose manifest is search.json.
//
// The directory's previous contents are removed first (it may hold the fixture bundle or shards
// of an earlier run). Files are compact JSON; manifest.json lists every other file with its size
// and SHA-256, plus the repository heads that were read, so a deploy step can upload incrementally.
// Two files of one path stop the writer.

import { createHash } from 'node:crypto';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { RepoInfo, Time } from '../shared/model.ts';
import type { JoinOutput } from './join.ts';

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

/** Write the bundle into `dir` (after clearing it) and return the manifest. */
export async function writeBundle(dir: string, out: JoinOutput, meta: { generatedAt: Time; repos: RepoInfo[] }): Promise<Manifest> {
  await clearDir(dir);
  await mkdir(join(dir, 'docs'), { recursive: true });
  const shards: [string, unknown][] = [
    ...Object.keys(out.shards).map(name => [`docs/${name}.json`, out.shards[name]] as [string, unknown]),
    ...out.searchShards.manifest.shards.map((s, i) => [s.file, out.searchShards.docs[i]] as [string, unknown]),
  ];
  const files: [string, unknown][] = [
    ['core.json', out.core],
    ['timeline.json', out.timeline],
    ['backlinks.json', out.backlinks],
    ['search.json', out.searchShards.manifest],
    ...shards.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  ];
  const twice = files.find(([file], i) => files.findIndex(([f]) => f === file) !== i);
  if (twice) throw new Error(`two files of the bundle are ${twice[0]}`);
  const manifest: ManifestFile[] = await Promise.all(files.map(async ([file, value]) => {
    const text = JSON.stringify(value);
    await writeFile(join(dir, file), text);
    return { file, bytes: Buffer.byteLength(text, 'utf8'), sha256: createHash('sha256').update(text).digest('hex') };
  }));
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
