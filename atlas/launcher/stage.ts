// What a session reports with `stage` of how far its batch is (koine/0.4/A02/T02, design rows 58 to 74; the eight phases are those of
// progress/data/koine-0.4/a02-t02-phases.tsv), and the event of the ledger that says it. All of it has a fixed form, with an end to each part:
// no word of a session's gets into the ledger by it, and `basis` is put into the event's `note` by the program. Whether the
// numbers are right, which batch is open and what was signed, the ledger's guards say, and nothing here does.

import { answerNumberProblem, commandNumberProblem } from '../shared/command/numbers.ts';
import { PHASES, ROLES, TIERS } from '../shared/ledger/kinds.ts';
import { isObj } from '../shared/ledger/validate.ts';
import type { Draft } from './wire.ts';

export type Phase = (typeof PHASES)[number];
type Role = (typeof ROLES)[number];
export interface Stage {
  batch: number;
  phase: Phase;
  /** Of `review` and `verifying`: which round, and whether the agents are sent out or are back. */
  round?: number;
  edge?: 'out' | 'back';
  /** Of `opened`, as the rest: the criteria of the batch, how many agents it is to have and in which tiers, and by what. */
  criteria?: string[];
  agents?: Record<Role, number>;
  tiers?: Partial<Record<Role, string>>;
  /** The number of an answer of the owner's, or of a decision. */
  basis?: string;
  /** The signed command that opens the batch. */
  command?: string;
}

/** The greatest batch, round or number of agents, and how many criteria a batch may have. */
export const MOST = 99, CRITERIA = 30;
const OPENS = ['criteria', 'agents', 'tiers', 'basis', 'command'], ROUNDS = ['round', 'edge'], ROUNDED = ['review', 'verifying'];
const CRITERION = /^D[1-9][0-9]?$/, DECISION = /^OD-[A-Z][0-9]{2,5}$/;
const isCount = (v: unknown, least = 1): boolean => Number.isInteger(v) && (v as number) >= least && (v as number) <= MOST;
/** `koine-20270101T0221Z` or `krepi-677`, as each of the projects numbers its answers, or `OD-D727`. A count has no end of its own. */
const isBasis = (v: unknown, projects: readonly string[]): boolean => typeof v === 'string' && v.length <= 32 && (DECISION.test(v) || answerNumberProblem(v, projects) === undefined);
const ofRoles = (v: unknown, fits: (x: unknown) => boolean): v is object => isObj(v) && Object.entries(v).every(([role, x]) => (ROLES as readonly string[]).includes(role) && fits(x));

/** What is not right in a report, for the session that made it; undefined where it is. `projects`: those that there are. */
export function misfitOf(s: Record<string, unknown>, projects: readonly string[]): string | undefined {
  const { batch, phase, criteria, agents, tiers } = s, others = Object.keys(s).filter(k => s[k] !== undefined && !['batch', 'phase', ...ROUNDS, ...OPENS].includes(k));
  if (others.length > 0) return `stage 没有 ${others.slice(0, 3).map(k => k.slice(0, 20)).join('、')} 这样的参数，只有 batch、phase、${[...ROUNDS, ...OPENS].join('、')}。是哪个任务由程序认`;
  if (!isCount(batch)) return `batch 是第几批，要写 1 到 ${MOST} 的整数`;
  if (typeof phase !== 'string' || !(PHASES as readonly string[]).includes(phase)) return `phase 只有 ${PHASES.join('、')}`;
  const has = (keys: readonly string[]) => keys.filter(k => s[k] !== undefined), isRounded = ROUNDED.includes(phase), isOpening = phase === 'opened';
  if (!isOpening && has(OPENS).length > 0) return `${has(OPENS).join('、')} 只在开批（phase 是 opened）时写`;
  if (!isRounded && has(ROUNDS).length > 0) return `${has(ROUNDS).join('、')} 只与 review、verifying 一起写`;
  if (isRounded && !isCount(s.round)) return `${phase} 要写 round：第几轮，1 到 ${MOST} 的整数`;
  if (isRounded && s.edge !== 'out' && s.edge !== 'back') return `${phase} 要写 edge：派出写 out，收回写 back`;
  if (!isOpening) return undefined;
  if (!Array.isArray(criteria) || criteria.length > CRITERIA || new Set(criteria).size !== criteria.length || !criteria.every(c => typeof c === 'string' && CRITERION.test(c))) return `开批要写 criteria：这一批要勾的判据，如 ["D1","D2"]，至多 ${CRITERIA} 个，不重复`;
  if (!ofRoles(agents, n => isCount(n, 0)) || Object.keys(agents).length !== ROLES.length) return `开批要写 agents：${ROLES.join('、')} 三个数，0 到 ${MOST}`;
  if (tiers !== undefined && !ofRoles(tiers, t => (TIERS as readonly unknown[]).includes(t))) return `tiers 是 ${ROLES.join('、')} 各是哪一档：${TIERS.join('、')}`;
  if (!isBasis(s.basis, projects)) return '开批要写 basis：依据的回答编号（如 koine-20270101T0221Z、krepi-677，照那个项目的编法），或决定编号（如 OD-D727），只写编号';
  if (s.command !== undefined && commandNumberProblem(s.command) !== undefined) return 'command 是签名的那条开批命令的编号（cmd-…）；不是照它开的，不写';
  return undefined;
}

const NOTE = '依据：';
export const isStage = (type: string): boolean => type === 'batch.open' || type === 'batch.phase';
/** The event of a report in which nothing is wrong. */
export function draftOf(id: string, task: string, { phase, basis, batch, ...more }: Stage): Draft {
  const payload = Object.fromEntries(Object.entries({ batch, ...(phase !== 'opened' && { phase }), ...more }).filter(([, v]) => v !== undefined));
  return phase === 'opened' ? { id, type: 'batch.open', subject: task, payload, note: `${NOTE}${basis}` } : { id, type: 'batch.phase', subject: task, payload };
}
/** What such an event reports; undefined where it is not one that `draftOf` makes. */
export function stageOf({ type, payload, note }: Pick<Draft, 'type' | 'payload' | 'note'>, projects: readonly string[]): Stage | undefined {
  const s = type === 'batch.open' ? { ...payload, phase: 'opened', basis: typeof note === 'string' && note.startsWith(NOTE) ? note.slice(NOTE.length) : undefined } : payload;
  const isOther = type === 'batch.open' ? Object.hasOwn(payload, 'phase') || Object.hasOwn(payload, 'basis') : note !== undefined || s.phase === 'opened';
  return isOther || misfitOf(s, projects) !== undefined ? undefined : (s as unknown as Stage);
}
