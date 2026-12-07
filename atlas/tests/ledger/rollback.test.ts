// The rollback (koine/0.3/A05/T02 D5, inventory no 127, 129–131; no 128 runs on the test service,
// test-service.test.ts): ledger/rollback/ on the importer's samples (fixture-read.ts), each project exported while in
// its shadow period, then switched (its pointer pages), then rendered back from the ledger. The five samples rendered
// back equal their pages before the cutover line by line once the differences of writing (no 19: white space, links
// rebased to the root, backticks) and the floor line are taken out; the floor is the largest number the ledger ever
// leased, voided included, and the second step writes nothing while the page gives a lower one; the records merged from
// the cutover on are linked from its status page. Review 1's M-3 to M-6 (koine/0.3/A05/T02 batch 3).

import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { reachedDocuments } from '../../extractor/sources/documents.ts';
import { linkFacts } from '../../extractor/sources/links.ts';
import { normalCell } from '../../ledger/import/compare.ts';
import { linkTargets, toRoot } from '../../ledger/import/links.ts';
import { prepare, readExport, rollback, RollbackError, submit } from '../../ledger/rollback/main.ts';
import { FLOOR_LINE, RECORDS_LINE, voidDrafts } from '../../ledger/rollback/rollback.ts';
import { replay } from '../../shared/ledger/projection.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { spec } from './agent-fixture.ts';
import { pointerPage, ReadRepo, STAGES, tracking } from './fixture-read.ts';

const LIMIT = { timeout: 300_000 };
const repos: ReadRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.remove();
});
const repo = (...a: ConstructorParameters<typeof ReadRepo>) => {
  const r = new ReadRepo(...a);
  repos.push(r);
  return r;
};
const SHADOW = Object.fromEntries(Object.entries(STAGES).map(([p, s]) => [p, [s, '影子'] as const]));

