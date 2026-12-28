// The ledger's event kinds and the form of their envelope and payloads: the one definition of the
// rules in koine's docs/governance/metadata.md, `## 台账` (事件, 三种模式, 等待原因, 批内阶段, 告知与回执,
// 编号与租约; ADR-0080 decisions 5–14). Everything here is form, not rule judgment: the server only
// checks the form (ADR-0076 decision 4), the guards of the state transitions are elsewhere in
// atlas/shared (koine/0.3/A05/T00 batch 2 and koine/0.3/A03/T01).
//
// The definition is written once, here; ledger/spec-json.ts turns it, together with what the
// table spec of metadata.md gives (project keys, finding prefixes, decision letters, the work
// states and verification results; ADR-0078 decision 23), into the JSON the Python server reads, so the two
// languages read one form (validate.ts and atlas/deploy/atlas_server/ledger.py interpret it).
//
// A type is a plain JSON value:
//   { t: 'str', max?: n }            a non-empty string (max in code points)
//   { t: 'int', min: n }             an integer ≥ min (within ±2^53, ADR-0078 decision 9)
//   { t: 'enum', of: [...] }         one of the strings
//   { t: 'shape', shape: name }      a string matching the named shape (a regular expression)
//   { t: 'date' } / { t: 'datetime' } YYYY-MM-DD / YYYY-MM-DDTHH:MM:SSZ, a real calendar day
//   { t: 'list', of: type, min?: n } a list
//   { t: 'obj', fields: { name: [type, required] }, open? }  an object with these keys (other keys
//                                    only when open: they are not read)
//   { t: 'map', key: shape, of: type } an object whose keys have the shape and whose values the type
//   { t: 'anyobj' }                  any object (stored, never read by the projection)
//   { t: 'oneof', of: [type, ...] }  one of the alternatives (the first that fits)
//
// Before any of this, an event nests at most LIMITS.depth objects and lists (the event itself is 1),
// so neither side recurses deeply.

export type LedgerType =
  | { t: 'str'; max?: number }
  | { t: 'int'; min: number }
  | { t: 'enum'; of: string[] }
  | { t: 'shape'; shape: string }
  | { t: 'date' }
  | { t: 'datetime' }
  | { t: 'list'; of: LedgerType; min?: number }
  | { t: 'obj'; fields: Record<string, [LedgerType, boolean]>; open?: boolean }
  | { t: 'map'; key: string; of: LedgerType }
  | { t: 'anyobj' }
  | { t: 'oneof'; of: LedgerType[] };

export interface KindDef {
  /** Shapes the subject may have (one of them). */
  subject: string[];
  payload: LedgerType;
}

const str: LedgerType = { t: 'str' };
const pos: LedgerType = { t: 'int', min: 1 };
const shape = (s: string): LedgerType => ({ t: 'shape', shape: s });
const list = (of: LedgerType, min = 0): LedgerType => ({ t: 'list', of, min });
const obj = (fields: Record<string, [LedgerType, boolean]>): LedgerType => ({ t: 'obj', fields });
const en = (...of: string[]): LedgerType => ({ t: 'enum', of });

/**
 * Limits (超量, D2): an event's JCS form in UTF-8 bytes, events per request, the note in code points,
 * and how deep objects and lists nest in one event (the event itself is depth 1).
 */
export const LIMITS = { eventBytes: 16384, batchEvents: 100, noteChars: 300, depth: 32 } as const;

/**
 * `mode` (三种模式) and `source` (事件的键). `signed`: written by the verifier, the only one that hands such an
 * event to the ledger agent (koine/0.4/A02/T00; guards.ts). It is of a command the owner's passkey signed, but for one: the
 * event with `void`, of an advance whose passkey was revoked, is signed by no passkey and has no command.
 */
export const MODES = ['derived', 'shadow', 'ledger'] as const;
export const SOURCES = ['session', 'importer', 'reconciler', 'exporter', 'transcribed', 'signed'] as const;

/** Batch phases (批内阶段), in order. */
export const PHASES = ['opened', 'implementing', 'review', 'fixing', 'verifying', 'awaiting-owner', 'ready', 'recording'] as const;

/**
 * Wait reasons (等待原因): written by `wait.set` or derived; `blocked` is the table's 记 BLOCKED
 * column. `not-in-slot`, `owner-pause` and `stopped` are not written by `wait.set`.
 */
