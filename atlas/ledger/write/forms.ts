// The writing tool's command line (koine/0.3/A03/T01 D1, inventory no 1–24 and 34–38; 设计定 of the
// start record): one subcommand per kind a session writes, named after the kind, whose flags are the
// payload's fields as the kinds' form gives them (shared/ledger/kinds.ts through the ledger spec of
// main; `asked_by` is `--asked-by`), the subject the one positional argument. A list of shapes takes
// commas or the flag again (`--criteria D1,D3`, `--criteria=` for none); a list of text takes the flag
// once per item (`--options a --options b`); a field that is one value or a list (finding.transfer's `to`
// and `to_id`) is given as a list (`--to krepi,kalyx --to-id -,CD-40`); `--agents` is
// `<writers>+<reviewers>+<verifiers>` or a total, and `--tiers` the same with 轻, 中 or 强, `-` for a role without an agent
// or whose tier is not known; a criteria_progress-like map is `key=value`. Beside the kinds: `start` (the start's claim.propose with
// `claim: start`), `submit --draft <file>` (drafts a preview printed, written as they are), `take`,
// `fill`, `flush`, `id verify` and `pending` (numbers.ts), and `record new` (record.ts, koine/0.3/A03/T00),
// whose flags are the record's keys. There is no `replay` and no `status` (inventory no 87).

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { ROLES, type LedgerType } from '../../shared/ledger/kinds.ts';
import type { LedgerSpec } from '../../shared/ledger/spec.ts';
import { NONE, nonconformance } from '../import/answers.ts';

/** The kinds a session writes (the importer's, the reconciler's and the export's are not here). */
export const SESSION_KINDS = [
  'batch.open', 'batch.phase', 'task.stop', 'task.resume', 'task.pause', 'task.unpause', 'wait.set', 'wait.clear',
  'slots.set', 'slot.assign', 'slot.release', 'decision.open', 'decision.answer', 'id.lease', 'id.return', 'id.void',
  'finding.open', 'finding.grade', 'finding.assign', 'finding.transfer', 'finding.reopen', 'finding.note',
  'notice.send', 'notice.ack', 'cutover', 'rollback',
] as const;

export const OTHER_COMMANDS = ['start', 'submit', 'take', 'fill', 'flush', 'id', 'pending', 'record'] as const;

/** Flags without a value (the last five are record new's, record.ts RECORD_SWITCHES, of which `no-readback` does nothing). */
const SWITCHES = new Set(['write', 'json', 'help', 'no-claims', 'no-readback', 'replace', 'freeze', 'complete']);

/** Envelope fields a draft may carry beside its payload (the agent fills the rest). */
const ENVELOPE_FLAGS = ['note', 'corrects', 'id', 'project'] as const;

/** Options of the tool itself, not of a payload. */
export const TOOL_FLAGS = ['socket', 'agent-user', 'koine', 'worktrees', 'draft', 'rev', 'base', 'pr', 'count', 'label', 'session', 'role', ...ENVELOPE_FLAGS];

export class UsageError extends Error {}

/** An answer file that cannot be read: exit 1 (main.ts), as the refusal of one that does not keep the key table (answerRefusal). */
export class Unreadable extends Error {}

export interface Args { command: string; positionals: string[]; flags: Map<string, string[]>; switches: Set<string> }

/** argv after the script: the command (two words for `id verify`), positionals, `--name value`/`--name=value` flags and switches. */
export function parseArgv(argv: readonly string[]): Args {
  const out: Args = { command: '', positionals: [], flags: new Map(), switches: new Set() };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const name = a.slice(2, eq === -1 ? undefined : eq);
      if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new UsageError(`${a} is not a flag`);
      if (SWITCHES.has(name)) {
        if (eq !== -1) throw new UsageError(`--${name} takes no value`);
        out.switches.add(name);
        continue;
      }
      let value: string;
      if (eq !== -1) value = a.slice(eq + 1);
      else {
        if (i + 1 >= argv.length) throw new UsageError(`--${name} needs a value`);
        value = argv[++i];
      }
      out.flags.set(name, [...(out.flags.get(name) ?? []), value]);
    } else if (!out.command) out.command = a;
    else out.positionals.push(a);
  }
  if (out.command === 'id' || out.command === 'record') out.command = `${out.command} ${out.positionals.shift() ?? ''}`.trim();
  return out;
}

