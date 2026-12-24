// Fixtures (tests/fixtures/status/) are copied from casxi-build:
// - kyto-0.1.md, kalyx-0.1.md: progress/projects/<same> at c7bdb98 (whole files)
// - kosmo-0.1-excerpt.md: progress/projects/kosmo-0.1.md at c7bdb98, lines 1–7, 11–14, 24–34, 42–46, 65–104, 110, 128, 139–141, 144
// - krepi-0.1-excerpt.md: progress/projects/krepi-0.1.md at c7bdb98, lines 1–14, 17, 31–37, 41–42, 66–67, 79, 120–161, 165, 171–173, 178, 209, 259
// - progress-README.md: progress/README.md at c7bdb98; progress-README-0164816.md: the same file at 0164816 (first version)
// - system-0c4b2f1.md: progress/projects/system.md at 0c4b2f1 (the `| 引用 | Linear 显示名 | … |` header)
// - future-format.md: SYNTHETIC page in the register format of docs/governance/metadata.md#计划与状态页的表 (not a casxi-build file)

import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Snapshot, sourceRef, type ExtractCtx } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { tableSpec, withTableSpec } from '../../extractor/lib/spec.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import {
  extractStatus, odTitle, pageMeta, parseProgressReadme, parseStatusPage, resolveLink, targetId,
  type FindingX, type OwnerDecisionX, type StatusPage, type StatusPart,
} from '../../extractor/sources/status.ts';
import { withSlowClock } from '../lib/clock.ts';

const SHA = 'c7bdb985e364e31b0faf4fe334e566c271d4307e';
const fixture = (name: string) => readFileSync(new URL(`../fixtures/status/${name}`, import.meta.url), 'utf8');
// The fixtures are versions of pages at earlier commits: read with the old headers too (lib/legacy.ts).
const page = (name: string, path: string): StatusPage => parseStatusPage(fixture(name), sourceRef('casxi-build', SHA, path), { legacy: true });
const notInfo = (p: { diagnostics: { level: string }[] }) => p.diagnostics.filter(d => d.level !== 'info');
const od = (p: StatusPage, id: string) => p.ownerDecisions.find(o => o.id === id) as OwnerDecisionX;
const finding = (p: StatusPage, id: string) => p.findings.find(f => f.id === id) as FindingX;

describe('helpers', () => {
  it('resolves relative links to repository paths and ADR ids', () => {
    const from = 'progress/projects/kyto-0.1.md';
    expect(resolveLink(from, '../history/kyto/2026-11-11-cm5-arrival.md')).toEqual({ path: 'progress/history/kyto/2026-11-11-cm5-arrival.md' });
    expect(resolveLink(from, '../../plans/kyto-0.1.md#推进队列')).toEqual({ path: 'plans/kyto-0.1.md', anchor: '推进队列' });
    expect(resolveLink(from, '#样件登记')).toEqual({ path: from, anchor: '样件登记' });
    expect(resolveLink(from, 'krepi-0.1.md#发现登记')).toEqual({ path: 'progress/projects/krepi-0.1.md', anchor: '发现登记' });
    expect(resolveLink(from, 'https://github.com/casxi-lab/kyto')).toBeUndefined();
    expect(resolveLink(from, '../../../../outside.md')).toBeUndefined();
    expect(targetId('docs/decisions/0039-kyto-form-families-and-cm5-platform.md')).toBe('ADR-0039');
    expect(targetId('progress/history/kyto/2026-11-11-cm5-arrival.md')).toBe('progress/history/kyto/2026-11-11-cm5-arrival.md');
  });

  it('derives project and stage from a page path', () => {
    expect(pageMeta('progress/projects/krepi-0.1.md')).toEqual({ project: 'krepi', stage: '0.1', archived: false });
    expect(pageMeta('progress/archive/cas-0.5.md')).toEqual({ project: 'cas', stage: '0.5', archived: true });
    expect(pageMeta('progress/archive/cas-features.md')).toEqual({ project: 'cas', archived: true });
    expect(pageMeta('progress/projects/system.md')).toEqual({ project: 'system', archived: false });
    expect(pageMeta('progress/archive/workspace.md')).toBeUndefined();
    expect(pageMeta('progress/README.md')).toBeUndefined();
  });

  it('titles an owner decision with the first clause of its question, at most 60 characters', () => {
    // A topic before "：" keeps what it asks.
    expect(odTitle('Linear：恢复同步，还是在跟踪约定里明确停用')).toBe('Linear：恢复同步，还是在跟踪约定里明确停用');
    // The first clause ends at "；" or "。"; an aside before "：" and a trailing aside are dropped.
    expect(odTitle('构建系统与固定工具链版本（原 OD-06）：是否引入 Nix、Docker 等新构建系统；rustc、Clang、lld 与 QEMU 固定的版本'))
      .toBe('构建系统与固定工具链版本：是否引入 Nix、Docker 等新构建系统');
    expect(odTitle('检查脚本是否校验目标全集代码的引用（拆分或改名代码时，非历史文件中的引用现在要人工核对）')).toBe('检查脚本是否校验目标全集代码的引用');
    expect(odTitle('拆仓复核：krepi 是否、何时、按什么边界拆成多个仓库。触发条件见下')).toBe('拆仓复核：krepi 是否、何时、按什么边界拆成多个仓库');
    // Asides inside the clause stay when it fits.
    expect(odTitle('数据应用（数据表与统计）与金融界面的归属：kosmo 仓库内的数据应用，或另立组件'))
      .toBe('数据应用（数据表与统计）与金融界面的归属：kosmo 仓库内的数据应用，或另立组件');
    // Too long: inner asides go first, then the clause is cut at the last comma that fits.
    const long = '启动包（含固件、设备树与内核镜像）的签名方式，签名密钥放在哪台机器上，轮换周期多长，'
      + '丢失时怎样吊销，以及谁有权在实验台上安装未签名的镜像用于调试，调试镜像是否也要进入收据库并在夜间回归中复核';
    const t = odTitle(long);
    expect(t.length).toBeLessThanOrEqual(60);
    expect(t).toBe('启动包的签名方式，签名密钥放在哪台机器上，轮换周期多长，丢失时怎样吊销，以及谁有权在实验台上安装未签名的镜像用于调试');
    // No break opportunity: truncated with an ellipsis.
    const word = 'A'.repeat(80);
    expect(odTitle(word)).toBe(`${'A'.repeat(59)}…`);
    expect(odTitle('')).toBe('');
  });
});

