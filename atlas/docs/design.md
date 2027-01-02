# atlas design

atlas is a private website that tracks the whole casξ project — global overview and
micro-level exploration — generated entirely from koine (plans, status pages, ADRs, history
records, proposals, other docs), the git history of koine, and the component repositories.
No fact is hand-curated; the only hand-written configuration is presentation (`shared/config.ts`).

UI language: Chinese (labels as in koine). Code, comments and repo docs: English.

## 1. Sources and how they are read

- Repositories are read under `$REPOSITORY_ROOT/projects/calculator/repos/<repo>` (default
  `REPOSITORY_ROOT=$HOME/Documents/Repository`); override with `CASXI_REPOS=<dir>`. Never hard-code
  user names or volume names.
- Read **committed** content, at `origin/main` (fallback `main`) or at a revision named with
  `--ref <repository>=<revision>`, through `git cat-file --batch` and `git log`. The one exception
  is `--worktree <dir>`: koine's tracked files are read from that working tree at their
  working-tree versions, with history still from its HEAD (`WorktreeSnapshot` in
  `lib/context.ts`). Never `git fetch`, never any git command that writes to a repository, its
  index or a working tree (`GIT_OPTIONAL_LOCKS=0`, so not even an index refresh).
- Detailed format specifications (exact headings, columns, regexes, counts, edge cases) are in the
  survey files: `$REPOSITORY_ROOT/projects/calculator/artifacts/casxi-atlas-survey/{plans,status,adrs,history,git,components,governance,homelab,oldviz}.md`.
  Read the one for your module before writing a parser. The ID, range and table rules of the stage
  format are judged by `extractor/sources/stages.ts`, `stage-pages.ts` and `id-ledger.ts` (ported from
  koine's `scripts/check_krepi_stages.py` by koine/0.3/A01/T01); a parser follows them (IDs use ASCII
  look-arounds, ranges use EN DASH, cells split on unescaped `|`).
- Front matter (koine's `docs/governance/metadata.md`, the only source of the keys, kinds and
  relation types the extractor knows: `extractor/lib/metadata.ts` reads its tables at the commit
  read) is preferred when present; otherwise derive.
  Record `fromFrontMatter` and a confidence level.
- Parse tables by **header text**, not position. Header or vocabulary drift goes to
  `diagnostics` (never throw for a single bad row; never silently drop).

## 2. Repository layout and ownership

