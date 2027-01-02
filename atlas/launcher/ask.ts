// What a session gives `ask`, and what it is told of it (koine/0.4/A02/T03, design rows 1 to 9): the form of the tool's arguments, and the words, on the
// side of its channel server. What a question may say is in shared/ask.ts, where the ledger's guards have it from too.

import { isInner } from '../ledger/inner.ts';
import { type Ask, AT_ONCE, askedOf, FEWEST, MOST, OPTION, type Problem, problemOf, QUESTION, type Wrong } from '../shared/ask.ts';
import { isObj } from '../shared/ledger/validate.ts';
import type { Became } from './wire.ts';

const KEYS = ['question', 'options', 'multiple', 'recommended', 'criteria'], CRITERION = /^D[1-9][0-9]?$/;
const areOnly = (v: object, ...keys: string[]) => Object.keys(v).every(k => keys.includes(k));
const isText = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '', isTextOrNone = (v: unknown) => v === undefined || isText(v);
/** Whether it has the form of a question, whatever it says. */
export const isAsk = (v: unknown): v is Ask =>
  isObj(v) && areOnly(v, ...KEYS) && typeof v.question === 'string' && typeof v.multiple === 'boolean' && isTextOrNone(v.recommended) && (v.criteria === undefined || (Array.isArray(v.criteria) && v.criteria.every(isText)))
  && Array.isArray(v.options) && v.options.every(o => isObj(o) && areOnly(o, 'label', 'description') && isText(o.label) && isTextOrNone(o.description));

const WRONG: Record<Wrong, string> = {
  long: '太长', newline: '里有换行，写成一行', control: '里有控制字符，去掉', unseen: '里有看不见的字符，或会把文字次序倒过来的字符，去掉', broken: '里有不成对的代理字符，去掉', empty: '里没有字',
  secret: '里有样子像密钥或令牌的一段，去掉：台账是公开的', mail: '里有邮箱，去掉：台账是公开的', path: '里有本机路径，去掉：台账是公开的', host: '里有只在内部用的主机名，去掉：台账是公开的', address: '里有私有网段的 IP 地址，去掉：台账是公开的',
  count: `的选项要 ${FEWEST} 到 ${MOST} 项`, twice: '和前面的一项重复', recommended: '是推荐的，要放在第一项',
};
const wrongSaid = ({ wrong, option }: Problem): string =>
  `${option === undefined ? (wrong === 'count' ? '' : '的题面') : `的第 ${option + 1} 个选项`}${WRONG[wrong]}${wrong === 'long' ? `，至多 ${option === undefined ? QUESTION : OPTION} 个字` : ''}`;

/** What is not right in the arguments of `ask`, for the session of `task`; undefined where it is. */
export function misfitOf({ questions, ...other }: Record<string, unknown>, task: string): string | undefined {
  if (Object.keys(other).length > 0) return `ask 只要一项：questions。没有 ${Object.keys(other).slice(0, 3).map(k => k.slice(0, 20)).join('、')}；是哪个任务、谁问的，由程序认`;
  if (!Array.isArray(questions) || questions.length < 1 || questions.length > AT_ONCE) return `一次问 1 到 ${AT_ONCE} 题`;
  for (const [i, q] of questions.entries()) {
    const nth = `第 ${i + 1} 题`, more = isObj(q) ? Object.keys(q).find(k => !KEYS.includes(k)) : undefined;
    if (more !== undefined) return `${nth}没有 ${more.slice(0, 20)} 这一项，只有 ${KEYS.join('、')}`;
    if (!isAsk(q)) return `${nth}要有 question、options（每项有 label，可带 description）与 multiple（true 或 false）；recommended 写推荐的那一项的 label`;
    if (q.criteria !== undefined && !(new Set(q.criteria).size === q.criteria.length && q.criteria.every(c => CRITERION.test(c)))) return `${nth}的 criteria 只写自己任务的判据键，如 ["D1"]，不重复`;
    const labels = q.options.map(o => o.label), twice = labels.findIndex((l, n) => labels.indexOf(l) < n);
    if (q.recommended !== undefined && !labels.includes(q.recommended)) return `${nth}的 recommended 不是哪一项的 label`;
    const problem = problemOf(askedOf(q, task), isInner) ?? (twice === -1 ? undefined : { wrong: 'twice' as const, option: twice });
    if (problem) return `${nth}${wrongSaid(problem)}`;
  }
  return undefined;
}

