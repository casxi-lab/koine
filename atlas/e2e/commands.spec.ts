// The owner's commands as a browser writes them (koine/0.4/A02/T00 D1; shared/command/): the samples of
// tests/fixtures/command/ get the very text, digest and number that Node (tests/command/command.test.ts) and the
// server (deploy/tests/test_command_samples.py) give, and the texts none may take get none. The module is bundled
// here for a browser, which fails if it imports anything of Node's, and runs in an empty page of the dev server's
// origin: `crypto.subtle` is there only in a secure context, which localhost is.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, type Page, test } from '@playwright/test';
import { build } from 'esbuild';

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const fixture = (name: string) => JSON.parse(readFileSync(at(`../tests/fixtures/command/${name}.json`), 'utf8'));
const { brief, question, samples } = fixture('commands') as { brief: string; question: object; samples: { name: string; command: object; text: string; sha256: string; number: string }[] };
const refused = fixture('refused') as { case: number; name: string; text: string }[];
const browser = fixture('browser') as { random: string; spki: string; fingerprint: string };

declare const command: typeof import('../shared/command/command.ts') & typeof import('../shared/command/digest.ts');

let code: string;
test.beforeAll(async () => {
  const r = await build({
    stdin: { contents: "export * from './command.ts'; export * from './digest.ts';", resolveDir: at('../shared/command'), loader: 'ts' },
    bundle: true, write: false, platform: 'browser', format: 'iife', globalName: 'command', logLevel: 'error',
  });
  code = r.outputFiles[0].text;
});

async function open(page: Page) {
  await page.route('**/blank', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>blank</title>' }));
  await page.goto('/blank');
  await page.addScriptTag({ content: code });
}

test('case 1 and case 2: every sample has its text, digest and number, and is read back', async ({ page }) => {
  await open(page);
  const got = await page.evaluate(commands => Promise.all(commands.map(async c => {
    const { text, digest, number } = await command.identify(c as Parameters<typeof command.identify>[0]);
    return { text, sha256: digest, number, again: command.commandText(command.readCommand(text)) === text };
  })), samples.map(s => s.command));
  expect(samples.length).toBeGreaterThanOrEqual(27);
  got.forEach((g, i) => expect(g, samples[i].name).toEqual({ text: samples[i].text, sha256: samples[i].sha256, number: samples[i].number, again: true }));
});

test('case 3 and case 15: a text written another way is refused', async ({ page }) => {
  await open(page);
  // As JSON: an unpaired surrogate does not come over as it is.
  const got = await page.evaluate(texts => (JSON.parse(texts) as string[]).map(t => {
    try {
      return command.readCommand(t).kind;
    } catch {
      return 'refused';
    }
  }), JSON.stringify(refused.map(r => r.text)));
  expect(refused.filter(r => r.case === 3)).toHaveLength(5);
  got.forEach((g, i) => expect(g, refused[i].name).toBe('refused'));
});

test('the digests of a brief and a question, the challenges of an enrolment and the fingerprint of a passkey', async ({ page }) => {
  await open(page);
  const got = await page.evaluate(async ([b, q, random, spki]) => ({
    brief: await command.briefDigest(b),
    question: await command.questionDigest(q as Parameters<typeof command.questionDigest>[0]),
    challenges: [command.base64url(await command.enrolChallenge('create', random)), command.base64url(await command.enrolChallenge('try', random))],
    fingerprint: await command.fingerprint(Uint8Array.from(spki)),
  }), [brief, question, browser.random, [...Buffer.from(browser.spki, 'base64url')]] as const);
  const object = (name: string) => (samples.find(s => s.name === name)!.command as { object: string }).object;
  const signed = (json: string) => JSON.parse(Buffer.from(json, 'base64url').toString('utf8')).challenge as string;
  const enrolment = JSON.parse((browser as unknown as { enrolment: string }).enrolment) as { clientDataJSON: string; tried: { clientDataJSON: string } };
  expect(got).toEqual({
    brief: object('advance start'), question: object('answer'), fingerprint: browser.fingerprint,
    challenges: [signed(enrolment.clientDataJSON), signed(enrolment.tried.clientDataJSON)],
  });
});
