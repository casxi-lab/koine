// What 用量统计 says (src/board/usage-page.ts, usage-chart.ts; koine/0.4/A03/T03 D2, T04 D1, D2, D4–D6): the address there and back, the figures as words, what
// is said of the stretch before, of the two products and of the weeks that are not added, how each task stands, the sentences of a report that stands
// still or does not come, and the places of the columns. The page itself is e2e/usage.spec.ts.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HOUR } from '../../shared/usage/forecast.ts';
import { cellsOf, daysOf, isTask, pick, pickBefore, tallyOf, totalsOf, type ReportV1, type ReportV2, type Tally, type UsageReport, type UsageSession } from '../../shared/usage/tally.ts';
import { widthOf } from '../../src/board/quota-lanes.ts';
import { axisOf, barOf, capsOf, cellAt, crossed, dayLabels, hourLabels, middleOf, placeOf, rowOf, stairsOf, ticksOf, tickText, type Frame, type Label } from '../../src/board/usage-chart.ts';
import {
  accountsOf, activeText, amountText, apartText, asideAccounts, asideOf, asideText, bareText, besideLines, besideText, CLEARED, contextText, daysNote, dayText, detailText, detailTiles, facingLine, factsOf, filtersOf, footOf, forView, forWhole, gapText, havingProduct, inState, kindText, leadText, lineNotes, lineOf, missingOf, modelText, namesOf, noBefore, noEnds, notesOf, nothingText,
  noWeekText, opposedOf, overDays, overText, plainAddress, PRICED, PRODUCTS, projectsOf, rangeText, readDay, readText, requestsText, rowsOf, sessionLines, shareText, sortedBy, stretchOf, tableNotes, tableText, taskDetail, tilesOf, timesOf, toggled, tokenRows, tokensText, valueText, viewOf, weeksText, weekText, withView,
  type Row, type Standing, type View,
} from '../../src/board/usage-page.ts';
import { accountName } from '../../src/board/sessions.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { closing, columnsCore, columnsLive } from '../fixtures/board/columns-sample.ts';
import { NOW as BOARD_NOW } from '../fixtures/board/sample.ts';
import { topic } from '../fixtures/sessions/sample.ts';
import { H00, h, NOW, reportOf, reviewed, sample, second, session, stray, t, there, wide } from '../fixtures/usage/sample.ts';

const tally = tallyOf(sample), nameOf = (a: string) => accountName({ name: a, short: a === '账号 3' ? 'gamma' : null });
const known = (id: string) => id === 'krepi/0.1/F00/T02';
const view = (search = '', of = tally): View => viewOf(new URLSearchParams(search), of, known);
/** What the page works out of an address. */
function page(search = '', all = tally) {
  const v = view(search, all), of = forView(all, v), stretch = stretchOf(of, v.range, NOW), entries = pick(of, { ...v, ...stretch.span }), totals = totalsOf(of, entries, v.unit), days = daysOf(of, entries, stretch.cells, v.unit, projectsOf(of));
  return { v, of, stretch, entries, totals, days, aside: asideOf(of, v, stretch.span), lead: leadText(of, v, totals, days, nameOf, NOW), tiles: tilesOf(of, entries, v, stretch.chosen, totals, nameOf) };
}

describe('the address', () => {
  const NOTHING: View = { range: 'all', product: 'all', projects: [], accounts: [], source: 'all', compare: false, unit: 'cost', state: 'all', sort: { key: 'amount', desc: true }, by: 'project' };
  const again = (search: string) => withView(new URLSearchParams(), view(search)).toString();
  it('has nothing of what is not chosen, and everything that is', () => {
    expect(view()).toEqual(NOTHING);
    const full = 'time=custom&from=2026-12-22T09&to=2026-12-24T24&source=agents&project=krepi%2Ckalyx&account=1%2C2&cmp=1&unit=week&state=open&sort=name&by=account&step=hour&task=krepi%2F0.1%2FF00%2FT02';
    expect(view(full)).toEqual({
      range: '2026-12-22T09/2026-12-24T24', product: 'all', source: 'agents', projects: ['krepi', 'kalyx'], accounts: ['账号 1', '账号 2'], compare: true, unit: 'week', state: 'open', sort: { key: 'name', desc: false }, by: 'account', step: 'hour', task: 'krepi/0.1/F00/T02',
    });
    expect(again(full)).toBe(full);
    expect(withView(new URLSearchParams(full), { ...NOTHING, step: undefined, task: undefined }).toString()).toBe('');
  });
  it.each(['today', 'week', 'd7', 'd30', 'month', 'h24', '2026-12-24'])('has a time of one word: %s', time => {
    expect([view(`time=${time}`).range, again(`time=${time}`)]).toEqual([time, `time=${time}`]);
    // The ends of the one before are gone with it.
    expect(withView(new URLSearchParams('time=custom&from=2026-12-22T09&to=2026-12-24T24&unit=week'), { range: time }).toString()).toBe(`time=${time}&unit=week`);
  });
  it('has two ends that someone chose, of which the second may be now, and the end of a day as such', () => {
    expect([again('time=custom&from=2026-12-24T09'), again('time=custom&to=2026-12-26T00&from=2026-12-24T00')]).toEqual(['time=custom&from=2026-12-24T09', 'time=custom&from=2026-12-24T00&to=2026-12-25T24']);
    // From midnight to midnight it is the same as the day, which has one address.
    expect(again('time=custom&from=2026-12-24T00&to=2026-12-24T24')).toBe('time=2026-12-24');
  });
  it('is one for each choice, in whatever order that was made, and without what is not known', () => {
    const plain = (search: string) => { const params = new URLSearchParams(search); return plainAddress(params, viewOf(params, tally, known)).toString(); };
    expect(['unit=week&time=d7&project=kalyx,krepi,krepi', 'project=krepi,nobody,kalyx&time=d7&unit=week&cmp=0&source=all'].map(plain)).toEqual(Array(2).fill('time=d7&project=krepi%2Ckalyx&unit=week'));
    expect(plain('task=krepi/0.1/F99/T99&step=week&account=')).toBe('');
    const all = accountsOf(tally).map(a => a.slice(-1)).join(',');
    expect([all, plain(`account=${all}`)]).toEqual(['1,2,3', '']);
  });
  it('is read as it was written before several could be chosen', () => {
    expect(view('time=d7&project=krepi&account=2&unit=output')).toEqual({ ...NOTHING, range: 'd7', projects: ['krepi'], accounts: ['账号 2'], unit: 'output' });
    // A day that the report does not have is a day all the same, and the page says that there is nothing of it.
    expect(view('time=2026-12-10').range).toBe('2026-12-10');
  });
  it('has a product, and the accounts of that one alone, where the report has something of Antigravity', () => {
    const both = tallyOf(wide), of = (search: string, on = both) => { const params = new URLSearchParams(search), v = viewOf(params, on, known); return [v.product, v.accounts, plainAddress(params, v).toString()]; };
    expect(of('product=antigravity&account=a1&unit=week')).toEqual(['antigravity', ['Antigravity 1'], 'product=antigravity&account=a1&unit=week']);
    expect(of('account=a2,2,a1')).toEqual(['all', ['账号 2', 'Antigravity 1', 'Antigravity 2'], 'account=2%2Ca1%2Ca2']);
    expect(of('source=main&product=claude&time=d7')).toEqual(['claude', [], 'time=d7&product=claude&source=main']);
    // One that is of the other product is none of it; all of a product are the same as none of them.
    expect(of('product=claude&account=a1,2')).toEqual(['claude', ['账号 2'], 'product=claude&account=2']);
    expect(of('product=antigravity&account=1,a1,a2')).toEqual(['antigravity', [], 'product=antigravity']);
    expect([of('product=both&account=a7'), of('product=all')]).toEqual(Array(2).fill(['all', [], '']));
    // Without a session of Antigravity there is no such choice.
    for (const report of [sample, { ...second, antigravity: null }, { ...second, antigravity: { ...second.antigravity!, sessions: [] } }]) expect(of('product=antigravity&account=a1,2', tallyOf(report))).toEqual(['all', ['账号 2'], 'account=2']);
  });
  it('keeps what is not its own', () => {
    expect(withView(new URLSearchParams('theme=dark&time=h24&asof=2026-12-01'), { range: 'all', unit: 'output' }).toString()).toBe('theme=dark&asof=2026-12-01&unit=output');
  });
  it('takes what it does not know for not chosen', () => {
    expect(view('time=2026-02-30&project=nobody&account=7&source=both&cmp=yes&unit=euro&state=x&sort=-x&by=day&step=week&task=krepi/0.1/F99/T99')).toEqual(NOTHING);
    for (const ends of ['', '&from=2026-12-24', '&from=2026-12-24T09&to=2026-12-24T09', '&from=2026-12-24T09&to=2026-12-23T09', '&from=2026-12-24T09&to=x', '&to=2026-12-24T09']) expect([ends, view(`time=custom${ends}`)]).toEqual([ends, NOTHING]);
    expect([view('time=3').range, view('sort=-batches').sort]).toEqual(['all', { key: 'batches', desc: true }]);
  });
  it('turns an order round, and begins with the words up and the numbers down', () => {
    const { sort } = view();
    expect([sortedBy(sort, 'amount'), sortedBy(sort, 'hours'), sortedBy(sort, 'state')]).toEqual([{ key: 'amount', desc: false }, { key: 'hours', desc: true }, { key: 'state', desc: false }]);
  });
});

