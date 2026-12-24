// Search terms shared by the extractor and the site's index (extractor/lib/search-terms.ts), and
// the search documents built from them (extractor/search.ts).

import { describe, expect, it } from 'vitest';
import type { Criterion, Decision, Entity, HistoryRecord, Project, SearchDoc, Task } from '../../shared/model.ts';
import {
  compactTerms, PieceChoice, piecesBytes, selectPieces, termPieces, tokenize, utf8Length,
} from '../../extractor/lib/search-terms.ts';
import { buildSearch, buildSearchDocs, RECORD_TEXT, searchPlain, titleOnly } from '../../extractor/search.ts';

const terms = (text: string) => new Set(tokenize(text));

describe('tokens', () => {
  it('splits Latin words and CJK bigrams, a single CJK character is a unigram', () => {
    expect(tokenize('krepi/0.1/F00/T02 的 停止条件')).toEqual(['krepi', '0', '1', 'f00', 't02', '的', '停止', '止条', '条件']);
  });

  it('counts UTF-8 bytes', () => {
    expect([utf8Length('abc'), utf8Length('判据'), utf8Length('é'), utf8Length('𠀀')]).toEqual([3, 6, 2, 4]);
  });
});

describe('compactTerms', () => {
  const text = '开工记录：krepi/0.1/F00/T00。D2 已逐份审阅，扫描结果为 0 处；D3 审阅结果：钩子拒绝 krepi 提交。审阅';

  it('yields exactly the terms of the text, each once, in order of first appearance', () => {
    const c = compactTerms(text);
    expect(terms(c)).toEqual(terms(text));
    expect(tokenize(c).length).toBe(terms(c).size);
    expect(c.startsWith('开工记录 krepi 0 1 f00 t00')).toBe(true);
    expect(utf8Length(c)).toBeLessThan(utf8Length(text));
  });

  it('leaves out the terms of excluded texts (id, title, children)', () => {
    const c = compactTerms(text, { exclude: ['开工记录：krepi/0.1/F00/T00'] });
    expect(c).not.toMatch(/krepi|开工/);
    expect(terms(c)).toEqual(new Set([...terms(text)].filter(t => !terms('开工记录：krepi/0.1/F00/T00').has(t))));
  });

  it('stops before the byte limit, keeping the start', () => {
    const c = compactTerms(text, { limit: 20 });
    expect(utf8Length(c)).toBeLessThanOrEqual(20);
    expect(compactTerms(text).startsWith(c)).toBe(true);
  });
});

describe('selectPieces', () => {
  const pieces = termPieces('总体说明 alpha beta 罕见词组甲 gamma 常见常见 罕见词组乙');
  const df = (t: string) => (/罕|见词|词组|组甲|组乙/.test(t) ? 1 : 100);

  it('keeps everything under the limit', () => {
    expect(selectPieces(pieces, 1000, df)).toEqual(pieces);
  });

  it('keeps the lead, then the rarest terms, in text order and within the limit', () => {
    const limit = 40;
    const out = selectPieces(pieces, limit, df, 0.3);
    expect(piecesBytes(out)).toBeLessThanOrEqual(limit);
    expect(out[0]).toBe('总体说明');
    const kept = terms(out.join(' '));
    // The rare bigrams of 罕见词组甲 survive; common words do not.
    for (const t of ['罕见', '见词', '词组', '组甲']) expect(kept.has(t)).toBe(true);
    expect(kept.has('gamma')).toBe(false);
    // Every kept term is a term of the input (re-joined stretches create no new bigrams).
    const all = terms(pieces.join(' '));
    for (const t of kept) expect(all.has(t)).toBe(true);
  });

  it('asks the df of each term it weighs with its place among the terms of the pieces', () => {
    const all = pieces.flatMap(tokenize), asked: string[] = [];
    selectPieces(pieces, 40, (t, place) => {
      expect(all[place]).toBe(t);
      asked.push(t);
      return df(t);
    }, 0.3);
    // The lead (总体说明) is kept without being weighed.
    expect(asked).toEqual(all.slice(3));
  });
});

