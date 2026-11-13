// Generic entity page: header (kind, project, containment, state badges, source link), fields as
// a key/value view, relations (typed edges both ways), children, backlinks, and the source
// document — a section excerpt with the entity's lines highlighted, or the whole document for
// document entities. Per-kind views (src/entities/<Kind>View.tsx) compose these sections.

import { ChevronRight, FileText, Link2 } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import type { Doc, Edge, EdgeKind, Entity, EntityId, Phase, Result, Work } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { KindIcon } from '@/components/KindIcon';
import { KeyValue, PageHeader, Section, type KeyValueItem } from '@/components/Layout';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { PhaseBadge } from '@/components/PhaseBadge';
import { ProgressBar } from '@/components/ProgressBar';
import { ProjectBadge } from '@/components/ProjectBadge';
import { SourceLink } from '@/components/SourceLink';
import { RESULT_LABEL, StatusBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  entityHref, isDoc, parseLines, sectionRange, sliceLines, useAtlas, useBacklinks, useDocText, type Atlas,
} from '@/data';
import { cn } from '@/lib/cn';
import { countsOf, displayId, phaseOf, workOf } from '@/lib/entity';
import { formatBytes, formatTime, plainTitle, shortSha } from '@/lib/format';
import {
  ADR_STATUS_LABEL, DOC_KIND_LABEL, EDGE_LABEL, FIELD_LABEL, FINDING_STATE_LABEL, KIND_LABEL, RECORD_KIND_LABEL,
} from '@/lib/labels';
import { StateChip } from '@/views/asof-ui';
import { splitArchived } from '@/views/entity/related';

/** The whole generic page. `children` are extra sections placed above the fields. */
export function GenericEntityView({ entity: e, children }: { entity: Entity; children?: ReactNode }) {
  const atlas = useAtlas();
  const doc = atlas.docFor(e.id);
  const whole = !!doc && isWholeDoc(e, doc);
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <EntityHeader entity={e} />
      <div className="grid min-w-0 gap-8 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="flex min-w-0 flex-col gap-8">
          {children}
          {whole ? (
            <DocumentSection entity={e} doc={doc} />
          ) : (
            <>
              <FieldsSection entity={e} />
              {doc && <SourceExcerptSection entity={e} doc={doc} />}
            </>
          )}
        </div>
        <aside className="flex min-w-0 flex-col gap-8">
          {whole && doc && <TocSection doc={doc} />}
          <ContainmentSection entity={e} />
          <RelationsSection entity={e} />
          <BacklinksSection id={e.id} />
          {whole && <FieldsSection entity={e} title="元数据" dense />}
        </aside>
      </div>
    </div>
  );
}

/** A document entity is shown as its full text; any other entity as fields + excerpt. */
export function isWholeDoc(e: Entity, doc: Doc) {
  return doc.id === e.id || (!!e.src && !e.src.line && e.src.path === doc.path);
}

// ------------------------------------------------------------------------------------------------
// Header

export function EntityHeader({ entity: e, actions }: { entity: Entity; actions?: ReactNode }) {
  const atlas = useAtlas();
  const chain = ancestors(atlas, e.id);
  const counts = countsOf(e);
  const id = displayId(e.id, e);
  return (
    <PageHeader
      className="pb-0"
      eyebrow={
        <>
          <span className="inline-flex items-center gap-1">
            <KindIcon kind={e.kind} className="size-3.5" />
            {KIND_LABEL[e.kind]}
          </span>
          {e.project && <ProjectBadge project={e.project} size="sm" />}
          {chain.map(p => (
            <span key={p.id} className="inline-flex items-center gap-1.5">
              <ChevronRight className="size-3 text-ink-3" aria-hidden />
              <EntityChip id={p.id} size="sm" showTitle={false} />
            </span>
          ))}
        </>
      }
      title={plainTitle(e.title)}
      description={
        <span className="flex flex-col gap-2.5">
          {id !== e.title && <span className="break-all font-mono text-xs text-ink-3">{e.id}</span>}
          <StateBadges entity={e} />
          {e.summary && <MarkdownView text={e.summary} inline className="text-[13px] text-ink-2" />}
        </span>
      }
      actions={
        <>
          {actions}
          <SourceLink src={e.src} variant="button" showRef />
        </>
      }
    >
      {counts && (
        <div className="max-w-md">
          <ProgressBar counts={counts} />
        </div>
      )}
    </PageHeader>
  );
}

