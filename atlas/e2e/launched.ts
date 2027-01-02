// The site where a launcher carries out what the owner signs, for the cases in a browser (launcher.spec.ts, antigravity.spec.ts): the tasks, their ledger, the sessions
// and the launcher's report as the server would give them, with a passkey on a virtual authenticator (./signing.ts). All of it is invented.

import type { Locator, Page, TestInfo } from '@playwright/test';
import type { SessionReport } from '../launcher/protocol.ts';
import { commandText, type Command } from '../shared/command/command.ts';
import type { Question } from '../shared/command/digest.ts';
import { ownerEvent } from '../shared/ledger/owner.ts';
import type { Core, Entity, HistoryRecord } from '../shared/model.ts';
import type { Row } from '../src/board/command.ts';
import type { AccountReading, SessionReading } from '../src/board/sessions.ts';
import { chain, type EventDraft } from '../tests/lib/ledger-branch.ts';
import { after, BUILD, mark, openWith } from './channel.ts';
import { expect, quiet } from './quiet.ts';
import { Commands, passkey, sha } from './signing.ts';

export const START = 'krepi/0.1/F01/T00', OTHER = 'krepi/0.1/F00/T03', BATCH = 'kalyx/0.2/F03/T01', HELD = 'krepi/0.1/F00/T04', SESSION = 'a1b2c3d4';
const pathOf = (task: string, name: string) => `progress/history/${task.split('/')[0]}/2026-11-12-${task.split('/').slice(2).join('-').toLowerCase()}-${name}.md`;
const GIVES: Record<string, string> = { [START]: '`kernel/src/sched/`：协作式调度器的原型', [OTHER]: '`tools/cache/`：远程构建缓存', [HELD]: '`kernel/src/`：串口日志', [BATCH]: '`src/number/rational.rs`：混合运算' };
const isRecord = (e: Entity): e is HistoryRecord => e.kind === 'record' && 'recordKind' in e;
/** `HELD`, which the fixture has not, is in progress and waits for the answer to the question. */
const served = (core: Core): Core => ({
  ...core, ledger: { ...core.ledger!, switched: [...core.ledger!.switched, { project: 'krepi', stage: '0.1', dir: 'snapshot/krepi-0.1' }] },
  entities: core.entities.flatMap(e => (e.id === OTHER ? [e, { ...e, id: HELD, title: '串口日志', queue: 7, deps: [], records: [], src: undefined } as unknown as Entity] : [e])).map(e => (e.kind === 'task' && GIVES[e.id] ? { ...e, deliverable: GIVES[e.id] } : isRecord(e) && e.task === BATCH ? { ...e, batchPlan: { 1: [], 2: ['D1', 'D2'] }, reviewLimits: { 2: 2 }, budgetUsed: 1 } : e)),
});

export const ev = (type: string, subject: string, payload: Record<string, unknown>, project = subject.split('/')[0]): EventDraft => ({ type, project, subject, payload });
export const confirm = (task: string, kind: string, name: string, values: Record<string, unknown> = {}) => ev('claim.confirm', task, { claim: kind, record: pathOf(task, name), values, commit: 'c'.repeat(40) });
export const closed = (task: string, keys: string[]) => [confirm(task, 'start', 'start'), confirm(task, 'checked', 'close', { criteria_checked: keys }), confirm(task, 'close', 'close', { result: 'PASS' })];
export const QUESTION: Question = { decision: 'OD-K990', question: '串口日志满了，是丢旧的还是停下来等？', options: ['丢旧的（推荐）：不挡住内核', '停下来等：一行都不丢'], earlier: [] };
export const DRAFTS: EventDraft[] = [
  ...closed('krepi/0.1/F00/T00', ['D1', 'D2', 'D3']), ...closed('krepi/0.1/F00/T01', ['D1', 'D2']), ...closed('krepi/0.1/F00/T02', ['D1', 'D2', 'D3']), ...closed('kalyx/0.2/F03/T00', ['D1', 'D2']),
  confirm(BATCH, 'start', 'start'), ev('batch.open', BATCH, { batch: 1, criteria: [], agents: { writers: 1, reviewers: 2, verifiers: 1 } }),
  confirm(HELD, 'start', 'start'), ev('batch.open', HELD, { batch: 1, criteria: [], agents: { writers: 1, reviewers: 1, verifiers: 0 } }),
  ev('decision.open', QUESTION.decision, { question: QUESTION.question, options: QUESTION.options, tasks: [HELD], criteria: [], asked_by: 'krepi-1' }, 'krepi'),
].map((d, i) => ({ ...d, at: new Date(Date.now() - (60 - i) * 60_000).toISOString() }));
export const events = chain(DRAFTS);
/** The same of so many days ago. */
export const aged = (days: number) => chain(DRAFTS.map(d => ({ ...d, at: new Date(Date.parse(d.at as string) - days * 86_400_000).toISOString() })));

