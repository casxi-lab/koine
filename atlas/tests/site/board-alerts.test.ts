// The overview's 异常条 (src/board/alerts.ts; koine/0.4/A01/T00 D2) on the sample of tests/fixtures/board/sample.ts: each
// kind (that a project's session is to be handed over has tests/site/handoff.test.ts), several of one kind, which rejected claim leaves nothing to put right, and what is said of a source
// that cannot be seen, which is never that nothing is wrong. The time is given.

import { describe, expect, it } from 'vitest';
import { boardProjection, boardRecent } from '../../ledger/board-view.ts';
import { ALERT_KINDS, alertsOf, noteOf } from '../../src/board/alerts.ts';
import { leadAlerts } from '../../src/board/handoff.ts';
import type { AntigravityReading } from '../../src/board/sessions.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { confirm, core, event, github, live, mac, NOW, phase, updates } from '../fixtures/board/sample.ts';
import { published } from '../fixtures/sessions/sample.ts';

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
    // While the Mac is silent the quotas are not told of as well, nor is a session that its account's would end.
    expect(alerts.map(a => a.kind)).toEqual(ALERT_KINDS.filter(k => k !== 'quota' && k !== 'handoff'));
    const here = live();
    expect(alertsOf(atlas, { ...here, topics: { ...here.topics, mac: mac.online, sessions: published(2, NOW) } }, updates, NOW, leadAlerts).alerts.map(a => a.kind)).toEqual(ALERT_KINDS.filter(k => k !== 'mac'));
  });
  it('the Mac: how long it has been silent, and what stands still', () => {
    expect(of('mac').items.map(i => i.text)).toEqual(['这台 Mac 已 12 分钟没有联系服务器，对账与上站都停着']);
    expect(texts(live(), 'mac', NOW + 3 * 3_600_000)[0]).toContain('已 3 小时没有联系');
    expect(texts(live(), 'mac', NOW + 72 * 3_600_000)[0]).toContain('已 3 天没有联系');
  });
  it('the export behind main, with where the details are', () => {
    expect(of('export').items).toMatchObject([{ to: '/quality', source: { src: { path: 'HEAD.json' } } }]);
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
  it('of a project in shadow mode is none', () => {
    expect(rejected({ ...reject('close'), mode: 'shadow' })).toHaveLength(1);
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

describe('a rejected disposition of a finding (DD-587)', () => {
  const task = `${B}/T02`, DD = 'DD-02';
  const claim = (verb: 'confirm' | 'reject', how: string, more: object) =>
    event(`claim.${verb}`, DD, { claim: 'finding', record: 'progress/history/koine/2026-12-24-a01-t02-start.md', values: { [how]: [DD], task }, ...more });
  const opened = event('finding.open', DD, { stage: 'koine/0.4', date: '2026-12-23', severity: '低', origin: '样例', text: '样例', suggestion: '样例', assignees: [task] });
  const settled = (how: string) => [opened, claim('confirm', how, { commit: 'c'.repeat(40) })];
  const elsewhere = `not-assigned: ${DD} is not assigned to ${task}`;
  /** The state of the finding, and what is said of it with the whole ledger and with a phone's part. */
  const told = (...more: EventDraft[]) => {
    const l = live({}, more), phone = { ...l, projection: boardProjection(l.projection!), recent: boardRecent(l.recent!.events) };
    const of = (x: BoardLive) => alertsOf(calm, x, null, NOW).alerts.filter(a => a.kind === 'reject').flatMap(a => a.items).filter(i => i.text.includes(DD)).map(i => i.detail);
    return [l.projection!.groups.main.findings[DD].state, of(l), of(phone)];
  };

  it('is told of no more once the finding is settled, by whichever disposition', () => {
    // As the ledger had it at 15122 and 15608: absorbed, and then listed again by the start record and by the closing one.
    expect(told(...settled('absorbs'), claim('reject', 'absorbs', { reason: elsewhere }))).toEqual(['ABSORBED', [], []]);
    expect(told(...settled('absorbs'), claim('reject', 'absorbs', { reason: elsewhere }), claim('reject', 'resolves', { reason: elsewhere }))).toEqual(['ABSORBED', [], []]);
    expect(told(...settled('resolves'), claim('reject', 'resolves', { reason: elsewhere }))).toEqual(['RESOLVED', [], []]);
  });

  it('is told of while the finding is still to be settled, with the reason', () => {
    const said = [`${DD} · ${elsewhere}`];
    expect(told(opened, claim('reject', 'resolves', { reason: elsewhere }))).toEqual(['OPEN', said, said]);
    expect(told(...settled('defers'), claim('reject', 'resolves', { reason: elsewhere }))).toEqual(['DEFERRED', said, said]);
  });

  it('is told of for any other reason, whatever the finding is', () => {
    const reason = 'cross-project: the finding is another project\'s';
    expect(told(...settled('absorbs'), claim('reject', 'resolves', { reason }))).toEqual(['ABSORBED', [`${DD} · ${reason}`], [`${DD} · ${reason}`]]);
    expect(told(...settled('absorbs'), claim('reject', 'resolves', {}))).toEqual(['ABSORBED', [`${DD} · 驳回的原因没有读到`], [`${DD} · 驳回的原因没有读到`]]);
  });
});

describe('a quota that cannot be read', () => {
  const quota = (sessions: unknown, topics: Record<string, unknown> = {}, more: Partial<BoardLive> = {}, now = NOW) => texts(well({ sessions, ...topics }, more), 'quota', now);
  const report = published(2, NOW);
  /** The report with one account of Antigravity's alone, read or not for this reason, and these of its two groups. */
  const antigravity = (why: AntigravityReading['why'], ...groups: ('gemini' | '3p')[]) => ({
    ...report, accounts: [],
    antigravity: [{
      name: 'Antigravity 1', short: 'alpha', at: why ? null : '2026-12-24T11:59:00Z', why, lastAt: '2026-12-24T01:00:00Z',
      groups: groups.map(id => ({ id, week: why ? null : 12, resets: null, five: null, fiveResets: null, lastWeek: why ? 40 : null, hours: null })),
    }],
  });

  it('is told with the account and the reason, and leads to 会话与用量', () => {
    expect(quota(report)).toEqual(['Claude Code 3 的额度读不到：登录过期了，用这个号运行一次就恢复；上一次读到已用 69%，昨天 21:59']);
    expect(alertsOf(calm, well({ sessions: report }), null, NOW).alerts).toMatchObject([{ kind: 'quota', title: '1 个号的额度读不到', items: [{ to: '/sessions' }] }]);
  });

  it('is one for each account, though Antigravity\'s has two groups; of one group alone its name is there', () => {
    expect(quota(antigravity('unreadable', 'gemini', '3p'))).toEqual(['Antigravity 1 · alpha 的额度读不到：用量读不出来']);
    expect(quota(antigravity(null, 'gemini'))).toEqual(['Antigravity 1 · alpha（Claude 与 GPT）的额度读不到：用量读不出来']);
  });

  it('is a fault where the sign-in ran out, the reading cannot be used or is too old, and not where nobody is signed in', () => {
    for (const why of ['closed', 'signed-out', 'none'] as const) expect(quota(antigravity(why, 'gemini', '3p')), why).toEqual([]);
    expect(quota(antigravity('old', 'gemini', '3p'))).toHaveLength(1);
    const old = quota(report, {}, {}, NOW + 20 * 60_000);
    expect(old).toHaveLength(5);
    expect(old[0]).toBe('Claude Code 1 · alpha 的额度读不到：读数太旧；上一次读到已用 85%，今天 03:59');
    // Cut off, the readings are as old as they were then.
    expect(quota(report, {}, { phase: 'retrying', heard: NOW }, NOW + 20 * 60_000)).toHaveLength(1);
  });

  it('is not told account by account while the Mac is silent, nor of a server without the sessions', () => {
    expect(quota(report, { mac: mac.offline })).toEqual([]);
    expect(quota({ ...report, state: 'silent', last: '2026-12-24T11:45:00Z' })).toEqual([]);
    expect(quota(undefined)).toEqual([]);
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
  it('a main whose checks did not all run, or that has none: not failed, and not passed', () => {
    const none = { total: 0, running: 0, failed: [], failures: 0, cancelled: 0 };
    const mains = (...checks: object[]) => well({ github: {
      ...github, pulls: [], repos: checks.map((_, i) => ({ repo: `casxi-lab/${'abcd'[i]}`, checks: true })),
      mains: checks.map((c, i) => ({ repo: `casxi-lab/${'abcd'[i]}`, head: '1'.repeat(40), checks: { ...none, ...c } })),
    } });
    const cut = { total: 9, cancelled: 3 };
    expect(unseen(mains({ total: 9 }, { total: 9, running: 2 }))).toEqual([]);
    expect(unseen(mains(cut, { total: 9 }))).toEqual(['a 的 main 有 3 项检查没跑完']);
    expect(unseen(mains(cut, {}, cut))).toEqual(['a、c 的 main 有检查没跑完', 'b 的 main 上还没有检查']);
    expect(unseen(mains(cut, cut, cut))).toEqual(['a 等 3 个仓库的 main 有检查没跑完']);
    // Where the checks cannot be read, that alone; where one failed, the alert alone.
    const l = mains({}, { ...cut, failed: ['build'], failures: 1 });
    const topic = l.topics.github as typeof github;
    const { alerts, unseen: notes } = alertsOf(calm, { ...l, topics: { ...l.topics, github: { ...topic, repos: [{ repo: 'casxi-lab/a', checks: false }, topic.repos[1]] } } }, null, NOW);
    expect([alerts.map(a => a.kind), notes]).toEqual([['ci'], ['a 的 CI 读不到']]);
  });
  it('the last events, how far back they go, and the ledger', () => {
    expect(unseen(well({}, { recent: null }))).toEqual(['还没有读到最近的事件，对账驳回与可以关闭的任务可能不全']);
    expect(unseen(well({}, { recent: null, projection: null }))).toEqual(['还没有读到台账']);
    const l = well();
    expect(unseen({ ...l, recent: { after: 10, events: l.recent!.events.slice(10) } })).toEqual(['对账驳回只看最近 500 条事件']);
    // Said once: a rejection found there says it itself.
    const found = live({}, [event('claim.reject', `${B}/T02`, { claim: 'close', record: 'progress/history/koine/2026-12-24-a.md', values: {}, reason: '样例' })]);
    expect(alertsOf(calm, { ...found, recent: { after: 10, events: found.recent!.events.slice(10) } }, null, NOW).unseen).not.toContain('对账驳回只看最近 500 条事件');
  });
  it('anything, before the first answer', () => {
    for (const phase of ['retrying', 'expired'] as const) {
      expect(unseen({ phase, heard: null, projection: null, spec: null, recent: null, topics: {} })).toEqual(['还不知道 Mac 在不在线', '还没有读到台账', 'PR 与 CI 现在读不到']);
    }
    // A server without the path has none of it.
    expect(unseen({ phase: 'off', heard: null, projection: null, spec: null, recent: null, topics: {} })).toContain('PR 与 CI 还没有接上');
  });
});

it('while the channel is interrupted the time is that of its last answer', () => {
  const l = live({ phase: 'retrying', heard: NOW }, [phase(`${B}/T02`, 1, 'fixing')]);
  expect(texts(l, 'mac', NOW + 9 * 3_600_000)[0]).toContain('已 12 分钟没有联系');
});

it('beside the cards: from when they are, once the channel is interrupted', () => {
  const HOUR = 3_600_000; // NOW is 04:01 in the project's time zone
  expect(noteOf(live(), NOW)).toBeUndefined();
  expect(noteOf(live({ phase: 'retrying', heard: NOW }), NOW + 9 * HOUR)).toBe('已中断，照 04:01 的数据');
  expect(noteOf(live({ phase: 'expired', heard: NOW }), NOW + 24 * HOUR)).toBe('登录过期，已中断，照 2026-12-24 04:01 的数据');
  expect(noteOf(live({ phase: 'off', projection: null }), NOW)).toBe('读不到台账，只列数据包里还开着的决定');
  expect(noteOf(live({ phase: 'connecting', projection: null }), NOW)).toBeUndefined();
});
