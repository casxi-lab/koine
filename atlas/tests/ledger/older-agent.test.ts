// Between the merge of the owner's signed commands (koine/0.4/A02/T00) and the day the ledger agent and the image are replaced
// (atlas/deploy/README.md, deployment item 27), every session writes with the new tool to the old agent, which refuses any
// key it does not know. fixtures/ledger/older-agent.json holds the old spec and what the old tool made of a line of
// each kind; it says how it was taken. Once item 27 is done everywhere, this file and the fixture can go.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { writerEvent } from '../../ledger/fixtures.ts';
import { draftOf, parseArgv, SESSION_KINDS, startDraft } from '../../ledger/write/forms.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { validateEvent } from '../../shared/ledger/validate.ts';
import { spec } from './agent-fixture.ts';

const old = JSON.parse(readFileSync(new URL('../fixtures/ledger/older-agent.json', import.meta.url), 'utf8')) as { spec: LedgerSpec; drafts: { argv: string[]; draft: string }[] };
const pathsFrom = fileURLToPath(new URL('../..', import.meta.url));

/** What the tool makes of a command line, and the old agent's form check of the event that the agent completes. */
function made(argv: readonly string[]): { draft: string; refusal: string | undefined } {
  const args = parseArgv(argv);
  const draft = args.command === 'start' ? startDraft(args) : draftOf(args.command, args, { spec, project: 'koine', stage: '0.4', pathsFrom });
  const { type, subject, payload, ...rest } = draft as { type: string; subject: string; payload: Record<string, unknown> };
  return { draft: jcs(draft), refusal: validateEvent(old.spec, writerEvent(type, subject, payload, { ...rest, ...(type === 'decision.answer' ? { source: 'transcribed' } : {}) }))?.error };
}

describe('without the new options the tool hands over what it always did', () => {
  it('there is a line of every kind a session writes', () => {
    expect([...new Set(old.drafts.map(d => d.argv[0]))].sort()).toEqual([...SESSION_KINDS, 'start'].sort());
  });
  it.each(old.drafts.map(d => [d.argv.join(' '), d] as const))('%s', (_, { argv, draft }) => {
    expect(made(argv)).toEqual({ draft, refusal: undefined });
  });
});

describe('the new options, which the old agent refuses', () => {
  const T = 'koine/0.4/A02/T00', open = ['batch.open', T, '--batch', '3', '--criteria', 'D4', '--agents', '1+1+1'];
  const ask = ['decision.open', 'OD-D236', '--question', 'q', '--options', 'a', '--tasks=', '--criteria=', '--asked-by', 'x'];
  it('each by its name, as the one key it does not know', () => {
    const refused = (argv: string[]) => made(argv).refusal;
    expect([refused([...open, '--tiers', '强+强+中']), refused([...open, '--command', 'cmd-20270115T081500Z-1a2b3c4d']), refused([...ask, '--earlier', 'koine-20261224T0435Z'])])
      .toEqual(['payload has an unknown key tiers', 'payload has an unknown key command', 'payload has an unknown key earlier']);
  });
  it('are what the new agent takes', () => {
    const payload = (argv: string[]) => {
      const { type, subject, payload } = JSON.parse(made(argv).draft) as { type: string; subject: string; payload: Record<string, unknown> };
      expect(validateEvent(spec, writerEvent(type, subject, payload))).toBeUndefined();
      return payload;
    };
    expect(payload([...open, '--tiers', '强+强+中', '--command', 'cmd-20270115T081500Z-1a2b3c4d'])).toMatchObject({ tiers: { writers: '强', reviewers: '强', verifiers: '中' }, command: 'cmd-20270115T081500Z-1a2b3c4d' });
    expect(payload([...open, '--tiers', '强+-+-'])).toMatchObject({ tiers: { writers: '强' } });
    expect(payload([...ask, '--earlier', 'koine-20261224T0435Z,koine-20261224T043638Z', '--earlier', 'krepi-544'])).toMatchObject({ earlier: ['koine-20261224T0435Z', 'koine-20261224T043638Z', 'krepi-544'] });
  });
  it('--tiers has a place for each role', () => {
    expect(() => made([...open, '--tiers', '强'])).toThrow('--tiers 强: <writers>+<reviewers>+<verifiers>');
  });
});
