// The old reading (extractor/old-reading/; koine/0.3/A02/T01 D3): one module with one entry, the one judgment of whether a
// place may be read so and for which reason, and the count of its calls.

import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import * as oldIndex from '../../extractor/old-reading/index.ts';
import { OldReading, type Place } from '../../extractor/old-reading/index.ts';
import { readTsv, tsvList } from '../../extractor/lib/tsv.ts';
import type { LedgerState } from '../../extractor/lib/ledger-view.ts';

const ATLAS = fileURLToPath(new URL('../..', import.meta.url));
const MODULE = join(ATLAS, 'extractor/old-reading');
/** The sources of atlas/ but its tests: the .ts and .tsx files of its own directories. */
function sources(): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.') || ['node_modules', 'tests', 'e2e', 'dist', 'public', 'native'].includes(e.name)) continue;
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.tsx?$/.test(e.name)) out.push(p);
    }
  };
  walk(ATLAS);
  return out;
}

describe('one module, one entry', () => {
  const outside = sources().filter(p => !p.startsWith(`${MODULE}/`)).map(p => ({ path: relative(ATLAS, p), dir: dirname(p), text: readFileSync(p, 'utf8') }));

  /** The old functions index.ts gives. */
  const names = Object.entries(oldIndex).filter(([n, v]) => typeof v === 'function' && !['OldReading', 'oldReading', 'Permit'].includes(n)).map(([n]) => n).sort();

  it('the rest of atlas/ imports old-reading/index.ts and nothing else of the directory', () => {
    const imported = outside.flatMap(s => [...s.text.matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)].map(m => ({ path: s.path, target: resolve(s.dir, m[1]) })))
      .filter(i => i.target.startsWith(`${MODULE}/`));
    expect(new Set(imported.map(i => i.path)).size).toBeGreaterThan(3);
    expect(imported.filter(i => i.target !== join(MODULE, 'index.ts'))).toEqual([]);
  });

  it('its functions are defined nowhere else, and each call names the leave it was given', () => {
    const defined = outside.flatMap(s => names.filter(n => new RegExp(`(?:function|const) ${n}\\b`).test(s.text)).map(n => `${s.path}: ${n}`));
    // The site's own budgetUse is the view of Task.budgetUse.
    expect(defined).toEqual(['src/views/task/model.ts: budgetUse']);
  });

  // No rule is added to the old reading (D3): a page it misreads gets the field. A change that has to be made writes the
  // list again, and its pull request says why (atlas/README.md, Use, the old reading).
  it('is the module as closed: the list has each source file with its SHA-256, and every function index.ts gives', () => {
    const list = readTsv(readFileSync(join(ATLAS, '../progress/data/koine-0.3/a02-t01-old-reading.tsv'), 'utf8')).table;
    const files = readdirSync(MODULE).sort().map(f => [`atlas/extractor/old-reading/${f}`, createHash('sha256').update(readFileSync(join(MODULE, f))).digest('hex')]);
    expect(files).toEqual(list.rows.map(r => r.fields.slice(0, 2)));
    // each function in the row of the file index.ts takes it from (`import { x as xOf } from './file.ts'`)
    const taken = new Map([...readFileSync(join(MODULE, 'index.ts'), 'utf8').matchAll(/^import \{([^}]*)\} from '\.\/([\w-]+\.ts)';/gm)]
      .map(m => [`atlas/extractor/old-reading/${m[2]}`, [...m[1].matchAll(/(\w+) as \w+/g)].map(x => x[1]).sort()]));
    expect(list.rows.map(r => [r.fields[0], tsvList(r.fields[2])])).toEqual(files.map(([f]) => [f, taken.get(f) ?? []]));
    expect(names).toEqual([...taken.values()].flat().sort());
  });
});

const row = (project: string, state: LedgerState, stage = '0.3') => ({ project, stage, state });
const record = (path: string, head = false): Place => ({ kind: 'record', file: `progress/history/${path}`, head });
const page = (project: string, stage?: string, since?: string): Place => ({ kind: 'page', file: `progress/projects/${project}-${stage ?? '0.3'}.md`, project, ...(stage ? { stage } : {}), ...(since ? { since } : {}) });
const reason = (rows: ReturnType<typeof row>[], place: Place) => new OldReading(rows).permit(place)?.reason;

