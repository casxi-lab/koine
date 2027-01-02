// The owner's commands as the page 命令 has them (koine/0.4/A02/T00 D1, D3, D4): what can be signed now, the command each
// makes, and what is said of those that were sent. Pure functions of the bundle, the live channel and the server's list.
// A command is made here once, whole, and both shown and signed from that: nothing is worked out again after the owner has
// read it. What a command may be is shared/command's, what can be done of a task shared/ledger/advance.ts's.

import { COMMAND_FORMAT, commandText, readCommand, type Command } from '../../shared/command/command.ts';
import { base64url, briefDigest, questionDigest, type Question } from '../../shared/command/digest.ts';
import { HERE, type Reason } from '../../shared/command/reasons.ts';
import { ANTIGRAVITY, type Rule, type Stage } from '../../shared/command/stages.ts';
import { normRepo } from '../../shared/ids.ts';
import { OTHER_NAME, otherBrief, type Other } from '../../shared/ledger/other.ts';
import { actionText, advanceBrief, defaultCrew, noteText, ROLE_NAME, ROLES, type Action, type Crew, type Role } from '../../shared/ledger/advance.ts';
import type { EntityId } from '../../shared/model.ts';
import type { Atlas } from '../data/atlas.ts';
import type { LiveState } from '../data/live.ts';
import { signedFor } from './acts.ts';
import { answerSaid, isOver, isUnledgered, ruleOf, stageSaid } from './stages.ts';
import { askerOf, lastEvent, namedBy, projectOf, stagesOf, timeOf, type BoardLive } from './steps.ts';
import { advanceInput, otherInput } from './task.ts';

// --- whether anything can be signed -------------------------------------------------------------

/** The topic `commands` of the live channel (deploy/atlas_server/commands.py). */
export interface CommandsTopic {
  open: boolean;
  why?: string;
  /** Not open, but a withdrawal is taken: the Mac is away or has stopped. */
  withdraw?: true;
  /** When the verifier last asked, once it is silent. */
  last?: string;
  halt?: string;
  waiting: number;
  /** `change` is another at each change of the command, also where its status stays: a page that sees another value reads the list. */
  recent: [number: string, status: string | null, change?: number][];
  /** Another value whenever there is something new of the notices between the sessions; none, there are none. */
  notices?: unknown[];
}

/**
 * Why nothing can be signed now, or with `withdraw` nothing but a withdrawal: the server takes it (`now`), or it stays in this
 * browser until the server does (`later`). `help`: what the page offers besides the words.
 */
export interface Shut { title: string; text: string; help?: 'login' | 'reload'; withdraw?: 'now' | 'later' }

const HALT: Readonly<Record<string, string>> = {
  'write-failed': '它的记录写不进磁盘了，多半是磁盘满了。在 Mac 上腾出空间，再重新启动验签器。',
  'files-damaged': '它的记录文件坏了。先不要删改，让会话照安装说明查看；查清之前它不取命令。',
  'files-missing': '它的记录文件少了。先不要重建，让会话照安装说明查看；查清之前它不取命令。',
  'files-old': '它的记录与台账对不上，多半是换成了旧的一份：台账里有它没有的命令，或有它不知道的作废。让会话照安装说明查看；查清之前它不取命令。',
  recovering: '它的记录在恢复，还没有做完：你要逐把看过通行密钥。在 Mac 的终端里把恢复命令（recover）再跑一次，做到最后，再启动验签器；做完之前它不取命令。',
  clock: 'Mac 的钟比上一条记录还早。把钟校准，它会自己恢复；钟是对的，就在 Mac 上运行 resume-clock。',
};

const SHUT: Readonly<Record<string, Shut>> = {
  unknown: { title: 'Mac 还没有来取过命令', text: '站点刚重新启动。Mac 上的验签器一般一分钟内就会来，来了这里自己打开。' },
  'no-key': { title: '还没有登记通行密钥', text: '在 Mac 上运行登记命令，再用内部域名打开这一页，照“登记通行密钥”做。' },
  unusable: { title: '站点存不了命令', text: '存命令的文件坏了，或磁盘写不进去。文件会原样留着，让会话去看。' },
};

