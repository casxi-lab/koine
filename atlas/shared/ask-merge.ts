// The question by which a session has the owner approve the merge of one PR at one commit (koine/0.4/A02/T03, design rows 40 and 41). It is written here and nowhere else: the tool makes it
// of the PR, the commit and the reason (launcher/ask-merge.ts), and who has an answer before him reads the three out of it again (verifier/merge.ts, launcher/prompts.ts).

import { type Ask, type Asked, askedOf, ONE } from './ask.ts';

export interface Merge {
  /** In full, `owner/repository#number`. */
  pr: string;
  /** The commit that is approved, all 40 digits. */
  head: string;
  why: string;
}

/** Whose PRs may be asked for. */
export const REPOSITORIES: readonly string[] = ['koine', 'krepi', 'kalyx', 'kosmo', 'kyto', 'krino'].map(r => `casxi-lab/${r}`);
/** The one answer that approves, and the other. */
export const YES = '批准合并', NO = '不合并';
const WHY = 300, ONLY = '只合这个提交', MOVED = '它变了就不合，另外再问', FIXED = [YES, ONLY, MOVED];

const REPOSITORY = '[A-Za-z0-9][A-Za-z0-9-]*/[A-Za-z0-9_][A-Za-z0-9._-]*', PR = `${REPOSITORY}#[1-9][0-9]{0,8}`, COMMIT = '[0-9a-f]{40}';
const whole = (form: string) => (v: unknown): v is string => typeof v === 'string' && new RegExp(`^${form}$`).test(v);
export const isRepository = whole(REPOSITORY), isPull = whole(PR), isCommit = whole(COMMIT);
/** `test`: one more repository (launcher/merge-test.ts). */
export const isListed = (pr: string, test?: string): boolean => [...REPOSITORIES, test].includes(pr.slice(0, pr.indexOf('#')));

/** What is wrong with a reason. With words of the fixed sentence in it the owner could take it for another PR's. */
export const whyWrong = (why: string): string | undefined =>
  why.trim() === '' ? '里没有字' : /[\p{Cc}\p{Zl}\p{Zp}]/u.test(why) ? '要写成一行' : /\p{Cf}/u.test(why) ? '里有看不见的字符' : [...why].length > WHY ? `太长，至多 ${WHY} 个字`
    : FIXED.some(w => why.replace(/[\s\p{DI}\u2800]/gu, '').includes(w)) ? `里有题面固定那一句的字样（${FIXED.join('、')}），换个说法` : undefined;

const before = (pr: string, head: string): string => `${YES} ${pr} 吗？${ONLY}：${head}，${MOVED}。理由：`;
export const askOfMerge = ({ pr, head, why }: Merge): Ask => ({ question: `${before(pr, head)}${why}`, options: [{ label: YES }, { label: NO }], multiple: false });

const READ = new RegExp(`^${before(`(${PR})`, `(${COMMIT})`)}(.*)${ONE}$`);
/** What a question asks to merge, if it is to the letter one that `askOfMerge` makes, whoever has registered it; whether its repository is listed is another matter. */
export function readMerge({ question, options }: Pick<Asked, 'question' | 'options'>): Merge | undefined {
  const [, pr, head, why] = READ.exec(question) ?? [];
  if (why === undefined || whyWrong(why)) return undefined;
  const made = askedOf(askOfMerge({ pr, head, why }), '');
  return made.question === question && JSON.stringify(made.options) === JSON.stringify(options) ? { pr, head, why } : undefined;
}