function StateBadges({ entity: e }: { entity: Entity }) {
  const work = workOf(e);
  const phase = phaseOf(e);
  const items: ReactNode[] = [];
  if (work) items.push(<StatusBadge key="w" work={work} result={'result' in e ? (e.result as Result) : undefined} showResult />);
  if (phase) items.push(<PhaseBadge key="p" phase={phase} />);
  if (e.kind === 'finding') items.push(<Badge key="f">{FINDING_STATE_LABEL[e.state]}</Badge>);
  if (e.kind === 'owner-decision') items.push(<Badge key="o">{e.state === 'open' ? '待决定' : '已决定'}</Badge>);
  if (e.kind === 'adr' && 'status' in e) items.push(<Badge key="a">{ADR_STATUS_LABEL[e.status]}</Badge>);
  if (e.kind === 'record' && 'recordKind' in e) items.push(<Badge key="r">{RECORD_KIND_LABEL[e.recordKind]}</Badge>);
  if (isDoc(e)) items.push(<Badge key="d" variant="muted">{DOC_KIND_LABEL[e.docKind]}</Badge>);
  if ('present' in e && e.present === false) items.push(<Badge key="x" variant="dashed">已从状态页删除</Badge>);
  if (items.length === 0) return null;
  return <span className="flex flex-wrap items-center gap-1.5">{items}</span>;
}

function ancestors(atlas: Atlas, id: EntityId): Entity[] {
  const out: Entity[] = [];
  for (let p = atlas.parentOf.get(id), guard = 0; p && guard < 6; p = atlas.parentOf.get(p), guard++) {
    const e = atlas.get(p);
    if (e) out.unshift(e);
  }
  // The project badge already names the project.
  return out.filter(e => e.kind !== 'project');
}

// ------------------------------------------------------------------------------------------------
// Fields

const SKIP_FIELDS = new Set(['id', 'kind', 'title', 'project', 'summary', 'src']);
const DOC_SKIP_FIELDS = new Set(['headings', 'contentShard', 'path']);

export function FieldsSection({ entity: e, title = '字段', dense }: { entity: Entity; title?: string; dense?: boolean }) {
  const items = useMemo(() => {
    const out: KeyValueItem[] = [];
    for (const [k, v] of Object.entries(e)) {
      if (SKIP_FIELDS.has(k) || (isDoc(e) && DOC_SKIP_FIELDS.has(k)) || isEmpty(v)) continue;
      out.push({ key: k, label: <span title={k}>{FIELD_LABEL[k] ?? k}</span>, value: <FieldValue name={k} value={v} self={e} /> });
    }
    return out;
  }, [e]);
  if (items.length === 0) return null;
  return (
    <Section title={title}>
      <KeyValue items={items} dense={dense} className={dense ? 'sm:grid-cols-1' : undefined} />
    </Section>
  );
}

function isEmpty(v: unknown): boolean {
  if (v === undefined || v === null || v === '') return true;
  if (Array.isArray(v)) return v.length === 0;
  if (typeof v === 'object') return Object.keys(v as object).length === 0;
  return false;
}

const SHA = /^[0-9a-f]{40}$/;
const WORKS = new Set<string>(['PLANNED', 'IN PROGRESS', 'BLOCKED', 'COMPLETE', 'CANCELLED']);
const PHASES = new Set<string>(['done', 'active', 'planned', 'future', 'frozen']);
const TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const MAX_OBJECTS = 12;

