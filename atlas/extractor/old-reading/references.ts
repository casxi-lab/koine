// The bare references of a page (old-reading/index.ts says when they may be read so): a `#N` or `main@<sha>` the text
// writes no repository for, in the archive or in a frozen record. Moved from sources/docs.ts by koine/0.3/A02/T01 with the
// function bodies unchanged; no rule is added here but one line since, which keeps a reading (index.ts says which).

import { normRepo, scanRefs } from '../../shared/ids.ts';
import type { EntityId } from '../../shared/model.ts';
import { BUILD } from '../lib/context.ts';

/**
 * The references of a line (`masked`: its URLs masked) of the document `path` (its id), a bare number read as koine's PR
 * and a bare `main@<sha>` as a commit of `mainRepoOf(path)`. `buildCommit`: whether a SHA as written names a commit of
 * koine's first-parent history; where `mainRepoOf` is a frozen tree's, such a `main@sha` is koine's: those records were
 * written in the coordination repository, and some name its own commits.
 */
export function pageRefs(path: string, masked: readonly string[], buildCommit?: (sha: string) => boolean): EntityId[][] {
  const mainRepo = mainRepoOf(path) ?? BUILD;
  const known = FROZEN_TREE_REPOS.has(mainRepo) ? buildCommit : undefined;
  // “仓库 的 main@…” is the repository's here still (shared/ids.ts reads no 的 between them); the columns stay.
  const kept = (line: string) => line.replace(/的(?=[\s`]*(?:origin\/)?main@)/g, ' ');
  return masked.map(line => scanRefs(kept(line), { prRepo: BUILD, mainRepo }).map(r => {
    const sha = known && r.kind === 'commit' && r.inferredRepo ? /@`?([0-9a-f]{7,40})/.exec(r.raw)?.[1] : undefined;
    return sha && known!(sha) ? `${BUILD}@${sha.slice(0, 7)}` : r.id;
  }));
}

/**
 * The frozen trees' history directories (`progress/history/cas/`, `progress/history/system/`, now
 * under `archive/`) and the repository whose `main@sha` their records mean when the text writes none.
 */
const FROZEN_TREE_DIRS: Record<string, string> = { cas: 'casxi-cas', system: 'casxi-system' };
const FROZEN_TREE_REPOS: ReadonlySet<string> = new Set(Object.values(FROZEN_TREE_DIRS));

/**
 * Repository whose `main@sha` a document means when the text writes none before it (`path` is the
 * document's id, its original path): the component of a component history record, casxi-build for
 * a koine record (koine is casxi-build, normRepo), casxi-cas and casxi-system for the frozen trees'
 * records, where a commit of koine's first-parent history stays koine's (`pageRefs`).
 */
export function mainRepoOf(path: string): string | undefined {
  const m = /^progress\/history\/(krepi|kalyx|kosmo|kyto|koine|cas|system)\//.exec(path);
  return m ? FROZEN_TREE_DIRS[m[1]] ?? normRepo(m[1]) : undefined;
}
