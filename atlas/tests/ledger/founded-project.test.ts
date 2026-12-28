// A project founded on the ledger with no change of the code (koine/0.4/A05/T02; OD-D676, OD-D677): its row in the project
// key table (kyklo's, sample values) and its row in the effectivity table are all that the agent, the reconciler and the
// server's form need. The other places a new project got stuck at (D1 of the task) are tried where their code is: the
// mirror and the rendered page in import.test.ts, the pointer page's exception sections in tests/ci/ledger-refs.test.ts,
// the active slots in next.test.ts, the extractor in read-export-sync.test.ts; the whole way in founded-service.test.ts.

import { execFileSync } from 'node:child_process';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { Agent } from '../../ledger/agent/agent.ts';
import { Store } from '../../ledger/agent/store.ts';
import { tableSpecOf } from '../../ledger/import/read.ts';
import { adrConcludes, readRecord } from '../../ledger/reconcile/records.ts';
import { ledgerSpec, serverSpec } from '../../ledger/spec-json.ts';
import { hasDecisionBasis, type LedgerState } from '../../shared/ledger/guards.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { validateEvent } from '../../shared/ledger/validate.ts';
import { ACTOR, FakeServer, KYKLO_METADATA, samplePlan, sampleEffectivity, spec } from './agent-fixture.ts';

const ATLAS = fileURLToPath(new URL('../../', import.meta.url));
const PAGE = fileURLToPath(new URL('../fixtures/ledger/metadata.md', import.meta.url));
const KYKLO: LedgerSpec = ledgerSpec(tableSpecOf(KYKLO_METADATA, '0'.repeat(40)));
/** The same with kamp's row filled in. */
const KAMP: LedgerSpec = ledgerSpec(tableSpecOf(KYKLO_METADATA.replace(/^\| `kamp` \| kamp \|.*$/m, '| `kamp` | kamp | `WD` | `W` | `C`、`P`、`E` | `[A-Z]{1}[0-9]{2}` | 否 |'), '0'.repeat(40)));
const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});
const tmp = () => {
  const d = mkdtempSync(path.join(tmpdir(), 'founded-'));
  dirs.push(d);
  return d;
};

/** kyklo in 台账 takes one number: the answer in short, and the events the server then holds. */
async function takes(s: LedgerSpec, prefix: string) {
  const server = new FakeServer();
  let id = 0;
  const agent = new Agent({
    spec: s, store: new Store(tmp()), server, key: generateKeyPairSync('ed25519').privateKey, worktrees: '/w/worktrees', plan: samplePlan(),
    effectivity: sampleEffectivity({ koine: '台账', kyklo: '台账' } as Record<string, LedgerState>), now: () => '2026-12-23T11:00:00Z', newId: () => `founded-${String(++id).padStart(6, '0')}`,
  });
  const a = await agent.handle({ op: 'take', actor: ACTOR, prefix }, '/w/worktrees/koine/kyklo-0.1-g00-t00');
  return [a.ok ? `${a.project} ${a.number}` : a.code, ...server.events.map(e => [e.project, e.mode, e.payload])];
}
/** An event of kyklo as its session sends it. */
const event = (type: string, subject: string, payload: Record<string, unknown>, project = 'kyklo') =>
  ({ id: 'founded-000001', type, project, subject, expect: 0, mode: 'ledger', source: 'session', actor: ACTOR, at: '2026-12-24T10:00:00Z', payload, sig: `${'A'.repeat(86)}==` });
const lease = (project: string, prefix: string) => event('id.lease', prefix, { from: 1, to: 5 }, project);

describe('a project founded on the ledger (OD-D676)', () => {
  it('(ii) takes its first finding and decision numbers through the agent, five and three leased, from its row of the key table alone (D1)', async () => {
    expect({ YD: await takes(KYKLO, 'YD'), 'OD-Y': await takes(KYKLO, 'OD-Y') }).toEqual({
      YD: ['kyklo YD-01', ['kyklo', 'ledger', { from: 1, to: 5 }]], 'OD-Y': ['kyklo OD-Y01', ['kyklo', 'ledger', { from: 1, to: 3 }]],
    });
  });

  it('(vi) the spec `npm run ledger:spec` writes from a page that does not hold it yet stores its events (D1)', { timeout: 60_000 }, () => {
    const out = path.join(tmp(), 'ledger_spec.json');
    execFileSync(path.join(ATLAS, 'node_modules', '.bin', 'tsx'), ['scripts/write-ledger-spec.ts', '--metadata', PAGE, '--out', out], { cwd: ATLAS, timeout: 50_000 });
    const image = JSON.parse(readFileSync(out, 'utf8')) as LedgerSpec;
    const start = event('claim.propose', 'kyklo/0.1/G00/T00', { claim: 'start', record: 'progress/history/kyklo/2026-12-24-g00-t00-start.md', values: {} });
    expect({ YD: validateEvent(image, lease('kyklo', 'YD')), 'OD-Y': validateEvent(image, lease('kyklo', 'OD-Y')), task: validateEvent(image, start) })
      .toEqual({ YD: undefined, 'OD-Y': undefined, task: undefined });
  });
});

