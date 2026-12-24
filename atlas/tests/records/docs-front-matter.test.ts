// sources/front-matter.ts on the research, architecture, governance and product pages (ADR-0057): lifecycle and
// successor, the place of research, the lead's date line and snapshot commits, and the codes of a target research
// domain document against its body and its group's code table (koine/0.3/A01/T00 batch 2: scripts/test_check_metadata.py's
// FourKindChecks that moved here; DD-149, DD-158).

import { describe, expect, it } from 'vitest';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { parseTableSpec, withTableSpec } from '../../extractor/lib/spec.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';
import { check, ctx, messages } from './front-matter-harness.ts';

const KREPI_CODES = `# krepi 目标全集：代码目录

## 代码目录

### KO 内核对象

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [KO01](../docs/research/krepi-target/ko-objects.md#ko01-对象接入) | 对象接入 | 0.2 |
| [KO02](../docs/research/krepi-target/ko-objects.md#ko02-线程对象) | 线程对象 | 0.2 |

## 拆分的代码

| 代码 | 名称 | 各部分的落点 |
| --- | --- | --- |
| KO03 | 不在代码目录一节中的行不是代码表 | 0.2：甲 |
`;

const KOSMO_SCOPE = `# kosmo 目标全集

## 代码目录

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [C01](../docs/research/kosmo-target/c-controls.md#c01-基础控件集) | 基础控件集 | 0.1 |
`;

const KO = 'docs/research/krepi-target/ko-objects.md';
const KO_FRONT = 'kind: research\ndate: 2026-11-16\nbaseline: [krepi@ab35317, casxi-build@d09ad4e]\ncodes: [KO01, KO02]\n';
const KO_LEAD = '整理日期：2026-11-16（America/Los_Angeles）。实现现状依据 krepi 的 `main@ab35317` 与 `casxi-build@d09ad4e`，'
  + '引文按 `casxi-build@c7bdb98:plans/kyto.md:55` 核对。本文是候选研究。';
const KO_SECTIONS = ['KO01 对象接入', 'KO02 线程对象'];
const CAS = 'docs/research/cas-target/j-optimization.md';
const CAS_FRONT = 'kind: research\ndate: 2026-10-13\nbaseline: [casxi-cas@d87d2bc5]\ncodes: [J1, J2]\n';
const CAS_LEAD = '整理日期：2026-10-13（America/Los_Angeles）。本文是候选研究。实现现状依据 `casxi-cas` 的 `main@d87d2bc5`。';
const CAS_SECTIONS = ['J1 约束非线性规划', 'J2 无导数与大规模'];

function research(front: string | undefined, lead = KO_LEAD, sections: readonly string[] = KO_SECTIONS, title = '# krepi 目标域 KO：对象'): string {
  const head = front !== undefined ? `---\n${front}---\n\n` : '';
  const body = sections.map(s => `### ${s}\n\n甲。\n\n`).join('');
  // A heading in a code fence is not a code section.
  return `${head}${title}\n\n${lead}\n\n## 子功能\n\n${body}\`\`\`text\n### KO09 围栏中的标题\n\`\`\`\n`;
}

function page(front: string | undefined, title = '# 页'): string {
  const head = front !== undefined ? `---\n${front}---\n\n` : '';
  return `${head}${title}\n\n本页写甲。依据 \`kalyx@f9ca441\`。\n\n## 乙\n\n丙。\n`;
}

/** The repository of FourKindChecks: the code tables of krepi and kosmo. */
const tables = { 'plans/krepi-target-codes.md': KREPI_CODES, 'plans/kosmo-target-scope.md': KOSMO_SCOPE };
const run = (files: Record<string, string | undefined>) => messages({ ...tables, ...files });
const accepted = (files: Record<string, string | undefined>) => expect(run(files)).toEqual([]);
const rejected = (files: Record<string, string | undefined>, fragment: string) => {
  const found = run(files);
  expect(found.some(m => m.includes(fragment)), `${fragment}\n${found.join('\n')}`).toBe(true);
};

