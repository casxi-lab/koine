// 决策: the ADR's decisions under their group headings, lettered items under their parent. Each
// card has a deep-link anchor (#d15) with a copy-link button, the tag as icon + label, the text
// (clamped, 展开), its steps, the relations that touch it, and how many documents cite it. A tag
// filter (?tag=) narrows the list.

import { ArrowUpRight, FileText, ListChecks } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import type { Adr, EntityId } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { Button } from '@/components/ui/button';
import { Tooltip } from '@/components/ui/tooltip';
import { entityHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { DECISION_TAG, DECISION_TAG_ORDER, FallbackTagIcon, RELATION } from '../labels';
import { Clamp, CopyLinkButton, HIT, Muted, PageSection, SCROLL_MT } from '../ui';
import { decisionGroups, relationsOfDecision, type DecisionNode } from './model';
import { hashId, useProgressiveCount } from '../progressive';

export function DecisionTag({ tag, note, size = 'sm' }: { tag?: string; note?: string; size?: 'sm' | 'md' }) {
  if (!tag) return null;
  const style = DECISION_TAG[tag];
  const Icon = style?.icon ?? FallbackTagIcon;
  const badge = (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border font-medium leading-none',
        size === 'sm' ? 'h-5 px-1.5 text-[11px]' : 'h-6 px-2 text-xs',
        style?.strong ? 'border-transparent bg-ink-1 text-surface' : 'border-line-strong bg-surface text-ink-1',
      )}
    >
      <Icon aria-hidden className={size === 'sm' ? 'size-3' : 'size-3.5'} />
      {tag}
    </span>
  );
  const tip = note && note !== tag ? note : style?.hint;
  return tip ? <Tooltip content={tip}>{badge}</Tooltip> : badge;
}

/** Number of citing documents per decision id (filled in once the mention text is loaded). */
export type CiteCounts = Map<EntityId, number>;

