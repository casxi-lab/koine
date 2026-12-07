// Setup of every test file (vitest.config.ts setupFiles): the table spec, the metadata rules and the
// identifier keys that parsers see outside an extractor run, read from tests/fixtures/lib/metadata.md
// (koine's docs/governance/metadata.md as koine@5de7af56 has it, koine/0.3/A01/T00 batch 1, before the
// ## 台账 section and T55–T60 of koine#886; tests/fixtures/sample-tree holds the same page). A run (extractor/main.ts buildBundle)
// reads its own from the repository it reads, and restores these after.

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

const ctx = parseCtx('0'.repeat(40));
const spec = parseTableSpec(SPEC_PAGE_TEXT, ctx).spec;
useTableSpecOutsideRuns(spec);
useMetadataRulesOutsideRuns(parseMetadataRules(SPEC_PAGE_TEXT, ctx).rules);
configureIds(vocab(spec).ids);