/** Why nothing, or only a withdrawal, can be signed, or undefined. `supported`: whether the browser has passkeys; `known`: whether this one has read which count. */
export function shutOf(live: Pick<LiveState, 'phase' | 'stale' | 'topics'>, supported: boolean, known: boolean, when: (t: string) => string): Shut | undefined {
  // Whatever keeps a command from going out, a passkey signs a withdrawal all the same, and that goes before what it takes back
  // once anything can be sent.
  const later = supported && known && !live.stale ? { withdraw: 'later' as const } : {};
  if (live.phase === 'expired') return { title: '登录过期了', text: '重新登录后再签。', help: 'login', ...later };
  if (live.phase === 'retrying') return { title: '连不上站点', text: '连上之后这里自己打开。', ...later };
  if (live.stale) return { title: '这一页是旧的', text: '站点已经更新，刷新后再签。', help: 'reload' };
  const topic = live.topics.commands as CommandsTopic | undefined;
  if (!topic) return { title: '站点还没有开命令', text: '服务端没有配验签器的口令。' };
  if (!topic.open) {
    // The owner need not wait for the Mac to think better of a command: by then the Mac has it.
    const back = supported && topic.withdraw ? { withdraw: 'now' as const } : topic.why === 'no-key' ? {} : later;
    if (topic.why === 'silent') return { title: 'Mac 没有来取命令', text: `最后一次是 ${when(topic.last ?? '')}。Mac 睡了、断了网，或验签器停了；它再来时这里自己打开。`, ...back };
    if (topic.why === 'halted') return { title: 'Mac 停收了命令', text: HALT[topic.halt ?? ''] ?? `验签器给的原因是 ${topic.halt}。让会话去看。`, ...back };
    return { ...(SHUT[topic.why ?? ''] ?? { title: '现在不收命令', text: `站点给的原因是 ${topic.why}。让会话去看。` }), ...back };
  }
  return supported ? undefined : { title: '这个浏览器没有通行密钥', text: '换 Safari 或 Chrome 打开这一页。' };
}

// --- what can be signed --------------------------------------------------------------------------

/** A step of a task, or a stage's gate, that the owner can have done. */
export interface AdvanceStep {
  /** The task, or `koine/0.4` of a gate. */
  subject: string;
  target: Command['target'];
  /** What the next step is, or one of what can be done besides it. */
  action: Action | Other;
  batch?: number;
  /** `开第 3 批`. */
  button: string;
  title: string;
  /** What he has to write himself, for the text says nothing else of it. */
  asks?: string;
  /** The agents to suggest, for a start and a new batch. */
  crew?: Crew;
  /** The last event of the task: once there is another, the text is of a state that has passed. */
  last: number;
  basis: { seq: number; commit: string };
  /** The full text for the session, with these agents, and at its end what the owner adds; `workspace`: where a start opens one, for in the Antigravity App it is told that. */
  brief(crew?: Crew, note?: string, workspace?: string): string;
}

/** What can be done now, by project and in the order of the plans. */
export function advanceSteps(atlas: Atlas, live: BoardLive): AdvanceStep[] {
  const commit = atlas.core.repos.find(p => p.key === normRepo('koine'))?.head ?? '';
  const out: AdvanceStep[] = [];
  for (const s of stagesOf(atlas, live)) {
    const stage = `${s.project}/${s.stage}`;
    for (const { id } of s.plan.tasks) {
      const { advance, input } = advanceInput(atlas, live, id) ?? {};
      if (!advance?.action || !input) continue;
      const { action, step } = advance;
      const gate = action === 'gate';
      if (gate && out.some(x => x.subject === stage)) continue; // each of the stage's tasks, all closed, says so
      out.push({
        subject: gate ? stage : id, target: gate ? { stage } : { task: id }, action, button: actionText(advance), title: gate ? `${s.project} ${s.stage}` : input.title,
        ...(action === 'open-batch' ? { batch: step.batch! } : {}),
        ...(action === 'start' || action === 'open-batch' ? { crew: defaultCrew(s.project, input.last) } : {}),
        last: live.projection!.groups.main.tasks[id]?.seq ?? 0, basis: { seq: input.seq, commit },
        brief: (crew, note, workspace) => advanceBrief(advance, { ...input, crew, note: noteText(note ?? ''), workspace }),
      });
    }
  }
  return out;
}

/** What can be done of a task besides its next step. Those of a whole stage are its session's, and no page gives them. */
export function otherSteps(atlas: Atlas, live: BoardLive, id: EntityId): AdvanceStep[] {
  const { can, input } = otherInput(atlas, live, id) ?? { can: [], input: undefined };
  const commit = atlas.core.repos.find(p => p.key === normRepo('koine'))?.head ?? '', last = live.projection?.groups.main.tasks[id]?.seq ?? 0;
  return can.map(action => ({
    subject: id, target: { task: id }, action, button: OTHER_NAME[action], title: input!.title, ...(action === 'plan-change' ? { asks: '写改什么' } : {}),
    last, basis: { seq: input!.seq, commit }, brief: (_, note) => otherBrief(action, { ...input!, note: noteText(note ?? '') }),
  }));
}
const isOther = (action: string): action is Other => Object.hasOwn(OTHER_NAME, action);
/** The same step as it can be done now, if it still can: of the steps of all tasks, or of what can be done besides. */
export const stepNow = (atlas: Atlas, live: BoardLive, steps: readonly AdvanceStep[], { subject, action }: Pick<AdvanceStep, 'subject' | 'action'>): AdvanceStep | undefined =>
  (isOther(action) ? otherSteps(atlas, live, subject).find(s => s.action === action) : steps.find(s => s.subject === subject));

/** As `aboutOf` has it of a command that asks for this step. */
export const stepAbout = (s: AdvanceStep): string => commandTitle({ kind: 'advance', target: s.target, body: { action: s.action, batch: s.batch } } as unknown as Command);