describe('kyto 0.1 status page', () => {
  const p = page('kyto-0.1.md', 'progress/projects/kyto-0.1.md');

  it('reads the page header', () => {
    expect(p.page).toEqual(expect.objectContaining({
      path: 'progress/projects/kyto-0.1.md', project: 'kyto', stage: '0.1', version: 'kyto@0.1',
      title: 'kyto 0.1 阶段：当前状态', updated: '2026-11-11', updatedLine: 3, archived: false,
    }));
    expect(p.updated).toBe('2026-11-11');
    expect(p.page.sections.map(s => s.title)).toEqual(['里程碑', '任务', '下一步', '样件登记', '待负责人决定', '发现登记']);
    expect(notInfo(p)).toEqual([]);
  });

  it('reads milestone and task status rows with their source lines', () => {
    expect(p.status.size).toBe(18);
    const rows = [...p.status.values()];
    expect(rows.filter(s => s.kind === 'milestone').map(s => s.id)).toEqual(['kyto/0.1/H00', 'kyto/0.1/H01', 'kyto/0.1/E00', 'kyto/0.1/M00']);
    expect(rows.every(s => s.work === 'PLANNED' && s.result === 'NOT RUN')).toBe(true);
    const t = p.status.get('kyto/0.1/H00/T00')!;
    expect(t).toEqual(expect.objectContaining({ kind: 'task', page: 'progress/projects/kyto-0.1.md' }));
    expect(t.src).toEqual({ repo: 'casxi-build', path: 'progress/projects/kyto-0.1.md', sha: SHA, line: 22, anchor: '任务' });
    expect(t.note).toContain('[计划变更](../history/kyto/2026-11-11-hil-receipt-plan-change.md)');
  });

  it('has no checkpoint section and three active 下一步 items', () => {
    expect(p.checkpoints).toEqual([]);
    expect(p.next.map(n => [n.ordinal, n.task, n.active, n.started])).toEqual([
      [1, 'kyto/0.1/H00/T00', true, false],
      [2, 'kyto/0.1/E00/T00', true, false],
      [3, 'kyto/0.1/E00/T01', true, false],
    ]);
    expect(p.next[0].tags).toEqual(['活动', '未开工']);
    expect(p.next[0].budget).toEqual({ raw: 'M，≤4 PR，用 0 个', size: 'M', prLimit: 4, prLimitText: '≤4 PR' });
    expect(p.next[0].used).toBe(0);
    expect(p.next[0].raw.startsWith('`kyto/0.1/H00/T00`（活动，未开工）：首批为 Cargo 工作区')).toBe(true);
    expect(p.next[0].src.line).toBe(41);
  });

  it('reads the sample register', () => {
    expect(p.samples).toEqual([expect.objectContaining({
      id: 'sample:kyto:1', kind: 'sample', project: 'kyto', state: '已开箱', quantity: '各 1',
      records: ['progress/history/kyto/2026-11-11-cm5-arrival.md', 'progress/history/kyto/2026-11-11-cm5-unboxing.md'],
    })]);
    expect(p.samples[0].title.startsWith('Raspberry Pi Compute Module 5（CM5')).toBe(true);
    expect(p.samples[0].basis).toContain('[ADR-0039](../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) 决策 4、13');
    expect(p.samples[0].src?.line).toBe(51);
  });

  it('reads the decided OD-M01 from the intro prose (the register itself says 暂无)', () => {
    expect(p.ownerDecisions.map(o => o.id)).toEqual(['OD-M01']);
    expect(od(p, 'OD-M01')).toEqual(expect.objectContaining({
      state: 'decided', present: false, stateSource: 'prose', decidedBy: ['ADR-0036'], project: 'kyto',
    }));
    expect(od(p, 'OD-M01').src?.line).toBe(55);
  });

  it('reads findings, prose states, sources and owner tasks', () => {
    expect(p.findings.map(f => f.id)).toEqual(['MD-01', 'MD-02', 'MD-03', 'MD-04', 'MD-05', 'MD-06']);
    expect(p.findings.map(f => [f.id, f.state, f.stateSource])).toEqual([
      ['MD-01', 'open', 'none'], ['MD-02', 'open', 'none'], ['MD-03', 'resolved', 'prose'],
      ['MD-04', 'resolved', 'prose'], ['MD-05', 'open', 'none'], ['MD-06', 'open', 'none'],
    ]);
    const md01 = finding(p, 'MD-01');
    expect(md01).toEqual(expect.objectContaining({
      day: '2026-11-10', project: 'kyto', version: 'kyto@0.1', present: true,
      ownerTasks: ['kyto/0.1/H00/T02', 'krepi/0.1/F02/T03'],
      sourcePr: 'casxi-build#314', sourceRecord: 'progress/history/krepi/2026-11-10-f00-t04-split.md',
    }));
    expect(md01.src).toEqual({ repo: 'casxi-build', path: 'progress/projects/kyto-0.1.md', sha: SHA, line: 65, anchor: '发现登记' });
    // "`kyto/0.1/E00/T00`、`T01`、`T03`、`T04`" expands the shorthand after a full id.
    expect(finding(p, 'MD-05').ownerTasks).toEqual([
      'kyto/0.1/E00/T00', 'kyto/0.1/E00/T01', 'kyto/0.1/E00/T03', 'kyto/0.1/E00/T04', 'kyto/0.1/M00/T01', 'kyto/0.1/M00/T02',
    ]);
    expect(finding(p, 'MD-03').title.startsWith('收据的公开版本或去敏：')).toBe(true);
  });
});

