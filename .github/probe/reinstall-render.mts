// The files the export writes for the ledger's events, rendered by one checkout's code: the export's own path (snapshotFiles
// with Extras.from and the projection replayed from the events) under the view the agent wires, on origin/main. No numbers
// taken, no reconciler. usage (cwd the checkout's atlas/): node --import tsx <this> <checkout> <events.jsonl> <out dir>
import fs from 'node:fs';
import path from 'node:path';

const [checkout, eventsFile, outDir] = process.argv.slice(2);
const at = (p: string) => import(path.join(checkout, 'atlas', p));
const { KoineMain } = await at('ledger/agent/koine-main.ts');
const { agentExportView } = await at('ledger/agent/export-view.ts');
const { Extras, snapshotFiles } = await at('ledger/export/snapshot.ts');
const { replay } = await at('shared/ledger/projection.ts');
const main = await new KoineMain(checkout).read();
const events = fs.readFileSync(eventsFile, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const view = agentExportView({ main: () => main, taken: () => [], recordedIn: () => undefined });
const snap = snapshotFiles(main.spec, replay(main.spec, events), Extras.from(main.spec, events), view, events);
for (const [file, text] of snap.files) {
  fs.mkdirSync(path.dirname(path.join(outDir, file)), { recursive: true });
  fs.writeFileSync(path.join(outDir, file), text);
}
console.log(`koine main ${main.commit.slice(0, 8)}, ${events.length} events, ${snap.files.size} files`);
