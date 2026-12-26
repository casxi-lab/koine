// The little a phone begins with (koine/0.4/A01/T02 D4) gives the board and the overview what the whole gives them:
// docs/board.json (extractor/board-file.ts) against the core it is made of, and the board's part of the ledger
// (ledger/board-view.ts, as the server cuts it) with the later events applied by the page (src/data/live.ts) against the
// part of the whole ledger at the end. On the fixture bundle the first is in tests/join/fixture-bundle.test.ts.
//
// Fixtures: tests/fixtures/board/; the two chains of tests/fixtures/ledger/ (events.json, random.json), which between them have
// every kind of event; and a short one made here, whose events change in the main group what the part has left out.

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { boardFile } from '../../extractor/board-file.ts';
import { boardEvent, boardProjection, boardRecent } from '../../ledger/board-view.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { replay, type LedgerEvent } from '../../shared/ledger/projection.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import type { Core, Entity } from '../../shared/model.ts';
import { happenings } from '../../src/board/happenings.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { createLive, TIMEOUT, type LiveState } from '../../src/data/live.ts';
import { closing, columnsCore, columnsLive } from '../fixtures/board/columns-sample.ts';
import { core, live, NOW } from '../fixtures/board/sample.ts';
import { taskCore, taskLive } from '../fixtures/board/task-sample.ts';
import { chain, type EventDraft } from '../lib/ledger-branch.ts';
import { shown } from '../lib/shown.ts';

const parsed = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe('docs/board.json', () => {
  it('gives the board, the columns, the alerts, the next steps and the progress that core.json gives', () => {
    for (const [whole, held] of [[core, live()], [columnsCore, columnsLive()], [taskCore, taskLive()]] as const) {
      const file = parsed(boardFile(whole));
      expect(file.entities.length).toBeLessThan(whole.entities.length);
      expect(shown(file, held, NOW)).toEqual(shown(whole, held, NOW));
      // Without a ledger the bundle alone says what is in progress.
      const none = { ...held, phase: 'off' as const, projection: null, spec: null, recent: null, topics: {} };
      expect(shown(file, none, NOW)).toEqual(shown(whole, none, NOW));
    }
  });

  it('is the same text each time, in whatever order the entities come', () => {
    const text = JSON.stringify(boardFile(columnsCore));
    expect(JSON.stringify(boardFile(columnsCore))).toBe(text);
    expect(JSON.stringify(boardFile({ ...columnsCore, entities: [...columnsCore.entities].reverse() }))).toBe(text);
  });

  it('is of the commits and not of the day: made at another time it says that time, and nothing else is different', () => {
    const later = { ...columnsCore, generatedAt: '2027-02-01T00:00:00-08:00' };
    expect(boardFile(later)).toEqual({ ...boardFile(columnsCore), generatedAt: later.generatedAt });
  });

  it('has of a stage that is over the tasks closed in the 48 hours before the last one, with the record', () => {
    const like = core.entities.find(e => e.id === 'koine/0.4/A00/T00')!;
    const over = ([['T00', '2026-12-22T08:59:00Z'], ['T01', '2026-12-22T09:01:00Z']] as const).flatMap(([t, at]) => {
      const id = `koine/0.2/A00/${t}`;
      return [{ ...like, id, version: 'koine@0.2', work: 'COMPLETE' }, closing(id, at, `progress/history/koine/2026-12-22-a00-${t.toLowerCase()}-close.md`)];
    }) as unknown as Entity[];
    // The last one of columnsCore was closed on 2026-12-24 at 09:00 UTC.
    const ids = boardFile({ ...columnsCore, entities: [...columnsCore.entities, ...over] }).entities.map(e => e.id).filter(id => /koine\/(0\.2|2026-12-22)/.test(id));
    expect(ids).toEqual(['koine/0.2/A00/T01', 'progress/history/koine/2026-12-22-a00-t01-close.md']);
  });

  it('has no text of a task that is closed, and none of a task of a stage that is over', () => {
    const over = { ...core.entities.find(e => e.id === 'koine/0.4/A00/T00')!, id: 'koine/0.2/A00/T00', version: 'koine@0.2' } as unknown as Entity;
    const file = boardFile({ ...core, entities: [...core.entities, over] });
    expect(file.entities.some(e => e.id === over.id)).toBe(false);
    expect(file.entities.find(e => e.id === 'koine/0.4/A00/T00')).toEqual({
      id: 'koine/0.4/A00/T00', kind: 'task', title: '实时通道', project: 'koine', version: 'koine@0.4', work: 'COMPLETE', result: 'PASS', queue: 2, deps: [], criteria: [], budget: { raw: '' },
    });
  });
});

