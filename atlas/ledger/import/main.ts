// The import as a command, without the ledger (koine/0.3/A05/T02 D1, inventory no 18–21): it imports
// the projects at a pinned commit of a koine clone, renders their status pages from the events it
// would write, and compares them with the pages; the agent's import writes the same events
// (ledger/import/mirror.ts). Usage (atlas/README.md, Ledger, Import):
//
//   npm run -s ledger:import -- --repo <koine clone> [--rev <commit>] [--project <key> …] --out <new dir>
//     [--confirmed <tsv>] [--answers <dir> …] [--answers-recursive <dir> …] [--artifacts <dir>]
//
// - --rev: the pinned commit (default HEAD); --project: the projects (default every project the
//   overview links a stage status page for).
// - The replay reads the plan at each commit it replays (koine/0.3/A03/T01: ledger/plan.ts, the plan
//   view of atlas/shared/ledger/next.ts), as the agent's import does; the extractor bundle that stood
//   in for it (`--data`) is gone.
// - --confirmed: values the projects confirmed for the candidate table (columns subject, field,
//   value, and optionally record; the data files' dialect).
// - --answers <dir> (this level only) and --answers-recursive <dir>, each again for more and in any mix,
//   in the order given: the directories of owner's answer files the decided decisions are filled from
//   (koine/0.3/A05/T03 D1, answers.ts), each in the project group's artifacts directory, relative to it
//   or absolute; --artifacts <dir> is that directory, by default the writing tool's (`artifacts/`
//   beside the worktrees; ledger/write/forms.ts answerFile). None given: none read (OD-D389).
// It writes, under --out: events.jsonl (the events in order, each one JSON line), candidates.tsv,
// held.json (the held closes, DD-224), render/<project>-<stage>.md, differences.tsv (each with where
// it goes), with answer directories answers.tsv (each decided decision: what was found) and
// answer-files.tsv (each file read, with its SHA-256), and summary.json, and prints the summary as one
// JSON line: the commit, the counts, the SHA-256 of the script's files, of every input page, of the
// confirmed values when given, and of every output file, the answer files' reading and counts
// (`answers`; 未给目录 and 0 when none is given), and the atlas code's commit with whether its tree
// differs from it (no 21; review 1 L2). Exit codes: 0 done, 1 the replay held, 2 usage, 3 a difference
// without a destination.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { SPEC_GATE_FROM } from '../../extractor/spec-gate.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { replay, type LedgerEvent, type Projection } from '../../shared/ledger/projection.ts';
import { PlanSource } from '../plan.ts';
import { CliGit } from '../reconcile/git.ts';
import { ledgerSpec } from '../spec-json.ts';
import { tsvTable } from '../export/tsv.ts';
import { worktreesOf } from '../write/main.ts';
import { AnswerDirError, answerFilesTsv, answersSummary, answersTsv, resolveDirs, type AnswerDir, type AnswerSource } from './answers.ts';
import { compareRendered, unexplained, type Difference } from './compare.ts';
import { importAt, parseConfirmed } from './importer.ts';
import { tableSpecOf } from './read.ts';
import { renderedPath, renderStatus } from './render.ts';
import { GitTree, resolveCommit } from './tree.ts';
import { importDrafts, type WriteDraft } from './write.ts';

const sha256 = (s: string | Buffer) => createHash('sha256').update(s).digest('hex');
const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const USAGE = 'usage: npm run -s ledger:import -- --repo <koine clone> [--rev <commit>] [--project <key> …] --out <new dir> [--confirmed <tsv>] '
  + '[--answers <dir> …] [--answers-recursive <dir> …] [--artifacts <dir>]';

/** The commit of the atlas code that runs, and whether its files differ from it; undefined outside a git work tree. */
export function atlasCommit(dir: string): { commit: string; dirty: boolean } | undefined {
  try {
    const git = (...args: string[]) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return { commit: git('rev-parse', 'HEAD'), dirty: git('status', '--porcelain', '--', '.') !== '' };
  } catch {
    return undefined;
  }
}

/** The events the drafts become, as the ledger would hold them (seq from 1; no signature, chain or time). */
export function simulate(drafts: readonly WriteDraft[]): LedgerEvent[] {
  return drafts.map((d, i) => ({ ...d, seq: i + 1, actor: { session: 'project', label: d.source === 'importer' ? 'ledger-importer' : 'ledger-reconciler' } }) as unknown as LedgerEvent);
}

/** The answer directories of the command line, in the order given (koine/0.3/A05/T03 D1); undefined when none is given. */
export function answerSourceOf(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): AnswerSource | undefined {
  const { values, tokens } = parseArgs({
    args: [...argv], strict: false, tokens: true,
    options: { answers: { type: 'string', multiple: true }, 'answers-recursive': { type: 'string', multiple: true }, artifacts: { type: 'string' } },
  });
  const dirs: AnswerDir[] = [];
  for (const t of tokens ?? []) {
    if (t.kind !== 'option' || (t.name !== 'answers' && t.name !== 'answers-recursive')) continue;
    if (typeof t.value !== 'string' || t.value === '') throw new AnswerDirError(`--${t.name} needs a directory`);
    dirs.push({ dir: t.value, recursive: t.name === 'answers-recursive' });
  }
  if (typeof values.artifacts !== 'string' && values.artifacts !== undefined) throw new AnswerDirError('--artifacts needs a directory');
  if (dirs.length === 0) return undefined;
  const artifacts = typeof values.artifacts === 'string' ? path.resolve(values.artifacts) : path.resolve(env.ATLAS_LEDGER_WORKTREES ?? worktreesOf(ROOT), '..', 'artifacts');
  return resolveDirs(artifacts, dirs);
}