export const WAIT_REASONS: Record<string, { written: boolean; blocked: boolean }> = {
  'owner-decision': { written: true, blocked: false },
  'after-decision': { written: true, blocked: false },
  counterpart: { written: true, blocked: false },
  'not-in-slot': { written: false, blocked: true },
  'owner-pause': { written: false, blocked: true },
  stopped: { written: false, blocked: true },
  'not-run': { written: true, blocked: true },
  prerequisite: { written: true, blocked: true },
  merge: { written: true, blocked: false },
  ci: { written: true, blocked: false },
};
const WRITTEN_WAITS = Object.keys(WAIT_REASONS).filter(k => WAIT_REASONS[k].written);

/** The roles of a batch's agents (`batch.open`'s `agents` and `tiers`) and the tiers (值类型“档位”), the lowest first. */
export const ROLES = ['writers', 'reviewers', 'verifiers'] as const;
export const TIERS = ['轻', '中', '强'] as const;

/** Notice kinds (告知与回执) and claims (宣称与证据键). */
export const NOTICE_KINDS = ['shared-page', 'pre-merge', 'consult', 'cutover', 'prerequisite', 'criterion'] as const;
export const CLAIMS = ['start', 'checked', 'unchecked', 'progress', 'close', 'finding', 'merged'] as const;

/** Shapes the spec does not give; the ones built from the project key table are in spec-json.ts. */
export const FIXED_SHAPES: Record<string, string> = {
  eventId: '^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$',
  sig: '^[A-Za-z0-9+/]{85}[AQgw]==$',
  sha256: '^[0-9a-f]{64}$',
  commit: '^[0-9a-f]{40}$',
  criterion: '^D[1-9][0-9]*$',
  recordPath: '^progress/history/[a-z][a-z0-9-]*/[^/]+\\.md$',
  stage: '^[0-9]+\\.[0-9]+$',
  /**
   * A pinned line (引用的写法): repository key, commit, path and line or lines (`-` or `–`). The path
   * excludes `:`, controls, spaces and the other white space by explicit ranges, which JavaScript and
   * Python read alike (their `\\s` differ).
   */
  location: '^[a-z][a-z0-9-]*@[0-9a-f]{7,40}:[^:\\x00-\\x20\\x7f\\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000\\ufeff]+:[0-9]+(?:[-–][0-9]+)?$',
  /** A genesis fact other than `id.floor`. */
  fact: '^(?!id\\.floor$)[a-z][a-z0-9._-]*$',
  /** The number of a signed command, which is the `id` of its event; and the name of a passkey, as the verifier enrolled it (回答与命令的引用). */
  command: '^cmd-[0-9]{8}T[0-9]{6}Z-[0-9a-f]{8}$',
  passkey: '^k[1-9][0-9]*$',
  signedAnswer: '^[a-z][a-z0-9-]*-[0-9]{8}T[0-9]{6}Z$',
};

/**
 * The finding kinds (发现; ADR-0082 decision 2), each with its own payload form (koine/0.3/A03/T01
 * no 25–31); FINDING_KIND names them, for the projection and the server.
 */
export const FINDING_KINDS = ['finding.open', 'finding.grade', 'finding.assign', 'finding.transfer', 'finding.reopen', 'finding.note'] as const;
export const FINDING_KIND = `^finding\\.(?:${FINDING_KINDS.map(k => k.slice('finding.'.length)).join('|')})$`;

/** The dispositions a finding's claim carries (宣称与证据键: `finding`), in the order the projection applies them. */
export const DISPOSITIONS = ['resolves', 'absorbs', 'defers', 'rejects'] as const;

/**
 * Numbers per lease (编号与租约, 大小: how many numbers one `id.lease` takes, by the prefix's busiest
 * day). A segment has exactly this many numbers; more numbers at once are several segments. The
 * guards read it from the spec; tests/ledger/guards.test.ts checks it against the table in
 * metadata.md, which is not a typed table (ADR-0078 decision 23 does not cover it).
 */
export const LEASE_SIZES: Record<string, number> = {
  KD: 10, UD: 10, DD: 10, 'OD-D': 10,
  CD: 10, MD: 5, FD: 5,
  'OD-K': 10, 'OD-C': 10, 'OD-U': 3, 'OD-M': 3, 'OD-F': 3,
  ADR: 1,
};

/**
 * The size of a prefix LEASE_SIZES does not name (the starting values of 编号与租约, 大小): a founded project of the key
 * table leases its finding and decision numbers by them from its founding on, with no change here and no reinstall
 * (ledger/spec-json.ts leaseSizesOf).
 */
export const LEASE_STARTS = { finding: 5, decision: 3 } as const;

