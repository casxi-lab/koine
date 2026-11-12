// /quality — 数据质量 (placeholder: extractor diagnostics by level). The quality agent adds
// unresolved references, records without metadata and consistency checks.

import { CircleAlert, Info, TriangleAlert } from 'lucide-react';
import { useMemo } from 'react';
import type { Diagnostic } from '@shared/model';
import { PageHeader, Section } from '@/components/Layout';
import { SourceLink } from '@/components/SourceLink';
import { EmptyState } from '@/components/ui/empty-state';
import { useAtlas } from '@/data';

const LEVELS: { level: Diagnostic['level']; label: string; icon: typeof Info; color: string }[] = [
  { level: 'error', label: '错误', icon: CircleAlert, color: 'var(--st-critical)' },
  { level: 'warning', label: '警告', icon: TriangleAlert, color: 'var(--st-serious)' },
  { level: 'info', label: '提示', icon: Info, color: 'var(--ink-3)' },
];

export default function QualityPage() {
  const atlas = useAtlas();
  const by = useMemo(() => {
    const m = new Map<Diagnostic['level'], Diagnostic[]>();
    for (const d of atlas.core.diagnostics) {
      const a = m.get(d.level);
      if (a) a.push(d);
      else m.set(d.level, [d]);
    }
    return m;
  }, [atlas]);
  const total = atlas.core.diagnostics.length;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="数据质量"
        description="提取器在解析 casxi-build 与组件仓库时记录的诊断：表头漂移、无法解析的行、未解析的引用等。"
        eyebrow={
          <span className="tabular">
            {LEVELS.map(l => `${l.label} ${by.get(l.level)?.length ?? 0}`).join(' · ')}
          </span>
        }
      />
      {total === 0 && <EmptyState title="没有诊断">提取器没有报告任何问题。</EmptyState>}
      {LEVELS.map(({ level, label, icon: Icon, color }) => {
        const items = by.get(level) ?? [];
        if (items.length === 0) return null;
        return (
          <Section
            key={level}
            title={
              <span className="flex items-center gap-1.5">
                <Icon className="size-4" style={{ color }} />
                {label}
              </span>
            }
            count={items.length}
          >
            <ul className="overflow-hidden rounded-xl border border-line bg-surface">
              {items.slice(0, 300).map((d, i) => (
                <li key={i} className="flex min-w-0 flex-col gap-1 border-b border-line px-4 py-2.5 text-[13px] last:border-b-0 md:flex-row md:items-start md:gap-3">
                  <code className="shrink-0 font-mono text-xs text-ink-2 md:w-56 md:truncate">{d.code}</code>
                  <span className="min-w-0 flex-1 text-ink-1 [overflow-wrap:anywhere]">{d.message}</span>
                  {d.src && <SourceLink src={d.src} label={`${d.src.path}${d.src.line ? `:${d.src.line}` : ''}`} className="shrink-0 font-mono" />}
                </li>
              ))}
            </ul>
          </Section>
        );
      })}
    </div>
  );
}
