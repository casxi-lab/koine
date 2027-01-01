// A question that a session has asked and the owner has answered with his passkey, beside the same one as it was before: registered by the project's session, and his answer written down (koine/0.4/A02/T03, D5).
// The numbers are those of progress/data/koine-0.4/a02-t03-cases.tsv. Each form of an answer number, one by one, is in tests/gate/record-references.test.ts.

import { generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { citedProblems, type LedgerView } from '../../ci/ledger-refs.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { recordProblems } from '../../extractor/record-gate.ts';
import { rulesFromTexts } from '../../extractor/spec-gate.ts';
import { signEvent } from '../../ledger/agent/sign.ts';
import { parseKeyDirectory, publicPem } from '../../ledger/export/keys.ts';
import { Extras, KNOWN, snapshotFiles } from '../../ledger/export/snapshot.ts';
import { commandFor, ownerWriterEvent, writerEvent } from '../../ledger/fixtures.ts';
import { readHead } from '../../ledger/reconcile/records.ts';
import { replayExport } from '../../ledger/spec-json.ts';
import { askedOf } from '../../shared/ask.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import { spec } from './agent-fixture.ts';

const TASK = 'koine/0.4/A02/T03', SIGNED = 'OD-D901', WRITTEN = 'OD-D902', AT = '2027-01-15T08:30:12Z', RECORD = 'progress/history/koine/2027-01-16-a02-t03-b1.md';
const asked = askedOf({ question: '先做哪一半？', options: [{ label: '服务端' }, { label: '页面' }], multiple: false, criteria: ['D1'] }, TASK);
const agent = generateKeyPairSync('ed25519'), events = [
  writerEvent('decision.open', SIGNED, { ...asked }, { actor: { session: 'task', label: asked.asked_by } }),
  writerEvent('decision.open', WRITTEN, { ...asked, asked_by: 'Koine 0.4' }),
  ownerWriterEvent(commandFor('answer', { decision: SIGNED }, { chosen: ['服务端'] }, 'e'.repeat(64), AT), {}, { at: AT }),
  writerEvent('decision.answer', WRITTEN, { answer: '服务端', answered_by: '负责人', file: 'owner-answers-koine-20270115T0830Z.json', sha256: 'b'.repeat(64) }, { source: 'transcribed', at: AT }),
].map((e, i) => ({ seq: i + 1, ...e, sig: signEvent(agent.privateKey, e) }) as unknown as LedgerEvent);
const projection = replayExport(spec, events);

it('A02/T03, case 54: the two have the same in the snapshot, but for their numbers and the file, which only a written answer has', () => {
  const view = { columns: (t: keyof typeof KNOWN) => KNOWN[t], stages: new Map([['koine', '0.4']]), planTasks: () => [], inActiveSlot: () => true, recordedIn: () => RECORD };
  const text = snapshotFiles(spec, projection, Extras.from(spec, events), view, events).files.get('snapshot/koine-0.4/decisions.tsv')!, [head, ...rows] = text.trim().split('\n').map(l => l.split('\t'));
  const [signed, written] = rows.map(r => Object.fromEntries(head.map((c, i) => [c, r[i]])));
  const { id: _, seq: __, answer_file: none, sha256: nor, ...same } = signed, { id: ___, seq: ____, answer_file: file, sha256, ...other } = written;
  expect([signed.id, written.id]).toEqual([SIGNED, WRITTEN]);
  expect(same).toEqual(other);
  expect(same).toEqual({ state: '已决定', asked_at: '2026-12-05T04:00:00Z', answered_at: AT, tasks: TASK, criteria: `${TASK}#D1`, recorded_in: RECORD });
  expect([none, nor, file, sha256]).toEqual(['-', '-', 'owner-answers-koine-20270115T0830Z.json', 'b'.repeat(64)]);
});

it('A02/T03, case 55: a record may cite either, and both, in `answers` and `resolves`', async () => {
  const read = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
  const rules = rulesFromTexts({ spec: read('docs/governance/metadata.md'), documents: read('docs/governance/documents.md'), readme: read('progress/README.md') }, [], parseCtx('0'.repeat(40)))!;
  const keys = parseKeyDirectory(new Map([['keys.tsv', 'key\tfirst_seq\tlast_seq\tnote\ntest\t1\t-\t-\n'], ['test.pem', publicPem(agent.publicKey)]]));
  const ledger: LedgerView = { projection, events: new Map(events.map(e => [e.seq, e])), keys, head: { seq: events.length } };
  for (const [answers, resolves] of [[['koine-20270115T083012Z'], [SIGNED]], [['koine-20270115T0830Z'], [WRITTEN]], [['koine-20270115T083012Z', 'koine-20270115T0830Z'], [SIGNED, WRITTEN]]]) {
    const path = 'progress/history/koine/2027-01-16-x-plan-change.md', head = ['kind: plan-change', 'date: 2027-01-16', `tasks: [${TASK}]`, `answers: [${answers.join(', ')}]`, `resolves: [${resolves.join(', ')}]`], text = ['---', ...head, '---', '', '# x', ''].join('\n');
    expect(await recordProblems({ path, text, read: async () => undefined }, '2026-12-08', rules), answers.join()).toEqual([]);
    expect(citedProblems(path, readHead(text), undefined, spec, ledger), answers.join()).toEqual([]);
  }
});
