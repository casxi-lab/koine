// The words that go between the owner's site and a session (koine/0.4/A02/T02, design rows 6, 18 and 19): how a text of somebody's is
// marked before it is put into a session, and what a session may write for the site. The launcher, a session's channel server and
// the verifier go by this one file.

/** Whatever some program ends a line at: CR with LF as one, LF, CR, VT, FF, NEL, LS and PS. */
const ENDS = /\r\n|[\n\r\v\f\u0085\u2028\u2029]/;

/**
 * A text as a session is given it, each line with a mark before it that the sentence above it speaks of. A tag that somebody writes in it, in whatever way,
 * so stands within a quotation: for that no list of ways is kept, and no character is changed.
 */
export const quoted = (text: string): string => text.split(ENDS).map(l => `| ${l}`).join('\n');

/** The longest answer to a message and the longest notice to another session, in characters, and how many lines either may have. */
export const REPLY = 4000, NOTICE = 2000, LINES = 200;

/**
 * Keys and tokens that are known by how they look: those that the collector of the sessions hides (deploy/atlas_sessions/mask.py), and one
 * more of Google's. What looks like none of these is not found: atlas/README.md says so.
 */
const SECRETS = [
  /(?<![A-Za-z0-9])(?:gh[a-z]_\w{16,}|github_pat_\w{16,})/, // GitHub
  /(?<![A-Za-z0-9])sk-[\w-]{16,}/, // Anthropic, OpenAI
  /(?<![A-Za-z0-9])[rs]k_(?:live|test)_[A-Za-z0-9]{16,}/, // Stripe
  /(?<![A-Za-z0-9])(?:glpat-[\w-]{16,}|(?:npm|hf)_[A-Za-z0-9]{16,})/, // GitLab, npm, Hugging Face
  /(?<![A-Za-z0-9])(?:AIza[\w-]{30,}|ya29\.[\w-]{16,}|GOCSPX-[\w-]{16,})/, // Google
  /(?<![A-Za-z0-9])A[KS]IA[A-Z0-9]{12,}/, // AWS
  /(?<![A-Za-z0-9])(?:xox[a-z]|xapp)-[\w-]{10,}/, // Slack
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY/,
  /(?<![\w-])eyJ[\w-]{8,}\.[\w-]{8,}/, // a JWT
  /(?<![A-Za-z0-9])bearer\s+[\w.~+/=-]{16,}/i, /authorization["']?\s*[:=,]\s*["']?basic\s+\S/i,
];

/** Why a text of a session's is not taken. */
export type Unfit = 'long' | 'lines' | 'control' | 'unseen' | 'broken' | 'secret';

/** Why a text that a session wrote is not one for the site, which it may be in `most` characters; undefined when it is. */
export function unfit(text: string, most: number): Unfit | undefined {
  if (/\p{Surrogate}/u.test(text)) return 'broken';
  if (/[^\P{Cc}\n\t]/u.test(text)) return 'control';
  // Among them those that turn round the order in which the rest is shown.
  if (/\p{Cf}/u.test(text)) return 'unseen';
  if ([...text].length > most) return 'long';
  if (text.split(ENDS).length > LINES) return 'lines';
  return SECRETS.some(s => s.test(text)) ? 'secret' : undefined;
}