/** The items of 下一步 a page writes, without their numbers. */
const pageItems = (text: string) => (/\n## 下一步\n([\s\S]*?)\n## /.exec(text)?.[1] ?? '').split('\n').flatMap(l => /^\d+\. (.*)$/.exec(l)?.[1] ?? []);
const dayOf = (text: string) => /^- 更新时间：(\d{4}-\d{2}-\d{2})/m.exec(text)?.[1] ?? '2026-12-07';

/** A page's lines with the differences of writing taken out (no 19), the floor line dropped. */
function normal(text: string, page: string): string[] {
  return text.split('\n').filter(l => !l.startsWith(FLOOR_LINE)).map(l => (l.trimStart().startsWith('|')
    ? l.trim().replace(/^\||\|$/g, '').split('|').map(c => normalCell(c, page)).join(' | ')
    : toRoot(l.trim(), page).replace(/`/g, '')));
}

/** The lines where two pages differ: `-<line>` the original's, `+<line>` the rendered one's, by place. */
function differences(a: readonly string[], b: readonly string[]): string[] {
  const out: string[] = [];
  for (let n = 0; n < Math.max(a.length, b.length); n++) if (a[n] !== b[n]) out.push(`${n + 1}: -${a[n] ?? '∅'} +${b[n] ?? '∅'}`);
  return out;
}

/** A finding the page gives RESOLVED with no record resolving it (等补记录), written OPEN at the end of 发现登记. */
function reopen(page: string, id: string): string {
  const lines = page.split('\n');
  const at = lines.findIndex(l => l.startsWith(`| ${id} |`));
  const row = lines[at].replace(' | RESOLVED | ', ' | OPEN | ');
  lines.splice(at, 1);
  const h = lines.indexOf('## 发现登记');
  let end = lines.findIndex((l, n) => n > h && l.startsWith('|'));
  while (lines[end + 1]?.startsWith('|')) end++;
  lines.splice(end + 1, 0, row);
  return lines.join('\n');
}

/** krepi's milestone page as its cutover leaves it: the title and one sentence (metadata.md#指向页). */
const milestonePointer = (text: string) => `${text.split('\n')[0]}\n\n本里程碑的任务在 atlas 台账（指向页）。\n`;

/** The ledger's `cutover` events, naming each project's cutover merge commit. */
const cutoverDrafts = (cutovers: Record<string, string>): EventDraft[] =>
  Object.entries(cutovers).map(([p, c]) => ({ type: 'cutover', project: p, subject: p, payload: { stage: STAGES[p], commit: c, deadline: '2027-01-06' } }));

/**
 * The samples made consistent (the two 等补记录 findings OPEN, so the import holds what the pages say), exported in the
 * shadow period, then each project's cutover pull request (with `extra`'s files of the project); the ledger's
 * `cutover` events name them. Returns the repository, the commit of the samples and each project's pages before its
 * cutover.
 */
async function switched(drafts: (r: ReadRepo, cutovers: Record<string, string>) => EventDraft[] = () => [], extra: Record<string, Record<string, string>> = {}): Promise<{ r: ReadRepo; a: string; original: Map<string, string>; cutovers: Record<string, string> }> {
  const r = repo(SHADOW);
  const a = r.merge({
    'progress/projects/koine-0.3.md': reopen(r.read('progress/projects/koine-0.3.md'), 'DD-201'),
    'progress/projects/krepi-0.1.md': reopen(r.read('progress/projects/krepi-0.1.md'), 'KD-05'),
  });
  const original = new Map<string, string>();
  for (const p of r.git('ls-files', 'progress/projects').split('\n').filter(f => Object.entries(STAGES).some(([x, s]) => f.startsWith(`progress/projects/${x}-${s}`)))) original.set(p, r.read(p));
  const cutovers: Record<string, string> = {};
  const rows: Record<string, readonly [string, string]> = { ...SHADOW };
  for (const p of Object.keys(STAGES)) {
    rows[p] = [STAGES[p], '台账'];
    const page = `progress/projects/${p}-${STAGES[p]}.md`;
    const milestones = [...original.keys()].filter(f => f !== page && f.startsWith(`progress/projects/${p}-`));
    const readme = r.read('progress/README.md').replace(new RegExp(`(\\| casξ · ${p} \\| )IN PROGRESS( \\|)`), '$1见台账$2');
    cutovers[p] = r.merge({ 'docs/governance/tracking.md': tracking(rows), 'progress/README.md': readme, [page]: pointerPage(p, STAGES[p]), ...Object.fromEntries(milestones.map(m => [m, milestonePointer(original.get(m)!)])), ...extra[p] });
  }
  await r.exportAt(a, [...cutoverDrafts(cutovers), ...drafts(r, cutovers)]);
  return { r, a, original, cutovers };
}

describe('the rollback renders the status page back to the current format (no 127, 131)', () => {
  it('each of the five samples equals its pages before the cutover, but for the writing and the floor line', LIMIT, async () => {
    const { r, original } = await switched();
    const rev = r.git('rev-parse', 'HEAD').trim();
    const seen: string[] = [];
    for (const [p, stage] of Object.entries(STAGES)) {
      const page = `progress/projects/${p}-${stage}.md`;
      const res = await prepare({ repo: r.work, rev, project: p, day: dayOf(original.get(page)!), nextItems: () => pageItems(original.get(page)!) });
      for (const [file, text] of res.files) {
        if (!file.startsWith('progress/projects/')) continue;
        seen.push(file);
        expect(differences(normal(original.get(file)!, file), normal(text, file)), `${file}:\n${text}`).toEqual([]);
        // the floor line is there, once
        if (file === page) expect(text.split('\n').filter(l => l.startsWith(FLOOR_LINE)).length).toBe(1);
      }
    }
    expect(seen.sort()).toEqual([...original.keys()].sort());
  });

  it('the command writes the pages, the effectivity row 已回退 and the overview\'s row; it refuses a project not switched', LIMIT, async () => {
    const { r, original } = await switched();
    const out = mkdtempSync(path.join(tmpdir(), 'rb-'));
    expect(await rollback(['--project', 'kyto', '--repo', r.work, '--day', '2026-12-02', '--out', out])).toBe(0);
    const read = (p: string) => readFileSync(path.join(out, p), 'utf8');
    expect(read('docs/governance/tracking.md')).toContain('| kyto | 0.1 | 已回退 |');
    expect(read('docs/governance/tracking.md')).toContain('| koine | 0.3 | 台账 |');
    expect(read('progress/README.md')).toMatch(/\| casξ · kyto \| IN PROGRESS \|/);
    // the title without （指向页）, the head of the page before the cutover, 下一步 from nextSteps (the sample plan has
    // no kyto stage: none)
    const kyto = read('progress/projects/kyto-0.1.md');
    expect(kyto.startsWith('# kyto 0.1 阶段：当前状态\n\n- 更新时间：2026-12-02（America/Los_Angeles）。\n')).toBe(true);
    expect(pageItems(kyto)).toEqual([]);
    expect(pageItems(original.get('progress/projects/kyto-0.1.md')!).length).toBeGreaterThan(0);
    // usage, and a row not 台账
    expect(await rollback(['--repo', r.work])).toBe(2);
    expect(await rollback(['--project', 'kyto', '--submit', 's'])).toBe(2);
    const rolled = r.merge({ 'docs/governance/tracking.md': read('docs/governance/tracking.md') });
    expect(await rollback(['--project', 'kyto', '--repo', r.work, '--rev', rolled])).toBe(3);
  });

  it('keeps an exception section the pointer page added while the project was switched, after the template\'s (review 1 M-4)', LIMIT, async () => {
    const added = ['## 版本检查点', '', '| 检查点 | 提交 | 记录 |', '| --- | --- | --- |', '| 0.3.1 | `abcdef12` | [记录](../history/koine/2026-12-08-a05-t01-batch1.md) |'];
    const { r } = await switched(() => [], { koine: { 'progress/projects/koine-0.3.md': `${pointerPage('koine', '0.3')}\n${added.join('\n')}\n` } });
    const rev = r.git('rev-parse', 'HEAD').trim();
    const page = (await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-07', nextItems: () => [] })).files.get('progress/projects/koine-0.3.md')!;
    const headings = page.split('\n').filter(l => /^#{2,3} /.test(l));
    expect(headings.at(-1)).toBe('## 版本检查点');
    expect(page.endsWith(`\n${added.join('\n')}\n`)).toBe(true);
  });
});

describe('the floor and the voids (no 129, 128\'s drafts)', () => {
  it('the floor line gives each prefix the largest number the ledger leased, voided included; the voids are the unused tails', LIMIT, async () => {
    const { r } = await switched(() => [
      // after the cutover, in ledger mode: two leases of OD-D, a decision asked in the first, the second voided
      { type: 'id.lease', project: 'koine', subject: 'OD-D', payload: { from: 301, to: 310 }, mode: 'ledger' },
      { type: 'decision.open', project: 'koine', subject: 'OD-D303', payload: { question: '甲', options: ['乙'], tasks: [], criteria: [], asked_by: 'koine' }, mode: 'ledger' },
      { type: 'id.lease', project: 'koine', subject: 'OD-D', payload: { from: 311, to: 320 }, mode: 'ledger' },
      { type: 'id.void', project: 'koine', subject: 'OD-D', payload: { from: 315, to: 320 }, mode: 'ledger' },
      // and a stop the session wrote after the cutover: the task table is the ledger's
      { type: 'task.stop', project: 'koine', subject: 'koine/0.3/A05/T01', payload: { reason: '甲', until: null }, mode: 'ledger' },
    ]);
    const rev = r.git('rev-parse', 'HEAD').trim();
    const res = await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-07', nextItems: () => [] });
    const page = res.files.get('progress/projects/koine-0.3.md')!;
    expect(page).toMatch(/^\| koine\/0\.3\/A05\/T01 \| BLOCKED \| NOT RUN \| /m);
    const line = page.split('\n').find(l => l.startsWith(FLOOR_LINE))!;
    expect(line).toContain('`OD-D` 320');
    expect(line).toMatch(/`DD` \d+/);
    // the voids: 304–310 (after OD-D303) and 311–314 (no number used); 315–320 is void already
    const g = replay(spec, (await readExport(r.work)).events).groups.main;
    expect(voidDrafts(spec, g, 'koine').filter(d => d.subject === 'OD-D').map(d => [d.payload.from, d.payload.to])).toEqual([[304, 310], [311, 314]]);
    expect(voidDrafts(spec, g, 'kyto')).toEqual([]);
  });

  it('the second step writes nothing while the status page gives a floor lower than the ledger\'s (a lease after the first step; review 1 M-5)', LIMIT, async () => {
    const lease = (from: number, to: number): EventDraft => ({ type: 'id.lease', project: 'koine', subject: 'OD-D', payload: { from, to }, mode: 'ledger' });
    const { r, a, cutovers } = await switched(() => [lease(301, 310)]);
    const rev = r.git('rev-parse', 'HEAD').trim();
    // the rollback pull request, merged: the page's floor of OD-D is 310
    r.merge(Object.fromEntries((await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-07', nextItems: () => [] })).files));
    const o = { repo: r.work, project: 'koine', socket: path.join(r.dir, 'no-agent.sock'), cwd: r.work, commit: 'c'.repeat(40) };
    const args = ['--project', 'koine', '--repo', r.work, '--submit', o.socket, '--cwd', r.work, '--commit', o.commit];
    // the floor is the ledger's: on to the agent (there is none here)
    const reached = await submit(o).catch((e: unknown) => e);
    expect(reached).toBeInstanceOf(Error);
    expect(reached).not.toBeInstanceOf(RollbackError);
    // the session leased again before the pull request merged: the page is lower, and nothing is written
    await r.exportAt(a, [...cutoverDrafts(cutovers), lease(301, 310), lease(311, 320)]);
    await expect(submit(o)).rejects.toThrow(/floor lower than the ledger's \(`OD-D` 310 < 320\)/);
    expect(await rollback(args)).toBe(3);
  });
});

describe('the records merged while the project was switched (no 130)', () => {
  it('are linked from the status page rendered back, the cutover pull request\'s own included; a record merged before the cutover is not listed', LIMIT, async () => {
    const record = (name: string) => `---\nkind: batch\ndate: 2026-12-08\ntask: koine/0.3/A05/T01\nbatch: 1\n---\n\n# ${name}\n`;
    // the cutover pull request adds a record of its own (one batch, one pull request, one record; review 1 M-3)
    const { r, cutovers } = await switched(() => [], { koine: { 'progress/history/koine/2026-12-07-c01-t00-batch1.md': record('丁') } });
    r.merge({ 'README.md': '# koine\n\n[进度总览](progress/README.md)\n', 'progress/history/koine/2026-12-08-a05-t01-batch1.md': record('甲'), 'progress/history/kyto/2026-12-08-x.md': record('乙') });
    r.merge({ 'progress/history/koine/2026-12-09-a05-t01-batch2.md': record('丙'), 'atlas/README.md': '改\n' });
    const rev = r.git('rev-parse', 'HEAD').trim();
    const res = await prepare({ repo: r.work, rev, project: 'koine', day: '2026-12-09', nextItems: () => [] });
    expect(res.since).toBe(cutovers.koine);
    expect(res.records).toEqual(['progress/history/koine/2026-12-07-c01-t00-batch1.md', 'progress/history/koine/2026-12-08-a05-t01-batch1.md', 'progress/history/koine/2026-12-09-a05-t01-batch2.md']);
    const page = res.files.get('progress/projects/koine-0.3.md')!;
    const line = page.split('\n').find(l => l.startsWith(RECORDS_LINE))!;
    // each linked from the status page (入口可达: the overview links the status page, the status page the record)
    expect(linkTargets(line, 'progress/projects/koine-0.3.md')).toEqual(res.records);
    expect(page).not.toContain('2026-12-05-a05-t00-close.md)、');
    // 入口可达 as the extractor judges it (extractor/sources/documents.ts, koine/0.3/A01/T02): with the row 已回退 the
    // records no longer count as reached through the table; the pointer page does not reach them, the page rendered back does
    const reached = (files: Record<string, string>) => {
      const c = r.merge(files);
      const md = r.git('ls-tree', '-r', '--name-only', c).split('\n').filter(f => f.endsWith('.md'));
      const facts = new Map(md.map(f => [f, linkFacts(r.git('show', `${c}:${f}`))]));
      const rows = r.git('show', `${c}:docs/governance/tracking.md`);
      const ledger = new Map(Object.entries(STAGES).filter(([p, st]) => rows.includes(`| ${p} | ${st} | 台账 |`)));
      return reachedDocuments(facts, ledger);
    };
    const back = res.files.get('docs/governance/tracking.md')!;
    const pointer = reached({ 'docs/governance/tracking.md': back });
    expect(res.records.filter(x => pointer.has(x))).toEqual([]);
    const rolled = reached(Object.fromEntries(res.files));
    expect(res.records.filter(x => rolled.has(x))).toEqual(res.records);
    // kyto, still 台账, reaches its record through the table
    expect(rolled.has('progress/history/kyto/2026-12-08-x.md')).toBe(true);
    // without one, no records line
    const kalyx = await prepare({ repo: r.work, rev, project: 'kalyx', day: '2026-12-09', nextItems: () => [] });
    expect(kalyx.files.get('progress/projects/kalyx-0.2.md')!.includes(RECORDS_LINE)).toBe(false);
  });
});
