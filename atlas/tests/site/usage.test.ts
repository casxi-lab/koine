// The quotas of 会话与用量 in words and places (src/board/usage.ts, src/board/quota-lanes.ts; koine/0.4/A01/T03 D4 and D5): a
// report of the collector there was before and one of the new, each as it was printed; every state's sentence, with the row of
// progress/data/koine-0.4/a01-t03-quota.tsv it is of; what is said when something was not read. The rules themselves are in
// tests/shared/forecast.test.ts, the page in e2e/sessions.spec.ts.

import { describe, expect, it } from 'vitest';
import { HOUR } from '../../shared/usage/forecast.ts';
import { daysOf, laneOf, leftOf, plotOf, roomLabel, widthOf, xOf } from '../../src/board/quota-lanes.ts';
import { sessionsOf, type AccountReading, type AntigravityReading, type SessionsTopic, type SessionsView } from '../../src/board/sessions.ts';
import {
  courseText, fewText, FIRST, freshText, groupText, hourAt, isOld, LAST, lineName, nextOf, percent, readoutOf, resetText, roomNotes, roomsOf, roomText, STATE, stepAt, unreadText, usageOf, when, type Line,
} from '../../src/board/usage.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { core, live } from '../fixtures/board/sample.ts';
import { published, session } from '../fixtures/sessions/sample.ts';

/** 04:00 in the site's time zone. */
const NOW = Date.parse('2026-12-25T12:00:00Z');
const atlas = buildAtlas(core);
const viewOf = (topic: SessionsTopic): SessionsView => sessionsOf(atlas, { ...live(), topics: { sessions: topic } });
const iso = (hours: number) => new Date(NOW + hours * HOUR).toISOString();

/** The 49 readings that end with `used`, from what each hour before it used, the last first; the last of these goes on. */
function hoursOf(used: number, rises: readonly number[]): number[] {
  const out = [used];
  while (out.length < 49) out.push(Math.max(0, Math.round((out.at(-1)! - (rises[out.length - 1] ?? rises.at(-1)!)) * 10) / 10));
  return out.reverse();
}
const every = (n: number, rise: number) => Array.from({ length: n }, () => rise);
const account = (name: string, week: number | null, resets: number | null, rises: readonly number[] = [0], more: Partial<AccountReading> = {}): AccountReading => ({
  name, read: 'ok', week, resets: resets === null ? null : iso(resets), usageAt: week === null ? null : iso(0), usageWhy: week === null ? 'expired' : null,
  hours: week === null ? null : hoursOf(week, rises), ...more,
});
const topicOf = (accounts: AccountReading[], antigravity: AntigravityReading[] = [], sessions = [session('Koine 0.4')]): SessionsTopic =>
  ({ state: 'ok', accounts, antigravity, sessions, heavy: null, questions: [] });
const groupsOf = (...accounts: AccountReading[]) => usageOf(viewOf(topicOf(accounts)), NOW);
const lineOf = (...of: Parameters<typeof account>): Line => groupsOf(account(...of))[0].lines[0];
const said = ({ f }: Line) => [STATE[f.state].word, courseText(f, NOW)];

describe('a report of the collector there was before (28)', () => {
  const view = viewOf(published(1)), groups = usageOf(view, NOW), [claude] = groups;
  it('says what is used and when that is given anew, and works out nothing', () => {
    expect(isOld(view)).toBe(true);
    expect(groups.map(g => g.name)).toEqual(['Claude Code']);
    expect(claude.lines.map(l => [l.f.state, l.f.used && percent(l.f.used), resetText(l.f, NOW)])).toEqual([
      ['plain', '85%', '12-30 04:00 重置 · 还有 5 天'], ['plain', '99.6%', '12-27 13:00 重置 · 还有 2 天 9 小时'], ['unread', undefined, undefined], ['plain', '29%', '12-31 04:00 重置 · 还有 6 天'],
    ]);
    expect(claude.lines.map(l => STATE[l.f.state].word)).toEqual(['', '', '没有读数', '']);
    expect(claude.lines.map(l => unreadText(l.f, NOW))).toEqual([undefined, undefined, '登录过期了，用这个号运行一次就恢复', undefined]); // and nothing of an earlier reading
    expect(groupText(claude, NOW)).toBe('1 个没有读数');
    expect(nextOf(groups, NOW).map(n => [n.time, n.what, n.more])).toEqual([['12-27 13:00', 'Claude Code 2 重置', undefined], ['12-30 04:00', 'Claude Code 1 重置', undefined], ['12-31 04:00', 'Claude Code 4 重置', undefined]]);
  });
  it('has a lane with its week and no course', () => {
    const lanes = claude.lines.map(l => laneOf(l, plotOf(NOW, 640, false)));
    expect(lanes.map(l => l.marks.map(m => m.look).join(' '))).toEqual(['band next reset', 'band next reset', '', 'band reset band next reset']);
    expect(lanes.map(l => l.labels.map(t => t.text))).toEqual([['12-30 04:00 重置'], ['12-27 13:00 重置'], ['没有读数，不推算'], ['12-31 04:00 重置']]);
  });
});

