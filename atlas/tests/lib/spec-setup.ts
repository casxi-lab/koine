// Setup of every test file (vitest.config.ts setupFiles): the table spec, the metadata rules and the
// identifier keys that parsers see outside an extractor run, read from tests/fixtures/lib/metadata.md
// (koine's docs/governance/metadata.md as koine@5de7af56 has it, koine/0.3/A01/T00 batch 1, before the
// ## 台账 section and T55–T60 of koine#886; scripts/fixtures/parsers/tree holds the same page). A run (extractor/main.ts buildBundle)
// reads its own from the repository it reads, and restores these after.

import { readFileSync } from 'node:fs';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseMetadataRules, useMetadataRulesOutsideRuns } from '../../extractor/lib/metadata.ts';
import { parseTableSpec, useTableSpecOutsideRuns } from '../../extractor/lib/spec.ts';
import { vocab } from '../../extractor/lib/vocab.ts';
import { configureIds } from '../../shared/ids.ts';

/** The text of the fixture page. */
export const SPEC_PAGE_TEXT = readFileSync(new URL('../fixtures/lib/metadata.md', import.meta.url), 'utf8');

const ctx = parseCtx('0'.repeat(40));
const spec = parseTableSpec(SPEC_PAGE_TEXT, ctx).spec;
useTableSpecOutsideRuns(spec);
useMetadataRulesOutsideRuns(parseMetadataRules(SPEC_PAGE_TEXT, ctx).rules);
configureIds(vocab(spec).ids);
