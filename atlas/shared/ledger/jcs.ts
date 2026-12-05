// RFC 8785 (JCS) serialization of ledger events, snapshots and projections, under the two limits of
// ADR-0078 decision 9 (docs/governance/metadata.md, 台账导出的文件): numbers are integers within
// ±2^53 and keys hold no character above U+FFFF. Node uses the exactly locked `canonicalize`
// package; the Python server writes the same bytes with its standard library
// (atlas/deploy/atlas_server/ledger.py), and both are checked against tests/fixtures/ledger/jcs.json.

import canonicalize from 'canonicalize';

export class JcsError extends Error {}

function check(value: unknown, path: string): void {
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value)) throw new JcsError(`${path}: only integers within ±2^53 are allowed`);
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => check(v, `${path}[${i}]`));
  } else if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      for (const ch of k) if (ch.codePointAt(0)! > 0xffff) throw new JcsError(`${path}: a key holds a character above U+FFFF`);
      check(v, `${path}.${k}`);
    }
  } else if (typeof value !== 'string' && typeof value !== 'boolean' && value !== null) {
    throw new JcsError(`${path}: not a JSON value`);
  }
}

/** The JCS text of a JSON value; throws JcsError outside the two limits or on a lone surrogate. */
export function jcs(value: unknown): string {
  check(value, '$');
  let out: string | undefined;
  try {
    out = canonicalize(value);
  } catch (e) {
    throw new JcsError(`$: ${(e as Error).message}`);
  }
  if (out === undefined) throw new JcsError('$: not a JSON value');
  return out;
}

/** UTF-8 length of a JCS text. */
export const utf8Length = (s: string): number => new TextEncoder().encode(s).length;
