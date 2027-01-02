// That there is a question for the owner, told to his phones (koine/0.4/A02/T03, design rows 50 to 57, 60 and 61): a loop of its own beside the one that fetches his commands
// (loop.ts), which neither waits for it nor hears of what goes wrong in it. It asks the site, in one long poll after another, for the questions without an answer and the phones
// that are to be told, and says with each how the phones stand (deploy/atlas_server/push.py). Without `push.json` beside the config there is nothing of it.
//
// What may be told is the project, the task and how many; the site gives no more than that, and here only what looks like it is taken. A question that the session of a task has
// asked is told 10 seconds after the last one of that task, so that those that are asked together are one notification; one of another session's after 10 minutes, for that asks
// in the conversation too, where the owner may be. Each time the site is asked once more when it is due, for it may have an answer by then.
//
// `pushes.json`, beside the verifier's other files, is the account: for each phone how far it is with each question, by the number of the event that registered it first. That it is
// being sent is on the disk before there is a connection, and one of which no more than that is known is not sent again: the question stands on the page all the same. One that
// the push service wants later, or that there was no connection for, is another thing (`later`), and a verifier that was started again goes on with it. After a day a question is forgotten, and told no more.

import { existsSync, readFileSync } from 'node:fs';
import type { RequestOptions } from 'node:https';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { checkInstalledFile, readSecret } from '../ledger/agent/secrets.ts';
import { checkServerUrl } from '../ledger/agent/server.ts';
import { writeWhole } from '../ledger/agent/store.ts';
import { PROJECT } from '../shared/config.ts';
import { isObj, validDateTime } from '../shared/ledger/validate.ts';
import type { Config } from './config.ts';
import { LONGEST_MS, post, reasonOf, SLOW_MS, Status, WAIT } from './loop.ts';
import { type Endpoint, LIMIT_MS, newKeys, type PushKeys, type Said, seal, send, serviceOf, signer, Unsent } from './push.ts';

const KEYS = 'push-key.json', ACCOUNT = 'pushes.json';
/** How long a site that knows no pushes is left alone; how long a question is told at all. */
const ABSENT_MS = 5 * 60_000, DAY_MS = 24 * 3600_000;
/** How often one is sent, and how long after the first time the second is, where the service does not say; each after that in twice the time. */
const MOST = 5, AGAIN_MS = 30_000;

/** In `push.json`: the seconds that a question is left without an answer, of a task's session and of another. */
interface Waits { task: number; others: number }

interface Question { seq: number; at: number; project: string; task?: string; own: boolean }
/** A phone as the site has it, the `n`th there: it is told of what was registered after the event `after`. `test`: the owner wants to see one. */
interface Phone extends Endpoint { n: number; id: string; origin: string; after: number; test?: { id: string; at: string } }
interface Listed { mark: string; questions: Question[]; phones: Phone[] }

interface Item { at: number; is: 'sending' | 'sent' | 'later' | 'failed'; times: number; next?: number }
/** What the site is told of a phone: when something was sent to it last, or was not and why; and that it gets no more until notifications are turned on there once more. */
interface Stand { sent?: string; failed?: { at: string; why: string }; state?: 'reopen' | 'refused' }
interface Kept extends Stand { items: Record<string, Item> }
type Account = Record<string, Kept>;
interface Message { phone: Phone; items: string[]; text: string }

export interface PushesOptions {
  config: Pick<Config, 'state' | 'origins'>;
  /** The config's file, beside which `push.json` is. */
  file: string;
  server: string;
  token: string;
  log: (line: string) => void;
  /** For tests: the time, the wait between two requests, what ends a push after so many milliseconds, where the services are, and the writing of the account. */
  now?: () => number;
  pause?: (ms: number) => Promise<unknown>;
  limit?: (ms: number) => AbortSignal;
  reach?: RequestOptions;
  write?: typeof writeWhole;
}

