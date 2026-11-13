// Details of the selected node, edge or critical chain: summary, criteria progress, up- and
// downstream in the current view, and the way out to the entity page, the in-site source excerpt
// and GitHub. Desktop renders it as a non-modal side panel over the canvas; narrower screens in a
// bottom drawer with a close button and touch-sized actions (聚焦 closes it there: GraphPage).

import { ArrowRight, ArrowUpRight, Check, ChevronsDownUp, ChevronsUpDown, Circle, Crosshair, FileText, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import type { Criterion, EntityId, Milestone, SourceRef, Task } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { ProgressBar } from '@/components/ProgressBar';
import { ProgressRing } from '@/components/ProgressRing';
import { ProjectBadge } from '@/components/ProjectBadge';
import { SourceLink } from '@/components/SourceLink';
import { StatusBadge } from '@/components/StatusBadge';
import { buttonVariants } from '@/components/ui/button';
import { Sheet } from '@/components/ui/sheet';
import { entityHref, type Atlas } from '@/data';
import { useAtlasAt } from '@/views/atlasAt';
import { cn } from '@/lib/cn';
import { mdToPlain } from '@/lib/format';
import { useMediaQuery } from '@/lib/media';

/** Wide enough for a side panel beside a usable canvas; narrower screens get a bottom sheet. */
export const useWidePanel = () => useMediaQuery('(min-width: 1180px)');
import { StateChip } from '@/views/asof-ui';
import { EDGE_PREFIX } from './GraphCanvas';
import { LINK_LABEL, REL_LABEL } from './legend-data';
import { shortId, type GEdge, type GraphModel, type Rel } from './model';
import { graphHref, type GraphScope } from './scope';

export const CHAIN_PREFIX = 'chain:';

export interface DetailProps {
  model: GraphModel;
  scope: GraphScope;
  selected?: string;
  onClose: () => void;
  onSelect: (sel?: string) => void;
  onFocus: (id: EntityId) => void;
  onToggleCollapse: (milestone: EntityId) => void;
  /** Switch to the task level focused on a milestone. */
  onShowTasks: (milestone: EntityId) => void;
}

/** In-site source excerpt link (document page with the lines highlighted). */
function sourceHref(atlas: Atlas, src?: SourceRef): string | undefined {
  if (!src || src.repo !== 'casxi-build') return undefined;
  const doc = atlas.docByPath.get(src.path);
  if (!doc) return undefined;
  return entityHref(doc.id, src.line ? { lines: { start: src.line, end: src.endLine } } : { anchor: src.anchor });
}

export function DetailPanel(props: DetailProps) {
  const desktop = useWidePanel();
  const { selected, onClose } = props;
  const head = useDetailHead(props);
  // Esc closes the side panel from anywhere on the page (dialogs such as the palette handle their own).
  useEffect(() => {
    if (!desktop || !selected) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || document.querySelector('[role="dialog"]')) return;
      const t = e.target as HTMLElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [desktop, selected, onClose]);
  if (!desktop) {
    return (
      <Sheet
        open={!!selected && !!head}
        onOpenChange={o => !o && props.onClose()}
        // Room on the right for the close button.
        title={<span className="block pr-10">{head?.title ?? '详情'}</span>}
        description={head?.description}
        mode="drawer"
      >
        {/* Positioned against the drawer itself (the scroll area is not positioned), so it stays
            in the top-right corner while the details scroll. */}
        <button
          type="button"
          onClick={props.onClose}
          className="absolute right-2 top-3 inline-flex size-11 items-center justify-center rounded-lg text-ink-2 hover:bg-wash hover:text-ink-1"
          aria-label="关闭详情"
          data-testid="graph-detail-close"
        >
          <X className="size-5" />
        </button>
        {selected && <DetailBody {...props} />}
      </Sheet>
    );
  }
  return (
    <AnimatePresence>
      {selected && head && (
        <motion.aside
          key="detail"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 24 }}
          transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
          className="absolute inset-y-0 right-0 z-30 flex w-[min(400px,calc(100%-3rem))] flex-col border-l border-line bg-surface shadow-pop"
          aria-label="详情"
          data-testid="graph-detail"
        >
          <div className="flex items-start gap-3 border-b border-line px-4 py-3.5">
            <div className="min-w-0 flex-1">
              <h2 className="text-[15px] font-semibold leading-snug text-ink-1 [overflow-wrap:anywhere]">{head.title}</h2>
              {head.description && <div className="mt-0.5 text-[12px] text-ink-3">{head.description}</div>}
            </div>
            <button
              type="button"
              onClick={props.onClose}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-wash hover:text-ink-1"
              aria-label="关闭详情"
            >
              <X className="size-4" />
            </button>
          </div>
          <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-4 py-4">
            <motion.div key={selected} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.16 }}>
              <DetailBody {...props} />
            </motion.div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function useDetailHead({ model, selected }: DetailProps): { title: ReactNode; description?: ReactNode } | undefined {
  const atlas = useAtlasAt();
  if (!selected) return undefined;
  if (selected.startsWith(CHAIN_PREFIX)) {
    const c = model.chains.find(x => x.version === selected.slice(CHAIN_PREFIX.length));
    const v = atlas.getAs(c?.version, 'version');
    return c ? { title: `关键链 · ${c.tasks.length} 级`, description: `${v?.title ?? c.version} 未完成任务经验收依赖的最长链` } : undefined;
  }
  if (selected.startsWith(EDGE_PREFIX)) {
    const e = model.edges.find(x => x.id === selected.slice(EDGE_PREFIX.length));
    if (!e) return undefined;
    const name = (id: string) => shortId(model.byId.get(id)?.entity ?? id);
    return { title: `${LINK_LABEL[e.kind]}${e.count > 1 ? ` ×${e.count}` : ''}`, description: `${name(e.source)} → ${name(e.target)}` };
  }
  const n = model.byId.get(selected);
  if (n?.stub && (n.members?.length ?? 0) > 1) {
    const v = atlas.getAs(n.version, 'version');
    return { title: `${v?.title ?? n.version} · ${n.members!.length} 项`, description: '范围外的任务（跨项目引用）' };
  }
  const e = n?.entity ? atlas.get(n.entity) : atlas.get(selected);
  if (!e) return undefined;
  return { title: e.title, description: <span className="font-mono">{e.id}</span> };
}

function DetailBody(props: DetailProps) {
  const atlas = useAtlasAt();
  const { model, selected } = props;
  if (!selected) return null;
  if (selected.startsWith(CHAIN_PREFIX)) return <ChainDetail {...props} version={selected.slice(CHAIN_PREFIX.length)} />;
  if (selected.startsWith(EDGE_PREFIX)) {
    const e = model.edges.find(x => x.id === selected.slice(EDGE_PREFIX.length));
    return e ? <EdgeDetail edge={e} /> : null;
  }
  const n = model.byId.get(selected);
  if (n?.stub && (n.members?.length ?? 0) > 1) return <StubDetail {...props} nodeId={n.id} />;
  const ent = atlas.get(n?.entity ?? selected);
  if (ent?.kind === 'task') return <TaskDetail {...props} task={ent} nodeId={n?.id ?? ent.id} />;
  if (ent?.kind === 'milestone') return <MilestoneDetail {...props} milestone={ent} nodeId={n?.id ?? ent.id} />;
  return null;
}

// ------------------------------------------------------------------------------------------------

function Section({ title, count, children, className }: { title: ReactNode; count?: number; children: ReactNode; className?: string }) {
  return (
    <section className={cn('min-w-0', className)}>
      <h3 className="mb-1.5 flex items-center gap-1.5 text-[12px] font-medium text-ink-3">
        {title}
        {count !== undefined && <span className="tabular font-normal">{count}</span>}
      </h3>
      {children}
    </section>
  );
}

function Clamp({ children, lines = 5 }: { children: ReactNode; lines?: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-w-0">
      <div className={cn('text-[13px] leading-relaxed text-ink-1', !open && 'overflow-hidden')} style={!open ? { display: '-webkit-box', WebkitLineClamp: lines, WebkitBoxOrient: 'vertical' } : undefined}>
        {children}
      </div>
      <button type="button" onClick={() => setOpen(o => !o)} className="mt-1 text-[12px] text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1">
        {open ? '收起' : '展开全文'}
      </button>
    </div>
  );
}

/** Action buttons; at least 44 px tall on phones and touch screens. */
function Actions({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 max-md:*:min-h-11 max-md:*:px-3.5 pointer-coarse:*:min-h-11 pointer-coarse:*:px-3.5" data-testid="graph-detail-actions">
      {children}
    </div>
  );
}

function SourceActions({ src }: { src?: SourceRef }) {
  const atlas = useAtlasAt();
  const href = sourceHref(atlas, src);
  return (
    <>
      {href && (
        <Link to={href} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
          <FileText /> 原文
        </Link>
      )}
      <SourceLink src={src} variant="button" label="GitHub" />
    </>
  );
}

/** Up- and downstream nodes of a node in the drawn graph, grouped by link kind. */
function Links({ model, nodeId, onSelect }: { model: GraphModel; nodeId: string; onSelect: (s?: string) => void }) {
  const ups = model.edges.filter(e => e.target === nodeId);
  const downs = model.edges.filter(e => e.source === nodeId);
  const row = (e: GEdge, other: string) => {
    const n = model.byId.get(other);
    const id = n?.entity ?? other;
    return (
      <li key={e.id} className="flex min-w-0 items-center gap-1.5">
        <span className="flex min-w-0 shrink"><StateChip id={id} size="sm" statusIcon /></span>
        {e.count > 1 && <span className="tabular text-[11px] text-ink-3">×{e.count}</span>}
        {e.kind !== 'depends' && <span className="shrink-0 text-[11px] text-ink-3">{LINK_LABEL[e.kind]}</span>}
        {e.chain && <span className="shrink-0 text-[11px] font-medium text-ink-1">关键链</span>}
        <button
          type="button"
          className="ml-auto inline-flex h-6 shrink-0 items-center rounded px-1.5 text-[11px] text-ink-3 hover:bg-wash hover:text-ink-1 max-md:h-11 max-md:px-3"
          onClick={() => onSelect(n ? n.id : undefined)}
          title="在图中选中"
        >
          定位
        </button>
      </li>
    );
  };
  if (!ups.length && !downs.length) return <p className="text-[12px] text-ink-3">当前视图中没有与它相连的节点。</p>;
  return (
    <div className="flex flex-col gap-3">
      {ups.length > 0 && (
        <Section title="上游（它等待）" count={ups.length}>
          <ul className="flex flex-col gap-1">{ups.map(e => row(e, e.source))}</ul>
        </Section>
      )}
      {downs.length > 0 && (
        <Section title="下游（等待它）" count={downs.length}>
          <ul className="flex flex-col gap-1">{downs.map(e => row(e, e.target))}</ul>
        </Section>
      )}
    </div>
  );
}

function CriteriaList({ task }: { task: Task }) {
  const atlas = useAtlasAt();
  const crits = task.criteria.map(id => atlas.getAs(id, 'criterion')).filter((c): c is Criterion => !!c);
  if (!crits.length) return null;
  const done = crits.filter(c => c.checked).length;
  return (
    <Section title={<>完成判据 <span className="tabular font-semibold text-ink-1">{done}/{crits.length}</span> 已勾选</>}>
      <div className="mb-2 flex h-1.5 gap-[2px] overflow-hidden rounded-full" role="img" aria-label={`已勾选 ${done}，共 ${crits.length}`}>
        {crits.map(c => {
          const last = c.progress[c.progress.length - 1];
          const partial = !c.checked && last && last.total > 0 ? last.done / last.total : 0;
          return (
            <span key={c.id} className="relative h-full flex-1 bg-track">
              <span className="absolute inset-y-0 left-0 bg-good" style={{ width: c.checked ? '100%' : `${partial * 100}%`, opacity: c.checked ? 1 : 0.55 }} />
            </span>
          );
        })}
      </div>
      <ul className="flex flex-col gap-1">
        {crits.map(c => {
          const last = c.progress[c.progress.length - 1];
          return (
            <li key={c.id} className="flex min-w-0 items-start gap-2 text-[12.5px] leading-snug">
              <span className="mt-[3px] shrink-0">
                {c.checked ? <Check className="size-3.5 text-good" strokeWidth={3} aria-label="已勾选" /> : <Circle className="size-3.5 text-ink-3" aria-label="未勾选" />}
              </span>
              <EntityLink id={c.id} className="shrink-0 font-mono text-[12px] no-underline">{c.key}</EntityLink>
              <span className="min-w-0 flex-1 text-ink-2" title={mdToPlain(c.text)}>
                {mdToPlain(c.text, 96)}
              </span>
              {!c.checked && last && <span className="tabular shrink-0 text-[11px] text-ink-1">{last.text ?? `${last.done}/${last.total}`}</span>}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

function TaskDetail({ task: t, nodeId, model, scope, onFocus, onSelect }: DetailProps & { task: Task; nodeId: string }) {
  const atlas = useAtlasAt();
  const node = model.byId.get(nodeId);
  const statusPath = atlas.docFor(atlas.getAs(t.version, 'version')?.statusPage ?? '')?.path;
  const chainLen = model.chains.find(c => c.version === t.version)?.tasks.length;
  return (
    <div className="flex flex-col gap-4" data-testid="graph-detail-task">
      <div className="flex flex-wrap items-center gap-1.5">
        <StatusBadge work={t.work} result={t.result} showResult />
        <ProjectBadge project={t.project} />
        {t.queue !== undefined && <span className="tabular rounded-md bg-wash-strong px-1.5 font-mono text-[11px] leading-6 text-ink-2">队列 #{t.queue}</span>}
        {t.active && <span className="rounded-md border border-good/50 px-1.5 text-[11px] font-medium leading-6 text-ink-1">活动位</span>}
        {node?.chain && chainLen && (
          <button type="button" onClick={() => onSelect(CHAIN_PREFIX + t.version)} className="rounded-md border border-ink-1/60 px-1.5 text-[11px] font-medium leading-6 text-ink-1 hover:bg-wash">
            关键链 {node.chain.join('、')}/{chainLen}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink-3">
        <span>属于</span>
        <EntityChip id={t.milestone} size="sm" />
        {t.checkpoint && <EntityChip id={t.checkpoint} size="sm" showTitle={false} />}
      </div>
      <Actions>
        <Link to={entityHref(t.id)} className={buttonVariants({ variant: 'primary', size: 'sm' })} data-testid="graph-open-entity">
          打开任务页 <ArrowUpRight />
        </Link>
        <button type="button" className={buttonVariants({ variant: 'secondary', size: 'sm' })} onClick={() => onFocus(t.id)} disabled={scope.focus === t.id}>
          <Crosshair /> 聚焦
        </button>
        <SourceActions src={t.src} />
      </Actions>
      <Section title="交付物">
        <Clamp>
          <MarkdownView text={t.deliverable} docPath={t.src?.path} inline />
        </Clamp>
      </Section>
      <CriteriaList task={t} />
      <Links model={model} nodeId={nodeId} onSelect={onSelect} />
      {t.activeLabel && (
        <Section title="下一步">
          <div className="text-[13px] leading-relaxed text-ink-1">
            <MarkdownView text={t.activeLabel} docPath={statusPath} inline />
          </div>
        </Section>
      )}
      {t.note && (
        <Section title="状态说明">
          <Clamp lines={4}>
            <MarkdownView text={t.note} docPath={statusPath} inline />
          </Clamp>
        </Section>
      )}
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[12.5px]">
        <dt className="text-ink-3">预算</dt>
        <dd className="text-ink-1">{mdToPlain(t.budget.raw) || '—'}</dd>
        {t.started && (
          <>
            <dt className="text-ink-3">开工</dt>
            <dd className="tabular text-ink-1">{t.started}</dd>
          </>
        )}
        {t.closed && (
          <>
            <dt className="text-ink-3">关闭</dt>
            <dd className="tabular text-ink-1">{t.closed}</dd>
          </>
        )}
        {t.records.length > 0 && (
          <>
            <dt className="text-ink-3">历史记录</dt>
            <dd className="flex min-w-0 flex-wrap gap-1">
              {t.records.slice(-3).map(r => <EntityChip key={r} id={r} size="sm" />)}
              {t.records.length > 3 && <span className="text-[11px] text-ink-3">共 {t.records.length} 份</span>}
            </dd>
          </>
        )}
        {t.prs.length > 0 && (
          <>
            <dt className="text-ink-3">PR</dt>
            <dd className="flex min-w-0 flex-wrap gap-1">
              {t.prs.slice(-4).map(r => <EntityChip key={r} id={r} size="sm" showTitle={false} />)}
              {t.prs.length > 4 && <span className="text-[11px] text-ink-3">共 {t.prs.length} 个</span>}
            </dd>
          </>
        )}
      </dl>
    </div>
  );
}

function MilestoneDetail({ milestone: m, nodeId, model, scope, onFocus, onSelect, onToggleCollapse, onShowTasks }: DetailProps & { milestone: Milestone; nodeId: string }) {
  const atlas = useAtlasAt();
  const tasks = m.tasks.map(id => atlas.getAs(id, 'task')).filter((t): t is Task => !!t);
  const collapsed = scope.collapsed.includes(m.id);
  const inScope = scope.versions.includes(m.version) || model.stats.versions.some(v => v.id === m.version);
  return (
    <div className="flex flex-col gap-4" data-testid="graph-detail-milestone">
      <div className="flex items-center gap-3">
        <ProgressRing counts={m.counts} size={56} stroke={6} />
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge work={m.work} result={m.result} showResult />
            <ProjectBadge project={m.project} />
          </div>
          <ProgressBar counts={m.counts} size="sm" />
        </div>
      </div>
      <Actions>
        <Link to={entityHref(m.id)} className={buttonVariants({ variant: 'primary', size: 'sm' })} data-testid="graph-open-entity">
          打开里程碑页 <ArrowUpRight />
        </Link>
        <button type="button" className={buttonVariants({ variant: 'secondary', size: 'sm' })} onClick={() => onFocus(m.id)} disabled={scope.focus === m.id}>
          <Crosshair /> 聚焦
        </button>
        {scope.level === 'ms' && (
          <button type="button" className={buttonVariants({ variant: 'secondary', size: 'sm' })} onClick={() => onShowTasks(m.id)} data-testid="graph-show-tasks">
            <ChevronsUpDown /> 看任务
          </button>
        )}
        {scope.level === 'task' && inScope && (
          <button type="button" className={buttonVariants({ variant: 'secondary', size: 'sm' })} onClick={() => onToggleCollapse(m.id)}>
            {collapsed ? <ChevronsUpDown /> : <ChevronsDownUp />} {collapsed ? '展开' : '折叠'}
          </button>
        )}
        <SourceActions src={m.src} />
      </Actions>
      <Section title="成果">
        <Clamp>
          <MarkdownView text={m.outcome} docPath={m.src?.path} inline />
        </Clamp>
      </Section>
      <Section title="关闭条件">
        <div className="text-[13px] leading-relaxed text-ink-1">
          <MarkdownView text={m.closeCondition} docPath={m.src?.path} inline />
        </div>
      </Section>
      <Section title="任务" count={tasks.length}>
        <ul className="flex flex-col gap-1">
          {tasks.map(t => (
            <li key={t.id} className="flex min-w-0 items-center gap-1.5">
              <span className="flex min-w-0 shrink"><StateChip id={t.id} size="sm" statusIcon /></span>
              {t.queue !== undefined && <span className="tabular ml-auto shrink-0 font-mono text-[11px] text-ink-3">#{t.queue}</span>}
            </li>
          ))}
        </ul>
      </Section>
      <Links model={model} nodeId={nodeId} onSelect={onSelect} />
    </div>
  );
}

function StubDetail({ model, nodeId, onSelect, scope }: DetailProps & { nodeId: string }) {
  const n = model.byId.get(nodeId);
  if (!n) return null;
  const v = n.version;
  return (
    <div className="flex flex-col gap-4" data-testid="graph-detail-stub">
      <p className="text-[12.5px] leading-relaxed text-ink-2">
        这些任务不在所选版本内，经判据级前提、移交或引用与图中的节点相连。把它们的版本加入范围，就能看到完整的连线。
      </p>
      <Section title="任务" count={n.members?.length}>
        <ul className="flex flex-col gap-1">
          {n.members!.map(id => (
            <li key={id} className="flex min-w-0 items-center gap-1.5">
              <StateChip id={id} size="sm" statusIcon />
            </li>
          ))}
        </ul>
      </Section>
      {v && !scope.versions.includes(v) && (
        <Actions>
          <Link to={graphHref({ ...scope, versions: [...scope.versions, v], sel: undefined })} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            把 {v.replace('@', ' ')} 加入范围
          </Link>
        </Actions>
      )}
      <Links model={model} nodeId={nodeId} onSelect={onSelect} />
    </div>
  );
}

function RelRow({ r }: { r: Rel }) {
  const atlas = useAtlasAt();
  const href = sourceHref(atlas, r.src);
  return (
    <li className="flex min-w-0 flex-col gap-1 border-b border-line py-2 last:border-0">
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        <StateChip id={r.from} size="sm" statusIcon showTitle={false} />
        {r.keys?.on && <span className="font-mono text-[11px] text-ink-2">{r.keys.on}</span>}
        <ArrowRight className="size-3 shrink-0 text-ink-3" aria-label="之后" />
        <StateChip id={r.to} size="sm" statusIcon showTitle={false} />
        {r.keys?.waiting && <span className="font-mono text-[11px] text-ink-2">{r.keys.waiting}</span>}
        {r.redundant && <span className="text-[11px] text-ink-3">· 可由其他路径推出</span>}
      </div>
      {r.label && <p className="text-[12px] leading-snug text-ink-2">{mdToPlain(r.label, 220)}</p>}
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-3">
        <span>{REL_LABEL[r.edgeKind] ?? r.edgeKind}</span>
        {href && (
          <Link to={href} className="inline-flex items-center gap-1 text-ink-2 underline decoration-line-strong underline-offset-2 hover:text-ink-1">
            <FileText className="size-3" /> 原文
          </Link>
        )}
        <SourceLink src={r.src} label="GitHub" />
      </div>
    </li>
  );
}

function EdgeDetail({ edge }: { edge: GEdge }) {
  const shown = edge.rels;
  return (
    <div className="flex flex-col gap-3" data-testid="graph-detail-edge">
      <p className="text-[12.5px] leading-relaxed text-ink-2">
        {edge.count > 1
          ? `这条连线汇总了 ${edge.count} 条任务级关系。`
          : '一条任务级关系。'}
        {edge.chain && ' 它在关键链上。'}
        {edge.cross && ' 跨项目或跨版本。'}
      </p>
      <ul className="flex flex-col">{shown.map((r, i) => <RelRow key={i} r={r} />)}</ul>
    </div>
  );
}

function ChainDetail({ model, version, onSelect }: DetailProps & { version: EntityId }) {
  const atlas = useAtlasAt();
  const c = model.chains.find(x => x.version === version);
  const v = atlas.getAs(version, 'version');
  if (!c) return null;
  const plan = v?.plan ? atlas.get(v.plan) : undefined;
  const anchor = plan && 'headings' in plan ? (plan.headings as { text: string; anchor: string }[]).find(h => h.text === '依赖')?.anchor : undefined;
  return (
    <div className="flex flex-col gap-3" data-testid="graph-detail-chain">
      <p className="text-[12.5px] leading-relaxed text-ink-2">
        只计未完成任务（含自身），沿“验收依赖”逐级相连；完成一个任务，链会变短或换到另一条等长链。
      </p>
      {plan && (
        <Actions>
          <Link to={entityHref(plan.id, anchor ? { anchor } : {})} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
            <FileText /> 计划中的依赖一节
          </Link>
        </Actions>
      )}
      <ol className="flex flex-col">
        {c.tasks.map((tid, i) => {
          const n = model.nodeOf(tid);
          return (
            <li key={tid} className="relative flex min-w-0 items-center gap-2 py-1 pl-7">
              <span aria-hidden className={cn('absolute left-[9px] w-px bg-ink-1/50', i === 0 ? 'top-1/2' : 'top-0', i === c.tasks.length - 1 ? 'bottom-1/2' : 'bottom-0')} />
              <span className="tabular absolute left-0 flex size-[19px] items-center justify-center rounded-full border border-ink-1/60 bg-surface text-[10px] font-semibold text-ink-1">
                {i + 1}
              </span>
              <span className="flex min-w-0 shrink"><StateChip id={tid} size="sm" statusIcon /></span>
              {n && (
                <button
                  type="button"
                  className="ml-auto inline-flex h-6 shrink-0 items-center rounded px-1.5 text-[11px] text-ink-3 hover:bg-wash hover:text-ink-1 max-md:h-11 max-md:px-3"
                  onClick={() => onSelect(n)}
                >
                  定位
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