describe('a report of the new collector', () => {
  const view = viewOf(published(2)), groups = usageOf(view, NOW), [claude, gemini, others] = groups;
  it('has the three groups, each with a line for all', () => {
    expect(isOld(view)).toBe(false);
    expect(groups.map(g => [g.name, groupText(g, NOW)])).toEqual([
      ['Claude Code', '1 个没有读数，1 个几乎用完，1 个约今天 20:15 用完，1 个够用到重置'],
      ['Antigravity：Gemini', '1 个够用到重置，1 个没有登录'],
      ['Antigravity：Claude 与 GPT', '1 个没有在用，1 个没有登录'],
    ]);
    expect(freshText(groups, NOW)).toBe('读数是 2 分钟以内的');
  });
  it('says how each account stands', () => {
    expect(claude.lines.map(l => [l.name, l.short, ...said(l), resetText(l.f, NOW)])).toEqual([
      ['账号 1', 'alpha', '会提前用完', '照近 24 小时的速度，约今天 20:15 用完', '12-30 04:00 重置 · 还有 5 天'], // 14.7 points at 0.9 an hour
      ['账号 2', 'north-2', '几乎用完', '几乎用完，等 12-27 13:00 重置', '12-27 13:00 重置 · 还有 2 天 9 小时'],
      ['账号 3', null, '没有读数', '没有读数，不推算', undefined],
      ['账号 4', 'delta', '够用到重置', '照近 24 小时的速度，够用到重置，那时约 58%', '12-31 04:00 重置 · 还有 6 天'],
    ]);
    // What was read last, and when; of a sign-out also that it is no reading of now (15, 16).
    expect(unreadText(claude.lines[2].f, NOW)).toBe('登录过期了，用这个号运行一次就恢复；上一次读到已用 69%，昨天 21:58');
    expect([gemini, others].map(g => unreadText(g.lines[1].f, NOW))).toEqual(['上次登录时读到已用 100%，12-19 07:58，不算现在的', '上次登录时读到已用 51%，12-19 07:58，不算现在的']);
    expect([gemini, others].flatMap(g => g.lines.map(l => l.five))).toEqual(['5 小时额度：已用 5%，今天 06:46 重置', undefined, '5 小时额度：没有在用', undefined]);
  });
  it('names the projects at work on an account by its sessions, not the one that leads', () => {
    expect(claude.lines.map(l => l.work)).toEqual(['在做：krepi 1', '在做：krepi 1、kalyx 1', '没有任务会话', '没有任务会话']);
    expect(gemini.lines[0]).not.toHaveProperty('work');
  });
  it('says what comes in the next days, and who can be used then', () => {
    expect(nextOf(groups, NOW).map(n => [n.time, n.what, n.more])).toEqual([
      ['约今天 20:15', 'Claude Code 1 · alpha 用完', '还能用 Claude Code 4 · delta'],
      ['12-27 13:00', 'Claude Code 2 · north-2 重置', '又能用了，这时能用 2 个'],
      ['12-30 04:00', 'Claude Code 1 · alpha 重置', '又能用了，这时能用 3 个'],
      ['12-31 04:00', 'Claude Code 4 · delta 重置', undefined],
      ['12-31 07:30', 'Antigravity 1 · north-2（Gemini）重置', undefined],
    ]);
    expect(roomsOf(groups, NOW).map(r => [r.time, r.count, r.names])).toEqual([
      ['现在', 2, 'Claude Code 1 · alpha、4 · delta'], ['约今天 20:15 起', 1, 'Claude Code 4 · delta'], ['12-27 13:00 起', 2, 'Claude Code 2 · north-2、4 · delta'], ['12-30 04:00 起', 3, 'Claude Code 1 · alpha、2 · north-2、4 · delta'],
    ]);
    expect(roomText(groups, NOW)).toBe('现在能用 2 个 Claude 账号：Claude Code 1 · alpha、4 · delta；约今天 20:15 起 1 个；1 个没有读数，不算在内');
    expect(roomNotes(groups)).toEqual(['一个号用完以后，它的活会转到别的号，别的号会用得更快，这里没有算。', '没有读数的不算在内。']);
  });
  it('names those that run out in the order in which they do', () => {
    const [claude] = groupsOf(account('账号 1', 30, 150, [1]), account('账号 2', 35, 110, [2]), account('账号 3', 91, 100, [0.5]));
    expect(groupText(claude, NOW)).toBe('1 个约今天 22:00 用完，1 个约 12-27 00:30 用完，1 个约 12-28 02:00 用完');
  });
  it('is read hour by hour', () => {
    const at = (step: number) => { const { time, rows } = readoutOf(groups, step, NOW); return [time, ...rows.map(r => r.value)]; };
    const none = ['没有登录', '没有在用', '没有登录'];
    expect(at(0)).toEqual(['现在，今天 04:00', '85%', '99.6%', '没有读数', '29%', '9%', '没有登录', '0%', '没有登录']);
    expect(at(-1).slice(0, 5)).toEqual(['今天 03:00', '84%', '99.6%', '没有读数', '29%']); // the last before that hour: 84.4 of 02:58
    expect(at(1)).toEqual(['今天 05:00，推算', '约 86%', '几乎用完', '没有读数', '约 29%', '约 10%', ...none]);
    expect(at(24)).toEqual(['明天 04:00，推算', '用完', '几乎用完', '没有读数', '约 34%', '约 13%', ...none]);
    expect(at(60)).toEqual(['12-27 16:00，推算', '用完', '新的一周', '没有读数', '约 41%', '约 18%', ...none]);
    expect(readoutOf(groups, 0, NOW).rows.map(r => r.name).slice(3, 5)).toEqual(['Claude Code 4 · delta', 'Antigravity 1 · north-2（Gemini）']);
    // The same name for the button of a line, which is alone when it is read out.
    expect([lineName(groups[0].lines[1]), lineName(groups[2].lines[0])]).toEqual(['Claude Code 2 · north-2', 'Antigravity 1 · north-2（Claude 与 GPT）']);
  });
});