const read = (name: string): unknown => JSON.parse(readFileSync(new URL(`../fixtures/ledger/${name}`, import.meta.url), 'utf8'));
const spec = read('spec.json') as LedgerSpec;
const CHAINS = { 'events.json': read('events.json') as LedgerEvent[], 'random.json': (read('random.json') as { events: LedgerEvent[] }).events };

/** A bundle with the tasks the events are about, each project switched at the first stage they name. */
function coreOf(events: readonly LedgerEvent[]): Core {
  const like = (kind: string) => core.entities.find(e => e.kind === kind)!;
  const ids = [...new Set(events.map(e => e.subject).filter(s => /^[a-z]+\/\d+\.\d+\/[A-Z]\d\d\/T\d\d$/.test(s)))].sort();
  const stages = [...new Set(ids.map(id => id.split('/').slice(0, 2).join('@')))];
  const projects = [...new Set(stages.map(s => s.split('@')[0]))];
  const entities = [
    ...projects.map(p => ({ ...like('project'), id: p, title: p, project: p, versions: stages.filter(s => s.startsWith(`${p}@`)), currentVersion: stages.find(s => s.startsWith(`${p}@`)) })),
    ...stages.map(s => ({ ...like('version'), id: s, project: s.split('@')[0], version: s.split('@')[1], milestones: [] })),
    ...ids.map((id, i) => ({ ...like('task'), id, project: id.split('/')[0], version: id.split('/').slice(0, 2).join('@'), queue: i + 1, work: 'PLANNED', result: 'NOT RUN' })),
  ] as unknown as Entity[];
  const switched = projects.map(p => ({ project: p, stage: stages.find(s => s.startsWith(`${p}@`))!.split('@')[1], dir: `snapshot/${p}` }));
  return { ...core, ids: { ...core.ids!, staged: projects, founded: projects }, ledger: { ...core.ledger!, switched }, entities };
}

/** What a page holds at the end that began with the board's part at event `cut` and was then sent the rest, `step` events at a time; and how often it loaded from the top. */
async function followed(events: readonly LedgerEvent[], cut: number, step: number): Promise<{ state: LiveState; loads: number }> {
  let head = cut, loads = 0;
  let done = () => {};
  const end = new Promise<void>(resolve => (done = resolve));
  const channel = createLive({
    base: '/', board: true, now: () => 0, visible: { get: () => true, subscribe: () => () => {} }, online: () => () => {},
    wait: ms => (ms < TIMEOUT * 1000 ? Promise.resolve() : new Promise<void>(() => {})),
    fetch: async url => {
      const always = { build: 'one', mark: 'm.1', topics: {} }, held = /after=(\d+)/.exec(url)?.[1];
      if (held === undefined) {
        expect(url).toBe('/api/live?view=board');
        loads++;
        const until = events.slice(0, head);
        const top = { seq: head, hash: until.at(-1)?.hash ?? spec.zeroHash, at: until.at(-1)?.at ?? null, spec };
        return { type: 'basic', status: 200, ok: true, json: async () => parsed({ ...always, ...top, projection: boardProjection(replay(spec, until)), recent: boardRecent(until) }) };
      }
      if (Number(held) === events.length) {
        done();
        return new Promise<never>(() => {});
      }
      expect(Number(held)).toBe(head); // asked for the last events only by who has the whole
      head = Math.min(head + step, events.length);
      return { type: 'basic', status: 200, ok: true, json: async () => parsed({ ...always, events: events.slice(Number(held), head) }) };
    },
  });
  const stop = channel.start();
  await end;
  stop();
  return { state: channel.get(), loads };
}