async function main(): Promise<number> {
  const { values } = parseArgs({
    options: {
      repo: { type: 'string' }, rev: { type: 'string', default: 'HEAD' }, project: { type: 'string', multiple: true },
      out: { type: 'string' }, confirmed: { type: 'string' },
      answers: { type: 'string', multiple: true }, 'answers-recursive': { type: 'string', multiple: true }, artifacts: { type: 'string' },
    },
  });
  if (!values.repo || !values.out) {
    console.error(USAGE);
    return 2;
  }
  if (existsSync(values.out)) {
    console.error(`--out ${values.out} exists; give a new directory`);
    return 2;
  }
  let answers: AnswerSource | undefined;
  try {
    answers = answerSourceOf(process.argv.slice(2), process.env);
  } catch (e) {
    if (!(e instanceof AnswerDirError)) throw e;
    console.error(`ledger:import: ${e.message}`);
    console.error(USAGE);
    return 2;
  }
  const repo = path.resolve(values.repo);
  const commit = await resolveCommit(repo, values.rev!);
  const tree = new GitTree(repo, commit);
  const metadata = await tree.read('docs/governance/metadata.md');
  if (metadata === undefined) throw new Error('docs/governance/metadata.md is not at the commit');
  const ts = tableSpecOf(metadata, commit);
  const spec = ledgerSpec(ts);
  const plans = new PlanSource(repo, { fallback: () => ts });
  const confirmedText = values.confirmed ? readFileSync(values.confirmed) : undefined;
  const result = await importAt({
    spec, tree, git: new CliGit(repo), projects: values.project,
    planAt: (c: string, s: Projection, ev?: readonly LedgerEvent[]) => plans.view(spec, c, s, ev), planReady: c => plans.load(c),
    effectiveDay: () => SPEC_GATE_FROM, confirmed: confirmedText ? parseConfirmed(confirmedText.toString('utf8')) : undefined, answers,
  });
  // The input beside the pages (review 1 L2): the confirmed values.
  const given = { ...(confirmedText ? { confirmed: sha256(confirmedText) } : {}) };
  const drafts = importDrafts({ spec, commit, projects: result.projects, facts: result.facts, replay: result.replay, claims: result.claims, whole: true }, []);
  const events = simulate(drafts);
  const group = replay(spec, events).groups.main;

  mkdirSync(path.join(values.out, 'render'), { recursive: true });
  const files: Record<string, string> = {};
  const put = (name: string, text: string) => {
    writeFileSync(path.join(values.out!, name), text);
    files[name] = sha256(text);
  };
  put('events.jsonl', drafts.map(d => `${jcs(d)}\n`).join(''));
  put('candidates.tsv', tsvTable(['project', 'subject', 'field', 'value', 'source', 'value_source', 'reason'],
    result.candidates.map(c => [c.project, c.subject, c.field, c.value, c.source, c.value_source, c.reason])));
  put('held.json', `${JSON.stringify(result.held, null, 2)}\n`);
  const differences: Difference[] = [];
  for (const p of result.projects) {
    const page = renderStatus({ spec, names: t => ts.names(t) }, p.project, p.stage, events, group);
    put(`render/${p.project}-${p.stage}.md`, page);
    const pages = new Map<string, string>();
    for (const x of [p.page, ...p.pages]) pages.set(x, (await tree.read(x)) ?? '');
    differences.push(...compareRendered({
      ts, project: p.project, commit, pages, index: p.page, rendered: page, renderedPath: renderedPath(p.project, p.stage),
      candidates: result.candidates, recorded: result.carry.recorded,
    }));
  }
  put('differences.tsv', tsvTable(['project', 'table', 'id', 'kind', 'page', 'rendered', 'destination', 'location'],
    differences.map(d => [d.project, d.table, d.id, d.kind, d.page, d.rendered, d.destination, d.location])));
  // The answer files' reports (koine/0.3/A05/T03 D1): only when directories are given.
  if (result.answers) {
    put('answers.tsv', answersTsv(result.answers));
    put('answer-files.tsv', answerFilesTsv(result.answers));
  }
  const here = path.dirname(fileURLToPath(import.meta.url));
  const script = Object.fromEntries(readdirSync(here).filter(f => f.endsWith('.ts')).sort().map(f => [`ledger/import/${f}`, sha256(readFileSync(path.join(here, f)))]));
  const count = (type: string, source?: string) => drafts.filter(d => d.type === type && (source === undefined || d.source === source)).length;
  const summary = {
    commit, projects: result.projects.map(p => `${p.project}-${p.stage}`),
    events: drafts.length, genesis: count('genesis'), replayed: drafts.filter(d => d.source === 'reconciler').length, claims: count('claim.confirm', 'importer'),
    candidates: result.candidates.length, held: result.held.length, differences: differences.length, unexplained: unexplained(differences).length,
    ...(result.hold ? { hold: result.hold } : {}), script, atlas: atlasCommit(path.resolve(here, '..', '..')) ?? null, inputs: result.inputs, given,
    answers: answersSummary(result.answers, result.projects.map(p => p.project), answers?.artifacts), outputs: files,
  };
  writeFileSync(path.join(values.out, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
  console.log(JSON.stringify(summary));
  if (result.hold) return 1;
  return summary.unexplained > 0 ? 3 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().then(code => process.exit(code), e => {
    console.error(`ledger:import: ${(e as Error).message}`);
    process.exit(1);
  });
}