describe('the four kinds', () => {
  it('valid blocks of the four kinds', () => {
    accepted({
      [KO]: research(KO_FRONT),
      [CAS]: research(CAS_FRONT, CAS_LEAD, CAS_SECTIONS, '# CAS 目标域 J：优化'),
      'docs/research/krepi-target-foundations.md': research('kind: research\ndate: 2026-11-16\nbaseline: [krepi@ab35317, casxi-build@d09ad4e]\n', KO_LEAD, [], '# krepi 目标研究：共用约定'),
      'docs/research/kernel-notes.md': research('kind: research\ndate: 2026-10-20\nprojects: [krepi]\n', '研究日期：2026-10-20。', [], '# 内核笔记'),
      'docs/architecture/smp.md': page('kind: architecture\nprojects: [krepi]\nlifecycle: legacy\nsuccessor: [krepi:docs/conventions/smp.md]\n'),
      'docs/governance/rules.md': page('kind: governance\nprojects: [krepi, kalyx, kosmo, kyto]\n'),
      'docs/product/capabilities.md': page('kind: product\nprojects: [krepi, kalyx]\n'),
    });
  });

  it('date line in utc or missing', () => {
    accepted({ [KO]: research(KO_FRONT.replace('2026-11-16', '2026-11-15'), KO_LEAD.replace('2026-11-16（America/Los_Angeles）', '2026-11-15（UTC）')) });
    accepted({ [KO]: research(KO_FRONT, KO_LEAD.replace('整理日期：2026-11-16（America/Los_Angeles）。', '')) });
    rejected({ [KO]: research(KO_FRONT.replace('2026-11-16', '2026-11-17')) }, `doc-front-matter-value ${KO}:1: date 2026-11-17 differs from the date line (2026-11-16)`);
  });

  it('baseline holds the snapshot commits of the lead', () => {
    for (const [front, fragment] of [
      [KO_FRONT.replace(', casxi-build@d09ad4e', ''), 'baseline lacks the snapshot commits of the lead: d09ad4e'],
      [KO_FRONT.replace('d09ad4e]', 'd09ad4e, kosmo@1234567]'), 'baseline lists 1234567, not a snapshot commit'],
      // A quotation repo@commit:path stays in the text (ADR-0057 decision 9).
      [KO_FRONT.replace('d09ad4e]', 'd09ad4e, casxi-build@c7bdb98]'), 'baseline lists c7bdb98, not a snapshot'],
      [KO_FRONT.replace('krepi@ab35317', 'krepi:ab35317'), 'is not a commit reference'],
      [KO_FRONT.replace('baseline: [krepi@ab35317, casxi-build@d09ad4e]\n', ''), 'missing baseline: the lead names the snapshot commits ab35317, d09ad4e'],
    ]) rejected({ [KO]: research(front) }, fragment);
    // Without commits in the lead there is no baseline.
    rejected({ [KO]: research(KO_FRONT, '整理日期：2026-11-16（America/Los_Angeles）。本文是候选研究。') }, 'baseline lists ab35317, d09ad4e');
  });

  it('successor goes with legacy', () => {
    const legacy = 'kind: architecture\nprojects: [krepi]\nlifecycle: legacy\n';
    for (const [front, fragment] of [
      [legacy, 'a legacy document names its successors in successor'],
      ['kind: architecture\nprojects: [krepi]\nsuccessor: [KD-12]\n', 'successor is given only with lifecycle: legacy'],
      [`${legacy}successor: [docs/missing.md]\n`, "'docs/missing.md' is neither a document"],
      [`${legacy}successor: [krepi/0.1/F00/T09]\n`, 'undefined krepi stage ID krepi/0.1/F00/T09'],
      [`${legacy}successor: [koine:docs/governance/documents.md]\n`, 'write files of this repository as repository paths'],
    ]) {
      rejected({ 'docs/architecture/a.md': page(front) }, fragment);
      expect(check({ ...tables, 'docs/architecture/a.md': page(front) }).map(d => d.code)).toEqual(['doc-front-matter-value']);
    }
  });

  it('successor takes the finding prefixes of the project key table, ED and DS too', () => {
    // A difference from scripts/check_metadata.py, which knew KD, CD, UD, MD and DD only (port map row 29).
    accepted({ 'docs/architecture/a.md': page('kind: architecture\nprojects: [krepi]\nlifecycle: legacy\nsuccessor: [DS-12, ED-05, KD-12]\n') });
    rejected({ 'docs/architecture/a.md': page('kind: architecture\nprojects: [krepi]\nlifecycle: legacy\nsuccessor: [XD-12]\n') }, "'XD-12' is neither a document");
  });

  it('successor forms', () => {
    accepted({
      'archive/docs/proposals/moved.md': '---\nkind: proposal\nstatus: superseded\ndecided_by: [ADR-0001]\n---\n\n# 甲\n',
      'docs/governance/documents.md': '---\nkind: governance\nprojects: [build, koine]\n---\n\n# 文档类别与生命周期\n',
      'docs/architecture/a.md': page('kind: architecture\nprojects: [krepi]\nlifecycle: legacy\nsuccessor: [krepi:docs/conventions/smp.md, '
        + 'krepi@abcdef0:docs/security.md, KD-12, krepi/0.1/F00/T01, docs/proposals/moved.md, docs/governance/documents.md]\n'),
    });
  });

  it('frozen material carries no front matter', () => {
    for (const path of ['docs/governance/cas-proof.md', 'docs/research/cas-optimization.md', 'archive/docs/research/cas-optimization.md']) {
      accepted({ [path]: '# 冻结\n' });
      rejected({ [path]: page('kind: governance\nprojects: [cas]\n') }, `front-matter-place ${path}: frozen material carries no front matter`);
    }
  });

  it('every file of the four kinds requires front matter', () => {
    const missing = ['docs/architecture/old.md', 'docs/governance/rules.md', 'docs/product/p.md', 'docs/research/kernel-notes.md', 'docs/research/kosmo-target/c-controls.md'];
    const found = run({ ...Object.fromEntries(missing.map(p => [p, page(undefined)])), 'docs/governance/cas-proof.md': page(undefined), 'archive/docs/research/cas-optimization.md': page(undefined) });
    expect(found.sort()).toEqual(missing.map(p => `front-matter-required ${p}: missing front matter (ADR-0057; see docs/governance/metadata.md#哪里必需)`));
  });

  it('old files with front matter are checked', () => {
    rejected({ [KO]: research(KO_FRONT.replace('codes: [KO01, KO02]', 'codes: [KO01]')) }, 'the code section KO02 is not listed in codes');
  });

  it('lifecycle is written only when it differs from the default', () => {
    rejected({ 'docs/research/kernel-notes.md': research('kind: research\ndate: 2026-11-16\nprojects: [krepi]\nlifecycle: reference\n', '研究日期：2026-11-16。', [], '# 笔记') },
      'lifecycle: reference is the default of the category research');
  });
});

