// The whole way of a project founded on the ledger (koine/0.4/A05/T02 D4; OD-D676, OD-D677), on the test service: kzeta, a
// project neither the code nor metadata.md names. The server's spec is written when the service starts, from the page
// before kzeta is founded, as an image built before it carries it (ledger/test-service.ts, serverSpec); no step changes the
// code or starts anything again. From the founding commit, which adds kzeta's row of the project key table and its row
// 台账, through its cutover, the numbers the founding record already names, slots.set and its first task's start, to the
// instantiation of 0.2. At each merge the step 台账引用 of the CI entry judges the commit and the whole extractor reads it;
// neither has an error the commit before the founding had not. (On the code before the task it stops at the merge of the
// start record: the server refuses a task of a project its spec does not name.)

import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { judgeLedgerRefs, readLedgerRefs } from '../../ci/ledger-refs.ts';
import { PEERCRED_PATH } from '../../ledger/agent/socket.ts';
import type { Finding, OwnerDecision, Task } from '../../shared/model.ts';
import { extractSample } from '../lib/sample-tree.ts';
import { depthTable } from '../stages/fixture.ts';
import { pointerPage } from './fixture-read.ts';

const ATLAS = fileURLToPath(new URL('../../', import.meta.url));
/** The seed of the test service's own cases (test-service.test.ts): this checkout's progress/ and plans/ are not read. */
const SEED = fileURLToPath(new URL('../fixtures/test-service/seed/', import.meta.url));
const P = 'kzeta';
const KEY_ROW = `| \`${P}\` | ${P} | \`ZD\` | \`Z\` | \`H\` | \`[A-Z]{1}[0-9]{2}\` | 否 |`;
const FOUNDING = `progress/history/${P}/2026-12-24-founding.md`;
const ADR = 'docs/decisions/0001-kzeta-project.md';
const T00 = `${P}/0.1/H00/T00`;

let service: ChildProcess | undefined;
let dir: string | undefined;
afterEach(async () => {
  const c = service;
  if (c && c.exitCode === null && c.signalCode === null) {
    await new Promise<void>(resolve => {
      const kill = (sig: NodeJS.Signals) => {
        try {
          process.kill(-c.pid!, sig);
        } catch {
          // already gone
        }
      };
      const timer = setTimeout(() => kill('SIGKILL'), 5000);
      c.once('exit', () => (clearTimeout(timer), resolve()));
      kill('SIGTERM');
    });
  }
  if (dir) rmSync(dir, { recursive: true, force: true });
}, 20_000);

const git = (repo: string, ...args: string[]): Promise<string> => new Promise((resolve, reject) => {
  execFile('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@koine.invalid', ...args], { encoding: 'utf8', timeout: 20_000 }, (e, out) => (e ? reject(e) : resolve(out.trimEnd())));
});

/** kzeta's stage plan: two tasks, the second on the first. */
const plan = (stage: string) => `# ${P} ${stage} 阶段里程碑

## 里程碑

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| ${P}/${stage}/H00 | 第一个里程碑的成果 | 2 个任务全部 COMPLETE |

## 任务

### ${P}/${stage}/H00 第一个里程碑

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| ${P}/${stage}/H00/T00 | 交付物甲 | — | D1：甲。<br>D2：乙。 | — | S，≤2 PR |
| ${P}/${stage}/H00/T01 | 交付物乙 | \`${P}/${stage}/H00/T00\` | D1：丙。 | — | S，≤2 PR |

## 推进队列

| 位次 | Task ID | 目标 |
| --- | --- | --- |
| 1 | \`${P}/${stage}/H00/T00\` | 甲 |
| 2 | \`${P}/${stage}/H00/T01\` | 乙 |

## 取消的任务

无。
`;
/** The delivery plan: 护栏 9's depth limit, and the version table, where the instantiated versions link their plan and page. */
const deliveryPlan = (stages: string[]) => `# ${P} 交付计划\n\n## 护栏\n\n- **护栏 9**：链深只计未完成任务、含自身，链深上限见下面的 [小表](#链深上限)。\n${depthTable(12)}\n## 版本\n\n| 版本 | 主题 | 内容 | 配对与外部前提 | 计划与状态 |\n| --- | --- | --- | --- | --- |\n${['0.1', '0.2'].map(v =>
  `| ${v} | 主题 ${v} | 2 个任务 | — | ${stages.includes(v) ? `[${v} 阶段计划](${P}-${v}.md)、[${v} 阶段状态](../progress/projects/${P}-${v}.md)` : `[目标全集](${P}-target-scope.md)，未实例化`} |`).join('\n')}\n`;