/**
 * Prefixes no one project holds (编号与租约; OD-D301 question 2): the project session of the project
 * that writes an ADR leases one number online when it needs it (no lease ahead, no top-up, no
 * return), and the number goes under that project, as the lease event's `project`. Leased only while
 * every project of SHARED_PREFIX_PROJECTS reads 台账 (ADR-0076 decision 7).
 */
export const SHARED_PREFIXES: readonly string[] = ['ADR'];

/**
 * The projects whose rows of the effectivity table decide where the numbers of a shared prefix come
 * from (编号与租约, 下限): all of them in 台账, from the ledger, for every project; one of them not, or
 * rolled back, in git, for every project (OD-D331). These five and no other (OD-D661): a project that
 * joins later is not waited for, and while it has not cut over or is rolled back, koine's project
 * session leases an ADR number for it. The one definition; sharedInGit (spec.ts) reads it.
 */
export const SHARED_PREFIX_PROJECTS: readonly string[] = ['koine', 'kalyx', 'kosmo', 'kyto', 'krepi'];

/**
 * The shape of each project's answer number (metadata.md 负责人的回答文件, 何时、放在哪里): krepi, kyto and
 * krino count (`krepi-<n>`), kalyx, kosmo and koine write a UTC time to the minute or the second
 * (`koine-20261222T0623Z`), and so does every project this table does not name (answerNumber). The one
 * table, read for the reconciler's basis (hasDecisionBasis in guards.ts: the project's own) and for a finding
 * event's `basis` (ledger/spec-json.ts: any of these and of the founded projects); JavaScript and Python read
 * the shapes alike.
 */
const COUNT = '[0-9]+';
const UTC_TIME = '[0-9]{8}T[0-9]{4}(?:[0-9]{2})?Z';
export const ANSWER_NUMBERS: Record<string, string> = {
  krepi: `krepi-${COUNT}`,
  kyto: `kyto-${COUNT}`,
  krino: `krino-${COUNT}`,
  kalyx: `kalyx-${UTC_TIME}`,
  kosmo: `kosmo-${UTC_TIME}`,
  koine: `koine-${UTC_TIME}`,
};
/** The shape of a project's answer number: ANSWER_NUMBERS', else its key and a UTC time. */
export const answerNumber = (project: string): string => (Object.hasOwn(ANSWER_NUMBERS, project) ? ANSWER_NUMBERS[project] : `${project}-${UTC_TIME}`);
/** The shape of the number an answer of the project is cited by: its own, or a signed answer's, which is a UTC time to the second in every project. */
export const citedAnswer = (project: string): string => `(?:${answerNumber(project)}|${project}-[0-9]{8}T[0-9]{6}Z)`;
/** Any project's answer number, whatever its key: what the server's form reads (ledger/spec-json.ts serverSpec). */
export const ANY_ANSWER_NUMBER = `[a-z][a-z0-9-]*-(?:${COUNT}|${UTC_TIME})`;
/**
 * Any project's decision number, whatever its letter: the server's form, and where a merged record or ADR says a
 * decision is recorded (ledger/reconcile/records.ts): the reconciler may take a founding commit before the agent has
 * read the key table of that commit, and the letter it brings must not be lost there.
 */
export const ANY_DECISION = '^OD-[A-Z][0-9]+$';

/** The events that act on the main group whatever their mode (a cutover, a rollback, a floor). */
export const MAIN_EVENTS: { type: string; fact?: string }[] = [{ type: 'cutover' }, { type: 'rollback' }, { type: 'genesis', fact: 'id.floor' }];

const answerFile = obj({ decision: [shape('decision'), true], record: [str, true] });
const answerFileByPath = obj({ file: [str, true], sha256: [shape('sha256'), true], record: [str, true] });
const range = obj({ from: [pos, true], to: [pos, true] });
/** What the ledger keeps of a signed command: the whole of it, its SHA-256 and which passkey signed it; never the signature, the key or its id (OD-D701). */
const signedCommand = { command: [{ t: 'anyobj' }, true], digest: [shape('sha256'), true], key: [shape('passkey'), true] } as Record<string, [LedgerType, boolean]>;
// The claimed values: the record's keys (ADR-0081); the projection reads only these four, so only
// they have a form. `criteria_others` lists other tasks' criteria as criterion references, and
// `criteria_progress` is keyed by the task's own criterion keys or, for another task's count, by
// criterion references (ADR-0081 decision 9); `result` is the close record's verification result
// (decision 17): ledger/spec-json.ts makes it one of the spec's results other than NOT RUN.
const claimValues: LedgerType = {
  t: 'obj',
  open: true,
  fields: {
    criteria_checked: [list(shape('criterion')), false],
    criteria_others: [list(shape('criterionRef')), false],
    criteria_progress: [{ t: 'map', key: 'progressKey', of: str }, false],
    result: [str, false],
  },
};
const claimBase = { claim: [en(...CLAIMS), true], record: [shape('recordPath'), true], values: [claimValues, true] } as Record<string, [LedgerType, boolean]>;

