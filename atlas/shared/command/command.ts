// The owner's commands (koine/0.4/A02/T00; ADR-0072 decisions 9 and 10, ADR-0076 decisions 18 and 22): the
// kinds, their fields and limits, and the one text a command has. The page writes that text and has it signed,
// the verifier (verifier/) reads it, and both do so with this module, which imports nothing of Node's.
//
// The text is the command's RFC 8785 form (shared/ledger/jcs.ts), and only that: `readCommand` parses, writes
// again and compares byte for byte, so a duplicate key, a space, another order of the keys or another way to
// write a number or a string is refused, and one command has one digest. The forms are written in the ledger's
// type language (shared/ledger/kinds.ts) and read by its `typeError`; a key they do not name is refused.

import { JcsError, jcs, utf8Length } from '../ledger/jcs.ts';
import { ANY_DECISION, FIXED_SHAPES, ROLES, TIERS, type LedgerType } from '../ledger/kinds.ts';
import { isObj, typeError } from '../ledger/validate.ts';
import { commandNumberProblem } from './numbers.ts';

/** The version of the format. A change of any field of any kind is a new one, and an old one is refused. */
export const COMMAND_FORMAT = 'atlas-command/1';

/** The largest command text, brief (an advance's or a dispatch's 说明全文, sent beside the command) and assertion, in UTF-8 bytes. */
export const LIMITS = { command: 8 * 1024, brief: 32 * 1024, assertion: 4 * 1024 } as const;

export interface Command {
  format: typeof COMMAND_FORMAT;
  kind: string;
  /** When it was issued, UTC to the second. */
  at: string;
  /** 16 random bytes in base64url. */
  nonce: string;
  target: { task?: string; stage?: string; project?: string; decision?: string; command?: string; session?: string; request?: string };
  body: Record<string, unknown>;
  /** The SHA-256 of what the command is about, where its kind has such an object (`FORMS`): the one place it is written. */
  object?: string;
  /** An account by its number, never by a name: the ledger is public. */
  account?: number;
}

interface Form {
  kind: string;
  /** Of an `advance`: its `body.action`. */
  action?: string;
  target: LedgerType;
  body: LedgerType;
  /** What `object` is the SHA-256 of; a kind without it has no `object`. */
  object?: 'brief' | 'question' | 'command' | 'request';
  account?: true;
  /** Whether the verifier takes it. The others have a format and samples only, and the task that puts one to use may change it. */
  taken?: true;
}

const SHAPES: Record<string, string> = {
  ...FIXED_SHAPES,
  task: '^[a-z][a-z0-9-]*/[0-9]+\\.[0-9]+/[A-Z][0-9]{2}/T[0-9]{2}$',
  projectStage: '^[a-z][a-z0-9-]*/[0-9]+\\.[0-9]+$',
  project: '^[a-z][a-z0-9-]*$',
  decision: ANY_DECISION,
  nonce: '^[A-Za-z0-9_-]{21}[AQgw]$', // 16 bytes in base64url written one way: the last character has no spare bits
  session: '^[0-9a-f]{8}$',
  request: '^[A-Za-z0-9_-]{1,64}$',
  code: '^[a-z][a-z0-9.-]{0,63}$', // a workspace's or a model's short name: no slash, so never a path
};

const shape = (s: string): LedgerType => ({ t: 'shape', shape: s });
const en = (...of: string[]): LedgerType => ({ t: 'enum', of });
const int = (min: number): LedgerType => ({ t: 'int', min });
const obj = (fields: Record<string, [LedgerType, boolean]>): LedgerType => ({ t: 'obj', fields });
const one = (name: string, s = name): LedgerType => obj({ [name]: [shape(s), true] });

const TASK = one('task');
const STAGE = one('stage', 'projectStage');
const TASK_OR_STAGE: LedgerType = { t: 'oneof', of: [TASK, STAGE] };
const NOTHING = obj({});
const roles = (type: LedgerType, required: boolean) => obj(Object.fromEntries(ROLES.map(r => [r, [type, required]])));
const CREW: Record<string, [LedgerType, boolean]> = { agents: [roles(int(0), true), true], tiers: [roles(en(...TIERS), false), true] };
/** A line the owner writes: its length in code points; the characters are `controls`'. */
const LINE: LedgerType = { t: 'str', max: 1000 };
const LEVEL = en('P0', 'P1', 'P2');

const advance = (action: string, target: LedgerType, more: Record<string, [LedgerType, boolean]> = {}): Form => ({
  kind: 'advance', action, target, object: 'brief', taken: true,
  // `basis`: what the page computed the step from, the ledger's seq and the plan's commit.
  body: obj({ action: [en(action), true], ...more, basis: [obj({ seq: [int(1), true], commit: [shape('commit'), true] }), true] }),
});

