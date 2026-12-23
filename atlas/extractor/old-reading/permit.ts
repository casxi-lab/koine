// Whether a page may be read by the old reading, and the count of its calls (koine/0.3/A02/T01 D3).
//
// `OldReading.permit(place)` is the one judgment: the reason the old reading may read `place`, else undefined, and the
// caller reads the fields or the export. It rests on the effectivity table (T55) of the commit read, as its one reader
// gives it (ledger/agent/effectivity.ts, through lib/ledger-view.ts effectivityTable), and on whether the file has front
// matter. The reasons are those of the task row's D3:
//
// - `no-front-matter`: a frozen record without front matter (the directories of projects that are not staged: system, cas,
//   roadmap, linear.md) or an ADR without it (ADR-0008's old file);
// - `archived-reference`: a bare reference in a page of the archive directory;
// - `before-switch`: a commit before the project's switch (its row not yet 台账), and the page of a stage it closed before;
// - `pr-before-switch`: a koine PR merged before koine's switch, whose tasks only its title or branch name;
// - `not-switched`: the page of a project that is not switched (no row, or 影子) at a commit others are; counted apart,
//   with the project.
//
// A project whose row says 已回退 is judged as a switched one (OD-D653): its pages are not read, and the row is the error
// `ledger-rolled-back` (lib/ledger-view.ts).
//
// An old function is called with the Permit it was given (old-reading/index.ts), so a call without a reason does not
// type-check; each call is counted by function, file and reason, and the counts are the info `old-reading`.

import type { Diagnostic } from '../../shared/model.ts';
import { ARCHIVE_DIR, originalPath } from '../lib/archive.ts';
import { diag, type Snapshot } from '../lib/context.ts';
import { compareStages, EFFECTIVITY_PAGE, effectivityTable, ROLLED_BACK, SWITCHED, type LedgerState } from '../lib/ledger-view.ts';
import { recordPathInfo } from '../lib/records.ts';
import { projectNames } from '../lib/projects.ts';

export type OldReason = 'no-front-matter' | 'archived-reference' | 'before-switch' | 'pr-before-switch' | 'not-switched';

const REASON_TEXT: Record<OldReason, string> = {
  'no-front-matter': 'no front matter, frozen',
  'archived-reference': 'a bare reference in the archive',
  'before-switch': 'a commit before the switch, or a stage closed before it',
  'pr-before-switch': 'a PR merged before the switch',
  'not-switched': 'a project that is not switched',
};

/** What is to be read, and what the judgment needs of it. */
export type Place =
  /** A history record (its path) or an ADR: `head` whether it has front matter. */
  | { kind: 'record'; file: string; head: boolean }
  | { kind: 'adr'; file: string; head: boolean }
  /** A bare reference of a page. */
  | { kind: 'reference'; file: string }
  /** A table of a stage plan written without a column it has now. The plans are koine's pages, whatever project they are of. */
  | { kind: 'plan'; file: string }
  /** The title and branch of a koine PR (its id), or the file names of a koine commit without one. */
  | { kind: 'pr'; file: string }
  /** A status page, a stage plan or the overview's lines of a project; `since`: the stage the project switched at. */
  | { kind: 'page'; file: string; project: string; stage?: string; since?: string };

/** The rows of the effectivity table the judgment reads. */
export type Row = { project: string; stage: string; state: LedgerState };

/** Whether the project switched: 台账, and 已回退, whose pages are not read either. */
const wasSwitched = (state: LedgerState | undefined): boolean => state === SWITCHED || state === ROLLED_BACK;

/** The project whose repository koine is: its row judges koine's PRs, ADRs, references and the tables of its stage plans. */
const KOINE = 'koine';

/** The leave to call an old function on one file, for one reason. */
export class Permit {
  constructor(readonly reason: OldReason, readonly file: string, readonly project: string | undefined, private readonly counter: OldReadingCount[]) {}

