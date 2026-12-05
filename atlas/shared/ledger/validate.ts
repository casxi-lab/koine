// The form of an event (D1 of koine/0.3/A05/T00): the envelope, the kind, the subject's shape and
// the payload, read from the ledger spec. The Python server applies the same checks in the same
// order (atlas/deploy/atlas_server/ledger.py, `validate_event`); tests/fixtures/ledger/validate.json
// holds cases both sides must answer alike. No rule judgment here: whether an event may happen is
// the guards' (ADR-0076 decision 4).
//
// Order: not an object 400; nested deeper than the limit 400; outside JCS 400; larger than the event
// limit 413; a note longer than its limit 413; then keys, envelope, kind, subject and payload, each 400.

import { JcsError, jcs, utf8Length } from './jcs.ts';
import { type LedgerType } from './kinds.ts';
import type { LedgerSpec } from './spec.ts';

export interface Refusal {
  status: 400 | 413;
  error: string;
}

const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);

function validDate(s: string): boolean {
  const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return y >= 1 && mo >= 1 && mo <= 12 && d >= 1 && d <= days[mo - 1];
}

function validDateTime(s: string): boolean {
  const m = /^([0-9]{4}-[0-9]{2}-[0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})Z$/.exec(s);
  return !!m && validDate(m[1]) && Number(m[2]) < 24 && Number(m[3]) < 60 && Number(m[4]) < 60;
}

/** Whether objects and lists nest deeper than `limit` in `value` (a container is 1 deeper than its holder). */
export function deeperThan(value: unknown, limit: number): boolean {
  const stack: [unknown, number][] = [[value, 1]];
  while (stack.length > 0) {
    const [v, d] = stack.pop()!;
    if (v === null || typeof v !== 'object') continue;
    if (d > limit) return true;
    for (const c of Array.isArray(v) ? v : Object.values(v)) stack.push([c, d + 1]);
  }
  return false;
}

/** The kind of a type in the spec, `finding.<name>` under `finding.*`. */
export function specKind(spec: LedgerSpec, type: unknown) {
  if (typeof type !== 'string') return undefined;
  if (Object.hasOwn(spec.kinds, type) && type !== 'finding.*') return spec.kinds[type];
  return new RegExp(spec.findingKind).test(type) ? spec.kinds['finding.*'] : undefined;
}

/** Why `value` is not of `type` (undefined when it is). */
export function typeError(spec: LedgerSpec, type: LedgerType, value: unknown, path: string): string | undefined {
  switch (type.t) {
    case 'str':
      if (typeof value !== 'string' || value === '') return `${path} is not a non-empty string`;
      if (type.max !== undefined && [...value].length > type.max) return `${path} is longer than ${type.max} characters`;
      return undefined;
    case 'int':
      return typeof value === 'number' && Number.isSafeInteger(value) && value >= type.min ? undefined : `${path} is not an integer ≥ ${type.min}`;
    case 'enum':
      return typeof value === 'string' && type.of.includes(value) ? undefined : `${path} is not one of ${type.of.join(', ')}`;
    case 'shape':
      return typeof value === 'string' && new RegExp(spec.shapes[type.shape]).test(value) ? undefined : `${path} is not a ${type.shape}`;
    case 'date':
      return typeof value === 'string' && validDate(value) ? undefined : `${path} is not a date YYYY-MM-DD`;
    case 'datetime':
      return typeof value === 'string' && validDateTime(value) ? undefined : `${path} is not a UTC time YYYY-MM-DDTHH:MM:SSZ`;
    case 'list': {
      if (!Array.isArray(value)) return `${path} is not a list`;
      if (value.length < (type.min ?? 0)) return `${path} has fewer than ${type.min} items`;
      for (let i = 0; i < value.length; i++) {
        const e = typeError(spec, type.of, value[i], `${path}[${i}]`);
        if (e) return e;
      }
      return undefined;
    }
    case 'obj': {
      if (!isObj(value)) return `${path} is not an object`;
      if (!type.open) for (const k of Object.keys(value).sort()) if (!Object.hasOwn(type.fields, k)) return `${path} has an unknown key ${k}`;
      for (const [k, [ft, req]] of Object.entries(type.fields)) {
        if (!Object.hasOwn(value, k)) {
          if (req) return `${path} lacks ${k}`;
          continue;
        }
        const e = typeError(spec, ft, value[k], `${path}.${k}`);
        if (e) return e;
      }
      return undefined;
    }
    case 'map': {
      if (!isObj(value)) return `${path} is not an object`;
      for (const [k, v] of Object.entries(value)) {
        if (!new RegExp(spec.shapes[type.key]).test(k)) return `${path} has a key that is not a ${type.key}`;
        const e = typeError(spec, type.of, v, `${path}.${k}`);
        if (e) return e;
      }
      return undefined;
    }
    case 'anyobj':
      return isObj(value) ? undefined : `${path} is not an object`;
    case 'oneof': {
      let first: string | undefined;
      for (const alt of type.of) {
        const e = typeError(spec, alt, value, path);
        if (!e) return undefined;
        first ??= e;
      }
      return first;
    }
  }
}

