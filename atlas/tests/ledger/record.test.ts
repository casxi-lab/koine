// `record new` (koine/0.3/A03/T00 batch 1; ledger/write/record.ts and check.ts): the seven records of a task
// previewed and written (inventory no 1–8), where it runs and what it refuses (no 9, 10, 12), the three modes (no 11),
// numbers (no 13, 24, 25), the claims and the merged line (no 14–22), the check of the record by itself (koine/0.4/A05/T03
// D1), the pull request's line and `pending` (no 26, 27), and the single record's two steps (no 32). The invented koine,
// the agent and the tool are record-fixture.ts's. No case here runs the extractor: record-extractor.test.ts does, on
// what the command wrote, a file of its own so that the two run in different unit-test shards (README, Unit test shards).

import { createPublicKey } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { Answer } from '../../ledger/agent/agent.ts';
import { KeyDirectory } from '../../ledger/export/keys.ts';
import { pendingClaims } from '../../ledger/reconcile/decide.ts';
import { readHead, readRecord } from '../../ledger/reconcile/records.ts';
import { criteriaLine, headOrder, KEY_FORMS, KINDS, prLine, RECORD_KINDS, seqRange, SIZE_LINE, startDay, withSizeLine, type Kind } from '../../ledger/write/record.ts';
import { sectionOf, SINGLE_FROM } from '../../shared/single.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { splitFrontMatter } from '../../parse/frontmatter.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import type { LedgerState } from '../../shared/ledger/guards.ts';
import { commitFiles, git } from '../lib/temp-repo.ts';
import { spec } from './agent-fixture.ts';
import { DAY, MERGED, NOW, PAGES, removeDirs, REVIEW, SAMPLES, setup, status, T, tool, type Ran, type Setup } from './record-fixture.ts';

afterEach(removeDirs);

/** The record a `--json` run printed on the standard output. */
const printed = (r: Ran) => (JSON.parse(r.out.join('\n')) as { record: { path: string; text: string; sha256: string } }).record;
const claimsOf = (s: Setup) => s.server.events.filter(e => e.type === 'claim.propose').map(e => [e.seq, e.mode, e.payload.claim, e.payload.record, e.payload.values]);

