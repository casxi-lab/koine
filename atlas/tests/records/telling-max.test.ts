// The highest merged PR of a repository as a remembered record asks it (extractor/sources/records.ts tellingMax;
// koine/0.4/A00/T02): with it the old reading answers as with the highest merged PR itself, and it stays the same while
// the repository merges pull requests the record says nothing of.

import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseRecord, tellingMax } from '../../extractor/sources/records.ts';

/** The numbers the old reading may ask of for `text`: those written, and up to 20 after one (a range). */
const askedOf = (text: string) => [...text.matchAll(/\d+/g)].flatMap(m => Array.from({ length: 21 }, (_, i) => Number(m[0]) + i));
/** What it asks of a number: above the highest merged PR, or far above it. */
const answers = (max: number, text: string) => askedOf(text).map(n => [n > max, n > 2 * max + 10]);

describe('tellingMax', () => {
  const TEXTS = ['', 'no number', '#1', 'PR #7', '#12–#15', '#3, #40 and #41', '2026-11-20: #18、#200', 'krepi#25 至 #45，#9'];

  it('answers as the highest merged PR does, whatever that is', () => {
    for (const text of TEXTS) {
      for (let max = 0; max <= 260; max++) {
        const telling = tellingMax(max, text);
        expect([text, max, telling <= max, answers(telling, text)]).toEqual([text, max, true, answers(max, text)]);
      }
    }
  });

  it('does not change with what the text says nothing of', () => {
    expect(new Set([100, 101, 500, 9000].map(max => tellingMax(max, 'PR #7 and #12–#15'))).size).toBe(1);
    expect([tellingMax(5, 'no number'), tellingMax(11, 'PR #12')]).toEqual([0, 11]);
  });

  it('gives a record without front matter the same reading', () => {
    const path = 'progress/history/krepi/2026-11-18-f00-t00-batch1.md', ctx = parseCtx('a'.repeat(40));
    const text = '# 批次记录：krepi/0.1/F00/T00 批 1\n\nPR：[krepi#12](https://github.com/casxi-lab/krepi/pull/12)、#25、#30–#34；见 krepi PR #90。\n';
    const read = (max: number) => {
      const { record, diagnostics, ...rest } = parseRecord(path, text, ctx, { prs: { maxMerged: { krepi: max } } });
      return { record, rest, diagnostics: diagnostics.map(d => [d.code, d.message.replace(/up to #\d+/, 'up to #')]) };
    };
    const readings = new Set<string>();
    for (let max = 0; max <= 120; max++) {
      const one = read(max);
      expect(read(tellingMax(max, text))).toEqual(one);
      readings.add(JSON.stringify(one));
    }
    // The highest merged PR does count in this record.
    expect(readings.size).toBeGreaterThan(1);
  });
});
