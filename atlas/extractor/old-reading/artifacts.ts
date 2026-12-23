// Artifacts a record without front matter names without saying its work made them, confirmed by git
// (old-reading/index.ts says when it may run). Moved from artifacts.ts by koine/0.3/A02/T01 with the function body
// unchanged; no rule is added here.

import { type ArtifactGit, bySuffix, covers, mergesByRepo, roleOf } from '../artifacts.ts';
import type { EntityId, HistoryRecord } from '../../shared/model.ts';
import type { ArtifactCandidate } from '../lib/records.ts';

/**
 * Candidates a record's own merges changed become its artifacts, pinned to the latest merge that
 * changed them ("三仓共用同一份 `xtask/src/workflows.rs`": in every repository the record merged into).
 * Returns the number of artifacts added.
 */
export async function confirmCandidates(
  records: readonly HistoryRecord[], candidates: ReadonlyMap<EntityId, readonly ArtifactCandidate[]>, git: ArtifactGit,
): Promise<number> {
  let added = 0;
  await Promise.all(records.map(async r => {
    const list = candidates.get(r.id);
    if (!list?.length) return;
    const merges = mergesByRepo(r.merges);
    for (const c of list) {
      for (const repo of c.everyRepo ? [...merges.keys()] : c.repos) {
        const shas = merges.get(repo) ?? [];
        for (const sha of [...shas].reverse()) {
          const changed = await git.changed(repo, sha);
          if (!changed) continue;
          const path = covers(changed, c.path) ? c.path : bySuffix(changed, c.path);
          if (!path) continue;
          if (!r.artifacts.some(a => a.repo === repo && a.path === path)) {
            r.artifacts.push({ repo, path, sha, ...roleOf(path), record: r.id });
            added++;
          }
          break;
        }
      }
    }
  }));
  return added;
}
