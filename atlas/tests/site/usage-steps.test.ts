// What 用量统计 says by batch and by phase, of what a task takes, and of the projects' own sessions along the time (src/board/usage-steps.ts, usage-leads.ts;
// koine/0.4/A03/T03 D3-D5): the reasons where there is nothing to say, which tasks the middle one is of, what follows the filters and what does not
// (T04 D1), what of it is Antigravity's (T04 D4, D5), and that a column reads the same as its line.

import { describe, expect, it } from 'vitest';
import { cellsIn, courseOf, isTask, lanesOf, pick, pickBefore, tallyOf, totalsOf, type ReportV2, type Tally, type UsageReport, type UsageSession } from '../../shared/usage/tally.ts';
import { beforeText, laneText, leadsText, leadsTitle, openedAt, readLanes, stepOf, wholeProject, wholeText } from '../../src/board/usage-leads.ts';
import { forView, headText, projectsOf, rowsOf, stretchOf, tableNotes, taskDetail, viewOf, type FactOf, type Standing, type View } from '../../src/board/usage-page.ts';
import { accountName } from '../../src/board/sessions.ts';
import { noBatchText, partsOf, partsText, peersOf, readDot, stagesOf, takenTile, wholeOf } from '../../src/board/usage-steps.ts';
import { h, many, MORE, NOW, reportOf, reviewed, sample, second, session, t, there, wide } from '../fixtures/usage/sample.ts';

const K = 'krepi/0.1/F00', C = 'kalyx/0.2/F03', nameOf = (a: string) => accountName({ name: a, short: a === '账号 3' ? 'gamma' : null });
const tally = tallyOf(sample), lots = tallyOf(many);
const view = (search = '', of = tally): View => viewOf(new URLSearchParams(search), of, () => true);
/** kalyx's F03/T01 is in progress, all else of kalyx is done, F04/T01 since 12-27. */
const factOf: FactOf = id => {
  const standing: Standing = id === `${C}/T01` ? 'active' : id.startsWith('kalyx') || id === `${K}/T00` ? 'done' : id === `${K}/T03` ? 'blocked' : id.includes('F01') ? 'fresh' : 'active';
  return { title: id.slice(-7), number: id.slice(-7), standing, batches: id === `${K}/T03` ? 1 : 0, ...(id === MORE[1] ? { closedAt: '2026-12-27T20:00:00Z' } : id === MORE[2] ? { closedAt: '2026-12-25T20:00:00Z' } : {}) };
};
const detail = (id: string, of: Tally = tally) => taskDetail(of, id)!;
/** What is chosen on the page, of the report. */
const chosen = (v: View, of: Tally = tally) => pick(of, { ...v, ...stretchOf(of, v.range, NOW).span });
/** With other tasks than the report has. */
const but = (report: UsageReport, change: (x: UsageReport['tasks'][number]) => Partial<UsageReport['tasks'][number]>) => tallyOf({ ...report, tasks: report.tasks.map(x => ({ ...x, ...change(x) })) });

