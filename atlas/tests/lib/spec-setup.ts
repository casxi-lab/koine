// Setup of every test file (vitest.config.ts setupFiles): the table spec, the metadata rules and the
// identifier keys that parsers see outside an extractor run, read from tests/fixtures/lib/metadata.md
// (koine's docs/governance/metadata.md as koine@5de7af56 has it, koine/0.3/A01/T00 batch 1, before the
// ## 台账 section and T55–T60 of koine#886; tests/fixtures/sample-tree holds the same page), but for
// krino's row of the project key table: it has the finding prefix FD and the decision letter F, which
// the lease sizes need (ledger/spec-json.ts; koine/0.3/A05/T11 D1), and still no stream letter, so
// krino is not founded here. A run (extractor/main.ts buildBundle)
// reads its own from the repository it reads, and restores these after.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseMetadataRules, useMetadataRulesOutsideRuns } from '../../extractor/lib/metadata.ts';
import { parseTableSpec, useTableSpecOutsideRuns } from '../../extractor/lib/spec.ts';
import { vocab } from '../../extractor/lib/vocab.ts';
import { configureIds } from '../../shared/ids.ts';

/** The text of the fixture page. */
export const SPEC_PAGE_TEXT = readFileSync(new URL('../fixtures/lib/metadata.md', import.meta.url), 'utf8');

/**
 * The fixture page as an invented repository of the tests commits it: the work IDs of the five projects it names
 * (`koine/0.3/G00/T00`, ranges too) written with a full-width solidus after the project (`koine／0.3/G00/T00`), and its
 * links to other files written as their text. A run of the extractor checks every ID a document names against the
 * repository's stage plans (extractor/sources/stages.ts, koine/0.3/A01/T01) and every link against its files
 * (extractor/sources/links.ts, koine/0.3/A01/T02), and an invented repository has none of the stages and few of the
 * pages the page names. The spec read from it is that of SPEC_PAGE_TEXT, and so are the metadata rules but for the code
 * tables of the target research groups, which their links name (tests/lib/spec.test.ts); no invented repository has a
 * target research document. `withoutStageIds` and `withoutLinksOut` write a text so.
 */