describe('kalyx 0.1 status page (closed stage)', () => {
  const p = page('kalyx-0.1.md', 'progress/projects/kalyx-0.1.md');

  it('reads statuses and the retagged checkpoint', () => {
    expect(notInfo(p)).toEqual([]);
    expect(p.updated).toBe('2026-11-08');
    expect([...p.status.values()].filter(s => s.kind === 'task').length).toBe(15);
    expect([...p.status.values()].every(s => s.work === 'COMPLETE' && s.result === 'PASS')).toBe(true);
    expect(p.checkpoints).toEqual([expect.objectContaining({
      id: 'kalyx@v0.1.0', project: 'kalyx', version: 'kalyx@0.1', tag: 'v0.1.0', order: 0, tagged: true,
      sha: 'f9ca441',
      records: ['progress/history/kalyx/2026-11-07-checkpoint-v0.1.0-retag.md', 'progress/history/kalyx/2026-11-07-checkpoint-v0.1.0.md'],
      day: '2026-11-07',
    })]);
    expect(p.checkpoints[0].src.line).toBe(43);
    // The tag object and the retracted tag of the cell's wording are the join's, from the tag and the checkpoint records.
    expect(p.checkpoints[0]).not.toHaveProperty('tagObject');
    expect(p.checkpoints[0]).not.toHaveProperty('retracted');
  });

  it('has no 下一步 items (prose only)', () => {
    expect(p.next).toEqual([]);
  });

  it('reads OD-C01 as decided and ignores "编号从 OD-C02 起"', () => {
    expect(p.ownerDecisions).toHaveLength(1);
    expect(od(p, 'OD-C01')).toEqual(expect.objectContaining({
      state: 'decided', present: false, title: 'kalyx 怎样取用 krepi 的形式化工具',
      decidedBy: ['ADR-0028', 'progress/history/kalyx/2026-11-08-0.2-instantiation.md'],
    }));
  });

  it('reads CD-01–CD-03 as absorbed (已纳入)', () => {
    expect(p.findings.map(f => [f.id, f.state, f.version])).toEqual([
      ['CD-01', 'absorbed', 'kalyx@0.1'], ['CD-02', 'absorbed', 'kalyx@0.1'], ['CD-03', 'absorbed', 'kalyx@0.1'],
    ]);
    expect(finding(p, 'CD-01').ownerTasks).toEqual(['kalyx/0.2/F01/T03']);
    expect(finding(p, 'CD-02').sourceTask).toBe('kalyx/0.1/F01/T05');
    expect(finding(p, 'CD-03').sourceTask).toBe('kalyx/0.1/F02/T03');
  });
});

describe('kosmo 0.1 status page (excerpt)', () => {
  const p = page('kosmo-0.1-excerpt.md', 'progress/projects/kosmo-0.1.md');

  it('reads the reverse finding index in task notes', () => {
    expect(notInfo(p)).toEqual([]);
    expect(p.status.get('kosmo/0.1/F00/T00')?.findingEvents).toEqual(
      ['UD-02', 'UD-08', 'UD-09', 'UD-10', 'UD-11'].map(finding => ({ finding, event: 'suggested' })));
    expect(p.status.get('kosmo/0.1/F04/T04')?.findingEvents?.map(e => e.finding)).toEqual(['UD-03', 'UD-05', 'UD-30', 'UD-31', 'UD-32', 'UD-39']);
    expect(p.status.get('kosmo/0.1/F04/T02')).toEqual(expect.objectContaining({ work: 'COMPLETE', result: 'PASS' }));
  });

  it('reads both checkpoints and the 下一步 items', () => {
    expect(p.checkpoints.map(c => [c.id, c.order, c.tagged])).toEqual([['kosmo@v0.1.0-dev.1', 0, false], ['kosmo@v0.1.0', 1, false]]);
    expect(p.next.map(n => [n.task, n.active, n.queue])).toEqual([
      ['kosmo/0.1/F00/T01', true, undefined], ['kosmo/0.1/F00/T00', true, undefined],
      ['kosmo/0.1/F00/T02', true, undefined], ['kosmo/0.1/F00/T03', false, 8],
    ]);
    expect(p.next[3].tags).toEqual(['第 8 位', '可执行', '不在活动位']);
    expect(p.next[0].budget?.raw).toBe('M，≤2 PR，用 0');
  });

  it('reads the open owner decisions (kosmo header variant) and the decided ones in the intro', () => {
    const open = p.ownerDecisions.filter(o => o.state === 'open');
    expect(open.map(o => o.id)).toEqual(['OD-U06', 'OD-U07', 'OD-U08', 'OD-U09']);
    expect(od(p, 'OD-U06')).toEqual(expect.objectContaining({
      title: '界面语言的范围：只用英文到 1.0，或自首个设备版本起加简体中文', tasks: ['kosmo/0.1/F06/T02'], present: true, stateSource: 'table',
    }));
    expect(od(p, 'OD-U06').recommendation?.startsWith('负责人 2026-11-09 接受的推荐默认（B59）')).toBe(true);
    expect(od(p, 'OD-U09').title).toBe('检查脚本是否校验目标全集代码的引用');
    const decided = p.ownerDecisions.filter(o => o.state === 'decided');
    expect(decided.map(o => o.id)).toEqual(['OD-U01', 'OD-U02', 'OD-U04', 'OD-U05', 'OD-U03']);
    expect(od(p, 'OD-U03')).toEqual(expect.objectContaining({
      title: 'kosmo 0.2 起的版本划分', decidedDay: '2026-11-09',
      decidedBy: ['ADR-0033', 'progress/history/kosmo/2026-11-09-long-term-plan.md'],
    }));
    expect(od(p, 'OD-U01').decidedBy).toEqual(['ADR-0030', 'progress/history/kosmo/2026-11-08-founding.md']);
  });

  it('maps intro ranges to sources and reads prose states', () => {
    expect(finding(p, 'UD-01')).toEqual(expect.objectContaining({ state: 'resolved', stateSource: 'prose', ownerTasks: ['kosmo/0.1/F04/T00'] }));
    expect(finding(p, 'UD-25')).toEqual(expect.objectContaining({ state: 'transferred', transferredTo: 'KD-72', ownerTasks: ['krepi/0.1/F01/T04'] }));
    expect(finding(p, 'UD-37')).toEqual(expect.objectContaining({
      state: 'awaiting-owner', sourceTask: 'kosmo/0.1/F04/T02', sourceRecord: 'progress/history/kosmo/2026-11-11-f04-t02-batch1.md',
    }));
    // UD-36 cites another record; the intro's record wins because it names the source task's batch.
    expect(finding(p, 'UD-36').sourceRecord).toBe('progress/history/kosmo/2026-11-11-f04-t02-batch1.md');
    expect(finding(p, 'UD-07').sourceRecord).toBe('progress/history/kosmo/2026-11-09-long-term-plan.md');
  });
});

