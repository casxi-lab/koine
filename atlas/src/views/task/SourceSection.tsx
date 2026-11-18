// 原文: the task row's cells as written (交付物, 验收依赖, 不含, 预算, 状态说明) and the source rows
// themselves: the plan row (highlighted in its section), the status row and the 推进队列 row.

import { useState, type ReactNode } from 'react';
import type { Task } from '@shared/model';
import { KeyValue, type KeyValueItem } from '@/components/Layout';
import { MarkdownView } from '@/components/markdown/MarkdownView';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useAtlasAt } from '@/views/atlasAt';
import { SourceExcerpt } from './SourceExcerpt';
import type { RowRef, TaskSources } from './sources';
import { Clamp, PageSection } from './ui';

type Which = 'plan' | 'status' | 'queue' | 'next';
const WHICH_LABEL: Record<Which, string> = { plan: '计划行', status: '状态行', queue: '队列行', next: '下一步' };

export function SourceSection({ task, sources }: { task: Task; sources: TaskSources }) {
  const atlas = useAtlasAt();
  const version = atlas.getAs(task.version, 'version');
  const statusPath = version?.statusPage ? atlas.docs.get(version.statusPage)?.path : undefined;
  const planPath = sources.plan?.doc.path ?? task.src?.path;
  const md = (text: string, path?: string): ReactNode => <MarkdownView text={text} inline docPath={path} />;
  const items: KeyValueItem[] = [];
  // The plan row (shown below, transposed) carries 交付物, 验收依赖, 不含 and 预算 as written; list
  // them here only when the row could not be located.
  const rowShown = !!sources.plan;
  if (!rowShown) {
    items.push({ key: 'deliverable', label: '交付物', value: <Clamp lines={6}>{md(task.deliverable, planPath)}</Clamp> });
    items.push({ key: 'deps', label: '验收依赖', value: md(task.depsRaw || '—', planPath) });
    if (task.excludes) items.push({ key: 'excludes', label: '不含', value: <Clamp lines={6}>{md(task.excludes, planPath)}</Clamp> });
    items.push({ key: 'budget', label: '预算', value: md(task.budget.raw, planPath) });
  }
  if (task.next?.budget && task.next.budget.raw !== task.budget.raw) {
    items.push({ key: 'nextBudget', label: '下一步写的预算', value: md(task.next.budget.raw, statusPath) });
  }
  if (task.note) items.push({ key: 'note', label: '状态说明', value: <Clamp lines={6}>{md(task.note, statusPath)}</Clamp> });
  if (task.cancelled?.successor) items.push({ key: 'cancelled', label: '取消后承接', value: md(task.cancelled.successor, statusPath) });

  const refs = (['plan', 'status', 'queue', 'next'] as Which[]).filter(w => sources[w]);
  const [which, setWhich] = useState<Which>('plan');
  const current: RowRef | undefined = sources[which] ?? sources[refs[0]];
  const currentKey = sources[which] ? which : refs[0];

  return (
    <PageSection id="source" title="原文" description="任务在计划、状态页与推进队列中的原文行">
      <div className="flex flex-col gap-5">
        {items.length > 0 && (
          <div className="rounded-xl border border-line bg-surface px-4 py-1 md:px-5">
            <KeyValue items={items} className="[&>div:last-child>*]:border-b-0" />
          </div>
        )}
        {refs.length > 0 && current && (
          <div className="flex min-w-0 flex-col gap-2.5">
            {refs.length > 1 && (
              <SegmentedControl
                size="sm"
                aria-label="选择原文位置"
                value={currentKey}
                onChange={setWhich}
                className="self-start"
                options={refs.map(w => ({ value: w, label: WHICH_LABEL[w] }))}
              />
            )}
            <SourceExcerpt key={`${current.doc.id}:${current.line}`} docId={current.doc.id} line={current.line} label={WHICH_LABEL[currentKey]} />
          </div>
        )}
        {sources.loading && refs.length <= 1 && <p className="text-xs text-ink-3">正在定位状态页与队列中的行…</p>}
      </div>
    </PageSection>
  );
}