describe('by batch and by phase', () => {
  it('gives each batch and each phase its part of the whole task, of all its sessions', () => {
    const batches = partsOf(tally, detail(`${K}/T02`), 'cost', 'batch'), phases = partsOf(tally, detail(`${K}/T02`), 'cost', 'phase');
    expect(batches.map(l => [l.word, l.value, l.share])).toEqual([['开批之前', '$33', '8%'], ['第 1 批', '$251', '58%'], ['第 2 批', '$147', '34%']]);
    expect(phases.map(l => l.word)).toEqual(['开批之前', '开了批，还没写阶段', '实现', '审查', '改正', '等你批准', '写记录']);
    for (const lines of [batches, phases]) expect(lines.reduce((n, l) => n + l.amount.total, 0)).toBeCloseTo(detail(`${K}/T02`).by[0].cost.reduce((a, b) => a + b), 2);
    expect(partsText(tally, batches, false, nameOf)).toBe('第 1 批用得最多，占 58%。约数。');
    expect(partsText(tally, phases, true, nameOf)).toBe('“实现”用得最多，占 34%。约数，是整个任务的，不随时间、来源与账号变。');
  });
  it('says of an account without a reading that there is none', () => {
    const lines = partsOf(tally, detail(`${C}/T01`), 'week', 'batch');
    expect(lines.map(l => [l.word, l.value, l.share])).toEqual([['开批之前', '没有读数', '—'], ['第 1 批', '没有读数', '—'], ['第 2 批', '没有读数', '—']]);
    expect(partsText(tally, lines, false, nameOf)).toBe('约数。');
    // Of one that used two accounts, and one that used a model without a price in one phase: a figure, or that there is none, and never 0%.
    const steps = (...of: [phase: string, cost: number][]) => of.map(([phase, cost]): NonNullable<UsageSession['steps']>[number] => [1, phase, cost, 0, 10, 0]);
    const two = tallyOf(reportOf([
      session({ project: 'koine', task: 'koine/0.4/A01/T01', hours: [[1, 500, 0]], steps: steps(['implementing', 5_000_000]) }),
      session({ project: 'koine', task: 'koine/0.4/A01/T01', account: '账号 3', hours: [[2, 100, 0]], steps: steps(['review', 1_000_000], ['recording', 0]) }),
    ]));
    const parts = (unit: 'cost' | 'week' | 'output') => partsOf(two, detail('koine/0.4/A01/T01', two), unit, 'phase').map(l => [l.word, l.value, l.share]);
    expect(parts('week').map(l => l.slice(1))).toEqual([[expect.stringMatching(/%$/), '100%'], ['没有读数', '—'], ['没有读数', '—']]);
    expect(parts('cost').at(-1)).toEqual(['写记录', '没有折算', '—']);
    expect(parts('output').map(l => l[2])).toEqual(['33%', '33%', '33%']);
  });
  it('has the reviews of Antigravity in the phases in which they were, and says that no product cuts a task', () => {
    const both = tallyOf(wide), of = (unit: 'cost' | 'week') => partsOf(both, detail(`${K}/T02`, both), unit, 'phase'), was = (unit: 'cost' | 'week') => partsOf(tally, detail(`${K}/T02`), unit, 'phase');
    const more = of('cost').map((l, i) => [l.word, Math.round(l.amount.total - was('cost')[i].amount.total)]);
    expect(more.filter(([, v]) => v !== 0)).toEqual([['审查', 14]]);
    // In percent of a week they are those of the one quota alone.
    expect(of('week')).toEqual(was('week'));
    expect(partsText(both, of('cost'), true, nameOf)).toBe('“实现”用得最多，占 33%。约数，是整个任务的，不随时间、产品、来源与账号变。');
  });
  it('has its reason for each task without batches, and none of them is 0', () => {
    const of = (id: string, where = tally) => noBatchText(where, id, factOf(id));
    expect(of(`${K}/T02`)).toBeUndefined();
    expect(of('krepi/0.1/F01/T00')).toBe('还没有开批，用量都在开批之前。');
    expect(of(`${K}/T03`)).toBe('没有批次数据：做过 1 批，台账里没有这几批，例如接入台账以前做的，不知道各用了多少。');
    expect(of(`${K}/T00`)).toBe('没有批次数据：台账里没有它的批，例如接入台账以前做的。');
    // The site has read of a batch that was opened after the report read the ledger.
    expect(noBatchText(tally, `${K}/T03`, { standing: 'active', batches: 1, opened: true })).toBe('没有批次数据：这份数读台账时（12-28 08:00）它还没有开批，下一份里会有。');
    expect(noBatchText(tallyOf({ ...sample, ledgerAt: null }), `${K}/T03`, { standing: 'active', batches: 1, opened: true })).toContain('台账这一次没有读到');
    for (const where of [tallyOf({ ...sample, ledgerAt: null }), but(sample, () => ({ batched: null }))]) expect(of('krepi/0.1/F01/T00', where)).toBe('没有批次数据：台账这一次没有读到，所以各任务的批与阶段都没有。');
  });
});

describe('the stages of all the tasks together', () => {
  const stages = (search = '', of = tally) => { const v = view(search, of); return stagesOf(of, rowsOf(of, chosen(v, of), v, factOf), v, nameOf); };
  it('keeps apart what is of no phase, puts what waits for the owner with the merging, and counts the tasks it has nothing of', () => {
    const { lines, text } = stages()!;
    expect(lines.map(l => [l.key, l.word, l.share])).toEqual([
      ['before', '开批之前', '10%'], ['opened', '开了批，还没写阶段', '13%'], ['implementing', '实现', '38%'], ['review', '审查', '20%'], ['merging', '改正、核对、等合并', '10%'], ['recording', '写记录', '9%'],
    ]);
    expect(lines.reduce((n, l) => n + l.part, 0)).toBeCloseTo(1, 9);
    expect(text).toBe('约数；斜线的一段分不清是哪个阶段；等你批准也算在“等合并”里；另有 5 个任务没有批次数据，不算在内。');
  });
  it('follows the projects, the accounts and the kind of session', () => {
    expect(stages('project=kalyx')!.text).toBe('约数；斜线的一段分不清是哪个阶段。');
    expect(stages('project=kalyx&account=2')!.lines.map(l => l.key)).toEqual(['before', 'implementing', 'merging', 'recording']);
    expect(stages('project=kalyx,kosmo')!.text).toBe('约数；斜线的一段分不清是哪个阶段；另有 1 个任务没有批次数据，不算在内。');
    // The two sides together are the whole, stage by stage.
    const sums = ['', 'source=main', 'source=agents'].map(search => new Map(stages(search)!.lines.map(l => [l.key, l.amount.total])));
    for (const [key, all] of sums[0]) expect((sums[1].get(key) ?? 0) + (sums[2].get(key) ?? 0), key).toBeCloseTo(all, 6);
    expect(stages('unit=week&project=kalyx')!.text).toBe('约数；斜线的一段分不清是哪个阶段，不含 Claude Code 3 · gamma。');
  });
  it('says why there are none, and why not of a part of the time', () => {
    expect(stages('project=kosmo')).toEqual({ lines: [], text: '这 1 个任务都没有批次数据，说不出花在哪个阶段。' });
    expect(stages('', tallyOf({ ...sample, ledgerAt: null }))).toEqual({ lines: [], text: '台账这一次没有读到，说不出花在哪个阶段。' });
    for (const time of ['d7', 'today', 'month', '2026-12-26']) expect(stages(`time=${time}`)).toEqual({ lines: [], text: '选了时间就分不出阶段：阶段只有整个任务的数，没有按小时的。' });
    expect(stages('project=koine')).toBeUndefined();
  });
});

