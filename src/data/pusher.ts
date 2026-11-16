// The Mac pusher's report of failed data updates and the bundle being served, from the server's
// GET /api/status (deploy/atlas_server), for the banner the shell shows after failures in a row.

export interface PusherStatus {
  failures: number;
  since: string | null;
  lastError: string | null;
  receivedAt: string | null;
}

export interface AtlasStatus {
  pusher: PusherStatus | null;
  current: { id: string; uploadedAt: string; generatedAt?: string | null } | null;
}

/** Failed runs in a row before the site says so: about half an hour at one run per 10 minutes. */
export const FAILURES_SHOWN = 3;

export interface FailingUpdates {
  failures: number;
  since: string | null;
  error: string | null;
  /** When the data shown was generated (else uploaded). */
  dataTime: string | null;
}

export function failingUpdates(status: AtlasStatus | null | undefined): FailingUpdates | null {
  const p = status?.pusher;
  if (!p || !(p.failures >= FAILURES_SHOWN)) return null;
  const cur = status?.current;
  return { failures: p.failures, since: p.since, error: p.lastError, dataTime: cur?.generatedAt ?? cur?.uploadedAt ?? null };
}

/** The status, or null when it cannot be read (no server, an expired login, a dev server). */
export async function fetchStatus(): Promise<AtlasStatus | null> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL.replace(/\/?$/, '/')}api/status`, {
      headers: { accept: 'application/json' },
      redirect: 'manual',
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as AtlasStatus;
  } catch {
    return null;
  }
}
