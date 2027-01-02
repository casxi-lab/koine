// What the page says of how far a command is on its way to being carried out (koine/0.4/A02/T01, case 40 and states.tsv): for each
// stage, each thing it waits for and each reason it was not done one line of what is, and one of what the owner does next. Whether it
// was done comes first, and that nobody knows is never said as that it was not: he would sign it twice. The tables are complete by
// their types; a word that is newer than this page is shown as it is.

import type { Command } from '../../shared/command/command.ts';
import { ANTIGRAVITY, isAway, STAGES, type Ended, type Rule, type Stage, type StageName, type Waits } from '../../shared/command/stages.ts';
import type { AppSession, Away, Reason, SessionReport, Step } from '../../launcher/protocol.ts';
import { ELSEWHERE, notCounted } from './antigravity.ts';
import type { Said } from './command.ts';

const AGAIN = '还要做，就重新签一次。', LOOK = '先到会话里看它做到哪里，再决定要不要重签。', TELL = '一直这样，就告诉会话。';
/** One of the four that go to the process or the session at once, and are not done once they are five minutes old. */
export const isUrgent = (c: Pick<Command, 'kind'> | undefined): boolean => ['stop', 'restart', 'pause', 'resume'].includes(c?.kind ?? '');
/** One that the ledger has nothing of. */
export const isUnledgered = (c: Pick<Command, 'kind'> | undefined): boolean => isUrgent(c) || c?.kind === 'message';

const BACK = '自己接着送；停止与重启满 5 分钟就不做了。';
const WAITING: Readonly<Record<Waits, [on: string, next: string]>> = {
  busy: ['会话在忙', '它空下来就送进去，不用管。'],
  paused: ['这个任务标着“先停一下”', '签了“继续”，会再看一遍前提，然后才送。'],
  ledger: ['Mac 上问不到台账', `问得到了自己接着送。${TELL}`],
  'agent-old': ['Mac 上的台账程序是旧的一版', '重新装过才送得出去，告诉会话。'],
  'plan-unread': ['Mac 上还没有读到这一版的计划', `读到了自己接着送。${TELL}`],
  'main-old': ['Mac 上的 main 比你签它时看的旧', `跟上之后自己接着送。${TELL}`],
  launcher: ['调度程序没有答话', '它回来了自己接着送。'],
  'launcher-old': ['调度程序不认得这种命令，多半是旧的一版', '重新装过才送得出去，告诉会话。'],
  // Of a session in the Antigravity App (koine/0.4/A02/T04, states.tsv), here and below.
  'app-closed': ['Mac 上的 Antigravity 没有开', `开了${BACK}`], 'app-signed-out': ['Antigravity 没有登录', `登录了${BACK}`],
  'app-account': ['Antigravity 现在登录的是另一个账号', '换回来自己接着送，送之前再看一遍前提；停止与重启满 5 分钟就不做了。'],
  'app-unread': ['读不到 Antigravity', '读得到了自己接着送；一直这样，就告诉会话。'],
  // Of a handing over (koine/0.4/A03/T01, a03-t01-states.tsv), here and below.
  handing: ['这个项目已有一次交接在做', '那一条到头了自己接着来。'],
  'old-open': ['旧会话还开着', '把说明复制给它，它写完以后把它关掉，关了自己接着做。'],
  'no-note': ['旧会话关了，没有看到交接说明', '到 App 里再打开它，把这一条的说明复制给它，写好再关；两份以上的只留一份。'],
};
/** Stands for the number of the command itself. */
const ITS = '…';
/** What a reason says that goes with one stage and not with every one. */
const WITH = {
  given: {
    'app-opening': ['正在开，开出来就停', '不用做什么。'], 'app-queued': ['送出去了，还没有看到，可能排在 App 里', '那一轮做完就看得到，不用再签。'],
    'app-away': ['送出去了，在等 Antigravity', '读得到了自己接着看，不用再签。'],
  },
  delivered: { 'app-ledger': ['送到了，等台账里的记录', '不用做什么。'] },
  'no-report': { 'app-ledger': ['送到了，台账里没有它的记录', '到会话里看它做到哪里。'] },
  done: { 'background-unread': ['停下了，后台还有没有命令读不到', '到 App 里看一眼。'], 'no-list': ['交接好了，新会话没有逐项回报', '要的话，给它发一条消息问。'] },
  'not-followed': { 'app-account': ['没有做完：送的时候 Antigravity 换了登录', '到 App 里看过再签。'], 'app-unread': ['没有做完：停没停下，读不到', '到 App 里看一眼。'] },
  unknown: {
    'app-queued': ['不知道做没做：可能还排在 App 里', `${notCounted(ITS)}。`],
    'app-open': ['不知道开没开出来', `到 App 里看有没有它的会话：有就到那里做；没有就重签，或给名下那一条签停止去掉它。${ELSEWHERE}。`],
  },
} as const satisfies Partial<Record<StageName, Partial<Record<Reason, readonly [word: string, next: string]>>>>;
type Keys<T> = T extends unknown ? keyof T : never;
/** Of an answer alone (`answerSaid`). */
type OfAnswers = 'not-asked' | 'closed' | 'key-revoked' | 'opening' | 'unread' | 'no-turn' | 'asked-unread';
/** Those that are never why one was not done, or not to the end. */
type Besides = Keys<(typeof WITH)['given' | 'delivered' | 'done' | 'unknown']> | OfAnswers;