describe('codes', () => {
  it('code missing from the code table', () => {
    rejected({ [KO]: research(KO_FRONT.replace('KO02]', 'KO02, KO03]'), KO_LEAD, [...KO_SECTIONS, 'KO03 新对象']) },
      `research-code-unmatched ${KO}:1: codes: KO03 is missing from the code table of krepi (plans/krepi-target-codes.md#代码目录)`);
  });

  it('code table entry pointing elsewhere', () => {
    for (const [link, fragment] of [['ko-other.md#ko02-线程对象', 'links docs/research/krepi-target/ko-other.md#ko02-线程对象'],
      ['ko-objects.md#ko01-对象接入', 'links docs/research/krepi-target/ko-objects.md#ko01-对象接入']]) {
      rejected({ [KO]: research(KO_FRONT), 'plans/krepi-target-codes.md': KREPI_CODES.replace('ko-objects.md#ko02-线程对象', link) },
        `codes: the code table entry of KO02 (plans/krepi-target-codes.md:10) ${fragment}, not the section KO02 of this document`);
    }
    rejected({ [KO]: research(KO_FRONT), 'plans/krepi-target-codes.md': KREPI_CODES.replace('| 线程对象 | 0.2 |\n', '| 线程对象 | 0.2 |\n| [KO02](../docs/research/krepi-target/ko-objects.md#ko02-线程对象) | 重复 | 0.2 |\n') },
      'codes: the code table of krepi lists KO02 2 times');
  });

  it('code section not listed', () => {
    const found = run({ [KO]: research(KO_FRONT.replace('codes: [KO01, KO02]', 'codes: [KO01]')) });
    expect(found).toContain(`research-code-unmatched ${KO}:18: the code section KO02 is not listed in codes`);
    expect(found).toContain(`research-code-unmatched ${KO}:1: the code table of krepi (plans/krepi-target-codes.md:10) links KO02 to this document, but codes does not list it`);
  });

  it('codes follow the body', () => {
    rejected({ [KO]: research(KO_FRONT, KO_LEAD, ['KO01 对象接入']) }, 'codes lists KO02, but the body has no code section KO02');
    rejected({ [KO]: research(KO_FRONT.replace('[KO01, KO02]', '[KO02, KO01]')) }, 'codes are listed in the order of the code sections: KO01, KO02');
    rejected({ [KO]: research(KO_FRONT, KO_LEAD, [...KO_SECTIONS, 'KO02 线程对象']) }, 'the body has a second code section KO02');
    // A code has the shapes of its project's row in the project key table (DD-149): krepi's [A-Z]{2}[0-9]{2}.
    for (const value of ['ko01', 'KO-1', 'KOB01', 'KO001', 'KO1']) rejected({ [KO]: research(KO_FRONT.replace('[KO01, KO02]', `[KO01, KO02, ${value}]`)) }, `codes: '${value}' is not a code`);
  });

  it('codes of two projects', () => {
    rejected({ [KO]: research(KO_FRONT.replace('KO02]', 'KO02, C01]'), KO_LEAD, [...KO_SECTIONS, 'C01 基础控件集']) },
      `doc-front-matter-value ${KO}:1: codes: 'C01' is not a code of krepi (the code shapes of the project key table); C01 is a code of kosmo, and a document lists the codes of its own group`);
  });

  it('codes only in domain documents', () => {
    rejected({ [KO]: research(KO_FRONT.replace('codes: [KO01, KO02]\n', '')) }, `${KO}:1: missing keys for a domain document of a target group: codes`);
    for (const [path, extra] of [['docs/research/krepi-target-foundations.md', ''], ['docs/research/kernel-notes.md', 'projects: [krepi]\n']]) {
      rejected({ [path]: research(KO_FRONT + extra) }, 'codes is used only in the domain documents of the target groups');
    }
    rejected({ 'docs/research/kalyx-target/x.md': research(KO_FRONT) }, 'docs/research/kalyx-target/ is not a target group directory');
  });

  it('cas codes follow the body only', () => {
    // The CAS target research has no code table; its codes are compared with its body (ADR-0057 decision 7).
    const cas = (front: string, sections = CAS_SECTIONS) => research(front, CAS_LEAD, sections, '# CAS 目标域 J：优化');
    accepted({ [CAS]: cas(CAS_FRONT) });
    rejected({ [CAS]: cas(CAS_FRONT.replace('[J1, J2]', '[J1, J2, J3]')) }, 'codes lists J3, but the body has no code section J3');
    rejected({ [CAS]: cas(CAS_FRONT.replace('[J1, J2]', '[J1, J2, A1]'), [...CAS_SECTIONS, 'A1 初等函数补全']) }, "codes: A1 is not a code of this document's domain J");
  });

  it('reads a group\'s code table where the group table links it, whatever other page exists (DD-158)', () => {
    // No plans/krepi-target-scope.md: the krepi code table is still read and the codes checked against it.
    const found = check({ ...tables, [KO]: research(KO_FRONT.replace('KO02]', 'KO02, KO03]'), KO_LEAD, [...KO_SECTIONS, 'KO03 新对象']) });
    expect(found.filter(d => d.code === 'research-code-unmatched').map(d => d.message)).toEqual([
      `${KO}:1: codes: KO03 is missing from the code table of krepi (plans/krepi-target-codes.md#代码目录)`]);
  });
});

