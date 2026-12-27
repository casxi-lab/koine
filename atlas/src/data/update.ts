// The bundle of a page that is open, kept at what the server has (koine/0.4/A00/T03; the server's side: deploy/README.md,
// Server). The status in the live channel names the server's bundle by the SHA-256 of its manifest. When that is another than
// the page's, the page takes the manifest, and of the files it holds those that are others in it: by the patches from what it
// holds on, else whole. Only when all of them are there does the page go over to them, at once.
//
// - What a page loads first it takes as the server has it, without a name, so that a page that is opened asks for nothing more
//   than its files. Once it has gone over to a bundle, it asks for whatever it loads later by the names of that one.
// - One bundle is taken at a time. When another comes meanwhile, the page goes over to the one it has begun with, which is whole,
//   and then looks again.
// - Where anything fails, or has no answer within LIMIT, all stays as it was, and the refresh button says that there is newer
//   data (src/shell/RefreshButton.tsx). It is tried again after AGAIN, and then when the next status comes or the page is in
//   front again. A file that could not be had is loaded again once the page has gone over.
// - A page whose own code is older than the server's does not go over: the new data may need the new code. Nor does one before a
//   server that does not name its bundle, an older one. The refresh button loads those anew. The channel says both in one answer,
//   the server's version and its status; GET /api/status says the status alone, so it is not followed here.
// - A page in the background waits until it is in front again.
//
// Nothing here touches the window: the network, the clock and what the page holds are given (./bundle.ts, ./live-site.ts).

import { applyPatch, type Content } from './patch';
import type { AtlasStatus } from './pusher';
import { readFile, type Fetch, type Read } from './read';

/** The most patches of a file one after another; from further back it is taken whole. */
export const STEPS = 32;
/** Seconds until the next try after one, two failures in a row; then the page waits for the next status. */
export const AGAIN = [5, 30] as const;
/** Seconds a reader waits for a file that the server no longer has, until the page is on its way to the bundle there is. */
const SOON = 15;
/**
 * Seconds until a file on the way to another bundle is given up, or no later bundle would be taken while one request has no
 * answer. A slow network gets all of core.json in it, some 6 MB compressed, at 0.4 Mbit/s.
 */
const LIMIT = 120;
/** Milliseconds of work at a time, between which the page can answer to its reader. */
const SLICE = 10;

/** The files of a bundle by name, each with its SHA-256. */
export type Files = ReadonlyMap<string, string>;

export interface UpdateOptions {
  fetch: Fetch;
  /** Where the files are, ending in "/". */
  base: string;
  /** The files the page holds now. */
  held(): ReadonlyMap<string, Content>;
  /** When the data the page shows was made; undefined before it has any. */
  made(): string | undefined;
  /**
   * Put these contents in the place of those held, all in one step; the call that is returned tells those who draw them. Throws
   * when they are no data the page can show, and nothing is changed then. A file that could not be had is loaded again for
   * those who still want it.
   */
  show(contents: ReadonlyMap<string, Content>, files: Files): () => void;
  /** The error for a reader who waits for a file that cannot be had. `named`: the content of the bundle shown was asked for. */
  lost(file: string, read: Exclude<Read, { kind: 'content' }>, named: boolean): Error;
  wait(ms: number, signal: AbortSignal): Promise<void>;
  now(): number;
}

/** What is needed to follow the server, beside loading files. */
export interface Followed {
  /** The page's own code is older than the server's. */
  stale(): boolean;
  /** Whether the page is in front, and a call for each change. */
  visible: { get(): boolean; subscribe(cb: () => void): () => void };
}

export interface Update {
  /**
   * Load a file the page does not hold yet. `keep` is called with its content while that is of the bundle shown: from then on
   * the page holds it. Rejects with `lost`.
   */
  take(file: string, keep: (content: Content) => void): Promise<void>;
  /** The files of the bundle the page has gone over to; undefined while it shows the one it was opened with. */
  files(): Files | undefined;
  /** Begin to go over to what `follow` is told of. */
  start(by: Followed): void;
  /** The server's bundle now. */
  follow(served: AtlasStatus['current'] | undefined): void;
}

/** The files a manifest lists. */
function filesOf(manifest: unknown): Files | undefined {
  const { files } = (manifest ?? {}) as { files?: { file: string; sha256: string }[] };
  return Array.isArray(files) ? new Map(files.map(f => [f.file, f.sha256])) : undefined;
}

