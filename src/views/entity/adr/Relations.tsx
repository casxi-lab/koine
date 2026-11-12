// 关系: the relation graph (with its legend and a 邻居之间 toggle, ?hop=2) and, as its table view,
// the relations grouped by type in both directions — target ADR, the parts named (decision
// chips when they resolve), the clause as written, where it was read, and whether the other
// side noted it.

import { Network } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import type { Adr, AdrRelation } from '@shared/model';
import { EntityLink } from '@/components/EntityLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { entityHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { RichTitle } from '@/components/RichTitle';
import { RELATION, RELATION_SOURCE_LABEL } from '../labels';
import { ChipRow, Clamp, HIT, Muted, PageSection, SubHead } from '../ui';
import { bucketRelations, neighbourhood, partDecisions } from './model';
import { RelationGraph, RelationLegend } from './RelationGraph';

export function RelationsSection({ adr }: { adr: Adr }) {
  const atlas = useAtlas();
  const [params, setParams] = useSearchParams();
  const second = params.get('hop') === '2';
  const out = bucketRelations(adr.relations);
  const inn = bucketRelations(adr.inbound);
  const neighbours = neighbourhood(atlas, adr).length;
  const total = adr.relations.length + adr.inbound.length;

  const toggle = () => {
    const next = new URLSearchParams(params);
    if (second) next.delete('hop');
    else next.set('hop', '2');
    setParams(next, { replace: true, preventScrollReset: true });
  };

  return (
    <PageSection
      id="relations"
      title="关系"
      count={total}
      description={
        neighbours > 0 ? (
          <>
            与 {neighbours} 份 ADR 相关：<span className="max-sm:hidden">左侧指向本 ADR，右侧是本 ADR 指向的</span>
            <span className="sm:hidden">上方指向本 ADR，下方是本 ADR 指向的</span>
          </>
        ) : undefined
      }
      actions={
        neighbours > 1 && (
          <button
            type="button"
            role="switch"
            aria-checked={second}
            onClick={toggle}
            className="inline-flex h-8 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-xs text-ink-2 hover:text-ink-1 max-md:h-11 max-sm:hidden"
          >
            <span aria-hidden className={cn('relative h-4 w-7 rounded-full transition-colors', second ? 'bg-ink-1' : 'bg-wash-strong')}>
              <span className={cn('absolute top-0.5 size-3 rounded-full bg-surface shadow transition-transform', second ? 'translate-x-3.5' : 'translate-x-0.5')} />
            </span>
            <Network className="size-3.5" aria-hidden />
            显示邻居之间的关系
          </button>
        )
      }
    >
      {total === 0 ? (
        <Muted>这份 ADR 与其他 ADR 没有登记的关系。</Muted>
      ) : (
        <div className="flex min-w-0 flex-col gap-5">
          <Card className="px-2 pb-3 pt-2 md:px-3">
            <RelationGraph adr={adr} second={second} />
            <RelationLegend className="mt-1 border-t border-line px-1.5 pt-2.5" />
          </Card>
          <div className="grid min-w-0 gap-6 xl:grid-cols-2">
            <RelationList title="本 ADR 指向" buckets={out} dir="out" adr={adr} />
            <RelationList title="指向本 ADR" buckets={inn} dir="in" adr={adr} />
          </div>
        </div>
      )}
    </PageSection>
  );
}

function RelationList({ title, buckets, dir, adr }: { title: string; buckets: ReturnType<typeof bucketRelations>; dir: 'out' | 'in'; adr: Adr }) {
  const n = buckets.reduce((s, b) => s + b.rels.length, 0);
  return (
    <div className="min-w-0">
      <SubHead count={n}>{title}</SubHead>
      {n === 0 ? (
        <Muted>无。</Muted>
      ) : (
        <div className="flex min-w-0 flex-col gap-3">
          {buckets.map(b => (
            <div key={b.type} className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface">
              <div className="flex items-center gap-2 border-b border-line bg-wash/60 px-3.5 py-1.5 text-xs">
                <span className="font-medium text-ink-1">{dir === 'out' ? RELATION[b.type]?.label : RELATION[b.type]?.inLabel}</span>
                <span className="tabular text-ink-3">{b.rels.length}</span>
              </div>
              <ul className="divide-y divide-line">
                {b.rels.map((r, i) => (
                  <li key={i}>
                    <RelationRow r={r} dir={dir} adr={adr} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RelationRow({ r, dir, adr }: { r: AdrRelation; dir: 'out' | 'in'; adr: Adr }) {
  const atlas = useAtlas();
  const other = dir === 'out' ? r.to : r.from;
  const o = atlas.getAs(other, 'adr');
  // Parts name decisions of the ADR acted on (the target).
  const decisions = partDecisions(atlas, r.to, r.parts ?? (r.part ? [r.part] : []));
  const otherParts = (r.parts ?? []).filter(p => !/决策\s*(\d+|[①-⑳])|\bD\d+/.test(p));
  // The clause line lives in the stating ADR's file, or in notedIn's file for 后续变更 notes.
  const stater = r.source === 'later-changes' && r.notedIn ? r.notedIn : r.from;
  const staterAdr = atlas.getAs(stater, 'adr');
  const carried = (r.decisions ?? []).map(k => `${r.from}#${k}`).filter(id => atlas.byId.has(id));
  return (
    <div className="flex min-w-0 flex-col gap-1.5 px-3.5 py-2.5">
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <EntityLink id={other} className="min-w-0 text-[13px] font-medium no-underline hover:underline">
          <span className="font-mono">{o ? `ADR-${String(o.number).padStart(4, '0')}` : other}</span>
          {o && <span className="ml-1.5 font-sans text-ink-2"><RichTitle text={o.title} /></span>}
        </EntityLink>
        {r.noted && (
          <Badge size="sm" variant="muted" title={dir === 'out' ? '对方 ADR 的“后续变更”注记了这条关系' : '本 ADR 的“后续变更”注记了这条关系'}>
            已注记
          </Badge>
        )}
      </div>
      {(decisions.length > 0 || otherParts.length > 0) && (
        <div className="flex min-w-0 flex-wrap items-center gap-1 text-xs">
          <span className="text-ink-3">涉及</span>
          <ChipRow ids={decisions} showTitle={false} />
          {otherParts.map(p => (
            <Badge key={p} size="sm" variant="outline">
              {p}
            </Badge>
          ))}
        </div>
      )}
      {carried.length > 0 && (
        <div className="flex min-w-0 flex-wrap items-center gap-1 text-xs">
          <span className="text-ink-3">由</span>
          <ChipRow ids={carried} showTitle={false} />
          <span className="text-ink-3">承载</span>
        </div>
      )}
      {r.text && (
        <Clamp lines={3} contentClassName="text-[12.5px] leading-relaxed text-ink-2">
          <MarkdownView text={r.text} inline docPath={staterAdr?.path ?? adr.path} />
        </Clamp>
      )}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-ink-3">
        {r.verb && <span>原文写作“{r.verb}”</span>}
        {r.source && <span>· 读自{RELATION_SOURCE_LABEL[r.source] ?? r.source}</span>}
        {r.line && staterAdr && (
          <Link to={entityHref(staterAdr.id, { lines: { start: r.line } })} className={cn(HIT, 'font-mono text-ink-3 no-underline hover:text-ink-1')}>
            {staterAdr.id === adr.id ? '' : `${staterAdr.id} `}L{r.line}
          </Link>
        )}
        {r.structured === false && r.source !== 'front-matter' && <span>· 由正文解析</span>}
      </div>
    </div>
  );
}