describe('the sentence of each state', () => {
  it('五种之一: one time', () => expect(said(lineOf('账号 1', 41.7, 120, [...every(6, 1), ...every(15, 0.9), ...every(3, 0.7), 0.9]))).toEqual(['会提前用完', '照近 24 小时的速度，约 12-27 20:45 用完'])); // 64.75 hours on
  it('五种之二: both', () => expect(said(lineOf('账号 1', 76.2, 120, [...every(5, 2), 1.7, ...every(16, 0.6), 0.5, 0, 0.6]))).toEqual(['会提前用完', '照近 24 小时的速度，约明天 06:15 用完；照近 6 小时，约今天 16:15 用完']));
  it('五种之三: it cannot be said yet, and both in the small print', () => {
    const l = lineOf('账号 3', 5.3, 159, [2, 2, 1, 0.2, 0.1, ...every(43, 0)]);
    expect(said(l)).toEqual(['刚开始用，还说不准', '刚开始用，还说不准：照近 24 小时的速度，到重置时约 40%；照近 6 小时，约 12-29 15:15 用完']);
    expect(STATE.new.level).toBe('none'); // no green tick
    expect(fewText(l.f)).toBe('近 24 小时里只有 5 个小时在用');
    expect(roomNotes(groupsOf(account('账号 3', 5.3, 159, [2, 2, 1, 0.2, 0.1, ...every(43, 0)], { short: 'gamma' })))[1]).toBe('Claude Code 3 · gamma 近 24 小时里只有 5 个小时在用，也算在能用的里面，但说不准。');
  });
  it('刚重置: what was read before it is not said to be used now (22)', () => {
    // Read 6 minutes ago, given anew 3 minutes ago.
    const groups = groupsOf(account('账号 1', 95, -0.05, [0.5], { usageAt: iso(-0.1) })), l = groups[0].lines[0];
    expect([l.f.used, STATE[l.f.state].word, unreadText(l.f, NOW), resetText(l.f, NOW)]).toEqual([undefined, '刚重置，等新读数', '重置前读到已用 95%，今天 03:54', undefined]);
    expect(readoutOf(groups, 0, NOW).rows[0].value).toBe('等新读数');
  });
  it('of hours that were not read it is not said that nothing was used in them', () => {
    // 20 until 18 hours ago, then 6 hours that were not read, then 55; and 66.6 until 6 hours ago, two not read, then 85.
    const day = hoursOf(55, [0]).map((h, i) => (i < 31 ? 20 : i < 37 ? null : h)), six = hoursOf(85, [0]).map((h, i) => (i < 43 ? 66.6 : i < 45 ? null : h));
    const known = day.slice(-25).filter((h, i, all) => i > 0 && h !== null && all[i - 1] !== null).length;
    expect(fewText(lineOf('账号 1', 55, 100, [], { hours: day }).f)).toBe(`近 24 小时里读得到的 ${known} 个小时没有用`);
    const climbs = hoursOf(30, [1, 1, 1, 0]).map((h, i) => (i < 30 ? null : h));
    expect(fewText(lineOf('账号 1', 30, 100, [], { hours: climbs }).f)).toBe('近 24 小时里读得到 18 个小时，其中 3 个小时在用');
    expect(courseText(lineOf('账号 1', 85, 100, [], { hours: six }).f, NOW)).toContain('近 6 小时里读得到的 3 个小时没有用');
  });
  it('接近上限', () => expect(said(lineOf('账号 1', 85, 24, [...[0, 1].flatMap(() => [0.1, 0]), ...every(10, 0.1), ...every(34, 0)]))).toEqual(['接近上限', '接近上限，到重置时约 86%']));
  it('没有在用, 刚重置, and a week of which nothing says when it ends', () => {
    expect(said(lineOf('账号 1', 0, null))).toEqual(['没有在用', '没有在用']);
    expect(said(lineOf('账号 1', 60, -1, [0.5]))).toEqual(['刚重置，等新读数', '刚重置，等新读数']);
    expect(resetText(lineOf('账号 1', 60, -1, [0.5]).f, NOW)).toBeUndefined();
    expect(resetText(lineOf('账号 1', 50, null, [0.4]).f, NOW)).toBe('重置时间没有读数');
  });
  it('只有一个在重置之前: both', () => {
    const [word, text] = said(lineOf('账号 1', 40, 110, [...every(6, 1.5), ...every(8, 0.1), ...every(34, 0)]));
    expect([word, text]).toEqual(['够用到重置', '照近 24 小时的速度，够用到重置，那时约 85%；照近 6 小时，约明天 20:00 用完']);
  });
  it('近 6 小时没有用', () => expect(said(lineOf('账号 1', 60, 120, [...every(6, 0), ...every(42, 0.8)]))[1]).toBe('照近 24 小时的速度，约 12-27 22:45 用完；近 6 小时没有用'));
  it('读数不够: how many of the hours can be read', () => {
    const hours = hoursOf(40, [0.5]).map((h, i) => (i < 40 ? null : h));
    expect(fewText(lineOf('账号 1', 40, 120, [], { hours }).f)).toBe('近 24 小时里只有 8 个小时读得到');
  });
  it('why it cannot be read', () => {
    const why = (more: Partial<AccountReading>) => unreadText(lineOf('账号 1', null, null, [], more).f, NOW);
    expect((['expired', 'unreadable', 'old', 'none', null] as const).map(usageWhy => why({ usageWhy }))).toEqual(['登录过期了，用这个号运行一次就恢复', '用量读不出来', '读数太旧', '还没有读过', '还没有读过']);
    // One of more than 15 minutes ago is no reading of now, whatever has kept it.
    const old = lineOf('账号 1', 43, 100, [0.2], { usageAt: iso(-0.5) });
    const never = account('账号 1', null, null, [], { usageWhy: 'none', lastWeek: 42, lastAt: iso(-30) });
    expect([unreadText(groupsOf(never)[0].lines[0].f, NOW), unreadText(lineOf('账号 1', null, null, [], { usageWhy: 'none' }).f, NOW)]).toEqual(['没有新的读数；上一次读到已用 42%，12-23 22:00', '还没有读过']);
    expect([STATE[old.f.state].word, unreadText(old.f, NOW)]).toEqual(['没有读数', '读数太旧；上一次读到已用 43%，今天 03:30']);
  });
});

