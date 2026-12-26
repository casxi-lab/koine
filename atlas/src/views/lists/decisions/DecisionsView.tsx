// /decisions (待你决定): on top what waits for the owner now, as the ledger has it (views/overview/LiveAsks.tsx; not on a
// past day). Below 决定清单, the owner decisions (待负责人决定, OD-…) of every project — open first, then decided,
// with what concluded each one (ADRs and records), the tasks it holds back, and the recommendation
// on the table. Filters (state, project, how it was decided, text) and grouping live in the URL.
// Long Chinese text: cards on every screen size, two in a row on a wide one, under the heading of their group. There
// are more than a thousand, each some hundred elements: only those near the screen are drawn (../virtual).

import { ArrowUpRight, CircleCheck, Group, Hourglass, MessageCircleQuestionMark } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';
import type { OwnerDecision } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { PageHeader } from '@/components/Layout';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { ProjectBadge, ProjectStripe } from '@/components/ProjectBadge';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { entityHref, useAtlas, WithoutPart } from '@/data';
import { dayOfTime, useAsOf } from '@/data/asof';
import { cn } from '@/lib/cn';
import { askedSrc } from '@/lib/entity';
import { mdToPlain } from '@/lib/format';
import { cellSrc } from '@/lib/ledger';
import { useMediaQuery } from '@/lib/media';
import { Clamp } from '@/views/task/ui';
import { StateChip } from '@/views/asof-ui';
import { RichTitle } from '@/components/RichTitle';
import { useAtlasAt } from '@/views/atlasAt';
import { LiveAsks } from '@/views/overview/LiveAsks';
import { byProject, OdStateBadge, projectOptions, ShortDay, SourceLinks } from '../bits';
import { FilterBar, SearchField, type Choice, type Facet } from '../filters';
import { useListParam, useResetParams, useStringParam, useUrlUpdate, writeParam } from '../url';
import { VirtualList, type ListItem } from '../virtual';

type StateFilter = 'all' | 'open' | 'decided';
type GroupBy = 'state' | 'project' | 'by';
const GROUPS: GroupBy[] = ['state', 'project', 'by'];
const GROUP_LABEL: Record<GroupBy, string> = { state: '状态', project: '项目', by: '决定依据' };
const FILTER_KEYS = ['q', 'st', 'p', 'by'] as const;

/** How an owner decision was concluded: by an ADR, only by a record or plan, or not yet. */
type ByKind = 'adr' | 'record' | 'none';
const BY_LABEL: Record<ByKind, string> = { adr: '由 ADR 决定', record: '由记录或计划决定', none: '尚未决定' };

const byKind = (o: OwnerDecision): ByKind =>
  o.state !== 'decided' ? 'none' : (o.decidedBy ?? []).some(id => id.startsWith('ADR-')) ? 'adr' : 'record';

const numOf = (o: OwnerDecision) => Number(/(\d+)$/.exec(o.number)?.[1] ?? 0);

/** Day the decision was taken: as written, else the day the row left the open table. */
const decidedDay = (o: OwnerDecision) => o.decidedDay ?? (o.removedIn ? dayOfTime(o.removedIn.t) : undefined);
const addedDay = (o: OwnerDecision) => (o.addedIn ? dayOfTime(o.addedIn.t) : undefined);

interface Row {
  o: OwnerDecision;
  hay: string;
  by: ByKind;
  firstAdr?: string;
}