function waitsIn(file: string): Waits {
  checkInstalledFile(file, undefined, undefined, 'the verifier\'s');
  const given: unknown = JSON.parse(readFileSync(file, 'utf8')), waits = { task: 10, others: 600, ...(given as object) };
  if (!isObj(given) || Object.keys(waits).length !== 2 || !Object.values(waits).every(s => Number.isSafeInteger(s) && s >= 0)) throw new Error('push.json is not {"task": <seconds>, "others": <seconds>}');
  return waits;
}

const keysOf = (dir: string) => JSON.parse(readSecret(path.join(dir, KEYS))) as PushKeys;
/** Make the key pair, unless there is one; `again`: in its place, and every phone has to turn notifications on once more. The public key. */
export function makeKeys(dir: string, again: boolean): { publicKey: string; isNew: boolean } {
  const isNew = again || !existsSync(path.join(dir, KEYS));
  if (isNew) writeWhole(path.join(dir, KEYS), `${JSON.stringify(newKeys())}\n`);
  return { publicKey: keysOf(dir).publicKey, isNew };
}

/** Tell the phones until `signal`, if there is a `push.json`. Whatever keeps it from that is in the log, and nowhere else. */
export async function sendPushes(o: PushesOptions, signal: AbortSignal): Promise<void> {
  const { config: { state: dir, origins }, log, now = Date.now, pause = ms => sleep(ms, undefined, { signal }) } = o, file = path.join(path.dirname(o.file), 'push.json');
  if (!existsSync(file)) return;
  let waits: Waits, account: Account, keys: PushKeys, sign: ReturnType<typeof signer>;
  try {
    waits = waitsIn(file);
    keys = keysOf(dir);
    sign = signer(origins.at(-1)!, keys, now);
    account = accountIn(dir);
  } catch (e) {
    return log(`push: no phone is told: ${(e as NodeJS.ErrnoException).code === 'ENOENT' ? 'there is no key yet (push-key)' : (e as Error).message}`);
  }
  const url = new URL('/api/push/next', checkServerUrl(o.server));
  let listed: Listed = { mark: '', questions: [], phones: [] }, written = JSON.stringify(account);
  function save(next: Account): void {
    const text = JSON.stringify(next);
    if (text !== written) (o.write ?? writeWhole)(path.join(dir, ACCOUNT), `${text}\n`);
    written = text;
    account = next;
  }

  /** What a phone is still to be told, by what it says and when that is due. */
  function pending(phone: Phone): { key: string; at: number; about: string; due: number }[] {
    const { items, state } = account[phone.id] ?? { items: {} };
    if (state) return [];
    const isOpen = (key: string) => (items[key]?.is ?? 'later') === 'later', next = (key: string) => items[key]?.next ?? 0;
    const open = listed.questions.filter(q => q.seq > phone.after && now() - q.at < DAY_MS && isOpen(String(q.seq))).sort((a, b) => a.at - b.at);
    const due = (q: Question): number => {
      // Of those that were asked together the last one counts.
      const last = open.reduce((at, x) => (x.project === q.project && x.task === q.task && x.own === q.own && x.at > at && x.at - at <= waits.task * 1000 ? x.at : at), q.at);
      return Math.max(last + (q.own ? waits.task : waits.others) * 1000, next(String(q.seq)));
    };
    const { test } = phone;
    return [
      ...open.map(q => ({ key: String(q.seq), at: q.at, about: q.task ?? q.project, due: due(q) })),
      ...(test && isOpen(test.id) && now() - Date.parse(test.at) < DAY_MS ? [{ key: test.id, at: Date.parse(test.at), about: '', due: next(test.id) }] : []),
    ];
  }
  /** One for each task of which something is due; what of it there is the phone gets in one. */
  function messagesFor(phone: Phone): (Message & { at: number[] })[] {
    const due = pending(phone).filter(x => x.due <= now());
    return [...new Set(due.map(x => x.about))].map(about => {
      const of = due.filter(x => x.about === about);
      const project = about.split('/')[0], many = of.length === 1 ? '一' : ` ${of.length} `;
      const title = about === '' ? 'atlas' : PROJECT[project]?.label ?? project, body = about === '' ? '测试通知' : `${about === project ? '' : `${about} `}有${many}道题`;
      return { phone, items: of.map(x => x.key), at: of.map(x => x.at), text: JSON.stringify({ web_push: 8030, notification: { title, body, navigate: `${phone.origin}/decisions`, tag: of.at(-1)!.key } }) };
    });
  }

  /** Send one that is written down as being sent, and note what came of it. */
  async function deliver({ phone, items, text }: Message): Promise<void> {
    let to: URL | undefined, said: Said | undefined, why = 'unfit', more = '', isUnsent = false;
    try {
      if (!origins.includes(phone.origin)) throw new Error('not one of the site');
      const body = seal(Buffer.from(text), phone);
      to = serviceOf(phone.endpoint);
      why = 'no-answer';
      said = await send(to, body, sign(to), AbortSignal.any([signal, (o.limit ?? AbortSignal.timeout)(LIMIT_MS)]), o.reach);
      why = String(said.status);
    } catch (e) {
      if (signal.aborted) return; // it stands written down as being sent
      isUnsent = e instanceof Unsent;
      const { code, message } = (isUnsent ? (e as Error).cause : e) as NodeJS.ErrnoException;
      more = ` ${code ?? message}`;
    }
    const { status = 0, after } = said ?? {}, isSent = status >= 200 && status < 300, isBusy = isUnsent || status === 429 || status >= 500, kept = account[phone.id], at = now();
    for (const item of items.map(key => kept.items[key])) {
      item.is = isSent ? 'sent' : isBusy && item.times < MOST ? 'later' : 'failed';
      if (item.is === 'later') item.next = at + (waitOf(after, at) ?? AGAIN_MS * 2 ** (item.times - 1));
    }
    if (isSent) {
      kept.sent = utc(at);
      delete kept.failed;
    } else if (status === 404 || status === 410) kept.state = 'reopen';
    else if (status === 403) kept.state = 'refused';
    else if (items.every(key => kept.items[key].is === 'failed')) kept.failed = { at: utc(at), why };
    log(`push: phone ${phone.n}${to ? ` (${to.hostname})` : ''}: ${why}${more}`);
    save(account);
  }

  /** Tell each phone what is due, and forget what is a day old. */
  async function round(): Promise<void> {
    const next = structuredClone(account), messages = listed.phones.flatMap(messagesFor);
    const isAnswered = (key: string) => !key.startsWith('test-') && !listed.questions.some(q => String(q.seq) === key);
    for (const [id, kept] of Object.entries(next)) {
      for (const [key, { at, is }] of Object.entries(kept.items)) {
        if (now() - at < DAY_MS) continue;
        if (is === 'later' && !isAnswered(key)) kept.failed = { at: utc(now()), why: 'a-day' };
        delete kept.items[key];
      }
      if (Object.keys(kept.items).length === 0 && !listed.phones.some(p => p.id === id)) delete next[id];
    }
    for (const { phone, items, at } of messages) {
      const kept = (next[phone.id] ??= { items: {} });
      items.forEach((key, i) => (kept.items[key] = { at: at[i], is: 'sending', times: (kept.items[key]?.times ?? 0) + 1 }));
    }
    save(next);
    const failed = (await Promise.allSettled(messages.map(deliver))).find(r => r.status === 'rejected');
    if (failed) throw failed.reason;
  }

  /** The tests that nothing more comes of. */
  const tested = () => listed.phones.flatMap(p => (p.test && !pending(p).some(x => x.key === p.test!.id) ? [p.test.id] : []));
  let failures = 0, said = '', left: string[] = [];
  while (!signal.aborted) {
    const began = performance.now();
    let ms: number, isListed = false;
    try {
      const wait = Math.ceil((Math.min(...listed.phones.flatMap(pending).map(x => x.due)) - now()) / 1000);
      const report = {
        key: keys.publicKey, mark: listed.mark, wait: Math.max(0, Math.min(WAIT, wait)), tested: tested(),
        phones: listed.phones.flatMap(({ id }) => (account[id] ? [{ id, sent: account[id].sent, failed: account[id].failed, state: account[id].state }] : [])),
      };
      const { left: out, ...value } = listOf(await post(url, o.token, report, AbortSignal.any([signal, AbortSignal.timeout(WAIT * 1000 + SLOW_MS)])));
      for (const what of new Set(out)) if (!left.includes(what)) log(`push: left out of what the site gives: ${what}`);
      [listed, left, isListed] = [value, out, true];
      await round();
      failures = 0;
      said = '';
      ms = 1000 - (performance.now() - began); // a server that always answers at once is not asked more often than that
    } catch (e) {
      if (signal.aborted) break;
      const isAbsent = e instanceof Status && e.status === 404, why = isListed ? `the account cannot be written: ${reasonOf(e)}` : `no questions from the site: ${isAbsent ? 'the site knows nothing of them' : reasonOf(e)}`;
      ms = isAbsent ? ABSENT_MS : Math.min(1000 * 2 ** failures++, LONGEST_MS);
      if (why !== said) log(`push: ${why}`);
      said = why;
    }
    if (ms > 0) await pause(ms).catch(() => undefined); // it ends early when `signal` does
  }
}

