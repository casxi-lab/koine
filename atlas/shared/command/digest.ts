// What is hashed of the owner's commands (koine/0.4/A02/T00), with the one SHA-256 browsers and Node both have
// (`globalThis.crypto.subtle`; a page has it over https and on localhost): a command's digest, which is the
// challenge the passkey signs; the digests of the objects a command names; the challenges of an enrolment and
// the fingerprint the owner compares.
//
// A passkey signs a challenge without saying what it is for, so no two uses may share one: a command's text
// starts with `{`, an enrolment's two texts with their own prefix. The page computes each of them itself and
// never signs bytes it was given.

import { jcs } from '../ledger/jcs.ts';
import { commandText, type Command } from './command.ts';
import { commandNumber } from './numbers.ts';

async function sha256(data: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', data));
}

/** The UTF-8 bytes of `s`. An unpaired surrogate has none (TextEncoder would write U+FFFD, and two texts one digest). */
function utf8(s: string): Uint8Array<ArrayBuffer> {
  if (/\p{Surrogate}/u.test(s)) throw new Error('the text holds an unpaired surrogate');
  return new TextEncoder().encode(s);
}

const hex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');

/** Bytes in base64url without padding: how clientDataJSON writes a challenge. */
export const base64url = (b: Uint8Array): string => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/** A command with its text, the SHA-256 of that text in hex and as the passkey's challenge, and its number. */
export interface Identified {
  text: string;
  digest: string;
  challenge: Uint8Array<ArrayBuffer>;
  number: string;
}

/** Throws CommandError when `command` is not one of the format. */
export async function identify(command: Command): Promise<Identified> {
  const text = commandText(command);
  const challenge = await sha256(utf8(text));
  const digest = hex(challenge);
  return { text, digest, challenge, number: commandNumber(command.at, digest) };
}

/** The digest of a brief (说明全文): the `object` of an advance or a dispatch. */
export const briefDigest = async (brief: string): Promise<string> => hex(await sha256(utf8(brief)));

/** A question as the ledger holds it: `earlier`, the numbers of its earlier rounds' answers. */
export interface Question {
  decision: string;
  question: string;
  options: string[];
  earlier: string[];
}

/** The text of a question whose SHA-256 is its digest, the `object` of its answer. */
export const questionText = ({ decision, question, options, earlier }: Question): string => jcs({ decision, question, options, earlier });
export const questionDigest = async (q: Question): Promise<string> => hex(await sha256(utf8(questionText(q))));

/** The challenge of an enrolment's two steps, `create` (the passkey is made) and `try` (it signs once), for the command's random text. */
export const enrolChallenge = (step: 'create' | 'try', random: string): Promise<Uint8Array<ArrayBuffer>> => sha256(utf8(`atlas-enrol/${step}/1\n${random}`));

/** The fingerprint of a passkey: the first 16 hexadecimal digits of the SHA-256 of its public key as the browser's `getPublicKey()` gives it (SubjectPublicKeyInfo, DER). */
export const fingerprint = async (spki: Uint8Array<ArrayBuffer>): Promise<string> => hex(await sha256(spki)).slice(0, 16);