/** The kinds, in the order of the task's frozen list (progress/data/koine-0.4/a02-t00-command-kinds.tsv). */
export const FORMS: readonly Form[] = [
  advance('start', TASK, CREW),
  advance('open-batch', TASK, { batch: [int(1), true], ...CREW }),
  advance('write-stop', TASK),
  advance('close', TASK),
  advance('gate', STAGE),
  advance('plan-change', TASK_OR_STAGE),
  advance('notify', TASK_OR_STAGE),
  advance('unblock', TASK),
  // `chosen`: the options taken, as the question writes them; `own`: 自填; `note`: 备注.
  { kind: 'answer', target: one('decision'), object: 'question', taken: true, body: obj({ chosen: [{ t: 'list', of: { t: 'str' } }, true], own: [LINE, false], note: [LINE, false] }) },
  { kind: 'withdraw', target: one('command'), object: 'command', taken: true, body: NOTHING },
  { kind: 'pause', target: TASK, body: NOTHING },
  { kind: 'resume', target: TASK, body: NOTHING },
  {
    kind: 'dispatch', target: TASK, object: 'brief', account: true,
    body: obj({ workspace: [shape('code'), true], level: [LEVEL, false], model: [shape('code'), false], effort: [en('low', 'medium', 'high', 'xhigh', 'max'), false], admission: [en('override'), false] }),
  },
  { kind: 'stop', target: one('session'), body: NOTHING },
  { kind: 'restart', target: one('session'), body: NOTHING },
  { kind: 'message', target: one('session'), body: obj({ text: [{ t: 'str' }, true] }) },
  { kind: 'permission', target: obj({ session: [shape('session'), true], request: [shape('request'), true] }), object: 'request', body: obj({ decision: [en('allow', 'deny'), true] }) },
  // The session that leads the stage, which is to hand over, and the account of the one that is to take over from it (koine/0.4/A03/T01).
  { kind: 'handoff', target: obj({ stage: [shape('projectStage'), true], session: [shape('session'), true] }), account: true, body: NOTHING },
  { kind: 'release', target: one('command'), object: 'command', body: NOTHING },
  { kind: 'set', target: one('project'), body: obj({ level: [LEVEL, true], weight: [int(1), true] }) },
];

/** The form of a command (by its kind and, of an advance, its action), or undefined. */
export const formOf = (c: Pick<Command, 'kind' | 'body'>): Form | undefined => FORMS.find(f => f.kind === c.kind && f.action === (f.kind === 'advance' ? c.body?.action : undefined));

export class CommandError extends Error {}

/**
 * The first string of `v` that holds a line break or another control character, by its path. The answers and the
 * task's fields go into lines and table cells of the ledger's pages, where a line break ends the row; a message's
 * text alone may have several lines.
 */
function controls(v: unknown, path: string): string | undefined {
  if (typeof v === 'string') return (path === 'body.text' ? /[\x00-\x08\x0b-\x1f\x7f-\x9f]/ : /[\x00-\x1f\x7f-\x9f\u2028\u2029]/).test(v) ? path : undefined;
  if (!isObj(v) && !Array.isArray(v)) return undefined;
  for (const [k, x] of Object.entries(v)) {
    const at = controls(x, path ? `${path}.${k}` : k);
    if (at) return at;
  }
  return undefined;
}

/** Why `v` is not a command of the format (undefined when it is one). */
export function commandProblem(v: unknown): string | undefined {
  if (!isObj(v)) return 'a command is a JSON object';
  if (v.format !== COMMAND_FORMAT) return `format is not ${COMMAND_FORMAT}`;
  const form = typeof v.kind === 'string' && isObj(v.body) ? formOf(v as unknown as Command) : undefined;
  if (!form) return 'not a kind of command';
  const e = typeError({ shapes: SHAPES }, obj({
    format: [en(COMMAND_FORMAT), true], kind: [en(form.kind), true], at: [{ t: 'datetime' }, true], nonce: [shape('nonce'), true], target: [form.target, true], body: [form.body, true],
    ...(form.object ? { object: [shape('sha256'), true] } : {}), ...(form.account ? { account: [int(1), true] } : {}),
  }), v, 'the command');
  if (e) return e;
  const c = v as unknown as Command;
  if (c.account !== undefined && c.account > 9) return 'account is not a number from 1 to 9';
  const at = controls(c, '');
  if (at) return `${at} holds a line break or another control character`;
  if (c.target.command !== undefined) {
    const p = commandNumberProblem(c.target.command);
    if (p) return p;
  }
  if (c.kind === 'answer' && (c.body.chosen as string[]).length === 0 && c.body.own === undefined) return 'an answer takes an option or writes its own';
  if (c.body.agents !== undefined) {
    const agents = c.body.agents as Record<string, number>, tiers = c.body.tiers as Record<string, string>;
    for (const r of ROLES) if ((agents[r] > 0) !== Object.hasOwn(tiers, r)) return `tiers names a tier for exactly the roles with an agent: ${r}`;
  }
  return undefined;
}

/** The text of a command: what is signed, sent and stored. Throws CommandError when it is not one of the format or too long. */
export function commandText(command: Command): string {
  const problem = commandProblem(command);
  if (problem) throw new CommandError(problem);
  let text: string;
  try {
    text = jcs(command);
  } catch (e) {
    if (e instanceof JcsError) throw new CommandError(e.message);
    throw e;
  }
  if (utf8Length(text) > LIMITS.command) throw new CommandError(`the command is longer than ${LIMITS.command} bytes`);
  return text;
}

/** The command of a text, which must be the very text `commandText` writes for it. Throws CommandError. */
export function readCommand(text: string): Command {
  if (utf8Length(text) > LIMITS.command) throw new CommandError(`the command is longer than ${LIMITS.command} bytes`);
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    throw new CommandError('the command is not JSON');
  }
  if (!isObj(v)) throw new CommandError('a command is a JSON object');
  if (commandText(v as unknown as Command) !== text) throw new CommandError('the command is not written in its canonical form');
  return v as unknown as Command;
}
