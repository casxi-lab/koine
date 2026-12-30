// What the timeline shows of the live channel (src/board/happenings.ts; koine/0.4/A01/T02 D2) on the sample of
// tests/fixtures/board: each class of event, what the bundle has already and the timeline does not say twice, the phases of a
// batch as one row, the pull requests that ended within a day and the checks with their times, and a server that gives
// none of it. The page itself is in e2e/progress-board.spec.ts.

import { describe, expect, it } from 'vitest';
import { boardEvent } from '../../ledger/board-view.ts';
import { commandDigest, commandFor } from '../../ledger/fixtures.ts';
import type { Command } from '../../shared/command/command.ts';
import { ownerEvent, voidEvent, type OwnerEvent } from '../../shared/ledger/owner.ts';
import { validateEvent } from '../../shared/ledger/validate.ts';
import type { ChangeEvent, Core } from '../../shared/model.ts';
import { board } from '../../src/board/board.ts';
import type { GithubTopic } from '../../src/board/github.ts';
import { happenings, type Happening } from '../../src/board/happenings.ts';
import type { BoardLive } from '../../src/board/steps.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { confirm, core, event, github, live, MAIN, NOW, open, phase, spec, timeAt } from '../fixtures/board/sample.ts';

const atlas = buildAtlas(core);
const K = 'krepi/0.1/F00', A = 'koine/0.4/A00', B = 'koine/0.4/A01';
const SHA256 = 'd'.repeat(64), RECORD = 'progress/history/krepi/2026-12-24-f00-t03-pause.md';

/** What comes after the events of the sample, one of each class it does not have. */
const MORE: EventDraft[] = [
  event('batch.open', `${A}/T02`, { batch: 2, criteria: ['D1', 'D2', 'D3'] }),
  event('task.resume', `${K}/T03`, { basis: '负责人选了第 1 项' }),
  event('task.pause', `${K}/T03`, { decision: 'OD-K01', record: RECORD }),
  event('task.unpause', `${K}/T03`, { decision: 'OD-K01', record: RECORD }),
  event('wait.clear', `${B}/T02`, { reason: 'ci' }),
  event('decision.answer', 'OD-K01', { answer: '一个', answered_by: '负责人', file: 'krepi/answers/q-01.json', sha256: SHA256 }),
  confirm(`${A}/T02`, 'close', { result: 'QUALIFIED' }),
];
const FIRST = live().recent!.events.length + 1;

const at = (l: BoardLive, bundle: ChangeEvent[] = [], now = NOW, of = atlas) => happenings(of, bundle, l, now);
const ofLedger = (more: EventDraft[] = [], bundle: ChangeEvent[] = []) => at(live({ topics: {} }, more), bundle).events;
const text = (e: Happening) => e.title.slice(e.title.indexOf('：') + 1);
const rows = (all: Happening[]) => all.map(e => [e.kind, e.entity, text(e)]);
const change = (kind: ChangeEvent['kind'], entity: string, o: Partial<ChangeEvent> = {}): ChangeEvent =>
  ({ id: `${kind}:${entity}`, t: '2026-12-24T09:00:00Z', day: '2026-12-24', commit: MAIN, kind, entity, title: entity, ...o });

it('the events added to the sample have the form the server takes', () => {
  expect(live({}, MORE).recent!.events.flatMap(e => validateEvent(spec, e, true) ?? [])).toEqual([]);
});

