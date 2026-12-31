// 推进: what can be done now, each a card with the parts of 决定清单: the number of the task, what can be done, its project, and
// its title. The agents it gets are one line until it is opened, where the owner may change them before he signs. Where a launcher
// carries it out (src/board/acts.ts) the card also has the account to choose, what he adds in his own words, and the way to a session
// that is not the launcher's. `StepForm` is the same on the page 命令 and in the sheet of the other pages.

import { ChevronDown, ChevronUp, OctagonPause, PencilLine, Play } from 'lucide-react';
import { useId, useState } from 'react';
import type { Choice, Way } from '@/board/acts';
import { crewLine, crewSet, noteSaid, stepAbout, stepWord, type AdvanceStep } from '@/board/command';
import { statusOf } from '@/board/launcher';
import { accountOf } from '@/board/sessions';
import { weekTexts } from '@/board/usage';
import { daysText, freeSince } from '@/board/waited';
import { RichTitle } from '@/components/RichTitle';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { CardHead, WordBadge } from '@/views/lists/bits';
import { cn } from '@/lib/cn';
import { noteText, ROLE_NAME, ROLES, TIERS, type Crew } from '@shared/ledger/advance';
import { AppLink, CopyText } from './copy';
import { Care, Exact, SaidLine } from './parts';
import type { useSigning } from './signing';

const MOST = 9;

/** The agents: how many of each, as they will be signed, and whether that is what the owner has set; opened, what he can set. */
function CrewPart({ suggested, crew, onSet }: { suggested: Crew; crew: Crew; onSet: (c: Pick<Crew, 'agents' | 'tiers'>) => void }) {
  const [open, setOpen] = useState(false);
  const { text, changed } = crewLine(suggested, crew);
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <div className="min-w-0 rounded-lg bg-wash" data-cell="crew">
      <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} className="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-lg px-3 py-1 text-left md:min-h-9">
        <span className="shrink-0 text-xs text-ink-3">代理</span>
        <span className="tabular min-w-0 flex-1 text-[13px] leading-snug text-ink-1" data-cell="crew-line">
          {text.split(/(?<=、)/).map(part => <span key={part} className="whitespace-nowrap">{part}</span>)}
        </span>
        {changed && <WordBadge on icon={<PencilLine aria-hidden className="size-3 shrink-0" />}>改过</WordBadge>}
        <Chevron aria-hidden className="size-4 shrink-0 text-ink-3" />
      </button>
      {open && (
        <div className="grid min-w-0 gap-2 border-t border-line px-3 py-2.5">
          {ROLES.map(r => (
            <div key={r} className="flex min-w-0 flex-wrap items-center gap-2 text-[13px] text-ink-1">
              <span className="w-8 shrink-0">{ROLE_NAME[r]}</span>
              <Input
                type="number" inputMode="numeric" min={0} max={MOST} aria-label={`${ROLE_NAME[r]}几名`} value={crew.agents[r]} className="w-16"
                onChange={e => onSet({ tiers: crew.tiers, agents: { ...crew.agents, [r]: Math.min(MOST, Math.max(0, Math.trunc(Number(e.target.value)))) } })}
              />
              <span aria-hidden>名</span>
              {crew.agents[r] > 0 && (
                <SegmentedControl
                  size="sm" aria-label={`${ROLE_NAME[r]}的档位`} value={crew.tiers[r]} options={TIERS.map(t => ({ value: t, label: t }))}
                  onChange={t => onSet({ agents: crew.agents, tiers: { ...crew.tiers, [r]: t } })}
                />
              )}
            </div>
          ))}
          <p className="text-[12px] text-ink-3">人数：{crew.basis.agents}；档位：{crew.basis.tiers}</p>
        </div>
      )}
    </div>
  );
}