/** The kinds (事件 种类表, ADR-0080 decision 6); the six finding kinds each have their own form (发现). */
export const KINDS: Record<string, KindDef> = {
  'batch.open': {
    subject: ['task'],
    payload: obj({
      batch: [pos, true],
      criteria: [list(shape('criterion')), true],
      agents: [{ t: 'oneof', of: [
        obj({ writers: [{ t: 'int', min: 0 }, true], reviewers: [{ t: 'int', min: 0 }, true], verifiers: [{ t: 'int', min: 0 }, true] }),
        obj({ total: [pos, true] }),
      ] }, false],
      // Which tiers were set, by role (ADR-0084 decision 16), and the signed command that opens the batch.
      tiers: [obj(Object.fromEntries(ROLES.map(r => [r, [en(...TIERS), false]]))), false],
      command: [shape('command'), false],
    }),
  },
  'batch.phase': {
    subject: ['task'],
    payload: obj({ batch: [pos, true], phase: [en(...PHASES), true], round: [pos, false], edge: [en('out', 'back'), false] }),
  },
  'task.stop': { subject: ['task'], payload: obj({ rule: [pos, true], record: [str, true], until: [str, true] }) },
  'task.resume': { subject: ['task'], payload: obj({ basis: [str, true] }) },
  'task.pause': { subject: ['task'], payload: { t: 'oneof', of: [answerFile, answerFileByPath] } },
  'task.unpause': { subject: ['task'], payload: { t: 'oneof', of: [answerFile, answerFileByPath] } },
  'wait.set': {
    subject: ['task'],
    payload: obj({ reason: [en(...WRITTEN_WAITS), true], criteria: [list(shape('criterion')), true], on: [str, true], until: [str, true] }),
  },
  'wait.clear': {
    subject: ['task'],
    payload: obj({ reason: [en(...WRITTEN_WAITS), true], criteria: [list(shape('criterion')), false], on: [str, false], until: [str, false] }),
  },
  // `stage`: the stage N holds for (DD-233; OD-D295 question 3): the next stage starts from its initial value.
  'slots.set': { subject: ['project'], payload: obj({ slots: [pos, true], decision: [shape('decision'), true], date: [{ t: 'date' }, true], stage: [shape('stage'), true] }) },
  'slot.assign': { subject: ['task'], payload: obj({ decision: [shape('decision'), true] }) },
  'slot.release': { subject: ['task'], payload: obj({ decision: [shape('decision'), true] }) },
  'decision.open': {
    subject: ['decision'],
    payload: obj({
      question: [str, true],
      options: [list(str, 1), true],
      tasks: [list(shape('task')), true],
      criteria: [list(shape('criterionRef')), true],
      asked_by: [str, true],
      // The numbers of the answers of its earlier rounds, where it was asked in several; part of what a signed answer signs.
      earlier: [list(shape('answer'), 1), false],
    }),
  },
  // Transcribed from an answer file, or signed on the site: `number` is then the answer's own.
  'decision.answer': {
    subject: ['decision'],
    payload: { t: 'oneof', of: [
      obj({ answer: [str, true], answered_by: [str, true], file: [str, true], sha256: [shape('sha256'), true] }),
      obj({ answer: [str, true], answered_by: [str, true], number: [shape('signedAnswer'), true], ...signedCommand }),
    ] },
  },
  // The owner's advance or withdrawal, about its own number and not about the task, whose state it does not change; or that
  // an advance is void because the passkey that signed it was revoked before anything was done on it.
  'owner.command': {
    subject: ['command'],
    payload: { t: 'oneof', of: [obj(signedCommand), obj({ digest: signedCommand.digest, key: signedCommand.key, void: [en('key-revoked'), true] })] },
  },
  'id.lease': { subject: ['prefix'], payload: range },
  'id.return': { subject: ['prefix'], payload: range },
  'id.void': { subject: ['prefix'], payload: range },
  // 发现 (metadata.md; ADR-0082 decisions 2, 5, 14): `severity` is one of the table spec's 严重度
  // (ledger/spec-json.ts makes it the enumeration; that a session never writes 未分级 is the guard's),
  // `stage` the stage that registers it (T61: `koine/0.3`), `basis` a decision, an owner's answer by its
  // number, a record or a pull request where the table names them. `to` is one project or a list (一转多), `to_id` the new numbers
  // in the order of `to`, `-` where not yet received (T61).
  'finding.open': {
    subject: ['finding'],
    payload: obj({
      stage: [shape('projectStage'), true],
      date: [{ t: 'date' }, true],
      severity: [str, true],
      origin: [str, true],
      text: [str, true],
      suggestion: [str, true],
      assignees: [list(shape('task')), true],
      from: [shape('finding'), false],
    }),
  },
  'finding.grade': { subject: ['finding'], payload: obj({ severity: [str, true], basis: [str, true] }) },
  'finding.assign': { subject: ['finding'], payload: obj({ assignees: [list(shape('task')), true], basis: [shape('basis'), true] }) },
  'finding.transfer': {
    subject: ['finding'],
    payload: obj({
      to: [{ t: 'oneof', of: [shape('project'), list(shape('project'))] }, true],
      basis: [str, true],
      to_id: [{ t: 'oneof', of: [shape('finding'), list({ t: 'oneof', of: [shape('finding'), en('-')] })] }, false],
    }),
  },
  'finding.reopen': { subject: ['finding'], payload: obj({ assignees: [list(shape('task')), true], decision: [shape('decision'), true] }) },
  'finding.note': { subject: ['finding'], payload: obj({ text: [str, true], basis: [shape('basis'), true] }) },
  'notice.send': {
    subject: ['task', 'project'],
    payload: obj({ to: [list(shape('project'), 1), true], about: [str, true], kind: [en(...NOTICE_KINDS), true] }),
  },
  'notice.ack': { subject: ['project'], payload: obj({ notice: [pos, true], from: [shape('project'), true], summary: [str, true] }) },
  cutover: { subject: ['project'], payload: obj({ stage: [shape('stage'), true], commit: [shape('commit'), true], deadline: [{ t: 'date' }, true] }) },
  rollback: { subject: ['project'], payload: obj({ stage: [shape('stage'), true], commit: [shape('commit'), true] }) },
  // The facts the importer derives (koine/0.3/A05/T02), each with the line it was read from. The one
  // fact this ledger reads itself is `id.floor` (编号与租约 的下限): `value` is { prefix, max }.
  genesis: {
    subject: ['project'],
    payload: { t: 'oneof', of: [
      obj({ fact: [en('id.floor'), true], value: [obj({ prefix: [shape('prefix'), true], max: [{ t: 'int', min: 0 }, true] }), true], source: [shape('location'), true] }),
      obj({ fact: [shape('fact'), true], value: [{ t: 'anyobj' }, true], source: [shape('location'), true] }),
    ] },
  },
  'claim.propose': { subject: ['task', 'finding'], payload: obj({ ...claimBase }) },
  'claim.confirm': { subject: ['task', 'finding'], payload: obj({ ...claimBase, commit: [shape('commit'), true] }) },
  'claim.reject': { subject: ['task', 'finding'], payload: obj({ ...claimBase, reason: [str, true] }) },
  'record.merged': { subject: ['recordPath'], payload: obj({ commit: [shape('commit'), true] }) },
};

/** The envelope (事件的键, ADR-0080 decision 5): what a writer sends; seq, prev and hash are the server's. */
export const ENVELOPE: Record<string, [LedgerType, boolean]> = {
  id: [shape('eventId'), true],
  type: [str, true],
  project: [shape('project'), true],
  subject: [str, true],
  expect: [{ t: 'int', min: 0 }, true],
  mode: [en(...MODES), true],
  source: [en(...SOURCES), true],
  actor: [obj({ session: [en('project', 'task'), true], label: [str, true], role: [en('proof'), false] }), true],
  at: [{ t: 'datetime' }, true],
  payload: [{ t: 'anyobj' }, true],
  note: [{ t: 'str', max: LIMITS.noteChars }, false],
  corrects: [pos, false],
  sig: [shape('sig'), true],
};

/** The server's keys of a stored event. */
export const CHAIN_KEYS = ['seq', 'prev', 'hash'] as const;
export const ZERO_HASH = '0'.repeat(64);

/** The kind definition of a type (only the kinds named; no wildcard). */
export function kindOf(type: string, kinds: Record<string, KindDef> = KINDS): KindDef | undefined {
  return Object.hasOwn(kinds, type) ? kinds[type] : undefined;
}
