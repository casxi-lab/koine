// The document and search shards of the last bundle a session made (extractor/session.ts), so that the next bundle neither
// writes as JSON nor digests again a shard that holds the same, and shares its file (extractor/write.ts).
//
// Whether a shard holds the same is read from the shard itself, value by value: most of its texts are the very strings of
// the last bundle. Its file is a hard link to the last one, so nobody may change the file of a bundle in place: a bundle is
// removed (write.ts clearDir unlinks) or written anew. A file that is not as it was written is not linked but written.

import { createHash } from 'node:crypto';
import { link, stat } from 'node:fs/promises';
import { join } from 'node:path';

/** The size (UTF-8 bytes) and SHA-256 of a file. */
export interface FileDigest { bytes: number; sha256: string }

interface Kept extends FileDigest {
  value: unknown;
  /** Where it was written last, and the file as it was then. */
  at?: { path: string; dev: bigint; ino: bigint; size: bigint; mtime: bigint };
}

export function digestFile(data: Buffer): FileDigest {
  return { bytes: data.length, sha256: createHash('sha256').update(data).digest('hex') };
}

/** Whether two values are written the same as JSON, the keys of an object in the same order. */
export function sameData(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => sameData(x, b[i]));
  if (Array.isArray(b)) return false;
  const x = Object.entries(a), y = Object.entries(b);
  return x.length === y.length && x.every(([k, v], i) => k === y[i][0] && sameData(v, y[i][1]));
}

export class BundleFiles {
  private readonly files = new Map<string, Kept>();

  /** The digest of `file` holding `value`: the last one's when it held the same. */
  digest(file: string, value: unknown): FileDigest {
    const { bytes, sha256 } = this.held(file, value) ?? this.keep(file, value, digestFile(Buffer.from(JSON.stringify(value), 'utf8')));
    return { bytes, sha256 };
  }

  /** What is kept of `file` when it holds `value`. */
  private held(file: string, value: unknown): Kept | undefined {
    const had = this.files.get(file);
    if (!had || !sameData(had.value, value)) return undefined;
    had.value = value;
    return had;
  }

  private keep(file: string, value: unknown, digest: FileDigest): Kept {
    const kept: Kept = { value, ...digest };
    this.files.set(file, kept);
    return kept;
  }

  /** Put `file` holding `value` at `path`, where there is none: linked to the last one, else by `write`. */
  async place(file: string, value: unknown, path: string, write: (path: string, data: Buffer) => Promise<void>): Promise<FileDigest> {
    let kept = this.held(file, value);
    if (!kept?.at || !await linked(kept.at, path)) {
      const data = Buffer.from(JSON.stringify(value), 'utf8');
      kept ??= this.keep(file, value, digestFile(data));
      await write(path, data);
    }
    const { dev, ino, size, mtimeNs: mtime } = await stat(path, { bigint: true });
    kept.at = { path, dev, ino, size, mtime };
    return { bytes: kept.bytes, sha256: kept.sha256 };
  }

  /** The bundle written last is in the directory `dir` now: its files are looked for there. */
  moved(dir: string): void {
    for (const [file, kept] of this.files) if (kept.at) kept.at = { ...kept.at, path: join(dir, file) };
  }

  /** Forget the files that are not in `files`, those of the bundle just written. */
  only(files: ReadonlySet<string>): void {
    for (const file of [...this.files.keys()]) if (!files.has(file)) this.files.delete(file);
  }

  get size(): number {
    return this.files.size;
  }

  copy(): BundleFiles {
    const out = new BundleFiles();
    for (const [file, kept] of this.files) out.files.set(file, { ...kept });
    return out;
  }
}

/** Link `path` to the file written `at`, when that is still the file it was. */
async function linked(at: NonNullable<Kept['at']>, path: string): Promise<boolean> {
  try {
    const { dev, ino, size, mtimeNs } = await stat(at.path, { bigint: true });
    if (dev !== at.dev || ino !== at.ino || size !== at.size || mtimeNs !== at.mtime) return false;
    await link(at.path, path);
    return true;
  } catch {
    return false;   // removed since, or on another file system
  }
}
