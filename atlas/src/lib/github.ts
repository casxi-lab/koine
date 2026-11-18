// GitHub URLs pinned to the commit a fact was read at.

import type { RepoInfo, SourceRef } from '@shared/model';

/** Repository key → owner/name used when the bundle lacks RepoInfo for a key. */
const FALLBACK_OWNERS: Record<string, string> = {
  'casxi-atlas': 'erthoaers',
  'casxi-build': 'erthoaers',
  'casxi-cas': 'erthoaers',
  'casxi-system': 'erthoaers',
  ktema: 'erthoaers',
};

export function repoBaseUrl(repoKey: string, repos?: Map<string, RepoInfo>): string {
  const info = repos?.get(repoKey);
  if (info) return info.url.replace(/\/$/, '');
  return `https://github.com/${FALLBACK_OWNERS[repoKey] ?? 'casxi-lab'}/${repoKey}`;
}

const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/');

/**
 * Blob URL with a line anchor. GitHub renders Markdown files, where `#L` anchors do nothing, so
 * Markdown sources with lines use `?plain=1`; a section without lines uses its heading anchor.
 */
export function sourceUrl(src: SourceRef, repos?: Map<string, RepoInfo>): string {
  const base = repoBaseUrl(src.repo, repos);
  const ref = src.sha || repos?.get(src.repo)?.head || 'main';
  let url = `${base}/blob/${ref}/${encodePath(src.path)}`;
  const isMd = /\.md$/i.test(src.path);
  if (src.line) {
    if (isMd) url += '?plain=1';
    url += `#L${src.line}`;
    if (src.endLine && src.endLine !== src.line) url += `-L${src.endLine}`;
  } else if (src.anchor) {
    url += `#${encodeURIComponent(src.anchor)}`;
  }
  return url;
}

/** Blob (file) or tree (directory) URL of a repository path at a commit. */
export function pathUrl(repoKey: string, sha: string | undefined, path: string, repos?: Map<string, RepoInfo>, dir = false) {
  const base = repoBaseUrl(repoKey, repos);
  const ref = sha || repos?.get(repoKey)?.head || 'main';
  return `${base}/${dir ? 'tree' : 'blob'}/${ref}/${encodePath(path.replace(/\/$/, ''))}`;
}

export function commitUrl(repoKey: string, sha: string, repos?: Map<string, RepoInfo>) {
  return `${repoBaseUrl(repoKey, repos)}/commit/${sha}`;
}

export function prUrl(repoKey: string, n: number, repos?: Map<string, RepoInfo>) {
  return `${repoBaseUrl(repoKey, repos)}/pull/${n}`;
}