describe('the board\'s part of the ledger, then the events', () => {
  for (const [name, events] of Object.entries(CHAINS)) {
    it(`comes to the part of the whole at the end, wherever it began (${name})`, async () => {
      const bundle = coreOf(events), now = Date.parse(events.at(-1)!.at as string) + 60_000;
      const whole: LiveState = { ...(await followed(events, events.length, 1)).state, projection: replay(spec, events), recent: { after: 0, events } };
      const text = jcs(boardProjection(whole.projection!).groups);
      const trimmed = (s: LiveState) => ({ ...s, recent: { after: s.recent!.after, events: s.recent!.events.map(boardEvent) } });
      const all = shown(bundle, whole, now), lines = happenings(buildAtlas(bundle), [], trimmed(whole), now);
      expect(all.asks.length + all.alerts.alerts.length).toBeGreaterThan(0);
      let again = 0;
      for (let cut = 0; cut < events.length; cut += Math.ceil(events.length / 80)) {
        const { state, loads } = await followed(events, cut, 1 + (cut % 40));
        again += loads - 1;
        expect(state).toMatchObject({ phase: 'live', part: true, seq: events.length });
        expect(jcs(boardProjection(state.projection!).groups), `from ${cut}`).toBe(text);
        expect(shown(bundle, state, now), `from ${cut}`).toEqual(all);
        expect(happenings(buildAtlas(bundle), [], trimmed(state), now), `from ${cut}`).toEqual(lines);
      }
      // A finding that the part leaves out was opened again: the part was loaded again.
      expect(again).toBeGreaterThan(0);
    });
  }

  it('also after an event about what the part has left out', async () => {
    const T = 'koine/0.4/A01/T00', record = 'progress/history/koine/2026-12-20-a01-t00-close.md';
    const draft = (type: string, subject: string, payload: Record<string, unknown>, more: Partial<EventDraft> = {}): EventDraft =>
      ({ type, project: 'koine', subject, payload, at: '2026-12-24T10:00:00Z', ...more });
    const finding = (id: string, more: Record<string, unknown> = {}, about: Partial<EventDraft> = {}) =>
      draft('finding.open', id, { stage: 'koine/0.4', date: '2026-12-20', severity: '中', origin: '审查', text: '文字', suggestion: '建议', assignees: [T], ...more }, about);
    const question = { question: '用哪一种？', options: ['甲', '乙'], tasks: [T], criteria: [], asked_by: 'koine' };
    const answer = (text: string, about: Partial<EventDraft> = {}) =>
      draft('decision.answer', 'OD-D901', { answer: text, answered_by: '负责人', file: 'koine/answers/q-01.json', sha256: 'a'.repeat(64) }, about);
    const events = chain([
      finding('DD-901'), draft('claim.confirm', 'DD-901', { claim: 'finding', record, values: { resolves: ['DD-901'], task: T }, commit: 'c'.repeat(40) }),
      finding('DD-901', { text: '更正' }, { corrects: 1 }), // of a finding that is settled, and stays so
      finding('DD-902'), draft('finding.transfer', 'DD-902', { to: ['kalyx'], to_id: ['CD-901'] }),
      finding('CD-901', { stage: 'kalyx/0.3', from: 'DD-902' }, { project: 'kalyx' }), // which takes in one that is transferred
      draft('decision.open', 'OD-D901', question), answer('甲'), answer('乙', { corrects: 8 }), draft('decision.open', 'OD-D902', question),
    ]);
    // Which events these are: what they are about is in the whole before them, and not in the part.
    const missed = events.filter((e, i) => {
      const { findings, decisions } = replay(spec, events.slice(0, i)).groups.main, cut = boardProjection(replay(spec, events.slice(0, i))).groups.main;
      return [e.subject, String(e.payload.from)].some(id => (Object.hasOwn(findings, id) || Object.hasOwn(decisions, id)) && !Object.hasOwn(cut.findings, id) && !Object.hasOwn(cut.decisions, id));
    });
    expect(missed.map(e => [e.seq, e.type])).toEqual([[3, 'finding.open'], [6, 'finding.open'], [9, 'decision.answer']]);

    const now = Date.parse('2026-12-24T12:00:00Z'), end = boardProjection(replay(spec, events)).groups;
    expect([Object.keys(end.main.findings), Object.keys(end.main.decisions)]).toEqual([['CD-901'], ['OD-D902']]);
    const whole: LiveState = { ...(await followed(events, events.length, 1)).state, projection: replay(spec, events), recent: { after: 0, events } };
    const all = shown(core, whole, now), loads: number[] = [];
    for (let cut = 0; cut < events.length; cut++) {
      const got = await followed(events, cut, 1);
      loads.push(got.loads);
      expect(jcs(boardProjection(got.state.projection!).groups), `from ${cut}`).toBe(jcs(end));
      expect(shown(core, got.state, now), `from ${cut}`).toEqual(all);
    }
    expect(loads).toEqual([1, 1, 2, 1, 1, 1, 1, 1, 1, 1]); // again only from after the disposition to the correction
  });
});
