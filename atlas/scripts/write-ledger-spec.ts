// Writes the ledger spec (ledger/spec-json.ts) the server reads:
//
//   npm run ledger:spec -- [--metadata <docs/governance/metadata.md>] --out <file>
//
// The image workflow writes deploy/atlas_server/ledger_spec.json from the commit it builds, so the
// image carries the spec of its own commit (deploy/Dockerfile). Exit code 2: a usage error; 1: the
// page gives no table spec or lacks what the ledger needs.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { parseCtx } from '../extractor/lib/context.ts';
import { parseTableSpec } from '../extractor/lib/spec.ts';
import { fixtureText } from '../ledger/fixtures.ts';
import { ledgerSpec, serverSpec } from '../ledger/spec-json.ts';

const { values } = parseArgs({ options: { metadata: { type: 'string' }, out: { type: 'string' } } });
if (!values.out) {
  console.error('usage: npm run ledger:spec -- [--metadata <metadata.md>] --out <file>');
  process.exit(2);
}
const page = values.metadata ?? fileURLToPath(new URL('../../docs/governance/metadata.md', import.meta.url));
const { spec, diagnostics } = parseTableSpec(readFileSync(page, 'utf8'), parseCtx('0'.repeat(40)));
if (!spec) {
  console.error(`${page}: no table spec (${diagnostics.map(d => d.message).join('; ')})`);
  process.exit(1);
}
try {
  writeFileSync(values.out, fixtureText(serverSpec(ledgerSpec(spec))));
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
console.log(`wrote the ledger spec of ${page} to ${values.out}`);
