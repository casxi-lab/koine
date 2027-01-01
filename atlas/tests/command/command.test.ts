// The format of the owner's commands (shared/command/; koine/0.4/A02/T00 D1): the samples and the texts none may
// take, as Node reads them (e2e/commands.spec.ts is the browser's side, deploy/tests/test_command_samples.py the
// server's), and the rules of each field.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type Command, commandText, FORMS, formOf, LIMITS, readCommand } from '../../shared/command/command.ts';
import { base64url, briefDigest, enrolChallenge, identify, questionDigest, type Question } from '../../shared/command/digest.ts';

const fixture = (name: string) => JSON.parse(readFileSync(new URL(`../fixtures/command/${name}.json`, import.meta.url), 'utf8')) as unknown;
const { brief, question, kinds, samples } = fixture('commands') as {
  brief: string; question: Question; kinds: number; samples: { name: string; command: Command; text: string; sha256: string; number: string }[];
};
const refused = fixture('refused') as { case: number; name: string; text: string }[];
const of = (name: string) => structuredClone(samples.find(s => s.name === name)!.command);
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

describe('the samples', () => {
  it('case 1: one of each of the twenty kinds, in the order of the forms', () => {
    expect(kinds).toBe(20);
    expect(samples.slice(0, kinds).map(s => formOf(s.command))).toEqual(FORMS);
  });

  it('case 1 and case 2: each has the one text, digest, challenge and number written', async () => {
    for (const s of samples) {
      const id = await identify(s.command);
      expect({ text: id.text, sha256: id.digest, number: id.number }, s.name).toEqual({ text: s.text, sha256: s.sha256, number: s.number });
      expect(base64url(id.challenge)).toBe(Buffer.from(s.sha256, 'hex').toString('base64url'));
      expect(sha256(s.text)).toBe(s.sha256);
      expect(readCommand(s.text)).toEqual(s.command);
    }
    const length = (name: string) => Buffer.byteLength(samples.find(s => s.name === name)!.text);
    expect(length('edge: a text up to the limit')).toBe(LIMITS.command);
  });

  it('case 3 and case 15: a text written any other way is refused, and has no digest', async () => {
    expect(refused.filter(r => r.case === 3)).toHaveLength(5);
    for (const { name, text } of refused) {
      expect(() => readCommand(text), name).toThrow();
      // What it parses to, given as an object: refused again, or the canonical text of it, which is another text.
      const written = await identify(JSON.parse(text) as Command).then(i => i.text, () => undefined);
      expect(written, name).not.toBe(text);
    }
    for (const text of ['', 'null', '[]', '"x"', '{}', `${samples[0].text}x`, 'x'.repeat(LIMITS.command + 1)]) expect(() => readCommand(text)).toThrow();
  });

  it('the objects: a brief by its own bytes, a question by its decision, text, options and earlier rounds', async () => {
    expect(await briefDigest(brief)).toBe(of('advance start').object);
    expect(await questionDigest(question)).toBe(of('answer').object);
    expect(await questionDigest({ ...question, project: 'koine' } as Question)).toBe(of('answer').object);
    for (const other of [{ decision: 'OD-D998' }, { question: `${question.question} ` }, { options: question.options.slice(1) }, { options: question.options.toReversed() }, { earlier: [] }]) {
      expect(await questionDigest({ ...question, ...other })).not.toBe(of('answer').object);
    }
    await expect(briefDigest('x\ud800')).rejects.toThrow('unpaired surrogate');
  });

  it('the challenges of an enrolment are none of a command: each use has its own text', async () => {
    expect(base64url(await enrolChallenge('create', 'r'))).toBe(createHash('sha256').update('atlas-enrol/create/1\nr').digest('base64url'));
    expect(base64url(await enrolChallenge('try', 'r'))).toBe(createHash('sha256').update('atlas-enrol/try/1\nr').digest('base64url'));
  });
});