/** What is said of the questions that were handed on; `entered`: what is said of an event (channel.ts). */
export function askedSaid(asked: readonly Became[], entered: (w: NonNullable<Became['ledger']>) => string): { text: string; isError: boolean } {
  const isIn = ({ ledger }: Became) => ledger?.is === 'stored' || ledger?.is === 'queued', of = asked.length === 1 ? () => '' : (i: number) => `第 ${i + 1} 题。`;
  const lines = asked[0].number === undefined
    // No number, or nobody knows of one: what there is to say is of them all.
    ? [`${asked.length > 1 && asked.some(a => a.no) ? `第 ${asked.findIndex(a => a.no) + 1} 题。` : ''}${asked[0].ledger ? entered(asked[0].ledger) : '没有写'}`, ...(asked.length > 1 && asked[0].ledger?.is !== 'unknown' ? ['几题都没有登记。'] : [])]
    : asked.map(({ number, ledger }, i) => `${of(i)}${!ledger ? '没有写：前面的一题没有写成' : ledger.is === 'queued' ? `台账：在代理里排着，编号 ${number} 已经留下` : ledger.is === 'unknown' ? `台账：不知道记没记下，不要重问，编号 ${number}` : `${entered(ledger)}${ledger.is === 'stored' ? `，编号 ${number}` : ''}`}`);
  return { text: [...lines, ...(asked.some(isIn) ? ['网站上看得到。停下等回答，不用轮询：他签了就送进来。'] : [])].join('\n'), isError: !asked.every(isIn) };
}

const text = (description: string) => ({ type: 'string', description });
/** The tool, as the session reads of it. */
export const ASK_TOOL = {
  name: 'ask',
  description: '问负责人：一次 1 到 4 题，登进台账，他在网站上签名回答，回答会送进来。题面与选项会公开，密钥、邮箱、本机路径、内网地址不要写。程序只认得出这几样，项目定为不公开的（采购的单价、序列号、私有仓库里的内容等）查不出来，自己不要写；要他看细节的，写成项目组工件目录里的文件，题面写从那个目录起的相对路径，绝对路径不收。他没看过任务的细节，背景写进题面。要他批准合并 PR 的，用 ask_merge；要他授权别的事的，写清楚要做的那一件。问完就停下等，不要轮询。只由主会话调用，派出的代理不用。',
  inputSchema: {
    type: 'object',
    properties: {
      questions: {
        type: 'array', minItems: 1, maxItems: AT_ONCE,
        items: {
          type: 'object',
          properties: {
            question: text(`题面，一行，至多 ${QUESTION} 个字`),
            options: {
              type: 'array', minItems: FEWEST, maxItems: MOST, description: `选项，连说明每项至多 ${OPTION} 个字。自填与备注网站上都有，不用写`,
              items: { type: 'object', properties: { label: text('名称'), description: text('说明') }, required: ['label'], additionalProperties: false },
            },
            multiple: { type: 'boolean', description: '可以选几项写 true，只选一项写 false' },
            recommended: text('推荐哪一项，照它的 label 写；要放在第一项。没有推荐的不写'),
            criteria: { type: 'array', items: { type: 'string' }, description: '关系到自己任务的哪几条判据，如 ["D1"]；没有的不写' },
          },
          required: ['question', 'options', 'multiple'],
          additionalProperties: false,
        },
      },
    },
    required: ['questions'],
    additionalProperties: false,
  },
};
