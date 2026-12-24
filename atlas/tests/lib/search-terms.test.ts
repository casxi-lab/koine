// Search terms shared by the extractor and the site's index (extractor/lib/search-terms.ts), and
// the search documents built from them (extractor/search.ts).

import { describe, expect, it } from 'vitest';
import type { Criterion, Decision, Entity, HistoryRecord, Project, SearchDoc, Task } from '../../shared/model.ts';
import {
  CJK, compactTerms, PieceChoice, piecesBytes, selectPieces, termPieces, tokenize, unitTerms, utf8Length,
} from '../../extractor/lib/search-terms.ts';
import { buildSearch, buildSearchDocs, RECORD_TEXT, searchPlain, titleOnly } from '../../extractor/search.ts';

const terms = (text: string) => new Set(tokenize(text));

describe('tokens', () => {
  it('splits Latin words and CJK bigrams, a single CJK character is a unigram', () => {
    expect(tokenize('krepi/0.1/F00/T02 的 停止条件')).toEqual(['krepi', '0', '1', 'f00', 't02', '的', '停止', '止条', '条件']);
  });

  it('takes the characters of the blocks named for CJK, and none beside them', () => {
    // First and last of kana, extension A, the unified ideographs, Hangul and the compatibility ideographs.
    const inside = ['\u3040', '\u30FF', '\u3400', '\u4DBF', '\u4E00', '\u9FFF', '\uAC00', '\uD7AF', '\uF900', '\uFAFF'];
    // The neighbours, among them what lies between Hangul and the compatibility ideographs: surrogates and private use.
    const outside = ['\u303F', '\u3100', '\u33FF', '\u4DC0', '\uA000', '\uABFF', '\uD7B0', '\uD800', '\uDFFF', '\uE000', '\uF8FF', '\uFB00'];
    expect(inside.filter(c => !CJK.test(c)).map(c => c.charCodeAt(0).toString(16))).toEqual([]);
    expect(outside.filter(c => CJK.test(c)).map(c => c.charCodeAt(0).toString(16))).toEqual([]);
    // So letters of another script, and those beyond the BMP, are words; compatibility ideographs give bigrams.
    expect(tokenize('\uF900\uF901\uF902 \uA000\uA001\uA002 𝔽₇x \uE000')).toEqual(['\uF900\uF901', '\uF901\uF902', '\uA000\uA001\uA002', '𝔽₇x']);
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

/** `selectPieces` as it was before PieceChoice (koine@32510f131), word for word: the standard for every choice. */
function asItWas(pieces: readonly string[], limit: number, df: (term: string) => number, lead = 0.35): string[] {
  if (piecesBytes(pieces) <= limit) return [...pieces];
  const chars = pieces.map(p => Array.from(p));
  const isRun = chars.map(c => c.length > 1 && CJK.test(c[0]));
  const keep = chars.map((c, i) => new Array<boolean>(isRun[i] ? c.length - 1 : 1).fill(false));
  let bytes = 0;
  let i = 0;
  for (; i < pieces.length; i++) {
    const n = utf8Length(pieces[i]) + (i > 0 ? 1 : 0);
    if (bytes + n > limit * lead) break;
    bytes += n;
    keep[i].fill(true);
  }
  const units: { piece: number; pos: number; df: number; order: number }[] = [];
  for (let j = i; j < pieces.length; j++) {
    if (isRun[j]) for (let k = 0; k + 1 < chars[j].length; k++) units.push({ piece: j, pos: k, df: df(chars[j][k] + chars[j][k + 1]), order: units.length });
    else units.push({ piece: j, pos: 0, df: df(pieces[j]), order: units.length });
  }
  units.sort((a, b) => a.df - b.df || a.order - b.order);
  for (const u of units) {
    let cost: number;
    if (isRun[u.piece]) {
      const k = keep[u.piece];
      const left = u.pos > 0 && k[u.pos - 1], right = u.pos + 1 < k.length && k[u.pos + 1];
      cost = left && right ? -1 : left || right ? 3 : 7;
    } else {
      cost = utf8Length(pieces[u.piece]) + 1;
    }
    if (bytes + cost > limit) continue;
    bytes += cost;
    keep[u.piece][u.pos] = true;
  }
  const out: string[] = [];
  pieces.forEach((p, j) => {
    const k = keep[j];
    if (!isRun[j]) {
      if (k[0]) out.push(p);
      return;
    }
    for (let a = 0; a < k.length; a++) {
      if (!k[a]) continue;
      let b = a;
      while (b + 1 < k.length && k[b + 1]) b++;
      out.push(chars[j].slice(a, b + 2).join(''));
      a = b;
    }
  });
  while (out.length > 0 && piecesBytes(out) > limit) out.pop();
  return out;
}

describe('PieceChoice', () => {
  // A letter beyond the BMP is no CJK character: a word that begins with one is kept or left out whole, whatever follows.
  const cuts: [name: string, text: string, limit: number, dfs: Record<string, number>, want: string][] = [
    ['a letter beyond the BMP', '𝔽 p', 5, { '𝔽': 1, p: 6 }, '𝔽'],
    ['one with a digit', '在 𝔽₇ 上 x⁷ 的根', 16, { '𝔽₇': 1, 上: 2, '的根': 3 }, '在 𝔽₇ 上'],
    ['a word of them over the limit', 'a 𝔽𝔾 b', 8, { '𝔽𝔾': 1 }, 'a b'],
    ['a word with a CJK character in it', 'c 𝔽七 𝔽七ab 八九十', 20, { '七a': 1, '九十': 2 }, 'c 𝔽七 八九十'],
  ];
  it.each(cuts)('cuts %s as before', (_, text, limit, dfs, want) => {
    const pieces = termPieces(text), df = (t: string) => dfs[t] ?? 9;
    expect(asItWas(pieces, limit, df).join(' ')).toBe(want);
    expect(selectPieces(pieces, limit, df).join(' ')).toBe(want);
  });

  it('chooses as before, and again as a new choice does when the dfs have changed', () => {
    let seed = 7;
    const random = (n: number) => Math.floor(((seed = (seed * 48_271) % 2_147_483_647) / 2_147_483_647) * n);
    const cjk = Array.from('计划任务仓库初始化提交记录规格元数据生效审查批准合并时间线索引'), words = ['alpha', 'krepi', 't02', 'é', 'longer', 'x⁷', 't³', '7x', '𝔽'];
    const odd = [...cjk.slice(0, 6), ...Array.from('𝔽𝔾𝕂₇⁷³x7aé々〇\uF900가ꀀ𠀀')];
    const run = (from: readonly string[], n: number) => Array.from({ length: 1 + random(n) }, () => from[random(from.length)]).join('');
    let cut = 0;
    for (let round = 0; round < 80; round++) {
      const text = Array.from({ length: 30 }, () => [() => run(cjk, 8), () => run(cjk, 8), () => run(odd, 6), () => `${words[random(words.length)]}${random(3) > 0 ? random(30) : ''}`][random(4)]()).join(' ');
      const pieces = termPieces(text), limit = 40 + random(120), lead = [0.35, 0, 0.8][round % 3];
      if (piecesBytes(pieces) <= limit) continue;
      cut++;
      const terms = pieces.flatMap(unitTerms);
      // Few values: most terms have the df of others.
      const dfs = new Map(terms.map(t => [t, 1 + random(4)]));
      const choice = new PieceChoice(pieces, limit, lead);
      // Few changes, then many: the last order is sorted on, or dropped.
      for (const changes of [0, 1, 3, 3, 100, 0]) {
        for (let i = 0; i < changes; i++) dfs.set(terms[random(terms.length)], 1 + random(4));
        const want = asItWas(pieces, limit, t => dfs.get(t)!, lead);
        expect(choice.text(place => dfs.get(terms[place])!, () => pieces)).toBe(want.join(' '));
        expect(selectPieces(pieces, limit, t => dfs.get(t)!, lead)).toEqual(want);
      }
    }
    expect(cut).toBeGreaterThan(50);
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

  it('counts the documents of each term as before, whatever the characters', () => {
    // Terms a text is cut by that no text is found by (七a: 七 and ab are), and terms found twice in one text (ab).
    const part = (i: number) => `𝔽七ab${i % 7} ab x⁷ t${i % 11} 𝔽₇𝔾 r${i} 第${String.fromCharCode(0x4e00 + i * 7)}项${String.fromCharCode(0x4e00 + i * 13)}`;
    const docs = Array.from({ length: 12 }, (_, d) => ({ id: `docs/${d}.md`, kind: 'doc' as const, title: `d${d}`, text: Array.from({ length: 120 + d * 9 }, (_x, i) => part(i * (d + 1))).join('；') }));
    const drafts = docs.map(d => termPieces(d.text, [d.id, d.title])), df = new Map<string, number>();
    for (const pieces of drafts) for (const t of new Set(pieces.flatMap(tokenize))) df.set(t, (df.get(t) ?? 0) + 1);
    const want = drafts.map(pieces => asItWas(pieces, 2048, t => df.get(t) ?? 0).join(' '));
    expect(want.filter((text, i) => text !== drafts[i].join(' ')).length).toBeGreaterThan(5);
    expect(buildSearchDocs([], docs).map(d => d.text)).toEqual(want);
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