describe('the filters', () => {
  it('has one of several more or less after a click, in the order of all, and all of them are none', () => {
    const all = ['a', 'b', 'c'];
    expect([toggled(all, [], 'c'), toggled(all, ['c'], 'a'), toggled(all, ['a', 'c'], 'a'), toggled(all, ['a', 'c'], 'b'), toggled(['a'], [], 'a')]).toEqual([['c'], ['a', 'c'], ['c'], [], ['a']]);
  });
  it('have the accounts of one product after another is chosen, and count that as one of them', () => {
    const both = tallyOf(wide), v = view('account=2,a1&source=main', both), of = (product: View['product'], from = v) => ({ ...from, ...havingProduct(both, product, from) });
    expect(PRODUCTS.map(p => [of(p).accounts, filtersOf(of(p))])).toEqual([[['账号 2', 'Antigravity 1'], 2], [['账号 2'], 3], [['Antigravity 1'], 3]]);
    expect(of('antigravity', of('claude')).accounts).toEqual([]);
    expect(PRODUCTS.map(p => accountsOf(both, p))).toEqual([['账号 1', '账号 2', '账号 3', 'Antigravity 1', 'Antigravity 2'], ['账号 1', '账号 2', '账号 3'], ['Antigravity 1', 'Antigravity 2']]);
    expect(withView(new URLSearchParams('time=d7'), { ...of('claude'), ...CLEARED }).toString()).toBe('');
  });
  it('are counted by kind, and taken away together without the time, the unit or the comparison', () => {
    const full = view('time=d7&source=main&project=krepi,kalyx&account=2&cmp=1&unit=week');
    expect([filtersOf(full), filtersOf(view('time=d7&unit=week&cmp=1')), withView(new URLSearchParams(), { ...full, ...CLEARED }).toString()]).toEqual([3, 0, 'time=d7&cmp=1&unit=week']);
  });
  it('has the times in one order, each with where it begins, and the old one only while it is chosen', () => {
    const list = (range: string) => timesOf(tally, range, NOW).map(o => `${o.label} ${o.note}`);
    expect(list('all')).toEqual(['今天 12-28 至现在', '本周 12-28 至现在', '7 天 12-21 08:00 至现在', '30 天 11-28 08:00 至现在', '本月 12-01 至现在', '全部 12-21 至现在', '自定义 自己选开始和结束']);
    expect([list('h24')[0], list('h24').length, list('2026-12-24').at(-1), list('2026-12-28').at(-1)]).toEqual(['近 24 小时 12-27 08:00 至现在', 8, '自定义 12-24 周四', '自定义 12-28 周一']);
  });
  it('says what is no time of one’s own', () => {
    const { clock } = stretchOf(tally, 'all', NOW), why = (from: string, to?: string) => noEnds(from, to, clock);
    expect([why('2026-12-24T09', '2026-12-24T10'), why('2026-12-24T09'), why('2026-12-29T09', '2026-12-29T10')]).toEqual([undefined, undefined, undefined]);
    expect([why('T09', '2026-12-24T10'), why('2026-12-24T09', 'T10'), why('2026-12-24T09', '2026-12-24T09'), why('2026-12-24T10', '2026-12-24T09'), why('2026-12-28T09')]).toEqual(['日期没有写全', '日期没有写全', '起要早于止', '起要早于止', '起要早于现在']);
  });
  it('call a day today only on that day', () => {
    expect(['2026-12-28', '2026-12-27', '2026-12-26'].map(d => dayText(d, NOW))).toEqual(['今天', '昨天', '12-26']);
    expect(dayText('2026-12-28', Date.parse('2026-12-29T08:01:00Z'))).toBe('昨天'); // a minute into the next day in Los Angeles
  });
  it('draws less than two days by the hour', () => {
    const by = (range: string) => { const s = stretchOf(tally, range, NOW); return [s.by, s.cells.length]; };
    expect(['today', 'h24', '2026-12-24', '2026-12-24T01/2026-12-26T00', '2026-12-24T00/2026-12-25T24', 'd7', 'd30', '2026-12-10', '2026-12-29'].map(by)).toEqual([
      ['hour', 9], ['hour', 25], ['hour', 24], ['hour', 47], ['day', 2], ['day', 8], ['day', 8], ['hour', 0], ['hour', 0],
    ]);
    // By how long it is and not by how much of it the report has; and one that goes on beyond now is as long as what is over of it.
    expect(['2026-12-14T08/2026-12-21T08', '2026-12-28T00/2026-12-31T24', '2026-12-26T09/', '2026-12-26T08/'].map(by)).toEqual([['day', 1], ['hour', 9], ['hour', 48], ['day', 3]]);
  });
});

it('writes a figure in its unit', () => {
  expect([0, 0.04, 0.05, 9.94, 9.96, 2345.4].map(v => valueText(v, 'cost'))).toEqual(['$0', '不到 $0.1', '$0.1', '$9.9', '$10', '$2,345']);
  expect([0, 0.04, 6.04, 12.4, 99.4, 99.6, 232].map(v => valueText(v, 'week'))).toEqual(['0%', '不到 0.1%', '约 6.0%', '约 12%', '约 99%', '约 1 个号', '约 2.3 个号']);
  expect([0, 812, 13_400, 5_670_000, 234_000_000].map(v => valueText(v, 'output'))).toEqual(['0', '812', '1.3 万', '567 万', '2.34 亿']);
  expect([weeksText(0.01), weeksText(31.2), weeksText(100), weeksText(232)]).toEqual(['约占一个号一周额度的 0.1% 不到', '约占一个号一周额度的 31%', '约合 1 个号用满一周', '约合 2.3 个号各用满一周']);
  const amount = (total: number, unread: string[] = []) => ({ main: total, agents: 0, total, unread });
  expect([amountText(undefined, 'cost'), amountText(amount(0), 'cost'), amountText(amount(0, ['账号 3']), 'week'), amountText(amount(3, ['账号 3']), 'week')]).toEqual(['没有', '没有折算', '没有读数', '约 3.0%']);
  expect([[1, 1], [999, 1000], [37, 100], [3, 1000], [0, 5], [0, 0]].map(([a, b]) => shareText(a, b))).toEqual(['100%', '99% 以上', '37%', '不到 1%', '0%', undefined]);
  expect(['claude-opus-5-6', 'claude-opus-5-6-fast', 'claude-haiku-5-5-20261001', 'claude-sonnet-5', 'gemini-4-neon', 'gemini-4-neon-control', 'other', 'gpt-x'].map(modelText)).toEqual(['Opus 5.6', 'Opus 5.6 fast', 'Haiku 5.5', 'Sonnet 5', 'Gemini 4 Neon', 'Gemini 4 Neon Control', '别的模型', 'gpt-x']);
});

describe('what is said of all of it', () => {
  it('has the shares without the time before the first sessions for tasks', () => {
    expect(page().lead).toBe('从 12-21 起一共 $1,428。krepi、kalyx、kosmo 在开出第一个任务会话之前，任务也在项目会话里做，两种分不开；不算那一段（$243，项目会话里占 41%），任务会话占 71%，项目会话占 29%。12-21 用得最多，占 39%；项目里 krepi 最多，占 49%。');
    expect(page('time=h24').lead).toBe('近 24 小时一共 $49。任务会话占 33%，项目会话占 67%。项目里 koine 最多，占 61%。');
    expect(page('time=2026-12-21&project=krepi').lead).toBe('krepi，12-21 一共 $133。都是项目会话；krepi 在开出第一个任务会话之前，任务也在项目会话里做，两种分不开。');
  });
  it('holds for one project, one day, one account, one kind and nothing', () => {
    expect(page('project=koine').lead).toBe('koine，从 12-21 起一共 $76。都是项目会话。12-22 用得最多，占 61%。');
    expect(page('time=2026-12-28').lead).toBe('今天到 08:03 为止一共 $8.5。都是任务会话。');
    expect(page('time=2026-12-28&project=koine').lead).toBe('koine，今天到 08:03 为止没有用量。');
    expect(page('unit=output&account=3').lead).toBe('Claude Code 3 · gamma，从 12-21 起一共 108 万输出 token。都是任务会话。');
  });
  it('names each kind of time, what is chosen of several, and which kind of session it is of', () => {
    const begin = (search: string) => page(search).lead.split(/一共|没有用量/)[0];
    expect(['time=today', 'time=week', 'time=d7', 'time=custom&from=2026-12-24T09', 'time=custom&from=2026-12-24T00&to=2026-12-25T24'].map(begin)).toEqual(['今天到 08:03 为止', '本周', '近 7 天', '12-24 09:00 至现在', '12-24 至 12-25 ']);
    expect(['project=krepi,kalyx&account=1,2&time=d7', 'project=krepi,kalyx,kosmo,koine', 'source=main&time=d7', 'source=agents&project=krepi'].map(begin)).toEqual([
      'krepi、kalyx，Claude Code 1、Claude Code 2，近 7 天', '4 个项目，从 12-21 起', '只算主会话，近 7 天', 'krepi，只算子代理，从 12-21 起',
    ]);
  });
  it('says where the time begins before the report, ends before it, or has not come yet', () => {
    expect([page('time=month').lead.split('一共')[0], page('time=d30').lead.split('一共')[0]]).toEqual(['本月（数从 12-21 起）', '近 30 天（数从 12-21 起）']);
    expect(page('time=2026-12-10').lead).toBe('12-10 没有数，数从 12-21 起。');
    expect(page('time=2026-12-29').lead).toBe('12-29 的数还没有到，数到 12-28 08:03。');
    // Ten minutes into Monday, with a report of Sunday.
    const sunday = tallyOf({ ...reportOf([session({ project: 'krepi', hours: [[h(27, 23), 1, 0]] })]), at: t(h(27, 23.9)), readAt: t(h(27, 23.9)) }), later = Date.parse(t(h(28, 0.2)));
    const said = (range: string) => leadText(sunday, { ...view(), range }, totalsOf(sunday, [], 'cost'), [], nameOf, later);
    expect([said('today'), said('week'), said('2026-12-28')]).toEqual(['今天的数还没有到，数到 12-27 23:54。', '本周的数还没有到，数到 12-27 23:54。', '今天的数还没有到，数到 12-27 23:54。']);
  });
  it('has no figure, and not nothing, in the cells of a time that has none yet, or never had', () => {
    const none = (word: string) => expect.objectContaining({ word, value: '—', note: '没有数' });
    for (const search of ['time=2026-12-29', 'time=2026-12-10', 'time=2026-11-01&source=agents&unit=week']) expect([search, page(search).tiles]).toEqual([search, ['一共', '任务会话', '项目会话', '其中子代理占'].map(none)]);
    // Of a time that is there, but in which nothing was used, that is what they say.
    expect(page('time=today&project=koine').tiles.map(x => `${x.value} ${x.note}`)).toEqual(['没有 ', '没有 没有用量', '没有 没有用量', '— 没有用量']);
  });
  it('counts one kind of session alone, of which the agents have no part', () => {
    const { tiles, totals } = page('source=agents'), both = page();
    expect([tiles[0].value, tiles[3]]).toEqual(['$1,119', { key: 'agents', word: '其中子代理占', value: '—', note: '只算子代理' }]);
    expect(totals.all!.total + page('source=main').totals.all!.total).toBeCloseTo(both.totals.all!.total, 6);
    expect(page('source=main').tiles[3]).toMatchObject({ value: '—', note: '只算主会话' });
  });
  it('says of an account without a reading that there is none, and never 0', () => {
    expect(page('unit=week').lead).toMatch(/^从 12-21 起一共约占一个号一周额度的 35%。.*。不含 Claude Code 3 · gamma，它没有折合的数。$/);
    expect(page('unit=week&account=3').lead).toBe('Claude Code 3 · gamma，从 12-21 起有用量，说不出占周额度多少：Claude Code 3 · gamma 没有折合的数。');
    expect(page('unit=week').tiles[0]).toMatchObject({ value: '约 35%', note: '一个号用满一周是 100%，不含 Claude Code 3 · gamma' });
    expect(page('unit=week&account=3').tiles.map(x => x.value)).toEqual(['没有读数', '没有读数', '没有', '—']);
    expect([page('unit=week&account=3'), page('time=2026-12-28&project=koine')].map(p => p.tiles[3].note)).toEqual(['没有读数', '没有用量']);
    const { days } = page('unit=week&account=3'), used = days.find(d => d.tasks.length > 0)!;
    expect([kindText(days, 'tasks', 'week'), kindText(days, 'leads', 'week'), readDay(tally, used, 'tasks', 'week').lines.map(l => l.value)]).toEqual(['没有读数', '没有', ['没有读数', '没有读数']]);
    const none = tallyOf({ ...sample, accounts: sample.accounts.map(a => ({ ...a, perPercent: null })) });
    expect(page('', none).tiles[0]).toMatchObject({ value: '$1,428', note: '占周额度多少没有读数' });
    expect(footOf(none, nameOf).find(l => l.word === '占周额度')!.text).toBe('要照每个账号每用掉 1% 折合多少金额换算，现在没有折合的数，说不出来。');
  });
  it('has no shares where it cannot say how much one of the two kinds used', () => {
    const task = (account: string) => session({ project: 'kyklo', task: 'kyklo/0.1/F00/T00', account, hours: [[30, 1, 1]] }), lead = (account: string, hour = 40) => session({ project: 'kyklo', account, hours: [[hour, 1, 1]] });
    const said = (...of: Parameters<typeof reportOf>[0]) => { const { lead: text, tiles } = page('unit=week', tallyOf(reportOf(of))); return [text, tiles[1].note, tiles[2].note]; };
    expect(said(task('账号 3'), lead('账号 1'))).toEqual(['从 12-21 起一共约占一个号一周额度的 0.1%。任务会话没有读数。不含 Claude Code 3 · gamma，它没有折合的数。', '1 个任务', '1 个项目，开过 1 个会话']);
    expect(said(task('账号 1'), lead('账号 3'))).toEqual(['从 12-21 起一共约占一个号一周额度的 0.1%。项目会话没有读数。不含 Claude Code 3 · gamma，它没有折合的数。', '1 个任务', '1 个项目，开过 1 个会话']);
    // The project's session before its first task is known, the one after it is not.
    expect(said(task('账号 1'), lead('账号 2', 3), lead('账号 3'))[0]).toContain('。项目会话后来的一段没有读数；kyklo 在开出第一个任务会话之前，任务也在项目会话里做，两种分不开。');
    const free = session({ project: 'kyklo', task: 'kyklo/0.1/F00/T00', hours: [[30, 0, 0]] });
    expect(page('', tallyOf(reportOf([free, lead('账号 1')]))).lead).toBe('从 12-21 起一共 $2.0。任务会话没有折算。');
  });
  it('says of what has no price that it was not converted', () => {
    const free = tallyOf(reportOf([session({ project: 'krepi', hours: [[2, 0, 0]], requests: [4, 0] })]));
    expect([page('', free).lead, page('', free).tiles[0].value, page('', free).tiles[3].note]).toEqual(['从 12-21 起有用量，但没有折算：用到的模型没有价。', '没有折算', '没有折算']);
  });
  it('writes a small output with its unit, and has no kinds of an output of nothing', () => {
    const of = (main: number, project = 'krepi') => session({ project, hours: [[2, main, 0]] });
    expect(page('unit=output', tallyOf(reportOf([of(0.7)]))).lead).toBe('从 12-21 起一共 6,300 输出 token。都是项目会话。');
    const none = page('unit=output', tallyOf(reportOf([of(0), { ...of(0), task: 'krepi/0.1/F00/T00' }])));
    expect([none.lead, none.tiles[0].value, none.tiles[3].note]).toEqual(['从 12-21 起一共 0 输出 token。', '0', '没有输出']);
  });
  it('explains the charts by what is in them', () => {
    const note = (search: string) => { const { stretch, days } = page(search); return daysNote(tally, stretch, days); };
    expect(note('')).toBe('两张图用同一把尺，颜色是项目；12-28 只到 08:03；画淡的一段：这个项目开出第一个任务会话之前，任务也在项目会话里做。');
    expect(note('time=d7&project=koine')).toBe('两张图用同一把尺，颜色是项目；12-21 从 08:00 算起；12-28 只到 08:03。');
    expect(note('time=month&project=koine')).toBe('两张图用同一把尺，颜色是项目；数从 12-21 起，以前的没有画；12-28 只到 08:03。');
    expect(note('time=today')).toBe('两张图用同一把尺，颜色是项目；最后一根只到 08:03。');
    expect(note('time=2026-12-22&project=koine')).toBe('两张图用同一把尺，颜色是项目。');
  });
});

