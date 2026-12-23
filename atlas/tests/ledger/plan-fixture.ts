// Stage plans written for the tests of ledger/plan.ts and of the commands that read the plan at a
// commit (koine/0.3/A03/T01 D2): the tables of T01, T02, T04 and T05 (docs/governance/metadata.md),
// read by the extractor's parseStagePlan as a real plan is. Every row is invented.

export interface PlanRow {
  id: string;
  criteria?: string[];
  deps?: string[];
  budget?: string;
}

const TABLE = '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |';

/**
 * A stage plan: milestones from the task IDs, a task table per milestone, the queue in row order,
 * the reserved rows marked in the queue's 预留 column (an SR line has the rule), and the cancelled tasks' table.
 */
export function stagePlanText(project: string, stage: string, rows: PlanRow[], o: { reserved?: string[]; cancelled?: string[] } = {}): string {
  const ms = [...new Set(rows.map(r => r.id.split('/').slice(0, 3).join('/')))];
  const out = [`# ${project} ${stage} 阶段计划`, '', '## 里程碑', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |'];
  for (const m of ms) out.push(`| ${m} | 样例：样例 | 本节 ${rows.filter(r => r.id.startsWith(`${m}/`)).length} 个任务全部 COMPLETE |`);
  out.push('');
  if (o.reserved?.length) out.push(`**SR：预留任务的规则**（适用 ${o.reserved.map(r => `\`${r}\``).join('、')}）`, '');
  for (const m of ms) {
    out.push(`### ${m} 样例`, '', '**退出条件：** 样例。', '', TABLE);
    for (const r of rows.filter(x => x.id.startsWith(`${m}/`))) {
      const crit = (r.criteria ?? ['D1', 'D2']).map(c => `${c}：样例`).join('<br>');
      const deps = r.deps?.length ? r.deps.map(d => `\`${d}\``).join('、') : '—';
      out.push(`| ${r.id} | 样例 | ${deps} | ${crit} | — | ${r.budget ?? 'M；≤3 PR'} |`);
    }
    out.push('');
  }
  const mark = (id: string) => (o.reserved?.length ? ` ${o.reserved.includes(id) ? '是' : '—'} |` : '');
  out.push('## 推进队列', '', ...(o.reserved?.length ? ['| 位次 | Task ID | 预留 | 目标 |', '| --- | --- | --- | --- |'] : ['| 位次 | Task ID | 目标 |', '| --- | --- | --- |']));
  rows.forEach((r, i) => out.push(`| ${i + 1} | \`${r.id}\` |${mark(r.id)} 目标 ${i + 1} |`));
  out.push('', '## 取消的任务', '');
  if (o.cancelled?.length) {
    out.push('| 取消的 ID | 取消日期 | 原范围 | 继任 |', '| --- | --- | --- | --- |');
    for (const c of o.cancelled) out.push(`| ${c} | 2026-12-06 | 样例 | — |`);
  } else out.push('无。');
  return `${out.join('\n')}\n`;
}

/** A record's text: its YAML head (flow values as written) and a title. */
export function recordText(head: Record<string, string | number | boolean>, title = '# 样例记录'): string {
  return ['---', ...Object.entries(head).map(([k, v]) => `${k}: ${v}`), '---', '', title, ''].join('\n');
}
