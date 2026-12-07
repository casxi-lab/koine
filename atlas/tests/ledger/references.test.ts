// The references of the ledger (koine/0.3/A05/T02 D3, inventory no 36 and 37; koine's metadata.md, 引用的写法
// “台账事实”): the extractor reads `台账#<seq>` and the pinned lines of the export (`koine@<commit>:events/<UTC
// day>.jsonl:<line>`, `koine@<commit>:snapshot/<project>-<stage>/<file>:<line>`) as ledger references, not as a bare
// PR number or a commit of main; and the gate's bare `#N` rule does not report `台账#<seq>`.

import { describe, expect, it } from 'vitest';
import { bareRefs } from '../../extractor/gate.ts';
import { parseMd } from '../../parse/md.ts';
import { refLine, refSeq } from '../../shared/ledger-refs.ts';
import { scanRefs } from '../../shared/ids.ts';

const KEYS = new Set(['casxi-build', 'krepi', 'kalyx', 'kosmo', 'kyto', 'koine']);
const C = '0123abcd';

describe('ledger references (no 36)', () => {
  it('台账#<seq> is a ledger reference, its digits no PR', () => {
    const refs = scanRefs('无编号的事实写 台账#1024，对照 #12 与 `台账#7`。');
    expect(refs.map(r => [r.kind, r.id])).toEqual([['ledger', '台账#1024'], ['pr', 'casxi-build#12'], ['ledger', '台账#7']]);
    expect(refSeq('台账#1024')).toBe(1024);
    expect(refSeq('casxi-build#12')).toBeUndefined();
  });

  it('a pinned line of the export is a ledger reference, its commit no commit of main', () => {
    const text = `钉原文 koine@${C}:events/2026-12-07.jsonl:12，渲染页 koine@\`${C}\`:snapshot/koine-0.3/status.md:40，另 koine@${C}:docs/x.md:3。`;
    const refs = scanRefs(text);
    expect(refs.map(r => [r.kind, r.id])).toEqual([
      ['ledger', `casxi-build@${C}:events/2026-12-07.jsonl:12`], ['ledger', `casxi-build@${C}:snapshot/koine-0.3/status.md:40`], ['commit', `casxi-build@${C.slice(0, 7)}`],
    ]);
    expect(refLine(refs[1].id)).toEqual({ repo: 'casxi-build', commit: C, path: 'snapshot/koine-0.3/status.md', line: 40 });
  });
});

describe('the gate\'s bare #N rule (no 37)', () => {
  it('does not report 台账#<seq>; a bare #N beside it still is', () => {
    const r = bareRefs(parseMd('台账#1024 与 #12，`台账#3`\n'), KEYS);
    expect(r.map(x => `${x.code} ${x.text}`)).toEqual(['gate-bare-pr #12']);
  });
});