describe('the stretch before', () => {
  /** The three cells and the first chart as the page has them. */
  const compared = (search: string, of: Tally = tally, now = NOW) => {
    const v = viewOf(new URLSearchParams(search), of, known), stretch = stretchOf(of, v.range, now), before = stretch.chosen.before!, entries = pick(of, { ...v, ...stretch.span }), earlier = pickBefore(of, v, before);
    const tiles = tilesOf(of, entries, v, stretch.chosen, totalsOf(of, entries, v.unit), nameOf, totalsOf(of, earlier, v.unit));
    return { v, stretch, tiles, earlier, against: (task: boolean) => opposedOf(of, earlier, before, stretch.cells, v.unit, e => isTask(e) === task), said: tiles.slice(0, 3).map(x => `${x.change!.up === undefined ? '' : x.change!.up ? '↑ ' : '↓ '}${x.change!.text}`) };
  };
  /** So much on 12-23, and on 12-24 so much. */
  const two = (then: number, now: number) => compared('time=2026-12-24', tallyOf(reportOf([session({ project: 'krepi', task: 'krepi/0.1/F00/T00', hours: [[h(23, 5), then, 0], [h(24, 5), now, 0]] })]))).said[0];
  it('has more, less or as much in the same words', () => {
    expect([two(100, 120), two(100, 80), two(100, 100.4), two(100, 99.6), two(100, 100.6)]).toEqual([
      '↑ 20%，上一时段 $100', '↓ 20%，上一时段 $100', '持平，上一时段 $100', '持平，上一时段 $100', '↑ 1%，上一时段 $100',
    ]);
    // Up to ten times it is a percent; and less than all of it is not all.
    expect([two(10, 99), two(10, 100), two(10, 123), two(1000, 1)]).toEqual(['↑ 890%，上一时段 $10', '↑ 10 倍，上一时段 $10', '↑ 12 倍，上一时段 $10', '↓ 99% 以上，上一时段 $1,000']);
    expect(compared('time=2026-12-24').said).toEqual(['↓ 58%，上一时段 $383', '↓ 56%，上一时段 $330', '↓ 70%，上一时段 $53']);
  });
  it('is not compared where there is nothing, or not all of it, to compare with', () => {
    // Of the tasks nothing was used then, and of the projects' own sessions nothing now.
    expect(compared('time=today').said.slice(1)).toEqual(['上一时段没有记录', '↓ 100%，上一时段 $0.2']);
    expect(new Set(compared('time=d7').said)).toEqual(new Set(['上一时段的数不全（从 12-21 起才有），不算涨跌']));
    expect(new Set(compared('time=month').said)).toEqual(new Set(['数从 12-21 起，不算涨跌']));
    expect(new Set(compared('time=2026-12-29').said)).toEqual(new Set(['还没有数，不算涨跌']));
    // Nothing was used in either of them.
    expect(compared('time=2026-12-28&project=kyklo').said).toEqual(Array(3).fill('上一时段没有记录'));
  });
  it('is not compared in a unit in which nobody can say how much one of the two is', () => {
    expect(two(0, 5)).toBe('上一时段没有折算，不算涨跌');
    expect(two(5, 0)).toBe('这一段没有折算，不算涨跌');
    expect(compared('time=2026-12-27&unit=week').said).toEqual(['↑ 168%，上一时段约 0.3%，都不含 Claude Code 3 · gamma', '上一时段没有读数，不算涨跌', expect.stringMatching(/^↑ 89%，上一时段约 0\.3%$/)]);
    expect(compared('time=2026-12-26&unit=week&account=3').said.slice(0, 2)).toEqual(['上一时段没有记录', '上一时段没有记录']);
    // An account without a reading is named, whichever of the two it was used in.
    const used = (account: string, ...days: number[]) => session({ project: 'koine', account, hours: days.map(d => [h(d, 9), 30, 0]) }), of = (...days: number[]) => compared('time=2026-12-24&unit=week', tallyOf(reportOf([used('账号 1', 23, 24), used('账号 3', ...days)]))).said[0];
    expect([of(24), of(23), of(22)]).toEqual(['持平，上一时段约 1.0%，都不含 Claude Code 3 · gamma', '持平，上一时段约 1.0%，都不含 Claude Code 3 · gamma', '持平，上一时段约 1.0%']);
  });
  it('says why it cannot be chosen', () => {
    const why = (range: string) => noBefore(stretchOf(tally, range, NOW).chosen);
    expect([why('all'), why('d7'), why('2026-12-29T00/2026-12-30T24'), why('2026-12-29T00/')]).toEqual(['“全部”没有上一时段可比', undefined, undefined, '这一段还没有开始，没有上一时段可比']);
  });
  it('is a line with the same figures as the readings, which breaks off where nothing is known', () => {
    const { stretch, against, earlier } = compared('time=custom&from=2026-12-24T09'), leads = against(false), line = lineOf(leads)!;
    expect(line).toEqual([undefined, ...Array(4).fill(expect.any(Number))]);
    const read = stretch.cells.map((_, i) => facingLine(tally, leads, i, stretch.by, 'cost', stretch.clock));
    expect(read.map(l => l.value)).toEqual(['没有数', ...line.slice(1).map(v => (v === 0 ? '没有' : valueText(v!, 'cost')))]);
    expect(read.map(l => l.label)).toEqual(['上一时段', '上一时段 12-21', '上一时段 12-22', '上一时段 12-23', '上一时段 12-24']);
    // By hours that are no whole days, each day stands against a part of two.
    const odd = compared('time=custom&from=2026-12-23T00');
    expect(facingLine(tally, odd.against(false), 4, 'day', 'cost', odd.stretch.clock).label).toBe('上一时段 12-21 15:00 至 12-22 15:00');
    expect(lineNotes(tally, stretch, leads, 'day')).toEqual({ when: '12-20 09:00 至 12-24 08:03', drawn: true, notes: ['数从 12-21 起，以前的没有线', '它的最后一个小时按比例折算，是约数'] });
    // The lines of the two kinds are all there is of it.
    const sum = [...line, ...lineOf(against(true))!].reduce<number>((n, v) => n + (v ?? 0), 0), all = earlier.reduce((n, e) => n + e.cost[0] + e.cost[1], 0) / 10_000;
    expect([sum, stairsOf({ width: 240, left: 40, top: 20, high: 100, cells: 5, max: 200 }, [undefined, 100, 50, undefined, 0])]).toEqual([expect.closeTo(all, 6), 'M80,70H120V95H160M200,120H240']);
  });
  it('stands beside each hour of a day, the one that is not over with a part of its own', () => {
    const { stretch, against } = compared('time=today'), read = (cell: number) => facingLine(tally, against(false), cell, stretch.by, 'cost', stretch.clock);
    expect([read(0), read(8).label]).toEqual([{ key: 'previous', label: '上一时段 12-27 00:00', value: '没有' }, '上一时段 12-27 08:00']);
    expect(lineNotes(tally, stretch, against(false), 'hour')).toEqual({ when: '12-27 00:00 至 08:03', drawn: true, notes: ['它的最后一个小时按比例折算，是约数'] });
    expect(lineNotes(tally, compared('time=2026-12-24').stretch, against(false), 'hour')).toEqual({ when: '12-23 周三', drawn: true, notes: [] });
  });
  it('is no line at all where nothing is known of any cell', () => {
    const { stretch, against } = compared('time=2026-12-21');
    expect([lineOf(against(false)), lineNotes(tally, stretch, against(false), 'hour')]).toEqual([undefined, { when: '12-20 周日', drawn: false, notes: ['数从 12-21 起，上一时段没有数，没有线'] }]);
  });
  it('writes the days of a longer month beside the chart, and says which ones a shorter one does not have', () => {
    const FROM = '2027-01-29T08:00:00Z', at = '2027-05-10T16:14:00Z', hour = (day: string) => Math.round((Date.parse(`${day}T19:00:00Z`) - Date.parse(FROM)) / HOUR);
    const months = tallyOf({ ...reportOf([session({ project: 'krepi', hours: [['2027-02-28', 7], ['2027-03-30', 5], ['2027-03-31', 11], ['2027-04-30', 9]].map(([day, n]): [number, number, number] => [hour(day as string), n as number, 0]) })]), from: FROM, at, readAt: at });
    const of = (month: string, last: number) => { const { stretch, against } = compared(`time=custom&from=${month}-01T00&to=${month}-${last}T24`, months, Date.parse(at)), leads = against(false); return { stretch, leads, line: lineOf(leads)!, notes: lineNotes(months, stretch, leads, 'day') }; };
    const april = of('2027-04', 30), march = of('2027-03', 31);
    expect([april.line.at(-1), overDays(april.stretch), overText(april.stretch, april.leads, 'cost'), april.notes]).toEqual([5, '03-31', '$11', { when: '3 月', drawn: true, notes: [] }]);
    expect([march.line.slice(-4), overDays(march.stretch), march.notes?.notes]).toEqual([[7, undefined, undefined, undefined], undefined, ['上月没有对应的 3 天，线在那里断开']]);
    expect(facingLine(months, march.leads, 30, 'day', 'cost', march.stretch.clock)).toEqual({ key: 'previous', label: '上一时段', value: '没有这一天' });
  });
});

