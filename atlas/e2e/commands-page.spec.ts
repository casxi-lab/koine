// 命令 (/commands), at both sizes: the owner signs with a passkey, the browser's own on a virtual authenticator (Chrome's
// WebAuthn domain), and what is sent is what the page showed. The case answers GET /api/live (./channel.ts) and is the
// server of /api/commands, which checks each signature; what the verifier makes of a command is atlas/verifier/tests, and
// the page against the server and the verifier themselves verifier/bench.ts. The words and the sending again are
// tested in tests/site/commands.test.ts. "Case n" is a row of progress/data/koine-0.4/a02-t00-cases.tsv.
// Screenshots: <output folder>/screens/commands-<what>-<size>-<theme>.png.

import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, verify } from 'node:crypto';
import type { Locator, Page } from '@playwright/test';
import { commandText, readCommand, type Command } from '../shared/command/command.ts';
import type { Question } from '../shared/command/digest.ts';
import type { Core, Entity, HistoryRecord } from '../shared/model.ts';
import type { CommandsTopic, Row } from '../src/board/command.ts';
import { chain, type EventDraft } from '../tests/lib/ledger-branch.ts';
import { after, BUILD, mark, openWith } from './channel.ts';
import { expect, quiet, test } from './quiet.ts';

const TASK = 'kalyx/0.2/F03/T01', BEFORE = 'kalyx/0.2/F03/T00';
const pathOf = (task: string, name: string) => `progress/history/${task.split('/')[0]}/2026-11-12-${task.split('/').slice(2).join('-').toLowerCase()}-${name}.md`;
const isRecord = (e: Entity): e is HistoryRecord => e.kind === 'record' && 'recordKind' in e;
const served = (core: Core): Core => ({
  ...core, entities: core.entities.map(e => (isRecord(e) && e.task === TASK ? { ...e, batchPlan: { 1: [], 2: ['D1', 'D2'] }, reviewLimits: { 2: 2 }, budgetUsed: 1 } : e)),
});
const ev = (type: string, subject: string, payload: Record<string, unknown>): EventDraft => ({ type, project: 'kalyx', subject, payload });
const confirm = (task: string, kind: string, name: string, values: Record<string, unknown> = {}) => ev('claim.confirm', task, { claim: kind, record: pathOf(task, name), values, commit: 'c'.repeat(40) });
const DRAFTS = [
  confirm(BEFORE, 'start', 'start'), confirm(BEFORE, 'checked', 'close', { criteria_checked: ['D1', 'D2'] }), confirm(BEFORE, 'close', 'close', { result: 'PASS' }),
  confirm(TASK, 'start', 'start'), ev('batch.open', TASK, { batch: 1, criteria: [], agents: { writers: 1, reviewers: 2, verifiers: 1 } }),
];
/** These come while the confirmation is open. */
const LATER = [ev('task.pause', TASK, { record: pathOf(TASK, 'decision') }), ev('task.unpause', TASK, { record: pathOf(TASK, 'decision') })];
const all = chain([...DRAFTS, ...LATER].map((d, i) => ({ ...d, at: new Date(Date.now() - (60 - i) * 60_000).toISOString() })));
const HEAD = DRAFTS.length;

const QUESTION: Question = {
  decision: 'OD-K990', question: '首版先做哪一半？两半都要改接口，先做的那一半定下字段。\u202e', options: ['先做服务端：字段由它定，页面照着接', '先做页面：能早一点看到样子'], earlier: ['kalyx-20270114T0900Z'],
};

const sha = (b: string | Buffer) => createHash('sha256').update(b).digest();
const b64 = (s: string) => Buffer.from(s, 'base64url');
/** A row of the server's list as anyone who is logged in can have it there: `text` need be no command. */
const rowWith = (text: string, more: Partial<Row> = {}, at = '2027-01-15T08:30:12Z'): Row => {
  const digest = sha(text).toString('hex');
  return { number: `cmd-${at.replace(/[-:]/g, '')}-${digest.slice(0, 8)}`, digest, received: at, command: text, ...more };
};
const BASIS = { seq: 7, commit: 'c'.repeat(40) }, CREW = { agents: { writers: 1, reviewers: 0, verifiers: 0 }, tiers: { writers: '强' } };
/** The parts of a command that this file does not look at. */
const made = (c: Pick<Command, 'kind' | 'target' | 'body'> & Partial<Command>): string => commandText({ format: 'atlas-command/1', at: '2027-01-15T08:30:12Z', nonce: 'A'.repeat(22), object: '1'.repeat(64), ...c });
const OPEN: CommandsTopic = { open: true, waiting: 0, recent: [] };

/** A passkey in the browser, or, without `registered`, only what the page can make one with. */
async function passkey(page: Page, registered = true, pair = generateKeyPairSync('ec', { namedCurve: 'P-256' })) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });
  const id = Buffer.alloc(16, 5);
  if (registered) {
    await cdp.send('WebAuthn.addCredential', { authenticatorId, credential: {
      credentialId: id.toString('base64'), isResidentCredential: true, rpId: 'localhost', userHandle: Buffer.alloc(16, 1).toString('base64'), signCount: 0,
      privateKey: pair.privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64'),
    } });
  }
  return {
    id: id.toString('base64url'), key: pair.publicKey, pair,
    verified: (on: boolean) => cdp.send('WebAuthn.setUserVerified', { authenticatorId, isUserVerified: on }),
    /** The public key of the one the page made, as SubjectPublicKeyInfo. */
    made: async () => {
      const { credentials: [c] } = await cdp.send('WebAuthn.getCredentials', { authenticatorId });
      return createPublicKey(createPrivateKey({ key: Buffer.from(c.privateKey, 'base64'), type: 'pkcs8', format: 'der' })).export({ type: 'spki', format: 'der' });
    },
  };
}

/** The server of /api/commands for one page: `next` is how it takes the next command, `rows` what it has. */
class Commands {
  rows: Row[] = [];
  questions: Question[] = [QUESTION];
  gets = 0;
  next?: 'login' | 'lost' | 'disk';
  /** What it says of itself; closed, it takes a withdrawal or nothing. */
  is: { open: boolean; why?: string; withdraw?: true } = { open: true };
  /** No answer comes to a command of this kind, and it does not arrive. */
  swallows?: Command['kind'] | 'any';
  /** What it answers to each command, for good; 401, the login has expired, also when it is asked for the list. */
  refuses?: number;
  /** The next command is refused, once this is over. */
  holds?: Promise<void>;
  /** How many commands were sent, whatever became of them. */
  tried = 0;
  readonly got: { command: Command; brief?: string }[] = [];
  private readonly key: Awaited<ReturnType<typeof passkey>>;

  constructor(key: Awaited<ReturnType<typeof passkey>>) {
    this.key = key;
  }

