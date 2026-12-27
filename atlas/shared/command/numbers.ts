// The numbers by which records and the ledger cite an owner's answer and a signed command (ADR-0122;
// koine's docs/governance/metadata.md, 回答与命令的引用): their shapes, and the ones a command gives itself.
// One definition for the gate on records (extractor/record-gate.ts), `record new` (ledger/write/record.ts)
// and the verifier (verifier/). Only the shape is judged here: whether the ledger holds the number is the
// reader's of the ledger.

import { answerNumber } from '../ledger/kinds.ts';
import { validDateTime } from '../ledger/validate.ts';

const MOMENT = /^([0-9]{4})([0-9]{2})([0-9]{2})T([0-9]{2})([0-9]{2})([0-9]{2})?Z$/;

/** Whether `s` is a UTC moment that exists, written `20270115T083012Z` or, to the minute, `20270115T0830Z`. */
function realMoment(s: string): boolean {
  const m = MOMENT.exec(s);
  return !!m && validDateTime(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] ?? '00'}Z`);
}

const shown = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v));

/**
 * Why `v` is not an answer number (undefined when it is one). `projects`: the keys of the project key table.
 * A transcribed answer has the project's own sequence (answerNumber: a count for krepi, kyto and krino, a UTC
 * moment to the minute or the second for the others); a signed one is a moment to the second in every project.
 */
export function answerNumberProblem(v: unknown, projects: readonly string[]): string | undefined {
  const s = shown(v);
  const cut = s.lastIndexOf('-');
  const [project, rest] = [s.slice(0, Math.max(cut, 0)), s.slice(cut + 1)];
  if (typeof v !== 'string' || !projects.includes(project)) return `${s} is not an answer number (a project key, - and that project's sequence)`;
  if (!new RegExp(`^(?:${answerNumber(project)}|${project}-[0-9]{8}T[0-9]{6}Z)$`).test(s)) return `${s} is not an answer number of ${project}`;
  return /^[0-9]+$/.test(rest) || realMoment(rest) ? undefined : `${s} names a moment that does not exist`;
}

/** Why `v` is not a command number (undefined when it is one). */
export function commandNumberProblem(v: unknown): string | undefined {
  const m = typeof v === 'string' ? /^cmd-([0-9]{8}T[0-9]{6}Z)-[0-9a-f]{8}$/.exec(v) : null;
  if (!m) return `${shown(v)} is not a command number (cmd-, the UTC moment to the second, - and 8 lowercase hexadecimal digits)`;
  return realMoment(m[1]) ? undefined : `${shown(v)} names a moment that does not exist`;
}

/**
 * Why `v` is not a value of a record's key `answers` or `commands`: a list that is not empty, of such numbers, none
 * twice. The order is not judged.
 */
export function numberListProblem(key: 'answers' | 'commands', v: unknown, projects: readonly string[]): string | undefined {
  if (!Array.isArray(v) || v.length === 0) return 'must be a non-empty list';
  for (const x of v) {
    const why = key === 'answers' ? answerNumberProblem(x, projects) : commandNumberProblem(x);
    if (why) return why;
  }
  return new Set(v).size === v.length ? undefined : 'lists an entry twice';
}

const compact = (at: string) => at.replace(/[-:]/g, '');

/** The number of a command issued `at` (`2027-01-15T08:30:12Z`) whose text has the SHA-256 `digest`: a name, 32 bits of it; what decides is the whole digest. */
export const commandNumber = (at: string, digest: string): string => `cmd-${compact(at)}-${digest.slice(0, 8)}`;

/** The number of the answer a command issued `at` gives to a question of `project`. */
export const signedAnswerNumber = (project: string, at: string): string => `${project}-${compact(at)}`;