describe('what its row of the key table gives', () => {
  it('the lease sizes and the owner of its prefixes; the projects the code names keep theirs, a frozen one or one without a prefix has none', () => {
    expect([KYKLO.leaseSizes.YD, KYKLO.leaseSizes['OD-Y'], KYKLO.prefixes.YD, KYKLO.prefixes['OD-Y']]).toEqual([5, 3, 'kyklo', 'kyklo']);
    const { YD: _y, 'OD-Y': _o, ...rest } = KYKLO.leaseSizes;
    expect(rest).toEqual(spec.leaseSizes);
    expect(spec.leaseSizes).toEqual({ KD: 10, UD: 10, DD: 10, 'OD-D': 10, CD: 10, MD: 5, FD: 5, 'OD-K': 10, 'OD-C': 10, 'OD-U': 3, 'OD-M': 3, 'OD-F': 3, ADR: 1 });
    expect(['ED', 'DS'].map(p => [spec.prefixes[p], spec.leaseSizes[p]])).toEqual([['kyma', undefined], ['system', undefined]]);
  });

  it('its answer numbers, its key and a UTC time, in a basis (kamp\'s too, whose row is in the table before its cutover); the six projects\' as they were', () => {
    const basis = new RegExp(KAMP.shapes.basis);
    const T = '20261224T0102Z', S = '20261224T010203Z';
    expect([`kyklo-${T}`, `kamp-${T}`, `kamp-${S}`, 'krepi-12', 'kyto-12', 'krino-12', `kalyx-${T}`, `kosmo-${T}`, `koine-${T}`].filter(x => !basis.test(x))).toEqual([]);
    expect(['kyklo-12', 'kamp-12', 'kamp-2026', `krepi-${T}`, 'kalyx-12', 'kosmo-12', 'koine-12', `ktema-${T}`].filter(x => basis.test(x))).toEqual([]);
    // without its row a project has none
    expect(new RegExp(spec.shapes.basis).test(`kamp-${T}`)).toBe(false);
  });

  it('the basis of a session\'s event and of a record: its own answer number and decision letter, no other project\'s', () => {
    const T = '20261224T0102Z';
    expect([`照 kyklo-${T}`, '照 kyklo-20261224T010203Z', '照 kyklo-12', '照 OD-Y4', '照 OD-D4', `照 kamp-${T}`].map(x => hasDecisionBasis(KAMP, 'kyklo', x))).toEqual([true, true, false, true, false, false]);
    expect([`照 kamp-${T}`, '照 OD-W4', `照 kyklo-${T}`].map(x => hasDecisionBasis(KAMP, 'kamp', x))).toEqual([true, true, false]);
    // the form of a finding event's basis
    const note = (basis: string) => validateEvent(KAMP, event('finding.note', 'WD-01', { text: '补一句', basis }, 'kamp'));
    expect([note(`kamp-${T}`), note('kamp-12')]).toEqual([undefined, { status: 400, error: 'payload.basis is not a basis' }]);
  });
});

describe('where its founding records its decisions (记入, DD-222)', () => {
  it('is read under the key table of before the founding too: the reconciler may take the commit before the agent reads main\'s new table', () => {
    const head = { kind: 'founding', date: '2026-12-24', projects: ['kyklo'], findings: ['YD-01'], resolves: ['OD-Y01', 'OD-Y02', 'OD-y3'] };
    for (const s of [spec, KYKLO]) {
      const r = readRecord(s, 'progress/history/kyklo/2026-12-24-founding.md', head);
      expect([r.project, r.decisions, r.claims]).toEqual(['kyklo', ['OD-Y01', 'OD-Y02'], []]);
      expect(adrConcludes(s, { concludes: ['OD-Y01', 'YD-01', 'OD-D677'] })).toEqual(['OD-Y01', 'OD-D677']);
    }
  });
});

describe('the server\'s form (serverSpec)', () => {
  it('stores an event of a project founded after the image was built, and refuses a malformed one', () => {
    const image = serverSpec(spec); // the sample page: kyklo without a prefix
    const verdicts = (s: LedgerSpec) => [lease('kyklo', 'YD'), lease('kyklo', 'OD-Y'), lease('kyklo', 'ADR'), lease('KYKLO', 'YD'), lease('kyklo', 'Y1'), lease('kyklo', 'OD-YY')].map(e => validateEvent(s, e) === undefined);
    expect({ page: verdicts(spec), image: verdicts(image) }).toEqual({ page: [false, false, true, false, false, false], image: [true, true, true, false, false, false] });
  });

  it('loosens the shapes of the key table only: the rest is the page\'s', () => {
    const { shapes: a, ...x } = serverSpec(spec);
    const { shapes: b, ...y } = spec;
    expect(x).toEqual(y);
    expect(Object.keys(a).sort()).toEqual(Object.keys(b).sort());
    expect(Object.keys(a).filter(k => a[k] !== b[k]).sort()).toEqual(['answer', 'basis', 'criterionRef', 'decision', 'finding', 'prefix', 'progressKey', 'project', 'projectStage', 'task']);
  });
});