  async serve(page: Page) {
    await page.route('**/api/commands', async route => {
      const request = route.request();
      if (request.method() === 'GET') {
        this.gets++;
        if (this.refuses === 401) return route.fulfill({ status: 401, json: { error: 'login required' } });
        return route.fulfill({ json: { ...this.is, keys: this.is.why === 'unknown' ? [] : [this.key.id], questions: this.questions, commands: this.rows } });
      }
      const how = this.next;
      this.next = undefined;
      this.tried++;
      if (this.holds) {
        const until = this.holds;
        this.holds = undefined;
        await until;
        return route.fulfill({ status: 503, json: { error: 'no command is taken now', why: 'halted' } });
      }
      if (how === 'login') return route.fulfill({ status: 401, json: { error: 'login required' } });
      if (this.refuses) return route.fulfill({ status: this.refuses, json: { error: 'x' } });
      if (how === 'disk') return route.fulfill({ status: 507, json: { error: 'the command cannot be kept: the disk is full' } });
      const { command: text, assertion, brief, ...more } = request.postDataJSON() as { command: string; assertion: Record<string, string>; brief?: string };
      const command = readCommand(text), digest = sha(text).toString('hex');
      // What the verifier asks of it, in short: this very text is what the passkey signed, here, with the owner verified.
      expect(more).toEqual({});
      expect(Object.keys(assertion).sort()).toEqual(['authenticatorData', 'clientDataJSON', 'id', 'signature']);
      const client = b64(assertion.clientDataJSON), data = b64(assertion.authenticatorData);
      expect(JSON.parse(client.toString())).toMatchObject({ type: 'webauthn.get', challenge: sha(text).toString('base64url'), origin: new URL(page.url()).origin });
      expect(data[32] & 5).toBe(5);
      expect(verify('sha256', Buffer.concat([data, sha(client)]), this.key.key, b64(assertion.signature))).toBe(true);
      if (this.swallows === 'any' || command.kind === this.swallows) return route.abort();
      if (!this.is.open && !(this.is.withdraw && command.kind === 'withdraw')) return route.fulfill({ status: 503, json: { error: 'no command is taken now', why: this.is.why } });
      this.got.push({ command, brief });
      const row = { number: `cmd-${command.at.replace(/[-:]/g, '')}-${digest.slice(0, 8)}`, digest, command: text, received: command.at };
      if (!this.rows.some(r => r.digest === digest)) this.rows.unshift(row);
      return how === 'lost' ? route.abort() : route.fulfill({ status: 201, json: row });
    });
  }

  topic = (more: Partial<CommandsTopic> = {}): CommandsTopic => ({ ...this.is, ...more, waiting: this.rows.filter(r => !r.status).length, recent: this.rows.slice(0, 5).map(r => [r.number, r.status ?? null]) });
}

/** The page over a ledger in which the task's second batch can be opened, with a registered passkey. */
async function start(page: Page, topics: Record<string, unknown> = { commands: OPEN }) {
  const key = await passkey(page), server = new Commands(key);
  await server.serve(page);
  const channel = await openWith(page, '/commands', { events: all.slice(0, HEAD), topics, core: served });
  await quiet(page);
  let n = 1, last = HEAD;
  /** The channel's next answer: these topics, and the events up to `to`. */
  const say = async (changed: Record<string, unknown>, to = last) => {
    const route = await channel.asked(after(last, n));
    await route.fulfill({ json: { build: BUILD, mark: mark(++n), events: all.slice(last, to), topics: changed } });
    last = to;
  };
  return { key, server, say };
}
const confirmation = (page: Page) => page.getByTestId('confirm');
/** The digests of the commands that the browser keeps, or, with `stopped`, of those that it does not send again. */
const kept = async (page: Page, stopped = '') => (await page.evaluate(() => Object.keys(localStorage))).flatMap(name => name.split(`atlas:command${stopped}/`)[1] ?? []).sort();
const row = (page: Page, number: string) => page.locator(`[data-command="${number}"]`);
const press = (page: Page) => confirmation(page).getByRole('button', { name: '签名并发送' }).click();

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('a batch is opened: what is signed is what was shown, though the ledger went on; and it is taken back (case 30)', async ({ page }) => {
  const { server, say } = await start(page);
  const step = page.locator(`[data-advance="${TASK}"]`);
  const crew = step.locator('[data-cell="crew"]');
  await crew.getByRole('button').click();
  await expect(crew).toContainText('人数：照上一批');
  await step.getByLabel('写作几名').fill('2');
  await step.getByRole('radiogroup', { name: '复核的档位' }).getByRole('radio', { name: '中' }).click();
  await step.getByRole('button', { name: '开第 2 批' }).click();
  const brief = confirmation(page).locator('[data-cell="brief"]');
  await expect(brief).toContainText('写作 2 名（强）、复核 2 名（中）、核对 1 名（中）');
  await expect(brief).toContainText('人数：负责人签名时定');
  const shown = await brief.textContent();
  // Events of the task come: that is said, and the text stays.
  await say({}, HEAD + LATER.length);
  await expect(confirmation(page)).toContainText('这个任务刚有了新的事件');
  expect(await brief.textContent()).toBe(shown);
  await press(page);

  await expect.poll(() => server.got.length).toBe(1);
  const [{ command, brief: sent }] = server.got;
  expect(sent).toBe(shown);
  expect(command).toMatchObject({
    kind: 'advance', target: { task: TASK }, object: sha(shown!).toString('hex'),
    body: { action: 'open-batch', batch: 2, agents: { writers: 2, reviewers: 2, verifiers: 1 }, tiers: { writers: '强', reviewers: '中', verifiers: '中' }, basis: { seq: HEAD } },
  });
  const one = row(page, server.rows[0].number);
  await expect(one).toContainText('站点收到了，等 Mac 来取');
  await expect(one).toBeInViewport();
  await expect(one.getByRole('heading')).toHaveText(`开第 2 批 ${TASK}`);
  // The topic says that something changed, and the list what.
  server.rows[0].status = 'accepted';
  await say({ commands: server.topic() });
  await expect(one).toContainText('已接受，排队中');

  // It is taken back only once the Mac has said so.
  await one.getByRole('button', { name: '撤销' }).click();
  await expect(confirmation(page)).toContainText(server.rows[0].number);
  await press(page);
  await expect.poll(() => server.got.length).toBe(2);
  expect(server.got[1].command).toMatchObject({ kind: 'withdraw', target: { command: server.rows[1].number }, object: server.rows[1].digest });
  await expect(one).toContainText('撤销还没有结果');
  await expect(one.getByRole('button', { name: '撤销' })).toHaveCount(0);
  await expect(one).not.toContainText('已撤');
  server.rows[0].status = 'accepted';
  server.rows[1].status = 'withdrawn';
  await say({ commands: server.topic() });
  await expect(one).toContainText('已撤');
  await expect(row(page, server.rows[0].number)).toContainText('撤销已记下');
});

const asked = (decision: string, more: Record<string, unknown>): EventDraft => ({ ...ev('decision.open', decision, { question: 'x', options: ['甲'], tasks: [], criteria: [], asked_by: 'krepi-1', ...more }), project: 'krepi' });

