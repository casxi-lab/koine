// The step 台账引用 of the CI entry (ci/ledger-refs.ts; koine/0.3/A05/T01 batch 2: D3, the start
// record's inventory progress/data/koine-0.3/a05-t01-inventory.tsv, rows no 35–51). koine is a
// temporary repository with koine's own metadata.md, a tracking.md whose effectivity table (T55) the
// tests write, the key directory atlas/ledger/keys/ and pointer pages; its `origin/ledger` is an
// export branch the tests build from signed events (the export's own format: JCS lines, the chain,
// HEAD.json). A change is a commit on top of main (main is its first parent, as under a pull
// request's test merge commit).

import { createPublicKey, generateKeyPairSync, type KeyObject } from 'node:crypto';
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it, vi } from 'vitest';
import {
  judgeLedgerRefs, leasedPrefixes, ledgerAdrArgs, numberTokens, outsideExceptions, pointerChange, POINTER_EXCEPTIONS, readLedgerRefs,
} from '../../ci/ledger-refs.ts';
import { ciExtract } from '../../ci/main.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { readLedgerAdrs, sync } from '../../extractor/main.ts';
import type { Core } from '../../shared/model.ts';
import { parseTableSpec } from '../../extractor/lib/spec.ts';
import { ledgerOf } from '../../extractor/spec-gate.ts';
import { effectivityRowsWith, ledgerStages } from '../../ledger/agent/effectivity.ts';
import { signEvent } from '../../ledger/agent/sign.ts';
import { publicPem } from '../../ledger/export/keys.ts';
import { readHead, readRecord } from '../../ledger/reconcile/records.ts';
import { eventHash, ZERO_HASH } from '../../ledger/hash.ts';
import { ledgerSpec } from '../../ledger/spec-json.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { commitBranch } from '../lib/ledger-branch.ts';
import { commitFiles, git, initRepo, tempDir } from '../lib/temp-repo.ts';

const LIMIT = { timeout: 60_000 };
// koine's docs/governance/metadata.md pinned at koine@a5d29ea6 (tests/fixtures/ledger/metadata.md; 0.3's DD-234,
// koine/0.3/A05/T02 batch 2): the sample repositories hold it, and its numbers are floors the step reads (rows 36–40),
// so the live page, which rules write larger numbers into, would move them.
const METADATA = readFileSync(new URL('../fixtures/ledger/metadata.md', import.meta.url), 'utf8');
const TABLE = parseTableSpec(METADATA, parseCtx('0'.repeat(40))).spec!;
const SPEC = ledgerSpec(TABLE);
const STAGES: Record<string, string> = { koine: '0.3', krepi: '0.1', kalyx: '0.2', kosmo: '0.1', kyto: '0.1', krino: '0.1' };

/** tracking.md with the effectivity table only: project → state, at STAGES (or `stages`). */
const tracking = (rows: Record<string, string>, stages: Record<string, string> = {}) =>
  ['# 跟踪约定', '', '## 台账生效表', '', '| 项目 | 阶段 | 状态 |', '| --- | --- | --- |',
    ...Object.entries(rows).map(([p, s]) => `| ${p} | ${stages[p] ?? STAGES[p]} | ${s} |`), ''].join('\n');

const { privateKey: KEY, publicKey: PUB } = generateKeyPairSync('ed25519');
const { privateKey: OTHER } = generateKeyPairSync('ed25519');
const KEYS_ONE = { 'atlas/ledger/keys/keys.tsv': 'key\tfirst_seq\tlast_seq\tnote\ntest\t1\t-\t-\n', 'atlas/ledger/keys/test.pem': publicPem(PUB) };
const KEYS_NONE = { 'atlas/ledger/keys/keys.tsv': 'key\tfirst_seq\tlast_seq\tnote\n' };

/** One event as a writer gives it (no seq, prev, hash or sig). */
type Draft = { type: string; project: string; subject: string; payload: Record<string, unknown>; mode?: string; source?: string; key?: KeyObject; id?: string };
let ids = 0;
const ev = (type: string, project: string, subject: string, payload: Record<string, unknown>, o: Partial<Draft> = {}): Draft => ({ type, project, subject, payload, ...o });
const lease = (project: string, prefix: string, from: number, to: number, o: Partial<Draft> = {}) => ev('id.lease', project, prefix, { from, to }, o);
const floor = (project: string, prefix: string, max: number) =>
  ev('genesis', project, project, { fact: 'id.floor', value: { prefix, max }, source: `koine@${'a'.repeat(40)}:progress/projects/${project}-${STAGES[project]}.md:1` }, { mode: 'derived', source: 'importer' });

/** The stored events of `drafts`: each signed (with its `key`, else KEY), then chained. */
function chain(drafts: readonly Draft[]): Record<string, unknown>[] {
  let prev = ZERO_HASH;
  return drafts.map((d, i) => {
    const body: Record<string, unknown> = {
      id: d.id ?? `t-${String(++ids).padStart(6, '0')}`, type: d.type, project: d.project, subject: d.subject, expect: 0, mode: d.mode ?? 'ledger',
      source: d.source ?? 'session', actor: { session: 'project', label: 'calculator-t' }, at: '2026-12-06T10:00:00Z', payload: d.payload,
    };
    body.sig = signEvent(d.key ?? KEY, body);
    const stored: Record<string, unknown> = { seq: i + 1, prev, ...body };
    stored.hash = eventHash(stored);
    prev = stored.hash as string;
    return stored;
  });
}

/** The ledger every world exports unless it gives its own. */
const LEDGER: Draft[] = [
  floor('koine', 'DD', 224), floor('koine', 'OD-D', 291), floor('krepi', 'KD', 300),
  lease('koine', 'DD', 225, 234),
  ev('finding.open', 'koine', 'DD-226', { stage: '0.3', date: '2026-12-06', severity: '中', origin: 'x', text: 'y', suggestion: 'z', assignees: [] }),
  lease('kalyx', 'DD', 235, 239),                       // forged: another project's lease of koine's prefix
  lease('koine', 'OD-D', 292, 301, { key: OTHER }),      // signed with a key the directory does not hold
  lease('krepi', 'KD', 301, 310),
  ev('claim.propose', 'koine', 'koine/0.3/A05/T01', { claim: 'checked', record: 'progress/history/koine/2026-12-06-x.md', values: { criteria_checked: ['D1'] } }),
  lease('koine', 'ADR', 100, 100),
  ev('id.void', 'koine', 'ADR', { from: 99, to: 99 }),
  // The mirror's event of a project not cut over (source importer, mode derived; koine/0.3/A05/T02's ids im-, ig-, ic-).
  ev('finding.open', 'krepi', 'KD-302', { stage: '0.1', date: '2026-12-06', severity: '中', origin: 'x', text: 'y', suggestion: 'z', assignees: [] }, { mode: 'derived', source: 'importer' }),
];