/** The one value of a flag (undefined when absent; a usage error when given twice). */
export function one(args: Args, name: string): string | undefined {
  const v = args.flags.get(name);
  if (v && v.length > 1) throw new UsageError(`--${name} is given ${v.length} times`);
  return v?.[0];
}

const flagOf = (field: string) => field.replace(/_/g, '-');
const fieldsOf = (t: LedgerType): Record<string, [LedgerType, boolean]> =>
  t.t === 'obj' ? t.fields : t.t === 'oneof' ? Object.assign({}, ...t.of.map(fieldsOf)) : {};

/** `--agents w+r+v` or `--agents n` (ADR-0076 decision 30). */
function agentsValue(v: string): Record<string, number> {
  const parts = v.split('+').map(x => x.trim());
  const n = parts.map(x => (/^[0-9]+$/.test(x) ? Number(x) : NaN));
  if (n.some(Number.isNaN)) throw new UsageError(`--agents ${v}: <writers>+<reviewers>+<verifiers> or a total`);
  if (n.length === 3) return { writers: n[0], reviewers: n[1], verifiers: n[2] };
  if (n.length === 1) return { total: n[0] };
  throw new UsageError(`--agents ${v}: <writers>+<reviewers>+<verifiers> or a total`);
}

/** `--tiers w+r+v`, `-` for a role that is left out (ADR-0084 decision 16). */
function tiersValue(v: string): Record<string, string> {
  const parts = v.split('+').map(x => x.trim());
  if (parts.length !== ROLES.length) throw new UsageError(`--tiers ${v}: <writers>+<reviewers>+<verifiers>, each 轻, 中 or 强, or - to leave the role out`);
  return Object.fromEntries(ROLES.map((r, i) => [r, parts[i]]).filter(([, t]) => t !== '-'));
}

/** A flag's values as the field's type: the form's own check is the agent's (validate.ts); this only shapes them. */
function valueOf(field: string, t: LedgerType, raw: string[]): unknown {
  const flag = `--${flagOf(field)}`;
  const single = () => {
    if (raw.length > 1) throw new UsageError(`${flag} is given ${raw.length} times`);
    return raw[0];
  };
  switch (t.t) {
    case 'int': {
      const v = single();
      if (!/^-?[0-9]+$/.test(v)) throw new UsageError(`${flag} ${v} is not an integer`);
      return Number(v);
    }
    case 'list':
      if (t.of.t === 'str') return raw;
      return raw.flatMap(x => x.split(',')).map(x => x.trim()).filter(Boolean).map(x => valueOf(field, t.of, [x]));
    case 'map':
      return Object.fromEntries(raw.map(x => {
        const eq = x.indexOf('=');
        if (eq < 1) throw new UsageError(`${flag} ${x}: key=value`);
        return [x.slice(0, eq), x.slice(eq + 1)];
      }));
    case 'oneof': {
      if (field === 'agents') return agentsValue(single());
      // One value or a list: given as a list (the form takes either); one of several scalars: as it is.
      const asList = t.of.find(x => x.t === 'list');
      if (asList) return valueOf(field, asList, raw);
      if (t.of.every(x => x.t === 'str' || x.t === 'shape' || x.t === 'enum')) return single();
      throw new UsageError(`${flag} cannot be given on the command line`);
    }
    case 'obj':
      if (field === 'tiers') return tiersValue(single());
      throw new UsageError(`${flag} cannot be given on the command line`);
    default:
      return single();
  }
}

/**
 * An answer file as the payload writes it: its path in the project group's artifacts directory
 * (`decision.answer`'s `file`, 事件; `artifacts`, beside the worktrees). A relative path is looked up
 * there first, then from `pathsFrom` (npm's INIT_CWD; koine/0.3/A05/T03); a file that lies in the artifacts directory is written
 * relative to it, any other as given. `read` is the file whose bytes give the SHA-256 (no 15; found in
 * koine/0.3/A03/T01's D5 trial: from a worktree, the path the rule names could not be given).
 */
