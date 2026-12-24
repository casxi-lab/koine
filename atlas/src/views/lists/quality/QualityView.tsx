// /quality (数据质量): how far the bundle can be trusted. Four sections behind summary tiles (the
// tiles are the section switch, URL `sec`):
// - 诊断: the extractor's diagnostics grouped by level and code, each message with its source
//   (in-site document at the line, and GitHub).
// - 记录元数据: the records without front matter, whose fields are inferred; confidence by
//   project and by field, and the records with their weakly read fields.
// - 未解析引用: ids named in entity fields that are not entities, grouped by namespace with the
//   likely reason, each with the entities that name it.
// - 台账诊断: the six items of the ledger group (shared/ledger-quality.ts; koine/0.3/A05/T02 D3), each with its
//   diagnostics, under a line saying which export the periodic review read.

import { ChevronRight, CircleAlert, FileWarning, Info, Link2Off, TriangleAlert, type LucideIcon } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import type { Diagnostic, HistoryRecord } from '@shared/model';
import { EntityChip } from '@/components/EntityChip';
import { EntityLink } from '@/components/EntityLink';
import { PageHeader } from '@/components/Layout';
import { ProjectBadge } from '@/components/ProjectBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { entityHref, useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { FIELD_LABEL, KIND_LABEL, RECORD_KIND_LABEL } from '@/lib/labels';
import { useIsDesktop } from '@/lib/media';
import { RECORD_FIELD_LABEL } from '@/views/entity/labels';
import { fmtInt } from '@/views/timeline/dates';
import { RichTitle } from '@/components/RichTitle';
import { AsOfNote } from '@/views/asof-ui';
import { byProject, ChipList, projectOptions, ShortDay, SourceLinks, StatTile } from '../bits';
import { ChartCard, DataTable, LegendKey } from '../charts/ChartCard';
import { FilterBar, SearchField, type Facet } from '../filters';
import { useListParam, useResetParams, useStringParam, useUrlUpdate, writeParam } from '../url';
import { VirtualList, VirtualTable, type Column, type ListItem } from '../virtual';
import {
  CODE_LABEL, CONF_LABEL, CONF_ORDER, fieldConfidence, groupDiagnostics, ledgerGroups, LEVEL_LABEL, LEVEL_ORDER, reviewLine,
  summarizeNamespaces, unresolvedRefs, weakFields, type CodeGroup, type Confidence, type UnresolvedRef,
} from './model';

type Sec = 'diagnostics' | 'records' | 'refs' | 'ledger';
const SECS: Sec[] = ['diagnostics', 'records', 'refs', 'ledger'];

const LEVEL_ICON: Record<Diagnostic['level'], { icon: LucideIcon; color: string }> = {
  error: { icon: CircleAlert, color: 'var(--st-critical)' },
  warning: { icon: TriangleAlert, color: 'var(--st-warning)' },
  info: { icon: Info, color: 'var(--ink-3)' },
};