/** A page of `project` written as a pointer page with its exception sections. */
const POINTERS: Record<string, string> = {
  'progress/projects/koine-0.3.md': '# koine 0.3 阶段：当前状态\n\n本页指向 atlas 台账（[规则](../../docs/governance/tracking.md)）。\n\n## 里程碑\n\n本节的内容在 atlas 台账。\n\n## 任务\n\n本节的内容在 atlas 台账。\n',
  'progress/projects/krepi-0.1.md': '# krepi 0.1 阶段：当前状态\n\n- 每周运行：最新一份记录是 [11-30 至 12-06](../history/krepi/2026-12-01-weekly-runs.md)。\n\n## 任务\n\n本节的内容在 atlas 台账；[F00](krepi-0.1-f00.md)。\n\n## 版本检查点\n\n| 版本（标签） | 标签 | 收据 |\n| --- | --- | --- |\n| v0.1.0-dev.1 | 未打 | — |\n',
  'progress/projects/krepi-0.1-f00.md': '# krepi 0.1 F00\n\n本页指向 atlas 台账。\n',
  'progress/projects/kalyx-0.2.md': '# kalyx 0.2\n\n本页指向 atlas 台账。\n\n## 版本检查点\n\n| 版本（标签） | 标签 | 收据 |\n| --- | --- | --- |\n| v0.2.0 | 未打 | — |\n\nkrepi 到达预警：截至 2026-12-06 未触发。\n\n## 发现登记\n\n本节的内容在 atlas 台账。\n',
  'progress/projects/kosmo-0.1.md': '# kosmo 0.1\n\n本页指向 atlas 台账。\n\n## 版本检查点\n\n| 版本（标签） | 标签 | 收据 |\n| --- | --- | --- |\n| v0.1.0 | 未打 | — |\n',
  'progress/projects/kyto-0.1.md': '# kyto 0.1\n\n本页指向 atlas 台账。\n\n## 样件登记\n\n| 样件（型号） | 依据 | 数量 | 状态 | 记录 |\n| --- | --- | --- | --- | --- |\n| A | x | 1 | 在用 | — |\n',
  'progress/projects/kyklo-0.1.md': '# kyklo 0.1\n\n本页指向 atlas 台账。\n\n## 任务\n\n本节的内容在 atlas 台账。\n\n## 版本检查点\n\n| 检查点 | 标签 | 收据 |\n| --- | --- | --- |\n| v0.1.0-dev.1 | 未打 | — |\n',
  'progress/projects/krino-0.1.md': '# krino 0.1\n\n本页指向 atlas 台账。\n\n## 任务\n\n本节的内容在 atlas 台账。\n\n## 版本检查点\n\n| 检查点 | 标签 | 收据 |\n| --- | --- | --- |\n| v0.1.0-dev.1 | 未打 | — |\n\n## 发现登记\n\n本节的内容在 atlas 台账。\n',
};
const OLD = 'progress/history/koine/2026-11-20-a01-t00-batch1.md';
const MERGED = 'progress/history/koine/2026-12-05-a05-t00-batch3.md';
const BASE_FILES = {
  'docs/governance/metadata.md': METADATA,
  'plans/koine-0.3.md': '# koine 0.3\n\n旧的号：DD-100、OD-D200、KD-17、KD-400、ADR-0076。\n',
  [OLD]: '# 批次记录\n\n本批登记 DD-12，处置 DD-15。\n',
  [MERGED]: '---\nkind: batch\ndate: 2026-12-05\nfindings: [DD-201]\n---\n\n# 批次记录\n',
  ...POINTERS,
};

interface World { dir: string; base: string; change(files: Record<string, string | null>): string }
const tmp = tempDir('ledger-refs');
let worlds = 0;

/** A koine at a base commit with `rows` in the effectivity table, and (unless null) the export of `ledger`. */
function world(rows: Record<string, string>, o: { ledger?: Draft[] | null; keys?: Record<string, string>; stages?: Record<string, string> } = {}): World {
  const dir = join(tmp.dir, `koine-${++worlds}`);
  initRepo(dir, 'https://github.com/casxi-lab/koine.git');
  const base = commitFiles(dir, { ...BASE_FILES, ...(o.keys ?? KEYS_ONE), 'docs/governance/tracking.md': tracking(rows, o.stages) }, 'main', '2026-12-06T08:00:00Z');
  if (o.ledger !== null) {
    const events = chain(o.ledger ?? LEDGER);
    const last = events.at(-1)!;
    git(dir, 'checkout', '--quiet', '--orphan', 'export');
    git(dir, 'rm', '-rq', '--cached', '.');
    git(dir, 'clean', '-fdq');
    const tip = commitFiles(dir, {
      'events/2026-12-06.jsonl': events.map(e => `${jcs(e)}\n`).join(''),
      'HEAD.json': `${jcs({ seq: last.seq, hash: last.hash, reconciled_through: 0, exported_at: '2026-12-06T10:00:30Z' })}\n`,
    }, 'export', '2026-12-06T10:00:30Z');
    git(dir, 'update-ref', 'refs/remotes/origin/ledger', tip);
    git(dir, 'checkout', '--quiet', '-f', 'main');
    git(dir, 'clean', '-fdq');
  }
  return {
    dir, base,
    change(files) {
      git(dir, 'checkout', '--quiet', '--detach', base);
      for (const [p, t] of Object.entries(files)) if (t === null) git(dir, 'rm', '-q', p);
      const rev = commitFiles(dir, Object.fromEntries(Object.entries(files).filter(([, t]) => t !== null)) as Record<string, string>, 'change', '2026-12-06T12:00:00Z');
      git(dir, 'checkout', '--quiet', '-f', 'main');
      return rev;
    },
  };
}
afterAll(() => tmp.remove());

/** Read and judge `rev` of the world: the lines and whether the step fails. */
async function step(w: World, rev: string) {
  const refs = await readLedgerRefs(w.dir, rev);
  return { refs, ...(await judgeLedgerRefs(w.dir, refs)) };
}
const problems = (lines: string[]) => lines.filter(l => /^(error|info): ledger-/.test(l));
const record = (head: Record<string, unknown>, body = '# 记录\n') => `---\n${Object.entries(head).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n')}\n---\n\n${body}`;
const NEW = 'progress/history/koine/2026-12-06-a05-t01-batch2.md';

describe('the numbers on a line and the prefixes the ledger leases', () => {
  const prefixes = leasedPrefixes(SPEC);

  it('leases the six projects’ prefixes, not the frozen ones', () => {
    expect([...new Set(prefixes.map(p => SPEC.prefixes[p]))].sort()).toEqual(['kalyx', 'koine', 'kosmo', 'krepi', 'krino', 'kyto']);
    expect(prefixes).not.toContain('ED');
    expect(prefixes).not.toContain('DS');
  });

  it('reads finding and decision numbers as the importer’s floors do, ADR numbers only when asked', () => {
    expect(numberTokens('登记 DD-226、OD-D292；见 KD-17 与 ED-3，`DD-2045`x', prefixes, false).map(t => t.token)).toEqual(['DD-226', 'OD-D292', 'KD-17', 'DD-2045']);
    expect(numberTokens('XDD-1 x-DD-2 DD-3a ADR-0099 ADR-12', prefixes, false).map(t => t.token)).toEqual(['DD-3']);
    expect(numberTokens('ADR-0099 ADR-12 ADR-00999', prefixes, true).map(t => [t.prefix, t.n])).toEqual([['ADR', 99]]);
  });
});

describe('which projects are judged (rows 41, 42, 51)', () => {
  it('judges nothing without a project in 台账 at the first parent: 影子, 已回退 and no row', LIMIT, async () => {
    const w = world({ koine: '影子', krepi: '已回退' });
    const rev = w.change({ [NEW]: record({ findings: ['DD-299'] }), 'progress/projects/koine-0.3.md': '# rewritten\n' });
    const r = await step(w, rev);
    expect(r.failed).toBe(false);
    expect(r.lines).toEqual([`ledger references: no project reads 台账 in the effectivity table at the first parent ${w.base.slice(0, 8)}; nothing to judge`]);
  });

  it('judges only the projects in 台账 when others read 影子 or 已回退 (review 1 M1, R2)', LIMIT, async () => {
    const w = world({ koine: '台账', krepi: '影子', kalyx: '已回退' });
    const others = await step(w, w.change({
      'progress/history/krepi/2026-12-07-x.md': record({ findings: ['KD-999'] }), 'progress/projects/krepi-0.1.md': '# rewritten\n',
      'progress/history/kalyx/2026-12-07-x.md': record({ findings: ['CD-999'] }), 'progress/projects/kalyx-0.2.md': '# rewritten\n',
    }));
    expect(problems(others.lines)).toEqual([]);
    expect(others.failed).toBe(false);
    // The same change on koine, in 台账, is stopped.
    const koine = await step(w, w.change({ [NEW]: record({ findings: ['DD-299'] }), 'progress/projects/koine-0.3.md': '# rewritten\n' }));
    expect(koine.failed).toBe(true);
    expect(problems(koine.lines)).toEqual([
      expect.stringMatching(/^error: ledger-pointer-changed: the pointer page of koine .* \(progress\/projects\/koine-0\.3\.md:1\)$/),
      expect.stringMatching(/^error: ledger-ref-unleased: DD-299 is new .*2026-12-06-a05-t01-batch2\.md:2\)$/),
    ]);
  });

  it('judges a cutover as the row read before it: the change that turns 影子 into 台账 passes', LIMIT, async () => {
    const w = world({ koine: '影子' });
    const rev = w.change({ 'docs/governance/tracking.md': tracking({ koine: '台账' }), 'progress/projects/koine-0.3.md': '# rewritten\n', [NEW]: record({ findings: ['DD-299'] }) });
    expect((await step(w, rev)).failed).toBe(false);
  });

  it('judges a project in 台账 by the table before the change, even when the change rolls it back', LIMIT, async () => {
    const w = world({ koine: '台账' });
    const rev = w.change({ 'docs/governance/tracking.md': tracking({ koine: '已回退' }), [NEW]: record({ findings: ['DD-299'] }) });
    const r = await step(w, rev);
    expect(r.failed).toBe(true);
    expect(problems(r.lines)).toEqual([expect.stringMatching(/^error: ledger-ref-unleased: DD-299 is new .* \(progress\/history\/koine\/2026-12-06-a05-t01-batch2\.md:2\)$/)]);
  });

  it('reads the table with the one reader the gate uses (row 51)', LIMIT, async () => {
    const text = tracking({ koine: '台账', krepi: '影子', kalyx: '已回退' });
    const reader = ledgerStages(effectivityRowsWith(text, TABLE));
    expect([...ledgerOf(text, TABLE)]).toEqual([...reader]);
    const w = world({ koine: '台账', krepi: '影子', kalyx: '已回退' });
    expect([...(await readLedgerRefs(w.dir, w.change({ 'README.md': 'x\n' }))).ledger]).toEqual([...reader]);
    // A table that does not read: the gate takes no project, the step judges nothing.
    const bad = tracking({ koine: '切换中' });
    expect(() => effectivityRowsWith(bad, TABLE)).toThrow(/state/);
    expect(ledgerOf(bad, TABLE).size).toBe(0);
    const b = world({ koine: '台账' });
    const r = await step(b, b.change({ 'docs/governance/tracking.md': bad }));
    expect(r.failed).toBe(false);
    expect(r.lines.some(l => /the effectivity table at .* does not read/.test(l))).toBe(true);
  });
});

