// The reading options of `npm run sync` (extractor/main.ts parseSyncArgs): `--ref <key>=<rev>`,
// `--worktree <dir>`, `--void-adr <nnnn>`, `--ledger-review <file>` and `--diff-list <file>`, and the usage errors (exit code 2).

import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseSyncArgs, UsageError } from '../../extractor/main.ts';

describe('npm run sync options', () => {
  it('reads every repository at its default head without options', () => {
    expect(parseSyncArgs([])).toEqual({ revs: {} });
    expect(parseSyncArgs(['--out', 'x/data'])).toEqual({ out: 'x/data', revs: {} });
  });

  it('takes one --ref <key>=<rev> per repository, any revision name', () => {
    expect(parseSyncArgs(['--ref', 'casxi-build=3e71f3ca', '--ref=krepi=v0.1.0', '--ref', 'kalyx=origin/main~2']).revs)
      .toEqual({ 'casxi-build': '3e71f3ca', krepi: 'v0.1.0', kalyx: 'origin/main~2' });
  });

  it('resolves --ledger-review, the periodic review\'s result file, from the current directory (koine/0.3/A05/T01 D4)', () => {
    expect(parseSyncArgs(['--ledger-review', 'r.json'])).toEqual({ revs: {}, ledgerReview: resolve('r.json') });
  });

  it('resolves --diff-list, the file of the diff list, from the current directory (koine/0.3/A02/T00 D3)', () => {
    expect(parseSyncArgs(['--diff-list', 'd.tsv'])).toEqual({ revs: {}, diffList: resolve('d.tsv') });
  });

  it('resolves --worktree from the current directory', () => {
    expect(parseSyncArgs(['--worktree', 'wt'])).toEqual({ revs: {}, worktree: resolve('wt') });
    expect(parseSyncArgs(['--worktree', '/abs/wt', '--ref', 'krepi=main'])).toEqual({ revs: { krepi: 'main' }, worktree: '/abs/wt' });
  });

  it('rejects unknown and repeated repositories, malformed values and unknown options', () => {
    const bad: [string[], RegExp][] = [
      [['--ref', 'kyma=main'], /unknown repository kyma/],
      [['--ref', 'casxi-build=a', '--ref', 'casxi-build=b'], /casxi-build is given more than once/],
      [['--ref', 'casxi-build'], /expected <repository>=<revision>/],
      [['--ref', 'casxi-build='], /expected <repository>=<revision>/],
      [['--ref', '=abc'], /expected <repository>=<revision>/],
      [['--ref'], /argument missing/],
      [['--commit', 'abc'], /Unknown option '--commit'/],
      [['positional'], /Unexpected argument 'positional'/],
    ];
    for (const [argv, why] of bad) {
      expect(() => parseSyncArgs(argv), argv.join(' ')).toThrow(UsageError);
      expect(() => parseSyncArgs(argv), argv.join(' ')).toThrow(why);
    }
  });

  it('rejects --worktree with a revision of casxi-build', () => {
    expect(() => parseSyncArgs(['--worktree', 'wt', '--ref', 'casxi-build=main'])).toThrow(/cannot be combined with --ref casxi-build/);
  });

  it('takes the ADR numbers voided in the ledger as --void-adr <nnnn> (koine/0.3/A05/T01, row 43)', () => {
    expect(parseSyncArgs(['--void-adr', '0099', '--void-adr=0101'])).toEqual({ revs: {}, voidAdrs: [99, 101] });
    for (const v of ['99', '0000', 'ADR-0099', '00999']) expect(() => parseSyncArgs(['--void-adr', v]), v).toThrow(/expected an ADR number of four digits/);
  });

  it('takes the ADR numbers the ledger still leases as --leased-adr <nnnn> (DD-265)', () => {
    expect(parseSyncArgs(['--leased-adr', '0100', '--void-adr', '0099', '--leased-adr=0102'])).toEqual({ revs: {}, voidAdrs: [99], leasedAdrs: [100, 102] });
    for (const v of ['99', '0000', 'ADR-0099', '00999']) expect(() => parseSyncArgs(['--leased-adr', v]), v).toThrow(/--leased-adr .*expected an ADR number of four digits/);
  });
});