describe('how a task stands', () => {
  // T01 of kosmo is as not begun in the bundle, and the record of its first batch is merged.
  const batch = { ...closing('kosmo/0.1/F00/T01', '2026-12-24T03:00:00Z', 'progress/history/kosmo/2026-12-23-f00-t01-batch2.md'), recordKind: 'batch', closes: false, batch: 2 };
  const atlas = buildAtlas({ ...columnsCore, entities: [...columnsCore.entities, batch] } as unknown as typeof columnsCore), of = factsOf(atlas, columnsLive(), BOARD_NOW);
  it.each<[string, Standing, number]>([
    ['krepi/0.1/F00/T02', 'yours', 1], ['koine/0.4/A01/T01', 'active', 2], ['krepi/0.1/F00/T03', 'yours', 1], ['kosmo/0.1/F00/T03', 'blocked', 0], ['koine/0.4/A00/T00', 'done', 0], ['kosmo/0.1/F00/T05', 'done', 0],
    ['kosmo/0.1/F00/T01', 'late', 2], ['kosmo/0.1/F00/T04', 'blocked', 0], ['koine/0.4/A01/T00', 'fresh', 0], ['krino/0.1/F00/T00', 'unknown', 0],
  ])('%s: %s', (id, standing, batches) => expect(of(id)).toMatchObject({ standing, batches }));
  it('has a batch in the ledger as the site reads it now, not by its records alone', () => {
    expect(['koine/0.4/A01/T01', 'kosmo/0.1/F00/T01', 'krino/0.1/F00/T00'].map(id => of(id).opened)).toEqual([true, undefined, undefined]);
  });
  it('has its name and its number, and of one that nobody knows the number alone', () => {
    expect(of('koine/0.4/A01/T01')).toMatchObject({ title: '推进卡', number: 'A01/T01' });
    expect(of('krino/0.1/F00/T00')).toMatchObject({ title: 'krino/0.1/F00/T00', number: '0.1/F00/T00' });
  });
});

it('says how the batches and the phases are counted, and of which tasks there are none', () => {
  const said = (of: UsageReport) => footOf(tallyOf(of), nameOf).find(l => l.word === '按批、按阶段')!.text;
  expect(said(sample)).toBe('照台账写下的时刻切，写入常比实际晚几分钟，是约数。台账读到 12-28 08:00。5 个任务没有批次数据：台账里没有它们的批，例如接入台账以前做的，或还没有开批。');
  expect(said({ ...sample, ledgerAt: null })).toBe('台账这一次没有读到，所以各任务的批与阶段都没有。');
  expect(said(reportOf([]))).not.toContain('没有批次数据');
});

describe('the table', () => {
  const of = (id: string) => ({ title: id.slice(-7), number: id.slice(-7), standing: (id.startsWith('kalyx') ? 'done' : id.endsWith('F01/T00') ? 'fresh' : 'active') as Standing, batches: id.endsWith('T02') ? 3 : 0 });
  const rows = (search = ''): Row[] => { const { v, entries } = page(search); return rowsOf(tally, entries, v, of); };
  const ids = (search: string) => rows(search).map(r => r.task);
  it('has the tasks with something used in what is chosen, in the order that is chosen', () => {
    expect(ids('')[0]).toBe('krepi/0.1/F00/T02');
    expect(ids('sort=amount')).toEqual(ids('').reverse());
    expect(ids('time=h24')).toEqual(['krepi/0.1/F01/T00', 'krepi/0.1/F01/T01']);
    expect(ids('project=kosmo,kalyx').map(id => id.split('/')[0])).toEqual(['kalyx', 'kalyx', 'kosmo']);
    expect(ids('account=2')).toEqual(['kalyx/0.2/F03/T00', 'krepi/0.1/F00/T02', 'krepi/0.1/F00/T03']);
    expect(ids('sort=-batches')[0]).toBe('krepi/0.1/F00/T02');
    expect(ids('sort=project').map(id => id.split('/')[0])).toEqual(['krepi', 'krepi', 'krepi', 'krepi', 'krepi', 'kosmo', 'kalyx', 'kalyx']);
    // By the part of the agents; of one kind of session alone nobody has one, and it is the same as by the amount.
    expect(ids('sort=-agents')).not.toEqual(ids(''));
    for (const source of ['main', 'agents']) for (const sort of ['agents', '-agents']) expect(ids(`sort=${sort}&source=${source}&unit=week`)).toEqual(ids(`source=${source}&unit=week`));
    expect(rows('account=2')[1]).toMatchObject({ accounts: ['账号 1', '账号 2'], active: 1_000 }); // of the whole task
  });
  it('is filtered by state, and says what its columns and its states mean', () => {
    expect((['all', 'done', 'open'] as const).map(s => inState(rows(), s).length)).toEqual([8, 2, 6]);
    expect(tableText(tally, rows(), view(), nameOf, NOW)).toBe('最多的是“F00/T02”，$432。');
    expect(tableText(tally, [], view('project=koine'), nameOf, NOW)).toBe('koine 还没有任务会话。');
    expect(tableText(tally, [], view('time=2026-12-28&state=done'), nameOf, NOW)).toBe('今天到 08:03 为止没有做完的任务的用量。');
    expect(tableNotes(tally, rows(), view())).toEqual(['“从半路算起”的 1 个：1 个先在项目会话里做了一段，那一段算在项目会话里。', '活动小时：一个任务各会话的请求按时刻排，隔 10 分钟以上的空当按 10 分钟算。', '“刚开始”：会话已经开了，台账里还没写开工。']);
    const whole = '批数与活动小时是整个任务的，不随时间、来源与账号变。';
    for (const search of ['time=h24&unit=week', 'source=main', 'account=2']) expect(tableNotes(tally, rows(search), view(search))).toContain(whole);
    for (const [search, said] of [['source=main', '只算主会话时，说不出子代理占多少。'], ['source=agents', '只算子代理时，说不出子代理占多少。']]) expect(tableNotes(tally, rows(search), view(search))).toContain(said);
    for (const search of ['project=krepi', 'cmp=1', 'unit=week']) expect(tableNotes(tally, rows(search), view(search))).not.toContain(whole);
  });
});

describe('what stands still, and what does not come', () => {
  const at = (more: Partial<ReportV1>) => tallyOf({ ...sample, ...more }), ok = { read: 'ok', at: NOW } as const;
  it('is said once an hour has gone by', () => {
    expect(notesOf(ok, tally, NOW)).toEqual([]);
    const read = (later: number) => notesOf({ read: 'ok', at: Date.parse(sample.at) + later }, tally, Date.parse(sample.at) + later);
    expect(read(HOUR - 1)).toEqual([]);
    expect(read(HOUR)).toEqual(['数停在 12-28 08:05：Mac 上的采集程序从那以后没有再传来。']);
    expect(notesOf(ok, at({ readAt: '2026-12-28T15:05:00Z' }), NOW)).toEqual(['用量的库停在 12-28 07:05：那以后的用量不在里面。']);
    expect(notesOf(ok, at({ readAt: '2026-12-28T15:05:01Z' }), NOW)).toEqual([]);
    expect(notesOf(ok, at({ readAt: null }), NOW)).toEqual(['说不出用量的库读到什么时候，最近的用量可能不在里面。']);
  });
  it('is said up to when it was read, and of what cannot say that when its last request was', () => {
    const upTo = '2026-12-28T15:41:00Z', said = (more: Partial<ReportV1>) => [readText(at(more)), footOf(at(more), nameOf)[0].text.split('，')[1]];
    expect([said({ upTo }), said({ upTo, readAt: null }), said({ upTo: null, readAt: null })]).toEqual([['读到 12-28 08:03。', '读到 12-28 08:03'], ['读到 12-28 07:41。', '读到 12-28 07:41'], ['库里还没有请求。', '12-28 08:05 算的。日子与时刻都按洛杉矶时间；开着这一页时每 10 分钟再读一次。']]);
  });
  it('is said nowhere of a time up to which nobody knows whether it was read', () => {
    // The first sentence, the one under the two charts, the last column and why there are no figures have it as the head of the page does.
    const last = (of: Tally, search: string) => { const { stretch, days } = page(search, of); return [daysNote(of, stretch, days).split('；').find(x => /只到|读到/.test(x)), readDay(of, days.at(-1)!, 'tasks', 'cost', stretch.by).title]; };
    const said = (of: Tally) => [rangeText(of, 'today', NOW), ...last(of, 'time=today'), ...last(of, 'time=d7&project=krepi'), gapText(of, '2026-12-29', NOW)];
    expect(said(tally)).toEqual(['今天到 08:03 为止', '最后一根只到 08:03。', '12-28 08:00 起一小时，到 08:03 为止，任务会话', '12-28 只到 08:03', '12-28，任务会话，到 08:03 为止', '12-29 的数还没有到，数到 12-28 08:03']);
    expect(said(at({ readAt: null, upTo: '2026-12-28T15:41:00Z' }))).toEqual(['今天到 07:41 为止', '读到 12-28 07:41。', '12-28 08:00 起一小时，任务会话', '读到 12-28 07:41', '12-28，任务会话，到 07:41 为止', '12-29 的数还没有到，数到 12-28 07:41']);
    // Of the day before, and of none.
    expect(said(at({ readAt: null, upTo: '2026-12-28T06:10:00Z' }))).toEqual(['今天', '读到 12-27 22:10。', '12-28 08:00 起一小时，任务会话', '读到 12-27 22:10', '12-28，任务会话', '12-29 的数还没有到，数到 12-27 22:10']);
    expect(said(at({ readAt: null, upTo: null }))).toEqual(['今天', undefined, '12-28 08:00 起一小时，任务会话', undefined, '12-28，任务会话', '12-29 的数还没有到']);
  });
  it('is said of a reading that failed, with the time of the one that is shown', () => {
    const said = (['login', 'empty', 'absent', 'newer', 'failed'] as const).map(read => notesOf({ read, at: NOW }, tally, NOW));
    expect(said.map(n => n.length)).toEqual([1, 1, 1, 1, 1]);
    expect(new Set(said.flat()).size).toBe(5);
    expect(said.at(-1)).toEqual(['现在读不到新的一份，下面是 12-28 08:12 读到的一份。']);
  });
  it('does not blame the Mac for what this page could not read', () => {
    for (const read of ['login', 'failed'] as const) expect(notesOf({ read, at: NOW }, tally, NOW + 3 * HOUR)).toHaveLength(1);
    // Nor in the moment in which a page that was away for hours asks again.
    expect(notesOf(ok, tally, NOW + 3 * HOUR)).toEqual([]);
    expect(notesOf({ read: 'failed', at: Date.parse(sample.at) + HOUR }, tally, NOW + 3 * HOUR)).toHaveLength(2);
  });
  it('is said of a page without a report, each in its own words', () => {
    const said = (['login', 'empty', 'absent', 'newer', 'failed'] as const).map(read => missingOf({ read })!);
    expect(said.map(m => [m.title, m.way])).toEqual([['登录过期了', 'login'], ['还没有收到用量', undefined], ['网站的服务还是旧的一版', undefined], ['网站要更新', 'reload'], ['现在读不到用量', 'again']]);
    expect(missingOf({ read: 'none' })).toBeUndefined();
  });
  it('is said above the figures of more than a hundredth that belongs to nobody, and in the foot of less', () => {
    const foot = (of: UsageReport) => footOf(tallyOf(of), nameOf).find(l => l.word === '没有对上的')!.text;
    expect([notesOf(ok, tally, NOW), foot(sample)]).toEqual([[], '3 个会话没有对上任务或项目，一共 $11，不在上面任何一个数里。另有 1 个会话的标题认不出，共 $31，是照对照表认的，已经算在里面。']);
    expect(notesOf(ok, tallyOf(stray), NOW)).toEqual(['没有对上任务或项目的有 $18，占全部的 1.2%，不在下面的数里。']);
    expect(notesOf(ok, tallyOf({ ...sample, others: { sessions: 5, cost: 150_000 } }), NOW)).toEqual(['没有对上任务或项目的有 $15，刚过全部的 1%，不在下面的数里。']);
    expect(foot({ ...sample, others: { sessions: 0, cost: 0 }, sessions: sample.sessions.filter(s => !s.listed) })).toBe('会话都对上了任务或项目。');
  });
});

