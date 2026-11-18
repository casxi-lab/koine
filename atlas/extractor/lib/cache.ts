// On-disk cache of parsed results keyed by git blob SHA.
//
// A blob SHA names file content exactly, so a parse result keyed by (namespace, blob, version)
// never goes stale; bump `version` when the parser changes. Results must be JSON-serialisable and
// depend only on the blob content: fold any other input (a path-derived project key, a commit)
// into `version`, e.g. `${PARSER_VERSION}:${project}`. Files live under
// `<casxi-atlas>/.cache/parsed/<namespace>/<sha[0..2]>/<sha>-<hash(version)>.json` (`.cache` is
// git-ignored). Set CASXI_ATLAS_CACHE to another directory, or to `off`, to move or disable it.

import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_DIR = fileURLToPath(new URL('../../.cache/parsed/', import.meta.url));

/** Cache directory in use, or undefined when caching is off. */
export function cacheDir(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const v = env.CASXI_ATLAS_CACHE;
  if (v === 'off' || v === '0' || v === 'false') return undefined;
  return v && v.length > 0 ? v : DEFAULT_DIR;
}

const HEX = /^[0-9a-f]{40,64}$/;
const NAMESPACE = /^[a-z0-9][a-z0-9._-]*$/;

/** File that holds (namespace, blobSha, version), or undefined when caching is off. */
export function cachePath(namespace: string, blobSha: string, version: string | number, dir = cacheDir()): string | undefined {
  if (!dir) return undefined;
  if (!NAMESPACE.test(namespace)) throw new Error(`cache namespace must match ${NAMESPACE}: ${namespace}`);
  if (!HEX.test(blobSha)) throw new Error(`cache key must be a full blob SHA: ${blobSha}`);
  const v = createHash('sha1').update(String(version)).digest('hex').slice(0, 12);
  return join(dir, namespace, blobSha.slice(0, 2), `${blobSha}-${v}.json`);
}

/**
 * Return the cached result for (namespace, blobSha, version), or compute it with `fn`, store it
 * and return it. A failing `fn` stores nothing; an unreadable or corrupt cache file is recomputed.
 */
export async function cached<T>(namespace: string, blobSha: string, version: string | number, fn: () => T | Promise<T>): Promise<T> {
  const file = cachePath(namespace, blobSha, version);
  if (!file) return fn();
  try {
    const stored = JSON.parse(await readFile(file, 'utf8')) as { version: string; value: T };
    if (stored.version === String(version)) return stored.value;
  } catch {
    // missing or corrupt: recompute
  }
  const value = await fn();
  const text = JSON.stringify({ version: String(version), value });
  await mkdir(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  await writeFile(tmp, text);
  await rename(tmp, file);
  return value;
}