```
shared/model.ts        data contract (owner: lead; changes only by the lead)
shared/config.ts       presentation config
shared/query.ts        JSON output of the query command
shared/origins.ts      the origin marks of core.json: the fields marked, how one is read
shared/slice.ts        JSON output of the slice command
shared/replay.ts       JSON output of the replay command
shared/candidates.ts   JSON output of the candidates command
parse/                 the one syntax layer: only these modules import the Markdown and YAML packages
  md.ts                remark/mdast helpers: sections by heading, tables by header, links, blocks,
                       fenced code, line numbers
  syntax.ts            the syntax read and rendered: remark-gfm and remark-math after remark-parse
  text.ts              plain text of mdast nodes (heading text for anchors)
  frontmatter.ts       front matter split + YAML parse (package `yaml`)
  slug.ts              GitHub-compatible heading anchors (github-slugger)
  file.ts, workspace.ts, main.ts  a working tree's syntax facts and the `npm run parse` command
extractor/
  main.ts              orchestration: read → parse → join → write bundle (lead/integrator)
  lib/git.ts           git access: refs, first-parent commits, changed files, cat-file batch reader,
                       a working tree's tracked files
  lib/history.ts       the first-parent history every reader replays (a working tree's branch that
                       merged main in: main up to K, then the branch; status pages and data files
                       merged by line, by Myers' diff, a row both sides added there once)
  lib/ids.ts           ID regexes, ranges, normalisation, mention scanning (ASCII look-arounds)
  lib/metadata.ts      the tables of koine's docs/governance/metadata.md at the commit read (keys, kinds, groups)
  lib/documents.ts     the tables of koine's docs/governance/documents.md at the commit read (categories,
                       frozen list) and a file's category and lifecycle
  lib/origins.ts       the collector of the origin marks
  sources/plans.ts     stage plans, project plans, target scopes, roadmap, capabilities
  sources/status.ts    status pages, progress/README, registers
  sources/ledger-registers.ts the decisions and findings of the switched projects, from the ledger's events
  sources/stated-decisions.ts the switched projects' decisions no register holds, from a data file and heads
  old-reading/         the functions that read a fact from wording, for what D3 of koine/0.3/A02/T01 allows
  sources/adrs.ts      ADRs and decisions
  sources/records.ts   history records and proposals
  sources/docs.ts      document index + text shards for every Markdown file; the frozen-material warnings
  sources/components.ts component repositories (tags, merges, krepi verification registers)
  sources/contracts.ts the contract-type documents of the public implementation repositories
                       (PUBLIC_REPOS, lib/repos.ts): the entity kinds component and section (not the
                       component repositories above)
  timeline.ts          first-parent reconstruction: status changes, register add/remove, events, burn-up
  join.ts              cross-entity joins (task ← records/batches/criteria/PRs/findings), edges, backlinks
  component-refs.ts    the components a task names (Task.components) and their two info diagnostics
  search.ts            search documents
  search-shards.ts     search shards and their manifest (search.json)
  board-file.ts        docs/board.json: what of core.json a phone's first screen reads
query/main.ts          query command: one entity, its edges, backlinks and diagnostics, or a project's
                       board (query/board.ts), from a bundle
slice/main.ts          slice command: one task's mandatory layer and pointer layer, from a bundle and
                       read-only git for the context entries and contracts the bundle does not hold
replay/main.ts         replay command: the slice at the commit before each start record against what
                       that record cites (bundles from the extractor; read-only git)
candidates/main.ts     candidates command: backfill values of the four document kinds' front matter,
                       from a bundle (and read-only git for snapshot commits)
diff/main.ts           diff command: what two extractions differ in, each side a bundle already
                       written or koine at a revision or working tree extracted in a child process
diff/compare.ts        the comparison: entities, edges and diagnostics added, removed, changed or
                       moved between two core.json, each with its source
ci/main.ts             CI entry of the extractor: koine at one commit of this checkout, the public
                       component repositories cloned anonymously, the warnings listed and compared
                       with koine's warning register at that commit (ci/warnings.ts)
scripts/               fixture bundle for the site, golden samples of the slice command and of the
                       contract reader (write-slice-golden.ts, write-contract-golden.ts)
tests/                 vitest unit tests, fixtures copied from real docs
src/                   the site (React 19, Vite, Tailwind 4)
src/data/              the site's data: the bundle and the live channel
src/board/             what the overview, project and version pages say is wrong, waits for the owner and
                       is in progress, the items of a stage gate, how far one task is and what comes next
                       (task.ts), and the open pull requests (pulls.ts): pure functions of the bundle and
                       the live channel's snapshot
e2e/                   Playwright end-to-end tests + screenshots; ci.txt lists the cases CI runs
deploy/                container + server for the homelab service (later)
```

Every source module exports a pure function `parseX(input, ctx) → { entities, edges, diagnostics }`
that takes file text (and SourceRef info) and returns model objects. I/O lives only in `lib/git.ts`
and `main.ts`. This keeps parsers unit-testable on fixtures and reusable for historical snapshots
(timeline) and for the koine backfill generator.

## 3. Bundle

Written to `public/data/` (git-ignored):

- `core.json` (Core): entities except document text, edges, diagnostics, repo heads.
- `timeline.json` (Timeline): first-parent commits, change events, burn-up series.
- `backlinks.json` (Backlinks).
- `search.json` (SearchManifest): the search shards, in the order the site fetches them.
- `docs/<shard>.json` (DocShard): document text in shards of ~512 KB, gzip-friendly; the site
  loads a shard on demand.
- `docs/board.json` (Core): what the overview and the board read of `core.json`, some tens of KB compressed; a phone
  that opens one of them begins with it (README, The first screen of a phone).
- `docs/search-<name>.json` (SearchDoc[]): the search documents of one stage or other group, at most
  1,500,000 bytes; the palette fetches them when it opens.
- `manifest.json`: file list with sizes and SHA-256 (so a deploy step can upload incrementally).

The site must work both when served same-origin with these files (homelab service, `vite dev`,
`vite preview`) and, later, when the bundle is inlined; keep all data access behind `src/data/`.

## 4. Site

Routes (React Router, browser history; a hash-history build flag `VITE_HASH_ROUTER=1` exists for
static hosting without SPA fallback):