export function answerFile(file: string, c: { pathsFrom: string; artifacts?: string }): { file: string; read: string } {
  const real = (p: string) => (existsSync(p) ? realpathSync(p) : p);
  const artifacts = c.artifacts === undefined ? undefined : real(c.artifacts);
  const inArtifacts = (p: string) => {
    const rel = artifacts === undefined ? '' : path.relative(artifacts, p);
    return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel) ? rel.split(path.sep).join('/') : undefined;
  };
  if (artifacts !== undefined && !path.isAbsolute(file) && existsSync(path.resolve(artifacts, file))) {
    const read = real(path.resolve(artifacts, file));
    return { file: inArtifacts(read) ?? file, read };
  }
  const read = real(path.resolve(c.pathsFrom, file));
  return { file: inArtifacts(read) ?? file, read };
}

/** An answer file's bytes and their SHA-256 (transcribed with its path; inventory no 15), and the path the payload writes. */
function readAnswer(file: string, c: { pathsFrom: string; artifacts?: string }): { file: string; bytes: Buffer; sum: string } {
  const f = answerFile(file, c);
  try {
    const bytes = readFileSync(f.read);
    return { file: f.file, bytes, sum: createHash('sha256').update(bytes).digest('hex') };
  } catch (e) {
    const looked = path.isAbsolute(file) || c.artifacts === undefined ? '' : ` (a relative path is looked up in ${c.artifacts} first, then from ${c.pathsFrom})`;
    throw new Unreadable(`the answer file ${file} cannot be read: ${(e as Error).message}${looked}`);
  }
}

/** What the key table asks for under each key, told for the keys a file does not keep (answerRefusal); last, what is written instead of 原文无. */
const ASKED: Readonly<Record<string, string>> = {
  answer_id: 'the answer\'s own number, the one in the file\'s name',
  number: 'a list of the decisions registered from this answer, or "-" for none',
  task: 'one task id as text, the main one, or "-" for none; the tasks a question concerns go into that item\'s `tasks`',
  tool: '"AskUserQuestion" or "对话" and nothing more; remarks go into `context`',
  asked_by: 'the name of the session that asked, or that the owner told',
  answered_before: 'the UTC time read when the file was written',
  answers: 'a list of at least one, each with `header`, `question`, `options` (a list of `label` and `description`, [] for none) and `answer`',
  source: 'only a file converted from an older record has it, with `path`, `locator` and `sha256`, none empty; leave it out of a file you write',
  原文无: 'only a file converted from an older record writes it (do not add `source`); for what the owner said unasked, `question` is "（负责人主动说的话，没有提问）"; for an option shown without one, `description` is ""',
};

/**
 * Why the answer file a `decision.answer` draft names is not transcribed (koine/0.4/A05/T03 D4, DD-320), undefined when it
 * is: it is not the one drafted (its bytes changed since, so what was checked is not what would be registered), or it does
 * not keep the key table of 负责人的回答文件, read as the importer reads it (answers.ts nonconformance), so that no file is
 * registered here that is `nonconforming` there. The file of a `task.pause` or `task.unpause` is not judged. Throws
 * Unreadable when the file cannot be read.
 */