/** The third has no reading of its usage. */
export const account = (n: number, short: string): AccountReading => ({
  name: `账号 ${n}`, short, read: 'ok',
  ...(n < 3 ? { week: 31 * n, resets: new Date(Date.now() + n * 40 * 3_600_000).toISOString(), usageAt: new Date(Date.now() - 60_000).toISOString(), usageWhy: null } : { week: null, resets: null, usageAt: null, usageWhy: null }),
});
export const app = (id: string, name: string, more: Partial<SessionReading> = {}): SessionReading => ({
  id, account: '账号 1', name, kind: 'background', status: 'idle', state: null, waitingFor: null, since: new Date(Date.now() - 12 * 60_000).toISOString(), link: `session_01${id}`, ...more,
});
const LEAD = [app('00000001', 'Krepi 0.1'), app('00000002', 'Kalyx 0.2', { account: '账号 2' })];
export const sessions = (more: SessionReading[] = []) => ({ state: 'ok', accounts: [account(1, 'north'), account(2, 'south'), account(3, 'east-2')], sessions: [...LEAD, ...more], questions: [], heavy: null });
export const tuned = { model: 'large', effort: 'high', ultracode: false };
export const own = (more: Partial<SessionReport> = {}): SessionReport => ({ session: SESSION, task: BATCH, account: 2, status: 'idle', dialog: false, asked: tuned, actual: tuned, otherVersion: false, oldChannel: false, ...more });
export const launcher = (more: object = {}) => ({ answers: true, sessions: [own()], paused: [], ...more });

const utc = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString().replace(/\.\d+/, '');
/** Seats, a memory that runs short, a session of each kind, and two that were put away, of one of which the record is gone. */
export const FULL = {
  seats: { total: [5, 6], accounts: { 1: [3, 3], 2: [2, 3] } }, memory: { swap: 'very-tight', programs: [{ name: 'sample-server', mb: 9728 }, { name: 'sample-worker', mb: 6656 }] },
  sessions: [
    own(), own({ session: 'e5f6a7b8', task: 'krepi/0.1/F01/T01', account: 1, status: 'lost' }),
    own({ session: 'f6a7b8c9', task: 'krepi/0.1/F00/T02', account: 1, status: 'stopped', archived: utc(35) }), own({ session: '0a7b8c9d', task: 'krepi/0.1/F00/T01', account: 2, status: 'lost', archived: utc(60 * 24 * 34) }),
  ],
};