describe('a task that is not there from its beginning', () => {
  it('has one of two reasons, and the table counts each', () => {
    const of = lots, v = view('', of), rows = rowsOf(of, chosen(v, of), v, factOf);
    expect(tableNotes(of, rows, v)[0]).toBe('“从半路算起”的 2 个：1 个先在项目会话里做了一段，那一段算在项目会话里；1 个的会话开在 12-21 00:00 以前，那以前的没有算。');
    expect([`${K}/T00`, MORE[4], `${K}/T02`].map(id => headText(of, id))).toEqual(['开工早于它自己的第一个会话：先在项目会话里做了一段，那一段算在项目会话里。', '它的会话开在 12-21 00:00 以前，那以前的没有算。', '']);
    expect(tableNotes(tally, rowsOf(tally, chosen(view('project=kalyx')), view('project=kalyx'), factOf), view('project=kalyx'))[0]).toMatch(/^活动小时/);
  });
});

describe('what a task takes', () => {
  // Done and whole: F03/T00 of 174, F04/T00 of 40, T01 of 120, T02 of 300 and T03 of 80, the last without a reading of its account.
  const taken = (search: string, of = lots, facts = factOf) => takenTile(of, facts, view(search, of), NOW);
  it('is the middle one of the tasks that were done, of which none began before the report has it', () => {
    expect(wholeOf(lots, factOf, {}, 'cost').tasks.map(x => [x.task, x.total])).toEqual([[`${C}/T00`, 174], [MORE[0], 40], [MORE[1], 120], [MORE[2], 300], [MORE[3], 80]]);
    expect(taken('')).toEqual({ key: 'taken', word: '做完一个任务', value: '$120', note: '从头算起的 5 个，中位数' });
    // With the half ones, the two of krepi and kalyx, it would be another.
    const all = but(many, x => ({ started: x.first }));
    expect(wholeOf(all, factOf, {}, 'cost').tasks).toHaveLength(6); // that of before the report is still not among them
  });
  it('says nothing of fewer than 5, and which ones it leaves out', () => {
    expect(taken('unit=week')).toMatchObject({ value: '—', note: '从头算起又做完的只有 4 个，太少，不算；另有 1 个用过没有读数的账号，不算' });
    expect(taken('', tally)).toMatchObject({ value: '—', note: '从头算起又做完的只有 1 个，太少，不算' });
    expect(taken('account=1')).toMatchObject({ value: '—', note: '从头算起又做完的只有 2 个，太少，不算' });
    expect(taken('account=1,2').note).toBe('从头算起又做完的只有 4 个，太少，不算');
    expect(taken('project=koine')).toMatchObject({ value: '—', note: '没有从头算起又做完的' });
    const vague = but(many, x => (x.task === MORE[0] ? { started: null } : {}));
    expect(taken('', vague).note).toBe('从头算起又做完的只有 4 个，太少，不算；另有 1 个不知道什么时候开工，不算');
  });
  it('leaves out one of which only a review was found, and does not name it either', () => {
    const more = tallyOf({ ...many, tasks: [...many.tasks, { task: `${C}/T02`, first: null, started: '2026-12-25T10:00:00Z', batched: true, active: 0 }] });
    expect([wholeOf(more, factOf, {}, 'cost'), taken('', more)]).toEqual([wholeOf(lots, factOf, {}, 'cost'), taken('')]);
  });
  it('has those that were done in the time that is chosen, by the record that closed them', () => {
    expect(taken('time=2026-12-27')).toMatchObject({ value: '—', note: '这段时间从头算起又做完的只有 1 个，太少，不算' });
    expect(wholeOf(lots, factOf, { from: h(25), to: h(26) }, 'cost').tasks.map(x => [x.task, x.total])).toEqual([[MORE[2], 300]]);
    // All of them, two days ago: what they used before then counts too.
    const done: FactOf = id => ({ ...factOf(id), closedAt: '2026-12-26T20:00:00Z' });
    expect([taken('time=d7', lots, done), taken('time=today', lots, done).note]).toEqual([
      { key: 'taken', word: '做完一个任务', value: '$120', note: '这段时间做完、从头算起的 5 个，中位数；算整个任务，不按时间切' }, '这段时间没有从头算起又做完的',
    ]);
    // Of a time without any figures nobody can say what was done in it.
    for (const time of ['2026-12-29', '2026-12-10']) expect(taken(`time=${time}`, lots, done)).toEqual({ key: 'taken', word: '做完一个任务', value: '—', note: '没有数' });
  });
  /** Of `many`: two that are done were reviewed for $10 and $30, on one Antigravity worked for $60, by an account of which nobody can say how much that is, and of T02 there is a review alone. */
  const its = tallyOf({
    ...many, v: 2, tasks: [...many.tasks, { task: `${C}/T02`, first: null, started: '2026-12-25T10:00:00Z', batched: false, active: 0 }],
    antigravity: {
      ...second.antigravity!, accounts: wide.antigravity!.accounts, sessions: [
        there({ project: 'kalyx', task: MORE[0], hours: [[h(23, 9), 0, 10]] }), there({ project: 'kalyx', task: MORE[1], hours: [[h(24, 9), 0, 30]] }),
        there({ project: 'kalyx', task: MORE[2], work: 'main', account: 'Antigravity 2', hours: [[h(24, 12), 0, 60]] }), there({ project: 'kalyx', task: `${C}/T02`, hours: [[h(25, 9), 0, 4]] }),
      ],
    },
  } satisfies ReportV2);
  it('counts what Antigravity did for one that has sessions of its own, and none of which it is all there is', () => {
    const totals = (product: View['product'], unit: 'cost' | 'week' = 'cost') => { const { tasks, ...left } = wholeOf(forView(its, { product, accounts: [] }), factOf, { product }, unit); return [tasks.map(x => Number(x.total.toFixed(2))), left]; }, none = { blind: 0, free: 0, vague: 0, without: 0 };
    expect([totals('all'), totals('claude'), totals('antigravity')]).toEqual([[[174, 50, 150, 360, 80], none], [[174, 40, 120, 300, 80], none], [[10, 30, 60], { ...none, without: 2 }]]);
    expect([totals('all', 'week'), totals('antigravity', 'week')]).toEqual([totals('claude', 'week'), [[0.83, 2.5], { ...none, without: 2, blind: 1 }]]);
  });
  it('says which part of each task the middle one is of', () => {
    const note = (search: string, of = its) => { const v = view(search, of), { value, note: said } = takenTile(forView(of, v), factOf, v, NOW); return [value, said]; };
    expect([note(''), note('product=claude'), note('product=claude&source=main')]).toEqual([['$150', '从头算起的 5 个，中位数'], ['$120', '从头算起的 5 个，中位数；只算它们用 Claude Code 的部分'], ['$20', '从头算起的 5 个，中位数；只算它们的 Claude Code 的主会话']]);
    expect(note('product=antigravity')).toEqual(['—', '从头算起又做完的只有 3 个，太少，不算；另有 2 个没有用 Antigravity，不算']);
    expect(note('product=antigravity&unit=week')).toEqual(['—', '从头算起又做完的只有 2 个，太少，不算；另有 2 个没有用 Antigravity 的 Gemini 一组，不算；另有 1 个占多少说不准，不算']);
    // Whoever used the account at all is among those of it, by whatever that was: here its reviews, which have no agents.
    expect(wholeOf(its, factOf, { accounts: ['Antigravity 1'], source: 'agents' }, 'cost').tasks.map(x => x.task)).toEqual([MORE[0], MORE[1]]);
    // In percent of a week there is only a part of them, whether that is chosen or not, and whichever account is.
    const read = tallyOf({ ...its.report, accounts: its.report.accounts.map(a => ({ ...a, perPercent: 30 })), sessions: its.report.sessions.map(s => ({ ...s, account: '账号 1' })) } as UsageReport);
    expect(['unit=week', 'unit=week&account=1'].map(s => note(s, read)[1])).toEqual(['从头算起的 5 个，中位数；只算它们用 Claude Code 的部分', '从头算起的 5 个，中位数；只算它们用 Claude Code 的部分；用过这个账号的，不按账号切']);
  });
  it('sets one beside the others with what Antigravity did for each, and none that has only been reviewed', () => {
    const peers = (id: string, unit: 'cost' | 'week' = 'cost') => peersOf(its, id, detail(id, its), factOf, unit, nameOf);
    expect([peers(MORE[0]).dots.map(d => d.total), peers(MORE[0]).text]).toEqual([[50, 80, 150, 174, 360], '是 kalyx 做完的 5 个任务中位数（$150）的 0.3 倍。']);
    expect(peers(`${C}/T02`)).toEqual({ text: '没有查到自己的会话，不拿来比。', note: '', dots: [], me: 0, median: 0 });
  });
  it('has the stages of the one product, and in percent of a week those of the one quota', () => {
    const both = tallyOf(wide), stages = (search: string) => { const v = view(search, both), of = forView(both, v); return stagesOf(of, rowsOf(of, pick(of, v), v, factOf), v, nameOf)!; };
    expect(stages('product=antigravity').lines.map(l => [l.word, l.value])).toEqual([['实现', '$16'], ['审查', '$16']]);
    // The $2 of the review of krino's task are of the other group of models.
    expect(stages('product=antigravity&unit=week').lines.map(l => [l.word, l.value])).toEqual([['实现', '约 1.3%'], ['审查', '约 1.2%']]);
    const sum = (search: string) => stages(search).lines.reduce((n, l) => n + l.amount.total, 0);
    expect(sum('')).toBeCloseTo(sum('product=claude') + sum('product=antigravity'), 6);
    expect(stages('unit=week').lines).toEqual(stages('product=claude&unit=week').lines);
  });
  it('says how each task is counted by what is chosen, the whole of it or all of the one kind of session in it', () => {
    const done: FactOf = id => ({ ...factOf(id), closedAt: '2026-12-26T20:00:00Z' }), one = tallyOf({ ...many, sessions: many.sessions.map(s => ({ ...s, account: '账号 1' })) });
    const note = (search: string) => { const { value, note: said } = taken(search, one, done); return [value === '—', said.replace(/^.*?，中位数/, '')]; };
    expect(['account=1', 'account=1&time=d7', 'source=main&time=d7', 'source=main&account=1', 'source=main&account=1&time=d7'].map(note)).toEqual([
      [false, '；用过这个账号的，算整个任务'], [false, '；用过这个账号的，算整个任务'], [false, '；只算它们的主会话；不按时间切'], [false, '；只算它们的主会话；用过这个账号的，不按账号切'], [false, '；只算它们的主会话；用过这个账号的，不按账号与时间切'],
    ]);
  });
  it('is of the one kind of session that is chosen, without the tasks that used none of it', () => {
    // Of the five the agents used 30, 100, 240, 60 and what F03/T00 has of them.
    const agents = wholeOf(lots, factOf, { source: 'agents' }, 'cost').tasks.map(x => x.total), main = wholeOf(lots, factOf, { source: 'main' }, 'cost').tasks.map(x => x.total);
    expect(agents.map((a, i) => a + main[i])).toEqual([174, 40, 120, 300, 80]);
    expect(taken('source=main')).toMatchObject({ value: '$20', note: '从头算起的 5 个，中位数；只算它们的主会话' });
    const alone = tallyOf({ ...many, sessions: many.sessions.map(s => (s.task === MORE[1] ? { ...s, hours: s.hours.map(([hour, a, , b]): UsageSession['hours'][number] => [hour, a, 0, b, 0]) } : s)) });
    expect(taken('source=agents', alone)).toMatchObject({ value: '—', note: '从头算起又做完的只有 4 个，太少，不算；另有 1 个没有用子代理，不算' });
  });
});

