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
import { ledgerSpec } from '../../ledger/spec-json.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { validateEvent } from '../../shared/ledger/validate.ts';
import { ACTOR, FakeServer, samplePlan, sampleEffectivity } from './agent-fixture.ts';

const ATLAS = fileURLToPath(new URL('../../', import.meta.url));
const PAGE = fileURLToPath(new URL('../fixtures/ledger/metadata.md', import.meta.url));
const KYKLO: LedgerSpec = ledgerSpec(tableSpecOf(readFileSync(PAGE, 'utf8').replace(/^\| `kyklo` \| kyklo \|.*$/m, '| `kyklo` | kyklo | `YD` | `Y` | `G`、`A` | `[A-Z]{1}[0-9]{2}` |'), '0'.repeat(40)));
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