/** The page at `path` with a registered passkey and a launcher, and the channel's next answers. */
export async function start(page: Page, path: string, topics: Record<string, unknown> = {}, ledger = events) {
  const key = await passkey(page), server = new Commands(key, [QUESTION]);
  await server.serve(page);
  const channel = await openWith(page, path, { events: ledger, core: served, topics: { commands: server.topic(), launcher: launcher(), sessions: sessions([app(SESSION, 'Kalyx 0.2 F03/T01', { account: '账号 2' })]), ...topics } });
  await quiet(page);
  let n = 1;
  const say = async (changed: Record<string, unknown>) => {
    const route = await channel.asked(after(ledger.length, n));
    await route.fulfill({ json: { build: BUILD, mark: mark(++n), events: [], topics: changed } });
  };
  /** The Mac says how far the last command is; the topic, as the server's, counts the change also where the status stays. */
  const stands = async (more: Partial<Row>) => {
    Object.assign(server.rows[0], more);
    await say({ commands: { ...server.topic(), recent: [[server.rows[0].number, server.rows[0].status ?? null, n]] } });
  };
  /** The page is loaded again, and the ledger has the command that was signed last. */
  const again = async () => {
    const event = ownerEvent(server.got.at(-1)!.command, { digest: server.rows[0].digest, key: 'k1' });
    channel.held = { ...channel.held!, events: chain([...DRAFTS, { ...event, source: 'signed', at: new Date().toISOString() }]) };
    await page.reload();
    await quiet(page);
  };
  return { server, say, stands, channel, again };
}
/** One that was signed elsewhere, as the site has it. */
export function row(command: Partial<Command>, more: Partial<Row> = {}): Row {
  const text = commandText({ format: 'atlas-command/1', at: '2027-01-15T08:30:12Z', nonce: 'A'.repeat(22), ...(command.kind === 'message' ? {} : { object: '1'.repeat(64) }), body: { workspace: 'shared' }, ...command } as Command), digest = sha(text).toString('hex');
  return { number: `cmd-20270115T083012Z-${digest.slice(0, 8)}`, digest, command: text, received: '2027-01-15T08:30:14Z', status: 'accepted', ...more };
}
/** The ledger once he has signed the next batch of `BATCH`, and the number of that. */
export function withSigned(): [ledger: ReturnType<typeof chain>, number: string] {
  const { command, digest, number } = row({ kind: 'advance', target: { task: BATCH }, body: { action: 'open-batch', batch: 2, basis: { seq: 7, commit: 'c'.repeat(40) }, agents: { writers: 1, reviewers: 0, verifiers: 0 }, tiers: { writers: '强' } } });
  return [chain([...DRAFTS, { ...ownerEvent(JSON.parse(command!), { digest, key: 'k1' }), source: 'signed', at: new Date().toISOString() }]), number];
}
export const card = (page: Page) => page.getByTestId('sign-card'), confirmation = (page: Page) => page.getByTestId('confirm'), signed = (page: Page) => page.getByTestId('signed');
export const press = (page: Page) => confirmation(page).getByRole('button', { name: '签名并发送' }).click();
/** What is signed is what was shown: the full text, to the letter. */
export async function shownIsSigned(page: Page, server: Commands) {
  const shown = await confirmation(page).locator('[data-cell="brief"]').innerText();
  await press(page);
  await expect.poll(() => server.got.length).toBe(1);
  const { command, brief } = server.got[0];
  expect(brief).toBe(shown);
  expect(command.object).toBe(sha(brief!).toString('hex'));
  return { command, brief: brief! };
}

/** To the middle: at the edge it would be under the bar of a phone. */
export const center = (what: Locator) => what.evaluate((e: { scrollIntoView(o: object): void }) => e.scrollIntoView({ block: 'center' }));
export const shots = (page: Page, info: TestInfo, theme: string, of = 'launcher') => async (what: string, fullPage = false) => {
  if (fullPage) await page.evaluate('scrollTo(0, 0)');
  await page.waitForTimeout(400); // a sheet slides in
  await page.screenshot({ path: `${info.project.outputDir}/screens/${of}-${what}-${info.project.name}-${theme}.png`, fullPage });
  expect((await page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')) as number, 'the page scrolls sideways').toBeLessThanOrEqual(1);
};
