// The overview's 异常条 (src/board/alerts.ts; koine/0.4/A01/T00 D1) on the sample of tests/fixtures/board/sample.ts: each
// of the five kinds, several of one kind, and what is said of a source that cannot be seen, which is never that nothing
// is wrong. The time is given.

import { describe, expect, it } from 'vitest';
import { ALERT_KINDS, alertsOf } from '../../src/board/alerts.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { confirm, core, event, github, live, mac, NOW, phase, updates } from '../fixtures/board/sample.ts';

const atlas = buildAtlas(core);
const calm = buildAtlas({ ...core, diagnostics: [] });
const B = 'koine/0.4/A01';
/** Without anything wrong: the Mac is there, no check failed, and the rejected criterion was confirmed after all. */
const well = (topics: Record<string, unknown> = {}, more: Partial<BoardLive> = {}) => {
  const l = live({}, [confirm(`${B}/T01`, 'checked', { criteria_checked: ['D1'] })]);
  return { ...l, topics: { github: { ...github, repos: github.repos.slice(0, 1), pulls: [], mains: [] }, mac: mac.online, ...topics }, ...more };
};
const texts = (l: BoardLive, kind: string, now = NOW) => alertsOf(calm, l, null, now).alerts.filter(a => a.kind === kind).flatMap(a => a.items.map(i => i.text));

describe('the alerts', () => {
  const { alerts } = alertsOf(atlas, live(), updates, NOW);
  const of = (kind: string) => alerts.find(a => a.kind === kind)!;

  it('are a line for each kind, in the frozen order', () => {
    expect(alerts.map(a => a.kind)).toEqual([...ALERT_KINDS]);
  });
  it('the Mac: how long it has been silent, and what stands still', () => {
    expect(of('mac').items.map(i => i.text)).toEqual(['这台 Mac 已 12 分钟没有联系服务器，对账与上站都停着']);
    expect(texts(live(), 'mac', NOW + 3 * 3_600_000)[0]).toContain('已 3 小时没有联系');
    expect(texts(live(), 'mac', NOW + 72 * 3_600_000)[0]).toContain('已 3 天没有联系');
  });
  it('the export behind main, with the diagnostic\'s own words', () => {
    expect(of('export').items).toMatchObject([{ detail: core.diagnostics[0].message, to: '/quality', source: { src: { path: 'HEAD.json' } } }]);
  });
  it('a rejected claim: what of which task, and the event', () => {
    expect(of('reject').items).toMatchObject([{ text: '对账驳回：推进卡 的 D1', entity: `${B}/T01`, source: { ledger: { seq: 21 } } }]);
  });
  it('failed checks of main and of open pull requests, not of a draft; several are one line with their number', () => {
    expect(of('ci')).toMatchObject({ title: 'CI 没过 2 处', items: [{ text: 'CI 没过：koine 的 main（image）' }, { text: 'CI 没过：koine#1842（build 等 2 项）' }] });
  });
  it('the pusher\'s failures in a row', () => {
    expect(of('updates').items).toEqual([{ text: '数据更新连续失败 4 次，自 2026-12-24 03:00', detail: updates.error }]);
  });
});

describe('a rejected claim', () => {
  const record = 'progress/history/koine/2026-12-24-a.md';
  const reject = (claim: string) => event('claim.reject', `${B}/T02`, { claim, record, values: {}, reason: '样例' });
  const rejected = (...more: EventDraft[]) => texts(live({}, more), 'reject');

  it('of another kind is found in the last events, which it says; once it is made again it is gone', () => {
    expect(rejected(reject('close'))).toEqual(['对账驳回：推进卡 的 D1', '对账驳回：手机底栏 的关闭（只看最近 500 条事件）']);
    expect(rejected(reject('close'), event('claim.propose', `${B}/T02`, { claim: 'close', record, values: {} }))).toHaveLength(1);
    // A claim of another kind, or on another task, does not answer it.
    expect(rejected(reject('close'), event('claim.propose', `${B}/T02`, { claim: 'start', record, values: {} }))).toHaveLength(2);
  });
  it('is told once where both the projection and the events have it, and with the projection alone', () => {
    expect(rejected()).toHaveLength(1);
    expect(texts(live({ recent: null }), 'reject')).toEqual(['对账驳回：推进卡 的 D1']);
  });
  it('of a closed task\'s criteria is over', () => {
    const l = live({ recent: null }, [confirm(`${B}/T01`, 'close', { result: 'PASS' })]);
    expect(texts(l, 'reject')).toEqual([]);
  });
});

describe('what cannot be seen', () => {
  const unseen = (l: BoardLive, now = NOW) => {
    const { alerts, unseen: notes } = alertsOf(calm, l, null, now);
    expect(alerts).toEqual([]);
    return notes;
  };

  it('is nothing when every source is there', () => {
    expect(unseen(well())).toEqual([]);
  });
  it('the Mac before its first contact, by how long the server has run', () => {
    expect(unseen(well({ mac: mac.unknown }))).toEqual(['还不知道 Mac 在不在线']);
    expect(unseen(well({ mac: mac.unknown }), NOW + 4 * 60_000)).toEqual(['服务启动 7 分钟，还没有收到 Mac 的联系']);
    expect(unseen(well({ mac: undefined }))).toEqual(['还不知道 Mac 在不在线']);
  });
  it('the pull requests and their checks', () => {
    expect(unseen(well({ github: undefined }))).toEqual(['PR 与 CI 还没有接上']);
    expect(unseen(well({ github: { state: 'empty' } }))).toEqual(['PR 与 CI 还没有接上']);
    expect(unseen(well({ github: { state: 'unusable' } }))).toEqual(['PR 与 CI 现在读不到']);
    expect(unseen(well({ github: { ...github, pulls: [], mains: [] } }))).toEqual(['krepi 的 CI 读不到']);
  });
  it('the last events, and the ledger', () => {
    expect(unseen(well({}, { recent: null }))).toEqual(['还没有读到最近的事件，对账驳回可能不全']);
    expect(unseen(well({}, { recent: null, projection: null }))).toEqual(['还没有读到台账']);
  });
});

it('while the channel is interrupted the time is that of the interruption', () => {
  const l = live({ phase: 'retrying', since: NOW }, [phase(`${B}/T02`, 1, 'fixing')]);
  expect(texts(l, 'mac', NOW + 3_600_000)[0]).toContain('已 12 分钟没有联系');
});