export function answerRefusal(draft: Record<string, unknown>, c: { pathsFrom: string; artifacts?: string }): string | undefined {
  const { file, sha256 } = (draft.payload ?? {}) as { file?: unknown; sha256?: unknown };
  if (draft.type !== 'decision.answer' || typeof file !== 'string') return undefined; // a payload without `file`: the form's refusal
  const { bytes, sum } = readAnswer(file, c);
  const named = `decision.answer ${String(draft.subject)}: the answer file ${file}`;
  if (sha256 !== sum) return `${named} is not the one drafted: its SHA-256 is ${sum}, the draft's ${String(sha256)}; preview decision.answer again`;
  let why: string;
  try {
    why = nonconformance(JSON.parse(bytes.toString('utf8')));
  } catch {
    why = 'not JSON';
  }
  if (why === '') return undefined;
  // One to a line: a file may miss a key in each of its options.
  const wrong = why.split('; ');
  const words = new Set(wrong.flatMap(w => [w.split(' ')[0], ...(w.includes(NONE) ? [NONE] : [])]));
  const asked = Object.entries(ASKED).filter(([k]) => words.has(k)).map(([k, v]) => `\n  ${k}: ${v}`).join('');
  return `${named} does not keep the key table (docs/governance/metadata.md#负责人的回答文件):${wrong.map(w => `\n  - ${w}`).join('')}${asked && `\nwhat to write:${asked}`}`;
}

export interface DraftContext {
  spec: LedgerSpec;
  /** The writer's project (from its worktree), when it is in one. */
  project?: string;
  /** The stage of the writer's project in the effectivity table (slots.set's default `stage`). */
  stage?: string;
  /** Where relative paths are read from: npm's INIT_CWD, else the process's working directory (koine/0.3/A05/T03). */
  pathsFrom: string;
  /** The project group's artifacts directory, where answer files are (answerFile). */
  artifacts?: string;
}

/** The draft a kind's subcommand gives: type, subject, payload and the envelope flags given. */
export function draftOf(kind: string, args: Args, c: DraftContext): Record<string, unknown> {
  const def = c.spec.kinds[kind];
  if (!def || !(SESSION_KINDS as readonly string[]).includes(kind)) throw new UsageError(`${kind} is not a kind a session writes`);
  // The other form of an answer is the signed one, which the verifier alone hands over (koine/0.4/A02/T00).
  const payloadType = kind === 'decision.answer' && def.payload.t === 'oneof' ? def.payload.of[0] : def.payload;
  const fields = fieldsOf(payloadType);
  const known = new Set([...Object.keys(fields).map(flagOf), ...TOOL_FLAGS]);
  for (const f of args.flags.keys()) if (!known.has(f)) throw new UsageError(`${kind} has no --${f}`);
  if (args.positionals.length > 1) throw new UsageError(`${kind} takes one subject`);
  // The subject: given, or the writer's project for a kind whose subject may be a project.
  let subject: string | undefined = args.positionals[0];
  if (subject === undefined && def.subject.includes('project')) subject = one(args, 'project') ?? c.project;
  if (subject === undefined) throw new UsageError(`${kind} needs its subject (${def.subject.join(' or ')})`);
  const payload: Record<string, unknown> = {};
  for (const [field, [type]] of Object.entries(fields)) {
    const raw = args.flags.get(flagOf(field));
    if (raw !== undefined) payload[field] = valueOf(field, type, raw);
  }
  if (kind === 'slots.set' && payload.stage === undefined && c.stage) payload.stage = c.stage; // DD-233: N holds for this stage
  // An answer file's SHA-256 is computed from its bytes; a given one must be the same.
  if (typeof payload.file === 'string' && 'sha256' in fields) {
    const f = readAnswer(payload.file, c);
    payload.file = f.file;
    if (payload.sha256 !== undefined && payload.sha256 !== f.sum) throw new UsageError(`--sha256 is not the SHA-256 of ${f.file} (${f.sum})`);
    payload.sha256 = f.sum;
  }
  const required = payloadType.t === 'obj' ? Object.entries(payloadType.fields).filter(([, [, r]]) => r).map(([f]) => f) : [];
  const missing = required.filter(f => payload[f] === undefined);
  if (missing.length > 0) throw new UsageError(`${kind} needs ${missing.map(f => `--${flagOf(f)}`).join(', ')}`);
  return { type: kind, subject, payload, ...envelope(args) };
}