/** Render one field value: entity ids as chips, Markdown inline, objects as nested key/values. */
export function FieldValue({ name, value, self }: { name: string; value: unknown; self?: Entity }): ReactNode {
  const atlas = useAtlas();
  if (typeof value === 'boolean') return value ? '是' : '否';
  if (typeof value === 'number') return <span className="tabular">{name === 'bytes' ? formatBytes(value) : value}</span>;
  if (typeof value === 'string') return <StringValue name={name} value={value} self={self} atlas={atlas} />;
  if (Array.isArray(value)) {
    if (value.every(v => typeof v === 'string')) {
      const strs = value as string[];
      if (strs.every(s => atlas.get(s))) {
        return (
          <span className="flex flex-wrap gap-1">
            {strs.map(s => (
              <StateChip key={s} id={s} size="sm" statusIcon />
            ))}
          </span>
        );
      }
      return (
        <ul className="flex flex-col gap-1">
          {strs.map((s, i) => (
            <li key={i}>
              <StringValue name={name} value={s} self={self} atlas={atlas} />
            </li>
          ))}
        </ul>
      );
    }
    const shown = value.slice(0, MAX_OBJECTS);
    const table = tableColumns(shown);
    if (table) return <ObjectTable rows={shown as Record<string, unknown>[]} columns={table} more={value.length - shown.length} />;
    return (
      <div className="flex flex-col gap-1.5">
        {shown.map((v, i) => (
          <div key={i} className="rounded-lg border border-line bg-wash/60 px-2.5 py-0.5">
            {typeof v === 'object' && v !== null ? <NestedObject value={v as Record<string, unknown>} /> : <FieldValue name={name} value={v} />}
          </div>
        ))}
        {value.length > shown.length && <span className="text-xs text-ink-3">另有 {value.length - shown.length} 项</span>}
      </div>
    );
  }
  if (typeof value === 'object' && value !== null) {
    if (name === 'repo' && 'owner' in value && 'name' in value) {
      const r = value as { owner: string; name: string };
      return (
        <a href={`https://github.com/${r.owner}/${r.name}`} target="_blank" rel="noreferrer" className="font-mono text-[12px] underline decoration-line-strong underline-offset-2">
          {r.owner}/{r.name}
        </a>
      );
    }
    return <NestedObject value={value as Record<string, unknown>} />;
  }
  return String(value);
}

/** Columns when a list of objects reads well as a table (few keys, flat values); else undefined. */
function tableColumns(rows: unknown[]): string[] | undefined {
  if (rows.length === 0 || !rows.every(r => typeof r === 'object' && r !== null && !Array.isArray(r))) return undefined;
  const keys: string[] = [];
  for (const r of rows as Record<string, unknown>[]) {
    for (const [k, v] of Object.entries(r)) {
      if (isEmpty(v)) continue;
      // Nested objects (other than short string lists) make cells unreadable: fall back to cards.
      if (typeof v === 'object' && !(Array.isArray(v) && v.length <= 4 && v.every(x => typeof x === 'string'))) return undefined;
      if (!keys.includes(k)) keys.push(k);
    }
  }
  return keys.length > 0 && keys.length <= 8 ? keys : undefined;
}

