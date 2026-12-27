// One file of the bundle from the server, for the page (./bundle.ts, ./update.ts) and for the search's worker (./search.ts).
//
// The server gives the SHA-256 of a file as its ETag, and gives a content by it (`?v=`; deploy/README.md, Server). What came is
// held against the name: a browser may have kept what the volume had before the file was mended there, so another content is
// asked for once more, past the browser's cache. An older server does not look at `?v=` and answers with what it has now: by the
// ETag that is another content, and here as none.

/** A file as it was read: its value and its SHA-256, undefined where that is not known. */
export interface Content { value: unknown; sha256: string | undefined }

/** `missing`: there is no such file, or not this content of it. `expired`: the login in front of the site has. */
export type Read = ({ kind: 'content' } & Content) | { kind: 'expired' | 'missing' | 'failed'; why: string };

/** What is used of the browser's fetch. */
export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

const NAMED = /^(?:W\/)?"([0-9a-f]{64})"$/;

async function sha256(bytes: ArrayBuffer): Promise<string> {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('');
}

/** The JSON file at `url`: the content with the SHA-256 `want`, else whatever the server has now. It never rejects. */
export async function readFile(fetch: Fetch, url: string, want?: string, signal?: AbortSignal, again = false): Promise<Read> {
  let bytes: ArrayBuffer, given: string | undefined;
  try {
    // 'manual' keeps a login redirect visible (an opaque redirect) instead of following it to the login page, which would
    // come back as HTML or a cross-origin network error.
    const res = await fetch(want === undefined ? url : `${url}?v=${want}`, {
      headers: { accept: 'application/json' }, redirect: 'manual', signal, ...(again ? { cache: 'reload' } : {}),
    });
    if (res.type === 'opaqueredirect') return { kind: 'expired', why: 'redirected to the login' };
    if (res.status === 401 || res.status === 403) return { kind: 'expired', why: `HTTP ${res.status}` };
    if (!res.ok) return { kind: res.status === 404 ? 'missing' : 'failed', why: `HTTP ${res.status}` };
    // Without `crypto.subtle` (a page over plain http) nothing can be held against a name.
    given = globalThis.crypto?.subtle && NAMED.exec(res.headers.get('etag') ?? '')?.[1];
    if (want !== undefined && given !== want) {
      void res.body?.cancel();
      return { kind: 'missing', why: 'the server has another content now' };
    }
    bytes = await res.arrayBuffer();
  } catch (e) {
    return { kind: 'failed', why: e instanceof Error ? e.message : String(e) };
  }
  const sum = given === undefined ? undefined : sha256(bytes); // beside the parsing, on another thread
  const text = new TextDecoder().decode(bytes);
  if (/^\s*</.test(text)) return { kind: 'missing', why: 'not JSON (HTML fallback)' };
  let value: unknown, broken: string | undefined;
  try {
    value = JSON.parse(text);
  } catch (e) {
    broken = `invalid JSON (${e instanceof Error ? e.message : String(e)})`;
  }
  const right = (await sum) === given;
  if (!right && !again) return readFile(fetch, url, want, signal, true);
  if (broken === undefined && !right && want !== undefined) broken = 'not the content of this name';
  return broken === undefined ? { kind: 'content', value, sha256: right ? given : undefined } : { kind: 'failed', why: broken };
}