describe('beside the tasks of the project', () => {
  const peers = (id: string, unit: 'cost' | 'week' | 'output' = 'cost', of = lots) => peersOf(of, id, detail(id, of), factOf, unit, nameOf);
  it('has a dot for each that is done and whole, itself among them, and the middle one', () => {
    const { text, note, dots, median, me } = peers(MORE[2]);
    expect(dots.map(d => [d.total, d.own])).toEqual([[40, false], [80, false], [120, false], [174, false], [300, true]]);
    expect([median, me, text, note]).toEqual([120, 300, '是 kalyx 做完的 5 个任务中位数（$120）的 2.5 倍。', '一个点是 kalyx 一个从头算起又做完的任务，共 5 个；实心的是这一个。']);
    expect(readDot(dots[4], 'cost')).toEqual({ title: '这一个：F04/T02', lines: [{ key: 'all', label: '折算金额', value: '$300' }] });
  });
  it('says of one that is half, or not done, that there is more to come', () => {
    expect(peers(MORE[4])).toMatchObject({ text: '是 kalyx 做完的 5 个任务中位数（$120）的 1.7 倍。它从半路算起，实际更多。', note: '一个点是 kalyx 一个从头算起又做完的任务，共 5 个；另加实心的是这一个。' });
    expect(peers(`${C}/T01`).text).toBe('是 kalyx 做完的 5 个任务中位数（$120）的 0.8 倍。它还没做完，会再涨。');
    expect(peers(`${C}/T01`).dots).toHaveLength(6);
  });
  it('is not drawn of fewer than three, nor of one without a figure', () => {
    expect(peers(`${K}/T02`)).toMatchObject({ dots: [], text: 'krepi 还没有从头算起又做完的任务，不拿来比。' });
    expect(peers(`${C}/T01`, 'cost', tally)).toMatchObject({ dots: [], text: 'kalyx 从头算起又做完的只有 1 个，不拿来比。' });
    // Two of them are too few, three are not.
    const only = (...ids: string[]) => but(many, x => (ids.includes(x.task) ? {} : { started: null }));
    expect(peers(`${C}/T00`, 'cost', only(`${C}/T00`, MORE[1]))).toMatchObject({ dots: [], text: expect.stringMatching(/^kalyx 从头算起又做完的只有 2 个，不拿来比；另有 \d 个不知道什么时候开工，不算。$/) });
    expect(peers(`${C}/T00`, 'cost', only(`${C}/T00`, MORE[1], MORE[2])).dots).toHaveLength(3);
    expect(peers(`${C}/T01`, 'week')).toMatchObject({ dots: [], text: '它没有读数，比不了。' });
  });
});