export const withoutStageIds = (text: string) => text.replace(/(?<![0-9A-Za-z_])(krepi|kalyx|kosmo|kyto|koine)\/(?=\d+\.\d+\/[A-Z]\d{2})/g, '$1／');
export const withoutLinksOut = (text: string) => text.replace(/\[([^[\]]*)\]\((?!#|[A-Za-z][A-Za-z0-9+.-]*:)[^()\s]*\)/g, '$1');
export const SPEC_PAGE_IN_REPOS = withoutStageIds(withoutLinksOut(SPEC_PAGE_TEXT));

/**
 * docs/governance/documents.md as an invented repository commits it when a run on it must give no error: without the
 * page the document checks give the error documents-table (extractor/sources/documents.ts, koine/0.3/A01/T02 batch 2).
 * The category `governance` holds the pages `governance` (those with front matter of that kind: SPEC_PAGE_IN_REPOS
 * has it, and front matter outside the four kinds is an error once the page places documents), `all` every other file,
 * both active; the frozen list has the path rules `frozen` (none by default). The files are reached as koine's are,
 * through links from README.md: `readmeLinking`.
 */
export function documentsPageInRepos(opts: { governance?: readonly string[]; frozen?: readonly string[] } = {}): string {
  const rules = (paths: readonly string[]) => paths.map(f => `\`${f}\``).join('、');
  const governance = opts.governance ?? [], frozen = opts.frozen ?? [];
  return [
    '# 文档', '', '| 类别 | 名称 | 路径规则 | 不含 | 默认生命周期 |', '| --- | --- | --- | --- | --- |',
    ...(governance.length > 0 ? [`| \`governance\` | 治理 | ${rules(governance)} | — | \`active\` |`] : []),
    `| \`all\` | 全部 | \`**\` | ${governance.length > 0 ? rules(governance) : '—'} | \`active\` |`, '',
    '| 组 | 路径规则 | 依据 |', '| --- | --- | --- |', ...(frozen.length > 0 ? [`| 冻结 | ${rules(frozen)} | 测试 |`] : []), '',
  ].join('\n');
}
/**
 * The pages of the frozen IDs as an invented repository commits them when a run on it must give no error: without them
 * the checks koine/0.3/A01/T02 batch 3 moved from check-docs give one error each (system-plan-missing, catalog-ids for
 * either catalogue, adr-numbering), and without the lock of the frozen CAS files the check koine/0.3/A01/T03 batch 1
 * moved from it gives one (frozen-digest): the lock here (FROZEN_LOCK_IN_REPOS) locks no file, and a run on the
 * repository is given its SHA-256 (FROZEN_LOCK_ENV_IN_REPOS), as it differs from koine's pinned one. The archived
 * System plan and status page define no ID, and are frozen material by the path rules FROZEN_PAGE_RULES
 * (documentsPageInRepos's `frozen`); the capability page holds CAP-01–CAP-23 as list items without a text (they count
 * for the numbering and make no entity); the interface page holds IF-01–IF-22 in a T35 table (interface entities); the
 * ADRs `adrs` (default ADR-0001–ADR-0007; a test with ADRs of its own gives the rest) have the front matter and 日期
 * bullet the checks need.
 */
export function frozenPagesInRepos(opts: { adrs?: readonly number[] } = {}): Record<string, string> {
  const nn = (n: number) => String(n).padStart(2, '0');
  const range = (count: number) => Array.from({ length: count }, (_, i) => i + 1);
  return {
    'archive/plans/archive/system.md': '# System 计划\n',
    'archive/progress/archive/system.md': '# System 状态\n',
    'progress/data/koine-0.3/a01-t03-frozen-lock.tsv': FROZEN_LOCK_IN_REPOS,
    'docs/product/capabilities.md': ['# 能力', '', ...range(23).map(n => `- **CAP-${nn(n)} 能力**`), ''].join('\n'),
    'docs/architecture/interfaces.md': ['# 接口', '', '## 初始接口清单', '', '| ID | 参与项目 | 需要明确的约定 | 最迟确定阶段 |', '| --- | --- | --- | --- |',
      ...range(22).map(n => `| IF-${nn(n)} 接口 | koine | 约定 | R01 |`), ''].join('\n'),
    ...Object.fromEntries((opts.adrs ?? range(7)).map(n => [`docs/decisions/00${nn(n)}-decision-${n}.md`,
      `---\nkind: adr\ndate: 2026-10-${nn(n)}\nstatus: accepted\nprojects: [koine]\n---\n\n# ADR-00${nn(n)}：决定 ${n}\n\n- 日期：2026-10-${nn(n)}。\n- 状态：ACCEPTED。\n`])),
  };
}
/** The lock of the frozen CAS files of frozenPagesInRepos: its header, no file. */
export const FROZEN_LOCK_IN_REPOS = 'path\tsha256\trole\tchecks\n';
/** Its SHA-256, the pin a run on a repository of frozenPagesInRepos is given (extractor/sources/cas.ts). */
export const FROZEN_LOCK_PIN_IN_REPOS = createHash('sha256').update(FROZEN_LOCK_IN_REPOS).digest('hex');
/** The environment that gives a whole run that pin (FROZEN_LOCK_PIN_ENV of extractor/sources/cas.ts). */
export const FROZEN_LOCK_ENV_IN_REPOS: Readonly<NodeJS.ProcessEnv> = { ATLAS_FROZEN_LOCK_SHA256: FROZEN_LOCK_PIN_IN_REPOS };
/** The frozen list's path rules of the archived pages of frozenPagesInRepos (the original paths, as koine's list writes them). */
export const FROZEN_PAGE_RULES: readonly string[] = ['plans/archive/**', 'progress/archive/**'];

/** README.md of an invented repository whose files are `paths`: `title`, then a link to each of them but itself, in path order. */
export const readmeLinking = (paths: Iterable<string>, title = '# koine') =>
  [title, '', ...[...new Set(paths)].filter(p => p !== 'README.md').sort().map(p => `- [${p}](${p})`), ''].join('\n');

const ctx = parseCtx('0'.repeat(40));
const spec = parseTableSpec(SPEC_PAGE_TEXT, ctx).spec;
useTableSpecOutsideRuns(spec);
useMetadataRulesOutsideRuns(parseMetadataRules(SPEC_PAGE_TEXT, ctx).rules);
configureIds(vocab(spec).ids);