describe('the fields', () => {
  /** `name` with `change` made to it is refused, and the reason holds `why`. */
  const no = (name: string, change: (c: any) => void, why: string | RegExp) => {
    const c = of(name);
    change(c);
    expect(() => commandText(c), JSON.stringify(c)).toThrow(why);
  };

  it('every kind takes no key it does not name, and lacks none it does', () => {
    for (const s of samples.slice(0, kinds)) {
      for (const k of Object.keys(s.command)) no(s.name, c => delete c[k], /lacks|format is not|not a kind/);
      no(s.name, c => (c.more = 1), /unknown key more/);
      no(s.name, c => (c.body.more = 1), /unknown key more/);
      no(s.name, c => (c.target.more = 'x'), /unknown key more/);
      if (s.command.object === undefined) no(s.name, c => (c.object = '0'.repeat(64)), /unknown key object/);
      if (s.command.account === undefined) no(s.name, c => (c.account = 1), /unknown key account/);
    }
  });

  it('the common keys: the version, a kind, a moment that exists, 16 bytes', () => {
    no('set', c => (c.format = 'atlas-command/2'), 'format is not atlas-command/1');
    no('set', c => (c.kind = 'sets'), 'not a kind');
    no('advance start', c => (c.body.action = 'merge'), 'not a kind');
    for (const at of ['2027-13-15T08:30:12Z', '2027-02-29T08:30:12Z', '2027-01-15T08:30Z', '2027-01-15T08:30:12.000Z', '2027-01-15T08:30:12+00:00']) no('set', c => (c.at = at), 'UTC time');
    for (const nonce of ['', 'AAAA', 'A'.repeat(23), `${'A'.repeat(21)}B`, `${'A'.repeat(21)}+`]) no('set', c => (c.nonce = nonce), 'nonce');
  });

  it('accounts by number, sessions by 8 digits, a workspace by a short code and never a path', () => {
    for (const account of [0, 10, '1', 1.5]) no('dispatch', c => (c.account = account), 'account');
    for (const session of ['0A1B2C3D', '0a1b2c3', '0a1b2c3d4', 'a title']) no('message', c => (c.target.session = session), 'session');
    for (const workspace of ['/Users/x', '~/x', 'a/b', '..', 'A', '']) no('dispatch', c => (c.body.workspace = workspace), 'workspace');
  });

  it('targets: a task, a stage or either; a command\'s number with a moment that exists', () => {
    no('advance start', c => (c.target = { stage: 'koine/0.4' }), 'the command.target');
    no('advance gate', c => (c.target = { task: 'koine/0.4/A02/T00' }), 'the command.target');
    no('advance notify', c => (c.target = { task: 'koine/0.4/A02/T00', stage: 'koine/0.4' }), 'the command.target');
    expect(commandText({ ...of('advance plan-change'), target: { task: 'koine/0.4/A02/T00' } })).toContain('"task"');
    no('withdraw', c => (c.target.command = 'cmd-20271315T083012Z-1a2b3c4d'), 'does not exist');
    no('withdraw', c => (c.object = c.object.toUpperCase()), 'object');
  });

  it('koine/0.4/A03/T01, design row 7: a handing over names the stage, the session that leads it, and the account of the one that takes over', () => {
    no('handoff', c => delete c.target.stage, 'lacks'); // as it was before anybody could sign one
    no('handoff', c => delete c.target.session, 'lacks');
    for (const stage of ['koine', 'koine/0.4/A03/T01', 'Koine 0.4', 'koine/0.4/', '../0.4']) no('handoff', c => (c.target.stage = stage), 'the command.target.stage');
    no('handoff', c => (c.target.session = '0a1b2c3d-4e5f'), 'the command.target.session');
    no('handoff', c => (c.target.task = 'koine/0.4/A03/T01'), 'unknown key task');
    no('handoff', c => (c.body.note = '/a/note.md'), 'unknown key note');
  });

  it('an answer takes an option or writes its own, in one line without control characters', () => {
    no('answer', c => (c.body.chosen = []), 'takes an option');
    for (const bad of ['一\n二', '一\r二', '一\t二', '一\u2028二', '一\u2029二', '\u0000', '\u001b[31m', '\u0085']) {
      no('answer', c => (c.body.note = bad), 'body.note holds a line break');
      no('answer', c => (c.body.own = bad), 'body.own holds a line break');
      no('answer', c => (c.body.chosen = [bad]), 'body.chosen.0 holds a line break');
    }
    no('answer', c => (c.body.own = ''), 'body.own');
    no('answer', c => (c.body.note = '备'.repeat(1001)), 'longer than 1000');
    // A message alone has lines and tabs, and no other control character.
    expect(commandText({ ...of('message'), body: { text: '一\n二\t三\u2028四' } })).toContain('\\n');
    for (const bad of ['\r', '\u0000', '\u001b[31m', '\u009b']) no('message', c => (c.body.text = bad), 'body.text holds');
  });

  it('a tier for each role with an agent and for no other', () => {
    no('advance start', c => (c.body.tiers = {}), 'tiers');
    no('advance start', c => (c.body.tiers.verifiers = '轻'), 'tiers');
    no('advance start', c => (c.body.tiers.writers = '弱'), 'tiers');
    no('advance start', c => delete c.body.agents.verifiers, 'agents');
    no('advance open-batch', c => (c.body.batch = 0), 'batch');
    no('advance start', c => (c.body.basis.commit = 'a27fa2ba'), 'commit');
  });

  it('is at most 8 KiB', () => {
    const c = of('edge: a text up to the limit');
    c.body.text += 'x';
    expect(() => commandText(c)).toThrow('longer than 8192 bytes');
  });
});