describe('the seven records previewed and written (inventory no 1–8)', () => {
  it('each kind: its file, head, criteria line, title and the template\'s sections; a preview leaves the worktree as it was', async () => {
    const s = setup();
    for (const kind of KINDS) {
      const r = await tool(s, ['record', 'new', kind, ...SAMPLES[kind].argv, '--json'], { singleFrom: DAY });
      expect(r.code, `${kind}: ${r.text}`).toBe(0);
      const rec = printed(r);
      expect(rec.path).toBe(`progress/history/koine/${SAMPLES[kind].file}`);
      const head = readHead(rec.text)!;
      expect(head.kind).toBe(kind);
      expect(head.date).toBe(DAY);
      if (kind !== 'plan-change') expect(head.task).toBe(T);
      expect(rec.text).toContain(`\n# ${SAMPLES[kind].title}\n`);
      // The template's headings, in its order (the single record at --freeze: its section 冻结 only).
      const template = PAGES[RECORD_KINDS[kind].template];
      const headings = template.split('\n').filter(l => /^#{2,3} /.test(l));
      const want = kind === 'single' ? headings.slice(headings.indexOf('## 冻结'), headings.indexOf('## 本批的改动')) : headings;
      expect(rec.text.split('\n').filter(l => /^#{2,3} /.test(l)), kind).toEqual(want);
      expect(r.err.join('\n')).toContain('(preview)');
    }
    expect(status(s)).toBe('');
    expect(s.server.events).toEqual([]);
  });

  it('each kind\'s head, key by key and in order: the template\'s, the keys it lacks placed (R1-6)', async () => {
    const s = setup();
    // The two below carry findings the ledger has not: a project without a row hands no claim.
    const none = setup({ state: null });
    const headOf = (r: Ran) => {
      expect(r.code, r.text).toBe(0);
      const text = printed(r).text;
      return text.slice(0, text.indexOf('\n---\n', 4) + 5);
    };
    const R = `reviews: [{round: 1, role: review, commit: koine@abcdef12, verdict: pass, sha256: ${'a'.repeat(64)}}]`;
    const want: Record<Kind, string[]> = {
      start: ['kind: start', `date: ${DAY}`, `task: ${T}`, 'baseline: [koine@abcdef12]', 'batches: {1: [D1, D2], 2: [D3, D4]}', 'context:', '  - docs/governance/metadata.md'],
      batch: ['kind: batch', `date: ${DAY}`, `task: ${T}`, 'batch: 2', 'criteria_checked: [D1, D2, D3]', 'budget_used: 2', R],
      close: ['kind: close', `date: ${DAY}`, `task: ${T}`, 'batch: 3', 'closes: true', 'result: PASS', 'criteria_checked: [D4]', 'budget_used: 3', R],
      stop: ['kind: stop', `date: ${DAY}`, `task: ${T}`, 'batch: 3', 'criteria_unchecked: 2'],
      decision: ['kind: decision', `date: ${DAY}`, `task: ${T}`, 'batch: 3', 'criteria_unchecked: 1', 'adrs: [ADR-0083]'],
      'plan-change': ['kind: plan-change', `date: ${DAY}`, `tasks: [${T}]`],
      single: ['kind: single', `date: ${DAY}`, `task: ${T}`, 'baseline: [koine@abcdef12]'],
    };
    for (const kind of KINDS) expect(headOf(await tool(s, ['record', 'new', kind, ...SAMPLES[kind].argv, '--json'], { singleFrom: DAY })), kind).toBe(['---', ...want[kind], '---', ''].join('\n'));
    // A close and a plan change with every key they may have. SHA-256s and other strings YAML would read as numbers are quoted.
    const DATA = 'progress/data/koine-0.3/x.tsv';
    const close = headOf(await tool(none, ['record', 'new', 'close', T, '--commands', 'cmd-20261206T083012Z-1a2b3c4d,cmd-20261207T083012Z-5e6f7081', '--answers', 'koine-20261206T0830Z', '--answers', 'krepi-544', '--reviews', REVIEW, '--defers', 'DD-2', '--resolves', 'DD-01', '--findings', 'DD-05', '--adrs', 'ADR-0083',
      '--artifact-sha256', `${DATA}=1e${'0'.repeat(62)}`, '--artifact-rows', `${DATA}=4`, '--artifacts', DATA, '--gate-runs-used', '1', '--budget-prs', 'koine#12', '--budget-used', '3', '--merges', 'koine@1234abcd',
      '--prs', 'koine#11', '--baseline', 'koine@abcdef12', '--criteria-others', 'koine/0.3/A03/T00#D1', '--denominators', 'D3=10', '--criteria-progress', 'D3=10/10', '--criteria-checked', 'D4',
      '--result', 'PASS', '--batch', '3', '--tasks', 'koine/0.3/A03/T00', '--date-end', '2026-12-08', '--json']));
    expect(close).toBe(['---', 'kind: close', `date: ${DAY}`, 'date_end: 2026-12-08', `task: ${T}`, 'tasks: [koine/0.3/A03/T00]', 'batch: 3', 'closes: true', 'result: PASS',
      'criteria_checked: [D4]', 'criteria_progress: {D3: "10/10"}', 'denominators: {D3: 10}', 'criteria_others: [koine/0.3/A03/T00#D1]', 'baseline: [koine@abcdef12]', 'prs: [koine#11]',
      'merges: [koine@1234abcd]', 'budget_used: 3', 'budget_prs: [koine#12]', 'gate_runs_used: 1', `artifacts: [${DATA}]`, `artifact_rows: {${DATA}: 4}`, `artifact_sha256: {${DATA}: "1e${'0'.repeat(62)}"}`,
      'adrs: [ADR-0083]', 'findings: [DD-05]', 'resolves: [DD-01]', 'defers: [DD-2]', R, 'answers: [koine-20261206T0830Z, krepi-544]', 'commands: [cmd-20261206T083012Z-1a2b3c4d, cmd-20261207T083012Z-5e6f7081]', '---', ''].join('\n'));
    expect((readHead(close)!.artifact_sha256 as Record<string, unknown>)[DATA]).toBe(`1e${'0'.repeat(62)}`);
    const pc = headOf(await tool(none, ['record', 'new', 'plan-change', T, '--title', 'A03 拆分', '--slug', 'a03-split', '--merges', 'koine@1234abcd', '--prs', 'koine#11', '--resolves', 'DD-01', '--findings', 'DD-05',
      '--adrs', 'ADR-0083', '--artifact-sha256', `${DATA}=${'7'.repeat(64)}`, '--artifact-rows', `${DATA}=4`, '--artifacts', DATA, '--criteria-reopened', `${T}:1:D1`, '--reviews', REVIEW, '--answers', 'koine-20261206T083000Z', '--commands', 'cmd-20261206T083012Z-1a2b3c4d',
      '--defers', 'DD-2', '--absorbs', 'DD-3', '--criteria-others', 'koine/0.3/A03/T00#D2', '--review-limits', '3=3', '--review-limits', '4=2', '--batches', '3=D3', '--batches', '4=D4,D5', '--denominators', 'D3=11', '--baseline', 'koine@abcdef12',
      '--tasks', T, '--date-end', '2026-12-08', '--json']));
    expect(pc).toBe(['---', 'kind: plan-change', `date: ${DAY}`, 'date_end: 2026-12-08', `task: ${T}`, `tasks: [${T}]`, 'baseline: [koine@abcdef12]', 'denominators: {D3: 11}',
      'batches: {3: [D3], 4: [D4, D5]}', 'review_limits: {3: 3, 4: 2}', 'criteria_others: [koine/0.3/A03/T00#D2]', 'absorbs: [DD-3]', 'defers: [DD-2]', R, 'answers: [koine-20261206T083000Z]', 'commands: [cmd-20261206T083012Z-1a2b3c4d]', `criteria_reopened: [{task: ${T}, after_batch: 1, criteria: [D1]}]`,
      `artifacts: [${DATA}]`, `artifact_rows: {${DATA}: 4}`, `artifact_sha256: {${DATA}: "${'7'.repeat(64)}"}`, 'adrs: [ADR-0083]', 'findings: [DD-05]', 'resolves: [DD-01]', 'prs: [koine#11]',
      'merges: [koine@1234abcd]', '---', ''].join('\n'));
    expect(readHead(pc)).toMatchObject({ batches: { 3: ['D3'], 4: ['D4', 'D5'] }, review_limits: { 3: 3, 4: 2 }, artifact_sha256: { [DATA]: '7'.repeat(64) } });
    // Every key metadata.md lets a kind have and the command writes has its place.
    const schemas = parseMetadataRules(PAGES['docs/governance/metadata.md'], parseCtx('0'.repeat(40))).rules.recordSchemas!;
    for (const kind of KINDS) {
      const order = headOrder(Object.keys(splitFrontMatter(PAGES[RECORD_KINDS[kind].template]).data ?? {}));
      const keys = [...schemas.get(kind)!].filter(k => Object.hasOwn(KEY_FORMS, k) || ['kind', 'task', 'closes'].includes(k));
      expect(keys.filter(k => !order.includes(k)), kind).toEqual([]);
    }
  });

  it('the batch kinds\' criteria line follows the head (TS-09), runs of three as D1–D3', async () => {
    const s = setup();
    const batch = printed(await tool(s, ['record', 'new', 'batch', ...SAMPLES.batch.argv, '--json']));
    expect(batch.text).toContain('---\n\n本批勾选：D1–D3\n\n# 批次记录');
    const stop = printed(await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--json']));
    expect(stop.text).toContain('---\n\n本批未勾选（第 2 次）\n\n# 停止记录');
    expect(criteriaLine(['D1', 'D2', 'D4', 'D5', 'D6', 'D8'], undefined)).toBe('本批勾选：D1、D2、D4–D6、D8');
    expect((await tool(s, ['record', 'new', 'batch', T, '--batch', '2', '--budget-used', '2', '--reviews', REVIEW])).code).toBe(2);
    expect((await tool(s, ['record', 'new', 'batch', T, '--batch', '2', '--criteria-checked', 'D1', '--criteria-unchecked', '1', '--budget-used', '2', '--reviews', REVIEW])).code).toBe(2);
  });

  it('the file names and titles are the templates\' (templates/batch-record.md\'s table; the other three templates\' titles)', () => {
    const table = PAGES['templates/batch-record.md'].split('\n').filter(l => /^\| [^|]+ \| `[a-z]+` \| `-/.test(l));
    expect(table.length).toBe(4);
    for (const row of table) {
      const [, , kind, ending, title] = row.split('|').map(c => c.trim());
      const k = kind.replace(/`/g, '') as Kind;
      expect(`-${RECORD_KINDS[k].ending(7)}.md`).toBe(ending.replace(/`/g, '').replace('<n>', '7'));
      expect(RECORD_KINDS[k].title('Task ID', 7)).toBe(title.replace(/ n$/, ' 7'));
      expect(RECORD_KINDS[k].template).toBe('templates/batch-record.md');
    }
    for (const k of ['start', 'single'] as const) expect(PAGES[RECORD_KINDS[k].template]).toContain(`\n# ${RECORD_KINDS[k].title('待填写 Task ID')}\n`);
    expect(PAGES[RECORD_KINDS['plan-change'].template]).toContain(`\n# ${RECORD_KINDS['plan-change'].title('', undefined, '待填写')}\n`);
    expect(PAGES['docs/governance/metadata.md']).toContain('文件名 `<日期>-<任务短名>-single.md`');
    expect([...new Set(Object.values(RECORD_KINDS).map(k => k.template))].sort()).toEqual(Object.keys(PAGES).filter(p => p.startsWith('templates/')).sort());
  });

  it('--write writes the file (not committed) as previewed; --body gives the text after the title', async () => {
    const s = setup({ state: null });
    const body = path.join(s.root, 'body.md');
    writeFileSync(body, '- 日期：2026-12-07\n\n## 本批的改动\n\n做了。\n');
    const argv = ['record', 'new', 'batch', ...SAMPLES.batch.argv, '--body', body];
    const preview = printed(await tool(s, [...argv, '--json']));
    expect(preview.text).toMatch(/# 批次记录：koine\/0\.3\/A03\/T01 批 2\n\n- 日期：2026-12-07\n\n## 本批的改动\n\n做了。\n$/);
    const r = await tool(s, [...argv, '--write']);
    expect(r.code, r.text).toBe(0);
    expect(readFileSync(path.join(s.koine, preview.path), 'utf8')).toBe(preview.text);
    expect(r.text).toContain(`written: ${preview.path} (${Buffer.byteLength(preview.text)} bytes, SHA-256 ${preview.sha256}); not committed`);
    expect(status(s)).toBe(`?? ${preview.path}\n`);
    expect(git(s.koine, 'log', '--format=%s')).toBe('pages\n');
  });
});

describe('where it runs and what it refuses (inventory no 9, 10)', () => {
  it('refused from tools/skills/, from a worktree of another repository, for another project\'s task, for a merged record, and for a file there without --replace', async () => {
    const s = setup();
    mkdirSync(path.join(s.koine, 'tools/skills/koine-record'), { recursive: true });
    const skills = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv], { cwd: path.join(s.koine, 'tools/skills/koine-record') });
    expect(skills.code).toBe(1);
    expect(skills.text).toContain('the writer runs from tools/skills/ or skills-live');
    const kalyx = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv], { cwd: path.join(s.w, 'kalyx/f04-t00') });
    expect(kalyx.code).toBe(1);
    expect(kalyx.text).toContain('a record is written from a koine worktree of its project');
    // A koine worktree of the project, but not the one --koine names (main.ts: the record goes where the tool runs).
    const elsewhere = path.join(s.w, 'koine/0.3-other');
    mkdirSync(elsewhere, { recursive: true });
    const other0 = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv], { cwd: elsewhere });
    expect(other0.code).toBe(1);
    expect(other0.text).toContain(`${elsewhere} is not in ${s.koine}: the record is written in the worktree the tool runs in`);
    const other = await tool(s, ['record', 'new', 'stop', 'kalyx/0.2/F04/T00', '--batch', '1', '--criteria-unchecked', '1']);
    expect(other.code).toBe(1);
    expect(other.text).toContain('kalyx/0.2/F04/T00 is kalyx\'s; this is a worktree of koine');
    const merged = await tool(s, ['record', 'new', 'batch', T, '--batch', '1', '--criteria-checked', 'D1', '--budget-used', '1', '--reviews', REVIEW]);
    expect(merged.code).toBe(1);
    expect(merged.text).toMatch(/progress\/history\/koine\/2026-12-07-a03-t01-batch1\.md is merged \(origin\/main [0-9a-f]{8}\): a merged record is not rewritten/);
    expect((await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--write'])).code).toBe(0);
    const again = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv]);
    expect(again.code).toBe(1);
    expect(again.text).toContain('is in the worktree already: --replace to write it again');
    expect((await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--replace'])).code).toBe(0);
    expect(s.server.events.length).toBe(1);
  });

  it('usage: a key the kind does not have, the command\'s own keys, a missing key, a record switch on another command', async () => {
    const s = setup();
    const usage = async (argv: string[], text: string) => {
      const r = await tool(s, argv);
      expect(r.code, r.text).toBe(2);
      expect(r.text).toContain(text);
    };
    await usage(['record', 'new', 'stop', ...SAMPLES.stop.argv, '--result', 'PASS'], 'a stop record has no result');
    await usage(['record', 'new', 'stop', ...SAMPLES.stop.argv, '--closes', 'true'], 'closes is written by the command');
    await usage(['record', 'new', 'stop', ...SAMPLES.stop.argv, '--review-limits', 'D1=3'], '--review-limits batch D1 is not a whole number');
    await usage(['record', 'new', 'stop', ...SAMPLES.stop.argv, '--review-limits', '4=two'], '--review-limits 4= two is not a whole number');
    await usage(['record', 'new', 'close', ...SAMPLES.close.argv, '--review-limits', '4=2'], 'a close record has no review_limits');
    // The keys metadata.md's kind table requires; those required from an effective day on (result, budget_used, reviews) CI's gate judges.
    await usage(['record', 'new', 'start', T, '--context', 'docs/governance/metadata.md'], 'a start record needs --baseline');
    await usage(['record', 'new', 'nothing', T], 'the kind is one of start, batch, close, stop, decision, plan-change, single');
    await usage(['batch.open', T, '--batch', '1', '--criteria', 'D1', '--agents', '1+1+0', '--no-claims'], '--no-claims is an option of record new');
  });
});

describe('the modes and the claims (inventory no 11, 14–22, 26)', () => {
  it('no row: the record only; 影子: the claims as shadow; 台账: as ledger; record.merged is the reconciler\'s', async () => {
    const none = setup({ state: null });
    const r0 = await tool(none, ['record', 'new', 'batch', ...SAMPLES.batch.argv, '--write']);
    expect(r0.code, r0.text).toBe(0);
    expect(r0.text).toContain('koine: no row in the effectivity table: the record only, no claim');
    expect(r0.text).toContain('it carries checked koine/0.3/A03/T01');
    expect(r0.text).toContain('merged: the reconciler does not read koine\'s records (no row): no record.merged');
    expect(r0.text).toContain('台账：不交宣称（koine 不在台账生效表，只写记录）');
    expect(none.server.events).toEqual([]);

    for (const [state, mode, line] of [['影子', 'shadow', '台账（影子）：'], ['台账', 'ledger', '台账：']] as const) {
      const s = setup({ state });
      const p = await tool(s, ['record', 'new', 'close', ...SAMPLES.close.argv]);
      expect(p.code, p.text).toBe(0);
      expect(p.text).toContain(`claim: checked ${T} {"criteria_checked":["D4"]}`);
      expect(p.text).toContain(`claim: close ${T} {"result":"PASS"}`);
      expect(p.text).toContain(`the guards pass; mode ${mode}`);
      expect(p.text).toContain(`merged: at the merge the reconciler writes record.merged progress/history/koine/${SAMPLES.close.file} (commit: the merge commit), in koine's ${mode} group; the session does not propose it (OD-D602)`);
      expect(p.text).toContain(`${line}待证 2 条（预演；写入后给出 seq）`);
      expect(s.server.events).toEqual([]);
      const w = await tool(s, ['record', 'new', 'close', ...SAMPLES.close.argv, '--write']);
      expect(w.code, w.text).toBe(0);
      const rec = `progress/history/koine/${SAMPLES.close.file}`;
      expect(claimsOf(s)).toEqual([[1, mode, 'checked', rec, { criteria_checked: ['D4'] }], [2, mode, 'close', rec, { result: 'PASS' }]]);
      expect(s.server.events.some(e => e.type === 'record.merged')).toBe(false);
      expect(w.text).toContain(`${line}待证 seq 1–2；合并后由对账器写 \`record.merged\`（${rec}）`);
    }
  });

  it('the start record carries no claim of the command: `start --record` proposes it (no 14)', async () => {
    const s = setup();
    const r = await tool(s, ['record', 'new', 'start', ...SAMPLES.start.argv, '--write']);
    expect(r.code, r.text).toBe(0);
    expect(r.text).toContain(`\`start ${T} --record progress/history/koine/${SAMPLES.start.file}\` proposes it when the pull request opens`);
    expect(r.text).toContain('台账：本记录没有要交的宣称；合并后由对账器写');
    expect(s.server.events).toEqual([]);
  });

  it('the findings\' claims: resolves, defers, rejects with the task; one the ledger has not is refused by the guards (no 16, 18–21)', async () => {
    const s = setup();
    expect((await tool(s, ['id.lease', 'DD', '--from', '1', '--to', '10', '--write'])).code).toBe(0);
    for (const n of [1, 2]) {
      const f = await tool(s, ['finding.open', `DD-0${n}`, '--stage', 'koine/0.3', '--date', DAY, '--severity', '中', '--origin', `${T} 批 1`, '--text', '缺一例', '--suggestion', '补上', '--assignees', T, '--write']);
      expect(f.code, f.text).toBe(0);
    }
    const b = await tool(s, ['record', 'new', 'batch', ...SAMPLES.batch.argv, '--criteria-progress', 'D4=1/3', '--resolves', 'DD-01', '--defers', 'DD-02']);
    expect(b.code, b.text).toBe(0);
    expect(b.text).toContain(`claim: progress ${T} {"criteria_progress":{"D4":"1/3"}}`);
    expect(b.text).toContain('claim: finding DD-01 {"resolves":["DD-01"]}');
    expect(b.text).toContain('claim: finding DD-02 {"defers":["DD-02"]}');
    // Absorbed (no 18): a finding the ledger has passes the guards.
    const ab = await tool(s, ['record', 'new', 'start', ...SAMPLES.start.argv, '--absorbs', 'DD-01']);
    expect(ab.code, ab.text).toBe(0);
    expect(ab.text).toMatch(/claim: finding DD-01 \{"absorbs":\["DD-01"\][^}]*\}/);
    expect(ab.text).toContain('the guards pass');
    const st = await tool(s, ['record', 'new', 'start', ...SAMPLES.start.argv, '--rejects', 'DD-02', '--absorbs', 'DD-09', '--write']);
    expect(st.code).toBe(1);
    expect(st.text).toContain(`claim: finding DD-02 {"rejects":["DD-02"],"task":"${T}"}`);
    expect(st.text).toContain('no-such-finding');
    expect(st.text).toContain('a claim of the record is refused by the guards; nothing written');
    expect(status(s)).toBe('');
  });

  it('a preview of the claims that fails says the code and the reason on the standard error, with --json too: a request the agent did not take is not "refused by the guards" (DD-535)', async () => {
    const s = setup();
    const preview: Answer = { ok: false, code: 'peer-cwd', reason: 'the working-directory helper on /x does not answer: ENOENT', rejected: [] };
    const start = ['record', 'new', 'start', ...SAMPLES.start.argv, '--absorbs', 'DD-09'];
    for (const json of [[], ['--json']]) {
      // not taken: no outcome of any claim
      const whole = await tool(s, [...start, ...json], { preview });
      expect(whole.code, whole.text).toBe(1);
      expect(whole.err.at(-1)).toMatch(/did not take the preview.*nothing written: peer-cwd: the working-directory helper on \/x does not answer: ENOENT$/);
      expect(whole.text).not.toContain('refused by the guards');
      if (json.length) expect(JSON.parse(whole.out.join('\n'))).toEqual({ ...preview, record: expect.objectContaining({ path: `progress/history/koine/${SAMPLES.start.file}` }) });
      // a claim refused by the guards: DD-09 is not registered
      const one = await tool(s, [...start, ...json]);
      expect(one.code, one.text).toBe(1);
      expect(one.err.at(-1)).toMatch(/a claim of the record is refused by the guards; nothing written: finding DD-09: no-such-finding: ./);
      if (json.length) expect(JSON.parse(one.out.join('\n'))).toMatchObject({ ok: false, outcomes: [{ status: 'refused', code: 'no-such-finding' }] });
    }
    expect(status(s)).toBe('');
  });

  it('--no-claims writes the file only; the agent unreachable: a preview is local, a write with claims writes nothing (exit 3)', async () => {
    const s = setup();
    const off = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv], { unreachable: true });
    expect(off.code, off.text).toBe(0);
    expect(off.text).toContain('the claims are previewed locally');
    const w = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--write'], { unreachable: true });
    expect(w.code).toBe(3);
    expect(status(s)).toBe('');
    const nc = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--write', '--no-claims'], { unreachable: true });
    expect(nc.code, nc.text).toBe(0);
    expect(nc.text).toContain('台账：未交宣称（--no-claims，只写文件；本记录载有 1 条）');
    expect(s.server.events).toEqual([]);
  });

  it('the agent answering the preview and not the write: the record is written, its claims not (exit 1; 3 is for nothing written); handed again with --replace --write, the latest proposal is the one waited on (R1-4)', async () => {
    const s = setup();
    const rec = `progress/history/koine/${SAMPLES.stop.file}`;
    const w = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--write'], { submit: 'unreachable' });
    expect(w.code, w.text).toBe(1);
    expect(w.text).not.toContain('nothing was written');
    expect(w.text).toContain(`written: ${rec} (`);
    expect(w.err).toContain(`ledger:write: record new: ${rec} is written; its claims are not handed, or not all: the ledger agent does not answer (connect ECONNRESET (test)). When the agent answers, hand them with the same \`record new … --replace --write\` (a claim proposed again for the same record is the one the ledger waits on, the latest), or write the drafts a \`--json\` preview prints with \`submit --draft <file> --write\`.`);
    expect(w.out.at(-1)).toBe(`台账：宣称未交或未交全（记录已写，台账代理不可达；补交见上）；合并后由对账器写 \`record.merged\`（${rec}）`);
    expect(status(s)).toBe(`?? ${rec}\n`);
    expect(s.server.events).toEqual([]);
    // Handed again, twice: the ledger waits on the latest proposal of each claim of the record.
    for (const seq of [1, 2]) {
      const again = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--replace', '--write']);
      expect(again.code, again.text).toBe(0);
      expect(again.text).toContain(`台账：待证 seq ${seq}；合并后由对账器写`);
    }
    expect([...pendingClaims(s.server.events).values()].map(p => [p.seq, p.claim, p.subject, p.record])).toEqual([[2, 'unchecked', T, rec]]);
  });

  it.each(['taken', 'dropped'] as const)('the claims sent and not answered (%s by the agent): the record is written, its claims may be stored; sent again as the message says, with their ids, each is in the ledger once (DD-427; koine/0.3/A05/T08 D3)', async how => {
    const s = setup();
    const rec = `progress/history/koine/${SAMPLES.close.file}`;
    const w = await tool(s, ['record', 'new', 'close', ...SAMPLES.close.argv, '--write'], { submit: how });
    expect(w.code, w.text).toBe(5);
    expect(w.text).not.toContain('nothing was written');
    expect(status(s)).toBe(`?? ${rec}\n`);
    const said = w.err.join('\n');
    expect(said).toContain(`ledger:write: record new: ${rec} is written; its claims were handed with no answer: the ledger agent did not answer within 60 s (test). The request was sent, and the agent may have taken it: these may be stored, or wait in its queue:\n  claim.propose ${T}, id record-test-`);
    expect(said).toContain('(not `record new … --replace`, which gives new ids)');
    expect(w.out.at(-1)).toBe(`台账：宣称已发出、没有得到答复，可能已存入（记录已写；怎样查证与补交见上）；合并后由对账器写 \`record.merged\`（${rec}）`);
    // the JSON it prints is a draft file, the claims under the ids they were sent with
    const json = w.out.at(-2)!;
    const ids = (JSON.parse(json) as { outcomes: { event: { id: string } }[] }).outcomes.map(o => o.event.id);
    expect(ids.length).toBeGreaterThan(1);
    for (const id of ids) expect(said).toContain(`, id ${id}`);
    expect(s.server.events.map(e => e.id)).toEqual(how === 'taken' ? ids : []);
    writeFileSync(path.join(s.root, 'draft.json'), json);
    const again = await tool(s, ['submit', '--draft', path.join(s.root, 'draft.json'), '--write']);
    expect(again.code, again.text).toBe(how === 'taken' ? 1 : 0);
    if (how === 'taken') expect(again.err).toContain(`the ledger holds the id ${ids[0]} already, seq 1, and it is this event: sent before, it is written, nothing to do; the drafts after it were not sent: send the file again without it and those before it`);
    expect(s.server.events.map(e => e.id)).toEqual(ids);
  });

  it('the claims\' submit answered internal: the record is written, its claims may be stored, exit 5; sent again with their ids, each is in the ledger once (DD-460; koine/0.3/A05/T10 D2)', async () => {
    const s = setup();
    const rec = `progress/history/koine/${SAMPLES.close.file}`;
    const w = await tool(s, ['record', 'new', 'close', ...SAMPLES.close.argv, '--write'], { submit: () => ({ ok: false, code: 'internal', reason: 'internal error', rejected: [] }) });
    expect(w.code, w.text).toBe(5);
    expect(w.text).not.toMatch(/refused:|nothing was written|were not stored/);
    expect(status(s)).toBe(`?? ${rec}\n`);
    const said = w.err.join('\n');
    expect(said).toContain(`ledger:write: record new: ${rec} is written; its claims were handed, and the ledger agent answered internal (internal error): it failed on the request and does not say how far it went. These may be stored, or wait in its queue:\n  claim.propose ${T}, id record-test-`);
    expect(said).toContain('without the drafts found, and `submit --draft <file> --write` (not `record new … --replace`, which gives new ids)');
    expect(w.out.at(-1)).toBe(`台账：宣称已发出、代理答 \`internal\`，可能已存入（记录已写；怎样查证与补交见上）；合并后由对账器写 \`record.merged\`（${rec}）`);
    const outcomes = (JSON.parse(w.out.at(-2)!) as { outcomes: { event: { id: string } }[] }).outcomes;
    const ids = outcomes.map(o => o.event.id);
    expect(ids.length).toBeGreaterThan(1);
    // the stub stored them before it answered: all are found, none is left to send
    expect(s.server.events.map(e => e.id)).toEqual(ids);
    for (const id of ids) expect(said).toContain(`, id ${id}`);
  });

  it('a claim the write does not store: the record is written, the claim handed again as the message says (R1-4)', async () => {
    const s = setup();
    const refuse = (a: Answer): Answer => ({ ...a, ok: false, outcomes: (a.outcomes ?? []).map((o, i) => (i === 1 ? { index: 1, status: 'refused', code: 'server-500', reason: 'refused (test)' } : o)) });
    const r = await tool(s, ['record', 'new', 'close', ...SAMPLES.close.argv, '--write'], { submit: refuse });
    expect(r.code, r.text).toBe(1);
    expect(r.text).toContain(`台账：待证 seq 1，1 条未存入（见上）；合并后由对账器写`);
    expect(r.text).toContain('the record is written; 1 claim(s) were not stored: correct what the reason says, then hand them with the same `record new … --replace --write`');
    expect(status(s)).toBe(`?? progress/history/koine/${SAMPLES.close.file}\n`);
  });

  it('--json --write: the preview with the record on the standard output, then the write\'s answer', async () => {
    const s = setup();
    const r = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--json', '--write']);
    expect(r.code, r.text).toBe(0);
    const docs = r.out.join('\n').split(/\n(?=\{)/).map(d => JSON.parse(d) as { record?: { path: string }; outcomes: { status: string }[] });
    expect(docs.map(d => [d.record?.path, d.outcomes.map(o => o.status)])).toEqual([[`progress/history/koine/${SAMPLES.stop.file}`, ['preview']], [undefined, ['stored']]]);
    expect(r.err.join('\n')).toContain('台账：待证 seq 1；合并后由对账器写');
  });

  it('the line of the pull request\'s body', () => {
    const p = { project: 'koine', hasRow: true, mode: 'ledger', claims: 3, noClaims: false, written: true, file: 'f.md' };
    expect(prLine({ ...p, stored: [9, 7, 8] })).toBe('台账：待证 seq 7–9；合并后由对账器写 `record.merged`（f.md）');
    expect(prLine({ ...p, stored: [7], queued: 2 })).toBe('台账：待证 seq 7，另 2 条在台账代理的待发队列中（补交后以 `pending --pr <编号>` 读 seq）；合并后由对账器写 `record.merged`（f.md）');
    expect(prLine({ ...p, queued: 3 })).toBe('台账：待证 3 条在台账代理的待发队列中（补交后以 `pending --pr <编号>` 读 seq）；合并后由对账器写 `record.merged`（f.md）');
    expect(prLine({ ...p, stored: [7, 8], refused: 1 })).toBe('台账：待证 seq 7–8，1 条未存入（见上）；合并后由对账器写 `record.merged`（f.md）');
    expect(prLine({ ...p, unanswered: true })).toBe('台账：宣称已发出、没有得到答复，可能已存入（记录已写；怎样查证与补交见上）；合并后由对账器写 `record.merged`（f.md）');
    expect(prLine({ ...p, unreachable: true })).toBe('台账：宣称未交或未交全（记录已写，台账代理不可达；补交见上）；合并后由对账器写 `record.merged`（f.md）');
    expect(seqRange([3, 5, 4, 9])).toBe('3、4、5、9');
  });

  it('a record changed after its claims were proposed: record new and pending say where they differ (no 27)', async () => {
    const s = setup();
    expect((await tool(s, ['record', 'new', 'batch', ...SAMPLES.batch.argv, '--write'])).code).toBe(0);
    const argv = ['record', 'new', 'batch', T, '--batch', '2', '--criteria-checked', 'D1,D2', '--budget-used', '2', '--reviews', REVIEW, '--replace'];
    const r = await tool(s, argv);
    expect(r.text).toContain('warning: checked koine/0.3/A03/T01 is proposed (seq 1) as {"criteria_checked":["D1","D2","D3"]}, the record carries {"criteria_checked":["D1","D2"]}');
    expect((await tool(s, [...argv, '--write', '--no-claims'])).code).toBe(0);
    git(s.koine, 'checkout', '-q', '-b', 'topic');
    git(s.koine, 'add', '-A');
    git(s.koine, 'commit', '-q', '--no-verify', '-m', 'record');
    // The pull request's number found from the branch (OD-D603): origin is the repository itself here.
    git(s.koine, 'remote', 'set-url', 'origin', s.koine);
    git(s.koine, 'update-ref', 'refs/pull/77/head', 'topic');
    for (const argv of [['pending', '--rev', 'topic'], ['pending', '--pr', '77']]) {
      const p = await tool(s, [...argv, '--base', 'origin/main']);
      expect(p.code, p.text).toBe(0);
      expect(p.text).toContain(`progress/history/koine/${SAMPLES.batch.file}`);
      expect(p.text).toContain(`claims checked ${T} {"criteria_checked":["D1","D2"]}`);
      expect(p.text).toContain(`proposed in the ledger, not yet confirmed: checked ${T} (seq 1)`);
      expect(p.text).toContain('differs: checked koine/0.3/A03/T01 is proposed (seq 1) as');
    }
  });
});

describe('numbers (inventory no 13, 24, 25)', () => {
  it('a placeholder is told; in 台账 a new number outside the lease and a reference above the floor are refused, as CI\'s step 台账引用', async () => {
    const s = setup();
    const body = (text: string) => {
      writeFileSync(path.join(s.root, 'body.md'), `${text}\n`);
      return ['--body', path.join(s.root, 'body.md')];
    };
    const ph = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, ...body('问了 {{OD-D:slots}}。')]);
    expect(ph.code, ph.text).toBe(0);
    expect(ph.text).toContain(`{{OD-D:slots}}: a number to take, filled by the project session with \`fill progress/history/koine/${SAMPLES.stop.file} --write\``);
    // What is written like one and is none is refused with its line, as `fill` refuses it (DD-481).
    for (const more of [[], ['--write']]) {
      const like = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, ...body('问了 {{OD-D:slots}}。\n\n登了 {{DD:标签}}。'), ...more]);
      expect(like.code, like.text).toBe(1);
      const at = `refused: progress/history/koine/${SAMPLES.stop.file}:`;
      expect(like.err.filter(l => l.startsWith(at)).map(l => l.slice(at.length).replace(/^[0-9]+/, 'line'))).toEqual(['line: {{DD:标签}}']);
      expect(like.text).toContain('are written like a placeholder and are none; nothing written');
    }
    // Without the export's branch or a key at main: information only, as the CI step.
    const info = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, ...body('见 OD-D11。')]);
    expect(info.code, info.text).toBe(0);
    expect(info.text).toContain('numbers: origin/ledger is not in the checkout: judged as information only');
    // The lease written by the agent (signed with its key), the key at main, the branch there.
    expect((await tool(s, ['id.lease', 'OD-D', '--from', '1', '--to', '10', '--write'])).code).toBe(0);
    s.local = { ...s.local, ledger: { tip: 'b'.repeat(40), at: NOW }, pages: { ...s.local.pages, keys: new KeyDirectory([{ key: 'test', first: 1, last: null, public: createPublicKey(s.deps.key) }]) } };
    const fresh = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, ...body('登了 OD-D11。')]);
    expect(fresh.code).toBe(1);
    expect(fresh.text).toContain('refused: ledger-ref-unleased: OD-D11 is new');
    expect(fresh.text).toContain('a number of the record is not this project\'s to write');
    expect((await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, ...body('登了 OD-D3。')])).code).toBe(0);
    // A number taken, given as the key's argument.
    expect((await tool(s, ['id.lease', 'DD', '--from', '1', '--to', '10', '--write'])).code).toBe(0);
    expect((await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--findings', 'DD-03'])).code).toBe(0);
    const arg = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--findings', 'DD-12']);
    expect(arg.code).toBe(1);
    expect(arg.text).toContain('refused: ledger-ref-unleased: DD-12 is new');
    // A number main holds: a reference, refused above the floor (no import gave one).
    commitFiles(s.koine, { 'progress/projects/koine-0.3.md': '# koine 0.3\n\nOD-D20 问过。\n' }, 'page');
    git(s.koine, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
    const ref = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, ...body('照 OD-D20。')]);
    expect(ref.code).toBe(1);
    expect(ref.text).toContain('refused: ledger-ref-unknown: OD-D20 is neither in the ledger nor at most the floor of OD-D');
    expect(status(s)).toBe('');
  });
  it('an ADR number is judged while the five read 台账, whatever krino\'s row reads, and not once one of the five is rolled back (koine/0.3/A05/T11 D2; OD-D331, OD-D661)', async () => {
    const five: Record<string, LedgerState> = { koine: '台账', kalyx: '台账', kosmo: '台账', kyto: '台账', krepi: '台账' };
    const write = async (rows: Record<string, LedgerState>) => {
      const s = setup();
      s.local = { ...s.local, ledger: { tip: 'b'.repeat(40), at: NOW }, pages: { ...s.local.pages, effectivity: new Map(Object.entries(rows)), keys: new KeyDirectory([{ key: 'test', first: 1, last: null, public: createPublicKey(s.deps.key) }]) } };
      writeFileSync(path.join(s.root, 'body.md'), '照 ADR-0098。\n');
      const r = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--body', path.join(s.root, 'body.md')]);
      return [r.code, /refused: (ledger-ref-[a-z]+: ADR-\d{4})/.exec(r.text)?.[1] ?? 'none refused'];
    };
    const judged = [1, 'ledger-ref-unleased: ADR-0098'];
    expect({ 'no row': await write(five), 影子: await write({ ...five, krino: '影子' }), 台账: await write({ ...five, krino: '台账' }), 已回退: await write({ ...five, krino: '已回退' }) })
      .toEqual({ 'no row': judged, 影子: judged, 台账: judged, 已回退: judged });
    expect(await write({ ...five, kosmo: '已回退', krino: '台账' })).toEqual([0, 'none refused']);
  });
  it('a number of a project without a row in the effectivity table is not judged, as CI does not; from its row on it is (koine/0.4/A05/T02 D3)', async () => {
    const write = async (rows: Record<string, LedgerState>) => {
      const s = setup();
      s.local = { ...s.local, ledger: { tip: 'b'.repeat(40), at: NOW }, pages: { ...s.local.pages, effectivity: new Map(Object.entries(rows)), keys: new KeyDirectory([{ key: 'test', first: 1, last: null, public: createPublicKey(s.deps.key) }]) } };
      writeFileSync(path.join(s.root, 'body.md'), '见 FD-09 与 OD-F09。\n');
      const r = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--body', path.join(s.root, 'body.md')]);
      return [r.code, ...[...r.text.matchAll(/refused: ledger-ref-[a-z]+: ([A-Z-]+\d+)/g)].map(m => m[1]).sort()];
    };
    expect({ 'no row': await write({ koine: '台账' }), 影子: await write({ koine: '台账', krino: '影子' }) }).toEqual({ 'no row': [0], 影子: [1, 'FD-09', 'OD-F09'] });
  });
});