const STEP: Readonly<Record<Step, string>> = {
  volume: '存储盘没有挂上', record: '会话记录没有了，续不起来', 'record-unread': '读不到会话记录还在不在', tmux: 'Mac 上的 tmux 起不来', exited: 'Claude Code 一起来就退出了', dialog: '停在一个没有见过的对话框',
  channel: '送消息的 channel 没有接上', tools: '会话里没有 atlas 的工具', status: '读不到会话的状态',
};
const NOT_ALLOWED: Readonly<Record<string, string>> = { account: '这个账号', workspace: '这个目录', model: '这个模型', effort: '这个推理等级' };
/** An account as the launcher has it, by its number. */
const accountOf = (n: string | undefined): string => (/^\d+$/.test(n ?? '') ? `Claude Code ${n}` : isInApp(n) ? `Antigravity ${n!.slice(ANTIGRAVITY.length + 1)}` : n ?? '另一个账号');
/** A start there; its account is none of Claude Code's, whatever the number. */
const isForApp = (c: Command | undefined): boolean => c?.kind === 'dispatch' && c.body.workspace === ANTIGRAVITY;
const isInApp = (account: string | undefined): boolean => account?.startsWith(`${ANTIGRAVITY}-`) ?? false;

/** The sessions that the launcher has now, and whether each has a seat (`seated` in ./acts.ts); `app`: one in the App (`appRoster` in ./antigravity.ts). None given, it is not known. */
type Roster = readonly (Pick<SessionReport, 'session' | 'task' | 'account'> & { status: SessionReport['status'] | AppSession['status']; seat?: boolean; app?: true })[];
/** Whether it is for a session in the App: a start says so, and of any other the session that it names, or that its task has now. */
const isOfApp = (c: Command | undefined, roster: Roster | undefined): boolean => isForApp(c) || (c?.kind !== 'dispatch' && (roster?.some(s => s.app && isFor(c, s)) ?? false));
const isFor = (c: Command | undefined, s: Roster[number]): boolean => c !== undefined && (c.target.session === undefined ? s.task === c.target.task : s.session === c.target.session);
/** Whose the task's session in that account is decides what makes room, and whether there is a way to another account: archiving is for those of the app alone. */
function whose(account: string | undefined, c: Command | undefined, roster: Roster | undefined): [next: string, own?: true] {
  if (isInApp(account)) return ['到那个会话里做；是调度程序开的，签重启让它接着做。', true];
  const own = roster?.some(s => !s.app && s.task === c?.target.task && String(s.account) === account);
  // It was the task's own session that was to be opened again, and what is in its way is one of the app.
  if (c && (c.kind !== 'dispatch' || (own && !isForApp(c) && String(c.account) === account))) return ['到那边的会话里做；要用调度程序开的这一个，先把那边的停掉，再签一次。'];
  if (!roster) return ['到那个会话里做。要换账号：是 App 的会话，归档了才换得了；是调度程序开的，现在还不能换。'];
  return own ? ['它是调度程序开的，到那个会话里做；现在还不能换账号。', own] : ['到那个会话里做；要换账号，先在 App 里归档那一个，再签。'];
}
const ROOM = 'App 的会话，归档了就让出；调度程序开的，等它的任务做完';