it('says in the foot where each price is from, and of Haiku 5.5 only where it was used', () => {
  const foot = (more: Partial<ReportV1> = {}) => Object.fromEntries(footOf(tallyOf({ ...sample, ...more }), nameOf).map(l => [l.word, l.text]));
  expect(foot()['金额']).toBe('照官方 API 价折算，不是实付的钱。Haiku 5.5、Opus 5.6 照官方价目。Sonnet 5 照用量看板的价。别的模型没有价，7 次请求没有折算。各数各自取整，加起来可能差一点。Haiku 5.5 一次输入超过 10 万 token 的另有一档价，没有分开算。');
  expect(foot({ models: [{ model: 'claude-opus-5-6', price: 'official', requests: 1 }] })['金额']).toBe('照官方 API 价折算，不是实付的钱。Opus 5.6 照官方价目。各数各自取整，加起来可能差一点。');
  expect(foot()['占周额度']).toBe('照每个账号近 14 天每用掉 1% 折合多少金额换算（$30 至 $60），是约数；100% 是一个号一周的全部额度。Claude Code 3 · gamma 没有折合的数，不算在内。');
  expect(foot()['时间']).toBe('从 12-21 00:00 起，读到 12-28 08:03，12-28 08:05 算的。日子与时刻都按洛杉矶时间；开着这一页时每 10 分钟再读一次。');
  expect([foot().Antigravity, foot({ antigravity: null }).Antigravity]).toEqual(['它的用量不在这里：同一段时间有 125 万输出 token，分不出是哪个项目的。', '它的用量不在这里，这段时间也没有读到。']);
});

it('says in the foot what is known of Antigravity: what it does not tell, whose prices those are, and how its sessions were told apart', () => {
  const its = second.antigravity!, foot = (more: Partial<typeof its> | null) => footOf(tallyOf({ ...second, antigravity: more && { ...its, ...more } }), nameOf).find(l => l.word === 'Antigravity')!.text;
  const used = '从 12-21 起输入 200 万、输出 40 万、缓存读取 6,000 万 token，没有缓存写入这一项；折算 $20，已经算在上面的数里。', price = 'Gemini 4 Neon 照 Google 公布的价，2026-12-29 取的。', later = 'Google 从 2027-01-12 起另收缓存写入，这里没有这一项，那以后的数偏低。';
  expect(foot({})).toBe(`${used}${price}${later}对上了的 3 个会话，都是照标题认的。`);
  const listed = (n: number) => its.sessions.map((s, i) => ({ ...s, listed: i < n })), models: typeof its.models = [...its.models, { model: 'gemini-4-neon-control', price: 'official', requests: 9 }, { model: 'other', price: 'none', requests: 1_200 }];
  expect(foot({ models, sessions: listed(1) })).toBe(`${used}${price}Gemini 4 Neon Control 价格页上没有，照 Gemini 4 Neon 的价。${later}1,200 次请求的模型没有价，只计次数。对上了的 3 个会话，1 个是照对照表认的，其余照标题。`);
  expect(foot({ sessions: listed(3) })).toContain('对上了的 3 个会话，都是照对照表认的。');
  // An effort behind the name of a model is none of its price, but stands in the report.
  expect(foot({ models: ['gemini-4-neon-high', 'gemini-4-neon-control-high', 'gemini-4-neon-control'].map(model => ({ model, price: 'official' as const, requests: 1 })) })).toContain('Gemini 4 Neon High 照 Google 公布的价，2026-12-29 取的。Gemini 4 Neon Control High、Gemini 4 Neon Control 价格页上没有，照 Gemini 4 Neon 的价。');
  // Nothing that has a price is not $0.
  expect(foot({ sessions: its.sessions.map(s => ({ ...s, cost: [[0, 0, 0], [0, 0, 0]] })) })).toContain('没有缓存写入这一项；没有折算，已经算在上面的数里。');
  expect([foot({ sessions: [] }), foot({ sessions: [], others: { sessions: 0, cost: 0 } }), foot(null)]).toEqual(['从 12-21 起的会话都没有对上任务或项目。', '从 12-21 起没有用量。', '采集程序的配置里没有它的账号，它的用量不在这里。']);
});

it('has the days of the prices that the program of the Mac has', () => {
  const [, anthropic, opus55, google] = /Anthropic's prices of (\S+) \(of claude-opus-5-5, (\S+)\) and Google's of (\S+),/.exec(readFileSync(new URL('../../deploy/atlas_sessions/tally.py', import.meta.url), 'utf8'))!;
  expect(PRICED).toEqual({ anthropic, opus55, google });
  const foot = (models: ReportV2['models']) => footOf(tallyOf({ ...second, models }), nameOf).find(l => l.word === '金额')!.text;
  expect(foot([{ model: 'claude-opus-5-6', price: 'official', requests: 1 }])).toBe('照官方 API 价折算，不是实付的钱。两家的金额与输出 token 加在一起，请求、输入与缓存读取各写各的。Opus 5.6 照 Anthropic 公布的价，2026-12-28 取的。各数各自取整，加起来可能差一点。');
  expect(foot([{ model: 'claude-opus-5-5', price: 'official', requests: 1 }, { model: 'claude-opus-5-6', price: 'official', requests: 1 }])).toContain('Opus 5.5、Opus 5.6 照 Anthropic 公布的价，2026-12-28 取的（Opus 5.5 是 2026-12-29）。');
});

it('says in the foot what each product has that belongs to nobody, and what a percent of each week is worth', () => {
  const foot = (of: UsageReport, word: string) => footOf(tallyOf(of), nameOf).find(l => l.word === word)!.text, left = (claude: number, its: number) => foot({ ...second, others: { sessions: claude, cost: claude * 40_000 }, antigravity: { ...second.antigravity!, others: { sessions: its, cost: its * 15_000 } } }, '没有对上的');
  const listed = '另有 1 个 Claude Code 的会话的标题认不出，共 $31，是照对照表认的，已经算在里面。', none = '没有对上的不在上面任何一个数里。';
  expect(left(3, 2)).toBe(`Claude Code 有 3 个会话没有对上任务或项目，一共 $12；Antigravity 有 2 个会话没有对上任务或项目，一共 $3.0。${none}${listed}`);
  expect(left(3, 0)).toBe(`Claude Code 有 3 个会话没有对上任务或项目，一共 $12；Antigravity 的会话都对上了。${none}${listed}`);
  expect([left(0, 2), left(0, 0)]).toEqual([`Claude Code 的会话都对上了；Antigravity 有 2 个会话没有对上任务或项目，一共 $3.0。${none}${listed}`, `会话都对上了任务或项目。${listed}`]);
  const claude = '照每个账号近 14 天每用掉 1% 折合多少金额换算（$30 至 $60），是约数；100% 是一个号一周的全部额度。Claude Code 3 · gamma 没有折合的数，不算在内。', its = 'Antigravity 给每个账号的 Gemini 模型、Claude 与 GPT 模型各一份一周的额度，照同样的办法换算，每 1% 折合：', end = '近 14 天升了不到 5 个百分点的，说不准。两家的、两组的都不相加。';
  expect(foot(wide, '占周额度')).toBe(`${claude}${its}Gemini 一组 $12（Antigravity 2 说不准），Claude 与 GPT 一组 $5.0（Antigravity 1 说不准）。${end}`);
  expect(foot(second, '占周额度')).toBe(`${claude}${its}Gemini 一组 $12，Claude 与 GPT 一组说不准。${end}`);
  // Of both together it is said above the figures too, where that is more than a hundredth.
  expect(notesOf({ read: 'ok', at: NOW }, tallyOf({ ...second, antigravity: { ...second.antigravity!, others: { sessions: 2, cost: 90_000 } } }), NOW)).toEqual(['没有对上任务或项目的有 $20，占全部的 1.4%，不在下面的数里。']);
});

it('is, of a report without a session of Antigravity, the page that it was, and speaks of no product', () => {
  const none = { ...second, antigravity: { ...second.antigravity!, sessions: [], others: { sessions: 0, cost: 0 } } }, facts = (id: string) => ({ title: id, number: id, standing: 'done' as const, batches: 0 });
  for (const search of ['', 'time=d7&unit=week', 'project=krepi&source=main', 'product=claude&account=a1,1', 'source=agents&unit=output']) {
    const [was, ...same] = [sample, none, { ...second, antigravity: null }].map(report => { const of = tallyOf(report), { lead, tiles, entries, v, aside } = page(search, of), rows = rowsOf(of, entries, v, facts); return { lead, tiles, aside, v, rows, notes: [...tableNotes(of, rows, v), ...notesOf({ read: 'ok', at: NOW }, of, NOW)], foot: footOf(of, nameOf).filter(l => l.word !== 'Antigravity') }; });
    expect(same).toEqual([was, was]);
    expect([was.aside, JSON.stringify(was)]).toEqual([[], expect.not.stringMatching(/Antigravity|Claude Code(?! \d)|产品|审查/)]);
  }
});