describe("the projects' own sessions along the time", () => {
  const page = (search = '', all = tally) => {
    const v = view(search, all), of = forView(all, v), stretch = stretchOf(of, v.range, NOW), entries = chosen(v, of).filter(e => !isTask(e)), { beside } = totalsOf(of, entries, v.unit), step = stepOf(of, stretch, v), cells = cellsIn(of, stretch.span, step.by);
    const lanes = lanesOf(of, entries, cells, v.unit, projectsOf(of)), course = courseOf(of, entries, cells, v.unit);
    return { v, entries, step, cells, lanes, course, text: leadsText(of, lanes, cells, course, v, nameOf, NOW, beside), title: leadsTitle(lanes, v, beside) };
  };
  it('is by the hour, but for all of more than 7 days, whatever the address says', () => {
    const step = (search: string, of = tally) => page(search, of).step;
    expect(['time=d7', 'time=h24&step=hour', 'time=d7&step=day'].map(s => step(s))).toEqual([{ by: 'hour' }, { by: 'hour' }, { by: 'day' }]); // the 7 days and the hour that is not over
    for (const s of ['', 'step=hour']) expect(step(s)).toEqual({ by: 'day', why: '“全部”有 8 天，按小时画不下，只能按天；要按小时，上面的“时间”选不超过 7 天的。' });
    expect(step('time=month')).toEqual({ by: 'day', why: '这一段有 8 天，按小时画不下，只能按天；要按小时，上面的“时间”选不超过 7 天的。' });
    expect(step('', tallyOf(reportOf([session({ project: 'koine', hours: [[1, 1, 0]] })], { at: t(h(27, 8)), readAt: null })))).toEqual({ by: 'hour' });
  });
  it('has a line for each project with something used, with the same sums as its column', () => {
    for (const search of ['', 'time=d7', 'time=2026-12-21&unit=output', 'project=krepi', 'account=2']) {
      const { lanes, course, cells, v } = page(search);
      course.forEach((all, i) => expect(lanes.reduce((n, l) => n + (l.cells[i]?.total ?? 0), 0)).toBeCloseTo(all?.total ?? 0, 6));
      for (const l of lanes) expect([l.cells, l.before].map(of => of.reduce((n, a) => n + (a?.total ?? 0), 0))).toEqual([expect.closeTo(l.all.total, 6), expect.closeTo(l.early?.total ?? 0, 6)]);
      // A column reads what its lines have.
      const i = course.findIndex(a => a), said = readLanes(tally, cells[i], i, lanes, course, v).lines.map(l => l.key);
      expect(said.filter(k => projectsOf(tally).includes(k))).toEqual(lanes.length > 1 ? lanes.filter(l => l.cells[i]).map(l => l.project) : []);
    }
    expect(page('project=krepi').lanes.map(l => l.project)).toEqual(['krepi']);
    expect(page('time=h24').cells).toHaveLength(25);
  });
  it('says what is mixed in the pale part, and which project has no task', () => {
    const { text, title, lanes, entries, cells } = page();
    expect(title).toBe('5 个项目的项目会话，按时间');
    expect(text).toBe('kalyx 最多，占 33%。画淡的一段（$243，占其中 41%）是各项目开出第一个任务会话之前用的，里面混有做任务的用量，有多少没有查到。不算这一段，最忙的一天是 12-21，$175。子代理用掉 74%。');
    expect(lanes.map(l => laneText(tally, entries, l, cells, 'hour', 'all'))).toEqual(['子代理 71%', '子代理 64%', '子代理 72%', '子代理 80% · 还没有任务', '子代理 81% · 还没有任务 · 立项研究']);
    // By the day, which has no upright line, the time is here.
    expect(lanes.slice(0, 4).map(l => laneText(tally, entries, l, cells, 'day', 'all'))).toEqual(['子代理 71% · 12-22 10:30 起有任务会话', '子代理 64% · 12-24 14:12 起有任务会话', '子代理 72% · 12-21 06:10 起有任务会话', '子代理 80% · 还没有任务']);
    expect(lanes.map(l => openedAt(tally, l.project, cells)?.at)).toEqual(['12-22 10:30', '12-24 14:12', '12-21 06:10', undefined, undefined]);
    // The hour in which it was opened is before it, and the last one that is shown has its line too.
    expect([6, 7].map(to => openedAt(tally, 'kalyx', cellsIn(tally, { from: 0, to }, 'hour')))).toEqual([undefined, { hour: 7, at: '12-21 06:10' }]);
    // Not of a time that the opening is not in, and its pale part is not either.
    const later = page('time=2026-12-26&project=kalyx');
    expect([openedAt(tally, 'kalyx', later.cells), later.text]).toEqual([undefined, '最忙的一个小时从 12-26 11:00 起，$6.5。子代理用掉 68%。']);
  });
  it('names the one project whose sessions are mixed, and the one that had a session for a task before the report begins', () => {
    const of = tallyOf({ ...sample, projects: sample.projects.map(p => (p.project === 'krepi' ? p : { ...p, firstTask: p.project === 'kosmo' ? '2026-12-20T20:00:00Z' : null })) });
    const { text, lanes, entries, cells } = page('', of), kosmo = lanes.find(l => l.project === 'kosmo')!;
    expect(text).toContain('）是 krepi 开出第一个任务会话之前用的');
    expect([laneText(of, entries, kosmo, cells, 'hour', 'all'), openedAt(of, 'kosmo', cells)]).toEqual(['子代理 64% · 一开始就有任务会话', undefined]);
    expect(laneText(of, entries, kosmo, cellsIn(of, { from: 48, to: 72 }, 'hour'), 'hour', 'all')).toBe('子代理 64%');
  });
  it('holds of one project, of none, and of an account without a reading', () => {
    expect(page('project=krepi').title).toBe('krepi 的项目会话');
    expect(page('project=krepi').text).toMatch(/^画淡的一段（\$\d+，占其中 \d+%）是它开出第一个任务会话之前用的/);
    expect(page('project=krepi&time=2026-12-25')).toMatchObject({ lanes: [], text: 'krepi，12-25 没有项目会话的用量。' });
    const blind = tallyOf(reportOf([session({ project: 'koine', account: '账号 3', hours: [[h(27, 9), 1, 1]] }), session({ project: 'koine', hours: [[h(27, 9), 1, 1]] })]));
    expect(page('unit=week&account=3', blind).text).toBe('有用量，但没有读数。');
    expect(page('unit=week', blind).text).toBe('子代理用掉 50%，不含 Claude Code 3 · gamma。');
    const mute = tallyOf(reportOf([{ ...session({ project: 'koine', hours: [[h(27, 9), 1, 1]] }), hours: [[h(27, 9), 10_000, 10_000, 0, 0]] }]));
    expect(page('unit=output', mute).text).toBe('有用量，但没有输出。');
  });
  it('says of one kind of session no part of the agents, which is all or nothing', () => {
    const { v, text, lanes, entries, cells, course } = page('source=main&project=krepi,koine');
    expect([text.includes('子代理'), lanes.map(l => laneText(tally, entries, l, cells, 'hour', v.source)), readLanes(tally, cells[1], 1, lanes, course, v).lines.map(l => l.key)]).toEqual([false, ['', '还没有任务'], ['all', 'before', 'krepi', 'koine']]);
    const blind = tallyOf(reportOf([session({ project: 'koine', account: '账号 3', hours: [[h(27, 9), 1, 1]] }), session({ project: 'koine', hours: [[h(27, 9), 1, 1]] })]));
    expect(page('unit=week&source=agents', blind).text).toBe('这些数不含 Claude Code 3 · gamma。');
  });
  it('says of a stretch that has nothing yet, or never had, that there is no figure', () => {
    expect([page('time=2026-12-10').text, page('time=2026-12-29&project=krepi').text]).toEqual(['12-10 没有数，数从 12-21 起。', '12-29 的数还没有到，数到 12-28 08:03。']);
  });
  it('says what they used before a stretch in which they used nothing', () => {
    const before = (search: string, of = tally) => { const v = view(search, of), stretch = stretchOf(of, v.range, NOW); return beforeText(of, stretch, pickBefore(of, v, stretch.chosen.before!), v, nameOf); };
    expect(['time=2026-12-25&project=krepi', 'time=2026-12-25&project=krepi&unit=output', 'time=2026-12-25&project=krepi&unit=week'].map(s => before(s))).toEqual(['上一时段（12-24 周四）用了 $12。', '上一时段（12-24 周四）用了 12 万输出 token。', '上一时段（12-24 周四）用了约 0.4%。']);
    expect([before('time=2026-12-22&project=kosmo'), before('time=2026-12-29&project=krepi')]).toEqual([undefined, undefined]);
    // Of an account without a reading, and of a stretch before of which the report has a part.
    const blind = tallyOf(reportOf([session({ project: 'koine', account: '账号 3', hours: [[h(21, 9), 1, 1]] }), session({ project: 'koine', hours: [[h(21, 9), 30, 0]] })]));
    expect([before('time=2026-12-22&unit=week', blind), before('time=2026-12-22&unit=week&account=3', blind), before('time=custom&from=2026-12-22T00&to=2026-12-23T24', blind)]).toEqual([
      '上一时段（12-21 周一）用了约 1.0%，不含 Claude Code 3 · gamma。', '上一时段（12-21 周一）没有读数。', '上一时段（12-20 至 12-21，数从 12-21 起）用了 $32。',
    ]);
  });
  it('says of a project what of it is only known to be of that project, and holds where that is all there is', () => {
    const both = tallyOf(wide), only = tallyOf(second), krino = (of: Tally) => { const { lanes, entries, cells, text, title } = page('project=krino', of); return [title, text, laneText(of, entries, lanes[0], cells, 'day', 'all')]; };
    expect(krino(both)).toEqual(['krino 的项目会话', '画淡的一段（$4.0，占其中 57%）是它开出第一个任务会话之前用的，里面混有做任务的用量，有多少没有查到。不算这一段，最忙的一天是 12-26，$2.0。其中 $2.0 是只认得出项目的 Antigravity 审查。子代理用掉 0%。', '子代理 0% · 12-27 09:12 起有任务会话 · 含 Antigravity 审查']);
    expect(krino(only)).toEqual(['krino 的项目会话', '都是只认得出项目的 Antigravity 审查。子代理用掉 0%。', '子代理 0% · 还没有任务 · 只有 Antigravity 审查']);
    // There are as many lines, but not as many projects with such a session.
    expect([page('', only).lanes.length, page('', only).title, page('product=claude', only).title]).toEqual([6, '项目会话，按时间', '5 个项目的项目会话，按时间']);
    const blind = tallyOf({ ...wide, antigravity: { ...wide.antigravity!, sessions: [there({ project: 'krino', account: 'Antigravity 2', hours: [[h(27, 9), 0, 1]] })] } });
    expect(page('product=antigravity&unit=week', blind).text).toBe('有用量，占周额度多少说不准。');
    const v = view('product=antigravity&unit=week&time=2026-12-28', blind), stretch = stretchOf(blind, v.range, NOW), of = forView(blind, v);
    expect(beforeText(of, stretch, pickBefore(of, v, { ...stretch.chosen.before!, until: h(28) }), v, nameOf)).toMatch(/^上一时段（.*）占周额度多少说不准。$/);
  });
  it('has the whole of one project with that, and says that no session of its own was found where there is none', () => {
    const whole = (report: UsageReport, search = '') => { const of = tallyOf(report); return wholeText(of, 'krino', wholeProject(of, 'krino')!, view(search, of)); };
    expect(whole(wide, 'product=claude')).toEqual({ title: 'krino 的项目会话，整段的细账', text: '从 12-21 起的全部，不随时间、产品、来源与账号变。连同 Antigravity 的 1 个会话，认得出是这个项目的，认不出是哪个任务的。活动 1.5 小时，只看它自己的会话，隔 10 分钟以上的空当按 10 分钟算。' });
    expect(whole(second)).toEqual({ title: 'krino 没有查到项目会话', text: '从 12-21 起的全部。只有 Antigravity 的 1 个会话，认得出是这个项目的，认不出是哪个任务的。' });
  });
  it('says by whom a project was reviewed, of each of the two by itself', () => {
    const [own, all] = [reviewed({ ...second, antigravity: null }), reviewed(second)].map(report => {
      const of = tallyOf(report), { lanes, entries, cells, text, title } = page('project=krino', of);
      return [title, text, laneText(of, entries, lanes[0], cells, 'day', 'all'), wholeText(of, 'krino', wholeProject(of, 'krino')!, view('', of)).text];
    });
    expect(own).toEqual(['krino 的项目会话', '都是只认得出项目的 Claude Code 审查。子代理用掉 0%。', '子代理 0% · 还没有任务 · 只有 Claude Code 审查', '从 12-21 起的全部。只有 Claude Code 的 1 个审查，认得出是这个项目的，认不出是哪个任务的。']);
    expect(all).toEqual([
      'krino 的项目会话', '都是只认得出项目的 Claude Code 审查（$2.0）和 Antigravity 审查（$2.0）。子代理用掉 0%。', '子代理 0% · 还没有任务 · 只有 Claude Code 审查和 Antigravity 审查',
      '从 12-21 起的全部。只有 Claude Code 的 1 个审查和 Antigravity 的 1 个会话，认得出是这个项目的，认不出是哪个任务的。',
    ]);
  });
  it('has the whole of one project, whatever is chosen', () => {
    const d = wholeProject(tally, 'koine')!;
    expect([d.sessions.length, wholeProject(tally, 'krino')]).toEqual([1, undefined]);
    expect(wholeText(tally, 'koine', d, view('time=h24'))).toEqual({ title: 'koine 的项目会话，整段的细账', text: '从 12-21 起的全部，不随时间、来源与账号变。活动 10.8 小时，隔 10 分钟以上的空当按 10 分钟算。' });
    const two = tallyOf(reportOf([1, 2].map(n => session({ project: 'koine', hours: [[n, 1, 1]], first: t(n) }))));
    expect(wholeText(two, 'koine', wholeProject(two, 'koine')!, view()).title).toBe('koine 的 2 个项目会话合起来');
  });
});