/** Why it was not done, or not done to the end: `why` follows 没有做 or 没有做完. */
type Why = (detail: string | undefined, c: Command | undefined, roster: Roster | undefined) => [why: string, next: string];
const away = (w: Away): Why => () => [WAITING[w][0], '弄好了重新签；开工也可以换一个账号。'];
const WHY: Readonly<Record<Exclude<Reason, Besides> | Ended | 'malformed', Why>> = {
  premise: (_, c) => (c?.kind === 'resume' ? ['这个任务没有标着“先停一下”', '不用再签。'] : ['签了之后，前提变了', '刷新，看现在的下一步。']),
  'no-account': () => ['没有选账号', '刷新，在开工的卡上选了账号再签。'],
  'before-launcher': (d, c) => {
    const why = d === 'removed' ? '签了之后调度程序拿掉了' : '签它的时候还没有调度程序';
    return isUnledgered(c) ? [why, '还要做，到 App 里或 Mac 上做。'] : [`${why}，由你转交`, '把说明交给会话就行，不用再签。'];
  },
  'no-launcher': () => ['调度程序 5 分钟里没有答话', AGAIN],
  'too-late': () => ['过了 5 分钟还没有轮到它', AGAIN],
  malformed: () => ['验签器读不懂它，多半是页面与 Mac 上的版本不同', '刷新后重新签；又是这样，就告诉会话。'],
  // Of a session that was opened before, and put away since: only a start names either.
  'not-allowed': (d, c) => c && c.kind !== 'dispatch' ? [`Mac 的配置里没有它的${d === 'workspace' ? '工作区' : '账号'}了`, '加回去才打得开，告诉会话。'] : [`Mac 上不许用${NOT_ALLOWED[d ?? ''] ?? `它要的（${d ?? '没有写是哪一项'}）`}`, d === 'account' ? '换一个账号再签。' : '让会话看 Mac 上的允许清单。'],
  elsewhere: (d, c, roster) => {
    if (d?.startsWith('unread-')) return [`${accountOf(d.slice(7))} 的会话读不出来，不知道它有没有在做`, '先在 Mac 上查这个账号，读得出来了再签。'];
    // The launcher goes by the names that a session of the app had before, too, and the app shows the last alone.
    const [next, own] = whose(d, c, roster);
    return [`${accountOf(d)} 里已经有它的会话${own ? '' : '，那一个可能改过名字'}`, next];
  },
  full: d => (d === 'account' ? ['这个账号的位子满了', `换一个账号再签，或等它让出位子：${ROOM}。`] : ['会话的总数满了', `停着的也占位子。${ROOM}。让出来了再签。`]),
  'not-opened': (d, c, roster) => d === 'record' ? [
    isOfApp(c, roster) ? 'App 里没有它的会话了' : `会话没有开成，${STEP.record}`,
    roster && !roster.some(s => isFor(c, s)) ? '名单里已经没有它。还要做，就再开一个新的。' : `到会话页给它签“停止”，${isOfApp(c, roster) ? '把它从名下去掉' : '让出位子'}，再开一个新的。`,
  ] : [`会话没有开成，${(STEP as Readonly<Record<string, string>>)[d ?? ''] ?? (d ? `Mac 上的 ${d} 与装的时候不一样` : '没有写停在哪一步')}`, '先到 Mac 上看；弄好了，重新签一次。'],
  'not-mine': d => (d === 'ambiguous' ? ['有两个会话的编号前 8 位相同，分不出是哪个', '到 App 里或 Mac 上停。'] : ['它不是调度程序开的会话', '到 App 里或 Mac 上做。']),
  'session-stopped': () => ['会话停了', AGAIN],
  'still-running': () => ['原来的进程停不下来', '到 Mac 上看。'],
  cleared: () => ['会话里换了一个对话（/clear）', '签“重启”会回到原来的那个，再重新签这一条。'],
  superseded: (_, c) => (c?.kind === 'stop' ? ['后面签的一条又把会话开起来了', '还要停，就重新签一次。'] : ['后面签的一条取代了它', '以后面那条为准。']),
  stuck: () => ['会话说停住了', LOOK],
  declined: () => ['会话说没有做', LOOK],
  'old-channel': () => ['这个会话里送消息的程序是旧的一版，答不了消息', '先重启这个会话，再重新签。'],
  replied: () => ['会话已经答了', '不用再签。'],
  'not-resumed': () => ['会话停了，没有再开起来', '还要它，就再签一次重启。'],
  'app-closed': away('app-closed'), 'app-signed-out': away('app-signed-out'), 'app-account': away('app-account'), 'app-unread': away('app-unread'),
  'too-old': () => ['过了 24 小时还没有轮到', AGAIN],
  handing: () => ['这个项目正在交接', '等它到头再签；等不下去，就给旧会话或新会话签停止。'],
  'no-note': d => [`没有看到能用的交接说明${/\d+$/.test(d ?? '') ? `：写着这个编号的有 ${/\d+$/.exec(d!)![0]} 份` : ''}`, '旧会话开着的，叫它写好，再签一次；停着的先签重启，再签交接。两份以上的只留一份。'],
  'not-taken-over': d => [`旧会话停了，新会话没有打开${d === undefined ? '' : `，${d === 'elsewhere' ? '另有一个会话开着' : d.startsWith('unread-') ? `${accountOf(d.slice(7))} 的会话读不出来` : (STEP as Readonly<Record<string, string>>)[d] ?? `Mac 上的 ${d} 与装的时候不一样`}`}`, '再签一次交接，直接开新的；或接着用旧会话：调度程序开的签重启，App 里的到 App 里再打开。'],
  'app-unset': () => ['Mac 上没有配 Antigravity', '加回配置才管得了；要停，到 App 里停。'],
  'app-cannot': () => ['Antigravity 的会话做不了这一种', '照按钮旁边写的做。'],
};
/** Of a session in the App, where that is otherwise. */
const WHY_IN_APP: Readonly<Partial<Record<Reason, [why: string, next: string]>>> = {
  'session-stopped': ['会话停了', '要接着做签重启；另签一条推进，会写明这一条不再算数。'], 'still-running': ['停不下来', '到 App 里停。'], 'not-resumed': ['停了，没有再接着做', '还要它，就再签一次重启。'],
};
/** The same table for a word that may be unknown to it. */
const whyOf = ({ reason, detail }: Stage, c: Command | undefined, roster?: Roster): [string, string] => {
  if (reason === undefined) return ['没有写原因', '告诉会话。'];
  const known = Object.hasOwn(WHY, reason) ? WHY[reason as keyof typeof WHY] : undefined;
  return known ? known(detail, c, roster) : [`给的原因是 ${[reason, detail].filter(Boolean).join(' ')}`, '这一页不认得它，告诉会话。'];
};