test('DD-604: a question is a card as on 决定清单, with its project, its state, its day and its tasks; what is not known is left out', async ({ page }) => {
  const key = await passkey(page), server = new Commands(key);
  await server.serve(page);
  const words = '先做**哪一半**？见 [计划](https://example.org/)、`a|b`';
  server.questions = [{ ...QUESTION, question: words }, { ...QUESTION, decision: 'OD-K05', earlier: [] }, { ...QUESTION, decision: 'OD-K992', earlier: [] }];
  // The bundle has OD-K05 alone; the ledger has asked OD-K990 since, and nothing here knows OD-K992, which the server has.
  const at = '2027-01-15T18:30:12Z';
  const events = chain([...DRAFTS, asked('OD-K990', { tasks: ['krepi/0.1/F00/T02', BEFORE] })].map(d => ({ ...d, at })));
  await openWith(page, '/commands', { events, topics: { commands: OPEN }, core: served });
  await quiet(page);
  const card = (id: string) => page.locator(`[data-question="${id}"]`);

  const fresh = card('OD-K990'), head = fresh.locator('header');
  await expect(head).toContainText('OD-K990');
  await expect(head.getByRole('link')).toHaveCount(0); // it has no page yet
  await expect(head.getByText('待决定', { exact: true })).toBeVisible();
  await expect(head.getByText('krepi', { exact: true })).toBeVisible();
  await expect(head.getByTitle('登记于 2027-01-15')).toHaveText('登记 01-15');
  await expect(fresh.locator('[data-cell="tasks"] [data-entity]')).toHaveCount(2);
  await expect(fresh.locator(`[data-cell="tasks"] [data-entity="${BEFORE}"]`)).toHaveAttribute('href', `/e/${BEFORE}`);
  await expect(fresh).toContainText('前几轮：kalyx-20270114T0900Z');
  // The words stand as they are signed, and not as Markdown.
  await expect(fresh.getByRole('heading', { level: 3 })).toHaveText(words);
  await expect(fresh.getByRole('heading', { level: 3 }).locator('strong, a, code')).toHaveCount(0);

  const known = card('OD-K05');
  await expect(known.locator('header').getByRole('link', { name: 'OD-K05' })).toHaveAttribute('href', '/e/OD-K05');
  await expect(known.locator('header')).toContainText('登记 11-08');
  await expect(known.locator('[data-cell="tasks"] [data-entity]')).toHaveAttribute('data-entity', 'krepi/0.1/F00/T03');

  const bare = card('OD-K992');
  await expect(bare.locator('header')).toHaveText('OD-K992待决定krepi');
  await expect(bare.locator('[data-cell="tasks"]')).toHaveCount(0);
  await expect(bare.getByRole('heading', { level: 3 })).toContainText('首版先做哪一半？');
  await expect(bare.getByRole('button', { name: '回答' })).toBeVisible();
  // No card has the colour of its project for an edge.
  await expect(page.locator('[data-question] > [aria-hidden], [data-advance] > [aria-hidden]')).toHaveCount(0);

  // The page is of now, whatever day is chosen: on this one the task was not done.
  const task = fresh.locator(`[data-cell="tasks"] [data-entity="${BEFORE}"]`), work = (await task.getAttribute('data-work'))!;
  await page.goto('/commands?asof=2026-11-04');
  await expect(page.getByTestId('asof-note')).toBeVisible();
  await expect(task).toHaveAttribute('data-work', work);
});

test('DD-604: what is written for a question and not signed is there after another page', async ({ page }) => {
  await start(page);
  const card = page.locator('[data-question="OD-K990"]');
  const there = async () => {
    await expect(card.getByRole('checkbox').first()).toBeChecked();
    await expect(card.getByLabel('自填')).toHaveValue('先画图');
  };
  await card.getByRole('button', { name: '回答' }).click();
  await card.getByRole('checkbox').first().check();
  await card.getByLabel('自填').fill('先画图');
  // A task opens over the page, which is as it was left.
  await page.locator(`[data-advance="${TASK}"] header`).getByRole('link', { name: TASK }).click();
  await expect(page).toHaveURL(url => url.pathname === `/e/${TASK}`);
  await page.goBack();
  await there();
  // Another page takes its place: the questions are shut again, and what was written is there.
  await page.getByRole('link', { name: '待你决定' }).filter({ visible: true }).first().click();
  await expect(card).toHaveCount(0);
  await page.goBack();
  await card.getByRole('button', { name: '回答' }).click();
  await there();
});

test('DD-604: a step is a card with its project; its agents are one line until it is opened, which says what will be signed and that it was changed', async ({ page }) => {
  const { server } = await start(page);
  const step = page.locator(`[data-advance="${TASK}"]`), head = step.locator('header'), crew = step.locator('[data-cell="crew"]'), line = crew.getByRole('button').first();
  await expect(head.getByRole('link', { name: TASK })).toHaveAttribute('href', `/e/${TASK}`);
  await expect(head.getByText('可以开第 2 批', { exact: true })).toBeVisible();
  await expect(head.getByText('kalyx', { exact: true })).toBeVisible();
  await expect(line).toHaveAttribute('aria-expanded', 'false');
  await expect(line).toHaveText('代理写作 1 强、复核 2 强、核对 1 中');
  await expect(step.getByLabel('写作几名')).toHaveCount(0);
  await expect(crew).not.toContainText('人数');

  await line.click();
  await expect(line).toHaveAttribute('aria-expanded', 'true');
  await step.getByLabel('写作几名').fill('3');
  await step.getByRole('radiogroup', { name: '核对的档位' }).getByRole('radio', { name: '轻' }).click();
  await line.click();
  await expect(step.getByLabel('写作几名')).toHaveCount(0);
  await expect(line).toHaveText('代理写作 3 强、复核 2 强、核对 1 轻改过');
  // What is shut is what is signed.
  await step.getByRole('button', { name: '开第 2 批' }).click();
  await expect(confirmation(page)).toContainText('写作 3 名（强）、复核 2 名（强）、核对 1 名（轻）');
  await press(page);
  await expect.poll(() => server.got.length).toBe(1);
  expect(server.got[0].command.body).toMatchObject({ agents: { writers: 3, reviewers: 2, verifiers: 1 }, tiers: { writers: '强', reviewers: '强', verifiers: '轻' } });
  // Set back, it is what was suggested.
  await line.click();
  await step.getByLabel('写作几名').fill('1');
  await step.getByRole('radiogroup', { name: '核对的档位' }).getByRole('radio', { name: '中' }).click();
  await line.click();
  await expect(line).toHaveText('代理写作 1 强、复核 2 强、核对 1 中');
});

