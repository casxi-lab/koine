// EntityTimeline: the history of one entity — status changes (statusHistory), register state
// changes (stateHistory), its change events, and related events (a task's records and PR merges,
// a version's checkpoints and plan changes, a milestone's task transitions) — newest first, on
// a rail. Each item links the PR, the commit on GitHub and the source document as it was at that
// commit. Embeddable on any entity page: <EntityTimeline id="krepi/0.1/F04/T08" />.

import { ExternalLink, GitCommitHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { ChangeEvent, Entity, EntityId, FindingState, PullRequest, StatusChange, Time } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { StatusIcon } from '@/components/StatusBadge';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { useAtlas, useTimeline, type Atlas } from '@/data';
import { atOrBefore, dayOfTime, parseWorkResult, useAsOf } from '@/data/asof';
import { cn } from '@/lib/cn';
import { plainTitle, shortSha } from '@/lib/format';
import { commitUrl, pathUrl } from '@/lib/github';
import { FINDING_STATE_LABEL } from '@/lib/labels';
import { sourcePageAt } from '@/lib/ledger';
import { StateChip } from '@/views/asof-ui';
import { md, relDay, timeOfDay } from './dates';
import { KIND_META, type FeedKind } from './events';
import { WorkBadge } from './Transition';

export interface EntityTimelineProps {
  id: EntityId;
  /** Show at most this many items before "显示全部" (default 12). */
  limit?: number;
  /** Include related events (records, PRs, child tasks, checkpoints). Default true. */
  related?: boolean;
  className?: string;
}

interface Item {
  key: string;
  t: Time;
  commit?: string;
  repo: string;
  pr?: EntityId;
  title: string;
  /** Entity the item is about when it is not the timeline's own entity. */
  about?: EntityId;
  kind: FeedKind | 'status' | 'state';
  from?: { work?: string; result?: string; state?: string };
  to?: { work?: string; result?: string; state?: string };
  removed?: boolean;
  note?: string;
}

const COVERED_BY_HISTORY = new Set<ChangeEvent['kind']>([
  'task-status', 'milestone-status', 'task-added', 'task-removed', 'finding-added', 'finding-removed', 'finding-state', 'od-added', 'od-removed',
]);

function statusItems(e: Entity): Item[] {
  const h = (e as { statusHistory?: StatusChange[] }).statusHistory;
  if (!h?.length) return [];
  const out: Item[] = [];
  let prev: { work?: string; result?: string } | undefined;
  for (const c of [...h].sort((a, b) => Date.parse(a.t) - Date.parse(b.t))) {
    const to = { work: c.work ?? prev?.work, result: c.result ?? prev?.result };
    out.push({
      key: `s:${c.commit}:${c.t}`,
      t: c.t,
      commit: c.commit,
      repo: 'casxi-build',
      pr: c.pr,
      kind: 'status',
      title: c.removed ? '从状态页删去' : !prev ? '列入状态页' : prev.work !== to.work ? '状态变化' : prev.result !== to.result ? '验证结果变化' : '说明更新',
      from: prev,
      to: c.removed ? undefined : to,
      removed: c.removed,
      note: c.note,
    });
    prev = to;
  }
  return out;
}

function stateItems(e: Entity): Item[] {
  const h = (e as { stateHistory?: { t: Time; commit: string; pr?: EntityId; state: string }[] }).stateHistory;
  if (!h?.length) return [];
  const out: Item[] = [];
  let prev: string | undefined;
  for (const c of [...h].sort((a, b) => Date.parse(a.t) - Date.parse(b.t))) {
    out.push({
      key: `st:${c.commit}:${c.t}`,
      t: c.t,
      commit: c.commit,
      repo: 'casxi-build',
      pr: c.pr,
      kind: 'state',
      title: !prev ? '登记' : c.state === 'deleted' ? '移出登记表' : '状态变化',
      from: prev ? { state: prev } : undefined,
      to: { state: c.state },
    });
    prev = c.state;
  }
  return out;
}

const STATE_KINDS = new Set<ChangeEvent['kind']>([
  'finding-added', 'finding-removed', 'finding-state', 'od-added', 'od-removed', 'checkpoint-tagged', 'tag',
]);

function eventItem(ev: ChangeEvent, self: EntityId): Item {
  const repo = ev.kind === 'component-pr' && ev.pr ? ev.pr.split('#')[0] : ev.kind === 'tag' ? ev.entity.slice(4).split('/')[0] : 'casxi-build';
  const status = ev.kind === 'task-status' || ev.kind === 'milestone-status' || ev.kind === 'task-added' || ev.kind === 'task-removed';
  // Register states and tag SHAs are drawn as badges; a path (ADR file, stage plan) becomes a chip.
  const stateKind = STATE_KINDS.has(ev.kind);
  const path = !status && !stateKind && ev.to?.endsWith('.md') ? ev.to : undefined;
  return {
    key: ev.id,
    t: ev.t,
    commit: ev.commit,
    repo,
    pr: ev.pr,
    kind: ev.kind,
    title: ev.title,
    about: ev.entity !== self ? ev.entity : path && path !== self ? path : undefined,
    from: status ? parseWorkResult(ev.from) : stateKind && ev.from ? { state: ev.from } : undefined,
    to: status ? parseWorkResult(ev.to) : stateKind && ev.to ? { state: ev.to } : undefined,
    note: ev.note,
  };
}

function buildItems(atlas: Atlas, e: Entity, events: ChangeEvent[], related: boolean): Item[] {
  const items: Item[] = [...statusItems(e), ...stateItems(e)];
  const hasHistory = items.length > 0;
  const seen = new Set<string>();
  const add = (it: Item) => {
    if (seen.has(it.key)) return;
    seen.add(it.key);
    items.push(it);
  };
  const relatedIds = new Set<EntityId>();
  const childTasks = new Set<EntityId>();
  if (related) {
    if (e.kind === 'task') for (const r of e.records) relatedIds.add(r);
    if (e.kind === 'version') for (const c of e.checkpoints) relatedIds.add(c);
    if (e.kind === 'milestone') for (const t of e.tasks) childTasks.add(t);
  }
  for (const ev of events) {
    if (ev.entity === e.id) {
      if (hasHistory && COVERED_BY_HISTORY.has(ev.kind)) continue;
      add(eventItem(ev, e.id));
    } else if (relatedIds.has(ev.entity) || (childTasks.has(ev.entity) && ev.kind === 'task-status')) {
      add(eventItem(ev, e.id));
    }
  }
  // A task's PR merges (casxi-build PRs appear as status commits already; component PRs here).
  if (related && e.kind === 'task') {
    for (const id of e.prs) {
      const pr = atlas.getAs(id, 'pr') as PullRequest | undefined;
      if (!pr?.mergedAt || pr.repo === 'casxi-build') continue;
      add({ key: `pr:${pr.id}`, t: pr.mergedAt, commit: pr.mergeCommit, repo: pr.repo, pr: pr.id, kind: 'component-pr', title: `合并 ${pr.id}：${plainTitle(pr.title)}` });
    }
  }
  return items.sort((a, b) => Date.parse(b.t) - Date.parse(a.t));
}

export function EntityTimeline({ id, limit = 12, related = true, className }: EntityTimelineProps) {
  const atlas = useAtlas();
  const e = atlas.get(id);
  const tl = useTimeline();
  const { asOf } = useAsOf();
  const [all, setAll] = useState(false);
  const items = useMemo(() => (e ? buildItems(atlas, e, tl.value.events, related) : []), [atlas, e, tl.value.events, related]);

  if (!e) return null;
  if (tl.status === 'loading' && items.length === 0) {
    return (
      <div className={cn('flex flex-col gap-3', className)} aria-busy="true">
        {[0, 1, 2].map(i => (
          <Skeleton key={i} className="h-12 rounded-lg" />
        ))}
      </div>
    );
  }
  if (items.length === 0) return <EmptyState className={className} title="没有记录到变化">这个实体在 casxi-build 的历史中没有状态变化或事件。</EmptyState>;

  const shown = all ? items : items.slice(0, limit);
  // Index of the first item at or before the as-of day (the "截至" divider goes above it).
  const cut = asOf ? shown.findIndex(it => atOrBefore(it.t, asOf)) : -1;
  return (
    <div className={cn('min-w-0', className)} data-testid="entity-timeline">
      <ol className="relative flex min-w-0 flex-col">
        <span aria-hidden className="absolute bottom-3 left-[11px] top-3 w-px bg-line" />
        {shown.map((it, i) => (
          <li key={it.key} className="min-w-0">
            {asOf && i === (cut < 0 ? shown.length : cut) && cut !== 0 && <AsOfDivider day={asOf} />}
            <TimelineItem item={it} entity={e} future={!!asOf && !atOrBefore(it.t, asOf)} />
          </li>
        ))}
        {asOf && cut < 0 && shown.length > 0 && <AsOfDivider day={asOf} />}
      </ol>
      {items.length > shown.length && (
        <div className="pl-8 pt-1">
          <Button variant="ghost" size="sm" onClick={() => setAll(true)} className="max-md:h-11">
            显示全部 {items.length} 项
          </Button>
        </div>
      )}
      {tl.status === 'loading' && <div className="pl-8 pt-1 text-xs text-ink-3">正在载入相关事件…</div>}
    </div>
  );
}

function AsOfDivider({ day }: { day: string }) {
  return (
    <div className="relative flex items-center gap-2 py-1.5 pl-8 text-[11px] font-medium text-ink-2">
      <span aria-hidden className="absolute left-[7px] size-[9px] rounded-full border-2 border-surface bg-ink-1" />
      <span className="h-px flex-1 bg-ink-1/30" />
      截至 {day}
      <span className="h-px w-6 bg-ink-1/30" />
    </div>
  );
}

const stateLabel = (s?: string) => (s ? FINDING_STATE_LABEL[s as FindingState] ?? (s === 'deleted' ? '已移出' : s) : '—');

function Pair({ it }: { it: Item }) {
  if (it.kind === 'status' || it.kind === 'task-status' || it.kind === 'milestone-status' || it.kind === 'task-added' || it.kind === 'task-removed') {
    const f = it.from, t = it.to;
    if (!f?.work && !t?.work) return null;
    return (
      <span className="inline-flex flex-wrap items-center gap-1">
        {f?.work && <WorkBadge work={f.work as never} result={f.result as never} />}
        {f?.work && <span className="text-ink-3">→</span>}
        {t?.work ? <WorkBadge work={t.work as never} result={t.result as never} /> : <WorkBadge missing="已删除" />}
      </span>
    );
  }
  if (it.from?.state || it.to?.state) {
    return (
      <span className="inline-flex flex-wrap items-center gap-1">
        {it.from?.state && <Badge size="sm" className="text-[11px]">{stateLabel(it.from.state)}</Badge>}
        {it.from?.state && <span className="text-ink-3">→</span>}
        {it.to?.state && <Badge size="sm" className={cn('text-[11px]', /^[0-9a-f]{7}$/.test(it.to.state) && 'font-mono')}>{stateLabel(it.to.state)}</Badge>}
      </span>
    );
  }
  return null;
}

function TimelineItem({ item: it, entity: e, future }: { item: Item; entity: Entity; future: boolean }) {
  const atlas = useAtlas();
  const [open, setOpen] = useState(false);
  const day = dayOfTime(it.t);
  const work = (it.to?.work ?? it.from?.work) as Parameters<typeof StatusIcon>[0]['work'] | undefined;
  const Icon = it.kind === 'status' || it.kind === 'state' ? undefined : KIND_META[it.kind]?.icon;
  // The source document as it was at this commit (status page row, register row, or the file).
  const srcPath = sourcePageAt(e, it.t, atlas.docs.values());
  const docAtCommit = it.commit && srcPath && it.repo === 'casxi-build' ? pathUrl('casxi-build', it.commit, srcPath, atlas.repos) : undefined;
  const longNote = (it.note?.length ?? 0) > 160;
  // A file path names the entity that stands for the file (ADR, record, plan); skip it when that is this entity.
  const aboutId = it.about?.endsWith('.md') ? atlas.entityByPath.get(it.about)?.id ?? it.about : it.about;
  const about = aboutId && aboutId !== e.id ? aboutId : undefined;
  return (
    <div
      className={cn('relative flex min-w-0 gap-3 py-2 pl-0', future && 'opacity-45')}
      data-testid="entity-timeline-item"
    >
      <span className="relative z-[1] mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
        {(it.kind === 'status' || STATUS_EVENT.has(it.kind)) && work ? (
          <StatusIcon work={work} size={12} />
        ) : Icon ? (
          <Icon className="size-3.5 text-ink-3" aria-hidden />
        ) : (
          <span className="size-1.5 rounded-full bg-ink-3" />
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-[13px] font-medium text-ink-1">{it.title}</span>
          <time dateTime={it.t} className="tabular text-xs text-ink-3" title={it.t}>
            {md(day)} {timeOfDay(it.t)} · {relDay(day)}
          </time>
          {future && <span className="text-[11px] text-ink-3">晚于截至日</span>}
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          {about && <StateChip id={about} size="sm" statusIcon showTitle={it.kind !== 'record-added'} />}
          <Pair it={it} />
          {it.pr && atlas.get(it.pr) && <EntityChip id={it.pr} size="sm" showTitle={false} />}
          {it.commit && (
            <a
              href={commitUrl(it.repo, it.commit, atlas.repos)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-5 items-center gap-1 rounded px-1 font-mono text-[11px] text-ink-3 no-underline hover:bg-wash hover:text-ink-1 max-md:h-8"
              title={`在 GitHub 查看提交 ${it.repo}@${shortSha(it.commit)}`}
            >
              <GitCommitHorizontal className="size-3" aria-hidden />
              {shortSha(it.commit)}
            </a>
          )}
          {docAtCommit && (it.kind === 'status' || it.kind === 'state') && (
            <a
              href={docAtCommit}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-5 items-center gap-1 rounded px-1 text-[11px] text-ink-3 no-underline hover:bg-wash hover:text-ink-1 max-md:h-8"
              title={`${srcPath} 在该提交时的版本`}
            >
              <ExternalLink className="size-3" aria-hidden />
              当时的状态页
            </a>
          )}
        </div>
        {it.note && (
          <div className={cn('min-w-0 text-[13px] leading-relaxed text-ink-2', !open && longNote && 'line-clamp-2')}>
            <MarkdownView text={it.note} inline docPath={srcPath} repo="casxi-build" sha={it.commit} className="text-[13px] text-ink-2" />
          </div>
        )}
        {it.note && longNote && (
          <button type="button" className="self-start text-xs text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1" onClick={() => setOpen(v => !v)}>
            {open ? '收起' : '展开说明'}
          </button>
        )}
      </div>
    </div>
  );
}

const STATUS_EVENT = new Set<string>(['task-status', 'milestone-status', 'task-added', 'task-removed']);