/** What can be done, in the words of the board: `可以开第 3 批`; `paused`: he has told the task to pause. */
export function stepWord({ action, button }: Pick<AdvanceStep, 'action' | 'button'>, paused = false): string {
  return paused ? '先停一下' : action === 'write-stop' ? '要写停止记录' : action === 'close' ? '可以关闭' : action === 'gate' ? '可以过阶段门' : `可以${button}`;
}

/** The agents in one line as they will be signed, `写作 1 强、复核 2 中、核对 0`, nobody without a tier; and whether the owner has set any of it. */
export function crewLine(suggested: Crew, { agents, tiers }: Pick<Crew, 'agents' | 'tiers'>): { text: string; changed: boolean } {
  const other = (r: Role) => agents[r] !== suggested.agents[r] || (agents[r] > 0 && tiers[r] !== suggested.tiers[r]);
  return {
    text: ROLES.map(r => `${ROLE_NAME[r]} ${agents[r]}${agents[r] > 0 ? ` ${tiers[r]}` : ''}`).join('、'),
    changed: ROLES.some(other),
  };
}

/**
 * What the card of a question has beside its words: its project, the tasks it is about, the one whose session has asked it, and when it was registered, which
 * the ledger's projection does not have. That is the bundle's, and of a question that is newer the event's that asked it.
 * What nothing says is left out; the question itself is the server's, and is there whatever is not known here.
 */
export function questionAbout(atlas: Atlas, live: Pick<BoardLive, 'projection' | 'spec' | 'recent'>, id: string): { project?: string; tasks: EntityId[]; at?: string; by?: EntityId } {
  const known = atlas.getAs(id, 'owner-decision'), g = live.projection?.groups.main;
  const project = known?.project ?? projectOf(live, id), at = known?.addedIn?.t ?? timeOf(live.recent, lastEvent(live.recent, id, e => e.type === 'decision.open' && !e.corrects)?.seq);
  const by = askerOf(live.recent, id);
  return { ...(project ? { project } : {}), tasks: g && Object.hasOwn(g.decisions, id) ? namedBy(atlas, g, id) : known?.tasks ?? [], ...(at ? { at } : {}), ...(by ? { by } : {}) };
}

/** The agents as the owner has set them; the basis says so where they are not what was suggested. */
export function crewSet(suggested: Crew, agents: Crew['agents'], tiers: Crew['tiers']): Crew {
  const same = (part: 'agents' | 'tiers') => ROLES.every(r => suggested[part][r] === { agents, tiers }[part][r] || (part === 'tiers' && agents[r] === 0));
  return { agents, tiers, basis: { agents: same('agents') ? suggested.basis.agents : '负责人签名时定', tiers: same('tiers') ? suggested.basis.tiers : '负责人签名时定' } };
}

/** What a command says, less when it is signed; `brief`: the text sent beside it. */
export interface Draft { command: Omit<Command, 'at' | 'nonce'>; brief?: string }

export async function advanceDraft(s: AdvanceStep, crew: Crew | undefined, note?: string): Promise<Draft> {
  const brief = s.brief(crew, note);
  const tiers = crew && Object.fromEntries(ROLES.filter(r => crew.agents[r] > 0).map(r => [r, crew.tiers[r]]));
  return {
    brief,
    command: {
      format: COMMAND_FORMAT, kind: 'advance', target: s.target, object: await briefDigest(brief),
      body: { action: s.action, ...(s.batch === undefined ? {} : { batch: s.batch }), ...(crew ? { agents: { ...crew.agents }, tiers } : {}), basis: s.basis },
    },
  };
}

/** The only workspace that the launcher's config has (deploy/launcher/config.sample.json); which directory it is stays on the Mac. */
const WORKSPACE = 'shared';
/** A start where a launcher carries it out: it names the account, which is one of the Antigravity App where that is the `workspace`. The model and its effort are those of the Mac's config. */
export async function dispatchDraft(s: AdvanceStep, account: number, crew: Crew | undefined, note?: string, workspace = WORKSPACE): Promise<Draft> {
  const brief = s.brief(crew, note, workspace);
  return { brief, command: { format: COMMAND_FORMAT, kind: 'dispatch', target: s.target, object: await briefDigest(brief), account, body: { workspace } } };
}

/** What is done to a session of the launcher's, or told to it: `about` is its first eight characters, or the task. */
export type Act = 'pause' | 'resume' | 'stop' | 'restart';
export const actDraft = (kind: Act, about: string): Draft => ({ command: { format: COMMAND_FORMAT, kind, target: kind === 'stop' || kind === 'restart' ? { session: about } : { task: about }, body: {} } });

export async function answerDraft(q: Question, a: { chosen: string[]; own: string; note: string }): Promise<Draft> {
  const own = a.own.trim(), note = a.note.trim();
  return {
    command: {
      format: COMMAND_FORMAT, kind: 'answer', target: { decision: q.decision }, object: await questionDigest(q),
      // In the order of the question, whatever they were ticked in.
      body: { chosen: q.options.filter(o => a.chosen.includes(o)), ...(own ? { own } : {}), ...(note ? { note } : {}) },
    },
  };
}