test('DD-604: whatever the width, the agents that will be signed stand clear of the word that they were changed', async ({ page }) => {
  await start(page);
  const crew = page.locator(`[data-advance="${TASK}"] [data-cell="crew"]`), line = crew.getByRole('button').first();
  await line.click();
  await crew.getByLabel('写作几名').fill('2');
  await line.click();
  await expect(line).toContainText('改过');
  for (const width of [320, 768, 1024, 1180, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const [box, word, ...parts] = await Promise.all([crew, line.getByText('改过'), ...await line.locator('[data-cell="crew-line"] > *').all()].map(async l => (await l.boundingBox())!));
    expect(parts).toHaveLength(3);
    for (const b of [word, ...parts]) expect(b.x + b.width, `${width}`).toBeLessThanOrEqual(box.x + box.width);
    for (const b of parts) expect(b.x + b.width <= word.x || b.y + b.height <= word.y || b.y >= word.y + word.height, `${width}`).toBe(true);
  }
});

test('DD-604: a question is answered from the keyboard: what opens is what comes next', async ({ page }) => {
  await start(page);
  const card = page.locator('[data-question="OD-K990"]');
  await card.getByRole('button', { name: '回答' }).press('Enter');
  await expect(card.getByRole('checkbox').first()).toBeFocused();
  await page.keyboard.press('Space');
  await expect(card.getByRole('checkbox').first()).toBeChecked();
  for (const next of [card.getByRole('checkbox').nth(1), card.getByLabel('自填'), card.getByLabel('备注'), card.getByRole('button', { name: '看一遍再签' }), card.getByRole('button', { name: '收起' })]) {
    await page.keyboard.press('Tab');
    await expect(next).toBeFocused();
  }
  await page.keyboard.press('Enter');
  await expect(card.getByRole('button', { name: '回答' })).toBeFocused();
});

test('DD-604: a question that comes anew while it is open takes the keyboard from nothing', async ({ page }) => {
  const { server, say } = await start(page);
  const card = page.locator('[data-question="OD-K990"]'), crew = page.locator(`[data-advance="${TASK}"] [data-cell="crew"]`);
  await card.getByRole('button', { name: '回答' }).click();
  await expect(card.getByRole('checkbox').first()).toBeFocused();
  // What he is at stays where it is when the question is put right.
  await crew.getByRole('button').first().click();
  await crew.getByLabel('写作几名').focus();
  const corrected = async (question: string, waiting: number) => {
    server.questions = [{ ...QUESTION, question }];
    await say({ commands: { ...server.topic(), waiting } });
    await expect(card.getByRole('heading', { level: 3 })).toHaveText(question);
    await expect(card.getByRole('checkbox').first()).toBeVisible();
  };
  await corrected('改过一次的题面', 1);
  await expect(crew.getByLabel('写作几名')).toBeFocused();
  // Nor does what he goes on typing choose an option.
  await card.getByLabel('自填').focus();
  await page.keyboard.type('a b');
  await corrected('改过两次的题面', 2);
  await page.keyboard.type('c d');
  await expect(card.getByRole('checkbox', { checked: true })).toHaveCount(0);
});

test('DD-604: a step without agents has no line of them', async ({ page }) => {
  // The task is done but for its close.
  const checked = confirm(TASK, 'checked', 'batch1', { criteria_checked: ['D1', 'D2'] });
  const key = await passkey(page), server = new Commands(key);
  await server.serve(page);
  await openWith(page, '/commands', { events: chain([...DRAFTS, checked].map(d => ({ ...d, at: '2027-01-15T18:30:12Z' }))), topics: { commands: OPEN }, core: served });
  const step = page.locator(`[data-advance="${TASK}"]`);
  await expect(step.locator('header')).toContainText('可以关闭');
  await expect(step.getByRole('button')).toHaveText(['关闭任务']);
  await expect(step.locator('[data-cell="crew"]')).toHaveCount(0);
});

test('cases 35 and 48: an answer whose login has expired is there after a reload, arrives once, and then cannot be taken back', async ({ page }) => {
  const { server, key } = await start(page);
  const card = page.locator('[data-question="OD-K990"]');
  await expect(card.locator('[data-unseen]')).toHaveText('U+202E');
  await card.getByRole('button', { name: '回答' }).click();
  await expect(card.getByText('这段文字会公开')).toHaveCount(2);
  const next = card.getByRole('button', { name: '看一遍再签' });
  await expect(next).toBeDisabled();
  await card.getByRole('checkbox', { name: '先做服务端' }).check();
  await card.getByLabel('备注').fill('字段先定\n再写页面');
  await expect(card.locator('[data-cell="note"]')).toHaveText('只能写一行：去掉换行。');
  await expect(next).toBeDisabled();
  await card.getByLabel('备注').fill('字段先定，再写页面');
  await next.click();
  await expect(confirmation(page)).toContainText('前几轮');

  // The owner is not verified at first, and tries again.
  await key.verified(false);
  await press(page);
  await expect(confirmation(page)).toContainText('没有签成');
  expect(server.got).toEqual([]);
  await key.verified(true);
  server.next = 'login';
  await press(page);
  const recent = page.locator('#recent [data-command]');
  await expect(recent).toHaveCount(1);
  await expect(recent).toContainText('站点这一次没有收：登录过期了');
  await expect(recent.getByRole('link', { name: '重新登录' })).toHaveAttribute('href', /\/login\?rd=%2Fcommands$/);
  expect(new URL(page.url()).pathname).toBe('/commands');

  // Back from the login it is sent by itself; the server has it, and the page is not told so.
  server.next = 'lost';
  await page.reload();
  await expect.poll(() => server.got.length).toBe(1);
  expect(server.got[0].command).toMatchObject({ kind: 'answer', target: { decision: 'OD-K990' }, body: { chosen: [QUESTION.options[0]], note: '字段先定，再写页面' } });
  await expect(recent).toContainText('站点收到了，等 Mac 来取', { timeout: 15_000 });
  await expect(recent).toHaveCount(1);
  expect(server.got).toHaveLength(1);
  // The ledger has the question as open still; it cannot be answered twice.
  await expect(card).toContainText('已经签了回答');
  await expect(card.getByRole('button')).toHaveCount(0);
  Object.assign(server.rows[0], { status: 'accepted', answer: 'kalyx-20270115T083012Z' });
  server.questions = [];
  await page.reload();
  await expect(recent).toContainText('已进台账，回答号 kalyx-20270115T083012Z');
  await expect(recent.getByRole('button', { name: '撤销' })).toHaveCount(0);
  await expect(page.getByText('没有等你回答的问题。')).toBeVisible();
  expect(await kept(page)).toEqual([]);
});

test('case 53: while nothing can be signed the page says why, and without the topic it asks the server nothing', async ({ page }) => {
  const { server, say } = await start(page, {});
  const shut = page.getByTestId('commands-shut');
  await expect(shut).toContainText('站点还没有开命令');
  await expect(page.locator('[data-advance], [data-question], #enrol')).toHaveCount(0);
  expect(server.gets).toBe(0);
  for (const [topic, title] of [
    [{ why: 'unknown' }, 'Mac 还没有来取过命令'], [{ why: 'no-key' }, '还没有登记通行密钥'], [{ why: 'silent', last: '2027-01-15T08:30:12Z' }, 'Mac 没有来取命令'], [{ why: 'halted', halt: 'clock' }, 'Mac 停收了命令'],
  ] as const) {
    await say({ commands: { ...OPEN, open: false, ...topic } });
    await expect(shut).toContainText(title);
    await expect(page.locator('[data-advance], [data-question]')).toHaveCount(0);
  }
  await say({ commands: OPEN });
  await expect(shut).toHaveCount(0);
  await page.locator('[data-question]').getByRole('button', { name: '回答' }).click();
  await page.getByRole('checkbox').first().check();
  await page.getByRole('button', { name: '看一遍再签' }).click();
  await expect(confirmation(page).getByRole('button', { name: '签名并发送' })).toBeEnabled();
  // It shuts while the confirmation is open.
  await say({ commands: { ...OPEN, open: false, why: 'halted', halt: 'write-failed' } });
  await expect(confirmation(page).getByRole('button', { name: '签名并发送' })).toBeDisabled();
  await expect(confirmation(page)).toContainText('Mac 停收了命令，现在不能签');
});

/** An answer to the question, signed and sent. */
async function answer(page: Page) {
  await page.locator('[data-question]').getByRole('button', { name: '回答' }).click();
  await page.getByRole('checkbox').first().check();
  await page.getByRole('button', { name: '看一遍再签' }).click();
  await press(page);
  await expect(confirmation(page)).toHaveCount(0);
}
const said = (l: Locator) => l.locator('[data-cell="said"]');

test('OD-D702: an answer that waits is taken back while the Mac is away, and also while the server does not know the Mac yet', async ({ page }) => {
  const { server, say } = await start(page);
  const shut = page.getByTestId('commands-shut');
  await answer(page);
  await expect.poll(() => server.got.length).toBe(1);
  const one = row(page, server.rows[0].number), back = one.getByRole('button', { name: '撤销' });
  server.is = { open: false, why: 'silent', withdraw: true };
  await say({ commands: server.topic({ last: '2027-01-15T08:30:12Z' }) });
  await expect(shut).toContainText('现在只能签撤销');
  await expect(shut).not.toContainText('什么都不能签');
  await expect(page.locator('[data-advance], [data-question]')).toHaveCount(0);
  await back.click();
  await press(page);
  await expect.poll(() => server.got.length).toBe(2);
  expect(server.got[1].command).toMatchObject({ kind: 'withdraw', object: server.rows[1].digest });
  await expect(said(one)).toHaveText(['站点收到了，等 Mac 来取', '撤销还没有结果']);
  // The Mac is back, and had the withdrawal first.
  server.is = { open: true };
  Object.assign(server.rows[0], { status: 'accepted' });
  Object.assign(server.rows[1], { status: 'refused', reason: 'withdrawn' });
  await say({ commands: server.topic() });
  await expect(said(one)).toHaveText(['没有接受：撤销比它先到']);

  // Another one, and the server starts anew while the Mac sleeps.
  await answer(page);
  await expect.poll(() => server.got.length).toBe(3);
  const two = row(page, server.rows[0].number), answered = server.rows[0];
  server.is = { open: false, why: 'unknown' };
  await say({ commands: server.topic() });
  await expect(shut).toContainText('签了先留在这个浏览器里');
  await two.getByRole('button', { name: '撤销' }).click();
  await press(page);
  const kept = page.locator('#recent [data-status="shut"]');
  await expect(said(kept)).toHaveText(['站点这一次没有收：现在不收']);
  await expect(said(two)).toHaveText(['站点收到了，等 Mac 来取', '撤销还没有结果']);
  expect(server.got).toHaveLength(3);
  // This time the Mac has the answer before the page can send what it kept.
  server.is = { open: true };
  Object.assign(answered, { status: 'accepted', answer: 'kalyx-20270115T083012Z' });
  await say({ commands: server.topic() });
  await expect.poll(() => server.got.length).toBe(4);
  Object.assign(server.rows[0], { status: 'refused', reason: 'answer-stands' });
  await say({ commands: server.topic() });
  await expect(said(row(page, server.rows[0].number))).toHaveText(['没有撤成：那条回答已经算数，撤不掉']);
  await expect(said(two)).toHaveText(['已进台账，回答号 kalyx-20270115T083012Z']);
});

for (const [when, shut, word] of [
  ['the login has expired', '登录过期了', '站点这一次没有收：登录过期了'],
  ['the site takes nothing', 'Mac 停收了命令', '站点这一次没有收：现在不收'],
  ['there is no connection', '连不上站点', '不知道送到没有'],
] as const) {
  test(`what is sent again is stopped by its withdrawal alone, which can be signed while ${when}`, async ({ page }) => {
    const { server, say } = await start(page);
    const recent = page.locator('#recent [data-command]');
    if (when === 'the login has expired') server.refuses = 401;
    else if (when === 'the site takes nothing') server.is = { open: false, why: 'halted' };
    else server.swallows = 'any';
    await answer(page);
    await expect(said(recent)).toHaveText([word]);
    await expect(recent).toContainText('要停它，签一次撤销：两条里先到 Mac 的算数。');
    if (when === 'there is no connection') await page.route('**/api/live**', route => route.abort());
    await say({ commands: { ...server.topic({ halt: 'clock' }), waiting: 1 } });
    await expect(page.getByTestId('commands-shut')).toContainText(new RegExp(`${shut}.*现在只能签撤销，签了先留在这个浏览器里`));
    await expect(recent.getByRole('button')).toHaveText(['撤销']);
    const number = await recent.getAttribute('data-command');
    await recent.getByRole('button', { name: '撤销' }).click();
    await press(page);
    await expect(row(page, number!)).toContainText('你签了撤销，这一页不再发它');
    await expect(recent).toHaveCount(2);

    Object.assign(server, { refuses: undefined, swallows: undefined, is: { open: true } });
    await page.unroute('**/api/live**');
    await page.reload();
    await expect.poll(() => server.got.map(g => g.command.kind)).toEqual(['withdraw']);
    await expect(row(page, number!)).toHaveAttribute('data-status', 'stopped');
    expect(server.got).toHaveLength(1);
  });
}

test('an answer is changed: signed, not answered by the site, taken back and signed anew, and only the new one arrives', async ({ page }) => {
  const { server } = await start(page);
  const recent = page.locator('#recent [data-command]');
  server.swallows = 'any';
  await answer(page);
  const first = await recent.getAttribute('data-command');
  await recent.getByRole('button', { name: '撤销' }).click();
  await press(page);
  await expect(row(page, first!)).toContainText('你签了撤销，这一页不再发它');
  await page.getByRole('checkbox').last().check(); // the form was left open
  await page.getByRole('button', { name: '看一遍再签' }).click();
  await press(page);
  await expect(recent).toHaveCount(3);
  await expect(said(recent.first())).toHaveText(['不知道送到没有']);
  server.swallows = undefined;
  await page.reload();
  await expect.poll(() => server.got.map(g => g.command)).toMatchObject([{ kind: 'withdraw', target: { command: first } }, { kind: 'answer', body: { chosen: [QUESTION.options[1]] } }]);
  Object.assign(server.rows[1], { status: 'accepted' });
  Object.assign(server.rows[0], { status: 'accepted', answer: 'kalyx-20270115T083012Z' });
  await page.reload();
  await expect(said(recent)).toHaveText(['你签了撤销，这一页不再发它', '已进台账，回答号 kalyx-20270115T083012Z', '撤销已记下']);
  await expect(row(page, first!)).toContainText('可能已经送到，先看台账');
  await row(page, first!).getByRole('button', { name: '不再显示' }).click();
  await expect(recent).toHaveCount(2);
  expect(server.got).toHaveLength(2);
});

test('one that is taken back stays so whatever the site says of the withdrawal, of which another can be signed', async ({ page }) => {
  const { server } = await start(page);
  const recent = page.locator('#recent [data-command]');
  server.swallows = 'answer';
  await answer(page);
  await expect(said(recent)).toHaveText(['不知道送到没有']);
  const number = await recent.getAttribute('data-command');
  server.swallows = 'any';
  await recent.getByRole('button', { name: '撤销' }).click();
  await press(page);
  const stopped = row(page, number!), back = stopped.getByRole('button', { name: '撤销' });
  await expect(stopped).toContainText('你签了撤销，这一页不再发它');
  await expect(back).toHaveCount(0);
  // The site takes that withdrawal no more: then another one can be signed. The next page tries it again, and it is taken.
  server.refuses = 400;
  await expect(back).toBeVisible({ timeout: 15_000 });
  Object.assign(server, { refuses: undefined, swallows: undefined });
  await page.reload();
  await expect(recent).toHaveCount(2);
  await expect(row(page, number!)).toHaveAttribute('data-status', 'stopped');
  await expect.poll(() => server.got.map(g => g.command.kind)).toEqual(['withdraw']);
  await expect(back).toHaveCount(0);
  // The question is there to be answered anew.
  await expect(page.locator('[data-question]').getByRole('button', { name: '回答' })).toBeVisible();
  Object.assign(server.rows[0], { status: 'accepted' });
  await page.reload();
  await expect(said(recent)).toHaveText(['你签了撤销，这一页不再发它', '撤销已记下']);
  await expect(recent.getByRole('button')).toHaveText(['不再显示']);
  expect(server.got).toHaveLength(1);
});

test('two tabs: the login has expired in one, and the other delivers what it signed, of which the first says no more than it knows', async ({ page, context }) => {
  const { server, say, key } = await start(page);
  const recent = page.locator('#recent [data-command]');
  server.next = 'login';
  await answer(page);
  await expect(said(recent)).toHaveText(['站点这一次没有收：登录过期了']);
  // From here on this one is not told anything by the site: its channel has ended with the login.
  await page.route('**/api/live**', route => route.fulfill({ status: 401, json: {} }));
  await say({});
  await expect(page.getByTestId('commands-shut')).toContainText('登录过期了');

  const two = await context.newPage(), other = new Commands(key), theirs = two.locator('#recent [data-command]');
  await other.serve(two);
  const channel = await openWith(two, '/commands', { events: all.slice(0, HEAD), topics: { commands: OPEN }, core: served });
  await expect(said(theirs)).toHaveText(['站点收到了，等 Mac 来取']);
  expect(other.got).toHaveLength(1);
  await expect(recent.getByRole('button')).toHaveText(['撤销']);
  Object.assign(other.rows[0], { status: 'accepted', answer: 'kalyx-20270115T083012Z' });
  await (await channel.asked(after(HEAD, 1))).fulfill({ json: { build: BUILD, mark: mark(2), events: [], topics: { commands: other.topic() } } });
  await expect(said(theirs)).toHaveText(['已进台账，回答号 kalyx-20270115T083012Z']);
  // The first has nothing to say of it any more, but that it has not read what the site has.
  await expect(recent).toHaveCount(0);
  await expect(page.locator('#recent')).toContainText(/没有读到站点上的命令下面是 .* 读到的。/);
  await expect(page.locator('#recent')).not.toContainText('还没有命令');
  expect(server.got).toEqual([]);
});

test('two tabs side by side: each signs when the owner turns to it, whatever the other has on its way, and nothing is lost', async ({ page, context }) => {
  const { server, key, say } = await start(page), two = await context.newPage();
  server.questions = ['OD-K990', 'OD-K991', 'OD-K992'].map(decision => ({ ...QUESTION, decision }));
  await page.reload();
  await passkey(two, true, key.pair);
  await server.serve(two);
  await openWith(two, '/commands', { events: all.slice(0, HEAD), topics: { commands: OPEN }, core: served });
  const sign = async (on: Page, decision: string) => {
    const card = on.locator(`[data-question="${decision}"]`);
    await card.getByRole('button', { name: '回答' }).click();
    await card.getByRole('checkbox').first().check();
    await card.getByRole('button', { name: '看一遍再签' }).click();
    await press(on);
    await expect(confirmation(on)).toHaveCount(0);
  };
  // Both may send one, which the site then has once.
  const taken = () => server.rows;

  await page.bringToFront();
  await sign(page, 'OD-K990');
  await expect.poll(taken).toHaveLength(1);
  await two.bringToFront();
  await sign(two, 'OD-K991');
  await expect.poll(taken).toHaveLength(2);

  // The third is on its way in the one when the other takes it back.
  await page.bringToFront();
  let over = () => {};
  server.holds = new Promise(resolve => (over = resolve));
  server.swallows = 'answer'; // as the other one may send it too
  const { tried } = server;
  await sign(page, 'OD-K992');
  await expect.poll(() => server.tried).toBeGreaterThan(tried);
  const third = (on: Page) => on.locator('#recent [data-command]').filter({ has: on.getByRole('heading', { name: '回答 OD-K992', exact: true }) });
  await expect(said(third(two))).toHaveText(['不知道送到没有']);
  await expect(third(two).getByRole('button')).toHaveText(['撤销']);
  await two.bringToFront();
  await third(two).getByRole('button', { name: '撤销' }).click();
  await press(two);
  await expect.poll(taken).toHaveLength(3);
  over();
  for (const on of [two, page]) await expect(said(third(on))).toHaveText([/^你签了撤销，这一页不再发它/, '撤销还没有结果']);

  server.swallows = undefined;
  await page.bringToFront();
  const { gets } = server;
  await say({ commands: server.topic() });
  await expect.poll(() => server.gets).toBeGreaterThan(gets);
  await page.locator(`[data-advance="${TASK}"]`).getByRole('button', { name: '开第 2 批' }).click();
  await press(page);
  await expect.poll(taken).toHaveLength(4);
  expect(server.rows.map(r => readCommand(r.command!).kind).reverse()).toEqual(['answer', 'answer', 'withdraw', 'advance']);
  const [here, stopped] = [await kept(page), await kept(page, '-stopped')];
  expect([here.length, stopped.length]).toEqual([5, 1]);
  expect(here.filter(d => !stopped.includes(d))).toEqual(server.rows.map(r => r.digest).sort());

  // One goes to another page of the site while nobody knows whether what it signed arrived: the other one sends it, unasked.
  await two.bringToFront();
  server.swallows = 'answer';
  await sign(two, 'OD-K992');
  await expect(said(third(two).first())).toHaveText(['不知道送到没有']);
  await two.getByRole('link', { name: /^(进度)?看板$/ }).first().click();
  server.swallows = undefined;
  await expect.poll(taken, { timeout: 15_000 }).toHaveLength(5);
});

test('a withdrawal that is refused for good can be signed again, and then takes back what it was for', async ({ page }) => {
  const { server, say } = await start(page);
  await answer(page);
  await expect.poll(() => server.got.length).toBe(1);
  const one = row(page, server.rows[0].number), back = one.getByRole('button', { name: '撤销' });
  server.swallows = 'withdraw';
  await back.click();
  await press(page);
  await expect(said(one)).toHaveText(['站点收到了，等 Mac 来取', '撤销还没有结果']);
  await expect(back).toHaveCount(0);
  server.refuses = 400;
  await say({ commands: server.topic() });
  const first = page.locator('#recent [data-status="rejected"]');
  await expect(first).toContainText('站点不收：不认这条命令可能已经送到，先看台账。还要撤，就在那一条上重新签一次撤销。', { timeout: 15_000 });
  await expect(said(one)).toHaveText(['站点收到了，等 Mac 来取']);
  const { tried } = server;
  for (const waiting of [2, 3]) {
    const { gets } = server;
    await say({ commands: { ...server.topic(), waiting } });
    await expect.poll(() => server.gets).toBeGreaterThan(gets);
  }
  expect(server.tried).toBe(tried);

  Object.assign(server, { refuses: undefined, swallows: undefined });
  await back.click();
  await press(page);
  await expect.poll(() => server.got.length).toBe(2);
  expect(server.got[1].command).toMatchObject({ kind: 'withdraw', object: server.rows[1].digest });
  Object.assign(server.rows[0], { status: 'accepted' });
  Object.assign(server.rows[1], { status: 'refused', reason: 'withdrawn' });
  await say({ commands: server.topic() });
  await expect(said(one)).toHaveText(['没有接受：撤销比它先到']);
  await first.getByRole('button', { name: '不再显示' }).click();
  await expect(first).toHaveCount(0);
  await expect(page.locator('#recent [data-command]')).toHaveCount(2);
});

test('an answer and an advance that are refused for good, or too old: they can be signed again, with a word of the first', async ({ page }) => {
  await page.addInitScript('{ const now = Date.now; window.later = 0; Date.now = () => now() + window.later; }');
  const { server } = await start(page);
  const card = page.locator('[data-question="OD-K990"]'), step = page.locator(`[data-advance="${TASK}"]`), recent = page.locator('#recent [data-command]');
  const advance = async () => {
    await step.getByRole('button', { name: '开第 2 批' }).click();
    await press(page);
    await expect(confirmation(page)).toHaveCount(0);
  };
  const doubt = '签过一条，不知道送到没有；先看台账，再决定要不要重签';
  server.swallows = 'answer';
  await answer(page);
  await expect(card).toContainText('已经签了回答');
  server.refuses = 409;
  await expect(said(recent)).toHaveText(['站点不收：编号与另一条相同'], { timeout: 15_000 });
  await expect(card).not.toContainText('已经签了回答');
  await expect(card.getByRole('button', { name: '看一遍再签' })).toBeVisible(); // the form was left open
  await expect(recent.getByRole('button')).toHaveText(['不再显示', '撤销']);
  server.refuses = undefined;
  server.swallows = 'advance';
  await advance();
  await expect(step).toContainText('已经签过一条，还在等；再签就是两条');
  await expect(recent.first()).toContainText('要停它，签一次撤销：还没有交给执行者就撤得掉。');
  server.refuses = 409;
  await expect(step).toContainText(doubt, { timeout: 15_000 });

  // Another one, which is not sent after its 5 minutes either.
  await recent.first().getByRole('button', { name: '不再显示' }).click();
  await expect(step).not.toContainText('签过一条');
  server.refuses = undefined;
  await advance();
  await page.evaluate('later = 6 * 60_000');
  await expect(said(recent.first())).toHaveText(['签名已经过期，不再发'], { timeout: 15_000 });
  await expect(step).toContainText(doubt);
  await expect(step).not.toContainText('还在等');
});

test('the site\'s disk is full: that is said, and the command is sent again by itself', async ({ page }) => {
  const { server } = await start(page);
  server.next = 'disk';
  await answer(page);
  const recent = page.locator('#recent [data-command]');
  await expect(said(recent)).toHaveText(['站点这一次没有收：站点的盘满了']);
  await expect(recent.getByRole('button')).toHaveText(['撤销']);
  await expect(said(recent)).toHaveText(['站点收到了，等 Mac 来取'], { timeout: 15_000 });
  expect(server.got).toHaveLength(1);
});

test('what somebody without a passkey sends takes nothing from the owner: no page, no button, no word that something is signed', async ({ page }) => {
  const { server, say } = await start(page);
  const card = page.locator('[data-question="OD-K990"]'), step = page.locator(`[data-advance="${TASK}"]`), recent = page.locator('#recent [data-command]');
  // What the server takes and is no command: each is a row without content, and can be opened for a withdrawal like any other.
  const good = { format: 'atlas-command/1', at: '2027-01-15T08:30:12Z', nonce: 'A'.repeat(22), object: '1'.repeat(64) };
  const wrong = [
    { kind: 'answer', target: null, body: {} }, { kind: 'answer', target: { decision: 'OD-K990' }, body: null }, { kind: 'answer', target: [], body: 5 }, { kind: 'answer', target: { decision: 7 }, body: { chosen: 'x' } },
    { kind: 'advance', target: { task: TASK }, body: {} }, { kind: 'advance', target: { task: TASK }, body: { action: 'toString', basis: BASIS } }, { kind: 'advance', target: { stage: null }, body: { action: 'gate', basis: BASIS } },
    { kind: 'withdraw', target: null, body: {} }, { kind: 'constructor', target: {}, body: {} }, { kind: null }, {},
    { kind: 'answer', target: { decision: 'OD-K990\u202e' }, body: { chosen: ['甲'] } },
  ].map(c => JSON.stringify({ ...good, ...c }));
  server.rows = wrong.map((text, i) => rowWith(text, i % 3 ? {} : { status: 'refused', reason: 'malformed' }));
  await say({ commands: server.topic() });
  await expect(recent).toHaveCount(wrong.length);
  await expect(recent.getByRole('heading')).toHaveText(wrong.map(() => '命令'));
  await expect(recent.first()).toContainText('没有接受：格式不对');
  await expect(recent.first()).toContainText(server.rows[0].number);
  await recent.nth(1).getByRole('button', { name: '撤销' }).click();
  await expect(confirmation(page)).toContainText(server.rows[1].number);
  await page.keyboard.press('Escape');
  await expect(card.getByRole('button', { name: '回答' })).toBeVisible();
  await expect(card).not.toContainText('另有一条');

  // Good commands without a signature that anybody has checked: they are told of, and that is all.
  const theirs = [made({ kind: 'answer', target: { decision: 'OD-K990' }, body: { chosen: ['甲'] } }), made({ kind: 'advance', target: { task: TASK }, body: { action: 'open-batch', batch: 2, ...CREW, basis: BASIS } })].map(t => rowWith(t));
  server.rows = [...theirs];
  await say({ commands: server.topic() });
  await expect(card).toContainText('另有一条回答在等 Mac，还没有验过签名');
  await expect(step).toContainText('另有一条在等 Mac，还没有验过签名');
  for (const one of [card, step]) await expect(one).not.toContainText('已经签');
  await answer(page);
  await expect(card).toContainText('已经签了回答');
  await expect(card).not.toContainText('另有一条');
  const mine = server.rows[0], one = row(page, mine.number), back = one.getByRole('button', { name: '撤销' });
  server.is = { open: false, why: 'silent', withdraw: true };
  server.rows = [rowWith(made({ kind: 'withdraw', target: { command: mine.number }, object: mine.digest, body: {} })), mine];
  await say({ commands: server.topic({ last: '2027-01-15T08:30:12Z' }) });
  await expect(said(one)).toHaveText(['站点收到了，等 Mac 来取', '另有一条撤销在等 Mac，还没有验过签名']);
  await back.click();
  await press(page);
  await expect.poll(() => server.got.length).toBe(2);
  await expect(said(one)).toHaveText(['站点收到了，等 Mac 来取', '撤销还没有结果']);
  await expect(back).toHaveCount(0);

  // What the Mac has checked counts, from whatever browser it came.
  server.is = { open: true };
  server.rows = theirs.map(r => ({ ...r, status: 'waiting' }));
  await page.evaluate(() => Object.keys(localStorage).filter(name => name.startsWith('atlas:command/')).forEach(name => localStorage.removeItem(name)));
  await say({ commands: server.topic() });
  await page.reload();
  await expect(card).toContainText('已经签了回答');
  await expect(step).toContainText('已经签过一条');
});

test('until the list is read the page says so, and nothing is signed without knowing the passkeys', async ({ page }) => {
  const { server } = await start(page);
  await expect(page.locator('[data-question]')).toHaveCount(1);
  let how: 'hold' | 'fail' | 'ok' = 'hold';
  const waits: (() => void)[] = [];
  await page.route('**/api/commands', async route => {
    if (route.request().method() !== 'GET' || how === 'ok') return route.fallback();
    if (how === 'fail') return route.abort();
    await new Promise<void>(resolve => waits.push(resolve));
    return route.fallback();
  });
  await page.evaluate(() => localStorage.removeItem('atlas:command-keys'));
  await page.reload();
  const recent = page.locator('#recent'), step = page.locator(`[data-advance="${TASK}"]`).getByRole('button', { name: '开第 2 批' });
  await expect(recent).toContainText('正在读……');
  await step.click();
  const go = confirmation(page).getByRole('button', { name: '签名并发送' });
  await expect(confirmation(page)).toContainText('还没有读到登记过的通行密钥，现在不能签');
  await expect(go).toBeDisabled();
  how = 'ok';
  waits.splice(0).forEach(go => go());
  await expect(go).toBeEnabled();
  await page.keyboard.press('Escape');
  await expect(recent).toContainText('还没有命令。');

  // The passkeys are known from before, and the list cannot be read: what the site has taken is still there to be seen.
  how = 'fail';
  await page.reload();
  await expect(recent).toContainText('没有读到站点上的命令');
  await expect(recent).not.toContainText('还没有命令');
  await step.click();
  await press(page);
  await expect.poll(() => server.got.length).toBe(1);
  await expect(recent.locator('[data-command]')).toContainText('站点收到了，等 Mac 来取');
  await expect(recent).toContainText('下面只有这个浏览器签过的。');
});

test('a confirmation that is closed takes the passkey\'s prompt with it: a finger that comes later signs nothing', async ({ page }) => {
  await page.addInitScript(`{
    const c = navigator.credentials, get = c.get.bind(c);
    c.get = async o => {
      await new Promise(resolve => (window.finger = resolve));
      return get(o);
    };
  }`);
  const { server } = await start(page);
  await page.locator('[data-question]').getByRole('button', { name: '回答' }).click();
  await page.getByRole('checkbox').first().check();
  const next = page.getByRole('button', { name: '看一遍再签' });
  await next.click();
  await press(page);
  await expect(confirmation(page)).toContainText('等你确认');
  await page.keyboard.press('Escape');
  await expect(confirmation(page)).toHaveCount(0);
  await page.evaluate('finger()');
  // The next one is signed, and is the only one.
  await next.click();
  await press(page);
  await expect(confirmation(page)).toContainText('等你确认');
  await page.evaluate('finger()');
  await expect(confirmation(page)).toHaveCount(0);
  await expect(page.locator('#recent [data-command]')).toHaveCount(1);
  expect(server.got).toHaveLength(1);
});

test('no room in the browser for a withdrawal: the page says so, and a page that is opened later does not send the answer', async ({ page }) => {
  const { server } = await start(page);
  server.swallows = 'answer';
  await answer(page);
  const recent = page.locator('#recent [data-command]');
  await expect(said(recent)).toHaveText(['不知道送到没有']);
  // From here on the browser has no room for another one, whatever goes.
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string) {
      if (key.startsWith('atlas:command/')) throw new DOMException('full', 'QuotaExceededError');
      set.call(this, key, value);
    };
  });
  server.swallows = 'withdraw';
  await recent.getByRole('button', { name: '撤销' }).click();
  await press(page);
  await expect(recent).toContainText('撤销没有存下，先不要关这一页。');
  await expect(recent).toHaveCount(1);
  await expect(page.locator('#recent')).toContainText('这个浏览器存不下签过的命令');
  server.swallows = undefined;
  await page.reload();
  await expect(page.getByText('还没有命令。')).toBeVisible();
  expect(server.got).toEqual([]);
});