// The assertions of the four-kind tests that stay until batch 3, and the two Python tests of rules added to the page
// alone that moved whole (scripts/test_check_metadata.py; start record D5).
describe('assertions moved from the four-kind tests that stay until batch 3', () => {
  it('kind follows the category, research date and the four-kind template', () => {
    rejected({ 'docs/notes/x.md': research('kind: research\ndate: 2026-11-16\nprojects: [krepi]\n', KO_LEAD, []) }, 'front-matter-place docs/notes/x.md: front matter is used only in');
    rejected({ [KO]: research(KO_FRONT.replace('date: 2026-11-16', 'date: "2026-11"')) }, 'date must be an unquoted date');
    const placeholder = 'kind: research\ndate: "待填写"\nbaseline: ["待填写"]\ncodes: ["待填写"]\n';
    rejected({ 'templates/document.md': page(placeholder.replace('date: "待填写"', 'date: 2026-11-20'), '# 待填写') }, "'2026-11-20'");
    rejected({ 'templates/document.md': page(placeholder.replace('baseline: ["待填写"]', 'baseline: [krepi@abcdef0]'), '# 待填写') }, "'krepi@abcdef0'");
  });

  it('lifecycle is written only when it differs from the default', () => {
    rejected({ 'docs/research/kernel-notes.md': research('kind: research\ndate: 2026-11-16\nprojects: [krepi]\nlifecycle: reference\n', '整理日期：2026-11-16。', []) },
      'lifecycle: reference is the default of the category research');
    rejected({ 'docs/architecture/a.md': research('kind: architecture\nprojects: [krepi]\nlifecycle: active\n', '整理日期：2026-11-16。', []) },
      'lifecycle: active is the default of the category architecture');
    for (const value of ['frozen', 'archived', 'retired']) {
      rejected({ 'docs/architecture/a.md': page(`kind: architecture\nprojects: [krepi]\nlifecycle: ${value}\n`) }, `lifecycle: '${value}' is not one of active, reference, legacy`);
    }
    accepted({ 'docs/architecture/a.md': page('kind: architecture\nprojects: [krepi]\nlifecycle: reference\n') });
  });

  it('projects', () => {
    rejected({ 'docs/product/p.md': page('kind: product\nprojects: [nobody]\n') }, "'nobody' is not one of");
    rejected({ [KO]: research(`${KO_FRONT}projects: [krepi]\n`) }, 'the directory gives the project of target research');
    rejected({ 'docs/research/krepi-target-foundations.md': research('kind: research\ndate: 2026-11-16\nbaseline: [krepi@ab35317, casxi-build@d09ad4e]\nprojects: [krepi]\n', KO_LEAD, []) },
      'the directory gives the project of target research');
    rejected({ 'docs/research/kernel-notes.md': research('kind: research\ndate: 2026-11-16\nbaseline: [krepi@ab35317, casxi-build@d09ad4e]\n', KO_LEAD, []) },
      'missing keys for topical research: projects');
  });

  it('values added to the page alone are known', () => {
    const files = {
      'docs/decisions/0002-second.md': `---\nkind: adr\ndate: 2026-11-20\nstatus: deferred\nprojects: [build, kodex]\n---\n\n# ADR-0002：第 2 份\n\n- 日期：2026-11-20（America/Los_Angeles）。\n`,
      'docs/architecture/a.md': page('kind: architecture\nprojects: [krepi]\nlifecycle: retired\n'),
      'progress/history/krepi/2026-11-20-f00-t01-batch1.md': `---\nkind: batch\ndate: 2026-11-20\ntask: krepi/0.1/F00/T01\nbatch: 1\ncriteria_checked: [D1]\nprs: [kodex#3]\n---\n\n本批勾选：D1\n\n# 批次记录\n`,
    };
    expect(run(files).map(m => /: '([^']+)' is not/.exec(m)?.[1]).sort()).toEqual(['deferred', 'kodex', 'kodex#3', 'retired']);
    const edited = [
      ['`superseded` 或 `partially-superseded`；', '`superseded`、`partially-superseded` 或 `deferred`；'],
      ['| `cas` | CAS（已冻结） | — | — | — | — | — |\n', '| `cas` | CAS（已冻结） | — | — | — | — | — |\n| `kodex` | kodex | — | — | — | — | — |\n'],
      ['| `koine` | `casxi-lab/koine` | 协调仓库转移改名之后的 PR 与提交 |\n', '| `koine` | `casxi-lab/koine` | 协调仓库转移改名之后的 PR 与提交 |\n| `kodex` | `casxi-lab/kodex` | — |\n'],
      ['`active`、`reference` 或 `legacy`，', '`active`、`reference`、`legacy` 或 `retired`，'],
    ].reduce((t, [from, to]) => {
      expect(t).toContain(from);
      return t.replace(from, to);
    }, SPEC_PAGE_TEXT);
    const spec = parseTableSpec(edited, ctx).spec;
    const rules = withTableSpec(spec, () => parseMetadataRules(edited, ctx).rules);
    expect(check({ ...tables, ...files }, { rules, spec })).toEqual([]);
  });

  it('a group added to the page alone is known, with its code shape (DD-149)', () => {
    const path = 'docs/research/kamp-target/ka-apps.md';
    const doc = research(KO_FRONT.replace('codes: [KO01, KO02]', 'codes: [KA01]'), KO_LEAD, ['KA01 应用']);
    rejected({ [path]: doc }, 'docs/research/kamp-target/ is not a target group directory');
    const edited = SPEC_PAGE_TEXT
      .replace('| `docs/research/cas-target/` |', '| `docs/research/kamp-target/` | `kamp` | [kamp 代码](../../plans/kamp-codes.md#代码) |\n| `docs/research/cas-target/` |')
      .replace('| `kamp` | kamp | — | — | — | — | — |', '| `kamp` | kamp | — | — | — | `[A-Z]{2}[0-9]{2}` | — |');
    const spec = parseTableSpec(edited, ctx).spec;
    const rules = withTableSpec(spec, () => parseMetadataRules(edited, ctx).rules);
    const codes = (files: Record<string, string>) => check({ ...tables, ...files }, { rules, spec }).map(d => `${d.code} ${d.message}`);
    expect(codes({ [path]: doc })).toContain(`research-code-unmatched ${path}:1: codes: KA01 is missing from the code table of kamp (plans/kamp-codes.md#代码)`);
    expect(codes({ [path]: doc, 'plans/kamp-codes.md': '# kamp 代码\n\n## 代码\n\n| 代码 | 名称 |\n| --- | --- |\n| [KA01](../docs/research/kamp-target/ka-apps.md#ka01-应用) | 应用 |\n' })).toEqual([]);
  });
});