/** One that is no longer in the roster was mostly taken from it by the stop, for its record is gone; or it is in the App, of which the site hears nothing now. Nothing tells which.
 *  And one that is there and runs was opened again since, or its report is still to come: either way it was stopped then. */
const stopped = (c: Command | undefined, roster: Roster | undefined): string => {
  const own = roster?.find(s => s.session === c?.target.session);
  if (own && own.status !== 'stopped' && own.status !== 'lost') return '那时停了。';
  return own?.seat ? '会话停了，它还占着一个位子。' : own || !roster ? '会话停了。' : '会话停了，名单里已经没有它。';
};
const DONE: Readonly<Record<string, string>> = {
  restart: '会话重启好了，回到原来的对话。', pause: '要它接着做，就签“继续”。',
};
/** 先停一下 and 继续 set or lift a mark when they come, and then are said in the session: these keep them only from being said. */
const UNSAID: readonly string[] = ['elsewhere', 'not-opened', 'still-running', 'cleared', 'session-stopped'] satisfies Reason[];
const MARK: Readonly<Record<string, string>> = { pause: '“先停一下”标没标上，看任务页。', resume: '“先停一下”去没去掉，看任务页。' };

const STAGE: Readonly<Record<StageName, (s: Stage, c: Command | undefined, roster?: Roster) => Said>> = {
  queued: ({ reason }, c) => {
    if (reason === undefined) return { tone: 'wait', word: '已接受，排队中' };
    if (!Object.hasOwn(WAITING, reason)) return { tone: 'wait', word: `排队中：在等 ${reason}`, next: '这一页不认得它在等什么，告诉会话。' };
    const [on, next] = WAITING[reason as Waits];
    return { tone: 'wait', word: `排队中：${on}`, next: isUrgent(c) && !isAway(reason) ? '签好 5 分钟还没有交过去，就不做了。' : next };
  },
  given: () => ({ tone: 'wait', word: '已交给调度程序', next: '还不知道送到没有，等它说。' }),
  delivered: ({ over, reason, detail }, c) => (detail === 'merged' && Object.hasOwn(MARK, c?.kind ?? '') ? { tone: 'wait', word: LATER } : over && reason === 'app-ledger' ? { tone: 'wait', word: '做完了一轮，台账里还没有', next: '到会话里看它做到哪里；台账后来有了，这里会改成照做了。' } : over ? { tone: 'wait', word: '送到了，那一轮做完了，还没有回报', next: '后台还有命令在跑，跑完可能还会报。' } : { tone: 'wait', word: '送到了，等会话回报' }),
  done: (_, c, roster) => ({ tone: 'good', word: '照做了', next: isOfApp(c, roster) ? '不用做什么。' : c?.kind === 'stop' ? stopped(c, roster) : DONE[c?.kind ?? ''] }),
  'not-followed': (s, c, roster) => {
    if (s.reason === undefined) return { tone: 'bad', word: '送到了，没有照做', next: LOOK };
    if (s.reason === 'declined') return { tone: 'bad', word: '送到了，会话说没有做', next: LOOK };
    const inApp = isOfApp(c, roster) ? WHY_IN_APP[s.reason as Reason] : undefined, [why, next] = inApp ?? whyOf(s, c, roster), sent = isUrgent(c) && c?.kind !== 'pause' && c?.kind !== 'resume' ? '没有做完' : '送到了，没有做完';
    return { tone: 'bad', word: `${sent}：${why}`, next: !inApp && ['session-stopped', 'cleared'].includes(s.reason) ? LOOK : next };
  },
  'no-report': ({ reason }) => (reason === 'superseded' ? { tone: 'wait', word: '送到了，没有回报：后面签的一条取代了它', next: '以后面那条为准。' }
    : { tone: 'wait', word: '送到了，做没做不知道：那一轮做完了，会话没有回报', next: LOOK }),
  merged: ({ reason }) => ({ tone: 'wait', word: '送到了，和别的消息并在一起处理了，可能没有照做', next: reason === 'stuck' ? `会话报过“停住了”。${LOOK}` : LOOK }),
  'not-done': (s, c, roster) => {
    const [why, next] = whyOf(s, c, roster), mark = UNSAID.includes(s.reason ?? '') ? MARK[c?.kind ?? ''] : undefined;
    return mark ? { tone: 'bad', word: `没有说给会话：${why}`, next: `${mark}${next}` } : { tone: 'bad', word: `${s.reason === 'before-launcher' ? '没有送' : '没有做'}：${why}`, next };
  },
  unknown: () => ({ tone: 'bad', word: '不知道做没做', next: LOOK }),
  relayed: () => ({ tone: 'good', word: '已签，由你交给项目会话', next: '复制说明，发给它。' }),
  counted: () => ({ tone: 'wait', word: 'Mac 恢复时从台账补回来的，不知道做没做，算用过', next: '做没做看台账；还要做，就重新签一次。' }),
};