describe('krepi 0.1 status page (excerpt)', () => {
  const p = page('krepi-0.1-excerpt.md', 'progress/projects/krepi-0.1.md');

  it('reads BLOCKED and IN PROGRESS rows and finding events in notes', () => {
    expect(notInfo(p)).toEqual([]);
    expect(p.status.get('krepi/0.1/F00/T04')).toEqual(expect.objectContaining({ work: 'BLOCKED', result: 'NOT RUN' }));
    expect(p.status.get('krepi/0.1/F04/T08')).toEqual(expect.objectContaining({ work: 'IN PROGRESS' }));
    expect(p.status.get('krepi/0.1/F04/T08')?.findingEvents).toEqual(
      ['KD-161', 'KD-162', 'KD-163'].map(finding => ({ finding, event: 'registered' })));
    expect(p.status.get('krepi/0.1/F03/T08')?.findingEvents).toEqual([
      { finding: 'KD-142', event: 'registered' }, { finding: 'KD-143', event: 'registered' }, { finding: 'KD-144', event: 'registered' },
      { finding: 'KD-106', event: 'deleted' }, { finding: 'KD-125', event: 'deleted' },
    ]);
    expect(p.status.get('krepi/0.1/F03/T07')?.findingEvents?.at(-1)).toEqual({ finding: 'KD-108', event: 'rewritten' });
  });

  it('classifies the active slots of 下一步', () => {
    expect(p.checkpoints.map(c => c.tag)).toEqual(['v0.1.0-dev.1', 'v0.1.0-dev.2', 'v0.1.0-dev.3', 'v0.1.0-dev.4', 'v0.1.0']);
    expect(p.next.map(n => [n.task, n.queue, n.active, n.started ?? null])).toEqual([
      // The old page writes 进行中; only the 注 of T10, 已开工 and 未开工, give `started` (0.2's DD-169).
      ['krepi/0.1/F04/T08', 20, true, null],
      ['krepi/0.1/V00/T07', 22, true, false],        // "随 … 关闭进入活动位"
      ['krepi/0.1/F00/T04', 23, false, null],        // "负责人暂停记 BLOCKED … 不占活动位"
      ['krepi/0.1/F01/T04', 25, true, false],        // "在活动位"
      ['krepi/0.1/F00/T05', 26, false, false],       // "离开活动位"
    ]);
    expect(p.next[0].budget).toEqual({ raw: 'M，krepi ≤3 个 PR，用 1 个', size: 'M', prLimit: 3, prLimitText: '≤3 个 PR' });
    expect(p.next[2].budget).toEqual({ raw: 'M，≤4 PR（krepi 与 ktema 合计）', size: 'M', prLimit: 4, prLimitText: '≤4 PR（krepi 与 ktema 合计）' });
    expect(p.next[3].budget).toEqual({ raw: 'S，krepi 1 个 PR', size: 'S', prLimit: 1, prLimitText: '1 个 PR' });
    expect(p.next[3].used).toBeUndefined();
  });

  it('reads 4 open and 21 decided owner decisions', () => {
    const open = p.ownerDecisions.filter(o => o.state === 'open');
    expect(open.map(o => o.id)).toEqual(['OD-K02', 'OD-K05', 'OD-K08', 'OD-K11']);
    expect(od(p, 'OD-K02')).toEqual(expect.objectContaining({ title: '构建系统与固定工具链版本：是否引入 Nix、Docker 等新构建系统', tasks: ['krepi/0.1/F00/T01'] }));
    // The topic before "：" alone ("Linear") does not say what is to be decided.
    expect(od(p, 'OD-K05')).toEqual(expect.objectContaining({ title: 'Linear：恢复同步，还是在跟踪约定里明确停用', concerns: '—', tasks: [] }));
    expect(od(p, 'OD-K08').title).toBe('EL1 调用图与栈上界工具的选型与固定方式');
    expect(od(p, 'OD-K11').title).toBe('拆仓复核：krepi 是否、何时、按什么边界拆成多个仓库');
    const decided = p.ownerDecisions.filter(o => o.state === 'decided').map(o => o.id).sort();
    expect(decided).toEqual([
      'OD-K01', 'OD-K03', 'OD-K04', 'OD-K06', 'OD-K07', 'OD-K09', 'OD-K10', 'OD-K12', 'OD-K13', 'OD-K14', 'OD-K15', 'OD-K16',
      'OD-K17', 'OD-K18', 'OD-K19', 'OD-K20', 'OD-K21', 'OD-K22', 'OD-K23', 'OD-K24', 'OD-K26',
    ]);
    expect(od(p, 'OD-K01')).toEqual(expect.objectContaining({ title: 'CI runner 与分支保护', decidedBy: ['ADR-0018', 'progress/history/krepi/2026-11-03-plan-change.md'] }));
    // "分别已由 ADR-0020、ADR-0021、ADR-0022" pairs positionally.
    expect(['OD-K12', 'OD-K13', 'OD-K14'].map(id => od(p, id).decidedBy?.[0])).toEqual(['ADR-0020', 'ADR-0021', 'ADR-0022']);
    expect(od(p, 'OD-K16')).toEqual(expect.objectContaining({ decidedDay: '2026-11-06', decidedBy: ['progress/history/krepi/2026-11-05-v00-t00-start.md'] }));
    expect(['OD-K17', 'OD-K18', 'OD-K19', 'OD-K20'].map(id => od(p, id).decidedDay)).toEqual(['2026-11-08', '2026-11-08', '2026-11-08', '2026-11-08']);
    // ADR-0036 is named only inside OD-K26's title parenthetical, so it is not what decided it.
    expect(od(p, 'OD-K26').decidedBy).toEqual(['plans/krepi-id-migration.md', 'progress/history/krepi/2026-11-10-f00-t04-split.md']);
    expect(od(p, 'OD-K26').tasks).toEqual(['krepi/0.1/F00/T04']);
    expect(od(p, 'OD-K03').decidedBy).toEqual(['ADR-0031']);
  });

  it('reads finding states, sameAs and sources', () => {
    // KD-33 "…；已决定，取 (b)" is decided (open until its task); KD-35 "同 KD-34" repeats KD-34's state.
    expect(p.findings.map(f => [f.id, f.state])).toEqual([
      ['KD-01', 'open'], ['KD-21', 'awaiting-owner'], ['KD-33', 'open'], ['KD-34', 'awaiting-owner'],
      ['KD-35', 'awaiting-owner'], ['KD-40', 'open'], ['KD-87', 'awaiting-owner'], ['KD-140', 'open'],
    ]);
    expect(finding(p, 'KD-35').sameAs).toEqual(['KD-34']);
    expect(finding(p, 'KD-35').stateFrom).toBe('KD-34');
    expect(finding(p, 'KD-01').sourceTask).toBe('krepi/0.1/F01/T00');
    // KD-40 cites a later batch record first; the source is the record not dated after the finding.
    expect(finding(p, 'KD-40').sourceRecord).toBe('progress/history/krepi/2026-11-07-v00-t09-start.md');
    expect(finding(p, 'KD-140').ownerTasks).toContain('krepi/0.1/F06/T01');
  });
});

