// In-site URLs of entities: "/e/" + the entity id with each "/"-separated segment percent-encoded,
// so "/" stays readable while "#", "@", ":", spaces and non-ASCII characters are safe in a path.
//   krepi/0.1/F00/T02#D3        → /e/krepi/0.1/F00/T02%23D3
//   scope:krepi:CM5 板级支持     → /e/scope%3Akrepi%3ACM5%20%E6%9D%BF…
//   progress/history/krepi/x.md → /e/progress/history/krepi/x.md
// The router decodes each segment before matching, so the `/e/*` splat is the id again.

import type { EntityId } from '@shared/model';

export interface HrefOptions {
  /** Heading anchor inside the entity's document. */
  anchor?: string;
  /** Source lines to highlight on a document page. */
  lines?: { start: number; end?: number };
}

export function encodeEntityPath(id: EntityId): string {
  return id.split('/').map(encodeURIComponent).join('/');
}

export function entityHref(id: EntityId, opts: HrefOptions = {}): string {
  let href = `/e/${encodeEntityPath(id)}`;
  if (opts.lines) {
    const { start, end } = opts.lines;
    href += `?lines=${start}${end && end !== start ? `-${end}` : ''}`;
  }
  if (opts.anchor) href += `#${encodeURIComponent(opts.anchor)}`;
  return href;
}

/** 用量统计 with the figures of one task open, or of one project alone (src/board/usage-page.ts has the rest of its address). */
export const usageHref = (of: { task: EntityId } | { project: string }): string => `/usage?${new URLSearchParams(of)}`;

/**
 * Entity id from the `/e/*` splat. React Router already decodes path segments; decoding again is
 * guarded so ids that came through undecoded (hand-typed URLs, other routers) also work.
 */
export function entityIdFromSplat(splat: string | undefined): EntityId {
  if (!splat) return '';
  return splat
    .split('/')
    .map(seg => {
      if (!/%[0-9A-Fa-f]{2}/.test(seg)) return seg;
      try {
        return decodeURIComponent(seg);
      } catch {
        return seg;
      }
    })
    .join('/');
}

/** Parse "?lines=12-20" (or "12") into a highlight range. */
export function parseLines(v: string | null): { start: number; end: number } | undefined {
  if (!v) return undefined;
  const m = /^(\d+)(?:-(\d+))?$/.exec(v);
  if (!m) return undefined;
  const start = Number(m[1]);
  const end = m[2] ? Number(m[2]) : start;
  return start > 0 && end >= start ? { start, end } : undefined;
}
