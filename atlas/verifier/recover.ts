// `recover` (koine/0.4/A02/T01, design rows 84 to 90): the way back when the verifier's files are gone, damaged, or an old copy of
// them. It is the one thing that passes by `files-old`, `files-missing` and `files-damaged`, which stand so that nothing the owner once
// signed is taken a second time; so it holds to that itself:
// - what the ledger has of him is entered as used, and never handed on again. Nothing is written to the ledger, also not that a
//   command which stands there is void now that its passkey is not kept: it may have been done
// - whatever was signed before this moment is refused (`before-recovery`). The commands that are in no ledger
//   (pause, resume, stop, restart), and any that never got there, have nothing else that keeps them out; an answer and a withdrawal
//   have no age, either
// - a passkey counts again only by the owner's own word, each by itself. No answer is a no, and one whose registration was lost keeps
//   its name alone (keys.ts), for the ledger has that
// Only he can run it: in a terminal, by a number that he types off it, and by another for each passkey that he keeps, for a program
// that can type into his terminal does not see what it shows. The verifier has to be stopped.
//
// `recovering.json` is there from before the first change until after the last, and until then the verifier takes nothing
// (state.ts) and no other local command runs (commands.ts). Every step can be done twice, so that one that was cut off anywhere is
// finished by running it again: what he said of a passkey is in that file as soon as he said it, and is not asked again for a day. The files
// that were there are not deleted: they are given the number of the recovery in their names, one that none has yet. Where that file cannot be
// read, or does not go with the others (`begun`), it is as if it were not there: all of this is done from the beginning.

import { randomInt } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, renameSync, unlinkSync } from 'node:fs';
import path from 'node:path';
import type { TakenCommand } from '../ledger/agent/agent.ts';
import { readSecret } from '../ledger/agent/secrets.ts';
import { syncDir, writeWhole } from '../ledger/agent/store.ts';
import { readCommand } from '../shared/command/command.ts';
import { isObj } from '../shared/ledger/validate.ts';
import { bytesOf } from './assertion.ts';
import type { Config } from './config.ts';
import { type AnyKey, areKeys, fingerprintOf, isKey, KEYS, type Key, readKeys, saveKeys } from './keys.ts';
import { AUDIT, CLOCK_SLACK, holdLock, isRecovering, Locked, makeLogs, NONCES, RECOVERING, type Taken } from './state.ts';
import type { Next } from './next.ts';
import { NoAnswer, type Terminal } from './terminal.ts';
import { became, Unavailable, Unsettled } from './verifier.ts';

/** How far a recovery is, for the next run to go on with. */
interface Begun {
  /** The number of this recovery: `nonces.jsonl.before-1` is what the first one found. */
  id: number;
  /** When it was begun, or what was said then no longer counted: shown with what was said since, for he may say another thing by now. */
  at: string;
  /** The last moment of the old audit log, as far as that can be read: the clock is not to be before it. */
  latest?: string;
  /** Whether all that was there has its new name. Only then are files made under the old ones. */
  aside: boolean;
  /** The passkeys as they were registered; none where that cannot be read. */
  keys: AnyKey[];
  /** What the owner said of each, by its name. */
  keep: Record<string, boolean>;
}

const FILES = [NONCES, AUDIT, KEYS];
/** How long what he said of a passkey counts, where the recovery was not finished. */
const SAID_MS = 24 * 3600 * 1000;
const iso = (ms: number) => new Date(ms).toISOString();
const local = (at: string) => new Date(at).toLocaleString('sv-SE');

export async function recover(config: Config, t: Terminal, now: () => number, ledger: { commands(): Promise<TakenCommand[] | 'agent-old'> } | undefined, next?: Next): Promise<number> {
  const dir = config.state, again = () => next?.run('recover');
  const type = (...lines: (string | undefined)[]) => lines.forEach(l => l !== undefined && t.say(l));
  const untouched = (why: string, ...lines: (string | undefined)[]) => (t.say(`${why}什么都没有动。`), type(...lines), 1);
  if (!t.tty) return untouched('恢复只能由你本人在终端窗口里做，不能从别的程序里跑。');
  if (!ledger) return untouched('这里没有接台账，没有东西可以照着恢复。');
  if (!existsSync(dir)) return untouched('验签器的数据目录没有了，没有地方可以恢复。先重跑一次安装脚本（让会话给你命令），停下验签器，再来做恢复。');
  t.say(isRecovering(dir) ? '接着做上一次没有做完的恢复。' : '验签器的文件丢了、坏了，或者换成了旧的，才用恢复。旧文件改名留着；照台账另记一份；再请你逐把看通行密钥。');
  const number = String(randomInt(1000, 10_000));
  const locks: { close(): void }[] = [];
  try {
    if ((await t.ask(`要做，就手打 ${number}，再按回车：`, 'typed')) !== number) return untouched('不是这四个数字。');
    for (const lock of ['keys.lock', 'lock']) locks.push(holdLock(path.join(dir, lock)));
    const found = await ledger.commands();
    if (found === 'agent-old') return untouched('管台账的程序是旧的，给不出恢复要用的内容。先换上新的，再来做一次（告诉会话）。', again());
    const kept = await go(dir, t, now, found, next);
    if (kept === 'clock') return type(again()), 1;
    if (kept.length > 0) t.say(`恢复做完了，留下 ${kept.map(k => k.name).join('、')}。现在把验签器开起来。`);
    else t.say('恢复做完了，没有留下通行密钥。先登记一把（最后那个词是它的名字，可以改），再把验签器开起来。');
    type(...(kept.length > 0 ? [] : [next?.run('enrol', '新的一把')]), next?.start());
    return 0;
  } catch (e) {
    if (e instanceof Locked) return untouched('验签器还开着，或者另一条命令没有做完。先停下它，再来做一次。', next?.stop(), again());
    if (e instanceof Unavailable || e instanceof Unsettled) return untouched('现在问不到台账，或者没有问全。过一会儿再来做一次。', again());
    if (!(e instanceof NoAnswer)) throw e;
    if (!isRecovering(dir)) return untouched('停下了。');
    t.say('恢复停在这里，还没有做完。再做一次，就从这一把接着问；做完之前，验签器不收命令。');
    type(again());
    return 1;
  } finally {
    locks.forEach(l => l.close());
  }
}