/** The start's claim (设计定; inventory no 5): claim.propose with `claim: start`, made when the start record's PR is opened. */
export function startDraft(args: Args): Record<string, unknown> {
  const task = args.positionals[0];
  const record = one(args, 'record');
  if (!task || args.positionals.length > 1) throw new UsageError('start <task> --record <path of the start record>');
  if (!record) throw new UsageError('start needs --record');
  for (const f of args.flags.keys()) if (f !== 'record' && !TOOL_FLAGS.includes(f)) throw new UsageError(`start has no --${f}`);
  return { type: 'claim.propose', subject: task, payload: { claim: 'start', record, values: {} }, ...envelope(args) };
}

function envelope(args: Args): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const note = one(args, 'note');
  const corrects = one(args, 'corrects');
  const id = one(args, 'id');
  const project = one(args, 'project');
  if (note !== undefined) out.note = note;
  if (corrects !== undefined) {
    if (!/^[0-9]+$/.test(corrects)) throw new UsageError(`--corrects ${corrects} is not a seq`);
    out.corrects = Number(corrects);
  }
  if (id !== undefined) out.id = id;
  if (project !== undefined) out.project = project;
  return out;
}

/**
 * The drafts of a preview's JSON output (`--json`), to be written as they are (inventory no 4: an
 * agent or a workflow only drafts; the session checks the preview and writes from it). The fields
 * the agent fills (mode, source, actor, at, expect) are left to it; the id is kept, so what is stored
 * is the drafted event.
 */
export function draftsOfPreview(text: string): Record<string, unknown>[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new UsageError('the draft file is not JSON (a preview printed with --json)');
  }
  const outcomes = (parsed as { outcomes?: unknown })?.outcomes;
  if (!Array.isArray(outcomes) || outcomes.length === 0) throw new UsageError('the draft file has no outcomes');
  return outcomes.map((o, i) => {
    const ev = (o as { status?: unknown; event?: Record<string, unknown> })?.event;
    if ((o as { status?: unknown }).status !== 'preview' || !ev) throw new UsageError(`draft ${i} was not a preview the guards passed`);
    const { type, subject, payload, id, note, corrects } = ev;
    return { type, subject, payload, id, ...(note !== undefined ? { note } : {}), ...(corrects !== undefined ? { corrects } : {}) };
  });
}

export const USAGE = `usage: npm run -s ledger:write -- <command> [<subject>] [flags] [--write] [--json]

  <kind> <subject> --<field> <value> …   a session's event, one command per kind:
      ${SESSION_KINDS.join(', ')}
  start <task> --record <path>             the start's claim (claim.propose, claim: start)
  submit --draft <file>                    write the drafts a preview printed with --json
  take <prefix>                            the next number of the project's lease
  fill <file> …                            fill the placeholders {{<prefix>:<label>}} with numbers taken,
                                           one per label: files that share a label go in the same fill (in
                                           two, it gets two numbers)
  flush                                    post what waits in the agent's queue now
  id verify [--rev <rev>] [--base <rev>]   the numbers a branch uses that collide, before merging
  pending [--rev <rev> | --pr <n>]         claims to prove and numbers new on a branch or pull request
  record new <kind> [<task>] --<key> <value> … [--body <file>] [--no-claims] [--replace]
                                           a record (start, batch, close, stop, decision, plan-change, single
                                           with --freeze or --complete --frozen <commit>) and its claims

Without --write a command previews: the drafts completed and the guards' answer, nothing written.
The project is the one of the worktree the tool runs in (its process's working directory, which
the ledger agent reads; there is no --cwd); relative paths of --draft, --file and fill are read
from where npm was run. Options: --socket (ATLAS_LEDGER_SOCKET), --agent-user
(ATLAS_LEDGER_AGENT_USER: the ledger agent's user, checked on the socket), --koine (the checkout),
--worktrees, --label/--session/--role (the actor; ATLAS_SESSION_LABEL), --note, --corrects, --id,
--project (declared, outside a worktree). Exit: 0 done (also: written before under the same id), 1 not
written, or not all: the lines say what is, 2 usage, 3 the agent unreachable (nothing written; the
preview is local), 4 the socket's peer is not the agent's user, 5 the request was sent and got no answer,
or a submit was answered internal: its events may be written; look for their ids before sending them again.`;