describe('new numbers: leased to the record’s project, the lease signed (row 36)', () => {
  const w = world({ koine: '台账' });

  it('passes a number leased to the project and one the ledger already names', LIMIT, async () => {
    const r = await step(w, w.change({ [NEW]: record({ findings: ['DD-227'], resolves: ['DD-226'] }, '# 批次记录\n\n登记 DD-227。\n') }));
    expect(problems(r.lines)).toEqual([]);
    expect(r.failed).toBe(false);
  });

  it('fails a number leased to another project, one not leased and one whose lease does not verify', LIMIT, async () => {
    const r = await step(w, w.change({ [NEW]: record({ findings: ['DD-236', 'DD-250'], resolves: ['OD-D293'] }) }));
    expect(r.failed).toBe(true);
    expect(problems(r.lines)).toEqual([
      expect.stringMatching(/^error: ledger-ref-other-project: DD-236 is new and leased to kalyx \(seq 6\), not to koine \(.*:2\)$/),
      expect.stringMatching(/^error: ledger-ref-unleased: DD-250 is new .* lies in no lease of DD; the export read is at seq 12, exported at 2026-12-06T10:00:30Z: when the number was leased or registered after it, run the job again once the export has caught up \(.*:2\)$/),
      expect.stringMatching(/^error: ledger-ref-signature: OD-D293: the signature of its lease \(seq 7\) does not verify with key test \(.*:3\)$/),
    ]);
  });

  it('verifies a lease with the key directory of the first parent, not with one the change adds (review 1 M2, R3)', LIMIT, async () => {
    const keys = {
      'atlas/ledger/keys/keys.tsv': 'key\tfirst_seq\tlast_seq\tnote\ntest\t1\t6\t-\nother\t7\t7\t-\ntest2\t8\t-\t-\n',
      'atlas/ledger/keys/other.pem': publicPem(createPublicKey(OTHER)), 'atlas/ledger/keys/test2.pem': publicPem(PUB),
    };
    const r = await step(w, w.change({ ...keys, [NEW]: record({ resolves: ['OD-D293'] }) }));
    expect(problems(r.lines)).toEqual([expect.stringMatching(/^error: ledger-ref-signature: OD-D293: the signature of its lease \(seq 7\) does not verify with key test /)]);
  });

  it('judges the new numbers of a section appended to a merged record (row 50)', LIMIT, async () => {
    const appended = (ids: string[]) => `---\nkind: batch\ndate: 2026-12-05\nfindings: [DD-201, ${ids.join(', ')}]\n---\n\n# 批次记录\n\n## 追加\n\n${ids.join('、')}。\n`;
    expect(problems((await step(w, w.change({ [MERGED]: appended(['DD-228']) }))).lines)).toEqual([]);
    const r = await step(w, w.change({ [MERGED]: appended(['DD-228', 'DD-260']) }));
    expect(problems(r.lines)).toEqual([expect.stringMatching(/^error: ledger-ref-unleased: DD-260 is new .*2026-12-05-a05-t00-batch3\.md:4\)$/)]);
  });

  it('does not judge claims: a record that differs from the pending claim passes (row 48)', LIMIT, async () => {
    const r = await step(w, w.change({ 'progress/history/koine/2026-12-06-x.md': record({ kind: 'batch', task: 'koine/0.3/A05/T01', batch: 2, criteria_checked: ['D9'] }) }));
    expect(r.failed).toBe(false);
  });
});

describe('maintenance records: numbers by their prefixes (rows 36, 50; review 1 H1)', () => {
  const w = world({ koine: '台账', krepi: '影子' });
  const MAINT = 'progress/history/maintenance/2026-12-07-findings.md';
  const maintenance = (ids: string[]) => record({ kind: 'maintenance', date: '2026-12-07', findings: ids }, `# 维护记录\n\n登记 ${ids.join('、')}。\n`);

  it('fails an unleased number of a project in 台账 (review 1 R1)', LIMIT, async () => {
    const r = await step(w, w.change({ [MAINT]: maintenance(['DD-299']) }));
    expect(r.failed).toBe(true);
    expect(problems(r.lines)).toEqual([expect.stringMatching(/^error: ledger-ref-unleased: DD-299 is new .*maintenance\/2026-12-07-findings\.md:4\)$/)]);
  });

  it('passes a number leased to that project', LIMIT, async () => {
    expect(problems((await step(w, w.change({ [MAINT]: maintenance(['DD-228']) }))).lines)).toEqual([]);
  });

  it('does not judge the numbers of a project in 影子', LIMIT, async () => {
    const r = await step(w, w.change({ [MAINT]: maintenance(['KD-999']) }));
    expect(problems(r.lines)).toEqual([]);
    expect(r.failed).toBe(false);
  });

  it('judges the references of a record whose project is in 台账 as an ordinary record’s (verification 1 L1, V3)', LIMIT, async () => {
    const text = record({ kind: 'maintenance', date: '2026-12-07', resolves: ['DD-226'] }, '# 维护记录\n\n处置 DD-226；见 KD-400。\n');
    expect(readRecord(SPEC, MAINT, readHead(text)!).project).toBe('koine');
    const r = await step(w, w.change({ [MAINT]: text }));
    expect(problems(r.lines)).toEqual([expect.stringMatching(/^error: ledger-ref-unknown: KD-400 is neither in the ledger nor at most the floor of KD \(300\).*:9\)$/)]);
  });
});

describe('maintenance records: an ADR number goes with the record’s project as the reconciler reads it (verification 1 M1, V2)', () => {
  const five = { koine: '台账', krepi: '台账', kalyx: '台账', kosmo: '台账', kyto: '台账' };
  const w = world(five, { ledger: [...LEDGER, lease('krepi', 'ADR', 101, 101)] });
  const MAINT = 'progress/history/maintenance/2026-12-07-findings.md';
  const text = (id: string, adr: string) => record({ kind: 'maintenance', date: '2026-12-07', findings: [id] }, `# 维护记录\n\n登记 ${id}；照 ${adr}。\n`);

  it('takes the reconciler’s project, koine for a record that only registers krepi’s KD-305', () => {
    expect(readRecord(SPEC, MAINT, readHead(text('KD-305', 'ADR-0100'))!).project).toBe('koine');
  });

  it('passes an ADR number leased to that project and fails one leased to another', LIMIT, async () => {
    expect(problems((await step(w, w.change({ [MAINT]: text('KD-305', 'ADR-0100') }))).lines)).toEqual([]);
    const r = await step(w, w.change({ [MAINT]: text('KD-306', 'ADR-0101') }));
    expect(problems(r.lines)).toEqual([expect.stringMatching(/^error: ledger-ref-other-project: ADR-0101 is new and leased to krepi \(seq 13\), not to koine /)]);
  });
});

