// Component repositories (krepi, kalyx, kosmo, kyto, kamp, krino, kyklo, casxi-cas,
// casxi-system): repository info, tags and the pull requests merged on first-parent main, as
// entities and as time-axis events.
//
// Git only (no gh, no network): one `git log --first-parent` per repository (plus one `git log` of
// all commits when a merge body is empty), `git for-each-ref` for tags, and the commits the head reaches
// (`GitRepo.ancestors`). Merge subjects are `Merge pull request #N from
// <owner>/<branch>`; the PR title is the first body line, and when the body is empty (krepi merges
// are made locally without one) the subject of the oldest commit on the merged branch stands in
// (`titleFrom: 'branch-commit'`). Component repositories carry no task ids by policy, so PRs here
// have no tasks; casxi-build records link them (join.ts). Tags are local refs: a tag that exists
// only locally (casxi-cas `python-tools-v0.4`) cannot be told apart without the GitHub API.
// Survey: casxi-atlas-survey/components.md §0, §4, §5 and git.md §5.

import type { ChangeEvent, Diagnostic, EntityId, ProjectId, PullRequest, RepoInfo, Tag } from '../../shared/model.ts';
import { diag, emptyPart, sourceRef, type ExtractCtx, type Part } from '../lib/context.ts';
import type { GitCommit, GitRepo, GitTag } from '../lib/git.ts';
import { prUrl } from '../lib/repos.ts';
import { branchFirstCommits, epochOf, laDay, laTime } from '../timeline.ts';

