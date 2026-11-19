# atlas

Private tracker for the casξ project. It generates its whole data model from koine (plans,
status pages, ADRs, history records, proposals) and the component repositories at fixed commits,
and renders it as an interactive site: version roadmap, dependency graphs, time line with
arbitrary periods, and linked pages for every project, version, milestone, task, criterion, ADR,
finding, owner decision, record, document and PR.

- Design: [docs/design.md](docs/design.md)
- Data contract: [shared/model.ts](shared/model.ts)
- koine metadata schema: [docs/metadata-schema.md](docs/metadata-schema.md)

This directory is the `atlas/` part of the private `casxi-lab/koine` repository (the coordination
repository, formerly `casxi-build`); the site's own history before the move is the second parent of
the import merge. It is not a separate repository: it has no AGENTS or CONTRIBUTING of its own, and
the rules below apply to it and to `.github/workflows/atlas-image.yml`.

## Rules for this directory

- Write all documentation, code comments and commit messages in English; commits use Conventional
  Commits with subjects of at most 72 characters, as in the rest of the repository.
- Describe the current design, interfaces, data contract and limits; keep project tracking, task IDs
  and work narratives out of these files (they belong in the coordination documents outside `atlas/`).
- Keep tests and fixtures here. Fixtures under `tests/fixtures/` are copies of coordination documents;
  the repository's document checks (`scripts/check-docs.py`) skip `atlas/`, and the extractor does not
  index it as documents.
- Checks: `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, and the server and pusher tests
  (`cd deploy && python3 -m unittest discover -s tests -t .`); the image workflow runs all of them.

## Use

```sh
npm ci
npm run sync      # read the repositories, write public/data/
npm run query -- entity <id-or-path>  # look up one entity in public/data/
npm run slice -- <task-id>            # the context one task needs, from public/data/
npm run dev       # local site
npm test          # parser tests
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
  `--ref casxi-build=…`. The extractor writes nothing to the working tree, its index or the
  repository: it runs only read-only git commands (`ls-files` without a file system monitor,
  `hash-object` without `-w`, `cat-file`, `log`) with `GIT_OPTIONAL_LOCKS=0`, so the index is not
  refreshed either. Limits: history (the timeline, record merges, document changes) is that of
  the working tree's HEAD; every source reference names the HEAD commit, so its GitHub link shows
  the committed version; a file only in the working tree has no history and gets the warning
  `timeline-path-unknown`.
- Exit status: 0 on success; 1 when koine cannot be read or an error diagnostic remains; 2 on a
  usage error (an unknown option or repository, a repository given twice, `--worktree` with
  `--ref casxi-build=…`).

`npm run query` answers questions about one entity from a bundle that already exists; it never
runs the extractor and never writes to the bundle:

