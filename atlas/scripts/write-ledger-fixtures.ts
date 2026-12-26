// Writes the ledger's cross-language samples under tests/fixtures/ledger/ (ledger/fixtures.ts says
// what each holds): `npm run ledger:fixtures`. tests/ledger/ledger.test.ts fails when the files
// differ from what the code gives; regenerate them when a change to the form or the projection is
// meant, and review the diff, which the Python server's tests (atlas/deploy/tests/test_ledger.py)
// then read.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseCtx } from '../extractor/lib/context.ts';
import { parseTableSpec } from '../extractor/lib/spec.ts';
import { boardFixture, edgeFixture, eventChain, fixtureText, linesFixtureText, jcsCases, projectionFixture, randomChain, RANDOM_COUNT, RANDOM_SEED, sortFixture, validateCases } from '../ledger/fixtures.ts';
import { ledgerSpec, serverSpec } from '../ledger/spec-json.ts';

const dir = fileURLToPath(new URL('../tests/fixtures/ledger/', import.meta.url));
const page = readFileSync(fileURLToPath(new URL('../tests/fixtures/lib/metadata.md', import.meta.url)), 'utf8');
const table = parseTableSpec(page, parseCtx('0'.repeat(40))).spec;
if (!table) throw new Error('tests/fixtures/lib/metadata.md gives no table spec');
const spec = ledgerSpec(table);
const events = eventChain(spec);
const chain = randomChain(spec);
mkdirSync(dir, { recursive: true });
const files: Record<string, unknown> = {
  'spec.json': spec,
  'server-shapes.json': serverSpec(spec).shapes,
  'jcs.json': jcsCases(),
  'validate.json': validateCases(spec),
  'events.json': events,
  'projection.json': projectionFixture(spec, events),
  'random.json': { seed: RANDOM_SEED, count: RANDOM_COUNT, events: chain, ...projectionFixture(spec, chain) },
  'board-view.json': boardFixture(spec, events, chain),
  'projection-edge.json': edgeFixture(spec),
  'sort.json': sortFixture(),
};
for (const [name, value] of Object.entries(files)) {
  writeFileSync(dir + name, name === 'random.json' ? linesFixtureText(value as Record<string, unknown>) : fixtureText(value));
}
console.log(`wrote ${Object.keys(files).join(', ')} to ${dir}`);
