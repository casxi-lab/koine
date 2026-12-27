// The patch of a file of the bundle (deploy/README.md, The patch of a file), applied to the file as the page has it parsed: by
// the numbers of the elements, where the server goes by their bytes. The new value is made of new objects and of those of the
// old one that are the same in it, so what the pages keep by an object stays where that did, and the old value is as it was: a
// page may still be drawing it. Whatever does not fit is an error, and the caller takes the whole file (./update.ts).

/** A file as it was read: its value and its SHA-256, undefined where that is not known. */
export interface Content { value: unknown; sha256: string | undefined }

/** Copied from the old file, or new: [which, first, count, start, end]. The bytes are the server's, but for those of the new. */
type Segment = ['=' | '+', number, number, number, number];
interface Level { is: '[' | '{'; count: number; parts: (Segment | Member)[] }
/** A member of the file that is compared element by element; `from`: which one of the old file it copies from. */
interface Member extends Level { key: string; from: number | null }
interface Head { v: number; file: string; old: [number, string]; new: [number, string]; swap: [string, string][]; body: Level }

const COMMIT = /^[0-9a-f]{40}$/;
/** Elements between two pauses. */
const PAUSE = 200;

function need(right: boolean, what: string): asserts right {
  if (!right) throw new Error(`the patch ${what}`);
}

/** The elements of an array or an object, as the numbers of a patch count them. */
const elements = (v: unknown): unknown[] => (Array.isArray(v) ? v : Object.entries(v as object));

/** What puts the second commit of each pair in the place of the first, keys too: a new value, but the same one where it has none. */
function swapper(pairs: readonly [string, string][]): (v: unknown) => unknown {
  need(pairs.every(pair => pair.length === 2 && pair.every(c => COMMIT.test(c))), 'swaps something else than commits');
  if (pairs.length === 0) return v => v;
  const to = new Map(pairs), found = new RegExp([...to.keys()].join('|'), 'g');
  const text = (s: string) => (s.length < 40 ? s : s.replace(found, c => to.get(c)!));
  const swap = (v: unknown): unknown => {
    if (typeof v === 'string') return text(v);
    if (Array.isArray(v)) {
      let out = v;
      for (let i = 0; i < v.length; i++) {
        const now = swap(v[i]);
        if (now === v[i]) continue;
        if (out === v) out = v.slice();
        out[i] = now;
      }
      return out;
    }
    if (typeof v !== 'object' || v === null) return v;
    const old = v as Record<string, unknown>;
    let out = old, renamed = false;
    for (const key in old) {
      const now = swap(old[key]);
      renamed ||= text(key) !== key;
      if (now === old[key]) continue;
      if (out === old) out = { ...old };
      out[key] = now;
    }
    // From the entries, so that every key keeps its place, and `__proto__` is one as any other.
    return renamed ? Object.fromEntries(Object.entries(out).map(([key, value]) => [text(key), value])) : out;
  };
  return swap;
}

/**
 * The new content of `file`, whose old one is `held`, by the bytes of a patch. It stops now and then, so that whoever runs it
 * can let the page do something else (`unhurried` of ./update.ts). Throws when the patch is not one of `held`.
 */
export function* applyPatch(bytes: Uint8Array, file: string, held: Content): Generator<undefined, Content> {
  const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const line = bytes.indexOf(10);
  need(line > 0, 'has no head');
  const head = JSON.parse(utf8.decode(bytes.subarray(0, line))) as Head, text = bytes.subarray(line + 1);
  need(head.v === 1 && head.file === file && head.old[1] === held.sha256, `is not one of this ${file}`);
  const swap = swapper(head.swap);
  let brought = 0, at = 0; // the new elements taken so far, and the bytes of them

  function* level(of: Level, old: unknown): Generator<undefined, unknown> {
    const list = of.is === '[', had = old === undefined ? [] : elements(old), out: unknown[] = [];
    need(old === undefined || Array.isArray(old) === list, 'takes an object for an array');
    for (const part of of.parts) {
      if (!Array.isArray(part)) {
        const whence = part.from === null ? undefined : (had[part.from] as [string, unknown] | undefined);
        need(part.from === null || (whence !== undefined && swap(whence[0]) === part.key), `has another member at ${part.from} than ${part.key}`);
        out.push([part.key, yield* level(part, whence?.[1])]);
        continue;
      }
      const [which, first, count, start, end] = part;
      need([first, count, start, end].every(n => Number.isSafeInteger(n) && n >= 0), 'has a number that is none');
      if (which === '=') {
        need(first + count <= had.length, 'copies what the old file does not have');
        for (let i = first; i < first + count; i++) {
          out.push(swap(had[i]));
          if (out.length % PAUSE === 0) yield;
        }
        continue;
      }
      need(first === brought && start === at && end <= text.length, 'does not bring its new elements in order');
      const came = elements(JSON.parse(of.is + utf8.decode(text.subarray(start, end)) + (list ? ']' : '}')));
      need(came.length === count, 'brings another number of elements than it says');
      for (const element of came) out.push(element);
      [brought, at] = [brought + count, end];
      yield;
    }
    const made = list ? out : Object.fromEntries(out as [string, unknown][]);
    need(out.length === of.count && (list || Object.keys(made).length === of.count), 'makes another number of elements than it says');
    return made;
  }

  const value = yield* level(head.body, held.value);
  need(at === text.length, 'has more text than it takes');
  return { value, sha256: head.new[1] };
}