describe('historical and future formats', () => {
  it('reads the early system.md header and free-text verification cells', () => {
    const p = page('system-0c4b2f1.md', 'progress/projects/system.md');
    expect(p.page).toEqual(expect.objectContaining({ project: 'system', archived: false }));
    expect(p.page.stage).toBeUndefined();
    const m00 = p.status.get('system/M00')!;
    expect(m00).toEqual(expect.objectContaining({
      kind: 'milestone', work: 'COMPLETE', result: 'PASS', name: 'M00 · QEMU 启动基线',
      resultText: 'PASS，仅模拟：固定 Rust 工具链、交叉构建、ELF/EL1 启动、串口回显和致命 BRK 诊断',
      note: '仅模拟：固定 Rust 工具链、交叉构建、ELF/EL1 启动、串口回显和致命 BRK 诊断',
    }));
    expect(p.status.get('system/M01')?.result).toBe('QUALIFIED');
    expect(p.status.get('system/M02')).toEqual(expect.objectContaining({ work: 'PLANNED', result: 'NOT RUN' }));
    expect([...p.status.keys()].slice(0, 8)).toEqual(['M00', 'M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07'].map(m => `system/${m}`));
    expect(p.diagnostics.some(d => d.code === 'status-header-variant')).toBe(true);
    expect(p.diagnostics.filter(d => d.level === 'error')).toEqual([]);
  });

  it('reads the registers of docs/governance/metadata.md#计划与状态页的表 (synthetic page)', () => {
    const p = page('future-format.md', 'progress/projects/kyto-0.2.md');
    expect(p.status.get('kyto/0.2/H00/T00')).toEqual(expect.objectContaining({
      work: 'COMPLETE', findingEvents: [{ finding: 'MD-21', event: 'registered' }, { finding: 'MD-22', event: 'registered' }],
    }));
    expect(p.status.get('kyto/0.2/H00/T02')).toEqual(expect.objectContaining({ result: 'NOT RUN', resultText: 'DONE' }));
    // A 状态 that is no value of the spec is the stage checks' error against its table (finding-state-table,
    // sources/stage-pages.ts); the reader does not repeat it.
    expect(p.diagnostics.map(d => [d.level, d.code])).toEqual([
      ['warning', 'status-result-unparsed'], ['info', 'next-item-unparsed'],
    ]);

    expect(p.next.map(n => [n.task, n.active, n.body])).toEqual([
      ['kyto/0.2/H00/T01', true, '批 2 为 D2；预算 M，≤3 PR，用 1 个。'],
      ['kyto/0.2/H00/T02', false, ''],
    ]);

    expect(p.findings.map(f => [f.id, f.state, f.stateSource, f.resolvedTable ?? false])).toEqual([
      ['MD-21', 'open', 'column', false], ['MD-22', 'absorbed', 'column', false],
      ['MD-23', 'unknown', 'column', false], ['MD-20', 'resolved', 'column', true],
    ]);
    expect(finding(p, 'MD-21')).toEqual(expect.objectContaining({
      sourceTask: 'kyto/0.2/H00/T00', sourceText: '`kyto/0.2/H00/T00` 批 2',
      sourceRecord: 'progress/history/kyto/2026-11-21-h00-t00-batch2.md',
      ownerTasks: ['kyto/0.2/H00/T01', 'kyto/0.2/H00/T02'],
    }));
    expect(finding(p, 'MD-22').sourcePr).toBe('casxi-build#401');
    // The intro names a task for MD-22, but its 来源 cell names a PR: the row's own source stands.
    expect(finding(p, 'MD-22').sourceTask).toBeUndefined();
    expect(finding(p, 'MD-20').sourcePr).toBe('kyto#12');

    expect(p.ownerDecisions.map(o => [o.id, o.state, o.stateSource, o.present])).toEqual([
      ['OD-M03', 'open', 'table', true], ['OD-M02', 'decided', 'decided-table', true],
    ]);
    expect(od(p, 'OD-M02')).toEqual(expect.objectContaining({
      decidedDay: '2026-11-20', decidedBy: ['ADR-0041', 'progress/history/kyto/2026-11-20-plan-change.md'], tasks: ['kyto/0.2/H00/T00'],
    }));
    expect(od(p, 'OD-M03')).toEqual(expect.objectContaining({ tasks: ['kyto/0.2/H00/T01'], recommendation: '推荐沿用继电器；决定前 D2 只记录现状' }));
  });

  it('does not read numbering notes, open items or cross-page pointers in the intro as decisions', () => {
    const text = [
      '# kyma 0.1 阶段：当前状态',
      '',
      '## 待负责人决定',
      '',
      '编号从 OD-E01 起。OD-E02 尚未决定，决定前按推荐默认处理。',
      '',
      '暂无。kyma 并入 kyto 的 ADR 草案登记在 [kyto 0.1 状态](../projects/kyto-0.1.md#待负责人决定) 的 OD-M01。',
      '',
    ].join('\n');
    const p = parseStatusPage(text, sourceRef('casxi-build', SHA, 'progress/archive/kyma-0.1.md'), { legacy: true });
    expect(p.ownerDecisions).toEqual([]);
    expect(p.diagnostics).toEqual([]);
  });

  // Owner-decision ids take 2–4 digits (docs/governance/metadata.md#引用的写法; OD-D108, koine/0.4/A00/T00 D5).
  const KOINE_02 = 'progress/projects/koine-0.2.md';
  const odTables = (open: string[], decided: string[], intro: string[] = []) => [
    '# koine 0.2 阶段：当前状态', '', '## 待负责人决定', '', ...intro, '',
    '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |', '| --- | --- | --- | --- |', ...open, '',
    '### 已决定', '', '| 编号 | 决定日期 | 结论 | 记入 |', '| --- | --- | --- | --- |', ...decided, '',
  ].join('\n');

  it('reads owner-decision rows of three and four digits in both tables; a five-digit id is od-bad-id', () => {
    const p = parseStatusPage(odTables(
      ['| OD-D109 | 甲还是乙 | `koine/0.2/A00/T01` D1 | 推荐甲 |', '| OD-D1000 | 丙 | — | — |', '| OD-D10000 | 戊 | — | — |'],
      ['| OD-D98 | 2026-11-28 | 现在开工 | — |', '| OD-D108 | 2026-11-28 | 放宽为 2–3 位数字 | — |', '| `OD-D1001` | 2026-11-28 | 丁 | — |', '| `OD-D10001` | 2026-11-28 | 己 | — |'],
    ), sourceRef('casxi-build', SHA, KOINE_02));
    expect(p.ownerDecisions.map(o => [o.id, o.state])).toEqual([['OD-D109', 'open'], ['OD-D1000', 'open'], ['OD-D98', 'decided'], ['OD-D108', 'decided'], ['OD-D1001', 'decided']]);
    expect(od(p, 'OD-D109').tasks).toEqual(['koine/0.2/A00/T01']);
    expect(p.diagnostics.filter(d => d.code === 'od-bad-id').map(d => d.message)).toEqual(['owner decision id "OD-D10000"', 'owner decision id "OD-D10001"']);
  });

  it('expands an owner-decision range across two and three digits in the intro (OD-D108)', () => {
    const p = parseStatusPage(odTables([], [], ['OD-D99–OD-D101 已由 [ADR-0066](../../docs/decisions/0066-koine-page-split-review.md) 作出结论。']),
      sourceRef('casxi-build', SHA, KOINE_02));
    expect(p.ownerDecisions.map(o => [o.id, o.state, o.decidedBy])).toEqual([
      ['OD-D99', 'decided', ['ADR-0066']], ['OD-D100', 'decided', ['ADR-0066']], ['OD-D101', 'decided', ['ADR-0066']],
    ]);
  });

  it('takes project and stage from the options over the path', () => {
    const p = parseStatusPage(fixture('kyto-0.1.md'), sourceRef('casxi-build', SHA, 'snapshot.md'), { project: 'kyto', stage: '0.1', registers: false, legacy: true });
    expect(p.page.version).toBe('kyto@0.1');
    expect(p.status.size).toBe(18);
    expect(p.findings).toEqual([]);
    expect(p.next).toEqual([]);
  });
});