/**
 * Why an event is refused for its form (undefined when it is not). `chain`: the event carries seq,
 * prev and hash (an import from the export, D2); a writer's events must not.
 */
export function validateEvent(spec: LedgerSpec, ev: unknown, chain = false): Refusal | undefined {
  if (!isObj(ev)) return { status: 400, error: 'an event is a JSON object' };
  if (deeperThan(ev, spec.limits.depth)) return { status: 400, error: `objects and lists nest deeper than ${spec.limits.depth}` };
  const body: Record<string, unknown> = { ...ev };
  for (const k of spec.chainKeys) delete body[k];
  let text: string;
  try {
    text = jcs(body);
  } catch (e) {
    if (e instanceof JcsError) return { status: 400, error: `not representable in JCS: ${e.message}` };
    throw e;
  }
  if (utf8Length(text) > spec.limits.eventBytes) return { status: 413, error: `the event is larger than ${spec.limits.eventBytes} bytes` };
  if (typeof ev.note === 'string' && [...ev.note].length > spec.limits.noteChars) {
    return { status: 413, error: `note is longer than ${spec.limits.noteChars} characters` };
  }
  for (const k of Object.keys(ev).sort()) {
    if (spec.chainKeys.includes(k)) {
      if (!chain) return { status: 400, error: `${k} is the server's` };
    } else if (!Object.hasOwn(spec.envelope, k)) {
      return { status: 400, error: `unknown key ${k}` };
    }
  }
  if (chain) {
    if (!(typeof ev.seq === 'number' && Number.isSafeInteger(ev.seq) && ev.seq >= 1)) return { status: 400, error: 'seq is not an integer ≥ 1' };
    for (const k of ['prev', 'hash'] as const) {
      if (typeof ev[k] !== 'string' || !new RegExp(spec.shapes.sha256).test(ev[k] as string)) return { status: 400, error: `${k} is not a sha256` };
    }
  }
  for (const [k, [t, req]] of Object.entries(spec.envelope)) {
    if (!Object.hasOwn(ev, k)) {
      if (req) return { status: 400, error: `lacks ${k}` };
      continue;
    }
    const e = typeError(spec, t, ev[k], k);
    if (e) return { status: 400, error: e };
  }
  const kind = specKind(spec, ev.type);
  if (!kind) return { status: 400, error: `unknown type ${String(ev.type)}` };
  if (!kind.subject.some(s => new RegExp(spec.shapes[s]).test(ev.subject as string))) {
    return { status: 400, error: `subject is not a ${kind.subject.join(' or ')}` };
  }
  const e = typeError(spec, kind.payload, ev.payload, 'payload');
  if (e) return { status: 400, error: e };
  const p = ev.payload as Record<string, unknown>;
  if (/^id\./.test(ev.type as string) && (p.to as number) < (p.from as number)) return { status: 400, error: 'payload.to is less than payload.from' };
  return undefined;
}