describe('PieceChoice', () => {
  /** The terms of `pieces` cut to `limit` by the rule as it is written, one term at a time: what is kept is measured anew. */
  const byRule = (pieces: string[], limit: number, dfs: number[], lead: number): string => {
    const units = pieces.flatMap((p, piece) => tokenize(p).map((term, pos) => ({ piece, pos, term })));
    const kept = new Set<number>();
    const text = () => pieces.flatMap((p, piece) => {
      const own = units.flatMap((u, i) => (u.piece === piece && kept.has(i) ? [u] : [])), out: string[] = [];
      own.forEach((u, i) => {
        if (i > 0 && own[i - 1].pos === u.pos - 1) out[out.length - 1] += u.term.slice(1);
        else out.push(u.term);
      });
      return out;
    }).join(' ');
    let n = 0;
    while (n < pieces.length && utf8Length(pieces.slice(0, n + 1).join(' ')) <= limit * lead) n++;
    units.forEach((u, i) => { if (u.piece < n) kept.add(i); });
    const start = kept.size;
    // Without a lead the first piece's space is counted too, as every other's is.
    const over = () => utf8Length(text()) + (start === 0 ? 1 : 0) > limit;
    for (const i of units.map((_, k) => k).slice(start).sort((a, b) => dfs[a] - dfs[b] || a - b)) {
      kept.add(i);
      if (over()) kept.delete(i);
    }
    return text();
  };

  it('chooses by the rule, and again as a new choice does when the dfs have changed', () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 1_103_515_245 + 12_345) % 2 ** 31) % n;
    const chars = '计划任务仓库初始化提交记录规格元数据生效审查批准合并时间线索引', words = ['alpha', 'krepi', 't02', 'é', 'longer'];
    for (let round = 0; round < 30; round++) {
      const text = Array.from({ length: 30 }, () => (random(3) > 0 ? Array.from({ length: 1 + random(8) }, () => chars[random(chars.length)]).join('') : `${words[random(words.length)]}${random(30)}`)).join(' ');
      const pieces = termPieces(text), limit = 40 + random(120), lead = [0.35, 0, 0.8][round % 3];
      if (piecesBytes(pieces) <= limit) continue;
      const dfs = pieces.flatMap(tokenize).map(() => 1 + random(9));
      const choice = new PieceChoice(pieces, limit, lead);
      // Few changes, then many: the last order is sorted on, or dropped.
      for (const changes of [0, 1, 3, 3, 100, 0]) {
        for (let i = 0; i < changes; i++) dfs[random(dfs.length)] = 1 + random(9);
        const got = choice.text(place => dfs[place], () => pieces);
        expect(got).toBe(new PieceChoice(pieces, limit, lead).text(place => dfs[place], () => pieces));
        expect(got).toBe(byRule(pieces, limit, dfs, lead));
        expect(selectPieces(pieces, limit, (_, place) => dfs[place], lead).join(' ')).toBe(got);
      }
    }
  });

  it('gives the text it gave without making it again when the same terms are kept', () => {
    const pieces = termPieces('总体说明 alpha beta 罕见词组甲 gamma 常见常见 罕见词组乙'), choice = new PieceChoice(pieces, 40, 0.3);
    let made = 0;
    const text = (df: number) => choice.text(() => df, () => {
      made++;
      return pieces;
    });
    expect(text(2)).toBe(text(5));
    expect(made).toBe(1);
  });
});

