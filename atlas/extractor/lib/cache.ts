// On-disk cache of parsed results keyed by git blob SHA.
//
// A blob SHA names file content exactly, so a parse result keyed by (namespace, blob, version)
// never goes stale; bump `version` when the parser changes. Results must be JSON-serialisable and
// depend only on the blob content: fold any other input (a path-derived project key, a commit)
// into `version`, e.g. `${PARSER_VERSION}:${project}`. Files live under
// `<atlas>/.cache/parsed/<namespace>/<sha[0..2]>/<sha>-<hash(version)>.json` (`.cache` is
// git-ignored). Set ATLAS_CACHE to another directory, or to `off`, to move or disable it.
// A session (extractor/session.ts) also holds what it read or stored in memory (`withHeld`), whatever ATLAS_CACHE says: a
// run asks for some ten thousand results, each a file here.

import { AsyncLocalStorage } from 'node:async_hooks';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Kept } from './kept.ts';

const DEFAULT_DIR = fileURLToPath(new URL('../../.cache/parsed/', import.meta.url));

/** Cache directory in use, or undefined when caching is off. */
export function cacheDir(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const v = env.ATLAS_CACHE;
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

/** What a session holds of the cache: its files, as bytes, so that each result is parsed anew and a reader may change what it gets. */
export interface Held {
  files: Kept<Buffer>;
  /**
   * The run it was held for failed. Parts of it may still be reading, beside the next run and with the identifiers of
   * either (shared/ids.ts configureIds is the process's), so nothing they read is stored.
   */
  givenUp?: true;
}
const holding = new AsyncLocalStorage<Held>();

/** Run `fn` with `held` holding what `cached` reads and stores. */
export function withHeld<T>(held: Held, fn: () => T): T {
  return holding.run(held, fn);
}

/**
 * Return the cached result for (namespace, blobSha, version), or compute it with `fn`, store it
 * and return it. A failing `fn` stores nothing; an unreadable or corrupt cache file is recomputed.
 */
export async function cached<T>(namespace: string, blobSha: string, version: string | number, fn: () => T | Promise<T>): Promise<T> {
  const held = holding.getStore(), key = `${namespace}:${blobSha}:${version}`;
  const parse = (bytes: Buffer) => JSON.parse(bytes.toString('utf8')) as { version: string; value: T };
  const had = held?.files.get(key);
  if (had) return parse(had).value;
  const file = cachePath(namespace, blobSha, version);
  if (!file && !held) return fn();
  try {
    if (file) {
      const bytes = await readFile(file);
      const stored = parse(bytes);
      if (stored.version === String(version)) {
        held?.files.set(key, bytes);
        return stored.value;
      }
    }
  } catch {
    // missing or corrupt: recompute
  }
  const value = await fn();
  if (held?.givenUp) return value;
  const text = JSON.stringify({ version: String(version), value });
  held?.files.set(key, Buffer.from(text, 'utf8'));
  if (!file) return value;
  await mkdir(dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  await writeFile(tmp, text);
  await rename(tmp, file);
  return value;
}