```sh
npm run query -- entity krepi/0.1/F00/T02                            # the entity
npm run query -- entity docs/decisions/0036-kyma-into-kyto-and-hil.md   # the entity a file stands for
npm run query -- neighbors krepi/0.1/F00/T02 --edge depends --direction in
npm run query -- backlinks KD-72                                     # what mentions it
npm run query -- diagnostics plans/krepi-0.1.md --level info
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
- The bundle is read from `--data <dir>` (else `$ATLAS_DATA_OUT`, else `public/data/`): only
  `core.json`, and `backlinks.json` for `backlinks`. Output is text, or with `--json` one object
  whose types are in [shared/query.ts](shared/query.ts). npm prints its own banner on standard
  output; use `npm run -s query` (or `npx tsx query/main.ts`) when a program reads the output.
- Exit status: 0 when the argument names an entity, even when the answer is empty; 1 when it
  names nothing (one line on standard error, nothing on standard output); 2 on a usage error (an
  unknown command, option, edge kind, direction or level, or an option of another command) or when
  there is no bundle (`core.json`, and `backlinks.json` for `backlinks`, missing, unreadable, or
  not JSON of a bundle's shape).
- Time: a query takes at most 2 s, `tsx` start-up included. On a bundle of about 5,900 entities
  (`core.json` about 10 MB) each command takes 0.2–0.4 s, the first run after a while up to about
  0.6 s.

`npm run slice` gives the mandatory layer of the context one task needs, from a bundle that
already exists; like the query command it never runs the extractor and never writes to the
bundle:

```sh
npm run slice -- krepi/0.1/F00/T02                                  # text
npm run -s slice -- krepi/0.1/F00/T02 --json --data /path/to/scratch/data
```

- The layer is a list of segments. Each is a run of consecutive lines of one koine document as
  written, with its source: repository, path (for an archived file, its path in the archive),
  first and last line, and the commit the bundle read (a worktree bundle's HEAD). In this order:
  1. `task-row`: the task's row in its stage plan.
  2. `shared-criteria`: the blocks of that plan's 共用判据 section that the row names
     (`共用判据 XX`, `CP-n`, ranges such as `CP-1–CP-4`), in the order it names them. A block is
     a paragraph that opens `**XX：` with what follows it up to the next block or the end of the
     section, or a one-line list item that opens `- **共用判据 XX（` or `- **CP-…`.
  3. `status-row`: the task's row on its version's status page.
  4. `record`: the task's last three history records, each by its criteria line (the line naming
     the criteria its batch ticks), else by its first H1; the record's kind, day and file size
     come with it.
  5. `owner-decision`: the owner-decision rows, open or decided, whose tasks include the task.
  6. `finding`: the findings register rows, open or disposed, that are the task's: by the
     承接任务 column in a table whose last column it is, else by the tasks the extractor reads
     from 建议归属 (`Finding.ownerTasks`). Limit: that reading can take a backticked task id for
     one that declines the finding when a later clause of the cell declines something else; such
     a row is not in that task's slice until its page has the column.
  7. `dependency`: for each task it depends on (milestones and ranges expanded), that task's plan
     row, its status row and one line of each of its records (as in 4).
- Bytes: the layer's size is the UTF-8 bytes of the segments' lines, each with its newline; the
  source lines and the record details are not counted. The cap is 65,536 bytes, fixed in the
  command. Over it, segments are kept in the order above while they fit; the first one that does
  not fit is cut after its last whole line within the cap (dropped when not even its first line
  fits), and every later one is dropped.
- Text output: a line with the task and its title; a line with the layer's bytes, the number of
  segments and the cap (over the cap, also the bytes kept and how many segments were truncated and
  dropped); each segment kept, whole or truncated, as a line
  `=== <name>  <repository> <path>:<lines> @<commit>  <size>` followed by its lines as written;
  then, for each dropped segment, a line
  `dropped  <name>  <repository> <path>:<lines> @<commit>  <bytes> bytes`. The name is the kind,
  followed by the block code or the decision or finding id (`shared-criteria AT`), or for a
  dependency by the task and the part (`row`, `status` or `record`); `<lines>` is `<first>` or
  `<first>-<last>`; the commit is abbreviated to 7 characters; `<size>` is `<bytes> bytes`, or for
  a truncated segment the lines and bytes kept of the whole; a record's line ends with its kind,
  day and file size. With `--json`, one object of the types in [shared/slice.ts](shared/slice.ts):
  the task, the cap, the bytes and the bytes kept, and every segment in order with its kind,
  source, bytes, whether it was cut, and the text kept.
- The bundle is read from `--data <dir>` (else `$ATLAS_DATA_OUT`, else `public/data/`):
  `core.json` and the text shards under `docs/` that hold the documents quoted. To slice a task at
  another commit or in a working tree, first write a bundle with `npm run sync -- --ref …` or
  `--worktree …` and `--out`.
- Exit status: 0 with a slice, a truncated one too; 1 when the argument is not a task of the
  bundle (an unknown id or the id of another kind of entity: one line on standard error, nothing
  on standard output); 2 on a usage error or when there is no bundle (`core.json`, or a shard it
  needs, missing, unreadable or not of a bundle's shape, or without a line the slice quotes).

## Deployment

The site runs as a private service behind authentik login, on an internal and a public host name; see [deploy/README.md](deploy/README.md).
The image (`deploy/Dockerfile`, built by the repository's `.github/workflows/atlas-image.yml`) holds the built site and a
Python standard-library server, never data. A Mac regenerates the bundle from its own mirror clones
whenever koine `main` or a component repository changes and uploads it with a token
(`python3 -m atlas_pusher` in `deploy/`, a launchd agent). Server and pusher tests:
`cd deploy && python3 -m unittest discover -s tests -t .`.