/** The account as it was left. One that cannot be read stays, and nothing is sent: what it says was sent would be sent again. */
function accountIn(dir: string): Account {
  const file = path.join(dir, ACCOUNT);
  if (!existsSync(file)) return {};
  const account: unknown = JSON.parse(readSecret(file));
  if (!isObj(account) || !Object.values(account).every(p => isObj(p) && isObj(p.items))) throw new Error(`${ACCOUNT} is not as it was written`);
  return account as Account;
}

/** `Retry-After`, seconds or a date, in milliseconds from now. */
function waitOf(said = '', now: number): number | undefined {
  const ms = /^\d+$/.test(said) ? Number(said) * 1000 : Date.parse(said) - now;
  return ms >= 0 ? ms : undefined;
}
const utc = (ms: number): string => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');

const isSeq = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) >= 0;
const isTime = (v: unknown): v is string => typeof v === 'string' && validDateTime(v);
const like = (v: unknown, re: RegExp): v is string => typeof v === 'string' && re.test(v);
const isQuestion = (q: unknown): q is Omit<Question, 'at' | 'task'> & { at: string; task?: unknown } => isObj(q) && isSeq(q.seq) && isTime(q.at) && typeof q.own === 'boolean' && like(q.project, /^[a-z][a-z0-9-]{0,31}$/);
const isPhone = (p: unknown): p is Omit<Phone, 'n'> => isObj(p) && like(p.id, /^[0-9a-f]{16}$/) && ['endpoint', 'p256dh', 'auth', 'origin'].every(k => typeof p[k] === 'string')
  && isSeq(p.after) && (p.test === undefined || (isObj(p.test) && like(p.test.id, /^test-[0-9a-f]{16}$/) && isTime(p.test.at)));