describe('Antigravity', () => {
  const one = (more: Partial<AntigravityReading>): AntigravityReading => ({ name: 'Antigravity 1', short: null, at: iso(0), why: null, lastAt: null, groups: [], ...more });
  const lines = (a: AntigravityReading) => usageOf(viewOf(topicOf([account('账号 1', 10, 100)], [a])), NOW).slice(1).map(g => g.lines[0]);
  const group = (id: 'gemini' | '3p', five: number | null, fiveResets: string | null = null) => ({ id, week: 20, resets: iso(90), five, fiveResets, lastWeek: null, hours: hoursOf(20, [0.1]) });
  it('has no group where none is read, and one that a reading does not have is not read', () => {
    expect(usageOf(viewOf(topicOf([account('账号 1', 10, 100)])), NOW)).toHaveLength(1);
    expect(lines(one({ groups: [group('gemini', 0)] })).map(l => l.f.state)).toEqual(['lasts', 'unread']);
    expect(lines(one({ at: null, why: 'closed' })).map(l => unreadText(l.f, NOW))).toEqual(['Antigravity 的 App 没有开', 'Antigravity 的 App 没有开']);
    expect(lines(one({ at: null, why: 'signed-out' })).map(l => unreadText(l.f, NOW))).toEqual(['没有以前的读数', '没有以前的读数']);
  });
  it('says how the quota of 5 hours stands', () => {
    const five = (...of: [number | null, (string | null)?]) => lines(one({ groups: [group('gemini', ...of)] }))[0].five;
    expect([five(79.9, iso(2)), five(80, iso(2)), five(50, iso(-0.1)), five(0), five(null)]).toEqual([
      '5 小时额度：已用 80%，今天 06:00 重置', '5 小时额度：接近上限，已用 80%，今天 06:00 重置', '5 小时额度：刚重置，等新读数', '5 小时额度：没有在用', '5 小时额度：没有读数',
    ]);
  });
});

