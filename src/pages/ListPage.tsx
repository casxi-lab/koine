// Shared scaffold of the list pages (/tasks, /adrs, /findings, /decisions, /docs, /prs): page
// header, a text filter and a project filter (state in the UI store), and an EntityList.
// Page agents replace the individual pages with filter/sort/group/virtualized versions.

import { Search } from 'lucide-react';
import { useMemo, type ReactNode } from 'react';
import { PROJECT } from '@shared/config';
import type { Entity, EntityKind } from '@shared/model';
import { EntityList } from '@/components/EntityList';
import { PageHeader } from '@/components/Layout';
import { Input } from '@/components/ui/input';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useAtlas, useFilter } from '@/data';
import { mdToPlain } from '@/lib/format';

export interface ListPageProps {
  view: string;
  title: string;
  description?: ReactNode;
  kinds: EntityKind[];
  /** Extra predicate (e.g. only Doc entities of kind 'doc'). */
  where?: (e: Entity) => boolean;
  sort?: (a: Entity, b: Entity) => number;
  meta?: (e: Entity) => ReactNode;
  badges?: (e: Entity) => ReactNode;
  placeholder?: string;
}

export function ListPage({ view, title, description, kinds, where, sort, meta, badges, placeholder }: ListPageProps) {
  const atlas = useAtlas();
  const [q, setQ] = useFilter(view, 'q', '');
  const [project, setProject] = useFilter(view, 'project', 'all');

  const all = useMemo(() => {
    const out: Entity[] = [];
    for (const k of kinds) for (const e of atlas.ofKind(k)) if (!where || where(e)) out.push(e);
    return sort ? out.sort(sort) : out;
  }, [atlas, kinds, where, sort]);

  const projects = useMemo(() => {
    const seen = new Set<string>();
    for (const e of all) if (e.project) seen.add(e.project);
    return [...seen].sort((a, b) => (PROJECT[a]?.lane ?? 9) - (PROJECT[b]?.lane ?? 9) || a.localeCompare(b));
  }, [all]);

  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter(e => {
      if (project !== 'all' && e.project !== project) return false;
      if (!needle) return true;
      return `${e.id} ${e.title} ${mdToPlain(e.summary)}`.toLowerCase().includes(needle);
    });
  }, [all, q, project]);

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={title} description={description} eyebrow={<span className="tabular">{all.length} 项</span>} className="pb-1" />
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <div className="relative min-w-0 sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
          <Input value={q} onChange={e => setQ(e.target.value)} placeholder={placeholder ?? '筛选编号或标题'} className="pl-9" aria-label="筛选" />
        </div>
        {projects.length > 1 && (
          <div className="scrollbar-thin min-w-0 overflow-x-auto pb-1">
            <SegmentedControl
              aria-label="项目"
              size="sm"
              value={project}
              onChange={setProject}
              options={[{ value: 'all', label: '全部' }, ...projects.map(p => ({ value: p, label: PROJECT[p]?.label ?? p }))]}
            />
          </div>
        )}
      </div>
      <EntityList items={items} meta={meta} badges={badges} />
    </div>
  );
}