/**
 * What the site answers. A question or a phone that is not as it should be is left out, for one alone is not to keep all phones silent; and a task that is none of the question's project, as
 * the project's session may name one of another, so that what is told is the project. `left`: what that was, in no word of the site's.
 */
function listOf(v: unknown): Listed & { left: string[] } {
  if (!isObj(v) || typeof v.mark !== 'string' || !Array.isArray(v.questions) || v.questions.length > 1000 || !Array.isArray(v.phones) || v.phones.length > 10) throw new Error('its answer is not one of questions');
  const left: string[] = [], out = (what: string): [] => (left.push(what), []);
  const questions = (v.questions as unknown[]).flatMap(q => {
    if (!isQuestion(q)) return out('a question');
    const { seq, project, own, task } = q, isTask = like(task, /^[a-z][a-z0-9-]{0,31}\/\d{1,3}\.\d{1,3}\/[A-Z]\d\d\/T\d\d$/) && task.startsWith(`${project}/`);
    if (task !== undefined && !isTask) out(`the task of the question #${seq}`);
    return [{ seq, project, own, at: Date.parse(q.at), ...(isTask && { task }) }];
  });
  const phones = (v.phones as unknown[]).flatMap((p, i) => (isPhone(p) ? [{ ...p, n: i + 1 }] : out(`phone ${i + 1}`)));
  return { mark: v.mark, questions, phones, left };
}