test('a passkey is made and tried, with a line to copy and a fingerprint to type, and nothing of it goes to the site', async ({ page }, info) => {
  const key = await passkey(page, false), server = new Commands(key);
  await server.serve(page);
  await openWith(page, '/commands', { events: all.slice(0, HEAD), topics: { commands: { ...OPEN, open: false, why: 'no-key' } }, core: served });
  const enrol = page.getByTestId('enrol'), given = enrol.getByLabel('Mac 上的登记命令给的随机串'), random = `${'r'.repeat(42)}A`;
  await given.fill('too short');
  await expect(enrol).toContainText('随机串是 43 个字符');
  await given.fill(` ${random} `);
  await enrol.getByRole('button', { name: '创建' }).click();
  await enrol.getByRole('button', { name: '试签一次' }).click();
  const text = await enrol.getByTestId('enrol-text').inputValue();
  expect(text).not.toContain('\n');
  // The form that atlas/verifier/enrol.ts reads.
  const made = JSON.parse(text) as { clientDataJSON: string; tried: Record<string, string> };
  expect(Object.keys(made)).toEqual(['format', 'id', 'clientDataJSON', 'attestationObject', 'tried']);
  expect(Object.keys(made.tried)).toEqual(['id', 'clientDataJSON', 'authenticatorData', 'signature']);
  const client = (s: string) => JSON.parse(b64(s).toString()) as Record<string, unknown>;
  expect(client(made.clientDataJSON)).toMatchObject({ type: 'webauthn.create', challenge: sha(`atlas-enrol/create/1\n${random}`).toString('base64url') });
  expect(client(made.tried.clientDataJSON)).toMatchObject({ type: 'webauthn.get', challenge: sha(`atlas-enrol/try/1\n${random}`).toString('base64url') });
  // The fingerprint in fours, which cannot be selected; only the line has a button to copy it, and does not hold it.
  const shown = enrol.getByTestId('enrol-fingerprint'), fingerprint = sha(await key.made()).toString('hex').slice(0, 16);
  await expect(shown.locator('span')).toHaveText(fingerprint.match(/.{4}/g)!);
  await expect(shown).toHaveCSS('user-select', 'none');
  await expect(enrol).toContainText('照这里手打，不要复制；终端里出现的指纹不要照着打。');
  await expect(enrol).toContainText('不要在 tmux 或 screen 里');
  await expect(enrol.getByRole('button', { name: '复制' })).toHaveCount(1);
  expect(text).not.toContain(fingerprint);
  expect(server.got).toEqual([]);
  await page.screenshot({ path: `${info.project.outputDir}/screens/commands-enrol-${info.project.name}-light.png`, fullPage: true });
});