| Route | View |
| --- | --- |
| `/` | 总览: what is wrong now, the figures of 合计, the first three things that wait for the owner, of which one opens in its place, a row for each task in hand, project cards (current version progress ring, the counts of the board, blocked, next checkpoint, last change; on a phone the share done, its bar and what is blocked, the others behind a button), all following the ledger without a reload; then R-stage strip, changes in the last 7 days, open findings per project, merged PRs ([below](#the-overview)) |
| `/board` | 进度看板: a row per project in progress and five columns, 可开工, 进行中, 等你, 阻塞, 今日完成, the tasks under each other in a cell, each with what of its budget is used, its batch, phase, checks as small squares, whom it waits for and which session works on it, of one that can begin for how many days it could have; on a phone a block per project, 等你 first, with a label before each task, a project in which nothing waits for the owner or is blocked as one line. All of now, following the ledger without a reload |
| `/decisions` | 待你决定: what the owner has to approve, to settle or to answer, by the ledger and by the sessions that ask in the app, the longest first, one open at a time with its choices, pull requests, basis and conditions, and a link to the session; a question the site has is signed there; with a launcher the tasks that can be started, each with its button and for how many days it could have been; what the projects' sessions do and what can wait as a line each. All of now; `#<number>` opens one. The number beside the title is the one in the sidebar and in a phone's bottom bar. The column 等你 of the board has the tasks of this list, so its own number is of tasks: a question that holds up two is one here and two there, a session without a task is here alone, and a task the owner has paused is there alone |
| `/roadmap` | 版本路线图: project lanes, versions as nodes ranked by dependency (not schedule), pairing rows, cross-project edges by kind, frozen predecessors; click → version |
| `/graph` | 依赖图: interactive milestone/task DAG for one or more versions (ELK layered), compound milestones, collapse/expand, focus (upstream/downstream), critical chain, queue + active-slot overlay, cross-project edges |
| `/timeline` | 时间线: arbitrary period (presets, date range, commit range, brush over a daily activity histogram), event feed grouped by day/project/kind, burn-up per version, "what changed between A and B" summary. The feed of a period that goes up to now also lists what the live channel brings before the bundle has it (events of the ledger, pull requests, checks), marked 实时; every number is of the bundle alone |
| `/sessions` | 会话与用量: what the sessions ask of the owner in the app, each a way to its place on 待你决定; how long the weekly quotas of the Claude and the Antigravity accounts last, on one time axis; the Claude sessions on the Mac as a table, those that wait for the owner first, each with its task, how far that is and a link to the app; above them those the launcher opened, each with its buttons, 发消息 among them, with how many seats are taken, whether the memory runs short, and in a fold those whose task is closed; the heavy-job slots and the memory. All of now, from the live channel ([below](#the-page-会话与用量)) |
| `/usage` | 用量统计: how much the sessions of each task and of each project used, of Claude Code and of Antigravity, in dollars by the price list, as a part of an account's week or in tokens, by day, project, account and task, with the figures of one task beside it, its batches and phases among them, and the projects' own sessions along the time by the hour or by the day; of any stretch of time, beside the one before it, of several projects and accounts at once; the filters, the order and the open task are in the address. All of now, from a report of the Mac's tally that only this page asks for ([below](#the-page-用量统计)) |
| `/commands` | 命令: the owner answers the open questions, has a task started, a batch opened or a task closed, and takes a command back, each signed with a passkey and carried out by the Mac alone, a card for each with the parts of a decision's card (number, state, project label, day, tasks), its agents one line until it is opened; with a launcher that gives the answers on, 消息: the box to write to one of its sessions, and what was said in both directions; what became of the last commands; once the verifier tells phones, 手机通知: whether this one is told of a new question, in one line, and what it lacks; the registering of a passkey. While nobody could judge a command the page says why and nothing can be signed |
| `/tasks`, `/adrs`, `/findings`, `/decisions/list`, `/docs`, `/prs` | lists: filter, sort, group, virtualized. `/prs` begins with the open pull requests, following GitHub and the ledger without a reload: each with its checks (unfolding one by one), its batch and what of the budget is used, whom it waits for, its review, whether it can be merged and what its merge makes effective ([below](#the-open-pull-requests)); those of forks apart, by number and counts alone. The merged ones are the list below. `/decisions/list` (决定清单) has the decisions of the bundle; it is reached from 待你决定 and from the registers of a project |
| `/e/<entity id>` | entity page for any entity (task, milestone, version, project, ADR, decision, finding, OD, record, doc, PR, stage, capability, scope item, sample); the project and version pages: below. The page of a task first says which session works on it, where on its road from start to close it is ([below](#the-page-of-a-task)), how far its batch is, whom it waits for and what comes next, which is signed there: 进度 beside 下一步 (one under the other on a phone), following the ledger without a reload; then 判据, 批次, 产出, 发现, 依赖, 状态史, 原文 |
| `/quality` | 数据质量: diagnostics, unresolved references, records without metadata |

Project page (`/e/<project>`), after the header: its tasks in progress, one row each as on the
overview, with the pull requests of no task; the track of its versions; the milestones of the current version; then
the figures, the recent changes, ADRs, registers and pull requests.

Version page (`/e/<project>@<stage>`), after the header: its tasks in progress; its milestones, a dot
for each task; the stage gate, the plan's items with links to the tasks they name and to the records that closed them,
without saying whether an item is met; then the figures, the plan's row, the burn-up, the checkpoints, the
dependency graph, relations and registers. A version not instantiated has neither tasks nor a gate, and its figures
are in the header.

- On both pages the parts that show states follow the live channel without a reload; on a past day they show that day's.
- A dot has one of five states (planned, going, waiting for the owner, held, done), told apart by shape as well as by
  colour; one with a batch in flight is filled by its phase. A legend stands beside the milestones.

### The page 会话与用量

(`/sessions`, koine/0.4/A01/T03; its rules are koine's `progress/data/koine-0.4/a01-t03-quota.tsv`, the fields it rests on
[deploy/README.md](../deploy/README.md#the-usage-of-the-last-two-days).)

- **Where what is.** `shared/usage/forecast.ts` works out from a reading what state a quota is in, when it is used up at the
  pace of the last 24 hours and of the last 6, which accounts have room left until when, and what comes next: of numbers and
  times alone, the time given, so that another page can use it. `src/board/usage.ts` has every sentence,
  `src/board/quota-lanes.ts` the places of the lines, marks and words of the chart, `src/views/sessions/` draws them.
- **The chart** is drawn as SVG, without a library: the last 2 days and the next 7, a lane for each quota in three groups
  (Claude Code; Antigravity's Gemini; its Claude and GPT). The band is the week it is in, the line what was used, its
  upper edge 100 %; broken is the pace of the last 24 hours, dotted that of the last 6, a triangle where it is used up, hollow
  where that is not certain, a bar where the quota is given anew. The marks differ in shape, not by colour alone.
- **It is read** hour by hour with the pointer or with ← and → (a day at a time with Shift). The axis is a slider for a screen
  reader, and its value is the whole readout; each lane has its sentence for a name.
- **Nothing is worked out of what is not known.** Without a reading there is no line and no time, only 没有读数 with the
  reason and what was read last; an account nobody is signed in to says 没有登录, and its last reading is not one of now. What was
  read before a quota was given anew stands in the small print until there is a new reading. A week that has just begun to be used says 还说不准, with both paces in the small print and no green tick. A report of an
  older collector shows what is used and when it is given anew, and says that nothing is worked out.
- **How many accounts can be used** is worked out from each one's own pace. That the others are used faster once one is
  used up is not in it, and the page says so.
- **On a phone** the first line is how many Claude accounts can be used now, then the next three things to come, then a block
  for each account, its lane behind 走势. The sessions are a block each, those that do not wait for the owner behind a line.
- **The sessions of Antigravity** (koine/0.4/A03/T05) stand among those of Claude Code in the one table, told apart by the account,
  `Antigravity 1 · north-2`, and from 1400 px on by the product under the session's name. The way there ends at the front page of its
  Remote Control: the address of a session would have its id. Their titles are not sent: the column has how such a title begins,
  with 审查 or 其他 after it for one that is not the session of the task. When they cannot be read, or not all are there, a line above says so and why.
- **An account** is the product and its number with its short name, `Claude Code 3 · north-2`, on every page (`accountName` in
  `src/board/sessions.ts`), in plain characters, so that it can be copied; without a short name `Claude Code 3` alone. The
  reports, the config of the collector and the ledger call it `账号 3`, which no page writes of its own (OD-D723); what a
  session asks and the text of a record stand as they were written. In a list the first alone has the product,
  `Claude Code 1 · alpha、4 · delta`; the strip along the axis has the numbers alone, beside its title 还能用的 Claude 账号.
  Where a name may break is the matter of `src/components/Names.tsx`, through which every sentence with an account goes: first
  before the short name, then after the hyphens of one that does not fit in a line, and never within `Claude Code 3`, before
  the dot or within a word. The mark after a name stays with it. In a list of the accounts that can be used, and where a
  session is named with its account, a name goes to the next line as a whole, and from 1400 px on, in the narrow column beside
  the axis, each account of such a list has a line of its own.

### The page 用量统计

(`/usage`, koine/0.4/A03/T03 and T04; what is on it is koine's `progress/data/koine-0.4/a03-t03-pages.tsv` and `a03-t04-pages.tsv`, the stretches of time
`a03-t04-ranges.tsv`, the fields it rests on `a03-t03-upload-fields.tsv` beside them, and how the Mac works them out
[deploy/README.md](../deploy/README.md#collector).)

- **Where the figures come from.** `src/data/usage.ts` asks for `GET /api/usage` while the page is open: at once, every 10
  minutes and when the page comes back to the front, with the ETag of what it holds, so that nothing is worked out again
  while there is nothing new. They are neither in the bundle nor in the live channel. The name of a task, how it stands and its batches
  come from the bundle and the live ledger by the functions of the board, the short name of an account from the topic `sessions`.
- **Where what is.** `shared/usage/range.ts` knows the stretches of time, `shared/usage/tally.ts` filters the report and adds it up, both of
  numbers and times alone, so that another reader can use them. `src/board/usage-page.ts` has the sentences, the rows of the table and the filters as the address has them,
  `src/board/usage-steps.ts` those of the batches, the phases and what a task takes, `src/board/usage-leads.ts` those of the projects' own sessions along the time,
  `src/board/usage-chart.ts` the places of the columns, `src/views/usage/` draws them, and `src/views/usage/open.tsx` has the steps of the history.
- **What is counted how.** Money is whole ten-thousandths of a dollar until all is added. The report counts hours from a midnight in
  Los Angeles, and which day one is of is asked of the calendar: a day may have 23 or 25. A part of a week is an account's money by what a percent
  of its week is worth, always with 约; an account for which that is not known is named and not in the sum, and where it leaves nothing of one kind of session there are no shares. Until a project
  opened its first session for a task, its tasks were done in its own session: that part is drawn pale and is in no share. A
  project without such a session, and the sessions that found one, have no such part.
- **Antigravity** is in the report by session from its second form on (its fields are koine's `progress/data/koine-0.4/a03-t04-upload-fields.tsv`), and `tally.ts` cuts its sessions into the same entries as
  those of Claude Code: money and the tokens that came out are one sum, while the requests, the input and what was read from the cache stand by product, with 没有这一项 for the cache write that Antigravity does not
  tell of. What it did for a task beside the session that did it, a review nearly always, is in all that the task used, and has a line of its own beside the task with how many sessions, how much and which part of the
  task that is, and one line of its sessions, which opens; the same for a project where nobody knows the task. A session of Antigravity that did the task itself counts as any other. When a
  task or a project began, how long it was active and what is pale go by those that did the work alone. A task of which only a review was found is in the sums and in the table, is marked 没有查到自己的会话, has — for its hours, and is not among those
  whose middle one is told. A review is a session that someone opened, not an agent of another, and so counts as a main session, which the cell of the agents' part says.
  The foot has what of each product belongs to no task and no project, by whose prices and of which day the money is worked out (`PRICED`; a test holds it to the program of the Mac), and what is not in the figures.
  A review by Claude Code, which its title says, is counted in the same way and named by its product, each of the two by itself where both have reviewed.
  Without that and without a session of Antigravity in the report, and one of the first form has neither, no place speaks of a product.
- **A percent of a week is of one quota alone.** Claude Code has one a week, Antigravity one for the models of Gemini and one for the others, and a percent of one is never added to one of another. The sums, the charts,
  the table, the shares, the stages and the middle one are those of Claude Code, or, with Antigravity or none but its accounts chosen, those of its Gemini models (`forView`); a sentence of its own under the first one says what the others come to, and so does a line
  under the table of the accounts. The tasks that used none of the one that is counted are not in the table, and their number is under it, of what is chosen where something is. The figures of a whole task or a whole project
  follow nothing that is chosen but the unit: they are of Claude Code's weeks wherever that was used, else of the Gemini models (`forWhole`). An account whose reading rose by too little is 说不准, and never 0, and a sum without it names it.
- **The filters** are the time, the product, the kind of session (来源), the projects and the accounts, of which several can be chosen; none is all of them, and all of them are
  written as none. The time is 今天, 本周 from Monday, 7 天 and 30 天 as so many hours back from the last full one, 本月, 全部, or from one hour to another
  or up to now; the unit is no filter. ‹ and › go one stretch back and on, by the calendar for days, weeks and months, and on again to the one that goes
  with the clock where they left it, which the step of the history remembers. A stretch is counted up to the last moment that the report knows (the earlier of when it was made and up to when the
  database was read), the days begin by the reader's clock, and both are those of Los Angeles; one that begins before the report, or of which nothing has come yet, says so,
  and where there is no figure of it at all its cells have — and 没有数, not 没有用量, and the ways down the page no 0. The date of today is counted as 今天, but it stays 自定义 with its two ends, for someone may be on the way to another time.
  The accounts have no hue, for the hues are the projects', and what is chosen has an ink line around it; those of the two products stand apart, and another product takes away the accounts that are not its own. In a wide window all of it is one card. On a phone a line has 筛选 with how many kinds are set, ‹, the two ends,
  › and 对比 (narrower than 400 px the two ends go under them, and up to 480 px where they have a year), and under it what is chosen, each to be taken away; the rest is a panel from the bottom (`FilterPanel.tsx` on `src/components/ui/sheet.tsx`, whose drawer can have a foot that stays in sight).
- **What follows the filters.** The sums, the charts, the shares, the amounts of the table and the projects' own sessions follow all of them. The stages follow all but
  the time, of which they have no hours; what a task takes is of the tasks that were done in the time and used one of the accounts, each with all that it used, or all of the one product and the one kind of session, and those
  that used none of it are counted and named. Of one kind of session alone no place says which part the agents used, for it would be all or nothing. The batches, the active hours, the figures of one task, those of one project's whole time and the foot follow none, and each place says so.
- **The stretch before** (对比上一时段) stands against the chosen one cell by cell: each end of a cell goes back by the same step, so that what was used in it is in one cell, and the sum of the
  cells is the sum of the stretch. How far back is told by the stretch as it is meant: a day, seven days, as many hours, or a month of the calendar. It ends where the chosen one is counted up to, and of that last hour it has the
  part that is over of the one now, which the page calls 约数, for the report has no less than hours. Against a day that the month before does not have there is none (没有这一天); the days that it has more
  stand beside the chart and in the table, and are in its sum. What the report does not reach back to is 没有数, not 0, and then no change is worked out; where that is so of every cell there is no line. A change is an arrow and a word
  in the ink, for more is neither good nor bad: under half a percent it is 持平, from ten times on it is said in times. 全部 has none, and the switch says why.
- **By batch and by phase.** The report has of each task what it used between two times that the ledger was written, which is some
  minutes after a phase began: so all of it is 约数. What was used from the opening of a batch to its first phase is of no phase that anybody could
  name, and stands by itself, hatched, with its part of all. Above the table are the stages of all its tasks together (改正, 核对, 等你批准 and 可以合并 are
  one), or, of a part of the time, why not: of a phase the report has no hours; beside a task are its batches and its phases. A task without them has one of four
  reasons and no figures: the ledger was not read, the first one was opened after the report read it, its batches are not in the ledger, or none was opened yet.
- **What a task takes** is the middle one of the tasks that were done in the time and that the report has whole, and is said of 5 or more; beside
  a task, one axis has a dot for each such task of its project, from 3 on. Not whole, 从半路算起, is a task that its record says was begun before its own first session,
  in that of the project, or whose first session began before the report does. Both count in the sums, and the page says which it is.
- **The projects' own sessions along the time** are a line for each project, all on one scale, under one of them all, by the hour or by the
  day (`step` in the address); more than 7 days are by the day alone, and the page says so. The main session stands at the base in a stronger
  step of the project's hue, its agents on it. What a project used before it opened its first session for a task is pale, and by the hour an upright line stands
  there; by the day both parts are in one column, so the time is beside the name instead. A project without such a session has neither. One slider lies over all the lines and reads them at once. Each line is a few paths, one for each colour, however many
  its columns are, and what the pointer moves is drawn over them. With one project chosen the line is that one's, and below it are its figures of all the time and its sessions.
- **The ways here** are links, on 总览 from the row of a task and from the card of a project, on 会话与用量 from the row of a session and from 额度,
  and from the page of a task (`usageHref`, `src/data/href.ts`): to one task's figures, or to one project's. Those pages do not ask for the report.
- **The charts** are drawn as SVG, without a library: a column a day, or an hour of less than two days, for the sessions of the tasks and one for the projects',
  on the same scale, in the projects' colours; for a task a column an hour, or a day where the hours are too many, the main
  session in a strong step of the ink and its agents in a weaker one. Each column has its figure where all fit, else there is a scale and the
  highest has it; of many days some are named, the last one always. A chart is read with the pointer, a tap or ← and →, and is a slider whose value is
  the whole reading; 看数字 has the same as a table. A click on a day, or Enter, shows only that day. The stretch before is a line in steps in the ink, level over each column that it stands against, with an edge of the surface where it goes over
  one, and broken where there is no figure; it lies over the two charts of the days and over the line of all the projects' own sessions, with its own times in the key and a column of its own in the readings and the tables. A chart with that line has the scale and
  no figures over its columns.
- **The address** has the time (`today`, `week`, `d7`, `d30`, `month`, a day as its date, or `custom` with `from` and `to` as `2026-12-24T09`, `T24` for the end of a day and no `to` for up to now; `h24` of an
  older address still opens), `product`, `source`, the projects and the numbers of the accounts with commas between them (`a1` is Antigravity 1), `cmp=1`, the unit, the state, the
  order, by project or by account, by the hour or by the day, and the open task; what it does not know counts as not chosen. It has only what is not as it is without an address, in one order, so that a choice has one address. A filter and an opened task are steps of
  the browser's history, so that Back takes them back; an order, a state and a step are none. All that is chosen in the panel of a phone is one step: opening it is that step, what is chosen
  replaces it, Back shuts the panel and takes it back, and closing it with nothing changed goes back itself.
- **What is not known is said, and is never 0.** Without a report the page says which it is: none yet, a server of an older version,
  a report of a newer form, an expired login, or no answer. A report stays while a later reading fails, with a line that says so
  and since when. A line also says when the last answer was a report an hour old, when the database of the usage stopped an hour or more before it, and when more than
  1 % of the money belongs to no task and no project; less stands in the foot. On a past day the page says that it has only what is now.
- **Where there is less room.** Below 1400 px a task is a block of a few lines and its order a choice. Where the block of the projects and the accounts is narrower than 30 letters'
  heights (a container query: with larger letters sooner) the figures go under a name that leaves them no room, and the bar under both. On a phone those of one task fill the screen, and the two charts stand
  one under the other from 8 days on, as they do from 22 days on a desktop.

Tests: `tests/shared/usage-range.test.ts` (the stretches of time), `tests/shared/tally.test.ts` (the sums), `tests/site/usage-report.test.ts` (how a reading can end),
`tests/site/usage-page.test.ts` (the address, the sentences, the stretch before, the two products, the places of the columns), `tests/site/usage-steps.test.ts` (the batches, what a task takes, the projects' own sessions), all on the invented report of
`tests/fixtures/usage/sample.ts`, and `e2e/usage.spec.ts` (the page at both sizes).

### The overview

(`/`, koine/0.4/A01/T03 D1, D2; where each figure is from is in the
[README](../README.md#the-board-of-the-overview).) From top to bottom, on a desktop and on a phone:

- **What is wrong**, only when something is, a line for each kind. With nothing wrong a few words beside the time of the
  bundle, under 合计, say so and what cannot be seen.
- **合计**, eight cells, each a link to what it counts but 等核对的完成, which has no page of its own: 当前版本完成, 总计完成,
  在做与可开工, 在做 with how many go on and how many wait for the owner, 阻塞, 待你决定 with since when, 等核对的完成, 未处置的发现. One row from
  1,360 px, else four in a row. On a phone a cell has its word, its number and what the number is made of; how it is counted
  stands there from 768 px. All of it and the title of the first thing that waits for the owner are on a first screen of
  390 × 844, above the bar.
- **待你决定**, the first three, and one more beside one that is open.
- **现在在做的**, a row for each task in hand, by project: the session, the task, the step of its batch of eight with for how
  long, its pull requests, whom it waits for, and what comes next. One that waits for the owner is tinted, has the figure of a
  person, and 去看 leads to its place on 待你决定. From 1,200 px a table, below it a block each; on a phone the owner's first
  and the others behind one line. The projects with nothing in hand are one line.
- **A card for each project**: its ring, its bar and the counts of its current version in the words of the board, what is held
  up and until when, the next checkpoint, the last change. On a phone it is the share done, its bar and what is held up; the
  others are behind a button.

A figure, the rows below it and the board are one count: `LiveOverview` subscribes to the channel once, works out the columns of
the board once, and hands them to every part. What cannot be known is not there, and is never 0: without a ledger 在做与可开工,
待你决定 and 等核对的完成 are left out, while it is read the numbers are grey bars, and where a source is read in part a word says
so. On a past day the page has the figures and the cards of that day, and one line in the place of the rest, which is of now alone.

### The page of a task

(`/e/<task id>`, koine/0.4/A01/T03 D5; its rules are in the [README](../README.md#the-page-of-a-task).) In the header stand,
under the dates, the session that works on the task in the words of the board, and its road: 开工, 批 1, 批 2, … and 关闭, each
with its day and a link to its record once it is done, the phase where the task is, 还没到 for what is ahead. The states differ in
the icon and in words, not by colour alone. Where no record tells of a stop it says 没有读到, and a line under the road says so
where nobody wrote how many batches there are. Below are 进度 and 下一步; whom it waits for has the figure of a person where that is
the owner, as everywhere. On a past day the road is that of the day, and the session is not there.

### The open pull requests

(`/prs`, koine/0.4/A01/T03 D6; the rules are in the [README](../README.md#the-open-pull-requests).) From 1,200 px a table: the
checks, whose it is by its project and the number of its task, the task, the batch and what of the budget is used, whom it waits for, the review, whether it can
be merged, and what its merge makes effective; below that a block each. Under a row its checks unfold one by one. Whom it waits
for is the owner, the checks, the review or the session, in words and with where that is known from. The owner's stand first and
are tinted.

Global:
- ⌘K / Ctrl-K command palette: search all entities and documents (MiniSearch, CJK bigram tokenizer);
  ids and titles at once, the text as its shards arrive once the palette opens; frozen and archived
  documents only when the toggle beside the input asks for them, legacy ones marked.
- "As of" time travel: a global date control re-evaluates statuses at a past commit (status history).
- Every entity reference in any text renders as an `EntityChip` (hover card preview on desktop,
  long-press/tap opens a bottom sheet on touch).
- Markdown viewer renders koine documents in-site: GFM tables, KaTeX math, `<br>` in cells,
  heading anchors identical to GitHub's, relative links rewritten to in-site routes, entity
  auto-linking, line highlighting for `#L<a>-L<b>`, and "在 GitHub 打开" links pinned to the commit.
- Dark mode (selected palette, not inverted); theme persisted (storage access guarded).
- Mobile first: bottom navigation on narrow screens (总览, 待你决定 with how much waits for the owner to act, 看板, as
  the bar calls 进度看板, and 更多 with every other page, the theme and 截至), sheets instead of side panels, touch
  targets ≥44 px, pinch-zoom on graphs, no horizontal page scroll. The overview and the board open on a phone with some
  60 KB of data; the rest is loaded when it is wanted.
- Motion: shared-element transitions card → detail, animated focus in graphs, reduced-motion respected.

Roadmap ranks (vertical order means dependency order, never schedule):
- Rank units are checkpoints of instantiated versions and whole versions otherwise; paired versions
  share a rank; 'sequence', 'version-prereq', 'locks' and structured aggregate edges order ranks.
- Prose-derived relations ('cross-ref', 'supplies' rows of kosmo's delivery table) never rank; edges
  with timing (during / late / around) anchor to a segment without ranking.
- Target-scope prerequisites between future versions (Edge.targetScope) are drawn as 示意 edges
  that do not rank by default (?scoperank=1 ranks them); edges that run against the ranks are flagged.
- A segment whose tasks wait across a whole other segment is drawn with a gap, and the summary names
  the task that causes it; nodes whose rank no cross-project edge constrains are marked 示意.

Visual language (from the old timeline, fixed per the dataviz method):
- Project identity: lane position + text label + project hue stripe (shared/config.ts). Never hue alone.
- Work state: icon + border style + label (COMPLETE ✓ solid, IN PROGRESS ◉ pulsing, BLOCKED ⛔
  critical, PLANNED ○ solid neutral, future ◌ dashed, frozen ❄ hatched). Status colours are reserved.
- Selection/focus: neutral primary-ink ring, not a project hue.
- Charts follow the dataviz skill (thin marks, hover layer, legend + direct labels, table view).

## 5. Quality gates

- `npm run typecheck`, `npm test` (parsers on real fixtures), `npm run build`.
- `npm run sync` must produce zero `error` diagnostics on koine `origin/main`; it prints the stage
  counts under “stage counts”, in the keys `scripts/check-docs.py` printed before koine/0.3/A01/T01
  batch 2 (D3 of that task compared them at koine@60e34d26), and the link and document counts under
  “link and document counts”, in the keys it printed (`markdown`, `links`, `anchors` and
  `document_files`, …, `document_unreachable`; D3 of koine/0.3/A01/T02).
- `npm run e2e` (Playwright, 390×844 and 1440×900): `e2e/smoke.spec.ts` checks that every route renders
  without console errors, light and dark; the other specs in `e2e/` check what each page shows and does. CI
  runs the cases `e2e/ci.txt` lists, on the fixture bundle (`scripts/write-fixture-bundle.ts`), in the
  workflow `.github/workflows/e2e.yml` for pull requests and pushes to `main` that change `atlas/`; it is not
  a required check (OD-D459); `e2e/whole.spec.ts`, a command from the page to a session and back, and `e2e/push.spec.ts`, a notification in a browser that shows it, have a job of their own there, with the
  ledger's PostgreSQL. A case is added in a spec file the list has whole, or by a line of its own; the
  comment at the end of the list names the cases left out (none now), by the task that replaces them, and
  `tests/ci/e2e-list.test.ts` checks the list against the specs. The command that starts the dev server
  writes the fixture bundle first, when there is no bundle: vite may answer 404 for a file written to
  `public/` once it is up. An open page always has a request waiting
  (`/api/live`, held by the dev server as by the deploy server), so the specs wait with `quiet(page)`
  (`e2e/quiet.ts`: no other request in flight for 500 ms), not with `networkidle`.
