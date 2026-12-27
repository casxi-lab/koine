// The Mac pusher's report of failed data updates and the bundle being served, for the banner the shell
// shows after failures in a row and the refresh button's mark. It comes from the server's GET /api/status
// (deploy/atlas_server), and the same value as the topic `status` of the live channel (./live.ts). An open page goes over to
// the bundle it names (./update.ts).

export interface PusherStatus {
  failures: number;
  since: string | null;
  lastError: string | null;
  receivedAt: string | null;
}

export interface AtlasStatus {
  pusher: PusherStatus | null;
  /** `manifest`: the SHA-256 of its manifest, which an older server does not say. */
  current: { id: string; manifest?: string; uploadedAt: string; generatedAt?: string | null } | null;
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

export type StatusRead = { kind: 'ok'; status: AtlasStatus } | { kind: 'expired' } | { kind: 'error' };

const listeners = new Set<(status: AtlasStatus) => void>();
let last: AtlasStatus | undefined;

/**
 * Every status received, wherever it came from (the banner's polling, the refresh button, the live
 * channel), and at once the last one received before: a listener that registers late, as the refresh
 * button does again once the bundle is loaded, would else not know of it until the next one.
 */
export function onStatus(cb: (status: AtlasStatus) => void): () => void {
  listeners.add(cb);
  if (last) cb(last);
  return () => void listeners.delete(cb);
}

/** A status has come: keep it and tell every listener. */
export function receiveStatus(status: AtlasStatus): void {
  last = status;
  listeners.forEach(l => l(status));
}

/** GET /api/status: the status, an expired login (the outpost's redirect or 401), or an error. */
export async function readStatus(): Promise<StatusRead> {
  let res: Response;
  try {
    res = await fetch(`${import.meta.env.BASE_URL.replace(/\/?$/, '/')}api/status`, {
      headers: { accept: 'application/json' },
      redirect: 'manual',
      cache: 'no-store',
    });
  } catch {
    return { kind: 'error' };
  }
  if (res.type === 'opaqueredirect' || res.status === 401) return { kind: 'expired' };
  if (!res.ok) return { kind: 'error' };
  try {
    const status = (await res.json()) as AtlasStatus;
    receiveStatus(status);
    return { kind: 'ok', status };
  } catch {
    return { kind: 'error' };
  }
}

/** The status, or null when it cannot be read (no server, an expired login, a dev server). */
export async function fetchStatus(): Promise<AtlasStatus | null> {
  const read = await readStatus();
  return read.kind === 'ok' ? read.status : null;
}

/** The server holds data newer than the loaded bundle (or the page has none loaded). */
export function newerData(loaded: string | undefined, status: AtlasStatus | null | undefined): boolean {
  const served = status?.current?.generatedAt;
  return !!served && served !== loaded;
}

export type RefreshAction =
  | { kind: 'reload' }
  | { kind: 'latest'; generatedAt: string }
  | { kind: 'login' }
  | { kind: 'error' };

/**
 * What the refresh button does, given the loaded bundle's generation time: reload when the server
 * has newer data (the status read just proved the login is valid, so the reload cannot meet the
 * outpost's redirect), go to the login page when it has expired, else say the data is current.
 * `again`: the page itself has to load again, whatever its data (the server has another version of it,
 * or the live channel stopped at a login that had expired and is valid now).
 */
export function refreshAction(loaded: string | undefined, read: StatusRead, again = false): RefreshAction {
  if (read.kind !== 'ok') return { kind: read.kind === 'expired' ? 'login' : 'error' };
  if (again || newerData(loaded, read.status)) return { kind: 'reload' };
  return loaded ? { kind: 'latest', generatedAt: loaded } : { kind: 'error' };
}