/** Of what came into another turn: a session may do it there or not, and is told it again after that (launcher/claude.ts, `Arrival`). */
const LATER = '送进去了；会话正忙，最晚这一轮做完以后再送一次';
const ASK = '要问清楚，再发一条。', LATE = '以后才答的，也会到这里。';
/** Why one still waits that is said to wait for a session at work, where that waits for him, or may: on a dialog or a question, or to be restarted. */
const HIS: Readonly<Partial<Record<SessionReport['status'], [on: string, next: string]>>> = {
  waiting: ['会话停着等你答它', '到会话里答了它，这条就送进去。'], other: ['会话里换了一个对话（/clear）', '给它签“重启”，回到原来的那个，这条就送进去。'],
  unread: ['读不到会话的状态', '一直这样，就给它签“重启”，重启好了这条就送进去。'],
};
/** Of a message, once it is in the session: whether it was answered (koine/0.4/A02/T02, states 3 to 9 and 11). */
const MESSAGE: Partial<Record<StageName, (s: Stage) => Said>> = {
  given: () => ({ tone: 'wait', word: '已交给调度程序', next: '正往会话里送，会话在忙也送。送到没有，等它说。' }),
  delivered: ({ over, detail }) => ({ tone: 'wait', word: detail === 'merged' ? LATER : over ? '送到了，会话还有命令在后台跑' : '送到了，还没有答' }),
  done: ({ reason }) => (reason === 'replied' ? { tone: 'good', word: '答了，答的话还没有到网站', next: '到了就在这里。' } : { tone: 'good', word: '会话报：做了，没有写答复', next: LATE }),
  'no-report': ({ detail }) => ({ tone: 'wait', word: detail === 'busy' ? '送到了，会话一直在忙，没有答' : '做完了一轮，没有答', next: `${ASK}${LATE}` }),
  merged: () => ({ tone: 'wait', word: '并进了别的回合，可能没有看', next: `要它马上停，用“停止”的按钮。${LATE}` }),
  'not-followed': ({ reason }) => {
    if (reason === 'stuck' || reason === 'declined') return { tone: 'bad', word: `会话报：${reason === 'stuck' ? '停住了' : '没有做'}，没有写答复`, next: LATE };
    return { tone: 'bad', word: `送到了，会话没有答就${reason === 'cleared' ? '清空了' : '停了'}`, next: '先到会话里看，再决定要不要重签。' };
  },
  unknown: () => ({ tone: 'bad', word: '不知道送没送', next: '先到会话里看，再决定要不要重签。' }),
};

