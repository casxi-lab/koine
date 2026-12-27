// The patches of a bundle, applied as an open page applies them (koine/0.4/A00/T03, case 26): from the bundle before, the
// server's own maker (deploy/atlas_server/patch.py) makes one for each file that is another, and src/data/patch.ts makes the
// new file of it, which must be that one byte for byte. ./incremental.ts does so at every step.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Core } from '../shared/model.ts';
import { applyPatch } from '../src/data/patch.ts';

const DEPLOY = fileURLToPath(new URL('../deploy', import.meta.url));

/** Prints the patches of the files named, in base64, null for one that is sent whole. */
const MAKE = `
import base64, json, sys
from pathlib import Path
deploy, old, new = sys.argv[1:]
sys.path.insert(0, deploy)
from atlas_server import patch
given = json.load(sys.stdin)
for file in given["files"]:
    made = patch.make(file, *((Path(d) / file).read_bytes() for d in (old, new)), given["pairs"])
    print(json.dumps(made and base64.b64encode(made).decode()))
`;

interface Manifest { files: { file: string; sha256: string }[]; repos: { key: string; head: string }[] }

export interface Patched {
  /** The files of both bundles that differ, and of how many of them there was a patch. */
  changed: number;
  patched: number;
  /** What did not come out as it is in the new bundle. */
  wrong: string[];
}

/** Go from the bundle in the directory `old` to the one in `now` by the patches. */
export function applyPatches(old: string, now: string): Patched {
  const manifests = [old, now].map(dir => JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8')) as Manifest);
  const [had, has] = manifests.map(m => new Map(m.files.map(f => [f.file, f.sha256])));
  const files = [...has].flatMap(([file, sha256]) => (had.has(file) && had.get(file) !== sha256 ? [file] : []));
  // What the pusher has the maker swap: the heads of the repositories, and the export the ledger was read at.
  const [before, after] = manifests.map((m, i) => new Map([
    ...m.repos.map(r => [r.key, r.head] as const),
    ['the ledger', (JSON.parse(readFileSync(join(i ? now : old, 'core.json'), 'utf8')) as Core).ledger?.sha] as const,
  ]));
  const pairs = [...after].flatMap(([key, commit]) => (commit && before.get(key) ? [[before.get(key), commit]] : []));
  const made = execFileSync('python3', ['-I', '-c', MAKE, DEPLOY, old, now], { input: JSON.stringify({ files, pairs }), encoding: 'utf8', maxBuffer: 2 ** 30 });
  const patches = made.split('\n').filter(Boolean).map(line => JSON.parse(line) as string | null), wrong: string[] = [];
  for (const [i, patch] of patches.entries()) {
    if (patch === null) continue;
    const file = files[i], [text, next] = [old, now].map(dir => readFileSync(join(dir, file), 'utf8'));
    const held = { value: JSON.parse(text) as unknown, sha256: had.get(file) };
    try {
      const work = applyPatch(Buffer.from(patch, 'base64'), file, held);
      let step = work.next();
      while (!step.done) step = work.next();
      if (JSON.stringify(step.value.value) !== next) wrong.push(`${file}: the patch gives another file`);
      if (JSON.stringify(held.value) !== text) wrong.push(`${file}: the patch changed the old value`);
    } catch (e) {
      wrong.push(`${file}: ${(e as Error).message}`);
    }
  }
  return { changed: files.length, patched: patches.filter(p => p !== null).length, wrong };
}