describe('progress/README.md', () => {
  it('reads project rows, frozen and repo-only paragraphs, and R stages', () => {
    const r = parseProgressReadme(fixture('progress-README.md'), sourceRef('casxi-build', SHA, 'progress/README.md'));
    expect(r.diagnostics).toEqual([]);
    expect(r.updated).toBeUndefined();
    expect(r.projects.map(p => [p.project, p.work ?? null, p.state])).toEqual([
      ['krepi', 'IN PROGRESS', 'active'], ['kalyx', 'IN PROGRESS', 'active'], ['kosmo', 'PLANNED', 'planned'], ['kyto', 'PLANNED', 'planned'],
      ['system', null, 'frozen'], ['cas', null, 'frozen'], ['kyma', null, 'archived'],
      ['kamp', null, 'repo-only'], ['krino', null, 'repo-only'], ['kyklo', null, 'repo-only'],
    ]);
    const krepi = r.projects[0];
    expect(krepi).toEqual(expect.objectContaining({
      displayName: 'casξ · krepi', statusPage: 'progress/projects/krepi-0.1.md',
      links: ['progress/projects/krepi-0.1.md', 'plans/krepi-0.1.md', 'plans/krepi.md'],
    }));
    expect(krepi.src.line).toBe(9);
    expect(r.projects.find(p => p.project === 'kalyx')?.statusPage).toBe('progress/projects/kalyx-0.2.md');
    expect(r.projects.find(p => p.project === 'system')?.frozen).toEqual({ day: '2026-11-03', adr: 'ADR-0017', successor: 'krepi' });
    expect(r.projects.find(p => p.project === 'cas')?.frozen).toEqual({ day: '2026-11-05', adr: 'ADR-0024', successor: 'kalyx' });
    expect(r.projects.find(p => p.project === 'kyma')?.frozen).toEqual({ day: '2026-11-10', adr: 'ADR-0036', successor: 'kyto' });
    expect(r.projects.find(p => p.project === 'kyklo')?.links).toEqual(['ADR-0029']);

    expect(r.stages.map(s => [s.key, s.name, s.work, s.result])).toEqual([
      ['R00', '规划基线', 'COMPLETE', 'PASS'], ['R01', '裸机基础', 'IN PROGRESS', 'QUALIFIED'], ['R02', 'CAS 基础', 'COMPLETE', 'PASS'],
      ['R03', '串口计算器', 'PLANNED', 'NOT RUN'], ['R04', '输入显示与交互', 'PLANNED', 'NOT RUN'],
      ['R05', '供电与结构样机', 'PLANNED', 'NOT RUN'], ['R06', '可持续使用', 'PLANNED', 'NOT RUN'],
    ]);
    expect(r.stages[2].links).toEqual(['progress/archive/cas.md', 'progress/projects/kalyx-0.1.md']);
    expect(r.stages[1].evidence.startsWith('旧树结果：Pi 5 单核')).toBe(true);
    expect(r.stages[0].src).toEqual({ repo: 'casxi-build', path: 'progress/README.md', sha: SHA, line: 26, anchor: '跨项目阶段' });
  });

  it('reads the first README version (M00–M06, 实际记录, free-text results)', () => {
    const r = parseProgressReadme(fixture('progress-README-0164816.md'), sourceRef('casxi-build', SHA, 'progress/README.md'), true);
    expect(r.projects).toEqual([]);
    expect(r.diagnostics.map(d => d.code)).toEqual(['readme-no-project-table']);
    expect(r.stages.map(s => [s.key, s.legacyKey, s.work, s.result])).toEqual([
      ['R00', 'M00', 'IN PROGRESS', 'PASS'], ['R01', 'M01', 'PLANNED', 'NOT RUN'], ['R02', 'M02', 'PLANNED', 'NOT RUN'],
      ['R03', 'M03', 'PLANNED', 'NOT RUN'], ['R04', 'M04', 'PLANNED', 'NOT RUN'], ['R05', 'M05', 'PLANNED', 'NOT RUN'],
      ['R06', 'M06', 'PLANNED', 'NOT RUN'],
    ]);
    expect(r.stages[0]).toEqual(expect.objectContaining({ resultText: 'PASS（文档与钩子）', links: ['progress/milestones/M00-planning.md'] }));
  });
});