/** What an answer waits for before it is put into the session that has asked, by its reason, or by that and its detail; and why it is not (koine/0.4/A02/T03, states 7, 11 and 12). */
const HELD_UP: Readonly<Partial<Record<Reason | Waits | 'session-stopped still-running', string>>> = {
  launcher: '调度程序没有答话', 'launcher-old': '调度程序是旧的一版，重新装过才送得到', 'session-stopped': '它停着，重新打开了就送', opening: '它正在起', unread: '读不到它的状态', 'still-running': '它没有起好，原来的进程还在',
  'session-stopped still-running': '签过“停止”，它没有停下来；给它签“重启”或发一条消息，就送', 'no-turn': '四次都夹在别的回合里，没有轮到它；给会话签“重启”，重启好了就再送',
  'old-channel': '它里面送消息的程序是旧的一版；给会话签“重启”，重启好了就送',
  elsewhere: '它在别的进程里开着，或者读不出来', 'asked-unread': '调度程序读不出问过的题的账，要到 Mac 上看',
};
const UNSENT: Readonly<Partial<Record<Reason, string>>> = { closed: '任务关闭了', cleared: '换了对话', 'key-revoked': '通行密钥已吊销' };
const SEE = '要它自己去看台账。';
/** How far an answer is, once the ledger has it (states 6 to 13). */
export function answerSaid({ at, reason, detail }: Stage): Said {
  const step = detail !== undefined && Object.hasOwn(STEP, detail) ? STEP[detail as Step] : undefined, other = [reason, detail].filter(Boolean).join(' ') || '没有写原因';
  const of = (table: Readonly<Record<string, string | undefined>>): string => {
    const key = [other, reason ?? ''].find(k => Object.hasOwn(table, k));
    return reason === 'not-opened' ? `会话没有开成，${step ?? other}` : (key !== undefined && table[key]) || other;
  };
  switch (at) {
    case 'given': return { tone: 'wait', word: '台账记下了，正在交给会话' };
    case 'queued': return { tone: 'wait', word: `等会话能收：${of(HELD_UP)}` };
    case 'delivered': return { tone: 'wait', word: detail === 'merged' ? LATER : '送到会话了，还没有回执' };
    case 'done': return { tone: 'good', word: '会话读到了' };
    case 'no-report': return { tone: 'wait', word: reason === 'closed' ? '送到了，没有回执，会话已经收起来' : detail === 'once' ? '送到了，没有回执' : '送到了两次，没有回执', next: '到会话里看一眼。' };
    case 'merged': return { tone: 'bad', word: `夹在别的回合里送进去过，可能没有照做；不会再送：${of(UNSENT)}`, next: '到会话里看一眼。' };
    case 'not-done': return reason === 'not-asked' ? { tone: 'wait', word: '台账记下了；问这一题的会话不是网站开的，要它自己去看台账' } : { tone: 'bad', word: `台账记下了，没有送到会话：${of(UNSENT)}`, next: SEE };
    default: return { tone: 'bad', word: '不知道送没送到会话，不会再送', next: SEE };
  }
}