export default function DecisionsView() {
  const update = useUrlUpdate();
  const [q, setQ] = useStringParam<string>('q', '');
  const [st, setSt] = useStringParam<StateFilter>('st', 'all', ['all', 'open', 'decided']);
  const [projects, setProjects] = useListParam('p');
  const [bys, setBys] = useListParam('by');
  const [group, setGroup] = useStringParam<GroupBy>('group', 'state', GROUPS);
  const reset = useResetParams(FILTER_KEYS);

  const { asOf } = useAsOf();
  // As of a past day: rows on the page by then, decided only once decided (deciding ADRs, the
  // conclusion and the removal from the table are left out before that).
  const atDay = useAtlasAt();
  const all = useMemo<Row[]>(
    () =>
      atDay.ofKind('owner-decision').map(o => ({
        o,
        by: byKind(o),
        firstAdr: (o.decidedBy ?? []).find(id => id.startsWith('ADR-')),
        hay: `${o.id} ${o.title} ${mdToPlain(o.question)} ${mdToPlain(o.concerns)} ${mdToPlain(o.recommendation)} ${mdToPlain(o.decidedText)} ${o.tasks.join(' ')} ${(o.decidedBy ?? []).join(' ')}`.toLowerCase(),
      })),
    [atDay],
  );

  const needle = q.trim().toLowerCase();
  const preds = useMemo(() => {
    const p = new Set(projects), b = new Set(bys);
    return {
      q: (r: Row) => !needle || needle.split(/\s+/).every(n => r.hay.includes(n)),
      st: (r: Row) => st === 'all' || r.o.state === st,
      p: (r: Row) => !p.size || p.has(r.o.project),
      by: (r: Row) => !b.size || b.has(r.by),
    };
  }, [needle, st, projects, bys]);
  type K = keyof typeof preds;
  const passes = (r: Row, except?: K) => (Object.keys(preds) as K[]).every(k => k === except || preds[k](r));
  const filtered = useMemo(() => all.filter(r => passes(r)), [all, preds]);

  const counts = useMemo(() => {
    const open = all.filter(r => r.o.state === 'open').length;
    return { open, decided: all.length - open };
  }, [all]);

  const facets: Facet[] = useMemo(() => {
    const count = (except: K, key: (r: Row) => string) => {
      const m = new Map<string, number>();
      for (const r of all) if (passes(r, except)) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
      return m;
    };
    const pc = count('p', r => r.o.project);
    const bc = count('by', r => r.by);
    return [
      { key: 'p', label: '项目', value: projects, onChange: setProjects, options: projectOptions(all.map(r => r.o.project), pc) },
      {
        key: 'by', label: '决定依据', value: bys, onChange: setBys,
        options: (['adr', 'record', 'none'] as ByKind[]).map(b => ({ value: b, text: BY_LABEL[b], label: BY_LABEL[b], count: bc.get(b) ?? 0 })),
      },
    ];
  }, [all, preds, projects, bys]);

  const groupChoice: Choice<string> = {
    key: 'group', label: '分组', icon: Group, value: group,
    options: GROUPS.map(g => ({ value: g, label: GROUP_LABEL[g] })),
    onChange: v => setGroup(v as GroupBy),
  };

  // Groups: open before decided (newest decision first), projects in lane order, ADRs by number.
  const groups = useMemo(() => {
    const key = (r: Row) => (group === 'state' ? r.o.state : group === 'project' ? r.o.project : r.firstAdr ?? `~${r.by}`);
    const m = new Map<string, Row[]>();
    for (const r of filtered) {
      const k = key(r);
      (m.get(k) ?? m.set(k, []).get(k)!).push(r);
    }
    const rowCmp = (a: Row, b: Row) =>
      Number(a.o.state === 'decided') - Number(b.o.state === 'decided') ||
      (decidedDay(b.o) ?? '').localeCompare(decidedDay(a.o) ?? '') ||
      byProject(a.o.project, b.o.project) ||
      numOf(a.o) - numOf(b.o);
    for (const rows of m.values()) rows.sort(rowCmp);
    const order = (k: string) =>
      group === 'state' ? (k === 'open' ? 0 : 1) : group === 'project' ? 0 : k.startsWith('ADR-') ? Number(k.slice(4)) : 1e4;
    return [...m].sort((a, b) => order(a[0]) - order(b[0]) || (group === 'project' ? byProject(a[0], b[0]) : a[0].localeCompare(b[0])));
  }, [filtered, group]);

  // Tailwind's lg, from which two cards stand in a row.
  const across = useMediaQuery('(min-width: 1024px)') ? 2 : 1;
  const items = useMemo(() => groups.flatMap(([k, rows]): ListItem<Row[]>[] => [
    { type: 'group', key: `group ${k}`, header: <GroupTitle group={group} k={k} />, count: rows.length },
    ...Array.from({ length: Math.ceil(rows.length / across) }, (_, i) => rows.slice(i * across, (i + 1) * across))
      .map((row): ListItem<Row[]> => ({ type: 'row', key: row.map(r => r.o.id).join(' '), row })),
  ]), [groups, group, across]);

  const byProjectSummary = useMemo(() => {
    const m = new Map<string, { open: number; decided: number }>();
    for (const r of all) {
      const s = m.get(r.o.project) ?? { open: 0, decided: 0 };
      s[r.o.state]++;
      m.set(r.o.project, s);
    }
    return [...m].sort((a, b) => byProject(a[0], b[0]));
  }, [all]);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="待你决定"
        description={asOf ? '各项目提给你的决定。' : '上面是现在等你的事，随台账更新；下面是各项目提给你的全部决定。标题旁与手机底栏上的数，是要你动手的几件：挡着在做的任务的问题、等你批准的合并、停下待你处置的任务。'}
        className="pb-1"
      />
      {/* These are the overview's, for which the board's part of the ledger is enough: the same as the number in the bottom bar. */}
      {!asOf && <WithoutPart value={false}><LiveAsks title="现在等你的" whole /></WithoutPart>}

      <header className={cn('min-w-0', !asOf && 'mt-4 border-t border-line pt-5')}>
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-[15px] font-semibold text-ink-1">决定清单</h2>
          <span className="tabular text-xs text-ink-3" data-testid="od-count">
            显示 {filtered.length} / {all.length} 项 · 待决定 {counts.open} · 已决定 {counts.decided}
            {asOf && <span className="ml-1.5 rounded bg-wash px-1.5 py-0.5 text-ink-2">截至 {asOf}</span>}
          </span>
        </div>
        <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-ink-2">
          各状态页「待负责人决定」表中的事项：仍待决定的排在前面，已决定的列出作出决定的 ADR 或记录。“涉及”与“推荐默认与决定前的处理”取自原表。
        </p>
      </header>

      <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5" data-testid="od-projects">
        {byProjectSummary.map(([p, s]) => {
          const on = projects.length === 1 && projects[0] === p;
          return (
            <button
              key={p}
              type="button"
              aria-pressed={on}
              onClick={() => update(prm => writeParam(prm, 'p', on ? undefined : p))}
              className={cn(
                'flex min-h-11 min-w-0 flex-col gap-1.5 rounded-xl border bg-surface px-3 py-2.5 text-left transition-colors hover:border-line-strong',
                on ? 'border-ink-1/40 shadow-[0_0_0_1px_var(--line-strong)]' : 'border-line',
              )}
            >
              <ProjectBadge project={p} size="sm" className="self-start" />
              <span className="flex items-baseline gap-3 text-xs text-ink-2">
                <span className="inline-flex items-baseline gap-1">
                  <span className={cn('text-[18px] font-semibold leading-none', s.open ? 'text-ink-1' : 'text-ink-3')}>{s.open}</span>待决定
                </span>
                <span className="inline-flex items-baseline gap-1">
                  <span className="text-[18px] font-semibold leading-none text-ink-2">{s.decided}</span>已决定
                </span>
              </span>
              <SplitMeter open={s.open} decided={s.decided} />
            </button>
          );
        })}
      </div>

      <div className="flex min-w-0 flex-col gap-2 md:flex-row md:items-center">
        <SegmentedControl
          aria-label="状态"
          value={st}
          onChange={setSt}
          className="self-start"
          options={[
            { value: 'all', label: <>全部 <span className="tabular text-ink-3">{all.length}</span></> },
            { value: 'open', label: <><Hourglass />待决定 <span className="tabular text-ink-3">{counts.open}</span></> },
            { value: 'decided', label: <><CircleCheck />已决定 <span className="tabular text-ink-3">{counts.decided}</span></> },
          ]}
        />
        <FilterBar
          className="min-w-0 flex-1"
          search={<SearchField value={q} onChange={setQ} placeholder="搜索编号、问题、任务、ADR" testId="od-search" />}
          facets={facets}
          choices={[groupChoice]}
          onReset={reset}
          resultCount={filtered.length}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={MessageCircleQuestionMark}
          title="没有符合条件的待决事项"
          action={<Button variant="secondary" onClick={reset}>清除筛选</Button>}
        >
          放宽状态、项目或决定依据，或换一个关键词。
        </EmptyState>
      ) : (
        <VirtualList
          testId="od-list"
          ariaLabel="决定清单"
          items={items}
          gap={10}
          keepGroups
          estimate={it => (it.type === 'group' ? 40 : 360)}
          renderGroup={it => (
            <h3 className="flex min-w-0 items-center gap-2 pt-3 text-[14px] font-semibold text-ink-1">
              {it.header}
              <span className="tabular text-xs font-normal text-ink-3">{it.count}</span>
            </h3>
          )}
          renderRow={row => (
            <div className="grid min-w-0 gap-2.5 lg:grid-cols-2">{row.map(r => <OdCard key={r.o.id} o={r.o} />)}</div>
          )}
        />
      )}
    </div>
  );
}