describe('references (rows 38–40)', () => {
  const w = world({ koine: '台账', krepi: '影子' });

  it('passes numbers at most the floor or named by an event, of this project or another', LIMIT, async () => {
    const r = await step(w, w.change({ [NEW]: record({ resolves: ['DD-100', 'OD-D200'] }, '# 记录\n\n见 KD-17、KD-302 与 DD-226。\n') }));
    expect(problems(r.lines)).toEqual([]);
  });

  it('does not judge a number of a project without a row in the effectivity table: the ledger holds nothing of it (kamp until its cutover)', LIMIT, async () => {
    expect(leasedPrefixes(SPEC, p => p === 'koine')).toEqual(['DD', 'OD-D']);
    const cites = { [NEW]: record({}, '# 记录\n\n见 FD-09。\n') };
    expect(problems((await step(w, w.change(cites))).lines)).toEqual([]);
    const row = world({ koine: '台账', krino: '影子' }, { stages: { krino: '0.1' } });
    expect(problems((await step(row, row.change(cites))).lines)).toEqual([expect.stringMatching(/ledger-ref-[a-z]+: FD-09 /)]);
  });

  it('passes a number only an imported row holds, once the pages are pointer pages and no file at the first parent has it: it is not new (DD-516; koine/0.4/A05/T02)', LIMIT, async () => {
    /** The importer's fact of a row of `project`'s status page (its event names the project, not the number). */
    const row = (project: string, fact: string, id: string, o: Record<string, unknown>) =>
      ev('genesis', project, project, { fact, value: { id, page: `progress/projects/${project}-${STAGES[project]}.md`, ...o }, source: `koine@${'a'.repeat(40)}:progress/projects/${project}-${STAGES[project]}.md:9` }, { mode: 'derived', source: 'importer' });
    const cells = (id: string) => [id, '2026-12-05', 'OPEN', 'x', '（中）y', 'z', '—'];
    const l = world({ koine: '台账', krepi: '台账' }, { ledger: [...LEDGER,
      row('koine', 'finding.row', 'DD-180', { table: 'open', cells: cells('DD-180'), stage: 'koine/0.3', date: '2026-12-05', severity: '中', state: 'OPEN', origin: 'x', assignees: [] }),
      row('koine', 'decision.row', 'OD-D150', { table: 'decided', cells: ['OD-D150', '2026-12-05', '甲', '—'], date: '2026-12-05' }),
      row('krepi', 'finding.row', 'KD-120', { table: 'open', cells: cells('KD-120'), stage: 'krepi/0.1', date: '2026-12-05', severity: '中', state: 'OPEN', origin: 'x', assignees: [] }),
    ] });
    const r = await step(l, l.change({ [NEW]: record({ resolves: ['DD-180', 'OD-D150'] }, '# 记录\n\n见 KD-120。\n') }));
    expect(problems(r.lines)).toEqual([]);
    // one no row, event or file has is new still, at most the floor or not
    const other = await step(l, l.change({ [NEW]: record({}, '# 记录\n\n见 DD-181。\n') }));
    expect(problems(other.lines)).toEqual([expect.stringMatching(/^error: ledger-ref-unleased: DD-181 is new /)]);
  });

  it('reads an export that holds the tasks of a project founded after the first parent, whose key table has no row of it (koine/0.4/A05/T02)', LIMIT, async () => {
    const later = [...LEDGER, ev('cutover', 'kzeta', 'kzeta', { stage: '0.1', commit: 'a'.repeat(40), deadline: '2026-12-06' }), ev('wait.set', 'kzeta', 'kzeta/0.1/H00/T00', { reason: 'owner-decision', criteria: [] }), lease('koine', 'DD', 240, 244)];
    const w = world({ koine: '台账' }, { ledger: later });
    const r = await step(w, w.change({ [NEW]: record({ kind: 'batch', findings: ['DD-240'] }) }));
    expect([problems(r.lines), r.failed, r.refs.adrsNotRead]).toEqual([[], false, undefined]);
    // and with no project in 台账 at the first parent, where the branch is read for the ADR numbers alone
    const none = world({}, { ledger: later });
    expect((await readLedgerRefs(none.dir, none.change({ 'README.md': 'x\n' }))).adrsNotRead).toBeUndefined();
  });

  it('fails a number git holds that is neither in the ledger nor at most its floor, with the hint to run again', LIMIT, async () => {
    const r = await step(w, w.change({ [NEW]: record({}, '# 记录\n\n见 KD-400。\n') }));
    expect(problems(r.lines)).toEqual([expect.stringMatching(/^error: ledger-ref-unknown: KD-400 is neither in the ledger nor at most the floor of KD \(300\); the export read is at seq 12.*run the job again.*:7\)$/)]);
  });

  it('passes a pull request that backfills the head of a 0.1 record', LIMIT, async () => {
    const r = await step(w, w.change({ [OLD]: '---\nkind: batch\ndate: 2026-11-20\nfindings: [DD-12]\nresolves: [DD-15]\n---\n\n# 批次记录\n\n本批登记 DD-12，处置 DD-15。\n' }));
    expect(problems(r.lines)).toEqual([]);
    expect(r.failed).toBe(false);
  });
});

describe('the answers and commands a record cites (ADR-0122; koine/0.4/A02/T00 D4; row by row in tests/gate/record-references.test.ts)', () => {
  const T = 'koine/0.4/A02/T00', N = 'cmd-20270115T083012Z-1a2b3c4d', M = 'cmd-20270116T083012Z-2a2b3c4d', path = 'progress/history/koine/2027-01-16-a02-t00-batch3.md';
  const owner = (number: string, command: Record<string, unknown>) => ev('owner.command', 'koine', number, { command, digest: 'e'.repeat(64), key: 'k1' }, { source: 'signed', id: number });
  const head = (...commands: string[]) => record({ kind: 'batch', task: T, commands });

  it('the whole step: one the ledger holds passes, one it does not and one withdrawn fail; what a merged record cites is not judged again, nor when the record moves', LIMIT, async () => {
    const w = world({ koine: '台账' }, { ledger: [...LEDGER, owner(N, { kind: 'advance', target: { task: T }, body: {} }), owner(M, { kind: 'advance', target: { task: T }, body: {} }), owner('cmd-20270116T083100Z-3a2b3c4d', { kind: 'withdraw', target: { command: M }, body: {} })] });
    expect(problems((await step(w, w.change({ [path]: head(N) }))).lines)).toEqual([]);
    const bad = await step(w, w.change({ [path]: head(N, M), 'progress/history/kalyx/2027-01-16-x-plan-change.md': record({ kind: 'plan-change', answers: ['krepi-20270115T083012Z', 'krepi-544'] }) }));
    expect(bad.failed).toBe(true);
    expect(problems(bad.lines)).toEqual([
      expect.stringMatching(/^error: ledger-ref-answer: krepi-20270115T083012Z: .* the ledger holds none of this number; the export read is at seq 15.*\(progress\/history\/kalyx\/2027-01-16-x-plan-change\.md:3\)$/),
      `error: ledger-ref-command: ${M} was withdrawn (seq 15) (${path}:4)`,
    ]);
    const old = commitFiles(w.dir, { [path]: `${head(M)}\n第一段。\n第二段。\n` }, 'merged before', '2026-12-06T09:00:00Z');
    const later = commitFiles(w.dir, { [path]: `${head(M)}\n第一段。\n第二段。\n追加的一段。\n` }, 'appended', '2026-12-06T09:10:00Z');
    git(w.dir, 'mv', path, 'progress/history/koine/2027-01-16-moved.md');
    git(w.dir, 'commit', '-qm', 'moved');
    const moved = git(w.dir, 'rev-parse', 'HEAD').trim();
    expect([await step(w, old), await step(w, later), await step(w, moved)].map(r => problems(r.lines).length)).toEqual([1, 0, 0]);
  });
  it('a ledger without any event of the owner\'s: a record that cites none passes as before, and so does a transcribed answer (case 51)', LIMIT, async () => {
    const w = world({ koine: '台账' });
    expect(problems((await step(w, w.change({ [path]: record({ kind: 'batch', task: T, answers: ['koine-20261224T043638Z', 'krepi-544'] }) }))).lines)).toEqual([]);
    expect(problems((await step(w, w.change({ [path]: head(N) }))).lines)).toEqual([expect.stringMatching(/^error: ledger-ref-command: cmd-\S+ is no command of the ledger/)]);
  });
  it('without the branch nothing is looked up; without a key what is found is told only', LIMIT, async () => {
    const none = world({ koine: '台账' }, { ledger: null }), noKey = world({ koine: '台账' }, { keys: KEYS_NONE });
    expect(problems((await step(none, none.change({ [path]: head(N) }))).lines)).toEqual([]);
    const told = await step(noKey, noKey.change({ [path]: head(N) }));
    expect([told.failed, problems(told.lines)]).toEqual([false, [expect.stringMatching(/^info: ledger-ref-command: /)]]);
  });
});