describe('only the record written is checked before it is written (DD-479)', () => {
  it('`--write --no-readback` writes the file: the switch is taken and does nothing (DD-479)', async () => {
    const s = setup();
    const r = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--write', '--no-readback']);
    expect(r.code, r.text).toBe(0);
    expect(r.text).toContain('--no-readback does nothing');
    expect(status(s)).toBe(`?? progress/history/koine/${SAMPLES.stop.file}\n`);
  });

  it('errors of other files on the branch, and one the record brings to another record, do not refuse the write: CI judges them (DD-479)', async () => {
    const s = setup();
    const head = (kind: string, ...keys: string[]) => ['---', `kind: ${kind}`, `date: ${DAY}`, `task: ${T}`, ...keys, '---', ''].join('\n');
    const pc = `progress/history/koine/${DAY}-a03-t01-reopen-plan-change.md`;
    commitFiles(s.koine, {
      [MERGED]: `${head('batch', 'batch: 1', 'criteria_checked: [D1]', 'budget_used: 1')}\n本批勾选：D1\n\n# 批次记录：${T} 批 1\n\n- 日期：${DAY}\n`,
      [pc]: `${head('plan-change', `tasks: [${T}]`, `criteria_reopened: [{task: ${T}, after_batch: 1, criteria: [D1]}]`)}\n# 计划变更记录：重开 D1\n\n- 日期/时区：${DAY}\n`,
      'docs/broken.md': '# 断链\n\n见 [x](nowhere.md)。\n',
    }, 'a batch, a plan change reopening D1, a broken link');
    git(s.koine, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
    // The close leaves D1 unchecked: the extractor reports record-criteria-reopened at the plan change.
    const close = ['record', 'new', 'close', T, '--batch', '2', '--criteria-checked', 'D2,D3,D4', '--result', 'PASS', '--budget-used', '2', '--reviews', REVIEW, '--write'];
    const r = await tool(s, close);
    expect(r.code, r.text).toBe(0);
    expect(r.text).toContain(`check: progress/history/koine/${SAMPLES.close.file} by itself: 0 error(s), 0 warning(s); its links and quotations, the checks across records and the join are judged by CI's job \`extractor\` on the pull request (OD-D648)`);
    expect(status(s)).toBe(`?? progress/history/koine/${SAMPLES.close.file}\n`);
    expect(claimsOf(s).map(c => c[2])).toEqual(['checked', 'close']);
  });

  it('a value of the record that is wrong refuses it: the preview exits 1 as the write does, and nothing is written (koine/0.4/A05/T03 D1)', async () => {
    // Without a row no claim is handed: the guards would refuse some of these first.
    const s = setup({ state: null });
    writeFileSync(path.join(s.root, 'long.md'), `- 日期：${DAY}\n\n${'x'.repeat(16 * 1024)}\n`);
    const stop = ['stop', ...SAMPLES.stop.argv];
    const batch = (checked: string) => ['batch', T, '--batch', '2', '--criteria-checked', checked, '--budget-used', '2', '--reviews', REVIEW];
    // [the flags, the file's day, the code and the text of an error]
    const cases: [string[], string, string][] = [
      [[...stop, '--date', '2026-02-30'], '2026-02-30', 'front-matter-value: .*:1: date must be an unquoted date YYYY-MM-DD'],
      [[...stop, '--date-end', '2026-12-01'], DAY, 'front-matter-value: .*:1: date_end is later than date'],
      [batch('D1,D02'), DAY, 'record-criteria-line: .*: the criteria line ticks D1, D2 but criteria_checked is'],
      [['stop', 'koine/0.3/A03/T09', '--batch', '1', '--criteria-unchecked', '1'], DAY, 'front-matter-value: .*: task: undefined koine stage ID koine/0.3/A03/T09'],
      [['start', T, '--baseline', 'koine@abcdef12', '--context', 'docs/nowhere.md'], DAY, 'record-context: .*docs/nowhere\\.md\' is not an existing file of this repository'],
      [[...stop, '--findings', 'DD-3'], DAY, 'front-matter-value: .*: findings: \'DD-3\' is not a finding ID'],
      [[...stop, '--body', path.join(s.root, 'long.md')], DAY, 'record-size: .*: the record has 16[0-9]{3} bytes, more than 16384 \\(16 KiB\\)'],
    ];
    for (const [argv, day, error] of cases) {
      for (const more of [[], ['--write'], ['--write', '--no-readback']]) {
        const r = await tool(s, ['record', 'new', ...argv, ...more]);
        expect(r.code, r.text).toBe(1);
        expect(r.err.join('\n')).toMatch(new RegExp(`^  error: ${error}.* \\(progress/history/koine/${day}-[a-z0-9-]+\\.md:[0-9]+\\)$`, 'm'));
        expect(r.err.at(-1)).toMatch(/^ledger:write: record new: the record has [0-9]+ error\(s\) of its own; nothing written$/);
      }
    }
    expect([status(s), s.server.events]).toEqual(['', []]);
    // With --json the record and what the check found are printed first, as a preview's are.
    const json = await tool(s, ['record', 'new', ...stop, '--findings', 'DD-3', '--json']);
    expect(json.code).toBe(1);
    expect((JSON.parse(json.out.join('\n')) as { record: { check: { errors: { code: string }[]; warnings: unknown[] } } }).record.check).toMatchObject({ errors: [{ code: 'front-matter-value' }], warnings: [] });
  });

  it('more than 8 KiB is said and does not refuse; a data file not added to git yet is there, an ignored one is not (koine/0.4/A05/T03 D1)', async () => {
    const s = setup();
    writeFileSync(path.join(s.root, 'body.md'), `- 日期：${DAY}\n\n${'x'.repeat(8 * 1024)}\n`);
    const NEW = 'progress/data/koine-0.3/new.tsv';
    writeFileSync(path.join(s.koine, NEW), 'a\n1\n');
    const argv = ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--body', path.join(s.root, 'body.md'), '--artifacts', NEW];
    const r = await tool(s, [...argv, '--write']);
    expect(r.code, r.text).toBe(0);
    expect(r.text).toMatch(/^ {2}warning: record-size: .* bytes, more than 8192 \(8 KiB\)/m);
    writeFileSync(path.join(s.koine, '.gitignore'), '*.tsv\n');
    const ignored = await tool(s, [...argv, '--replace']);
    expect(ignored.code, ignored.text).toBe(1);
    expect(ignored.text).toContain('error: front-matter-path: ');
  });

  it('what only others tell is taken as given: a number still to be filled in the head, the batch whose criteria a plan change reopens (koine/0.4/A05/T03 D1)', async () => {
    const s = setup();
    // A prefix reaches DD-999 and the ones before it: what stands in for the others is none of them (koine/0.4/A00/T00 D5).
    const p = await tool(s, ['record', 'new', 'stop', ...SAMPLES.stop.argv, '--findings', '{{DD:a}},{{DD:b}},DD-996,DD-997,DD-998,DD-999', '--resolves', '{{OD-D:q}}', '--adrs', '{{ADR:x}}', '--write']);
    expect(p.code, p.text).toBe(0);
    expect(readHead(readFileSync(path.join(s.koine, `progress/history/koine/${SAMPLES.stop.file}`), 'utf8'))).toMatchObject({ findings: ['{{DD:a}}', '{{DD:b}}', 'DD-996', 'DD-997', 'DD-998', 'DD-999'], resolves: ['{{OD-D:q}}'], adrs: ['{{ADR:x}}'] });
    const reopen = ['record', 'new', 'plan-change', '--title', '重开 D1', '--slug', 'reopen', '--criteria-reopened', `${T}:7:D1`];
    const pc = await tool(s, [...reopen, '--tasks', T]);
    expect(pc.code, pc.text).toBe(0);
    // Its own form is judged: the task is one of `tasks`.
    const other = await tool(s, [...reopen, '--tasks', 'koine/0.3/A03/T00']);
    expect(other.code, other.text).toBe(1);
    expect(other.text).toContain('error: record-criteria-reopened: ');
  });
});

describe('a working tree read with files from memory (extractor/lib/git.ts)', () => {
  it('GitRepo.useOverlay: the working tree read with files from memory, the disk and the index untouched', async () => {
    const s = setup();
    writeFileSync(path.join(s.koine, 'templates/batch-record.md'), 'changed on disk\n');
    const repo = new GitRepo(s.koine, 'casxi-build');
    try {
      repo.useOverlay(new Map([['templates/task-start.md', 'one\ntwo\n'], ['progress/new.md', 'new\n']]));
      const entries = await repo.worktreeEntries();
      expect(entries.filter(e => e.path === 'progress/new.md' || e.path === 'templates/task-start.md').map(e => e.mode)).toEqual(['100644', '100644']);
      expect(entries.at(-1)!.path).toBe('progress/new.md');
      expect(await repo.readWorktreeText('templates/task-start.md')).toBe('one\ntwo\n');
      expect(await repo.readWorktreeText('templates/batch-record.md')).toBe('changed on disk\n');
      const diff = await repo.lineDiff('HEAD');
      expect(diff.files.map(f => f.path).sort()).toEqual(['progress/new.md', 'templates/batch-record.md', 'templates/task-start.md']);
      expect(diff.files.find(f => f.path === 'templates/task-start.md')!.added.map(a => a.text)).toEqual(['one', 'two']);
    } finally {
      repo.close();
    }
    expect(existsSync(path.join(s.koine, 'progress/new.md'))).toBe(false);
    expect(readFileSync(path.join(s.koine, 'templates/task-start.md'), 'utf8')).toBe(PAGES['templates/task-start.md']);
    expect(status(s)).toBe(' M templates/batch-record.md\n');
  });
});

describe('the single record (inventory no 12, 32)', () => {
  it('refused outside 台账 and before the effective day, saying to write two records', async () => {
    const shadow = setup({ state: '影子' });
    const r1 = await tool(shadow, ['record', 'new', 'single', ...SAMPLES.single.argv], { singleFrom: DAY });
    expect(r1.code).toBe(1);
    expect(r1.text).toContain('a single record is written only for a project in 台账 (ADR-0083 decision 13); koine reads 影子');
    expect(r1.text).toContain(`write two records instead: record new start ${T}`);
    const s = setup();
    // SINGLE_FROM, written by batch 3 (inventory no 37), after the fixture's day.
    const r2 = await tool(s, ['record', 'new', 'single', ...SAMPLES.single.argv]);
    expect(r2.code).toBe(1);
    expect(r2.text).toContain(`from the effective day of S05 on (ADR-0083 decision 20), ${SINGLE_FROM}, and this one starts ${DAY}`);
    const r3 = await tool(s, ['record', 'new', 'single', ...SAMPLES.single.argv], { singleFrom: '2026-12-08' });
    expect(r3.text).toContain('from the effective day of S05 on (ADR-0083 decision 20), 2026-12-08');
  });

  it('the day judged is the earlier of the record\'s and today: a --date later than today is today (koine#1394 verification 1 V1-1)', async () => {
    expect([startDay('2026-12-09', DAY), startDay('2026-12-06', DAY), startDay(undefined, DAY)]).toEqual([DAY, '2026-12-06', DAY]);
    const s = setup();
    // Today (DAY) is before the injected effective day, the --date not: refused with --write as start refuses the same file
    // name, nothing written and no claim proposed.
    const later = await tool(s, ['record', 'new', 'single', ...SAMPLES.single.argv, '--date', '2026-12-09', '--write'], { singleFrom: '2026-12-08' });
    expect(later.code, later.text).toBe(1);
    expect(later.text).toContain(`from the effective day of S05 on (ADR-0083 decision 20), 2026-12-08, and this one starts ${DAY}`);
    const start = await tool(s, ['start', T, '--record', `progress/history/koine/2026-12-09-a03-t01-single.md`, '--write'], { singleFrom: '2026-12-08' });
    expect(start.code, start.text).toBe(1);
    expect(start.text).toContain(`2026-12-08, and this one starts ${DAY}`);
    expect([status(s), s.server.events]).toEqual(['', []]);
    // An earlier --date, from the effective day on, is that day.
    expect((await tool(s, ['record', 'new', 'single', ...SAMPLES.single.argv, '--date', '2026-12-06'], { singleFrom: '2026-12-06' })).code).toBe(0);
  });

  it('--freeze writes the start side and 冻结; --complete --frozen compares 冻结 byte for byte and adds the close side', async () => {
    const s = setup();
    const rec = `progress/history/koine/${SAMPLES.single.file}`;
    const file = path.join(s.koine, rec);
    // The draft stage is the check's own reading (shared/single.ts): the close side's keys are not missed at --freeze, a wrong value is refused.
    const blocked = await tool(s, ['record', 'new', 'single', ...SAMPLES.single.argv, '--denominators', 'D2=0', '--write'], { singleFrom: DAY });
    expect(blocked.code, blocked.text).toBe(1);
    expect(blocked.text).toContain('denominators: D2 must map to a positive integer');
    const f = await tool(s, ['record', 'new', 'single', ...SAMPLES.single.argv, '--denominators', 'D2=4', '--write'], { singleFrom: DAY });
    expect(f.code, f.text).toBe(0);
    expect(f.text).toContain(`\`start ${T} --record ${rec}\` proposes it`);
    expect((await tool(s, ['record', 'new', 'single', T, '--freeze', '--batch', '1'], { singleFrom: DAY })).text).toContain('at --freeze a single record holds the head\'s start side only');
    const frozen = readFileSync(file, 'utf8').replace('### 冻结判据\n\n待填写', '### 冻结判据\n\nD1：写七种记录。');
    writeFileSync(file, frozen);
    git(s.koine, 'checkout', '-q', '-b', 'draft');
    const at = commitFiles(s.koine, {}, 'single: frozen');
    const complete = ['record', 'new', 'single', T, '--complete', '--frozen', `koine@${at.slice(0, 12)}`, '--criteria-checked', 'D1,D2', '--criteria-progress', 'D2=4/4', '--result', 'PASS', '--budget-used', '1', '--reviews', REVIEW];
    const c = await tool(s, [...complete, '--json'], { singleFrom: DAY });
    expect(c.code, c.text).toBe(0);
    const text = printed(c).text;
    const head = readHead(text)!;
    expect(head).toMatchObject({ kind: 'single', date: DAY, baseline: ['koine@abcdef12'], denominators: { D2: 4 }, frozen: `koine@${at.slice(0, 12)}`, batch: 1, closes: true, result: 'PASS' });
    expect(sectionOf(text, '## 冻结')).toBe(sectionOf(frozen, '## 冻结'));
    expect(text).toContain('本批勾选：D1、D2\n\n# 单份记录');
    expect(text).toContain('\n## 本批的改动\n');
    // The reconciler reads a completed single record's checks, count and close (inventory no 30): the command hands
    // what it reads, the start's claim aside (`start` proposed it at the freeze).
    const read = readRecord(spec, rec, head).claims.filter(x => x.claim !== 'start');
    expect(read.map(x => `claim: ${x.claim} ${x.subject} ${JSON.stringify(x.values)}`)).toEqual([
      `claim: checked ${T} {"criteria_checked":["D1","D2"]}`, `claim: progress ${T} {"criteria_progress":{"D2":"4/4"}}`, `claim: close ${T} {"result":"PASS"}`,
    ]);
    // Equal, both ways (review 1 R1-4): the preview's claim lines and the drafts it handed the agent, nothing more.
    expect(c.text.split('\n').filter(l => l.startsWith('claim: '))).toEqual(read.map(x => `claim: ${x.claim} ${x.subject} ${JSON.stringify(x.values)}`));
    const handed = (JSON.parse(c.out.join('\n')) as Answer).outcomes!.map(o => o.event as { type: string; subject: string; payload: Record<string, unknown> });
    expect(handed.map(e => [e.type, e.subject, e.payload])).toEqual(read.map(x => ['claim.propose', x.subject, { claim: x.claim, record: rec, values: x.values }]));
    expect(c.text).not.toContain('claims: the record carries none');
    // A frozen key is not given again; 冻结 changed after `frozen` is refused.
    expect((await tool(s, [...complete, '--baseline', 'koine@123456789'], { singleFrom: DAY })).code).toBe(2);
    writeFileSync(file, frozen.replace('D1：写七种记录。', 'D1：写八种记录。'));
    const changed = await tool(s, complete, { singleFrom: DAY });
    expect(changed.code).toBe(1);
    expect(changed.text).toContain(`the section 冻结 of ${rec} differs from koine@${at.slice(0, 12)}'s`);
  });

  /** A single record frozen with a data file, committed on a draft branch: its path, file, `frozen` and --complete's argv. */
  async function frozenSingle(s: Setup) {
    const rec = `progress/history/koine/${SAMPLES.single.file}`;
    const f = await tool(s, ['record', 'new', 'single', ...SAMPLES.single.argv, '--artifacts', DATA, '--artifact-rows', `${DATA}=73`, '--artifact-sha256', `${DATA}=${'b'.repeat(64)}`, '--write'], { singleFrom: DAY });
    expect(f.code, f.text).toBe(0);
    git(s.koine, 'checkout', '-q', '-b', 'draft');
    const at = `koine@${commitFiles(s.koine, {}, 'single: frozen').slice(0, 12)}`;
    const complete = ['record', 'new', 'single', T, '--complete', '--frozen', at, '--criteria-checked', 'D1,D2', '--result', 'PASS'];
    return { rec, file: path.join(s.koine, rec), at, complete };
  }
  const DATA = 'progress/data/koine-0.3/x.tsv';

  it('--complete: a frozen data file given again with another value is a usage error, with the same it stays; another file is added (R1-2)', async () => {
    const s = setup();
    const { complete } = await frozenSingle(s);
    const changed = await tool(s, [...complete, '--budget-used', '1', '--reviews', REVIEW, '--artifact-rows', `${DATA}=99`], { singleFrom: DAY });
    expect(changed.code, changed.text).toBe(2);
    expect(changed.text).toContain(`--artifact-rows ${DATA}=99: ${DATA} is a data file frozen with 73 at frozen (ADR-0083 decision 3)`);
    const sha = await tool(s, [...complete, '--budget-used', '1', '--reviews', REVIEW, '--artifact-sha256', `${DATA}=${'c'.repeat(64)}`], { singleFrom: DAY });
    expect(sha.code, sha.text).toBe(2);
    const NEW = 'progress/data/koine-0.3/y.tsv';
    const ok = await tool(s, [...complete, '--budget-used', '1', '--reviews', REVIEW, '--artifacts', `${DATA},${NEW}`, '--artifact-rows', `${DATA}=73`, '--artifact-rows', `${NEW}=5`, '--json'], { singleFrom: DAY });
    expect(ok.code, ok.text).toBe(0);
    expect(readHead(printed(ok).text)).toMatchObject({ artifacts: [DATA, NEW], artifact_rows: { [DATA]: 73, [NEW]: 5 }, artifact_sha256: { [DATA]: 'b'.repeat(64) } });
  });

  it('--complete again after the record is completed: the close side takes the new values, the second section is kept, a start-side key is refused even when the head lacks it (R1-3)', async () => {
    const s = setup();
    const { rec, file, complete } = await frozenSingle(s);
    const first = await tool(s, [...complete, '--budget-used', '1', '--reviews', REVIEW, '--artifacts', 'progress/data/koine-0.3/y.tsv', '--artifact-rows', 'progress/data/koine-0.3/y.tsv=5', '--write'], { singleFrom: DAY });
    expect(first.code, first.text).toBe(0);
    const completed = readFileSync(file, 'utf8');
    expect(completed).toContain('\n## 本批的改动\n\n- 日期：待填写\n');
    writeFileSync(file, completed.replace('## 本批的改动\n\n- 日期：待填写', '## 本批的改动\n\n- 日期：2026-12-07，写了七种记录。'));
    // A second round of review: budget_used and reviews given again, a close-side data file's rows corrected.
    const round2 = `round=2,role=review,commit=koine@abcdef13,verdict=pass,sha256=${'d'.repeat(64)}`;
    const again = await tool(s, [...complete, '--budget-used', '2', '--reviews', REVIEW, '--reviews', round2, '--artifact-rows', 'progress/data/koine-0.3/y.tsv=6', '--write'], { singleFrom: DAY });
    expect(again.code, again.text).toBe(0);
    const text = readFileSync(file, 'utf8');
    const head = readHead(text)!;
    expect(head).toMatchObject({ budget_used: 2, artifact_rows: { [DATA]: 73, 'progress/data/koine-0.3/y.tsv': 6 }, artifacts: [DATA, 'progress/data/koine-0.3/y.tsv'] });
    expect((head.reviews as { round: number }[]).map(r => r.round)).toEqual([1, 2]);
    expect(text).toContain('\n## 本批的改动\n\n- 日期：2026-12-07，写了七种记录。\n');
    expect(sectionOf(text, '## 冻结')).toBe(sectionOf(completed, '## 冻结'));
    // The start side, whatever the worktree's head holds: baseline (there) and context (not there).
    for (const [flag, value] of [['--baseline', 'koine@123456789'], ['--context', 'docs/governance/metadata.md']]) {
      const r = await tool(s, [...complete, '--budget-used', '2', '--reviews', REVIEW, flag, value], { singleFrom: DAY });
      expect(r.code, r.text).toBe(2);
      expect(r.text).toContain(`${flag}: ${flag.slice(2)} is of the start side, which --freeze wrote and which is not changed from frozen on (ADR-0083 decision 3)`);
    }
    expect(status(s)).toBe(` M ${rec}\n`);
  });

  it('case 50: answers and commands of a single record (DD-539): written at --complete, kept when they were added by hand and at a second one, and never a number of another shape', async () => {
    const s = setup();
    const { file, complete } = await frozenSingle(s);
    const tail = ['--budget-used', '1', '--reviews', REVIEW, '--write'];
    // By hand at the freeze: until this command knew the keys, --complete then ended in a stack trace.
    writeFileSync(file, readFileSync(file, 'utf8').replace('\n---\n', '\nanswers: [koine-20261206T0830Z]\n---\n'));
    const first = await tool(s, [...complete, ...tail, '--commands', 'cmd-20261206T083012Z-1a2b3c4d'], { singleFrom: DAY });
    expect(first.code, first.text).toBe(0);
    const both = { answers: ['koine-20261206T0830Z'], commands: ['cmd-20261206T083012Z-1a2b3c4d'] };
    expect(readHead(readFileSync(file, 'utf8'))).toMatchObject(both);
    expect((await tool(s, [...complete, ...tail], { singleFrom: DAY })).code).toBe(0);
    expect(readHead(readFileSync(file, 'utf8'))).toMatchObject(both);
    const again = await tool(s, [...complete, ...tail, '--answers', 'koine-20261206T0830Z,koine-20261207T0830Z'], { singleFrom: DAY });
    expect(again.code, again.text).toBe(0);
    expect(readHead(readFileSync(file, 'utf8'))).toMatchObject({ answers: ['koine-20261206T0830Z', 'koine-20261207T0830Z'], commands: both.commands });
    const before = readFileSync(file, 'utf8');
    for (const [flag, value, why] of [
      ['--answers', 'OD-D682', 'is not an answer number'], ['--answers', 'krepi-544,krepi-544', 'lists an entry twice'], ['--answers', '', 'must be a non-empty list'],
      ['--commands', 'cmd-20261206T0830Z-1a2b3c4d', 'is not a command number'], ['--commands', 'cmd-20261306T083012Z-1a2b3c4d', 'names a moment that does not exist'],
    ]) {
      const r = await tool(s, [...complete, ...tail, flag, value], { singleFrom: DAY });
      expect([r.code, r.text], value).toEqual([2, expect.stringContaining(why)]);
    }
    expect(readFileSync(file, 'utf8')).toBe(before);
  });

  it('--frozen names a commit without the file, or without the section 冻结: refused (inventory no 32)', async () => {
    const s = setup();
    const { rec, file, complete } = await frozenSingle(s);
    const tail = ['--budget-used', '1', '--reviews', REVIEW];
    const main = git(s.koine, 'rev-parse', 'origin/main').trim();
    const before = await tool(s, [...complete.slice(0, 5), '--frozen', `koine@${main.slice(0, 12)}`, ...complete.slice(7), ...tail], { singleFrom: DAY });
    expect(before.code, before.text).toBe(1);
    expect(before.text).toContain(`${rec} is not at koine@${main.slice(0, 12)}: frozen names the commit of the draft pull request that holds the section 冻结`);
    const frozen = readFileSync(file, 'utf8');
    const none = `koine@${commitFiles(s.koine, { [rec]: frozen.replace('## 冻结', '## 草稿') }, 'no section').slice(0, 12)}`;
    writeFileSync(file, frozen);
    const r = await tool(s, [...complete.slice(0, 5), '--frozen', none, ...complete.slice(7), ...tail], { singleFrom: DAY });
    expect(r.code, r.text).toBe(1);
    expect(r.text).toContain(`${rec} at ${none} has no section 冻结`);
  });
});

describe('the two readings of size of a krepi batch and close record (0.2\'s DD-162)', () => {
  const K = 'krepi/0.1/F04/T08';
  const batch = ['record', 'new', 'batch', K, '--batch', '2', '--criteria-checked', 'D1', '--budget-used', '2', '--reviews', REVIEW];

  it('the command gives the line in the skeleton after 判据; a koine record has none; --body has the rule said', async () => {
    expect(withSizeLine('- 判据：待填写\n- 检查：待填写', 'r')).toBe(`- 判据：待填写\n${SIZE_LINE}\n- 检查：待填写`);
    expect(withSizeLine('## 甲', undefined)).toBe('## 甲');
    const s = setup({ dir: 'koine/krepi-f04-t08' });
    const b = await tool(s, batch);
    expect(b.code, b.text).toBe(0);
    expect(b.text).toContain(`- 判据：待填写\n${SIZE_LINE}\n- 检查：待填写`);
    const c = await tool(s, ['record', 'new', 'close', K, '--batch', '3', '--criteria-checked', 'D2', '--result', 'PASS', '--budget-used', '3', '--reviews', REVIEW]);
    expect(c.code, c.text).toBe(0);
    expect(c.text).toContain(SIZE_LINE);
    // A stop or decision record of krepi, and koine's batch, get no line.
    const stop = await tool(s, ['record', 'new', 'stop', K, '--batch', '3', '--criteria-unchecked', '1']);
    expect(stop.code, stop.text).toBe(0);
    expect(stop.text).not.toContain(SIZE_LINE);
    const koine = await tool(setup(), ['record', 'new', 'batch', ...SAMPLES.batch.argv]);
    expect(koine.code, koine.text).toBe(0);
    expect(koine.text).not.toContain(SIZE_LINE);
    writeFileSync(path.join(s.koine, 'body.md'), '- 日期：2026-12-07\n');
    const given = await tool(s, [...batch, '--body', 'body.md']);
    expect(given.code, given.text).toBe(0);
    expect(given.text).not.toContain(SIZE_LINE);
    expect(given.text).toContain('size: the record reports the two readings of size, net and inserted lines, by the rows of the start record\'s table of line caps (plans/krepi.md#任务行与执行, 规模上限的读法; 0.2\'s DD-162): --body gave the text');
  });
});