export default function QualityView() {
  const atlas = useAtlas();
  const update = useUrlUpdate();
  const [sec] = useStringParam<Sec>('sec', 'diagnostics', SECS);
  const diags = atlas.core.diagnostics;
  const records = useMemo(() => atlas.ofKind('record'), [atlas]);
  const refs = useMemo(() => unresolvedRefs(atlas), [atlas]);
  const levelCount = (l: Diagnostic['level']) => diags.filter(d => d.level === l).length;
  const noFm = records.filter(r => !r.fromFrontMatter).length;
  const low = records.filter(r => r.confidence === 'low').length;
  const refCount = refs.reduce((s, u) => s + u.from.length, 0);
  const ledger = useMemo(() => ledgerGroups(diags), [diags]);
  const ledgerCount = ledger.reduce((s, g) => s + g.items.length, 0);
  const go = (s: Sec, conf?: Confidence) =>
    update(p => {
      for (const k of [...p.keys()]) if (k !== 'asof' && k !== 'theme') p.delete(k);
      writeParam(p, 'sec', s, 'diagnostics');
      if (conf) p.set('conf', conf);
    });
  const [conf] = useListParam('conf');

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title="数据质量"
        description="提取器读取 casxi-build 与各组件仓库时记下的诊断、历史记录字段的推断置信度，以及实体字段中无法解析的编号。用来判断站内的数字能信到什么程度，并回到原文核对。"
        eyebrow={
          <span className="tabular" data-testid="quality-summary">
            诊断 {diags.length}（{LEVEL_ORDER.map(l => `${LEVEL_LABEL[l]} ${levelCount(l)}`).join(' · ')}）· 无元数据的记录 {noFm} · 未解析引用 {refCount} 处
          </span>
        }
        className="pb-1"
      />
      <AsOfNote>诊断与置信度来自最新一次提取，不随日期回溯。</AsOfNote>
      <div className="grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-5" role="tablist" aria-label="数据质量分区">
        <StatTile
          label="提取诊断"
          value={diags.length}
          sub={`警告 ${levelCount('warning')} · 错误 ${levelCount('error')} · 提示 ${levelCount('info')}`}
          onClick={() => go('diagnostics')}
          active={sec === 'diagnostics'}
          testId="tile-diagnostics"
        />
        <StatTile
          label="无元数据的历史记录"
          value={noFm}
          sub={`共 ${records.length} 份，字段均为推断`}
          onClick={() => go('records')}
          active={sec === 'records' && !(conf.length === 1 && conf[0] === 'low')}
          testId="tile-records"
        />
        <StatTile
          label="低置信度记录"
          value={low}
          sub="至少一个关键字段读得不确定"
          onClick={() => go('records', 'low')}
          active={sec === 'records' && conf.length === 1 && conf[0] === 'low'}
          testId="tile-low"
        />
        <StatTile
          label="未解析的引用"
          value={refCount}
          sub={`${refs.length} 个不同的编号`}
          onClick={() => go('refs')}
          active={sec === 'refs'}
          testId="tile-refs"
        />
        <StatTile
          label="台账诊断"
          value={ledgerCount}
          sub={`${ledger.filter(g => g.items.length > 0).length} / ${ledger.length} 项有诊断`}
          onClick={() => go('ledger')}
          active={sec === 'ledger'}
          testId="tile-ledger"
        />
      </div>
      {sec === 'diagnostics' && <DiagnosticsSection />}
      {sec === 'records' && <RecordsSection records={records} />}
      {sec === 'refs' && <RefsSection refs={refs} />}
      {sec === 'ledger' && <LedgerSection groups={ledger} review={reviewLine(atlas.core)} />}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Diagnostics

function DiagnosticsSection() {
  const atlas = useAtlas();
  const [q, setQ] = useStringParam<string>('q', '');
  const [levels, setLevels] = useListParam('lv');
  const [codes, setCodes] = useListParam('code');
  const reset = useResetParams(['q', 'lv', 'code']);
  const all = atlas.core.diagnostics;
  const needle = q.trim().toLowerCase();
  const preds = useMemo(() => {
    const l = new Set(levels), c = new Set(codes);
    return {
      q: (d: Diagnostic) => !needle || `${d.code} ${d.message} ${d.src?.path ?? ''} ${CODE_LABEL[d.code] ?? ''}`.toLowerCase().includes(needle),
      lv: (d: Diagnostic) => !l.size || l.has(d.level),
      code: (d: Diagnostic) => !c.size || c.has(d.code),
    };
  }, [needle, levels, codes]);
  type K = keyof typeof preds;
  const passes = (d: Diagnostic, except?: K) => (Object.keys(preds) as K[]).every(k => k === except || preds[k](d));
  const filtered = useMemo(() => all.filter(d => passes(d)), [all, preds]);
  const groups = useMemo(() => groupDiagnostics(filtered), [filtered]);
  const narrowed = !!(needle || levels.length || codes.length);

  const facets: Facet[] = useMemo(() => {
    const count = (except: K, key: (d: Diagnostic) => string) => {
      const m = new Map<string, number>();
      for (const d of all) if (passes(d, except)) m.set(key(d), (m.get(key(d)) ?? 0) + 1);
      return m;
    };
    const lc = count('lv', d => d.level);
    const cc = count('code', d => d.code);
    const codeList = [...new Set(all.map(d => d.code))].sort();
    return [
      {
        key: 'lv', label: '级别', value: levels, onChange: setLevels,
        options: LEVEL_ORDER.map(l => {
          const I = LEVEL_ICON[l].icon;
          return { value: l, text: LEVEL_LABEL[l], label: LEVEL_LABEL[l], count: lc.get(l) ?? 0, icon: <I className="size-3.5" style={{ color: LEVEL_ICON[l].color }} /> };
        }),
      },
      {
        key: 'code', label: '代码', value: codes, onChange: setCodes, searchable: true,
        options: codeList.map(c => ({ value: c, text: c, label: <span className="font-mono text-[12px]" title={CODE_LABEL[c]}>{c}</span>, count: cc.get(c) ?? 0 })),
      },
    ];
  }, [all, preds, levels, codes, setLevels, setCodes]);

  return (
    <section className="flex min-w-0 flex-col gap-3" aria-label="提取诊断" data-testid="diagnostics">
      <FilterBar
        search={<SearchField value={q} onChange={setQ} placeholder="搜索代码、消息或文件" testId="diag-search" />}
        facets={facets}
        onReset={reset}
        resultCount={filtered.length}
      />
      <div className="text-xs text-ink-3" aria-live="polite">
        {filtered.length} 条诊断，{groups.length} 种代码
      </div>
      {groups.length === 0 ? (
        <EmptyState icon={FileWarning} title={all.length ? '没有符合条件的诊断' : '没有诊断'} action={all.length ? <Button variant="secondary" onClick={reset}>清除筛选</Button> : undefined}>
          {all.length ? '换一个关键词，或放宽级别与代码。' : '提取器没有报告任何问题。'}
        </EmptyState>
      ) : (
        LEVEL_ORDER.map(l => {
          const gs = groups.filter(g => g.level === l);
          if (!gs.length) return null;
          const { icon: I, color } = LEVEL_ICON[l];
          return (
            <div key={l} className="flex min-w-0 flex-col gap-2">
              <h2 className="flex items-center gap-1.5 pt-1 text-[14px] font-semibold text-ink-1">
                <I className="size-4" style={{ color }} />
                {LEVEL_LABEL[l]}
                <span className="tabular text-xs font-normal text-ink-3">{gs.reduce((s, g) => s + g.items.length, 0)}</span>
              </h2>
              <div className="flex min-w-0 flex-col gap-2">
                {gs.map(g => (
                  <CodeCard key={g.code} g={g} defaultOpen={narrowed || l !== 'info'} />
                ))}
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}

// ------------------------------------------------------------------------------------------------
// The ledger (koine/0.3/A05/T02 D3; ADR-0076 decision 15): the six items of its group, each with its diagnostics.

function LedgerSection({ groups, review }: { groups: ReturnType<typeof ledgerGroups>; review: string }) {
  return (
    <section className="flex min-w-0 flex-col gap-2" aria-label="台账诊断" data-testid="ledger-quality">
      <div className="text-xs text-ink-2" data-testid="ledger-review">{review}</div>
      <div className="text-xs text-ink-3">
        对账不符取对账器的自检与定时复核（数据包中的同码诊断），其余五项由提取器读台账的导出得出；项目切换到台账之前只有影子差异可能有诊断。
      </div>
      {groups.map(g => (
        <div key={g.code} className="flex min-w-0 flex-col gap-1.5" data-testid="ledger-item" data-code={g.code}>
          <h2 className="flex items-center gap-1.5 pt-1 text-[14px] font-semibold text-ink-1">
            {g.label}
            <span className="tabular text-xs font-normal text-ink-3">{g.items.length}</span>
          </h2>
          {g.items.length === 0 ? (
            <div className="text-xs text-ink-3">没有诊断</div>
          ) : (
            groupDiagnostics(g.items).map(c => <CodeCard key={`${c.level}|${c.code}`} g={c} defaultOpen />)
          )}
        </div>
      ))}
    </section>
  );
}

function CodeCard({ g, defaultOpen }: { g: CodeGroup; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [all, setAll] = useState(false);
  const reduce = useReducedMotion();
  const shown = all ? g.items : g.items.slice(0, 8);
  const { icon: I, color } = LEVEL_ICON[g.level];
  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface" data-testid="diag-group" data-code={g.code}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex min-h-12 w-full min-w-0 items-center gap-2.5 px-4 py-2.5 text-left hover:bg-wash"
      >
        <ChevronRight className={cn('size-4 shrink-0 text-ink-3 transition-transform duration-150', open && 'rotate-90')} />
        <I className="size-4 shrink-0" style={{ color }} aria-label={LEVEL_LABEL[g.level]} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 md:flex-row md:items-baseline md:gap-3">
          <code className="shrink-0 font-mono text-[12.5px] font-medium text-ink-1">{g.code}</code>
          <span className="min-w-0 text-[13px] text-ink-2">{CODE_LABEL[g.code] ?? ''}</span>
        </span>
        <span className="tabular shrink-0 text-right text-xs text-ink-3">
          <span className="text-[13px] font-semibold text-ink-1">{g.items.length}</span> 条
          {g.files > 0 && <span className="max-sm:hidden"> · {g.files} 个文件</span>}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={reduce ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
            className="overflow-hidden"
          >
            <ul className="border-t border-line">
              {shown.map((d, i) => (
                <li key={i} className="flex min-w-0 flex-col gap-1 border-b border-line px-4 py-2.5 text-[13px] last:border-b-0 md:flex-row md:items-start md:gap-4 md:pl-[3.25rem]">
                  <span className="min-w-0 flex-1 leading-relaxed text-ink-1 [overflow-wrap:anywhere]">{d.message}</span>
                  {d.src && (
                    <span className="flex min-w-0 shrink-0 items-center gap-1 md:max-w-[22rem]">
                      <span className="min-w-0 truncate font-mono text-[11px] text-ink-3" title={`${d.src.repo}:${d.src.path}${d.src.line ? `:${d.src.line}` : ''}`}>
                        {d.src.path}
                        {d.src.line ? `:${d.src.line}` : ''}
                      </span>
                      <SourceLinks src={d.src} compact />
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {g.items.length > 8 && (
              <div className="border-t border-line px-4 py-1.5">
                <Button variant="ghost" size="sm" onClick={() => setAll(a => !a)}>
                  {all ? '收起' : `显示全部 ${g.items.length} 条`}
                </Button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Record confidence

const EMPH = 'var(--ink-1)';
const MID = 'color-mix(in oklab, var(--ink-3) 80%, transparent)';
const HIGH = 'var(--track)';

function ConfBadge({ c }: { c: Confidence }) {
  return (
    <Badge size="sm" variant={c === 'low' ? 'solid' : c === 'medium' ? 'outline' : 'muted'} className="shrink-0" title={`置信度：${CONF_LABEL[c]}`}>
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: c === 'low' ? EMPH : c === 'medium' ? MID : 'var(--line-strong)' }} />
      {CONF_LABEL[c]}
    </Badge>
  );
}

function RecordsSection({ records }: { records: HistoryRecord[] }) {
  const desktop = useIsDesktop();
  const navigate = useNavigate();
  const update = useUrlUpdate();
  const [q, setQ] = useStringParam<string>('q', '');
  const [confs, setConfs] = useListParam('conf');
  const [projects, setProjects] = useListParam('p');
  const reset = useResetParams(['q', 'conf', 'p']);
  const needle = q.trim().toLowerCase();
  const proj = (r: HistoryRecord) => r.project ?? 'build';

  const preds = useMemo(() => {
    const c = new Set(confs), p = new Set(projects);
    return {
      q: (r: HistoryRecord) => !needle || `${r.id} ${r.title} ${r.task ?? ''}`.toLowerCase().includes(needle),
      conf: (r: HistoryRecord) => !c.size || c.has(r.confidence),
      p: (r: HistoryRecord) => !p.size || p.has(proj(r)),
    };
  }, [needle, confs, projects]);
  type K = keyof typeof preds;
  const passes = (r: HistoryRecord, except?: K) => (Object.keys(preds) as K[]).every(k => k === except || preds[k](r));
  const filtered = useMemo(
    () =>
      records
        .filter(r => passes(r))
        .sort((a, b) => CONF_ORDER.indexOf(a.confidence) - CONF_ORDER.indexOf(b.confidence) || (b.day ?? '').localeCompare(a.day ?? '') || a.id.localeCompare(b.id)),
    [records, preds],
  );

  const facets: Facet[] = useMemo(() => {
    const count = (except: K, key: (r: HistoryRecord) => string) => {
      const m = new Map<string, number>();
      for (const r of records) if (passes(r, except)) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
      return m;
    };
    const cc = count('conf', r => r.confidence);
    const pc = count('p', proj);
    return [
      {
        key: 'conf', label: '置信度', value: confs, onChange: setConfs,
        options: CONF_ORDER.filter(c => records.some(r => r.confidence === c)).map(c => ({ value: c, text: CONF_LABEL[c], label: CONF_LABEL[c], count: cc.get(c) ?? 0 })),
      },
      { key: 'p', label: '项目', value: projects, onChange: setProjects, options: projectOptions(records.map(proj), pc) },
    ];
  }, [records, preds, confs, projects, setConfs, setProjects]);

  // Project × confidence matrix (all records, so it stays a stable overview).
  const matrix = useMemo(() => {
    const m = new Map<string, Record<Confidence, number>>();
    for (const r of records) {
      const row = m.get(proj(r)) ?? { low: 0, medium: 0, high: 0, 'front-matter': 0 };
      row[r.confidence]++;
      m.set(proj(r), row);
    }
    return [...m].sort((a, b) => byProject(a[0], b[0]));
  }, [records]);
  const levels = CONF_ORDER.filter(c => records.some(r => r.confidence === c));
  const max = Math.max(1, ...matrix.flatMap(([, row]) => levels.map(c => row[c])));
  const fields = useMemo(() => fieldConfidence(records), [records]);
  const fmCount = records.filter(r => r.fromFrontMatter).length;

  const items = useMemo<ListItem<HistoryRecord>[]>(() => filtered.map(r => ({ type: 'row', key: r.id, row: r })), [filtered]);
  const columns = useMemo<Column<HistoryRecord>[]>(
    () => [
      { id: 'conf', header: '置信度', width: '76px', min: 76, cell: r => <ConfBadge c={r.confidence} /> },
      { id: 'day', header: '日期', width: '64px', min: 64, cell: r => <ShortDay day={r.day} className="text-xs" /> },
      { id: 'project', header: '项目', width: '104px', min: 104, cell: r => <ProjectBadge project={proj(r)} size="sm" /> },
      { id: 'kind', header: '类型', width: '72px', min: 72, cell: r => <span className="text-xs text-ink-2">{RECORD_KIND_LABEL[r.recordKind]}</span> },
      {
        id: 'title', header: '记录', width: 'minmax(240px,1fr)', min: 240,
        cell: r => (
          <EntityLink id={r.id} className="min-w-0 truncate text-ink-1 no-underline hover:underline">
            <span data-row-link title={r.id}>{r.title}</span>
          </EntityLink>
        ),
      },
      {
        id: 'weak', header: '推断不确定的字段', width: '260px', min: 220,
        cell: r => <WeakFields r={r} />,
      },
      { id: 'src', header: '', title: '原文', width: '76px', min: 76, align: 'right', cell: r => <SourceLinks src={r.src} compact /> },
    ],
    [],
  );

  return (
    <section className="flex min-w-0 flex-col gap-4" aria-label="历史记录的元数据" data-testid="records-meta">
      <p className="max-w-3xl text-[13px] leading-relaxed text-ink-2">
        {fmCount === 0 ? `全部 ${records.length} 份历史记录都没有 front matter。` : `${records.length - fmCount} 份历史记录没有 front matter。`}
        提取器从标题、页首要点与正文推断类型、日期、任务、批次、PR 等字段，并为每个字段记下置信度；记录的总体置信度取关键字段中最低的一级。点矩阵中的一格即按该项目与置信度筛选下表。
      </p>
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <ChartCard title="各项目记录的置信度" description="每格一条细条，所有格共用一个比例；数字即数据。" testId="conf-matrix">
          <div className="scrollbar-thin -mx-1 overflow-x-auto px-1">
            <table className="w-full min-w-[18rem] table-fixed border-collapse text-xs" aria-label="各项目各置信度的记录数">
              <colgroup>
                <col className="w-[6.5rem] max-md:w-[5.5rem]" />
                {levels.map(c => (
                  <col key={c} />
                ))}
                <col className="w-10" />
              </colgroup>
              <thead>
                <tr>
                  <th className="pb-2 text-left font-medium text-ink-3">项目</th>
                  {levels.map(c => (
                    <th key={c} className={cn('pb-2 pl-2 text-left font-medium', c === 'low' ? 'text-ink-1' : 'text-ink-3')}>
                      {CONF_LABEL[c]}
                    </th>
                  ))}
                  <th className="pb-2 pl-2 text-right font-medium text-ink-3">合计</th>
                </tr>
              </thead>
              <tbody>
                {matrix.map(([p, row]) => (
                  <tr key={p} className="border-t border-line">
                    <td className="py-1.5 pr-2">
                      <ProjectBadge project={p} size="sm" />
                    </td>
                    {levels.map(c => {
                      const n = row[c];
                      const on = projects.length === 1 && projects[0] === p && confs.length === 1 && confs[0] === c;
                      return (
                        <td key={c} className="py-1 pl-1.5">
                          <button
                            type="button"
                            disabled={!n}
                            aria-pressed={on}
                            aria-label={`${p} · 置信度${CONF_LABEL[c]}：${n} 份`}
                            title={`${p} · 置信度${CONF_LABEL[c]}：${n} 份`}
                            onClick={() =>
                              update(prm => {
                                writeParam(prm, 'p', on ? undefined : p);
                                writeParam(prm, 'conf', on ? undefined : c);
                              })
                            }
                            className={cn(
                              'flex h-8 w-full items-center gap-1.5 rounded-md px-1.5 text-left transition-colors max-md:h-10',
                              n ? 'hover:bg-wash' : 'cursor-default',
                              on && 'bg-wash shadow-[inset_0_0_0_1px_var(--line-strong)]',
                            )}
                          >
                            <span className="tabular w-8 shrink-0 text-right font-semibold text-ink-1">{n || <span className="font-normal text-ink-3">·</span>}</span>
                            <span className="relative h-1.5 min-w-0 flex-1">
                              {n > 0 && (
                                <span
                                  className="absolute inset-y-0 left-0 rounded-r-full"
                                  style={{ width: `${Math.max(3, (n / max) * 100)}%`, background: c === 'low' ? EMPH : 'color-mix(in oklab, var(--ink-3) 75%, transparent)' }}
                                />
                              )}
                            </span>
                          </button>
                        </td>
                      );
                    })}
                    <td className="tabular py-1.5 pl-2 text-right font-medium text-ink-2">{levels.reduce((s, c) => s + row[c], 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </ChartCard>
        <ChartCard
          title="各字段的推断置信度"
          description="每个字段在多少份记录中以低、中、高置信度读出（只计读到该字段的记录）。"
          testId="field-conf"
          legend={
            <>
              <LegendKey kind="rect" color={EMPH} label="低" />
              <LegendKey kind="rect" color={MID} label="中" />
              <LegendKey kind="rect" color={HIGH} label="高" />
            </>
          }
          table={
            <DataTable
              head={['字段', '低', '中', '高', '合计']}
              rows={fields.map(f => [RECORD_FIELD_LABEL[f.field] ?? f.field, f.low, f.medium, f.high + f.fm, f.low + f.medium + f.high + f.fm])}
            />
          }
        >
          <FieldBars fields={fields} />
        </ChartCard>
      </div>
      <FilterBar
        search={<SearchField value={q} onChange={setQ} placeholder="搜索记录标题、路径或任务" testId="conf-search" />}
        facets={facets}
        onReset={reset}
        resultCount={filtered.length}
      />
      <div className="-mt-1 text-xs text-ink-3" aria-live="polite" data-testid="conf-count">
        显示 {filtered.length} / {records.length} 份记录，低置信度在前
      </div>
      {desktop ? (
        <VirtualTable ariaLabel="历史记录的置信度" testId="conf-table" columns={columns} items={items} rowHref={r => entityHref(r.id)} />
      ) : (
        <VirtualList
          testId="conf-list"
          ariaLabel="历史记录的置信度"
          items={items}
          gap={8}
          estimate={() => 120}
          renderRow={r => (
            <div
              className="flex min-w-0 cursor-pointer flex-col gap-2 rounded-xl border border-line bg-surface p-3.5 active:bg-wash"
              onClick={e => (e.target as HTMLElement).closest('a,button') || navigate(entityHref(r.id))}
            >
              <div className="flex min-w-0 items-center gap-2">
                <ConfBadge c={r.confidence} />
                <ProjectBadge project={proj(r)} size="sm" />
                <span className="text-xs text-ink-3">{RECORD_KIND_LABEL[r.recordKind]}</span>
                <ShortDay day={r.day} className="ml-auto text-xs" />
              </div>
              <EntityLink id={r.id} preview={false} className="line-clamp-2 text-[13.5px] leading-snug text-ink-1 no-underline">
                <span data-row-link><RichTitle text={r.title} /></span>
              </EntityLink>
              <WeakFields r={r} wrap />
            </div>
          )}
        />
      )}
    </section>
  );
}

function WeakFields({ r, wrap }: { r: HistoryRecord; wrap?: boolean }) {
  const ws = weakFields(r);
  if (!ws.length) return <span className="text-xs text-ink-3">—</span>;
  return (
    <span className={cn('flex min-w-0 items-center gap-1', wrap ? 'flex-wrap' : 'overflow-hidden')}>
      {ws.map(w => (
        <span
          key={w.field}
          className={cn(
            'inline-flex h-5 shrink-0 items-center gap-1 rounded-md border px-1.5 text-[11px]',
            w.c === 'low' ? 'border-line-strong bg-wash-strong font-medium text-ink-1' : 'border-line text-ink-2',
          )}
          title={`${RECORD_FIELD_LABEL[w.field] ?? w.field}：置信度${CONF_LABEL[w.c]}`}
        >
          {RECORD_FIELD_LABEL[w.field] ?? w.field}
          <span className="text-ink-3">{CONF_LABEL[w.c]}</span>
        </span>
      ))}
    </span>
  );
}

/** One stacked bar per field (low · medium · high), 2 px surface gaps, counts printed at the right. */
function FieldBars({ fields }: { fields: ReturnType<typeof fieldConfidence> }) {
  const [hover, setHover] = useState<string | undefined>();
  const max = Math.max(1, ...fields.map(f => f.low + f.medium + f.high + f.fm));
  return (
    <ul className="flex min-w-0 flex-col gap-1" aria-label="各字段的推断置信度">
      {fields.map(f => {
        const total = f.low + f.medium + f.high + f.fm;
        const segs = [
          { k: 'low', n: f.low, c: EMPH },
          { k: 'medium', n: f.medium, c: MID },
          { k: 'high', n: f.high + f.fm, c: HIGH },
        ].filter(s => s.n > 0);
        const label = RECORD_FIELD_LABEL[f.field] ?? f.field;
        return (
          <li
            key={f.field}
            className={cn('grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)_5.5rem] items-center gap-2 rounded-md px-1 py-0.5 text-xs', hover === f.field && 'bg-wash')}
            onPointerEnter={() => setHover(f.field)}
            onPointerLeave={() => setHover(h => (h === f.field ? undefined : h))}
            title={`${label}：低 ${f.low} · 中 ${f.medium} · 高 ${f.high + f.fm}`}
          >
            <span className="truncate text-ink-2">{label}</span>
            <span className="flex h-2 min-w-0 gap-[2px]" style={{ width: `${(total / max) * 100}%` }} aria-hidden>
              {segs.map((s, i) => (
                <span
                  key={s.k}
                  className={cn('h-full', i === 0 && 'rounded-l-full', i === segs.length - 1 && 'rounded-r-full')}
                  style={{ flexGrow: s.n, flexBasis: 0, background: s.c, minWidth: 2 }}
                />
              ))}
            </span>
            <span className="tabular text-right text-ink-3">
              {f.low > 0 && <span className="font-semibold text-ink-1">{f.low} 低 · </span>}
              {total}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

// ------------------------------------------------------------------------------------------------
// Unresolved references

function RefsSection({ refs }: { refs: UnresolvedRef[] }) {
  const atlas = useAtlas();
  const desktop = useIsDesktop();
  const update = useUrlUpdate();
  const [q, setQ] = useStringParam<string>('q', '');
  const [nss, setNss] = useListParam('ns');
  const reset = useResetParams(['q', 'ns']);
  const needle = q.trim().toLowerCase();
  const summary = useMemo(() => summarizeNamespaces(refs), [refs]);
  const filtered = useMemo(() => {
    const s = new Set(nss);
    return refs.filter(u => (!s.size || s.has(u.ns.key)) && (!needle || `${u.target} ${u.from.map(f => f.id).join(' ')}`.toLowerCase().includes(needle)));
  }, [refs, nss, needle]);
  const backlinkDiag = atlas.core.diagnostics.find(d => d.code === 'join-backlink-unresolved');
  const droppedDiag = atlas.core.diagnostics.filter(d => d.code === 'join-edge-dropped');

  const facets: Facet[] = [
    {
      key: 'ns', label: '命名空间', value: nss, onChange: setNss,
      options: summary.map(s => ({ value: s.ns.key, text: s.ns.label, label: <span className="font-mono text-[12px]">{s.ns.label}</span>, count: s.targets })),
    },
  ];
  const items = useMemo<ListItem<UnresolvedRef>[]>(() => filtered.map(u => ({ type: 'row', key: u.target, row: u })), [filtered]);
  const fieldLabel = (kind: string, field: string) => `${KIND_LABEL[kind as keyof typeof KIND_LABEL] ?? kind}·${FIELD_LABEL[field] ?? field}`;
  const columns = useMemo<Column<UnresolvedRef>[]>(
    () => [
      {
        id: 'target', header: '编号', width: '220px', min: 200,
        cell: u => <EntityChip id={u.target} size="sm" className="max-w-full" />,
      },
      { id: 'ns', header: '命名空间', width: '128px', min: 120, cell: u => <span className="truncate font-mono text-[11.5px] text-ink-2">{u.ns.label}</span> },
      {
        id: 'fields', header: '出现在', width: '200px', min: 180,
        cell: u => (
          <span className="truncate text-xs text-ink-2" title={[...new Set(u.from.map(f => fieldLabel(f.kind, f.field)))].join('、')}>
            {[...new Set(u.from.map(f => fieldLabel(f.kind, f.field)))].join('、')}
          </span>
        ),
      },
      { id: 'n', header: '次数', width: '56px', min: 56, align: 'right', cell: u => <span className="tabular text-xs font-semibold text-ink-1">{u.from.length}</span> },
      { id: 'from', header: '引用它的实体', width: 'minmax(240px,1fr)', min: 240, cell: u => <ChipList ids={u.from.map(f => f.id)} max={2} statusIcon /> },
    ],
    [],
  );

  return (
    <section className="flex min-w-0 flex-col gap-4" aria-label="未解析的引用" data-testid="refs">
      <p className="max-w-3xl text-[13px] leading-relaxed text-ink-2">
        实体字段（依赖、关联任务、PR、记录、发现等）中写了编号、但数据中没有这个实体的地方。多数来自归档的旧编号与归档的阶段计划；其余是数据未覆盖的 PR 或已改号的条目。这些编号在站内显示为虚线框。
        {backlinkDiag && <> 另外，正文中提到的编号有 {backlinkDiag.message.match(/^\d+/)?.[0] ?? '若干'} 个不是实体，未建立反向链接。</>}
        {droppedDiag.length > 0 && <> 关系中有 {droppedDiag.reduce((s, d) => s + Number(d.message.match(/^\d+/)?.[0] ?? 0), 0)} 条因端点不是实体而丢弃（见诊断 join-edge-dropped）。</>}
      </p>
      <div className="min-w-0 overflow-hidden rounded-xl border border-line bg-surface" data-testid="ns-summary">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr className="text-xs text-ink-3">
              <th className="px-4 py-2 text-left font-medium">命名空间</th>
              <th className="px-2 py-2 text-left font-medium max-md:hidden">可能的原因</th>
              <th className="px-2 py-2 text-right font-medium">编号</th>
              <th className="px-4 py-2 text-right font-medium">次数</th>
            </tr>
          </thead>
          <tbody>
            {summary.map(s => {
              const on = nss.length === 1 && nss[0] === s.ns.key;
              return (
                <tr
                  key={s.ns.key}
                  className={cn('cursor-pointer border-t border-line hover:bg-wash', on && 'bg-wash-strong')}
                  onClick={() => update(p => writeParam(p, 'ns', on ? undefined : s.ns.key))}
                >
                  <td className="px-4 py-2">
                    <button type="button" aria-pressed={on} className="min-h-7 text-left font-mono text-[12px] text-ink-1 max-md:min-h-10">
                      {s.ns.label}
                    </button>
                    <div className="text-xs text-ink-3 md:hidden">{s.ns.reason}</div>
                  </td>
                  <td className="px-2 py-2 text-xs text-ink-2 max-md:hidden">{s.ns.reason}</td>
                  <td className="tabular px-2 py-2 text-right text-ink-2">{fmtInt(s.targets)}</td>
                  <td className="tabular px-4 py-2 text-right font-semibold text-ink-1">{fmtInt(s.refs)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <FilterBar
        search={<SearchField value={q} onChange={setQ} placeholder="搜索编号或引用它的实体" testId="ref-search" />}
        facets={facets}
        onReset={reset}
        resultCount={filtered.length}
      />
      <div className="-mt-1 text-xs text-ink-3" aria-live="polite" data-testid="ref-count">
        显示 {filtered.length} / {refs.length} 个编号，引用次数多的在前
      </div>
      {desktop ? (
        <VirtualTable ariaLabel="未解析的引用" testId="ref-table" columns={columns} items={items} empty={<EmptyState icon={Link2Off} title="没有符合条件的引用" />} />
      ) : (
        <VirtualList
          testId="ref-list"
          ariaLabel="未解析的引用"
          items={items}
          gap={8}
          estimate={() => 108}
          empty={<EmptyState icon={Link2Off} title="没有符合条件的引用" />}
          renderRow={u => (
            <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-line bg-surface p-3.5">
              <div className="flex min-w-0 items-center gap-2">
                <EntityChip id={u.target} size="sm" className="min-w-0" />
                <span className="tabular ml-auto shrink-0 text-xs text-ink-3">
                  <span className="font-semibold text-ink-1">{u.from.length}</span> 次
                </span>
              </div>
              <div className="text-xs text-ink-2">{[...new Set(u.from.map(f => fieldLabel(f.kind, f.field)))].join('、')}</div>
              <ChipList ids={u.from.map(f => f.id)} max={2} statusIcon wrap />
            </div>
          )}
        />
      )}
    </section>
  );
}
