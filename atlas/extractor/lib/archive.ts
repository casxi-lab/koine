// The archive directory of casxi-build (koine's docs/governance/documents.md): frozen material is
// moved from its path `<p>` to `archive/<p>` (`progress/history/system/x.md` →
// `archive/progress/history/system/x.md`), so archived files keep their relative positions and the
// links between them.
//
// An archived file keeps the identity of its original path. The parsers classify it by the
// original path and its entity id is the original path, so entity ids, links and front-matter path
// values that name the original path, and the history before the move are the same before and
// after the move. Its `path`, its source references and the links it contains are read where the
// file is. In casxi-build's history a move between `<p>` and `archive/<p>` is not a new file, and it
// changes the file only when the content changed too.
//
// Limits:
// - A move is recognised from git's rename detection in the first-parent diff. A file whose
//   content changed so much in the same merge that git reports a deletion and an addition (rename
//   similarity below 50%) reads as removed and added again by that merge.
// - When a file is at both `<p>` and `archive/<p>`, the file at `<p>` is read and the archived copy
//   is reported (sources/docs.ts); the timeline and a record's git times follow both while both
//   exist.

import type { GitChange } from './git.ts';

export const ARCHIVE_DIR = 'archive/';

/** The original path of an archived file (`archive/<p>` → `<p>`); any other path unchanged. */
export function originalPath(path: string): string {
  return path.startsWith(ARCHIVE_DIR) ? path.slice(ARCHIVE_DIR.length) : path;
}

/** Whether a change is a move between a path and its archived path (either way). */
export function isArchiveMove(ch: Pick<GitChange, 'status' | 'path' | 'oldPath'>): boolean {
  return ch.status === 'R' && ch.oldPath !== undefined && originalPath(ch.oldPath) === originalPath(ch.path);
}

/** Whether a change is an archive move that left the content as it was. */
export function isPureArchiveMove(ch: Pick<GitChange, 'status' | 'path' | 'oldPath' | 'blob' | 'oldBlob'>): boolean {
  return isArchiveMove(ch) && ch.blob === ch.oldBlob;
}

/**
 * `paths` in the order of their original paths, one per original path: an archived copy of a file
 * that is also at its original path is left out.
 */
export function byOriginalPath(paths: Iterable<string>): string[] {
  const all = new Set(paths);
  return [...all]
    .filter(p => originalPath(p) === p || !all.has(originalPath(p)))
    .map(p => [originalPath(p), p] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([, p]) => p);
}
