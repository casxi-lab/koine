// What the owner's signed commands are in the ledger (koine/0.4/A02/T00; koine's docs/governance/metadata.md, 事件): the event
// of each, made from the command alone, so that who hands it over has no say in it. The ledger agent makes it (ledger/agent/)
// and the guard makes it again and compares (guards.ts). The ledger is public: an event holds the command, its SHA-256 and
// the name of the passkey that signed it, and neither the signature nor the brief. That an advance is void (`voidEvent`) the
// verifier says by itself: the owner signed no such thing, and where his commands are counted it is none.

import type { Command } from '../command/command.ts';
import type { Question } from '../command/digest.ts';
import { commandNumber, signedAnswerNumber } from '../command/numbers.ts';
import type { GuardEvent } from './guards.ts';
import type { LedgerEvent } from './projection.ts';

/** The project whose events the withdrawals are that take back a command the ledger does not hold: the ledger's own. */
export const LEDGER_PROJECT = 'koine';

export type OwnerEvent = Pick<GuardEvent, 'type' | 'project' | 'subject' | 'payload'> & { id: string };

/** The ids an owner's events alone may have: a session's event with such an id would be taken for the command. */
export const isOwnerId = (id: string): boolean => id.startsWith('cmd-');

/** The question of a stored `decision.open`; undefined of another event (an imported question cannot be signed). */
export function questionOf(ev: Pick<LedgerEvent, 'type' | 'subject' | 'payload'> | undefined): Question | undefined {
  if (ev?.type !== 'decision.open') return undefined;
  const { question, options, earlier = [] } = ev.payload as { question: string; options: string[]; earlier?: string[] };
  return { decision: ev.subject, question, options, earlier };
}

/** What the ledger's pages show of a signed answer, in one line; the command in the same event has its parts. */
export function answerLine(body: Command['body'], earlier: readonly string[]): string {
  const { chosen, own, note } = body as { chosen: string[]; own?: string; note?: string };
  return [...chosen, ...(own === undefined ? [] : [`自填：${own}`]), ...(note === undefined ? [] : [`备注：${note}`]), ...(earlier.length === 0 ? [] : [`前几轮：${earlier.join('、')}`])].join('；');
}

/**
 * The event of a command. `project`: that of the decision it answers, or of the command it takes back; an advance names its
 * own. `earlier`: the answers of the question's earlier rounds. Its `id` is the command's number, so the same command is
 * stored once, however often it is handed over.
 */
export function ownerEvent(command: Command, of: { digest: string; key: string; project?: string; earlier?: readonly string[] }): OwnerEvent {
  const { target, at, body } = command;
  const { digest, key, project = (target.task ?? target.stage)?.split('/')[0] ?? LEDGER_PROJECT, earlier = [] } = of;
  const id = commandNumber(at, digest), signed = { command: { ...command }, digest, key };
  if (command.kind !== 'answer') return { id, type: 'owner.command', project, subject: id, payload: signed };
  return {
    id, type: 'decision.answer', project, subject: target.decision!,
    payload: { answer: answerLine(body, earlier), answered_by: '负责人', number: signedAnswerNumber(project, at), ...signed },
  };
}

/** The event that says that a stored advance is void: its passkey was revoked before anything was done on it. Nobody signs it. */
export const voidEvent = (of: { number: string; digest: string; key: string; project: string }): OwnerEvent =>
  ({ id: `${of.number}-void`, type: 'owner.command', project: of.project, subject: of.number, payload: { digest: of.digest, key: of.key, void: 'key-revoked' } });