/** The passkeys that he keeps; or that the clock is behind, and nothing was done. */
async function go(dir: string, t: Terminal, now: () => number, found: TakenCommand[], next?: Next): Promise<Key[] | 'clock'> {
  const taken = found.map((c): Taken => {
    const { kind, nonce, object } = readCommand(c.command);
    return { digest: c.digest, number: c.number, kind, nonce, ...(object === undefined ? {} : { object }), key: c.key, command: c.command, became: became({ kind, command: c.command }, c), answer: c.answer };
  });
  const before = begun(dir), s: Begun = before ?? { id: unusedId(dir), at: iso(now()), latest: lastMoment(dir), aside: false, keys: registered(dir), keep: {} };
  const latest = found.reduce((last, c) => Math.max(last, Date.parse(readCommand(c.command).at)), Date.parse(s.latest ?? iso(0)));
  if (now() < latest - CLOCK_SLACK) {
    t.say(`这台 Mac 的钟现在是 ${local(iso(now()))}，而记录里已经有 ${local(iso(latest))} 的事。`);
    t.say(`先看这台 Mac 的钟准不准：慢了就校准；是准的，就等过了 ${local(iso(latest))} 再来做。这一次什么都没有动。`);
    return 'clock';
  }
  /** Now, as the refusal of what was signed before has it: never before anything that is known to have been signed or taken. */
  const moment = () => iso(Math.max(now(), latest));
  const save = () => writeWhole(path.join(dir, RECOVERING), `${JSON.stringify(s)}\n`);
  if (!before && isRecovering(dir)) t.say('上一次恢复留下的记录不能用了：这一次从头来，每一把都重新问。');
  if (Math.abs(now() - Date.parse(s.at)) > SAID_MS) {
    if (Object.keys(s.keep).length > 0) t.say(`上一次恢复是 ${local(s.at)} 开始的，隔了一天以上，那时答过的不算，重新问。`);
    Object.assign(s, { at: iso(now()), keep: {} });
  }
  save();

  if (!s.aside) {
    for (const f of FILES) if (existsSync(path.join(dir, f))) renameSync(path.join(dir, f), path.join(dir, `${f}.before-${s.id}`));
    syncDir(dir);
    s.aside = true;
    save();
  }
  t.say(FILES.some(f => existsSync(path.join(dir, `${f}.before-${s.id}`))) ? `原来的文件都留着，名字后面加了 .before-${s.id}。` : '没有找到原来的文件。');
  const said = Object.entries(s.keep);
  if (said.length > 0) {
    const kept = said.filter(([, keep]) => keep);
    t.say(`${local(s.at)} 开始的那一次里，你已经答过：${said.map(([name, keep]) => `${name} ${keep ? '留下' : '不留'}`).join('、')}。${kept.length > 0 ? '留下的不对，就在做完以后把它吊销：' : ''}`);
    if (next) for (const [name] of kept) t.say(next.run('revoke', name));
  }

  // Each name that the ledger has, and the ones before it: the next passkey takes the one after.
  const last = found.reduce((n, c) => Math.max(n, Number(c.key.slice(1))), s.keys.length);
  const names = Array.from({ length: last }, (_, i) => `k${i + 1}`), known = s.keys.filter(isKey);
  const fill = () => makeLogs(dir, moment(), taken, last > 0, { what: 'recovered', id: s.id, commands: found.length, keep: s.keep });
  fill();
  t.say(`台账里有你签过的 ${found.length} 条，都算用过，不会再做。在这之前签的，一条也不再收。`);

  const lost = names.filter(name => !known.some(k => k.name === name));
  if (lost.length > 0) t.say(`${lost.join('、')}：登记找不到了，算已经吊销。还要用那个设备，就重新登记。`);
  // Void there, and in use here: these files are from before it was revoked.
  const voided = new Set(found.filter(c => c.state === 'voided').map(c => c.key));
  for (const k of known) if (k.revoked === undefined && voided.has(k.name)) t.say(`${k.name}（${k.label}）：台账里写着它已经吊销，照旧算吊销，不用你答。`);
  const open = known.filter(k => k.revoked === undefined && !voided.has(k.name));
  if (open.some(k => s.keep[k.name] === undefined)) t.say('下面逐把问。你后来吊销的也可能在里面，因为文件是旧的：吊销过的，或者设备不在你手上的，都不要留。');
  for (const [i, k] of open.entries()) {
    if (s.keep[k.name] !== undefined) continue;
    s.keep[k.name] = await asked(t, k, `第 ${i + 1} 把，共 ${open.length} 把`);
    save();
    t.say(s.keep[k.name] ? `${k.name} 留下。` : `${k.name} 不留，算吊销。`);
  }

  // Once more at the end, for what was signed while he looked. The passkeys come after that, and at last it is over.
  fill();
  const at = moment(), kept = open.filter(k => s.keep[k.name]);
  if (last > 0) saveKeys(dir, names.map(name => {
    const k = known.find(x => x.name === name);
    return k === undefined ? { name, revoked: s.keys.find(x => x.name === name)?.revoked ?? at } : k.revoked !== undefined || kept.includes(k) ? k : { ...k, revoked: at };
  }));
  unlinkSync(path.join(dir, RECOVERING));
  syncDir(dir);
  return kept;
}