for (const theme of ['light', 'dark'] as const) {
  test(`the page (${theme})`, async ({ page }, info) => {
    const shot = (what: string, fullPage: boolean) => page.screenshot({ path: `${info.project.outputDir}/screens/commands-${what}-${info.project.name}-${theme}.png`, fullPage });
    await page.emulateMedia({ colorScheme: theme });
    const { server, say } = await start(page);
    const at = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString().replace(/\.\d+/, '');
    const sample = (minutes: number, target: Command['target'], more: Partial<Row> = {}, body?: object): Row =>
      rowWith(made({ kind: body ? 'advance' : 'answer', at: at(minutes), target, body: body ? { ...body, basis: BASIS } : { chosen: ['甲'] } }), more, at(minutes));
    server.rows = [
      sample(1, { decision: 'OD-K989' }), sample(4, { task: 'kalyx/0.2/F03/T02' }, { status: 'accepted' }, { action: 'start', ...CREW }),
      sample(9, { task: TASK }, { status: 'refused', reason: 'expired' }, { action: 'open-batch', batch: 2, ...CREW }),
      sample(30, { decision: 'OD-K988' }, { status: 'refused', reason: 'early', received: at(95) }), sample(50, { decision: 'OD-K987' }, { status: 'accepted', answer: 'kalyx-20270115T083012Z' }),
    ];
    await say({ commands: server.topic() });
    await expect(page.locator('#recent [data-command]')).toHaveCount(5);
    await page.locator('[data-question]').getByRole('button', { name: '回答' }).click();
    await page.getByLabel('自填').fill('甲 | 乙');
    await shot('open', true);
    expect(await page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')).toBe(true);
    await page.getByRole('button', { name: '开第 2 批' }).click();
    await expect(confirmation(page).getByRole('button', { name: '签名并发送' })).toBeEnabled();
    await shot('confirm', false);
    await page.keyboard.press('Escape');
    await say({ commands: { ...server.topic(), open: false, why: 'silent', last: at(3), withdraw: true } });
    await expect(page.getByTestId('commands-shut')).toBeVisible();
    await expect(confirmation(page)).toHaveCount(0);
    await shot('away', false);
  });
}
