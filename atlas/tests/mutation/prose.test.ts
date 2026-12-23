// The mutation tests of an ADR with front matter and of the references of a page (koine/0.3/A02/T01 D5, beside the frozen
// list, whose cases are the records and the table types; harness.ts): the prose of the ADR (the 状态 and 关系 bullets, a
// decision, the later changes) or of a page of any kind is reworded around its ids, and neither what the ADR gives, its
// relations' two sides included, nor the page's backlinks change but for the text shown.

import { describe, expect, it } from 'vitest';
import type { Adr, Entity } from '../../shared/model.ts';
import { join } from '../../extractor/join.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseAdrs } from '../../extractor/sources/adrs.ts';
import { docRefs } from '../../extractor/sources/docs.ts';
import { parseMd } from '../../parse/md.ts';
import { joinInput } from '../lib/join-input.ts';
import { differences, IDS, type Reading } from './harness.ts';

const ctx = parseCtx('0'.repeat(40));
const HEAD = '---\nkind: adr\ndate: 2026-12-08\nstatus: accepted\nprojects: [koine]\nrelations:\n  - {type: revises, adr: ADR-0074, part: "决策 1"}\ndelivers: ["koine/0.3/A02/T01#D1"]\n---\n\n';
/** ADR-0074, whose 后续变更 is reworded, and ADR-0090 (`head`: its front matter), whose prose is, joined with what the wordings name. */
const adrs = (wording: string, head = HEAD): Reading => {
  const part = parseAdrs([
    { path: 'docs/decisions/0074-x.md', text: `---\nkind: adr\ndate: 2026-12-01\nstatus: accepted\nprojects: [koine]\n---\n\n# ADR-0074：甲\n\n- 日期：2026-12-01。\n- 状态：已接受。\n- 后续变更：由 ADR-0090 修订。${wording}\n\n## 决策\n\n1. 甲。\n` },
    { path: 'docs/decisions/0090-x.md', text: `${head}# ADR-0090：乙\n\n- 日期：2026-12-08。\n- 状态：已接受。${wording}\n- 关系：${wording}\n\n## 决策\n\n1. ${wording}\n\n## 后续变更\n\n${wording}\n` },
  ], ctx);
  const input = joinInput({ tasks: [{ id: 'koine/0.3/A02/T01', criteria: ['D1'] }, { id: IDS.task }], records: [], prs: [IDS.pr], findings: [IDS.finding] });
  return join({ ...input, adrs: { ...input.adrs, ...part } }).core;
};
/** The fields that show an ADR's text. */
const SHOWN = ['adr.header[].value', 'adr.statusText', 'adr.laterChanges', 'decision.title', 'decision.summary', 'decision.text'];

describe('prose reworded around its ids', () => {
  it('an ADR with front matter: its relations, delivered criteria and projects are the head\'s', () => {
    expect(differences(adrs, SHOWN).other).toEqual([]);
    const adr = (id: string) => adrs('x').entities.find(e => e.id === id) as Adr;
    expect(adr('ADR-0090').delivers).toEqual(['koine/0.3/A02/T01#D1']);
    expect(adr('ADR-0074').inbound).toHaveLength(1);
  });

  it('the same ADR without front matter: the wordings do reach the old reading', () => {
    expect(differences(w => adrs(w, ''), SHOWN).other.length).toBeGreaterThan(0);
  });

  it.each(['docs/governance/x.md', 'docs/decisions/0090-x.md', 'progress/history/krepi/2026-12-08-x.md', 'plans/koine.md'])('the references of %s are those written with their repository, whatever the words', path => {
    const read = (wording: string): Reading => {
      const refs = docRefs(path, parseMd(`---\nkind: maintenance\ndate: 2026-12-08\n---\n\n# 甲\n\n${wording}交付 #12、PR #34、main@0123abc 与 krepi#5。\n`));
      return { entities: [{ id: path, kind: 'refs', targets: refs.map(r => r.target).sort() } as unknown as Entity], edges: [] };
    };
    expect(differences(read, [])).toEqual({ verbatim: [], other: [] });
    expect((read('').entities[0] as unknown as { targets: string[] }).targets).toEqual(['krepi#5']);
  });
});