describe('what cannot be said is not', () => {
  it('how many can be used, when no account was read', () => {
    const groups = groupsOf(account('账号 1', null, null), account('账号 2', null, null));
    expect([roomText(groups, NOW), nextOf(groups, NOW), freshText(groups, NOW), groupText(groups[0], NOW)]).toEqual(['Claude 账号都没有读数，说不出现在能用几个', [], undefined, '2 个没有读数']);
    expect([roomText(groupsOf(), NOW), groupText(groupsOf()[0], NOW)]).toEqual(['Claude 账号都没有读数，说不出现在能用几个', '没有读数']);
  });
  it('that one can be used, when all that were read are used up', () => {
    const groups = groupsOf(account('账号 1', 99, 50), account('账号 2', 95, 100, [0.9]), account('账号 3', null, null));
    expect(nextOf(groups, NOW)[0]).toMatchObject({ what: 'Claude Code 2 用完', more: '读到的账号都用完了' });
    expect(roomText(groups, NOW)).toBe('现在能用 1 个 Claude 账号：Claude Code 2；约今天 09:30 起 0 个；1 个没有读数，不算在内');
  });
  it('what the sessions of an account do, when they were not read', () => {
    const view = viewOf(topicOf([account('账号 1', 10, 100), account('账号 2', 10, 100, [0], { read: 'failed', short: 'north-2' })], [], [session('Koine 0.4 A01/T01'), session('Koine 0.4 A00/T00')]));
    expect(usageOf(view, NOW)[0].lines.map(l => l.work)).toEqual(['在做：koine 1', '会话读不到']); // the task of the other session is closed
  });
});