function ObjectTable({ rows, columns, more }: { rows: Record<string, unknown>[]; columns: string[]; more: number }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="scrollbar-thin max-w-full overflow-x-auto rounded-lg border border-line">
        <table className="w-max min-w-full border-collapse text-[12px]">
          <thead>
            <tr className="bg-wash">
              {columns.map(c => (
                <th key={c} className="whitespace-nowrap border-b border-line px-2.5 py-1.5 text-left font-medium text-ink-3" title={c}>
                  {FIELD_LABEL[c] ?? c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-b border-line last:border-b-0">
                {columns.map(c => (
                  <td key={c} className="max-w-[24rem] px-2.5 py-1.5 align-top">
                    {isEmpty(r[c]) ? <span className="text-ink-3">—</span> : <FieldValue name={c} value={r[c]} />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {more > 0 && <span className="text-xs text-ink-3">另有 {more} 项</span>}
    </div>
  );
}

/** Vocabulary fields shown with their Chinese labels (the raw value stays in the title). */
const VOCAB: Record<string, Record<string, string>> = {
  docKind: DOC_KIND_LABEL,
  recordKind: RECORD_KIND_LABEL,
  kind: { ...KIND_LABEL, ...RECORD_KIND_LABEL },
  status: ADR_STATUS_LABEL,
  state: { ...FINDING_STATE_LABEL, decided: '已决定', active: '活跃', planned: '计划中', frozen: '已冻结', archived: '已归档', 'repo-only': '只建仓' },
  stateSource: { column: '状态列', prose: '正文', deleted: '已删除', none: '无' },
  confidence: { 'front-matter': '元数据', high: '高', medium: '中', low: '低' },
};

function NestedObject({ value }: { value: Record<string, unknown> }) {
  const items: KeyValueItem[] = Object.entries(value)
    .filter(([, v]) => !isEmpty(v))
    .map(([k, v]) => ({ key: k, label: <span title={k}>{FIELD_LABEL[k] ?? k}</span>, value: <FieldValue name={k} value={v} /> }));
  return <KeyValue items={items} dense className="[&>div:last-child>*]:border-b-0" />;
}

function StringValue({ name, value, self, atlas }: { name: string; value: string; self?: Entity; atlas: Atlas }) {
  if (name === 'work' && WORKS.has(value)) return <StatusBadge work={value as Work} size="sm" />;
  if (name === 'result' && value in RESULT_LABEL) return <>{RESULT_LABEL[value as keyof typeof RESULT_LABEL]}</>;
  if (name === 'phase' && PHASES.has(value)) return <PhaseBadge phase={value as Phase} size="sm" />;
  if (name === 'state' && self?.kind === 'owner-decision') return <>{value === 'open' ? '待决定' : '已决定'}</>;
  const vocab = VOCAB[name]?.[value];
  if (vocab) return <span title={value}>{vocab}</span>;
  if (name === 'url' && /^https?:/.test(value)) {
    return (
      <a href={value} target="_blank" rel="noreferrer" className="break-all underline decoration-line-strong underline-offset-2">
        {value}
      </a>
    );
  }
  if (SHA.test(value)) return <span className="font-mono text-[12px]" title={value}>{shortSha(value)}</span>;
  if (TIME.test(value)) return <span className="tabular">{formatTime(value)}</span>;
  if (value !== self?.id && atlas.get(value)) return <StateChip id={value} size="sm" statusIcon />;
  if (value === self?.id || /^[A-Za-z0-9_.:/@#-]+$/.test(value)) return <span className="font-mono text-[12px]">{value}</span>;
  return <MarkdownView text={value} inline />;
}

// ------------------------------------------------------------------------------------------------
// Containment, relations, backlinks

export function ContainmentSection({ entity: e }: { entity: Entity }) {
  const atlas = useAtlas();
  const children = atlas.childrenOf.get(e.id) ?? [];
  if (children.length === 0) return null;
  return (
    <Section title="包含" count={children.length}>
      <div className="flex flex-wrap gap-1.5">
        {children.slice(0, 120).map(c => (
          <StateChip key={c} id={c} size="sm" statusIcon />
        ))}
        {children.length > 120 && <span className="text-xs text-ink-3">等 {children.length} 项</span>}
      </div>
    </Section>
  );
}

function groupEdges(edges: Edge[]): [EdgeKind, Edge[]][] {
  const m = new Map<EdgeKind, Edge[]>();
  for (const ed of edges) {
    const a = m.get(ed.kind);
    if (a) a.push(ed);
    else m.set(ed.kind, [ed]);
  }
  return [...m.entries()];
}

/** The version an entity belongs to (relations into other frozen versions are archived). */
function ownVersionOf(atlas: Atlas, e: Entity): EntityId | undefined {
  if (e.kind === 'version') return e.id;
  if (e.kind === 'task' || e.kind === 'milestone' || e.kind === 'checkpoint') return e.version;
  if (e.kind === 'criterion') return atlas.getAs(e.task, 'task')?.version;
  return undefined;
}

export function RelationsSection({ entity: e }: { entity: Entity }) {
  const atlas = useAtlas();
  const [showArchived, setShowArchived] = useState(false);
  const own = ownVersionOf(atlas, e);
  const outAll = atlas.edgesFrom.get(e.id) ?? [];
  const innAll = atlas.edgesTo.get(e.id) ?? [];
  if (outAll.length === 0 && innAll.length === 0) return null;
  // Relations into frozen or archived versions (void ids) are collapsed under 归档 (data-plans-6).
  const out = splitArchived(atlas, outAll, ed => ed.to, own);
  const inn = splitArchived(atlas, innAll, ed => ed.from, own);
  const archivedCount = out.archived.length + inn.archived.length;
  const groupsOf = (o: Edge[], i: Edge[]) => [
    ...groupEdges(o).map(([k, es]) => ({ key: `o-${k}`, label: EDGE_LABEL[k]?.out ?? k, edges: es, dir: 'out' as const })),
    ...groupEdges(i).map(([k, es]) => ({ key: `i-${k}`, label: EDGE_LABEL[k]?.in ?? k, edges: es, dir: 'in' as const })),
  ];
  const groups = groupsOf(out.live, inn.live);
  const archived = groupsOf(out.archived, inn.archived);
  const list = (gs: typeof groups) => gs.map(g => (
    <div key={g.key} className="flex flex-col gap-1.5">
      <div className="text-xs text-ink-3">
        {g.label} <span className="tabular">{g.edges.length}</span>
      </div>
      <ul className="flex flex-col gap-1">
        {g.edges.map((ed, i) => {
          const other = g.dir === 'out' ? ed.to : ed.from;
          return (
            <li key={`${other}-${i}`} className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs">
              <StateChip id={other} size="sm" statusIcon />
              {ed.label && <MarkdownView text={ed.label} inline linkRefs={false} className="text-[12px] text-ink-3" />}
              {!ed.structured && <span className="text-[11px] text-ink-3">（文中提及）</span>}
            </li>
          );
        })}
      </ul>
    </div>
  ));
  return (
    <Section title="关系" count={out.live.length + inn.live.length}>
      <div className="flex flex-col gap-3">
        {list(groups)}
        {archivedCount > 0 && (
          <div className="rounded-lg border border-dashed border-line-strong" data-testid="archived-relations">
            <button
              type="button"
              aria-expanded={showArchived}
              onClick={() => setShowArchived(v => !v)}
              className="flex min-h-9 w-full items-center gap-1.5 px-2.5 text-left text-xs text-ink-2 hover:bg-wash max-md:min-h-11"
            >
              <ChevronRight className={cn('size-3.5 text-ink-3 transition-transform', showArchived && 'rotate-90')} aria-hidden />
              归档 <span className="tabular text-ink-3">{archivedCount}</span>
              <span className="text-ink-3">· 另一端属于已冻结或已归档的版本，编号已作废</span>
            </button>
            {showArchived && <div className="flex flex-col gap-3 border-t border-dashed border-line-strong px-2.5 py-2">{list(archived)}</div>}
          </div>
        )}
      </div>
    </Section>
  );
}

export function BacklinksSection({ id }: { id: EntityId }) {
  const atlas = useAtlas();
  const bl = useBacklinks(id);
  const groups = useMemo(() => {
    const m = new Map<EntityId, number[]>();
    for (const b of bl.value) {
      if (b.from === id) continue;
      const a = m.get(b.from) ?? [];
      if (b.line !== undefined) a.push(b.line);
      m.set(b.from, a);
    }
    return [...m.entries()];
  }, [bl.value, id]);
  if (bl.status === 'loading') {
    return (
      <Section title="被提及">
        <Skeleton className="h-16" />
      </Section>
    );
  }
  if (bl.status === 'error') {
    return (
      <Section title="被提及">
        <p className="text-xs text-ink-3">反向链接数据未加载。</p>
      </Section>
    );
  }
  if (groups.length === 0) return null;
  const shown = groups.slice(0, 60);
  return (
    <Section title="被提及" count={groups.length}>
      <ul className="flex flex-col gap-1.5">
        {shown.map(([from, lines]) => {
          const doc = atlas.docFor(from);
          return (
            <li key={from} className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs">
              <EntityChip id={from} size="sm" />
              {doc &&
                lines.slice(0, 4).map(l => (
                  <Link
                    key={l}
                    to={entityHref(doc.id, { lines: { start: l } })}
                    className="tabular rounded px-1 font-mono text-[11px] text-ink-3 no-underline hover:bg-wash hover:text-ink-1"
                    title={`第 ${l} 行`}
                  >
                    L{l}
                  </Link>
                ))}
              {lines.length > 4 && <span className="text-[11px] text-ink-3">…</span>}
            </li>
          );
        })}
      </ul>
      {groups.length > shown.length && <p className="mt-2 text-xs text-ink-3">另有 {groups.length - shown.length} 处</p>}
    </Section>
  );
}

// ------------------------------------------------------------------------------------------------
// Source document

/** Section of the source document around the entity's lines, highlighted. */
export function SourceExcerptSection({ entity: e, doc }: { entity: Entity; doc: Doc }) {
  const text = useDocText(e.id);
  const src = e.src;
  const line = src?.line;
  const range = useMemo(
    () => (text.value && line ? sectionRange(text.value, doc.headings, line, src?.endLine ?? line) : undefined),
    [text.value, doc.headings, line, src?.endLine],
  );
  const [full, setFull] = useState(false);
  if (!line) return null;
  const lines = { start: line, end: src?.endLine ?? line };
  return (
    <Section
      title="原文"
      description={
        <span className="flex flex-wrap items-center gap-1.5">
          <EntityLink id={doc.id} className="font-mono text-xs">
            {doc.path}
          </EntityLink>
          <span className="tabular text-xs text-ink-3">
            第 {lines.start}
            {lines.end !== lines.start ? `–${lines.end}` : ''} 行
          </span>
        </span>
      }
      actions={
        <>
          <button type="button" className={buttonVariants({ variant: 'ghost', size: 'sm' })} onClick={() => setFull(f => !f)}>
            <FileText />
            {full ? '只看本节' : '展开全文'}
          </button>
          <Link to={entityHref(doc.id, { lines })} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'max-sm:hidden')}>
            <Link2 />
            文档页
          </Link>
        </>
      }
    >
      <Card className="px-4 py-4 md:px-6 md:py-5">
        {text.status === 'loading' && <DocSkeleton />}
        {text.status === 'error' && <p className="text-[13px] text-ink-3">文档正文未加载：{text.error?.message}</p>}
        {text.value !== undefined &&
          (full || !range ? (
            <MarkdownView text={text.value} docPath={doc.path} sha={doc.src?.sha} headings={doc.headings} highlight={lines} />
          ) : (
            <MarkdownView
              text={sliceLines(text.value, range)}
              lineOffset={range.start - 1}
              docPath={doc.path}
              sha={doc.src?.sha}
              headings={doc.headings}
              highlight={lines}
              scrollToHighlight={false}
            />
          ))}
        {text.status === 'ready' && text.value === undefined && <p className="text-[13px] text-ink-3">数据包中没有这份文档的正文。</p>}
      </Card>
    </Section>
  );
}

/** The whole document (document entities), with `?lines=a-b` highlighted and `#anchor` scrolled to. */
export function DocumentSection({ entity: e, doc }: { entity: Entity; doc: Doc }) {
  const text = useDocText(doc.id);
  const [params] = useSearchParams();
  const location = useLocation();
  const highlight = parseLines(params.get('lines'));
  const ready = text.value !== undefined;
  useEffect(() => {
    if (!ready || !location.hash || highlight) return;
    const id = decodeURIComponent(location.hash.slice(1));
    const raf = requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start' }));
    return () => cancelAnimationFrame(raf);
  }, [ready, location.hash, highlight]);
  return (
    <Card className="min-w-0 px-4 py-5 md:px-8 md:py-7">
      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line pb-3 text-xs text-ink-3">
        <span className="break-all font-mono">{doc.path}</span>
        <span className="tabular">{formatBytes(doc.bytes)}</span>
        {doc.lastChanged && <span className="tabular">最近修改 {formatTime(doc.lastChanged.t)}</span>}
        {doc.src && <SourceLink src={{ ...doc.src, line: highlight?.start, endLine: highlight?.end }} className="ml-auto" />}
      </div>
      {text.status === 'loading' && <DocSkeleton />}
      {text.status === 'error' && <p className="text-[13px] text-ink-3">文档正文未加载：{text.error?.message}</p>}
      {ready && <MarkdownView text={text.value!} docPath={doc.path} sha={doc.src?.sha ?? e.src?.sha} headings={doc.headings} highlight={highlight} />}
      {text.status === 'ready' && !ready && <p className="text-[13px] text-ink-3">数据包中没有这份文档的正文。</p>}
    </Card>
  );
}

export function TocSection({ doc }: { doc: Doc }) {
  const location = useLocation();
  const hs = doc.headings.filter(h => h.depth >= 2 && h.depth <= 3);
  if (hs.length < 2) return null;
  return (
    <Section title="目录" className="max-lg:hidden">
      <nav className="scrollbar-thin flex max-h-[60vh] flex-col overflow-y-auto border-l border-line">
        {hs.map(h => (
          <Link
            key={`${h.line}-${h.anchor}`}
            to={{ pathname: location.pathname, hash: `#${encodeURIComponent(h.anchor)}` }}
            className={cn(
              '-ml-px border-l border-transparent py-1 pr-2 text-[12px] leading-snug text-ink-2 no-underline hover:border-ink-1 hover:text-ink-1',
              h.depth === 2 ? 'pl-3' : 'pl-6',
            )}
          >
            {h.text}
          </Link>
        ))}
      </nav>
    </Section>
  );
}

function DocSkeleton() {
  return (
    <div className="flex flex-col gap-2.5">
      <Skeleton className="h-5 w-1/2" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-11/12" />
      <Skeleton className="h-4 w-4/5" />
    </div>
  );
}