// ---------------------------------------------------------------------------------------------
// Real repository. Counts are those of casxi-build's checker (`scripts/check-docs.py`) and the
// survey at c7bdb98, so this block reads that commit, not the moving head.

const BUILD_DIR = repoDir('casxi-build');

const countBy = <T>(xs: T[], key: (x: T) => string) =>
  xs.reduce<Record<string, number>>((m, x) => ((m[key(x)] = (m[key(x)] ?? 0) + 1), m), {});

describe.skipIf(!isRepo(BUILD_DIR))('extractStatus on casxi-build at c7bdb98', () => {
  const build = new GitRepo(BUILD_DIR, 'casxi-build');
  let r: StatusPart;
  beforeAll(async () => {
    const snap = new Snapshot(build, SHA);
    const ctx: ExtractCtx = {
      build, buildHead: SHA, repos: { 'casxi-build': build }, infos: [], snap,
      src: (path, line, endLine, anchor) => snap.src(path, line, endLine, anchor),
    };
    // No limit on the time: it depends on the machine's load (lib/clock.ts). c7bdb98 predates the
    // table spec: its pages are history, read with the old headers too (lib/spec.ts).
    r = await withSlowClock(() => withTableSpec(tableSpec(), () => extractStatus(ctx), true));
  });
  afterAll(() => build.close());

  it('matches the checker counts of milestones, tasks and checkpoints per stage', () => {
    const rows = Object.values(r.status);
    const per = (version: string, kind: string) => rows.filter(s => s.kind === kind && s.id.startsWith(version.replace('@', '/') + '/')).length;
    expect([per('krepi@0.1', 'milestone'), per('krepi@0.1', 'task')]).toEqual([19, 84]);     // krepi_stage_milestones/tasks
    expect([per('kalyx@0.1', 'milestone'), per('kalyx@0.1', 'task')]).toEqual([3, 15]);
    expect([per('kalyx@0.2', 'milestone'), per('kalyx@0.2', 'task')]).toEqual([13, 40]);    // kalyx_stage_*: 16 / 55 in total
    expect([per('kosmo@0.1', 'milestone'), per('kosmo@0.1', 'task')]).toEqual([10, 36]);
    expect([per('kyto@0.1', 'milestone'), per('kyto@0.1', 'task')]).toEqual([4, 14]);
    expect(rows.filter(s => s.work === 'BLOCKED').map(s => s.id)).toEqual(['krepi/0.1/F00/T04']);   // krepi_stage_blocked=1
    expect(countBy(Object.values(r.checkpoints), c => c.project)).toEqual({ kalyx: 2, kosmo: 2, krepi: 5 });
    expect(Object.values(r.checkpoints).filter(c => c.tagged).map(c => c.id)).toEqual(['kalyx@v0.1.0']);
    expect(r.pages.filter(p => !p.archived).map(p => [p.path, p.updated])).toEqual([
      ['progress/projects/kalyx-0.1.md', '2026-11-08'], ['progress/projects/kalyx-0.2.md', '2026-11-11'],
      ['progress/projects/kosmo-0.1.md', '2026-11-11'], ['progress/projects/krepi-0.1.md', '2026-11-11'],
      ['progress/projects/kyto-0.1.md', '2026-11-11'],
    ]);
  });

  it('matches the survey state distribution', () => {
    const tasks = (prefix: string) => countBy(Object.values(r.status).filter(s => s.kind === 'task' && s.id.startsWith(prefix)), s => `${s.work}/${s.result}`);
    expect(tasks('krepi/0.1/')).toEqual({ 'COMPLETE/PASS': 20, 'IN PROGRESS/NOT RUN': 1, 'BLOCKED/NOT RUN': 1, 'PLANNED/NOT RUN': 62 });
    expect(tasks('kalyx/0.2/')).toEqual({ 'COMPLETE/PASS': 8, 'PLANNED/NOT RUN': 32 });
    expect(tasks('kosmo/0.1/')).toEqual({ 'COMPLETE/PASS': 1, 'PLANNED/NOT RUN': 35 });
    const milestones = countBy(Object.values(r.status).filter(s => s.kind === 'milestone' && s.work === 'IN PROGRESS'), s => s.id.split('/').slice(0, 2).join('/'));
    expect(milestones).toEqual({ 'krepi/0.1': 6, 'kalyx/0.2': 4, 'kosmo/0.1': 1 });
  });

  it('reads the registers', () => {
    const findings = r.entities.filter(e => e.kind === 'finding') as FindingX[];
    expect(countBy(findings, f => f.number.slice(0, 2))).toEqual({ CD: 13, UD: 41, KD: 122, MD: 6 });
    // awaiting-owner: KD-33 (已决定) left, KD-35 and KD-36 (同 KD-34) came in.
    expect(countBy(findings.filter(f => f.state !== 'open'), f => f.state)).toEqual({
      absorbed: 3, deferred: 2, resolved: 6, transferred: 1, 'awaiting-owner': 16,
    });
    // Tasks a cell names only to say they rejected the finding are not its owners (KD-61 at c7bdb98).
    const kd61 = findings.find(f => f.id === 'KD-61')!;
    expect(kd61.ownerTasks.some(t => kd61.rejectedBy?.includes(t))).toBe(false);
    expect(kd61.rejectedBy).toEqual(expect.arrayContaining(['krepi/0.1/F02/T00', 'krepi/0.1/F02/T04', 'krepi/0.1/F03/T07']));
    expect(findings.every(f => f.present && f.src?.line !== undefined && f.day !== undefined)).toBe(true);

    const ods = r.entities.filter(e => e.kind === 'owner-decision') as OwnerDecisionX[];
    expect(ods.filter(o => o.state === 'open').map(o => o.id)).toEqual(['OD-U06', 'OD-U07', 'OD-U08', 'OD-U09', 'OD-K02', 'OD-K05', 'OD-K08', 'OD-K11']);
    expect(countBy(ods.filter(o => o.state === 'decided'), o => o.project)).toEqual({ kalyx: 1, kosmo: 5, krepi: 21, kyto: 1 });
    expect(ods.filter(o => o.state === 'decided').every(o => !o.present && (o.decidedBy ?? []).length > 0)).toBe(true);

    expect(r.entities.filter(e => e.kind === 'sample').map(e => e.id)).toEqual(['sample:kyto:1']);

    expect(countBy(r.nextItems, n => n.task.split('/').slice(0, 2).join('/'))).toEqual({ 'kalyx/0.2': 5, 'kosmo/0.1': 4, 'krepi/0.1': 5, 'kyto/0.1': 3 });
    expect(r.active).toHaveLength(12);
    expect(r.next['krepi/0.1/F04/T08'].startsWith('`krepi/0.1/F04/T08`（第 20 位，活动，进行中')).toBe(true);
    expect(r.nextItems.every(n => r.status[n.task] !== undefined)).toBe(true);
  });

  it('reads archived pages and the README, with neither errors nor warnings', () => {
    const archived = Object.values(r.archived);
    const count = (prefix: string, kind: string) => archived.filter(s => s.kind === kind && s.page === prefix).length;
    expect([count('progress/archive/system.md', 'milestone'), count('progress/archive/system.md', 'task')]).toEqual([31, 59]);
    expect([count('progress/archive/cas-0.5.md', 'milestone'), count('progress/archive/cas-0.5.md', 'task')]).toEqual([23, 141]);
    expect([count('progress/archive/kyma-0.1.md', 'milestone'), count('progress/archive/kyma-0.1.md', 'task')]).toEqual([1, 3]);
    expect(archived.filter(s => s.work === 'CANCELLED').length).toBe(76);
    expect(r.stages.map(s => s.key)).toEqual(['R00', 'R01', 'R02', 'R03', 'R04', 'R05', 'R06']);
    expect(r.projects.map(p => p.project)).toEqual(['krepi', 'kalyx', 'kosmo', 'kyto', 'system', 'cas', 'kyma', 'kamp', 'krino', 'kyklo']);
    expect(r.diagnostics.filter(d => d.level === 'error')).toEqual([]);
    // README shows kosmo as PLANNED although kosmo/0.1/F04/T02 is COMPLETE (survey §8): the stage checks judge that row
    // now (sources/stage-pages.ts checkOverview, koine/0.3/A01/T01 batch 3), so extractStatus warns of nothing.
    expect(r.diagnostics.filter(d => d.level === 'warning').map(d => d.code)).toEqual([]);
  });
});