describe('ADR numbers (rows 37, 43)', () => {
  const five = { koine: '台账', krepi: '台账', kalyx: '台账', kosmo: '台账', kyto: '台账' };

  it('are taken in git, not judged, while one of the five is not in 台账', LIMIT, async () => {
    const w = world({ koine: '台账' });
    const r = await step(w, w.change({ [NEW]: record({}, '# 记录\n\n照 ADR-0098。\n') }));
    expect(problems(r.lines)).toEqual([]);
    expect(r.refs.allLedger).toBe(false);
  });

  it('are new numbers once all five read 台账: leased passes, not leased fails; a reference at most the floor passes', LIMIT, async () => {
    const w = world(five, { ledger: [...LEDGER, floor('koine', 'ADR', 83)] });
    const r = await step(w, w.change({ [NEW]: record({}, '# 记录\n\n照 ADR-0100、ADR-0098 与 ADR-0076。\n') }));
    expect(r.refs.allLedger).toBe(true);
    expect(problems(r.lines)).toEqual([expect.stringMatching(/^error: ledger-ref-unleased: ADR-0098 is new .* lies in no lease of ADR/)]);
  });

  it('a reference above the floor the last cutover\'s import wrote must be in the ledger (OD-D301 question 4)', LIMIT, async () => {
    const low = world(five, { ledger: [...LEDGER, floor('koine', 'ADR', 70)] });
    const r = await step(low, low.change({ [NEW]: record({}, '# 记录\n\n照 ADR-0076。\n') }));
    expect(problems(r.lines)).toEqual([expect.stringMatching(/^error: ledger-ref-unknown: ADR-0076 is neither in the ledger nor at most the floor of ADR \(70\)/)]);
    const none = world(five);
    expect(problems((await step(none, none.change({ [NEW]: record({}, '# 记录\n\n照 ADR-0076。\n') }))).lines))
      .toEqual([expect.stringMatching(/^error: ledger-ref-unknown: ADR-0076 is neither in the ledger nor at most the floor of ADR \(0\)/)]);
  });

  it('an ADR file the change adds holds a number leased to a project of its YAML head; a voided one is the extractor\'s (OD-D301 question 3)', LIMIT, async () => {
    const w = world(five, { ledger: [...LEDGER, floor('koine', 'ADR', 83), lease('krepi', 'ADR', 101, 101)] });
    const adr = (n: string, projects: string[]) => ({ [`docs/decisions/${n}-x.md`]: `---\nkind: adr\ndate: 2026-12-07\nstatus: accepted\nprojects: [${projects.join(', ')}]\n---\n\n# ADR-${n}：x\n` });
    expect(problems((await step(w, w.change(adr('0100', ['kalyx', 'koine'])))).lines)).toEqual([]);
    expect(problems((await step(w, w.change(adr('0101', ['kalyx'])))).lines))
      .toEqual([expect.stringMatching(/^error: ledger-ref-other-project: ADR-0101 is new and leased to krepi \(seq 14\), not to kalyx .*docs\/decisions\/0101-x\.md:1\)$/)]);
    expect(problems((await step(w, w.change(adr('0102', ['koine'])))).lines))
      .toEqual([expect.stringMatching(/^error: ledger-ref-unleased: the new ADR file docs\/decisions\/0102-x\.md takes ADR-0102 and lies in no lease of ADR/)]);
    expect(problems((await step(w, w.change(adr('0099', ['koine'])))).lines)).toEqual([]);
    // Signed with a key the directory does not hold.
    const forged = world(five, { ledger: [...LEDGER, lease('koine', 'ADR', 103, 103, { key: OTHER })] });
    expect(problems((await step(forged, forged.change(adr('0103', ['koine'])))).lines))
      .toEqual([expect.stringMatching(/^error: ledger-ref-signature: ADR-0103: the signature of its lease/)]);
    // Before the five read 台账, ADR files take their numbers in git as now.
    const before = world({ koine: '台账' });
    expect(problems((await step(before, before.change(adr('0102', ['koine'])))).lines)).toEqual([]);
  });

  it('are judged while the five read 台账, whatever krino\'s row reads, and not once one of the five is rolled back (koine/0.3/A05/T11 D2; OD-D331, OD-D661)', LIMIT, async () => {
    const ledger = [...LEDGER, floor('koine', 'ADR', 83)];
    const read = async (rows: Record<string, string>) => {
      const w = world(rows, { ledger });
      const r = await step(w, w.change({
        [NEW]: record({}, '# 记录\n\n照 ADR-0100 与 ADR-0098。\n'),
        'docs/decisions/0102-x.md': '---\nkind: adr\ndate: 2026-12-07\nstatus: accepted\nprojects: [koine]\n---\n\n# ADR-0102：x\n',
      }));
      return [r.refs.allLedger, ...problems(r.lines).map(l => /^error: ([a-z-]+): .*?(ADR-\d{4}) (?:is new|and lies in no lease)/.exec(l)?.slice(1).join(' ') ?? l).sort()];
    };
    const judged = [true, 'ledger-ref-unleased ADR-0098', 'ledger-ref-unleased ADR-0102'];
    expect({ 'no row': await read(five), 影子: await read({ ...five, krino: '影子' }), 台账: await read({ ...five, krino: '台账' }), 已回退: await read({ ...five, krino: '已回退' }) })
      .toEqual({ 'no row': judged, 影子: judged, 台账: judged, 已回退: judged });
    expect(await read({ ...five, kalyx: '已回退', krino: '台账' })).toEqual([false]);
  });

  it('a founding pull request while six projects read 台账: its rows, its pointer page and the numbers from 01 its record and ADR hold pass, the ADR number leased by koine (koine/0.4/A05/T02 D2)', LIMIT, async () => {
    const rows = { ...five, krino: '台账' }, stages = { kzeta: '0.1' };
    const w = world(rows, { ledger: [...LEDGER, floor('koine', 'ADR', 83)] });
    const founding = (heads: string[]) => ({
      'docs/governance/metadata.md': METADATA.replace(/^\| `krino` \| krino \|.*$/m, l => `${l}\n| \`kzeta\` | kzeta | \`ZD\` | \`Z\` | \`H\` | \`[A-Z]{1}[0-9]{2}\` | 否 |`),
      'docs/governance/tracking.md': tracking({ ...rows, kzeta: '台账' }, stages),
      'progress/projects/kzeta-0.1.md': POINTERS['progress/projects/krino-0.1.md'].replaceAll('krino', 'kzeta'),
      'progress/history/kzeta/2026-12-06-founding.md': record({ kind: 'founding', date: '2026-12-06', projects: ['kzeta'], findings: ['ZD-01'], resolves: ['OD-Z01'], adrs: ['ADR-0100'] }, `# kzeta 立项\n\n登记了 ZD-01，决定见 OD-Z01。\n`),
      'docs/decisions/0100-kzeta-project.md': `---\nkind: adr\ndate: 2026-12-06\nstatus: accepted\nprojects: [${heads.join(', ')}]\nconcludes: [OD-Z01]\n---\n\n# ADR-0100：kzeta 立项\n`,
    });
    const r = await step(w, w.change(founding(['kzeta', 'koine'])));
    expect([[...r.refs.ledger.keys()].sort(), r.refs.allLedger, problems(r.lines), r.failed]).toEqual([['kalyx', 'koine', 'kosmo', 'krepi', 'krino', 'kyto'], true, [], false]);
    // what it still catches: an ADR that does not name the project its number is leased to, another project's pointer page
    expect(problems((await step(w, w.change(founding(['kzeta'])))).lines)).toEqual([expect.stringMatching(/^error: ledger-ref-other-project: ADR-0100 is new and leased to koine/)]);
    const PAGE = 'progress/projects/kosmo-0.1.md';
    const other = await step(w, w.change({ ...founding(['kzeta', 'koine']), [PAGE]: `${POINTERS[PAGE]}\n## 任务\n\nx\n` }));
    expect(problems(other.lines)).toEqual([expect.stringMatching(/^error: ledger-pointer-changed: the pointer page of kosmo /)]);
  });

  it('krino rolled back: its new ADR holds a number koine leased for it, its head naming koine too (koine/0.3/A05/T11 D2)', LIMIT, async () => {
    const w = world({ ...five, krino: '已回退' }, { ledger: [...LEDGER, floor('koine', 'ADR', 83)] });
    const adr = (n: string, projects: string[]) => ({ [`docs/decisions/${n}-x.md`]: `---\nkind: adr\ndate: 2026-12-07\nstatus: accepted\nprojects: [${projects.join(', ')}]\n---\n\n# ADR-${n}：x\n` });
    const r = await step(w, w.change(adr('0100', ['krino', 'koine'])));
    expect([r.refs.allLedger, r.failed, problems(r.lines)]).toEqual([true, false, []]);
    // without koine in the head the number is another project's; one nobody leased is refused
    expect(problems((await step(w, w.change(adr('0100', ['krino'])))).lines)).toEqual([expect.stringMatching(/^error: ledger-ref-other-project: ADR-0100 is new and leased to koine/)]);
    expect(problems((await step(w, w.change(adr('0102', ['krino', 'koine'])))).lines)).toEqual([expect.stringMatching(/^error: ledger-ref-unleased: the new ADR file/)]);
  });

  it('gives the voided ADR numbers and the leased ones to the extractor (DD-265)', LIMIT, async () => {
    const w = world({ koine: '台账' });
    const refs = await readLedgerRefs(w.dir, w.change({ 'README.md': 'x\n' }));
    expect(refs.voidAdrs).toEqual([99]);
    expect(refs.leasedAdrs).toEqual([100]);
    expect(ledgerAdrArgs(refs)).toEqual(['--void-adr', '0099', '--leased-adr', '0100']);
  });

  it('reads them whenever the branch reads, whatever the effectivity table says; says why when it does not (DD-266)', LIMIT, async () => {
    // no row, 影子, and every project rolled back (the last one in 台账 too): the same numbers as in 台账
    for (const rows of [{}, { koine: '影子' }, { koine: '已回退', krepi: '已回退', kalyx: '已回退', kosmo: '已回退', kyto: '已回退' }] as Record<string, string>[]) {
      const w = world(rows);
      const refs = await readLedgerRefs(w.dir, w.change({ 'README.md': 'x\n' }));
      expect([refs.ledger.size, refs.voidAdrs, refs.leasedAdrs, refs.adrsNotRead], JSON.stringify(rows)).toEqual([0, [99], [100], undefined]);
    }
    // no branch: none read, and why
    const none = world({}, { ledger: null });
    const refs = await readLedgerRefs(none.dir, none.change({ 'README.md': 'x\n' }));
    expect([refs.voidAdrs, refs.leasedAdrs, refs.adrsNotRead]).toEqual([[], [], 'the ledger branch origin/ledger does not exist']);
  });

  it('says why when the branch loads and does not replay, and goes on (review 1 L4 of batch 5)', LIMIT, async () => {
    // an event the replay cannot apply (a batch opened on a subject that is no task): read on every run, no project in 台账
    const w = world({}, { ledger: [...LEDGER, ev('batch.open', 'koine', 'koine', { batch: 1 })] });
    const refs = await readLedgerRefs(w.dir, w.change({ 'README.md': 'x\n' }));
    expect([refs.voidAdrs, refs.leasedAdrs]).toEqual([[], []]);
    expect(refs.adrsNotRead).toMatch(/^origin\/ledger [0-9a-f]{8} does not replay: \S/);
  });
});