const SCOPE = `# ${P} 目标全集\n\n## 代码目录\n\n### A 甲\n\n| 代码 | 名称 | 落点 |\n| --- | --- | --- |\n| A01 | 甲 | 0.1 |\n| A02 | 乙 | 0.2 |\n`;
const overviewRow = (stage: string) => `| casξ · ${P} | 进行 | 见台账 | 2026-12-24 | — | ${P} | [${P} ${stage} 状态](projects/${P}-${stage}.md)；[${stage} 阶段计划](../plans/${P}-${stage}.md) |`;
const page = (head: Record<string, string>, body: string) => `---\n${Object.entries(head).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n\n${body}\n`;
/** `text` with the line that matches `at` followed by `row`. */
const after = (text: string, at: RegExp, row: string) => {
  expect(text.split('\n').filter(l => at.test(l)).length, String(at)).toBe(1);
  return text.split('\n').flatMap(l => (at.test(l) ? [l, row] : [l])).join('\n');
};

describe('a project founded on the ledger, from its founding commit to its second stage', () => {
  it.skipIf(!existsSync(PEERCRED_PATH))('goes the whole way on a server whose spec does not name it, with no change of the code (koine/0.4/A05/T02 D4)', { timeout: 300_000 }, async () => {
    const d = (dir = realpathSync(mkdtempSync(path.join(tmpdir(), 'fs-'))));
    const cwd = path.join(d, 'w', 'koine', `${P}-0.1-h00-t00`);
    mkdirSync(cwd, { recursive: true });
    service = spawn(path.join(ATLAS, 'node_modules', '.bin', 'tsx'), [
      'ledger/test-service.ts', '--dir', path.join(d, 's'), '--state', 'kyto:0.1:影子', '--worktrees', path.join(d, 'w'), '--every', '1', '--fetch', '1', '--reconcile', '--seed', SEED,
    ], { cwd: ATLAS, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    const running = service;
    let err = '';
    running.stderr!.setEncoding('utf8').on('data', (x: string) => (err += x));
    const ready = await new Promise<Record<string, string>>((resolve, reject) => {
      let out = '';
      const timer = setTimeout(() => reject(new Error(`not ready within 60 s:\n${err}`)), 60_000);
      running.stdout!.setEncoding('utf8').on('data', (x: string) => {
        out += x;
        if (out.includes('\n')) (clearTimeout(timer), resolve(JSON.parse(out.split('\n')[0]) as Record<string, string>));
      });
      running.on('exit', code => (clearTimeout(timer), reject(new Error(`the service exited ${code}:\n${err}`))));
    });
    // the image's spec: written before the founding, and it does not name the project
    const image = JSON.parse(readFileSync(path.join(d, 's', 'spec.json'), 'utf8')) as { projects: string[]; prefixes: Record<string, string> };
    expect([image.projects.includes(P), image.prefixes.ZD, image.prefixes['OD-Z']]).toEqual([false, undefined, undefined]);

    // --- the session: requests from kzeta's worktree, by whose name the agent recognises the project
    const actor = { session: 'project', label: 'test' };
    const ask = async (request: Record<string, unknown>, ms = 60_000): Promise<Record<string, any>> => {
      const was = process.cwd();
      process.chdir(cwd);
      try {
        return await new Promise((resolve, reject) => {
          const c = net.createConnection(ready.socket);
          let data = '';
          c.setEncoding('utf8');
          c.setTimeout(ms, () => c.destroy(new Error(`no answer within ${ms / 1000} s`)));
          c.on('connect', () => c.write(`${JSON.stringify({ actor, ...request })}\n`));
          c.on('data', x => (data += x));
          c.on('end', () => resolve(JSON.parse(data) as Record<string, any>));
          c.on('error', reject);
        });
      } finally {
        process.chdir(was);
      }
    };
    /** Write one event; its code when refused, else `stored` (with its seq in `seq`). */
    let seq = 0;
    const submit = async (type: string, subject: string, payload: Record<string, unknown>): Promise<string> => {
      const a = await ask({ op: 'submit', events: [{ type, subject, payload }] });
      const o = a.outcomes?.[0] as { status: string; code?: string; reason?: string; seq?: number } | undefined;
      if (o?.seq) seq = o.seq;
      return o?.status === 'stored' ? 'stored' : `${o?.code ?? a.code}: ${o?.reason ?? a.reason}`;
    };
    const take = async (prefix: string) => {
      const a = await ask({ op: 'take', prefix });
      return String(a.number ?? `${a.code}: ${a.reason}`);
    };
    /** Ask for the status each second until `ok`; the agent answers one request at a time, so one left without an answer is asked again. */
    const until = async (what: string, ok: (s: Record<string, any>) => boolean | Promise<boolean>, seconds = 90) => {
      const end = Date.now() + seconds * 1000;
      for (;;) {
        const s = await ask({ op: 'status' }, Math.max(1_000, Math.min(60_000, end - Date.now()))).catch((e: Error) => {
          if (/^no answer within /.test(e.message)) return undefined;
          throw e;
        });
        if (s && await ok(s)) return;
        if (Date.now() > end) throw new Error(`${what} not within ${seconds} s: ${s ? JSON.stringify({ koine: s.koine, import: s.import, reconcile: s.reconcile, export: s.export }) : 'no answer'}\n${err}`);
        await new Promise(r => setTimeout(r, 1000));
      }
    };
    const walked = (commit: string) => until(`the reconciler and the mirror at ${commit.slice(0, 8)}`, s => s.koine === commit && s.reconcile?.through === commit && s.import?.through === commit);
    /** The export holds the last event stored here (at first: there is one, with the import). */
    const exported = () => until(`the export of seq ${seq}`, () => git(ready.origin, 'show', 'ledger:HEAD.json').then(x => (JSON.parse(x) as { seq: number }).seq >= Math.max(seq, 1), () => false));

    // --- main: a clone that merges pull requests into the temporary koine
    const work = path.join(d, 'pr');
    await until('the import of kyto and the reconciler\'s start', s => s.reconcile?.through === ready.since && s.reconcile?.restored === true, 120);
    await git(d, 'clone', '-q', ready.origin, work);
    const read = (f: string) => readFileSync(path.join(work, f), 'utf8');
    const merge = async (branch: string, files: Record<string, string>): Promise<string> => {
      await git(work, 'checkout', '-q', '-b', branch);
      for (const [f, text] of Object.entries(files)) {
        mkdirSync(path.dirname(path.join(work, f)), { recursive: true });
        writeFileSync(path.join(work, f), text);
      }
      await git(work, 'add', '-A');
      await git(work, 'commit', '-q', '-m', branch);
      await git(work, 'checkout', '-q', 'main');
      await git(work, 'merge', '-q', '--no-ff', '-m', `Merge ${branch}`, branch);
      await git(work, 'push', '-q', 'origin', 'main');
      return git(work, 'rev-parse', 'HEAD');
    };
    /** What the step 台账引用 and the extractor say of `rev` with the export as it is now: the projects judged, the errors, the entities. */
    const readings = async (rev: string) => {
      await git(work, 'fetch', '-q', 'origin', '+refs/heads/ledger:refs/remotes/origin/ledger');
      const refs = await readLedgerRefs(work, rev);
      const judged = await judgeLedgerRefs(work, refs);
      const spies = (['log', 'warn', 'error'] as const).map(m => vi.spyOn(console, m).mockImplementation(() => undefined));
      try {
        const { core } = await extractSample(work, rev, path.join(mkdtempSync(path.join(d, 'x-')), 'data'));
        // as CI tells one from another (ci/warnings.ts): its code, its source, its message with the work directory and the digits masked
        const said = (level: string) => core.diagnostics.filter(x => x.level === level).map(x => `${x.code} ${x.src?.path ?? '-'}: ${x.message.replace(/\/\S*\/repos-[^/]+\//g, '<work>/').replace(/[0-9]+/g, '#')}`).sort();
        const of = <T>(id: string) => core.entities.find(e => e.id === id) as T | undefined;
        return { ledger: Object.fromEntries(refs.ledger), refs: judged.lines.filter(l => /^error:/.test(l)), failed: judged.failed, errors: said('error'), warnings: said('warning'), of };
      } finally {
        for (const s of spies) s.mockRestore();
      }
    };
    await exported();
    const before = await readings(ready.since);
    /** What `r` says that was not said before the founding: the step's errors, the extractor's errors and its warnings. */
    const news = (r: typeof before) => {
      const more = (is: string[], were: string[]) => were.reduce((left, x) => (left.includes(x) ? left.toSpliced(left.indexOf(x), 1) : left), is);
      return { refs: r.refs, errors: more(r.errors, before.errors), warnings: more(r.warnings, before.warnings) };
    };
    const nothing = { refs: [], errors: [], warnings: [] };

    // --- the founding: the rows, the pages, and the record and the ADR that already name ZD-01, OD-Z01 and OD-Z02
    const rows: [RegExp, string][] = [[/^\| `krino` \| krino \|/, KEY_ROW], [/^\| `krino` \| `casxi-lab\/krino` \|/, `| \`${P}\` | \`casxi-lab/${P}\` | — |`], [/^\| krino \| 文字 \| 是 \| 不空 \|$/, `| ${P} | 文字 | 是 | 不空 |`]];
    const metadata = rows.reduce((text, [at, row]) => after(text, at, row), read('docs/governance/metadata.md'));
    const founding = await merge('founding', {
      'docs/governance/metadata.md': metadata,
      'docs/governance/tracking.md': after(read('docs/governance/tracking.md'), /^\| kyto \| 0\.1 \| 影子 \|$/, `| ${P} | 0.1 | 台账 |`),
      'progress/README.md': after(read('progress/README.md'), /^\| casξ · kyto \|/, overviewRow('0.1')),
      [`plans/${P}.md`]: deliveryPlan(['0.1']), [`plans/${P}-target-scope.md`]: SCOPE, [`plans/${P}-0.1.md`]: plan('0.1'), [`progress/projects/${P}-0.1.md`]: pointerPage(P, '0.1'),
      [FOUNDING]: page({ kind: 'founding', date: '2026-12-24', projects: `[${P}]`, findings: '[ZD-01]', resolves: '[OD-Z01, OD-Z02]', adrs: '[ADR-0001]' }, `# ${P} 立项\n\n登记了 ZD-01；决定见 OD-Z01、OD-Z02。`),
      [ADR]: page({ kind: 'adr', status: 'accepted', date: '2026-12-24', projects: `[${P}]`, concludes: '[OD-Z01]' }, `# ADR-0001：${P} 立项\n\n- 日期：2026-12-24（America/Los_Angeles）\n- 状态：已采纳（经负责人批准后合并）。\n\n## 决策\n\n1. 立项。`),
    });
    await walked(founding);
    // before anything of it is registered: no error of the numbers the founding names
    const first = await readings(founding);
    // at its first parent no project of this koine reads 台账: the step judges a founding pull request beside six in tests/ci/ledger-refs.test.ts
    expect(first.ledger).toEqual({});

    // --- the session registers it: the cutover at the founding commit, the numbers of the founding as they are, the slots
    const date = '2026-12-24';
    expect(await submit('cutover', P, { stage: '0.1', commit: ready.since, deadline: date })).toMatch(/^not-mirrored: /);
    expect(await submit('cutover', P, { stage: '0.1', commit: founding, deadline: date })).toBe('stored');
    expect([await take('ZD'), await take('OD-Z'), await take('OD-Z')]).toEqual(['ZD-01', 'OD-Z01', 'OD-Z02']);
    // submitted without a preview, a decision's link is judged by the files of main all the same (koine/0.4/A05/T01 D1; DD-414, DD-415)
    expect(await submit('decision.open', 'OD-Z01', { question: `见 [记录](/progress/history/${P}/none.md)`, options: ['甲'], tasks: [], criteria: [], asked_by: 'test' })).toMatch(/^cell-link: /);
    for (const [id, question, answer] of [['OD-Z01', '活动位数取几', '2 个'], ['OD-Z02', '先做哪一个任务', '甲']]) {
      expect(await submit('decision.open', id, { question, options: [answer, '另议'], tasks: [], criteria: [], asked_by: 'test' })).toBe('stored');
      expect(await submit('decision.answer', id, { answer, answered_by: '负责人', file: `${P}/0.1-line/owner-answers-${P}-20261224T0102Z.json`, sha256: 'a'.repeat(64) })).toBe('stored');
    }
    expect(await submit('slots.set', P, { stage: '0.1', slots: 2, decision: 'OD-Z01', date })).toBe('stored');
    const finding = (stage: string, text: string, task: string) => ({ stage: `${P}/${stage}`, date, severity: '中', origin: `${P} 立项`, text, suggestion: '开工时看', assignees: [task] });
    expect(await submit('finding.open', 'ZD-01', finding('0.1', '立项时登记的发现', T00))).toBe('stored');

    // --- the first task starts: the claim, then its record merged, confirmed by the reconciler
    const start = `progress/history/${P}/2026-12-24-h00-t00-start.md`;
    expect(await submit('claim.propose', T00, { claim: 'start', record: start, values: {} })).toBe('stored');
    expect(await submit('claim.propose', `${P}/0.1/H00/T01`, { claim: 'start', record: start.replace('t00', 't01'), values: {} })).toMatch(/^dependencies-incomplete: /);
    const started = await merge('t00-start', {
      [start]: page({ kind: 'start', date: '2026-12-24', task: T00, baseline: `[koine@${founding.slice(0, 8)}]`, batches: '{1: [D1, D2]}' }, `# 开工记录：${T00}\n\n承接 ZD-01；活动位数见 OD-Z01，任务的次序见 OD-Z02。`),
    });
    await walked(started);
    expect(await submit('batch.open', T00, { batch: 1, criteria: ['D1', 'D2'], agents: { writers: 1, reviewers: 1, verifiers: 1 } })).toBe('stored');
    await exported();
    const second = await readings(started);
    expect(second.ledger).toEqual({ [P]: '0.1' });
    expect([second.of<Task>(T00)?.work, second.of<Finding>('ZD-01')?.state, second.of<OwnerDecision>('OD-Z01')?.state, second.of<OwnerDecision>('OD-Z02')?.state]).toEqual(['IN PROGRESS', 'open', 'decided', 'decided']);

    // --- the second stage: the table's 阶段, the plan, the pointer page and the overview's row
    const second2 = `${P}/0.2/H00/T00`;
    const instantiated = await merge('instantiate-0.2', {
      'docs/governance/tracking.md': read('docs/governance/tracking.md').replace(`| ${P} | 0.1 | 台账 |`, `| ${P} | 0.2 | 台账 |`),
      'progress/README.md': read('progress/README.md').replace(overviewRow('0.1'), overviewRow('0.2')),
      [`plans/${P}.md`]: deliveryPlan(['0.1', '0.2']), [`plans/${P}-0.2.md`]: plan('0.2'), [`progress/projects/${P}-0.2.md`]: pointerPage(P, '0.2'),
    });
    await walked(instantiated);
    expect(await submit('slots.set', P, { stage: '0.2', slots: 3, decision: 'OD-Z01', date })).toBe('stored');
    expect(await take('ZD')).toBe('ZD-02');
    expect(await submit('finding.open', 'ZD-02', finding('0.2', '0.2 登记的发现', second2))).toBe('stored');
    expect(await submit('claim.propose', second2, { claim: 'start', record: start.replace('t00', 't00-0.2'), values: {} })).toBe('stored');
    await exported();
    const third = await readings(instantiated);
    // the seed is no whole koine (plans and overview without the pages they link): it has errors of these codes before the
    // founding, and no reading adds an error of any code, nor a warning
    expect({ before: [...new Set(before.errors.map(x => x.split(' ')[0]))], founding: news(first), 'first task': news(second), 'second stage': news(third) }).toEqual({
      before: [
        'adr-numbering', 'cas-ref-undefined', 'catalog-ids', 'documents-table', 'frozen-digest', 'link-target-missing', 'readme-record-link', 'readme-state-stale', 'stage-range-undefined',
        'stage-reference-undefined', 'system-plan-missing', 'system-range-undefined', 'system-reference-undefined',
      ],
      founding: nothing, 'first task': nothing, 'second stage': nothing,
    });

    // --- both stages' pages, with the numbers registered; a decision's 记入 is the founding ADR, else the founding record
    const status = async (stage: string) => (await git(ready.origin, 'show', `ledger:snapshot/${P}-${stage}/status.md`)).split('\n').filter(l => /^\| (?:ZD-|OD-Z|kzeta\/)/.test(l));
    const row = (lines: string[], id: string) => lines.find(l => l.startsWith(`| ${id} |`)) ?? `no row of ${id}`;
    const [one, two] = [await status('0.1'), await status('0.2')];
    for (const p of [one, two]) {
      expect(row(p, 'OD-Z01')).toMatch(/^\| OD-Z01 \| [0-9-]{10} \| 2 个 \| \[ADR-0001\]\([^)]*docs\/decisions\/0001-kzeta-project\.md\) \|$/);
      expect(row(p, 'OD-Z02')).toMatch(/^\| OD-Z02 \| [0-9-]{10} \| 甲 \| \[2026-12-24-founding\]\([^)]*progress\/history\/kzeta\/2026-12-24-founding\.md\) \|$/);
    }
    expect(row(one, 'ZD-01')).toMatch(/^\| ZD-01 \| 2026-12-24 \| OPEN \| kzeta 立项 \| （中）立项时登记的发现 \|/);
    expect(row(one, T00)).toMatch(/^\| kzeta\/0\.1\/H00\/T00 \| IN PROGRESS \|/);
    expect(row(two, 'ZD-02')).toMatch(/^\| ZD-02 \| 2026-12-24 \| OPEN \|/);
    expect(two.some(l => l.startsWith('| kzeta/0.2/H00/T00 |'))).toBe(true);
  });
});