describe('the two products', () => {
  const both = tallyOf(wide), T02 = 'krepi/0.1/F00/T02', T01 = 'krepi/0.1/F00/T01';
  const factOf = (standing: Standing) => (id: string) => ({ title: id, number: id, standing, batches: 0 });
  /** The sentence at the head and the one beside it, and the four cells. */
  const read = (search: string, on = both) => { const { lead, tiles, aside, of } = page(search, on); return { lead, beside: asideText(of, aside, nameOf), values: tiles.map(x => x.value), notes: tiles.map(x => x.note) }; };
  const rows = (search: string, standing: Standing = 'done', on = both) => { const { of, entries, v, aside } = page(search, on), all = rowsOf(of, entries, v, factOf(standing)); return { of, v, all, aside, notes: tableNotes(of, all, v).join(''), apart: apartText(of, all, aside, v, factOf(standing)) }; };
  const REVIEWS = 'Antigravity 的审查是单独开的会话，算主会话';

  // Three products by three units: what is counted is named where that is not all of it, and a percent of one week stands in no sum with another.
  const OTHER = 'Antigravity 另算，不与上面的相加：Gemini 一组约 3.3%（不含 Antigravity 2），Claude 与 GPT 一组约 1.0%（不含 Antigravity 1）。';
  it.each<[search: string, begins: string, beside: string | undefined, values: string[]]>([
    ['', '从 12-21 起一共 $1,480。4 个项目在', undefined, ['$1,480', '$889', '$592', '76%']],
    ['unit=week', '只算 Claude Code，从 12-21 起一共约占一个号一周额度的 35%。', OTHER, ['约 35%', '约 20%', '约 15%', '78%']],
    ['unit=output', '从 12-21 起一共 1,725 万输出 token。', undefined, ['1,725 万', '1,055 万', '670 万', '79%']],
    ['product=claude', '只算 Claude Code，从 12-21 起一共 $1,428。', undefined, ['$1,428', '$844', '$585', '78%']],
    ['product=claude&unit=week', '只算 Claude Code，从 12-21 起一共约占一个号一周额度的 35%。', OTHER, ['约 35%', '约 20%', '约 15%', '78%']],
    ['product=claude&unit=output', '只算 Claude Code，从 12-21 起一共 1,621 万输出 token。', undefined, ['1,621 万', '965 万', '656 万', '83%']],
    ['product=antigravity', '只算 Antigravity，从 12-21 起一共 $52。krino 在', undefined, ['$52', '$45', '$7.0', '12%']],
    ['product=antigravity&unit=week', '只算 Antigravity 的 Gemini 一组，从 12-21 起一共约占一个号一周额度的 3.3%。都是任务会话。', '另算，不与上面的相加：Claude 与 GPT 一组约 1.0%（不含 Antigravity 1）。', ['约 3.3%', '约 3.3%', '没有', '15%']],
    ['product=antigravity&unit=output', '只算 Antigravity，从 12-21 起一共 104 万输出 token。', undefined, ['104 万', '90 万', '14 万', '12%']],
  ])('has its sentence and its cells under each product and each unit: %s', (search, begins, beside, values) => {
    const now = read(search);
    expect([now.lead.slice(0, begins.length), now.beside, now.values]).toEqual([begins, beside, values]);
    // Claude Code alone is the page of a report that has nothing else.
    if (search.startsWith('product=claude')) expect([now.lead, now.values, now.notes]).toEqual([`只算 Claude Code，${page(search.replace(/^product=claude&?/, '')).lead}`, ...(['value', 'note'] as const).map(of => page(search.replace(/^product=claude&?/, '')).tiles.map(x => x[of]))]);
  });
  it('says whose week it is, how much of each cell is reviews, and that those are no agents', () => {
    expect(read('').notes).toEqual([
      'Claude Code 约占一个号一周额度的 35%，不含 Claude Code 3 · gamma', '10 个任务，占 72%（分不开的一段不算）；其中 $22 是 Antigravity 审查与别的会话',
      '6 个项目，开过 6 个会话，占 28%（分不开的一段不算）；其中 $2.0 是只认得出项目的 Antigravity 审查', `任务会话里 78%，项目会话里 73%；${REVIEWS}`,
    ]);
    expect(read('unit=output').notes[1]).toContain('；其中 44 万是 Antigravity 审查与别的会话');
    expect(read('product=antigravity&unit=week').notes).toEqual(['一个号用满一周是 100%，不含 Antigravity 2', '4 个任务；其中约 1.6% 是 Antigravity 审查与别的会话', '没有用量', `任务会话里 15%；${REVIEWS}`]);
    // Of one kind of session it is said too, where there are reviews to say it of: with the agents they are not in the figures.
    expect(['source=main', 'source=agents', 'source=agents&unit=week', 'source=agents&project=koine', 'source=agents&time=2026-12-27', 'source=main&product=claude'].map(s => read(s).notes[3])).toEqual([`只算主会话；${REVIEWS}`, `只算子代理；${REVIEWS}，不在里面`, '只算子代理', '只算子代理', '只算子代理', '只算主会话']);
  });
  it('says 说不准 and never 0 where the readings of an account are too few, and that nothing was used where nothing was', () => {
    const blind = read('account=a2&unit=week');
    expect([blind.lead, blind.beside, blind.values]).toEqual(['Antigravity 2，只算 Antigravity 的 Gemini 一组，从 12-21 起有用量，占周额度多少说不准：Antigravity 2 的读数不够。', '另算，不与上面的相加：Claude 与 GPT 一组约 1.0%。', ['说不准', '说不准', '没有', '—']]);
    expect(read('account=a2').notes[0]).toBe('Gemini 一组占周额度多少说不准');
    expect(read('account=a1&unit=week')).toMatchObject({ lead: expect.stringMatching(/^Antigravity 1，只算 Antigravity 的 Gemini 一组，从 12-21 起一共约占一个号一周额度的 3\.3%。/), beside: '另算，不与上面的相加：Claude 与 GPT 一组说不准。' });
    expect(read('unit=week', tallyOf(second)).beside).toBe('Antigravity 另算，不与上面的相加：Gemini 一组约 1.5%，Claude 与 GPT 一组说不准。');
    // Of a day on which one group alone was used, and of what Antigravity had nothing to do with.
    expect(read('unit=week&time=2026-12-25').beside).toBe('Antigravity 另算，不与上面的相加：Gemini 一组约 0.8%，Claude 与 GPT 一组没有用量。');
    expect([read('unit=week&project=koine').beside, read('unit=week&account=1').beside, read('unit=week&time=2026-12-10').beside]).toEqual([undefined, undefined, undefined]);
    // Of accounts of both the weeks are Claude Code's, which is said; those of Claude Code alone say it themselves.
    expect(read('unit=week&account=1,a1')).toMatchObject({ lead: expect.stringMatching(/^Claude Code 1、Antigravity 1，只算 Claude Code，/), beside: 'Antigravity 另算，不与上面的相加：Gemini 一组约 3.3%，Claude 与 GPT 一组说不准。', values: read('unit=week&account=1').values });
    expect(read('unit=week&account=1').lead).toMatch(/^Claude Code 1，从 12-21 起/);
    expect(read('unit=week&project=krino')).toMatchObject({ lead: 'krino，只算 Claude Code，从 12-21 起没有用量。', beside: 'Antigravity 另算，不与上面的相加：Gemini 一组约 1.3%，Claude 与 GPT 一组约 1.0%（不含 Antigravity 1）。' });
    expect(read('unit=week&product=antigravity&source=main', tallyOf({ ...wide, antigravity: { ...wide.antigravity!, accounts: wide.antigravity!.accounts.map(a => ({ ...a, perPercent: [null, null] })) } })).values).toEqual(['说不准', '说不准', '没有', '—']);
  });
  it('has the accounts of Claude Code alone in the table of the weeks, and the others in a line under it', () => {
    const under = (search: string) => { const { of, v, stretch } = page(search, both); return asideAccounts(of, v, stretch.span, nameOf); };
    expect(under('unit=week')).toBe('另算：Antigravity 1 的 Gemini 一组约 3.3%，Claude 与 GPT 一组说不准；Antigravity 2 的 Gemini 一组说不准，Claude 与 GPT 一组约 1.0%。');
    // The table has every account whichever is chosen, and so has the line.
    expect([under('unit=week&account=1') === under('unit=week'), under(''), under('product=antigravity&unit=week')]).toEqual([true, undefined, '另算：Antigravity 1 的 Claude 与 GPT 一组说不准；Antigravity 2 的 Claude 与 GPT 一组约 1.0%。']);
    // Of accounts of Antigravity alone, with both products, those of Claude Code are not in the table either.
    expect([under('unit=week&account=a1'), under('unit=week&account=a1&time=2026-12-25'), under('account=a1')]).toEqual([`${under('product=antigravity&unit=week')}Claude Code 的账号另算，这里不列。`, 'Claude Code 的账号另算，这里不列。', undefined]);
  });
  it('has in the table each task with all that was done for it, and marks one of which only a review was found', () => {
    const { all, notes } = rows(''), of = (task: string) => all.find(r => r.task === task)!;
    expect([all.length, of(T02).accounts, amountText(of(T02).amount, 'cost'), of(T02).bare, activeText(of(T02))]).toEqual([10, ['账号 1', '账号 2', 'Antigravity 1', 'Antigravity 2'], '$450', undefined, '16.7']);
    // Nobody worked on it for 0.0 hours.
    expect([amountText(of(T01).amount, 'cost'), of(T01).bare, activeText(of(T01)), of(T01).accounts]).toEqual(['$4.0', 'review', '—', ['Antigravity 1']]);
    expect(notes).toContain('“没有查到自己的会话”的 1 个：只有 Antigravity 审查，算做完一个任务要多少时不算它们。活动小时：');
    expect([of(H00).bare, rows('product=claude').notes.includes('没有查到自己的会话')]).toEqual([undefined, false]);
  });
  it('says in percent of a week how many tasks are not in the table for that, by how they stand', () => {
    const { all, apart } = rows('unit=week');
    expect([all.length, all.some(r => r.task === T01), apart]).toEqual([8, false, '另有 2 个任务只有 Antigravity 的会话，没有 Claude Code 的用量，这里不列。']);
    // F00/T03, of which that is not so, had used Claude Code by another account, or before.
    expect(['unit=week&account=1,a1', 'unit=week&time=custom&from=2026-12-25T14&to=2026-12-25T16', 'unit=week&time=2026-12-25', 'unit=week&source=main'].map(s => rows(s).apart)).toEqual([
      '另有 3 个任务在所选的范围里只有 Antigravity 的会话，这里不列。', '另有 1 个任务在所选的范围里只有 Antigravity 的会话，这里不列。', '另有 1 个任务在所选的范围里只有 Antigravity 审查，这里不列。', '另有 2 个任务在所选的范围里只有 Antigravity 的会话，这里不列。',
    ]);
    expect(rows('unit=week&product=claude').apart).toBe(apart);
    expect([rows('unit=week&state=open').apart, rows('unit=week&state=open', 'active').apart, rows('').apart, rows('unit=week&project=kalyx').apart]).toEqual([undefined, apart, undefined, undefined]);
    // Of those that used the other group of models alone, where the page is of the one.
    expect(rows('product=antigravity&unit=week&time=custom&from=2026-12-27T10&to=2026-12-27T12').apart).toBe('另有 1 个任务在所选的范围里只用了 Claude 与 GPT 一组，这里不列。');
  });
  it('has the reviews of a task by themselves in its drawer, and among all that it used', () => {
    const d = taskDetail(both, T02)!, lines = (unit: 'cost' | 'week', on = both) => besideLines(on, d, unit, nameOf, '这个任务').map(({ sessions, ...l }) => [l.word, l.count, l.value, l.share, sessions.map(s => `${s.name} ${s.account} ${s.when} ${s.value} ${s.note}`.trim()), l.note]);
    expect(lines('cost')).toEqual([
      ['Antigravity 审查', 2, '$17', '占这个任务 4%', ['第 1 个 Antigravity 1 12-24 09:12 至 12-24 10:54 $14', '第 2 个 Antigravity 2 12-24 11:12 至 12-24 11:54 $3.0 照对照表认的'], undefined],
      // Where the list told all of a line apart, the line says so, and none of them again.
      ['Antigravity 别的会话', 1, '$1.0', '占这个任务不到 1%', ['第 1 个 Antigravity 1 12-24 12:12 至 12-24 12:54 $1.0'], '照对照表认的'],
    ]);
    // A percent of one week is no part of another.
    expect(lines('week').map(l => l.slice(0, 4))).toEqual([['Antigravity 审查', 2, 'Gemini 一组约 1.2%（不含 Antigravity 2）', undefined], ['Antigravity 别的会话', 1, 'Gemini 一组约 0.1%', undefined]]);
    expect(lines('week', forView(both, { product: 'antigravity', accounts: [] })).map(l => l.slice(2, 4))).toEqual([['约 1.2%（不含 Antigravity 2）', undefined], ['约 0.1%', undefined]]);
    // Without a reading of any account there is no figure to leave one out of.
    expect(lines('week', tallyOf({ ...wide, antigravity: { ...wide.antigravity!, accounts: wide.antigravity!.accounts.map(a => ({ ...a, perPercent: [null, null] })) } })).map(l => l[2])).toEqual(['Gemini 一组说不准', 'Gemini 一组说不准']);
    expect(sessionLines(both, d, 'cost', nameOf).map(s => [s.account, s.value, s.note])).toEqual([['Claude Code 1', '$330', ''], ['Claude Code 2', '$102', '证明']]);
    expect(detailTiles(both, d, nameOf).map(x => [x.value, x.note])).toEqual([['$450', ''], ['约 13%', '只算 Claude Code；Gemini 一组约 1.3%（不含 Antigravity 2）'], ['530 万', ''], ['1,858', 'Claude Code 的，主会话 100；Antigravity 另有 90 次']]);
    expect([detailText(both, T02, d), bareText(d)]).toEqual(['自己的会话从 12-23 08:12 至 12-24 09:54，活动 16.7 小时。子代理用掉 78%（Antigravity 审查算主会话）。', undefined]);
    // Without them, and with something else than a review alone, which may have agents.
    const only = (work: string) => { const on = tallyOf({ ...wide, antigravity: { ...wide.antigravity!, sessions: wide.antigravity!.sessions.filter(s => s.work === work) } }); return detailText(on, T02, taskDetail(on, T02)!); };
    expect([only('main'), only('other')]).toEqual(['12-23 08:12 至 12-24 09:54，活动 16.7 小时。子代理用掉 81%。', '自己的会话从 12-23 08:12 至 12-24 09:54，活动 16.7 小时。子代理用掉 81%。']);
    expect([requestsText(d), contextText(d)]).toEqual(['Claude Code 主会话 100 次，子代理 1,758 次；Antigravity 主会话 90 次，子代理 0 次', 'Claude Code 主会话最大到 38 万 token；Antigravity 主会话最大到 16 万 token']);
    expect(tokenRows(d.by[1]).map(r => [r.word, r.tokens, r.cost, r.share])).toEqual([['输出', '36 万', '$5.4', '30%'], ['缓存写入', '没有这一项', '—', '—'], ['缓存读取', '5,400 万', '$7.2', '40%'], ['输入', '180 万', '$5.4', '30%']]);
    expect(tokensText(d.by[1])).toBe('缓存读取数量最多，也最花钱。');
  });
  it('counts a session of Antigravity that did the task as one of its own', () => {
    const d = taskDetail(both, 'krepi/0.1/F00/T03')!, alone = taskDetail(both, H00)!;
    expect([sessionLines(both, d, 'cost', nameOf).map(s => [s.name, s.account, s.value]), besideLines(both, d, 'cost', nameOf, '')]).toEqual([[['第 1 个', 'Claude Code 2', '$19'], ['第 2 个', 'Antigravity 1', '$5.0']], []]);
    expect([detailText(both, H00, alone), bareText(alone)]).toEqual(['12-27 09:12 至 12-27 10:54，活动 1.7 小时。子代理用掉 33%。', undefined]);
    expect(sessionLines(forView(both, { product: 'antigravity', accounts: [] }), alone, 'week', nameOf)[0].value).toBe('约 1.3%，Claude 与 GPT 一组说不准');
  });
  it('goes in percent of a week by what a whole task used, whatever the page is of', () => {
    const its = { product: 'antigravity', accounts: [] } as const, weeks = (task: string) => [both, forView(both, its)].map(of => { const d = taskDetail(of, task)!, on = forWhole(of, d); return [on.quota, detailTiles(on, d, nameOf)[1].value, weekText(on, d, 'week'), noWeekText(on, d, 'week'), sessionLines(on, d, 'week', nameOf).map(s => s.value)]; });
    const [T02s, T01s, H00s] = [T02, T01, H00].map(weeks);
    expect([T02s[1], T01s[1], H00s[1]]).toEqual([T02s[0], T01s[0], H00s[0]]);
    expect([T02s[0], T01s[0], H00s[0]]).toEqual([
      ['claude', '约 13%', '占周额度时下面只画 Claude Code 的。', undefined, ['约 11%', '约 1.7%']], ['gemini', '约 0.3%', undefined, undefined, []], ['gemini', '约 1.3%', '占周额度时下面只画 Gemini 一组的。', undefined, ['约 1.3%，Claude 与 GPT 一组说不准']],
    ]);
    // Of the table it is another figure, and the small print says whose that one is.
    const { all } = rows('product=antigravity&unit=week'), d = taskDetail(both, T02)!;
    expect([amountText(all.find(r => r.task === T02)!.amount, 'week'), detailTiles(forWhole(forView(both, its), d), d, nameOf)[1].note]).toEqual(['约 1.3%', '只算 Claude Code；Gemini 一组约 1.3%（不含 Antigravity 2）']);
  });
  it('says of a task that has only been reviewed when that was, and that it has no session of its own', () => {
    const d = taskDetail(both, T01)!, more = tallyOf({ ...wide, antigravity: { ...wide.antigravity!, sessions: [...wide.antigravity!.sessions, there({ project: 'krepi', task: T01, work: 'other', hours: [[h(25, 9), 0, 1]] })] } });
    expect([detailText(both, T01, d), bareText(d)]).toEqual(['没有查到自己的会话，只有 Antigravity 审查：12-25 09:12 至 12-25 09:54。', '没有查到自己的会话']);
    expect(detailText(more, T01, taskDetail(more, T01)!)).toBe('没有查到自己的会话，只有 Antigravity 审查或别的会话：12-25 09:12 至 12-25 09:54。');
    expect(detailTiles(forWhole(both, d), d, nameOf).map(x => [x.value, x.note])).toEqual([['$4.0', ''], ['约 0.3%', '只算 Gemini 一组'], ['8.0 万', ''], ['20', '主会话 20']]);
    // Of the weeks that are its figure an account without a reading is named too.
    const two = tallyOf({ ...wide, antigravity: { ...wide.antigravity!, sessions: [...wide.antigravity!.sessions, there({ project: 'krepi', task: T01, account: 'Antigravity 2', hours: [[h(25, 10), 0, 2]] })] } }), by = taskDetail(two, T01)!;
    expect(detailTiles(forWhole(two, by), by, nameOf)[1]).toMatchObject({ value: '约 0.3%', note: '只算 Gemini 一组；不含 Antigravity 2' });
    // In percent of a week there is nothing to draw of one for which the other models alone were used.
    const other = tallyOf({ ...wide, antigravity: { ...wide.antigravity!, sessions: [there({ project: 'krepi', task: T01, hours: [[h(25, 9), 1, 4]] })] } }), its = taskDetail(other, T01)!, on = forWhole(other, its);
    expect(detailTiles(on, its, nameOf)[1]).toMatchObject({ value: '—', note: '没有用 Gemini 一组；Claude 与 GPT 一组说不准' });
    expect([noWeekText(on, its, 'week'), noWeekText(on, its, 'cost'), noWeekText(both, taskDetail(both, T02)!, 'week')]).toEqual(['占周额度时这里只画 Gemini 一组的，它没有用。看走势与各批，把“单位”换成金额或输出 token。', undefined, undefined]);
    expect([weekText(both, taskDetail(both, T02)!, 'week'), weekText(both, taskDetail(both, 'krepi/0.1/F01/T00')!, 'week')]).toEqual(['占周额度时下面只画 Claude Code 的。', undefined]);
  });
  it('names Claude Code where that did the reviews, and each of the two by itself where both did', () => {
    const [own, all] = [reviewed({ ...second, antigravity: null }), reviewed(wide)].map(report => {
      const on = tallyOf(report), [T02d, T01d] = [taskDetail(on, T02)!, taskDetail(on, T01)!], { notes } = rows('', 'done', on);
      return {
        notes: read('', on).notes.slice(1).map(n => n.split('；').slice(1).join('；')), agents: read('source=agents', on).notes[3].split('；')[1], alone: read('project=krino&product=claude', on).lead, table: notes,
        T02: detailText(on, T02, T02d), T01: detailText(on, T01, T01d), lines: besideLines(on, T02d, 'cost', nameOf, '这个任务').map(l => [l.key, l.word, l.count, l.value, l.share]), foot: footOf(on, nameOf)[1].text.split('。')[1],
      };
    });
    const alone = 'krino，只算 Claude Code，从 12-21 起一共 $2.0。都是只认得出项目的 Claude Code 审查。', hours = '活动小时：一个任务各会话的请求按时刻排，隔 10 分钟以上的空当按 10 分钟算；只看它自己的会话，不看';
    expect(own).toEqual({
      notes: ['其中 $8.0 是 Claude Code 审查', '其中 $2.0 是只认得出项目的 Claude Code 审查', 'Claude Code 的审查是单独开的会话，算主会话'], agents: 'Claude Code 的审查是单独开的会话，算主会话，不在里面',
      alone: alone.replace('只算 Claude Code，', ''), table: expect.stringContaining(`“没有查到自己的会话”的 1 个：只有 Claude Code 审查，算做完一个任务要多少时不算它们。${hours} Claude Code 的审查。`),
      T02: '自己的会话从 12-23 08:12 至 12-24 09:54，活动 16.7 小时。子代理用掉 81%（Claude Code 审查算主会话）。', T01: '没有查到自己的会话，只有 Claude Code 审查：12-25 11:12 至 12-25 11:54。',
      lines: [['claude', 'Claude Code 审查', 1, '$5.0', '占这个任务 1%']], foot: 'Claude Code 给一个任务做的审查，算那个任务的；只认得出项目的，和项目会话放在一起',
    });
    expect(all).toEqual({
      notes: ['其中 $8.0 是 Claude Code 审查，$22 是 Antigravity 审查与别的会话', '其中 $2.0 是只认得出项目的 Claude Code 审查，$2.0 是只认得出项目的 Antigravity 审查', 'Claude Code 与 Antigravity 的审查是单独开的会话，算主会话'],
      agents: 'Claude Code 与 Antigravity 的审查是单独开的会话，算主会话，不在里面', alone,
      table: expect.stringContaining(`“没有查到自己的会话”的 1 个：只有 Claude Code 审查和 Antigravity 审查，算做完一个任务要多少时不算它们。${hours} Claude Code 与 Antigravity 的审查。`),
      T02: '自己的会话从 12-23 08:12 至 12-24 09:54，活动 16.7 小时。子代理用掉 77%（Claude Code 与 Antigravity 审查算主会话）。', T01: '没有查到自己的会话，只有 Claude Code 审查和 Antigravity 审查：12-25 09:12 至 12-25 11:54。',
      lines: [['claude', 'Claude Code 审查', 1, '$5.0', '占这个任务 1%'], ['review', 'Antigravity 审查', 2, '$17', '占这个任务 4%'], ['other', 'Antigravity 别的会话', 1, '$1.0', '占这个任务不到 1%']],
      foot: 'Claude Code 与 Antigravity 给一个任务做的审查，算那个任务的；只认得出项目的，和项目会话放在一起',
    });
  });
  it('holds of a project of which only reviews are known, and of one that has its own session too', () => {
    const one = read('project=krino', tallyOf(second));
    expect([one.lead, one.values, one.notes[2]]).toEqual(['krino，从 12-21 起一共 $2.0。都是只认得出项目的 Antigravity 审查。', ['$2.0', '没有', '$2.0', '0%'], '都是只认得出项目的 Antigravity 审查']);
    expect(read('project=krino').notes[2]).toBe('1 个项目，开过 1 个会话，占 14%（分不开的一段不算）；其中 $2.0 是只认得出项目的 Antigravity 审查');
    // Beside sessions for tasks the share of what is only reviews has its own word.
    expect(read('product=antigravity', tallyOf(second)).lead).toContain('Antigravity 审查占 90%，只认得出项目的 Antigravity 审查占 10%。');
    const { beside } = page('project=krino', tallyOf({ ...second, antigravity: { ...second.antigravity!, sessions: second.antigravity!.sessions.map(s => ({ ...s, work: 'other' as const })) } })).totals;
    expect(besideText(beside, 'leads', 'cost')).toBe('都是只认得出项目的 Antigravity 会话');
    expect(besideText({ tasks: { alone: false, by: [{ product: 'antigravity', amount: { main: 0, agents: 0, total: 0, unread: ['Antigravity 2'] }, reviews: true }] } }, 'tasks', 'week')).toBe('其中有 Antigravity 审查，说不准');
  });
});