/** What is said of a command by its stage; `answered`: of a message, that its answer is here; `number`: its own, where he has to say that. */
export function stageSaid(s: Stage, c: Command | undefined, roster?: Roster, answered = false, number = ITS): Said {
  if (c?.kind === 'message') {
    if (answered) return { tone: 'good', word: '答了，下面是答的话' };
    const status = roster?.find(x => x.session === c.target.session)?.status ?? 'busy', his = (s.at === 'queued' && s.reason === 'busy') || (s.at === 'given' && status === 'unread') ? HIS[status as SessionReport['status']] : undefined;
    // What was handed over may have been sent, and then it is not said again in the session that is opened anew.
    if (his) return s.at === 'given' ? { tone: 'wait', word: `已交给调度程序：${his[0]}`, next: '一直这样，就给它签“重启”，重启好了再看这一条。' } : { tone: 'wait', word: `排队中：${his[0]}`, next: his[1] };
    if (Object.hasOwn(MESSAGE, s.at)) return MESSAGE[s.at]!(s);
    if (s.at === 'not-done' && s.reason !== 'app-cannot') {
      const [why, next] = whyOf(s, c, roster);
      return { tone: 'bad', word: `没有送：${why}`, next };
    }
  }
  const own: Readonly<Record<string, readonly [word: string, next: string]>> = Object.hasOwn(WITH, s.at) ? WITH[s.at as keyof typeof WITH] : {};
  if (s.reason !== undefined && !s.over && Object.hasOwn(own, s.reason)) {
    const [word, next] = own[s.reason];
    return { tone: STAGE[s.at](s, c, roster).tone, word: s.detail === 'running' ? `${word}，会话可能还在跑` : word, next: next.replace(ITS, number) };
  }
  return Object.hasOwn(STAGE, s.at) ? STAGE[s.at](s, c, roster) : { tone: 'wait', word: `走到了 ${[s.at, s.reason, s.detail].filter(Boolean).join(' ')}`, next: '这一页不认得它，告诉会话。' };
}

/** What a stage allows. Of one that this page does not know: it is not over, and is not taken back. */
export const ruleOf = (s: Stage): Rule => (Object.hasOwn(STAGES, s.at) ? STAGES[s.at] : { over: false, withdraw: 'no' });
/** Whether another command for the same task has to wait for this one, as the verifier has it (holdsTask of verifier/state.ts). */
export const isOver = (s: Stage): boolean => ruleOf(s).over || s.over === true;