describe('of the ledger', () => {
  it('one of each class says what happened, in the words of the overview', () => {
    const all = rows(ofLedger(MORE));
    for (const row of [
      ['task-status', `${K}/T00`, '开工'], ['task-status', `${K}/T00`, '关闭'],
      ['task-wait', `${K}/T01`, '在等你的决定（板子的型号），直到负责人回答'],
      ['batch-open', `${K}/T02`, '开第 1 批'], ['batch-open', `${A}/T02`, '开第 2 批：D1–D3'],
      ['claim-reject', `${B}/T01`, '勾选被驳回：记录中 D1 未勾'],
      ['batch-phase', `${B}/T01`, '第 2 批：第 2 轮审查'], ['batch-phase', `${K}/T02`, '第 1 批：等你批准'],
      ['finding-added', 'DD-01', '（低）夹具少一例'],
      ['od-added', 'OD-K01', '启动时先开哪几个核？'], ['od-removed', 'OD-K01', '已回答：一个'],
      ['task-halt', `${K}/T03`, '停下了，直到负责人决定'], ['task-halt', `${K}/T03`, '停下后恢复：负责人选了第 1 项'],
      ['task-halt', `${K}/T03`, '已暂停：OD-K01'], ['task-halt', `${K}/T03`, '暂停后恢复：OD-K01'],
      ['task-wait', `${B}/T02`, '不再等 CI'],
    ]) expect(all).toContainEqual(row);
  });

  it('the other events are not listed: slots, checked criteria, a claim that nobody has judged', () => {
    const seqs = new Set(ofLedger().map(e => e.live.seq));
    const left = live().recent!.events.filter(e => !seqs.has(e.seq)).map(e => `${e.type} ${e.payload.claim ?? ''}`.trim());
    expect([...new Set(left)].sort()).toEqual(['claim.confirm checked', 'claim.propose start', 'slots.set']);
  });

  it('the owner\'s commands, at the task or the stage they are about: signed, taken back, and void by itself, which is not said to be his doing (koine/0.4/A02/T00)', () => {
    const basis = { seq: 1, commit: 'c'.repeat(40) }, crew = { agents: { writers: 1, reviewers: 1, verifiers: 0 }, tiers: { writers: '强', reviewers: '强' } };
    const signed = (e: OwnerEvent): EventDraft => ({ ...event(e.type, e.subject, e.payload), ...e, source: 'signed' });
    const command = (c: Command) => signed(ownerEvent(c, { digest: commandDigest(c), key: 'k1' }));
    const open = commandFor('advance', { task: `${A}/T02` }, { action: 'open-batch', batch: 2, ...crew, basis }, SHA256), gate = commandFor('advance', { stage: 'krepi/0.1' }, { action: 'gate', basis }, SHA256);
    const back = commandFor('withdraw', { command: command(open).subject }, {}, commandDigest(open), '2026-12-05T05:00:00Z'), old = 'cmd-20261201T000000Z-0a1b2c3d';
    const none = (number: string) => signed(voidEvent({ number, digest: SHA256, key: 'k1', project: 'krepi' }));
    const answer = commandFor('answer', { decision: 'OD-K01' }, { chosen: ['一个'] }, SHA256);
    const more = [command(open), command(back), command(gate), none(command(gate).subject), none(old), signed(ownerEvent(answer, { digest: commandDigest(answer), key: 'k1', project: 'krepi' }))];
    expect(live({}, more).recent!.events.flatMap(e => validateEvent(spec, e, true) ?? [])).toEqual([]);
    const said = rows(ofLedger(more)).slice(-6);
    expect(said).toEqual([
      ['owner-command', `${A}/T02`, '负责人签了命令：开第 2 批'], ['owner-command', `${A}/T02`, '负责人撤销了命令：开第 2 批'], ['owner-command', 'krepi@0.1', '负责人签了命令：核对阶段门'],
      ['owner-command', 'krepi@0.1', '签它的通行密钥吊销了，这条推进自动作废：核对阶段门'], ['owner-command', old, '签它的通行密钥吊销了，这条推进自动作废：一条推进'],
      ['od-removed', 'OD-K01', '已回答：一个'],
    ]);
    // Cut to the board's part, which says neither what was signed nor that it is void, it is not taken for either.
    const l = live({ topics: {} }, more), cut = at({ ...l, recent: { ...l.recent!, events: l.recent!.events.map(boardEvent) } }).events;
    expect(cut.filter(e => e.kind === 'owner-command')).toEqual([]);
  });

  it('koine/0.4/A02/T01: a dispatch is told of as the start of its task, signed, taken back and void', () => {
    const signed = (e: OwnerEvent): EventDraft => ({ ...event(e.type, e.subject, e.payload), ...e, source: 'signed' }), command = (c: Command) => signed(ownerEvent(c, { digest: commandDigest(c), key: 'k1' }));
    const [one, two] = ['2026-12-05T04:00:00Z', '2026-12-05T04:00:01Z'].map(at => ({ ...commandFor('dispatch', { task: `${A}/T02` }, { workspace: 'shared' }, SHA256, at), account: 1 }) as Command);
    const back = commandFor('withdraw', { command: command(one).subject }, {}, commandDigest(one), '2026-12-05T05:00:00Z');
    const more = [command(one), command(back), command(two), signed(voidEvent({ number: command(two).subject, digest: commandDigest(two), key: 'k1', project: A.split('/')[0] }))];
    expect(live({}, more).recent!.events.flatMap(e => validateEvent(spec, e, true) ?? [])).toEqual([]);
    expect(rows(ofLedger(more)).slice(-4)).toEqual(['负责人签了命令：开工', '负责人撤销了命令：开工', '负责人签了命令：开工', '签它的通行密钥吊销了，这条推进自动作废：开工'].map(text => ['owner-command', `${A}/T02`, text]));
  });

  it('an event of a kind and a source that the page does not know, as an older page meets those of a newer ledger, changes nothing on it (case 51)', () => {
    const l = live(), known = at(l).events, shown = board(atlas, l);
    const future = live({}, [event('owner.future', 'fut-1', { command: { kind: 'x' } }), { ...event('batch.open', `${A}/T02`, { batch: 9, criteria: [], later: 1 }), mode: 'shadow', source: 'future' }]);
    expect([board(atlas, future), at(future).events.slice(0, known.length)]).toEqual([shown, known]);
  });

  it('each names its event, at the time and the day of it, and a start and a close are marked as the bundle marks them', () => {
    const last = ofLedger(MORE).at(-1)!;
    expect(last).toEqual({
      id: `ledger:${FIRST + 6}`, kind: 'task-status', t: timeAt(FIRST + 6), day: '2026-12-24', commit: '', project: 'koine', entity: `${A}/T02`, title: `${A}/T02：关闭`,
      from: 'IN PROGRESS / NOT RUN', to: 'COMPLETE / QUALIFIED', marks: ['task-closed'], live: { seq: FIRST + 6 },
    });
    const times = ofLedger(MORE).map(e => e.t);
    expect(times).toEqual([...times].sort());
  });

  it('a start, a close, a decision and a finding that the bundle has are not said twice; the rest is', () => {
    const has = (id: string, kind: string) => ofLedger(MORE, [
      change('task-status', `${A}/T02`, { marks: ['task-started'] }), // the start alone: its close is still news
      change('task-added', 'v:old', { subject: `${K}/T00`, marks: ['task-started', 'task-closed'] }), // of the original id
      change('od-added', 'OD-K01'), change('finding-added', 'DD-01'),
      change('task-status', `${B}/T01`, { to: 'IN PROGRESS / NOT RUN' }), // not marked as its start
    ]).filter(e => e.entity === id && (e.marks?.[0] ?? e.kind) === kind).length;
    expect([has(`${A}/T02`, 'task-started'), has(`${K}/T00`, 'task-started'), has(`${K}/T00`, 'task-closed'), has('OD-K01', 'od-added'), has('DD-01', 'finding-added')]).toEqual([0, 0, 0, 0, 0]);
    expect([has(`${A}/T02`, 'task-closed'), has(`${B}/T01`, 'task-started'), has('OD-K01', 'od-removed'), has('OD-K02', 'od-added'), has(`${K}/T02`, 'batch-open')]).toEqual([1, 1, 1, 1, 1]);
  });

  it('the phases of one batch are one row at the last of them, those of the next batch another', () => {
    const more = [
      open(`${A}/T02`, 2), phase(`${A}/T02`, 2, 'implementing'), phase(`${A}/T02`, 2, 'review', 1), phase(`${B}/T02`, 1, 'fixing'),
      event('batch.phase', `${A}/T02`, { batch: 2, phase: 'verifying', round: 1, edge: 'out' }), open(`${A}/T02`, 3), phase(`${A}/T02`, 3, 'implementing'),
    ];
    const of = (events: Happening[]) => events.filter(e => e.kind === 'batch-phase' && e.entity === `${A}/T02`);
    const [second, third, ...none] = of(ofLedger(more));
    expect(none).toEqual([]);
    expect(second).toMatchObject({ id: `ledger:${A}/T02 2`, t: timeAt(FIRST + 4), title: `${A}/T02：第 2 批：核对中（已派出）`, live: { seq: FIRST + 4 } });
    expect(second.live.steps).toEqual([
      { seq: FIRST + 4, t: timeAt(FIRST + 4), text: '第 2 批：核对中（已派出）' },
      { seq: FIRST + 2, t: timeAt(FIRST + 2), text: '第 2 批：第 1 轮审查' },
      { seq: FIRST + 1, t: timeAt(FIRST + 1), text: '第 2 批：实现中' },
    ]);
    expect(third.live.steps).toHaveLength(1);
    // The row keeps its id when the next phase comes, so that it stays open.
    expect(of(ofLedger(more.slice(0, 3)))[0].id).toBe(second.id);
  });

  it('of an event that is corrected the correction alone is listed, and says so', () => {
    const answer = (text: string) => event('decision.answer', 'OD-K01', { answer: text, answered_by: '负责人', file: 'krepi/answers/q-01.json', sha256: SHA256 });
    const events = live({}, [answer('一个'), answer('两个')]).recent!.events.map(e => (e.seq === FIRST + 1 ? { ...e, corrects: FIRST } : e));
    expect(rows(at(live({ topics: {}, recent: { after: 0, events } })).events.filter(e => e.kind === 'od-removed'))).toEqual([['od-removed', 'OD-K01', '（更正）已回答：两个']]);
  });

  it('what a project in shadow mode tries is none of them', () => {
    const events = live().recent!.events.map(e => ({ ...e, mode: 'shadow' }));
    expect(at(live({ topics: {}, recent: { after: 0, events } })).events).toEqual([]);
  });
});