describe('pointer pages (rows 44, 45)', () => {
  const five = { koine: '台账', krepi: '台账', kalyx: '台账', kosmo: '台账', kyto: '台账' };
  const w = world(five);
  const edit = (path: string, from: string, to: string) => ({ [path]: POINTERS[path].replace(from, to) });

  it('fails a change to a pointer page outside its exception sections, a milestone page’s too', LIMIT, async () => {
    const r = await step(w, w.change({ ...edit('progress/projects/koine-0.3.md', '本节的内容在 atlas 台账。\n\n## 任务', '| koine/0.3/A05/T01 | IN PROGRESS | NOT RUN | x |\n\n## 任务'), ...edit('progress/projects/krepi-0.1-f00.md', '本页', '此页') }));
    expect(r.failed).toBe(true);
    expect(problems(r.lines)).toEqual([
      expect.stringMatching(/^error: ledger-pointer-changed: the pointer page of koine \(台账 at the first parent\) changes; .* \(progress\/projects\/koine-0\.3\.md:7\)$/),
      expect.stringMatching(/^error: ledger-pointer-changed: the pointer page of krepi .* changes outside ## 版本检查点 and the head line 每周运行; .*krepi-0\.1-f00\.md:3\)$/),
    ]);
  });

  it('passes the exception sections of each project (row 45)', LIMIT, async () => {
    const r = await step(w, w.change({
      'progress/projects/krepi-0.1.md': POINTERS['progress/projects/krepi-0.1.md'].replace('11-30 至 12-06', '12-07 至 12-13').replace('| v0.1.0-dev.1 | 未打 | — |', '| v0.1.0-dev.1 | v0.1.0-dev.1 | [记录](x.md) |'),
      ...edit('progress/projects/kalyx-0.2.md', '截至 2026-12-06 未触发', '已触发'),
      ...edit('progress/projects/kosmo-0.1.md', '| v0.1.0 | 未打 | — |', '| v0.1.0 | v0.1.0 | [记录](x.md) |'),
      ...edit('progress/projects/kyto-0.1.md', '| A | x | 1 | 在用 | — |', '| A | x | 2 | 在用 | — |'),
    }));
    expect(problems(r.lines)).toEqual([]);
    expect(r.failed).toBe(false);
  });

  it('krino’s is 版本检查点, no other section of its page (koine/0.3/A05/T11 D1 (iii), D3)', LIMIT, async () => {
    const six = world({ ...five, krino: '台账' });
    const PAGE = 'progress/projects/krino-0.1.md';
    const checkpoint = await step(six, six.change(edit(PAGE, '| v0.1.0-dev.1 | 未打 | — |', '| v0.1.0-dev.1 | v0.1.0-dev.1 | [记录](x.md) |')));
    expect(problems(checkpoint.lines)).toEqual([]);
    expect(checkpoint.failed).toBe(false);
    for (const [section, row, line] of [['任务', '| krino/0.1/H02/T01 | IN PROGRESS | NOT RUN | x |', 7], ['发现登记', '| FD-06 | 2026-12-23 | OPEN | x | y | z | — |', 17]] as const) {
      const other = await step(six, six.change(edit(PAGE, `## ${section}\n\n本节的内容在 atlas 台账。`, `## ${section}\n\n${row}`)));
      expect(problems(other.lines), section).toEqual([expect.stringMatching(new RegExp(`^error: ledger-pointer-changed: the pointer page of krino \\(台账 at the first parent\\) changes outside ## 版本检查点; .*krino-0\\.1\\.md:${line}\\)$`))]);
      expect(other.failed, section).toBe(true);
    }
  });

  it('(iii) a project founded later, which the code does not name, has 版本检查点 and no other section (koine/0.4/A05/T02 D1)', LIMIT, async () => {
    const seven = world({ ...five, kyklo: '台账' }, { stages: { kyklo: '0.1' } });
    const PAGE = 'progress/projects/kyklo-0.1.md';
    const checkpoint = await step(seven, seven.change(edit(PAGE, '| v0.1.0-dev.1 | 未打 | — |', '| v0.1.0-dev.1 | v0.1.0-dev.1 | [记录](x.md) |')));
    expect(problems(checkpoint.lines)).toEqual([]);
    expect(checkpoint.failed).toBe(false);
    const other = await step(seven, seven.change(edit(PAGE, '## 任务\n\n本节的内容在 atlas 台账。', '## 任务\n\n| kyklo/0.1/F00/T00 | IN PROGRESS | NOT RUN | x |')));
    expect(problems(other.lines)).toEqual([expect.stringMatching(/^error: ledger-pointer-changed: the pointer page of kyklo \(台账 at the first parent\) changes outside ## 版本检查点; .*kyklo-0\.1\.md:7\)$/)]);
    expect(other.failed).toBe(true);
  });

  it('passes a rollback and a new stage, which change the project’s row', LIMIT, async () => {
    const back = await step(w, w.change({ 'docs/governance/tracking.md': tracking({ ...five, koine: '已回退' }), 'progress/projects/koine-0.3.md': '# koine 0.3 阶段：当前状态\n\n## 任务\n\n| ID | 工作状态 | 验证结果 | 说明 |\n' }));
    expect(problems(back.lines)).toEqual([]);
    const stage = await step(w, w.change({ 'docs/governance/tracking.md': tracking(five, { kyto: '0.2' }), 'progress/projects/kyto-0.1.md': '# kyto 0.1：已关闭\n' }));
    expect(problems(stage.lines)).toEqual([]);
  });

  it('reads the exception sections up to the next heading of depth 2, a heading kept', () => {
    const page = '# k\n\n- 每周运行：a\n\n## 版本检查点\n\nx\n\n### 子节\n\ny\n\n## 任务\n\nz\n';
    expect(outsideExceptions(page, 'krepi').map(l => l.text)).toEqual(['# k', '', '\u0000exception line', '', '## 版本检查点', '\u0000exception section', '## 任务', '', 'z', '']);
    expect(pointerChange(page, page.replace('## 版本检查点', '## 检查点'), 'krepi')).toBe(5);
    expect(pointerChange(page, page.replace('y\n', 'w\n'), 'krepi')).toBeUndefined();
    expect(pointerChange(page, page.replace('y\n', 'w\n'), 'koine')).toBe(11);
    expect(pointerChange(page, undefined, 'krepi')).toBe(0);
    expect(Object.keys(POINTER_EXCEPTIONS).sort()).toEqual(['koine', 'krepi', 'kyto']);
    // a project the table does not name (kalyx, kosmo, krino, kamp, one founded later) has 版本检查点 alone
    for (const p of ['kalyx', 'kosmo', 'krino', 'kamp', 'kyklo']) expect([pointerChange(page, page.replace('y\n', 'w\n'), p), pointerChange(page, page.replace('z\n', 'w\n'), p)]).toEqual([undefined, 15]);
  });
});

describe('without the branch or a key (row 47)', () => {
  it('reports info only without the ledger branch, the pointer pages still read', LIMIT, async () => {
    const w = world({ koine: '台账' }, { ledger: null });
    const r = await step(w, w.change({ [NEW]: record({ findings: ['DD-299'] }), 'progress/projects/koine-0.3.md': '# rewritten\n' }));
    expect(r.failed).toBe(false);
    expect(r.lines).toContain('info: ledger references: the ledger branch origin/ledger does not exist; numbers are not read, and the step reports info only');
    expect(problems(r.lines)).toEqual([expect.stringMatching(/^info: ledger-pointer-changed: /)]);
  });

  it('reports info only without the key directory at the first parent', LIMIT, async () => {
    const w = world({ koine: '台账' }, { keys: {} });
    const r = await step(w, w.change({ [NEW]: record({ findings: ['DD-299'] }) }));
    expect(r.failed).toBe(false);
    expect(r.lines).toContain('info: ledger references: atlas/ledger/keys is not at the first parent ' + w.base.slice(0, 8) + '; the step reports info only');
    expect(problems(r.lines)).toEqual([expect.stringMatching(/^info: ledger-ref-unleased: DD-299 /)]);
  });

  it('reports a key directory that does not load as info when the ledger branch is missing too (verification 1 L2, V1)', LIMIT, async () => {
    const w = world({ koine: '台账' }, { ledger: null, keys: { 'atlas/ledger/keys/keys.tsv': 'key\tfirst\n' } });
    const r = await step(w, w.change({ [NEW]: record({ findings: ['DD-299'] }) }));
    expect(r.failed).toBe(false);
    expect(r.lines).toContain('info: ledger references: the ledger branch origin/ledger does not exist; numbers are not read, and the step reports info only');
    expect(r.lines).toContainEqual(expect.stringMatching(/^info: ledger-ref-keys: atlas\/ledger\/keys at the first parent [0-9a-f]{8} does not load: /));
  });

  it('fails on a key directory that does not load (review 1 M3)', LIMIT, async () => {
    const w = world({ koine: '台账' }, { keys: { 'atlas/ledger/keys/keys.tsv': 'key\tfirst\n' } });
    const r = await step(w, w.change({ [NEW]: record({ findings: ['DD-227'] }) }));
    expect(r.failed).toBe(true);
    expect(problems(r.lines)).toEqual([
      expect.stringMatching(/^error: ledger-ref-keys: atlas\/ledger\/keys at the first parent [0-9a-f]{8} does not load: keys\.tsv: the header is not key, first_seq, last_seq, note$/),
      expect.stringMatching(/^error: ledger-ref-signature: DD-227: no key of atlas\/ledger\/keys at the first parent covers seq 4/),
    ]);
  });

  it('reports info only without a key at the first parent', LIMIT, async () => {
    const w = world({ koine: '台账' }, { keys: KEYS_NONE });
    const r = await step(w, w.change({ [NEW]: record({ findings: ['DD-227', 'DD-299'] }) }));
    expect(r.failed).toBe(false);
    expect(problems(r.lines)).toEqual([
      expect.stringMatching(/^info: ledger-ref-signature: DD-227: no key of atlas\/ledger\/keys at the first parent covers seq 4/),
      expect.stringMatching(/^info: ledger-ref-unleased: DD-299 /),
    ]);
  });
});

describe('in npm run ci-extract (row 35)', () => {
  it('gives the extractor the voided ADR numbers, logs the step after the snapshots and fails the run on a problem', LIMIT, async () => {
    const w = world({ koine: '台账' });
    const register = 'code\tsource\tmessage\tfinding\tdate\n';
    const good = w.change({ 'extractor-warnings.tsv': register, [NEW]: record({ findings: ['DD-227'] }) });
    const bad = w.change({ 'extractor-warnings.tsv': register, 'progress/projects/koine-0.3.md': '# rewritten\n' });
    const run = async (rev: string) => {
      const calls: string[][] = [];
      const extract = async (argv: readonly string[]) => {
        calls.push([...argv]);
        const out = argv[argv.indexOf('--out') + 1];
        mkdirSync(out, { recursive: true });
        writeFileSync(join(out, 'core.json'), JSON.stringify({ schema: 1, generatedAt: '2026-12-06T12:00:00Z', repos: [], entities: [], edges: [], diagnostics: [] }));
        return 0;
      };
      const log: string[] = [];
      const spy = vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { log.push(a.join(' ')); });
      try {
        const code = await ciExtract(['--rev', rev, '--work', join(tmp.dir, `work-${rev.slice(0, 8)}`)], process.env, { checkout: w.dir, cloneUrl: k => join(tmp.dir, 'nowhere', k), extract });
        return { code, calls, log };
      } finally {
        spy.mockRestore();
      }
    };
    const ok = await run(good);
    expect(ok.calls[0].slice(-4)).toEqual(['--void-adr', '0099', '--leased-adr', '0100']);
    expect(ok.log).toContain('ci-extract: ADR numbers of the ledger: voided 0099; leased 0100');
    expect(ok.log).toContain('ci-extract: ledger references: 0 problem(s)');
    expect(ok.code).toBe(0);
    const no = await run(bad);
    expect(no.log.filter(l => l.startsWith('ci-extract: error: ledger-pointer-changed: '))).toHaveLength(1);
    expect(no.code).toBe(1);
  });
});

describe('in npm run sync at origin/main (the pusher\'s run) and from a working tree (DD-260)', () => {
  // Every leasing project in 台账, ADR-0008 leased to koine and voided in the ledger: main holds ADR-0001–ADR-0007 and
  // ADR-0009 (its second commit, so the step reads the table at its first parent as under the CI entry).
  const five = { koine: '台账', krepi: '台账', kalyx: '台账', kosmo: '台账', kyto: '台账' };
  const adrs = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 9].map(n => [`docs/decisions/${String(n).padStart(4, '0')}-x.md`, `# ADR-${String(n).padStart(4, '0')}：样例\n`]));
  const voided = () => {
    const w = world(five, { ledger: [floor('koine', 'DD', 224), lease('koine', 'ADR', 8, 8), ev('id.void', 'koine', 'ADR', { from: 8, to: 8 })] });
    const head = commitFiles(w.dir, adrs, 'adrs', '2026-12-06T13:00:00Z');
    return { w, head };
  };

  it('reads the voided ADR numbers as the CI entry does, at the commit read; a run at --ref or given --void-adr or --leased-adr takes what it is given', LIMIT, async () => {
    const { w, head } = voided();
    const ctx: { build: GitRepo; buildHead: string; voidAdrs?: ReadonlySet<number>; leasedAdrs?: ReadonlySet<number> } = { build: new GitRepo(w.dir, 'casxi-build'), buildHead: head };
    try {
      expect((await readLedgerRefs(w.dir, head)).voidAdrs).toEqual([8]);
      expect(await readLedgerAdrs(ctx, { revs: {} })).toBe(`ADR numbers of the ledger, read as the CI entry reads them at ${head.slice(0, 7)}: voided 0008; leased none`);
      expect([[...ctx.voidAdrs!], ctx.leasedAdrs]).toEqual([[8], undefined]);
      const pinned: typeof ctx = { build: ctx.build, buildHead: head };
      expect(await readLedgerAdrs(pinned, { revs: { 'casxi-build': head } })).toBeUndefined();
      expect(await readLedgerAdrs(pinned, { revs: {}, voidAdrs: [99] })).toBeUndefined();
      expect(await readLedgerAdrs(pinned, { revs: {}, leasedAdrs: [99] })).toBeUndefined();
      expect([pinned.voidAdrs, pinned.leasedAdrs]).toEqual([undefined, undefined]);
      // ATLAS_LEDGER_REF names the export read, as for the rest of the run (0.3's DD-412): one from before the void
      const before8 = chain([floor('koine', 'DD', 224), lease('koine', 'ADR', 8, 8)]), last = before8.at(-1)!;
      commitBranch(w.dir, {
        'events/2026-12-06.jsonl': before8.map(e => `${jcs(e)}\n`).join(''),
        'HEAD.json': `${jcs({ seq: last.seq, hash: last.hash, reconciled_through: 0, exported_at: '2026-12-06T09:00:30Z' })}\n`,
      }, '2026-12-06T09:00:30Z', 'before-the-void');
      const named: typeof ctx = { build: ctx.build, buildHead: head };
      expect(await readLedgerAdrs(named, { revs: {} }, { ATLAS_LEDGER_REF: 'before-the-void' })).toMatch(/: voided none; leased 0008$/);
      expect([named.voidAdrs, [...named.leasedAdrs!]]).toEqual([undefined, [8]]);
      expect(await readLedgerAdrs({ build: ctx.build, buildHead: head }, { revs: {} }, { ATLAS_LEDGER_REF: 'no-such-ref' })).toMatch(/: not read \(the ledger branch no-such-ref does not exist\)$/);
      // before any project reads 台账 there are none to read, and the run says so (DD-266: read whatever the table says)
      const before = world({ koine: '影子' }, { ledger: [floor('koine', 'DD', 224)] });
      const at = commitFiles(before.dir, adrs, 'adrs', '2026-12-06T13:00:00Z');
      const none: typeof ctx = { build: new GitRepo(before.dir, 'casxi-build'), buildHead: at };
      expect(await readLedgerAdrs(none, { revs: {} })).toMatch(/: voided none; leased none$/);
      expect(none.voidAdrs).toBeUndefined();
      none.build.close();
      // no ledger branch: it says that none were read, and why (DD-266)
      const nowhere = world({ koine: '影子' }, { ledger: null });
      const there = commitFiles(nowhere.dir, adrs, 'adrs', '2026-12-06T13:00:00Z');
      const unread: typeof ctx = { build: new GitRepo(nowhere.dir, 'casxi-build'), buildHead: there };
      expect(await readLedgerAdrs(unread, { revs: {} })).toMatch(/: not read \(the ledger branch origin\/ledger does not exist\)$/);
      unread.build.close();
    } finally {
      ctx.build.close();
    }
  });

  /** `npm run sync` on the world `w` as the pusher runs it (casxi-build at origin/main, here main) or in a working tree of it. */
  let runs = 0;
  function bundle(w: World) {
    const repos = join(tmp.dir, `sync-repos-${++runs}`);
    mkdirSync(repos, { recursive: true });
    symlinkSync(w.dir, join(repos, 'casxi-build'), 'dir');
    const wt = join(tmp.dir, `sync-wt-${runs}`);
    git(w.dir, 'worktree', 'add', '--quiet', '--detach', wt, 'main');
    const numbering = async (args: string[]) => {
      const out = join(tmp.dir, `sync-out-${++runs}`, 'data');
      const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
      try {
        await sync([...args, '--out', out], { ...process.env, CASXI_REPOS: repos, ATLAS_CACHE: 'off' });
        const lines = log.mock.calls.map(c => c.join(' ')).filter(l => /^(void )?ADR numbers/.test(l));
        const core = JSON.parse(readFileSync(join(out, 'core.json'), 'utf8')) as Core;
        return { lines, adr: core.diagnostics.filter(d => d.code === 'adr-numbering').map(d => d.message) };
      } finally {
        log.mockRestore();
        warn.mockRestore();
        error.mockRestore();
      }
    };
    return { numbering, wt };
  }

  it('the bundle has no adr-numbering for the voided number, at origin/main and in a working tree', { timeout: 300_000 }, async () => {
    const { w } = voided();
    const { numbering, wt } = bundle(w);
    // the pusher's run: casxi-build at origin/main (here main), no --ref
    expect(await numbering([])).toEqual({ lines: [expect.stringMatching(/: voided 0008; leased none$/)], adr: [] });
    // a working tree
    expect(await numbering(['--worktree', wt])).toEqual({ lines: [expect.stringMatching(/: voided 0008; leased none$/)], adr: [] });
  });

  it('nor for ADR numbers leased and not merged: after a rollback, merged out of order, leased and not used (DD-265)', { timeout: 300_000 }, async () => {
    // koine rolled back (OD-D331: back to git), the others in 台账; ADR-0008 leased to kalyx and not merged yet, ADR-0009
    // leased to koine and merged before it, ADR-0010 leased to krepi and not used (not voided until its stage closes)
    const w = world({ ...five, koine: '已回退' }, { ledger: [floor('koine', 'DD', 224), lease('kalyx', 'ADR', 8, 8), lease('koine', 'ADR', 9, 9), lease('krepi', 'ADR', 10, 10)] });
    commitFiles(w.dir, adrs, 'adrs', '2026-12-06T13:00:00Z');
    const { numbering, wt } = bundle(w);
    const read = { lines: [expect.stringMatching(/: voided none; leased 0008, 0009, 0010$/)], adr: [] };
    expect(await numbering([])).toEqual(read);
    expect(await numbering(['--worktree', wt])).toEqual(read);
  });

  it('nor after the last project in 台账 rolled back too; a run that reads none says so and why (DD-266)', { timeout: 300_000 }, async () => {
    const back = Object.fromEntries(Object.keys(five).map(p => [p, '已回退']));
    const w = world(back, { ledger: [floor('koine', 'DD', 224), lease('koine', 'ADR', 8, 8), ev('id.void', 'koine', 'ADR', { from: 8, to: 8 })] });
    commitFiles(w.dir, adrs, 'adrs', '2026-12-06T13:00:00Z');
    expect(await bundle(w).numbering([])).toEqual({ lines: [expect.stringMatching(/: voided 0008; leased none$/)], adr: [] });
    // without the ledger branch: not read, said so; the numbering then has its gap
    const nowhere = world(back, { ledger: null });
    commitFiles(nowhere.dir, adrs, 'adrs', '2026-12-06T13:00:00Z');
    expect(await bundle(nowhere).numbering([])).toEqual({
      lines: [expect.stringMatching(/: not read \(the ledger branch origin\/ledger does not exist\)$/)],
      adr: ['ADR numbers must be unique and contiguous from 0001 (gap at 0008)'],
    });
  });

  it('but an ADR file on the voided number passes the step and is adr-numbering, naming the number (DD-272, OD-D345)', { timeout: 300_000 }, async () => {
    const { w } = voided();
    const reuse = commitFiles(w.dir, { 'docs/decisions/0008-x.md': '# ADR-0008：样例\n' }, 'adr 0008', '2026-12-06T14:00:00Z');
    expect(problems((await step(w, reuse)).lines)).toEqual([]);
    const { numbering, wt } = bundle(w);
    const read = { lines: [expect.stringMatching(/: voided 0008; leased none$/)], adr: ['ADR-0008: 0008 is voided in the ledger, and a voided ADR number is never given again (ADR-0076 decision 7)'] };
    expect(await numbering([])).toEqual(read);
    expect(await numbering(['--worktree', wt])).toEqual(read);
  });
});