  /** Count one call of the old function `name`. */
  count(name: string): void {
    const c = this.counter.find(x => x.name === name && x.reason === this.reason && x.project === this.project);
    if (!c) this.counter.push({ name, reason: this.reason, ...(this.project !== undefined ? { project: this.project } : {}), files: new Map([[this.file, 1]]) });
    else c.files.set(this.file, (c.files.get(this.file) ?? 0) + 1);
  }
}

/** The calls of one old function for one reason: file → calls. `project` for `not-switched` only. */
export interface OldReadingCount { name: string; reason: OldReason; project?: string; files: Map<string, number> }

export class OldReading {
  private readonly rows: ReadonlyMap<string, Row>;

  /** `rows`: the effectivity table at the commit read (none before the table, and for a text read on its own). */
  constructor(rows: readonly Row[] = [], private readonly counter: OldReadingCount[] = []) {
    this.rows = new Map(rows.map(r => [r.project, r]));
  }

  /** The judgment at another commit, counted with this one's (the replay of the history). */
  at(rows: readonly Row[]): OldReading {
    return new OldReading(rows, this.counter);
  }

  permit(place: Place): Permit | undefined {
    const at = this.judge(place);
    return at ? new Permit(at.reason, place.file, at.project, this.counter) : undefined;
  }

  private judge(p: Place): { reason: OldReason; project?: string } | undefined {
    if (p.kind === 'record' || p.kind === 'adr') {
      if (p.head) return undefined;
      const info = p.kind === 'record' ? recordPathInfo(p.file) : undefined;
      // An ADR without front matter, and a record in the directory of a project that is not staged, are frozen.
      if (!info || (info.dir !== 'maintenance' && !projectNames().staged.includes(info.dir))) return { reason: 'no-front-matter' };
      return this.before(info.dir === 'maintenance' ? KOINE : info.dir, 'before-switch');
    }
    if (p.kind === 'reference') return p.file.startsWith(ARCHIVE_DIR) ? { reason: 'archived-reference' } : this.before(KOINE, 'before-switch');
    if (p.kind === 'pr') return this.before(KOINE, 'pr-before-switch');
    if (p.kind === 'plan') return this.before(KOINE, 'before-switch');
    // An archived status page was frozen before the switch, whatever its project (cas, system and kyma have no row).
    if (originalPath(p.file).startsWith('progress/archive/')) return { reason: 'before-switch' };
    const row = this.rows.get(p.project);
    if (row && wasSwitched(row.state)) return p.stage !== undefined && compareStages(p.stage, p.since ?? row.stage) < 0 ? { reason: 'before-switch' } : undefined;
    return [...this.rows.values()].some(r => wasSwitched(r.state)) ? { reason: 'not-switched', project: p.project } : { reason: 'before-switch' };
  }

  /** `reason` at a commit before the project's switch. */
  private before(project: string, reason: OldReason): { reason: OldReason } | undefined {
    return wasSwitched(this.rows.get(project)?.state) ? undefined : { reason };
  }

  /** The counts so far, by function, reason and project. */
  counts(): readonly OldReadingCount[] {
    return [...this.counter].sort((a, b) => a.name.localeCompare(b.name) || a.reason.localeCompare(b.reason) || (a.project ?? '').localeCompare(b.project ?? ''));
  }

  /** One info per function and reason (per project for `not-switched`): its calls and files. */
  diagnostics(): Diagnostic[] {
    return this.counts().map(c => {
      const calls = [...c.files.values()].reduce((s, n) => s + n, 0);
      return diag('info', 'old-reading', `${c.name}: ${calls} call(s) on ${c.files.size} file(s) or PR(s), ${c.reason}${c.project ? ` ${c.project}` : ''} (${REASON_TEXT[c.reason]})`);
    });
  }
}

/** The judgment at the commit `snap` reads: its effectivity table (whose errors the ledger view reports). */
export async function oldReading(snap: Pick<Snapshot, 'readText' | 'src'>): Promise<OldReading> {
  return new OldReading(effectivityTable(await snap.readText(EFFECTIVITY_PAGE), line => snap.src(EFFECTIVITY_PAGE, line)).rows);
}
