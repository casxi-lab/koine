// What a real atlas server is given before a page of it can sign for a task of koine (whole.spec.ts): the fixture bundle, with a stage of
// koine in it that has the ledger and one task that can be started, and a report of the Mac's sessions, for that has the accounts.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { boardFile } from '../extractor/board-file.ts';
import { ATLAS, TSX, upload } from '../ledger/live-bench.ts';
import type { LocalServer } from '../ledger/local-server.ts';
import type { Core, Entity } from '../shared/model.ts';

/** The commit of koine that the bundle is of, and the start record that it has: whether the task is started the ledger says. */
export const COMMIT = 'c0ffee'.padEnd(40, '0'), RECORD = 'progress/history/koine/2027-01-15-x.md';
const STARTED = 'progress/history/krepi/2026-11-03-f00-t01-start.md';

/** The bundle with these tasks of one milestone, `koine/0.4/<milestone>/<task>`: entities of krepi's under other names. */
export function ofKoine(core: Core, ...tasks: string[]): Core {
  const made = new Map<string, Entity>(tasks.flatMap(t => madeOf(core, t, tasks)).map(e => [e.id, e]));
  return {
    ...core, entities: [...core.entities, ...made.values()], repos: core.repos.map(r => ({ ...r, head: COMMIT })),
    ledger: { ...core.ledger!, switched: [...core.ledger!.switched, { project: 'koine', stage: '0.4', dir: 'snapshot/koine-0.4' }] },
  };
}
function madeOf(core: Core, task: string, tasks: string[]): Entity[] {
  const milestone = task.slice(0, task.lastIndexOf('/'));
  const names = [['krepi/0.1/F01/T00', task], ['krepi/0.1/F00/T01', task], ['krepi/0.1/F01', milestone], ['krepi@0.1', 'koine@0.4'], [STARTED, RECORD], ['"krepi"', '"koine"']];
  const own: Record<string, object> = {
    krepi: { versions: ['koine@0.4'] }, 'krepi@0.1': { version: '0.4', milestones: [milestone] }, 'krepi/0.1/F01': { tasks }, 'krepi/0.1/F01/T00': { deps: [], queue: tasks.indexOf(task) + 1 },
    'krepi/0.1/F01/T00#D1': {}, 'krepi/0.1/F01/T00#D2': {}, [STARTED]: { batchPlan: { 1: ['D1'], 2: ['D2'] } },
  };
  return core.entities.filter(e => own[e.id]).map(e => ({ ...(JSON.parse(names.reduce((text, [from, to]) => text.replaceAll(from, to), JSON.stringify(e))) as Entity), ...own[e.id] }) as Entity);
}

/** Upload the fixture bundle as `change` makes it, to the server whose directory is `dir`. */
export async function putBundle(server: Pick<LocalServer, 'upload'>, dir: string, change: (core: Core) => Core): Promise<void> {
  const source = join(dir, 'data-bundle'), read = (file: string) => JSON.parse(readFileSync(join(source, file), 'utf8'));
  execFileSync(TSX, ['scripts/write-fixture-bundle.ts', source], { cwd: ATLAS, stdio: ['ignore', 'ignore', 'inherit'] });
  const core = change(read('core.json') as Core), manifest = read('manifest.json') as { files: { file: string; bytes: number; sha256: string }[] };
  for (const [file, value] of [['core.json', core], ['docs/board.json', boardFile(core)]] as const) {
    const text = JSON.stringify(value);
    writeFileSync(join(source, file), text);
    Object.assign(manifest.files.find(f => f.file === file)!, { bytes: Buffer.byteLength(text), sha256: createHash('sha256').update(text).digest('hex') });
  }
  writeFileSync(join(source, 'manifest.json'), JSON.stringify(manifest));
  await upload(server.upload, readFileSync(join(dir, 'upload-token'), 'utf8'), source, dir);
}

/** Report the sessions of an invented Mac now, and again before the site takes it for silent; gives how to end that. */
export async function tellSessions(server: LocalServer, dir: string): Promise<() => void> {
  const token = readFileSync(join(dir, 'upload-token'), 'utf8'), report = JSON.parse(readFileSync(join(ATLAS, 'tests/fixtures/sessions/report-v4.json'), 'utf8')) as object;
  const tell = () => fetch(`${server.upload}/api/sessions`, { method: 'PUT', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ ...report, at: new Date().toISOString().replace(/\.\d+/, '') }) });
  const res = await tell();
  if (!res.ok) throw new Error(`the server did not take the report of the sessions: ${res.status} ${await res.text()}`);
  const again = setInterval(() => void tell().catch(() => undefined), 30_000);
  return () => clearInterval(again);
}