const topicOf = (o: Partial<GithubTopic>): BoardLive => live({ topics: { github: { ...github, pulls: [], mains: [], ...o } }, recent: { after: 0, events: [] } });
const ended = (number: number, t: string, state: 'merged' | 'closed' = 'merged', repo = 'casxi-lab/koine') => ({ repo, number, state, at: t });

describe('of GitHub', () => {
  it('the checks of each open pull request and of each main, at the time they changed last', () => {
    const pulls = github.pulls.slice(0, 4).map((p, i) => (i < 3 ? { ...p, at: timeAt(10 + i) } : p)); // the checks of the fourth have not begun
    const { events, unseen } = at(topicOf({ pulls, mains: [{ ...github.mains[0], at: timeAt(5) }], ended: [] }));
    expect(rows(events)).toEqual([
      ['ci', 'main:casxi-build', 'CI 没过：image'], ['ci', 'casxi-build#1842', 'CI 没过：build 等 2 项'],
      ['ci', 'casxi-build#1843', 'CI 在跑 7/9'], ['ci', 'casxi-build#1844', 'CI 通过'],
    ]);
    expect(events.map(e => e.project)).toEqual(['koine', 'koine', 'koine', 'krepi']);
    expect(events[0]).toMatchObject({ id: 'ci:main:casxi-build', t: timeAt(5), commit: '', live: { link: { label: 'koine 的 main', href: `https://github.com/casxi-lab/koine/commit/${MAIN}` } } });
    expect(events[1].live).toEqual({ link: { label: 'koine#1842', href: 'https://github.com/casxi-lab/koine/pull/1842' } });
    expect(unseen).toEqual([]);
  });

  it('those that were merged or closed within 24 hours, and how many more there are', () => {
    const inside = '2026-12-23T12:01:01Z', outside = '2026-12-23T12:01:00Z'; // a day before NOW to the second
    const found = at(topicOf({ ended: [ended(1851, timeAt(9)), ended(1850, timeAt(8), 'closed'), ended(13, inside, 'merged', 'casxi-lab/krepi')], moreEnded: 2 }));
    expect(rows(found.events)).toEqual([['pr-ended', 'krepi#13', '已合并'], ['pr-ended', 'casxi-build#1850', '已关闭，没有合并'], ['pr-ended', 'casxi-build#1851', '已合并']]);
    // koine has the pull requests of every project, and which one's it was no source says.
    expect(found.events.map(e => e.project)).toEqual(['krepi', undefined, undefined]);
    expect(found.moreEnded).toBe(2);
    // A topic that has not changed since says what was of the last day then.
    const later = at(topicOf({ ended: [ended(1851, timeAt(9)), ended(1850, outside)], moreEnded: 2 }));
    expect([rows(later.events), later.moreEnded]).toEqual([[['pr-ended', 'casxi-build#1851', '已合并']], 0]);
  });

  it('one the bundle knows the merge of is not said twice', () => {
    const pr = (number: number, o: object) => ({ id: `casxi-build#${number}`, kind: 'pr', repo: 'casxi-build', number, title: 'x', project: 'kalyx', tasks: [], findings: [], adrs: [], src: { repo: 'casxi-build', path: '', sha: MAIN }, ...o });
    const of = buildAtlas({ ...core, entities: [...core.entities, pr(1850, { mergedAt: timeAt(8) }), pr(1851, {})] } as unknown as Core);
    const found = (o: object) => at(topicOf({ ended: [ended(1851, timeAt(9)), ended(1850, timeAt(8))], moreEnded: 135, ...o }), [], NOW, of);
    expect(found({}).events.map(e => [e.entity, e.project])).toEqual([['casxi-build#1851', 'kalyx']]);
    // Those not named ended before that one: the bundle has the merged ones too, and has no event for the others.
    expect(found({}).moreEnded).toBe(0);
    expect(found({ moreClosed: 26 }).moreEnded).toBe(26);
  });
});

describe('what cannot be read is said, and not shown as nothing', () => {
  it.each<[string, Partial<BoardLive>, string[]]>([
    ['a server without the topic', { topics: {} }, ['PR 与 CI 还没有接上']],
    ['a server that gives no times yet', {}, ['PR 与 CI 的时刻还没有接上']],
    ['a table that cannot be read', { topics: { github: { state: 'unusable' } } }, ['PR 与 CI 现在读不到']],
    ['a server without a ledger', { projection: null, recent: null, topics: {} }, ['还没有读到台账', 'PR 与 CI 还没有接上']],
    ['the last events not had', { recent: null, topics: {} }, ['还没有读到最近的事件', 'PR 与 CI 还没有接上']],
  ])('%s', (_, o, unseen) => {
    const found = at(live(o));
    expect(found.unseen).toEqual(unseen);
    expect(found.events.length > 0).toBe(o.recent !== null); // the ledger's are there without GitHub's
  });

  it('a site without the channel, and a page that has no answer yet, are as they were', () => {
    for (const phase of ['off', 'connecting'] as const) {
      expect(at(live({ phase, projection: null, recent: null, topics: {} }))).toEqual({ events: [], moreEnded: 0, unseen: [] });
    }
  });
});