/** Component repository keys, in display order. */
export const COMPONENT_KEYS = ['krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'casxi-cas', 'casxi-system'] as const;

/** Project of each component repository. */
export const REPO_PROJECT: Record<string, ProjectId> = {
  krepi: 'krepi', kalyx: 'kalyx', kosmo: 'kosmo', kyto: 'kyto', kamp: 'kamp', krino: 'krino', kyklo: 'kyklo',
  'casxi-cas': 'cas', 'casxi-system': 'system',
};

/** PullRequest plus where its title came from (local extension, as in timeline.ts). */
export interface ComponentPr extends PullRequest {
  titleFrom: 'body' | 'subject' | 'branch-commit' | 'branch';
}

/** Tag plus annotation details (local extension). */
export interface ComponentTag extends Tag {
  annotated: boolean;
  /** Tag object SHA of an annotated tag. */
  object?: string;
  /** Whether the tagged commit is reachable from the head that was read (origin/main). */
  onMain: boolean;
}

export interface ComponentsResult {
  part: Part;
  /** `component-pr` and `tag` events, oldest first. */
  events: ChangeEvent[];
  /** RepoInfo of the component repositories that were read. */
  repos: RepoInfo[];
}

/**
 * PullRequest entities and `component-pr` events from a component's first-parent log (pure).
 * `branchCommits` maps merge SHA → oldest commit of the merged branch (title fallback).
 */
export function componentPrs(
  info: Pick<RepoInfo, 'key' | 'url' | 'head'>, log: GitCommit[], branchCommits = new Map<string, { sha: string; subject: string }>(),
): { prs: ComponentPr[]; events: ChangeEvent[]; diagnostics: Diagnostic[] } {
  const project = REPO_PROJECT[info.key];
  const prs: ComponentPr[] = [], events: ChangeEvent[] = [], diagnostics: Diagnostic[] = [];
  const seen = new Set<number>();
  let unparsed = 0;
  for (const c of log) {
    const pr = c.pr;
    if (!pr) {
      if (c.parents.length > 1) unparsed++;
      continue;
    }
    const id: EntityId = `${info.key}#${pr.number}`;
    if (seen.has(pr.number)) {
      diagnostics.push(diag('warning', 'component-pr-duplicate', `${id} is merged by more than one first-parent commit; the first is kept`, sourceRef(info.key, c.sha, '')));
      continue;
    }
    seen.add(pr.number);
    let title = pr.title;
    let titleFrom: ComponentPr['titleFrom'] = pr.branch ? 'body' : 'subject';
    if (!title) {
      const bc = branchCommits.get(c.sha);
      if (bc) { title = bc.subject; titleFrom = 'branch-commit'; }
      else { title = pr.branch ?? c.subject; titleFrom = 'branch'; }
    }
    const t = laTime(c.ct);
    prs.push({
      id, kind: 'pr', title, repo: info.key, number: pr.number,
      ...(pr.branch ? { branch: pr.branch } : {}),
      mergedAt: t, mergeCommit: c.sha, tasks: [], records: [],
      url: info.url ? prUrl(info, pr.number) : '', titleFrom,
      ...(project ? { project } : {}),
    });
    events.push({
      id: `${info.key}@${c.sha.slice(0, 10)}:component-pr:${id}`, t, day: laDay(c.ct), commit: c.sha, pr: id,
      ...(project ? { project } : {}), kind: 'component-pr', entity: id, title: `${id}：${title}`,
    });
  }
  if (unparsed > 0) {
    diagnostics.push(diag('info', 'component-merge-without-pr', `${info.key}: ${unparsed} first-parent merge(s) without a PR number in the subject`, sourceRef(info.key, info.head, '')));
  }
  return { prs, events, diagnostics };
}

/** Tag entities and `tag` events (pure). `merged` holds the names of tags reachable from the head. */
export function componentTags(info: Pick<RepoInfo, 'key' | 'url'>, tags: GitTag[], merged: Set<string>): { tags: ComponentTag[]; events: ChangeEvent[] } {
  const project = REPO_PROJECT[info.key];
  const out: ComponentTag[] = [], events: ChangeEvent[] = [];
  for (const g of [...tags].sort((a, b) => (a.t ?? '').localeCompare(b.t ?? '') || a.name.localeCompare(b.name))) {
    const id: EntityId = `tag:${info.key}/${g.name}`;
    const t = g.t ? laTime(epochOf(g.t)) : undefined;
    out.push({
      id, kind: 'tag', title: `${info.key} ${g.name}`, repo: info.key, name: g.name, sha: g.sha,
      ...(t ? { t } : {}), url: info.url ? `${info.url}/releases/tag/${g.name}` : '',
      ...(project ? { project } : {}),
      ...(g.subject ? { summary: g.subject } : {}),
      annotated: g.annotated, ...(g.annotated ? { object: g.object } : {}), onMain: merged.has(g.name),
    });
    if (t) {
      events.push({
        id: `${id}:tag`, t, day: laDay(epochOf(g.t!)), commit: g.sha, ...(project ? { project } : {}),
        kind: 'tag', entity: id, title: `${info.key} 标签 ${g.name}`, to: g.sha.slice(0, 7),
      });
    }
  }
  return { tags: out, events };
}

async function readComponent(key: string, repo: GitRepo, info: RepoInfo): Promise<{ part: Part; events: ChangeEvent[] }> {
  const part = emptyPart();
  const log = await repo.firstParentLog(info.head, { changes: false });
  let branchCommits = new Map<string, { sha: string; subject: string }>();
  if (log.some(c => c.pr && !c.pr.title)) {
    const all = await repo.commitLines(info.head);
    branchCommits = branchFirstCommits(all, new Set(log.map(c => c.sha)));
  }
  const prs = componentPrs(info, log, branchCommits);
  // The tags are read anew each time, as one can be moved or deleted. Merged are those `git for-each-ref --merged` lists: a
  // tag whose commit the head reaches. `tags` gives none of a tree or a file, which that leaves out too.
  const tagList = await repo.tags(), reached = await repo.ancestors(info.head);
  const merged = new Set(tagList.filter(t => reached.has(t.sha)).map(t => t.name));
  const tags = componentTags(info, tagList, merged);
  for (const t of tags.tags) {
    if (!t.onMain) part.diagnostics.push(diag('info', 'component-tag-off-main', `${key} tag ${t.name} (${t.sha.slice(0, 7)}) is not reachable from ${info.ref}`, sourceRef(key, info.head, '')));
  }
  part.entities.push(...prs.prs, ...tags.tags);
  part.diagnostics.push(...prs.diagnostics);
  return { part, events: [...prs.events, ...tags.events] };
}

/** Read every component repository present in `ctx` (missing ones were reported by createContext). */
export async function extractComponents(ctx: ExtractCtx, keys: readonly string[] = COMPONENT_KEYS): Promise<ComponentsResult> {
  const part = emptyPart();
  const events: ChangeEvent[] = [];
  const repos: RepoInfo[] = [];
  const results = await Promise.all(keys.map(async key => {
    const repo = ctx.repos[key];
    const info = ctx.infos.find(i => i.key === key);
    if (!repo || !info) return undefined;
    try {
      return { key, info, ...(await readComponent(key, repo, info)) };
    } catch (e) {
      return { key, info, part: { ...emptyPart(), diagnostics: [diag('warning', 'component-read-failed', `${key}: ${(e as Error).message}`)] }, events: [] };
    }
  }));
  for (const r of results) {
    if (!r) continue;
    repos.push(r.info);
    part.entities.push(...r.part.entities);
    part.diagnostics.push(...r.part.diagnostics);
    events.push(...r.events);
  }
  events.sort((a, b) => epochOf(a.t) - epochOf(b.t) || a.id.localeCompare(b.id));
  return { part, events, repos };
}
