// The filters of 用量统计, over everything under them: the time, the project, the account, and the unit of every figure. They
// stand in the address (src/board/usage-page.ts).

import type { Tally, Unit } from '@shared/usage/tally';
import { accountsOf, projectsOf, projectText, rangesOf, UNIT, type NameOf, type View } from '@/board/usage-page';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Choice } from './parts';

const ALL = { value: '', label: '全部' };

export function Filters({ tally, view, nameOf, now, change }: { tally: Tally; view: View; nameOf: NameOf; now: number; change: (next: Partial<View>) => void }) {
  const { range, project, account, unit } = view, set = range !== 'all' || project !== undefined || account !== undefined;
  return (
    <Card role="group" aria-label="筛选，管下面所有的数" className="flex flex-wrap items-center gap-2 p-2 max-md:grid max-md:grid-cols-[5fr_4fr_6fr] max-md:gap-1.5" data-testid="usage-filters">
      <Choice name="时间" value={range} options={rangesOf(tally, range, now)} set={range !== 'all'} onChange={v => change({ range: v })} />
      <Choice name="项目" value={project ?? ''} options={[ALL, ...projectsOf(tally).map(p => ({ value: p, label: projectText(p) }))]} set={project !== undefined} onChange={v => change({ project: v || undefined })} />
      <Choice name="账号" value={account ?? ''} options={[ALL, ...accountsOf(tally).map(a => ({ value: a, label: nameOf(a) }))]} set={account !== undefined} onChange={v => change({ account: v || undefined })} />
      {set && <Button variant="ghost" size="sm" className="max-md:order-last max-md:col-span-3 max-md:h-11" onClick={() => change({ range: 'all', project: undefined, account: undefined })}>清除</Button>}
      <SegmentedControl<Unit>
        size="sm" aria-label="单位" value={unit} onChange={v => change({ unit: v })} className="ml-auto max-md:col-span-3 max-md:ml-0 max-md:[&>button]:flex-1"
        options={(Object.keys(UNIT) as Unit[]).map(u => ({ value: u, label: UNIT[u].word, title: UNIT[u].title }))}
      />
    </Card>
  );
}