it('a time and a share in words', () => {
  expect([-28.5, -28, -4.5, 0, 19.9, 20, 43.9, 44].map(h => when(NOW + h * HOUR, NOW))).toEqual(['12-23 23:30', '昨天 00:00', '昨天 23:30', '今天 04:00', '今天 23:54', '明天 00:00', '明天 23:54', '12-27 00:00']);
  expect(when(Date.parse('2025-12-20T12:00:00Z'), NOW)).toBe('2025-12-20 04:00');
  expect([0, 0.02, 0.5, 43.2, 99.4, 99.5, 99.97, 100, 104.2].map(percent)).toEqual(['0%', '0.1%', '1%', '43%', '99%', '99.5%', '99.9%', '100%', '104%']);
});

it('the hours the reader goes through are the whole ones, and now', () => {
  const now = NOW + 0.7 * HOUR;
  expect([-2, -1, 0, 1, 2].map(step => (hourAt(step, now) - NOW) / HOUR)).toEqual([-1, 0, 0.7, 1, 2]);
  for (const step of [FIRST, -1, 0, 1, 24, LAST]) expect(stepAt(hourAt(step, now), now)).toBe(step);
  expect([stepAt(now - 99 * HOUR, now), stepAt(now + 999 * HOUR, now)]).toEqual([FIRST, LAST]);
});