// casxi-build db5c805c (#855), a fixed commit: later pages cannot change what is asserted.
const PIN = 'db5c805c9af6a4e30ed04622316d90ed42270e4b';
const pinned = isRepo(BUILD_DIR) && (await new GitRepo(BUILD_DIR, 'casxi-build').resolveRef(PIN)) === PIN;

describe.skipIf(!pinned)('extractStatus on casxi-build at db5c805c', () => {
  it('extracts without errors', async () => {
    const build = new GitRepo(BUILD_DIR, 'casxi-build');
    try {
      const snap = new Snapshot(build, PIN);
      const r = await extractStatus({
        build, buildHead: PIN, repos: { 'casxi-build': build }, infos: [], snap,
        src: (path, line, endLine, anchor) => snap.src(path, line, endLine, anchor),
      });
      expect(r.diagnostics.filter(d => d.level === 'error')).toEqual([]);
      expect(Object.keys(r.status).length).toBeGreaterThan(200);
      const live = r.pages.filter(p => !p.archived);
      expect(live.every(p => p.version !== undefined)).toBe(true);
      // The pages of a stage split by milestone (krepi 0.1) give no 更新时间 of their own; every other page does.
      expect(live.filter(p => p.updated === undefined).map(p => p.path).every(p => /^progress\/projects\/krepi-0\.1-[fv]\d{2}\.md$/.test(p))).toBe(true);
      expect(live.filter(p => p.updated === undefined)).toHaveLength(19);
      for (const e of r.entities) expect(e.id).toMatch(/^(?:[A-Z]{2}-\d{2,3}|OD-[A-Z]?\d{2,3}|sample:[a-z]+:\d+)$/);
    } finally {
      build.close();
    }
  });
});