it('has the kinds of token of a task with what each cost, and says which session was told by the list', () => {
  const kinds: UsageSession = {
    ...session({ project: 'kosmo', task: 'kosmo/0.1/F00/T00', listed: true, work: 'proof', hours: [[3, 1, 1]] }),
    tokens: [[10, 2_000, 30_000, 400_000], [5, 0, 0, 0]], cost: [[100, 40_000, 150_000, 8_000], [100, 0, 0, 0]],
  };
  const of = tallyOf(reportOf([kinds])), detail = taskDetail(of, 'kosmo/0.1/F00/T00')!;
  expect(tokenRows(detail.by[0]).map(r => [r.word, r.tokens, r.cost, r.share])).toEqual([['输出', '2,000', '$4.0', '20%'], ['缓存写入', '3.0 万', '$15', '76%'], ['缓存读取', '40 万', '$0.8', '4%'], ['输入', '15', '不到 $0.1', '不到 1%']]);
  expect(tokensText(detail.by[0])).toBe('数量最多的是缓存读取，最花钱的是缓存写入。');
  expect(sessionLines(of, detail, 'cost', nameOf)).toMatchObject([{ name: '第 1 个', note: '证明；标题认不出，照对照表认的', account: 'Claude Code 1' }]);
});

it('says of a task without a session that none was found, or that it was closed before all this', () => {
  const [old, late] = ['2026-12-20T10:00:00Z', '2026-12-22T10:00:00Z'].map(addedAt => buildAtlas({ ...columnsCore, entities: [...columnsCore.entities, closing('koine/0.4/A00/T00', addedAt, 'progress/history/koine/2026-12-20-a00-t00-close.md')] } as unknown as typeof columnsCore));
  expect(nothingText(tally, old, 'koine/0.4/A00/T00')).toBe('它在 2026-12-20 关闭，这份数从 12-21 起，不含它。');
  expect(nothingText(tally, late, 'koine/0.4/A00/T00')).toBe('从 12-21 起，没有查到做这个任务的会话。');
  expect(nothingText(tally, late, 'koine/0.4/A01/T00')).toBe('从 12-21 起，没有查到做这个任务的会话。');
});

