// The two judgments of check-docs.py's validate_decisions that koine/0.3/A01/T02 batch 3 moved to the extractor
// (extractor/sources/adrs.ts decisionIdentities; progress/data/koine-0.3/a01-t02-port-map.tsv row 7): the cases of
// tests/test_check_docs.py on them (port map rows 121 and 122), then the readings the port map lists as differences.
//
// The fixture is the Python tests' seven ADRs ("# Decision n" there; here titles of the form the extractor reads,
// "# ADR-000n：…"), with ADR-0008, ADR-0009 and the redirect stub where a case names them.

import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { ALIAS_BODY, ALIAS_PATH, decisionIdentities, linkAdrs, parseAdr } from '../../extractor/sources/adrs.ts';

const ctx = parseCtx('0'.repeat(40));
const SEVEN = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`docs/decisions/000${i + 1}-decision.md`, `# ADR-000${i + 1}：Decision ${i + 1}\n`]));
const FORMAL = 'docs/decisions/0008-kernel-formal-verification.md';
const RUNTIME = 'docs/decisions/0009-native-runtime-providers.md';
const WITH_ALIAS = { ...SEVEN, [FORMAL]: '# ADR-0008：Formal\n', [RUNTIME]: '# ADR-0009：Runtime\n', [ALIAS_PATH]: `${ALIAS_BODY}\n` };

/** The numbering and alias diagnostics of the files `files` (path → text), voided numbers `voided`, as `code path`. */
function judged(files: Record<string, string | undefined>, voided: number[] = []): string[] {
  const texts = new Map(Object.entries(files).filter((e): e is [string, string] => e[1] !== undefined));
  const parsed = [...texts].map(([path, text]) => parseAdr(text, path, ctx));
  const at = { ...ctx, voidAdrs: new Set(voided) };
  const found = linkAdrs(parsed, at).diagnostics;
  return [...found, ...decisionIdentities(texts, found, parsed, at)]
    .filter(d => ['adr-alias', 'adr-numbering', 'adr-title'].includes(d.code)).map(d => `${d.code} ${d.src?.path ?? '-'}`);
}

describe('PlanningChecks', () => {
  it('exact historical decision redirect', () => {
    expect(judged(WITH_ALIAS)).toEqual([]);
    for (const text of [ALIAS_BODY.replace('0009-native', '0008-native'), `${ALIAS_BODY}\nExtra decision body`, '# ADR-0008：Duplicate']) {
      expect(judged({ ...WITH_ALIAS, [ALIAS_PATH]: text }), text).toContain(`adr-alias ${ALIAS_PATH}`);
    }
    expect(judged({ ...WITH_ALIAS, [RUNTIME]: '# ADR-0008：Wrong identity' })).toContain(`adr-alias ${ALIAS_PATH}`);
    expect(judged({ ...WITH_ALIAS, [RUNTIME]: undefined })).toEqual([`adr-alias ${ALIAS_PATH}`]);
  });

  it('unknown decision alias cannot hide duplicate identity', () => {
    // The checker numbered the files by name, and a seventh "0007-…" broke the sequence: "decision identities must
    // be unique…". The extractor numbers the ADRs by their titles (adr-numbering): a file without one is the error
    // adr-title, as it is for any file in docs/decisions/ but the stub (port map row 7).
    expect(judged({ ...SEVEN, 'docs/decisions/0007-other-redirect.md': '# Redirect\n' })).toEqual(['adr-title docs/decisions/0007-other-redirect.md']);
  });
});

describe('the redirect stub', () => {
  it('is its exact text, without front matter; the two ADRs it names may carry front matter', () => {
    expect(judged({ ...WITH_ALIAS, [RUNTIME]: '---\nstatus: accepted\n---\n\n# ADR-0009：Runtime\n' })).toEqual([]);
    expect(judged({ ...WITH_ALIAS, [ALIAS_PATH]: `---\nkind: x\n---\n${ALIAS_BODY}\n` })).toEqual([`adr-alias ${ALIAS_PATH}`]);
    // The text is its lines (the checker's prose): the final newline is no line, a blank line after the text is one.
    expect(judged({ ...WITH_ALIAS, [ALIAS_PATH]: ALIAS_BODY })).toEqual([]);
    expect(judged({ ...WITH_ALIAS, [ALIAS_PATH]: `${ALIAS_BODY}\n\n` })).toEqual([`adr-alias ${ALIAS_PATH}`]);
  });

  it('is judged only when it is there', () => {
    expect(judged({ ...SEVEN, [FORMAL]: '# ADR-0008：Formal\n' })).toEqual([]);
  });
});

describe('ADR-0001 through ADR-0007 are retained', () => {
  it('fewer than seven numbers, contiguous from 0001, is the error adr-numbering', () => {
    const six = { ...SEVEN, 'docs/decisions/0007-decision.md': undefined };
    expect(judged(six)).toEqual(['adr-numbering -']);
    const [d] = decisionIdentities(new Map(), [], [], ctx);
    expect(d.message).toBe('ADR numbers must retain ADR-0001 through ADR-0007 (found 0)');
  });

  it('a voided number is held (the ledger\'s ADR numbers)', () => {
    expect(judged({ ...SEVEN, 'docs/decisions/0007-decision.md': undefined }, [7])).toEqual([]);
  });

  it('an ADR on a voided number is adr-numbering at its file, one error (DD-272)', () => {
    expect(judged(SEVEN, [7])).toEqual(['adr-numbering docs/decisions/0007-decision.md']);
  });

  it('a number the ledger still leases is held too (DD-265)', () => {
    expect(decisionIdentities(new Map(), [], [], { ...ctx, leasedAdrs: new Set([1, 2, 3, 4, 5, 6, 7]) })).toEqual([]);
  });

  it('one numbering error, not two', () => {
    // A gap is the error linkAdrs gives; the retained numbers are not judged again.
    expect(judged({ 'docs/decisions/0001-a.md': '# ADR-0001：A\n', 'docs/decisions/0003-c.md': '# ADR-0003：C\n' })).toEqual(['adr-numbering -']);
  });
});