/** The account to open the session in, one a line; none is chosen until he does. */
function AccountPart({ choices, account, view, onSet }: { choices: Choice[]; account?: number; view: Signing['view']; onSet: (n: number) => void }) {
  const name = useId(), weeks = weekTexts(view, Date.now());
  return (
    <fieldset className="min-w-0" data-cell="accounts">
      <legend className="text-xs text-ink-3">开在哪个账号</legend>
      <div className="mt-1 grid min-w-0 divide-y divide-line overflow-hidden rounded-lg border border-line">
        {choices.map(c => (
          <label key={c.account} className={cn('flex min-h-11 min-w-0 items-center gap-2.5 px-3 py-1.5 text-[13px] leading-snug md:min-h-9', c.shut ? 'bg-wash text-ink-3' : 'cursor-pointer text-ink-1 hover:bg-wash')}>
            <input type="radio" name={name} className="size-4 shrink-0 accent-[var(--ink-1)]" checked={account === c.account} disabled={c.shut} onChange={() => onSet(c.account)} />
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
              <Exact text={c.name} />
              {weeks.has(`账号 ${c.account}`) && <span className="tabular block text-[12px] text-ink-3" data-cell="week">{weeks.get(`账号 ${c.account}`)}</span>}
            </span>
            {c.seats && <span className="tabular shrink-0 text-[12px] text-ink-2" data-cell="seats">{c.seats}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** What he adds at the end of the full text, or, where the text says nothing else (`asks`), has to. It is not kept in the browser: what is written and not signed goes with the page. */
function NotePart({ note, asks, onSet }: { note: string; asks?: string; onSet: (t: string) => void }) {
  const [open, setOpen] = useState(asks !== undefined);
  const id = useId(), said = noteSaid(note), length = [...noteText(note)].length;
  const Chevron = open ? ChevronUp : ChevronDown;
  return (
    <div className="min-w-0 rounded-lg bg-wash" data-cell="add">
      <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} className="flex min-h-11 w-full min-w-0 items-center gap-2 rounded-lg px-3 py-1 text-left md:min-h-9">
        <span className="shrink-0 text-xs text-ink-3">{asks ?? '另外写的'}</span>
        <span className="tabular min-w-0 flex-1 text-[13px] text-ink-1">{length > 0 ? `${length} 个字` : '没有'}</span>
        <Chevron aria-hidden className="size-4 shrink-0 text-ink-3" />
      </button>
      {open && (
        <div className="grid min-w-0 gap-1.5 border-t border-line px-3 py-2.5">
          <label htmlFor={id} className="text-[12px] text-ink-2">接在说明的最后。会话会收到这段字，写记录时可能引用，记录是公开的</label>
          <textarea
            id={id} value={note} rows={4} onChange={e => onSet(e.target.value)} aria-invalid={said?.wrong} aria-describedby={said && `${id}-note`}
            className="block w-full min-w-0 resize-y rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink-1 hover:border-line-strong focus-visible:border-ink-1 focus-visible:outline-none max-md:text-base"
          />
          {said && <p id={`${id}-note`} className={cn('text-[12px]', said.wrong ? 'text-critical-ink' : 'text-ink-2')} data-cell="note">{said.text}</p>}
          {said && !said.wrong && <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-ink-1 [overflow-wrap:anywhere]" data-cell="marked"><Exact text={noteText(note)} /></p>}
        </div>
      )}
    </div>
  );
}

/** Where what is signed goes, in one line above the button. */
function whither(w: Way, view: ReturnType<typeof useSigning>['view']): string | undefined {
  if (w.by === 'dispatch' && w.own) return `续上原来的会话：${accountOf(view, w.own.account)}，编号 ${w.own.session}，${statusOf(w.own)}`;
  if (w.by === 'session') return `送进它的会话：${accountOf(view, w.own.account)}，编号 ${w.own.session}，${statusOf(w.own)}`;
  if (w.by === 'lead') return `签完由你交给项目会话 ${w.lead}`;
  return w.by === 'copy' || w.by === 'none' ? w.why : undefined;
}

type Signing = ReturnType<typeof useSigning>;

/** `go`: the word of the button that shows all of it to be signed, where the step's own is on the button that led here. `beside`: other steps stand beside it, and what is so of all of them is said above. */
export function StepForm({ step: s, signing, go = s.button, beside = false }: { step: AdvanceStep; signing: Signing; go?: string; beside?: boolean }) {
  const { under, doubt, hand, view, memory } = signing;
  const [set, setSet] = useState<Pick<Crew, 'agents' | 'tiers'>>();
  const [note, setNote] = useState(''), [account, setAccount] = useState<number>();
  const about = stepAbout(s), way = signing.wayFor(s), own = hand.get(s.subject), going = own && signing.lines.find(l => l.row.digest === own.digest);
  const also = under.signed.has(about) ? '已经签过一条，还在等；再签就是两条' : doubt.has(about) ? '签过一条，不知道送到没有；先看台账，再决定要不要重签'
    : under.unproven.has(about) ? '另有一条在等 Mac，还没有验过签名' : undefined;
  const crew = s.crew && (set ? crewSet(s.crew, set.agents, set.tiers) : s.crew);
  const missing = s.asks !== undefined && noteText(note) === '', wrong = missing || (noteSaid(note)?.wrong ?? false), where = whither(way, view);
  const chosen = way.by === 'dispatch' && !way.own ? way.choices.find(c => c.account === account && !c.shut) : undefined;
  const unchosen = way.by === 'dispatch' && !way.own && !chosen, writes = way.by !== 'hand' && way.by !== 'none';
  return (
    <>
      {way.by !== 'none' && s.crew && crew && <CrewPart suggested={s.crew} crew={crew} onSet={setSet} />}
      {way.by === 'dispatch' && !way.own && <AccountPart choices={way.choices} account={chosen?.account} view={view} onSet={setAccount} />}
      {writes && <NotePart note={note} asks={s.asks} onSet={setNote} />}
      {where && <p className="min-w-0 text-[13px] leading-snug text-ink-2 [overflow-wrap:anywhere]" data-cell="where"><Exact text={where} /></p>}
      {'twin' in way && way.twin && <p className="min-w-0 text-[13px] leading-snug text-ink-1 [overflow-wrap:anywhere]" data-cell="twin"><Exact text={way.twin} /></p>}
      {way.by === 'dispatch' && memory && !beside && <Care cell="memory">{memory}</Care>}
      {way.by === 'dispatch' && way.note && <p className="min-w-0 text-[12px] text-ink-2" data-cell="part">{way.note}</p>}
      {going && way.by !== 'none' ? (
        <div className="min-w-0 rounded-lg border border-line px-3 py-2" data-cell="hand">
          <p className="mb-1 text-[12px] text-ink-2 [overflow-wrap:anywhere]">这个任务已经有一条在途，了结之前不能再签：{going.row.number}</p>
          <SaidLine said={going.said} />
        </div>
      ) : (
        <div className={cn('flex min-w-0 items-center gap-3', way.by !== 'hand' && 'flex-wrap')}>
          {way.by === 'none' ? (way.paused && <Button size="lg" disabled={signing.away !== undefined} onClick={() => signing.onAct('resume', s.subject)}><Play aria-hidden />继续</Button>)
            : way.by !== 'copy' && <Button size="lg" disabled={wrong || unchosen} data-cell="go" onClick={() => signing.onAdvance(s, { crew, account: chosen?.account, ...(writes ? { note } : {}) })}>{go}</Button>}
          {missing && way.by !== 'none' && <span className="min-w-0 text-[12px] text-ink-2" data-cell="missing">先{s.asks}</span>}
          {unchosen && <span className="min-w-0 text-[12px] text-ink-2" data-cell="unchosen">先选账号</span>}
          {(way.by === 'copy' || way.by === 'lead') && <><CopyText text={() => s.brief(crew, note)} disabled={missing} /><AppLink to={way.app} lead={way.by === 'lead' || way.leads} /></>}
          {signing.away && way.by !== 'copy' && <span className="min-w-0 text-[12px] text-ink-2">{signing.away}{way.by === 'none' ? '，现在不能签' : '，签了先排着'}</span>}
          {also && <span className="min-w-0 text-[12px] text-ink-2">{also}</span>}
        </div>
      )}
    </>
  );
}

export const StepTitle = ({ step: s }: { step: AdvanceStep }) => <h3 className="min-w-0 text-[14px] font-medium leading-relaxed text-ink-1 [overflow-wrap:anywhere]"><RichTitle text={s.title} /></h3>;

function StepHead({ step: s, paused, days }: { step: AdvanceStep; paused: boolean; days?: string }) {
  const Icon = paused || s.action === 'write-stop' ? OctagonPause : Play;
  return (
    <>
      <CardHead
        id={s.target.stage ? s.subject.replace('/', '@') : s.subject} label={s.subject} project={s.subject.slice(0, s.subject.indexOf('/'))}
        state={<WordBadge on icon={<Icon aria-hidden className="size-3 shrink-0" />}>{stepWord(s, paused)}</WordBadge>}
      >
        {days && <span className="tabular" data-cell="days">{days}</span>}
      </CardHead>
      <StepTitle step={s} />
    </>
  );
}

export function Advance({ signing }: { signing: Signing }) {
  const { steps, launcher, atlas, live, memory } = signing;
  if (steps.length === 0) return <p className="text-[13px] text-ink-2">现在没有能推进的任务。为什么不能，看任务自己的页面。</p>;
  // Another step of the same task begins with its own agents. One that is opened leaves the one beside it as it was.
  // Two beside each other where the column has the room, which the sidebar and the last commands take from the window's width.
  return (
    <div className="@container min-w-0">
      {memory && steps.some(s => signing.wayFor(s).by === 'dispatch') && <div className="mb-3"><Care cell="memory">{memory}</Care></div>}
      <div className="grid min-w-0 items-start gap-3 @2xl:grid-cols-2">
        {steps.map(s => (
          <Card key={`${s.subject} ${s.button}`} className="flex min-w-0 flex-col gap-3 p-4" data-advance={s.subject}>
            <StepHead step={s} paused={launcher.is === 'on' && launcher.paused.includes(s.subject)} days={launcher.is === 'on' && s.action === 'start' ? daysText(freeSince(atlas, live, s.subject), Date.now()) : undefined} />
            <StepForm step={s} signing={signing} beside />
          </Card>
        ))}
      </div>
    </div>
  );
}
