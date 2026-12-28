// 推进: what can be done now, each a card with the parts of 决定清单: the number of the task, what can be done, its project, and
// its title. The agents it gets are one line until it is opened, where the owner may change them before he signs.

import { ChevronDown, ChevronUp, OctagonPause, PencilLine, Play } from 'lucide-react';
import { useState } from 'react';
import { crewLine, crewSet, stepAbout, stepWord, type AdvanceStep, type UnderWay } from '@/board/command';
import { RichTitle } from '@/components/RichTitle';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { CardHead, WordBadge } from '@/views/lists/bits';
import { ROLE_NAME, ROLES, TIERS, type Crew } from '@shared/ledger/advance';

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

function StepCard({ step: s, under, doubt, onAsk }: { step: AdvanceStep; under: UnderWay; doubt: ReadonlySet<string>; onAsk: (s: AdvanceStep, crew?: Crew) => void }) {
  const [set, setSet] = useState<Pick<Crew, 'agents' | 'tiers'>>();
  const about = stepAbout(s);
  const also = under.signed.has(about) ? '已经签过一条，还在等；再签就是两条' : doubt.has(about) ? '签过一条，不知道送到没有；先看台账，再决定要不要重签'
    : under.unproven.has(about) ? '另有一条在等 Mac，还没有验过签名' : undefined;
  const crew = s.crew && (set ? crewSet(s.crew, set.agents, set.tiers) : s.crew);
  const Icon = s.action === 'write-stop' ? OctagonPause : Play;
  return (
    <Card className="flex min-w-0 flex-col gap-3 p-4" data-advance={s.subject}>
      <CardHead
        id={s.target.stage ? s.subject.replace('/', '@') : s.subject} label={s.subject} project={s.subject.slice(0, s.subject.indexOf('/'))}
        state={<WordBadge on icon={<Icon aria-hidden className="size-3 shrink-0" />}>{stepWord(s)}</WordBadge>}
      />
      <h3 className="min-w-0 text-[14px] font-medium leading-relaxed text-ink-1 [overflow-wrap:anywhere]"><RichTitle text={s.title} /></h3>
      {s.crew && crew && <CrewPart suggested={s.crew} crew={crew} onSet={setSet} />}
      <div className="flex min-w-0 items-center gap-3">
        <Button size="lg" onClick={() => onAsk(s, crew)}>{s.button}</Button>
        {also && <span className="min-w-0 text-[12px] text-ink-2">{also}</span>}
      </div>
    </Card>
  );
}

/** `under`: the steps with a command under way (`aboutOf`); `doubt`: those with one that is not sent again and may have arrived. */
export function Advance({ steps, under, doubt, onAsk }: { steps: AdvanceStep[]; under: UnderWay; doubt: ReadonlySet<string>; onAsk: (s: AdvanceStep, crew?: Crew) => void }) {
  if (steps.length === 0) return <p className="text-[13px] text-ink-2">现在没有能推进的任务。为什么不能，看任务自己的页面。</p>;
  // Another step of the same task begins with its own agents. One that is opened leaves the one beside it as it was.
  // Two beside each other where the column has the room, which the sidebar and the last commands take from the window's width.
  return <div className="@container min-w-0"><div className="grid min-w-0 items-start gap-3 @2xl:grid-cols-2">{steps.map(s => <StepCard key={`${s.subject} ${s.button}`} step={s} under={under} doubt={doubt} onAsk={onAsk} />)}</div></div>;
}