function GroupTitle({ group, k }: { group: GroupBy; k: string }) {
  const atlas = useAtlas();
  if (group === 'state') return <OdStateBadge state={k as 'open' | 'decided'} size="md" />;
  if (group === 'project') return <ProjectBadge project={k} />;
  if (k.startsWith('~')) return <span>{BY_LABEL[k.slice(1) as ByKind]}</span>;
  const a = atlas.getAs(k, 'adr');
  return (
    <span className="flex min-w-0 items-center gap-2">
      <EntityChip id={k} showTitle={false} />
      <span className="min-w-0 truncate font-normal text-ink-2">{<RichTitle text={a?.title ?? ''} />}</span>
    </span>
  );
}

/** Open vs decided of one project: two thin segments with a 2 px surface gap; numbers printed beside. */
function SplitMeter({ open, decided }: { open: number; decided: number }) {
  const total = open + decided || 1;
  return (
    <span className="flex h-1.5 w-full gap-[2px]" aria-hidden>
      {open > 0 && <span className="h-full rounded-l-full bg-ink-1" style={{ width: `${(open / total) * 100}%` }} />}
      {decided > 0 && <span className={cn('h-full rounded-r-full bg-track', !open && 'rounded-l-full')} style={{ width: `${(decided / total) * 100}%` }} />}
    </span>
  );
}