/**
 * The recovery that was begun and is to go on; none where its file cannot be read, or does not go with the others: the passkeys are written
 * last, so with them there it was finished, and one that has not put a file aside finds no other by the name for that.
 */
function begun(dir: string): Begun | undefined {
  const is = (f: string) => existsSync(path.join(dir, f)), isTime = (at: unknown) => typeof at === 'string' && !Number.isNaN(Date.parse(at));
  let s: unknown;
  try {
    s = JSON.parse(readFileSync(path.join(dir, RECOVERING), 'utf8'));
  } catch {
    return undefined;
  }
  const whole = isObj(s) && Number.isSafeInteger(s.id) && isTime(s.at) && (s.latest === undefined || isTime(s.latest)) && typeof s.aside === 'boolean'
    && areKeys(s.keys) && isObj(s.keep) && Object.values(s.keep).every(keep => typeof keep === 'boolean');
  if (!whole) return undefined;
  const { id, aside } = s as unknown as Begun;
  return (aside ? is(KEYS) : FILES.some(f => is(f) && is(`${f}.before-${id}`))) ? undefined : (s as unknown as Begun);
}

/** Whether he keeps this passkey: only by the number shown with it, typed. Anything else but a no is asked about once more, and is then a no. */
async function asked(t: Terminal, k: Key, which: string): Promise<boolean> {
  t.say(`${which}：${k.name}（${k.label}），${local(k.added)} 登记`);
  t.say(`  指纹 ${(await fingerprintOf(bytesOf(k.publicKey)!)).match(/.{4}/g)!.join(' ')}`);
  for (const again of [true, false]) {
    const yes = `keep ${randomInt(1000, 10_000)}`, said = (await t.ask(`还要用，就手打 ${yes}；不留，就手打 no：`, 'typed')).toLowerCase();
    if (said === yes) return true;
    if (said === 'no') return false;
    if (again) t.say('没有看懂。再问一次；还不是这两样，就算不留。');
  }
  return false;
}

/** The passkeys as the old file has them; none where it is gone, or not one of ours. */
function registered(dir: string): AnyKey[] {
  try {
    return readKeys(dir) ?? [];
  } catch {
    return [];
  }
}

function unusedId(dir: string): number {
  for (let id = 1; ; id++) if (!FILES.some(f => existsSync(path.join(dir, `${f}.before-${id}`)))) return id;
}

/**
 * The last moment that the audit logs have, as far as they can be read: by the rule of `State`, as one log, those that were put aside first. That the
 * owner said that the clock is right (`clock-resumed`) holds for the moment that he was told of, and not for a later one: an older copy had none of that.
 */
function lastMoment(dir: string): string | undefined {
  const aside = `${AUDIT}.before-`, no = (f: string) => (f === AUDIT ? Infinity : f.startsWith(aside) ? Number(f.slice(aside.length)) : NaN);
  let last = -Infinity;
  for (const f of readdirSync(dir).filter(f => !Number.isNaN(no(f))).sort((a, b) => no(a) - no(b))) {
    let text: string;
    try {
      text = readSecret(path.join(dir, f));
    } catch {
      continue;
    }
    for (const line of text.split('\n')) {
      try {
        const { at, what, was = '' } = JSON.parse(line) as { at: string; what?: string; was?: string }, ms = Date.parse(at);
        if (!Number.isNaN(ms)) last = what === 'clock-resumed' && Date.parse(was) >= last ? ms : Math.max(last, ms);
      } catch {
        // damaged here: the other lines count
      }
    }
  }
  return last === -Infinity ? undefined : iso(last);
}
