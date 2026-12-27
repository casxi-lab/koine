// 命令 (/commands), at both sizes: the owner signs with a passkey, the browser's own on a virtual authenticator (Chrome's
// WebAuthn domain), and what is sent is what the page showed. The case answers GET /api/live (./channel.ts) and is the
// server of /api/commands, which checks each signature; what the verifier makes of a command is atlas/verifier/tests, and
// the page against the server and the verifier themselves verifier/bench.ts. The words and the sending again are
// tested in tests/site/commands.test.ts. "Case n" is a row of progress/data/koine-0.4/a02-t00-cases.tsv.
// Screenshots: <output folder>/screens/commands-<what>-<size>-<theme>.png.

import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, verify } from 'node:crypto';
import type { Locator, Page } from '@playwright/test';
import { readCommand, type Command } from '../shared/command/command.ts';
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
const OPEN: CommandsTopic = { open: true, waiting: 0, recent: [] };

/** A passkey in the browser, or, without `registered`, only what the page can make one with. */
async function passkey(page: Page, registered = true) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('WebAuthn.enable');
  const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
    options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true },
  });
  const pair = generateKeyPairSync('ec', { namedCurve: 'P-256' }), id = Buffer.alloc(16, 5);
  if (registered) {
    await cdp.send('WebAuthn.addCredential', { authenticatorId, credential: {
      credentialId: id.toString('base64'), isResidentCredential: true, rpId: 'localhost', userHandle: Buffer.alloc(16, 1).toString('base64'), signCount: 0,
      privateKey: pair.privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64'),
    } });
  }
  return {
    id: id.toString('base64url'), key: pair.publicKey,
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
  next?: 'login' | 'lost';
  /** What it says of itself; closed, it takes a withdrawal or nothing. */
  is: { open: boolean; why?: string; withdraw?: true } = { open: true };
  /** No answer comes to a command of this kind, and it does not arrive. */
  swallows?: Command['kind'];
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
        return route.fulfill({ json: { ...this.is, keys: this.is.why === 'unknown' ? [] : [this.key.id], questions: this.questions, commands: this.rows } });
      }
      const how = this.next;
      this.next = undefined;
      if (how === 'login') return route.fulfill({ status: 401, json: { error: 'login required' } });
      const { command: text, assertion, brief, ...more } = request.postDataJSON() as { command: string; assertion: Record<string, string>; brief?: string };
      const command = readCommand(text), digest = sha(text).toString('hex');
      // What the verifier asks of it, in short: this very text is what the passkey signed, here, with the owner verified.
      expect(more).toEqual({});
      expect(Object.keys(assertion).sort()).toEqual(['authenticatorData', 'clientDataJSON', 'id', 'signature']);
      const client = b64(assertion.clientDataJSON), data = b64(assertion.authenticatorData);
      expect(JSON.parse(client.toString())).toMatchObject({ type: 'webauthn.get', challenge: sha(text).toString('base64url'), origin: new URL(page.url()).origin });
      expect(data[32] & 5).toBe(5);
      expect(verify('sha256', Buffer.concat([data, sha(client)]), this.key.key, b64(assertion.signature))).toBe(true);
      if (command.kind === this.swallows) return route.abort();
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
const row = (page: Page, number: string) => page.locator(`[data-command="${number}"]`);
const press = (page: Page) => confirmation(page).getByRole('button', { name: '签名并发送' }).click();

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('a batch is opened: what is signed is what was shown, though the ledger went on; and it is taken back (case 30)', async ({ page }) => {
  const { server, say } = await start(page);
  const step = page.locator(`[data-advance="${TASK}"]`);
  await expect(step.locator('[data-cell="crew"]')).toContainText('人数：照上一批');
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
  await expect(one).toContainText('撤销还没有送到');
  await expect(one.getByRole('button', { name: '撤销' })).toHaveCount(0);
  await expect(one).not.toContainText('已撤');
  server.rows[0].status = 'accepted';
  server.rows[1].status = 'withdrawn';
  await say({ commands: server.topic() });
  await expect(one).toContainText('已撤');
  await expect(row(page, server.rows[0].number)).toContainText('撤销已记下');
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
  await expect(recent).toContainText('没有送到：登录过期了');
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
  expect(await page.evaluate("localStorage.getItem('atlas:commands')")).toBe('[]');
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
  await expect(said(one)).toHaveText(['站点收到了，等 Mac 来取', '撤销还没有送到']);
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
  await expect(said(kept)).toHaveText(['现在发不出去，会接着重发']);
  await expect(said(two)).toHaveText(['站点收到了，等 Mac 来取', '撤销还没有送到']);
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

test('what is not delivered can be stopped: forgotten where that is certain, taken back where it is not', async ({ page }) => {
  const { server } = await start(page);
  const recent = page.locator('#recent [data-command]');
  server.next = 'login';
  await answer(page);
  await expect(said(recent)).toHaveText(['没有送到：登录过期了']);
  await expect(recent.getByRole('button', { name: '撤销' })).toHaveCount(0);
  await recent.getByRole('button', { name: '不发了' }).click();
  await expect(recent).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('还没有命令。')).toBeVisible();
  expect(await page.evaluate("localStorage.getItem('atlas:commands')")).toBe('[]');

  server.swallows = 'answer';
  await answer(page);
  await expect(said(recent)).toHaveText(['不知道送到没有']);
  await expect(recent.getByRole('button', { name: '不发了' })).toHaveCount(0);
  const number = await recent.getAttribute('data-command');
  await recent.getByRole('button', { name: '撤销' }).click();
  await press(page);
  await expect(row(page, number!)).toContainText('不再重发：你签了撤销');
  server.swallows = undefined;
  await page.reload();
  await expect(recent).toHaveCount(2);
  await expect(row(page, number!)).toHaveAttribute('data-status', 'stopped');
  expect(server.got.map(g => g.command.kind)).toEqual(['withdraw']);
  // The question is there to be answered anew.
  await expect(page.locator('[data-question]').getByRole('button', { name: '回答' })).toBeVisible();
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
    const sample = (minutes: number, kind: string, target: object, more: Partial<Row> = {}, body: object = {}): Row => {
      const command = JSON.stringify({ format: 'atlas-command/1', kind, at: at(minutes), target, body }), digest = sha(command).toString('hex');
      return { number: `cmd-${at(minutes).replace(/[-:]/g, '')}-${digest.slice(0, 8)}`, digest, received: at(minutes), command, ...more };
    };
    server.rows = [
      sample(1, 'answer', { decision: 'OD-K989' }), sample(4, 'advance', { task: 'kalyx/0.2/F03/T02' }, { status: 'accepted' }, { action: 'start' }),
      sample(9, 'advance', { task: TASK }, { status: 'refused', reason: 'expired' }, { action: 'open-batch', batch: 2 }),
      sample(30, 'answer', { decision: 'OD-K988' }, { status: 'refused', reason: 'early', received: at(95) }), sample(50, 'answer', { decision: 'OD-K987' }, { status: 'accepted', answer: 'kalyx-20270115T083012Z' }),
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