export function createUpdate(o: UpdateOptions): Update {
  const never = new AbortController().signal;
  let by: Followed | undefined;
  let served: AtlasStatus['current'] | undefined;
  /** The bundle the page has gone over to: the SHA-256 of its manifest, and its files. */
  let shown: { manifest: string; files: Files } | undefined;
  let busy = false;
  /** The try to go over that is being made; it never rejects. */
  let going: Promise<void> | undefined;
  const waiting: (() => void)[] = []; // who waits until the page has gone over

  const newer = (): boolean => {
    const made = o.made();
    if (!by || !served?.manifest || made === undefined || by.stale() || !by.visible.get()) return false;
    return shown ? shown.manifest !== served.manifest : !!served.generatedAt && served.generatedAt !== made;
  };

  /** Run a work that stops now and then, SLICE at a time. */
  async function unhurried<T>(work: Generator<undefined, T>): Promise<T> {
    for (let began = o.now(); ;) {
      const step = work.next();
      if (step.done) return step.value;
      if (o.now() - began < SLICE) continue;
      await o.wait(0, never);
      began = o.now();
    }
  }

  /** What `ask` gives, or undefined after LIMIT; its request is then ended. */
  async function inTime<T>(ask: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
    const request = new AbortController(), clock = new AbortController();
    try {
      return await Promise.race([ask(request.signal), o.wait(LIMIT * 1000, clock.signal).then(() => undefined)]);
    } finally {
      request.abort();
      clock.abort();
    }
  }
  /** The content `want` of a file, or undefined. */
  async function named(file: string, want: string): Promise<Content | undefined> {
    const read = await inTime(signal => readFile(o.fetch, o.base + file, want, signal));
    return read?.kind === 'content' ? read : undefined;
  }

  /** The patch of a file from the content `from` on, or undefined. */
  async function patch(file: string, from: string, signal: AbortSignal): Promise<Uint8Array | undefined> {
    try {
      const res = await o.fetch(`${o.base}${file}?from=${from}`, { redirect: 'manual', cache: 'no-store', signal });
      // An older server gives the whole file here, which is JSON.
      if (res.ok && res.headers.get('content-type') === 'application/octet-stream') return new Uint8Array(await res.arrayBuffer());
      void res.body?.cancel();
    } catch {
      // None.
    }
    return undefined;
  }

  /** The content `want` of a file of which the page has `had`; undefined when it cannot be had. */
  async function bring(file: string, had: Content, want: string): Promise<Content | undefined> {
    let at = had;
    for (let n = 0; n < STEPS && at.sha256 !== undefined; n++) {
      const from = at.sha256, bytes = await inTime(signal => patch(file, from, signal));
      if (!bytes) break;
      try {
        at = await unhurried(applyPatch(bytes, file, at));
      } catch {
        break;
      }
      if (at.sha256 === want) return at;
    }
    return named(file, want);
  }

  /** Go over to the bundle `manifest`, where that can be done. */
  async function goOver(manifest: string): Promise<void> {
    const files = filesOf((await named('manifest.json', manifest))?.value);
    if (!files) return;
    const ready = new Map<string, Content>();
    const behind = () => [...o.held()].flatMap(([file, held]) => {
      const at = ready.get(file) ?? held, want = files.get(file);
      return want === undefined || want === at.sha256 ? [] : [{ file, at, want }];
    });
    // Until there is none: the page may load a file meanwhile.
    for (let left = behind(); left.length > 0; left = behind()) {
      for (const { file, at, want } of left) {
        const got = await bring(file, at, want);
        if (!got) return;
        ready.set(file, got);
      }
    }
    if (by!.stale()) return;
    // From here on nothing is waited for.
    const tell = o.show(ready, files);
    shown = { manifest, files };
    for (const done of waiting.splice(0)) done();
    tell();
  }

  /** Go over to the server's bundle, if it is another, and to the one that came meanwhile. */
  async function look(): Promise<void> {
    if (busy) return;
    busy = true;
    try {
      for (let failures = 0; newer();) {
        const manifest = served!.manifest!;
        // Whatever is thrown on the way, by who draws the new data too: what counts is where the page is then.
        await (going = goOver(manifest).catch((e: unknown) => console.error(e)));
        going = undefined;
        if (shown?.manifest === manifest) {
          failures = 0;
          continue;
        }
        if (failures === AGAIN.length) break;
        await o.wait(AGAIN[failures++] * 1000, never);
      }
    } finally {
      busy = false;
    }
  }

  return {
    async take(file, keep) {
      for (;;) {
        const at = shown, want = at?.files.get(file);
        if (at && want === undefined) throw o.lost(file, { kind: 'missing', why: 'not in the bundle shown' }, true);
        const read = await readFile(o.fetch, o.base + file, want);
        if (read.kind === 'content') {
          // The page may have gone over to another bundle meanwhile.
          let content: Content | undefined = read;
          for (let now = shown?.files.get(file); content && shown && now !== content.sha256; now = shown.files.get(file)) {
            content = now === undefined ? undefined : await bring(file, content, now);
          }
          if (content) {
            keep(content);
            return void look(); // the first file may come after the first status
          }
          throw o.lost(file, { kind: 'missing', why: 'not the content of the bundle shown' }, true);
        }
        if (read.kind === 'missing' && at && !by!.stale()) {
          // The server no longer has the bundle shown: the page goes over to the one there is first.
          void look();
          await Promise.race([new Promise<void>(done => waiting.push(done)), o.wait(SOON * 1000, never)]);
          if (shown === at) await going;
          if (shown !== at) continue;
        }
        throw o.lost(file, read, at !== undefined);
      }
    },
    files: () => shown?.files,
    start(with_) {
      by = with_;
      by.visible.subscribe(() => void look());
    },
    follow(now) {
      served = now;
      void look();
    },
  };
}
