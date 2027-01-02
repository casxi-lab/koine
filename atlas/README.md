# atlas

Tracker for the casξ project; the code is public, the site is behind a sign-in. It generates its whole data model from koine (plans,
status pages, ADRs, history records, proposals) and the component repositories at fixed commits,
and renders it as an interactive site: version roadmap, dependency graphs, time line with
arbitrary periods, and linked pages for every project, version, milestone, task, criterion, ADR,
finding, owner decision, record, document and PR.

- Design: [docs/design.md](docs/design.md)
- Data contract: [shared/model.ts](shared/model.ts)
- Metadata rules (front matter keys, register columns) and the table spec (the headers of every
  table the extractor reads, the value types' enumerations, the repository and project keys): koine's
  [docs/governance/metadata.md](../docs/governance/metadata.md), read at the commit the extractor reads
- Document categories and lifecycles: koine's
  [docs/governance/documents.md](../docs/governance/documents.md), read at the commit the extractor reads

This directory is the `atlas/` part of the `casxi-lab/koine` repository (the coordination
repository, formerly `casxi-build`); the site's own history before the move is the second parent of
the import merge. It is not a separate repository: it has no AGENTS or CONTRIBUTING of its own, and
the rules below apply to it and to `.github/workflows/atlas-image.yml`.

## Rules for this directory

- Write all documentation, code comments and commit messages in English; commits use Conventional
  Commits with subjects of at most 72 characters, as in the rest of the repository.
- Describe the current design, interfaces, data contract and limits; keep project tracking and work
  narratives out of these files (they belong in the coordination documents outside `atlas/`); task,
  finding, decision and ADR IDs may stand in this directory's comments, READMEs, design notes, test
  names and error texts as the source of a rule or a choice, without the story of the work.
- Keep tests and fixtures here. Fixtures under `tests/fixtures/` are copies of coordination documents;
  the repository's document checks (the extractor's below) skip `atlas/`, and the extractor does not index it as
  documents.
- Checks: `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and the server and pusher tests
  (`cd deploy && PYTHONPATH=.pydeps PSYCOPG_IMPL=binary python3 -m unittest discover -s tests -t .`); the
  workflow check runs all of them but the site build, which the image workflow runs (`vite build`; on
  `main` it also runs the server and pusher tests, on the image's Python), reusing check's result for
  the rest. The server tests and the tests that start a local server need the
  driver in `deploy/.pydeps` and a temporary PostgreSQL 17 ([Local PostgreSQL](#local-postgresql)).

## Use

```sh
npm ci
npm run sync      # read the repositories, write public/data/
npm run -s sync -- --worktree .. --out <dir>/data --diff-list <file>  # also the diff list (below)
npm run -s ci-extract -- --rev <commit> --work <dir>  # the CI's extractor check (below)
npm run query -- entity <id-or-path>  # look up one entity in public/data/
npm run -s diff -- --from <side> --to <side> [--work <dir>]  # what two extractions differ in (below)
npm run -s incremental -- --rev <commit> --from-atlas <dir> [--session [--cases]] --work <dir>  # another checkout's extractor against this one, over main's last merges (below)
npm run -s record:heads -- [--data <dir>] [--repo <koine clone>]  # every record of a bundle against its front matter (below)
npm run slice -- <task-id>            # the context one task needs, from public/data/
npm run replay -- --work <dir>        # how well slices cover what start records cite
npm run replay -- --active krepi --work <dir>  # the must-read of krepi's active entries
npm run -s parse -- --out <file>     # the parse layer's facts of this working tree (see Parse layer)
npm run candidates -- four-kinds      # backfill values, from public/data/
npm run contracts:golden              # rewrite the contract reader's golden samples (see below)
npm run ledger:spec -- --out <file>   # the ledger spec of the server's image (see Ledger)
npm run ledger:fixtures               # rewrite the ledger's cross-language samples (see Ledger)
npm run -s command:fixtures [-- --browser]  # rewrite the samples of the owner's commands (see The owner's commands)
npm run -s native:build               # build the ledger agent's native peer check (see Ledger)
npm run -s ledger:agent -- <out.mjs>  # bundle the ledger agent into one file for installing (see Ledger)
npm run -s verifier:bundle -- <out.mjs>  # bundle the verifier of the owner's commands the same way (see The owner's commands)
npm run -s launcher:bundle -- <out.mjs>  # bundle the launcher of the owner's sessions the same way (see The launcher)
npm run -s ledger:cwd-helper:bundle -- <out.mjs>  # bundle the agent's working-directory helper the same way (see Ledger)
npm run -s ledger:test-service -- --dir <new dir> [--reconcile [--seed <dir>]]  # the server, the agent and the export on this machine; needs a temporary PostgreSQL 17 (see Ledger, Local PostgreSQL)
npm run -s ledger:shadow -- --out <report.json>  # the shadow comparison of one commit, the daily report (see Shadow comparison)
npm run -s ledger:rollback -- --project <key> [--out <worktree>]  # render a switched project back (see Rollback)
npm run -s ledger:rebuild -- --repo <clone> --server <url> --token-file <file>  # rebuild the ledger from the ledger branch (see Rebuild)
npm run -s ledger:rebuild:bundle -- <out.mjs>  # bundle the rebuild into one file for installing (see Rebuild)
npm run -s ledger:bench -- --dir <new dir>  # time a rebuild on a large generated sample (see Rebuild)
npm run -s live:bench -- --dir <new dir> [--pages | --stage <sessions> | --ask <sessions>]  # time how long an event, a session's report or its question takes to reach an open page (see The live channel)
npm run -s pulls:bench -- --dir <new dir>  # the same for GitHub's events and /prs (see The open pull requests)
npm run -s commands:bench -- --dir <new dir>  # time how long a command of the owner's takes from the click to its result (see The owner's commands)
npm run -s ledger:review -- --repo <koine clone>  # the periodic review of the ledger (see Periodic review)
npm run -s ledger:write -- <command> …  # the writing tool: a preview, or with --write a write (see The writing tool)
npm run dev       # local site
npm test          # parser tests
npx vitest run --shard=<i>/4  # one of the four unit-test shards, the job vitest <i>/4 of the workflow check (see Unit test shards)
npm run build     # static build in dist/
```

Repositories are read from `$REPOSITORY_ROOT/projects/calculator/repos/` (default
`REPOSITORY_ROOT=$HOME/Documents/Repository`), or from `$CASXI_REPOS/<repository>` when that is
set, at `origin/main` (local `main`, with a warning, when there is no `origin/main`), without
touching their working trees. The bundle goes to `--out <dir>/data` (else `$ATLAS_DATA_OUT`, else
`public/data/`). Two options read other states; npm runs the script in `atlas/`, so relative paths
are resolved from there:

```sh
npm run sync -- --ref casxi-build=3e71f3ca             # koine at a commit, the others at origin/main
npm run sync -- --ref krepi=v0.1.0 --ref kalyx=main    # any revision, one per repository
npm run sync -- --worktree ..                          # koine from this working tree
npm run sync -- --worktree /path/to/koine-worktree --out /path/to/scratch/data
```

- `--ref <repository>=<revision>` reads one repository at `<revision>^{commit}`: a full or
  abbreviated SHA, a branch, a tag or any other name git resolves to a commit. The repository keys
  are `casxi-build` (the koine repository), `krepi`, `kalyx`, `kosmo`, `kyto`, `kamp`, `krino`,
  `kyklo`, `casxi-cas` and `casxi-system`. The bundle is the one that reading that commit as
  `origin/main` gives, except that the ref read is the revision as written (`repos[].ref` in
  `core.json` and `manifest.json`, and diagnostics that name the ref); the artifact check "was
  this path ever in the repository" reads every ref but `origin/main` and `origin/HEAD`, plus the
  revision. A revision that does not resolve to a commit is the error `repo-ref-missing`: that
  repository is not read, and the run exits 1.
- `--worktree <dir>` reads koine from the working tree whose top level is `<dir>`: the files in
  its index (staged new files included; untracked, ignored and deleted files not) at their
  working-tree versions; `repos[].ref` is `worktree`. It cannot be combined with
  `--ref casxi-build=…`. Of koine's files that are not documents (a data file, source code, anything
  under `atlas/`) the bundle has no text: `npm run slice` reads one that a `context` entry names
  through git, as committed at the HEAD the bundle was read at, so commit a change to it before
  building the bundle, and build again after a later one (context entries, below). The extractor
  writes nothing to the working tree, its index or the repository: it runs only read-only git
  commands (`ls-files` without a file system monitor,
  `hash-object` without `-w`, `cat-file`, `log`, `rev-list`, `ls-tree`, `merge-base`) with
  `GIT_OPTIONAL_LOCKS=0`, so the index is not refreshed either. History (the timeline, the
  records' additions and amendments, document and ADR changes) is that of the working tree's HEAD
  (`extractor/lib/history.ts`). When HEAD is a branch that merged main in, that is HEAD is not on
  `origin/main`'s first-parent chain and one of its own first-parent commits is a merge whose second
  parent is on that chain, the history is replayed as main and then the branch:
  - `origin/main`'s first-parent chain up to K, the newest commit of that chain that HEAD contains,
    exactly as `--ref casxi-build=<K>` reads it: the PRs merged there are PRs, and the entities,
    status changes and path times they changed are theirs;
  - then HEAD's own first-parent commits after K, oldest first; they stay commits. One that is not
    a merge replays its changes against its first parent. A merge of main into the branch replays
    only the paths that differ from both its parents (its conflict resolutions): a path equal to
    its second parent's came from main and is not replayed again;
  - a status page, or a data file (`progress/data/<dir>/*.tsv`, `citations-known.tsv`,
    `extractor-warnings.tsv`), such a commit changes, when main changed it between the commit's
    merge base with K (`git merge-base`) and K, is the commit's file merged line by line with K's:
    the base is the file at that merge base, one side the commit's file, the other K's. A run of
    lines one side changed takes that side. In a run both changed where neither side added or
    removed lines, a line the commit changed takes the commit's and any other K's; lines both sides
    only added are kept, the commit's first and then K's, but a row both sides added once: a line
    of a data file, or a table body row of a status page. Other lines both sides added are kept on
    both sides: blank lines, headings, a table's header row and the delimiter row under it (two new
    sections with tables of the same columns keep both), list items and other text. Any other run
    both changed (git would report a conflict there) is merged by row (0.3's DD-263): a table body
    row is keyed by its first cell, a line of a data file by the whole line. A row of the base
    that either side removed is removed; one only one side changed takes that side's (one both
    changed, the commit's); a row only K added is kept, after the row K has before it; rows both
    added are kept as above. The run's other lines (text, headings, blank lines) are the
    commit's, and K's other lines there are lost; a side with two rows of one key in the run
    leaves the whole run to the commit's lines, and so does a side that changed a table's header
    or delimiter row in the run, or a data file's first line (its header) when the run starts
    there, so rows of two layouts are not put in one table. K's rows in such a run are then lost,
    as before 0.3's DD-263: a row K added is not on those commits, so the timeline records a
    `deleted` or `finding-removed` for it and it is back from the merge of main on, and a row K
    changed or removed is the commit's there. For a data file a changed line is a removal and an
    addition, so a line both sides changed is there in both versions. Each commit is merged with
    K on its own, as git merges the two, not onto the file replayed before it: a merge of main
    whose second parent is K, and every commit after it, keeps its own file (rows both sides
    added are there once, in the merge's order). So, outside the runs left to the commit's lines
    above, a row main added, changed or removed next to a row the branch changed is not lost,
    changed back or revived in the replay, and a row both sides added is not there twice, however
    often the branch merged main in; lines that are no rows, in a run both changed, still take the
    commit's. The merged file is held in memory, not written to the repository.

  A branch without such a merge, and HEAD on `origin/main`, are read from HEAD's first-parent log.
  A data file that a record on the branch lists (`artifacts`) and that the branch changed
  since K is kept, unpinned. The replay gives each commit the last export of `ledger` not later than it
  ([Reading the export](#reading-the-export)), so what the ledger recorded after K is dated on the
  branch's commits, though the branch did not do it; `npm run diff` reads both its sides at one export for
  that reason (below), and a run by hand can name one with `ATLAS_LEDGER_REF`. Limits: every source
  reference names the HEAD commit, so its GitHub link shows the committed version; a file only in the
  working tree has no history and gets the warning `timeline-path-unknown`.
- `--void-adr <nnnn>` (repeatable) names an ADR number voided in the ledger, and `--leased-adr
  <nnnn>` (repeatable) one the ledger still leases: the numbering check `adr-numbering` takes both
  as held (the ADRs' numbers, the voided and the leased ones together run from 0001 without a gap;
  a placeholder does not stand for another number). A leased number holds its place while its ADR
  is not merged, is merged after a later one, or is not used until it is voided (DD-265, OD-D338).
  An ADR that holds a voided number is `adr-numbering` too, naming the number: a voided number is
  never given again (ADR-0076 decision 7), and no ADR held it when it was voided (DD-272, OD-D345).
  The extractor reads the ledger branch only for the projects in 台账 ([Reading the
  export](#reading-the-export)), not its leases: `npm run ci-extract` reads them and passes the
  voided and the leased numbers (台账引用, below), from the branch's main group whenever the branch
  reads, whatever the effectivity table says (after the last project in 台账 rolled back too,
  DD-266); there are none before koine, kalyx, kosmo, kyto and krepi all read 台账 (ADR-0076
  decision 7).
  Without `--void-adr`, `--leased-adr` and `--ref casxi-build=…` (the CI entry's run, which passes
  them), a run at `origin/main` (the pusher's) and a `--worktree` run read them themselves at the
  commit they read, as the CI entry does (`ci/ledger-refs.ts` `readLedgerRefs`; `extractor/main.ts`
  `readLedgerAdrs`, DD-260), and print one line saying which (`voided none; leased none` while
  there are none), or that none were read and why (`not read (…)`: no `origin/ledger`, a branch that
  does not read or replay, a ledger spec that does not read; DD-266); the run goes on. With
  `ATLAS_LEDGER_REF` set they come from the export it names, as the rest of what the run reads of the
  ledger does ([Reading the export](#reading-the-export)).
- `--ledger-review <file>` names the result file of the periodic review of the ledger (`npm run -s
  ledger:review -- --out <file>`, Periodic review below): its diagnostics (codes `ledger-…`) join the
  bundle's as they are, so `/quality` lists them; the pusher gives it (OD-D279 question 4). What the
  review read (main, the `ledger` commit, its seq and its commit's time, and `failed` when the review did
  not run to its end) is `ledgerReview` of `core.json`, and `/quality` says it above the ledger group,
  beside the seq the other diagnostics come from: the review runs apart from the generation, so as a
  rule it read an older export. Without the option the bundle has no such entry. They do
  not count for the exit code, which stays the extractor's own: the review's errors fail the review's
  own run (its workflow), and the bundle that carries them is still written (设计定). A file that does
  not have the review's form (not JSON, no `diagnostics` list, a level other than error, warning and
  info, a code not `ledger-…`, a `src` without a repository key, a path and a commit) is a usage
  error, exit 2.
- `--diff-list <file>` also writes the diff list of the koine commit read to `<file>` (a TSV; the
  diff list, below the entity diff in this section) and prints its counts; the bundle is the same
  with and without it. A `<file>` whose directory does not exist, or that is a directory, is a usage
  error, exit 2, before anything is read.
- Commits and PRs are read in the repository the text writes, koine, casxi-build and build being
  one repository (`casxi-build@<sha>`, `casxi-build#<n>`): `main@<sha>` after a repository name
  (an owner prefix such as `casxi-lab/` allowed, and between them only spaces, backticks or
  `origin/`) is that repository's commit in every document (`shared/ids.ts`); a repository key
  within a longer name (`homelab-build#136`) is none. A `#<n>`, `PR #<n>` or `main@<sha>` the text
  writes no repository for is text and no reference (0.2's DD-163, DD-196): the site marks
  `PR #<n>`, the numbers of its list or range after it (`PR #17–#29`, `PR #341、#342`) and
  `main@<sha>` as unresolved (`src/components/markdown/plugins.ts`; no link, the
  title 没有写仓库，未解析). Only the old reading (below) still gives it a repository, in a page of
  `archive/` and in a record without front matter: a number is koine's PR, and a `main@<sha>` is
  the component's in a component's history record, the frozen tree's (`casxi-cas@`,
  `casxi-system@`) in the records of `progress/history/cas/` and `progress/history/system/` (now
  under `archive/`) unless koine's first-parent history read has the commit (those records were
  written in koine; then it is koine's), and koine's elsewhere. A commit is one entity whose id
  has the first 7 digits of its SHA: a record's `merges`, `baseline` or (a checkpoint's) `commit`
  that writes more (8 in the front matter) names the same entity when the repository read has the
  commit (reachable from the head read); a repository that is not read keeps the id as written. A link to a koine PR
  reads as `koine#<n>`. An unpinned koine file a record lists that is at none of its merges is
  kept, pinned to the merge of the PR that added the record, when that PR changed it.
- A history record (`progress/history/`) with front matter is read from it only (`readRecordHead` of
  `extractor/sources/records.ts`, koine/0.3/A02/T01; koine's `docs/governance/metadata.md`, 历史记录):
  each field is what its key writes, and a key the record does not write is none (no task, no PR, not
  0 used), whatever its text says; nothing of the text fills or corrects it. Its text gives the title
  (the H1) and what is only shown: the first clause of 性质, the line of the criteria line, and the PRs
  and ADRs it names beside its own (`mentionedPrs`, `citedAdrs`). Front matter that does not parse is
  front matter with nothing in it. The same holds in the timeline (`recordHead`), and of a proposal's
  task, batch, criteria and `decided_by` (`proposalHead`), whose id is its
  title's, else its front matter's `id`, and whose family is its file name's (`cas-*.md`) or its id's
  (`SYS-…`).
  - What it gives a task (`extractor/join.ts`): its batches and their ticks; a criterion a plan
    change reopened (`criteria_reopened`) counts as checked by the last tick since only (DD-251):
    that of a batch after `after_batch`, or of a record outside a numbered batch or of another task
    added after the plan change, as the ledger's projection counts it; `criteria_others` ticks
    another task's criterion (`via: 'criteria-others'`). A PR's tasks are those of the batch records
    that write it in `prs` or `budget_prs` and of the records it added.
  - The budget a task used (`Task.budgetUse`, 0.1's DD-18), by the unit of its budget cell: for 批
    the koine PRs that added its batch, close, stop and single records, and its decision records
    that tick a criterion or move a counter; for `atlas/` 的 PR the koine PRs, and for PR the
    implementation repositories', that its batches write in `budget_prs`, else in `prs`. A PR
    that adds such a record and changes `atlas/` as well is an `atlas/` PR its record does not
    write, and is counted with them. `stated` is `budget_used` of the latest record that writes it.
    A budget in PR counts the implementation repositories' only, whatever the composition in brackets
    says of koine's: of a task whose budget counts those too the figure is less than was used, unless its
    records write `budget_used` or `budget_prs`, and the task page names it 实现 PR 数.
  - The files of its `artifacts` stay as written: one that is not at its commit, or that no rule below
    finds, is the info `artifact-unconfirmed`; one written without a commit takes the commit found.
  - `npm run -s record:heads` (`scripts/compare-record-heads.ts`) compares every record of a bundle
    with its front matter, key by key: the field is the key's value, and none where the key is not
    written. One line per difference (record, key, the front matter's value, the entity's), then the
    counts; exit 0 without a difference, 1 with one, 2 without a bundle or on a usage error. The commit
    an artifact written without one was found at, and commit ids cut to 7 digits, are no differences.
    `frozen` has no field in the entity and is counted apart. The same over the records of the working
    tree as the reader gives them is `tests/records/record-heads.test.ts`.
- An ADR with front matter gives its projects, relations, delivered criteria, concluded owner
  decisions and basis from it only, also when it does not parse (`extractor/sources/adrs.ts`,
  koine/0.3/A02/T01). The other side of a relation is computed from the relating ADR, and a relation
  is `noted` when the later changes of the ADR it relates to (its 后续变更 bullet or section, shown as
  written) write the relating ADR's number. The links of the 状态 bullet are taken as links, whatever
  the sentence around them says: those to history records that are no `basis` are its process
  records, those to anything else but an ADR the pages its status rests on (`authorities`).
- The old reading (`extractor/old-reading/`, koine/0.3/A02/T01) holds the functions that derive a
  fact from the wording of a page, in one module whose only entry is `index.ts`
  (`tests/old-reading/module.test.ts`): those of records, the timeline, the join, ADRs, bare
  references, status pages, and one of the plans: `criterionPrereqTable` of `plans.ts`, the
  prerequisite table without its 关系 column (kyto 0.1 before its migration; the archived kyma 0.1).
  Target scopes have none: a page of a closed stage or in history gives what its columns give, by
  the old headers above. It is closed: no rule is added to it, and a page it misreads gets the field.
  `progress/data/koine-0.3/a02-t01-old-reading.tsv` lists its files with their SHA-256 and the
  functions `index.ts` takes from each, and the test above fails when one is added, removed or changed;
  a change that has to be made writes the list again (`shasum -a 256 extractor/old-reading/*`), and its
  pull request says why. Two lines were added to keep a reading, before it was closed: the merge of a
  homelab-build pull request, which is no longer read as koine's `build#N`, is
  left out of the record that writes it (`mergeHits` of `records.ts`), and “仓库 的 `main@<sha>`” is
  still that repository's commit on the pages it reads (`pageRefs` of `references.ts`), while elsewhere
  a word between the two names no repository. Each of its functions is called with the `Permit`
  that `OldReading.permit` (`permit.ts`) gave for the file, the one judgment of whether a page may
  be read so, from the ledger effectivity table (T55) of the commit read and from whether the file
  has front matter, for one of these reasons:
  - `no-front-matter`: a record of a directory whose project is not staged (`cas`, `system`, `roadmap`,
    `linear.md`), or an ADR, without front matter;
  - `archived-reference`: a bare reference in a page of `archive/`;
  - `before-switch`: a record without front matter at a commit before its project's switch, the
    page of a stage closed before it, and the prerequisite table without 关系 of a stage plan at a
    commit before koine's switch (the plans are koine's pages, whatever project they are of);
  - `pr-before-switch`: the title and branch of a koine PR merged before koine's switch
    (koine@b7923f02), which name its project and tasks. A PR merged since has the tasks
    of the records it added and of the batch records that write it; its project is that of the records
    it added, else of the records it changed, else of the status pages it changed, else that of the
    tasks of the batch records that write it, else `build`;
  - `not-switched`: the page of a project without a row (or in 影子) at a commit where another is
    switched, counted with its project.
  A project whose row says 已回退 is judged as a switched one, and the row is the error
  `ledger-rolled-back`: since koine#1693 (OD-D653) nothing is read by the wording of a page written after
  the switch, so a rollback first reverts that pull request (Rollback, below).
  So a record without front matter in a staged project's directory is read by its file name and title
  only once the project is switched. The calls are counted by function, reason and file: one info
  `old-reading` per function and reason. A parser of a page takes the `OldReading` as an argument;
  a call without one (a text read on its own, in a test or a script) has no table to judge by and reads
  the page as one before the switch, so the extractor passes it at every call.
- Where a value comes from (`Core.origins`, `shared/model.ts` `Origins`; koine/0.3/A02/T01 D4): every
  value of an entity and every edge has an origin mark. `FIELDS` and `EDGES` of `shared/origins.ts`
  say of each field and kind of edge what it is, and where the origin depends on what was read, the
  code that assigns the value marks it (`extractor/lib/origins.ts` `OriginMarks`). The origins:
  `ledger` (the export's events or snapshot tables), `column` (a column or a fixed cell of a table, a
  data file, or a place the rules fix, as a heading, a numbered item or a labelled line), `field` (a
  key of front matter), `derived` (computed from those, from git or a path, or a rule's initial value)
  and `old` (the old reading), which only a caller with the `Permit` of the old function can put on.
  The marks are apart from the entities: `default` gives the origin most values of a field have, by
  kind of entity, `edges` that of an edge, `except` the ids whose value has another, and `old` the
  calls of the old reading as the info `old-reading` counts them. A value put together from others is
  `old` when one of them is, and an aggregate edge (`Edge.aggregate`) is `derived`. Without a mark are
  the entity's name (`id`, `kind`, `title`, `project`, a `url`) and its `src`, what says how it was read
  (`fromFrontMatter`, `stateSource`, `confidence` and the like), `ledger`, which is a source itself, and
  the texts shown as written, which `text` lists by kind: their source is the entity's `src`. The
  project of a PR and of a commit is marked, as it is worked out, and so are the PRs and the ADRs found
  in the text of a record (`mentionedPrs`, `citedAdrs`). `backlinks.json` and `timeline.json`
  have no marks; the bare references an archived page is read for are among the calls in `old`. A
  bundle without `origins` was written before the marks, and one whose `default` lacks a value field of
  `FIELDS` by an earlier `atlas/`. A value that needs a mark and has none is the error
  `origin-missing`, as is a field `FIELDS` does not have. A task that the
  export's rendered page lists and T56 does not has the work state of that row, marked `ledger` and
  without a seq. A field made of several sources has the mark of the register's part: `decidedBy` is
  `ledger` when the ledger names one of them, though the ADRs that conclude the decision come from
  their heads (the `concludes` edge says so). A seq of 0 is T56's: no event of the task yet.
  `doc.proposal` is marked `field` as a whole, though its family is its file name's or its id's and its
  id may be its title's; and at a commit before the overview's columns, what the sentences after its
  table give of a project has the default mark.
- A record's artifact pinned to a commit is checked at that commit only when the commit is
  reachable from the head read for its repository (`origin/main`, the `--ref` revision, or koine's
  HEAD with `--worktree`; one `git rev-list` of that head per repository). A commit that head does
  not reach is treated like one the repository does not have, whether or not the clone still holds
  the object (history rewritten since, a branch never merged), so a fresh clone and an old one give the
  same bundle: the pin front matter writes stays (`artifact-unconfirmed`, above); in a record without
  front matter the pin is dropped, the info `artifact-pin-dropped` says the commit "is not a commit
  reachable from the <repository> head", and the file is read as an unpinned one.
  The merges of a record and of a task count only when reachable in the same way. Repositories the
  extractor does not read keep their pins as written.
- The project table of `progress/README.md` is judged by the stage checks (below), each row once, as
  an error. A row's status page is the first link of its 当前权威记录 cell only, as the parser reads
  it (an inline or reference link, an autolink or an extended one of GFM, email ones too; 0.2's
  DD-150); when that link is not a stage status page, a page `progress/projects/<project>-<x.y>.md`
  of the commit with the stage plan `plans/<project>-<x.y>.md` of the same name, the row is
  `readme-record-link` and nothing else is judged on it. The status page of another stage than the
  project's row of the ledger effectivity table (T55) gives, one in 影子 or 已回退 too, is
  `readme-record-stage`: an instantiation changes both places in one pull request (0.3's DD-451).
  A 工作状态 cell other than exactly PLANNED
  or IN PROGRESS (BLOCKED, COMPLETE, CANCELLED, or a value with more text after it) is
  `readme-state-value`; the message gives what the page gives: PLANNED when every status row of it
  is PLANNED, also when it has none, else IN PROGRESS. PLANNED on a page that has started work, and
  IN PROGRESS on a page whose status rows are all PLANNED or that has none, are `readme-state-stale`
  (the site's project page marks it). The status rows of a page are the rows of the T08 and T09
  tables of it and of its milestone pages whose first cell is a milestone or task ID, for every
  project (0.2's DD-148); no other table's rows count. An overview without the project table is
  `readme-project-table`, a row without the header's cells `readme-project-row`. After the
  migration's header (`Project|状态|工作状态|…`) only the rows whose 状态 is 进行 are judged, and of
  those whose 工作状态 is 见台账 only the link. On a page these checks judge, the reader of the
  overview says none of this again (0.3's DD-226): a work state out of the vocabulary, no project table and a row
  without the header's cells are reported here only, once; on a commit read as history, where the
  checks do not run, the reader reports them.
- Exit status: 0 on success; 1 when koine cannot be read or an error diagnostic remains; 2 on a
  usage error (an unknown option or repository, a repository given twice, `--worktree` with
  `--ref casxi-build=…`, a `--void-adr` or `--leased-adr` that is not four digits or is 0000).
- The table spec, read from koine at the commit read, never kept here (`extractor/lib/spec.ts`):
  the `## 表类型` section of `docs/governance/metadata.md` (the summary table, each type's column
  table `| 列 | 值类型 | 必填 | 说明 |` and the variants its lead writes as backticked `a|b|c` strings
  after its word 变体 (a header written before it is the column list's);
  a column name may give another name in `（或“X”）` or `（<project> 为“X”）`), the enumerations of
  its value types (工作状态, 验证结果, 发现状态, 样件状态) and the repository and project key
  tables of `## 引用的写法` (the columns of T27, split at its row keys). Two of these are fixed
  notations within a cell of a column table, for which that page has no rule of its own; they are
  written here and are read in no other wording: the other name of a column in the bracket that
  ends its 列 cell, `X（或“Y”）` (T18's `内容（或“要点”）`, T34's) or `X（<project> 为“Y”）`, one name per
  bracket (`columnName`), and the scales of a budget, the backticked values that follow 规模 in the
  说明 of T02's 预算 (`` 规模 `S`、`M` 或 `L` ``: joined by `、` or 或, ending at the first text that is
  neither; `budgetScales`). Every reader finds its
  tables by the spec: a table is of a type when its header, cell by cell, is the type's column
  list or one of its variants; columns are taken by their position in the column list, so a
  header renamed in the page alone is read under its new name. Work states, verification results,
  finding states and sample states are the spec's (`extractor/lib/vocab.ts`; CANCELLED, the state
  of a cancelled task, is the extractor's own); finding prefixes and decision letters are the
  project key table's (ED and DS too), and the numbers of a frozen or archived project
  (`Project.state`), with decision numbers without a letter, are archived namespaces: their
  register rows are not entities. The spec of a run is the
  one at the head read (`--ref`, `--worktree`): `buildBundle` runs the extractors with it, and the
  bundle carries its keys (`Core.ids`), from which the site, `slice` and `query` configure the
  identifier grammar (`src/data/atlas.ts` `buildAtlas`, `shared/ids.ts` `configureIds`; before that
  no repository key, finding prefix or decision letter is known, and no project is staged: of the
  work IDs only System's and CAS's, with their own shapes, are read). A bundle written before
  koine/0.3/A02/T02 does not name the projects of staged work IDs (no `Core.ids`, or one without
  `staged`): `buildAtlas` reads them from the bundle's own version entities (`<project>@<x.y>`,
  their kind and project only, no text), leaving out System and CAS (`stagedProjectsOf`); without
  `Core.ids` it configures the staged projects alone (`configureStaged`), and the other keys stay
  unknown, as before. `Core.ids` also names the founded projects (`founded`, the key table's in
  its order), from which `buildAtlas` configures the projects the site draws (Project styles,
  below).
  A head whose page has no `## 表类型` section (a commit before
  ADR-0078, as `--ref` or `replay` read them) is history: it is read with the spec of the
  repository's main head (`origin/main`, else `main`) and every page with the old headers below,
  and, when the head has no `metadata.md` at all, with the main head's metadata rules; the one info
  `spec-missing` says so. Without a spec there either, no table of a type is read (the same info).
  Diagnostics: a type the
  extractor reads that the page lacks or cannot be read, or a key table that is not there, is one
  `spec-type-unread` (warning), and that type's tables are not read; a key of the project key
  table that is not a project (ktema, below) is the info `spec-key-untyped` (its message from when
  the model listed its projects), and nothing is read as its.
- The projects (`extractor/lib/projects.ts`, koine/0.3/A02/T02 D2): the keys of the project key
  table of the spec read, in its order, but those `PROJECT_RULES.notProjects` names (ktema, a
  repository key and no project, OD-D361). A project is founded (OD-D356) when its 主线字母 cell is
  not "—" (krepi, kalyx, kosmo, kyto and koine at koine `a1ef3e37`): only a founded project's
  current pages are read as such (its delivery plan, stage plans and status pages, target scope,
  records of the dated kinds, stage checks, replay and its column of T30), its stream letters are
  the table's, and its work IDs are known (`Core.ids.staged`). The archived and frozen projects
  whose old writings history still has are `LEGACY_PROJECTS` of `extractor/lib/legacy.ts` (kyma's
  stream letters and stage IDs, the stage plans and status pages of cas and system); the archive
  (`plans/archive/`, `progress/archive/`) is read for every project of the table.
  Whether a project's dependency cells may name another project's work is the table's too, its last
  column 依赖可跨项目 (`mayNameOthers`; ADR-0122 decision 12, 0.4's DD-538): 是 makes
  `plan-dep-foreign` a warning and the stage checks do not judge such a cell; anything else, a
  table without the column too, is the stricter reading, the error `stage-dep-foreign` (OD-D355,
  DD-276). `PROJECT_RULES` is the one list of the per-project readings the table does not give, each
  a project named or the stricter default: koine's three readings of its TS-17 cell
  (`reservedFirst`, `passOver`, `noteWaits`). A project founded by its row of the table and its pages
  needs no change here (the invented project kzeta: `tests/fixtures/kzeta/`, `tests/plans/kzeta.test.ts`): a
  project without tables of its own has its target scope read by L02 and L07 (`parseCodeScope`
  of `extractor/sources/plans-scope.ts`), its codes by its row's 代码的形状 (D3), and the readings
  without a rule of their own (krepi's ledger tables, kyto's retired IDs, the repository aliases of
  `projectRepo` in `extractor/sources/records.ts`) stay with the projects they name. Without a spec no project is known.
  The old headers of history, frozen and archived material, closed stages and earlier versions of
  the target scopes are listed in `extractor/lib/legacy.ts` (the table of old writings: each
  entry's type and the pages it is read on) and read only on pages that are not current (and on
  every page of a head read as history): the archived status pages, a project's status pages other than the one the overview's row links
  first, the versions the timeline replays and the historical register rows, and the frozen and
  closed stage plans; the parsers take a `legacy` option for a version given to them (`StatusPageOptions`,
  `PlansOptions`, `parseProgressReadme`). The timeline takes a version's findings from the tables the
  checks and the reader of the current pages take (`findingTablesOf` of `extractor/sources/stage-read.ts`:
  those under `## 发现登记`), by the old headers of T14 too, as history keeps them, and their states by
  the spec's values alone: no version of a page has a findings table elsewhere or another state. The
  timeline's page cache is keyed by the spec's fingerprint (not by where on the page its tables stand, 0.3's
  DD-512) and the old writings' digest too. A change of the spec that renames or replaces a
  header history still writes the old way adds the old header to `extractor/lib/legacy.ts` in the
  same change: a commit before the spec (as `--ref` and `npm run replay` read them) is read with the
  spec of the main head at the time of the run, and history only through that table. The stage
  plan of a closed stage (a version before the project's current one in the version table, the
  current one as `progress/README.md` names it) is read with the old writings too, as the frozen
  plans of `plans/archive/` are; the plan of the current stage is read by the spec only, where an
  unread table of T01–T03 reports `plan-no-milestone-table`, `plan-no-task-table` or
  `plan-no-checkpoint-table`, an unread queue (T04) is the stage checks' `stage-queue-missing`, and
  the rows of T05–T07 are not read, with no diagnostic. Status registers that are not read are reported
  too: on a status page, a table under `## 发现登记`, `## 待负责人决定` (its `### 已决定` included),
  `## 版本检查点` or `## 样件登记` (the sections the summary table names for T14, T12, T11 and T15)
  whose header is not that section's type (T13 too under `## 待负责人决定`) is `table-header-drift`
  (warning) and not read; a page that is not current accepts the old headers there as well. The
  rows of a `## 样件登记` are samples only on the project's current stage page, the first link of
  its row in `progress/README.md` (koine/0.3/A04/T06, OD-D633): a sample is `sample:<project>:<n>`
  by its row there. A page that is not current with rows there is the info `sample-closed-stage`;
  its rows are not samples but are still checked as above (DD-450). How a new stage's page takes
  the rows over is [T15](../docs/governance/metadata.md#t15-状态页样件登记)'s.
- Rules read from koine at the commit read, never kept here: the front matter kinds and keys of
  history records and ADRs, the ADR relation types, the fields of the research, architecture,
  governance and product documents and the target-research groups are the tables of koine's
  `docs/governance/metadata.md` (`extractor/lib/metadata.ts`). A record's `kind` outside them, an
  ADR's or a document's key is a warning (`record-front-matter-value`, `adr-front-matter-field`,
  `doc-front-matter-key`; a `kind` other than the document's category, `doc-front-matter-kind`); a
  record's key is the error `front-matter-key` of the front matter checks (below), reported once;
  a table not where the page puts it is `table-header-drift`, a row the extractor cannot read (a
  适用 term it does not know, a group row that is not a directory and a project key) is
  `metadata-rules-unread`, and a commit without the page gets the one info
  `metadata-rules-missing`. Without its table no key, relation type or field is checked and a
  record's `kind` is checked only against the record kinds the site models; a document's `kind`
  is checked against its category either way. A target-research document belongs to its group's
  project (`docs/research/cas-target/` to kalyx).
- The values of three front matter keys are the page's too, read from the start of the 值 cell of
  the key's row as `scripts/check_metadata.py` read it (backticked values joined by `、` or `或`):
  an ADR's `status` (the ADR key table), the `lifecycle` of a research, architecture, governance or
  product document (the field tables; also the values a category's default lifecycle of
  `documents.md` can take) and a sample record's `event` (the table of record keys by kind). A
  front matter value the cell does not give is not written into the entity (an ADR's other
  `status` is the warning `adr-front-matter-field`, and the ADR is read as accepted); a row
  that gives no values is `metadata-rules-unread`, and then, as without the page, no value of that
  key is read. A value the cell gives that the model's type does not have (`Adr['status']`,
  `Lifecycle`, `HistoryRecord['event']` in `shared/model.ts`) is the error `metadata-value-untyped`
  and is written into no entity, so a new value needs the type and the site changed in the same
  change.
- kyto's code catalogue: each row of the `## 代码目录` tables of `plans/kyto-target-scope.md`
  (`| 代码 | 名称 | 归属 | 落点 |`, one table per domain) is a code entry `scope:kyto:<code>`, read
  as kosmo's (`extractor/sources/plans-scope.ts`): the name, the domain (the `###` heading), the
  research section the code cell links and the 拆分的代码 cell as text. 落点 is kept as written and
  gives no version, 归属 is not read, and the 代码 column of the 条目 table stays unread here (the
  three cells of the target scopes read it into `cells.codes`, below). Each row
  that cannot be read, or not fully, is one warning: a row of a table whose first header is 代码 but
  whose header is another (`table-header-drift`, not read), a first cell that is no code
  (`scope-code`), a code read before (`scope-duplicate`), a code cell that links no file under
  `docs/research/` (`scope-code-research`, read without research). A section without such a table
  is one `table-header-drift`, a stated total (清单共 N 个代码) other than the codes read
  `scope-count-mismatch`; a commit without the section has no codes and nothing reported. A code is
  what the shapes of its project's row of the project key table match (column 代码的形状, DD-149;
  `extractor/lib/vocab.ts` `codeShape`), in every code catalogue and in the code checks of front
  matter (below). krepi's code catalogue (`plans/krepi-target-codes.md`) is read whether or not
  `plans/krepi-target-scope.md` is there (DD-158); a missing scope page is still `plan-missing`.
- Front matter checks moved from `scripts/check_metadata.py` (`extractor/sources/front-matter.ts`;
  koine/0.3/A01/T00 batches 2 and 3, batch 3 deleting the script and its tests; each Python function
  and test and where it went is in
  `progress/data/koine-0.3/a01-t00-port-map.tsv`), all errors, on every Markdown file outside
  `atlas/` and `node_modules/` at the head read (not on a head read as history):
  `front-matter-required`, a file without front matter where it is required (every numbered ADR,
  proposals other than `cas-*.md`, dated records in the record directories of `progress/history/`,
  the templates other than the frozen CAS proposal record, and the research, architecture,
  governance and product pages the category table places that are not frozen material);
  `front-matter-place`, front matter anywhere else (the historical decision alias, frozen material,
  other files); a file in the archive directory is placed by its original path.
  `front-matter-value` (`doc-front-matter-value` on the four kinds): a value against
  `docs/governance/metadata.md#引用的写法` and the value cells of the field tables, for the keys the
  document's kind allows (record kinds from the kind table, the common keys and the keys by kind;
  ADRs and proposals from their key tables; the four kinds from the two field tables) once its kind
  is one used in its place: task and milestone IDs defined in the stage plans and their milestone
  pages (a cancelled ID, an archived CAS ID only in history and ADRs; a System ID of the System plan
  archive; kyto's retired IDs only where history is kept), existing ADRs, criteria, PR, commit and
  tag references of the repository keys, finding and decision numbers of the project key table (ED
  and DS too), project keys, the enumerations (ADR and proposal status, lifecycle, sample event), an
  unquoted date (`dates` of the parse layer), counts and positive integers.
  `template-front-matter`: a template value that looks like a concrete identifier, reference or
  date, a template context entry that is a path. `template-keys`: a template's head lacks a key the
  spec gives its kind (a record kind's keys of the table of keys by kind and its required keys, the
  common keys aside; every key of the ADR and proposal key tables; every field of the four kinds), so
  each template shows every key of its kind. `template-layout`: a record kind's 模板 cell of the kind
  table links another template or none (not judged when no cell of the table links a template, as in
  the tests' invented repositories, whose page has its links written as text; on koine's page the
  column 模板 is of value type 链接, so a cell whose link is written as text is the gate's
  `spec-cell-value`, below), a template the table links for some kinds has a head of none of them, or
  the single record's template lacks its section `## 冻结` once, the next heading of level 1 or 2
  after it `## 本批的改动` (koine/0.3/A03/T00 D4, inventory no 38–47; `templateProblems`).
  The layout is judged as far as tools read it: the YAML block, the criteria line and the title
  (above), and those two headings, where the extractor, the gate, the slice and `record new` split a
  single record; the other headings, the lists and the prose of a template guide people and are not
  judged. On the four kinds: lifecycle only where it differs
  from the category's default, successor with lifecycle legacy and in its forms, research in a
  target group directory, topical research with projects and the others without, the date line and
  the snapshot commits of the lead against date and baseline; `research-code-unmatched`: the codes
  of a target group's domain document against its code sections (level 2 or 3, in order, once each,
  of its own domain) and against the group's code table, the section its 代码表 cell links, read
  whatever other page exists (DD-158), in both directions. `record-criteria-reopened`: the entries
  of criteria_reopened, and across a task's records that a reopened criterion was checked up to
  after_batch and checked again by a later batch before a close. Batch 3 added the rest:
  `front-matter-invalid`, the block: closed, at line 1 without a byte-order mark or anything before
  it, written as `metadata.md#块的写法` allows (no `$`, backtick or Markdown link, no YAML comment,
  anchor, alias, tag, directive or document marker, no nested block mapping, block scalar or single
  quote, plain values ASCII tokens, a mapping of snake_case keys, no key twice; YAML 1.2, unquoted
  dates as the parse layer's `dates`). `front-matter-kind`, `front-matter-key`,
  `front-matter-required`: a kind used in the document's place, the keys its tables allow, the keys
  their 必填 cells require (T22's parenthesised additions of ADR-0081 are not required; the keys
  ADR-0081 added are checked as keys only), exactly one of `criteria_checked` and
  `criteria_unchecked` in the kinds that have a `batch`. `front-matter-layout` and
  `record-criteria-line`: the lines after the block, and the criteria line of
  `metadata.md#批次记录` (`本批勾选：Dk…` or `本批未勾选（第 n 次）`, no spaces in the keys; the two
  legacy shapes only in records dated before `REQUIRED_FROM`) against the criteria keys; the record
  reader reads the same grammar (a line outside it ticks nothing). `front-matter-path` and
  `record-context`: the paths of this repository in `artifacts`, an ADR's `basis` and a start
  record's `context` exist at the first-parent commit that last changed one of these three keys (or
  added the document; DD-194, OD-D254: a change of other keys, such as a backfill, does not move
  it), in the working tree when the three keys are not committed as read, an archived
  file under its original path; context entries' forms, anchors, lines, baseline commits and the
  limit of 20. A local `--worktree` run judges at the branch's commits: a file main deleted after
  the branch left it is reported by CI, which reads the merge ref. `adr-later-change`: the relation types and keys of `relations`, and the target of a
  revises, reinterprets, supersedes or partially-supersedes relation (the noted column of the
  relation type table) names the relating ADR in its 后续变更 bullet or section. The text of these
  is shown as written and gives no relation; a relation is `noted` when it writes the number of the
  relating ADR (`adrs.ts`, below).
  `front-matter-value` also: a record's `date` is its file name's, `date_end` later, `context` only
  from `CONTEXT_FROM`, an ADR's `date` its 日期 bullet's. `record-size`: a dated record from
  `SIZE_FROM` on above 16 KiB is an error, above 8 KiB an info (the checker's warning, which does
  not block a merge), a single record's section 冻结 and the rest counted apart, each part a finding
  of its own (ADR-0083 decision 17); `npm run sync`, and so the log of ci-extract, lists each such
  record after the diagnostics as `path: N bytes` (a single record's part with `(section 冻结)` or
  `(the rest)`). A single record in its draft stage (`shared/single.ts` `draftStage`: its head holds
  none of `frozen`, `batch`, `criteria_checked` and `closes`) is judged on its start side: those keys
  are not required and it has no criteria line yet (ADR-0083 decision 8). A document whose kind is
  missing or not used in its place gets no value check here. Locally, `npm run sync -- --worktree ..` and then
  `npm run -s query -- diagnostics <path>` show a file's front matter diagnostics.
- Stage checks moved from `scripts/check_krepi_stages.py` (`extractor/sources/stages.ts`; koine/0.3/A01/T01
  batch 1, which ported the reading of the stage plans, the dependency graph and guardrail 9; each Python function
  and test and where it went is in `progress/data/koine-0.3/a01-t01-port-map.tsv`), all errors with the checker's
  messages, on the Markdown documents at the head read (not on a head read as history), for each founded project
  (`extractor/lib/projects.ts`; krepi, kalyx, kosmo, kyto and koine at koine `a1ef3e37`), each on its own with its
  prefix and streams. Every stage plan `plans/<p>-<x.y>.md` and its status page
  are read, with the milestone pages of a split stage (ADR-0066) in the order of the index plan's milestone rows. The
  tables are taken by the spec wherever they stand on the page: on a plan page the rows of T01 and T05 whose first
  cell starts with `<p>/` are definitions, or cancellations within the index plan's `## 取消的任务`, and so are those of
  the task tables (T02) in the milestone sections (`### <ID> <名称>`, a milestone page's title), where the spec places
  them (the one reading of the task rows, `taskTables`, which the stage plan reader takes too; a task table elsewhere
  defines no task, 0.3's DD-221); on a status page the
  rows of T08 and T09 are status rows; the queue is the first T04 table of `## 推进队列` (the one reading of the queue,
  `queueTable`, which the stage plan reader takes too); checkpoints are the rows of the T03 tables of `## 版本检查点`; a
  closed stage's pages are read with the old writings too. The checker read every table row that starts with an ID.
  `stage-page-missing`, `stage-page-unpaired`, `stage-page-row`, `stage-page-undefined`: a stage's status page, the
  pairs of milestone pages, their rows and milestones. `stage-id-invalid`, `stage-id-stage`,
  `stage-definition-duplicate`, `stage-definition-row`, `stage-parent-missing`: IDs of the project and of the stage of
  their file, defined once in rows of six (task) or three (milestone) cells, under a defined milestone.
  `stage-cancellation-row`, `stage-cancellation-duplicate`, `stage-cancelled-defined`, `stage-dep-cancelled`,
  `stage-status-cancelled`, `stage-queue-cancelled`, `stage-cancelled-named`, `stage-range-cancelled`: a cancelled task
  is a row of four cells, once, then never defined, depended on, given a status row, queued or named outside the
  cancelled-task tables (and krepi's `### 作废编号` of `plans/krepi-id-migration.md`), history and decisions.
  `stage-dep-undefined`, `stage-dep-later`, `stage-dep-foreign` (a project whose 依赖可跨项目 is not 是),
  `stage-dep-performance`, `stage-dep-cycle`: the dependency cells. `stage-status-row`, `stage-status-duplicate`, `stage-status-note`,
  `stage-status-unpassed`, `stage-status-undefined`, `stage-status-missing`, `stage-complete-dependency`: status rows of
  four cells and the spec's words, one per ID, notes of at most 300 characters, COMPLETE with PASS or QUALIFIED (FAILED
  in P work), every milestone with a row, COMPLETE only after its dependencies. `stage-queue-missing`,
  `stage-queue-position`, `stage-queue-foreign`, `stage-queue-duplicate`, `stage-queue-unqueued`, `stage-queue-order`,
  `stage-queue-dependency`: the queue (TS-17) lists each task of the stage once, from position 1 without a gap, after
  the unfinished tasks it depends on. The stage plan reader judges none of what these checks judge (DD-169, 0.3's
  DD-220): an ID defined twice, of another stage, or cancelled and defined, a dependency undefined, cancelled or in a
  cycle, the queue, and the checkpoints' tags, members and positions are reported here only, once. Nor does the reader
  of the status pages say again that a row's work state is out of the vocabulary (`stage-status-row`) or that an item of
  下一步 starts with no task (`next-step-shape`; 0.3's DD-223), but on a page these checks do not judge: one in history,
  one of `progress/archive/`, one of a stage without a plan, a row of another stage or project. `stage-checkpoint-tags`,
  `stage-checkpoint-row`, `stage-checkpoint-overlap`,
  `stage-checkpoint-positions`, `stage-checkpoint-missing`, `stage-checkpoint-order`, `stage-checkpoint-reserved`: the
  version checkpoints (ADR-0019). `stage-handoffs`, `stage-depth`, `stage-depth-unstated`, `stage-depth-differs`:
  guardrails 2 and 9, the depth limit read from the small table 链深上限 (T63) at the end of 护栏 of `plans/<p>.md`: a
  delivery plan that does not give it in one table of one row with a positive integer is `stage-depth-unstated` and its
  depth is not judged (no limit is written in the code); a sentence of 护栏 that says 链深上限为 N with another N is
  `stage-depth-differs`, and the depth is judged by the table (0.4's DD-538). `stage-reference-undefined`, `stage-range-invalid`,
  `stage-range-undefined`: the IDs and ranges every document outside history and decisions names; `stage-retired`:
  kyto's retired IDs outside the history, decisions, archive, research and proposals directories (the current kyto
  proposals excepted) and the ID migration ledgers. The status pages (`extractor/sources/stage-pages.ts`, batch 2):
  `finding-register`, `finding-state-table`, `finding-date`, `finding-severity`, `finding-assignee-format`,
  `finding-assignee-unknown`: the findings register of each status page, the tables of `## 发现登记` whose header starts
  with 编号, 日期 and 状态 (after `### 已处置` the disposed table), with the columns of T14 (the old columns only on the
  closed kalyx 0.1 page, `LEGACY_FINDING_HEADER`), OPEN in the open table and ABSORBED, RESOLVED, TRANSFERRED or DEFERRED
  under `### 已处置`, a valid YYYY-MM-DD 日期, （高） or （中） at the start of 发现 from `SEVERITY_FROM` on (not judged on a
  project in 台账, nor of the low findings a project now 已回退 took there; Reading the export), and a 承接任务
  cell of — or backticked task IDs separated by 、, each once, this project's defined and not cancelled (the reader of
  the status pages and the join no longer warn about these, and AWAITING-OWNER in the 状态 column is a state on no page,
  DD-169). `reserved-next-step`: on a page with the 承接任务 column the tasks the plan's queue marks
  reserved (预留, T04) against the first task ID of each 下一步 item (IN PROGRESS starts an item; PLANNED without an
  OPEN entry that names it starts none; in koine a PLANNED one that an OPEN entry names, its dependencies COMPLETE, starts one).
  On the current stage status pages (the first link of the record cell of each row of the overview's project table,
  T16, with their milestone pages; the transition constant `UNREWRITTEN_STATUS_PAGES` is empty):
  `stage-status-queue-position` (a task row's note names no queue position), `stage-milestone-state` and
  `stage-milestone-note` (a milestone row as its tasks give it), `next-step-shape` (下一步: at most one sentence before
  the list, nothing after it, items of the rule's shape numbered from 1 with the tags of T10, the waiting tags only in
  koine, at most N + 2 items) and `slot-count-unparsed` (a `## 活动位数` section without one T54 row of a positive
  integer; it was the status page reader's warning). Batch 3: `ledger-place` and `ledger-retired`
  (`extractor/sources/id-ledger.ts`): krepi's retired ID ledger (ADR-0071) is at exactly one of
  `plans/krepi-id-migration.md` and its path under `archive/`, and the SHA-256 of its normalised text is
  `LEDGER_SHA256`, the value at the retirement (only the migration exceptions and pinned citations may change it; the
  constant changes only by an ADR the owner approves); `readme-project-table`, `readme-project-row`,
  `readme-record-link`, `readme-record-stage`, `readme-state-value` and `readme-state-stale`: the progress overview
  (above), once per run.
  `npm run sync` prints the counts of these checks after the stage plans,
  one line per project in the keys `scripts/check-docs.py` printed (`krepi_stages=1, krepi_stage_milestones=19, …,
  kyto_stage_downstream[kyto/0.1/E00/T00]=0`; koine/0.3/A01/T01 D3). `reading-table` (`extractor/sources/readings.ts`,
  from `scripts/check_readings.py`, deleted in batch 1): the shape of the TS reading table of `docs/governance/task-scoping.md` (one `## 读法表` section with
  one table, the header of T30, a delimiter row, the 23 row labels in order, no empty cell).
  `reading-columns` (error, at T30 in `docs/governance/metadata.md`; koine/0.3/A02/T02 D2): the project
  columns of T30 (those after its rule column) are the founded projects of the project key table, in the
  table's order; as `reading-table`, not on a head read as history, and not when the spec has no T30.
- Link, anchor and math checks moved from `scripts/check-docs.py`, `scripts/heading_anchors.py`,
  `scripts/check_documents.py` and `scripts/check_math.py` (`extractor/sources/links.ts` and `math.ts`;
  koine/0.3/A01/T02 batch 1, which deleted `heading_anchors.py` and `check_math.py`; each Python function and test and
  where it went is in `progress/data/koine-0.3/a01-t02-port-map.tsv`), all errors with the checker's messages, on the
  Markdown documents at the head read (not on a head read as history). Links, headings and anchors are the parse
  layer's (`parse/`, the one reading): the destinations of links, images and link reference definitions outside code,
  math and HTML, the anchors github-slugger gives every heading (setext ones and those in block quotes and list items
  too; 0.2 DD-147) and the `<a id|name>` anchors of the page's HTML; a destination is then read as the checker read it
  (`extractor/lib/py.ts`: urlsplit, unquote and posixpath.normpath; one with a scheme or a host is not checked).
  `link-label-undefined`: a full reference `[text][label]` whose label the page does not define;
  `link-outside`: a link whose path is absolute or climbs above the repository root at any point (also when it comes
  back through the checkout's name); `link-target-missing`: a path that names no file or directory of the commit read
  (a `--worktree` run reads the tracked files, staged new ones included); `link-anchor-missing`: an anchor the
  Markdown file it names lacks; `link-target-whitespace` and `link-target-fence`: a line ending in whitespace and a
  fence left open in a Markdown file outside the documents (under `atlas/`, say) that a link with an anchor names, as
  check-docs judged such a file when it read its anchors (`extractor/lib/prose.ts`). The math of every document, its
  front matter blanked, lines and characters read as Python read them (`math.ts` does not use the parse layer, whose
  `$` is not GitHub's): `math-dollars`, `math-unpaired`, `math-delimiter`, `math-escape`, `math-character`,
  `math-environment`, `math-macro`, `math-heading`, `math-link-text`, `math-emphasis`, `math-block-list`,
  `math-block-empty` and `math-budget`, the rules of koine's `CONTRIBUTING.md#数学式`. The facts each check reads from a
  file are kept in the blob cache. `npm run sync` prints the counts check-docs printed for the links after the stage
  counts, in its keys (`markdown=…, links=…, anchors=…`; koine/0.3/A01/T02 D3): the documents, the links checked and
  the anchors checked (an anchor to a Markdown file that exists).
- Document category, frozen list, archive and reachability checks moved from `scripts/check_documents.py` and the
  reachability of `scripts/check-docs.py` (`extractor/sources/documents.ts`; koine/0.3/A01/T02 batch 2, which deleted
  `check_documents.py`; the port map above names each function and test), all errors with the checker's messages, on
  the files of the commit read outside `atlas/` (a `--worktree` run: those of the index, staged new files included,
  untracked ones not), not on a head read as history nor in a run without a table spec (which reads none of the tables
  the spec gives; every koine commit since ADR-0078 has one). The two tables of koine's `docs/governance/documents.md`
  are read once (`extractor/lib/documents.ts` `readDocumentTables`, the tables found by the table spec, T28 and T29)
  and their path rules matched by `globMatch` only (0.2 DD-169). `documents-table`: the page or a table missing, a row
  with another number of cells than its header, a category key that is not `[a-z][a-z0-9-]*` or repeats one, a default
  lifecycle that is not one of `metadata.md`'s, a path-rule cell that is not backticked rules separated by 、, or a
  rule with other characters than ASCII letters, digits and `_.*[]/-`, starting with `archive/`, with a `..` or empty
  segment or `**` within a segment (still matched, as fnmatch would); `doc-category-count`: a file that matches no
  category row or several; `doc-archive-frozen`: a file in `archive/` that is not on the frozen list;
  `documents-frozen-unmatched`: a path rule of the frozen list that matches no file (at its path or under `archive/`);
  `doc-unreachable`: a Markdown document that `README.md` does not reach through the links, images and reference
  definitions of the documents it reaches (`extractor/sources/links.ts`'s facts; a link with a scheme or a host, or
  one that leaves the repository, reaches nothing), or another file that none of those links or the `src`, `srcset`
  and `href` of their HTML names, itself or a directory that holds it (not the root). The records
  (`progress/history/<project>/*.md`) and the current pointer pages of a project whose row of koine's effectivity
  table (T55) reads 台账 count as reached, as `README.md` does (read through `extractor/spec-gate.ts` `ledgerOf` and
  `pointerPage`, i.e. `ledger/agent/effectivity.ts`; 影子 and 已回退 do not; koine/0.3/A01/T02 D3). A commit without
  `docs/governance/documents.md` gets the one error `documents-table` (`missing; it holds the category table and the
  frozen list`, the checker's) and none of the other checks (the checker judged the Markdown documents' reachability
  still). `npm run sync` prints the document counts check-docs printed after the link counts (`document_files=…,
  document_categories=…, document_frozen=…, document_archived=…, document_unreachable=…`; the last is the files that
  are not Markdown).
- Page shape, line citation, System ID and numbering checks moved from `scripts/check-docs.py` and
  `scripts/check_citations.py` (`extractor/sources/pages.ts`, `citations.ts`, `system.ts`, `adrs.ts` and
  `plans-catalog.ts`; koine/0.3/A01/T02 batch 3, which deleted `check_citations.py`, its tests and
  `tests/test_check_docs.py`; the port map above names each function and test and the readings that differ), all errors
  with the checker's messages (without the path and line, which the source gives). Each module's head comment states
  its reading. On the Markdown documents of the commit read (as the link checks read them; a symbolic link is not a
  page) and not on a head read as history; the citation, System and ADR numbering checks also not in a run without a
  table spec. `doc-trailing-whitespace` and `doc-unclosed-fence`: a line ending in whitespace and a code fence left
  open, front matter and fenced code included (`extractor/lib/prose.ts`, the checker's reading of the lines);
  `doc-title-count`: not exactly one title, the parse layer's headings of depth 1 (setext ones and those in block
  quotes and list items too); `doc-table-width`: a row of a GFM table whose number of cells, as written, is not the
  header's. The table spec's gate (below) does not count cells, so such a row is reported once.
  `citation-unpinned`: a `path:line` citation of this repository's file without a commit, beyond the count of its pair
  (citing file, citation as written) in `citations-known.tsv`; a path may start with one `.` after its `./` and `../`
  segments (`.github/workflows/check.yml:28`; 0.2 DD-156); `citations-known`: that list cannot be read as T40 gives
  it (its header, six fields, no empty one, no CR, only the dialect's escapes, the values of group, dd and origin);
  `citation-known-stale`: an entry beyond the count of the citations of its pair. `system-*` (16 codes, listed at the
  head of `system.ts`): the archived System plan and status page (`archive/plans/archive/system.md`,
  `archive/progress/archive/system.md`) are there, their tables (T01, T02, T08, T09 and the old headers of
  `extractor/lib/legacy.ts`) define each ID once, with defined parents and dependencies and no cycle, and give valid
  states, and the current pages reference and range over defined IDs only (history records, ADRs and the ID migration
  pages are not read); a missing page is one error and the other checks still run (the checker returned there).
  `catalog-ids`: the capabilities (the rows of the T34 tables and the list items `**CAP-nn …`) or the interfaces (the
  rows of the T35 table) are not unique and contiguous from 01 or hold fewer than 23 or 22 IDs; a page that is not at
  the commit read holds none. `adr-alias`: the redirect stub `docs/decisions/0008-native-runtime-providers.md`, when it
  is there, is not its exact text, or the two ADRs it names do not start with their titles; `adr-numbering` (beside
  the gaps and repeats above): fewer than seven ADR numbers, the voided and the leased ones counted. `npm run sync` prints the counts
  check-docs printed after the document counts, in its keys (`milestones=…, tasks=…`, `capabilities=…,
  interfaces=…`, `citations_known=…, citations_unpinned=…, citations_unlisted=…, citations_stale=…`; the capabilities
  and interfaces are the catalogues' entities). Changing one of these checks: run `npx vitest run tests/pages
  tests/citations tests/system tests/adrs/numbering.test.ts tests/plans/numbering.test.ts` here.
- Frozen CAS material checks moved from `scripts/check_cas_tracks.py`, `check_cas_stages.py` and
  `check_cas_records.py` (`extractor/sources/cas.ts`; koine/0.3/A01/T03 batch 1, the owner's "both": a digest lock and
  the references ported; `progress/data/koine-0.3/a01-t03-port-map.tsv` names each Python function and test and where it
  went; the Python checks were deleted with `scripts/` in batch 2), all errors, not on a head read as history nor in a
  run without a table spec. `frozen-digest`: the lock `progress/data/koine-0.3/a01-t03-frozen-lock.tsv` (path, SHA-256
  of the whole file, role, checks; 26 files) is missing, its own SHA-256 is not the pinned one (`FROZEN_LOCK_SHA256` of
  `extractor/sources/cas.ts`, the value its start record gives) or it cannot be read, a locked file is missing or its
  SHA-256 differs, or a file those checks would read is not locked (a
  Markdown document `archive/docs/proposals/cas-*.md`, a stage plan `archive/plans/archive/cas-<n>.<n>.md` with Python's
  `\d`, and the status page of the same name under `archive/progress/archive/` when the plan is there); it replaces
  every judgment those checks made on the frozen files themselves. `cas-ref-undefined`, `cas-range-invalid` and
  `cas-range-undefined`: a `cas/…` reference or ID range of a current page (a Markdown document outside `archive/` and
  outside any `history` or `decisions` directory; the checkers also read the archived pages, whose locked ones keep
  their references as they were) that the frozen files do not define, with the checkers' messages (`undefined CAS
  reference …`, `undefined CAS stage reference …` and so on), a reference once per page at its first line. The
  definitions are read from the frozen files as the checkers read them, through the parse layer's tables: the feature
  and performance plans, the ID migration page (aliases `cas/Mnn` and renumbered IDs) and the stage plans; the
  references in the lines of check-docs's prose with Python's `\b` and `\d`. The pin keeps the lock as it was frozen:
  one change cannot edit a locked file and its row of the lock, nor write a deleted lock again from the files as they
  are. The messages of `frozen-digest` ask to undo the change: neither the frozen files nor the lock are changed
  (ADR-0055 decisions 4 and 12; the lock and its pinned SHA-256 change only with a decision ADR, ADR-0086 decision 3).
  A run on an invented repository with a lock of its own is given that lock's SHA-256 in `ATLAS_FROZEN_LOCK_SHA256`
  (the tests); `npm run -s ci-extract` does not pass the variable on. The overlap with the two warnings below is kept.
  `doc-frozen-edited` reports a change of the content of any frozen file beyond the migration exception, so an edit of
  a locked file beyond it gives that warning and `frozen-digest` both, and an edit within it (link paths only), a move
  or a deletion gives `frozen-digest` alone. `doc-frozen-basis` reports a link of an active or legacy document to a
  frozen or archived file without a pinned commit, which the lock does not judge. `npm run sync` prints one line after the citation counts, `cas_milestones=…, cas_tasks=…,
  cas_aliases=…, cas_stage_milestones=…, cas_stage_tasks=…, cas_locked=…`: five of the counts check-docs printed for
  them (not its `cas_records=…`) and the number of locked files. Changing these checks: run `npx vitest run
  tests/documents/frozen-lock.test.ts tests/documents/cas-refs.test.ts tests/documents/cas-run.test.ts` here. The cases
  of the commit message hook (`.githooks/commit-msg`, moved from `scripts/test_commit_msg_hook.py`; the length in
  characters, through the hook's shebang and with dash and bash, which must both be on PATH) are `npx vitest run
  tests/hooks`.
- Categories and lifecycles are read from the category table and the frozen list of koine's
  `docs/governance/documents.md` (`extractor/lib/documents.ts`), with the page's path rules: globs
  matched segment by segment (`*` within a segment, a leading dot too; `**` any number of segments;
  `[0-9]` a set, its ranges as fnmatch reads them; case matters), an archived file by its original
  path. Every document (`Doc`, and the records, proposals and ADRs that carry its fields) gets
  `category` and `lifecycle`: `archived` in `archive/`, `frozen` on the frozen list, else the
  `lifecycle` field of a research, architecture, governance or product document (no other document's
  field is read; one of the values `metadata.md` gives, above), else the category's default (one of
  the same values); a legacy one also gets `successor` from its front
  matter. A document that matches no category row or several has no category (the error
  `doc-category-count` above), and a commit without the page or either table gives no category or
  lifecycle at all and the one info `documents-rules-missing`. Two warnings watch the frozen
  material:
  - `doc-frozen-edited`: a commit of koine's first-parent history changed a file that was frozen
    before it (in `archive/`, or on the frozen list as the page stood before that commit) beyond the
    migration exception: the file's lines differ with link destinations (all of them, not only
    those to moved files), reference-definition targets and paths masked, a path being segments
    with a slash ending in a file name with an extension, or in a slash, written in backticks or as
    the path of a `path:line` quote (whose line number stays); the path of a pinned
    `koine@<commit>:<path>` is not masked. A move that keeps the content, a deletion, a move git
    does not see as a rename (a deletion and an addition) and the commit that freezes a file are not
    reported.
  - `doc-frozen-basis`: an active or legacy document links to a frozen or archived file without a
    pinned commit (a relative link or reference definition, or a GitHub link into koine at a branch;
    a link at a commit and a `koine@<commit>:<path>` are pinned), whatever its line says: that the
    link is only history is no reason to leave the commit out. One per line and target; documents of
    the other lifecycles (records, ADRs, proposals and research are reference unless their front
    matter says otherwise) are not checked. Registered in `extractor-warnings.tsv` are the links of a
    closed stage's status page and those that cannot be pinned: one that alone makes its target
    reachable from `README.md` (`doc-unreachable` takes no link with a scheme), and those on a line
    with a bare reference, which the gate below judges once the line changes.
- Backlinks (`backlinks.json`): each document's mentions of an entity, one per line, by the
  entity's id (an ADR file by its ADR id). A link pinned to a koine commit, `koine@<commit>:<path>`
  or `casxi-build@<commit>:<path>` (the commit may be in backticks; a line, a line range or an
  anchor may follow the path) or a GitHub `blob`, `tree` or `raw` link into koine at a commit, is a
  mention of the Markdown document at that path (or at `archive/<path>` once moved), and its entry
  carries the commit as written (`commit`). The site does not show it.
- Search: the site's ⌘K palette leaves frozen and archived documents out of its results (named ids
  too) unless the toggle 含归档 beside the input is on (it is off when the page loads), and marks
  legacy documents. The search documents (`extractor/search.ts`) have no text for frozen and archived
  documents, nor for any entity of a frozen or archived project (`Project.state`: system, cas and
  kyma), so the palette finds these by their id and title only, even with the toggle on (frozen
  and archived documents, as above, only with it on). A history record's text is capped at a
  fixed 1024 bytes. The documents are written in shards, `docs/search-<name>.json` (a JSON array
  each), and `search.json` is their manifest, `{"schema":1,"limit":1500000,"shards":[…]}`, listing
  per shard its `file`, `group`, `kind` and `part` when a group is split, a stage's `phase`, `docs`,
  `bytes` and `sha256` (as `manifest.json` does), in the order the site fetches them
  (`extractor/search-shards.ts`, koine/0.3/A04/T05). A group is a stage (its version, checkpoints,
  milestones, tasks with their criteria and findings, the records of its tasks, the owner decisions
  its register holds, in the ledger or on its status page, or else of its tasks), `adr-NN`
  (ADR-NN00–ADR-NN99 with their decisions),
  `pr`, `nostage` (records, owner decisions and findings of no stage) or `other` (everything else);
  a group over 1,500,000 bytes (`SEARCH_SHARD_LIMIT`) is split by kind, then by a hash of the id.
  The diagnostic `search-budget` is one per shard, `docs/search-<name>.json <bytes> bytes of
  1500000`: info within the limit, warning over it. The page load and the idle warm-up build an
  index of ids and titles only (from `core.json`) and fetch no text; ⌘K fetches the manifest and
  then the shards in its order (active stages, planned stages, `other`, `nostage`, the ADR groups
  from the newest, `pr`, then closed stages (by project, each project's newest first)), at most two
  at a time, merging each as it arrives. Ids and titles are found at once, a word of the text only
  once its shard is in; until all are in, a line under the input counts them. A shard that cannot be
  read leaves its entities found by id and title only (the line says how many), as does a manifest
  that cannot be read for every entity; a bundle written before the shards (`search.json` the array
  of documents) is read as one shard. Readings (koine's
  `progress/data/koine-0.3/a04-t05-d1-readings.tsv`, at koine@8ce238ab with the four public
  repositories): 16 shards, 5,568,711 bytes together (gzip 2,230,325), the largest `search-adr-00`
  with 1,232,343; 4,380,701 bytes of them (79%) come in before the first closed stage's shard. They
  grow by some 150 KB a day together (7 days before that commit), in bytes a day: `search-koine-0-3`
  50,992 (at its limit in about 15 days, then split by kind), `search-adr-01` 23,167 (the new ADRs;
  about 64 days), `search-kalyx-0-3` 18,842, `search-kosmo-0-2` 12,159, `search-krepi-0-1` 11,417
  (about 53 days), `search-other` 9,703 (about 68 days), `search-kalyx-0-2` 6,777, `search-nostage`
  6,591, `search-kyto-0-1` 4,960, `search-krino-0-1` 3,555, `search-pr` 3,023, and the other closed
  stages and `search-adr-00` under 200.
- Entity pages show the document an entity was read from by its source's repository and path: only
  an entity whose `src.repo` is koine's (`casxi-build`) takes the koine document at its `src.path`,
  so a component or section of an implementation repository never shows a koine document that has
  the same path.
- Project styles (`shared/config.ts`, the site's only hand-written configuration): the site draws
  the projects the bundle gives. `buildAtlas` configures them (`configureProjects`) from the
  bundle's founded projects (`Core.ids.founded`, the key table's in its order; a bundle written
  before it has none, and the projects with a style of their own count as founded) and its project
  entities. The styles written in `STYLES` stay as they are: the five projects in progress (lanes
  0–4, categorical slots 1–5 of the reference palette), the frozen and archived predecessors on
  their successors' lanes, and the repository-only projects and the coordination repository on
  the lanes after them (5 and 6 while no other project is founded: these two lanes are relative).
  A repository-only project's style (kamp, krino, kyklo) is used only while its key table row is
  not founded; a frozen or archived predecessor founded again keeps its grey style, so no project
  is styled twice. Every other founded project, one of these three founded later too, takes in the
  key table's order: the next lane from 5 (the repository-only and coordination lanes move down by
  one each), its colour, its key as label, as the five's labels in `STYLES` are (OD-D429; not its
  entity's `displayName`, the `casξ · <key>` of the progress overview), and its entity's `role` as
  role; a role the entity does not state (info
  `project-no-role`) is shown as none, never filled in from prose or this file. krino's colour
  is its own (`LOGO_COLORS`, OD-D413): light `#6250d6`, the tile of its
  logo, as the five's light steps are their logos'; dark `#9085e9`, the reference palette's dark
  step of that hue, as the five's are; white ink in both; it takes no categorical slot. Every other
  one takes the next of categorical slots 6–8 (green, teal, red; `NEW_SLOTS`), neutral grey once
  they are used up, with the ink of its slot (white where it reaches 3:1 on the fill, else
  near-black, the rule of the five; grey's is white). Slot 7 is teal (light `#1f9bba`, dark
  `#0a819d`), not the reference palette's violet, which is krino's logo colour (the slot's violet,
  `#6a4ce2`, was hardly told from krino's). The five's colours, krino's and the three slots pass the
  dataviz validator's adjacent-pair checks in lane order in both modes (light on `#fcfcfb`, dark on
  `#1a1a19`) wherever krino's key table row falls among the slots'; three light steps of the five
  are below 3:1 and rely on the lane and the label beside them, as before. Slot 6's green and slot
  8's red are of the hue families of the status colours `good` and `critical`: status is never
  drawn in a project hue (icon, border and label, `WORK_STYLE`), and a project hue never stands
  alone, so the two are told apart by their marks, not their hue. What derives from the projects
  is configured with them: `ACTIVE_PROJECTS` (the founded ones in lane order: the overview's
  projects, the roadmap's version lanes, the logo's stripes), the time line's and the PR list's
  project groups (`src/views/timeline/events.ts`, rebuilt by `onProjectsConfigured`), the list
  order (`projectRank`: lane, a frozen or archived project after the project of its lane, by
  `Project.state`), and the texts that name projects (the overview's 项目 section, the roadmap's
  frozen and repository-only options, the burn-up charts' empty state).
  `tests/site/project-styles.test.ts` pins the twelve styles, krino's colour, the slots and the
  rule.
- Findings registers: the 承接任务 column, where a table has it, names the tasks that handle a
  finding (`Finding.assignees`, then also `ownerTasks`); a cell that is not `—` or backticked task
  ids joined by `、` names none (the stage checks report it, the error `finding-assignee-format`, and an id
  of the page's project no stage plan defines or a cancelled one, `finding-assignee-unknown`, but for one
  the plan read does not define and the T56 of the same export lists (0.3's DD-429); another
  project's id is that project's undefined reference). Of a switched project the tasks are the
  export's (Reading the export); on a page without the column that the old reading may read (above)
  they are read from 建议归属. A reserved row is a task its stage plan's queue marks 是 under 预留
  (`Task.reserved`); while PLANNED it is runnable only when a finding it handles is open: by the
  column of an OPEN row of its own status page where that page has the column
  (`Version.assigneeColumn`), else by the tasks of an open finding of any page. Where the page has
  the column, the stage checks (below) judge a reserved row against 下一步, of a switched project
  against T56's `slot` (the error `reserved-next-step`): an idle one that is listed, an IN PROGRESS one
  that is not, and in koine a runnable one that is not. The join says none of these again (0.3's DD-223,
  DD-503); its comparison of 下一步 with the slots of TS-17 (`active-slot-mismatch`) names a reserved row
  only where the two differ otherwise, as a runnable one of krepi at its place in the queue that 下一步
  does not list.
- Active slots (TS-17) are computed over each stage's 推进队列 and cross-checked with 下一步
  (`active-slot-mismatch`): the first N runnable items of the queue, N being the one row of the
  table in the `## 活动位数` section of the stage's status page (T54 of
  `docs/governance/metadata.md`, ADR-0079 decision 2; `StatusPageInfo.slots`), and 3, the initial
  value, where the page has no such section (`INITIAL_SLOTS` in `extractor/sources/stage-pages.ts`). A section
  without one row of a positive integer counts as none (on a current page the stage checks report it,
  the error `slot-count-unparsed`).
  In other projects a task waiting on the owner holds its slot, whatever its status note says.
  koine reads the queue as the TS-17 cell of koine's column in the task-scoping reading table
  says: a runnable reserved row takes a slot ahead of the queue, also while it runs; the first
  decision task whose status note says 纯等待负责人决定 or 决定后收尾 is listed but holds no slot (one
  only: a second such task holds a slot); a task IN PROGRESS stays listed while it finishes its
  batch (in every project: TS-18's 在当前一批合并之后让出, 0.3's DD-197), and a started task BLOCKED
  only under TS-18 is runnable and taken by place. The 线 cells
  of a queue are still read (`Task.queueLine`) but no longer give slots (ADR-0079 decisions 1 and
  14). The version takes the section's row as written (`Version.activeSlots`: N, the decision that
  set it and the day). The slots are those of the one function of `shared/ledger/next.ts` (Ledger,
  Active slots and the next step) for every project (OD-D289 question 4):
  `extractor/old-reading/slots.ts` turns a status page's facts into its input (`pageSlots`, whose
  reading of the note is the old reading's), and a switched project's slots come from the ledger, which
  下一步 is not checked against: the extractor reads T56's `slot`, the function's reading the export
  writes (koine/0.3/A05/T02 D3, [Reading the export](#reading-the-export)); `JoinInput.ledgerSlots`
  (`ledgerSlots` over the exported events and the plan) is for a caller that holds them, and the
  extractor gives none.
- What a plan states it states in a column (ADR-0079; koine/0.3/A02/T00 batch 2 read the columns S02
  of the target scope adds beside the readings of the wording, koine/0.3/A02/T01 deleted those): a
  work ID in a task row is a reference by its column, whatever the words around it say: `handoff`
  from 不含, and for another project's id a mention (`cross-ref`) from 交付物, 验收依赖 and 完成判据,
  as from a milestone's 成果; what a criterion waits on and what is locked
  is in the prerequisite table only, so a prerequisite a row states in words is none. The columns:
  the 预留 cell of the queue, `是` or `—` (T04,
  `Task.queueReserved`), which alone gives the reserved rows, for `Task.reserved`,
  `stage-checkpoint-reserved` and the reserved-task checks of the status page alike (the `**SR：`
  line of a plan states the rule and is text; a plan without the column, a closed stage's or one in
  history, has no reserved row); the plan changes
  that are no tasks (`Version.queueChanges`), the `P<n>：` items of a list before the queue table and
  the `P` rows of a table before the migration; the prerequisite table of the header
  `等待的判据|前提|关系|未满足时` (T06), whose reference lists give an edge from each waiting
  criterion to each task, milestone, criterion, tag (the checkpoint `<project>@<tag>`) or entry
  reference (`scope:<project>:<name>`), `criterion-prereq` for 前提 and `locks` for 锁定, with
  未满足时 as written (`Edge.unmet`; the header without 关系 only the old reading reads, above); the head of
  a budget cell's first clause, `<规模>，<上限> <单位>` and the composition in brackets after it
  (`Budget.head`, by the one reading the gate's `spec-cell-constraint` takes, `budgetHead` of
  `extractor/sources/plans-util.ts`), from which alone the task has its scale (`size`), its limit
  (`batchLimit` in 批, else `prLimit` with the text after the scale up to the next “，” as
  `prLimitText`), the composition and the clauses after the first “；” being text for people:
  a cell whose first clause is not written so has none of them and is the warning
  `plan-budget-unparsed`, but for the `<规模>；<上限>` of a closed stage's plan and of one in history,
  which is still read (`budgetCell` of `extractor/lib/legacy.ts`); and, under
  the overview's header of the migration (T16), every row's 日期 and 仓库 (`Project.stateDay`,
  `Project.repos`).
- The three cells of the target scopes (三格的文法 of the spec page; koine/0.3/A02/T00 batch 3) are the
  only source of an entry's versions, instantiation ids, prerequisites and attached entries
  (koine/0.3/A02/T01): a cell of L01–L11 written
  as the grammar says, as a whole (the gate's judgement, `extractor/lib/three-cells.ts`), is read into
  the entry's `ScopeItem.cells` (`shared/model.ts` `ScopeCells`): a landing by parts, each with its
  line, items (version, range, 之后, 起, landing word, position word, 并入, —) and their versions in the
  version table's order, part name, instantiation ids (ranges of tasks of one milestone or of
  milestones of one stage and letter expanded, OD-D362), 前提： notes, attached entry references and
  〔表外〕; a split row by parts and a code's versions as their union (none when the code's split row
  is not written so, rather than its landing's subset); krepi's entry table 代码 cell by segment
  (after a code its part name, its instantiation ids, a bracket that starts as an id, `<letters>/`,
  or both, the part name first, OD-D363), kyto's 落点 cell by line, a 前提 cell by clause with each
  reference's relation (前提, 见, 反向 for 以本条目为前提, 提及 otherwise; krepi's pending clauses mention only),
  the 状态 cell's instantiation state, the former names of “（原名「X」）”, kyto's entry table 代码
  column (`cells.codes`, whose ids the join checks as it does `codes`; codes separated by `、`,
  none followed by a bracket, koine/0.3/A04/T01) and the catalogue's 所挂条目.
  A cell not written so, or with a piece the reading takes as none, leaves its field out, not
  read in part, and the entry without it. kalyx's 整体落点 (L09) is read by code, each an entity of
  its own (koine/0.3/A04/T01, 0.3's DD-279, DD-284): a code followed by one bracket of instantiation ids (or by none) is read
  with its row's version, a code whose brackets the gate reports is not, and the other codes of
  its row are; a code cell with a piece that is no code (a bracket before a code or between two)
  is not read at all, nor is a row whose version cell is no version of the value type 版本 (x.y,
  a row of the version table: not “之后”, “起” or a range). krepi's 代码清单 (T37) is not read into
  fields: its check against the landings (`scope-count-mismatch`) counts the codes outside its
  brackets, nested ones too, as the gate's 个数 of T37 and L09 does (`outsideBrackets`). The T36
  edges add the krepi 落点 cell's entry
  references (`Edge.entries`). From them an entry has: `versions`, a code's those of its split row,
  else of its landing (kyto's and a kalyx catalogue code's too, 0.1's DD-112, 0.3's DD-273), a krepi
  entry's the version of the page it is on, which is its `version` whatever versions its codes land
  in (ADR-0052 decision 10, 0.3's DD-340), and those of its codes, a kyto entry's those of its lines
  and of the stages of the ids it names; `instantiatedAs`, every id its landing, split parts, code
  segments and lines name; `prerequisites`, the clauses of its 前提 cell, whose
  references with their relation words alone give its edges to entries, tasks and milestones
  (`Edge.targetScope`: `version-prereq` for 前提 and 以本条目为前提, `cross-ref` otherwise); and `items`,
  the entries a krepi code is attached to. An entry is mentioned (its backlinks) by an entry reference of that grammar only, its project
  before the names (`krepi「内存对象 v2」`): a 「名称」 alone names none.
- Components and sections (`extractor/sources/contracts.ts`). "Component" means two things here:
  the component repositories are krepi, kalyx, kosmo, kyto, kamp, krino, kyklo and the two frozen
  trees, whose merged PRs and tags the extractor reads (`extractor/sources/components.ts`, the
  `component-pr` events); the entity kind `component` is one component of an implementation
  repository as its contract-type documents define it. In the public implementation repositories
  (`PUBLIC_REPOS`, `extractor/lib/repos.ts`: the one list of them, which also says what the CI clones
  and what the citations of the slice and replay commands may name), at the head read (`--ref` pins
  it), every file named `contract.md`, `requirements.md`, `specification.md` or `proof.md` and the
  file `docs/architecture.md` is read. The directory of
  one of the four names is a component, named by its last segment (`component:krepi/page-tables`;
  krepi's `docs/domains/<domain>/<component>/` also gives `domain`); `docs/architecture.md` is
  the repository-level component `architecture`. Taken in path order, a component whose name an
  earlier one of the same repository has is named by its path (warning `component-name-duplicate`).
  Every ATX heading of these files (outside code blocks and the front matter) is a `section`
  (`section:<repository>:<path>#<anchor>`), from its line to the line before the next ATX heading of
  the same or a higher level, else to the last line; `bytes` counts those lines with their
  newlines; the anchor is GitHub's (`-1`, `-2` for repeats). A heading in a list item is a section
  when its line opens with the `#` (at most three spaces before it); setext headings and headings
  after a quote mark or a list marker are not sections and end none, but count for repeats. A
  component lists its files (path, kind, bytes, SHA-256) and its sections; the text is not in the
  bundle, only the commit read (`src.sha`), so git gives it back. The search shards have a document
  for each component (with its section titles), none for sections. The repositories are only read: one
  `git ls-tree` per repository and the files through `git cat-file`, with `GIT_OPTIONAL_LOCKS=0`;
  nothing is fetched or written. A repository that is not there is not read (its references below
  are not judged either).
- Components a task names (`Task.components`, `extractor/component-refs.ts`): read in the task
  row's 交付物 and D1…Dn (not 不含), then in each of the task's own records (whose `task` it is),
  in order: the record's `artifacts`, its text (front matter and fenced code blocks left out), the
  `context` key. Forms: `<repository>@<commit>:<path>` and GitHub `blob`/`tree` links at a commit
  into a public implementation repository, and the `artifacts` and `context` entries of those
  repositories (an entry's lines, `:<line>` or `:<first>–<last>`, are not part of its path). A component named in
  words (`<name> 组件`) and a path without a commit are no reference (koine/0.3/A02/T01): a task
  that is to be read with a component names it in one of these forms, or its start record in
  `context`. A path resolves at the head read, whatever commit it
  names: a component file, a component directory or a path inside one; else, as the end of a
  path, when exactly one component file or directory ends with `/<path>`. A file name without a
  directory, a domain directory and its README are not references. Each component comes once,
  in order of first mention, with one ref per source, cell or record and form (`ComponentRef`);
  the slice command takes sections of these components (its `component` segments, below).
  Two info diagnostics: `component-ref-unresolved`, for each place a path with one of the four file
  names after a directory, or `docs/architecture.md`, resolves to no
  component (at the task row, or the record's line); `task-component-none`, for each task of the
  project of such a repository, whatever its state, that names none (at the task row). Both stay
  info: records are history, and a component a task is to create does not exist yet.
- Golden samples of the reader: `npm run contracts:golden` reads one component of each
  repository of `GOLDEN` (`scripts/write-contract-golden.ts`: krepi, kalyx, kosmo and kyto, each at a
  fixed commit) from the local checkouts with read-only git, writes its files to
  `tests/fixtures/contracts/<repository>/` with only the heading lines kept (every other non-blank
  line is `x`, so the line numbers stay), checks that the samples' headings are the originals'
  (and writes nothing when one is not), then reads a repository built from the samples and writes
  the component and its sections as `tests/fixtures/contracts/<repository>-<name>.json`. The test
  reads the samples the same way and compares byte for byte, with an empty `CASXI_REPOS`. Run it
  when the reader's output changes on purpose, and review the diff.

Every run of the extractor also runs the gate on new bare references (`extractor/gate.ts`): it
checks the lines that the koine commit read adds against koine's rule for PR and commit references,
which koine's `docs/governance/metadata.md` gives (引用的写法, the 裸引用 part); this is how the rule
is checked, not where it is kept. Its diagnostics are errors, so `npm run sync` exits 1 and the CI
job `extractor` fails on any of them, and with it the summary job `check`:

| Code | When | Source |
| --- | --- | --- |
| `gate-bare-pr` | a `#<number>` that no repository key precedes (`#12`, `PR #12`, `kalyx PR #59`), or a PR reference that `RE_PR_REPO` (`shared/ids.ts`) reads in a repository and that is not written `<key>#<number>` (`kalyx PR#59`, `build#12`) | the line on the new side |
| `gate-bare-main` | `main@<commit>` (7 to 40 lowercase hexadecimal digits, maybe in backticks), whatever repository name is written before it (`koine main@…` and `origin/main@…` too) | the line on the new side |
| `gate-keys-missing` | a PR reference `RE_PR_REPO` reads, when `metadata.md` gives no repository keys at the commit (the first column of its repository key table, which `extractor/lib/metadata.ts` reads by the table spec), so it cannot be judged | the line on the new side |
| `gate-base-missing` | the lines cannot be read: the first parent of the commit read is not in the repository (a shallow clone), or a working tree's HEAD contains no commit of origin/main's first-parent chain (no K) | none |

- Messages: the reference as written and what to write instead, `"kalyx PR #59" is not written
  <repository>#<number>: write kalyx#59`; `<repository>` where the text names no repository key
  (`"PR #12" names no repository: write <repository>#12, …`).
- Lines read: those that `git diff -M` (renames detected) adds between the commit read, R, and its
  first parent, P (`GitRepo.lineDiff`, which runs `git diff-tree -r -p`, and `git diff-index -p`
  for a working tree, with zero context lines and fixed options), so a changed line is read whole
  and an unchanged one, also in a renamed file, is not. With `--worktree`, R is the working tree
  (the files of its index at their working-tree versions, untracked files left out) and P is K,
  the newest commit of origin/main's first-parent chain that HEAD contains (as for the history,
  above). Only koine is read, and of it only the Markdown documents (`*.md` outside `atlas/`,
  `artifacts/`, `work/` and `.venv/`), not symbolic links.
- Moved lines are not read: each line the diff deletes, in any file (one the gate does not read
  too), pairs with at most one added line of exactly the same text; the added lines of the files
  read are taken in order of their path (code-unit order) and line number, and those that find
  no deleted line left are read. So a line moved within a file, to another file or in from a file
  outside the gate is not judged, and of two copies of a line deleted once the first is not and
  the second is.
- Not judged: a commit without a parent; a commit whose committer date, as a day in
  America/Los_Angeles, is before `BARE_REFS_FROM` (a constant of `extractor/gate.ts`, the day after
  the gate's own merge), so extracting an older commit gives what it gave before, and the replay
  and the golden samples are unchanged; with `--worktree` there is no such date, and the working
  tree is judged whatever its dates. Records under `progress/history/` (archived ones too) whose
  file name starts with a day before `BARE_REFS_FROM` are not read, in either case.
  Nor are the pages a rollback writes back (`restoredPage`; koine/0.3/A04/T07 D3, 0.3's DD-467): where a
  project's row of the effectivity table reads 台账 at P and 已回退 at R, the status page of the row's
  stage, `progress/projects/<project>-<stage>.md`, and its milestone pages
  (`<project>-<stage>-<letter><two digits>.md`); every other page of that commit is judged, and so are
  these pages in every other commit.
- In a line, not read: the front matter, code blocks (fenced and indented) and block quotes at any
  depth (`MdDoc.blockLines`), link destinations, reference definitions and URLs (masked as
  `extractor/sources/docs.ts` `maskUrls` masks them for backlinks); link text is read. A
  `#<number>` that `RE_PR_REPO` does not read and that lies all inside one inline code span
  (`MdDoc.codeSpans`) is not reported (a quoted commit title, an immediate in assembly); a
  reference `RE_PR_REPO` reads and `main@` are reported inside inline code too. A `#<number>`
  after an ASCII letter, digit, `_`, `-`, `/`, `#` or `&` that `RE_PR_REPO` does not read is no
  bare number (`PR#12`, `homelab#10`, `homelab-build#145`, `a/#1`, `&#8212;`), nor one followed by an ASCII letter,
  digit or `_`.
- Where it runs: `npm run sync` reads koine's `origin/main`, so it judges the last merge against
  the main commit before it (the pusher's run fails on an error like on any other error
  diagnostic); `npm run sync -- --ref casxi-build=<rev>` judges `<rev>` against its first parent;
  `npm run sync -- --worktree <dir>` judges the working tree against K: what a pull request of the
  branch would add to main, uncommitted changes included, before any date. The CI job reads, for a
  pull request, the test merge commit GitHub makes (first parent main, so the pull request's whole
  change), in the merge queue (`merge_group`, OD-D461) the merge commit the queue makes for the pull
  request (first parent main or the entry ahead of it in the queue, so again the pull request's
  change) and, for a push to main, the commit pushed against the main commit before it. A pull
  request merged on or after `BARE_REFS_FROM` needs a run of the job from that day on before it is
  merged (push a commit to it, or update it with main, GitHub's Update branch): a test merge commit
  made before that day is not judged, while the merge commit pushed to main is, so a bare reference
  the earlier run let through would fail main's push run and stop the pusher's runs.
- `ci-extract --rev <rev>` judges only the change of `<rev>` against its first parent. Given a
  branch head (`--rev "$(git rev-parse HEAD)"`), that is the last commit of the branch, not the
  branch: to reproduce the CI job of a pull request, give it a merge commit whose first parent is
  main and whose second is the branch head (for instance `git merge --no-ff` of the branch onto a
  detached `origin/main` in a scratch worktree, committed and never pushed), or read the working
  tree with `npm run sync -- --worktree ..`. Before `BARE_REFS_FROM` the commit is not judged,
  while `--worktree` judges it.

The same lines are judged against the table spec of `docs/governance/metadata.md` (表类型) by the
gate on tables and cells (`extractor/spec-gate.ts`, koine/0.3/A00/T02 D1), and dated records and the
data files of `progress/data/` by the gate on records and data files (`extractor/record-gate.ts`, D2
and D3). The readings they apply are frozen in that task's start record and its two tables
`a00-t02-d1-types.tsv` and `a00-t02-d1-value-types.tsv` (`progress/data/koine-0.3/`), for the
ledger snapshots as the plan change `progress/history/koine/2026-12-05-a00-t02-d1-plan-change.md`
reads them and for the data files as the plan change
`progress/history/koine/2026-12-06-a00-t02-d3-plan-change.md` (OD-D280). They judge from the constant
`SPEC_GATE_FROM` of `extractor/spec-gate.ts` on, the day after that task's last merge: like the
bare-reference gate, a commit committed before that day is not judged, and `--worktree` is (so a
pull request merged from that day on needs a run of the job from that day, as above); a record (D2,
D3's declarations) is read only when its file name starts with that day or a later one, with
`--worktree` too. Their diagnostics are errors:

| Code | When | Source |
| --- | --- | --- |
| `spec-table-header` | a table directly in a type's own section (the summary's 节, one heading), with the type's first column, whose header is neither the type's columns nor a variant (a root TSV: its first line is not the type's columns) | the header line |
| `spec-table-section` | a table with a type's header on the type's page, outside the type's section | the header line |
| `spec-cell-required` | a required cell is empty | the row |
| `spec-cell-value` | a cell is not of its column's value type (the value-type table of the start record; enumerations, shapes and key tables read from the spec; work ids against the stage plans the bundle has; the three cells by `extractor/lib/three-cells.ts`; a code list by its `codeList`, L09's codes each followed by one bracket of instantiation ids at most and T37's and L11's by none, a code with any other bracket and a piece that is no code (a bracket before a code or between two) being the cell's one problem) | the row |
| `spec-cell-constraint` | a reading of the type the start record writes (T04 ranks from 1 over every row, T02 dependencies of the task id's project and the budget's first clause `<规模>，<上限> <单位>` (个 allowed before the unit, a ，-clause after it read by people), T09 COMPLETE with PASS or QUALIFIED, T14 assignees and states by sub-table, T16 work state by project state, T18 versions and the key-name columns once per table, T37 and L09 counts, T54 not 0, the code catalogue's landing a subset of its split parts' versions) | the row (the subset: the catalogue row, or the split row when only it changed) |
| `spec-tsv-dialect` | a root TSV (T40, T41) breaks the data-file dialect (`extractor/lib/tsv.ts`): a data row on an added or changed line, or the header and the file as a whole (a byte order mark, no LF at the end) whenever the file changes; a CR is a problem of its line. For T40, the known list, only the file as a whole (no LF at the end): its header, rows, CRs and byte order mark are the line citation check's (`citations-known`, above), on every run | the line (0: the file) |
| `spec-enum-mismatch` | 工作状态 or 验证结果 enumerate other values on `metadata.md` than on `docs/governance/tracking.md`, when either page changed | none |
| `spec-record-required` | a dated record added or changed lacks a key required from the effective day: those the 必填的键 cell of the kind table (T22) adds after 自生效日起另加 (start `batches`, batch `budget_used`, close `budget_used` and `result`), and `reviews` as OD-D257 question 3 reads it (batch, close and single records always, `REVIEWS_ALWAYS`, single as its T22 row writes `reviews` like a close record's, ADR-0083 decision 2; stop and decision records, `REVIEWS_WHEN`, when `merges` is not empty or the task's budget unit, the first clause of its task row's budget cell, is 批; when that plan page is in `UNMIGRATED_PAGES` the unit is not read and only `merges` counts; a kind in neither set is not judged on `reviews`, and a test fails when koine's page requires it of such a kind) | line 1 |
| `spec-record-value` | in such a record, a key ADR-0081 added or widened (`batches`, `budget_used`, `budget_prs`, `gate_runs_used`, `reviews`, `absorbs`, `rejects`, `defers`, `criteria_others`, `result`), `review_limits` (batch number to review rounds, positive integers), `answers` or `commands` (`shared/command/numbers.ts`; not whether the ledger holds the numbers) is not of the key tables' shape, or a record of `progress/history/maintenance/` has `commands` (`reviews`: each entry's keys, `round`, `role` of 审查角色, `verdict` of 审查结论, one of `commit` and `draft_sha256`, `sha256`, `lens`, `pr`) | the key's line |
| `spec-record-unmentioned` | in such a record, when a line of `absorbs`, `rejects` or `defers` is added or changed (a key's lines run to the next top-level key, so an item of a block list counts), a finding it lists occurs neither in the body, nor in a file of this repository the body links, nor in a data file `artifacts` lists (DD-206) | the key's line |
| `spec-record-declaration` | in such a record, when a line of `artifact_rows` or `artifact_sha256` is added or changed, a path it declares is not in `artifacts`, is not a data file of this repository or is not at the commit read, or the file has another number of data rows (the header aside) or another SHA-256 (of the whole file) | the key's line |
| `spec-record-frozen` | a single record past its draft stage (ADR-0083 decision 8; in the draft stage the keys required from the effective day and `reviews` are not judged either), added or changed, against the commit its `frozen` names (decision 3; koine/0.3/A03/T00 inventory no 33): the reference names no commit of the repository read, the commit is not in the history of the commit read (the draft pull request merged with a merge commit, decision 7), the record is not there, its section 冻结 does not read byte for byte as there, a key of the start side (`baseline`, `denominators`, `context`, `absorbs`, `rejects`, `defers`) has another value, or a data file the head there declares in `artifact_sha256` is declared otherwise or reads otherwise at the commit read | the key's line, the section's heading |
| `spec-record-single-early` | a dated record added or changed whose head's kind is `single` or whose file name ends `-single.md` (the path the ledger's guards and the reconciler tell a single record by), and whose file name's day (the freeze day) is before S05's effective day `SINGLE_FROM` (`shared/single.ts`; ADR-0083 decision 20, koine/0.3/A03/T00 inventory no 37), in either stage: a task started before that day writes a start and a close record. The project's row of the effectivity table is not read (decision 13: the writing tool judges it) | line 1 |
| `spec-data-dialect` | a data file of `progress/data/<dir>/` breaks the data-file dialect (`extractor/lib/tsv.ts`): its header and the file as a whole whenever it changes, a data row (a CR at its end too) when the row is added or changed (every row of a new file) | the line (0: the file) |
| `spec-data-header` | a data file that is added or changed has no row in the file table (T39) of its directory's `README.md`, or a header other than that row's 列 cell | line 1 |
| `spec-data-value` | in a new data file, a value of a general column name (`task`, `tasks` and a column the file table writes （列表） item by item, `id` a finding or decision number the bundle defines or, of a switched project, the export holds in T61 or T57 (0.3's DD-230: [Reading the export](#reading-the-export)), `date`, `sha256`, `path`, `location`, `count`, `rows`) is not of its value type, “—” included (a value, not empty); a changed file is not judged so (OD-D280, kept by OD-D283) | the row |
| `spec-data-register` | an added or changed row of a data directory's file table (T39) names a file that does not exist, or columns other than that file's line 1 | the row |

- Which tables: a type is on the pages its summary row's 所在页 cell names, by the backticked path
  patterns outside parentheses, else by the name of a document category of
  `docs/governance/documents.md` (阶段计划, 状态页, …) the cell starts with; records, ADRs, frozen and
  archived material are on no such page. A table is of a type by its header (通则); one whose header
  line is added or changed is judged whole, else only its added and changed rows.
  A type whose row key (行的键) names two of its columns is two tables split at those columns (T27:
  the repository and project key tables).
- How: the tables `UNMIGRATED_PAGES` lists by page and type (no page is left, the map is empty;
  a listed page's other tables were judged in full; each batch of koine/0.3/C00
  removed the pages it migrated, koine/0.3/C00/T00 batch 2 `plans/koine-0.3.md` and
  `progress/README.md`, batch 3 `plans/koine-target-scope.md`, koine/0.3/C00/T01 batch 2
  `plans/kalyx-0.2.md`, batch 3 `plans/kalyx-target-scope.md`, koine/0.3/C00/T02 batch 2
  `plans/kyto-0.1.md`, batch 3 `plans/kyto-target-scope.md`, koine/0.3/C00/T03 batch 2 `plans/kosmo-0.1.md`, a closed stage's page,
  batch 3 `plans/kosmo-target-scope.md`, koine/0.3/C00/T04 batch 2 `plans/krepi-0.1.md` and its 19 milestone pages,
  batch 3 `plans/krepi-target-codes.md`, batch 4 `plans/krepi-target-scope.md` and the 10
  `plans/krepi-target-v*.md`) and
  every table on the pages of
  closed stages (a stage plan or status page whose stage is not its project's current one, by the
  first links of `progress/README.md`) are judged by header only, the variants written “迁移之前”
  and the old headers of `extractor/lib/legacy.ts` counting as headers there; every other table is
  judged in full, without those variants. The three cells follow `extractor/lib/three-cells.ts`,
  which reads the landing words, lines, position words, relative positions and segment heads of the
  section 三格的文法 and takes the project keys of the spec's project key table: separators are read
  outside brackets, an instantiation id is a milestone or task id or a range written
  `<first id>–<last segment>` of tasks of one milestone or of milestones of one stage and letter (a
  range with both ends in full is none, OD-D362), krepi's entry table code cells by segments (a
  bracket after a code that starts as an id, `<letters>/`, holds instantiation ids only, as a
  landing note does: a piece of it that is none, such as a misspelt id or text beside the ids, is a
  problem rather than a part name, 0.3's DD-274; a code with both writes its part name's bracket
  first, and a piece of the part name that starts as an id is a problem, OD-D363), a code
  catalogue's landing must be a subset of its split parts' versions (krepi's 〔表外〕 parts left
  out), a landing part with a part name has a head of one item (a head of several items before the
  colon is a problem, a range being one item; DD-360) and its instantiation ids in the bracket after
  the name (a milestone or task id in the name itself, outside its brackets or starting a 、-separated
  piece of one, is a problem, one that the text of a bracket only mentions is not; DD-322), and a
  prerequisite cell's relation words 前提： and 见 are read outside names 「…」 and code spans, 见 only with no letter or
  digit right before it; the references after them are those of 引用的写法, codes, ADRs (maybe with
  决策 n) and decision numbers, after 见 also paths, Markdown links and pinned citations. In krepi's
  前提与待决定 (L10) a pending clause (“…时问：”, “…之内问：”, “要不要提问由…决定”) writes no
  relation word: one that does is a problem, the reading taking its references as mentions (DD-366).
- Projects in the ledger (koine/0.3/A05/T01 D3; ADR-0076 decision 10): the gate reads the effectivity
  table (T55, `docs/governance/tracking.md`) at the head read with `ledger/agent/effectivity.ts`, the
  table's one reader (also the ledger agent's, the reconciler's and the CI step's below). On the
  current stage status page of a project whose row reads 台账 (`progress/projects/<p>-<x.y>.md` of
  the stage of its row, krepi's milestone pages `<p>-<x.y>-<m>.md` too: a pointer page) the
  status-row, decision and finding tables (T08, T09, T12–T14, `LEDGER_TABLES`) are not judged at
  all; in the overview's T16, 工作状态 `见台账` is taken only on the row (by its `casξ · <p>`) of a
  project whose row reads 台账, a cutover writing both in one pull request and a rollback undoing
  both. Everything else is judged as before: the exception sections' tables (T11, T15), T10, T54,
  T17, and the closed stages read from the overview's first links. A table that does not read takes
  no project.
- Records and data files: a record is a file of a record directory of `progress/history/`
  (`recordDirs` of `extractor/sources/front-matter.ts`) whose name starts with a day; the keys and
  values the extractor already checks there (`extractor/sources/front-matter.ts`) are not judged
  again; a key's lines run from its line to the next top-level key, so an item added to a block list
  or a flow mapping continued on the next line changes its key. A data file is a TSV directly in a
  directory of `progress/data/`; one the first parent (K with `--worktree`) does not have is new and
  judged whole, unless `git diff -M` pairs it with a file of the first parent it was renamed from;
  one it has, or renamed, is judged by its header and its added and changed lines, and files the
  commit does not change are not judged. Frozen and
  archived material is not read, as for tables.
- The ledger snapshots (T56–T61) are not read by `npm run sync`: the CI entry reads them (below).

`npm run ci-extract` is the extractor check of the repository's CI (a step of the job `extractor` of
`.github/workflows/check.yml`, which runs beside the unit-test shards, `deploy` and the workflow's other jobs and gives the commit it was started for
and a new directory under the runner's temporary directory). It reads koine at one commit of the checkout that holds this
`atlas/`, with the public implementation repositories cloned next to it, so it needs network access
to GitHub but no credentials, and compares the bundle's warnings with koine's warning register at
that commit. Run it the same way to reproduce the check; the work directory must not exist yet or
be empty:

```sh
npm run -s ci-extract -- --rev "$(git rev-parse HEAD)" --work /path/to/scratch/ci-extract
```

On a branch behind `main` that command warns of more than the CI of its pull request does: it reads
the newest `origin/ledger` of the checkout, and an entry of the ledger newer than the commit read may
name what that commit does not have, a reference to no entity (`join-dangling-ref`; for instance a
finding registered since, by the record it links as its source; a decision's record is only info). To
reproduce the CI of a pull request, run it on a temporary merge of the branch with `origin/main`, made
as the item on `ci-extract --rev <rev>` of the gate on bare references (above) says.

- Steps: it creates `<work>/repos/` with `casxi-build` a symbolic link to the top level of the
  checkout (`git rev-parse --show-toplevel` in `atlas/`); clones the public implementation
  repositories (`PUBLIC_REPOS`, `extractor/lib/repos.ts`), one after another, with
  `git -c credential.helper= clone --quiet --no-checkout
  https://github.com/casxi-lab/<repository>.git <work>/repos/<repository>` and
  `GIT_TERMINAL_PROMPT=0` (full history, nothing checked out); then reads what the step 台账引用
  needs (below) and runs the extractor in the same process as `npm run sync -- --ref
  casxi-build=<rev> --out <work>/data` with `CASXI_REPOS=<work>/repos` (and without
  `ATLAS_FROZEN_LOCK_SHA256`, so the lock of the frozen CAS files is checked against its pin), followed by `--void-adr
  <nnnn>` for each ADR number voided in the ledger and `--leased-adr <nnnn>` for each it still leases (none so far),
  after a line saying which, or that none were read and why. The parse cache is the
  extractor's (`ATLAS_CACHE`), so a local run may reuse it; the CI job starts without one.
- Repositories: koine at `<rev>` (any name git resolves to a commit in the checkout; CI passes a
  full SHA: for a pull request the test merge commit GitHub makes, whose first parent is `main`,
  in the merge queue the merge commit the queue makes, whose first parent is `main` or the entry
  ahead of it, for a push to `main` the commit pushed), the clones at their `origin/main`.
  The other repositories of `REPO_KEYS` are private and never cloned, and a clone that
  fails (no network, a repository no longer public) is logged and leaves that repository out in the
  same way: each is the warning `repo-missing`, the run goes on, and records' artifacts in it keep
  their pins as written. When a repository is made public, or founded public, its key is added to
  `PUBLIC_REPOS` and its `repo-missing` row deleted from the register, in one pull request.
- Warning register: `extractor-warnings.tsv` at the top level of koine, read at `<rev>` with
  `git show <rev>:extractor-warnings.tsv` (never from the working tree, so commit a change to it
  before a local run). It is a TSV file: UTF-8, tab-separated, the header line of the five columns
  the table spec gives it (T41 of `docs/governance/metadata.md`, read at `<rev>` too: `code`,
  `source`, `message`, `finding`, `date`), no comment or blank lines, `-` for an empty value; one row per
  warning, so a warning that occurs twice has two rows. The first three columns identify a
  warning (`ci/warnings.ts`):
  - `code`: the diagnostic code;
  - `source`: `<repository>:<path>` of its source without the line (the repository keys of
    `--ref`, so koine is `casxi-build`), or `-` when it has none;
  - `message`: the message with the work directory written as `<work>`, then every run of ASCII
    digits written as `#`, in that order (the digits of a local work directory do not matter, and
    a count or a line number in a message does not either; a `#` in a message stays as it is).

  `finding` is the finding the row is registered under: the number of a finding still on a stage
  status page of the bundle, in its findings register or the sub-table of disposed rows (a row
  deleted from the page no longer counts). `date` is the day the row was added, `YYYY-MM-DD`.
  Which warnings may be registered, and when a row is added or deleted, is koine's rule
  (CONTRIBUTING.md), not this tool's.
- Comparison: each warning diagnostic is paired with one row of the same identity; info and error
  diagnostics are not compared. It fails on a warning that no row pairs with (unregistered,
  including the `repo-missing` of a public repository whose clone failed), on a row that no
  warning pairs with (stale) and on a row whose finding is not defined. The register cannot be
  read when it is not at `<rev>`, the spec there gives no such header, its first line is not that header, a row does not have five
  fields, or a `date` is not a calendar day; the problems are listed and nothing is compared.
  Nothing is compared either when the extractor exits with a status other than 0.
- Output: one line per step (`ci-extract: …`, with each clone's time), the extractor's own output,
  then the number of warning diagnostics of the bundle and each of them on a line of its own
  (`warning: <code>: <message> (<repository>:<path>:<line>)`, the source when it has one), and
  the extractor's exit status. Error diagnostics are the lines the extractor prints itself. Then
  the comparison: `ci-extract: extractor-warnings.tsv at <rev>: <n> row(s); warning diagnostics:
  <n>`, a count line each for unregistered warnings, stale rows and rows with an undefined
  finding, each followed by its items (`unregistered: <code>\t<source>\t<message>`, the identity
  as a row would write it; `stale: extractor-warnings.tsv:<line>: …`; `undefined finding:
  extractor-warnings.tsv:<line>: <finding> …`), and a last line that says whether they match.
- Ledger snapshots (koine/0.3/A00/T02 D1, `ledgerGate` of `ci/main.ts`): after the comparison,
  from `SPEC_GATE_FROM` on (the day the run starts, America/Los_Angeles; before that day, one line
  says it is not judged), the entry reads `origin/ledger` as the checkout has it
  when the run starts. Without that branch it logs one info line and goes on. With it, it reads the
  snapshot files that are there under each project's current stage directory
  (`snapshot/<project>-<stage>/`, the stages of `progress/README.md` at `<rev>`; a missing file is
  not a problem, the directories of other stages are not read) against the table spec at `<rev>`:
  the data-file dialect, the header (T56–T61's columns) and each cell's value type, a list column
  item by item after its escapes are resolved (an item `\-` is the value `-`, in T61's `to_id` a
  finding not yet received); a required cell may be `-` where its 说明 cell enumerates `-` (T56's
  `start`), and ids are judged by shape and project only (a pull request that cancels or renumbers a
  task is read before the export rewrites the snapshot; OD-D269 question 2). Each problem is a line
  `ci-extract: error: ledger-snapshot-<dialect|header|value>: … (ledger:<path>:<line>)`. A run on
  another day may read another head of the branch, so `ci-extract --rev <old commit>` need not give
  what it gave before; `npm run sync` reads it only for the projects in 台账 ([Reading the
  export](#reading-the-export)), and then the same holds for it. The current stage of a project
  is the one of `progress/README.md` at `<rev>`, while the export writes the stage of the tracking
  rules' ledger table (T55): around a change of stage the two can differ, and the directory the
  export writes is then not read until both name the same stage.
- Ledger references (台账引用; koine/0.3/A05/T01 D3, `ci/ledger-refs.ts`; ADR-0076 decisions 7
  and 10, ADR-0080 decisions 17 and 20–23, `metadata.md` 编号与租约 and 指向页): after the snapshots,
  every run. It reads `<rev>`, its first parent (main's head under a pull request's test merge
  commit, the main commit before a push), `origin/ledger` as the checkout has it (the job's
  checkout fetches every branch, the export branch with them) and the key directory
  `atlas/ledger/keys/` at the first parent. It judges no claim: what it reports depends only on
  the change from the first parent to `<rev>` and on the leases already exported.
  - Projects: those whose row of the effectivity table (T55) reads 台账 at the first parent, read
    with `ledger/agent/effectivity.ts` as the gate reads it at the head. A change that turns a row
    from 影子 or 已回退 into 台账 is judged as before it, and so is one that adds a row reading 台账 (the
    founding pull request of a project founded on the ledger, OD-D676: its own numbers from 01 are not
    judged there); a project without a row, in 影子 or in
    已回退 is not judged. Without such a project the step logs one line and judges nothing; it
    still reads the ADR numbers (below).
  - Numbers: each finding or decision number of a prefix the ledger leases (`leasedPrefixes`: of the
    founded projects with a row in the table at the first parent, whatever its state; the numbers of one
    without a row, kamp today, are in git alone and are not judged, and the frozen ones' prefixes are not
    leased) on a line the change adds to a record of such a project
    (`progress/history/<project>/…md`, head and body; a section appended to a merged record too),
    once per record at its first line. A maintenance record (`progress/history/maintenance/`) holds
    one project's numbers, the project by their prefix (ADR-0082 decision 6): there each finding or
    decision number goes with the project of its prefix, and a new one must be leased to that
    project. The record's own project is the reconciler's (`readRecord` of
    `ledger/reconcile/records.ts`: the project of the numbers it disposes of, else koine): an ADR
    number goes with it (provisional while ADR numbers cannot be leased; koine/0.3/A03/T01 is to
    settle whose they are), and when it reads 台账 the record's numbers of other projects are judged
    as references, as in an ordinary record. A number of a project not in 台账 in a record whose
    project is not in 台账 either is not judged. A number that no file under `progress/`, `plans/` or
    `docs/` holds at the first parent (one `git grep`, read as the importer reads floors), that
    no event of the ledger's main group names and that no imported row holds (`finding.row`,
    `decision.row`, whose events name the project, not the number; DD-516) is new: it must lie in a
    segment `id.lease` gave the
    record's project, and that event's signature must verify with the key of the first parent's
    directory for its seq (`ledger-ref-unleased`, `ledger-ref-other-project`,
    `ledger-ref-signature`). Any other number, of any project, is a reference: it must be at most
    its prefix's floor (the import's, raised by the mirror), lie in a segment of the ledger, be named
    by an event or be held by an imported row (`ledger-ref-unknown`). The importer's and the mirror's `derived` events
    count as they are; shadow trial leases do not. While koine, kalyx, kosmo, kyto and krepi all read
    台账, a new `ADR-<nnnn>` is judged as a new number of the prefix ADR, and a reference to an ADR as
    any reference: at most ADR's floor, or in the ledger. The ADR numbers the ledger voided and still
    leases go to the extractor (`--void-adr`, `--leased-adr`), read whenever the branch reads, without
    such a project too (DD-265, DD-266). An ADR file the change adds must hold a number leased to a
    project of its YAML head (for a project not in 台账, that is with no row, 影子 or 已回退, which has no
    lease: a number koine's project session leased, the head naming koine too); one on a voided number
    passes the step and is the extractor's `adr-numbering` (DD-272). The five projects are `SHARED_PREFIX_PROJECTS`
    (`shared/ledger/kinds.ts`), which `sharedInGit` (`shared/ledger/spec.ts`) reads for this step, the
    lease's guard, the importer's floor of ADR and the writing tool's check of a record's numbers; a
    project that joined later does not count (OD-D661).
  - Answers and signed commands (`answers`, `commands` of a record's head; koine's `metadata.md`,
    回答与命令的引用): those the change adds to a record of any project, whatever its row reads, or all the
    commands of a record whose `task` it changes. A command has to be an advance the ledger holds, neither
    withdrawn nor void, of the record's task or, without one, of its project (`ledger-ref-command`). An
    answer of krepi, kyto or krino with a moment has to be a signed one that the ledger holds
    (`ledger-ref-answer`); of the other projects one that the ledger does not hold is taken for transcribed.
    Each event's signature is verified (`ledger-ref-signature`). The shape is the record gate's to judge.
  - Pointer pages: the current stage status page of such a project (the stage of its row at the
    first parent; krepi's milestone pages too) must read the same at `<rev>` outside the exception
    sections of 指向页 (`pointerExceptions`: `## 版本检查点` for every project `POINTER_EXCEPTIONS` does
    not name, that is kalyx, whose krepi arrival warning is in it, kosmo, krino and one founded later;
    named there are krepi, the same section and the head line 每周运行, kyto, `## 样件登记`, and koine,
    which has none; a section's heading itself stays), unless the change changes that project's row of
    the table (a rollback,
    a new stage): `ledger-pointer-changed`, at the first line that differs.
  - Each problem is a line `ci-extract: error: <code>: <message> (<path>:<line>)`; a number not
    found says at which seq and time the export read was written, and to run the job again once the
    export has caught up when the number was leased or registered after it. Without
    `origin/ledger` numbers are not read, and without a key at the first parent (no
    `atlas/ledger/keys/`, or only the header of its `keys.tsv`) signatures cannot be verified: in
    both cases (ADR-0076 decision 10: the branch or the keys do not exist yet) the step says so and
    every problem is an `info:` line that does not fail the run. A key directory that does not load
    (`ledger-ref-keys`) and a branch that does not read (`ledger-ref-branch`, as the rebuild reads
    it) are errors (info lines when the branch is missing, or for the branch without a key). Keys
    come from the first parent: a pull request that adds a key verifies nothing with it until it is
    merged, so a lease signed with a new key passes only on a run after that merge. Like the
    snapshots, a later run may read a later export.
- Single records at the merge (step 8, `singleDraftGate`; ADR-0083 decision 8, koine/0.3/A03/T00
  inventory no 34): in the merge queue and on main (`GITHUB_EVENT_NAME` `merge_group` or `push`,
  which GitHub sets in every run; check.yml is unchanged), each record of `progress/history/` that
  `<rev>` adds or changes against its first parent and whose head is a single record's in its draft
  stage (`shared/single.ts` `draftStage`) is a line `ci-extract: error: single-record-draft: <path>:
  …`, and such a record git cannot read is `single-record-unread`; a root commit is not judged, and
  git failing otherwise ends the run as below (koine#1394 review 1 R1-2). A pull request's run and a
  local one say it is not judged (the draft pull request holds the
  record in that stage, and the extractor judges it there on its start side). Once complete, the
  record is judged whole by the extractor and compared with `frozen` (`spec-record-frozen`).
- Exit status: 0 when the bundle is written without error diagnostics, its warnings match the
  register, the ledger snapshots have no problem, the ledger references none and no single record
  merges in its draft stage; 1 when koine
  cannot be read at `<rev>` (a revision that does not resolve is `repo-ref-missing`), an error
  diagnostic remains, no bundle was written, the register cannot be read, the warnings do not match
  it, a ledger snapshot has a problem, the ledger references one, or a single record merges in its
  draft stage; any other failure (git, the
  file system) ends with
  Node's status 1 and a stack trace. 1 also when `atlas/` is in no git checkout. 2 on a usage
  error (an unknown option, `--rev` or `--work` missing, empty or given twice, or a work directory
  that exists and is not an empty directory), before anything is created or cloned.

`npm run query` answers questions about one entity, or gives the board of a project, from a bundle
that already exists; it never runs the extractor and never writes to the bundle:

```sh
npm run query -- entity krepi/0.1/F00/T02                            # the entity
npm run query -- entity docs/decisions/0036-kyma-into-kyto-and-hil.md   # the entity a file stands for
npm run query -- neighbors krepi/0.1/F00/T02 --edge depends --direction in
npm run query -- backlinks KD-72                                     # what mentions it
npm run query -- diagnostics plans/krepi-0.1.md --level info
npm run query -- board                                               # what the work rests on, and where each value comes from
npm run query -- board krepi --class slots --class decisions
npm run -s query -- neighbors ADR-0036 --json --data /path/to/scratch/data
```

- The argument is an entity id or a koine path. A path names the file now at that path, else the
  archived file whose original path it is (as the site's `Atlas.fileAt` reads paths); an ADR's
  file gives the ADR.
- `entity`: the entity. The text output shows its source and its fields that fit on a line (long
  text cut); `--json` gives the whole entity as `core.json` has it.
- `neighbors`: the entity's edges in `core.json` and the entity at the other end of each, outgoing
  first. `--edge <kind>` (repeatable) keeps those kinds: any edge kind of `shared/model.ts` but
  `mentions`, which are backlinks. `--direction out|in|both` (default `both`) keeps the edges that
  start (`out`) or end (`in`) at the entity.
- `backlinks`: the documents and entities that mention the entity, with the line of the mention
  (`backlinks.json`).
- `diagnostics`: the extractor's diagnostics on the entity's source: the whole file of a
  document, record or ADR (at its current path); for any other entity, the lines from `src.line`
  to `src.endLine` of its source. `--level` and `--code` (both repeatable) keep those levels and
  codes. An entity without a source (a PR, a commit, a tag) has none.
- `board [<project>]...`: for each project with a current version (or those named), four classes of
  facts, each value with its origin mark (`Core.origins`, Use above) and, of a value from the ledger,
  the seq it rests on: `versions` (the current version), `slots` (活动位数, and of each task of the
  stage its work state, whether it is in a slot and what it waits for), `findings` (state, tasks) and
  `decisions` (state, tasks, who answered, what records it). `--class <name>` (repeatable) keeps those
  classes. The findings and decisions listed are those the export has a row of (T61, T57) or, of a
  project that is not switched, those of its current status page; the others are counted (`outside`).
  The projects that are not switched come after the others and are counted apart, as are the calls of
  the old reading for them; `switched` gives, for the others together, the values read by the old
  reading and its calls for a reason D3 of koine/0.3/A02/T01 does not allow. The text lists the tasks
  in a slot or waiting and the open findings and decisions; `--json` lists every value. The marks of
  every other value are in `Core.origins` (Use above).
- The bundle is read from `--data <dir>` (else `$ATLAS_DATA_OUT`, else `public/data/`): only
  `core.json`, and `backlinks.json` for `backlinks`. Output is text, or with `--json` one object
  whose types are in [shared/query.ts](shared/query.ts). npm prints its own banner on standard
  output; use `npm run -s query` (or `npx tsx query/main.ts`) when a program reads the output.
- Exit status: 0 when the argument names an entity, even when the answer is empty; 1 when it names
  nothing, or no project with a current version (one line on standard error, nothing on standard
  output); 2 on a usage error (an unknown command, option, edge kind, direction, level or class, or
  an option of another command) or when there is no bundle (`core.json`, and `backlinks.json` for
  `backlinks`, missing, unreadable, or not JSON of a bundle's shape), or for `board` one without
  origin marks (written before koine/0.3/A02/T01 batch 3); 3 on any other failure, such as an
  entity or an edge of the bundle without a field the command reads: nothing on standard output,
  and on standard error the exception's message on one line, then its stack trace.
- Time: a query takes at most 2 s, `tsx` start-up included. On a bundle of about 15,000 entities
  (`core.json` about 26 MB) each command takes 0.5–0.7 s, `board` and a run with a cold cache (a new
  `TMPDIR`, where `tsx` keeps its compiled files) included.

`npm run diff` gives what two extractions differ in: the entities, edges and diagnostics of
`core.json` one has and the other has not, or has otherwise, each with its source (repository,
path, line and the commit read). Run it before and after a change to see what the change does to
the bundle:

```sh
npm run -s diff -- --from rev=origin/main --to worktree=.. --work /path/to/scratch/diff   # this working tree against main
npm run -s diff -- --from rev=3e71f3ca --to rev=5df9d298 --work /path/to/scratch/diff     # two commits
npm run -s diff -- --from data=/path/to/before/data --to data=/path/to/after/data --json  # two bundles already written
npm run -s diff -- --from rev=origin/main --from-atlas /path/to/main-worktree/atlas --to rev=origin/main --work /path/to/scratch/diff  # main's extractor against this one, on the same koine
```

- A side is `data=<dir>`, a bundle already written (the directory that holds `core.json`, as
  `npm run sync -- --out <dir>` writes it; only `core.json` is read); `rev=<revision>`, koine at a
  revision, extracted as `npm run sync -- --ref casxi-build=<revision>`; or `worktree=<dir>`,
  koine's working tree, extracted as `npm run sync -- --worktree <dir>`. The other repositories
  are read as `npm run sync` reads them (`$CASXI_REPOS` or `$REPOSITORY_ROOT`), for both sides;
  the text says when their heads differ between the two bundles.
- A side to extract needs `--work <dir>`, a new or empty directory. The extractor runs as a child
  process in `atlas/` (`tsx extractor/main.ts`) with the command's environment and writes
  `<work>/from/data` or `<work>/to/data`, its output going to `<work>/from.log` or `<work>/to.log`;
  the bundles stay, for `npm run query -- … --data <work>/to/data`. One line per extraction goes to
  standard error. `--from-atlas <dir>` or `--to-atlas <dir>` names the `atlas/` directory of
  another checkout (with its `node_modules`) whose extractor extracts that side instead of this
  one's: the same koine read by main's extractor and by a branch's is the before and after of a
  change to the extractor (not with a `data=` side). Each extractor uses its parse cache as
  `npm run sync` does: with `ATLAS_CACHE` set, both sides share that directory (a parser changed
  without a new cache version then reads the other side's results; `ATLAS_CACHE=off` reads no
  cache); without it, each uses its own checkout's `atlas/.cache/`, so a `--from-atlas` or
  `--to-atlas` side writes into that checkout's. An extraction that exits 1 (error diagnostics)
  still gives a bundle, which is compared; one that gives none (koine not read at that revision, a
  usage error) ends the command.
- Both sides read the ledger at one export (`diff/ledger.ts`; 0.3's DD-412), which the command gives each
  extractor as `ATLAS_LEDGER_REF`: the last commit of the `ledger` branch's first-parent chain whose
  committer time is not later than that of the base, the merge base of the two koine commits (a
  worktree's HEAD). So nothing the ledger recorded after the branch left main shows as the branch's doing.
  With a `data=` side it is the export that bundle was read with (`ledger.sha` of its `core.json`; without
  one, or when the clone lacks it, the base is that of the other side's commit and `origin/main`). A set
  `ATLAS_LEDGER_REF` is kept. Without such an export (no `ledger` branch, every export later than the base)
  each side reads the branch's tip. The first line on standard error says which export and why. Two `data=`
  sides are compared as they are: for a before and after made by hand with two runs of `npm run sync`, give
  both the same export,

  ```sh
  base=$(git merge-base origin/main HEAD)
  export ATLAS_LEDGER_REF=$(git rev-list -1 --first-parent --min-age=$(git show -s --format=%ct $base) origin/ledger)
  ```
- Items are matched by a key: an entity by its id, an edge by its kind and its two ends, a
  diagnostic by its level, code, repository, path and message with every run of digits (and every
  hexadecimal word of 7 to 40 characters with a digit) written `#`. Within a key, an item with the
  same content and position is unchanged and not listed; one with the same content at another
  position (other lines) is moved; the rest pair in bundle order as changed; what is left is added
  or removed. Content leaves out positions (the numbers of the keys `line`, `endLine` and those
  ending in `Line`, at any depth) and, in a source reference (`repo`, `path`, `sha`), a `sha` that
  is the head its bundle read for that repository, so reading another commit does not change every
  item; a pinned commit is content. A changed item names the top-level keys that differ.
- A moved item is a difference only when both bundles read the same input: the same repositories
  at the same heads, each from a working tree on both sides or on neither (two working trees at one
  head count as the same input). That is the before and after of a change to the extractor, as in
  the last example, where an item that moved means the extractor read another line. Between other
  input, lines above an item were added or removed, and a moved entity or edge is no difference.
- Output: the two sides, a count table (items on each side, added, removed, changed, moved), then
  the added, removed, changed and moved entities, edges and diagnostics, each with its source as
  `<repository> <path>:<line> @<commit>` (both sides for a changed or moved one), a changed item's
  fields (a list by its added and removed items, an object by its keys, else both values, long
  values cut) and a diagnostic's message. Moved diagnostics are always listed (a problem fixed at
  one line and new at another has one key, so the two pair as moved); moved entities and edges are
  listed on the same input, else only counted, and `--moved` lists them. An item the bundle gives
  no source for (the entity of a pull request or a commit, a diagnostic of the whole run) shows
  `(no source)`. `--json` gives one object of the types in [diff/compare.ts](diff/compare.ts)
  (`BundleDiff`, with `sameInput`), with the items as the bundles write them.
- Exit status: 0 when the bundles differ in nothing, or, read from other input, only in positions;
  1 when they differ (an item added, removed or changed, or on the same input moved); 2 on a usage
  error (an unknown option or side, `--from` or `--to` missing or given twice, `--work` missing for
  a side to extract, `--from-atlas` or `--to-atlas` for a `data=` side, or a work directory that
  exists and is not an empty directory) or when a side gives no bundle (`core.json` missing,
  unreadable or not of a bundle's shape); 3 on any other failure, as for `npm run query`.
- Time: comparing two bundles of about 11,400 entities (`core.json` about 19 MB) takes about 1.2 s;
  each extraction as long as `npm run sync`.

`npm run incremental` (`ci/incremental.ts`; koine/0.4/A00/T02) checks that a change to the extractor leaves
its output as it was: it reads koine at each of the last `--steps` merges (default 30) of `--rev`'s first-parent
chain with the extractor of another checkout and with this one's, and compares the two bundles, their entities,
edges and diagnostics as `npm run diff` does and every file byte for byte:

```sh
npm run -s incremental -- --rev origin/main --steps 3 --from-atlas /path/to/main-worktree/atlas --work /path/to/scratch/incremental
```

- `--from-atlas` and `--work` are as for `npm run diff`, as are the repositories read and the ledger export, one
  per step for both sides. `--shard <i>/<n>` takes every n-th step, from the i-th on.
- With `--session`, this checkout's side is one session ([Sessions](#sessions)) that reads the steps one after the
  other, up to the last of the shard and those of the other shards too, instead of a new process at each step;
  `--from-atlas` is then this checkout unless given, so the comparison is of the session with a full extraction.
- With `--session --cases`, one more step for each row of `progress/data/koine-0.4/a00-t02-cases.tsv` at the last
  merge (`ci/cases.ts`): eight changes of one file, each made there as the merge of one pull request, and the `ledger`
  branch one export forward (to the next export after the last merge's, or to that one from the one before it when there
  is none). Then the step `rebuild` (`ci/rebuild.ts`): the repository of the case `contract` removed and cloned again at
  the same path, one change ahead, in a copy in the work directory. Each is read by a session that goes on from the last
  merge, and the steps are divided among the shards after the merges. No branch has the commits, but they are written to
  the repositories read, so `CASXI_REPOS` names clones of its own.
- Only the time a bundle was made at is left out of the bytes: `generatedAt` in `core.json`, `docs/board.json` and
  `manifest.json`, and with it the SHA-256 the manifest gives of the first two.
- With `--session`, each step's bundle is also made of the one the session wrote before it (a case's: of that of the last merge), by
  the patches an open page takes ([The bundle of an open page](#the-bundle-of-an-open-page); `ci/patches.ts`). A file that is
  not the new one byte for byte then fails its step.
- One line per step, tab-separated: the step, the commit, the ledger export, how the session read it (`mode`: `full:`
  and the cause, or `incremental`; `-` without a session), the seconds of each reading, writing included (`from_s`,
  `to_s`), how many entities, edges, diagnostics and files differ (moved items count: both sides read one input),
  how many names the session asked git for, without the objects it read (`names`; next bullet), and of how many of the
  files that changed since the bundle before there was a patch (`patches`, as `15/16`; `-` without such a bundle).
  After a step that differs come the first of its differences, and its two bundles stay in
  `<work>/<step>-<commit>/{from,to}/data`; those of the other steps are removed. The extractors' output is in
  `from.log` and `to.log` there; a session's is its report, whose first lines go to standard error for every step
  it reads, and what it holds after the step, when it has given its memory back (not counted in `to_s`).
- An incremental reading that asks git for more names than new input accounts for fails its step, as a difference does:
  a session that asks for old names again gives the right bundle, only slower. The most it may, printed after the
  number (`7/226`), is 20 for each repository read, 30 for each front matter not read before and 2 for each git command
  (`mostNames`, which says why); so a merge that brings many records passes, and one reading of all the old names, some
  8,440, does not.
- The process has a heap limit (`--max-old-space-size`, `package.json`), as a session's has to (Sessions, below); the
  extractors it starts have none.
- Exit status: 0 when no step differs or asks for too many names; 1 when one does; 2 on a usage error (also fewer
  merges than `--steps`) or when a reading gives no bundle; 3 on any other failure, as for `npm run query`.
- `.github/workflows/incremental.yml` runs it by hand (`workflow_dispatch`: the commit, the number of steps, the
  commit whose extractor is the other one, whether this one's side is a session, and whether it reads the cases) in
  eight shards, with the public repositories only, as `npm run ci-extract`.

The diff list: `npm run sync -- … --diff-list <file>` writes, for the koine commit the run reads,
each place where the old reading of a table and the field written for it differ: the list each
migration task of S12 (`koine/0.3/C00/T00`–`koine/0.3/C00/T04`) froze its project's rows from when it
started, and that `koine/0.3/A02/T01` switches the extractor by (koine/0.3/A02/T00 D3). Both sides are
readings the extractor already has; nothing is read from prose that it does not read now. The code is
[extractor/diff-list.ts](extractor/diff-list.ts). The groups `record` and `proposal` it had went with
the reading they compared: what has front matter is read from it only (above). So did, with the
switch of koine/0.3/A02/T01 batch 2, the places of the two groups left whose old reading is gone (a
plan's 预留, 预算 and 前提, an entry's 版本, 实例化编号, 所挂条目 and 前提): there is one reading of
them, and nothing to compare.

```sh
npm run -s sync -- --worktree .. --out /path/to/scratch/data --diff-list /path/to/scratch/diff-list.tsv
npm run -s sync -- --ref casxi-build=origin/main --out /path/to/scratch/data --diff-list /path/to/scratch/diff-list.tsv
```

- The file is one TSV in the dialect of koine's data files (`docs/governance/metadata.md`, 数据文件):
  a header line, then one line per row; `-` is none, `\-` a literal `-`, and `\\`, `\t`, `\n`, `\r`
  are escaped. The columns are `source`, `project`, `location`, `subject`, `field`, `inferred`,
  `value`, `class`, `task` and `note`. `inferred` (the old reading) and `value` (the field) are
  lists, items separated by `;` (`\;` in an item). `value` is `-` where the field holds no items:
  where it is not written, and where it is written but reads as none (a target-scope cell the grammar
  reads as empty); the note tells the two apart (`the field is not written yet` against `the field
  lacks what the old reading gives`; a P item or a part name says the migration writes it). `location`
  is `path:line` of the table's row at the commit read. `task` is the migration task of the row's
  project (none for the frozen ones, `system` and `cas`); kyma's rows and those of the project table
  of `progress/README.md` go to koine's.
- `source` is one of two groups, in this order in the file:
  - `plan`: the plan changes written as rows of the queue table (T04, P 项) in the stage plans of the
    current stages, and the 日期 and 仓库 of the project table (T16);
  - `scope`: the target-scope tables (the three cells, S03), by entry and column: 代码 (krepi's
    entries) and 状态, the cell as written against the cell as the grammar reads it.
- `class`: `a` the field is not written or lacks items, and the old reading is a candidate value for
  it, which the line checks row by row when its migration task (`koine/0.3/C00`) freezes the list
  at its start (backfill); `b` the old reading is a misreading, or misses what the field holds (it
  goes when the extractor switches to the fields); `c` both are written and each lacks something: the
  line decides, or a finding is registered.
- A split part of a target-scope page not yet migrated (`UNMIGRATED_PAGES`) whose name holds
  「名称」 of an entry and that names no entry otherwise is a row `拆分（部分名）`, class `a`: the
  old writing of the attached entry, which the grammar reads as part of the name (as the spec's
  words say); the note says the page is not migrated, and the migration writes it as an entry
  reference (design). They are not left out.
- The command prints the counts by class, by source and by project, then the mentions of
  target-scope entries by 「名称」 by the entry's project: all, and those written with the project's
  name before the names.

`npm run slice` gives the context one task needs: a mandatory layer of the lines to read, and a
pointer layer of the files they cite. It reads a bundle that already exists and, for the files the
bundle does not hold, the repositories through read-only git; like the query command it never runs
the extractor and never writes to the bundle or a repository:

```sh
npm run slice -- krepi/0.1/F00/T02                                  # text
npm run -s slice -- krepi/0.1/F00/T02 --json --data /path/to/scratch/data
```

- The layer is a list of segments. Each is a run of consecutive lines of one document as
  written, with its source: repository, path (for an archived file, its path in the archive),
  first and last line, and the commit read (the head the bundle read for that repository, a
  worktree bundle's HEAD; for another repository's context entry, the commit it names). In this
  order:
  1. `task-row`: the task's row in its stage plan.
  2. `shared-criteria`: the blocks of that plan's 共用判据 section that the row names
     (`共用判据 XX`, `CP-n`, ranges such as `CP-1–CP-4`), in the order it names them. A block is
     a paragraph that opens `**XX：` with what follows it up to the next block or the end of the
     section, or a one-line list item that opens `- **共用判据 XX（` or `- **CP-…`. For a row on
     a milestone page of a stage plan split by milestone (ADR-0066), the section is the index
     page's.
  3. `status-row`: the task's row on its version's status page; on a status page split by
     milestone, on the task's milestone page beside it (`<page>-<milestone>.md`), else on the
     index page.
  4. `record`: the task's last three history records, each by its criteria line (the line naming
     the criteria its batch ticks), else by its first H1; the record's kind, day and file size
     come with it. A single record (ADR-0083) gives two segments, one per part (`record.part`): its
     first H1 for its start part, as a start record is quoted, and, once completed, its criteria line
     for its close part (koine/0.3/A03/T00 inventory no 29).
  5. `owner-decision`: the owner-decision rows, open or decided, whose tasks include the task.
  6. `finding`: the findings register rows, open or disposed, that are the task's
     (`Finding.ownerTasks`): by the 承接任务 column where the table has it, else by the tasks the
     extractor reads from 建议归属.
  7. `component`: sections of the components the task names (`Task.components`, in that order;
     see "Components a task names" above), one section per segment, read through git at the
     commit the bundle read (`Section.src.sha`); first those that a cut or dropped `context`
     segment gives; see below.
  8. `prerequisite`: each row of a prerequisite table (T06 of koine's
     `docs/governance/metadata.md`, ADR-0079 decision 8) in which the task or one of its criteria
     waits, once however many of them wait in it and whatever it names, by path and line; see
     below.
  9. `dependency`: for each task it depends on (milestones and ranges expanded), that task's plan
     row, its status row and one line of each of its records (as in 4).
  10. `context`: the entries of the `context` key of the task's latest start record (a single
     record's start part holds the key as a start record does, and counts as one), in the order
     written (`HistoryRecord.context`, which the extractor reads from the front matter; see below).
- Prerequisite rows (item 8): the source lines of the edges the extractor reads from a prerequisite
  table, `criterion-prereq` for 前提 and `locks` for 锁定 (the reading of the tables is above), that
  start at the task or one of its criteria (a version's summary of
  them starts at the version). What the task's own row says of what it waits on is in its `task-row`
  segment and gives none; a row none of whose references
  is an entity of the bundle has no edge left after the join, and a row whose edges another row
  already states (the extractor keeps one edge per waiting criterion, prerequisite and kind) has
  none of its own, so neither gives a segment. The JSON's `prerequisite` says who waits in the row
  (the task's ids, in the order of `Task.criteria`), on what (the edges' ends: tasks, milestones and criteria of this project or
  another, checkpoints (a tag without one is read as its version), entry references) and the
  relation; the row of a prerequisite in another project is on the waiting task's plan as any other
  is, the other project's ids in `on`. Only the row is taken: the lines of what is waited on are not
  (a task waited on that is also a dependency has its rows and records in `dependency`, once), nor
  the rows in which other tasks wait on this one. In kyto 0.1's variant of the table (without 关系;
  no page of today has it, and only a bundle of a commit before koine's switch gives its edges), a
  cell written 同上 is quoted as written: `on` holds the prerequisites it stands for, as the extractor
  read them; the slice does not give what a 未满足时 cell so written stands for (the edges' `unmet`
  holds it). Over the cap the rows are kept before the dependencies and the `context` segments, which
  are cut first (koine/0.4/A05/T03); a row cut or dropped is listed as the other segments are, with
  its note.
- Component sections (item 7): of each component, first by heading, every level-2 section whose
  heading text, trimmed, is one of these (`COMPONENT_HEADINGS` in `slice/main.ts`): in
  `contract.md` Entry points, Interface, State fields, Open obligations and Current deviations; in
  `requirements.md` Scope; in `specification.md` Dependencies; in `proof.md` Unclosed dependencies
  and Not proved; none in `docs/architecture.md`. Then by anchor, every section of level 2 or lower
  that a reference of the task (in the forms above, `extractor/component-refs.ts`) names with
  `#anchor` in one of the component's files; a level-1 section (the whole file) is not taken. The
  anchor is read as written after the `#`, percent-escapes decoded, without the characters at its
  end that no GitHub anchor has (an anchor holds only letters, marks, numbers, `-` and `_`), so
  `…/contract.md#scope,` and `…#scope。` name `scope`. A section inside one already taken is not
  taken again, nor one that a `context` segment kept whole within the cap gives: the same
  repository and path, the whole file or the same anchor, whatever commit the entry names (an
  entry that names lines gives no section). Within a component, the sections by heading come
  first, then those by anchor, each in file order (`contract.md`, `requirements.md`,
  `specification.md`, `proof.md`, `docs/architecture.md`) and by line. Ahead of all of them come
  the sections that a `context` segment cut or dropped by the cap gives (koine 0.1's DD-109): in
  the order of the `context` key, for an anchor the section with it, for a whole file its sections
  that would be taken by heading or by anchor, by line. These can only push later `context`
  segments out of the cap, never bring one back, so the layer is recomputed with the segments kept
  whole until they stay the same (at most once per entry). The cut `context` segments are still
  listed as truncated or dropped. The cost: the sections taken back come before the others, which
  the cap may then cut or drop. A segment's `id` is the section id, with its `component` and
  `take` (`heading`, `anchor`, or `context` for a section taken back). A section git cannot give is
  not a segment but a `component` pointer that says why: the repository has no checkout, the commit
  or the file is not in it, or the file at that commit is shorter than the section. The JSON's
  `components` lists each component the task names, with its refs (`TaskComponent.refs`) and the
  number of sections taken (segments and pointers).
- Lifecycles (the documents' `lifecycle`, see above; nothing changes for a bundle without them): a
  context entry that names a frozen or archived document, pinned to a commit or not, is not
  expanded but listed as a `context` pointer with its lifecycle and the note that the default
  reading leaves such documents out; a
  `context` segment or a pointer of a legacy document carries `lifecycle` and its `successor`s, and
  a pointer to a frozen or archived document its `lifecycle`. Only documents of the bundle have a
  lifecycle: another koine file a context entry names is read through git as before. The other
  segments (1–9) have no lifecycle: the task's own plan row, status row, records and so on (a task
  of an archived project, cas or kyma, has them in archived files, and they are sliced as before),
  and the component sections, which come from the implementation repositories (koine's
  `docs/governance/documents.md#生命周期`: lifecycles do not change the two layers).
- Context entries (the 上下文条目 of koine's `docs/governance/metadata.md`): a koine path, or
  another repository's `<repository>@<commit>:<path>`, either followed by `#` and the anchor of a
  Markdown heading, or instead by lines, `:<line>` or `:<first>–<last>` (`-` too); a koine file
  that names lines is pinned, `koine@<commit>:<path>:<lines>` (`casxi-build@` before the rename).
  The extractor splits the lines from the path (`HistoryRecord.context`). An entry gives the
  whole file, the section from the heading with that anchor up to the line before the next heading
  of the same or a higher level (else the end of the file), or the lines it names. A koine
  document the bundle holds is read from the bundle, with the bundle's headings; any other file
  through git: a koine file (`atlas/`, scripts, any file the bundle does not hold) at the head the
  bundle read, which for a worktree bundle is the working tree's HEAD, so a file changed or added
  only in the working tree is read as committed, or not at all; a pinned koine file, whether the
  bundle holds it or not, and another repository's file at the commit the entry names. Anchors are
  GitHub's (`parse/slug.ts`, with the headings of `parse/md.ts`), percent-encoded ones too. An entry
  that cannot be read is not a segment but a `context` pointer that says why: no heading has the
  anchor, the file at that commit has fewer lines than the entry names, the repository has no
  checkout (or the bundle did not read it), the commit is not in the checkout, or the path is not
  a file at that commit. The key is not read at all, and the output says so, when the bundle's
  start-record template (`templates/task-start.md`) has no `context` key in its front matter: the
  bundle was read at a commit from before the key. A task without a start record, or whose latest
  start record has no `context` key, has no item 10; the output says which. A leading `./` of an
  entry's path is dropped (`./plans/koine.md` is `plans/koine.md`).
- Pointers: what the segments (all of them, before the cap) cite, each once, in the order first
  cited, without the text: its title, path, commit and size in bytes. In this order:
  - `adr`: an ADR named by its number (`ADR-0056`) or by a link to its file, or whose file a
    backticked citation pinned to a commit names (`koine@<commit>:<path>` or
    `casxi-build@<commit>:<path>`, lines or an anchor after it), as a link to the path does.
  - `architecture`, `research`: a koine document under `docs/architecture/` or `docs/research/`
    that a link or a backticked path names, pinned to a commit or not; an archived one by its
    original path. A pinned citation is read as its path at the head the bundle read; the commit
    it names is not looked up.
  - `contract`: a `contract.md` below a directory of a public implementation repository, named as
    `<repository>@<commit>:<path>`, by a GitHub file link, or as a backticked path on a plan or
    status page; it is read through git (its size, and its first H1 as the title) at the commit
    named, or at the head the bundle read: for a backticked path, of the page's project's
    repository; for a GitHub link to a branch or a tag, of the linked repository. A backticked path
    that is not a file there but the end of exactly one contract's path (`boot/contract.md`)
    names that contract. When git cannot give the file, the size is unknown and the pointer says
    why, as for context entries.
  - `component`: the component sections git could not give (see above), with the section's
    heading as the title and its bytes.
  - `context`: the context entries that could not be read.
  Files a context entry names, at any commit, are not `adr`, `architecture`, `research` or
  `contract` pointers. Limits: links are read in koine documents only (relative ones from the
  document's directory) and only inline links (`[text](target)`) and GitHub URLs, not reference
  links; ADR numbers and backticked document paths, pinned or not, are read in koine documents
  only, a pinned citation outside backticks not at all, a
  `<repository>@<commit>:<path>` or a GitHub link to a contract in every segment; the backlinks of
  the bundle (`backlinks.json`) are not read. Repositories are the
  local checkouts the extractor reads (`$CASXI_REPOS/<repository>`, else under `$REPOSITORY_ROOT`),
  read with `git rev-parse`, `git cat-file` and `git ls-tree` only: nothing is fetched, so a
  commit the checkout does not have yet is a missing commit.
- Bytes: the layer's size is the UTF-8 bytes of the segments' lines, each with its newline; the
  source lines, the record details and the pointers are not counted. The cap is 65,536 bytes,
  fixed in the command. Over it, segments are kept in the order above while they fit; the first
  one that does not fit is cut after its last whole line within the cap (dropped when not even its
  first line fits), and every later one is dropped.
- Text output: a line with the task and its title; a line with the layer's bytes, the number of
  segments, the bytes kept and the cap (over the cap, also how many segments were truncated and
  dropped); a line `context  …` saying how the context key was read; each segment kept, whole or
  truncated, as a line `=== <name>  <repository> <path>:<lines> @<commit>  <size>` followed by
  its lines as written; then, for each dropped segment, a line
  `dropped  <name>  <repository> <path>:<lines> @<commit>  <bytes> bytes`; then one line per
  component (below); then a line `pointers  <count>` and each pointer as a line
  `pointer  <name>  <repository> <path> @<commit>  <size>  <title>; <note>`. The name is the kind,
  followed by the block code, the decision or finding id, the section id (`component
  section:krepi:docs/domains/memory/page-tables/contract.md#entry-points`), the context entry
  (`context plans/koine.md#任务行与执行`) or the ADR id (`adr ADR-0056`), or for a dependency by the
  task and the part (`row`, `status` or `record`); the task's own rows, records and prerequisite
  rows are named by the kind alone; `<lines>` is `<first>` or `<first>-<last>`;
  the commit is abbreviated to 7 characters (a pointer without one has no `@<commit>`); `<size>`
  is `<bytes> bytes`, for a truncated segment the lines and bytes kept of the whole, for a pointer of
  unknown size `unknown bytes`; a record's line ends with its kind, day and file size; a
  `prerequisite` segment's line, dropped too, ends with `; waiting <id>, <id>, …; on <id>, …`
  (`; locks <id>, …` for 锁定); a `component` segment's line ends with `; <component>, by <heading, anchor or context>`, and a `component`
  pointer has the same before its note; a pointer has its title when it has one and its note when
  it has one (a `component` pointer always has one). Before the line `pointers`, each component
  the task names is a line `component  <component>  <n> sections; <ref>, <ref>, …` (`1 section`
  for one), a ref being `row <cell> <form>`, `record <record>[:<line>] <form>` or
  `context <record>`. A `context` segment of a legacy
  document, and a pointer of a legacy, frozen or archived document, then has `; <lifecycle>` (a
  legacy one `; legacy, successor <a>, <b>` when its front matter names them), before a pointer's
  note; other segments have none, also when their file is archived. With `--json`, one object of the
  types in [shared/slice.ts](shared/slice.ts): the task, the cap, the bytes and the bytes kept,
  every segment in order with its kind, source, bytes, whether it was cut, and the text kept, how
  the context key was read, the components the task names, and the pointers with their notes.
- The bundle is read from `--data <dir>` (else `$ATLAS_DATA_OUT`, else `public/data/`):
  `core.json` and the text shards under `docs/` that hold the documents quoted. To slice a task at
  another commit or in a working tree, first write a bundle with `npm run sync -- --ref …` or
  `--worktree …` and `--out`.
- Exit status: 0 with a slice, a truncated one too, and whatever git could not give (that is in
  the output); 1 when the argument is not a task of the bundle (an unknown id or the id of another
  kind of entity: one line on standard error, nothing on standard output); 2 on a usage error or
  when there is no bundle (`core.json`, or a shard it needs, missing, unreadable or not of a
  bundle's shape, or without a line the slice quotes); 3 on any other failure, such as a task
  entity without a field the command reads: nothing on standard output, and on standard error
  the exception's message on one line, then its stack trace.
- Golden samples: `npm run slice:golden -- --data <dir>` cuts from a real bundle a small one with
  only what the slices of four closed tasks (one per implementation project) read, and writes it
  and their text and JSON slices to `tests/fixtures/slice/`; the test compares the command with
  them byte for byte. Both slice with an empty `CASXI_REPOS`, so nothing is read through git (the
  component sections are pointers); the cut bundle also holds the components a task names, the
  sections taken, the task's criteria and its own records (their lines with an anchor), which the
  slice reads the anchors from again. It holds no edges, so a golden task with prerequisite rows
  would fail the check that follows (none of the four has any). The command checks the cut
  bundle's slices against the real bundle's and writes nothing when they differ. Run it when the
  slice's output changes on purpose, and review the diff.

`npm run replay` measures how well the slice covers what start records cite. It runs the
extractor on the commit just before each start record was added, slices the task there with the
slice command (unchanged), and judges every document the start record cites against that slice.
The bundles go to a work directory and are reused; the repositories are read with read-only git:

```sh
npm run replay -- --work /path/to/scratch/replay                         # koine at origin/main
npm run -s replay -- --ref casxi-build=3e71f3ca --ref krepi=0699670 --work /path/to/scratch/replay --json
```

- Tasks: at the replay commit C (`--ref casxi-build=<revision>`, default `origin/main`, else
  `main`), every task with both a start and a close record among the history records of krepi,
  kalyx, kosmo, kyto and koine (`progress/history/<project>/<date>-….md`, by the `task` and `kind`
  of their front matter). The start record is the first by path. A is the oldest commit of C's
  history that adds it (`git log --diff-filter=A C -- <path>`, the last line), and S, A's first
  parent, is "before the start". A task the bundle at S does not have (the slice command exits 1:
  its plan row came with its start record) is excluded and listed with the command's message.
- Bundles: one per S, written by the extractor (`npm run sync -- --ref casxi-build=<S> --ref
  <repository>=<commit> … --out …`) into `<work>/bundles/<S>-<pins>/data`, with its output in
  `sync.log` and the commits it read in `sync.json`; a directory whose `sync.json` names the same
  S and the same pinned commits is reused. The other repositories are pinned for every bundle at
  the heads read when the run starts (`origin/main`, else `main`, or `--ref <repository>=<revision>`);
  a repository without a checkout or a head is not read (`unread` in the JSON). The extractor's
  parse cache is `<work>/cache` (its `ATLAS_CACHE`); nothing else is written. Each bundle takes one
  extractor run: 9 to 60 seconds on the real repositories, about 40 minutes for a commit with 90
  different S, so run it in a slot of its own.
- Pairs: each (task, document) the start record at C cites, in its whole text (front matter and
  code blocks included), each document once:
  - koine documents: an inline link resolved from the record's directory, a backticked `.md`
    path (a `:<line>` suffix allowed; a bare file name when exactly one `.md` file at C has it),
    `ADR-NNNN` (the first file of the number under `docs/decisions/`, but not
    `…native-runtime-providers…`), and the koine entries of the `context` key (anchor dropped); any
    type of file at C. An archived file is the document of its original path.
  - koine files pinned to a commit (DD-144), read as the same paths unpinned: `koine@<commit>:<path>`
    or `casxi-build@<commit>:<path>` (a commit of 7 to 40 hexadecimal digits, not after a letter, a
    number or `_`; a `:<line>`, `:<first>–<last>` or `#<anchor>` after the path dropped), the
    `context` entries written so (their lines dropped), and GitHub `blob` or `raw` links into
    `casxi-lab/koine` or `erthoaers/casxi-build` at such a commit; a link at a branch or a tag is
    not read. Any type of file whose path (or archive path) is a file at C, whatever the commit
    written; its status follows from that path at S and C as for the unpinned forms.
  - files of the public implementation repositories: `<repository>@<commit>:<path>` (not after a
    letter, a number or `_`) and GitHub `blob` links into them (the link's revision is the commit), anchor
    and `:<line>` dropped, any type of file; and in a record of one of their projects, outside
    its front matter and code blocks, a backticked `.md` path with a `/` that is not a koine file
    at C (by its path or its archive path), read in the project's repository at the commit its
    `baseline` names for it.
- Status of a pair: `own` when it is the task's own record (its `task` is the task) or did not
  exist before the start (a koine document at neither its path nor its archive path at S; a file
  not at the commit named); `routine` when it is, at S, `AGENTS.md`, `CONTRIBUTING.md`,
  `README.md`, `progress/WORKSPACE.md`, `progress/README.md`, the project's plan, the stage's
  plan or status page (in a stage split by milestone, both index pages and the two milestone pages
  of the task's milestone, ADR-0066 decision 5), or a file under `docs/governance/` or
  `templates/` (implementation
  repositories have none); `unreadable` when its commit is not reachable from the head read for
  that repository (`git merge-base --is-ancestor`) or the record's `baseline` names none: left out
  and reported apart; else `counted`.
- Coverage of a counted pair, by file: `segment` when a kept or truncated segment of the slice at
  S is of the file (a dropped one is not; a `component` segment is its file); else `pointer` when
  an `adr`, `architecture` or `research` pointer (by original path) or a `contract` or
  `component` pointer (by repository and path) names it; else `named` when the kept segments'
  text cites it in the forms above (koine documents resolved at S), which is not coverage; else
  `uncovered`. Recall (reading A) is the pairs covered by a segment or a pointer over the counted
  pairs, summed over pairs. Reading B counts a pointer only when the kept text outside code blocks
  cites it in those forms (or as a backticked path ending in the contract's path); it is for
  comparison only.
- Bytes: each slice's `bytes` and `keptBytes`; the must-read of a task is its `keptBytes` plus the
  bytes at S of its routine documents. Medians take the mean of the middle two for an even count.
- Text output: a line `replay  casxi-build@<C>  pinned <repository>@<commit> …` (and
  `not read …`); one line per founded project of the key table at C (krepi, kalyx, kosmo, kyto, koine
  at koine `a1ef3e37`) and a line `total`, each
  with the tasks and those excluded, the pairs by status, the counted ones by coverage, recall A
  and B, the koine and the repositories' parts, the slices' bytes (median, maximum, truncated),
  the bytes kept and the must-read (median, maximum and its task); two lines `summary`, the
  projects' recall (reading A) and krepi's largest must-read; then one line per task (start
  record, A, S, bytes, must-read, pairs, covered in A and B) and one per excluded task. With
  `--json`, one object of the types in [shared/replay.ts](shared/replay.ts), with every pair and
  its status and coverage. Neither has a time, a local path or the revisions as given: the same C
  and pinned commits give the same output byte for byte, however the revisions are written and
  whether the bundles were reused or made again.
- Exit status: 0 with the figures; 1 when koine cannot be read at C, a `--ref` revision does not
  resolve (or names a repository without a checkout), or a bundle cannot be made (the extractor
  exits non-zero; its log is named on standard error); 2 on a usage error (an unknown option or
  repository, a repository given twice, no `--work`, an `--active` given twice, or one that is
  not a founded project of the key table at C, which is read first). Standard error gets one line
  per bundle.
- Compared with the inventory's replay prototype: on koine `3e71f3ca` the command finds its 64
  tasks and the 249 counted pairs of koine documents (46 own, 188 routine) pair by pair; the
  prototype hit 97 of them directly by a structured position (38.96%), the slice covers 82
  (32.93%). Most of the difference: proposals, records and plans named in the slice's text are
  not pointers, and the slice's status row is the task's own row only.
- Limits of the method:
  - A citation only approximates "needed": a record may cite what it did not need to read, and
    need what it does not cite.
  - Coverage is by file: sections and anchors are not compared.
  - "Before the start" rebuilds koine only: the other repositories are read at the pinned heads,
    so components and sections are those of the heads, not as they were at the start. S is the
    parent of the commit that added the start record, which may be on a branch, not the state of
    `main` then. The start record is not at S, so the slices have no `context` segments.
  - Only the start record is read, and only the forms above: not reference links or backlinks;
    backticked implementation paths only in the implementation projects' records and only `.md`;
    a commit the head does not reach is unreadable.
  - Only tasks with both a start and a close record; the archived projects (cas, kyma) are not
    counted.
  - The routine documents are a fixed list, so the stage plan and status page make most of the
    must-read (about two thirds of krepi's at koine `14f9895b`).
  - The pointer layer lists ADRs, architecture and research documents, contracts and component
    sections only: a proposal, history record or plan named in the mandatory layer's text is
    `named`, not covered. A segment the cap dropped covers nothing. Reading B checks only where a
    pointer is cited, with the forms above rather than the slice's own reading.

With `--active <project>` (a founded project of the key table at C) the command gives the must-read of
the entries a project has in an active slot at C instead of replaying closed tasks; the stage gate
of [koine 0.2](../plans/koine-0.2.md#阶段门) (its item 2) reads it:

```sh
npm run -s replay -- --active krepi --ref casxi-build=<commit> --work /path/to/scratch/replay
npm run -s replay -- --active koine --work /path/to/scratch/replay --json
```

- C (`--ref casxi-build=<revision>`, default as above) is the start commit. The extractor writes
  one bundle at C, with the other repositories pinned and the bundle reused as above (one progress
  line, `bundle 1/1`); no other bundle is made.
- Entries: the tasks of the project's current stage (its `currentVersion` in that bundle: the page
  `progress/README.md` names for it, else its first active or planned version) that the extractor
  puts in an active slot by TS-17 over the 推进队列 (`activeComputed`: not COMPLETE or CANCELLED,
  not BLOCKED unless only by TS-18, every dependency COMPLETE, not an idle reserved row, within
  the first N slots, N from the status page's 活动位数; koine's with its reading of reserved rows and
  of the decision task it passes over), by queue. The 下一步 list is not read.
- Must-read of an entry: the `keptBytes` of its slice at C (the slice command on that bundle) plus
  the bytes at C of its routine documents (the list above), as for a replayed task at S.
- Text output: the line `replay  casxi-build@<C>  pinned …`; a line `active  <project>  version
  <stage>  entries <n>  must-read median …, max … (<entry>)`; one line per entry with its queue
  place, status, the slice's bytes, the bytes kept, the routine bytes and the must-read. With
  `--json`, one `ReplayActive` of [shared/replay.ts](shared/replay.ts). A project without a
  current stage, or with no entry, gives no entry line and exits 0. Exit status otherwise as
  above, and 1 when the slice command fails on an entry.

`npm run candidates` gives the values a backfill writes: the front matter fields of the research,
architecture, governance and product documents that can be filled in mechanically. Each value comes
with what it rests on, and a value the reading cannot decide is `?`. Like the query command it reads
a bundle that already exists, never runs the extractor and never writes to the bundle or a
repository:

```sh
npm run -s candidates -- four-kinds                                   # text
npm run -s candidates -- four-kinds --json --data /path/to/scratch/data
```

- `four-kinds`: every document of the bundle whose category is research, architecture, governance
  or product and whose lifecycle is not frozen or archived, by path; for each, in this order:
  - `kind`: its category (`category`); the basis names the category table row and the path rule
    that matches.
  - `date` (research): the date of the date line, the first non-empty line of the lead (the lines
    between the title and the first `##` heading) when it opens, after an optional `- `, with a
    label ending in 日期, a full-width colon and `YYYY-MM-DD`; else `?`, since research without a
    date line still writes `date`.
  - `baseline` (research whose lead names commits): the lead's snapshot commits, in the order first
    written, each once: `@` and 7–40 hexadecimal digits, in backticks or not, not followed by `:`
    (that is a quotation `repo@commit:path`, left out). An item is `<key>@<commit>` when the
    repository key nearest before the commit on its line (the keys of the repository key table of
    koine's `docs/governance/metadata.md`) and the local checkouts agree: the commit is in exactly
    one checkout, and that is the checkout of the key (`koine` and `casxi-build` are the koine
    checkout); otherwise the item is `?@<commit>` and the basis says why.
  - `codes` (a domain document of a target-research group of `metadata.md`): the codes of the code
    sections (level-2 or level-3 headings whose text starts with one or two capital letters and one
    or two digits), in their order. They are `?` when there is no code section, a code is there
    twice or does not start with the file name's domain (its part before the first `-`, in
    capitals), or, for a group whose 代码表 cell links a section, that code table (its rows
    `| [<code>](<link>) |`) does not list each code exactly once with a link to its section here
    (the anchor `parse/md.ts` gives it) or links a code to this document that it lacks.
    A group whose 代码表 cell links no section is read like the CAS group, from the body only, and
    a linked page or section missing from the bundle makes the codes `?`. The groups and tables
    come from `metadata.md`, from which the front matter checks read them too.
  - The text is read as `scripts/check_metadata.py` read it (deleted in koine/0.3/A01/T00
    batch 3): front matter and fenced code blocks are blank lines. The fields to be filled in by people (`lifecycle`, `successor`, `projects`) are
    not given.
- Text output: a header line `target`, `field`, `candidate`, `basis`, then one line per row with
  those four fields, separated by tabs (inside a field, each run of white space, tabs and line
  breaks included, is one space, and there is none at either end). `target` is the document's path;
  `field` is `kind`, `date`, `baseline` or `codes`; `candidate` is written as front matter writes it
  (`2026-11-16`, `[krepi@ab35317]`, `[AP01, AP02]`). With `--json`, one object of the types in
  [shared/candidates.ts](shared/candidates.ts): the subcommand, the repositories' keys and heads,
  and the rows, each with the file and line of its basis and its status: `mechanical` (the reading
  alone gives it) or `needs-owner` (the candidate has a `?`).
- The same bundle and checkouts give the same output, byte for byte: there is no time in it. The
  checkouts are not in the output (`repos` holds the heads the bundle read), so a record of a run
  names `$CASXI_REPOS` as well as the command and the bundle.
- The bundle is read from `--data <dir>` (else `$ATLAS_DATA_OUT`, else `public/data/`): `core.json`
  and the text shards of the documents read. Checkouts are those the extractor reads, asked with
  `git rev-parse --verify <commit>^{commit}` only; nothing is fetched. To read another commit or a
  working tree, first write a bundle with `npm run sync -- --ref …` or `--worktree …` and `--out`.
- Exit status: 0 with the rows, also when some need the owner or there are none; 2 on a usage error
  or when there is no bundle; 3 on any other failure (git, or an entity of the bundle without a field the
  command reads): nothing on standard output, and on standard error the exception's message on one
  line, then its stack trace.

## The workflow check

`.github/workflows/check.yml` (koine/0.3/A04/T04; ADR-0101) has six jobs, each on `ubuntu-24.04-arm`
with its own `timeout-minutes` (set on each job; the workflow's head comment says how they were chosen):

- `changes` gives the run's scope with `ci/changes.sh` (bash 3.2 or later, git and POSIX tools only):
  for a pull request (GitHub's test merge commit: the change is the merge base of the base and the
  head, to the head) or the merge queue (the entry's commit: its first parent to it), `records` when
  every path of `git diff --name-only --no-renames -z` is under `progress/` or `plans/` (a rename
  lists both its paths, a deletion its path), else `full`; a push, any other event, an empty change
  and a change that cannot be read are `full`. It writes `scope=` to the job's output, prints the
  event, the range, the number of paths and the scope (when full, the first path outside or the
  reason) in its timings step, and exits 0.
- `extractor`: `git diff --check` of the change, `npm ci`, the type check and `npm run -s ci-extract`
  (Use); every run. When a push run of `main` is past the review line of ADR-0101 decision 7 because
  of this job (its seconds above 80% of its own `timeout-minutes`, or the run's wall clock past the
  line with this job the longest), the koine project session raises its `timeout-minutes` by the rule
  of decision 6 (its longer seconds on the last two complete push runs of `main`, times 1.5, rounded
  up to the minute, at most 20) in a maintenance pull request of its own, whose record names the run,
  with no new question to the owner (OD-D646); when the rule gives no more than the job has, nothing
  changes and the run is only noted in a finding (Unit test shards, below, says how); when 20 minutes
  would not do, it goes to the owner.
- `vitest 1/4` to `vitest 4/4` (one matrix job per shard, `fail-fast: false`; Unit test shards, below)
  and `deploy` (`atlas/deploy`'s tests), only when the scope is `full`: they have the PostgreSQL 17
  service container and the ledger's driver installed from its lock file (Local PostgreSQL), the
  shards also the native module. Shard 3 also installs `verifier/`'s own dependencies and runs its type
  check and its tests (The owner's commands), which nothing else needs; shard 4 does so for `launcher/`
  (The launcher), whose tests also need tmux.
- `vitest-checkout`, only when the scope is `records`: `npx vitest run` of the files listed in
  `ci/checkout-tests.tsv`, the tests that read the checkout's `progress/` or `plans/`; no Python,
  native module or PostgreSQL. The list has the header `file<TAB>reads`, then one row per test file
  (relative to `atlas/`, in code point order) and what it reads there, in summary; `ci/checkout-tests.ts`
  reads it and, run as a script, prints the files, or exits 1 on a list that does not read or a file
  that does not exist.
- `check`, the summary job and the one check the ruleset requires: it `needs` every other job, runs
  `if: always()` with `permissions: {}`, and its one bash step reads each job's result and the scope.
  It passes when `changes` and `extractor` succeeded and, for `full`, the four shards and `deploy`
  succeeded and `vitest-checkout` was skipped, for `records`, `vitest-checkout` succeeded and the
  shards and `deploy` were skipped; anything else fails.

`ci/workflow.ts` holds that structure as checks of the parsed workflow (`checkWorkflow`, read with
`parse/yaml.ts`): the jobs, their names, triggers, `needs` and `if`; the service only in the shards and
`deploy`; actions pinned to a full commit SHA; checkouts of the run's commit with `fetch-depth: 0` and
no persisted credentials; no `--maxWorkers`; timeouts whole minutes from 5 to 20; the summary step's
environment reading every job it needs. `tests/ci/workflow.test.ts` checks the real workflow and a
sample without one need (`tests/fixtures/ci/check-needs-missing.yml`), and runs the summary step
(`summaryStep`) with bash on each combination of results.

`ci/checkout-readers.ts` keeps the list whole (ADR-0101 decision 13, line of defence (1)): a reading of
the text (a small lexer, not a parser) of `tests/**/*.ts` and `deploy/tests/**/*.py` for paths
located at the checkout's top level (from `import.meta.url`, `__dirname`, `__file__` or the working
directory, child processes run there, `../` literals and imports that leave `atlas/`), and of the
modules of `atlas/` anchored there. A test file that reads `progress/` or `plans/`, or the top level
with a suffix it cannot resolve, must be in the list; the anchored modules must be the rows of `ci/checkout-anchors.tsv`
(the header `module<TAB>default_reads<TAB>rule`), and a module whose default reads the checkout
(`yes`) is called by a test outside the list only as its rule says (`cli --seed if --reconcile` for
the test service). A call asserted to end in the usage error (2) is not judged; that rests on the
convention that a `yes` module checks its usage and ends in the usage error before it reads a default
path, so a new `yes` module must report its usage errors first and only then read its default paths.
What it resolves, and what it does not see, is in the module's head comment. Tests:
`tests/ci/checkout-readers.test.ts` (this tree; the list or the module list without a row; the sample
`tests/fixtures/ci/reconcile-without-seed.txt`; invented trees) and `tests/ci/changes.test.ts` (an
invented repository with GitHub's merge commits, under `bash` and, when it is another binary,
`/bin/bash`).

## Unit test shards

The workflow `check` of `.github/workflows/check.yml` runs the unit tests in four shards, one job
each (`vitest <i>/4`, The workflow check, above),
`npx vitest run --reporter=verbose --reporter=./ci/test-times.ts --shard=<i>/4` for i = 1, 2, 3, 4,
with as many workers as vitest takes by default, one less than the cores: three on the runner's four.
Which files a shard runs is not vitest's own split (it sorts the paths' hashes and cuts them into
equal counts, so adding or removing a file moves others between shards, and the counts ignore the
files' times): the sequencer `ci/test-sequencer.ts` (`sequence.sequencer` in `vitest.config.ts`) keeps the files that
two fixed rules (`ci/test-shards.ts`) put in shard i, from the time table `ci/test-shards.tsv`:

- The time table: the header `file<TAB>span_ms`, then one row per test file, its path relative to
  `atlas/` (`/`-separated) and the milliseconds the file took, the median over the runs the table is
  taken from (below).
  A table that does not read (another header, a row without exactly two cells, a time that is not a
  non-negative integer, a path that is not relative, a file listed twice) fails every sharded run.
- The table rule, for the files in the table: every row, longest first and equal times by the
  path's code point order, goes into the shard whose total so far is the smallest (equal totals: the
  lowest shard number). The whole table is placed before the files that exist are taken, so a file
  of the table that is removed keeps its place in the computation and moves no other.
- The hash rule, for a file not in the table (a test file added since): the SHA-1 of its path
  (relative to `atlas/`, `/`-separated, UTF-8), the first 8 hexadecimal digits as an unsigned integer,
  modulo 4, plus 1. It depends on that path alone, so a new file runs in some shard without any change
  to the configuration and moves no other file.
- The shards depend on the table and the paths only: not on the order vitest gives the files, the
  clock, the file system or vitest's version (vitest only gives the files, the shard's number and the
  count). Each file is in exactly one shard, and the four together are every file. With another
  count n, the same rules apply with n for 4; CI runs 4. Without `--shard` (`npx vitest run`,
  `npm test`) every file runs. The order within a run is vitest's own. `npx vitest list --shard=…`
  lists every file: vitest 5.1 does not shard the list.
- Refreshing the table: take push runs of the workflow `check` on `main` (push runs are `full`)
  whose unit tests all passed and that ran the same files, no test file added, removed or changed
  between the first of them and the last (as for (a), below): the latest five when there are five
  such runs since the test files last changed, else the latest three. Here a run counts once, by its
  latest attempt whose four vitest jobs passed: unlike for (a), its rerun is not another run. While
  there are not three such runs, wait for further push runs of `main`. Replace the whole table with
  every test file of those runs, each at the median of its times (five or three, an odd count: the
  middle one, so one of the times measured); do not edit single rows
  (OD-D622, OD-D630; before them each table was taken from one run, the first table from a run of
  the pull request that brought in the four jobs, as `main` had none yet). A file's
  time in a run is the one vitest measured for it: when a test file ends, the reporter
  `ci/test-times.ts` prints a line `test-time<TAB><file><TAB><ms>`, all the file's phases together
  (preparing the worker, the environment, the setup file, loading, and the tests with their hooks;
  not the start of the worker's process), also for a file whose tests are all skipped. So it does not
  matter how many workers there are or which files run at once; the result lines of the verbose
  reporter do not give it, since those of files that run at once are mixed. The rows of a shard, from
  the log of its job:

  ```sh
  gh api --allow-escape-sequences repos/<owner>/<repo>/actions/jobs/<job>/logs | awk -F '\t' '$1 ~ /test-time$/ { print $2 "\t" $3 }'
  ```

  Check each run by itself (its four shards have one line for each test file of its head, and none
  for another; a shard's times add up to no more than the Duration vitest prints times the workers)
  and the runs together (they read the same files, and their heads have the same
  test files, paths and contents); and check that each row of the table is the median of its file's
  times, as a second reading of the same logs gives it. A new table moves files between shards:
  run the workflow twice and compare the shards' seconds (each vitest job's timings step) with those
  of the runs it is taken from.
- When to refresh, and who: the koine project session reads the push runs of `main`. It refreshes
  the table when (a) a shard's vitest seconds (the `vitest-<i>/4` line of its job's timings step)
  are above 540 on two complete runs of the same files (two push runs of `main` in a row with no
  test file changed between them, or a run and its rerun), or (b) on one such run the files not in
  the table add up to more than 50 s in one shard (their times, as above). It does so in a pull
  request of its own that names the runs it is taken from, as the next pull request it queues, under
  the owner's decision that set this rule (no new one), with a maintenance record that names those
  runs and the two runs after it. A table whose two runs after the refresh both had a shard above (a)
  is not refreshed again for (a) alone: a refresh cannot help there (below), and the timeout changes
  instead (the bullet after next). A table taken from three runs is not read so: when its two runs
  after the refresh both had a shard above (a), the table is refreshed once more, from five runs of
  the same files once there are five; only when the five-run table's two runs after it both have a
  shard above (a) too does the timeout change as above (OD-D632). The author of a pull request that
  adds test files names in its description each added file whose time (as above) exceeded 30 s on
  its last run before the queue, with the shard the hash rule puts it in and that shard's vitest
  seconds on that run.
- The thresholds' basis: the vitest job's `timeout-minutes` (12, so 720 s) less its preparation (the
  job's seconds less those of its vitest step, 30 to 55 s on the 80 push runs of `main` read when 12
  was set, the median 41 s; 45 s is taken) leaves about 675 s for vitest. (a) is four fifths of that,
  to the nearest 10 s (540): the fifth left is for the variation between runs (three runs of the same
  files on `main` took from 1191 to 1423 s in all) and for the tests added until the refresh merges.
  (b) is a tenth of (a), to the nearest 10 s (54, so 50): about the spread that variation alone gave
  a table taken from one run (on another run of the same files its shards came out up to 42 s above a
  quarter of the total), so that a shard at (a), plus that spread, plus (b) stays under 675 s (540 +
  42 + 50 = 632 s); a single new file of 30 s is three fifths of (b). With another timeout both are
  computed again in this way (9 minutes gave 400 and 40 s), in the pull request that sets it. All
  these readings are of the runner of two cores, with one worker a shard; on the present one of four a
  shard takes less time than its files' times add up to. The thresholds stand as they are: (a) is read of a
  shard's own seconds, and (b), a sum of files' times, is only reached the sooner. A
  refresh balances the shards but does not shorten them: once a quarter of the table's total, divided by the
  workers of a shard, exceeds (a), no table brings every shard under it, and the shard count or the timeout has
  to change instead.
- When the table cannot help: once a quarter of the table's total, divided by the workers of a shard,
  exceeds (a), or a refreshed table had a shard above (a) on both of its two runs after the refresh
  (a table taken from three runs is first refreshed once more from five, above), the koine project
  session raises the vitest jobs' `timeout-minutes` by the rule of ADR-0101 decision 6 (the longest vitest job's
  seconds on the last two complete push runs of `main`, times 1.5, rounded up to the minute, at most
  20) in a maintenance pull request of its own, under the owner's decision that set this rule (no
  new one); when 20 minutes would not do, the shard count goes to the owner.
- With ADR-0101 decision 7: a push run of `main` past its review line (the run's wall clock, from
  the first job's start to the end of `check`, above 80% of the largest job timeout, or a job's
  seconds above 80% of its own timeout) because of a vitest job (one past its own line, or the
  longest job when the wall clock is past) is handled by the three bullets above, under the owner's
  decision that set this rule, with no new question: the maintenance record of the refresh or of the
  new timeout names that run, and such a run that sets off none of them is only noted in a finding,
  which the koine project session opens: a new one, or, while one about this line is not yet disposed
  of, a note added to that one. A run past the line because of the job `extractor` is handled as its
  item under The workflow check, above, says (OD-D646); a run past it because of any other job, and
  the shard count past 20 minutes, go to the owner as decision 7 says.
- Tests: `tests/ci/shards.test.ts`, on a made-up table and its root `tests/fixtures/shards/`;
  `tests/ci/test-times.test.ts`, the reporter in a vitest run of its own.

## Sessions

`extractor/session.ts` (`Session`; koine/0.4/A00/T02) reads koine again and again in one process: `run` gives the bundle
`npm run sync` would give at that moment, through the same `buildBundle`, and reads again only what has changed since
the run before. `npm run sync` has no session, and nothing of this section applies to it.

- What is kept between two runs: the texts, trees and answers a full SHA determines, what is at a path of a commit, and
  the history read along each head, of which a newer head adds its own part (`extractor/lib/git.ts`, `keep`); the
  results of the disk cache (`extractor/lib/cache.ts`, `withHeld`); what the readers of single files gave
  (`extractor/lib/memory.ts`); where the replay of the history ended (`extractor/lib/replay-state.ts`), from which it
  goes on when the log begins with the same commits and the export still gives them the pages it gave; and the shards
  of the last bundle (`extractor/lib/bundle-files.ts`). What a run does not use is dropped at its end. The context, the
  join, the checks across pages and the document frequencies of the search are made anew every time.
- A reader is remembered (`readLeaf`, `remember`, `ofBlob`) only when all it reads is its key, the run's tables, or a
  question it asks through the facts it is given; each question is kept with its answer and asked again before the
  result is used, so a file is read again when what it names has come, gone or changed. A new input of such a reader
  goes into its key or its facts. A reader that is not remembered is run every time.
- What is at a path of an old commit (`GitRepo.typeAt`) is asked by the check of the records' artifacts, of some 5,100 paths
  in every run, and of git once. That a path is not there is kept only of a commit that is here, in the history of the head
  read: git says the same of a commit it does not have, which may be fetched later. At most 20,000 answers of a repository
  are kept (`MOST_PLACES`), of about 150 bytes each: 3 MB a repository at most, 0.8 MB for all of them now. Those past it are
  asked of git in every run, so the bundle is the same.
- What a head decides is looked up in the lists of that head, which a run reads anyway, and is kept for no other head:
  whether a path is there in its tree (`typeAtHead`), which commit a SHA or the beginning of one names among those it
  reaches (`commitNamed`), and which tags are merged (`extractor/sources/components.ts`; the tags are read in every
  run). What a list does not answer, as a commit the head does not reach, is asked of git in every run.
- Each run also reads again some of the results it uses, for at most 0.3 s, those compared the longest ago first, and
  compares; one that differs, or whose blob cannot be read any more, and the session starts over in the same call. These
  are some 1 to 20 of 31,500: over many runs it finds a value that went bad, but it is no guard against a reader that asks
  something past its facts.
- Not compared at all, only what `readLeaf`, `remember` and `ofBlob` give is: the replay that goes on, the texts,
  histories and answers kept of git, the results of the disk cache, and the digests of the shards. What watches over them,
  and over the inputs of the readers, is the comparison with new processes (below), the tests, whose sessions compare all
  they give again, and the pusher that stays: once a day, or within three days while memory is short, it starts a new
  process, which reads everything, and compares the two bundles ([deploy/README.md](deploy/README.md#pusher)).
- The terms a search text over its limit keeps depend on the document frequencies, which every document changes, so they
  are chosen again in every run (`PieceChoice`, `extractor/lib/search-terms.ts`); kept are the cost of each term and the
  order the terms had last, from which sorting them again is short. The order for given frequencies is one, so the text
  is that of a new choice.
- `Session.write` writes the bundle: a document or search shard that holds what it held in the bundle written last is a
  hard link to that one's file, and its digest is not taken again. The file of a bundle is therefore never changed in
  place, only removed or replaced; a shard whose last file is gone or not as it was written is written. The other files
  are written every time.
- The git commands of a session's readers are started by one small process of its own (`extractor/lib/git-child.ts`):
  starting one takes some 25 ms of a process of 3 GB, and a run needs some 35.
- The two `git cat-file` children of a repository are of one run, at most ten in all with five repositories. One that
  stayed would not see that its repository was removed and cloned again at the same path (every object is then missing to
  it), nor that a new object made a short SHA ambiguous.
- The sessions of one process run one after the other, a fork and its session too: the identifiers a run reads by are the
  process's.
- Memory: `Session.rest`, called when nobody waits, collects the garbage, gives the emptied pages back to the system
  (`extractor/lib/heap.ts`; V8 does not by itself while it has room to grow), and says what the session holds, by store
  with the number and the estimated bytes. The process of a session is started with `--max-old-space-size=2304`: a full
  run fills whatever heap it may, and uses about 0.7 GB of it at its end. The pusher that stays replaces a process that takes
  more than 3 GB, or that holds more than 950 MB of heap and buffers between two runs (deploy/README.md). A page several readers read is held as its
  text, headings and tables; its parsed tree goes when 32 others have been read after it, or with the end of the run.
- A run's report (`RunReport`) says whether it was `incremental` or `full`, and why it was full: `start` (the first run,
  or the first after one that failed), `spec` (a table every reader goes by has changed: the table spec, the metadata
  rules, the document rules or the effectivity table), `history` (a repository's head is not ahead of the last one read
  on its first-parent chain) or `cache` (a compared result was not what its file gives now, or an incremental run
  failed: the session starts over in the same call). It also counts what each reader read and gave again, the names and
  commands git was asked (`git`), and gives the time of each part and the memory of the process.
- `extractor/serve.ts` keeps a session for another process, the pusher that stays (`deploy/atlas_pusher/resident.py`,
  [deploy/README.md](deploy/README.md#pusher)): `tsx --max-old-space-size=2304 extractor/serve.ts` reads requests as JSON
  lines (`out`, the bundle's directory, named `data`; `review`, the file of `--ledger-review`; `last`, where the last bundle
  was moved to, for the links, `Session.moved`) and answers each with a JSON line: the report, the milliseconds of writing
  and the errors for which `npm run sync` exits 1, or `ok: false` with the error, and `refused` when the review's file does
  not read. It rests between two requests, logs to standard error, and ends when its input does, a run being made included.
- The ADR numbers of the ledger (`readLedgerAdrs`) are read through the session's own reader of koine and its memory, as
  the export is for the projects in 台账: the texts and the hashes of its events are read once for both.
- `npm run -s incremental -- --session --cases` (Use, above) compares a session with full extractions over main's last
  merges, the changes of one file and a repository cloned again; `ci/wake-cases.ts` makes the same changes one after
  another, for `deploy/measure_wake.py`, `ci/page-cases.ts` those of one page for `deploy/measure_page.py`, and
  `ci/watch-board.ts` holds the board open for `deploy/measure_site.py`.
  Tests: `tests/session/` (`resident.test.ts` through the pusher),
  `tests/timeline/resume.test.ts`, `tests/ledger/branch-read.test.ts`, `tests/ci/cases.test.ts`,
  `tests/records/artifacts.test.ts`, and in `tests/lib/`, `memory.test.ts`, `git-keep.test.ts`, `git-child.test.ts`,
  `bundle-files.test.ts` and `search-terms.test.ts`.

## Parse layer

`parse/` is the one place that imports the Markdown and YAML parse packages: unified, remark-parse,
remark-gfm, remark-math, `yaml` and github-slugger, and the parsers below them
(mdast-util-from-markdown, micromark, the GFM and math extensions of both); no other source file of
`atlas/` names them (`tests/parse/imports.test.ts`, which names them as data and is exempt). `md.ts`
parses Markdown with remark-parse and the extensions of `syntax.ts` (GFM tables, autolinks and
math), `text.ts` gives the plain text of nodes, `frontmatter.ts` reads front matter (the `yaml`
package, YAML 1.2 core schema), `yaml.ts` reads a whole YAML file such as a workflow (YAML 1.2 core,
a repeated key and an alias are errors with the file and line; The workflow check, above) and
`slug.ts` gives GitHub's anchors (github-slugger). The extractor,
the slice, replay and candidates commands and the scripts parse through them. The old reading
(`extractor/old-reading/`, above) matches lines of the text itself to read facts from the prose. The
candidates command reads lines as the repository's `scripts/check-docs.py`
and `scripts/check_metadata.py` did (until koine/0.3/A01/T03 batch 2 and A01/T00 batch 3), on purpose, since its
figures were compared with theirs: it
blanks the front matter and fenced code line by line, and finds the lead of a page and the rows of
code tables by their lines; its headings and their anchors are those of `parse/md.ts`, as the front
matter checks read them (0.3's DD-231). The site's renderer (`src/components/markdown/`)
renders with react-markdown and rehype-katex, with the syntax of `syntax.ts` and the anchors of
`text.ts` and `slug.ts`. Code imports `parse/` (the same test checks it); `extractor/lib/md.ts`,
`frontmatter.ts` and `slug.ts`, where these modules were, are gone: the records that name them are
judged at the commit that last changed their front matter (DD-194, `extractor/sources/front-matter.ts`). `parse/` also gives the syntax facts of every file of a koine working
tree, with the types in [shared/parse.ts](shared/parse.ts) (`ParsedWorkspace`, versioned by
`PARSE_VERSION`):

- every file: `path`, `blob` (git's blob id of the content read), `bytes`, `tracked` (in the index)
  and `kind`;
- a `.md` file (`markdown`): `frontMatter` (the mapping, or the error and its line, the YAML
  features the metadata rules forbid, and `dates`: the top-level keys whose value is a date written
  without quotes, a plain `YYYY-MM-DD` that is a calendar day, which YAML 1.1 reads as a date and
  1.2 as a string; a quoted one is a string under both, see koine's
  `docs/governance/metadata.md#块的写法`), `headings` (depth, plain text, raw text, lines, anchor,
  setext or not; headings in block quotes and list items included), `sections` (from the headings
  of the top level), `tables` (header and rows, each cell as written and as plain text, lines,
  enclosing section), `links` (inline, autolinks and resolved references: target, text, raw text,
  line) and `listItems` (items of top-level lists and their sub-items);
- a `.tsv` file at the top level or under `progress/data/` (`tsv`): `header` and `rows` (line and
  fields); blank lines are not rows;
- any other file (`other`), and every symbolic link (its content is its target): no more.

Line numbers are those of the file as written. Raw strings are sliced from the file; plain strings
are the rendered text (an escaped `\|` in a table cell is `|`, `<br>` a newline).

The working tree's files are those of its index (`git ls-files -s`: staged new files, and tracked
files that a `.gitignore` matches, included; untracked files not), the files a `--worktree` run of
the extractor reads, by the same function (`GitRepo.worktreePaths`), that are regular files or
symbolic links on disk. Deleted files are not listed. Content is read from the working tree. Git is
only read (`ls-files`, `rev-parse`, `diff`, with `GIT_OPTIONAL_LOCKS=0`): nothing is written to the
working tree, its index or the repository.

```sh
npm run -s parse -- [--worktree <dir>] [--out <file>] [<path>...]
npm run -s parse -- --changed <from> <to> [--worktree <dir>]
npm run -s parse -- --measure --cache <dir> [--edit <path>] [--add <path>] [--worktree <dir>]
```

- The working tree defaults to the one this `atlas/` is in. Paths select the files at or under
  them. The output is one JSON object on standard output, or in the file `--out` names (not inside
  the working tree).
- `--changed <from> <to>`: the files whose content differs between two commits (`ChangedFiles`:
  `added`, `modified`, `deleted`; a rename is a deletion and an addition).
- `--measure`: the time of a cold run (the whole working tree with the empty cache `--cache`) and
  of a warm run right after it, with a line appended to `--edit` and a new file at `--add` held in
  memory (nothing is written; at least one of the two, so each change can be timed alone):
  `{ files, markdown, tsv, cold: { ms, parsed }, warm: { ms, parsed, edited?, added? } }`, where
  `parsed` counts the files parsed rather than read from the cache.
- Exit status: 0 on success; 1 when `--worktree` is not the top of a git working tree or a commit
  does not resolve; 2 on a usage error (an unknown option, `--out` inside the working tree or at a
  path no file can be written at, with the reason: a component of the path that is a file, or
  symbolic links that lead round in a loop; a `--cache` that is not empty), before anything is read.

Code: `parse/file.ts` is the entry for one file, pure (`parseFile(path, content)`: no I/O), and the
same through the blob cache (`parseFileCached`: `extractor/lib/cache.ts`, namespace `parse`, keyed
by the blob, the version and the kind; `ATLAS_CACHE` moves or disables it); `parse/workspace.ts`
lists and parses a working tree (`parseWorkspace`, which also takes content held in memory instead
of the working tree's) and gives the changed files between two commits (`changedFiles`); the
command is `parse/main.ts`. The samples of the tests are in `tests/fixtures/parse/`.

## Ledger

The ledger holds the work-state facts as events (koine's docs/governance/metadata.md, `## 台账`;
ADR-0076, ADR-0080). This part of atlas is the server's side: the form of the events, their chain
and their projection.

- `shared/ledger/kinds.ts` is the one definition of the envelope, the event kinds and their
  payloads (form only: the guards of the state transitions are separate). `ledger/spec-json.ts`
  makes it one JSON value, the ledger spec, together with what the table spec of `metadata.md`
  gives: the project keys, the finding prefixes and decision letters (the lease prefixes), the main
  lines that make a task number, the work states and the verification result. atlas copies none of
  these. The agent, CI and the writing tool each make it from main's key table (`ledgerSpec`), so they
  know which projects, prefixes and decision letters there are.
  `npm run ledger:spec -- [--metadata <metadata.md>] --out <file>` writes the server's form of it
  (`serverSpec`; the default page is koine's `docs/governance/metadata.md` beside `atlas/`); the image
  workflow writes `deploy/atlas_server/ledger_spec.json` from the commit it builds, so the image carries
  its own. The shapes made from the key table (`project`, `task`, `criterionRef`, `progressKey`,
  `finding`, `decision`, `prefix`, `projectStage`, `basis`) ask there only for the right form, of any
  project key, prefix or letter; the kinds, the enumerations and the limits are the commit's. So a
  project founded after the image was built needs no new image: its names are checked by the agent
  against main before it signs, and by CI against the export (koine/0.4/A05/T02).
- `shared/ledger/validate.ts` and the server (`deploy/atlas_server/ledger.py`) read only the
  ledger spec (the server its image's form of it; the chain keys, the first `prev`, the finding kinds'
  pattern and the limits come from it too)
  and check an event in the same order: not an object, objects and lists nested deeper than 32 (the
  event itself is 1; checked without recursion, so nothing deeper is ever walked), outside JCS
  (400); larger than 16 KiB as JCS in UTF-8 bytes, or a note longer than 300 characters (code
  points) (413); an unknown key, a key the server fills (`seq`, `prev`, `hash`, except when
  rebuilding), the envelope, the kind (only the kinds the table names: the six finding kinds
  `finding.open`, `finding.grade`, `finding.assign`, `finding.transfer`, `finding.reopen` and
  `finding.note`, each with its own form, `severity` one of the spec's 严重度; no wildcard), the
  subject's shape and the payload (400). An event's `id` is 8 to 128 characters of `A–Z a–z 0–9 . _ : -`, the first
  alphanumeric. Signatures are checked for their form only (64 bytes in canonical base64); the server
  never verifies them.
- What the projection reads has a form: a genesis `id.floor` carries `{prefix, max}` (a lease prefix
  and an integer ≥ 0), other facts any object (the projection reads the facts named after a kind,
  `slots.set`, `wait.set`, `task.stop` and `task.pause`, as that kind, and `decision.row` as a
  decision asked or answered, `removed: true` undoing them; Import, below); every genesis names its source line
  (`<key>@<commit>:<path>:<line>`, lines also `<a>-<b>` or `<a>–<b>`, the path without `:`, controls
  or white space, written as explicit ranges both languages read alike); a claim's `values` may hold any of the record's keys, but
  `criteria_checked` is a list of criterion keys, `criteria_others` a list of criterion references
  (other tasks' criteria), `criteria_progress` maps criterion keys (or, for another task's count,
  criterion references; ADR-0081 decision 9) to text, and `result` (the verification result,
  decision 17) is one of the spec's results other than NOT RUN.
- `shared/ledger/jcs.ts`: RFC 8785 (JCS) with the exactly locked `canonicalize` package, refusing
  numbers that are not integers within ±2^53 and keys above U+FFFF (ADR-0078 decision 9); the server
  writes the same bytes with the Python standard library and refuses JSON numbers written with a
  fraction or an exponent.
- The chain (`ledger/hash.ts`, and the server): `hash` is the SHA-256 (lowercase hex) of the JCS
  text of the event without `hash`; the first event's `prev` is 64 zeros.
- `shared/ledger/projection.ts`: the projection of the events in seq order, in two groups (`shadow`
  for mode `shadow`, `main` for the rest; a cutover, a rollback and a genesis `id.floor` act on main
  whatever their mode, the spec's `mainEvents`): the last seq of each subject (what `expect` is
  checked against, within the event's group), tasks (start, batch, phase and round, wait, slot,
  stopped, paused, closed, result, criteria checked, pending and rejected, progress (a count keyed
  by a criterion reference is the named task's, as are `criteria_others`; criteria a plan change
  reopens go back to unchecked: a `claim.confirm` with `claim: merged` whose `values` hold
  `criteria_reopened` entries, read for the task the event is about), work state),
  decisions, leases per prefix (a floor and segments leased, returned or void), notices (one per
  seq) and their acknowledgements (recorded in the acknowledgement's own group: a shadow trial's
  acknowledgement of a notice in main goes to the shadow group's `acks`, which a cutover drops, so
  main's `acked` comes from main's acknowledgements only), slot counts and cutovers, and findings
  (T61's columns but `id`; koine/0.3/A03/T01 batch 3): the six finding kinds as the table of 发现
  says (a receipt, `finding.open` with `from`, records its number in the source's `to_id` and makes
  it TRANSFERRED once every project it went to received it; `finding.note` appends
  “；补记（<日期>，<依据>）：<文字>”, the day of `at` in America/Los_Angeles by the United States' rule
  since 2007, so the server needs no time zone database), a claim `finding` pending until confirmed
  (`resolves` from OPEN or DEFERRED, `absorbs` and `defers` from OPEN, `rejects` takes the record's
  task out of the assignees), the imported `finding.row` as the row reads, a correction of
  `finding.open` rewriting what the registration wrote and keeping the state, the assignees, the
  transfer, the pending dispositions and the notes (`notes`), and becoming the registration in force
  (`registered`), and a shadow trial on a finding only main holds, its correction too, acting on its
  own copy. A cutover drops what the shadow group holds of the
  project; a rollback raises each of its prefixes' floor to the largest number ever leased. The server
  keeps with each prefix its image's page does not have (a project founded later) the project of its
  first lease or floor (`learn_prefix`), in a replay as when the event came. Maps
  keyed by what events carry have no prototype and lists are sorted by code point, as in Python. The
  server keeps the same projection; replaying the events and applying them one by one give the same
  JCS text.
- Samples: `tests/fixtures/ledger/` holds the ledger spec of `tests/fixtures/lib/metadata.md`, the
  shapes of its form for the server's image (`server-shapes.json`), JCS
  cases, form cases with the status each was written for, a chain of stored events over every kind,
  a 400-event chain drawn by a fixed-seed generator (every kind, both groups, cutovers and rollbacks
  of every mode, returned and void numbers, findings received and disposed of, text above ASCII and
  the BMP), each with the JCS text of its projection (after each event and at the end), events the
  form check refuses replayed directly (`__proto__` keys, criteria above the BMP and in
  U+E000–U+FFFF, findings of odd shapes, `finding.note` on the edges of daylight time), and strings
  in code point order.
  `npm run ledger:fixtures` rewrites them from the code (`ledger/fixtures.ts`);
  `tests/ledger/ledger.test.ts` fails when they differ, and the server's tests
  (`deploy/tests/test_ledger.py`) read the same files, so the two languages agree byte for byte. The
  one ledger test that reads a page of the checkout builds the ledger spec from koine's own
  `docs/governance/metadata.md`, the page the image is built from. The answer file beside them,
  `owner-answers-owner-message.json`, is written by hand (Answer files, in The writing tool, below).

The server's storage, endpoints and tokens are in [deploy/README.md](deploy/README.md#ledger).

### Local PostgreSQL

The server keeps the ledger in PostgreSQL (ADR-0098), so the server tests and everything that starts
a local server (`ledger/local-server.ts`: the test service, the two benches, `tests/ledger/rebuild.test.ts`,
`tests/ledger/live.test.ts` and `tests/ledger/test-service.test.ts`) need a temporary PostgreSQL 17 and
the driver. The driver goes into the ignored `deploy/.pydeps/`, once per worktree, from the lockfile:
`cd deploy && python3 -m pip install --require-hashes --only-binary=:all: --no-deps --no-cache-dir --target .pydeps -r requirements.txt`;
`local-server.ts` puts it on the server's `PYTHONPATH`. `python3 deploy/pgtemp.py start --dir <new dir>`
makes the instance (Homebrew's `postgresql@17` by default, `--bin` for another; 127.0.0.1 at a free
port, no Unix socket, the test settings unless `--durable`) and prints two lines to export:
`ATLAS_LEDGER_TEST_PG` (the connection string's file) and `ATLAS_LEDGER_TEST_PG_PASSWORD` (the
password's file); `python3 deploy/pgtemp.py stop --dir <dir>` stops it, and the directory is thrown
away whole. Without them, or when the instance does not answer, is not PostgreSQL 17 or not in UTF8,
starting a local server is a usage error that says this, and the tests fail rather than skip; each
local server and each server test uses a schema of its own (`t_` and a random string). The details
are in [deploy/README.md](deploy/README.md#tests).

### Guards and the ledger agent

- `shared/ledger/guards.ts` holds the guards of the state transitions, the one copy the writing
  tool, the ledger agent and the review workflow call (ADR-0076 decision 4): `guard(ctx, event)`
  answers null or a refusal with a code and a reason. It reads the projection of the stored events
  with the queued ones applied after them, and, through injected functions, the plan view and the
  active slots (`PlanView`: in the agent the one of koine/0.3/A03/T01 on the projection it judges,
  below; a function that answers `undefined` refuses with `plan-unknown`, naming the stage when the
  view did not read the task's stage, `PlanView.stageRead`) and the effectivity table. It applies the 守卫的要点 column of the kinds table, the
  rules on who writes (the event and its subject are the writer's project; new numbers and every
  finding event only from the project session, task sessions and agents drafting them; a proof
  session's events through the project session), the acknowledgement's
  subject (the recipient's key; in 0.3 the sender may transcribe it) and the return of numbers (only
  the unused tail of a leased segment, nothing of the prefix waiting). A lease takes the numbers the
  size table of `编号与租约` gives (`LEASE_SIZES` in `kinds.ts`, checked against the page), fewer only
  where the free run ends. A founded project's prefix the table does not name takes the starting size
  (`LEASE_STARTS`: 5 for findings, 3 for decisions), so a project founded later leases with no change
  here; a frozen project's has none. The six finding kinds have the 守卫 column of the table of 发现
  (koine/0.3/A03/T01 batch 3): a registration's number in the project's lease and never 未分级, a
  correction's `corrects` the seq of the registration in force, the
  assignees tasks of the project the plan defines (`PlanView.taskDefined`), a receipt's `from` a
  finding transferred to the project and not yet received when its project is switched, else an
  OPEN one; a grade, an assignment and a transfer only of an OPEN finding (a transfer not to its own
  project, `to_id` one per project), a reopen only of a DEFERRED one with the decision answered, a
  note of an OPEN or DEFERRED one. A `decision.open` that carries `corrects` (to add `tasks` and
  `criteria` to a decision the import holds, say) takes no number and needs no lease either:
  `corrects` is the seq of the decision's registration in force (the question, its last correction
  or the imported row), the decision is still open, and only the project session writes it
  (koine/0.3/A05/T10 D3, DD-464). One without `corrects`, of a decision the event's group or main holds
  already, asked, answered or imported, is refused before its number is looked at (`decision-exists`, as
  a finding's `finding-exists`; the agent adds the seq it was registered at and whether the content is the
  same): stored, it would open an answered decision again, its answer gone from the projection
  (koine/0.4/A05/T01 D1, DD-476). Kinds the page gives no guard have none. `batch.open` of a task
  whose start is pending on a single record (`PlanView.singleStart`: a start claim pending on a path
  ending `-single.md`, from the facts index) opens its batch 1 without an effective start or a merged
  last record (ADR-0083 decision 4; koine/0.3/A03/T00 inventory no 31), only while no batch was
  opened; a view without the reading gives no exemption, one that cannot tell refuses with
  `plan-unknown`. `startGuard(plan, task, { dependenciesOnly })` judges the acceptance dependencies
  only, for the reconciler's single records (Reconciler, below). Two guards read what the
  import wrote (Import, below; koine/0.3/A05/T02): the importer's `close` (`source: importer`) only on
  an imported status row of the task (a genesis `task.row`, through the injected `genesis` lookup)
  that reads COMPLETE with the same result (OD-D285 question 4), else `no-genesis`,
  `genesis-not-complete` or `genesis-result`; and a `cutover` only once the mirror imported the
  project again at the cutover's commit (the injected `mirrored`; `not-mirrored`, or
  `mirror-unknown` when no mirror runs), or, for a project founded on the ledger, once the mirror went
  past that commit, on which its row first appears and reads 台账 (`mirror.ts`, below: it writes nothing
  there, no floor either); at any other commit `not-mirrored`.
- **The session of a task may take decision numbers and register its own questions** (koine/0.4/A02/T03, design rows 11 to 15), and no other new number: a `decision.open` without
  `corrects`, in a project that is switched, with that task alone in `tasks`, no criteria but that task's, the session's own name in `asked_by`, and no `note`, for nothing looks at what stands in one. What the text may be (`shared/ask.ts`) and how many there may be, 12 in 24 hours and 8 without an answer, those
  that wait in the queue too, is judged here as well, so the writing tool is no way around it. Who has registered a decision first, and when, is in the facts index (`registrations` in `facts.ts`), not in the projection; a
  correction changes neither. To such a question only an answer that the owner has signed is taken, or one that the project's session has written down: the one who asks does not answer himself
  (`ask-answer`). `take` with `events` judges them all together first, and gives a number for each or none, and without them it gives the session of a task none (`ask-without-questions`); where the lease ends before that, the agent has another one in its own name
  (`ledger-agent`), and a task's session still writes no `id.lease`. What it cannot tell: **the task and the kind of a session are what the writer says they are.** Only the project is known for sure. One that says it is a task's session is
  held to all this whichever way it comes; a program of the same user that says it is the project's is not, as before.
- `ledger/agent/` is the ledger agent, the only writer: `worktree.ts` recognises the project from the
  working directory of the process on the socket, which `socket.ts` reads (below; never from the
  request; koine/0.3/A05/T03 D3, DD-278) (absolute and normalised; `worktrees/<repository>/<topic>`;
  a koine worktree by its name's project prefix, else koine; main checkouts and `Calculator/` are
  outside; `tools/skills/` and `skills-live` are refused); `agent.ts` fills in `project`, `mode` (from
  the effectivity table, `effectivity.ts`), `source` (by channel: a session gets `session`, or
  `transcribed` for an answer and for an acknowledgement the sender transcribes), `actor`, `at`, `id`
  and `expect`, judges the event with the guards and, a session's, by its cell texts (The writing tool,
  below), signs it (`sign.ts`: Ed25519 over the JCS text
  without `seq`, `prev`, `hash` and `sig`) and posts it, or queues it while homelab is unreachable.
  It signs only with the key that the key directory of its koine clone's main names for the next seq
  (the one after its mirror's head; with no key in the directory yet, or one that does not load, it
  signs, and the export holds): otherwise the write is refused with `key-not-in-use`, and drafts
  queued outside a worktree wait unsigned (a change of key, deploy/README.md, Ledger agent);
  queued events are judged again on the server's state before they are posted, and a refused one is
  dropped and its session told (`rejected` in the next answer). Homelab is unreachable when it gives
  no answer, or not the whole of one: no connection, the 5 s limit reached (it covers the body too),
  the connection lost in the middle of the body, or a 5xx (`server.ts`; koine/0.3/A05/T10 D2,
  DD-460). An event that was posted then may be stored: it waits as the others do, its outcome says so
  (`queued` with the code `may-be-stored` and why), and it leaves the queue when it is read back, or
  is posted. A body that came whole and is not JSON (a gateway's page) is an error, which the socket
  answers with `internal`, and nothing is queued; when it answers the reading back of an event that homelab has
  just stored, that event waits in the queue and is answered as `stored`. An event is in the mirror only once it was read from
  the ledger, and until then it stays in the queue, whatever homelab says of it (koine/0.4/A02/T00). A
  queued event the mirror holds leaves the queue as
  soon as the mirror has it, also when the reading stops at a later page, so it is not counted a
  second time in the `expect` of the drafts after it; another event under its id waits on, for the
  server's 409 (DD-462). In a session's `submit`, a draft stored
  whose reading back fails (homelab not answering after the store) waits in the queue with the seq
  homelab gave it, and `waiting` does not count it: when that is the seq after the mirror's head and the events that wait
  before it, the drafts after it are prepared on it, and posted or queued
  as ever (DD-413). When it is another, the mirror lacks an event before it, and the drafts after it
  are not prepared: they are answered `skipped` with `not-read-back`, for the session to send again.
  So no draft is prepared on a mirror that lacks one stored before it in the same submit, to be
  queued with a stale `expect` and refused and dropped when posted. The other ways a session's events
  are written do the same (DD-431): the queue posted later (an internal writer's queued event
  too), the drafts declared outside a worktree, signed in turn, and the lease `take` needs, whose
  numbers are then handed out at once. The posting stops at the first event that is not read back, the
  rest waiting in the queue as they are; and while the mirror is known to lack an event, `take` answers
  `not-read-back`, not `lease-exhausted`: the number is taken again when homelab answers. A mirror is known to lack
  one while the queue has an event that homelab stored further on: a request then reads the ledger
  first, and while homelab does not answer nothing is
  prepared on it, neither a session's drafts (each answered `skipped` with `not-read-back`), nor a
  declared draft, nor a lease; numbers already leased are still handed out, and a preview is judged on
  the mirror as it is. The queue is on the disk, so an agent restarted meanwhile knows it too.
  When homelab says that it stored an event and, read at once, does not give it, or answers with a hash that
  is not the event's, that is no answer: the event waits, is posted again, and an `ALARM` is written to
  the agent's log, once, and is in every `status` (`altered`).
  What is read back has to be where it was signed for: `expect` is the last seq of the event's subject in its
  group as the agent knew it (`groupOfEvent`, so a trial's events are counted apart), and homelab is to take no other. One
  that stands elsewhere was put there out of its order, or behind an event that was kept back, such as a question's correction
  before the answer to its first form. The agent's mirror ends before it, as it does where `seq`, `prev` or `hash` do not go on, and
  the export (`verifyRun`) and the periodic review check the same. That is an `ALARM` too, and until the agent is started again
  on a ledger that is right it writes nothing: a session's drafts are `skipped` with `not-read-back` and the
  name of that event, a lease is refused with the same, and the writers below and the verifier are answered `busy`
  ([what to do then](deploy/README.md#an-event-that-is-not-where-it-was-signed-for)).
  So the spec's `mainEvents`, which has some events act on main whatever their mode, is changed only after all stored
  events were read with the new one: an event that is then counted in another group reads as one out of its place.
  Outside a worktree, events of no
  task wait unsigned under the project they declare, until a request from that project's worktree.
  Such a draft whose id the ledger holds with the same type, subject and payload was sent before and
  leaves the queue; when its `note`, `corrects`, project or mode (the one it would be signed in now)
  is another's, it was not stored, and its session is told so, with `id-conflict` and which of them
  differ (koine/0.3/A05/T10 D2, DD-468). The
  writers in the agent's own process (the import and the mirror, the reconciler) write through
  `runInternal`, which hands them their outcomes only when every draft is stored and read back, or
  skipped, or one is refused (DD-404): a draft stored whose reading back fails (the mirror would lack
  it, and the next draft of the same subject would take a stale `expect`), or one that waits in the
  queue (homelab unreachable), ends the write with `busy`, nothing after it prepared, and the writer
  stays at its commit and computes it again at a later round, skipping what is stored by then. Such a
  queued event (the queue entry names its writer) that the guards or the server refuse when it is
  posted later is logged, told to its project's session as before, and told to its writer as a
  `refused` outcome at the writer's next write that has drafts, in place of writing them (a call that
  only reads the events, with no drafts, gets them and is not told): the writer's alarm (Import,
  Reconciler), then the same commit computed again at its next round. The sessions' queue and its
  posting are as before. Requests and these writers take turns, in the order they came. Only a `status` does not wait for a
  turn that is taken: it is answered from memory, posts nothing, says how much waits in the queue, and leaves a
  refusal to be told to the request whose turn it is (koine/0.4/A00/T00 D6). `store.ts` keeps the local mirror (the stored events and the head) and, per
  project, the queue, the numbers taken from the leases and the refusals not yet told (a session's, and
  an internal writer's until that writer is told); `take` hands out the next number of
  the project's lease, leases the next segment when one number is left and homelab answers, and
  refuses with `lease-exhausted` when none is left and homelab does not. A finding's or a decision's
  number is written with at least two digits (`FD-06`), and the guard refuses a new one written
  otherwise with `number-form` (DD-494). `socket.ts` serves the local
  socket: it reads the peer's uid and pid in the `connection` callback, before any await, with the
  native module below, and serves only the owner's uid; in the same callback it reads the peer
  process's start time (`proc.ts`: sysctl `KERN_PROC_PID` on macOS, field 22 of `/proc/<pid>/stat` on
  Linux; neither needs a right over the process). Then, before a byte of the request is read (the
  connection is accepted paused, `pauseOnConnect`, and nothing is read off it until the directory is
  known or the peer refused), it asks for that process's working directory (`cwd.ts`, through the
  working-directory helper below) and reads the start time again: only the same start counts. A process
  that is gone or that another process replaced under the pid is refused with `peer-gone`, also when its
  directory could not be read because it had left (the helper's `no-process`: the start is read again
  then too); a directory that cannot be read otherwise with the reason, in the answer and the log, and one
  of two codes (DD-528): `peer-cwd` when asking again would give the same (the helper stopped or its
  socket gone, another user's process on it, an answer over 4 KiB or not JSON, its refusal), and
  `peer-cwd-timeout` when the helper is there and gave no word, within 5 seconds or before it closed the
  connection, as on a machine under load. The writing tool sends a request refused with the second again
  (below). The agent holds one thread for all it does, so at the 5 seconds it looks once more: an answer
  that had come by then is read, and a connection made by then gets its time. Nothing tells the agent
  from the stream that the connection ended, and nothing is read off it for this. Only then is the
  request read, and the agent handles it with that directory; a `cwd` in the request is not read. A
  request over 4 MiB is answered `too-large`, and then nothing more is handed to the agent's reading or
  kept (DD-334; the stream is paused, and what Node still buffers, a chunk or so, goes with the
  connection). Once a request's line is read, nothing more is handed to the agent's reading, and what
  it read is dropped before the request is handled (DD-336). After every answer (`too-large` and
  `bad-request` too) and every refusal the connection is closed a second after it is flushed
  (`ANSWER_CLOSE_MS`), not at once, so that a peer still writing its request, as the writing tool does
  in one write, reads the answer first; a peer that writes on, or reads its answer and goes quiet
  without ending (half-open), is closed all the same (DD-334, DD-336, DD-341); an answer or a refusal
  not flushed within 30 seconds of being handed over (`ANSWER_FLUSH_MS`), as when the peer never reads
  an answer larger than the socket's buffers, has its connection closed then, the unwritten rest with it
  (DD-341). The
  window is the time between the connection and the second reading (a few milliseconds; tens when the
  machine is loaded): a peer that changes its directory in it is recognised by the directory read, as if
  it had changed before it ran. Not held against: a peer that shares its socket with another process (it
  forks, or passes the socket on; only done on purpose): the pid read is, on macOS, that of the last
  process that used the socket before the reading (`LOCAL_PEERPID`), on Linux that of the one that
  connected (`SO_PEERCRED`), and that process's directory is the one read; a peer that exits between
  connecting and the first reading of its start while the pid is reused by then (the new process's
  directory would be read; the pid space has to wrap round in milliseconds); and the owner's own
  processes may stop the helper or put another in its place, as they may `cd` (OD-D388):
  stopped, the agent refuses every write with the reason. `secrets.ts` refuses a secret that is not a regular
  file of the agent's user with mode 0600 or narrower, and a socket directory group or others may
  write, a TMPDIR that is not its own 0700 directory, and a config or `peercred.node` that is not a
  regular file of root or the agent, or that others may write. `koine-main.ts` reads the ledger spec
  and the effectivity table, the plan and the records' heads from `origin/main` of the agent's own koine
  clone; it fetches on a timer (`fetchMinutes`, 5), as soon as GitHub's events say that main moved
  ([below](#githubs-events-in-the-agent); DD-546) and before a cell text is refused for what main holds,
  asynchronously and with a time limit (`ledger/exec.ts`, [Reconciler](#reconciler)), and reads again
  only when `origin/main` moved. The reconciler fetches the same clone, so the fetches of the process take
  turns (`ledger/fetch.ts`). A refusal of a session's event that rests on that plan or those records
  (`plan-unknown`, `record-unmerged`, `batch-not-next`, `not-in-slot`, `dependencies-incomplete`,
  `task-undefined`, `void-too-early`) ends with the commit it was judged on, `(judged on koine main
  <8 hex digits>)`, in the local preview too: when what it misses was merged after that commit, the agent
  has not read it yet. Each text of `metadata.md` is parsed once (`ledger/table-spec.ts`): a parse holds the
  agent's only thread for a good part of a second, and the self-check reads the page at every commit since the import.
  The agent keeps one projection of the stored events and the facts index beside it
  (`shared/ledger/facts.ts` `FactsIndexer`; DD-217), brought up event by event as the mirror grows:
  the guards, `take`, the `preview` operation (the drafts completed and judged, each after the ones
  before it, neither signed nor sent) and the export read it, the reconciler is handed it with the
  events it computes a merge on (`Kept`), and a request while events wait in the queue judges on a
  copy with them applied (`cloneProjection`); nothing replays the mirror per request. A write refused for a stale `expect` (the server's 409) makes the agent read what the
  server holds, so the writer's next preview is judged on it.
  `main.ts` is the process; `npm run -s ledger:agent -- <out.mjs>` bundles it into one file with the
  locked esbuild (`ledger/agent/bundle.mjs`), which runs with only Node and the native module
  (`node <out.mjs> --config <file>`; the installation is in
  [deploy/README.md](deploy/README.md#ledger-agent)). The server's URL must be https, or http on the
  loopback; after homelab does not answer, the client backs off for 30 seconds.
- `ledger/cwd-helper/` is the working-directory helper (koine/0.3/A05/T03 D3, OD-D388): the agent runs as
  its own system user, and macOS lets only a process's own user or root read its working directory
  (`proc_pidinfo` answers EPERM), so a small process that runs as the owner's user reads it for the
  agent and does nothing else. On its socket (`--socket`; its directory the owner's, its group the
  agent's primary group, written by no one else and with no right for others, so mode 0750, else it
  does not start: `checkHelperSocketDir`, the group read with `/usr/bin/id -g <agent's uid>`; the
  socket 0660) it reads the peer's uid in the `connection` callback and serves only the agent's
  (`--agent-uid`; `peer-uid` otherwise, nothing read); one request `{ "pid": n }` of at most 256 bytes,
  one answer `{ "ok": true, "cwd": … }`, only for a process whose real and effective uid are its own
  (`not-owner`), else `no-process`, `cwd-unreadable` or `bad-request`; each connection is closed 5
  seconds after it was accepted, answered or not. It does not start as root. The agent (`cwd.ts`) reads
  the helper's uid right after connecting and takes an answer only from the owner's, of at most 4 KiB
  (more is `cwd-helper-answer`; `cwdHelper` in its config, the helper's socket). `npm run -s
  ledger:cwd-helper:bundle -- <out.mjs>` bundles it as `ledger:agent` does the agent
  (`ledger/agent/bundle.mjs --cwd-helper`); it runs with the agent's Node and `peercred.node`
  (`node <out.mjs> --socket <path> --agent-uid <uid> --peercred <file>`; the installation is in
  [deploy/README.md](deploy/README.md#ledger-agent), step 10). On Linux (CI) it reads
  `/proc/<pid>/cwd` as the same user.
- `native/peercred/` is the in-repo N-API module that reads the peer's credentials of a Unix socket
  (`LOCAL_PEERCRED` and `LOCAL_PEERPID` on macOS; `SO_PEERCRED` on Linux, for CI), and on macOS a
  process's uids, start time and whether it has exited (`procinfo`, sysctl `KERN_PROC_PID`) and its
  working directory (`pidcwd`, `proc_pidinfo` `PROC_PIDVNODEPATHINFO`); Linux reads these from `/proc`
  in `ledger/agent/proc.ts`. For the launcher it also reads, on macOS alone, the memory that counts against a
  process (`footprint`, `proc_pid_rusage`).
  `npm run -s native:build` builds it with the node-gyp npm carries against the running Node's own
  headers (`--nodedir`, nothing downloaded); it needs a C compiler (on macOS the Xcode command line
  tools) and Python 3. Install scripts stay off (`npm ci --ignore-scripts`); the module is not in
  `package-lock.json`, and only this explicit step builds it.
- Tests: `tests/ledger/guards.test.ts`, `agent.test.ts` (with an in-memory stand-in for the server's
  ledger paths, `agent-fixture.ts`), `agent-socket.test.ts` (the native module and the socket, a
  request over the limit, written on after the answer, left half-open or written at once, a peer that
  reads its answer and does not end, a refused peer that does not end or writes on, and a peer that never
  reads an answer larger than the socket's buffers), `founded-project.test.ts` (a project founded on the
  ledger, by its rows alone: its leases, its answer numbers, where its founding's decisions are recorded,
  the server's form) and `founded-service.test.ts` (the whole way of such a project on the test
  service, from its founding commit to its second stage),
  `cwd-helper.test.ts` (the reading of processes, the helper and the agent's socket asking it: a peer in
  a `kalyx-` koine worktree is kalyx's, DD-278's request naming another worktree is not read, a peer gone
  or replaced and a helper stopped are refused, a helper that gives no word with a code of its own; real on this platform with one user standing for the
  owner and the agent's user, Linux's refusals of `/proc` injected) and
  `agent-process.test.ts` (the bundle started as installed, the koine clone followed on a timer and when
  woken, one fetch at a time in it, the server client). The
  native cases skip when the module is not built, except where `LEDGER_NATIVE_REQUIRED=1`, as in CI,
  which also runs a client as `nobody` through `sudo -n` (`LEDGER_PEER_SUDO=1`). On macOS the
  socket path must stay under 104 bytes, so run these tests with a short `TMPDIR`. A test whose
  server answers in the test's own process never waits for a client with `spawnSync` (the event loop
  would stop and neither side would answer); these cases start processes asynchronously, kill them
  at a time limit, and each has its own timeout.

### The writing tool

`npm run -s ledger:write -- <command> [<subject>] [flags] [--write] [--json]` (`ledger/write/`;
koine/0.3/A03/T01 D1 and D3) is how a session writes the ledger, from the task's worktree: the ledger
agent recognises the project from the working directory of the tool's process, which it reads itself
(Guards and the ledger agent, above; koine/0.3/A05/T03 D3), and under `npm run` that is the `atlas/` of
the checkout it runs in. There is no `--cwd` (a usage error, exit 2): run the tool in the project's
worktree (for a project other than koine, a koine worktree whose name starts with the project's key and
`-`, or its own repository's). npm's `INIT_CWD` (else the working directory) is only where
the relative paths of `--draft`, `--file` (after the artifacts directory) and `fill` are read from. A command
per kind a session writes, named after the kind (`batch.open`, `batch.phase`, `task.stop`,
`task.resume`, `task.pause`, `task.unpause`, `wait.set`, `wait.clear`, `slots.set`, `slot.assign`,
`slot.release`, `decision.open`, `decision.answer`, `id.lease`, `id.return`, `id.void`,
`finding.open`, `finding.grade`, `finding.assign`, `finding.transfer`, `finding.reopen`,
`finding.note`, `notice.send`, `notice.ack`, `cutover`, `rollback`; `forms.ts`): the subject is the positional
argument (a project's own key by default where the subject may be a project), the payload's fields
are flags named after them (`--asked-by`), as main's ledger spec gives the form: a list of shapes
takes commas or the flag again, a list of text the flag once per item, `--agents` is
`<writers>+<reviewers>+<verifiers>` or a total, `--tiers` the same with 轻, 中 or 强 and `-` for a role without an
agent, or whose tier is not known, a field that is one value or a list (`finding.transfer`'s
`to` and `to_id`) is given as a list (`--to krepi,kalyx --to-id -,CD-40`), an answer file's SHA-256 is computed from its bytes,
and `slots.set`'s `stage` defaults to the project's row (DD-233), which the output then says: to keep N for
another stage, one the table does not name yet, give `--stage`. The preview's line of an event whose payload
has a `stage` writes it. An answer file (`--file` of
`decision.answer`, `task.pause` and `task.unpause`) is written as its path in the project group's artifacts
directory (`artifacts/` beside the worktrees' root), as koine's `metadata.md` (事件) asks: a relative
path is looked up there first, then from where npm was run (`INIT_CWD`), and a file that lies in that
directory is written relative to it (`answerFile` in `forms.ts`; found in the D5 trial, below). One that
cannot be read is refused (exit 1). A `decision.answer`'s is judged as well (Answer files, below).
Beside them: `start <task> --record <path>` (the start's `claim.propose`, made when the start
record's pull request opens; on a path ending `-single.md`, there and in `submit`, refused as
`record new single` refuses the record: Records, below), `submit --draft <file>`, `take <prefix>`,
`fill <file> …`, `flush`, `id verify`, `pending` and `record new` (Records, below). There is no `replay` and no `status`: the agent posts what waits itself,
and every answer says what waits and what was refused when posted later. Each such refusal is told once,
with the time the agent refused it and whose event it was (DD-435): a session's, the import's or the
mirror's, the reconciler's, or not recorded (refused by an agent that did not record it yet); with
`--json` each of `rejected` carries `at` and `source` (`session`, `importer`, `reconciler`,
`not-recorded`). It is told with the project's next answer, which may come days after and in another
session, and says nothing of the write that answer is about.

- Preview and write. Without `--write` a command previews: the ledger agent's `preview` operation
  completes the drafts as a write would (`project`, `mode`, `source`, `actor`, `expect`, `id`; `at`
  by the agent's clock) and judges them with the guards, nothing signed or sent. With `--json` the
  standard output is the draft alone (the mode line and what waits go to the standard error; found
  in the D5 trial), which an agent or a workflow hands back; the session checks it and writes it as
  it is with `submit --draft <file> --write` (the ids kept, so what is stored is what was
  previewed). With `--write` the previewed drafts go to the agent (with `--json` too, the write's
  answer follows the draft on the standard output as a second JSON document); one refused for a stale
  `expect` is previewed again on what the ledger now holds and sent once more (an id the session gave,
  `--id` or a draft file's, is kept; DD-427), or the guard's reason is reported. The actor is
  `--session` (`project` by default), `--label` (or `ATLAS_SESSION_LABEL`) and `--role proof`.
- Answer files (`answerRefusal` in `forms.ts`; koine/0.4/A05/T03 D4). The file of a `decision.answer`, a
  correction (`--corrects`) too, given on the command line or in a draft file (`submit --draft`), keeps
  the key table of koine's `metadata.md`, 负责人的回答文件, by the importer's own reading
  (`nonconformance` in `ledger/import/answers.ts`; Import, below), or it is refused, by the preview as by
  `--write`: exit 1, naming the file, each key that does not keep it, with the question and the option it
  is of (`task missing or not text`, `answers item 2 lacks question, options`; one to a line), and what
  to write for each. A file whose `source` lacks one of its three keys, or has one empty, is not a converted
  one: it may write no `原文无`, and is refused for the keys lacking too (`source lacks locator`;
  koine/0.4/A05/T01 D1, DD-541). So is a file that is not JSON, and one whose SHA-256 is no longer the draft's. The
  tool judges it before it asks the agent, so while the agent does not answer too. Only the file of a
  draft given now is read: those the ledger already names are not judged again, nor is the file of
  `task.pause` or `task.unpause`. What the owner said unasked is written with the same keys (`tool`
  `对话`, `options` `[]`):
  `tests/fixtures/ledger/owner-answers-owner-message.json` is a sample, its content invented.
- The cell texts (`ledger/cells.ts`; koine/0.3/A05/T06 D4, DD-407; koine/0.4/A05/T01 D1; koine's
  `metadata.md`, 发现, 格中文字). A draft the guards pass has the texts it puts into a status page's table
  cells checked too: a finding's `origin`, `text` and `suggestion` (`finding.open` and its corrections), a
  `finding.note`'s `text`, a decision's question, options and answer, each read as the extractor reads a
  page. Refused, naming the field, its table and column (T12–T14) and the citation or the path:
  - `cell-newline`: a line break (`\n`, `\r`), at which the table's row would end (DD-416);
  - `cell-citation`: a line citation of a koine file without a commit (the extractor's `citationsOf`,
    against the files of the koine main the agent read, `koine-main.ts`);
  - `cell-origin` in `origin`, `cell-link` in any other cell (DD-415): a link that the export's rendered page
    resolves to no file of that main (the extractor's reading of the page, `pageForm` and `resolveLink`; a
    record not merged yet is cited by its pull request, not linked). An external link, one of an anchor alone
    (`#…`) and what stands in code are not checked. The reason names the main commit whose files were read.
    Before the agent refuses a link or a citation it fetches main and reads it again, once for the request and
    without holding the others (DD-546), so a record merged a moment ago may be linked; when that fails or takes
    more than 20 seconds, the text is judged on the main read before, and the reason says so. The local preview
    judges on the checkout as fetched.

  A pipe GFM reads as a column break is not refused: the table escapes it (Export and the key directory,
  below), and the preview shows the cell so written, under the draft's line (`rewrites` with `--json`); the
  ledger keeps the text as written. The agent checks a session's draft on each way it takes (DD-414):
  - `preview`, and the preview outside a worktree (the guards judge nothing there), so what a project session
    writes between two batches (koine's `metadata.md`, 写入者) is checked before it waits; the local preview
    checks the same against its checkout's `origin/main`;
  - `submit`, before anything is signed: the draft is refused and those after it are skipped, as after a guard's
    refusal, so one sent to the socket without the writing tool's preview is checked all the same;
  - `submit` from outside a worktree: one that does not pass, and none is queued; the reason says which
    (`draft 1: …`, from 0);
  - a draft that waited there unsigned, before it is signed: it leaves the queue and is told in `rejected`.

  What the agent writes itself (the import, the reconciler, the export) is not checked. An event is checked
  once, when it is written: not again when one that waited signed is posted, nor when the ledger is exported,
  rebuilt or replayed.
- The socket. `--socket` (`ATLAS_LEDGER_SOCKET`) and `--agent-user` (`ATLAS_LEDGER_AGENT_USER`, a user
  name or uid; a name is looked up with `id -u -- <user>`, so one that starts with `-` is a name, and
  a name of no user, or one id gives no whole number for, is a usage error, without what id writes on
  its standard error; DD-337). Right after connecting, before a byte is sent, the tool reads the peer's
  credentials with the native module and disconnects unless the peer runs as the agent's user (DD-203;
  exit 4); the rollback's second step asks through the same client, `client.ts` (Rollback, below;
  DD-335). The native module is loaded before anything is sent: one that cannot be loaded (not built
  in the checkout, or built for another Node) is a usage error (exit 2) that says to run
  `npm run -s native:build` (DD-337).
  An agent that cannot be reached (nothing was sent), or does not answer the preview within 60 s, is
  reported with the reason; nothing is written (exit 3) and the preview is judged locally
  (`local.ts`): the agent's own code, in memory, on the events of `origin/ledger` in the checkout and
  the pages of its `origin/main`, against a server never reached; nothing is kept. The project of the
  mode line and of the local preview is recognised from the tool's own working directory, the one the
  agent reads. An agent whose helper is not there refuses with `peer-cwd` and the reason (exit 1).
- Refused unread (`peer-cwd-timeout`, `askAgain` in `client.ts`; DD-528). The helper did not answer the
  agent in time, so the agent refused the request before it read a byte of it. The tool sends it again
  after 2, 4, 6, 8 and 10 seconds, whatever the command (a `submit` or `take` is not done twice so: the
  agent had read nothing), but not when the answer would come more than a minute after the first refusal,
  the 5 seconds each takes the agent counted. It prints nothing of this, so a request that got through at
  last prints what one that got through at once prints: sessions' scripts take the refusal's words in the
  output for "nothing was written", and would write again what was written. Refused the last time, it is
  said with the code, the reason and that nothing was written (exit 1). `peer-cwd` is not tried again: it is
  for the owner to start the helper. A script that waits for the helper itself matches both codes by
  their beginning, `peer-cwd`. The preview and the write are two requests, each with its minute, and the
  reading of the checkout comes before them: with `--write` a command may say nothing for over two
  minutes, longer with several events or a stale `expect`. A script that ends it at a time limit gives it
  five, and takes one ended so as sent and not answered (below), not as not written.
- Of several drafts (`submit --draft`), those written before the agent is lost (the write after a
  stale `expect`) are named, and those not written: exit 1, not 3; send the latter alone. `record new`
  exits 1 too when the agent is lost once the record is written (Records, below).
- Sent and not answered (`NoAnswer`, `client.ts`; DD-427; koine/0.3/A05/T08 D3). When a write
  (`submit`, `take`, `flush`) was sent and no answer comes, within 60 s or before the connection
  closes, the agent may have taken it and store it all the same, or may never read it: both have
  happened (seq 7324 and 7325 are one fact, written twice after the first was reported as not
  written; seq 7993 had not been taken). The tool exits 5 and names each event sent with its id. Do
  not preview and write the fact anew: that gives a new id, and the ledger would hold it twice.
  Instead, in this order:
  1. `flush`, until the agent answers: it says what waits, and what was refused, by id. What was sent
     from outside a worktree waits unsigned: run `flush` in a worktree of the draft's project, which
     signs and sends it (outside one, `flush` is refused).
  2. Look for the id in the export, which holds a stored event within half a minute:
     `git fetch origin ledger && git grep -F <id> origin/ledger -- :/events`. Found, it is written.
  3. Not found, and nothing waiting: send it again under the same id, with the same command and
     `--id <id>`, or the same `submit --draft <file> --write`, whose file keeps its ids. (The tool
     gives the ids outside a worktree, the preview there giving none.) It is stored once at most: one the
     ledger holds by now is refused, by a guard's reading as `id-stored`, which says that it is written and
     at which seq (koine/0.4/A05/T01 D1), else by the server. Of a file with several drafts, take those
     found out of the file first: at one the ledger holds, the drafts after it are not sent, or none (`id-stored`).

  `take` and `flush` are run again: a number taken without an answer goes unused.
- Answered `internal` (`AgentFailed`; DD-460; koine/0.3/A05/T10 D2). The agent failed on a `submit`
  and does not say how far it went, so its events may be stored: the tool does not say that they were
  refused, exits 5 and names the ids, and the three steps above are done. An `internal` to any other
  request (`preview`, `take`, `flush`) is said as a refusal, exit 1.
- Queued, and may be stored (DD-460). The agent queued an event (exit 0) for one of two reasons, which
  the line tells apart: homelab was not reached, or the event was posted and no answer, or not the
  whole of one, came. Of the second the line says that the server may hold it; there is nothing to do,
  for the agent reads the ledger again when homelab answers, and takes the event out of its queue or
  posts it. Do not write it again under a new id.
- An id the ledger holds. The server refuses it (`server-409`, "with other content") for the event
  sent before and for another one alike, so the tool compares the draft with that id's event in the
  checkout's `origin/ledger` (type, project, subject, mode, payload, `note`, `corrects`; `held` in
  `main.ts`) and does not take the refusal for a stale `expect`. The same: written before, exit 0
  (exit 1 when drafts after it were not sent; with `--json` the answer still holds the refusal).
  Another: this one was not written, exit 1; write it without `--id`, or without the `id` in the draft
  file. Not in the export yet: exit 1, with both cases and how to read the event; after a fetch, the
  same command compares. A refusal told later says the same under its line, by type and subject only:
  the agent keeps no more of the refused one. The tool shows the payload held, and the session
  compares it, the project, the mode, `note` and `corrects`: written before only if all are the same.
  A guard may refuse the draft before the server sees it (a decision registered already, say): the agent
  then says itself that it is the same event (`id-stored`, with the seq; koine/0.4/A05/T01 D1). It says so in
  the preview, before anything is sent: exit 0 when that draft is the only one, else exit 1, none of the
  file's drafts being sent, those before it neither; take that one out of the file and send it again.
  Said when a stale `expect` had the rest previewed again, those before the stale one are stored: the tool
  names them, to be taken out too.
- Modes. The effectivity table (read through the agent's reading of main, `effectivity.ts`): a
  project without a row previews only; 影子 and 已回退 write `shadow`, 台账 `ledger`. The tool writes
  events only, never a page. A number taken in a shadow trial is for comparison only, and `fill`
  refuses to put one into a record; `租约用尽` is said as such. Outside a worktree drafts of no task
  are not judged: with `--project` they wait in the agent's queue, unsigned, until a request from
  that project's worktree.
- Batch opens. `batch.open` compares its criteria with what the latest merged record of the task
  that writes `batches` gives that batch, with what the batches since left unchecked (`batchPlan`, as the
  下一步 item: Active slots and the next step, below; DD-207, DD-411, DD-459), and the warning then names
  the stop that moved the batches, or the batch before, whose criteria joined this one's; a difference is
  a warning only.
- Numbers (`numbers.ts`). `fill` replaces placeholders `{{<prefix>:<label>}}` in a drafted record,
  one number per label, taken from the project's lease (only where the project writes `ledger`). A label
  is read within one `fill`: files that share a label go in the same `fill`, since in two it gets two numbers.
  What is written like a placeholder on a line and is none (`{{`, a prefix that starts with a letter, a
  half-width or full-width colon, any label, `}}`: a Chinese label, a full-width colon, a lower-case
  prefix, spaces) is refused, by the preview too: each is listed with its file and line, no number is taken,
  no file changed (exit 1; koine/0.4/A05/T03). The label is of ASCII letters, digits, `.`, `_` and `-`.
  A text that is no placeholder (code such as `{{abs : …}}`) is written with a space between its two
  opening braces.
  `id verify [--rev <rev>] [--base <rev>]` lists, before a merge, the numbers the branch uses first
  that the base now holds too (with the next free one), and new ADR files whose number the base has or
  that leave an earlier number free (exit 1 on any). Of a prefix whose numbers the ledger gives, its project
  in 台账 in the effectivity table (`ADR`: the five projects that share it), it names no number and says to
  take one from the lease, `take <prefix> --write`: the ledger may have given the next after git's largest,
  which may itself be an example on a page (koine/0.4/A05/T01 D1, DD-533). What the ledger's main group
  holds in the checkout's `origin/ledger` is skipped, not listed (koine/0.4/A05/T03): a finding or decision number registered
  there, by an event or by a row imported at its project's cutover, which is the same one on both sides
  (the imported rows of a project not switched yet, or rolled back, do not count: git alone decides there);
  an ADR number leased (not returned or void), or at most ADR's floor when the branch adds no file of it;
  and the gap before a new ADR file whose number is leased. A number the ledger does not hold is listed
  as ever, and so is a new ADR file whose number a file of the base has. The output says how many were skipped, which, and the seq the ledger was read at; without
  `origin/ledger`, that git alone was compared. `pending [--rev <rev> | --pr <n>]` lists, per
  record the branch adds or changes, what it claims as the reconciler reads it, the claims of it the
  ledger holds proposed and not yet confirmed, where the record and those differ (`differs:`; at the
  merge the reconciler goes by the record), and the numbers new on it. Both read numbers as the CI
  step does (`ci/ledger-refs.ts`), those of a founded project without a row in the effectivity table too.
- Records (`record.ts`, `check.ts`; koine/0.3/A03/T00 D1 and D2, ADR-0074 decision 8). `record new
  <kind> [<task>] --<key> <value> … [--body <file>] [--title <text>] [--slug <name>] [--no-claims]
  [--replace] [--write] [--json]` writes one of the seven records of a task (`start`,
  `batch`, `close`, `stop`, `decision`, `plan-change`, `single`) into the koine worktree the tool runs in
  (refused from a worktree of another repository, from `tools/skills/` and `skills-live`, and for a task
  of another project): `progress/history/<project>/<date>-<slug>-<ending>.md`, the date the day in
  America/Los_Angeles, the slug the task's last two segments in lower case (`--slug` otherwise; a plan
  change names no task and needs `--slug` and `--title`), the ending and the title as the kind's template
  gives them (`RECORD_KINDS`). The YAML head holds the command's `kind`, `date`, `task` (and `closes` of a
  close) and the keys given as flags, each named after its key with hyphens (`--criteria-checked D1,D2`,
  a list by commas or the flag again; `--denominators D3=10`, `--criteria-progress D3=1/10`;
  `--reviews round=1,role=review,commit=koine@…,verdict=pass,sha256=…` once per report; `--answers` and
  `--commands`, the numbers of the owner's answers and signed commands, as a list; `KEY_FORMS`),
  only those koine's `metadata.md` (历史记录, read from the worktree) gives the kind, in the order of
  the template's head, the keys it lacks placed by `PLACES` (`date_end` after `date`, `tasks` after
  `task`, a close's `closes` and `result` after `batch` and a plan change's `baseline` after `tasks`
  as the precedents have them, the rest in `templates/batch-record.md`'s order; batch numbers as
  integers, `{3: [D3]}`, and strings YAML would read otherwise, such as a SHA-256 of digits only,
  quoted); a key its kind table requires is a usage error when missing, those required
  from an effective day on (`budget_used`, `result`, `reviews`) CI's gate judges. Then the criteria
  line of the batch kinds (TS-09; a run of three or more as `D4–D6`), the title, and the template's
  sections as a skeleton (its headings, the labels of its plain list items and its tables' headers, each
  `待填写`) or the text of `--body`. A batch or close record of a project in `SIZE_READINGS` (krepi), and
  a single record's second section, get one more label after `判据`, the two readings of size, net and
  inserted lines, by the rows of the start record's table of line caps (`SIZE_LINE`; `plans/krepi.md`,
  规模上限的读法; 0.2's DD-162, settled by koine/0.3/A03/T00 batch 3: the command gives it, no key of the
  key tables does); with `--body` the output says so instead. Without `--write` the record is printed and nothing written; with
  it the file is written, not committed. A record merged into `origin/main` is refused (a section
  appended to it is written by hand, metadata.md 追加的一节), and a file the worktree holds unless
  `--replace`. With `--json` the standard output is the agent's answer with `record` (`path`,
  `text`, `sha256`, and `check`: the `errors` and `warnings` of the check below).
  - Claims. What the record claims as the reconciler reads it (`readRecord`, as `pending`), as
    `claim.propose` drafts with the record's path: listed, previewed by the agent (locally while it
    does not answer) and with `--write` written after the file (as `submit`, the ids kept). When the
    agent does not answer the preview, a write with claims writes nothing (exit 3). A preview that
    fails writes nothing either (exit 1), and the last line of the standard error, with `--json` too, says
    which of two it was, with the code and the reason (DD-535): the guards refused a claim, or the agent
    did not take the request (`peer-cwd`), so that no claim was judged. When it answers
    the preview and not the write, or the write does not store a claim, the record is written and its
    claims are not handed, or not all (exit 1; the line for the pull request's body below says so).
    Not sent, or refused and corrected, the same `record new … --replace --write` hands them once the
    agent answers (a claim proposed again for the same record replaces the pending one: the ledger
    waits on the latest, `pendingClaims` in `ledger/reconcile/decide.ts`), or
    `submit --draft <file> --write` writes the drafts a `--json` preview printed. Sent and not answered, or answered `internal` (exit 5; above), they may be stored: the
    tool prints them as a draft file, to be sent again with `submit --draft`, which keeps their ids, and
    not with `record new`, which gives new ones. The start's claim stays `start <task> --record
    <path>`'s. `merged` is never proposed: the preview says the reconciler writes `record.merged` at the
    merge (OD-D602). A project without a row in the effectivity table writes the record only;
    `--no-claims` writes the file only (a probe pull request). The line for the pull request's body
    closes the output: `` 台账：待证 seq a–b；合并后由对账器写 `record.merged`（<path>） `` (`台账（影子）：` in
    a shadow trial), or how many wait in the agent's queue. The ledger keeps no pull request number
    (OD-D603): `pending --pr <n>` finds the claims by the record's path. A record changed after its
    claims were proposed is warned of where they differ (as `pending`).
  - Numbers. A placeholder `{{<prefix>:<label>}}` is told (the project session fills it with `fill`
    before committing), and what is written like one and is none is refused as `fill` refuses it. In 台账
    each number of the record is judged as CI's step 台账引用 judges it: a new one outside the project's
    lease, or a reference neither in the ledger nor at most its prefix's floor, is refused; without
    `origin/ledger` or a key at main, told only (as the step).
  - The check of the record (`check.ts`; koine/0.4/A05/T03 D1). Before the file is written, and in every
    preview, the record is checked by itself with the extractor's checks of front matter (`checkFrontMatter`
    in `extractor/sources/front-matter.ts`): the head's keys and values, the files of koine it names, the
    date against the file name's, the criteria line against the head, the layout after the head and the size
    (more than 16 KiB). An error refuses the record: each is told with its code and line, nothing is written, and
    the preview exits 1 as the write does. More than 8 KiB is told and does not refuse. Nothing is extracted:
    the record is read with the texts of the stage plans (the tasks they define), the ADRs' paths and the
    paths git lists in the worktree (tracked, or not tracked and not ignored: a data file just written counts),
    which takes seconds. A number still to be filled in the head (`--findings '{{DD:a}}'`) passes, and so does
    the batch a plan change's `criteria_reopened` names, which only the other records tell. The rest is not
    judged here: the links and quotations of the record, the gate, the checks across records (an error the
    record brings to another one, such as a criterion reopened that a close leaves unchecked) and the join are
    judged by CI's job `extractor` on the pull request (OD-D648), which the output says; errors of other files
    on the branch do not matter to the command. The gate's too are the values of `batches`, `review_limits`,
    `budget_used`, `budget_prs`, `gate_runs_used`, `reviews`, `absorbs`, `rejects`, `defers`, `criteria_others` and
    `result` (the numbers of `--answers` and `--commands` the command judges itself), and whether `artifact_rows` and `artifact_sha256` agree with the files. `--no-readback` is taken, for the commands written with it,
    and does nothing, which is said too.
  - The single record (metadata.md 单份记录, ADR-0083). Only for a project in 台账 and from S05's effective
    day (`SINGLE_FROM` of `shared/single.ts`; refused otherwise, saying to write a start and a close
    record), the day judged the earlier of the record's date and today (`startDay`: a start is made on
    the day it is proposed, so a `--date` later than today is today, as for `start`; koine#1394
    verification 1 V1-1), in two steps: `--freeze` writes the start side of the head and
    the section 冻结, which the check and the gate read as the draft stage from the head (below), so it is refused
    for an error of the start side and not for a key of the close side; `--complete --frozen
    koine@<commit>` refuses unless the worktree's 冻结 reads byte for byte as at that commit (a commit
    without the file or the section is refused too), keeps the file name and date (`date_end` when the
    day differs) and adds the close side. A key of the start side (`FREEZE_KEYS`) given at
    `--complete` is a usage error, whatever the head holds, but for the data files: `artifacts` takes
    new items, and a path of `artifact_rows` or `artifact_sha256` that the head at `frozen` holds keeps
    its value (another value is a usage error), another path takes the value given. `--complete` runs
    again on a completed record (a later round of review, `budget_used`): the close side's keys take
    the values given. The second section the worktree's file has from `## 本批的改动` on is kept at every
    completion, the first and each later one, unless `--body` gives another (batch 1's V1-2).
  - How the rest of atlas reads a single record (koine/0.3/A03/T00 batch 2, inventory no 28–31 and
    33–36; `shared/single.ts`), from its YAML head, its file name and the headings of its two parts,
    never from its prose:
    - The kind is the head's `kind` only (`sources/records.ts`; no title rule derives `single`, and
      the title's reading gives no info on it); its keys, criteria and denominators go into the record
      entity, and the join reads it as its task's start (its `date`) and close (`date_end`, else `date`),
      its batch 1 a `close` batch.
    - Two stages (ADR-0083 decision 8): the draft stage while the head holds none of the close side's
      required keys (`frozen`, `batch`, `criteria_checked`, `closes`; `draftStage`), the start side
      only, which the template and `--freeze` write; complete once any of them is there. The draft flag
      of the pull request is not read (no fact of git; CI runs no check when it changes). The front
      matter checks and the gate judge the draft stage on its start side only (no close-side key, no
      criteria line, no key required from the effective day, no `reviews`); past it the record is
      judged whole and compared with `frozen` (the gate, below). In the merge queue and on main, CI's
      step 8 refuses a single record still in the draft stage (`ci/main.ts`, The workflow check).
    - Size: its section 冻结 and the rest are counted apart, each against 8 KiB (info) and 16 KiB
      (error), the finding naming the part (ADR-0083 decision 17; `record-size`).
    - The slice quotes its two parts as two `record` segments (`part: start`, its title, as a start
      record is quoted; `part: close`, once completed, its criteria line) and reads the `context` of
      its start part as a start record's.
    - The reconciler reads it as the evidence of its task's start, checks (`criteria_checked`), count
      (`criteria_progress`) and COMPLETE (`closes` with `result`), and of its disposition keys
      (`absorbs`, `rejects`, `defers`), as `readRecord` gives them (Reconciler, below); `--complete`
      hands those but the start's.
    - The ledger holds no record's kind: a start claim pending on a path ending `-single.md` is a
      single record's (`singlePath`; the facts index's `singleStarts`, a task's `singleStart`, the plan
      view's `singleStart`). `batch.open` opens batch 1 of such a task on its pending start, its record
      not merged (ADR-0083 decision 4), and only batch 1 while no batch was opened; the batch number and
      the active slot are judged as for any task (Guards and the ledger agent, above).
  - Known limits. The claims of a record go in one `submit`: when the agent's reading back after storing
    one fails, that one waits in the agent's queue with its seq, and the next is prepared on it
    (Guards and the ledger agent; DD-413), or, when its mirror lacks an event before it, sends none of
    the claims after it (`skipped`, `not-read-back`), which the record then has not handed; nor any of
    them when its mirror lacked a stored event before the submit and homelab does not answer (DD-431). A
    record written whose claims were not handed, or not all (the agent answering the preview and not the
    write, or a claim the write did not store or did not send), is a half state the tool tells and does
    not undo: the session hands them with the same `record new … --replace --write` once the agent
    answers, or with `submit --draft` of a `--json` preview's drafts (sent and not answered, only with
    the drafts the tool printed; exit 5), and checks with `pending --pr <n>`
    once the pull request is open; a claim queued and refused when posted later is told in a later
    answer (`rejected`), the agent's queue and its later sending as ever. A record the command
    wrote may still fail in CI, which reads its links, the gate's keys and the other records (the check,
    above). The record and its proposed claims are compared on the
    export of the checkout's `origin/ledger`, so a claim proposed since its last fetch is not compared.
    The batch.open exemption and the reconciler's reading of single records run in the ledger agent and
    the reconciler: they take effect once the agent is reinstalled from a commit that holds
    koine/0.3/A03/T00 batch 2 (koine#1394; the batch-3 merge condition of the start record), until then
    the installed ones judge a single record's task as any. The guards and the reconciler tell a single
    record by its path alone (`singlePath`, `sameDirectory`) and read neither S05's effective day nor
    the task's size. `start` and `submit` refuse a start claim on a path ending `-single.md` as `record
    new single` refuses the record (`singleStartRefusal`: the task's project in 台账, and `startDay` of
    the file name's date and today from `SINGLE_FROM` on; koine#1394 review 1 R1-1), so the session's
    side proposes none before S05 is in effect, and the gate refuses a record dated before it whose kind
    is `single` or whose path ends `-single.md`, in either stage (`spec-record-single-early`, above).
    Neither judges the task's size, and a start proposed otherwise (by hand, or an M task's on such a
    path) is for the review to see, as ADR-0083 decision 13 has it for a hand-written single record.
    The guards and the reconciler do not read the effective day (koine/0.3/A03/T00 batch 3, inventory
    no 37; batch 2's review 1 R1-1 (c)): the writing tool and the gate, where a single record is written
    and merged, read `SINGLE_FROM`, and before the day a single record's path reaches the guards only
    from a start proposed past the tool (by hand, or from a worktree on a base before koine@d69c82fc,
    which has no `singleStartRefusal`). Such a task may open batch 1 on its pending start (the
    batch.open exemption), and a start record converted from its record (`-start.md`, ADR-0083 decision
    9) may merge before the day: the reconciler takes it for the pending start (`convertedFrom`) and
    judges its dependencies only, and the gate does not judge a start record's day. Both are for the
    review to see, as decision 13 has it for what is written by hand. Reading the day in the guards
    and the reconciler too would be a change of the ledger agent, in effect only once it is
    reinstalled.
- A trial on the test service (koine/0.3/A03/T01 D5; Export and the key directory, below). Start
  `npm run -s ledger:test-service -- --dir <short new dir> --worktrees <the worktrees' root> --reconcile`
  (by default the rows of this checkout's effectivity table, `defaultStates`; `--state` gives others);
  for the plan the guards read to be the real one, push a commit
  with main's `progress/history/` to its `origin.git` main, so the mirror and the reconciler read the
  records. Then, from the task's worktree, run the tool with `--koine <dir>/koine --worktrees
  <the worktrees' root>`, `ATLAS_LEDGER_SOCKET=<dir>/sock/s` and `ATLAS_LEDGER_AGENT_USER=$(id -u)`:
  each command previewed with `--json` (the draft) and written with `submit --draft <file> --write`
  is stored in mode `shadow` and exported to `origin.git`'s `ledger` (`events/`; the shadow group is
  in no snapshot). The trial of D5 wrote a start, a batch open, a stop, a finding, a decision answer
  (after its question) and two leases this way; the batch open warned (DD-207) only because no
  merged record gives that batch's criteria yet.
- Exit: 0 done (also: written before under the same id), 1 refused, or not all written (or a
  collision), 2 usage (also the native module that cannot be loaded), 3 the agent unreachable and
  nothing written, 4 the peer is not the agent's user, 5 a write sent and not answered, or a `submit`
  answered `internal` (its events may be stored). A usage error gives its reason before the usage and once
  more after it, the last line of the standard error. Tests: `tests/ledger/write.test.ts` (each
  command previewed, written and refused, the drafts, the stale expect, the numbers, what is written like a
  placeholder, the two precedents of `id verify` and the numbers the ledger holds, the socket's peer, the
  agent's user looked up and the native module not built, the modes and the offline cases, a write sent and
  not answered or answered `internal`, one refused unread and sent again, an id the ledger holds, part of the drafts written, a refusal told later, the cell texts in a worktree and outside
  one), `record.test.ts` (the seven records, the refusals, the modes and claims, a preview of them that fails, the claims sent and not
  answered or answered `internal`, numbers, the check of the record by itself, the single record's two steps; and the
  working tree read with files from memory, `GitRepo.useOverlay`), `record-extractor.test.ts` (the seven records
  written into an invented koine and read by the extractor in one run, without an error of their own; a file of
  its own, so that it runs in another unit-test shard than `record.test.ts`) and
  `test-service.test.ts` (the tool on the test service, an id sent again, its server stopped and
  continued); the cell texts downstream in `read-export-page-form.test.ts` (an `origin`
  the local preview refuses leaves no dangling link in the export) and `rollback.test.ts` (nor an
  unpinned citation in the rolled-back page).

### Active slots and the next step

`shared/ledger/next.ts` (koine/0.3/A03/T01 D2; ADR-0076 decision 17) holds the active-slot and
next-step functions: pure, without I/O, of the plan entities and the ledger's facts. The writing
tool and the agent take them as guards, the export writes T56 with them, the reconciler and the
mirror read the plan view at each commit, and the extractor's active-slot check calls them for every
project.

- Input. The plan (`PlanStage`): a stage's tasks with their queue positions, acceptance
  dependencies, criterion keys, reserved rows, budget cells and cancellations, the merged records of
  its tasks (kind, batch, `batches`, `review_limits`, `budget_used`, `gate_runs_used`,
  `criteria_checked`, `criteria_unchecked`, whether `criteria_progress` is there) and whether the stage gate's close record
  is merged. The ledger
  (`LedgerFacts`, `shared/ledger/facts.ts`): the projection's main group (a switched project's events
  act there; a project in its shadow period has there what the import and the mirror derived from
  git) with, from the events, the `until` of each stop, when each wait was set, the claims pending
  (shown only), the seq of each record's `record.merged`, and the findings (for the reserved rows):
  the projection's, but an imported row OPEN outside the table of open findings (等补记录) is not
  open while the projection holds it OPEN, after a note, a grade or a claim on it too. The events are indexed the first time
  a fact needs them (`viewOn`), once per view.
- `activeSlots`: the first N runnable items of the queue (TS-17), N from `slots.set`, else 4 for
  koine 0.3 and 3 for any other stage. Runnable: not COMPLETE, not stopped or paused, no wait that
  blocks (等待原因), every dependency effective COMPLETE, not an idle reserved row. Only wait reasons
  and the owner's designations are read (0.2's DD-167). koine: a runnable reserved row first, and the
  first decision task to arrive at `owner-decision` or `after-decision` listed without a slot; krepi:
  a reserved row only with an OPEN finding of its stage naming it; kalyx and kyto: TS-17 as written;
  every other project (kosmo, krino, kamp and one founded later; `DEFAULT_CELL`): a waiting
  decision, countersign or participation task (`owner-decision`, `counterpart`) out of the first N
  yields at once. A started task out of the first N whose batch is in flight (opened, its record not
  merged) stays listed until it merges (TS-18; 0.3's DD-197). A reserved row with no OPEN finding naming it,
  no batch in flight, and neither stopped nor paused is idle: PLANNED, no slot, not BLOCKED, whatever
  its effective start says (SR; 0.3's DD-227). A `slot.assign` holds a slot ahead of the queue (TS-17:
  every task IN PROGRESS holds a slot); a `slot.release` only undoes it, and the slots then follow the
  queue: it cannot take away a slot the queue gives (OD-D293 question 1). The wait shown is
  `shownWait`'s; a started task left out reads BLOCKED. A task with a wait of its own shows that wait,
  not `not-in-slot`, even when it is left out (wait.ts shows one reason): a task of kosmo or krino, say, waiting
  on its counterpart out of the first N shows `counterpart` in T56 while its work state reads
  BLOCKED.
- `nextSteps`: for each task the first rule of decision 17 that holds, of the 12 that 0.3 has the
  inputs for (OD-D290 question 1): COMPLETE or cancelled (`complete`, `cancelled`; a pending close
  `close-pending`); an open decision naming it (`answer`, `authorize`); paused, stopped or a blocking
  wait (`resume`, `unblock`; criteria left NOT RUN are a `not-run` wait, so their stop comes here);
  a batch in flight whose review started a round past its limit (`write-stop`, `reviewLimit`, below; with
  the batch, the round and the limit); a batch in flight or a pending claim (`in-flight`, with the phase,
  the round, its limit where a record gives one, and whom it waits on); budget used up with criteria left,
  or two batches without a check (`write-stop`); not in a slot or a dependency missing (`not-runnable`,
  with the queue position, the rank among the runnable items and what is missing); `start`;
  `open-batch` (batch k with its criteria); `close`; `start-reserved`. The stage's own step is
  `gate` (every task effective COMPLETE, the gate not closed). Shared-page notices about a task not
  acknowledged by all are shown beside it (已告知 n/m); a pending claim satisfies no condition. The
  下一步 items (T10): the listed tasks, at most N + 2, each with its tags, the batch's criteria (from
  the latest merged record writing `batches`, with what the batches since left unchecked, `batchPlan`,
  below; 0.3's DD-207, DD-411, DD-459; `批 n，不勾判据` for an empty batch, 0.3's
  DD-183) and the remaining budget (the cell's first clause, its other clauses as written, then
  `用 <budget_used>`, with `、<gate_runs_used>` when a record writes it; `用量未声明` when batch
  records exist and none writes `budget_used`; ADR-0081 decision 30). `用量未声明` is not a writing of
  T10 on the pages: the function gives it only for a switched project (whose page lists no 下一步); a
  page rendered with it and read back would need the reader to know it. "Latest" is the order the
  records merged: the ledger's `record.merged` when it holds every record of the task, else the plan's
  order (below). `NextStepsFn` is the type the shadow comparison of koine/0.3/A05/T02 D4 is given.
- `batchPlan` gives the criteria each batch of a task is to check, for `open-batch`, the 下一步 item and
  the writing tool's DD-207 warning alike: `batches` of the latest merged record that writes it, with
  what the batches since left unchecked. The batches up to the last with a record merged after that
  one are taken in turn, except the numbers up to the largest used by then that have no record after
  it: they are done with. A batch leaves the criteria planned for it that no record merged before the
  first record of a later batch checks. A decision record counts so whatever its number, but is no
  batch's first record, so one that merges after the next batch's record does not change the batches
  after it.
  - A stopped batch, one whose last record, decision records aside, is a stop record (OD-D637; 0.3's
    DD-411): what it leaves goes to the next batch, and every batch after it moves one on (`moved`). So
    with D1 and D2, D3, D5 planned for batches 1 to 3 and batch 2 stopped with nothing checked, the next
    is `批 3，D3`, then `批 4，D5`.
  - An ordinary batch, one that went on under its number after a stop included (koine/0.4/A01/T01 D4;
    0.3's DD-459): what it leaves joins the next batch, ahead of that batch's own, and the others stay
    (`joined`); a criterion planned for a later batch is not added again, and without a next batch what is
    left makes one. So with D1 and D5, D2, D3 planned and only D1 checked in batch 1, the next is
    `批 2，D2、D5`, then `批 3，D3`. A number that only decision records have (the next batch is the one
    after it: `currentBatch`, below), or that no record has, is read so too.
  - Nothing changes where nothing is left: every criterion checked, a batch planned as `[]`, or one the
    plan does not list. A record that writes `batches` is read as it writes them. Whether the budget
    holds the batches is not judged here: `write-stop` still comes of the budget used.
- `reviewLimit` gives the review rounds a batch may have (TS-07; koine/0.4/A01/T01 D3; 0.3's DD-232):
  `review_limits` of the latest merged record that writes it, moved on with the batches by the stops
  merged after that record (`moved`: the next batch takes the stopped one's), also where a record since,
  the stop record included, writes `batches` again, but not by the stop of a batch that went on under
  its number. `nextSteps` gives `write-stop` once round limit + 1 of the batch in flight has started,
  while its phase is `review`, `fixing` or `verifying` and a criterion of the task is not effective: the
  last round, its fixes and their check are within the limit, and a batch past its review
  (`awaiting-owner`, `ready`, `recording`) is not stopped. The round is that of the batch's last
  `batch.phase`, which counts `role: review` only; the second pull request of a batch begins at round 1
  again. Nothing is refused by it, and where no record gives the batch a limit nothing is judged.
- `planView` answers the guards' `PlanView` and the reconciler's `ReconcilePlan` (in a slot,
  dependencies COMPLETE, the last record merged, the last batch its merged records give, the stage
  closed, a task's criteria, cancelled): `undefined` only where the plan has no stage for the task.
- The batch a task is at (`currentBatch`) is the larger of the one the ledger opened (`batch.open`,
  `batch.phase`) and the largest `batch` of its merged batch records (batch, close, stop, decision,
  single): a task that ran batches before its project's import holds no batch event for them, so
  `open-batch`, the 下一步 item and the guard of `batch.open` (批号连续) all name the batch after its
  last record, not batch 1 (found in koine/0.3/A03/T01's D5 trial), and T56's `batch` is that batch
  (0.3's DD-277; koine/0.3/A05/T03 D2).
- `ledger/plan.ts` reads the plan at a commit of a koine clone: the stage plans of the overview's
  current stages (and any stage asked for, such as the effectivity table's) by the extractor's own
  `parseStagePlan`, and the YAML heads of the records under `progress/history/<project>/` naming their
  tasks, in the order they were merged: the first-parent commit of main that added each file
  (`AddOrder`, `git log --first-parent --diff-merges=first-parent --diff-filter=A --no-renames`, extended
  as main moves on; renames are not followed, so a renamed record takes the place of the commit that
  renamed it and reads as merged then; main's `progress/history/` has no rename so far), then
  the file name's date, a start record first and the batch number within a commit or where git does
  not tell (a tree without the clone); the stage is closed when the checkpoint record of its tag `v<stage>.0` is
  merged, or, for a project that sets no checkpoint, its gate record: `kind: review`, no `task`, the file
  `<date>-stage-gate-<stage>-review.md` in the project's history directory (koine/0.4/A05/T01, DD-532; that
  it concludes the stage is closed, the project session checks before it writes the `id.void`: the file
  name does not tell). A commit whose `metadata.md` has no table spec (before ADR-0078; the import's replay walks
  from the root) is read as history, as the extractor reads it: with a later spec (main's in the agent,
  the pinned commit's in `ledger:import`) and the old headers too. Texts and parses are kept by blob. The agent reads it with main (`KoineMain`), the
  reconciler, the mirror and `ledger:import` per commit (`PlanSource`: `load(commit, stages)`, then
  `view(spec, commit, state, events)`; the reconciler and the mirror ask for the stages of the
  effectivity table too: Reconciler, `decide.ts`).
- `decisionsNaming` and `decisionsHolding` (`shared/ledger/facts.ts`): which open decisions hold which tasks up, for the page (with what the bundle
  says besides) and for `tasksNow` (`ledger/plan.ts`; koine/0.4/A02/T01), which gives the verifier the next step of a task as the page has it
  ([Carrying out a command](#carrying-out-a-command)).
- `shared/ledger/advance.ts` (koine/0.4/A01/T01) says what can be done of a task now, for its page and for what
  is to act on it later; the agent does not import it. `advanceOf` takes the step from `nextSteps` and never
  judges one of its own: it gives the action (start, open a batch, close, write the stop record, check the stage
  gate; `null` for any other step) and the rules taken apart, one condition each with what it rests on, in the
  rules' order, only those that apply to the step. The first that fails is the step's reason. `defaultCrew`
  suggests the agents and their tiers, from the task's last `batch.open` or else what is usual, and says which.
  `advanceBrief` is the full text for the session that is to do it: the same input gives the same text, without
  a time in it, and what neither the ledger nor the plan holds stands in its last part as something to ask.

Tests: `tests/ledger/advance.test.ts` (the conditions against the step over every pair of states, the agents,
the full text of each action in `tests/fixtures/advance/`), `tests/ledger/next.test.ts` (samples of each rule,
each project's cell and the 下一步 items), `tests/ledger/plan.test.ts` (the plan read from a temporary
repository, the agent's guards, the reconciler's plan at each commit, T56 and the same slots in the agent, the
export and the extractor's switched path), `tests/join/join.test.ts` and `tests/join/lines.test.ts` (the
extractor).

### Export and the key directory

The agent exports the ledger to koine's `ledger` branch (koine's `metadata.md`, 导出、对账与重建 and
台账导出的文件; ADR-0076 decisions 6, 8 and 9), in `ledger/export/`:

- `exporter.ts`: `tick()` runs on a timer of 1 to 30 seconds (`startExport`; the agent's config
  `export.everySeconds`, default 10). It reads the remote `ledger` (`ls-remote`, and a fetch only
  when it moved; with nothing new to export and the export not held, only every 5 minutes,
  `remoteEveryMs`), loads what the
  branch holds when it moved (`branch.ts`: each line of `events/*.jsonl`
  must be the JCS text of the next event of the chain, and `HEAD.json` must name the last), compares
  the branch's head with the agent's mirror, reads the events after it from the server up to the
  mirror's head (each must be the event the agent stored), checks the chain, the signatures and that each is where it was
  signed for (its `expect`; Guards and the ledger agent), and
  writes the events that pass in one commit: their JCS lines appended to `events/<date>.jsonl`, the
  later of the export's UTC date and the last file's (so a clock set back never makes a name that
  sorts first; the files in name order and their lines are the events in seq order, and a branch
  whose names are not is still loaded in seq order; a clock behind the last file's date is said in
  the log), the snapshots that changed and `HEAD.json`
  (`seq`, `hash`, `reconciled_through`,
  the last commit of main the reconciler reconciled whose events are all at or below that `seq`, 0
  before it starts, the value last written while it rebuilds a lost state (Reconciler, below), and
  `exported_at`). Alarms go to the log, with what came
  from outside quoted as JSON, and to the agent's `status` answer (`export`: state, head, alarm, and
  the `reason` and `unsaved` below). A broken chain, a bad signature, a server whose events differ from the
  agent's, a branch that does not load and a refused push pause the export until the agent
  restarts; an event no key of main covers holds it, tried again each tick, so it goes out once the
  key's PR is merged. A git command of the clone that fails holds it as well, a file of the branch
  git lists and does not read among them, never taken for a file that is not there, a branch that
  does not load or a `reconciled_through` of 0 (koine/0.3/A05/T09 D2, D3; DD-456): the alarm `git`,
  logged once, with the error and the path when git gives one; nothing is written or pushed in that
  round, the next tick reads it again, and the round that gets through clears the alarm, one with
  nothing new included (an alarm `snapshot-removed` it took the place of then stands again until the
  next batch). The three commands that connect to the remote (`ls-remote`, `fetch`, `push`) raise no
  alarm when they fail, nor do a server that does not answer and an agent's mirror behind the branch:
  the export is held and says why in `reason`, gone once it is not held (an alarm `git` still standing
  keeps its place beside it). A branch that holds anything the export does not write (a `.github/`
  pushed onto it would otherwise be carried on and started by each push), a mode other than a plain
  file, or a `HEAD.json` that is not JSON does not load, nor does a line of an events file that is not
  one JSON object in its JCS text. Snapshot files the export wrote and no longer writes (the tables
  and page of a stage that is no longer the project's current one, or a table it stops writing) keep
  their last content. What it wrote is recorded as path → blob id in the agent's state
  (`export-written.json`), read again after a restart; without the record the first batch takes the
  snapshot files on the branch as its own and says so in the log. The record is saved last: once a
  batch is pushed, the export's head, events and record move on together in memory, and a save that
  fails holds nothing and writes no event twice (koine/0.3/A05/T10 D4, DD-470). It is no alarm: the
  log says it once, `status` says why in `unsaved`, and each tick saves again until it is saved. An
  agent restarted before that reads the older record: its next batch records again every file it
  still writes, and only a file written since the last save and written no more (its stage left in
  between) is taken out as below. A batch takes out what else is under
  `snapshot/` and it does not write (a file pushed under a name it may write, such as a `status.md`
  without the marker, or one of its own files changed by someone else), with the alarm
  `snapshot-removed`; the export goes on.
- `verify.ts`: the chain from the exported head (next seq, `prev`, recomputed `hash`) and the
  Ed25519 signature with the key directory's key for the event's seq; the events before the first
  failure are exported, that one and the rest are not.
- `snapshot.ts`: `snapshot/<project>-<stage>/` from the projection's main group (the shadow group's
  trial writes are only in the events): `tasks.tsv` (T56: the tasks of the plan, with events or not;
  the plan view and the active-slot function are injected, koine/0.3/A03/T01: `planTasks` and `slots`,
  which gives the slot, the wait and the work state of the function, so an idle reserved row reads
  PLANNED and a started task out of the slots BLOCKED; the file is not written while they answer
  undefined; its `batch` is `currentBatch` on the stage's plan, `plan` of the view, so a task whose
  batches ran before the import reads the last its records give, as the next step and the guard take
  it: 0.3's DD-277, koine/0.3/A05/T03 D2), `decisions.tsv` (T57; its `recorded_in` from the injected
  `recordedIn`, the reconciler's: DD-222, OD-D284; `answer_file` and `sha256` from a `decision.answer`,
  or from an imported decided row that took its answer file, Import below), `leases.tsv`, `notices.tsv` (T58, T59) and
  `slots.tsv` (T60, after a `slots.set`) in the directory of the project's current stage (the
  effectivity table's 阶段), `findings.tsv` there too (T61: one row per finding of the project, of
  earlier stages too, by number, from the injected findings projection: the agent's view
  (`ledger/agent/export-view.ts`) injects `shared/ledger/findings.ts`'s `findingRows` over the main
  group's findings, `pending` the
  dispositions claimed and not confirmed joined by `；`; while none is injected the file is not
  written), and `status.md` from the injected renderer (`render`, which gets the stage's tables
  written before it, T56 among them, the main group and the exported events; koine/0.3/A05/T02:
  `ledger/import/render.ts`, Import below), written only when its first lines say 由台账生成，非权威.
  Once the project is switched and `tasks.tsv` is written, its milestone and task tables are derived
  from that T56 and from the claims and the events, and its head says so in the line
  `- 里程碑与任务由台账推出：…` (`DERIVED_MARK` of `snapshot.ts`, read back by `derivedPage`; a page
  without it was rendered from the imported rows of the two tables; koine/0.3/A05/T06 D3, 0.3's
  DD-408): each page says how it was made, an earlier stage's page, which the export no longer writes,
  too. A milestone's name there is the one main's plan gives, imported row or not: its 成果 (T01) before
  the first `：`, without inline marks (`outcomeName`, `StagePlan.milestones`; koine/0.4/A05/T01, 0.3's
  DD-418); of a milestone the plan does not hold, or a name a note cannot write and be read back (empty,
  with `N 个任务` or a queue position: `isNoteName`; or one that makes the note longer than
  `STATUS_NOTE_LIMIT`, as a 成果 without a `：` may), the imported note's, else the milestone's ID.
  `read-export-page-form.test.ts` exports a close and a plan change after the cutover (and a plan
  change cancelling a task the ledger has events of) and reads the page. Its tables write each cell
  with the pipes GFM would read as a column break escaped (`\|`; `escapeCell` of `ledger/cells.ts`, as
  the writing tool's preview shows it; koine/0.3/A05/T06 D4,
  DD-407), so the extractor reads every row as wide as its header; a pipe already escaped, as an
  imported cell's always is (KD-239's page), stays as written. The rollback's status page is the
  same renderer's (Rollback, below); `read-export-page-form.test.ts` exports a finding with pipes.
  The columns and their order are those of T56–T61 in the `metadata.md` the agent read on main; a
  column the export does not know leaves that table out, with a note. T56's `wait` shows one
  value, from `shownWait` of `shared/ledger/wait.ts` (the one
  copy, for koine/0.3/A03/T01's active slots and next step too): `owner-pause`, else `stopped` (with
  the stop's `until`, read from the events by `stopUntils` of the same file), else the set wait (with its `on` and `until`), else `not-in-slot` for a started
  task without a slot (whose work state then reads BLOCKED). T58's `next` skips the numbers the agent
  handed to sessions that no event names yet (the store's `taken`). A snapshot is written only when it
  changed. Nothing is written into the directory of an unswitched project's current stage while the
  ledger holds the rows of another stage's page, with a note (koine/0.4/A05/T01, 0.3's DD-368): when a
  pull request changes the project's stage, the mirror may import the new page before the agent has read
  the new stage from main, and the next stage's findings and decisions would replace what the old
  stage's directory held. Which page the ledger holds is told by the milestone rows alone: a closed
  stage's findings are imported too, and a split stage's task rows are on its milestones' pages.
  `tsv.ts` is the dialect of the data files (`-` for empty, `\-`, the escapes, lists joined by `;`).
- `repo.ts`: the export's own clone of koine. A batch is one commit built without a checkout
  (`hash-object`, a private index, `commit-tree`, the author and date from the config and the
  injected clock), pushed as `<commit>:refs/heads/ledger` and nothing else: no `+`, no force, no tags.
  That form alone keeps the branch to fast-forwards: the `ledger` ruleset lets deploy keys as a class
  bypass it, always (koine's `metadata.md`, 导出、对账与重建), so GitHub refuses neither a push that is
  not a fast-forward nor a deletion by the export's key (DD-321).
  The branch's first commit has no parent, so it holds no `.github/` and starts no workflow; main's
  workflows run on pushes to main only. `read` gives a file of a commit: one its tree does not list
  (`ls-tree`) is not there, as the first batch of a UTC day finds the day's events file; one listed that
  git does not read throws with the path. A git command that fails is a `RepoGitError`, which says
  whether the command connects to the remote; `exporter.ts` holds the export on it, and does not take it
  for a branch that does not load (`BranchError`), nor does `loadBranch` (koine/0.3/A05/T09 D2). When the
  push has gone through and only the clone's own ref cannot be moved, the batch is exported; the next
  round that reads the remote fetches it.
- `keys.ts`: the public key directory `atlas/ledger/keys/` on main. `keys.tsv` (columns `key`,
  `first_seq`, `last_seq`, `note`, in the dialect of the data files) has one row per key, in seq
  order: the first starts at seq 1, each next one right after the previous `last_seq`, and only the
  last (the key in use) leaves `last_seq` as `-`. Each row's key is `<key>.pem`, the Ed25519 public
  key as SPKI PEM; nothing else is in the directory. An event is verified with the key whose range
  holds its seq, so old events keep their old key after a change. The first key, `agent-20261211`
  (from seq 1), came with the PR the owner approves after the agent is installed (koine/0.3/C01/T00,
  batch 1). A change of key flushes the agent's queue, closes the old row at the last seq it signed and adds
  the new row in one PR. The agent reads the directory with the rest of main (`koine-main.ts`).

`npm run -s ledger:test-service -- --dir <new dir> [--state <project>:<stage>:<state> …] [--worktrees
<dir>] [--every <seconds>] [--fetch <seconds>] [--site <dir>] [--reconcile [--poll <seconds>] [--pulls <file> [--inbound]] [--seed <dir>]]` (`ledger/test-service.ts`) starts, on this machine, the server with a new
ledger, the agent with a test key and the export to a temporary koine in `<dir>` (short: the
socket is `<dir>/sock/s`): `origin.git`, whose main holds this checkout's `metadata.md`, `tracking.md`
with the `--state` rows in its effectivity table (default: the rows of this checkout's table,
`defaultStates`; koine/0.3/A04/T03 D5) and the test key's directory, and whose `ledger` the export pushes to.
The server's spec is written once, at the start, from the same `metadata.md` (`<dir>/spec.json`, in the
form an image carries: `serverSpec`), so a project founded later on `origin.git`'s main is not in it, as
after an image was built (koine/0.4/A05/T02). When everything listens it prints one JSON line
(`socket`, `server`, `pages`, `origin`, `export`, `owner`, `worktrees`, `serverPid`: a test may stop
and continue the server to make homelab unreachable); the writing tool then runs in a
worktree under `--worktrees` (default: the worktrees root above this checkout). SIGINT or SIGTERM
stops it; the directory stays. It needs python3, git, the native module and a
temporary PostgreSQL 17 (Local PostgreSQL, above). `--fetch` is how often
the agent fetches `origin.git`'s main (default its 5 minutes): a test that merges there, such as a
rollback pull request changing the effectivity table, gives a second or a few. `--site` is a built site
(`npm run build`) for the pages port to serve, which else has one empty page. With `--reconcile` the
agent also runs the import, the mirror and the reconciler (Reconciler, below) from `origin.git`'s
first commit, every 10 seconds (`--poll` gives another number, up to 3600): that commit then holds this checkout's `progress/README.md` too and,
of each `--state` project, its current stage's status page and stage plan (the overview's link) and
the plan of its row's stage, as the agent's plan view reads both (`koine-main.ts`; the reconciler's
too: Reconciler, `decide.ts`), with a split stage's
milestone pages (`seedFiles`), for the import of each project there and the plan view,
and records merged into `origin.git`'s main are reconciled (koine/0.3/A05/T01 D5), those of each
`--state` project; the import gives each its floors, so a record's reference to another project's
number reads as in koine (koine/0.3/A04/T03 D5). `--seed <dir>` (only with `--reconcile`) takes
`progress/README.md`, `progress/projects/` and `plans/` for that commit from `<dir>` instead of
this checkout, which then needs `progress/README.md`; `metadata.md` and `tracking.md` still come
from this checkout (koine/0.3/A04/T04, OD-D573: the tests start it with the seed
`tests/fixtures/test-service/seed/`, so that a change of the checkout's `progress/` or `plans/`
does not change them; The workflow check, above). A `--seed` without `--reconcile`, or a directory
without `progress/README.md`, is a usage error (2) before anything is made. With
`--pulls <file>` the service answers, on the loopback, the GitHub paths the reconciler reads for pull
requests closed without a merge (`reconcile.github.api`), from that JSON file, read again at each
request: `{"closed": [{"number", "closed_at", "merged_at", "updated_at", "files": [...]}], "open":
[{"number", "files": [...]}]}`. Each may have a `head_repo`, the repository its branch is in: without it
koine itself, `"<owner>/<name>"` a fork, `null` a fork that is gone (the reconciler leaves both out,
DD-520). The ready line then also names `since` and `github` (else `null`).
`--inbound` (with `--pulls`) also runs GitHub's events ([In the agent](#githubs-events-in-the-agent)): the
server opens its hooks port for the repositories under `"repos"` in that file, and the agent reads them from the
stand-in every 10 seconds and waits on the run table. koine's name there is `casxi-lab/koine`:

```json
{"repos": {"casxi-lab/koine": {"main": {…}, "pulls": [{…, "files": ["a.md"]}], "checks": {"<commit>": [{…}]}, "reviews": {"<number>": [{…}]}}},
 "fail": {"path": "/commits", "status": 403, "headers": {"retry-after": "600"}}}
```

The objects are GitHub's own, with the fields [deploy/README.md](deploy/README.md#githubs-events) lists. The
stand-in gives `ETag`s and answers `304`. `fail`, when it is there, answers every path that contains its `path`
(all of them without one): a rate limit, a refused token, an error. The ready line names `hooks`, the hooks port's
URL, and `hooksSecret`, the file with the secret a delivery is signed with; the head of `test-service.ts` has the
`curl` command. With `--poll 3600` a round that comes sooner was woken.

A project in 台账 needs a seed and a `--state` of its own with `--reconcile` (DD-437). By default its row
reads 台账, and the import takes only the rows in 影子 or 已回退; and its current stage's status page in this
checkout is the pointer page, which has no tables. So nothing of it is imported: its `decisions.tsv` and
`findings.tsv` in the export have only the header, and an extractor that reads that export reports two
`join-dangling-ref` warnings (`adr.concludes`, `record.resolves`) that the change under test did not cause.
Start the service with these projects in 影子 and, as the seed, this checkout's files with each pointer page
replaced by the rendered page of the ledger in production, `snapshot/<project>-<stage>/status.md` on the branch
`ledger`, which has the form of a status page, and with `IN PROGRESS` back in the overview for 见台账, which only
a project in 台账 may read. From the checkout's top level, in bash, after `git fetch origin`; `SEED` and `DIR` are
absolute paths of new directories, `DIR` a short one:

```sh
mkdir "$SEED" && git archive HEAD progress/README.md progress/projects plans | tar -x -C "$SEED"
states=()
while IFS=: read -r project stage; do
  git show "origin/ledger:snapshot/$project-$stage/status.md" > "$SEED/progress/projects/$project-$stage.md"
  states+=(--state "$project:$stage:影子")
done < <(awk -F ' *[|] *' '/^## /{ t = ($0 == "## 台账生效表") } t && $4 == "台账" { print $2 ":" $3 }' docs/governance/tracking.md)
sed -i.bak 's/ | 见台账 | / | IN PROGRESS | /' "$SEED/progress/README.md"
cd atlas && npm run -s ledger:test-service -- --dir "$DIR" --reconcile --seed "$SEED" "${states[@]}"
```

The `--state` values take the place of all rows of the table, so every project whose numbers the test's records
name is given one, as here: the test ledger knows no number of a project left out, and a record that names one
is refused (`ledger-ref-unknown`).

Tests: `tests/ledger/export.test.ts` (each case exports to a temporary bare repository),
`test-service.test.ts` and `inbound-service.test.ts`.

### Rebuild

The events on the `ledger` branch are what counts; a server that differs from them is rebuilt from
them (koine's `metadata.md`, 导出、对账与重建; the steps in production:
[deploy/README.md](deploy/README.md#rebuilding-the-ledger)):

```sh
npm run -s ledger:rebuild -- --repo <export clone> --server <upload URL> --token-file <ledger token> [--ref <ref>] \
  [--mirror <agent state dir>] [--koine <koine clone> | --metadata <metadata.md> | --spec <ledger spec JSON>] [--check]
npm run -s ledger:rebuild:bundle -- [<out.mjs>]   # the same as one file, for installing beside the agent
```

`ledger/rebuild.ts` reads the branch (`--ref`, default the clone's `refs/remotes/origin/ledger`)
as the export loads it (`ledger/export/branch.ts`) and, with `--mirror`, the agent's
`mirror.jsonl`: its events up to the branch's head must be the branch's, and those after it must
continue the chain. The ledger spec (for the projection) is that of `origin/main` in a koine clone
(`--koine`, the agent's), of a `metadata.md`, a spec JSON, or else of this checkout's `metadata.md`;
beside an installed bundle there is no checkout, so one of the three is named. Events of a project
that page does not have yet are replayed all the same (`replayExport`; koine/0.4/A05/T01, DD-529).
`--check` compares
them with every event of the server: `same` (exit 0); `ahead` (exit 3) when the server holds them
and more after them (without `--mirror`, the export's normal lag reads so too): no rebuild; else
`different` (exit 1) with the first seq that differs. Without `--check` the server must hold no
event (a new schema, `--ledger-init`): the events are posted in order, 100 a request, with
`"rebuild": true`, so the server keeps their seq, prev and hash and checks the chain; then each is
read back and must be the one posted (the check, event by event), and the digest of the
projection (the SHA-256 of its JCS text) is printed as a summary. It prints one JSON line
(`rebuilt`, `branch`, `mirrorAfter`, `seq`, `digestBefore`, `digestAfter`, `ms`); exit 1 on any
refusal or difference, 2 on bad usage. The projection is compared, not the snapshots: T58's `next`
comes from the agent's handed-out numbers. `npm run -s ledger:rebuild:bundle` bundles it with the
locked esbuild as `ledger:agent` does the agent (`ledger/agent/bundle.mjs --rebuild`), so it runs
with only Node: `node <out.mjs> <the same options>`.

`npm run -s ledger:bench -- --dir <new dir> [--count <n>] [--seed <n>]` (`ledger/bench.ts`, run
through the heavy-jobs lock) times it on a generated sample (default 500,000 events of the
fixtures' fixed-seed generator, one a minute, signed with a key made for the run): the branch as the
export leaves it (a file per day), a restarted export loading it, the replay of the mirror the agent
made per request before DD-217 and, since, the projection it keeps (built once at start, a copy for a
request while events wait, one more event; `keptSame`: its digest is the replay's), one more event
exported (reading the kept projection), and the rebuild into a new ledger of the server on the
loopback. It prints
the times, the size and the peak memory as JSON (also `<dir>/bench.json`). What it measures is this
machine and the PostgreSQL it is given ([Local PostgreSQL](#local-postgresql)): a rebuild request is
one transaction, so a rebuild commits once per 100 events; an instance with the test settings
(`fsync` off, no standby) makes the reading only one to compare, so measure on one started with
`--durable`, and even then the loopback, macOS's `fsync` without `F_FULLFSYNC` and no synchronous
replica make it no evidence of the time on pg-shared (deploy/README.md, Rebuilding the ledger).
`ledger/local-server.ts` starts the server with a new ledger (a new schema `t_<random>` of the
temporary PostgreSQL, `--ledger-init`) on the loopback for the test service, the bench and the tests;
without that PostgreSQL or the driver it throws a usage error. Tests: `tests/ledger/rebuild.test.ts`
(the server on the loopback: a lost ledger rebuilt from the branch and the mirror with the same
projection, as the server itself reports it; the bundle run with only Node; a rebuild request refused
as a whole; the usage error without PostgreSQL).

### Reconciler

The reconciler confirms, rejects or infers the claims from the records merged into koine's main
(koine's `metadata.md`, 宣称与证据键 and 导出、对账与重建; ADR-0076 decision 3; koine/0.3/A05/T01 D1
and D2), in `ledger/reconcile/`. It runs in the ledger agent's process (`reconcile` in the agent's
config, ledger/agent/main.ts): its events have `source: reconciler`, the agent signs them, and they are
written in turn with the sessions' requests (`Agent.runInternal`).

- `git.ts`: the agent's koine clone. Every round (`reconcile.everySeconds`, 10 to 3600, default 60, or
  sooner when GitHub's events wake it: [below](#githubs-events-in-the-agent))
  asks `git ls-remote` whether main moved and fetches only then; it walks main's first-parent
  history from the last commit it reconciled, and reads the records (`progress/history/`) and ADRs
  (`docs/decisions/`) each commit adds or changes against its first parent; a renamed record counts
  as changed, against its old path (`--find-renames`).
- `ledger/exec.ts` (`execWithin`): the time limit git runs under here, in the agent's reading of main
  (`koine-main.ts`) and in the export (60 seconds each), in the import's and the plan's readings (120,
  `cat-file --batch` among them) and in the periodic review's own (300; 600 for the
  `cat-file --batch` of the references it reads again). At the limit git is killed, in the agent
  with all it started (DD-531, below), and its output left open, so a git that had ended while other work held the main thread is read whole, with no error (DD-511): execFile's own `timeout` closes the output first, and gives
  such a git empty or cut short with exit 0 (DD-500; nodejs/node#56430). What is still open 5 seconds later
  is closed (what git started may hold it: a git killed alone in a `fetch` leaves its ssh with its stderr) and the read fails, whatever the
  exit code, unless git ended by itself and its stdout was read to the end. An error the limit causes says
  so (`its time limit of 120000 ms passed`). What a git that ended by itself, before the limit or just at it,
  left running in the background (a `gc --auto`, say) is not touched.
  In the agent (`leadGroups`, called as it starts; DD-531) each git leads a process group of its own, so that
  the ssh of a `fetch` ends with it at the limit. No signal to the agent's own group reaches it there, so the
  agent takes the groups still running with it when it ends: at SIGTERM, SIGINT, SIGHUP or SIGQUIT, and at
  `exit`, they get SIGTERM, on which git removes its lock files, and SIGKILL after at most a second; the agent
  then ends by the same signal, as before. An agent killed with SIGKILL can do none of this: its git runs on
  until it is done or finds its output closed. The other processes that read git so (the writing tool, the
  rollback, the import's command, the periodic review) do not ask for it: their git stays in the group of
  whoever started them, where a Ctrl-C and the pusher's kill of the review's whole group reach it, and at the
  limit it is killed alone.
- `records.ts`: what a record claims, from its YAML head only (never the body): the start (`kind:
  start`, `task`), checks (`criteria_checked`, a start record's as batch 0; `criteria_others`, and
  without a task one claim per named task), `criteria_unchecked`, `criteria_progress`, the close
  (`closes`, `result`), and one claim per finding in `resolves`, `absorbs`, `rejects` and `defers`
  (from the kinds the key tables allow); a single record (`kind: single`, ADR-0083 decision 4;
  koine/0.3/A03/T00 inventory no 30) claims its task's start, checks, count and close at once, and
  the dispositions its keys carry; a plan change's `criteria_reopened` and `tasks`; frozen
  `denominators`; decision numbers in `resolves` and an ADR's `concludes` (where a decision is
  recorded), read by the form `OD-<letter><digits>` (`ANY_DECISION`), not by the letters of the key table
  the agent holds: the reconciler may take a founding pull request's merge before the agent has read that
  commit's key table, and does not read it a second time. A record already on the first parent claims
  only what is new: new list items, and for
  a record dated on or after the new keys' effective day (`SPEC_GATE_FROM`) a changed value; a record
  dated before it (every record while the day is not written) only its new checks and new list items
  (ADR-0081 decision 27, OD-D279 question 2). A record's project is its directory's; a maintenance
  record's is the project of the numbers it lists (its findings and decisions; ADR-0082 decision 6),
  and, as a design decision (设计定), koine's when it lists none or numbers of several projects.
- `decide.ts`: one commit's events, a pure function of the ledger before them (its projection and
  pending claims), the readings, the effectivity table on the commit's first parent, and the plan
  and findings views on that ledger (`planAt(commit, state, events)`, `findingsAt(state)`): the plan
  view is koine/0.3/A03/T01's, on the plan read at that commit (`ledger/plan.ts`,
  `planReady(commit, table)` first) for the stages the overview links there and for the stage of each
  row of that table, so that the merge of an instantiation, which moves the overview to the new stage,
  is judged for the records it carries of the old one (koine/0.3/A05/T10 D4, DD-381; the ticks, the
  self-check, the mirror and the periodic review read it alike); the findings view the assignees of the findings projection then (`findingView`,
  `shared/ledger/findings.ts`; null for a finding the ledger does not hold, whose disposition is
  rejected, `no-such-finding`; only a view that is not wired, undefined, holds the commit,
  `plan-unknown`). Only the import's range: projects with a row in that table, tasks of the stage it
  gives; each event's mode follows the same row (`shadow`, or `ledger` after the cutover), not main's
  head, so a later stage, import or cutover changes nothing for the commits before it (review 1, H1).
  A pending claim with the record's values is confirmed (the merge commit and the record as
  evidence); with other values it is rejected and the record's confirmed; one the ledger does not
  hold is confirmed all the same; one the record does not carry is rejected. After a project's
  cutover (as the table on the first parent reads: a record merged with the cutover or before it is
  replayed without the guards, no 34) the start and a finding's disposition are judged again by
  `startGuard` and `dispositionGuard` of `shared/ledger/guards.ts` (ADR-0080 decision 2, ADR-0082
  decisions 6 and 7; a maintenance record of several projects is refused, `mixed-projects`; a basis
  is an OD number or the project's answer number in its own shape, `answerNumber` in
  `shared/ledger/kinds.ts`: the one `ANSWER_NUMBERS` gives, else the project's key and a UTC time, one
  reading with the `basis` of `finding.assign` and `finding.note`, which
  takes any founded project's; koine/0.3/A05/T10 D3, DD-348, DD-518), and
  one that fails is rejected; before it they are not judged. The start of a single record, and of a
  start record converted from one, is judged on the acceptance dependencies only, not the slot
  (`dependenciesOnly`; ADR-0083 decision 5, inventory no 36: a task pushed out of its slot after
  batch 1 opened still merges). A start record is told as converted from a single record (decision 9;
  what changes: metadata.md 单份记录, 转为两份写法) by the ledger, not its text: its task's
  start claim is pending on a path ending `-single.md` in the same history directory. The claims
  pending there are read as the record's: the start is confirmed on the start record's path (where the
  periodic review re-reads it) and the claim on the old path rejected, naming the conversion, as is
  any other claim pending there. A close is confirmed once every
  criterion of the task is effective, else held until a later commit; a count is compared with the
  pending claim as the record writes it, and confirmed with the latest frozen denominator; a plan
  change's reopen is confirmed for each task it names (`claim: merged`) before the commit's other
  claims, and read with `after_batch`: a criterion a record of a later batch (the highest batch that
  checked it, batch numbers ordering records, not merges) checked again in an earlier commit is not
  reopened (the confirmation lists the rest); the pending claims of a task the
  plan cancels are rejected; each record gets `record.merged`, in its project. What the plan view
  cannot answer, or the findings view when it is not wired, holds the commit (alarm `plan-unknown`):
  nothing is written and the reconciler stays before it; a disposition of a finding the ledger does
  not hold is rejected (`no-such-finding`), with or without a task, and the commit's other claims go
  on. An event's id is `rc-`, the commit's first 12 hex digits and 16 of the SHA-256 of its
  JCS type, project, subject, mode and payload: computed again, the same event has the same id, and
  the agent skips a draft stored with the same content and refuses one stored under its id with
  other content (`id-conflict`, an alarm; review 1, M1). A commit is reconciled only once its events
  are all stored and read back, or skipped (`Agent.runInternal`, Guards and the ledger agent; DD-404):
  the agent's `busy` (homelab unreachable, an event stored and not read back, or one left waiting in
  its queue) leaves the commit unreconciled, with no alarm, and it is computed again at a later
  round. An event of the reconciler's that waited in the queue and was refused when posted later is
  told to the reconciler's next write that has drafts, whichever it is: a commit of main, a start
  proposed again or a pull request closed without a merge (both below), so the alarm is `main`,
  `starts` or `github` accordingly, on that commit, start or pull request (the server's or the guard's
  code; the reason names the refused event's id and says it waited in the queue, and that id, not what
  the alarm is on, says what was refused). That write is not made: its commit, start or pull request
  is computed again at the next round, which clears the alarm; the one whose event was refused, left
  undone by its `busy`, is computed again too.
- Starts proposed again (`proposedStarts` in `reconcile.ts`; DD-498): a start the guard rejected when its record
  merged (the task pushed out of its slot meanwhile, a dependency not COMPLETE) is claimed by no later commit, since
  a record already on the first parent claims only what is new. Once the task may start, the session proposes it
  again on the same record (`start <task> --record <path>`). Each round, once main is followed to its head, a start
  still pending on a record the ledger holds as merged is judged again when its project reads 台账 on the last commit
  reconciled and the record's head claims it, where it merged and on main now: by the same guard (the
  dependencies only, for a single record or a start record converted from one), on the plan at that commit and the
  ledger when it is written, one start after the other. Passed, it is confirmed, its evidence the commit that merged
  the record; refused, or not known yet, it stays pending and nothing is written. A task another record started
  meanwhile is judged alike, as a second start record is when it merges, so that no claim is left pending on the
  first. A later commit that changes the record still rejects the pending start (the change does not carry it),
  which can then be proposed again. The event is no commit's: its id is `rc-start-` and the digest of its content,
  so the self-check, a rebuilt state and the periodic review apply it, as they apply the rejections of pull requests
  closed without a merge, and compute each commit's own events as before. A read of git that fails there, an
  effectivity table on that commit that does not read (code `effectivity`; the reconciler goes on, and stops with
  the alarm `main` at the next commit), or an event refused (the other starts are still judged), is the alarm
  `starts`, cleared by the next round that goes through; the agent's `busy` leaves the start to the next round.
- Where a decision is recorded (DD-222; OD-D287, written here as a design decision): the first
  record or ADR on main's first-parent history that lists the decision (a record's `resolves`, an
  ADR's `concludes`) keeps it, and later listings change nothing; a record and an ADR count only the
  items new against the first parent; within one commit an ADR comes before the records (the
  decision's text is the ADR's), each kind in path order. It is not stored in the ledger: the export
  writes it into T57's `recorded_in` through `recordedIn` (OD-D284).
- `github.ts`: pull requests closed without a merge (OD-D279 question 3), read with a fine-grained
  token of the agent's user for koine only, Metadata: Read and Pull requests: Read
  (`reconcile.github`: `repo`, `tokenFile`, 0600, the agent's; `api`, GitHub's REST URL, only the test
  service sets). Only koine's own pull requests are read, those whose branch is in the repository itself
  (`head.repo` and `base.repo` have one name, whatever `repo` still calls it): koine is public, so one
  from a fork, or from a fork that is gone,
  rejects nothing when it is closed and holds nothing back while it is open, and its files are not asked
  for (DD-520). A pending claim of a record such a
  pull request changed, proposed before it closed, with no open pull request changing the record, is
  rejected. The first round reads from the start commit's time (earlier closes are the import's),
  later rounds at or after the last close handled, skipping the pull requests already handled at
  that second. A token that fails is an alarm, never a rejection; GitHub's rate limit (403 or 429
  with `retry-after`, or `x-ratelimit-reset` with no requests left) waits until then, without an
  alarm.
- `reconcile.ts`: the rounds and the state (`reconcile.json` in the agent's state directory, all
  of it but the primed carry in the agent's `status`): the start (`reconcile.since`, the import's
  commit), the last commit reconciled, the seq each later commit's events reach (HEAD.json's `reconciled_through` is the last
  commit whose events the export has written, review 1 L3), the last close handled and the numbers
  handled at that time, the held closes, the denominators, where each decision is recorded, the
  highest batch that checked each criterion, one alarm per source (`git`, `main`, `starts`, `github`,
  `self-check`, `unexpected`; each cleared by its own next success, L5), and the last check. `unexpected` is
  any other error thrown in a round (DD-530), as the mirror's is (DD-471): a view that throws while a
  commit's events are computed, the agent while they are sent, a state that does not save. The round ends
  there, the alarm says at which commit or step and why, once, and the next round tries again, skipping
  what is stored by then; the alarm goes once the reconciler is past that commit or step. At its first start,
  and after its state is lost, it primes: it walks main's first-parent history from the root to the
  start and keeps what carries regardless of the ledger (the denominators, where each decision is
  recorded, the batches that checked), writing nothing (review 1, M3). When the ledger already holds
  its events (the state was lost), it then rebuilds the state as the self-check computes it, writing
  nothing: from the start to the last commit of main's first-parent history whose events the ledger
  holds, each commit on the ledger as it was before that commit's first event, which gives the held
  closes, the batches that checked and the seq each commit's events reach; it goes on after that
  commit (verification 1, N1). Until then it tells the export nothing, and HEAD.json keeps its last
  `reconciled_through`. Events of commits not on that history (main rewritten, or another `since`)
  stop it with the alarm `state-lost`. A main that no longer holds the last commit reconciled
  (rewritten) is the alarm `main-rewritten`; a git failure is the alarm `git`; an effectivity table
  whose rows do not read is the alarm `effectivity`. A read through `git.ts` that fails is never
  taken for a file or a parent that is not there (koine/0.3/A05/T08 D2, DD-430), nor is one through
  `GitTree` (`atlas/ledger/import/tree.ts`: the plan's reads, and the import's; koine/0.3/A05/T09 D2,
  DD-453): `git.ts` asks `ls-tree` whether a path is there when `show` cannot read it and takes a
  commit's parents from `rev-list --parents` (a root commit lists none), so only a path not there or a
  root commit is undefined, and any other exit of git throws with the command, its exit code and its
  stderr; a record or ADR that `changes` lists and git does not give there (or, changed, on the first
  parent) throws too, and so does the effectivity table when a read of its pages fails (a page that is
  not there, or one without the 台账生效表 section, is still no table). A failed read stops the
  round at that commit with the alarm `git` (the table's and the plan's too, not `effectivity` or
  `plan-unknown`): nothing of the commit is written, `through` stays before it, and the next round reads
  it again; the import's mirror, which reads the table and the records through the same functions, stays
  before it as well, with its own alarm `git` (Import, `mirror.ts`). The hourly self-check, one at a time
  (an hour's that finds the last one still at work is that one) and with last plans of its own (`PlanSource.beside`):
  `recompute` computes each commit's events again, from the start with the primed carry, on the ledger as it was before that commit's first
  event (their ids carry the commit), keeping the projection and the pending claims as it goes over
  the events once (L8), and compares them with the ledger's; a difference is an alarm, and the
  project session registers a DD. The time of the last check is saved each time, also when it finds
  the same difference again (koine/0.3/A05/T10 D4, DD-454). A read of git that fails there, the plan's through `GitTree` included
  (koine/0.3/A05/T09 D3, DD-453), is no difference: the check
  (`check.notComputed`, problems empty) and the alarm `not-computed` (source `self-check`) say that
  the claims cannot be computed again from the start to `through`, with the commit and the reason,
  and the next hour computes them again. A difference is told as computed, not computed a second
  time first: it comes from reads that succeeded, which give it again. The import (koine/0.3/A05/T02) and the periodic review (D4) call
  the same functions, with the same plan and findings views: `views.ts` is their one wiring, which the
  agent (`ledger/agent/main.ts`) and the review (Periodic review, below) both take.
- After a stop (N3): `git` clears itself at the next good round, `unexpected` once the round gets past
  the commit or step it names (one that stays is a bug or a full disk: read its reason), the self-check's
  `not-computed` at its next good check. For `main-rewritten`,
  `state-lost` and `effectivity` the project session decides, and the agent is stopped while
  `reconcile.json` is changed: after a rewrite (or `state-lost` from one), `through` is set to the
  commit of the new main that the project session finds holds what was reconciled, with `marks` one
  entry of that commit and the ledger's last seq, `import.json` is deleted at the same time (the
  mirror rebuilds it from the ledger and the new main, Import, `mirror.ts`; the mirror stops on a
  rewrite with `main-rewritten` too; verification 1 N4 of koine/0.3/A05/T02), and a DD is registered for what the rewrite
  dropped (the hourly check goes on reporting the rewritten commits, which the DD names); for a table that does not read on a commit's first parent (a later commit cannot mend
  it), either an agent that reads it is installed, or `through` is set to that commit (its records
  not reconciled, a DD registered). The mirror meets that table first, on the commit that
  brings it, and holds the reconciler (its own alarm `effectivity`, DD-471): `reconcile.json` changed
  alone does not move it, an agent that reads the table does. Any other damaged state file can be deleted, `import.json` and
  `reconcile.json` together too: the mirror rebuilds its state from the ledger and main (Import,
  `mirror.ts`), and the reconciler then primes and rebuilds its own as above (review 1 M2 of
  koine/0.3/A05/T02). Within the window of the next item, `import.json` deleted in either case
  above is not rebuilt (DD-386).
- After an install that changes the importer's reading (DD-386, OD-D579): once the agent runs an
  importer that reads main otherwise than the one before it (that of koine/0.3/A05/T04 is one),
  and until the mirror has followed one new commit of main with it, a lost or deleted `import.json`
  is not rebuilt. The rebuild (Import, `mirror.ts`) computes the drafts of `through`, the last
  commit the mirror wrote, again with the new importer, while the old one wrote it, so the ledger
  lacks the facts the new reading brings and the mirror stops with `state-lost`, which holds the
  reconciler. So a reinstall keeps `import.json`, and after it the mirror first follows a new
  commit of main (it writes those facts there), before anything that may lose the state; a
  `state-lost` before then is the project session's to decide, as After a stop says. Once the
  mirror has followed a commit with the new importer, a lost `import.json` is rebuilt again
  (review 1 M1 and verification 1 of koine/0.3/A05/T04). The code is left as it is: a task that
  changes the importer's reading takes this window up, or refuses it, at its start (OD-D579).
- A close merged before the start whose criteria were not all effective (DD-224): judging it needs
  the ledger, which begins at the import, so the import lists such closes (record, merge commit,
  result) and the first start reads them into `held` after the prime (`imported`, the mirror's
  `held()`); it waits until the import is written (`stopped: import`). In the shadow period a task's
  effective criteria are those of both groups (the main group holds what the import and the mirror
  derived from git), so such a close is confirmed when a later record checks its last criteria. With
  the mirror, a commit is reconciled only once the mirror holds the one before it (`mirroredThrough`;
  `stopped: mirror`, no alarm), and the agent runs the two in turn until neither moves (`alternate`),
  so the main group read for a commit holds every commit before it, and a criterion a plan change
  reopened is not read as effective from a main group that has yet to mirror the reopen (review 1 M1
  of koine/0.3/A05/T02). So any stop of the mirror (an alarm: a commit it cannot decide, a refused
  event, `state-lost`, `main-rewritten`, `plan-unknown`, `answers-unread`, `git`, `effectivity`,
  `unexpected`) holds the reconciler
  too, for every project, those read 台账 included; the agent's `status` shows the mirror's alarm
  beside the reconciler's state (`reconcile.mirror`; verification 1 N5).
- Known limits: the self-check starts from the primed carry in the state file (the import's held
  closes included), and does not walk main from the root again.

Tests: `tests/ledger/reconcile.test.ts` (a temporary main merged into with `--no-ff`, holding
koine's `metadata.md` and a `tracking.md` whose effectivity table the tests change by merges, the
agent's clone, the real agent writing into the in-memory stand-in of the server's ledger paths);
`tests/ledger/exec.test.ts` (`ledger/exec.ts` through each reading of git that uses it, with a script
in git's place, and what that started ended with it, at the limit and when the process ends).

### GitHub's events in the agent

The server's run table holds what GitHub says of pull requests, checks, reviews and the head of `main`
([deploy/README.md](deploy/README.md#githubs-events)). `ledger/inbound/` is the agent's side of it
(koine/0.4/A00/T00 D2, D3 and D6), in the agent's process when its config has `inbound`:

- `client.ts`: the two paths, with the ledger token. A client of its own: the agent's other one gives a request
  5 seconds and leaves the server alone for 30 after a failure, and that must not come from here to the sessions'
  writes, nor from them to here.
- `backfill.ts`: a webhook delivery that is lost is not sent again, and a repository may have no webhook. So every
  minute (`inbound.everySeconds`) the agent reads each repository of `inbound.repos` from the REST API and posts what
  it read, cut to the fields the server uses:

  | What | How far |
  |---|---|
  | the head of `main` | the newest commit |
  | pull requests | by their last change, back to the newest one of the last round (30 days at the first), and all that are open |
  | checks | of the head of `main`, and of each pull request followed: its head and, once merged, the commit it became; and of a commit once asked for, until its checks have ended and are stored: for 6 hours at most, the last 30 such commits, none of a fork's |
  | reviews, without the `PENDING` ones | of each pull request followed |

  Followed are the open pull requests and those closed since 30 minutes before the oldest of the times at which pull
  requests, checks and reviews were last read and stored (checks end after the merge, and an outage may be long): the 60
  of the repository's own changed last, and 10 from forks, since anyone can open those. A kind that was never read does
  not count (the checks of a private repository). When none was, it is 30 minutes before now, so what ended while the
  agent was not running comes by the webhook alone.
- **What it costs.** GitHub is asked with the `ETag` of its last answer. A `304` sends nothing to the server and is not
  counted in the token's 5,000 requests an hour. Every 10 minutes each path is asked once without it (6 to 10, by the
  repository's place in the list, so that not all come in one round): of two deliveries of one second the server may
  have kept the older one, and a `304` would not tell. A repository with 17 open pull requests takes about 40 to 60
  requests a round, so about 300 an hour that count, and a few hundred more for what changed; after a day in which
  nothing could be stored, about 1,100 an hour until it can. The limit is of the user, not of the token: the user's
  other tokens count too. `status` shows what is left.
- **What goes wrong** is in the answer to `status` (`inbound.backfill`), with since when, how many tries, and when it
  is tried again (30 seconds, doubling up to 10 minutes, or what GitHub asks for):

  | Where | What | What waits |
  |---|---|---|
  | `github` | the rate limit; the token refused (`401`) | every repository |
  | `server` | the server does not answer, or has not the path (an image from before) | every repository: nothing could be sent |
  | `repos.<name>.troubles.all` | GitHub does not answer; the server refuses its name, or more than 20 of its rows | that repository |
  | `repos.<name>.troubles.main`, `.pulls`, `.checks`, `.reviews` | GitHub refuses that kind (`403`: the token may not read it), or its list fails | that kind of that repository; without the list of pull requests, the checks and reviews of those last listed are still read |
  | `repos.<name>.troubles` under `commits/<commit>/check-runs` or `pulls/<number>/reviews` | that one fails | that one; after two in a row the others too, until the next round, which begins with them. As long as one fails, the pull requests closed since are followed too, up to the 60 and 10 above |
  | `repos.<name>.refused` | the last rows the server refused, how many and why | nothing: they are left out, and the others are stored |

  `repos.<name>.read` says when each of the four kinds was last read, every path of it, and stored; `last` counts the
  last round that ended. None of it is in the turn of the sessions' requests, or stops a round of the reconciler.
- When the run table's name is another one than before (the table was lost), or its cursor is behind the one the agent holds
  (its volume is an older copy), everything is read and sent again.
- `wake.ts`: with `reconcile.github`, the agent waits on the run table (`GET /api/inbound/wait`, 50 seconds at a
  time) and starts a round of the mirror and the reconciler at once when koine's `main` has a new head, when one of koine's
  own pull requests is closed without a merge, and once when the table is another one. The same event has the agent
  fetch main and read the plan and the records again (`followMain`; DD-546), so that a batch may be opened as soon as
  the record before it has merged, not up to `fetchMinutes` later. A pull request from a fork
  does not wake it, whatever is done to it; checks and reviews do not either. A wake that comes during a round, of either, is
  followed by one more. The first answer after the agent starts only tells where the table is.
  Nothing rests on it: the rounds by the timer go on. A wait that fails is asked again from the same cursor after 5
  seconds, doubling up to 5 minutes (`inbound.wake.trouble` in `status`).

Tests: `tests/ledger/inbound.test.ts` (each part against the real server and the test service's stand-in for
GitHub; its cases name the rows of `progress/data/koine-0.4/a00-t00-inbound-cases.tsv`) and
`inbound-service.test.ts` (the whole service: a signed delivery starts a round while the timer is an hour, and has main read again).

### Import

The import and the continuous mirror (koine's `metadata.md`, 宣称与证据键 (切换之前的记录), 发现
(导入), 编号与租约 (下限) and 三种模式; ADR-0076 decisions 11 and 13, ADR-0082 decisions 15–19;
koine/0.3/A05/T02 D1 and D2), in `ledger/import/`:

- `tree.ts`: one pinned commit of a koine clone (never a working tree), read with `git ls-tree`,
  `git cat-file --batch` (texts kept by blob id, so the mirror reads an unchanged record once) and
  `git grep`. A path `ls-tree` does not list is not there; one it lists and git does not read (its
  object gone, empty or without permission) throws a `GitReadError`, the error of `git.ts`, with the path
  and the blob, and nothing of it is kept, so the next read asks git again (koine/0.3/A05/T09 D2,
  DD-453): `cat-file --batch` answers `missing` for such a blob and exits 0. `git grep` leaves such a file
  out, exits 0 or 1 and says so on stderr only (`error: '<commit>:<path>': unable to read <blob>`), which
  throws too, so the floors of the numbers (`importer.ts`) are never computed with a file left out
  (DD-457). Only that line does: a `warning:`, or an `error:` about something git does without (an empty
  or damaged commit-graph, an alternate that is not there, a broken pack index left behind), is no failed
  read, and a grep without a match gives no lines. A blob whose content is damaged throws from both:
  `git grep` exits 128, and `cat-file --batch` exits 128 or answers `missing`, by where the damage is.
- `read.ts`: a status page's seven tables by the table spec of that commit's `metadata.md` (T08,
  T09, T54, T12, T13, T14 with its `### 已处置`), each row's cells as written and its typed columns;
  krepi's task rows from the head table of each milestone page (ADR-0066). The 下一步 tags and the
  sources the findings intro gives come from the extractor's own readings (`parseStatusPage`,
  `findingIntroSources`), so there is no second reading of a page. Each of the seven sections'
  intro (the lines between its heading and its first table or heading) is read as written, for the
  rendered page to write back (DD-241). Nothing else is read from prose or a note cell (共用判据 AT);
  the head, 下一步's text and the exception sections are not read.
- `importer.ts`: per project (those the overview links a stage page for), at the commit, the genesis
  facts (`shared/ledger/genesis.ts`: one per row of the seven tables, a BLOCKED task's stop or pause
  record, koine's two wait tags, the active slots, each prefix's floor, each section's intro as
  written, `section.intro`), each with its source line
  `koine@<commit>:<path>:<line>`; the replay of the stage's merged records with the reconciler's
  `decideMerge` (koine/0.3/A05/T01), every event `derived` with the id `im-<commit>-…`; the
  importer's own effective claims, only what no evidence key carries (the verification result of a
  task COMPLETE on the page whose close the replay did not confirm; ABSORBED and DEFERRED where no
  record's `absorbs` or `defers` does); the closes held at the commit (DD-224); and the candidate
  table (`project`, `subject`, `field`, `value`, `source`, `value_source`, `reason`). Findings take
  their state from the page, RESOLVED only where a record's `resolves` gives it (else OPEN and the
  candidate 等补记录); `未分级` for rows before `SEVERITY_FROM` without a grade prefix; the closed
  stages' findings with their old stage (`closed_stage`), as `closedStageReading` reads a project's
  row of the effectivity table at the same commit: koine's open table only (ADR-0082 decisions
  15–17), a project in 影子 or 已回退 its open table and the DEFERRED rows under 已处置 (OD-D554),
  none for 台账 or no row; `to_project`, `to_id` and `from_id` only
  from the values the project confirmed. Values no column or evidence key gives are `—` and a
  candidate (a stop's rule and until, a pause's decision, a wait's `on` and `until`, an open
  decision's tasks, any other wait). Relative links are rebased to the repository root (`/…`).
  The values a project confirms (`--confirmed`, `reconcile.confirmed`; `CONFIRMED_FIELDS`) are read
  at the next import and take the candidate's place: a finding's `to_project`, `to_id`, `from_id`
  and `origin`, a stop's `stop.rule` and `stop.until`, a pause's `pause.decision`, a wait's
  `wait.reason`, `wait.on`, `wait.until` and `wait.criteria`. A confirmed `wait.reason` makes the
  task's fact a `wait.set`, not a `task.stop`: in kosmo, kyto, krino and kamp a stop record may stand for a
  criterion's prerequisite (metadata.md, 等待原因), so their stop-derived BLOCKED rows get the
  candidate `wait.reason` saying so, for the line to confirm (review 1 M3). A confirmed value holds
  only while the page still says what it was confirmed for (verification 1 N2): a wait only with a
  reason `wait.set` writes (`written` in the spec, so not `not-in-slot`, `owner-pause` or
  `stopped`); a BLOCKED row's values (stop, pause, wait) only while the row reads BLOCKED and its
  latest stop or pause record is the one the confirmation names in its optional `record` column (the
  candidate's `value_source`; a pause stays a pause); a BLOCKED row with no such record, while it
  reads BLOCKED; a wait of an IN PROGRESS row (a short one: counterpart, merge, ci) only at the
  project's import commit: the mirror does not write it again, so its next import of the project
  removes it, and no such wait is carried to a cutover. The agent reads `reconcile.confirmed` once, at
  its start: a changed file takes effect after a restart. A decided row
  whose 记入 links do not hold where the replay found the decision recorded (T57's `recorded_in`)
  gets the candidate `recorded_in`: 等补记录 when no record's head lists it, OD-D287 when an earlier
  listing is where it is recorded (review 1 M5). A row PLANNED on the page whose start record merged
  (a reserved row idle again, SR) gets a candidate pointing at the reserved rows' finding, which the
  batch record registers, for koine/0.3/A03/T01 (review 1 M4). A task the importer closes is not also
  handed over as held (review 1 L1). With directories of answer files given (`answers.ts`), each
  decided `decision.row` the import writes takes its answer file's path in the project group's
  artifacts directory and the SHA-256 of all its bytes (`file`, `sha256`: T57's `answer_file` and
  `sha256`) where one file names it or the latest of several is certain; given none, no file is read
  and no row takes them (OD-D389).
- `answers.ts` (koine/0.3/A05/T03 D1; OD-D375, OD-D381, OD-D389; koine's `metadata.md`, 负责人的回答
  文件; the reading row by row in koine's `progress/data/koine-0.3/a05-t03-d1.tsv`): the owner's
  answer files, which are not in git. Only the directories given are read, each this level only or
  recursively, in the order given; a path met through two of them is read once, through the first;
  symbolic links are not followed. They are read asynchronously, one entry after the other (DD-469): the mirror reads
  them all again at each commit it follows, tens of thousands of directories in practice, and a synchronous reading
  kept the sessions, the reconciler and the export waiting for minutes; what the mirror then writes is computed in its
  turn, on the ledger as it is after the reading. A file is read when its name is `owner-answers-*.json` and does not
  end in `.v<n>.json`, and it is a regular file of at most 1 MiB (`MAX_ANSWER_BYTES`; the largest given
  now is about 15 KB): it is checked with `lstat` and opened without following a link or waiting on a
  FIFO, and checked again once open. A directory that does not list, and an entry so named that is not
  read, do not stop the reading: each is a row of `answer-files.tsv` (no SHA-256, `conforming` no, the
  `reason` why: `unreadable: <code>` such as `EACCES`, a symbolic link, a newline in the name, not a
  regular file, larger than the limit; a directory's path ends in `/`) and counts in the summary's
  `unread`. Each of these but a symbolic link may hold an answer the import cannot see, so a decision
  that would be `filled` or `latest` from files one of which was read through the same directory given
  is `undecidable` instead (its reason names that directory): the file read may not be the latest. A
  decision answered only by such an entry stays `no-file`, and one whose files were read through other
  directories given only is filled as before; make every directory given and each directory under a
  recursive one listable (deploy/README.md, deployment item 10). Each file is classified, in this
  order: an original koine/0.3/C00/T05 converted (its SHA-256 is a `source_sha256` of
  `progress/data/koine-0.3/c00-t05-converted.tsv`, read at the commit) is `converted-source` and names
  nothing; an `answer_id` of that manifest must have its row's `output_sha256`, wherever the file lies
  (else `sha-mismatch`), and of the files that have it the one at
  `doc-governance-2026-11-17/koine-03/answer-files/converted/<output>` counts, the rest `duplicate` as
  below; other files with the same `answer_id` and the same bytes count once (the first directory
  given, then the smallest path), the rest `duplicate`, and with different bytes, the id not in the
  manifest, all are `conflict`; last, whether it keeps the key table (required keys, `number` a list
  or `-`, each answer's `header`, `question`, `options` and `answer`, each option's `label` and
  `description`; `原文无` only in a converted file, one whose `source` has `path`, `locator` and `sha256`,
  none empty: DD-541), its `reason` naming every key that does not (in
  `answers` with the question's and the option's place, from 1), joined by `; `. A file names the
  decided decisions among the ids of its `number` (a list, or a
  whole string in a file that does not conform). Each decided decision's result is the first that
  holds of `nonconforming` (a file that names it does not conform: it may be a later answer),
  `conflict`, `sha-mismatch`, `no-file`, `filled` (one file), `latest` (several, the latest certain)
  and `undecidable`; only `filled` and `latest` fill the two items. The latest of several (OD-D381):
  each `answered_before` read as an interval by what it writes (a second or a minute; short of the
  minute the span written, `13:0x` ten minutes, `14:xx` an hour; a date alone that day widened by a
  day on either side; `Z`, or Pacific time, `PST`, `PDT`, and `PT` or `America/Los_Angeles` by the
  rule since 2007, as the converted files write it: the hour the clocks go back, 01:00–01:59 on the
  first Sunday of November, reads as both of its hours, and a time in the hour they go forward,
  02:00–02:59 on the second Sunday of March, does not read); the one that starts last is the latest when it
  starts no earlier than every other ends, and one that does not read (`原文无`, prose after the time)
  makes the decision undecidable. Where a decision's questions were asked in several rounds, the
  latest round's file is filled and the others are listed (0.3's DD-286). The directories are
  checked first: each must be a directory in the artifacts directory (a path that cannot be searched
  says so, with its error). On a volume that tells case apart (this one, and CI's) another spelling is
  not that directory; on one that does not, another spelling is taken, and the reports write it as given.
- `write.ts`: the events against the ledger as it is: the facts that changed (a row gone is written
  again with `removed: true`; a floor only when it rose), the replay's events, the importer's claims
  the ledger lacks. A whole import (the import at the start, a project imported whole at a later
  commit, one cut short and written whole, and the command; `whole`) writes the findings' rows after
  the replay's events (DD-384; koine/0.3/A05/T07): an old record's `resolves`, `absorbs` or `defers`
  is then confirmed before the row exists and changes nothing, so a row not RESOLVED on the page
  keeps the page's state in the projection, as when the mirror writes a row the ledger lacks after
  the records were replayed (ADR-0082 decision 18); a row RESOLVED on the page has RESOLVED in its
  fact where a record's `resolves` gives it, else OPEN (等补记录), also where an old `absorbs` or `defers`
  lists it; and an old `rejects` changes no row's 承接任务. Before, the rows came first and the
  replay disposed of them. The events are the same, only their order differs; the mirror's commits
  keep the order (the facts that changed, then the commit's records), so a record merged after the
  import disposes of a row as before. Ids carry the commit and a digest of the content (`ig-` facts,
  `ic-` the importer's claims, `im-` the replay's events, which are `source: reconciler` and `derived`), so
  the same import again writes nothing. These three prefixes are where a recomputation of the ledger
  starts from git: koine/0.3/A05/T01's periodic review (D4) takes them as the import's, and computes
  only its own `rc-` events again, with the shadow period's union of the two groups in `decide.ts`
  (review 1 L7). A decided row's answer file is read outside git, so its two items are compared aside
  where the mirror's rebuild computes a commit again (`answersAside`, `asideId`).
- `render.ts`: the status page rendered from the ledger (the facts in the page's order, `after`; a
  task's work state the active-slot function's where the caller gives it, `RenderOptions.work`, else
  the projection's: the export's `render` takes T56's `work_state` from the `tasks.tsv` it wrote beside
  the page (`t56Work`), so an idle reserved row is PLANNED on both, DD-352, the rollback the
  function's on the plan at `--rev` (DD-356), while the import's comparison gives none; a task's
  result from the projection; the slots from the
  projection; each section's intro as imported, between its heading and its table, DD-241), its
  first line saying 由台账生成，非权威 and that the page in git is authoritative before the cutover and after a rollback, its links
  relative to `snapshot/<project>-<stage>/status.md`; an answer the owner signed is written as plain text,
  for no session has checked it (`plainText` of `ledger/cells.ts`); the export's `render`
  (`exportRenderer`, built in the agent's export view with its `recordedIn`). Once the project is
  switched (its cutover in main reads `cutover`), the findings and the decisions come from the
  projection (DD-240): an imported finding keeps its cells but those the ledger holds otherwise
  (state, date, source, grade and text, suggestion with its notes, assignees), in the table its
  state belongs to, and a finding the ledger registered on the stage is added; an
  imported open decision the ledger answered goes to 已决定, and one the ledger asked is added to its
  table; the texts are the events' (question, options, answer, the answer's day in
  America/Los_Angeles), 记入 links `recordedIn` (T57's recorded_in, else `—`). A project founded on the
  ledger (OD-D676) has no imported row: its page is written from its `cutover` on, with what the ledger
  registered; a project with neither imported facts nor a `cutover` has none. Given the stage's tasks
  (`RenderOptions.tasks`: the export's `render` reads the `tasks.tsv` it wrote beside the page,
  `t56Lines`, the tasks of the plan with events or not, cancelled ones with events among them; the
  rollback gives the plan's at `--rev`, cancelled ones left out), the milestone and task tables are
  derived too (koine/0.3/A05/T06 D3, 0.3's DD-408): each milestone row as the extractor derives a page's
  (T08, `derivedMilestone`), its note the milestone's name (main's plan's, `RenderOptions.milestone`, else
  the imported note's, `milestoneName`, else its ID; DD-418, Export above) and the counts of its tasks'
  states (`milestoneCounts`); one task row
  per task given, in the imported order, a task without an imported row after the last row of its
  milestone (on a split stage, on its milestone page), its work state and result as given, its note the
  criteria checked (`criteriaText`: three or more in a row as `Da–Db`), the batch with its phase (not for
  a COMPLETE task: T56 keeps a closed task's last phase) and a link to the last merged record (of the
  records the task's claims name, the one whose `record.merged` is last), joined by `；` (`未开工` for a
  PLANNED task with none of them, else `—`); no queue position.
  The export's page then has the head line `- 里程碑与任务由台账推出：…` (`DERIVED_MARK`); without the
  tasks (the plan view not injected, so no `tasks.tsv`) the two tables are the imported rows and the
  line is not written. The rows the ledger
  added or moved come after the imported ones, or before them in a table the page wrote newest first
  (krepi's 已决定). Before the cutover and after a rollback (已回退 reads as 影子) the page is
  authoritative and the rendered page is the page as imported, though the replayed records may
  already hold a finding otherwise (a record's `absorbs` the page has not followed; T61 shows the
  ledger's). The relative links resolve only where the page is put back in its place on main (a
  rollback, D5), not on the `ledger` branch, as a design decision (review 1 L3).
- `compare.ts`: the rendered page against the page, the seven tables' headers and rows; white space
  at a cell's ends and the columns' alignment, a relative link's target (both sides resolved to the
  root) and inline code's backticks are taken out first (OD-D285 question 2), and every difference
  left gets where it goes: the candidate for that value, or `unexplained`. It also lists T57's
  `recorded_in` against the 记入 cell's links; each such difference goes where the importer's
  `recorded_in` candidate says, for koine/0.3/C01/T00–T04 D1 to confirm (review 1 M5).
- `mirror.ts`: the agent runs it in turn with the reconciler, one commit at a time, until neither
  moves (`alternate`, `ledger/agent/main.ts`; review 1 M1). The first round
  imports the projects whose rows `reconcile.since` holds (影子), at that commit; then each commit of
  main up to the one the reconciler reached is imported again for the projects whose row on its first
  parent reads 影子 or 已回退 (a project whose row first appears on a commit, reading 影子, is imported
  whole there; 台账 is not mirrored, its records are the reconciler's). A project founded on the ledger, whose row first
  appears on a commit and reads 台账 there, with none on the first parent and no import before (OD-D676),
  has nothing to import: the state notes the commit as `founded` (beside `imported` and `last`), no event
  is written, no floor either, and the project's `cutover` names that commit; a founding taken back and
  merged again counts at the later commit. So a cutover pull request's merge is imported
  once more, with the numbers it registers in git, before the `cutover`, whose guard waits for it;
  its status page is the pointer page there, so for that project only the floors and the replay of
  the records are read, not the page's tables and intros, which stay as mirrored before (none
  `removed`, DD-264). A rollback pull request's merge (台账 on its first parent, 已回退 on itself) is
  read for that project too: the page it renders back, as the import reads it, writing what differs,
  so the rendered page does not stay at the cutover's facts; its records are the reconciler's, not
  replayed (`readHere`, DD-264). Both readings need the row's change and the page's change in one
  first-parent commit: the cutover and the rollback pull requests are merged with a merge commit or
  squashed, not rebased or fast-forwarded, where the two can land on different commits and one that
  reads the pointer page as the project's page writes its facts `removed` (DD-271, OD-D346;
  koine/0.3/C01/T00 writes the merge method into the cutover and rollback steps). A commit the plan
  view cannot answer holds the import or the mirror there (alarm, nothing written). It writes through
  the agent as the reconciler does (`runInternal`; DD-404): a commit is mirrored only once its events
  are all stored and read back, or skipped; the agent's `busy` (homelab unreachable, an event stored
  and not read back, or one left waiting in its queue) leaves the commit for a later round, and an
  event of the mirror's that waited in the queue and was refused when posted later is the mirror's
  alarm at its next round (its code; the reason saying it waited in the queue), then the commit
  computed again. A project whose row first appears, reading 影子, on a commit the mirror follows is imported
  whole there; cut short there (the agent's `busy`, or the agent stopped) before the mirror's state
  records it, it is written whole at a later round on the ledger as it is (`importDrafts`; the agent
  skips the events it holds) when the ledger holds facts of that project from that commit only (their
  `ig-` ids name it), as the import at the start is finished when cut short (below; until
  koine/0.3/A05/T06 batch 1, review 1 R1-1, that was the only import finished so), and facts of it
  imported at another commit stop the mirror with `state-lost`.
  Each commit it follows starts from a copy of the projection the agent keeps (`Kept`, handed to the
  computation by `write`; `cloneProjection`), not from a replay of the ledger (DD-242); without it
  (another spec) it replays. A section intro the page adds, changes or drops is written, written
  again or removed as a row is (DD-241).
  The answer files (`import.answers` of the agent's config) are read again at each commit imported
  or followed, so an answer file corrected since is written with the next commit followed. An entry
  of them that may hold an answer and is not read (`answers.ts`: a directory that does not list, a
  file that does not read) holds that commit with the alarm `answers-unread`, nothing of it written,
  so no fill is written from a file that may not be the latest; they are read again at the next round,
  and the alarm clears once the commit is written.
  A read of git that fails in a round (through `git.ts`, `tree.ts` or the plan's), at the first import and
  while a lost state is rebuilt too, stops the mirror before the commit with the alarm `git`, the commit
  and the error in it (koine/0.3/A05/T09 D4, DD-455): nothing of the commit is written, `through` stays,
  and the next round reads it again. As every alarm of the mirror it is logged once while it stands, is
  in `import.alarm` and `reconcile.mirror` of the agent's `status`, and clears when the mirror moves on a
  commit, or the import or the rebuilt state is written. An answer of `cat-file --batch` with fewer texts
  than it was asked for, or one cut short, is such a failed read too, whatever its exit code (DD-511).
  Any other error thrown in a round stops the mirror there with an alarm in the same way
  (koine/0.4/A00/T00 D4, DD-471): `effectivity` for an effectivity table that does not read (the
  reconciler's code: it reads the table of the commit's first parent, so the mirror meets a bad one first,
  on the commit that brings it), `unexpected` for the rest. One thrown while the agent sends the events may
  leave a part of them stored: the next round computes the commit again and the agent skips those. One of a
  state that did not save, the mirror being where the reconciler is, goes at the next round.
  Its state is `import.json` in the agent's state directory and the `import` of the agent's `status`.
  When the state is lost while the ledger holds the import's facts, it is rebuilt (review 1 M2),
  after checking that what the mirror wrote is whole (verification 1 N1). The same commit and the
  same answer files give the same import (the answer files are not in git; the held closes and the
  replay's carry do not read them), so `importAt(since)` gives the held closes again; `through` is the last commit of
  main after the start that an `ig-`, `im-` or `ic-` id names (a later commit that wrote nothing is
  mirrored again, writing nothing). With no such commit, the import at the start is written again
  on the ledger as it is (`importDrafts`; the ids are the same, and the agent skips the events it
  holds), so an import cut short (the agent stopped, a draft refused) is finished, and the state is
  the import's. Else the drafts of `through` are computed again on the ledger before its first event,
  as `recompute` reads a commit, and when the ledger lacks one (that commit written in part, the
  confirmed values changed since, or `through` written by the importer before an install that
  changed the reading, DD-386 under Reconciler) it stops with `state-lost` and rebuilds nothing;
  the project session decides. A decided row's two items from its answer file are not compared there, so an
  answer file corrected since does not stop it (koine/0.3/A05/T03 D1). Where the commit written in
  part lacks just an event that changed only those two items, the rebuild does not see it and does
  not stop: the next commit followed writes the row with the file as it is then. Else each project's
  `imported`, `last` and `founded` follow from the effectivity tables up to
  `through`, and `importAt(through)` gives the replay's carry there: from the root, every project
  imported read as 影子, which is the carry the mirror reached when no project was cut over, rolled
  back or moved to another stage in between (verification 1 N3; after one of these the rebuilt carry
  is that reading, not the mirror's, and may differ from it). After a rebuild the mirror may
  be one commit past the reconciler (a commit it wrote and the reconciler did not); the reconciler
  goes on then. A main rewritten under the last commit mirrored stops the mirror with
  `main-rewritten` (verification 1 N4).
- Known limits: a project whose row first appears, reading 影子, after the import is imported whole at that commit,
  but its held closes reach no reconciler, which reads `held` once at its first start
  (koine/0.3/C01/T00 D1 imports the five projects together; review 1 L5).
- Design decisions (设计定, reviewed with batch 1): a genesis fact named after an event kind
  (`slots.set`, `wait.set`, `task.stop`, `task.pause`) acts as that kind in the projection, and
  `decision.row` as a decision asked or answered, in both languages, so T60's first value, T57's
  imported rows, the guards and the work state read what was imported; the importer's finding claim
  cites the latest record whose head names the finding, else its first assignee's start record; the
  replay's events are the reconciler's (`source: reconciler`, `derived`); the plan view is the one of
  koine/0.3/A03/T01 at each commit replayed (`ledger/plan.ts`), in the agent and in the command; a
  start refused by its rule (开工时拒绝, which metadata.md lists among the importer's claims) writes no
  claim of the importer: the refusing task has taken itself off 承接任务 by the rule, so the page's
  assignee column, imported as written, is the result (review 1 L6).

```sh
npm run -s ledger:import -- --repo <koine clone> [--rev <commit>] [--project <key> …] --out <new dir> \
  [--confirmed <tsv>] [--answers <dir> …] [--answers-recursive <dir> …] [--artifacts <dir>]
```

The command (`ledger/import/main.ts`) does the import without a ledger: it writes, under `--out`,
`events.jsonl` (the events in order), `candidates.tsv`, `held.json`, `render/<project>-<stage>.md`
and `differences.tsv` (each difference with where it goes), and prints the summary (also
`summary.json`): the commit, the counts, and the SHA-256 of the script's files, of every page it read,
of the confirmed values when given (`given`), and of every file it wrote, the answer files' reading
(`answers`), with the atlas code's commit and whether its tree differs from it (`atlas`; review 1 L2).
`--answers <dir>` (this level only) and `--answers-recursive <dir>` give the directories of answer
files, each again for more and in any mix, in the order given (koine/0.3/A05/T03 D1); each is in the
project group's artifacts directory, relative to it or absolute (else exit 2). `--artifacts <dir>` is
that directory, by default the writing tool's (`artifacts/` beside the worktrees,
`ATLAS_LEDGER_WORKTREES` as it reads it). With directories it writes `answers.tsv` (each decided
decision: `project`, `decision`, `result`, `file`, `sha256`, `others`, `reason`; the cause and the
other files for `nonconforming`, `conflict` and `sha-mismatch`) and `answer-files.tsv` (each file
read, and each entry not read: `dir`, `path`, `sha256`, `conforming`, `copy`, `reason`, `answer_id`,
`number`), and
`answers` gives the directories and how each is read, the files, those that conform, the copies and
each project's count by result, with `unread` the rows of entries not read; without, it reads no
file, writes neither report, and `answers` says 未给目录 with every count 0 (OD-D389), the rest as
before. An entry not read is in the report, not an error: the exit code does not change for it. The replay reads the plan at each
commit it replays from the clone (`ledger/plan.ts`; the extractor bundle `--data` that stood in for it
is gone, koine/0.3/A03/T01). `--confirmed` is a TSV with the columns `subject`, `field` and
`value`, and optionally `record` (a BLOCKED row's stop or pause record; the agent reads the same from
`reconcile.confirmed`). Exit codes: 0 done, 1 the replay held (`hold` in the summary) or an error
that stopped the import (a commit or a page of the clone that does not read; nothing is written
then), 2 usage (an answer directory or the artifacts directory not one, or not searchable, with the
error), 3 a difference without a destination.

Tests: `tests/ledger/import.test.ts`, on the five projects' samples in `tests/fixtures/import/`
(status pages cut down from koine@b1769d4a, with synthetic rows added, and the records the replay
reads), committed into a
temporary repository; the mirror and the reconciler on a temporary main merged into with `--no-ff`.
`tests/ledger/answers.test.ts`, on the answer files of `tests/fixtures/answers/` (an artifacts
directory in miniature, each file named after the case it stands for).

### Periodic review

The periodic review (koine/0.3/A05/T01 D4; ADR-0076 decisions 3, 8 and 10; koine's `metadata.md`,
宣称与证据键 and 导出、对账与重建), in `ledger/review/`, is one command; the workflow
`.github/workflows/ledger-review.yml` runs it every 6 hours (and by hand, `workflow_dispatch`; it is
no required check), and the pusher runs it when `ledger` holds a new export, at most every 3 hours and
beside its updates of the site, which do not wait for it (0.3's DD-506), handing the last result to the
extractor each time (OD-D279 question 4; deploy/README.md, Pusher):

```sh
npm run -s ledger:review -- --repo <koine clone> [--main <rev>] [--ledger <rev>] [--refs <file>] \
  [--since <commit>] [--out <file>]
```

It reads main (default `refs/remotes/origin/main`: its tree and first-parent history) and the export
branch (default `refs/remotes/origin/ledger`, which is no export when it does not resolve; a `--ledger`
given that does not resolve is a usage error) of the clone,
and the remote's refs (`--refs`, the output of `git ls-remote`; default `git ls-remote origin` in the
clone): their names and the commits they name. `review.ts`:

1. Chain and signatures: the branch loads as the export loads it (`ledger/export/branch.ts`), then
   every event from seq 1 is verified as the export verifies it (`ledger/export/verify.ts`): the
   chain, its `expect`, and the signature with the key of main's `atlas/ledger/keys/` whose range holds its seq, so
   after a change of key the old events are verified with the old key. A branch that does not load, or
   with a file git does not read (the error names the path and the blob; koine/0.3/A05/T09 D2), is
   `ledger-review-branch`; the first event that fails, `ledger-review-chain` or
   `ledger-review-signature` (no key covering its seq included), the events after it unverified.
2. The projection replayed (设计定): each event's form under main's ledger spec, as the server checks
   its stored events at its start (`shared/ledger/validate.ts` with the chain keys;
   `ledger-review-form`, at most 50 listed), then the replay of all events into the shared projection,
   whose digest (the SHA-256 of its JCS text, as the rebuild gives it) is in the summary. Snapshot
   files are not compared: T58's `next` comes from the numbers the agent handed out and T56 from the
   plan the agent read, neither on main or the branch (the rebuild compares the projection too).
3. The claims computed again: from the import's commit (the one the ledger's first `ig-` or `ic-`
   event names, or `--since` for a ledger the import did not write) to HEAD.json's
   `reconciled_through`, each commit's reconciler events (`rc-`) computed again by `recompute`
   (Reconciler) and compared with those the export holds. The start's carry is the reconciler's prime
   (`primeCarry`) with the closes the import holds at its commit (`importAt`, DD-224, for the projects
   in 影子 or 已回退 there); the views are the agent's (`ledger/reconcile/views.ts`) at the effective
   day `SPEC_GATE_FROM`; the genesis events, the importer's claims and the mirror's events are applied
   as they are, so the recomputation starts from them (Import), and a backfill is read as the
   reconciler reads it (records.ts). Nothing to compute while `reconciled_through` is 0 or the
   import's commit. A difference, a `reconciled_through` off main's first-parent history or before the
   import, a ledger with reconciled commits but no import event, or a commit that cannot be computed
   again is the error `ledger-reconcile-mismatch` (the code `/quality` reads as 对账不符,
   koine/0.3/A05/T02). A read of git that fails in the clone, the plan's and the import's through
   `GitTree` included (koine/0.3/A05/T09 D3, DD-453), is one that cannot be computed again, never a
   difference: the error says the claims cannot be computed again, with the commit and why (a git
   command that failed, with its exit code and stderr; the Reconciler's reading, above;
   koine/0.3/A05/T08 D2).
4. Every reference re-read (`ledger-review-reread`): each `claim.confirm` and `record.merged` names
   a commit of main's first-parent history and a record that is there at that commit; a reconciler's
   confirmation (its own and the import's replay, `im-`) is carried by that record's YAML head, its
   claims read as if the record were new (the claimed checks among the head's, a count's numerators,
   since the confirmation carries the frozen denominator, a reopen within an entry of the head for the
   task, else the same values: of a finding the head names under two keys, `absorbs` and `resolves`, those
   under one of them, DD-525); an importer's claim (`ic-`) is what no evidence key carries, so its
   record is only found. Each genesis event's source `koine@<commit>:<path>:<line>` names a commit of
   that history, a file there and lines it has. One process reads them all (`git cat-file --batch`).
5. Unexpected branches and tags (设计定, DD-204, OD-D279 question 1): a branch is expected when it is
   main, ledger, a temporary branch of the merge queue main merges through (OD-D461; the pattern
   `MERGE_QUEUE_BRANCH`: `gh-readonly-queue/main/pr-<n>-<40 hex digits>`, and `refs/pull/<n>/head`
   is in the remote's refs; the prefix is GitHub's, the shape after it observed and checked in the
   trial run; for the queue's branches the residual check of ADR-0076 decision 8 takes this shape
   only), or its tip is the head of a pull request, open, merged or closed (`refs/pull/<n>/head` in
   the remote's refs); a tag when a checkpoint record of koine on main (`kind: checkpoint`, `tag`
   `koine@<name>` or `casxi-build@<name>`) names it; each other one is the warning
   `ledger-review-unexpected-ref`, which does not fail the run. Refs that cannot be listed are
   `ledger-review-refs`, and so are checkpoint records git does not read: no tag is judged then
   (koine/0.3/A05/T09 D3).
6. Moved tags (koine/0.4/A05/T01, 0.3's DD-238): the commit a tag names on the remote (an annotated tag's by
   its `^{}` line, a lightweight one's its own) starts with the one its checkpoint record gives (`commit`,
   `koine@<commit>` or `casxi-build@<commit>`, 7–40 hex digits); of a tag with several records (tagged
   again) the one merged last counts. Another commit is the warning `ledger-review-moved-tag`, at the
   record, which does not fail the run, as the refs of 5: someone has to look, the ledger is not wrong by
   it, and a tag made again reads so until its new record is merged. A record without `commit`, or with
   one of another form, says nothing of the tag.

Without the export branch (`ledger-review-no-export`), or without a key on main (no directory, or
`keys.tsv` with its header alone: `ledger-review-no-key`), every diagnostic is info and the run does
not fail (ADR-0076 decision 10): nothing is registered. A key directory that does not load is
`ledger-review-keys`, a ledger spec of main that cannot be built `ledger-review-spec`. The command
prints one line per diagnostic (`<level>: <code>: <message> (<path>:<line>)`, the path and line on the
branch for an event's) and the summary as one JSON line (`main`, `ledger`, `seq`, `reconciledThrough`,
`start`, `digest`, the counts, `infoOnly`, the levels and `ms`); `--out` writes the summary with the
diagnostics, the file the extractor reads (`--ledger-review`). Exit codes: 0 without an error
diagnostic, 1 with one (the workflow fails, and the project session registers a DD), 2 usage, 3 the
review could not run (a git failure); the pusher turns such a run into a result of one error
`ledger-review-failed` saying why, which the next upload carries (deploy/README.md, Pusher). The workflow
checks out main with its whole history (`fetch-depth: 0`, which brings `origin/ledger`) without keeping
credentials, lists the remote's refs with its read-only token, runs the command, and uploads the result
file as the run's artifact, a failed run's too (kept 90 days, or the repository's shorter limit); its
time limit is 30 minutes.

Tests: `tests/ledger/review.test.ts` (a temporary koine with a key directory; the reconciler writing
through the real agent into the stand-in of the server, its events written to a `ledger` branch as
the export writes them; the workflow file; the extractor's `--ledger-review` on the sample tree),
`tests/ledger/test-service.test.ts` (`--reconcile` and `--pulls`) and the pusher's
(`deploy/tests/test_pusher.py`).

### Reading the export

The extractor, the slice, the replay and the site read a switched project's current stage from the
export (koine's `metadata.md`, 台账, 导出、对账与重建 and 指向页; ADR-0076 decisions 8, 10 and 15;
koine/0.3/A05/T02 D3). With no project in 台账 or 已回退 nothing below changes the bundle.

- Which projects: the ledger effectivity table (T55, `docs/governance/tracking.md#台账生效表`) at the
  commit read (`extractor/lib/ledger-view.ts`), read by the one reader of the table
  (`ledger/agent/effectivity.ts` `effectivityRowsWith`, as the gate and the agent read it). 台账 is
  switched; 影子 and no row are read from the pages; 已回退 is the error `ledger-rolled-back`, and until
  koine#1693 is reverted its pages from the stage it switched at on are read by their columns only (work
  states, findings, 活动位数), nothing by their wording, so no 下一步 and no owner decision; the pages of
  the stages closed before the switch are read as before (Rollback, below). A table
  that does not read (a state or a stage it does not know) is the error `ledger-table-row` and every
  project is read from its pages; a row whose project is no project key, or a project's second row,
  is the same error and that project is read from its pages. Of a project's two rows the extractor
  keeps the first, the gate's `ledgerStages` the last 台账 one; both report the table, so the
  difference lasts only until the page is fixed (review 1 L7).
- Which export: the `ledger` branch of the koine repository the extractor reads, at its tip
  (`origin/ledger`, else `ledger`; `ATLAS_LEDGER_REF=<ref>` names another), loaded as the export
  loads it (`ledger/export/branch.ts`). Of a switched project only the directory of the stage the
  table names is read, `snapshot/<project>-<stage>/` (0.3's DD-214: an earlier stage's snapshots
  stay on the branch, and a commit whose table names that stage reads them; the stages it left,
  below): the rendered page `status.md`, `tasks.tsv` (T56), `decisions.tsv` (T57) and
  `findings.tsv` (T61) by their header names. The events are replayed with the shared projection for
  the criteria a claim leaves pending or rejected and for the cutover's stage, here as in the step
  台账引用 with the forms of `serverSpec` (`replayExport`, `ledger/spec-json.ts`): a worktree or a pull
  request that has not taken in main since a project was founded still reads a branch that holds that
  project's tasks. Errors:
  `ledger-export-missing` (no branch while a project is in 台账 or 已回退),
  `ledger-export-unreadable` (the branch is not what the export writes, or it lists one of the four
  files of a stage read and git cannot read it: the message and the source name the file; 0.3's
  DD-463); info `ledger-export-pending` (the branch lists no `status.md` of the stage: the
  instantiation of a switched project's new stage and what merges before the export writes it, the
  message naming the stage read beside it; or the founding pull request of a project founded on the
  ledger and what merges before its `cutover` is exported).
- The stages a switched project left, from the one it switched at to the one before the current
  (koine's `metadata.md`, 旧阶段的快照; koine/0.3/A04/T07 D2, OD-D641, 0.3's DD-461 and DD-378): the
  states of their tasks (`closedWork`) go to the queues and the dependency depth
  (`stage-queue-order`, `stage-queue-dependency`, `stage-depth`), and their decisions and findings
  are entities, so that a document or record that names one names something. Their pages are not
  judged. While the export has no page of the current stage, the latest earlier stage it has one of
  (from the cutover's on, `LedgerStage.prior`; without a `cutover` event no stage bounds it) is read
  from its directory, whatever the table of the first parent says. Every other one, and all of them
  once the export has the current stage's page, comes from the events: the states from the
  projection, the registers as those of the current stage (below), each entity's source the line of
  the event that registered it, `finding.open`, `decision.open` or the imported row. No directory of an earlier stage is read then. An export
  without a `cutover` event gives no earlier stage once it has the current stage's page (every
  switched project has the event).
- A project the table gives as 已回退 is read from its pages (their columns, above); of the export are
  read the events its active slots are worked out from, as 下一步 is not read, the stage of its last
  `cutover` event (`backSince`: its pages from that stage on are not read by their wording), and the
  low findings it took while in 台账 (`lowTaken`: a `finding.open` of main that is no correction, the
  projection's last grade 低), which `finding-severity` does not judge on them (koine/0.3/A04/T07 D3,
  0.3's DD-376). A low finding imported at the cutover, or registered in git after the rollback, is
  judged.
- The pages: a switched project's status pages from its cutover stage on are pointer pages, read
  only for their exception sections (版本检查点, 样件登记, whose samples are the current stage page's,
  pointer pages alike); the status rows come from the rendered page, whose sources are the branch
  commit and `snapshot/<project>-<stage>/status.md` (`sources/status.ts`), and nothing is read from
  the wording of a note, 下一步 or a paragraph beside a table. 活动位数 is the row of `slots.tsv` (T60),
  the rule's initial value without one. The rendered page is read as its status
  page writes it (`ledger-view.ts` `pageForm`; inventory no 75): the export writes its relative links
  relative to the snapshot (`../../progress/history/…`), the extractor rebases them to
  `progress/projects/<project>-<stage>.md` before it counts a status note's characters or resolves a
  link (a 记入 link to the page's own heading names the status page), and the replay reads it the same
  way; the sources stay the snapshot's. The stage checks run on the rendered
  page (`sources/stages.ts`, `stage-pages.ts`): a rendered split stage holds each milestone page's
  rows under the milestone's ID (`stage-page-row`); 下一步 is the ledger's and is not checked; the
  milestone rows are checked as a page's (T08: `stage-milestone-state`, `stage-milestone-note`), but
  against the T56 of the same export, not the plan of the commit read, which may have changed since
  the export wrote (koine/0.3/A05/T06 D3, 0.3's DD-408): a milestone's tasks are T56's rows whose ID
  less its last segment is the milestone's, with their `work_state` and `verdict`. These are errors
  on a page whose head has the line `- 里程碑与任务由台账推出：` (`derivedPage`), and info on one
  without it (an export before the line: the imported milestone rows); without `tasks.tsv` they are
  not checked, and a page with the line and no `tasks.tsv` beside it (no export writes one) is one
  info `stage-milestone-unchecked`. On a page with the line, the status row of a task the plan of
  the commit read does not define or has cancelled, which that `tasks.tsv` lists (of a milestone:
  lists a task of it), is info, not the error `stage-status-undefined` or `stage-status-cancelled`
  and the warning `join-status-unknown` (`ledger-view.ts` `exportGives`; koine/0.3/A05/T07 D5,
  0.3's DD-417 and DD-409): the export derived the page from the plan it read, which is newer than
  the commit read when a plan change added the task since (a local run on an older base, a rerun of
  an older commit's check), and its T56 lists a cancelled task while the ledger has events of it;
  it lists as well a task whose row the commit read deleted rather than cancelled while the ledger
  has events of it, and that row is info too.
  A row `tasks.tsv` does not list, a page without the line, the pages in git of a project not
  switched and the page a rollback renders back are judged as before. A reserved row is judged by
  T56's `slot` (not at all while the export writes no `tasks.tsv`). The progress overview's row of a
  switched project, and only of one, says `见台账` (`readme-state-value` otherwise), its first link
  still the pointer page.
- The registers (`sources/ledger-registers.ts`, koine/0.3/A02/T01 D3): the decisions and findings of
  every stage that is the ledger's come from the events, by the one function that gives the rows the
  export renders (`registerLines` of `ledger/import/render.ts`), so an entity shows a cell as the
  page does. A decision's question, options and tasks are those of `decision.open` (an imported row
  has no tasks: its 涉及任务 is text), its answer and day `decision.answer`'s, and what records it
  T57's `recorded_in`, the links of 记入 and the ADRs whose head `concludes` it. A finding's state,
  tasks and transfers are the projection's (T61), the tasks that declined it those of the confirmed
  claims' `rejects`; its 来源 gives the task, the PR and the record it links, and the batch is that of
  the record that registers it. 来源, 发现 and 建议归属 are texts. The source of an entity is its row on the
  stage's rendered page where that page is read, else the event's line. A finding that the page of a
  stage closed before the switch defines and T61 lists has T61's state and tasks (`fromExport`).
- The decisions that are in no register (`sources/stated-decisions.ts`): the numbers taken out of
  koine's registers by OD-D532 and OD-D534, from `progress/data/koine-0.3/od-d532-cleared.tsv`; and
  those the import found in use (`id.floor`) without a row, from the head of the record that
  `resolves` one, else of the ADR that `concludes` it; and those of its own project a founding record
  (`kind: founding`) `resolves`, which a project founded on the ledger decides before the ledger can hold
  them and registers under the same numbers after the merge (OD-D676): once registered they are the
  ledger's, as any other. A number not registered that any other record names, or a founding record of
  another project, is reported as before. They have no ledger mark.
- The gate's data files: a new data file's `id` names a finding or a decision the bundle defines or,
  of a switched project, one the export holds in `findings.tsv` (T61) or `decisions.tsv` (T57)
  (`spec-gate.ts` `definitionsOf` with `exportedIds`, read through `ledgerViewOf`; 0.3's DD-230): the
  pointer page has no register and the rendered page holds only the imported rows, so a finding or a
  decision the ledger took after the import is defined by the export alone.
- The join: a task of the stage read takes T56's `work_state` where T56 has a row of it (the
  active-slot function's, as the export writes it: an idle reserved row PLANNED, a started task out
  of the slots BLOCKED), over the rendered page's row and the projection (DD-352); what the export
  has no row of (a task a plan change added) and what is of a stage closed after the switch and not
  read beside the current one is the ledger's state
  when it has events of the task, else PLANNED, NOT RUN, without `join-status-missing`; the active
  slots are T56's `slot` (the function on the export's events where T56 is not written; no
  `JoinInput.ledgerSlots`), and only the stage checks judge a reserved row's (`reserved-next-step`), its
  state as the rendered page's row gives it. T56 is the export's reading at the branch head, so a commit
  read may be before or after its plan: a task the plan read has cancelled is CANCELLED and not counted,
  though the export lists it while the ledger has events of it (its `Task.ledger` stays; 0.3's DD-428),
  and a record T57's `recorded_in` names that the commit does not have is a `join-dangling-ref` at info
  (DD-429); `Version.ledger` names
  the export, `Task.ledger` T56's seq, start, slot and what the task waits for (`wait`, `wait_on`,
  `until`), `Finding.ledger` and `OwnerDecision.ledger` T61's and T57's seq, `Criterion.ledger` a
  pending or rejected claim; `Core.ledger` the branch, its HEAD.json and where each seq is.
- History (`timeline.ts`): from the commit whose table switches a project, its rendered page as the
  branch had it at each commit's time is one more tracked page; a stage closed while switched keeps
  its last rendered page, and a rollback drops it.
- The slice quotes a switched stage's status row, findings and decisions from the rendered page
  through git at the branch commit, and a finding or decision of a stage the project left from the
  event that registered it; the replay command reads them through the extractor and the
  slice.
- References: `台账#<seq>` and a pinned line of the export
  (`koine@<commit>:events/<UTC day>.jsonl:<line>`, `koine@<commit>:snapshot/<project>-<stage>/<file>:<line>`)
  are ledger references (`shared/ids.ts`, kind `ledger`), never a PR or a commit of main; the gate's
  bare `#N` rule does not report `台账#<seq>`.
- The site (`src/lib/ledger.ts`): each entity page marks its source, `台账#<seq>` linked to the line
  of the events file or the commit (`main@<commit>`); a criterion shows 待证 or 驳回 (with the claim's
  seq and reason) and a task 开工待证; ledger references link to the branch; a link whose text names
  a finding into the 发现登记 or 已处置 of a switched project's pointer page (any stage from the one it
  switched at, `Core.ledger.switched[].since`, to the current one) goes to the finding; on a
  closed koine stage's page the rows of the findings the ledger imported are marked 在台账. The
  links in the cells of a finding or a decision read from the ledger are written from the place of
  the status page of its stage (a finding's `version`, a decision's `ledger.stage`), not of its
  `src`, and are resolved from there (`cellSrc`); a step of its history links the status page the
  project had at that time (`statusPageAt`), at the step's commit. A step of a task or a milestone, in any
  project, links its status page as it was then (`rowPageAt`), which held its row until the project was switched to
  the ledger and has been a pointer page since: its version's status page, or the milestone's own
  page of the version once there was one, and before a page was archived where it stood until then. The links in
  the step's text are resolved from the same page (DD-543).
- `/quality`'s ledger group (`shared/ledger-quality.ts`, `extractor/ledger-quality.ts`), all info:
  对账不符 (`ledger-reconcile-mismatch`, the reconciler's self-check and periodic review of
  koine/0.3/A05/T01, which the pusher adds to the bundle; shown only); 被驳回的宣称
  (`ledger-claim-rejected`: each `claim.reject`); 待证过久而 PR 已关闭 (`ledger-claim-stale`: a claim
  pending `CLAIM_STALE_DAYS` days or more, rejected that late as its pull request closed without
  merging, the reconciler's reason read with `shared/ledger/reasons.ts`, which the reconciler writes it
  with; or still pending at the export time, its message saying the pull request may still be open:
  the extractor does not read GitHub, and the reconciler rejects the claim once it reads a close); 导出滞后 (`ledger-export-lag`: HEAD.json's
  `reconciled_through` is not the main commit the run stands on nor after it: a working tree's
  branch base, else the first parent of the commit read, which a pull request's test merge commit, a
  merge queue's merge commit or main's newest merge is not reconciled through yet); 影子差异
  (`ledger-shadow-diff`: each difference of the shadow report `ATLAS_SHADOW_REPORT=<file>` names,
  before any cutover too); 未关联的 PR (`ledger-pr-unlinked`: a PR merged after a cutover that
  changes that project's records and whose merge commit no claim confirms). The shadow report
  (koine/0.3/A05/T02 D4) is one JSON object (`ShadowReport` of `extractor/ledger-quality.ts`):
  `schema` 1, `day`, `commit` and `ledger` (the main and branch commits compared), `differences`
  (each `project`, `kind` entity, edge or next, `id`, and the two sides' values `page` and `export`)
  and `sha256` (`page`, `export`).

Tests: `tests/ledger/read-export.test.ts` (the view and the pages, on the importer's samples exported
through batch 1's importer and renderer, `tests/ledger/fixture-read.ts`), `read-export-page-form.test.ts`
(no 75), `read-export-sync.test.ts`
(the whole extractor, the slice and the ledger group of /quality; the stages a switched project left,
before and after the export writes the new one), `read-export-replay.test.ts` (the
replay command), `references.test.ts`, `tests/stages/ledger-read.test.ts`,
`tests/timeline/ledger.test.ts`, `tests/site/ledger.test.ts` and `e2e/ledger.spec.ts` (the fixture
bundle's kalyx 0.2 reads as switched).

The sample repositories of these tests, of the shadow comparison and of the rollback hold a pinned copy of
koine's rule page, `tests/fixtures/ledger/metadata.md` (koine@`a5d29ea6`, 0.3's DD-234), not the live
`docs/governance/metadata.md`: a number the live page gains would move the samples' floors, definitions
and diagnostics. Like `tests/fixtures/spec-gate/metadata.md` and `tests/fixtures/ledger/spec.json` it is
a frozen sample (护栏 8) and does not follow the rule page; the pull request whose cases need a newer
page re-pins it (copies the page at its base, names that commit in `fixture-read.ts` and here, and
updates what the cases read from it).

### The live channel

An open page follows the ledger and a few facts beside it without loading again (koine/0.4/A00/T01):

- The server's side is `GET /api/live` (`deploy/atlas_server/live.py`; the requests, answers and
  refusals: [deploy/README.md](deploy/README.md#server)). It holds a request for up to 25 seconds
  until there is something new.
- The page's side is `src/data/live.ts`: it loads the projection and the topics once from the top, applies
  the events that follow with `applyEvent`, and gives out one immutable snapshot per answer (`useLive()`:
  `phase`, `since`, `heard`, `build`, `stale`, `seq`, `hash`, `at`, `spec`, `projection`, `recent`, `part`,
  `topics`; an older snapshot never changes). `recent` is the last events, 500 at most, for what the
  projection does not keep (the event a fact comes from, a pending claim, a rejection): right after a load
  from the top the page asks for those before it, three times at most with an ordinary request between two;
  without them `recent` stays `null` and the page goes on. In an interruption `since` is when it was noticed
  and `heard` when the last answer came, which is from when the data is: hours before, for a page that was
  in the background. After an interruption it goes on from the last seq, after 1, 2, 5, 10, then 30 seconds;
  a request without an answer for 40 seconds counts as one, and so does a 404 once it has had an answer. In
  the background it asks nothing, but for the first load of a page opened there. It loads from the top again
  when the server says so, when an event does not continue the hash held, or when the server's version
  (`build`) changed; `stale` then says that the page itself is an older one. An expired login ends it, and
  the page stays; a 404 before any answer (a server without the path) ends it too. The module takes the
  network, the clock and the page's visibility as arguments; `src/data/live-site.ts` gives it the browser's
  and starts the site's one channel once `core.json` is in; [on a phone](#the-first-screen-of-a-phone) that begins
  with the board's `part` of the ledger, at once.
- What shows it: the strip in the top bar (`src/shell/LiveStrip.tsx`: the seq, that event's time, the commit
  of main the bundle was made from, and whether the channel is interrupted), the refresh button's mark,
  [the board of the overview](#the-board-of-the-overview), [the progress board](#the-progress-board),
  [the timeline and 待你决定](#the-timeline-and-待你决定),
  [the pages of a project and a version](#the-pages-of-a-project-and-a-version),
  [the page of a task](#the-page-of-a-task), [the open pull requests](#the-open-pull-requests) on `/prs` and
  [the owner's commands](#the-owners-commands). The other pages read the bundle alone, which an open page [replaces by itself](#the-bundle-of-an-open-page).
- A topic is a fact outside the ledger with a current value and no history. To add one, publish it on the
  server (`hub.publish`, deploy/README.md) and read it with `useLive().topics.<name>`, or outside React with
  `onTopic(live, '<name>', …)`, as `live-site.ts` hands `status` to `src/data/pusher.ts` and `src/data/update.ts`;
  neither side of the channel changes.
- `vite dev` and `vite preview` hold the same requests with no ledger and no topics (`vite.config.ts`), so
  the e2e tests always run beside a waiting request: a spec waits with `quiet(page)` of `e2e/quiet.ts`,
  since Playwright's `networkidle` never comes.

`npm run -s live:bench -- --dir <new dir> [--site <built site>] [--data <bundle>] [--count <n>] [--seed <n>] [--pages | --stage <sessions> | --ask <sessions>]`
(`ledger/live-bench.ts`, after `npm run build`, through the heavy-jobs lock) reads how long an event takes:
the test service serves the built site, headless Chromium opens it, `--count` events (default 60) go
through the agent's socket at uneven intervals set by the seed, and each is timed from before the write until
the top bar shows its seq. It prints p50, p95 and the maximum (also `<dir>/live-bench.json`, with every
event), and compares the bar with that of a page loaded at the end. `--dir` is new and at most 90 bytes long.
It needs a temporary PostgreSQL ([Local PostgreSQL](#local-postgresql)), the native module and Playwright's
Chromium. With `--pages` the overview, a project page and a version page are open at the same time, the events are the
rounds of review of one task, and each is timed until the task's row on that page says its round: p50, p95, the maximum
and the number of events that did not arrive, for each page. The task is the first in the queue without a record, in a
stage the bundle has as switched; the ledger is the test service's own.

With `--stage <sessions>` what is timed is a [report](#how-far-a-sessions-batch-is) of a session's, from before its `stage` is called until the task's card on the open board says that phase, or, where it says so already (a round's agents are back), until the page's bar has the event's seq. One, two or three sessions report in the
same time, `--count` times each, every one with a task, a worktree and a channel server of its own, which are the real ones with the program that writes the event; the bench stands for Claude Code and the launcher, and
needs `npm ci` in `launcher/` too. The figures are of all, of the time that all sessions share (`together`) and of each, and it exits 1 where a report did not arrive or p95 is over 10 seconds. `--count` is at most the 60 that a session may report in an
hour; fifty of each of two sessions take about four minutes. Not in it are the way to homelab, for the ledger and the site are on this machine; what a page spends on a ledger that is long, for this one begins empty;
and the reading of koine's own plans, for there is one small page.

With `--ask <sessions>` (`ledger/ask-bench.ts`; koine/0.4/A02/T03, case 2) it is a [question](#questions-of-a-session-to-the-owner) of a session's, from before its `ask` is called until 现在等你的 on an open 待你决定 has its number. It needs what `--stage` needs; what the launcher does of a
question is its own code, with its half second between two rounds. Up to nine sessions ask `--count` times each, and go on with another task after eight, for no more may wait for an answer. It exits 1 where a question is not there or p95 is over 10 seconds; `told` is how long the sessions waited for their
numbers. The reading of the criterion, 100 questions by five sessions at the same time, takes some minutes:

```sh
npm run -s live:bench -- --dir <new dir> --ask 5 --count 20
```

Tests: `tests/site/live.test.ts` (every transition, on a clock of its own), `tests/ledger/live.test.ts`
(against the atlas server on the loopback: a page cut off three times and a page loaded at the end hold the
same state, that of the sample), `tests/site/pusher-status.test.ts`, `e2e/live.spec.ts` and
`deploy/tests/test_live.py` (the server's side).

### The bundle of an open page

An open page goes over to each new bundle by itself (koine/0.4/A00/T03 D4), and its reader stays where he is:

- `src/data/update.ts` follows the topic `status`, which names the server's bundle by the SHA-256 of its manifest. When that
  is another than the page's, the page takes the manifest, and of the files it holds those that are others in it: by the
  [patches](deploy/README.md#the-patch-of-a-file) from what it has on (`src/data/patch.ts`), else whole. When all
  are there they take the place of the old ones in one step (`show` in `src/data/bundle.ts`), and the hooks of
  `src/data/hooks.ts` give the new values; an entity that a patch leaves as it was is the same object as before.
- What the page loads first it asks for without a name, as the server has it. Once it has gone over to a bundle, it asks for whatever
  it loads later by the SHA-256 in that one's manifest (`src/data/read.ts`), so that all it holds is of one bundle. When the
  server no longer keeps that one, the page goes over to the one there is first.
- Where anything fails, or a file is not there within 120 seconds, the page stays as it was, and the mark of the refresh button
  says that there is newer data. It is tried again after 5 and after 30 seconds, then when the next status comes or the page
  is in front again. In the background a page waits. A file that could not be had is loaded again once the page has gone over,
  for those who still want it.
- A page whose own code is older than the server's (`stale`) does not go over, nor one at a server that does not name its bundle:
  the refresh button loads those anew.
- So a page's data may change under any view. An effect that scrolls, fits a graph to its frame or fills in a form goes by what the
  reader opened and not by the data; and what a module keeps of the bundle it keeps by the object it was made of (a `WeakMap`),
  as `useAtlas()` gives another one after each change. A text stays as it is drawn until React has made the new one in pieces
  (`src/components/markdown/MarkdownView.tsx`), as all links and references of a long one are worked out anew.
- The search's index is of one atlas (`src/data/search.ts`). When there is another, the index is given up with its worker,
  and a query that still waits is answered at once with the entities it names; the palette then has an index made of the new
  atlas, whose worker asks for the text by the names of the same bundle.

Tests: `tests/site/patch.test.ts` (400 random changes, each against the server's own patch, and patches that are not right),
`tests/site/update.test.ts` (each way it can go, with an older page and an older server), `tests/site/search-release.test.ts`,
`e2e/update.spec.ts` (what a reader has in front of him while the data changes), and between main's last merges
`npm run -s incremental -- --session` (Use, above).

### The first screen of a phone

Where a phone opens the overview or the board as it is now, the site begins with little (koine/0.4/A01/T02 D4): the file
`docs/board.json` for `core.json`, and `GET /api/live?view=board` for the whole ledger. Compressed the two are some 60 KB,
where the whole is about 7 MB. Whether it does is asked once, at the start (`beginsSmall` in `src/data/bundle.ts`): the
width that has the bottom bar, the path `/` or `/board`, no `?asof=`.

- `docs/board.json` is a `Core` with fewer entities and fewer fields of each, made of the `core.json` of the same bundle by
  `extractor/board-file.ts`, whose head says what is in it. It grows with the tasks that are not finished, whose budget and
  criteria the next step is worked out from; a finished one is a title. It has no finding, so that a rejected disposition of
  one is said among the alerts without a link until the whole is in. Nor has it all that the conditions of a next step rest
  on: what 待你决定 opens says so, with a link to the task's page. At the same commits it is the same on another day but
  for `generatedAt`: which tasks were closed today the page says, and the file has those of the 48 hours before the last one
  that was closed. No text shard, though it lies beside them. Of the versions that are not in it, those that are over, it has five
  numbers, their task counts summed (`others`, koine/0.4/A01/T03): with them 总计完成 is the number the whole gives. A file made before
  that has none, and the figure is then left out.
- The answer of `view=board` has of the projection what the board and the overview read, and the last events with it
  ([deploy/README.md](deploy/README.md#server)). The events that follow come whole and are applied to that part as to the
  whole, but for one that opens a finding again which the part leaves out for being settled (`finding.reopen`, a corrected
  `finding.open`): the page then loads the part again.
- The board says all it says from the whole. The overview has the strip, 合计, 待你决定, 现在在做的 and the project cards, these
  without the next checkpoint and the last changes; what the whole alone can say is not drawn as 0: in its place stands what is
  missing, with the button 显示其余内容. The first screen is drawn once: it waits for the first answer of the channel, four
  seconds at most.
- The whole of both is loaded when another page, the search or 截至 is opened, the button is pressed or the window gets
  the width of a desktop, and then stays. Until it is in, the overview and the board stay as they are. Every other page is
  drawn when the bundle is in, and has the ledger when the whole of that is: the part would tell it that there are no findings
  (`loadWhole` and `WithoutPart` in `src/data/live-site.ts`, `src/shell/DataGate.tsx`). The bars around the page and 待你决定
  itself go by the part meanwhile, so that where the whole cannot be had the strip has a later seq than the page.
- Where one half cannot be had (a bundle without the file, one of another `schema`, a file that cannot be read, a server that
  answers `400`), the page loads the whole of both. An expired login goes to the login page as ever.

Tests: `tests/site/board-part.test.ts` (the board, the columns, the figures and the alerts are the same from the little as from the
whole, wherever in the ledger a page began), `tests/site/small-start.test.ts` (when it begins so, and each half that cannot be had),
`tests/site/live.test.ts` (the part, and the change to the whole), `tests/join/fixture-bundle.test.ts`,
`deploy/tests/test_live.py` and `e2e/phone.spec.ts` (what is asked for and how much it is).

### The board of the overview

The overview (`/`) says at its top what is wrong now, how much there is of what, what waits for the owner and where each task in
hand stands (koine/0.4/A01/T00, koine/0.4/A01/T03; how it is laid out is in [docs/design.md](docs/design.md#the-overview)).
`src/board/` works it out in the browser, in pure functions of the bundle and the channel's snapshot; nothing of it is written
by hand or read from a text, a title or a narrative cell.

| What | From |
| --- | --- |
| a task's state, batch, phase and round, what it waits for, the open decisions | the projection |
| N of 批 k/N, the queue, dependencies, criteria, titles | the bundle: the records' `batches` (`plan.ts`, the same plan as `ledger/plan.ts`), the task rows |
| the next step: start, open a batch, close, pass a gate, unblock | `nextSteps` of `shared/ledger/next.ts` on the two above |
| pull requests and checks; whether the Mac is there | the topics `github` and `mac` ([deploy/README.md](deploy/README.md#server)) |
| `台账#seq` of a card, rejected claims, the question of a decision the bundle does not have yet | `recent` |
| updates that fail, an export that lags | the topic `status`, the bundle's diagnostic `ledger-export-lag` |
| which session works on a task; an account whose quota cannot be read | the topic `sessions` |

- `board(atlas, live)` (`board.ts`) gives the cards of 待你决定 and, by project, a row for each task in progress
  and the pull requests of no task; `alertsOf` (`alerts.ts`) the strip at the top (two lines shown, the
  others behind a button), with what it cannot tell; `liveAtlas` (`live-atlas.ts`) the bundle with the
  projection's task states and what follows from them: the counts of versions, milestones and checkpoints,
  and a milestone's own state.
- The figures of 合计 (`totalsOf`, `totals.ts`), the rows of 现在在做的 (`nowOf`, `now.ts`) and the counts on the project cards are
  all counted off the columns of [the progress board](#the-progress-board), which the page works out once: 在做 is 进行中 and 等你
  together, 在走 and 等你 its two parts, 阻塞 and 可开工 their columns. So a task that is blocked and has not begun is in no figure but
  还不能开工 of its card, as on the board. The counts of a card (`cardCounts`) are of the project's current version, as its bar is,
  and with the ledger together all its tasks: 等发现, where there is one, is a reserved row that has begun and has no finding to
  do, which stands in no column. What the project has in hand or blocked of another version is beside them, as 别的版本在做 and
  别的版本阻塞. 等核对的完成 are the tasks with a tick or a close that is claimed and not judged: by task, since a record of one often
  claims both. 未处置的发现 is the ledger's count where there is one; the list it leads to is the bundle's and may differ by the few
  of the last minutes, which the cell says.
- What comes next (`nextText`) is, for a batch that goes on, one sentence for each of the eight phases (`AFTER`), unless it is
  to stop or its close is claimed already, for a task that stands still until when, and else the next step as the page of the
  task has it. For how long a task is in its step is the time of the event that began it, where that is among the last 500,
  and is left out where not. The figure of the budget is as old as the last record merged, and the page says so.
- An account whose quota cannot be read is told of among what is wrong when its sign-in ran out, its reading cannot be used or is
  too old, one line for each account; not when nobody is signed in to it, nor while the Mac is silent, which is one alert already.
- `todosOf(atlas, live)` (`todo.ts`, koine/0.4/A01/T03 D3) makes the one list of 待你决定 of the cards: `mine`, what the owner
  himself has to do, `lead`, what the project's session does without him, `later`, the questions that can wait. `owing` is how
  many are in `mine`, the one number of every page: beside the title, on 待你决定 in the sidebar and in a phone's bottom bar
  (`src/shell/Waiting.tsx`, dark on yellow; not for 0), and by the same list the column 等你 of the board. Without a ledger
  to read there is no number, which would say that nothing waits; the board has — for 可开工 and 等你 then, and the
  overview's 在做 says 在走 alone.
- A question holds up a task it names once that is in hand, from the claim of its start on, though the record of that is not merged
  (`going` of `board()`); one that names only tasks not begun can wait. Not one that the session of a task has asked itself
  (`askerOf`; koine/0.4/A02/T03): that session waits, whether its start is in the ledger yet or not, until the task is closed or
  cancelled. Only the event says who has asked: where the page does not hold it, as in the little that a phone begins with, the
  question is among those that can wait.
- In `mine` a thing is of one of three kinds: 授权, a merge to approve or an operation a session wants to do; 处置, a stopped
  task or a session that stands still without one; 回答, a question of the ledger or of a session. The sessions are those that
  stand at a prompt in the app (`prompts.ts`) or, with no task, are blocked; what the ledger and a session both say of one
  task is one thing. The longest is first, and before it what began before the events the page holds, 等了 … 以上.
- The page 待你决定 and the questions of the page 命令 have those of a project together, and of these those of a task, each group where the one of it stands that has waited longest (`together` in `todo.ts`; koine/0.4/A02/T03). A question that a task's own session has asked says so (`askerOf` in `steps.ts`).
- A session that begins to ask writes no event of the ledger. The row of its task then waits for the owner (`whomNow`), and
  with it the column of the board, the dot of the milestone, the number and the page of the task.
- The overview shows the first three, one more beside one that is open, and what else there is as a line of numbers;
  [the page 待你决定](#the-timeline-and-待你决定) has all of them.
- Whom a task waits for is worked out once (`whom`) and said in the same words on the overview, the board and the task's
  page. One whose next step is to open a batch or to close waits for the project's session, 在等项目会话: 在等你 is said only
  where the owner has to act (DD-575). One in review waits for the agents until they have answered (`edge`), then for its
  session; where the last events do not have that answer it still waits for the agents. `/sessions` says whom a *session*
  waits for, and has a rule of its own.
- The cards stand in four groups (`askGroup`): what holds up work in progress (a merge to approve, a stopped
  task, a question that names a task in hand or that one waits for, or that a task's session has asked); a gate to pass, a
  task to close; a batch to open, a task to start; the other questions, 要你回答（不急）, as they were asked. The first is `mine`, the next two are `lead`, for the
  project's session does these (DD-575), the last is `later`.
- A rejected claim is said with the reconciler's reason. One disposition is left out (DD-587): of a finding that is settled
  already, by whichever disposition, rejected because the finding is not assigned to the task (`not-assigned`). Nothing is
  left to put right there; while the finding is open or deferred, and for any other reason, the alert stands.
- A batch whose review started a round past its limit (`write-stop`, [Active slots and the next
  step](#active-slots-and-the-next-step)) has 超过上限 after its phase.
- A task is in progress from its effective start to its close. One with a single record is too once its
  first batch is open, though its start stays pending until that record closes it (ADR-0083 decision 4), and the
  counts have it in progress, where the ledger's own state stays PLANNED.
- Two cards may be about one task: a batch in `awaiting-owner` has its card also where an open decision
  names the task, since nothing says whether the decision asks about that merge.
- Without `recent` no task is said to be one to close: whether its close is claimed already only the events
  tell.
- The strip says in small print what is neither wrong nor known to be right: a source not read, a main of
  which checks were cancelled or none has run, how far back rejections are looked for. Of the events only
  those of the main group are read; what a project in shadow mode tries is not shown.
- A pull request belongs to a task the ledger has in three cases only: the task waits for it (the `on` of its wait), its
  branch in koine's repository carries the task's number in the fixed form, or a session whose title says the task opened it
  (`openedBy` in `src/board/github.ts`; the Mac's collector tells it, [deploy/README.md](deploy/README.md#the-pull-requests-of-a-session)).
  The last is what the components have, whose branches do not say a task; a session that writes a task's proofs counts, one that leads a
  project does not. Where the three say different tasks it is with each. Any other is listed on the project's page and on `/prs`, not guessed;
  so it is for a project that is not switched. Where the sessions are not heard of, or an older collector does not tell what they opened, the
  first two are all there is, and 没找到对应的 PR says no more than that none was found. A task's page then names the open ones of its
  project that belong to no task, with a link to each and to `/prs`.
- Two things are as old as the bundle: a record merged just now counts in 批 k/N, and in whether the next
  batch can open, only once the next bundle is in. Until then the row says 等数据更新.
- A project that is not switched has no phases: its open decisions and its tasks in progress come from the
  bundle, and their rows say so. Without the channel, or with no ledger behind it, every project reads as the
  bundle has it, and 待你决定 says so.
- After an interruption the last state read stays, with the time of the last answer. On a past day (`?asof=`) only the figures and
  the cards of that day are shown, from the bundle.

Tests: `tests/site/board.test.ts` (each kind of card, each cell of a row, on `tests/fixtures/board/sample.ts`),
`tests/site/totals.test.ts` (the figures, the rows and the board are one count, whatever event comes; the eight sentences),
`tests/site/todo.test.ts` (the list, what is behind each thing, a session that begins to ask), `tests/site/board-alerts.test.ts` (each kind of alert, its end, and what is not known), `tests/ledger/board-plan.test.ts`
(the plan read from the bundle equals the one the ledger's writer reads from the files), `e2e/board.spec.ts`
(the page, with the answers of `/api/live` given by the case) and `deploy/tests/test_signals.py` (the two topics).

### The progress board

`/board` (进度看板, koine/0.4/A01/T02) has a row for each project in progress and five columns. A task stands in the first
of these that holds, and in no other; the page has the columns in another order, 可开工 first and 今日完成 last.

| Column | When | From |
| --- | --- | --- |
| 今日完成 | it was closed today, in Los Angeles | the merge of its closing record in the bundle; until the bundle has it, the event that confirmed the close |
| 等你 | it is on the owner's list (`todosOf`): an open decision holds it up, it waits for his decision, it is stopped, its batch is in `awaiting-owner`, or a session of it stands at a prompt in the app; also while he has paused it himself, which is not on the list | [待你决定](#the-board-of-the-overview) and its row on the overview |
| 阻塞 | it has begun and is BLOCKED | the projection |
| 进行中 | it has begun, or its start waits for the merge of the record; one that waits so stands in 等你 where an open question names it | the same |
| 可开工 | its next step is `start` or `start-reserved` | `nextSteps` |

- `columnsOf(atlas, live, now)` (`src/board/columns.ts`) works the columns out, `src/views/board/BoardView.tsx` shows them:
  from 1,200 px on a table, in whose cells the tasks stand under each other with a line between, and of more than three the
  first two (`firstOf`). Below that a block for each project, 等你 first, with a label before each task that says its state; a
  project in which nothing waits for the owner and nothing is blocked is one line with its counts until the reader opens it
  (one whose ledger is not read is not: it cannot be told), and of more than two tasks that can begin one is shown.
- In the table a dot before the phase says the state in colour: 在走, 等你, 等别处 (its wait names something), 阻塞. The legend
  above has the words.
- 批 k/N is as in the row of the overview. The budget, `PR 2/≤3`, `批 1/≤4` or `≤3 PR` (`budget.ts`), is the first clause of the
  plan's cell and the figure of the last record that has one, and so as old as the bundle. A task that has not begun has the
  limit alone, one that is done the figure of its closing record, once the bundle has that.
- The checks of a pull request are a tick with 20/20 once all have passed, until then small squares, 12 at most (`squaresOf` in
  `github.ts`, `src/components/CiSquares.tsx`): by share, but one at the least for each kind there is, so that a single failure
  among many is seen; beside them 18/20 and the name of what failed. The kinds differ in shape too, and the whole is in words
  for who does not see them.
- A task says nothing of pull requests where it has none, as before its first; where they cannot be read it says
  PR：没有读数.
- What has not begun and cannot begin yet is not on the board. The end of each row says how many there are, and how many of
  them wait for an answer of the owner's, with a link to the list of tasks.
- **Which session works on a task** is read from the names of the sessions the Mac reports, as on
  [their page](#the-page-of-sessions-and-usage): an event of the ledger does not say it, since the project's session writes
  most of them. With every account read and none of that name it says who leads the stage, 项目会话 Krepi 0.1, or
  没有自己的会话 where nobody does; with an account that did not answer, or without the topic, 没有读数. A task that can begin has the line only where there is such a
  session, one that was closed today has none.
- A project that is not switched has 进行中 and 阻塞 from the bundle's states and 今日完成 from the closing records, and says
  that neither the phases nor what can begin are to be seen. So does every project without a ledger to read.
- The board is of now. On a past day (`?asof=`) it says so and stays as it is.

Tests: `tests/site/columns.test.ts` (a task for each column, the order they are tried in, one task led through all five by
events, the turn of the day, the sessions; on `tests/fixtures/board/columns-sample.ts`) and `e2e/progress-board.spec.ts`
(the page at both sizes, a card that changes its column without a reload, a page left open past midnight).

### The timeline and 待你决定

Between two bundles the feed of `/timeline` has what the live channel brings (koine/0.4/A01/T02 D2). `src/board/happenings.ts`
gives those events and `src/views/timeline/LiveFeed.tsx` lists them with the bundle's:

| From | What | Time |
| --- | --- | --- |
| `recent`, always | a batch opened, its phases as one row that unfolds, a stop, a pause and their ends, a wait set and cleared, a claim rejected | the event's `at` |
| `recent`, only what the bundle's timeline does not have for the same subject | a start and a close confirmed (the bundle's `marks`), a decision asked and answered, a finding opened | the same |
| the topic `github` | our own pull requests that were merged or closed in the last 24 hours, but those the bundle has the merge of; 30 at most, and how many more: once the bundle has the merge of one of the 30, only those closed without a merge, for it has the merges before that one | GitHub's |
| the topic `github` | the checks of the open ones and of each `main`, as they are now | their last change, GitHub's |

- Each is marked 实时 and names its event of the ledger or links to GitHub: it is of no commit. They have kinds of their own in
  the filter, 实时通道.
- No number counts them: the histogram, the cards, the burn-up and the comparison are of the bundle alone, and the page says
  so. Under a card's number stand only the events it counts. An event draws the list again, not the page.
- Nothing is added on a past day (`?asof=`), in a range of pull requests or in a period that ended before today. What cannot
  be read is said, also when the server is older and gives no times; without `recent` the rest stays as it was.
- Of a pull request that ended the topic has the number and the repository alone: a merge in koine's repository stands under
  no project until the bundle has it.

`/decisions` is 待你决定 (`src/views/lists/decisions/TodoView.tsx`), what is in `mine` of [`todosOf`](#the-board-of-the-overview), a
row for each thing and how many there are of each kind:

- One is open at a time, the first to begin with; `/decisions#<number of the task or of the decision>` opens that one. What is
  behind it is worked out then (`detailOf`, `todo-detail.ts`): the choices of a decision, which only its event has; the pull
  requests with their commit, lines, checks and review; the facts of the ledger with the event of each; and, of a merge to approve and
  of a stopped task, the conditions of its next step as its page has them, those that hold behind a line. What a stopped task
  waits for, as `task.stop` has it, stands under its title. What the last 500 events do not have is said to be not read.
- What a session alone asks, which the ledger does not have, has the question for its title, and says so.
- It is answered in the app: 去 App 里答 leads to the session that asks, else to the one that works on the task, else to the one
  that leads the stage. A question that the site has is [signed here](#signing-where-it-is-shown), and on the overview, where the site takes
  commands (`onCommands`): the
  ledger asked it, and not only holds it from the register it took the place of. One that names no task and was asked before
  the last 500 events is not known to be there, though 命令 has it. The button of that and of all else is shut, and the page says
  that it is answered in the app; what a session alone asks has none.
- With a launcher the tasks that can be started stand in a fold of their own (可以开工, `starts` of `todosOf`), each with its button. They are in no
  number: nothing waits for him to start a task.
- Below stand a line for `lead`, with the text for the session behind each task that can be begun, go on or be closed, and one for
  `later`, of which twenty are drawn until the reader asks for the rest.
- On a past day it says that it is of now, and leads to the list as it was that day.

`/decisions/list` is 决定清单, the decisions the bundle has. An address of `/decisions` with the parameters of the list (`q`, `st`,
`p`, `by`, `group`), which had them until koine/0.4/A01/T03, leads there. Of its cards, more than a thousand, only those near the
screen are drawn, and the headings of all its groups (`VirtualList`, `keepGroups`). Whether a long text has 展开 is measured as its
card is drawn (`Clamp`, `atOnce`): a button that came a frame later made the page jump under a finger that scrolls it up (DD-583).

Tests: `tests/site/happenings.test.ts` (each class once, what the bundle has already, the phases of a batch, the 24 hours, an
older server), `tests/site/todo.test.ts` (the list), `e2e/progress-board.spec.ts` (an event, a pull request and its checks
come into the open timeline, also past midnight; a merge to approve comes into 待你决定, and its checks change; the addresses),
`e2e/timeline.spec.ts`, `e2e/phone.spec.ts` (a thousand decisions, and that they stand still) and `deploy/tests/test_signals.py` (the topic).

### The pages of a project and a version

Both begin with what is in progress and follow the channel as the overview does (koine/0.4/A01/T00 D3): the same rows
(`board`), then the milestones with a dot for each task, the ring and the counts from `liveAtlas`. The version page has
the stage gate after its milestones. Each part takes its states itself (`src/views/overview/states.ts`, `useStates`), so
an event draws that part again and not the whole page. Without the channel they show the bundle's states and the 下一步
slots of the status page; of a project that is not switched its tasks in progress, saying that it has no phases; on a past
day the states of that day. The label of a version (进行中, 已完成) is always the bundle's.

- `dotsOf(atlas, live, ids)` (`dots.ts`) gives the dots: done, going, waiting for the owner, held, planned. A task with
  a row has what its row says, any other its state in `liveAtlas`, so dots, rows and counts agree. The mark of a task
  with a batch in flight fills with its phase, one eighth for each of the eight. A cancelled task has none.
- The gate's items are read from the text of the stage plan when the reader comes near (`gateItems`, `gate.ts`): the
  numbered list under the second-level heading that begins with 阶段门, and of each item its number, its lines, its first
  words, and the tasks and milestones it names (`scanRefs`; a range as its members). The records come from the bundle:
  the one that closed a task (`closingRecord`), the record the gate was passed with (`gateRecord`: the
  checkpoint record, or the gate record of a project that sets no checkpoint, as `closesStage` tells them).
- The page does not say whether an item is met. An item is a sentence, often with conditions that are in no field of the
  ledger or of a record, and its tasks being closed is not the same as its being met. The record the gate is passed with
  says it, item by item; until then the page counts the closed tasks and links to the plan.

Tests: `tests/site/dots.test.ts`, `tests/site/gate.test.ts`, `tests/site/board.test.ts` (the milestones of
`liveAtlas`), `tests/site/project-version.test.ts` and `e2e/board.spec.ts` (both pages, with an event that comes while
they are open).

### The page of a task

The page of a task whose project is switched (`/e/<task id>`) has two blocks in its header (koine/0.4/A01/T01):
进度, how far its batch is and whom it waits for, and 下一步, what can be done next. `src/board/task.ts` works
them out as `taskBoard`, and `src/views/task/LiveTask.tsx` shows them. Above them stand, of every task that has begun, the
session that works on it and its whole road from start to close (koine/0.4/A01/T03 D5, `src/views/task/LiveRoute.tsx`).

| What | From |
| --- | --- |
| 批 k/N, the phase, whom it waits for, the pull requests and their checks | the task's row on the overview (`board()`); once the reviewers or the verifiers have answered it waits for the session |
| the 8 phases (批内阶段) and their times; whether a review is out; the reason of a rejection | the projection's phase, and `recent` |
| the criteria of the batch in flight, or of the next one | `batchPlan`, and their texts in the bundle; all of them for a task with a single record |
| the shared-page notices not everybody has answered | the projection: those on the task's open pull requests, and by `recent` those sent since the batch was opened |
| each criterion's state: 生效, 待证, 驳回, 未勾 | the projection |
| the step, its conditions, the agents and the full text | `shared/ledger/advance.ts` |

- The road (`routeOf`, `route.ts`) has what is behind the task from its own records, where it is from the ledger and what is ahead from
  the plan of the batches. A decision record in the middle of a batch does not end it, and a stop does. A stop no record tells of,
  as with old tasks, says 没有读到 and is not told as done; a batch of the plan a closed task has no record of was joined to
  another and says so; where no record wrote how many batches there are, the road ends with the one it is at and says that.
  The last batch goes on until its record is merged, though the close is claimed with that; once the close is confirmed and until
  the bundle has the closing record, the batches after the last one read say 没有读到. With a single record there is one batch.
  On a past day, and for a project that is not switched, it is as the bundle has it.
- The state, the count of criteria, the matrix and the filters of the whole page are the projection's too
  (`live.ts`, `ledgerRows` of `model.ts`), so that the page says one thing. The status page's 下一步 item and
  the last node of 批次 are not shown then. An event of another task does not draw the page again.
- A phase before the present one is done where an event of it is found, 没有经过 where the events go back to the
  batch's opening without one, and 没有读到 where they do not go back that far. A task whose budget counts 批
  (koine's own documents) has neither `implementing` nor `recording`.
- What can be done is [signed here](#signing-where-it-is-shown) (`src/views/task/NextActs.tsx`), where the site takes commands. On one that takes none the
  button has the action's name and a lock, and beside it that signing is not there yet; any other is grey with the reason beside it.
- With a launcher that is there the buttons are those of the task: its step, 先停一下 or, once it is told to pause, 继续 alone, and behind 别的动作
  a change of the plan, a notice to the projects and the end of a stop (`othersOf`), whose texts are `shared/ledger/other.ts`'s.
  A task that is told to pause says so in place of the condition that nothing stands in its way.
- Two things lag, and the page says which it did not read. What a record writes (the plan of the batches, the
  limits of review, the budget used) and the criteria's texts come with the next bundle. While the ledger has
  the start as effective, or a batch opened, and the bundle has not the start record or those of the batches
  before, the criteria are those the batch was opened with, no limit is said to be missing, and the batches
  whose use is not counted are named. Once the record of the batch itself is confirmed, the batch is over and
  the page waits for the data. Only the last 500 events tell that, and none of them where a decision record ends
  a batch: such a batch reads as going on until the next bundle. The times of the phases, the reasons, the
  notices on pull requests that are not open, the agents of the last batch and, before its batch is opened, that
  a task has a single record are in the last 500 events or not at all.
- A batch opened with other criteria than the records plan for it has both on the page: the plan's as its list,
  and those of the opening in a note.
- Without a projection, for a project that is not switched, for a task the plan does not have and on a past day
  the page is as the bundle has it.

Tests: `tests/site/task-board.test.ts` (on `tests/fixtures/board/task-sample.ts`, which has every phase, every
state of a criterion and every step the ledger can give), `tests/site/route.test.ts` (the road) and `e2e/task-live.spec.ts`
(the page itself).

### The open pull requests

`/prs` begins with 开着的 PR, above the table of the merged ones, which the bundle has (koine/0.4/A01/T01).
`src/board/pulls.ts` works the rows out as `openPulls`, and `src/views/lists/prs/OpenPulls.tsx` shows them.

| What | From |
| --- | --- |
| number, draft or not, 检查 and each check by name | the topic `github` ([deploy/README.md](deploy/README.md#server)) |
| the task, whose name stands for the title | its branch, the session that opened it or the `on` of a wait, by the rule of [the overview](#the-board-of-the-overview); of several the one its branch names, else the one whose session opened it, of several such the one that waits for it; else it says that several were found |
| 审查 | the phase and the round of the batch the task is at, in the projection, where the pull request is that batch's (below); beside it what a review on GitHub says |
| 能否合并 | GitHub: no draft, every check passed, no changes asked for; and the projection: the review of its batch is over. Conflicts are not known, and the row says so |
| 批与预算 | the batch 审查 speaks of; what of the task's budget is used, as on the board |
| 在等谁 | the first that holds: the owner (a batch in `awaiting-owner`, an open decision that names the task or that it waits for, a stop or a pause, a session of it that asks in the app); its checks, while one runs or where one failed (CI); the agents of its review until they have answered; else what the task waits for, or its session |
| 合并后生效 | the task's claims not judged yet, by record: the projection says which, `recent` with which record |

- Nothing is read from a title, a text or a check's name. Without a task a row shows its branch, and says that
  what its merge makes effective is not known.
- GitHub does not know of the review in the ledger and would take a merge before it is over; the row then says that
  the checks passed and the review has not. So it does while the task is paused or stopped, and where the review is
  not known: without a task, and with no batch going on. The review of a start record is such a one: the ledger does not
  have it, for there is no batch yet.
- The ledger has one batch of a task at a time, and the code of the next may be open while the record of the last is
  (koine's `docs/governance/tracking.md`, 一次工作的记录流程). A pull request is not of the batch the ledger is at when its
  branch names another number (`…-t01-b3`), or when it has code, no number, and that batch's record is being written or has
  a pull request with its number open. Of several with code and no number none can be told, but that a draft is not the
  one beside one that is ready. 审查 names the batch it speaks of, since in the minutes between the merge of a batch's
  code and its record the next one's code would be taken for it.
- A pull request that conflicts with its base has the checks of the code scanning alone (`CodeQL`, `Analyze (…)`): it is said
  that the others did not run, here and on the overview.
- 合并后生效 is on koine's pull requests alone, since only they carry records. Nothing says which pull request a
  record is on: with one of the task open it is that one, with several of a task of koine's own the one on a
  branch `docs/…`, else each of them says that it may be another. A record that ticks a criterion of another task
  is on the pull request of its own. The dispositions of findings are matched to a task by the record's file name where no
  claim names the task, and that has no version: a record of the same number in another stage is not told apart.
- That a close is claimed only the last 500 events tell; the page says so under the list.
- The owner's come first, then those that failed or were asked for changes, those that can be merged, the others,
  and the drafts. Of more than 12 the rest is behind a button. The page's filters by repository and project hold here
  too, the others are about merged pull requests.
- A pull request from a fork stands apart under 外部人开的, with its number and the counts of its checks: no word that
  a stranger chose reaches the page. The server gives 50 at most; how many it left out is said whatever is chosen above.
- What cannot be read is said to be so, and nothing then reads as something that can be merged. On a past day
  (`?asof=`) the section is not there.

`npm run -s pulls:bench -- --dir <new dir> [--site <built site>] [--count <n>] [--seed <n>]`
(`ledger/pulls-bench.ts`; it needs what `live:bench` needs, and runs as that does) reads how long one of GitHub's
events takes: `--count` signed deliveries (default 40), half `pull_request` and half `check_run`, go to the hooks port of
the test service, and each is timed from before the request until the open `/prs` shows what it changed. Meanwhile
the stand-in for GitHub refuses the backfill as a rate limit does, so that nothing but the delivery can bring a
change. It prints p50, p95 and the maximum of all and of each kind (also `<dir>/pulls-bench.json`, with every event).

Tests: `tests/site/open-pulls.test.ts` (each cell and the order, on the two samples of `tests/fixtures/board/`),
`tests/ledger/pulls-bench.test.ts` (the events of the reading), `e2e/prs-live.spec.ts` (the page itself) and
`deploy/tests/test_signals.py` (the topic).

### The page of sessions and usage

`/sessions` (会话与用量, koine/0.4/A03/T00) shows the Claude sessions on the Mac as they are now, those that wait for the
owner first, how long the accounts' weekly quotas last, and whether the machine has room; how it is laid out and what of the
quotas is worked out is in [docs/design.md](docs/design.md#the-page-会话与用量) (koine/0.4/A01/T03). It reads the topic `sessions` of [the live channel](#the-live-channel), which a program on the Mac fills
([deploy/README.md](deploy/README.md#collector)), and the ledger's projection; nothing on it can be acted on but the links to the app
and, with a launcher, its own sessions.

- **The launcher's sessions** (受控会话, `src/views/sessions/Controlled.tsx`) stand above the others, by the topic `launcher`: the task, the account, what it
  is doing, what it was opened with and what it says it runs with, and what is to be looked at. Each is stopped or restarted
  [here](#signing-where-it-is-shown). The collector reports them as it does every session of an account, so the table below leaves them out, but
  for one that waits for the owner: that is among 等你 as well.

- **The task** of a session is read from its name alone (`shared/session-names.ts`): `Koine 0.4 A03/T00`, with or
  without words after it, when the ledger or a plan has that task; `Koine 0.4` is the session that leads the stage. Every
  other session is 不属于任务. The words after the number are shown: they tell two sessions of one task apart. Of a session of
  Antigravity the report says the task, and whether it does the task, leads the project, reviews or does something else; the last
  two wait for the owner only at a prompt of their own, and are never the session of a task on another page. While those of
  Antigravity were not all read, as when its App is shut, a task without a session of its own still names the one that leads
  the stage, and says that they were not.
- **Whom it waits for** (`src/board/sessions.ts`) is the first that holds: a prompt it stands at (the owner); its task's
  wait in the ledger, the owner's reasons as on the overview; an open decision that names its task, while it stands
  still (the owner); its task being in progress while it stands still (the reviewers or the verifiers while they are at
  work, else the leading session, for which the ledger has no reason); being blocked without a task (the owner). What a session itself writes that it waits for is not read.
- **Since when it waits for the owner**, by which they are ordered: when the ledger has the reason, the time of its event, however
  often the session has changed since; where the last 500 events do not go back that far, `等了 9 小时以上` from the first of
  them. It is counted on while the Mac is silent: the ledger is still read then. Otherwise since the session is in its state.
- **Not read is not zero.** Without the topic, before the first report, after 90 seconds of silence, while the page is cut
  off, for an account that did not answer, a quota or the heavy jobs without a reading, the page says so, and from
  when what it still shows is. A reading of the usage that is more than 15 minutes old by the page's own clock is none any more.
- **For how long** a session is busy or idle stands beside the word (`忙 12 分钟`, on the board too), where its file on the Mac says since when.

`npm run -s sessions:bench -- --dir <new dir> [--site <built site>] [--count <n>] [--seed <n>] [--antigravity]` (`scripts/sessions-bench.ts`,
after `npm run build`, through the heavy-jobs lock) reads how long a change of a session's state takes to reach the page: a
server without a ledger, the collector, four invented accounts whose `claude` is a stand-in as slow as the real one, and
headless Chromium. It prints p50, p95 and the maximum (also `<dir>/sessions-bench.json`, with every change). With `--antigravity`
the sessions of a stand-in for the Antigravity App change instead.

Tests: `tests/site/sessions.test.ts` (each rule, the order, what is missing; on `tests/fixtures/sessions/sample.ts` over the
ledger of `tests/fixtures/board/sample.ts`), `tests/shared/forecast.test.ts` (the rules of the quotas, a case for each row of their
list), `tests/site/usage.test.ts` (their sentences and the chart, over a report of the older collector and one of the new) and
`e2e/sessions.spec.ts` (the page at both sizes, the readout, a change without a reload).

### The page of what was used

`/usage` (用量统计, koine/0.4/A03/T03) shows how much the session of each task and of each project used, by day, project, account and
task, of a task by batch and phase too, and of the projects' sessions by the hour. It reads `GET /api/usage`, the last report of [the tally on the Mac](deploy/README.md#what-each-task-has-used), only while it is open.
How it is laid out, what is counted how, the parameters of its address and its tests are in
[docs/design.md](docs/design.md#the-page-用量统计).

### Shadow comparison

The shadow comparison (koine's `metadata.md`, 三种模式; ADR-0076 decision 11; koine/0.3/A05/T02 D4,
inventory no 124–126), in `ledger/shadow/`:

```sh
npm run -s ledger:shadow -- [--ref <repository>=<revision>]... [--project <key>]... [--day <YYYY-MM-DD>] --out <report.json>
```

- Before it, see that the import has reached the commit: `import.through` of the agent's `status` (Import)
  is the last commit of main whose pages the mirror read. The export's `reconciled_through` tells only how
  far the reconciler is, and the mirror may still be at the commit before (0.3's DD-497).
- On one koine commit (`--ref casxi-build=<rev>`, else the checkout's HEAD, as `npm run sync` reads
  it; the other repositories as `sync` reads them) it runs the extractor twice: as every run does
  (the pages), and with the compared projects read from the export (`buildBundle`'s `readExport`, the
  view's `readLedgerView` taking them as switched). The compared projects are `--project`, else those
  T55 gives 影子; a project 台账 reads the export on both sides and is skipped, and so is one 已回退, as
  what its page words is not read before koine#1693 is reverted. Each is read at the stage of its
  current status page (the overview's first link), as the gate's
  `snapshotTargets` takes the export's directories; a stage the export has not written is one
  difference and the project's other values are not compared.
- Compared (`compare.ts`): each entity of a compared project field by field, without the fields that
  say where or how a value was read (`READ_FIELDS`: the source, the export's marks, the history),
  without what the page's side alone reads from wording (`WORDED_FIELDS`: a decision's tasks, a
  finding's rejections and transfers and the record its section's intro names; the decisions named in
  prose alone, with their edges: the old reading, which the export's side has not; the cells and texts
  it reads are compared), and without the task's item of 下一步; each edge from or to one of its entities, by kind, from and to;
  and 下一步, item by item by its task, place and text with the import's differences of writing taken
  out (`normalCell`) and its 剩余预算 read as T10's value, the size, the limit and the budget used
  (`budgetCore`: the note in parentheses after the first clause's limit and the other clauses left
  out; the page writes the short form, `M，≤4 批，用 0`, the function the cell's clauses, ADR-0081
  decision 30; a difference of writing, OD-D537, DD-354). The page's 下一步 is the status page's
  list; the export's comes from the injected `NextStepsFn` on the plan at the commit
  (`ledger/plan.ts` `readPlan`) and the facts of the exported events (`shared/ledger/facts.ts`) with N
  of the compared stage (its own `slots.set`, as the export's T56 takes it; DD-233, DD-397): the
  command injects `shared/ledger/next.ts` `nextSteps`
  (koine/0.3/A03/T01 batch 1, the one 下一步 the ledger gives), the tests a sample function
  (`sampleNext`, the daily report's case too), so that their cases do not move with A03/T01's rules.
- The daily report: `--out` gets the `ShadowReport` (`extractor/ledger-quality.ts`: `schema` 1,
  `day`, the two commits, `compared` (project → stage) and `skipped` (each with its reason), which a
  report before koine/0.4/A05/T01 has not, each difference with its project, kind, id and the two sides'
  values, and `sha256` of each side's compared text), `<out>.page.txt` and `<out>.export.txt` beside it (the
  compared texts: one sorted line per compared value), and stdout one JSON summary line. The run that
  builds the site reads the report with `ATLAS_SHADOW_REPORT=<file>` (/quality's 影子差异). Exit
  codes: 0 no difference, 1 differences (the report is written), 2 usage, 3 the commit or the export
  cannot be read, or a project named with `--project` was skipped (the report is written, stderr says why;
  koine/0.4/A05/T01, 0.3's DD-497): 0 would read as both sides being the same. Without `--project` a
  skipped project changes no exit code.

Tests: `tests/ledger/shadow.test.ts` (on the importer's samples; their standing differences are the
import's 等补记录 alone: what the section intros say, kosmo's findings sources and the decisions kyto
and krepi decided in prose, is the old reading's; the four exit codes; 剩余预算's short
form and full text, OD-D537; N of the compared stage when another stage's `slots.set` is later, DD-397).

### Rollback

Since koine#1693 (koine/0.3/A02/T01, OD-D653) the extractor reads nothing by the wording of a page a
switched project wrote after its switch, and 已回退 in the effectivity table is an error. So a rollback
starts with a pull request of its own that reverts koine#1693, merged before the first step below:

- The revert keeps `progress/data/koine-0.3/a02-t01-old-reading.tsv` and its row in that directory's
  README, which the closing record of koine/0.3/A02/T01 links; the test that reads the list goes with
  the revert.
- When the server's image already holds koine#1693, pin the image to the revert before the rollback pull
  request is merged: the pusher makes the site's data with the extractor of the image's commit
  (`deploy/atlas_pusher/pusher.py`), which would leave out the project's 下一步 and decisions and give the
  error. The ledger agent need not be reinstalled for it: its importer gives the old reading no
  effectivity table, so the pages in git are read as those before a switch.

The rollback of a switched project (koine's `metadata.md`, 切换、回退与演练 and 编号与租约; ADR-0076
decision 13; koine/0.3/A05/T02 D5, inventory no 127–131), in `ledger/rollback/`, in two steps (a project
founded on the ledger has no rollback: koine's `metadata.md`, 从立项起就用台账):

```sh
# 1. the rollback pull request, on a branch of koine (its worktree)
npm run -s ledger:rollback -- --project <key> [--repo <koine>] [--rev <revision>] [--ledger <ref>] [--since <commit>] [--day <YYYY-MM-DD>] [--record <path>] --out <worktree>
# 2. once it is merged and the agent reads the row 已回退, as the project's session, in its worktree
npm run -s ledger:rollback -- --project <key> --submit <agent socket> --agent-user <the agent's user> --commit <its merge commit>
```

- Step 1 needs the project's T55 row to read 台账 at `--rev` (default HEAD of `--repo`, default the
  koine checkout this atlas is in) and the export (`--ledger`, else `origin/ledger`, else `ledger`),
  which both steps replay with `replayExport`: it may hold events of a project founded after `--rev`
  (koine/0.4/A05/T01, DD-529).
  It writes under `--out` (without it, only lists the files): the stage's status page and, split,
  its milestone pages rendered back to the current format (`rollback.ts`): the seven tables from the
  ledger (`ledger/import/render.ts`, links rebased to each page; the findings and decisions the
  ledger registered, changed, asked or answered after the cutover included, 记入 from the ADRs'
  `concludes` and the records' `resolves` merged since the cutover, read as the reconciler reads
  them, `recordedSince`; DD-240; else the rollback pull request's own record, `--record <path>` (under
  `progress/history/<project>/`, from the repository root, read from the worktree of `--out`, else of
  `--repo`, not from `--rev`: it is not merged yet), when its `resolves` lists the decision; a decision
  the ledger answered that neither records stops step 1 (exit 3, nothing written), so that no row of
  已决定 is written without its link (T13; DD-406): list it in the resolves of a record the rollback
  pull request adds under the project's directory and give that record (for koine its plan change;
  another project, for which no rule names a record of the rollback, adds one of its own there, a
  decision record, `kind: decision`, for one); each task's work state from
  `activeSlots` on the same plan and facts, as T56 gives it: an idle reserved row PLANNED, a started
  task out of the slots BLOCKED, DD-356; the milestone table derived from the tasks of the plan at
  `--rev`, cancelled ones left out, and the task table listing each of them, its note from the claims
  and the events, as the export's, Import, `render.ts`: the projection's result, checked criteria and
  phase, the batch `currentBatch` on that plan; koine/0.3/A05/T06 D3, 0.3's DD-408; the milestones' names
  that plan's, DD-418; the extractor
  checks the page as any page in git, against the plan of the commit read), 下一步 from `nextSteps`
  on the plan at `--rev` and the ledger's facts, its 剩余预算 as T10 has it, the size, the limit of
  the budget cell's first clause without its note in parentheses, and the use (`itemBudgetCore` of
  the shadow comparison: the cell's other clauses, and its links, which are relative to `plans/`, are
  not the page's; koine/0.3/A04/T07 D3, 0.3's DD-467; a budget that does not read so is written as the
  function gives it, for `next-step-shape` to name), the head, the section intros (the ledger's where that page has
  none; a split stage's 任务 intro, its list of milestone pages, too; DD-241) and what follows a table
  from the page as it was before the cutover (the first parent of the ledger's `cutover` commit, or
  `--since`), the exception sections and the head lines of the same key (krepi's 每周运行) from the
  pointer page (a section the pointer page added after the template's), `- 更新时间：`, the floor line
  `- 取号下限：` (each prefix's largest number the ledger ever leased, voided included: git takes
  numbers after it; once the ledger leased ADR numbers, `ADR` too, the larger of the ledger's
  largest and main's largest in `docs/decisions/` at `--rev`, every project taking ADR numbers in
  git from there, OD-D331; of a project outside `SHARED_PREFIX_PROJECTS`, krino, no `ADR`: its line
  says instead that ADR numbers go on being leased and that koine's project session leases its own,
  OD-D661) and `- 切换期间合并的记录：` with a link to each record the first-parent history
  added under `progress/history/<project>/` from the cutover's merge commit on (the cutover pull
  request's own included; so the status page reaches them, 入口可达); tracking.md with the row 已回退
  and the overview's row `见台账` back to IN PROGRESS (`overviewRow`: the cell under 工作状态 of the
  table's own header, T16, with or without the columns 状态, 日期, 继任 and 仓库; a row of the project
  with no such cell reading `见台账` stops step 1, exit 3; DD-405). On the five samples the pages
  equal the pages before the cutover but for the differences of writing (no 19), the date, the
  floor line (no 131) and koine's task notes (derived, DD-408; the samples' plan gives koine's stage alone, so the
  other four are compared with their notes), once the two findings the samples give RESOLVED with no record resolving them
  (DD-201, KD-05) are written OPEN on the pages before the cutover, as the import writes them (D1's 等补记录). Not
  by the command, written by hand in the rollback pull request: guardrail 10 and the sentences that
  depend on the status page, as the cutover changed them (ADR-0080 decision 32), and for koine the
  plan change of the next cutover (ADR-0076 decision 13; koine's `metadata.md`, 切换、回退与演练). The
  pull request's record links the maintenance records written while the project was switched that the
  status page does not link (0.3's DD-377: once no project is in 台账, 入口可达 no longer reaches
  them by themselves), and is itself linked from the restored page: by a 记入 cell where it records a
  decision the ledger answered, else by hand at the head (else `doc-unreachable`). Step 1 renders the
  stage the row names: after the project has instantiated its next stage a rollback by the command is
  not supported (OD-D643, 0.3's DD-400).
- The floors, before the rollback pull request is merged (DD-533). The mirror reads its merge commit as the
  import does (Import, `mirror.ts`), so the project is imported again there, and at each commit after it. The
  floor of a prefix is then the largest number of it written anywhere under `progress/`, `plans/` and `docs/`
  (`floors` in `importer.ts`), a number a page writes as an example included (as the four-digit ones of
  koine's `metadata.md`, 引用的写法). Look at them first: run the command of Import on the pull request's
  head (`--rev <head> --project <key> --out <new dir>`). No report has a table of them: they are in its
  `events.jsonl`, the `genesis` events whose `payload.fact` is `id.floor`, with `prefix` and `max` in
  `payload.value`, and in `payload.source` the line that `max` stands on. When that line is an example, write
  the example without a number of the project's prefix, in the rollback pull request or before it, and run
  the command again (koine's own in `metadata.md` together with the case of `tests/ledger/guards.test.ts` that
  reads them). After the merge it is too late: a floor in the ledger is only raised (`write.ts`), the
  leases of the next cutover start after it, the numbers below it that were never given stay unused, and
  a reference to one of them passes as one given.
- The checks of the rollback pull request, and of those after it (koine/0.3/A04/T07 D3): the gate on
  bare references does not judge the status page and the milestone pages it writes back (Use, the
  gate; 0.3's DD-467), and `finding-severity` not the low findings the ledger took while the project was
  switched, while its row reads 已回退 (Reading the export; 0.3's DD-376). Every other check reads the
  pages as any page in git.
- Step 2 writes, through the agent's socket as the session in whose worktree it runs (the agent
  recognises the project from the working directory of its process; there is no `--cwd`, a usage error,
  koine/0.3/A05/T03 D3), the `rollback` (stage and the
  merge commit) unless the export holds it, then an `id.void` for each unused tail of the project's
  leases in the export (after the largest number an event names in each leased segment), and for
  each ADR number the project leased (a segment still leased whose lease event is the project's) that
  `docs/decisions/` at HEAD holds no file of (OD-D331; another project's ADR numbers stay leased).
  The floor it compares the page's with is the ledger's alone (an ADR main added since is no lower
  floor). The session
  writes them in shadow mode (the row reads 已回退); a void of a project whose cutover main reads
  `rollback` acts on main all the same when main holds every number it names leased (`groupOfEvent`,
  here and in `atlas_server/ledger.py`; a trial's lease and void stay in the shadow; OD-D303), so
  T58 shows the tails 作废. Read the export after the session's last event reached it. Before it
  writes, step 2 reads the floor line of the status page at HEAD: while it gives a prefix a lower
  floor than the export's, or none (a lease after step 1, or no such line), it writes nothing and
  exits 3; correct the floor line in another pull request, then run step 2 again. It asks the agent
  through the writing tool's client (`ledger/write/client.ts`; DD-335), with the writing tool's option
  for the agent's user: `--agent-user` (else `ATLAS_LEDGER_AGENT_USER`; a user name or uid; without
  either, or a name of no user, a usage error; looked up as the writing tool does, DD-337). Before it
  reads anything, it loads the native module (built in the checkout): one that cannot be loaded is a
  usage error (exit 2) that says to run `npm run -s native:build` (DD-337). Right after connecting,
  before a byte is sent, it reads the peer's credentials with it and disconnects unless the peer runs
  as that user; a peer that cannot be read is disconnected too (exit 4). When the rollback was written
  and the voids were not, the message says so. A request the agent refuses unread (`peer-cwd-timeout`) is
  sent again as the writing tool does (DD-528). A request sent and not answered is reported as the
  writing tool reports it, with the ids (exit 5; DD-427): the ids are named after the project, the stage
  and `--commit` (a void's after its prefix and range too), so step 2 run again, once the export is
  fetched, leaves out what the export holds and gives the rest the same ids, which the server stores
  once. Exit codes: 0, 2 usage (also the native module that
  cannot be loaded), 3 the row, the overview's row, the export, a decision with no record, the record
  of `--record` (one that does not read, or does not list a decision it has to), the floor line, or the
  agent refuses or is not reached, 4 the socket's peer is not the agent's user, 5 a request was sent and
  not answered; `--record` with
  `--submit`, or a path outside the project's records, is a usage error.

Tests: `tests/ledger/rollback.test.ts` (the five samples rendered back, the command, the floor and the
voids, the socket's peer of step 2, a failure after the rollback was written, a request not answered, one refused unread and
the native module not built, the records, the
findings and decisions after the cutover, the ADR numbers, the overview's row and 记入 of a decision
recorded by `--record` only; the whole extractor on the rollback merged and on the pull requests after it,
koine/0.3/A04/T07),
`tests/ledger/test-service.test.ts` (no 128: on the test service, `--fetch 1` so
the agent reads the merged rollback within a second, the voids reach main's T58).

## The owner's commands

The owner signs a command on the site with a passkey, and a process on the Mac checks it (ADR-0072
decisions 8 to 14, ADR-0076 decisions 18 and 22; koine/0.4/A02/T00) and has it written to the ledger. In between
the site's server keeps it ([deploy/README.md](deploy/README.md#the-owners-commands)). What the events are is in
koine's `metadata.md` (事件). None of it runs before item 27 of the [deployment items](deploy/README.md#deployment-items)
is done: until then the page says that nothing can be signed.

`shared/command/` is what the browser, the verifier, the gate on records and the writing tool share; it
imports nothing of Node's (`e2e/commands.spec.ts` bundles it for a browser).

- `command.ts`: the twenty kinds (`FORMS`), their fields in the ledger's type language, the limits, and
  the one text of a command (`commandText`, `readCommand`): RFC 8785, compared byte for byte, so no other
  way to write it is taken. `taken` marks the kinds the verifier takes (`advance`, `answer`, `withdraw`); with a launcher it
  also takes `dispatch`, `message`, `pause`, `resume`, `stop` and `restart` ([below](#carrying-out-a-command)). The others have a format and samples.
- `digest.ts`: a command's digest, which is the challenge the passkey signs (`identify`), the digests of a
  brief and of a question, the two challenges of an enrolment, a passkey's fingerprint.
- `numbers.ts`: the shapes of answer and command numbers, and the numbers a command gives itself.
- `reasons.ts`: the codes of a refusal. `stages.ts`: how far a command is on its way to being carried out, and what each stage allows.

The page `/commands` (命令) answers the open questions, has a task started, a batch opened or a task closed
(what `shared/ledger/advance.ts` has a brief for), takes a command back and registers a passkey:

- **A card for each**, of the parts of a decision's card on 决定清单 (`CardHead`, `CardDay`, `CardTasks` of
  `src/views/lists/bits.tsx`): the number, which leads to its page, the state, the project by its label. A question also has the day it
  was registered and its tasks (`questionAbout`): the day is the bundle's, or while that does not have the question yet the event's that
  asked it, and what is not known is left out. The question and the options are shown character by character (`Exact`), never as
  Markdown. The agents of a step are one line, `写作 1 强、复核 1 中、核对 1 中`, until it is opened; it is of what will be signed, and
  says 改过 where the owner has set any of it (`crewLine`).
- **What is shown is what is signed.** `src/board/command.ts` makes a command once, whole, with its brief, and the
  confirmation shows that one. It does not follow the ledger while it is open; that the task or the question has
  changed since is said. Control characters and other invisible ones are shown as their code points.
- **Nobody signs in vain.** Without the topic `commands` the page does not ask for the list and offers nothing. While the
  verifier is not there, is stopped or has no passkey, while the page is cut off or an older one, it says why. A
  withdrawal alone can be signed while the login has expired, the page is cut off or the site takes nothing else, with the
  passkeys this browser read last: the server takes it while the verifier is silent or stopped, else it is kept here until it does.
- **What was signed is not lost** (`src/data/commands.ts`): it is kept in the browser, in a cell of its own, until the server's list has a
  result for it. One that is not in the list is sent again, the same bytes, so it stays one command, the oldest first and
  withdrawals before all else. An advance is not sent after its 5 minutes; an answer and a withdrawal are. An expired login is
  said, with the link; the page does not leave by itself. A browser that has no room for one says so; for a
  withdrawal, what it takes back goes and makes room, so no page opened later sends that. Kept only in the browser
  means gone with it: whoever clears the site's data loses, without a word, what had not been delivered.
- **A command that was signed, and whose withdrawal was not, does not go from the page and count all the same.** The page cannot
  know that one did not arrive: the server may have lost its volume, another may be storing it still, 100 newer results may
  have taken its place, and a browser sends a request again itself when its connection breaks. So the page says how the last
  sending went (站点这一次没有收 and why, or 不知道送到没有), never that it is not there. What is sent again is stopped by its
  withdrawal alone: from then on no tab that has heard of it sends the command again. Another tab may send it once more before
  it has heard, which takes milliseconds, or until it wakes; so the Mac decides, and the page says how: an answer counts if it
  is there first, an advance is taken back until it is handed to who carries it out. Only one that is not sent again (an
  advance after its 5 minutes, or what the site refuses for good) has 不再显示, beside the words that it may have arrived; if
  the site has it, it is shown still.
- **Several tabs do not get in each other's way.** Each stores, sends and forgets by itself. A cell is written once and never changed, so none
  loses what another has stored, and what two of them send is one command. A tab that is sending reads the list once more
  before it sends the next, where that list is 30 seconds old, as after a sleep, or the last sending had no answer: by then it has
  heard what was taken back in another before.
- **What the site refuses for good** (a `409`, a `400`) is not sent again. The page says why, each page that is opened
  tries it once more, and it does not stand in the way of signing anew.
- **Taken back is what the Mac says is.** Until then the row says 撤销还没有结果. An answer can be taken back until it
  reaches the Mac: whichever of the two is there first counts, and a withdrawal that was second says 没有撤成.
- **Whoever is logged in can send a command, and only a passkey signs one.** So a row is read as a command of the format or has
  no content, and that something is signed, or being taken back, is said only of what this browser signed or the Mac has
  checked. Of any other the page says that it waits and is not verified, and no button goes away for it.
- **A passkey** is registered under the internal name alone. The page gives one line to copy to the Mac, and
  apart from it the fingerprint, to be typed there by hand: that is the owner's own look at the two being the same.

`@simplewebauthn/browser` (exact) is loaded with what signs only: this page, and the sheet below once a button is pressed.

#### Signing where it is shown

A step is signed on the page of its task too, a question on 待你决定 and on the overview, a task is started from 待你决定, and a session is
stopped on `/sessions` (koine/0.4/A02/T01, design rows 58 to 70). `src/views/commands/Sign.tsx` is the button; what it opens, `SignSheet.tsx`, is
loaded when it is first pressed, so a first screen has none of it, and when it cannot be loaded the button says so and tries again.

- The card, the confirmation, the signing and the sending are those of `/commands` (`signing.tsx`, `useSigning`), and so is the command: without a launcher it is,
  to the letter, what `/commands` signed before there was one, and so is every word that page says of it
  (`tests/fixtures/command/words-without-launcher.json` has them from before, and those of the one reason that came later).
- **Who carries it out** is worked out once, when the confirmation is made (`wayOf`, `src/board/acts.ts`): the task's own session of the launcher (`session`, or `app` for one in the Antigravity App), a
  session that is opened for it on the account the owner names (`dispatch`), the project's session, to which he hands it (`lead`), a session of the app, for which
  there is the text to copy (`copy`), or himself, where there is no launcher (`hand`). When that has changed by the time he signs, the
  confirmation says so.
- **Nothing is chosen for him**: no account is marked before he marks one. Beside each stands how much of its week is used and when it is given anew, and how many
  of its seats are taken; one that is full, or in which none is opened, cannot be chosen, and none can while the sessions of an account cannot be read.
- That the Mac's memory runs short is told on the card of a start, in its confirmation and on `/sessions`, on `/commands` once above all the cards, and keeps nothing
  from being signed: it has the sign of a warning everywhere, and not of what speaks against it. A program that is called by three numbers is Claude Code, whose file is.
- For how many days a task could have been begun that has no session stands beside it (`src/board/waited.ts`), once that is one: since the last of what it needs
  was closed, or the last task of its project, which made the room. Where that is not read it says 至少. One that waits for something has none, and no number is
  marked or put first.
- What he adds in his own words (at most 1,000 characters, only with a launcher) is the end of the brief, and is signed with it. It is stored nowhere before
  that and is in no address and no title.
- **The button is shut while what was signed with it stands** (`standingOf`), on every page of this tab, and lights again when that is over. After a
  reload the page knows of it once the list is read: then the card has the command that is under way in place of the button to go on.
  Without a launcher nothing says when it is over: once the Mac has taken it, it says 已签，由你交给项目会话, with the text to copy. There a reload
  lights the button again, and a second one can be signed; so that he does not do it without knowing, the words beside the button name the first
  (`signedFor`: by the ledger's last events, as long as it stands and nothing has come of the task since; of an older one nothing is said; and so do they, with a
  launcher too, wherever there is the text to copy), and the confirmation says that this would be two and how the first one is (`signedBefore`: by the site's list, or else by the ledger). With a launcher it says so
  of one that the launcher was never given, as those of before there was one.
- **The confirmation** takes the card's place in the same sheet, and begins at its beginning, where the account is, with the keyboard there; 回去改 goes
  back to the card's button. On `/commands`, and where there is no card, 取消 closes it. What speaks against signing (the task has a new event, it was signed before, the app has
  another session of the task that the launcher has one of) stands in the bar with 签名并发送, which is always in sight, and so does that the memory runs short.
- **Whether a session has a seat, and goes on by itself, is told by what the ledger says of its task** (`endOf`, `seated` and `comesOf` in `src/board/acts.ts`), before it is
  stopped or restarted and after: the launcher does not say of one that was opened again that it was, and of one whose task is closed it is put away a little later.
- **A task goes on in one session** (DD-614). Where its session of the launcher's is stopped and the app has another one of it that runs, the launcher would not
  open the first again; so the page of the task gives the text to copy into the other, and 重启 is shut, with the account and the name of the one that is in its
  way. That a session of the launcher's runs and the app has another one is told, and what he signs goes to the first. The boards name the session that the
  launcher has of a task also while it is stopped, of which the Mac's report has nothing.
- **How far a command is** (`src/board/stages.ts`, a sentence for every stage, wait and reason of `shared/command/stages.ts` and the launcher) keeps
  apart what was not done, what was, and what nobody knows. A command's status stays `accepted` while its stage changes; the topic `commands` counts
  that change too, so an open page reads the list again.
- The launcher is `on`, `unread` (nothing was heard of it yet: nothing it carries out can be signed), `untold` (there is one, and how it stands was not told: nothing
  can be signed, and he is told not to hand anything on), `none` or `removed` (`src/board/launcher.ts`). While it does
  not answer, 停止, 重启, 先停一下 and 继续 are shut, for they count for five minutes; a step can be signed and waits.

#### Messages to a session

The owner writes to a session of the launcher's, and what it answers is on the site (koine/0.4/A02/T02, design rows 7 to 30). One box for it
(`src/views/commands/Message.tsx`) stands on `/commands` under 消息, and is what 发消息 opens beside a session on `/sessions` and on the page of its task (`Say.tsx`). None
of this is there without a launcher, or with one that hands no answers on (the topic `launcher` has no `talk`).

- A message has at most 2,000 characters and may have several lines. It goes to any session of the launcher's: one that is stopped or put away is opened first. Only one
  whose channel server is from before there were answers has to be restarted; the page says so.
- It goes in as soon as it is signed, also while the session is at work (OD-D731). So there is little time to take it back, and where the session is in a turn it is done after that one; the box and the sheet that he signs on say both. That the session
  has read it the page never says: nobody can see that before it answers.
- Beside the box stands that what he writes is to be written as for the public, since a session may quote it in a record. The tool with which a session answers says the same to it.
- **An answer is text and nothing else**: no Markdown and no links. It stands in a box of its own as 会话写的, six lines of it until it is opened, and what is stacked up in it
  is not drawn outside (`Words` in `parts.tsx`).
- What is said of a message is a table of its own in `src/board/stages.ts`: whether it got there, and whether it was answered. Of one that nobody knows about it never says that it was not sent.

**What the sessions sent one another** ([Notices between the sessions](#notices-between-the-sessions)) stands under 通知 on the same page, where there is anything of it (`Notices.tsx`; its words are in
`src/board/notices.ts`): whose it is and for whom, the text in a box as above, how far it is, the receipt, and the ledger's part of both. 会话读到了 is the receipt of a
session, 项目答复了 an event that the project's session has written (`actor.session` of the `notice.ack`). One that was not sent has 复制, for the owner to give on himself if he wants to: what is
copied says first whose words they are. There is no button that lets it through, for a notice does not become a command of his.

`npm run -s commands:bench -- --dir <new dir> [--site <built site>] [--count <n>] [--seed <n>] [--sessions <n>]` (`verifier/bench.ts`, after
`npm run build` and `npm ci` in `verifier/`, through the heavy-jobs lock) reads how long a command takes from the click on
签名并发送 to its result on the page: the server with the built site and a new ledger, a ledger agent, the verifier that writes
through it, and headless Chromium with a virtual authenticator, so without the seconds a person takes to confirm. With
`--sessions` a session writes that many events a minute meanwhile.
40 commands by default, every 10th after a pause longer than the verifier's request is held for. It prints p50, p95 and
the maximum (also `<dir>/commands-bench.json`, with every command), and fails when p95 is over 10 seconds or one of the
commands is not in the ledger.

`verifier/` is a program of its own, with its own `package.json` and lock file (`@simplewebauthn/server`,
exact) and its own type check and tests; neither `npm run typecheck` nor `npm test` of `atlas/` reads it.
Its tools are atlas's:

```sh
npm ci && cd verifier && npm ci --ignore-scripts
npm run typecheck && npm test
cd .. && npm run -s verifier:bundle -- <out.mjs>   # one file, run with Node 24 and nothing else
node <out.mjs> --config <file> keys | status [--json] | enrol <label> | revoke <key> | resume-clock | recover | push-key [--replace] | start
```

- `verifier.ts` judges what the server hands on (`receive`), goes on with what waits for the ledger
  (`tick`), and gives the results the site has not taken (`reports`, `delivered`). The questions and the
  writing are an interface (`Ledger`). Its head comment has the order of the checks, what a repeated
  command is, and why it asks what the ledger holds before anything becomes of a command. It asks for all of the owner's
  commands at once and goes by the answer (`follow`): one of which the ledger says something else than is noted here becomes
  what it is there, with a line in the audit and one in the log. Two things stop it instead (`files-old`, below). Of the three ways
  for a write to fail only one is final: the guards refuse it. When homelab does not answer, or events still wait in the agent,
  nothing more is asked in that round. When homelab refuses the event (`server-…`), that command waits, with a line in the log,
  the others go on, and what the ledger holds is asked again before it is written again.
- A passkey is revoked: what it signed and was not carried out is void, in the ledger too. The guards refuse that (`command-done`) of an
  advance whose step was done, by whatever command: its start in force or claimed, its batch or a later one opened, its stop
  written and the task not gone on since, its close in force or claimed. It is `handed` here then. Of a gate, a plan
  change, a notice, an unblocking, or a stop of a task that is not stopped, the ledger shows nothing (`command-unsure`), and in a project that was rolled back nothing is written
  (`not-in-ledger`): then the advance is void on this Mac alone (`key-revoked-here`), and the page and `status` say so. Two things are not
  looked at again: an advance that is `handed` since its start or close was claimed stays so, and stands in the ledger, when the
  claim is rejected later; and an answer that homelab refused, and kept, counts when homelab gives it after all, though the page said that it
  was void with its passkey.
- `ledger.ts` is that interface over the ledger agent's second socket, where the agent answers six things and nothing else
  (`Agent.owner` in `../ledger/agent/agent.ts`): a question as the agent signed it, the event of a command, that an advance or a dispatch is
  void, which of the owner's commands the ledger holds, all of them, and which of those it shows to be done, the same with what
  each command was (for `recover`), and what tasks are at now ([below](#carrying-out-a-command)). Each of the first five is looked at with the event that it was used, taken
  back or void by, and both have to bear the agent's signature: else the answer is `altered`, which says nothing of any command, so
  the commands wait and the verifier does not stop. The agent makes the event itself, from the command
  (`../shared/ledger/owner.ts`), and the guards make it once more and compare. `config.ts` names the socket in `ledger`; without
  it, and until it was there once, all is a trial: what is signed is `tried`, and is void once the ledger can be written to.
- `loop.ts` fetches commands from the site (`fetchCommands`): one long poll after another, which says what
  became of the last ones and is held for 25 seconds. After a failure it waits, up to 30 seconds, and goes
  on. Its head comment has what it does not trust the server with. `start` (`main.ts`) runs it, under launchd, until it is told
  to stop.
- `assertion.ts` checks a passkey's answer: every item by our own code, with our own reasons, and the
  whole again by the package.
- `state.ts` keeps `nonces.jsonl` and `audit.jsonl`, each line on disk before anything is done on it, and
  holds the state for one process (SQLite's lock, `node:sqlite`). It is also where the verifier stops
  (`Halt`): `write-failed`, `files-damaged`, `files-missing` and `files-old` (the ledger holds a command that these files do
  not, or has one void whose passkey is not revoked here) until a person has looked and started it again; `recovering` until
  `recover` was run to its end; `clock` until the clock is right again.
- `answers-out.ts` keeps `answers.jsonl`: what was asked, and how far each answer is on its [way to the session](#questions-of-a-session-to-the-owner) that has asked it. No command waits for that file, and a damaged line in it is passed over.
- `pushes.ts` tells the owner's phones that there is a question for him, by a loop of its own, and `push.ts` sends one notification ([below](#telling-the-owners-phones)).
- `keys.ts` reads and writes `keys.json`; `enrol.ts` judges an enrolment; `commands.ts` has the local
  commands. `keys.json` is read again at every command, so a revocation counts without a restart. A key whose registration
  was lost is there by its name alone, revoked: the ledger has that name, and the next key takes the one after.
- `recover.ts` is `recover`, for files that are gone, damaged or old (its paragraph below).
- `terminal.ts` is the terminal those commands talk with: a pasted text is one line of at most 16 KiB,
  counted and not shown; an answer that is to be typed is not taken when it comes with a paste's marks or
  more than five bytes at once; and what was not read is thrown away before the shell gets the terminal back.
- `config.ts`: `state` (the directory, 0700, of the verifier's user, on a disk that keeps owners: one
  mounted `noowners` keeps nobody out), `rpId`, `origins` and `enrolOrigin`, by default ADR-0072's, and for the
  loop `server` (the address of the site's upload port), `tokenFile` (the commands' token, 0600), `ledger` (above) and
  `launcher` (the launcher's socket, [below](#carrying-out-a-command)), and the two of `owner-answer`, `answers` and `owner` ([below](#whether-an-answer-is-the-owners)).

`enrol` ends with the owner typing the number it asks for and the fingerprint the web page shows, by hand,
in three tries at most. Any program of the owner's can write to his terminal and change his clipboard, so
only the page is to be read: a fingerprint in the terminal may be of a key such a program made, and the
command shows its own only once the passkey is registered. For the same reason he opens the page himself,
not by an address that stands in the terminal. And he does not register inside tmux or screen: there another
program can read what is shown and type for him.

This holds against a program that changes the clipboard or writes to the terminal, but for one way that is
left: a fingerprint pasted in pieces of up to five characters, once such a program has turned off the
terminal's marks around a paste. So he types it, as he is asked to. And it does not hold against a program
that runs as the owner and can type for him or change how his shell starts (tmux's `send-keys`, the system's
permission to control other programs): that one can go through the whole enrolment with a passkey of its own.
`keys` lists what is registered, and `revoke` takes it back.

### Carrying out a command

With `launcher` in its config the verifier has what the owner signed carried out by [the launcher](#the-launcher) (koine/0.4/A02/T01, design rows 36 to
57 of `progress/data/koine-0.4/a02-t01-design.tsv`). Without it nothing of this is run, and what it does, writes and reports is what it was
before (`verifier/tests/without-launcher.test.ts` holds it to a sample taken then). With a launcher and no ledger it does not start.

- `carry.ts` is one round of it, and its head comment says why a command is done at most once. A round asks the launcher what became of the
  commands that it has (`sync`), then goes through the queue from the start: not taken back, its passkey counts, it stands in the ledger, what it was
  signed for still holds, the session can take it. Then it is written down that it is handed over, and it is handed over (`do`). What nobody can
  tell is `unknown`, and is not done again: the owner looks, and signs anew.
- **What was handed over is back in the queue only when the launcher cannot take it any more.** That it has not received it (`none`), or has sent nothing
  of it (`not-sent`), counts when the 10 seconds in which it may take it were over before it was asked, or when it is another process. A `not-sent` counts
  also when the command was `received` first this time, or when it is the answer to the `do` itself: else it may be of the time before. Until then a withdrawal
  waits, and so does all else that would end the command.
- **How far a command is, and what the ledger says of it, are two things** (`stage` and `status`), and neither moves the other. The table of the stages
  is `shared/command/stages.ts` alone: which are over, and which can still be taken back. The stage has a line of its own in `nonces.jsonl`, for each change.
- For one task one advance or dispatch is under way at a time; another is refused (`in-hand`) with the number of the first until that is over.
- What a command was signed for is asked of the ledger agent (`tasks`): it works out the task's next step from its projection and the plan on koine's
  main, with the functions the page uses (`tasksNow` in `ledger/plan.ts`). While what it read is older than the commit that was signed, the command waits.
  An agent from before this does not know the question; then too it waits. What a command waits for, and since when, is in the log and on the site. While
  it waits the agent is asked every half a minute, and what that said last stands until then, also when the session is at work besides.
- 先停一下, 继续, a stop and a restart are not in the ledger. They are carried out at once, also while the ledger agent is away, and only within five minutes of
  being signed: the session or its process gets them then, and when 先停一下 and 继续 count as done the next item says.
- **先停一下 and 继续 are said again as a message is** (OD-D735; below, and by the same code), for what comes into a turn that is going on may be done there or not: when that turn is over and the next one has not begun, also with an agent in the background.
  Neither stops the turn that is going on: 先停一下 keeps the session from going on after it, and the site says so before it is signed. In this they differ from a message:
  - 先停一下 is done when a turn of its own is over in which the session said or did something, whatever it reports. 没有做, reported there, is its end as not done. What it reports in another turn does not end it, not even 停住了 or 做了: the turns that the agents in the background begin come after that.
  - 继续 is done as soon as the session says or does something in a turn of its own, or reports 做了 in another.
  - The later one ends the earlier at once. Before each time it is looked at whether the mark of the task is still what it has made it, and the task not closed. The five minutes are for the first time alone.
  - In each session they come before the messages and answers that wait to be said again. A launcher that was started again says them again too, for their words are in the program and not with the process that took them; and where the one before was stopped as it was about to, and the record does not have it, after ten seconds at rest or two minutes.
  - Where one came into other turns all four times, the site says so, and that the session had said 停住了, if it had before the last of them.
- What concerns a whole stage (核对阶段门, and a plan change or a notice of a stage) is not sent anywhere: the owner hands it to the project session.
- An advance that came while there was no launcher is not carried out: the owner was told then to hand it on himself. Nor is what was still in the queue when
  the config named none any more (one line in `nonces.jsonl`, at the first start without the key): on the site it is then as if there had never been one.
- `launcher.ts` is the client of the launcher's socket. It sends nothing before it has seen that the directory is one user's, closed to others, and that
  the same user is at the other end. The native module for that, `peercred.node`, lies beside the bundle. What it does not understand of one command or one
  session is that one's alone: a command is then `unknown`, or without its reason. It lets through what the site takes and no more (`TAKEN`, which a
  test compares with `deploy/atlas_server/commands.py`), for the site refuses a whole report for one thing. Of more than 50 sessions those that are open are
  told, then the ones that are stopped and had a command last, then those that were put away, the last first.
- The launcher counts tasks and does not know which of them are closed. It names those that it sees in the accounts (`tasks` in the answer to `sync`), the
  verifier asks the agent for them, 200 at a time (`TASKS` in `../ledger/agent/clock.ts`), and hands on what it hears with the moment it asked, by the clock that
  all processes of the Mac have in common. The agent says `complete` only where the event that closed the task bears its own signature, and names that event (`by`);
  of any other that is closed it says `open`. For on that word the launcher stops a session without a signature of the owner's. Of a name that only looks like that of a task, for the plan
  of its stage is read and has no such, nor has the ledger, it says `none`; while that plan is not read, as of a project that has none, `open`.
- That is asked every 15 seconds. Before a start is handed over it is asked once more if the launcher has named a task since, for one that it was told nothing of counts, and
  the start would be over with `full`. A stop, a restart, a pause and 继续 come before that and do not wait for it.
- `loop.ts` runs the rounds beside the long poll, 2 seconds apart while there is something to do and 5 while not. When something came of a command, the
  poll that hangs is given up and made anew. A server that answers a report with `400` is an older one, and gets for ten minutes the same without the newest thing in it, and if it refuses that too, without the next as well: that a session in the Antigravity App was put away (`withoutPutAway` in `carry.ts`), the sessions that lead a stage and how
  full each context is (`withoutLeads`), all that is of the App (`withoutApp`), what the sessions said (`withoutTalk`), what the fourth batch of T01 has added (`asBefore`), and then all that is of the launcher. So it lacks only what it does
  not know; what the report does not have is passed over. With `413`, for its length, it begins with what the sessions said. The log says whether it had taken the whole before. A launcher that is older is asked in the same order (`sync` in `verifier/launcher.ts`). One that
  had to leave the launcher out has the header `Atlas-Untold: launcher`: **not to say anything of the launcher is not to say that there is none.** That is said
  by `"launcher": null` alone, once the config names none and there was one, and only then does a page have the owner hand on what he signs. A result that
  cannot be noted as taken does not keep back the commands of the same answer.

**A message** (koine/0.4/A02/T02) goes the same way as an advance, and differs in this:

- **It is said at once** (`soon` in `WHEN` of `launcher/protocol.ts`, OD-D731): while the session is at work too, whatever else is under way for it but a stop or a restart, and before every step that waits. It does not get old as a pause does, and a later
  one does not take its place. It waits in the queue only while the session has another conversation since a `/clear`. An advance waits for a message that is not done with, as before. With a launcher from before OD-D731
  a message waits for the session to be at rest, as a step does; the verifier finds that out from its first answer. The parts are replaced in this order: the site, the ledger agent, the verifier, the launcher; until the last of them a message waits so.
- **What comes into a turn that is going on may be done there or not, and does not count.** Claude Code puts words of its own around it, that it is not from the user and not to be acted on. Both were seen on 2027-01-01, in real sessions of one and the same model: in the one trial
  none of 10 was done in that turn, in the other 11 of 12, messages and answers. Why was not looked into, so nobody is to count on either. The system prompt is not to teach the sessions to do it (`Arrival` in `launcher/claude.ts` says why). A session that has done it knows it by its number when it
  is said again: none of 9 was done twice. It is said again when that turn is over and the next one has not begun: Claude Code writes `turn_duration`
  into the session's record at the end of each, also with an agent in the background; where a version writes none, when the session is at rest. Most often it writes none for a turn that an
  error of the API broke off, such as a quota that is used up: then it waits for the next turn that has one, or for the session to be at rest. With no agent in the background that is at once, so that it is said again at once, and maybe for nothing. The next one has begun where an answer stands after that line, and then it waits for the end of that one; words
  alone count for a minute, for there are some that no turn comes of; and a session at rest has begun none (`nextHasBegun` there). The site says meanwhile that it is said again after the present turn at the latest. That the session reports with `done` that it
  has not done it, or has stopped, does not end it then; an answer does.
- **One that came as a turn of its own and is not answered is said once more**, when that turn is over, and then the session has come to rest or ten minutes have gone by, whichever is first: with an agent in the background a session is at work for hours. However long the turn is, it is not said again in it.
  After the second time the same counts, and then there is no answer. Each time it has the same number, and the next `seq`; a session is told that it does a number once. In all it is said four times at most; if the last time it came into
  another turn, the site says that it may not have been looked at. A launcher that was started again in between has not the text any more, and does not say it again; nor is it said again
  where the channel server of the session is gone, and ten seconds at rest without an answer are the end of it then. And one that was signed before a stop is not said again in a session that did not stop.
- **Of several each is said again by itself**, as they were signed, the next one when the turn of the one before is over (`sayAgain` in `launcher/launcher.ts`): of two at a time the second would come into the turn of the first. One that is answered, or over
  otherwise, keeps none back any more, nor does one that is not in the record two minutes after it was said again. The first time none waits for another.
- It is not in the ledger, as a stop is not; its text is in the verifier's files and never in a log. It is for a session and not for a task, so 先停一下 does not keep it back.
- It ends no advance and no message, and neither ends it: what the session does in the background goes on and is reported. Where that ended in the very turn of the message, or of a
  [notice](#notices-between-the-sessions), the session is at rest for a moment before it goes on: so of an advance that had something in the background it is said only after ten seconds at rest that the session did not report (DD-620).
- What he wrote comes into the session under a sentence of the launcher's, which says when he signed it, each line with `| ` before it (`quoted` in `shared/session-text.ts`): whatever it has in it, a tag too, stands
  within the quotation.
- The session answers once, with the tool `reply`. The launcher takes that from the session the message was for and no other, up to 4,000 characters in 200 lines, and not
  with characters that do not show or what looks like a key (`unfit`). **That list knows keys by how they look: one that looks like none of them goes through.** It has all the
  keys that the collector of the sessions hides (`deploy/atlas_sessions/mask.py`; `launcher/tests/messages.test.ts` compares the two). A refusal says why,
  and the session may answer again.
- The answer is in the launcher's `talk.json` before the session hears that it was taken, goes to the site with the verifier's reports (`talk`), and leaves that file once the site
  has stored it. Lost on the way, it is sent again; it stands on the site once. An answer that comes after the turn is over is taken too.

Two things to know when reading what is there:

- **That a command stands in the ledger says that it was signed and not taken back, and no more.** Whether it was done is on the site and in the
  verifier's audit. One that came to nothing stands in the ledger until it is taken back, and a batch can still be opened on it.
- **The agent knows fewer of the decisions that hold a task up than the page does**: those that name the task in the ledger, and those that the task's own
  wait names. The page also reads the tasks from the decision's row in the bundle. So a decision that was registered without its tasks, while
  no wait names it, does not keep back a command that is waiting already.

One gap is left in "at most once", and it takes a person: the answer to a `do` is cut off, and before the verifier asks again, both files of the
launcher are put back from a copy that has every line but those of that command. A launcher that is started on them says `none`, which counts, as it is another
process; nothing shows that the command was there, and it is done once more. The verifier asks again some 2 seconds later; when it was stopped as well, only
once it is up again. When it had heard `received` before that, the command is `unknown` and not done again. But from a copy that has the line
`received` of the command and not yet the line `sending`, the launcher gives it back as not sent, and it is done once more also when `received` was the last the
verifier had heard. So the launcher's files are not put back from a copy.

How it is installed, and how it is shown that no other user's program can change its files, is in
[deploy/README.md](deploy/README.md#the-verifier). `isolation.ts` (`npm run -s verifier:isolation:bundle -- <out.mjs>`) is a
part of that test alone: it plays the owner and the site to a verifier that runs, so that there is something in its files.

`status` shows how things stand before writing to the ledger is allowed: the passkeys with their fingerprints, and each command
signed so far with what became of it. It writes nothing, so the verifier may be running. Its exit status: 0, a passkey is in use, at least one
command is a trial or taken back, none is anything else but refused or void with its passkey, and nothing was ever written to the ledger; 3, no
passkey is in use; 4, nothing was signed yet, or all of it was refused or void; 5, anything else, such as a command that has another result, or writing allowed before;
1, it could not be read; 2, usage. `--json` gives one object with the same (`stands`: `ready`, `no-passkey`, `no-trial`, `other`), without the labels the owner gave his passkeys.

`resume-clock` is for one case: the Mac's clock once stood in the future, the audit log has that moment,
and the clock, right again, is now "behind" it. It shows both times and asks for a `yes`; the resumption is
a line of the audit log, and the clock is measured from there. Compare the clock with another one first:
were it wrong and behind, a command the server had held back would count as fresh.

`recover` (koine/0.4/A02/T01, design rows 84 to 90) is for `files-missing`, `files-damaged` and `files-old`: the state directory was lost, or
an old copy of it was put back. The verifier has to be stopped, the config has to name the ledger, and it runs in a terminal alone, once the
owner has typed the number it shows. He does not run it inside tmux or screen, for the reason he does not register there. That is for him to see to: the program
looks whether it has a terminal and no further, for nothing tells it for sure (`sudo` takes `TMUX` out of the environment, and a process above it may have any name).
What it does, in this order, and why, is in the head comment of `recover.ts`:
it gives the files that are there other names (`nonces.jsonl.before-1`), makes the two logs anew from what the ledger has of the owner's
commands, each as used, refuses all that was signed before this moment (`before-recovery`), and has him say of each passkey whether it is kept. While
`recovering.json` is there the verifier takes no command (`recovering`) and no other local command runs; cut off anywhere, it goes on when it is run
again, and what he had said of a passkey counts for a day. Where that file cannot be read, or the passkeys were written already, it is all done from the
beginning, and he is asked of each again; what is revoked stays revoked. Where he is to type something next, the whole line stands below, with the paths and the
user of the program that says it, and with the job of launchd's whose file starts it (`next.ts`). It writes nothing to the ledger, and touches no file of the
launcher's: that knows by its own journal what it was given before. It does nothing, and says so, when the Mac's clock is behind the last command in the ledger
or the last moment of the old audit log and of those that were put aside before it, unless he said after that moment that the clock is right (`resume-clock`), and when the state directory itself is gone, which the installer makes anew.
What it cannot see: the verifier's and the launcher's directories put back together, both from the same moment, look whole to either. And a command that was
refused because its moment was still to come (`early`) is known by the lost files alone: once that moment has come it would be taken, as one would that comes
then for the first time. Nor does it see a stop, a restart, a pause or its end, which are not in the ledger: where the clocks of the device and of the Mac were
both ahead when it was signed, the verifier takes it once more when that moment has come. The launcher knows it by its journal, and does not do it again.
`verifier/tests/recover.test.ts` has all of it, cut off at every change of a file, and `verifier/tests/bundle.test.ts` a run in a real terminal.

The samples are `tests/fixtures/command/`, written by `scripts/write-command-fixtures.ts`: `commands.json`
and `refused.json`, which the browser, Node (`tests/command/command.test.ts`) and the server
(`deploy/tests/test_command_samples.py`) read alike, and `browser.json`, the answers of a real browser for
a passkey that existed only in the run that wrote it. The page's tests are `tests/site/commands.test.ts` (what can be
signed, every word said, the sending again) and `e2e/commands-page.spec.ts` (the page at both sizes, signing for real); of signing elsewhere and
with a launcher `tests/site/launcher.test.ts` and `e2e/launcher.spec.ts`, and `verifier/tests/site.test.ts` has the page's commands carried out by the
verifier and the launcher;
`verifier/tests/loop.test.ts` runs the loop against the server itself, in one case with the page's own code and the ledger agent
too, `verifier/tests/ledger.test.ts` the verifier on the ledger agent, `tests/ledger/owner-socket.test.ts` that agent and
`tests/ledger/owner-events.test.ts` the guards alone, `deploy/tests/test_commands.py` the server alone. The
tests name the case they cover by its number in `progress/data/koine-0.4/a02-t00-cases.tsv`.
Of the carrying out, by the numbers in `a02-t01-cases.tsv`: `verifier/tests/carry.test.ts` has the verifier and the real launcher in one process, each stopped
before and after every line it writes and every request between them, and `verifier/tests/whole.test.ts` the whole way from the page to a session and back, with
the server, the ledger agent and the sockets as they are; what is not real in it is in the head comment of `verifier/tests/programs.ts`, which starts them. `e2e/whole.spec.ts` goes
that way once from the built site in a browser, where a passkey signs, in a job of its own (`.github/workflows/e2e.yml`).
Of messages and answers, by the numbers in `a02-t02-cases.tsv` (and, under "a message is said at once", by those of the eight cases of OD-D731): `launcher/tests/messages.test.ts` and `terminal.test.ts` (titles with T02) for the session's side, `verifier/tests/messages.test.ts` for
the way between, `verifier/tests/answers.test.ts` for `owner-answer`, `tests/site/messages.test.ts` and `e2e/launcher.spec.ts` for the pages; cases 21 and 22 are in `ci/verifier-mac.sh`.

### Notices between the sessions

A session sends the session of another task a notice with the tool `notify`, and that says with `ack` that it has read it (koine/0.4/A02/T02, design rows 35 to 72). Nobody has signed it: it is
information, and comes into the session under a sentence that says so, whose session has sent it, and each line with `| ` before it. Who sends it and who has received it the
launcher reads from the connection and its roster, and no tool asks.

- **There is no way from a notice to a command.** `launcher/notices.ts` has an account and a way to send of its own, and sees of the sessions what `Sight` shows it: it writes nothing into the journal, touches no
  mark, and opens, stops and restarts no session. All that a command has of it is that it waits while a notice is on its way into a session at rest, or its turn there goes on, so as
  not to come into that turn; after ten seconds without a trace of the notice it waits no more. What the owner has signed is first.
- It goes to a session of the launcher's that is there, at work or not; one that is being opened it waits for, two minutes at most. Otherwise, and over the limits, it stays on the site and is not sent later.
  The limits (`notices` of the config) are for a task, whichever its session: all that were taken count, sent or not. What is over them by more than `kept` in an hour is not taken, and counted.
- **It is sent once at most.** `notices.json` in the launcher's state directory, the account, says before each step that it is taken, and has no text; the text is in `talk.json` until the site has it. The account goes back
  seven days. One that was to be sent when the launcher stopped is looked for in the session's record, and never sent again.
- One with a `kind` is an event too, `notice.send`, and its receipt a `notice.ack`: only `prerequisite` and `criterion`, with an `about` of a fixed form and of one of the `projects` in the config, and no word of the text. The task that a notice is for is of one of these too, with a `kind` or without. What the other kinds are for
  and who answers them is in koine's `metadata.md` (告知与回执).

**A session's events are written by its own channel server** (`launcher/ledger.ts`), not by the launcher or the verifier, and as any session's through the [ledger agent](#guards-and-the-ledger-agent):

- It starts a program for each event anew (`writer.ts`, `ledger-writer.mjs` where it is installed), by absolute paths and with an empty environment, in a worktree of the project, for the agent recognises the project by that alone.
  The channel server itself stays in `/`. Nothing is written in the worktree, and nothing that lies there is run.
- Which worktree, `worktree.ts` finds right before: the task's own by its name, the last of several, else another of the project's. The launcher's log says which it was. Without any, the event is not written, and the session and the site say so.
- The program refuses by itself what is not on its list: another type than the five, another task's or project's subject, a project that there is not, and a new number for anything but a [question](#questions-of-a-session-to-the-owner) of the task's own.
- It asks again with the same id when no answer comes, for not quite a minute; then it says that nobody knows, and nobody is to write it again. One that waits in the agent's queue, or may, is asked after until it is
  stored or refused, and the session hears of it with the next answer of a tool. What the agent tells of events of others, each once, goes to the session whole, and to the site
  five with the notice and five with its receipt at most.
- Without `ledger` in the launcher's config a notice and its receipt go all the same, and are said not to be in the ledger.

### How far a session's batch is

A session of the launcher's reports with the tool `stage` where its batch is (koine/0.4/A02/T02, design rows 58 to 74), and the board shows it as it does what a session in the app writes with [the writing tool](#the-writing-tool). The eight phases, and
when each is reported, are in the tool's description (`launcher/channel.ts`); `opened` is a `batch.open`, each other one a `batch.phase`.

- **No word of the session's gets into the ledger by it.** Each parameter has a fixed form with an end (`launcher/stage.ts`), one more than there are is an error, and the task is the launcher's word. `basis`, the number of an answer or a decision, the program
  puts into the event's `note`. The program that writes the event checks all of it again.
- **A batch is opened only with criteria that the task has in the plan**, which no guard looks at. The program reads them in `origin/main` of koine's main checkout (`launcher/criteria.ts`, `koine` in the config): the object store alone, nothing is fetched, and nothing that is configured there
  is run. Where a criterion is not there, or that cannot be told within ten seconds, nothing is written, and the session hears which and by which commit. For the other phases the plan is not read.
- Whether the numbers are right, the batch is open, and the agents are those that were signed, the ledger's guards say, and the session hears their reason as it is.
- Reports are written one after the other, in the order in which they were made; five may wait. One that waited in the agent's queue, and is not there any more, is not written anew, for the board would go back to it; the session hears that it may report it again. Asking after it is an event that the ledger refuses, for the agent has no other way: where homelab goes away right then that waits too, and what is written for the task after it, by this session or its project's, is refused with it.
- Where the agent's answer is lost, its queue is looked at before the event is sent again (`launcher/writer.ts`): without homelab it may be waiting there, and would be there twice. What nobody knows after 50 seconds is asked after later, as what waits is, and the session hears what came of it.
- A session may have 60 written in an hour, a batch having about ten: the ledger is public and keeps what it has. Of those that are too many none is written, each time the session hears that, and the first is on its card. The channel server counts them, and begins anew with it.
- What the ledger does not have is on the session's card on `/sessions`: the last five, by batch, phase and why, and five of others' that the agent refused. One goes from there once it is stored, or one that was reported after it is. The launcher keeps them with the session in its
  roster, `launcher/unwritten.ts`.
- A report does nothing to a command: it is in no journal and ends none.

### Questions of a session to the owner

A session of the launcher's asks the owner with the tool `ask`, one to four questions at once, and what he answers on the site with his passkey is put into that session (koine/0.4/A02/T03, design rows 1 to 39). Each question is a `decision.open` with a number of its own, as one that the project's session
registers, so that the page, the answer and what a record cites of it are the same.

- **What a question is** `shared/ask.ts` says, for the channel server and for the [guards](#guards-and-the-ledger-agent): at most 600 characters, two to six options of at most 300 each. That one or several may be chosen, and which is recommended, which has to be the first, is put into the text by the program. The task, the
  session's name and the project are the launcher's word; the tool has no such parameter. Criteria have to be the task's own in the plan, and the letter of the project's decisions is read at the same place, `origin/main` of koine's main checkout: where that cannot be read nothing is written.
- **The ledger is public and keeps what it has.** So what looks like a key, a line break or a character that does not show, a mail address, a path of this Mac (`/Users/`, `/Volumes/`, `/private/`, `~/`), an address of a private or shared network and a name such as `x.local` or `x.internal` are not taken, and the
  session hears which question it is and what. **What has none of these forms is not found**: a person's name, the name of a private repository or of an account, a host without such an ending, a path that begins elsewhere, a secret in words, what a project does not publish, as the price or the serial number of a thing it has bought, and a blank that Unicode has as a letter or a symbol (U+3164, U+2800). The tool's description tells the session that all of it is public and what to leave out,
  and to refer to a file in the project's artifacts directory where he has to see more; that is all there is against those.
- **No question is registered twice.** `launcher/questions.ts` writes each step into `asked.json` in the launcher's state directory before it is taken. The numbers are asked for once, for all questions together: where the answer to that is lost the session hears that nobody knows, and the account says that numbers may have been
  given. Then the questions are written one after the other; one that waits for homelab counts as registered, and after one that is refused the rest is not written. A number that stayed empty is one in the account that has no `ledger`, or one that is `refused` or `failed`.
- **An answer is sent once the ledger has it**, and only one that was accepted with its question kept (`verifier/answers-out.ts`, `answers.jsonl` in the verifier's directory): none from before there was that file, or from while an older verifier ran. Without a launcher in its config the verifier keeps none and sends none. What becomes of the
  answer in the ledger is not touched by any of this.
- It has no time limit, and goes to the session at once, at work or not, also where the task is to pause, whose mark stays. One that has ended by itself is opened for it. One that the owner has stopped is not: the answer waits until he opens it again; and where it has outlived that stop, until he has something said there, a message or a restart. A task that is closed, another conversation in the session's place, a channel server from before this, and a
  passkey that was revoked before it was sent: then it is not sent, and the site says why. From another conversation in its place no question is taken either: the session hears that it has to be started anew first. A passkey may be revoked while the verifier is away, so an answer that it has not given again for a minute is not sent, the first time or again, until it is.
  It gives the launcher 50 at a time, those first that it has not given the longest, and waits at most five seconds between two rounds: so each of 550 has its turn in about 55.
- The message is an `owner-answer`, a kind that `questions.ts` alone sends, and only for a question in its account. All that the owner wrote, and the question, stand in it with `| ` before each line; above that are the numbers and the command by which the session [asks the verifier](#whether-an-answer-is-the-owners). It says so where the question was
  corrected since it was asked.
- **It is there once it was a turn of its own**, for what comes into another turn may not be done there ([a message](#carrying-out-a-command), which says why). When it is said again, and how often, goes by the rules of a message and by the same code (`launcher/again.ts`), and of several, messages and answers together, one is said again at a time, as they were signed. In this it differs:
  - It was read when the session has said so with `ack` and it was a turn of its own, in whichever order. A turn that broke off before the session had said or done anything in it, as on an error of the API or a stop, is none: it is said once more after that. A receipt for one that came into another turn is taken, and is not enough; with that, its own turn is the end, and no second receipt is needed.
  - Where it came into other turns alone it waits as one that was not sent yet: its session is opened for it, or waited for, and after the fourth time it waits until that is opened anew, which the site says. Then it is said up to four times more, its `seq` going on. Once it can never be said again, as with its passkey revoked or its task closed, the site says that it may not have been done.
  - After two turns of its own without a receipt there was none. Where nobody knows whether it got there it is not sent again. The time does not go by while the session is stopped; once that is put away with its task, there was no receipt.
  - A session that has another channel server than the one installed is sent none, the first time or again: each open one has, after a launcher with a newer one was installed. It waits until that is opened anew, which the site says too.
- **The account alone does not decide that it was not sent yet**, for it may be an old copy that somebody has put back. Before each sending the launcher looks for the number in the session's own record, from the beginning before the first: only what Claude Code marks there as come through the channel counts, not the number in a text. What is there was
  sent, and the site says that nobody knows what became of it. While that record cannot be read the answer waits. The session, too, is told to do nothing twice for the same number, whatever `seq` says, and to do now what it has only said that it has read.
  That alone is left where the copy is from the seconds after an answer got there and before its receipt: the record has it no more often than the copy says then, and so one that was read and done meanwhile is said once more.
- A question stays in the account for a week after its answer is over, and without one for 90 days. A file that cannot be read is left as it is: no question is taken then, and no answer sent, and the site says so.
- **Sessions in the app and in Antigravity ask as their projects have it**, and the number is registered by the project's session, as before. They do not register a question themselves with the writing tool: the answer would not get back to them, and the guards cannot tell them from the launcher's.

Tests, by the numbers of `progress/data/koine-0.4/a02-t03-cases.tsv`: `tests/ledger/ask.test.ts` has the guards and the numbers, `launcher/tests/asking.test.ts` the tool and the program that writes, `launcher/tests/questions.test.ts` the account and the sending, stopped before and after each step, `verifier/tests/answers-out.test.ts` the
verifier's side, `verifier/tests/whole.test.ts` all the programs together, `tests/site/asked.test.ts` the pages, `tests/ledger/ask-recorded.test.ts` the snapshot and the records.

### Whether an answer is the owner's

A text that comes into a session can call itself anything, and the number of a signed answer is public once the ledger has it. So a session that is to act on
an answer asks the verifier, which checked the signature (koine/0.4/A02/T02, design rows 53 to 57):

```sh
/Library/casxi-verifier/bin/owner-answer <number of the answer> <decision> [<option> ...]
/Library/casxi-verifier/bin/owner-answer wait <decision> [--for <minutes>]
/Library/casxi-verifier/bin/owner-answer merge <number of the answer> <decision> <owner/repository#number> <commit>
```

| Exit status | |
|---|---|
| 0 | The owner signed this answer, to this decision, with these options. |
| 3 | The same, and he wrote something of his own besides: what is printed is what counts. |
| 1 | There is no such answer, or it is to another decision or has other options; what he did sign under this number is printed. |
| 2 | The verifier could not be asked: it does not run or has stopped, or this was not installed. |
| 64 | The arguments are wrong. |

**Only 0 and 3 are the owner's word.** The answer is printed as one line of JSON. The program is called by that path and no other: it is root's, as its directory and
all it loads, and takes nothing from the environment of who calls it (`deploy/verifier/owner-answer`, `verifier/answers.ts`). The verifier answers the owner's user alone, and
only of a number that is given, but that with [the approval of a merge](#whether-a-merge-is-approved) it names what he has signed since. Before the program believes what it hears, it looks whose the socket's directory is and who is at the other end.

The question is not among the arguments: the verifier compared it with the ledger's when it took the answer, and its digest is printed. What the owner answered in the app
or in words he did not sign, and of that it knows nothing.

Where the verifier has a launcher, the question and its options as he was shown them are printed too, on the other output and as JSON, so that the session can compare them one by one (koine/0.4/A02/T03, design rows 44 and 45); `没有题面可比` is said of an answer from before they were kept, and that one is not compared. `通行密钥已吊销` says that
the passkey was revoked since. Neither changes the exit status; a session that an answer was put into was told there not to act on one of the second kind, but to stop and ask.

**`wait` is for a session that the site has not opened** (design rows 70 and 71), for no answer is put into that one. It runs in the background, asks every five seconds whether the owner has signed an answer to this decision, and ends with 0 and the answer once he has, or at once where he had; with 4 when the
time is over, 25 minutes if none is said, and it may be started again; with 2 where the verifier did not say it at the end. While the verifier is away it goes on asking. It writes nothing. What he says in the conversation it does not see: the session that has it written down ends the command itself.

### Whether a merge is approved

Where a merge needs the owner's word, a session of the launcher's asks for it with the tool `ask_merge`, checks the answer, and merges the commit that he has approved and no other (koine/0.4/A02/T03, design rows 40 to 49).

- **The question** is written by the program, in `shared/ask-merge.ts` alone. The session gives `pr`, in full (`owner/repository#number`), `head`, the 40 digits of the commit, and `why`, one line of at most 300 characters. The question has one fixed sentence with the PR and the commit in full, then the reason, and two options, `批准合并` and `不合并`. From there on it is a [question of `ask`](#questions-of-a-session-to-the-owner)
  like any other, with the same limits. A reason that has words of the fixed sentence in it is not taken, for it could be read as another PR's. So it says nothing of the PR's base, nor whether the checks have run: the session writes of them in `why`, looks at the base again before it merges, as the check tells it, and that checks have to pass is for the repository's own rules.
- **Which repositories**: koine, krepi, kalyx, kosmo, kyto and krino, all of `casxi-lab`. Of one that is not among them no question is taken, and no answer is an approval. For a trial `merge-test.json` names one more, as `"owner/repository"` and nothing else: one file beside the launcher's config, for the tool, and one beside the verifier's, for the check. It is root's or the owner's, and nobody else
  may write it; one that is not so names none. Else there is no such file.
- **The session is told the whole command** with the answer, with the numbers, the PR and the commit in it. `verifier/merge.ts` makes the question anew from the PR, the commit and the reason that stands in the one he was shown, and wants it to be the same to the letter, whoever has registered it.

| Exit status | |
|---|---|
| 0 | He has approved the merge of this PR at this commit: he chose `批准合并` and nothing else. The reason is printed, and what to merge with. |
| 3 | The same, and he wrote something of his own besides, which is printed before that: what he wrote comes first. |
| 1 | It is no approval of this, and why: there is no such answer, and what stands under the number if anything does; it is to another decision, PR or commit; the question is not one of `ask_merge`; he chose something else; the passkey is revoked; or he has signed another answer on the same PR and commit, not before this one; or he wanted it back, or nobody knows whether he did. |
| 2 | It could not be told: the verifier does not run, the one that runs is older than this program and does not know the request, or it has no question to compare. |
| 64 | The arguments are wrong. |

- **Another answer on the same PR and commit** is one whose question or options name both in full, in whatever words. What counts is when they were signed, not when they came; in one second neither is the later. One that still waits for the ledger may be about this, for its question is not known yet: then it ends with 1 and says which one that is and how long it has waited, and the session checks again in a moment, and asks him where it stays so.
- **He wanted it back**: a question is answered once, and an answer that is taken stands, so what he signs after it comes to nothing and is not in the ledger. The verifier has it all the same. Where it is another answer to the same question, or to another on the same PR and commit that is answered too, signed not before this one, that is not the same approval without a word besides, or a withdrawal of this one, it ends with 1, for whatever reason that was not taken, and the
  session stops and asks him. `recover` makes the verifier's files anew from the ledger, which has none of this: an answer from before that is no approval any more, and the session asks another time. An old copy of the files that is put back by hand in its place cannot be told from the right ones.
- **What is printed merges this commit or nothing**: for a repository with a merge queue GraphQL's `enqueuePullRequest` with `expectedHeadOid`, and for one without the merge request of the REST interface with `sha`, which GitHub answers with 409 once the PR has another head, and with 405 while the repository's rules do not allow the merge. Neither turns on auto-merge, which would take later commits
  too. A project that merges in its own way keeps to that, with this commit. After it the session reads back which commit was merged, with the third command; where that is another one it stops and says so.
- **He has written since**: how he takes an approval back is most often a message from the site. What is in one the check does not weigh, but it names each that he has signed after the approval, to whichever session, and each pause, and each stop that has not been carried out, above what to merge with, with the reason where one was not taken: these get old in five minutes, and an answer does not. The session stops where one is its own and says no, was not taken, or has not come yet. So it does for one that comes into the turn in which it merges: such words are not to be acted on, and to stop is not that.
- It merges nothing itself and runs nothing. **It does not see** what the owner says in the conversation, what he has signed and the verifier has not fetched yet, or an answer to a question that names the PR or the commit in another way; and which was signed first it has from the clocks of the devices. The session is told so, and that what it reads in the conversation before it merges comes first. Nothing makes a session check before it merges but what it is told: in the system prompt, by the tool, and
  with the answer. Where Claude Code's classifier stops the merge the session stops, says what it was to do, and has the owner say it once more in the app.

Tests: `verifier/tests/merge.test.ts` and `launcher/tests/ask-merge.test.ts`, by the numbers of `progress/data/koine-0.4/a02-t03-cases.tsv`.

### Telling the owner's phones

When there is a new question, the verifier sends a notification to the phones on which the owner has turned that on (koine/0.4/A02/T03, design rows 50 to 69). It says the project, the task and `有一道题`, and opens 待你决定; neither the question, an option nor the number of the decision is in it, in a log or in the
account, for a notification passes through Apple's, Google's or Mozilla's service and lies on a locked screen. Nothing of it is there without `push.json` beside the verifier's config ([deployment items](deploy/README.md#deployment-items), item 35).

- **Who does what.** The browser of a phone registers with its maker's push service and gives the site an address and two keys. The site keeps them (`deploy/atlas_server/push.py`, [The owner's phones](deploy/README.md#the-owners-phones)) and says which questions have no answer. The verifier alone has the key by which the push
  services know who sends, seals each message for its phone (RFC 8291) and sends it (RFC 8292): `verifier/push.ts`, with what Node has and no package. It goes to those three services and nowhere else, which is looked at once more there, follows no redirect, reads no more of an answer than its status, and gives up after 10 seconds.
- **When.** A question that the session of a task has asked is told once the last one of that task is 10 seconds old and there is no answer, those asked together as one (`有 3 道题`). One that another session has registered is told after 10 minutes, for that session asks in the conversation too. `push.json` can say other times: `{"task": 10, "others": 600}`, in
  seconds. A correction is no new question. A phone is told of what was registered after it was turned on, and of nothing that is older than a day.
- **Each once.** `pushes.json` in the verifier's directory has for each phone how far it is with each question, by the number of the event that registered it. That one is being sent is written there before there is a connection, and a verifier that was stopped just then does not send it again: the question stands on 待你决定 all the same. After a `429` or a
  `5xx`, and where the handshake was not done, so that nothing was written out yet, it is sent again: when the service says or after 30 seconds and then twice as long each time, five times in all, also by a verifier that was started again meanwhile. Later than that, no answer is the end of it. A clock that was more than a day ahead and is put
  right can have one ring once more.
- **It is apart from the commands**: another request to the site, `POST /api/push/next`, and another loop (`verifier/pushes.ts`). Whatever goes wrong in it is a line in the log, and no command or answer waits for it. A verifier without a launcher tells the phones as well.
- **On the page** 命令, under 手机通知, is one line while all is well. Where this phone lacks something it says what: the site has to be opened from the home screen (iOS), the browser has no push, or notifications are not allowed. `src/board/phones.ts` has the words, `src/views/commands/phone.ts` what is asked of the browser. Each time the site is opened the phone
  says that it is still there (`上次确认`). One that has the site open at both its addresses is two phones, and rings twice; the line of each says from which it was opened.
- **`public/push-worker.js`** shows a notification and opens the site at it, where the browser does not do that by itself, as iOS does from 18.4 on. It fetches nothing and keeps nothing, so a notification is shown when the login is over as well.

**When no phone rings**, look at the page first. `通知已经发给 n 台` says that the push service took it, which is not that the phone showed it: look whether notifications are on for the site in the phone's settings. `这台要重新打开通知`: press the button, on that phone. `通知停了：推送的钥匙不对`: every service refuses the key with `403`, as Google does after another one was made; each phone is
turned on once more. Mozilla's documentation has `401` for that, and of Apple nothing was found: then the list has `通知没有发成：推送服务答 401`, and the phone's own page still `这台要重新打开通知`. `Mac 上的验签器没有来问`, or no 手机通知 at all: the verifier's log has the reason, in lines that begin with `push:`:

| In the log | |
|---|---|
| nothing | There is no `push.json` beside the config |
| `no phone is told: there is no key yet (push-key)`, `… push.json is not …`, `… pushes.json is not …` | It tells none until it is started again with that put right. A `pushes.json` that cannot be read is left as it is: taken away, what it had sent is sent again where the question is less than a day old and has no answer |
| `no questions from the site: the site knows nothing of them` | The site is an older one. It asks again every 5 minutes |
| `no questions from the site: …` | Anything else with the site, as `it answers 401` or a network's error |
| `left out of what the site gives: …` | A question, its task or a phone is not as it should be. That one alone is left out, and of a question whose task is none of its project the project is told |
| `the account cannot be written: …` | As when the disk is full. Nothing more is sent until it can be |
| `phone 1 (web.push.apple.com): 201` | One went to the first phone of the list. After `no-answer` comes the reason |

Tests, by the numbers of `progress/data/koine-0.4/a02-t03-cases.tsv`: `verifier/tests/push.test.ts` has one push, with the examples of the two standards, `verifier/tests/pushes.test.ts` the loop, `verifier/tests/whole.test.ts` the way from a session's question to the push service, `deploy/tests/test_push.py` the site, `tests/site/phones.test.ts` the words, `tests/site/phone.test.ts` what a browser keeps, and
`e2e/push.spec.ts` the page and the notification itself. That last needs the whole Chromium (`npx playwright install chromium`) and what `e2e/whole.spec.ts` needs. Whether an iPhone shows one is tried by hand.

## The launcher

What the owner has signed is carried out in Claude Code sessions on the Mac, and the launcher opens, stops, resumes and restarts them and
puts the commands into them (ADR-0072 decisions 4 to 7 and 12; koine/0.4/A02/T01). The verifier judges whether a command is to be done, the
launcher whether it can be. It runs as the owner's user, holds no secret, and touches the sessions of its own roster and no others.
How the verifier hands a command to it is [Carrying out a command](#carrying-out-a-command). **It is not installed yet.** What it is to do is in
`progress/data/koine-0.4/a02-t01-design.tsv`, which the comments name by row.

`launcher/` is a program of its own as `verifier/` is, with its own `package.json` and lock file (`@modelcontextprotocol/sdk`, exact), type check and
tests, and atlas's tools:

```sh
npm ci && npm run -s native:build && cd launcher && npm ci --ignore-scripts
npm run typecheck && npm test                     # LAUNCHER_TERMINAL_REQUIRED=1: without tmux or the native module they fail, not skip;
                                                  # LAUNCHER_PEER_SUDO=1 (CI): `sudo -n` connects as another user, else that one is skipped
cd .. && npm run -s launcher:bundle -- <out.mjs>  # one file; beside it go peercred.node and the files it writes itself
node <out.mjs> --config <file> files | check | start
```

- `protocol.ts`: what the verifier and the launcher say to each other, `sync`, `do` and `answers`, with every state and reason. Its head comment is
  the description of it.
- `launcher.ts`: every command one step after another. Its head comment has what a launcher that was stopped anywhere goes on with.
- `journal.ts` and `roster.ts`: two of its files. In the journal a line is on the disk before what it says is done. No text of a command is in either.
  When a task's session was last stopped is read from the journal, so that it holds also once that session is gone from the roster. Two lines there are of a session and
  of no command: `archived`, that it was put away, with the event that closed its task and when that was read, and `dropped`, that it was taken from the
  roster, with its whole id. A launcher from before there were such lines stops at the first of them.
  The roster says how far the journal was written: when that is an older copy, what is open in it is `unknown` and is not done.
- `talk.ts`: the third, `talk.json`: what sessions answered to messages, and wrote in notices, and the site does not have yet.
- `notices.ts`: the fourth, `notices.json`, and all that is done with a [notice](#notices-between-the-sessions). `ledger.ts`, `worktree.ts` and `writer.ts` have a session's events written.
- `questions.ts`: the fifth, `asked.json`, and all that is done with a [question](#questions-of-a-session-to-the-owner) and its answer. `ask.ts` has the tool and its words, `ask-merge.ts` that for [a merge](#whether-a-merge-is-approved).
- `antigravity.ts` and `app.ts`: [the sessions in the Antigravity App](#sessions-in-the-antigravity-app), and how the App is asked.
- `host.ts`: tmux, on a server of its own, and the processes. `openingOf` makes the one command line there is; nothing of a
  command's text is in it, and no shell reads it.
- `claude.ts`: all that is read of Claude Code: its session file, its record, its status line and its screen, and the list of the dialogs that
  a key is pressed for. Most of these forms are documented nowhere, so **a new version of Claude Code is to be looked at here first**.
  What is not understood is not known: nothing is sent or pressed on it.
- `channel.ts`: the channel server, a second bundle inside the first. Claude Code starts one for each session, and it hears the process
  that launchd says is the launcher and no other. The session says what it did with the tool `done`, in one of three words, answers a message with `reply`, has `notify` and `ack` for the other sessions, `stage` for [its batch](#how-far-a-sessions-batch-is), and `ask` and `ask_merge` for [the owner](#questions-of-a-session-to-the-owner).
- `prompts.ts`: the two fixed texts at the end of the sessions' system prompt, the six sentences the launcher says itself, and those above a message, an answer and a notice. Which a restarted session gets goes by
  the ledger: that it may go on it is told only where its task is known to be open, by what was read within ten minutes; where that is not known it is to look for itself.
- `seats.ts`: how many tasks have a session, and whether one more may (OD-D684). The limits are the config's, `seats`: `total` for all accounts, `account` for each, and
  `closed`, the accounts in which none is opened, though `accounts` names them, for a session of a task may be there all the same. Counted are tasks, not
  sessions: those of the roster that are not put away, stopped or not, and those that a session of the accounts has in its title or one it had
  before, with a word after the number too (证明), but not one that reviews it (审查). A task that is closed or cancelled does not count; one of which the ledger was not asked, or gave no answer,
  does, and a title that is of no task (`none`) does not. It is looked at right before a new session is opened, and for nothing else: an advance, a restart and one that was put away need no seat.
  While the sessions of an account cannot be read no number is given, as it would be too small, and nothing is opened.
- `memory.ts`: once a minute, how much is swapped out in all and what counts against each process of the owner's (`phys_footprint`, by the same native module
  as the peer's uid), and which of the three lines that is over. Only that is told, with the names and sizes of the programs over theirs, to 512 MB: what is under them
  would be another number each minute. A program whose name has what does not show, or turns round how the rest shows (`PROGRAM` in `protocol.ts`), is left out. Nothing is kept from being
  opened by it.
- `others.ts`: whether another session of the owner's has the task, by its title and those it had before as for the seats, or has this very conversation, in the session files of
  every account the config names. Then nothing is opened for the task (`elsewhere`), and neither while an account cannot be read: the two would work on
  one task, and each on its own copy of what the other has done (DD-614). It is asked when a command comes that would open a session, a new one or one that is
  stopped, and once more right before the process is started. A restart asks before it stops anything, and is not done then; once it has stopped the
  session, only one that is seen elsewhere keeps it from being opened again, and not that an account cannot be read. A stop asks nothing. A session in
  the background that nobody has named has no title, and is of no task; a file that cannot be read is read once more, as it may be half written.
  **When after an update of Claude Code no task can be started any more, each coming back as `elsewhere` with `unread-<account>`**, look here first:
  the session files may have another form.

A session is ready, and is spoken to, when its channel server answers, Claude Code has asked that for its tools, and its session file says it is at
rest. A dialog that is not on the list gets no key; after 120 seconds the session is stopped and the answer says where it stood.
A command counts as delivered when the session's own record has it from the channel. When the record does not have it, nobody can know, and it is not sent again:
a message is said a second time only where the record has the first.

**Putting away.** Once a task is closed, its session is stopped and kept in the roster as put away (`archived`): it has no seat any more, and stands on `/sessions` in a
fold of its own. It is the one thing the launcher does that nobody has signed. So three things have to hold at once: the ledger says that the task is closed, by an event that bears
the agent's signature; that was read within the last ten minutes; and the session has been idle for ten minutes on end, as this process of the launcher has seen
it. A command in the background, being at work, waiting for a word, a state that cannot be read and a new start of the launcher begin the ten minutes anew. Right before the session is
stopped it is looked at once more, and goes on if its state is another or anything was written to its record in those ten minutes. Where nothing runs there is nothing to stop: a
session that has stopped is put away as soon as the first two hold, by whatever it stopped, and one whose record is gone, too.

- **A session that still has something to wait for after its task is closed**, as the 90 minutes before a worktree may be taken away, **has to have a command
  running in the background for as long** (`sleep` will do, so that its state is `shell`): else it is put away once it has been idle for ten minutes. The full text of 关闭 says so.
- **Two things that the owner does are not seen from the Mac, and do not keep it from being stopped**: what he has sent in the app within the last quarter of a second, before Claude Code has
  written down that it is at work (0.1 to 0.25 seconds, as measured); and what he has typed there and not sent. He has it opened again, and says it there.
- A signed 重启 opens it again, as the conversation it was. It has no seat then, is told that the task is closed and that it is not to go on by itself, and is not
  stopped again however long it is idle. Once it has stopped, by his hand or by itself, it is put away as before.
- It takes no account and no workspace in the config: either can be taken out, and it cannot be opened again then (`not-allowed`).
- A task that is cancelled lets go of its seat, and its session stays as it is.
- The entry in the app stays: nothing here can take it away. The page names the title to look for there.

**A session whose record is gone.** Claude Code deletes the records of old sessions after a while, and without its record a session cannot be opened again. It is `lost` when none of
the account's directories of records has a file with its id, and every one of them could be read; where one cannot, or the whole directory is not there, that is told and nothing
is concluded. Nothing is opened in its place. A signed 停止 takes it from the roster and gives its seat back, and the journal keeps its id. One whose task is closed needs none: it is put away, and stays there without 重启.

`deploy/launcher/install.sh` installs it, run as root (its head comment has how): the program, the config (`deploy/launcher/config.sample.json` has the form,
`launcher/config.ts` what each key is) and the fixed files are root's, in `/Library/casxi-launcher`; the roster, the journal
and the sockets are the owner's, at the paths the config names, on a disk that keeps owners. The roster and the journal are left out of the Mac's backups
([deploy/README.md](deploy/README.md#the-verifier)). The job is an agent of his login
(`deploy/launchd/launcher.plist`). The sessions are in tmux and stay when it stops.

The tests name the case they cover by its number in `progress/data/koine-0.4/a02-t01-cases.tsv`. `launcher/tests/launcher.test.ts`, `seats.test.ts` and `archive.test.ts` run the launcher on a Mac
that is made up (`world.ts`), and stop it at each of its steps; what it says of the seats and the memory is in `tests/fixtures/launcher/reports.json`, which the tests of
the launcher, the verifier, the server and the pages read alike; `launcher/tests/terminal.test.ts` runs it with tmux, the
channel server and a program that stands for Claude Code (`fake-claude.mjs`). No test starts Claude Code. `writer.test.ts` and some cases of `terminal.test.ts` write into a ledger through a ledger agent of their own (`launcher/tests/ledger.ts`), never the one that is installed.

### Sessions in the Antigravity App

With `antigravity` in its config the launcher opens sessions of tasks in the Antigravity App on the Mac too, and goes on with them (koine/0.4/A02/T04; the comments and the tests name the rows of
`progress/data/koine-0.4/a02-t04-design.tsv`, `a02-t04-states.tsv` and `a02-t04-cases.tsv`). A start that is for it has the workspace `antigravity`, and its account is one of the App's then: `Antigravity 1` has nothing to do
with `Claude Code 1`. Without the key nothing of it is asked, told or offered, and everything else is as it was.

| What is signed | What is done |
|---|---|
| 开工 | One conversation is opened, with the task's title, the model and the whole signed text, in the account that is signed in to the App. Where another one is, or the App is shut or cannot be read, nothing is opened, and the site says which it is |
| 开批, 写停止记录, 关闭, 解除阻塞 | The signed text is said in the session once that is at rest. Until then it waits in the verifier's queue, where it can be taken back |
| 停止 | Its turn ends, and so does what it runs in the background. The session stays where it is, and can be gone on with |
| 重启 | It is stopped, and then told in one of the launcher's own sentences whether to go on or only to say where it stands. One that was put away is taken out again first |

One thing nobody signs, as with Claude Code: once the ledger says that its task is closed, and it has been at rest for ten minutes with nothing in the background, the session is put away (archived) in the App.

**What is not done there.** The button is there and shut, with the reason beside it, and the launcher refuses the command as well (`app-cannot`). No other command takes its place.

| | Why |
|---|---|
| 先停一下, 继续 | A session hears nothing in the middle of a turn. What is said then waits inside the App, where nobody can see it or take it back |
| 写计划变更, 告知各项目 | Nobody could tell whether it was done: a session there has no tool to report with, and the ledger has no event for either |
| 发消息 | Not in this version: he says it in the App (OD-D712) |
| A [notice](#notices-between-the-sessions) of another session's | It is not sent, then or later, and stays on the site with the reason `app` |

**How it is done once.** The App keeps nobody from asking twice: it opens two conversations then, and does the same words two times. So `sending` is in the journal before it is asked, and it is not asked again. A conversation is looked for by its tag, which is of the
command's digest, and words by the number of the command in the steps of the session. That the App has answered is not that they are there. What nobody can tell is `unknown`, and he looks.

- **A start or a step is done when the ledger has what it asked for**, and by nothing else, for a session there cannot say `done`. When its turn is over and the ledger has nothing, the site says that, and the command ends when the next one is said.
- **Words may still wait in the App after a stop**, where the session went to work in the very moment in which they were said. Nothing takes them out of there, and they come in with the next words, whosever. Those of the launcher's say that they count no more. His own,
  in the App, have to say it themselves, and the site gives him the number.
- **What cannot be read is said to be so**, never that it is at rest, and never that it is gone: a session is gone when its own account is signed in and the App knows none by its id.
- **Where nobody can tell whether a session was opened**, it stays on the list without a conversation (`unsure`). It may also be in another account, if somebody signed in to that meanwhile. A start that is signed once more for the same account has that looked through again
  first; for any other account it is refused. Once he has seen that there is none, a stop takes it from the list.
- It takes none of Claude Code's seats (`seats.ts`), and the App has no bound of its own; the site says how many the launcher has there (OD-D719).
- Its sessions are in a file of their own, `antigravity.json`, which a launcher from before does not read. The report has them under `antigravity` and not among `sessions`, each by the first eight characters of an id that the launcher has made, without a title, an address or an id of the App's.
  The App's token is read by `app.ts` alone, anew for each call, and is in no argument, file, log, report or error.

**What it does not do, or cannot know:**

- **A session that was opened by hand, or by `agy-session`, in an account that is not signed in is not seen**: the App tells of the one that is signed in and no other. So a task that has one there can be started a second time. The launcher knows its own in every account.
- **The signed text comes in as a user's words** (OD-D730), for the App has no mark for words that are not. A fixed paragraph before it says what it is: a command that was signed on the site and put in by a program, and no leave to merge, to delete or to do anything else that he is to be asked about.
  That is text. Whether a session keeps to it is the session's doing, and was tried with one model alone ([deploy/README.md](deploy/README.md#deployment-items), item 36).
- **Nothing proves to a session that it is genuine.** Another program of the same user can ask the App as the launcher does, and write the same paragraph. ADR-0072, decision 11, says that against such a program nothing is done.
- Whether a stop also stops the swarm that the session has sent out was not tried. The site says so where he signs it.
- All of it rests on calls that are documented nowhere, as the App 2.43.1 answers them. **After an update of the App look first** (the same item). An answer of another shape is one that cannot be read.

What the pages make of it is in `src/board/antigravity.ts`: in which accounts a session can be opened and why in no other, what is shut, what can be signed of a session and what comes of that. Which way a step goes is `wayOf` in `src/board/acts.ts`, as for Claude Code.
Two parts of `src/views/commands/` know nothing of what they are for and can stand elsewhere: `Accounts.tsx`, one list to choose an account from, a group for each product, with why one cannot be chosen; and `Barred.tsx`, the buttons that are shut, with why beside them.
The cards of its sessions on `/sessions` are `src/views/sessions/InApp.tsx`. The launcher is asked again when it has the command, so a page that is not new signs nothing that is not done there.

`launcher/tests/antigravity.test.ts` and `antigravity-steps.test.ts` run the launcher on an App that is made up (`fake-app.ts`), and stop it at each of its steps; `verifier/tests/antigravity.test.ts` has the way between, `tests/site/antigravity.test.ts` and `antigravity-states.test.ts` what the pages say. In a browser `e2e/antigravity.spec.ts` has the pages with a report that is made up, and `e2e/whole.spec.ts` the whole way, from the signature to that App. No test asks the App.

## Deployment

The site runs as a private service behind authentik login, on an internal and a public host name; see [deploy/README.md](deploy/README.md).
The image (`deploy/Dockerfile`, built by the repository's `.github/workflows/atlas-image.yml`) holds the built site and a
Python standard-library server, never data. A Mac regenerates the bundle from its own mirror clones
whenever koine `main`, its export `ledger` or a component repository changes and uploads what changed in it with a token
(`python3 -m atlas_pusher` in `deploy/`, a launchd agent that stays). Server and pusher tests:
`cd deploy && python3 -m unittest discover -s tests -t .`.

A second program on the Mac, the collector (`python3 -m atlas_sessions`), reports the Claude Code sessions there, the
weekly usage and the heavy-jobs slots to the same server; it is not part of the bundle ([deploy/README.md](deploy/README.md#collector)).
Every quarter of an hour it begins `python3 -m atlas_sessions.tally`, which reports [what each task has used](deploy/README.md#what-each-task-has-used).
A command there, `deploy/agy-session`, opens the session of a task in Google Antigravity, carries messages between it and
Claude Code, and has Claude Code review ([deploy/README.md](deploy/README.md#sessions-in-antigravity)).