export function DecisionsSection({ adr, citeCounts }: { adr: Adr; citeCounts?: CiteCounts }) {
  const atlas = useAtlas();
  const groups = useMemo(() => decisionGroups(atlas, adr), [atlas, adr]);
  const [params, setParams] = useSearchParams();
  const tag = params.get('tag') ?? undefined;
  const [expandAll, setExpandAll] = useState(false);

  const tags = useMemo(() => {
    const m = new Map<string, number>();
    for (const g of groups) for (const n of g.nodes) for (const d of [n.d, ...n.children]) if (d.tag) m.set(d.tag, (m.get(d.tag) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => (DECISION_TAG_ORDER.indexOf(a[0]) + 99) % 99 - (DECISION_TAG_ORDER.indexOf(b[0]) + 99) % 99);
  }, [groups]);

  const total = adr.decisions.length;
  const shown = useMemo(() => {
    if (!tag) return groups;
    return groups
      .map(g => ({
        ...g,
        nodes: g.nodes
          .map(n => ({ ...n, children: n.children.filter(c => c.tag === tag) }))
          .filter(n => n.d.tag === tag || n.children.length > 0),
      }))
      .filter(g => g.nodes.length > 0);
  }, [groups, tag]);

  // Long ADRs (ADR-0037: dozens of cards with nested items) mount their cards progressively: the
  // cards up to a deep-linked one (#d15) first, the rest one batch per idle slot.
  const location = useLocation();
  // The unit is one decision (a card or a lettered item inside it); `units[i]` is the number of
  // decisions before the i-th top-level card.
  const flat = useMemo(() => shown.flatMap(g => g.nodes), [shown]);
  const units = useMemo(() => {
    let n = 0;
    return flat.map(x => {
      const o = n;
      n += 1 + x.children.length;
      return o;
    });
  }, [flat]);
  const totalUnits = flat.reduce((n, x) => n + 1 + x.children.length, 0);
  const first = useMemo(() => {
    const id = hashId(location.hash);
    let at = -1;
    if (id) {
      flat.forEach((x, i) => {
        if (x.d.anchor === id || `d${x.d.key}` === id) at = units[i];
        x.children.forEach((c, j) => {
          if (c.anchor === id || `d${c.key}` === id) at = units[i] + 1 + j;
        });
      });
    }
    return Math.max(8, at + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flat, units]);
  const mounted = useProgressiveCount(totalUnits, first, 4);
  const groupStart = useMemo(() => {
    let n = 0;
    return shown.map(g => {
      const o = n;
      n += g.nodes.length;
      return o;
    });
  }, [shown]);

  const setTag = (t?: string) => {
    const next = new URLSearchParams(params);
    if (t) next.set('tag', t);
    else next.delete('tag');
    setParams(next, { replace: true, preventScrollReset: true });
  };

  return (
    <PageSection
      id="decisions"
      title="决策"
      count={total}
      description={adr.scheme === 'prose' ? '这份 ADR 的决策写成一段正文。' : undefined}
      actions={
        total > 1 && (
          <Button variant="ghost" size="sm" onClick={() => setExpandAll(v => !v)} aria-pressed={expandAll} className="max-md:h-11">
            <ListChecks />
            {expandAll ? '全部收起' : '全部展开'}
          </Button>
        )
      }
    >
      {tags.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="按来源标注筛选">
          <TagFilterButton on={!tag} onClick={() => setTag(undefined)} label="全部" n={total} />
          {tags.map(([t, n]) => (
            <TagFilterButton key={t} on={tag === t} onClick={() => setTag(tag === t ? undefined : t)} label={t} n={n} tag={t} />
          ))}
        </div>
      )}
      {total === 0 && <Muted>没有解析出编号的决策；见下方原文。</Muted>}
      <div className="flex min-w-0 flex-col gap-6">
        {shown.map((g, gi) => (g.nodes.length === 0 || units[groupStart[gi]] < mounted) && (
          <div key={g.key} className="min-w-0">
            {g.title && (
              <h3 className="mb-2 flex items-center gap-2 text-[13px] font-semibold text-ink-1">
                <span aria-hidden className="h-3.5 w-[3px] rounded-full bg-ink-3" />
                <MarkdownView text={g.title} inline linkRefs={false} />
                <span className="tabular text-xs font-normal text-ink-3">{g.nodes.reduce((s, n) => s + 1 + n.children.length, 0)}</span>
              </h3>
            )}
            <ol className="flex min-w-0 flex-col gap-2.5">
              {g.nodes.map((n, ni) => {
                const at = units[groupStart[gi] + ni];
                if (at >= mounted) return null;
                return (
                  // Off-screen cards skip layout and paint (long ADRs carry dozens of nested cards);
                  // the padding keeps the :target ring inside the containment box.
                  <li key={n.d.id} className="-m-0.5 p-0.5 [contain-intrinsic-size:auto_240px] [content-visibility:auto]">
                    <DecisionCard adr={adr} node={n} expandAll={expandAll} citeCounts={citeCounts} childLimit={mounted - at - 1} />
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
      </div>
    </PageSection>
  );
}

function TagFilterButton({ on, onClick, label, n, tag }: { on: boolean; onClick: () => void; label: string; n: number; tag?: string }) {
  const Icon = tag ? DECISION_TAG[tag]?.icon ?? FallbackTagIcon : undefined;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors max-md:h-11',
        on ? 'border-ink-1 bg-ink-1 text-surface' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink-1',
      )}
    >
      {Icon && <Icon aria-hidden className="size-3.5" />}
      {label}
      <span className={cn('tabular', on ? 'text-surface/75' : 'text-ink-3')}>{n}</span>
    </button>
  );
}

function DecisionCard({
  adr, node, expandAll, citeCounts, nested, childLimit,
}: { adr: Adr; node: DecisionNode; expandAll: boolean; citeCounts?: CiteCounts; nested?: boolean; childLimit?: number }) {
  const atlas = useAtlas();
  const d = node.d;
  const anchor = d.anchor ?? `d${d.key}`;
  const rel = useMemo(() => relationsOfDecision(atlas, adr, d), [atlas, adr, d]);
  const cites = citeCounts?.get(d.id);
  const lines = d.src?.line ? { start: d.src.line, end: d.src.endLine ?? d.src.line } : undefined;
  return (
    <article
      id={anchor}
      className={cn(
        'group/dec min-w-0 rounded-xl border border-line bg-surface transition-shadow target:border-ink-1 target:shadow-[0_0_0_1px_var(--ink-1)]',
        SCROLL_MT,
        nested && 'rounded-lg bg-wash/40',
      )}
      data-testid="decision-card"
    >
      <div className="flex min-w-0 items-start gap-3 px-3.5 pt-3 md:px-4">
        <a
          href={`#${anchor}`}
          className={cn(
            'relative mt-px inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md border border-line-strong px-1.5 font-mono text-[12px] font-semibold text-ink-1 no-underline hover:border-ink-1',
            "pointer-coarse:after:absolute pointer-coarse:after:-inset-2.5 pointer-coarse:after:content-['']",
          )}
          aria-label={`决策 ${d.key} 的链接`}
        >
          {d.key}
        </a>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <Link to={entityHref(d.id)} className="min-w-0 text-[14px] font-medium leading-snug text-ink-1 no-underline hover:underline hover:decoration-line-strong hover:underline-offset-2">
              {d.title || `决策 ${d.key}`}
            </Link>
            <DecisionTag tag={d.tag} note={d.note} />
            {d.aliases && d.aliases.length > 1 && <span className="text-[11px] text-ink-3">含 {d.aliases.join('、')}</span>}
          </div>
          {d.note && d.note !== d.tag && <div className="mt-0.5 text-xs leading-relaxed text-ink-3">{d.note}</div>}
        </div>
        <div className="-mr-1.5 -mt-1 flex shrink-0 items-center">
          <CopyLinkButton anchor={anchor} label="复制决策链接" />
          <Tooltip content="决策页">
            <Link to={entityHref(d.id)} aria-label={`打开决策 ${d.key} 的页面`} className="inline-flex size-8 items-center justify-center rounded-md text-ink-3 hover:bg-wash hover:text-ink-1 max-md:size-11">
              <ArrowUpRight className="size-3.5" />
            </Link>
          </Tooltip>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-2 px-3.5 pb-3 pl-[3.25rem] pt-1.5 max-sm:pl-3.5 md:px-4 md:pl-[3.4rem]">
        {d.text && (
          <Clamp key={String(expandAll)} lines={6} defaultOpen={expandAll} contentClassName="text-[13px] leading-relaxed">
            <MarkdownView text={stripLead(d.text)} docPath={adr.path} sha={adr.src?.sha} className="text-[13px] [&_p]:my-1.5" />
          </Clamp>
        )}
        {d.truncated && <Muted className="text-xs">正文超过 6000 字，已截断；全文见原文。</Muted>}
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
          {lines && (
            <Link
              to={entityHref(adr.id, { lines })}
              className={cn(HIT, 'inline-flex items-center gap-1 text-ink-3 no-underline hover:text-ink-1')}
              title="在下方原文中高亮这几行"
            >
              <FileText className="size-3.5" aria-hidden />
              原文 L{lines.start}
              {lines.end !== lines.start ? `–${lines.end}` : ''}
            </Link>
          )}
          {d.steps && d.steps.length > 0 && (
            <span className="inline-flex flex-wrap items-center gap-1 text-ink-3">
              步骤
              {d.steps.map(s => (
                <Link
                  key={s.n}
                  to={entityHref(adr.id, { lines: { start: s.line } })}
                  className="tabular relative inline-flex h-6 min-w-6 items-center justify-center rounded border border-line px-1 text-[11px] text-ink-2 no-underline hover:border-line-strong hover:text-ink-1 max-md:h-8 max-md:min-w-8 pointer-coarse:after:absolute pointer-coarse:after:-inset-1.5 pointer-coarse:after:content-['']"
                  title={`第 ${s.n} 步（原文第 ${s.line} 行）`}
                >
                  {s.n}
                </Link>
              ))}
            </span>
          )}
          {rel.inbound.map((r, i) => (
            <span key={`i${i}`} className="inline-flex items-center gap-1 text-ink-2">
              <span className="text-ink-3">{RELATION[r.type]?.inLabel ?? r.type}于</span>
              <EntityChip id={r.from} size="sm" showTitle={false} />
            </span>
          ))}
          {rel.outgoing.map((r, i) => (
            <span key={`o${i}`} className="inline-flex items-center gap-1 text-ink-2">
              <span className="text-ink-3">{RELATION[r.type]?.label ?? r.type}</span>
              <EntityChip id={r.to} size="sm" showTitle={false} />
            </span>
          ))}
          {cites !== undefined && cites > 0 && (
            <Link
              to={{ search: `?cite=${encodeURIComponent(d.id)}`, hash: '#mentions' }}
              className={cn(HIT, 'tabular text-ink-3 no-underline hover:text-ink-1')}
              title="引用这条决策的文档"
            >
              被 {cites} 份文档引用
            </Link>
          )}
        </div>
        {node.children.length > 0 && (
          <ol className="mt-1 flex min-w-0 flex-col gap-2">
            {node.children.slice(0, childLimit ?? node.children.length).map(c => (
              <li key={c.id}>
                <DecisionCard adr={adr} node={{ d: c, children: [] }} expandAll={expandAll} citeCounts={citeCounts} nested />
              </li>
            ))}
          </ol>
        )}
      </div>
    </article>
  );
}

/** Drop the bold title prefix the card already shows ("**顺序。** …" → "…"). */
function stripLead(text: string): string {
  return text.replace(/^\s*\*\*[^*\n]{1,80}?\*\*\s*/, '');
}

