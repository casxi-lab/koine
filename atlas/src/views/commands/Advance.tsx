// 推进: what can be done now, each with the agents it gets, which the owner may change before he signs.

import { useState } from 'react';
import { crewSet, stepAbout, type AdvanceStep, type UnderWay } from '@/board/command';
import { ProjectStripe } from '@/components/ProjectBadge';
import { RichTitle } from '@/components/RichTitle';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { ROLE_NAME, ROLES, type Crew, type Tier } from '@shared/ledger/advance';

const TIERS: Tier[] = ['轻', '中', '强'];
const MOST = 9;

function StepCard({ step: s, under, doubt, onAsk }: { step: AdvanceStep; under: UnderWay; doubt: ReadonlySet<string>; onAsk: (s: AdvanceStep, crew?: Crew) => void }) {
  const [set, setSet] = useState<Pick<Crew, 'agents' | 'tiers'>>();
  const about = stepAbout(s);
  const also = under.signed.has(about) ? '已经签过一条，还在等；再签就是两条' : doubt.has(about) ? '签过一条，不知道送到没有；先看台账，再决定要不要重签'
    : under.unproven.has(about) ? '另有一条在等 Mac，还没有验过签名' : undefined;
  const crew = s.crew && (set ? crewSet(s.crew, set.agents, set.tiers) : s.crew);
  return (
    <Card className="relative flex min-w-0 flex-col gap-3 overflow-hidden py-3 pl-4 pr-3" data-advance={s.subject}>
      <ProjectStripe project={s.subject.slice(0, s.subject.indexOf('/'))} className="absolute inset-y-0 left-0 rounded-none" />
      <div className="min-w-0">
        <h3 className="text-[14px] font-medium leading-snug text-ink-1 [overflow-wrap:anywhere]"><RichTitle text={s.title} /></h3>
        <p className="mt-0.5 text-[12px] text-ink-3">{s.subject}</p>
      </div>
      {crew && (
        <div className="grid min-w-0 gap-2" data-cell="crew">
          {ROLES.map(r => (
            <div key={r} className="flex min-w-0 flex-wrap items-center gap-2 text-[13px] text-ink-1">
              <span className="w-8 shrink-0">{ROLE_NAME[r]}</span>
              <Input
                type="number" inputMode="numeric" min={0} max={MOST} aria-label={`${ROLE_NAME[r]}几名`} value={crew.agents[r]} className="w-16"
                onChange={e => setSet({ tiers: crew.tiers, agents: { ...crew.agents, [r]: Math.min(MOST, Math.max(0, Math.trunc(Number(e.target.value)))) } })}
              />
              <span aria-hidden>名</span>
              {crew.agents[r] > 0 && (
                <SegmentedControl
                  size="sm" aria-label={`${ROLE_NAME[r]}的档位`} value={crew.tiers[r]} options={TIERS.map(t => ({ value: t, label: t }))}
                  onChange={t => setSet({ agents: crew.agents, tiers: { ...crew.tiers, [r]: t } })}
                />
              )}
            </div>
          ))}
          <p className="text-[12px] text-ink-3">人数：{crew.basis.agents}；档位：{crew.basis.tiers}</p>
        </div>
      )}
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
  // Another step of the same task begins with its own agents.
  return <div className="grid min-w-0 gap-3 lg:grid-cols-2">{steps.map(s => <StepCard key={`${s.subject} ${s.button}`} step={s} under={under} doubt={doubt} onAsk={onAsk} />)}</div>;
}