it('takes the short names of the accounts from the topic of the sessions, where there is one', () => {
  expect(namesOf(columnsLive({ topics: { sessions: topic } }))('账号 1')).toBe('Claude Code 1');
  const named = { ...topic, accounts: topic.accounts.map(a => (a.name === '账号 2' ? { ...a, short: 'north-2' } : a)) };
  expect(namesOf(columnsLive({ topics: { sessions: named } }))('账号 2')).toBe('Claude Code 2 · north-2');
  const its = { ...named, antigravity: [{ name: 'Antigravity 1', short: 'west-1' }] };
  expect(['Antigravity 1', 'Antigravity 2', '账号 2'].map(namesOf(columnsLive({ topics: { sessions: its } })))).toEqual(['Antigravity 1 · west-1', 'Antigravity 2', 'Claude Code 2 · north-2']);
  expect([namesOf(columnsLive({ topics: {} }))('账号 2'), namesOf(columnsLive({ topics: { sessions: { state: 'unknown' } } }))('账号 2')]).toEqual(['Claude Code 2', 'Claude Code 2']);
});

/** How near two of the labels come to each other. */
function closest(labels: readonly Label[]): number {
  const boxes = labels.map(l => { const w = widthOf(l.text), from = l.x - (l.at === 'end' ? w : l.at === 'middle' ? w / 2 : 0); return [from, from + w]; });
  return Math.min(Infinity, ...boxes.slice(1).map(([from], i) => from - boxes[i][1]));
}

describe('the columns', () => {
  const f: Frame = { width: 240, left: 40, top: 20, high: 100, cells: 5, max: 200 };
  it('stand in the middle of their places, and a place finds its column', () => {
    expect([0, 4].map(i => middleOf(f, i))).toEqual([60, 220]);
    expect([0, 40, 79, 81, 500].map(x => cellAt(f, x))).toEqual([0, 0, 0, 1, 4]);
  });
  it('are as high as what they are worth, their parts one on the other', () => {
    const { parts, y } = barOf(f, 0, [100, 0, 50]);
    expect([y, parts[1], parts.length]).toEqual([45, '', 3]);
    expect(parts[0]).toMatch(/^M48,120V/); // from the base line
    expect(barOf(f, 0, [0, 0])).toEqual({ parts: ['', ''], y: 118.5 });
    expect(barOf(f, 0, [0.5, 0.2]).parts.map(p => p !== '')).toEqual([false, true]); // too low to be seen: a line
  });
  it('are one shape for each part of all of them', () => {
    const values = [[100, 0], [0, 0], [30, 50]], [first, second] = rowOf(f, values);
    expect(first).toBe(values.map((v, i) => barOf(f, i, v).parts[0]).join(''));
    expect(second).toBe(barOf(f, 2, [30, 50]).parts[1]);
    expect(rowOf(f, [])).toEqual([]);
  });
  it('know where an hour begins, within a day too', () => {
    const day = (n: number) => ({ from: n * 24, to: (n + 1) * 24, day: `${n}` });
    expect([0, 12, 24, 30, 120].map(hour => placeOf(f, [0, 1, 2, 3, 4].map(day), hour))).toEqual([40, 60, 80, 90, 240]);
  });
  it('have a figure each where all fit, else the highest alone', () => {
    expect(capsOf(f, [10, 0, 200, 30, 4], 'cost').map(l => l.text)).toEqual(['$10', '$200', '$30', '$4.0']);
    expect(capsOf({ ...f, cells: 20 }, [10, 0, 200, 30], 'cost').map(l => l.text)).toEqual(['$200']);
    expect(capsOf({ ...f, cells: 20 }, [200, 30], 'cost')).toMatchObject([{ text: '$200', x: 40, at: 'start' }]); // beside the figures of the scale, not over them
  });
  it('have a scale of clean steps', () => {
    expect([ticksOf(6480), ticksOf(0.9), ticksOf(0)]).toEqual([[2000, 4000, 6000], [0.25, 0.5, 0.75], []]);
    expect([tickText(2000, 6480, 'cost'), tickText(0.25, 0.9, 'cost'), tickText(50, 90, 'week'), tickText(50, 180, 'week'), tickText(2e6, 9e6, 'output')]).toEqual(['$2,000', '$0.25', '50%', '0.5 个号', '200 万']);
  });
  it('have their days under them, some of them where not all fit, and the last one always', () => {
    const days = Array.from({ length: 40 }, (_, i) => `2026-12-${i}`);
    expect(dayLabels({ ...f, cells: 3 }, ['2026-12-26', '2026-12-27', '2026-12-28']).map(l => l.text)).toEqual(['12-26', '12-27', '12-28']);
    const few = dayLabels({ ...f, cells: 40 }, days);
    expect([few.length, few.at(-1)]).toEqual([5, { x: 240, text: '12-39', at: 'end' }]);
    for (const width of [150, 240, 330, 540]) for (let n = 1; n <= 61; n++) {
      const g = { ...f, width, cells: n }, labels = dayLabels(g, Array.from({ length: n }, (_, i) => `2026-12-${10 + i}`));
      expect(closest(labels), `${n} days on ${width} px`).toBeGreaterThan(6);
    }
  });
  it('have the hours or the days they are of', () => {
    const cells = (from: number, to: number) => cellsOf(tally, [from, to].map(hour => ({ hour }) as never), 'hour'), clock = (hour: number) => `${String(hour % 24).padStart(2, '0')}:00`;
    const short = hourLabels({ ...f, width: 600, cells: 9 }, cells(h(23, 20), h(24, 4)), clock);
    expect([short.labels.map(l => l.text), short.lines.length]).toEqual([['12-23', '21:00', '22:00', '23:00', '12-24', '01:00', '02:00', '03:00', '04:00'], 1]);
    expect(hourLabels({ ...f, width: 300, cells: 9 }, cells(h(23, 20), h(24, 4)), clock).labels.map(l => l.text)).toEqual(['12-23', '22:00', '12-24', '02:00', '04:00']);
    const more = hourLabels({ ...f, width: 540, cells: 36 }, cells(h(24, 8), h(25, 19)), clock); // not quite 14 px an hour
    expect([more.labels.map(l => l.text), more.lines.length]).toEqual([['12-24', '12:00', '18:00', '12-25', '06:00', '12:00', '18:00'], 1]);
    for (const width of [240, 330, 540]) for (let n = 1; n <= 120; n += 7) for (const begins of [0, 5, 23]) {
      expect(closest(hourLabels({ ...f, width, cells: n }, cells(begins, begins + n - 1), clock).labels), `${n} hours from ${begins} on ${width} px`).toBeGreaterThan(6);
    }
    const half = hourLabels({ ...f, width: 300, cells: 60 }, cells(h(24, 0), h(26, 11)), clock);
    expect(half.labels.map(l => l.text)).toEqual(['12-24', '12:00', '12-25', '12:00', '12-26']);
    const long = hourLabels({ ...f, cells: 60 }, cells(h(23, 20), h(26, 7)), clock);
    expect([long.labels.map(l => l.text), long.lines.length]).toEqual([['12-24', '12-25', '12-26'], 3]); // no room for the 4 hours of the first day; the 8 of the last have none either, but nothing beside them
    // On a tablet a day is narrower than its date: every other one has it, from the last one back.
    expect(hourLabels({ ...f, cells: 132 }, cells(0, 131), clock).labels.map(l => l.text)).toEqual(['12-22', '12-24', '12-26']);
    // An upright line goes through a label at both its ends too, wherever it is written from.
    for (const at of ['start', 'middle', 'end'] as const) { const wide = [20, 50, 80].map(x => crossed({ x: 50, text: '12-24', at }, x)); expect(wide, at).toEqual({ start: [false, true, true], middle: [false, true, false], end: [true, true, false] }[at]); }
  });
});

it('puts the tasks of a project on one axis, and the words for two of them where they stay on it', () => {
  const { at, ticks, me, median } = axisOf(416, [40, 80, 120, 174, 300], 300, 120, 'cost');
  expect([at(0), at(300), at(120)]).toEqual([8, 408, 168]);
  expect(ticks.map(l => l.text)).toEqual(['$0', '$100', '$200', '$300']);
  expect([me, median]).toEqual([{ x: 416, text: '这一个 $300', at: 'end' }, { x: 168, text: '中位数 $120', at: 'middle' }]);
  expect(closest(ticks)).toBeGreaterThan(6);
});

it('begins its report at midnight in Los Angeles', () => expect(t(h(28, 8))).toBe('2026-12-28T16:00:00.000Z'));