describe('the lanes', () => {
  const lines = groupsOf(
    account('账号 1', 99.6, 102, [0.1]), account('账号 2', 99.6, 9, [0.1]), account('账号 3', 76.2, 134, [...every(5, 2), 1.7, ...every(16, 0.6), 0.5, 0, 0.6]), account('账号 4', 30, 167, [0.46]),
    account('账号 5', 28.8, 144, [0.2]), account('账号 6', 69.3, 10, [0.32]), account('账号 7', 40, 110, [...every(6, 1.5), ...every(8, 0.1), ...every(34, 0)]), account('账号 8', 5.3, 159, [2, 2, 1, ...every(45, 0)]),
    account('账号 9', 85, 100, [3, 0, 0, 2, ...every(44, 0)]),
  )[0].lines;
  const looks = (l: Line, narrow = false) => laneOf(l, plotOf(NOW, 440, narrow)).marks.map(m => m.look);

  it('keep every word and every mark on the axis, whatever the width', () => {
    for (const width of [326, 440, 640, 900]) {
      for (const l of lines) {
        const { marks, labels } = laneOf(l, plotOf(NOW, width, width < 400));
        for (const t of labels) {
          const left = leftOf(t);
          expect([left >= -1, left + widthOf(t.text) <= width + 1], `${width} ${l.name} ${t.text}`).toEqual([true, true]);
        }
        for (const m of marks) expect(m.d, `${width} ${l.name} ${m.look}`).not.toMatch(/NaN|Infinity|undefined/);
      }
    }
  });
  it('keep a word off the bars of now and of the reset, off the others and off the courses', () => {
    // The first runs out a day and a half before its reset, and what is said of the last 6 hours is longer than that; the second has the course of the last 6 hours over the other's word.
    const close = account('账号 3', 35.1, 117, [...every(6, 4), ...every(18, 0.2)]), steep = account('账号 2', 30.1, 152, [...every(6, 0.8), ...every(18, 3.2)]);
    for (const l of [...groupsOf(close, steep)[0].lines, ...lines]) {
      for (const width of [525, 640, 900]) {
        const plot = plotOf(NOW, width, false), { labels, marks } = laneOf(l, plot), bars = [NOW, l.reading.resets!].map(t => xOf(plot, t));
        const areas = labels.map(t => ({ text: t.text, left: leftOf(t), right: leftOf(t) + widthOf(t.text), y: t.y }));
        for (const a of areas) {
          expect(bars.filter(b => b > a.left && b < a.right), `${width} ${l.name} ${a.text}`).toEqual([]);
          expect(areas.filter(b => b !== a && Math.abs(b.y - a.y) < 12 && b.left < a.right && b.right > a.left), `${width} ${l.name} ${a.text}`).toEqual([]);
        }
        if (l.name !== '账号 2' || width !== 525) continue;
        for (const { d } of marks.filter(m => m.look === 'day' || m.look === 'six')) {
          const [x1, y1, x2, y2] = d.match(/[\d.]+/g)!.map(Number);
          for (const a of areas) for (let x = Math.max(a.left, x1); x <= Math.min(a.right, x2); x++) expect(Math.abs(y1 + ((y2 - y1) * (x - x1)) / (x2 - x1) - (a.y - 4)), `${l.name} ${a.text} at ${x}`).toBeGreaterThan(5);
        }
      }
    }
  });
  it('show where it is used up: full by the pace of the day, hollow where that is not certain', () => {
    expect(lines.map(l => looks(l).filter(k => ['day', 'six', 'out', 'maybe'].includes(k)))).toEqual([
      [], [], ['six', 'day', 'out'], ['day', 'out'], ['day'], ['day'], ['six', 'day', 'maybe'], ['six', 'day', 'maybe'], ['six', 'day', 'maybe', 'maybe'],
    ]);
    expect(lines.map(l => laneOf(l, plotOf(NOW, 640, false)).labels.map(t => t.text))[2]).toEqual(['约明天 06:15 用完', '照近 6 小时，约今天 16:15 用完']);
  });
  it('break what was used where an hour is not known and where it was given anew', () => {
    const hours = hoursOf(41, [0.9]).map((h, i) => (i < 15 ? 85 : i === 30 ? null : h));
    expect(looks(lineOf('账号 1', 41, 130, [], { hours })).filter(k => k === 'read')).toHaveLength(3);
    expect(looks(lineOf('账号 1', 41, 130, [0.9])).filter(k => k === 'read')).toHaveLength(1);
    // The week before the one it is in shows, with the bar between them.
    expect(looks(lineOf('账号 1', 5, 160, [0.1])).filter(k => k === 'band' || k === 'reset')).toEqual(['band', 'reset', 'band', 'reset']);
  });
  it('have no next week where nobody knows when it begins, and nothing of what was not read', () => {
    const google = usageOf(viewOf(published(2)), NOW).slice(1).map(g => g.lines.map(l => looks(l)));
    expect(google.flat(2)).not.toContain('next');
    expect(google.map(g => g[1])).toEqual([[], []]);
  });
  it('stand under days of the site\'s time zone, the first and the last of them cut', () => {
    const days = daysOf(plotOf(NOW, 900, false));
    expect(days.map(d => d.text)).toEqual(['12-23 三', '12-24 四', '今天', '12-26 六', '12-27 日', '12-28 一', '12-29 二', '12-30 三', '12-31 四', '']);
    expect(days.map(d => d.begins !== undefined)).toEqual([false, ...Array(9).fill(true)]);
    expect([xOf(plotOf(NOW, 900, false), NOW), xOf(plotOf(NOW, 400, true), NOW)]).toEqual([200, 50]);
    // At noon the word of today is beside the line of now, not under it.
    const noon = plotOf(NOW + 8 * HOUR, 525, false), word = daysOf(noon).find(d => d.today)!;
    expect(word.middle - widthOf(word.text) / 2).toBeGreaterThan(xOf(noon, noon.now));
  });
  it('and the strip says as much as it has room for', () => {
    const [now] = roomsOf(usageOf(viewOf(published(2)), NOW), NOW);
    expect([200, 60, 20, 10].map(w => roomLabel(now, 4, w))).toEqual(['2 个：1 · alpha、4 · delta', '2 个', '2', '']);
    expect([roomLabel(now, 2, 90), roomLabel({ ...now, count: 0, names: '', short: '' }, 4, 90)]).toEqual(['2 个都能用', '没有能用的']);
  });
});