export const withdrawDraft = ({ number, digest }: Pick<Row, 'number' | 'digest'>): Draft => ({ command: { format: COMMAND_FORMAT, kind: 'withdraw', target: { command: number }, object: digest, body: {} } });

/** The command of a draft, signed at `now`. */
export const commandOf = (d: Draft, now: number, random: Uint8Array): Command => ({ ...d.command, at: new Date(now).toISOString().replace(/\.\d+Z$/, 'Z'), nonce: base64url(random) }) as Command;

/** Why a line the owner writes cannot be signed (`wrong`), or what he should know of it. */
export function lineNote(text: string): { wrong: boolean; text: string } | undefined {
  if (/[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(text.trim())) return { wrong: true, text: '只能写一行：去掉换行。' };
  const over = [...text.trim()].length - 1000;
  if (over > 0) return { wrong: true, text: `多了 ${over} 个字，至多 1000 个。` };
  if (/\||\]\((?![a-z]+:)/.test(text)) return { wrong: false, text: '有竖线或相对链接：会当普通的字显示，不成表格，也不成链接。' };
  return undefined;
}

const NOTE_MOST = 1000, MESSAGE_MOST = 2000;
/** What there is to say of what the owner adds to a full text: `wrong`, it cannot be signed. */
export function noteSaid(text: string, most = NOTE_MOST): { wrong: boolean; text: string } | undefined {
  const note = noteText(text), over = [...note].length - most, unseen = pieces(note).filter(p => typeof p !== 'string').length;
  if (over > 0) return { wrong: true, text: `多了 ${over} 个字，至多 ${most} 个。` };
  return unseen > 0 ? { wrong: false, text: `有 ${unseen} 个不显示的字符，下面把它们标出来了。` } : undefined;
}

/** A message to a session of the launcher's, by its first eight characters. */
export const messageDraft = (session: string, text: string): Draft => ({ command: { format: COMMAND_FORMAT, kind: 'message', target: { session }, body: { text: noteText(text) } } });
/** What there is to say of it, as `noteSaid` has it; what no command may have is said before it is to be signed. */
export function messageNote(text: string): ReturnType<typeof noteSaid> {
  const said = noteSaid(text, MESSAGE_MOST);
  if (said?.wrong || noteText(text) === '') return said;
  try {
    commandText(commandOf(messageDraft('00000000', text), 0, new Uint8Array(16)));
    return said;
  } catch {
    return { wrong: true, text: '有命令里不能有的字符，去掉再签。' };
  }
}
/** Of a message that is nothing but a word to stop: that is done by a button, and at once. */
export const stopNote = (text: string): string | undefined =>
  /^(?:请|先|快|马上|立刻)*(?:暂停|停)(?:止|下|下来|一下|掉|吧|了)*[。.!！]*$|^stop[.!]*$/iu.test(noteText(text)) ? '要停它，用“停止”或“先停一下”的按钮：消息送进去了，它也不一定马上看。' : undefined;

// --- the characters that do not show -------------------------------------------------------------

const UNSEEN = /(?!\n)[\p{C}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\u2800]|(?![\n \u3000])\s/gu;

/** `text` in pieces, each character that does not show as its code: such a one can turn the order of what is read round, or hide in a word. */
export function pieces(text: string): (string | { code: string })[] {
  const out: (string | { code: string })[] = [];
  let from = 0;
  for (const m of text.matchAll(UNSEEN)) {
    if (m.index > from) out.push(text.slice(from, m.index));
    out.push({ code: `U+${m[0].codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}` });
    from = m.index + m[0].length;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}

// --- what became of them -------------------------------------------------------------------------

/** A command in the server's list. One the server does not have and the Mac holds has no text. */
export interface Row {
  number: string;
  digest: string;
  received?: string;
  command?: string;
  status?: string;
  reason?: string;
  /** The number of the answer in the ledger. */
  answer?: string;
  /** Of one refused for it: the number of the command for the same task that was not over. */
  of?: string;
  /** What the session answered to a message. */
  reply?: string;
  /** How far it is on its way to being carried out; none where nobody carries anything out, and while it waits for nothing that is known. */
  stage?: Stage;
}

/** Nothing more comes of a command in these: it is carried out, or never will be. An advance that was accepted may still be taken back. */
export const settled = (status: string | undefined): boolean => status !== undefined && status !== 'waiting';

/** How a command that this browser signed stands with the server, while it is not in the list. */
export type Sending = 'sending' | 'lost' | 'login' | 'shut' | 'full' | 'disk-full' | 'late' | 'clash' | 'rejected' | 'stopped';
/** Sent again as soon as it can be: only a withdrawal stops it. */
export const RESENT: ReadonlySet<Sending> = new Set(['lost', 'login', 'shut', 'full', 'disk-full']);
/** Not sent again by this page. */
export const FINAL: ReadonlySet<Sending> = new Set(['late', 'clash', 'rejected']);
/** What the owner can take out of sight; of each of these the page says that it may have arrived. */
export const DROPS: ReadonlySet<Sending> = new Set([...FINAL, 'stopped']);

/** A line about a command: what it is now, and what the owner does next, if anything. */
export interface Said { tone: 'good' | 'bad' | 'wait'; word: string; next?: string }

const MAYBE = '可能已经送到，先看台账';
/** Of one that is not sent again: what the owner can do once he has looked. */
const ANEW: Readonly<Record<string, string>> = { advance: '，再决定要不要重签。', dispatch: '，再决定要不要重签。', answer: '。还要答，就重新回答：先到 Mac 的那条算数。', withdraw: '。还要撤，就在那一条上重新签一次撤销。' };

/** What each says is of the last sending alone. Whether an earlier one arrived the page cannot know, and never says that it did not. */
const SENDING: Readonly<Record<Sending, Said>> = {
  sending: { tone: 'wait', word: '正在发送' },
  lost: { tone: 'wait', word: '不知道送到没有', next: '连得上、站点也在收的时候自己核对，站点上没有的会重发，不会变成两条。' },
  login: { tone: 'bad', word: '站点这一次没有收：登录过期了', next: '重新登录，再回到这一页，它会自己重发。' },
  shut: { tone: 'wait', word: '站点这一次没有收：现在不收', next: '站点开始收了就自己重发。' },
  full: { tone: 'wait', word: '站点这一次没有收：排队的满了', next: '已有 100 条在等 Mac。等它取走一些，会自己重发。' },
  'disk-full': { tone: 'bad', word: '站点这一次没有收：站点的盘满了', next: '让会话去腾出空间，腾出来之后会自己重发。' },
  late: { tone: 'bad', word: '签名已经过期，不再发' },
  clash: { tone: 'bad', word: '站点不收：编号与另一条相同' },
  rejected: { tone: 'bad', word: '站点不收：不认这条命令' },
  stopped: { tone: 'wait', word: '你签了撤销，这一页不再发它', next: `${MAYBE}：它与撤销以先到 Mac 的为准。` },
};
/** An advance, unlike an answer, is taken back also where it was at the Mac first (OD-D701). */
const ADVANCE: Partial<Record<Sending, Said>> = {
  stopped: { ...SENDING.stopped, next: `${MAYBE}：到了也撤得掉，只要还没有交给执行者。` },
};
const BACK: Partial<Record<Sending, Said>> = {
  lost: { tone: 'wait', word: '撤销还没有结果', next: '不知道它送到没有。连上后自己重发，不会变成两条。' },
  shut: { ...SENDING.shut, next: '还没有撤成，会接着重发。' },
};
/** `stored`: the browser has it still when the page is closed. An advance is soon too old for that to help. */
export function sendingSaid(s: Sending, c?: Command, stored = true): Said {
  const said = (c?.kind === 'withdraw' ? BACK[s] : c?.kind === 'advance' || c?.kind === 'dispatch' || isUnledgered(c) ? ADVANCE[s] : undefined) ?? SENDING[s];
  // Of these four the ledger has nothing.
  if (FINAL.has(s) && isUnledgered(c)) return { ...said, next: '可能已经送到，先看会话现在怎样，再决定要不要重签。' };
  if (FINAL.has(s)) return { ...said, next: `${MAYBE}${ANEW[c?.kind ?? ''] ?? '。'}${s === 'late' ? '' : '重开这一页时再试一次。'}` };
  if (!RESENT.has(s) || (c?.kind !== 'withdraw' && c?.kind !== 'answer')) return said;
  return { ...said, next: `${said.next}${stored ? '关掉这一页不会丢，再打开时接着发。' : `${c.kind === 'withdraw' ? '撤销' : '它'}没有存下，先不要关这一页。`}` };
}

const AGAIN = '重新签一次。', TELL = '重新签一次；又是这样就先不要签，告诉会话。', RELOAD = '刷新后重新签；又是这样，就告诉会话。', ASK = '要改，请让会话重新问。';

/** Why the verifier refused a command, and what to do. The three that are left out depend on the command (`refusal`). */
const REFUSED: Readonly<Record<Exclude<Reason, 'early' | 'object-mismatch' | 'in-hand'>, [why: string, next: string]>> = {
  'too-large': ['命令或说明全文太长', RELOAD],
  malformed: ['格式不对，多半是这一页旧了', RELOAD],
  'not-enabled': ['这种命令还没有启用', '现在做不了，不用再签。'],
  'no-assertion': ['没有带签名', RELOAD],
  'assertion-form': ['签名的格式不对', RELOAD],
  'key-unknown': ['签它的通行密钥没有登记', '换登记过的那一把再签，或先登记这一把。'],
  'key-revoked': ['签它的通行密钥已经吊销', '换一把没有吊销的再签。'],
  type: ['签名不是用来签命令的', TELL],
  origin: ['不是在这个站点上签的', '从你自己存的地址打开站点再签，不要从别处的链接进来。'],
  'cross-origin': ['签的时候这一页嵌在别的网页里', '从你自己存的地址打开站点再签。'],
  'rp-id': ['签名属于别的站点', '从你自己存的地址打开站点再签。'],
  'user-present': ['签的时候没有确认是你', AGAIN],
  'user-verified': ['签的时候没有核对面容、指纹或密码', '重新签一次，核对时不要跳过。'],
  challenge: ['签名与命令对不上', TELL],
  signature: ['签名是错的', TELL],
  expired: ['签好 5 分钟之后才到 Mac', '还要做，就重新签一次。'],
  'nonce-used': ['随机数用过了', AGAIN],
  'number-taken': ['编号与另一条相同', AGAIN],
  replayed: ['同一条命令又来了一次', '不用管，以第一次的结果为准。'],
  'question-unknown': ['台账里没有这个问题', '刷新后再看；问题还在，就告诉会话。'],
  'question-altered': ['站点上的题面不是当初记进台账的那一份', '先不要再签，告诉会话。'],
  'question-answered': ['这个问题已经有回答', ASK],
  'not-an-option': ['所选的不是题里的选项', '刷新后重新回答。'],
  'answer-number-taken': ['同一秒里已经有一条回答', AGAIN],
  withdrawn: ['撤销比它先到', '还要做，就重新签一次。'],
  'answer-stands': ['那条回答已经算数，撤不掉', ASK],
  'not-withdrawable': ['那一条没有什么可撤的', '它没有生效，或本身就是一次撤销。不用再撤。'],
  'already-withdrawn': ['那一条已经撤过', '不用再撤。'],
  'already-started': ['那一条已经交给执行者，撤不掉', '要停，就告诉会话。'],
  ledger: ['台账没有收', '让会话看 Mac 上的审计，里面有台账给的理由。'],
  trial: ['签它的时候还是试签', '还要做，就重新签一次。'],
  'before-recovery': ['签它是在恢复之前', '还要做，就重新签一次。'],
};

/** Of one that was signed while nothing was written to the ledger yet. */
const TRIED: Readonly<Record<string, string>> = { advance: '不会交给执行者', answer: '题面没有核对，也不算回答', withdraw: '只撤掉试签的那一条' };

const span = (s: number) => (s < 120 ? `${s} 秒` : `${Math.round(s / 60)} 分钟`);

function refusal(row: Row, command: Command | undefined): [why: string, next: string] {
  if (row.reason === 'early') {
    // When it was signed by this device's clock, against when it came by the server's.
    const ahead = command && row.received ? Math.round((Date.parse(command.at) - Date.parse(row.received)) / 1000) : 0;
    return [`签它的那台设备，钟快了${ahead > 0 ? `约 ${span(ahead)}` : ''}`, '先把那台设备的钟校准，设成自动，再重新签一次。这一条到了时间也不会生效。'];
  }
  if (row.reason === 'object-mismatch') {
    if (command?.kind === 'answer') return ['你签之后题面改过', '看新的题面，重新回答。'];
    return command?.kind === 'withdraw' ? ['要撤的那一条对不上', RELOAD] : ['说明全文与你签的不是同一份', TELL];
  }
  if (row.reason === 'in-hand') return [`这个任务的前一条${row.of ? `（${row.of}）` : ''}还没有了结`, '等它了结，或先撤掉它，再重新签。'];
  return REFUSED[row.reason as keyof typeof REFUSED] ?? [`Mac 给的原因是 ${row.reason ?? '（没有写）'}`, '告诉会话。'];
}

/** Of one that the ledger shows to have been acted on, whatever its session said of it. */
function usedSaid({ number, reply }: Row, s: Stage, c: Command | undefined, roster?: Roster): Said {
  const said = stageSaid(s, c, roster, reply !== undefined, number);
  return s.at === 'done' || !isOver(s) ? said : { tone: 'good', word: '台账里已经有它要的结果', next: `会话那边：${said.word}。` };
}
/** Of one that was over, and then taken back in the ledger or void with its passkey. */
function endedSaid({ number, status, reason, reply }: Row, s: Stage, c: Command | undefined): Said {
  const { tone, word } = stageSaid(s, c, undefined, reply !== undefined, number), how = status === 'withdrawn' ? '台账里已撤' : reason === HERE ? '它在 Mac 上作废了' : '台账里已作废';
  return { tone, word: `${word}；${how}`, next: s.at === 'relayed' ? '还没有交过去的，就不用交了。' : status === 'withdrawn' ? undefined : '还要做，换一把再签。' };
}

type Roster = Parameters<typeof stageSaid>[2];
/** What is said of a command in the list; `roster`: the sessions of the launcher's, where that is known. */
export function rowSaid(row: Row, command = commandOfRow(row), roster?: Roster): Said {
  switch (row.status) {
    case undefined: return { tone: 'wait', word: '站点收到了，等 Mac 来取' };
    case 'waiting': return { tone: 'wait', word: 'Mac 验过签名，还没有写进台账', next: '台账能写的时候，它自己接着写。' };
    case 'tried': return { tone: 'good', word: '试签：签名有效，不进台账', next: `${TRIED[command?.kind ?? ''] ?? '不会照它做'}。开始写台账的时候，试签的全部作废。` };
    case 'accepted':
      if (command?.kind === 'answer') {
        if (!row.stage) return { tone: 'good', word: `已进台账${row.answer ? `，回答号 ${row.answer}` : ''}`, next: `已经算数，不能撤。${ASK}` };
        const said = answerSaid(row.stage);
        return { ...said, next: `${said.next ?? ''}${row.answer ? `回答号 ${row.answer}，` : ''}已经算数，不能撤。${ASK}` };
      }
      if (row.stage && command?.kind !== 'withdraw') return stageSaid(row.stage, command, roster, row.reply !== undefined, row.number);
      return { tone: 'good', word: command?.kind === 'withdraw' ? '撤销已记下' : '已接受，排队中' };
    case 'handed':
      if (row.stage && row.stage.at !== 'queued' && row.stage.at !== 'relayed') return usedSaid(row, row.stage, command, roster);
      return { tone: 'good', word: '已交给执行者' };
    case 'withdrawn': case 'voided':
      // It had ended before: that it was not done, or was his to hand on, stays so.
      if (row.stage && isOver(row.stage)) return endedSaid(row, row.stage, command);
      if (row.status === 'withdrawn') return { tone: 'good', word: '已撤' };
      if (row.reason === 'trial') return { tone: 'bad', word: '作废：它是试签的', next: '还要做，就重新签一次。' };
      if (row.reason === HERE) return { tone: 'bad', word: '只在 Mac 上作废：签它的通行密钥吊销了', next: '看不出它做没做。没做的别照它做；要做，换一把再签。' };
      return { tone: 'bad', word: '自动作废：签它的通行密钥吊销了', next: '还要做，换一把再签。' };
    case 'refused': {
      const [why, next] = refusal(row, command);
      return { tone: 'bad', word: `${command?.kind === 'withdraw' ? '没有撤成' : '没有接受'}：${why}`, next };
    }
    default: return { tone: 'wait', word: row.status };
  }
}

/** Of an advance that the Mac has taken where nobody carries it out: whose turn it is. In the list of the page 命令 it reads as ever. */
export const YOURS_TO_HAND: Said = { tone: 'good', word: '已签，由你交给项目会话', next: '复制说明，发给它。' };

/** Whether what was signed with a button may still come to something: `going`, or, without a launcher (`hand`), `yours` to hand on. The button is shut so long. */
export function standingOf({ row, sending, command }: { row: Row; sending?: Sending; command?: Command }, hand: boolean): 'going' | 'yours' | undefined {
  if (sending) return sending === 'sending' || RESENT.has(sending) ? 'going' : undefined;
  if (row.stage && isOver(row.stage)) return undefined;
  if (row.status === undefined || row.status === 'waiting') return 'going';
  if (row.status !== 'accepted' || !command || command.kind === 'answer' || command.kind === 'withdraw') return undefined;
  return hand && !row.stage ? 'yours' : 'going';
}

/**
 * The command of a row; undefined where it has no text, or one that is not a command of the format. The server takes whatever has a
 * format and a time, from anyone who is logged in, so nothing of a row is read or shown but through this.
 */
export function commandOfRow(row: Pick<Row, 'command'>): Command | undefined {
  try {
    return row.command === undefined ? undefined : readCommand(row.command);
  } catch {
    return undefined;
  }
}

/** What an advance or a dispatch asks for, in words: `开第 3 批`. A dispatch has the task started. */
export function askedText({ kind, body }: Command): string {
  const { action, batch } = kind === 'dispatch' ? { action: 'start' as const } : (body as { action: Action | Other; batch?: number });
  return isOther(action) ? OTHER_NAME[action] : actionText({ action, step: { kind: 'none', batch } });
}

/** The account that a command names, which is one of the Antigravity App where it is for that; none, it names none. */
export const accountIn = ({ account, body }: Command): string | undefined => (account === undefined ? undefined : `${body.workspace === ANTIGRAVITY ? 'Antigravity' : 'Claude Code'} ${account}`);

const ACT: Readonly<Record<string, string>> = { pause: '先停一下', resume: '继续', stop: '停止会话', restart: '重启会话', message: '发消息给' };
/** `开第 3 批 koine/0.4/A02/T00`. */
export function commandTitle(c: Command | undefined): string {
  if (c?.kind === 'answer') return `回答 ${c.target.decision}`;
  if (c?.kind === 'withdraw') return `撤销 ${c.target.command}`;
  if (c && Object.hasOwn(ACT, c.kind)) return `${ACT[c.kind]} ${c.target.task ?? c.target.session}`;
  if (c?.kind !== 'advance' && c?.kind !== 'dispatch') return '命令';
  return `${askedText(c)} ${c.target.task ?? c.target.stage}`;
}

/** What a command is about, to tell that one like it is under way: the decision, the step and its task, or the digest of what it takes back. */
export const aboutOf = (c: Command): string => (c.kind === 'answer' ? c.target.decision! : c.kind === 'withdraw' ? c.object! : commandTitle(c));

/** What commands that still may come to something are about (`aboutOf`). */
export interface UnderWay {
  /** Signed: in this browser, or with a signature that the Mac has checked. */
  signed: ReadonlySet<string>;
  /** Of these somebody who is logged in says so, and nobody has checked it: they are told of, and take no button away. */
  unproven: ReadonlySet<string>;
}

/** `own`: the digests of those that were signed in this browser. */
export function underWay(rows: readonly Row[], own: ReadonlySet<string>): UnderWay {
  const signed = new Set<string>(), unproven = new Set<string>();
  for (const r of rows) {
    const c = commandOfRow(r);
    if (!c || (r.stage && isOver(r.stage))) continue;
    // An accepted withdrawal has done what it can; what it took back says so itself.
    if (r.status === 'waiting' || (c.kind !== 'withdraw' && (r.status === 'accepted' || r.status === 'handed'))) signed.add(aboutOf(c));
    else if (r.status === undefined) (own.has(r.digest) ? signed : unproven).add(aboutOf(c));
  }
  return { signed, unproven };
}

/**
 * What is told before a second one is signed for a step, where nothing keeps the second from counting: that one was signed before, and how that
 * one is. By the site's list, and of one that is not in it by the ledger. Nothing of one that the task has gone on from since: this is the next.
 */
export function signedBefore(live: BoardLive, rows: readonly Row[], own: ReadonlySet<string>, step: AdvanceStep, launcher: 'on' | 'untold' | 'removed' | 'none'): string | undefined {
  const about = stepAbout(step), held = live.projection?.groups.main.commands ?? {};
  const alike = rows.filter(r => {
    const c = commandOfRow(r), was = Object.hasOwn(held, r.number) ? held[r.number] : undefined;
    return c && c.kind !== 'answer' && aboutOf(c) === about && !(was && (was.state !== 'stands' || (was.seq ?? 0) <= step.last));
  });
  const how = (r: Row): string | undefined => {
    const yours = r.stage?.at === 'relayed' || r.stage?.reason === 'before-launcher';
    // With a launcher the button is shut while one is under way; what it was never given he has had to hand on.
    if (launcher === 'on') return r.status === 'accepted' && yours ? '，由你转交；已经交过的不要再签' : undefined;
    if (r.status === undefined || r.status === 'waiting') return `${r.status || own.has(r.digest) ? '，还在等' : '，在等 Mac，还没有验过签名'}；再签就是两条`;
    if (r.status !== 'accepted' || (r.stage?.at === 'not-done' && !yours)) return undefined;
    // Where there was one, a row without a stage says nothing of who has it: a site that has just started may not have been told.
    return `${r.stage && !yours ? `：${rowSaid(r).word}` : !r.stage && launcher !== 'none' ? LOOKS : HANDS}；再签就是两条`;
  };
  for (const r of alike) {
    const said = how(r);
    if (said) return `已经签过一条（${r.number}）${said}`;
  }
  const number = launcher === 'on' ? undefined : signedFor(live, step);
  return number === undefined || alike.some(r => r.number === number) ? undefined : `已经签过一条（${number}）${launcher === 'none' ? HANDS : LOOKS}；再签就是两条`;
}
const HANDS = '，由你交给项目会话', LOOKS = '，做到哪一步看“命令”页';

/**
 * The one command of each task that is under way, as `rows` has them, the last first: until it is over the Mac refuses a second
 * (inHand of verifier/verifier.ts). One that nobody has checked is not among them, but for those that were signed in this browser (`own`).
 */
export function inHand(rows: readonly Row[], own: ReadonlySet<string>): Map<string, Row> {
  const out = new Map<string, Row>();
  for (const r of rows) {
    const c = commandOfRow(r), task = c?.target.task;
    if (!task || (c.kind !== 'advance' && c.kind !== 'dispatch') || (r.stage && isOver(r.stage))) continue;
    if (r.status === 'waiting' || r.status === 'accepted' || (r.status === undefined && own.has(r.digest))) out.set(task, r);
  }
  return out;
}

/** Whether taking a command back can still come to something, by how far it is: an answer only until the Mac has it, the others until they are handed on. */
export const withdrawable = (row: Row, command = commandOfRow(row)): boolean => backOf(row, command) !== 'no';
/** `later`: once it is known whether it is in the session; `ledger`: it was not done, and only what the ledger says of it changes. */
export function backOf(row: Row, command = commandOfRow(row)): Rule['withdraw'] {
  if (command?.kind === 'withdraw') return 'no';
  if (row.status === undefined) return 'yes';
  if (command?.kind === 'answer' || !['waiting', 'accepted', 'tried'].includes(row.status)) return 'no';
  const back = row.stage ? ruleOf(row.stage).withdraw : 'yes';
  return back === 'ledger' && command?.kind === 'message' ? 'no' : back;
}