describe('whether a place may be read the old way', () => {
  const koine = [row('koine', '台账')], back = [row('koine', '已回退')], shadow = [row('koine', '影子')];

  it('what has front matter never; a frozen record or ADR without it always', () => {
    for (const rows of [[], koine, back]) {
      expect(reason(rows, record('koine/2026-11-18-a00-t00-start.md', true))).toBeUndefined();
      expect(reason(rows, { kind: 'adr', file: 'docs/decisions/0042-x.md', head: true })).toBeUndefined();
      expect(reason(rows, { kind: 'adr', file: 'docs/decisions/0008-x.md', head: false })).toBe('no-front-matter');
      for (const p of ['cas/2026-10-26-x.md', 'system/ipc.md', 'roadmap/2026-11-02-x.md', 'linear.md']) expect(reason(rows, record(p)), p).toBe('no-front-matter');
    }
  });

  it('a staged project\'s or a maintenance record without front matter only before the project\'s switch', () => {
    for (const p of ['koine/2026-11-18-a00-t00-start.md', 'maintenance/2026-11-01-x.md']) {
      expect([[], shadow, koine, back].map(rows => reason(rows, record(p))), p).toEqual(['before-switch', 'before-switch', undefined, undefined]);
    }
    // each by its own row: koine's switch does not judge a krepi record
    expect(reason(koine, record('krepi/2026-11-03-x.md'))).toBe('before-switch');
    expect(reason([...koine, row('krepi', '台账', '0.1')], record('krepi/2026-11-03-x.md'))).toBeUndefined();
  });

  it('a koine PR and a reference by koine\'s switch; a reference in the archive always', () => {
    const places: Place[] = [{ kind: 'pr', file: 'casxi-build#1' }, { kind: 'reference', file: 'docs/architecture/x.md' }, { kind: 'reference', file: 'archive/plans/x.md' }];
    expect(places.map(p => reason([], p))).toEqual(['pr-before-switch', 'before-switch', 'archived-reference']);
    expect(places.map(p => reason(koine, p))).toEqual([undefined, undefined, 'archived-reference']);
    expect(places.map(p => reason(back, p))).toEqual([undefined, undefined, 'archived-reference']);
  });

  it('a table of a stage plan by koine\'s switch, whatever project or directory the plan is of', () => {
    for (const file of ['plans/kyto-0.1.md', 'plans/archive/kyma-0.1.md']) {
      expect([[], shadow, koine, back].map(rows => reason(rows, { kind: 'plan', file })), file).toEqual(['before-switch', 'before-switch', undefined, undefined]);
    }
  });

  it('a page: a stage closed before the switch, a project rolled back, judged as a switched one (OD-D653), and one that is not switched, counted with its project', () => {
    expect(reason(koine, page('koine', '0.3'))).toBeUndefined();
    expect(reason(koine, page('koine', '0.2'))).toBe('before-switch');
    // the stage the project switched at, when its row has moved on
    expect([reason([row('koine', '台账', '0.4')], page('koine', '0.3')), reason([row('koine', '台账', '0.4')], page('koine', '0.3', '0.3'))]).toEqual(['before-switch', undefined]);
    expect([reason(back, page('koine', '0.3')), reason(back, page('koine', '0.2'))]).toEqual([undefined, 'before-switch']);
    expect(reason([], page('koine', '0.3'))).toBe('before-switch');
    // an archived status page was frozen before the switch, and its project has no row to be counted by
    for (const [file, project] of [['archive/progress/archive/system.md', 'system'], ['progress/archive/cas-0.5.md', 'cas']]) expect(reason(koine, { kind: 'page', file, project })).toBe('before-switch');
    const old = new OldReading(koine);
    expect(old.permit(page('krino', '0.1'))).toMatchObject({ reason: 'not-switched', project: 'krino' });
    expect(new OldReading([...koine, row('krepi', '影子', '0.1')]).permit(page('krepi', '0.1'))).toMatchObject({ reason: 'not-switched', project: 'krepi' });
    // beside a project rolled back alone too: not counted among D3's reasons
    expect(new OldReading(back).permit(page('krino', '0.1'))).toMatchObject({ reason: 'not-switched', project: 'krino' });
  });
});

describe('the count of the calls', () => {
  it('counts each call by function, reason and file, the judgments of several commits together, as one info each', () => {
    const old = new OldReading([row('koine', '台账')]);
    const before = old.at([]);
    const pr = (n: number) => before.permit({ kind: 'pr', file: `casxi-build#${n}` })!;
    expect([oldIndex.titleProject(pr(1), 'docs(kyto): x'), oldIndex.titleProject(pr(2), 'docs: x'), oldIndex.titleProject(pr(1), 'docs(kosmo): x')]).toEqual(['kyto', undefined, 'kosmo']);
    oldIndex.slugProject(old.permit(page('krino', '0.1'))!, 'kyto-x');
    expect(old.counts()).toEqual([
      { name: 'slugProject', reason: 'not-switched', project: 'krino', files: new Map([['progress/projects/krino-0.1.md', 1]]) },
      { name: 'titleProject', reason: 'pr-before-switch', files: new Map([['casxi-build#1', 2], ['casxi-build#2', 1]]) },
    ]);
    expect(old.diagnostics().map(d => [d.level, d.code, d.message])).toEqual([
      ['info', 'old-reading', 'slugProject: 1 call(s) on 1 file(s) or PR(s), not-switched krino (a project that is not switched)'],
      ['info', 'old-reading', 'titleProject: 3 call(s) on 2 file(s) or PR(s), pr-before-switch (a PR merged before the switch)'],
    ]);
  });

  it('a call on several files counts each of them', () => {
    const old = new OldReading();
    const permits = ['a', 'b'].map(x => old.permit(record(`cas/2026-10-26-${x}.md`))!);
    oldIndex.inferRecordSeries(permits, []);
    expect(old.counts().map(c => [c.name, c.files.size])).toEqual([['inferRecordSeries', 2]]);
  });
});