/** True when a cell says nothing beyond the task chips shown in the footer ("—", or only those ids). */
function onlyTasks(md: string, tasks: string[]): boolean {
  let s = mdToPlain(md);
  for (const t of tasks) s = s.split(t).join('');
  return !/[\p{L}\p{N}]/u.test(s);
}

function OdCard({ o }: { o: OwnerDecision }) {
  const concerns = o.concerns && !onlyTasks(o.concerns, o.tasks) ? o.concerns : undefined;
  const decided = o.state === 'decided';
  const dd = decidedDay(o);
  const ad = addedDay(o);
  return (
    <article
      className="relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-xl border border-line bg-surface p-4 pl-5"
      data-testid="od-card"
    >
      <ProjectStripe project={o.project} className="absolute inset-y-3 left-0 w-[3px] rounded-l-none" />
      <header className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5">
        <Link to={entityHref(o.id)} className="font-mono text-[12.5px] font-semibold text-ink-1 no-underline hover:underline">
          {o.id}
        </Link>
        <OdStateBadge state={o.state} />
        <ProjectBadge project={o.project} size="sm" />
        <span className="ml-auto flex items-center gap-1.5 text-xs text-ink-3">
          {ad && (
            <span className="inline-flex items-center gap-1" title={`登记于 ${ad}`}>
              登记 <ShortDay day={ad} className="text-xs" />
            </span>
          )}
          {decided && dd && (
            <span className="inline-flex items-center gap-1" title={`决定于 ${dd}`}>
              · 决定 <ShortDay day={dd} className="text-xs" />
            </span>
          )}
        </span>
      </header>

      <div className="min-w-0">
        <Clamp lines={3} contentClassName="text-[14px] font-medium leading-relaxed text-ink-1">
          <MarkdownView text={o.question || o.title} docPath={askedSrc(o)?.path} sha={askedSrc(o)?.sha} inline />
        </Clamp>
      </div>

      {(concerns || o.recommendation) && (
        <dl className="grid min-w-0 gap-2 text-[13px]">
          {concerns && (
            <div className="min-w-0">
              <dt className="mb-0.5 text-xs text-ink-3">涉及的任务与判据</dt>
              <dd className="min-w-0 text-ink-2">
                <Clamp lines={2}>
                  <MarkdownView text={concerns} docPath={askedSrc(o)?.path} sha={askedSrc(o)?.sha} inline />
                </Clamp>
              </dd>
            </div>
          )}
          {o.recommendation && (
            <div className="min-w-0">
              <dt className="mb-0.5 text-xs text-ink-3">推荐默认与决定前的处理</dt>
              <dd className="min-w-0 text-ink-2">
                <Clamp lines={2}>
                  <MarkdownView text={o.recommendation} docPath={askedSrc(o)?.path} sha={askedSrc(o)?.sha} inline />
                </Clamp>
              </dd>
            </div>
          )}
        </dl>
      )}

      {decided && o.decidedText && (
        <div className="min-w-0 rounded-lg bg-wash px-3 py-2 text-[13px] text-ink-2">
          <div className="mb-0.5 text-xs text-ink-3">结论（原文）</div>
          <Clamp lines={2}>
            <MarkdownView text={o.decidedText} docPath={cellSrc(o)?.path} sha={cellSrc(o)?.sha} inline />
          </Clamp>
        </div>
      )}

      <footer className="flex min-w-0 flex-col gap-2 border-t border-line pt-2.5 text-xs">
        {o.tasks.length > 0 && (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="w-14 shrink-0 text-ink-3">任务</span>
            {o.tasks.map(t => (
              <StateChip key={t} id={t} size="sm" statusIcon showTitle={false} />
            ))}
          </div>
        )}
        {(o.decidedBy ?? []).length > 0 && (
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="w-14 shrink-0 text-ink-3">决定于</span>
            {(o.decidedBy ?? []).map(id => (
              <EntityChip key={id} id={id} size="sm" showTitle={id.startsWith('ADR-') ? false : undefined} className="min-w-0" />
            ))}
          </div>
        )}
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="w-14 shrink-0 text-ink-3">PR</span>
          {o.addedIn?.pr ? <EntityChip id={o.addedIn.pr} size="sm" showTitle={false} /> : <span className="text-ink-3">—</span>}
          {o.removedIn?.pr && (
            <>
              <span className="text-ink-3">→ 移出待决表</span>
              <EntityChip id={o.removedIn.pr} size="sm" showTitle={false} />
            </>
          )}
          <span className="ml-auto flex items-center gap-0.5">
            <SourceLinks src={o.src} compact />
            <Link
              to={entityHref(o.id)}
              className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'max-md:h-10')}
              aria-label={`打开 ${o.id}`}
            >
              打开 <ArrowUpRight />
            </Link>
          </span>
        </div>
      </footer>
    </article>
  );
}