describe('search documents', () => {
  const task: Task = {
    id: 'krepi/0.1/F00/T00', kind: 'task', title: '仓库初始化', project: 'krepi', version: 'krepi@0.1', milestone: 'krepi/0.1/F00', stream: 'F',
    deliverable: '三个仓库的初始提交', deps: [], depsRaw: '—', criteria: ['krepi/0.1/F00/T00#D1'], excludes: '许可证文件', budget: { raw: 'S' },
    work: 'COMPLETE', result: 'PASS', statusHistory: [], records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [],
  };
  const crit: Criterion = { id: 'krepi/0.1/F00/T00#D1', kind: 'criterion', title: 'krepi/0.1/F00/T00 D1', task: task.id, key: 'D1', text: '钩子拒绝不合规的提交说明', progress: [] };
  const adr = { id: 'ADR-0020', kind: 'adr', title: 'krepi 威胁模型', number: 20, statusText: '已采纳', status: 'accepted', projects: ['krepi'], header: [], relations: [], inbound: [], decisions: ['ADR-0020#1'], delivers: [], concludes: [], basis: [], amendedBy: [], fromFrontMatter: false } as Entity;
  const decision: Decision = { id: 'ADR-0020#1', kind: 'decision', title: '隔离', adr: 'ADR-0020', key: '1', text: '进程之间的隔离由能力保证' };
  const rec = { id: 'progress/history/krepi/r.md', kind: 'record', title: '开工记录：krepi/0.1/F00/T00', dir: 'krepi', recordKind: 'start', tasks: [], checked: [], progress: {}, closes: false, prs: [], merges: [], baseline: [], artifacts: [], adrs: [], findings: [], resolves: [], amendedBy: [], fromFrontMatter: false, confidence: 'high' } as HistoryRecord;

  it('folds criteria into their task, leaves decisions out of their ADR, and drops id and title terms', () => {
    const docs = buildSearchDocs([task, crit, adr, decision, rec], [
      { id: 'ADR-0020', kind: 'adr', title: 'krepi 威胁模型', text: '状态 已采纳 进程之间的隔离由能力保证 资产清单' },
      { id: rec.id, kind: 'record', title: rec.title, text: '开工记录：krepi/0.1/F00/T00 基线 main@ec8305c' },
      { id: 'plans/x.md', kind: 'doc', title: 'x', text: '计划正文' },
    ]);
    const by = new Map(docs.map(d => [d.id, d]));
    expect(by.has(crit.id)).toBe(false);
    expect(terms(by.get(task.id)!.text)).toEqual(new Set([...terms('三个仓库的初始提交 D1 钩子拒绝不合规的提交说明 许可证文件')].filter(t => !terms(task.title).has(t) && !terms(task.id).has(t))));
    expect(by.get('ADR-0020')!.text).toContain('资产');
    expect(by.get('ADR-0020')!.text).not.toContain('隔离');
    // The decision keeps its own text, less its title's terms (隔离 is indexed from the title).
    expect(terms(by.get('ADR-0020#1')!.text).has('能力')).toBe(true);
    expect(terms(by.get('ADR-0020#1')!.text).has('隔离')).toBe(false);
    expect(by.get(rec.id)!.text).not.toMatch(/krepi|开工/);
    expect(by.get(rec.id)!.text).toContain('ec8305c');
    expect(by.get('plans/x.md')!.text).toContain('计划正文');
    // project comes from core.json, not the search documents.
    expect(docs.every(d => d.project === undefined)).toBe(true);
  });

  it('caps history records at a fixed 1024 bytes, whatever the budget', () => {
    expect(RECORD_TEXT).toEqual({ min: 1024, max: 1024 });
    const long = Array.from({ length: 200 }, (_, i) => `第${i}项检查${String.fromCharCode(0x4e00 + i * 7)}${String.fromCharCode(0x4e00 + i * 13)}通过 run${i}`).join('；');
    const recs = Array.from({ length: 20 }, (_, i) => ({ ...rec, id: `progress/history/krepi/r${i}.md`, title: `r${i}` }) as HistoryRecord);
    const docs = recs.map(r => ({ id: r.id, kind: 'record' as const, title: r.title, text: long }));
    // A budget with room for far longer record texts does not lengthen them.
    const wide = buildSearch(recs, docs, 10_000_000);
    expect(wide.recordCap).toBe(1024);
    expect(wide.bytes).toBe(Buffer.byteLength(JSON.stringify(wide.docs)));
    for (const d of wide.docs) {
      expect(utf8Length(d.text)).toBeLessThanOrEqual(1024);
      expect(utf8Length(d.text)).toBeGreaterThan(900);
    }
    // A budget too small for them is exceeded, not met by shorter texts; without one (the default:
    // the shards are bounded one by one) the cap is the same.
    const tight = buildSearch(recs, docs, 10_000);
    expect(tight.recordCap).toBe(1024);
    expect(tight.bytes).toBe(wide.bytes);
    expect(tight.bytes).toBeGreaterThan(10_000);
    expect(buildSearch(recs, docs)).toEqual(wide);
  });

  it('indexes frozen and archived documents and the entities of frozen and archived projects by id and title only', () => {
    const project = (p: string, state: Project['state']) => ({ id: p, kind: 'project', title: p, project: p, displayName: `casξ · ${p}`, role: '项目的角色', state, versions: [] }) as unknown as Project;
    const doc = (id: string, p: string | undefined, lifecycle?: string) => ({ id, kind: 'doc', title: id, ...(p ? { project: p } : {}), ...(lifecycle ? { lifecycle } : {}) }) as unknown as Entity;
    const casTask = { ...task, id: 'cas/0.5/M01/T01', project: 'cas', version: 'cas@0.5', milestone: 'cas/0.5/M01', criteria: ['cas/0.5/M01/T01#D1'] } as Task;
    const casCrit: Criterion = { ...crit, id: 'cas/0.5/M01/T01#D1', task: casTask.id, project: 'cas' };
    const casAdr = { ...adr, id: 'ADR-0007', title: 'CAS 内核', project: 'cas', decisions: ['ADR-0007#1'] } as Entity;
    const casDecision: Decision = { ...decision, id: 'ADR-0007#1', adr: 'ADR-0007', project: 'cas', text: '表达式树的规范形' };
    const entities: Entity[] = [
      project('krepi', 'active'), project('cas', 'frozen'), project('kyma', 'archived'), project('kamp', 'repo-only'),
      task, crit, adr, decision, casTask, casCrit, casAdr, casDecision,
      { ...rec, id: 'archive/progress/history/kyma/r.md', project: 'kyma' } as HistoryRecord,
      { ...rec, id: 'progress/history/krepi/old.md', lifecycle: 'archived' } as HistoryRecord,
      doc('docs/research/old.md', 'krepi', 'frozen'),
      doc('docs/research/cas-ref.md', 'cas', 'reference'),
      doc('docs/architecture/legacy.md', 'krepi', 'legacy'),
      doc('docs/governance/rules.md', undefined, 'active'),
      doc('README.md', 'kamp'),
    ];
    const text = '正文中独有的词 frobnicate';
    const docs = buildSearchDocs(entities, [
      ...['archive/progress/history/kyma/r.md', 'progress/history/krepi/old.md', 'docs/research/old.md', 'docs/research/cas-ref.md',
        'docs/architecture/legacy.md', 'docs/governance/rules.md', 'README.md', 'ADR-0007', 'ADR-0020'].map(id => ({ id, kind: 'doc' as const, title: id, text })),
    ]);
    const ids = new Set(docs.map(d => d.id));
    // Frozen and archived documents, and every entity of the frozen cas and the archived kyma, get none.
    for (const id of ['archive/progress/history/kyma/r.md', 'progress/history/krepi/old.md', 'docs/research/old.md', 'docs/research/cas-ref.md',
      'cas', 'kyma', casTask.id, casCrit.id, 'ADR-0007', 'ADR-0007#1']) expect(ids.has(id), id).toBe(false);
    // Active, reference and legacy documents and the entities of active and repo-only projects keep theirs.
    for (const id of ['docs/architecture/legacy.md', 'docs/governance/rules.md', 'README.md', 'krepi', 'kamp', task.id, 'ADR-0020', 'ADR-0020#1']) expect(ids.has(id), id).toBe(true);
    const hidden = titleOnly(entities);
    expect(entities.filter(hidden).map(e => e.id)).toEqual(['cas', 'kyma', casTask.id, casCrit.id, 'ADR-0007', 'ADR-0007#1',
      'archive/progress/history/kyma/r.md', 'progress/history/krepi/old.md', 'docs/research/old.md', 'docs/research/cas-ref.md']);
    // Without the Project entities, only the lifecycles count.
    expect(entities.filter(titleOnly(entities.filter(e => e.kind !== 'project'))).map(e => e.id)).toEqual(['progress/history/krepi/old.md', 'docs/research/old.md']);
  });

  it('leaves the other search documents as they would be with nothing title-only', () => {
    // A long krepi record and a CAS record that shares the middle of its terms.
    const long = Array.from({ length: 300 }, (_, i) => `t${i}`).join(' ');
    const shared = Array.from({ length: 100 }, (_, i) => `t${150 + i}`).join(' ');
    const krepiRec = { ...rec, id: 'progress/history/krepi/long.md', title: 'long' } as HistoryRecord;
    const casRec = { ...rec, id: 'progress/history/cas/old.md', title: 'old', project: 'cas' } as HistoryRecord;
    const docs = [
      { id: krepiRec.id, kind: 'record' as const, title: krepiRec.title, text: long },
      { id: casRec.id, kind: 'record' as const, title: casRec.title, text: shared },
    ];
    const cas = (state: Project['state']) => ({ id: 'cas', kind: 'project', title: 'CAS', project: 'cas', displayName: 'casξ · CAS', role: '计算机代数', state, versions: [] }) as unknown as Project;
    const frozen = buildSearchDocs([cas('frozen'), krepiRec, casRec], docs);
    const active = buildSearchDocs([cas('active'), krepiRec, casRec], docs);
    expect(frozen.map(d => d.id)).toEqual([krepiRec.id]);
    expect(active.map(d => d.id)).toEqual(['cas', krepiRec.id, casRec.id]);
    const text = (r: SearchDoc[]) => r.find(d => d.id === krepiRec.id)!.text;
    expect(utf8Length(text(active))).toBeLessThanOrEqual(1024);
    expect(text(frozen)).toBe(text(active));
    // The shared terms are the commoner ones: the record keeps its last, rarer terms instead.
    expect(terms(text(frozen)).has('t299')).toBe(true);
  });

  it('drops markup', () => {
    expect(searchPlain('见 [记录](../x.md)、`krepi/0.1/F00/T01`<br>**粗体** $x$')).toBe('见 记录、 krepi/0.1/F00/T01 粗体 x');
  });
});