// koine/0.3/A01/T00 batch 3: the rest of FourKindChecks (scripts/test_check_metadata.py), the kinds and keys of the
// four kinds; the template is in templates.test.ts.
describe('kinds and keys of the four kinds', () => {
  it('kind follows the category', () => {
    rejected({ 'docs/research/x.md': page('kind: architecture\nprojects: [krepi]\n') }, "front-matter-kind docs/research/x.md:1: kind 'architecture' is not used here; expected research");
  });

  it('keys outside the field table', () => {
    rejected({ 'docs/architecture/a.md': page('kind: architecture\nprojects: [krepi]\ncodes: [KO01]\n') }, 'front-matter-key docs/architecture/a.md:1: unknown keys for kind architecture: codes');
    rejected({ 'docs/architecture/a.md': page('kind: architecture\nprojects: [krepi]\ndate: 2026-11-16\n') }, 'unknown keys for kind architecture: date');
    rejected({ [KO]: research(`${KO_FRONT}title: "对象"\nstatus: open\n`) }, 'unknown keys for kind research: status, title');
  });

  it('research date', () => {
    rejected({ [KO]: research(KO_FRONT.replace('date: 2026-11-16\n', '')) }, `front-matter-required ${KO}:1: missing keys for kind research: date`);
  });

  it('projects', () => {
    rejected({ 'docs/architecture/a.md': page('kind: architecture\n') }, 'front-matter-required docs/architecture/a.md:1: missing keys for kind architecture: projects');
  });
});
