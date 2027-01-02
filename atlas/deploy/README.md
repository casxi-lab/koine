# Deployment

atlas runs as a private service behind authentik login, on `atlas.lab.erthoaers.com` (internal)
and `atlas.erthoaers.com` (public, through the Cloudflare Tunnel); bundle uploads use the internal
name only. The image holds the built site and a small server; the data bundle is generated on a Mac
and uploaded with a token, so the token can change data but never code. The plan, approvals and
records are the homelab-build workstream `casxi-atlas`.

```text
Mac pusher (launchd) ── Gateway ── PUT /api/bundle (Exact route, token) ──▶ server :8081
Mac collector (launchd) ── Gateway ── PUT /api/sessions (same) ────────────▶ server :8081
                         └─ Gateway ── PUT /api/usage/report (same) ────────▶ server :8081
Mac verifier ── Gateway ── POST /api/commands/next (same, its own token) ──▶ server :8081
             └─ Gateway ── POST /api/push/next (same as that) ─────────────▶ server :8081
             └─ POST, sealed ── Apple's, Google's or Mozilla's push service ──▶ the owner's phone
browser ── Gateway ── authentik embedded outpost (login) ──────────────────▶ server :8080
GitHub ── POST /github (signature; only with a hooks secret) ──────────────▶ server :8082
```

The pusher, the collector and a server without a ledger use the Python 3.11+ standard library only; the server's
ledger also loads the PostgreSQL driver of `requirements.txt` (psycopg 3.3.10 with its binary
implementation, which brings its own libpq; nothing else on Python 3.13, the image's), and only then.
The ledger itself is in the homelab's PostgreSQL (pg-shared, ADR-0098); the volume holds derived data (the
bundles and the run table) and the [owner's commands](#the-owners-commands) on their way to the Mac.

| Path | What |
|---|---|
| `atlas_server/` | the server: `bundle.py` and `patch.py` (the bundle rules and the [patch of a file](#the-patch-of-a-file), shared with the pusher), `store.py` (bundles on the volume), `ledger.py` (the ledger, below), `live.py` (what an open page follows, `/api/live`) with `board_view.json` (what of the ledger a phone gets first), `inbound.py` (GitHub's deliveries and the run table, below), `signals.py` (the topics `github` and `mac`, below), `sessions.py` (the collector's reports, the topic `sessions`, below), `usage.py` (what each task has used, `/api/usage`, below), `commands.py` (the [owner's commands](#the-owners-commands)), `push.py` ([his phones](#the-owners-phones) that are told of a question), `server.py` (the listeners) |
| `atlas_pusher/` | the pusher; not in the image: `pusher.py` (one run), `resident.py` (the one that stays, [Pusher](#pusher)) |
| `measure_wake.py` | how long a change takes from the wake of the pusher to the new bundle on the Mac ([Pusher](#pusher)) |
| `measure_site.py` | how long a merge takes from GitHub's delivery to a page that is open ([Tests](#tests)) |
| `measure_upload.py`, `measure_page.py` | the server's memory for a bundle three times as large, and the bytes an update uploads ([Tests](#tests)) |
| `measure_pace.py` | deliveries and memory while one upload follows another, on a slow disk ([Tests](#tests)) |
| `Dockerfile`, `Dockerfile.dockerignore` | the image: `dist/`, `atlas_server/` and the driver of `requirements.txt` on `python:3.13-slim` pinned by digest |
| `requirements.txt` | the lockfile of the ledger's driver: two wheels' versions and hashes, installed with `--require-hashes` |
| `pgtemp.py` | a temporary PostgreSQL 17 on this machine for the ledger's tests and local servers ([Tests](#tests)) |
| `smoke-container.py` | the image's smoke test (also `--local` against a process) |
| `atlas_sessions/` | the [collector](#collector) of the sessions' states, and the [tally](#what-each-task-has-used) of what each task has used (`tally.py`); not in the image |
| `agy-session`, `atlas_antigravity/` | the command that opens [sessions in Antigravity](#sessions-in-antigravity), carries messages and has Claude Code review; not in the image |
| `hooks/` | the hook that passes a [session's question](#questions-of-a-session) on, and the settings to add (not installed by anything here) |
| `launchd/atlas-pusher.plist` | launchd template for the pusher (not installed by anything here) |
| `launchd/atlas-sessions.plist` | the same for the collector |
| `tests/` | unit tests for all of these, run on a Mac or in CI; the ledger's need a temporary PostgreSQL 17 ([Tests](#tests)) |
| `../../.github/workflows/atlas-image.yml` | the site from the lockfile and the image; on `main` also the server and pusher tests, the smoke tests, and publication to GAR by digest (pull requests only build) |

## Server

```sh
cd deploy
python3 -m atlas_server serve --site ../dist --data /data --bind 0.0.0.0 \
  --port 8080 --upload-port 8081 --token-file /run/secrets/atlas/upload-token
```

`--commit` (default `$ATLAS_COMMIT`, set by the image from the build) is the commit the server
reports. The token must have at least 32 characters. Uploads, activations and refusals are logged to
standard error; page requests are not. SIGTERM stops the listeners. The third one, port 8082, is open
only with `--hooks-secret-file` ([below](#githubs-events)), and the site takes the owner's commands only with
`--commands-token-file` ([below](#the-owners-commands)).

**Pages (8080).** Every request except `GET /api/health` needs the outpost's `X-authentik-username`
header, else `401`; only the authentik server may reach this port (network policy), so the header
means a login. `GET` and `HEAD` only, but for `POST /api/commands` ([below](#the-owners-commands)) and `POST /api/push`
([below](#the-owners-phones)).

- The built site from `--site`, with history-routing fallback to `index.html`; a missing `/assets/…`
  file is `404`. A `data/` directory in the site is never served.
- `/api/status`: the pusher's last report (`pusher`: `failures` in a row, `since`, `lastError`,
  `receivedAt`; `null` before the first) and the current bundle's summary (`current`), `private,
  no-store`; the site shows a banner from 3 failures in a row.
- `/api/live`: the ledger's new events and the changed topics, for a page that stays open
  (its own paragraph below); `GET` only.
- `/api/usage`: the last [report of the usage](#what-each-task-has-used), as it came; `404` before the first; gzip when
  accepted, weak ETag of its SHA-256, `private, no-cache`.
- `/data/<file>`: the current bundle's files only (`manifest.json`, `core.json`, `timeline.json`,
  `backlinks.json`, `search.json`, `docs/<shard>.json`: the document text shards, the search
  shards `docs/search-<name>.json`, whose manifest `search.json` is, and `docs/board.json`, the little of
  `core.json` a phone begins with), `404` before the first upload;
  gzip when accepted (precompressed at upload), weak ETag from the manifest's SHA-256, `private,
  no-cache`. Two parameters name a content by its SHA-256, as the manifest gives it:
  - `?v=<sha256>`: that file of whichever kept bundle has it, `private, max-age=31536000, immutable`; `404` when none
    has. So a page that takes the manifest and then each file by it gets the files of one bundle, whatever is uploaded
    meanwhile.
  - `?from=<sha256>`: the [patch](#the-patch-of-a-file) that made the next version of that content, gzip only, `private,
    no-store`; from the version it makes a page asks again, until it is at the one it wants. The last 8 MiB of them
    (compressed) are kept, in memory only; `404` when there is none: after a start, after a whole file, or for a content
    that was current before somebody went back to an older bundle.

  A file that was mended (below) is not answered with `304` until the server starts anew: a browser may hold what the
  volume had before.
- Headers on every answer: a same-origin `Content-Security-Policy` (`frame-ancestors 'none'`, inline
  scripts of `index.html` allowed by hash, no `unsafe-eval`), `Referrer-Policy: no-referrer`,
  `X-Content-Type-Options: nosniff`, and `Cache-Control: private, …` (hashed assets
  `max-age=31536000, immutable`).

**Following the ledger (8080, `GET /api/live`; `atlas_server/live.py`).** Keeps an open page up to date
without a reload. It only reads: nothing is stored anywhere. A page loads once from the top, then asks
again and again with the seq and the mark it holds, and applies the events itself (`applyEvent` of
`shared/ledger/projection.ts`).

| Request | When | Answer (JSON, `private, no-store`) |
|---|---|---|
| `GET /api/live` | a load from the top | `build` (the server's commit), `mark`, `topics` (all); with a ledger also `seq`, `hash`, `at` (the `at` of the event at that seq; `null` for an empty ledger), `spec` (the ledger spec) and `projection`, all of one moment |
| `GET /api/live?view=board` | a load from the top for the first screen of a phone | the same, but of the ledger only what the board and the overview read: `projection` without the rest, and `recent`: `{"after", "events"}`, the last events (500 at most, those after the seq `after`) with a few of their fields. What is kept is said in `atlas_server/board_view.json`, by which the site's tests cut too (`ledger/board-view.ts`); both sides are held to `tests/fixtures/ledger/board-view.json` |
| `GET /api/live?after=<seq>&mark=<mark>` | events after `after`, or topics changed since `mark` | at once: `build`, `mark` (the new one), `events` (in order, at most 500; ask again for more), `topics` (the changed ones) |
| same | nothing new | held for 25 seconds at most, and answered when something is; else `events` and `topics` empty |
| same | `after` is past the ledger's head, or before the events kept | `{"build": …, "reload": true}`: load from the top again |

- **Events kept.** The last 2,000 in memory (`KEEP`), about a day of writing, read from the store at start:
  a restart of the server does not make the open pages load again. `after` may be as low as the seq before
  the earliest kept. One thread follows the ledger and the pages wait on that thread, so the number of
  waiting pages does not change what the database is asked. When the ledger is replaced by another (its
  head goes back, or an event does not follow the last one), the events are read anew; a page notices by
  `reload`, or by an event whose `prev` is not the hash it holds, and loads from the top.
- **Topics.** Facts outside the ledger, by name, each with its current value and no history. There are seven:
  `status`, the same value as `/api/status`, `github`, `sessions`, with a ledger also `mac`, with the commands' token
  `commands`, once the verifier has named a launcher `launcher` (next table), and once it has asked for the [owner's phones](#the-owners-phones) `push`, a text that is another one whenever something of them has changed. To add
  one, call `hub.publish("<name>", value)` (JSON) once at the start and again whenever the value may have
  changed, as `make_servers` does for `status`; a value equal to the current one wakes nobody, and the
  endpoint does not change. `mark` is opaque: it belongs to one start of the server, and an unknown one
  (after a restart) brings every topic once more.

  | Topic (`atlas_server/signals.py`) | Value |
  |---|---|
  | `github`: our open pull requests and the head of each `main`, with their checks, and those that ended in the last day, from the [run table](#githubs-events) | `{"state": "empty"}` while the table has no row; `{"state": "unusable"}` while it cannot be read; else `{"state": "ok", "repos": [{"repo", "checks"}], "pulls": [{"repo", "number", "state", "branch", "head", "lines"?, "checks", "runs", "more"?, "at"?, "review"?}], "forks": [{"repo", "number", "state", "checks"}], "moreForks"?, "ended"?: [{"repo", "number", "state", "at"}], "moreEnded"?, "moreClosed"?, "mains": [{"repo", "head", "checks", "at"?}]}`. The `checks` of `repos` says whether the table has any check of that repository; those of `pulls` and `mains` are `{"total", "running", "failed", "failures", "cancelled"}` for the commit: of the checks of one name the latest counts, `failed` has at most 5 names, `failures` how many failed, `cancelled` how many ended without a verdict. `runs` are the checks one by one, `[name, state]`, those that failed first and then by name: `running`, `passed`, `failed`, `cancelled` or `skipped`; 60 at most (`RUNS`), `more` saying how many are left out. `head` is the first 9 characters of the commit, `lines` how many lines it adds and removes in how many files, `[added, removed, files]`, absent until a delivery has said it of that commit. `review` is `approved`, `changes_requested` or `mixed` (below), absent when none stands. `at` is when the last of the checks that count ended or, of one that has not, began. `ended` are ours that were merged or closed in the last 24 hours, the last first, `state` being `merged` or `closed` and `at` the time of it: 30 at most (`CLOSED`), `moreEnded` saying how many are left out and `moreClosed` how many of those were closed without a merge |
  | `mac`: whether the Mac that writes the ledger and uploads the bundles still reaches this server | `{"state": "unknown", "since"}` from the start until the first contact, `{"state": "online"}`, `{"state": "offline", "last"}` after more than 300 seconds (`SILENCE`) without a contact |
  | `sessions` (`atlas_server/sessions.py`): what the Mac's [collector](#collector) said last | `{"state": "unknown"}` from the start until the first report; then `{"state": "ok", "accounts", "sessions", "heavy", "questions", "antigravity", "tasks"}`, the report without its `v` and `at`, so that one that says nothing new wakes no page; what an older collector does not say, as `antigravity`, `tasks` or the `pulls` of a session, is not there; `{"state": "silent", "last"}` and the same after more than 90 seconds without a report, `last` the server's time of the last one |
  | `commands` (`atlas_server/commands.py`): whether the owner can send a command, and which changed last | `{"open", "why"?, "last"?, "halt"?, "withdraw"?, "waiting", "recent", "notices"?}`: `why` it is not open, `unknown` (the verifier has not asked since the start), `silent` (not for 90 seconds, `last` being when it last did), `halted` (it takes nothing, `halt` being its own word for it), `no-key` (it has no passkey) or `unusable` (the file cannot be used); `withdraw`, `true` when it is not open but a withdrawal is taken; `waiting`, how many it has not judged; `recent`, `[number, status or null, n]` of the 5 that changed last, `n` being another at each change, also of the stage alone; `notices`, where the sessions sent one another any, another value whenever there is something new of them. No text of a command or a notice: a page that sees another value asks `/api/commands`. Under 1 KB |
  | `launcher` (`atlas_server/commands.py`): what the verifier said last of the launcher ([The owner's commands](#the-owners-commands)) | absent until the verifier has named one since the start; then `{"answers", "since"?, "sessions", "paused", "seats"?, "memory"?}`: whether it answers, since when not, its sessions (at most 50: those that are open, then the ones that are stopped and had a command last, then those that were put away), each `{"session", "task", "account", "status", "dialog", "asked", "actual", "otherVersion", "oldChannel", "archived"?, "record"?, "unwritten"?, "refused"?}` as in `SessionReport` of `../launcher/protocol.ts` (`session` is the first 8 characters of its id), and the tasks that are told to pause. `seats` is `{"total": [taken, of], "accounts": {"3": [taken, of]}}`, or `{"unread": [3]}` with the accounts for which nobody can tell; `memory` is `{"swap", "programs"}`, `swap` being `null`, `tight`, `very-tight` or `unread` and `programs` those over their line, `[{"name", "mb"}]`, or `unread`. `antigravity`, where the launcher's config has the App, is `{"app", "account", "accounts", "sessions"}` as in `AppReport` there: whether the App can be asked, who is signed in, and the launcher's sessions in it, which are not among `sessions`. The topic is `null` when the verifier says that it has none any more, and only then. A verifier that says nothing of the launcher leaves it as it was said last, as one that does not answer; and if nothing was heard of it before, `{"untold": true}`. While the verifier is silent it is the last that was said: `commands` says that it is silent. A topic apart from `commands`, for a session is at work and at rest all the time and a page asks for its list anew whenever that one changes |

  A pull request from a fork is under `forks`, apart from ours: its number, its `state` (`open` or `draft`) and how
  many of its checks there are, run, failed and were cancelled, as four numbers. Its branch and the names of its
  checks are words a stranger chose, so they stay out. Anyone can open any number of them: 50 at most (`FORKS`
  of `inbound.py`), `moreForks` saying how many are left out. A check counts for ours only when its origin is
  `own`, and for a fork's when it is `fork`. A commit of ours that a stranger also opens from a fork is ours: the
  checks of that pull request then count as ours do, the latest of each name, with the names our own workflows give them.

  Each `at` is GitHub's own time, not that of its delivery; where GitHub gives none, or nothing ended, the key is absent.
  Time alone does not make the topic anew: what is said to have ended in the last day was so at the last change in the
  table, and a page leaves out by itself what is older by now. Titles and authors are not in the table.

  `review` is what the last review of an owner, member or collaborator says that approves or asks for changes, by
  whomever: the table has no authors, so it is not GitHub's own count, which has the last of each reviewer. After an
  approval that follows a request for changes nothing says whether the one who asked is content: that is `mixed`. A
  comment changes nothing, and a dismissed review no longer counts.

  GitHub sends the checks of a commit some tens at once, so the table is read 2 seconds (`GAP`) apart at
  the least, and the last change is always read. A contact is any request on port 8081 with a valid token but a report
  of the sessions or of the usage, one of the commands' verifier and one with the upload token at `/api/inbound/wait`, where the pusher waits all the time; also one that
  is then refused. The ledger agent there makes one at least every minute. Neither topic is stored: both are
  worked out again at the start. So `online` says that the Mac reaches this server, not that the agent runs: with the agent
  stopped, each request of the pusher at `/api/bundle` keeps it `online` for 300 seconds. A server without a ledger has no
  `mac`: without the agent, the pusher's requests, up to ten minutes apart, would say nothing.
- **Without a ledger** a load has no `seq` and the other keys of the ledger, and a wait is for the topics only:
  `after` is still required but not looked at.
- **Compression.** gzip when accepted: a load from the top with a ledger always, any other answer above 1 KiB. The
  ledger's part of a load, whole or the board's, is encoded once per seq and shared by the pages that load at it;
  the topics and the mark are always those of the moment.

| Refusal | Status |
|---|---|
| no login header | `401` |
| a method other than `GET` (`HEAD` too) | `405`, `Allow: GET` |
| `after` missing beside `mark`, or not a decimal integer (at most 16 digits); `view` with another parameter or another value than `board`; a parameter given twice or unknown | `400` |
| the ledger cannot be read (it is tried again every 5 seconds; the waiting pages are answered too), or the server is stopping | `503` with `Retry-After: 5`; the answer does not say why, the server's log does |
| anything else (a bug) | `500` |

On SIGTERM the waiting pages get their empty answer at once, before the ledger closes.

**Upload (8081).** `PUT /api/bundle` with `Authorization: Bearer <token>` (constant-time
comparison); `GET /api/health` for probes; other methods on `/api/bundle` are `405`. The other paths of
this port are the [ledger's](#ledger), those of the [run table](#githubs-events), `/api/sessions` and `/api/usage/report` (below) and
`/api/commands/next` ([the owner's commands](#the-owners-commands)) and `/api/push/next` ([his phones](#the-owners-phones)); any other is `404`.
Every answer to a valid token is JSON naming `commit`, `schema`, `current` and `previous`
(id, the SHA-256 of the manifest, upload time, generator, koine head, repository heads, sizes; `compressedBytes` is what the
files take as the volume keeps them for the pages), `seq` (the number of the last switch), `patch` (`{"every": 0}`: the server
takes an upload in parts, and the seconds the pusher is to leave between two: none, as an open page goes over to each by
itself) and `volume` (`bytes` and `free` of its file system).

| Request | Answer |
|---|---|
| empty body | `200`: the state only (the pusher's probe) |
| empty body, `X-Atlas-Activate: <id>` | `200`: a kept bundle is current again; unknown id `404`; `422` with `files` when the volume does not have those as they were uploaded |
| empty body, `X-Atlas-Compare: <SHA-256 of the current manifest>` | `200` with `files`: the SHA-256 of each file of the current bundle, the manifest too, as read from the volume now; `null` for one that cannot be read or whose `.gz` holds something else. Another manifest: `409` |
| `X-Atlas-Report: pusher-status`, JSON `{"failures": n, "since": "…Z" or null, "lastError": one line ≤ 500 or null}` (≤ 4 KiB) | `200`: stored in `pusher-status.json` on the volume; anything else `400`, larger `413` |
| gzip tar of the bundle, optional `X-Atlas-Generator: <atlas commit>` | `201` stored and current; `200` unchanged if the manifest and generator equal the current ones |
| gzip tar of a part of it, `X-Atlas-Base` and `X-Atlas-Seq` (next paragraph) | `201`, `200`, `202`, or `409` or `422` with `files` |
| missing or wrong token | `401` |
| no `Content-Length` or chunked | `411` |
| over 128 MiB compressed (a part: 64 MiB), 512 MiB unpacked or 4096 files | `413` |
| not a gzip tar, not plain ustar, a member that is not a regular file at a bundle path, a duplicate, no manifest, a file that is not JSON | `400` |
| a file not matching its size and SHA-256 in the manifest, unlisted or missing | `422` |
| manifest schema other than the server's (`1`, `shared/model.ts`) | `409` |
| another upload in progress | `503` |
| the volume cannot store it | `507` |

A refused upload changes nothing that is served. The tar is read as a stream through byte budgets
(compressed, the files together, each file), so a gzip bomb stops at the limit. **Only plain ustar is taken**
(`tar --format=ustar`), which is what the pusher writes: a tar with extended headers (pax, GNU) is a `400`, because those may be of
any size and say anything of the file behind them.

**An upload in parts (8081).** `X-Atlas-Base` is the SHA-256 of the manifest of the server's current bundle (`none` when it has
none), and `X-Atlas-Seq` the number the new one is to have, `seq` + 1; one without the other is a `400`. So an upload that
comes late or in the wrong order, or that was made before somebody went back to an older bundle, changes nothing. The tar has the
new bundle's `manifest.json` first, and then some of the files that are not the same in the current bundle, each whole or as
`<file>.patch` ([below](#the-patch-of-a-file)); what is the same is not sent. Unpacked, it may have no more bytes than the manifest lists.

| Answer | When |
|---|---|
| `201` | every file is there: the bundle is stored and current |
| `202`, `missing`: names | these files are not there yet. What came stays in `staging/` until the requests that bring the rest, which have the same manifest, generator, base and number. An upload of anything else takes its place, and a start of the server clears it; the answer then names those files again |
| `200` | the current bundle has this manifest and generator already: nothing changes. This is looked at first, so what comes twice is no conflict |
| `409`, `files`: name to SHA-256 | the base or the number is not the current one; `files` are those of the bundle that is |
| `422`, `files` and `missing`: names | `files` did not come out as the manifest says: the file or the patch is wrong, or the file of the current bundle it is made from is damaged. The sender brings them whole |

**Files that are not right on the volume.** With the current manifest as the base and the current `seq` as the number, a part mends:
its files, checked as always, take the place of those of the same content in every bundle that is kept, and so does the
manifest. The bundle keeps its id and number; the answer is `200` with `mended`. The pusher does this every hour with what
`X-Atlas-Compare` shows ([Pusher](#pusher)).

**Sessions (8081).** `PUT /api/sessions` with the same token, not the ledger's: a report of the
[collector](#collector), published as the topic `sessions`. It is held in memory only, and no answer and no log line
repeats a value of it: a session's name or a question may tell of a private repository. It is no contact for the topic
`mac`, which says whether the agent and the pusher reach the server.

| Request | Answer |
|---|---|
| a report: JSON with exactly the 73 fields of `PARTS` (`atlas_server/sessions.py`; the lists are koine's `progress/data/koine-0.4/a05-t00-upload-fields.tsv` and, of the sessions of Antigravity, `a03-t05-upload-fields.tsv` beside it), its `v` 4; or from an older collector exactly those there were then: with `v` 3 the 61 of the first list, with `v` 2 the 60 without the pull requests of a session (`a01-t03-upload-fields.tsv` beside that list), with `v` 1 the 42 before those | `200` `{"ok": true}` |
| a key more or fewer in any object, or one twice; a value of another type or out of its bounds; an e-mail address or a home directory in a free text, in the ways of writing listed under [Collector](#collector); a short name that is none ([Short names](#short-names)); an account or a group there twice; a session of an account, or a question of a session, that is not in the report; sessions of Antigravity that were not read, or a task of another project than its session's | `400`, naming the field and the rule, as `report.sessions[3].name holds an e-mail address` |
| missing or wrong token | `401` |
| another method | `405`, `Allow: PUT` |
| no `Content-Length` or chunked | `411` |
| over 256 KiB | `413` |

**Usage (8081).** `PUT /api/usage/report` with the same token: what each task and project has used, from the collector's
[tally](#what-each-task-has-used) (`atlas_server/usage.py`). The body is JSON in one gzip member. Each report is whole and takes the
place of the one before; no history is kept. The last one is written to the volume and read again at the start, by the same rules: one
that this version does not know, as after a change of the image, is left out with a line in the log, and the next report takes its place.
The log has of a report its size and its time. It is no contact for `mac` either.

| Request | Answer |
|---|---|
| a report: with `v` 2 exactly the 69 fields of `PARTS`, the 43 of koine's `progress/data/koine-0.4/a03-t03-upload-fields.tsv` and the 26 of Antigravity in `a03-t04-upload-fields.tsv` beside it, and with `review` as a `work` of a session too, which the first of the two does not have; from an older collector, or one that got a `400` for that, with `v` 1 the 43 alone, by the bounds of then | `200` `{"ok": true}` |
| a key more or fewer in any object, or one twice; a value of another type or out of its bounds; an account, project, task or model there twice, or named by a session and not there; no gzip, more than one member, or something behind it | `400`, naming the field and the rule, as `report.sessions[3].task is not a task` |
| missing or wrong token | `401` |
| another method | `405`, `Allow: PUT` |
| older than the one that is there | `409` |
| no `Content-Length` or chunked | `411` |
| over 2 MiB, or over 8 MiB unpacked: no more than that is unpacked | `413` |
| no `Content-Encoding: gzip` | `415` |
| the volume cannot store it | `507`; the last one stays |

**Volume (`--data`).** `bundles/<id>/` (complete; `<file>.gz` beside larger files, made with gzip's fastest level above 1 MiB
and its default below, and `.atlas-meta.json`), `state.json` (`{"current": id, "previous": [the last current one first],
"seq": n}`, replaced by one atomic rename) and `staging/` (the upload that is not whole yet; cleared at start). An upload is
put together and checked in `staging/`, renamed into `bundles/`, then made current by replacing `state.json`. What is the same
in the current bundle is linked from there with its `.gz`: one file with a name in each bundle, so nothing is ever changed in
place. Where a link cannot be made the file is copied, which takes more room.
What is written to a disk stands in one queue there, and a delivery of GitHub's is answered once its commit is on the disk. So an upload
writes a file 2 MiB at a time, each flushed before the next: behind all of `core.json` a delivery would wait longer than GitHub does.
`seq` goes up by one with every switch, one back to an older bundle too; each bundle's `.atlas-meta.json` has its own as well, so
that a `state.json` without it, which an older server writes, goes on from the highest of those, and from 0 when none has one.

Kept are the current bundle, the two that were current before it, and the first upload of each of the last two periods of six
hours (from 0, 6, 12 and 18 o'clock UTC) that have one: with an upload every few minutes the two before are minutes old, and there is still
one from some hours ago to go back to. The others are deleted after the switch. One replica, one upload at a time. So there are at most
six bundles on the volume, the one in `staging/` with them ([item 19](#deployment-items): how much that is); an upload that does not
fit is a `507`, and the server goes on serving the bundle it has. `inbound.sqlite3` (with `-wal` and `-shm` while the server
runs) is the [run table](#githubs-events), and `usage-report.json` the last report of the usage. All of this is generated, so a lost volume is a re-push, and a
backfill of the run table; the next report of the usage comes by itself. `commands.sqlite3` (with `-journal`) is not: it is the queue of the [owner's commands](#the-owners-commands),
which says what a lost one costs.

### The patch of a file

A merge changes the commit that nearly every element of `core.json` names, and few elements otherwise. So a patch swaps commits,
copies what is the same after that from the old file, and brings the rest (`atlas_server/patch.py`; made by the pusher, applied by
the server and, by the numbers instead of the bytes, for a page that has the old file parsed). It is one line of JSON, the head, and then the bytes of
the new elements:

```text
{"v": 1, "file": "core.json", "old": [bytes, "<sha256>"], "new": [bytes, "<sha256>"],
 "swap": [["<old commit>", "<new commit>"], …],
 "body": {"is": "{", "count": 13, "parts": [
   ["=", 0, 1, 1, 11], ["+", 0, 2, 0, 96],
   {"key": "entities", "from": 3, "is": "[", "count": 19548, "parts": [["=", 0, 812, 2193, 1360417], …]}, …]}}
```

- An element is an item of the file's top-level array or a member of its object. A member whose value is an array or object of more than
  64 KiB is compared element by element too, one level and no further: it is a part of its own with its `key`, and `from`, which
  member of the old file its copies come from (`null`: none). `is` says whether it is an array or an object, and `count` how many elements it has.
- `["=", first, count, start, end]` copies `count` elements of the old file, from the element `first` of the same level on, which are its bytes
  `start` to `end`. `["+", first, count, start, end]` takes new ones: numbered through the whole patch, and bytes of the text after the head, in
  order and without a gap. Between two parts stands a comma, and the brackets and keys come from the head.
- `swap` holds for what is copied, keys too: every place once, all pairs in one pass, so no commit in it is both an old and a new one.
- Limits: the head 4 MiB, 200,000 segments, 8 MiB for one copy, 16 pairs, and 2^53 - 1 for any number. The server checks every number,
  and that the parts make as many bytes as the manifest says, before it writes any; then it copies a segment at a time and compares the
  SHA-256 at the end.
- A file goes whole instead when the server has none to make it from, when its patch would be more than half of it, when it is not written as
  `JSON.stringify` writes it, and when a level of it has a key twice, one like a whole number or `__proto__`: an object of JavaScript
  does not keep those in their place, so a number would mean another element to a page.
- A page does not work out the SHA-256 of what it has made, for which it would have to write the whole file. It holds the old one against
  that of its file, checks that the numbers are in order, within the old file and as many as `count` says, and takes the new one from the
  head. That the numbers mean the same elements as the bytes is up to the maker: one comparison gives both, and
  `../ci/patches.ts` holds the files made by the numbers against the right ones, byte for byte, between real merges.

### GitHub's events

`atlas_server/inbound.py` keeps what GitHub says of pull requests, checks, reviews and the head of
`main` in the run table. The rows come from GitHub's webhook on a port of its own (8082) and from a
backfill that reads the REST API and posts to port 8081; either is enough to fill the table. Nothing here
reads or writes the ledger, and what strangers can make port 8082 hold is bounded: 64 connections with 80 KiB
of headers each, which can take the process to about 200 MB while they are parsed, and eight bodies.

```sh
python3 -m atlas_server serve … \
  --hooks-secret-file /run/secrets/atlas/hooks-secret --hooks-repos example/one,example/two [--hooks-port 8082]
```

- `--hooks-secret-file`: the webhook's secret. Without it port 8082 is not opened. At least 32 characters,
  and neither the upload token nor the ledger token, else the server does not start.
- `--hooks-repos`: the repositories that are taken. Needed with a secret; without a secret it lets the
  backfill in alone.

**Hooks (8082).** `POST /github` and `GET /api/health`; other methods are `405`, other paths `404`. Each
request has its own connection. The webhook sends `application/json` (a form, `payload=…`, is a `400`)
and the events `pull_request`, `check_run`, `push` and `pull_request_review`. The checks run in this order:

| Request | Answer |
|---|---|
| the request line and the headers are over 80 KiB, or over 100 lines | `431` (a request line over 64 KiB: `414`) |
| `X-Hub-Signature-256` missing or not `sha256=` and 64 lower-case hex digits | `401`, the body is not read |
| no `Content-Length`, or chunked | `411` |
| over 2 MiB | `413`, the body is not read |
| eight other bodies are being read, and none ends within 3 seconds | `503` with `Retry-After: 5` |
| not all there 8 seconds after the connection began | `408` (without an answer when the headers are not) |
| the signature is not that of the body (constant-time comparison) | `401`, the same answer as above |
| `X-GitHub-Delivery` is not a GUID; the body is not a JSON object | `400` |
| another event; a repository that is not in the list | `403` |
| `ping` | `202`; nothing is stored |
| a field that is used is missing or of the wrong type | `400`, naming the field |
| a delivery's id seen in the last 7 days | `202` `{"ok": true, "duplicate": true}`; nothing changes |
| anything else | `202` `{"ok": true, "changed": <rows changed>}`, after the row and the id are on the disk; `0` when there is nothing to keep (a push to another branch) or nothing new |
| the table cannot be written | `503` with `Retry-After: 5`, `507` when the disk is full; the id is not stored, so a redelivery counts |

The storage under the volume merges its snapshots from time to time, and the disk is slow meanwhile: each flush may take most of a second.
So the deliveries that come while one is stored go into one transaction together, and each is answered after its commit. One whose row
cannot be stored is refused by itself; a commit that fails is a `503` or `507` for all of them. A body has its place among the eight until
its row is made, not until that is stored.

A commit goes to SQLite's log, `inbound.sqlite3-wal`, and after some two hundred deliveries a connection of its own copies that into the
file: three flushes, of which a commit waits for one at most. When it fails, the server's log says so, what was answered stays stored in
SQLite's log, and it is tried again two hundred deliveries later. When it goes on failing, or commits come all the time, SQLite does it
within a commit, once its log has 10,000 pages: so that file never has more than some 42 MB.

GitHub waits 10 seconds for the answer. With 800 ms for each flush, and uploads one after another, the slowest of 1,109 deliveries took 4.18
seconds, as measured (`measure_pace.py --flush 800 --count 16`), and 4.8 is the worst by a calculation. In an earlier run without that
connection a delivery waited while SQLite copied its log, and took 7.97 seconds. Where the server may write 1 MiB a second, the slowest of
704 took 4.06 (`--write 1 --count 10`). The run in a pull request has some 390 deliveries: enough for that connection to copy the log twice,
not for SQLite to do it.

At most 64 connections are open at once; one more is closed without an answer. No answer and no log line
repeats a word of the request, and the same refusal is logged once a minute, with the number left out. An
answer to a request that was not read to its end (`413`, `431`) may reach the sender as a closed connection.

**Run table (`inbound.sqlite3`).** One row per object. A row that changes gets the next cursor.

| `kind` | Fields |
|---|---|
| `pull_request` | `repo`, `number`, `state` (`open`, `draft`, `merged`, `closed`), `head`, `branch` (`null` from a fork), `fork`, `updatedAt`, `closedAt`, `mergeCommit` (`null` until merged), `additions`, `deletions`, `changedFiles` (its lines and files; `null` from a fork and until a delivery has said them, below) |
| `check_run` | `repo`, `id`, `name` (at most 200 characters, printable), `head`, `status`, `conclusion`, `startedAt`, `completedAt`, `origin` |
| `push` | `repo`, `head`, `committedAt`: the head of `main` |
| `pull_request_review` | `repo`, `number` (the pull request's), `id`, `state` (lower case), `commit`, `submittedAt`, `member` (an owner, member or collaborator), `origin` |

- **Whose it is.** A pull request is from a fork (`fork`) unless `head.repo` is its own repository. A check or
  a review has an `origin`: `own`, `fork` or `unknown`, by the pull request in the table with that head or
  number; a check of the head of `main` is `own`, and so is one of a commit that has an `own` check already (the
  head may have moved on before its last check comes). The checks of a commit whose push came after the next
  one's stay `unknown`, which is not to be taken for `own`. An origin is told anew when the pull request or the
  head arrives later, and is never taken back. Titles, texts and authors are not stored.
- **Which version stays.** The later one by `updatedAt`, `submittedAt` or `committedAt`; of the same time, the
  last to arrive. A check does not go back from `completed` to `in_progress` to `queued`, and `merged` and
  `dismissed` are final. A delivered push also counts when it says that it moved the head in the table,
  whatever the commits' times. When only a pull request's `updatedAt` changed, the cursor stays. GitHub's times
  are whole seconds: of two deliveries of one second that arrive in the wrong order the older one stays, and a
  backfill that asks with `ETag`s hears nothing of it (`304`). So the backfill has to ask without them, and send
  what it gets, every ten minutes or so. That does not help when `main` was moved back to an older commit and
  the delivery was lost: the head stays until the next push.
- **How large a pull request is.** GitHub says `additions`, `deletions` and `changed_files` in a delivery alone: the
  REST API's lists, which the backfill reads, do not have them. So a row without them keeps those the table has of the
  same `head`, which is no change; of another `head` they are `null` until a delivery says them, never those of the
  head before. A delivery that comes after a newer answer of the lists is an older version and changes nothing but
  these three, where the row has none and the `head` is the same. A row that an older server wrote has none of the
  three keys and reads as `null`.
- **What goes.** A check or a review 30 days after its last change, a pull request 30 days after its close, a
  delivery's id after 7 days. The cursor does not move for it.
- **How large it gets.** 100,000 checks take about 50 MB.
- **When it is lost.** A file that is damaged is replaced at the start, or while the server runs, by an empty one
  with another `table` name; the log says so. The backfill sees the new name in its answers and has to send
  everything again, also what GitHub says is unchanged. A file that cannot be opened for another reason (a full
  disk, no right to read it) stays as it is; the paths of this section answer `503`, the log names SQLite's
  error, and it is tried again every 5 seconds. When it goes on answering `503` or `500`, stop the server and
  delete `inbound.sqlite3`, `-wal` and `-shm`: the backfill fills a new one.

**Its paths on the upload port (8081).** In the cluster they need their own Gateway routes, as the ledger's
do.

`POST /api/inbound/rows`, with the ledger token only (a server without a ledger answers `404`): the
backfill. `{"rows": [{"kind": "pull_request", "repo": "example/one", "value": {…}}, …]}`, at most 500 rows
and 1 MiB. `value` is GitHub's own object with its own field names; these are used, others are ignored. Cut it
to them before sending: 100 pull requests as GitHub gives them are over 1 MiB.

| `kind` | From | Fields of `value` |
|---|---|---|
| `pull_request` | `GET /repos/{r}/pulls?state=all` (the default leaves out the closed ones) | `number`, `state`, `draft`, `merged_at`, `merge_commit_sha`, `updated_at`, `closed_at`, `head.sha`, `head.ref`, `head.repo` (`null` or `full_name`), `base.repo.full_name` |
| `check_run` | `GET /repos/{r}/commits/{sha}/check-runs` | `id`, `name`, `head_sha`, `status`, `conclusion`, `started_at`, `completed_at` |
| `push` | `GET /repos/{r}/commits?sha=main&per_page=1` (without the patch that `/commits/main` brings) | `sha`, `commit.committer.date` |
| `pull_request_review` | `GET /repos/{r}/pulls/{n}/reviews`, without the `PENDING` ones | `id`, `pull_request_url`, `state`, `commit_id`, `submitted_at`, `author_association` |

The answer is `{"table": …, "cursor": …, "changed": <rows changed>}`. All rows are stored or none: a row
that is not right, or of a repository that is not in the list, is a `400` that names it (`row 3: head.sha
is not a commit`; the first is 1). More rows or bytes are a `413`, no `Content-Length` a `411`, a table
that cannot be written a `503` or `507` as above, and a server without `--hooks-repos` answers `404`.

`GET /api/inbound/wait?table=<name>&after=<cursor>&kinds=<some>&timeout=<s>`, with the ledger token or the
upload token: the rows changed after `after`, at once when there are some, else when there is one or after
`timeout` seconds (0 to 60, default 25).

| Request | Answer |
|---|---|
| neither `table` nor `after` | `{"table": …, "cursor": …}` at once |
| both (`after=0` for all rows) | `{"table": …, "cursor": …, "rows": [{"kind": …, "cursor": …, …}], "more": false}`, in the order of their last change; ask next with this `cursor` |
| `kinds=push,pull_request` | only these end the wait and are given, and `cursor` is still the table's own |
| more than 500 rows | the first 500, `"more": true`, and the `cursor` of the last of them |
| another `table`, or an `after` past its cursor | `{"table": …, "cursor": …, "reset": true}` at once: anything may have changed |
| the server stops while it waits | `rows` empty and `cursor` the `after` of the request, at once |
| anything else in the query | `400` |

### The owner's commands

The owner signs a command on the page `/commands`, and the verifier on the Mac (`../verifier/`,
[../README.md](../README.md#the-owners-commands)) fetches it, judges it and says what became of it. In between
`atlas_server/commands.py` keeps it. The server never says that a command was accepted, only that it is here and what
the Mac said of it; it does not check the signature, and what it holds, or whoever holds the server, can carry out nothing.

```sh
python3 -m atlas_server serve … \
  --commands-token-file /run/secrets/atlas/commands-token --site-origins https://one.example,https://two.example
```

- `--commands-token-file`: the verifier's token, which opens `/api/commands/next`, `/api/push/next` and nothing else. Without it there is neither
  path nor topic. At least 32 characters, and none of the other tokens nor the hooks secret, else the server does not start.
- `--site-origins`: the origins under which the site is opened, exactly as a browser names them. Needed with the token.

**Pages (8080), `/api/commands`**, behind the login as the rest.

| Request | Answer |
|---|---|
| `GET` | `200`: `open`, `why`, `last`, `halt` and `withdraw` as in the [topic](#server); `keys`, the ids of the passkeys the verifier takes, those it named last while it is silent or has stopped; `commands`, those here, the last first, each `{"number", "digest", "received", "command", "status"?, "reason"?, "answer"?, "reply"?, "of"?, "stage"?}` (the last two as below; `reply` is what the session answered to a message), then those the verifier holds and this file does not have, without a text; `questions`, the ledger's open decisions as `{"decision", "question", "options", "earlier"}`, `null` while the ledger cannot be read; and where there is anything of it `notices`, what the sessions sent one another: `{"list", "missed", "unread"?}` as below, each with its `text`, the last first |
| `POST {"command": text, "assertion"?, "brief"?}` | `201` with its row, once it is on the disk; `200` when the same one is here already, whatever the site takes now: a browser whose connection broke sends a request again itself, and its page hears only the second answer |
| a body that is not this; a command that is not JSON in its canonical form (RFC 8785), not of the format `atlas-command/1` or without the time it was signed | `400` |
| an `Origin` that is not in `--site-origins`, or none | `403` |
| another command has its number, or it came before with another signature | `409` |
| no `Content-Length`, or chunked | `411` |
| the command over 8 KiB, the assertion over 4 KiB, the brief over 32 KiB, or the body over 128 KiB | `413` |
| not `application/json` | `415` |
| 100 commands wait | `429` |
| the site takes none now, or none but a withdrawal (below): `why`, `last` and `halt` as in the topic | `503` with `Retry-After: 5` |
| it waited 20 seconds for its turn, on a disk that is slow: it is not taken later, for the page gives up after 30 and sends it again | `503`, `why` being `busy` |
| the disk is full | `507` |

**While the verifier is silent or has stopped** a withdrawal is taken all the same, within the same bounds: what was signed before waits
here, the owner may think better of it, and the verifier gets withdrawals first. It has to have named a passkey since this server
started, so not at `unknown` or `no-key`; and the command has to be a withdrawal in every field, not by its `kind` alone, with an
assertion that names one of those passkeys. That is no check of the signature, which is the verifier's, and the ids are in the
list: it only spares the queue what somebody sends without any passkey. A verifier that has stopped still names its passkeys
while it can read them; when it names none, those it named last count.

**Whoever is logged in can fill the queue**, for a command is taken without its signature being checked: 100 of them, and the owner's
own are a `429` until the Mac has refused those. Before anyone else is let into the login's group, a limit for each
login and room of their own for withdrawals have to be made.

The number, `cmd-<time signed>-<the first 8 digits of the digest>`, is worked out here from the text, never taken from the page.
It is short enough to read out, so what became of a command is matched by the whole digest (SHA-256) and not by it.

**Upload (8081), `POST /api/commands/next`**, with `Authorization: Bearer <the commands' token>`; any other token is a `401`.
The body is `{"keys", "halt", "results", "held", "wait", "launcher"?}`: the passkeys' ids, why the verifier takes nothing (or `null`), what became
of commands (`{"digest", "status", "number"?, "reason"?, "answer"?, "of"?, "stage"?}`), those it holds that are still to be carried out,
how many seconds it would wait (0 to 60), and how the launcher is (the topic `launcher`), `null` once there is none any more. `of` is the number of the command in whose way
another one is. `stage` says how far a command is on its way to being carried out: `{"at", "reason"?, "detail"?, "over"?, "since"?}`, `at` being a word of
`../shared/command/stages.ts`. Both come only from a verifier with a launcher, and each field is held to its form: a key that is not named here is
a `400`. That verifier then sends the same report without what an older server does not know: first without the `archived` of a session in `antigravity`, then without `leads` and how full each context is, then without `antigravity`, then without `talk`, `notices`, and the `unwritten` and `refused` of a session, then without `seats`, `memory` and what is new of a session, and, when that is
refused too, without the three. `talk`, in `launcher`, is what sessions answered to messages, `{"number", "text"}`, 10 at most and each of 4,000 characters at most; a list that is empty says that there is a
launcher that gives answers on. What is in them is stored with the message and is in the list of `GET` alone: the topic has `"talk": true` and no more. `notices`, beside it, is `{"list", "missed", "unread"?}`: the notices between the sessions that
have changed (5 at most; `NoticeReport` of `../launcher/protocol.ts`, each with a `rev` that only grows, and with its `text` until the site has it), how many of each task's were not taken, and whether the launcher cannot read its account of them. The topic has nothing of it. `unwritten`, of a session, is what it reported of its batch and the ledger does not have, `{"batch", "phase", "round"?, "edge"?, "is", "code"?}`, and `refused` the events of others that the ledger agent refused,
`{"type", "code", "task"?}`: 5 of each at most, in words alone. They are in the topic. What is left out it says in the header `Atlas-Untold: launcher`, which stands for "there is a launcher, or was one, and nothing is said of it here":
what was said last of it stands then, and so does how far each command is as long as its status does. The results are stored first. The answer is `{"commands": [{"command", "assertion"?, "brief"?}]}`:
those without a result, 10 at most, withdrawals before all else and then the oldest first, at once when there are some, else when one comes
or the time is over. A command is given again until its result is here. The verifier asks again only once it has given a request
up, so one that still waits for its turn when a newer one has come changes nothing: it is a `503`, `why` being `overtaken`, as a
result is taken only with a `200`. A body over 256 KiB is a `413`, one that is not this a `400`. So that nothing that a session writes stands in the way of a command, what the sessions reported, `talk` and `notices` together are 120 KiB at most, the rest going with the next
report (`ROOM` in `../verifier/carry.ts`), and after a `413` too the verifier sends the report without them.

**The file.** `commands.sqlite3` on the volume, with a rollback journal and `synchronous=EXTRA`: a command is on the disk before it is
answered, and a restart, or two servers at once while one takes over, loses none and makes no second one of any. A file from before there was a launcher
gets one more column when it is opened (`more`, of `of` and `stage`), and two more tables (`replies` and `notices`), and an older image goes on with it. Kept are all that wait and the
last 100 that have a result, and by a count of their own the last 200 notices, of one task's sessions 50 at most. A file that is damaged is neither deleted nor made anew: every request above is a `503`
(`unusable`) until a person has looked, and all else goes on. To go on without it, move it away and restart the server.
A lost file loses no answer: the page keeps what was signed until it sees the result, and sends it again. The record of
what was commanded is the verifier's audit log and the ledger, not this file.

### The owner's phones

Which phones are told that there is a question for the owner (`atlas_server/push.py`; [../README.md](../README.md#telling-the-owners-phones)). The
verifier sends; the server keeps the phones and says which questions have no answer. It is there with the commands, and needs no option of its own.

**Pages (8080), `/api/push`**, behind the login. Turning a phone on is not signed: whoever is logged in sees here all that a notification says, and more.

| Request | Answer |
|---|---|
| `GET` | `200`: `{"key", "phones"}`: the verifier's public key, which a phone needs, or `null` while none has asked for 90 seconds; and each phone as `{"id", "service", "origin", "opened", "seen", "testing"?, "sent"?, "failed"?, "state"?}`, the last three as the verifier said, and `origin` the address of the site at which it was turned on. Neither the address of a phone nor its two keys are given back |
| `POST {"phone": {"endpoint", "p256dh", "auth"}, "instead"?}` | `200`: the same, and `id`, the number this phone has from now on. The same address is the same phone, but where nothing was sent to it any more (`state`): then it begins anew. `instead`: the number that it had, under another address |
| `POST {"seen": id, "endpoint"}`, `{"test": id}`, `{"remove": id}` | `200`: the same; `id` is `null` when there is no such phone. It is still there; it wants a test; it is taken away |
| an address that is not of Apple's, Google's or Mozilla's push service, or a body that is none of these | `400` |
| another `Origin`, a body over 8 KiB, not `application/json` | `403`, `413`, `415`, as for a command |
| ten phones are here | `409` |
| the ledger cannot be read: a phone is told of what comes after the event that was the last when it was turned on | `503` |
| the disk is full | `507` |

**Upload (8081), `POST /api/push/next`**, with the commands' token. The body is `{"key", "mark", "wait", "phones", "tested"}`: the public key, the mark of the last answer, how many seconds it would wait (0 to 60), how each phone stands
(`{"id", "sent"?, "failed"?, "state"?}`), and the tests that were sent. The answer is `{"mark", "phones", "questions"}`, at once when it is not what that mark stands for, else when it is or the time is over. A question is
`{"seq", "at", "project", "task"?, "own"}`: the event that registered it first and its time, and whether the task's own session did. **Neither its text, nor an option, nor the number of the decision goes out here.** While the ledger cannot be read it is a `503`, after what was said of the phones was taken in.

The phones are a table of `commands.sqlite3` (`phones`), which an older image does not look at and leaves as it is. How each stands is in memory alone, and comes again with the verifier's next request. With that file lost the phones are: each says
then that it has to be turned on again. No address and no key of a phone is in a log.

## Image

The repository's `.github/workflows/atlas-image.yml` runs `npm ci` and `vite build` (asserting no
`dist/data`), writes the ledger spec of its commit to `atlas_server/ledger_spec.json`
(`npm run ledger:spec`; the build fails without it, and the file is not committed; its shapes ask for
the form of a project's names, not for the projects there are: [Ledger](#ledger)), then builds the
`linux/amd64` image with `ATLAS_COMMIT=$GITHUB_SHA`; on a pull request that is all, with no test. On
`main` (and on `workflow_dispatch`) it also runs the server and pusher tests (Python 3.13, the driver
from `requirements.txt`, PostgreSQL 17 in a service container as in `check.yml`) and the smoke test
against a local process before building the image, then smoke-tests the image read-only as uid
10001 with all capabilities dropped, and on `main` publishes it by digest as the
image `atlas` in the GAR repository `atlas` (`…-docker.pkg.dev/<project>/atlas/atlas`). It does
not run the typechecks or `vitest`: it reuses the result of the workflow `check` (`check.yml`),
without waiting for it. Publication needs the repository variables of the GCP bootstrap
(`GAR_REPOSITORY` names the GAR repository).
There is no local container build; to try the image's checks on a process:

```sh
npx vite build && cd deploy && python3 smoke-container.py --local --site ../dist
```

The base image is `python:3.13-slim` at the digest the homelab delivery gate already pins; change it
deliberately. The image reads the token from `/run/secrets/atlas/upload-token` and writes only
to `/data` (and nothing to `/tmp`).

## Ledger

With `--ledger-pg <file> --ledger-pg-password <file> --ledger-token-file <file>` the server also keeps
the ledger (`atlas_server/ledger.py`; the form, chain and projection are in
[../README.md](../README.md#ledger)), in the table `<schema>.events` of a PostgreSQL database
(pg-shared, ADR-0098). Without `--ledger-pg` there is no ledger and its paths are `404`, and the
driver is not loaded. `--ledger-pg` names a file with a libpq connection string without a password
(one with a password is refused); `--ledger-pg-password` the password's file. A host that is not the
loopback (or `hostaddr`, or no host) needs `sslmode=verify-full` and `sslrootcert`; the server adds
`target_session_attrs=read-write`, a connect timeout of 10 seconds, `client_encoding=UTF8` and TCP
keepalives on both sides (30/10/3 seconds, user timeout 60 seconds), and the log names only the host,
database, user and schema. `--ledger-schema` names the schema (default `ledger`; lower-case letters,
digits and `_`). A schema or table that does not exist is a new ledger, created only with
`--ledger-init` (once, on a new database), so a wrong database or schema never starts a new chain.
`--ledger-spec` names the ledger spec (default `atlas_server/ledger_spec.json`, which the image
carries). Of what comes from the project key table (project keys, tasks, criterion references, count
keys, findings, decisions, prefixes, stages and a finding event's basis) the server checks the form
only, not which there are: the ledger agent checks the names against main's key table before it signs,
and CI against the export. So a project founded after the image was built needs no new image; a change
of the event kinds, the enumerations or the limits does ([Deployment items](#deployment-items), item
1). The server keeps a prefix its image's page does not have with the project of its first lease or
floor. The ledger token must have at least 32 characters and differ from the upload token, else
the server does not start; neither token opens the other's paths. The ledger's paths on port 8081
need their own Gateway routes (today only `PUT /api/bundle` is routed there; see
[Deployment items](#deployment-items)).

```sh
python3 -m atlas_server serve --site ../dist --data /data --token-file /run/secrets/atlas/upload-token \
  --ledger-pg /run/secrets/atlas/ledger-pg/conninfo --ledger-pg-password /run/secrets/atlas/ledger-pg/password \
  --ledger-token-file /run/secrets/atlas/ledger-token [--ledger-schema ledger] [--ledger-init]
```

**Storage.** One table, `seq bigint` primary key (`>= 1`), `id` unique, `prev`, `hash`, `mode`,
`type`, `subject` and `body` (the event's JCS text) as `text COLLATE "C"`, and `expect bigint`, all
`NOT NULL`, with no sequence or default; the database and the connections are in UTF8. Every write
goes through one writer thread on one write connection, which holds a session-level advisory lock
(`pg_try_advisory_lock(hashtextextended('<schema>', 1802463598))`): a second server on the same
schema does not start, nor goes on when it started without the store and first reaches it with the
lock held (it stops, as at the start); a writer that lost its connection takes the lock again before
it writes.
A normal request commits each event in a transaction of its own, so the events before a refusal stay
stored; a rebuild request (`"rebuild": true`) is one transaction, so a refusal or a failure in it
leaves none of its events, and the head and projection are read back from the store. A commit that
does not return within 10 seconds is cancelled and its outcome is read from the store: the event
found there is answered `201` (the log says so), else `503`. At start, in this order: the database's
encoding (UTF8), the lock, the schema and table (`--ledger-init`), the table's columns, then every
stored event in batches of 2,000 (its JSON, its JCS form, its form under the current ledger spec,
seq without gaps, each `prev` the hash before, each `hash` recomputed, each column against the body);
any mismatch stops the server, naming the seq. The projection is then the replay of the stored events.
An event stored whose projection then fails (a bug, never a writer's mistake) marks the ledger
broken: every later write, quote and state is `503` until a restart, which names the event. A store
that cannot be reached at start, or later, does not stop the server: the pages are served, the
ledger answers `503` with `Retry-After: 5` and reconnects at most every 5 seconds (without a request
too: the thread behind `/api/live` asks for it); a store first reached after the start goes through the
same checks, and one that fails them stops the server. After
a reconnection, events in the store beyond the server's head (written by a server before it) are
checked and applied; a store behind the server's head (a failover that lost answered events) breaks
the ledger on every path, the long poll included. The long poll reads on one read connection
(read-only, statement timeout 10 seconds); the write connection has a statement timeout of 30
seconds, a lock timeout of 5 seconds and an idle-in-transaction timeout of 60 seconds.

**Endpoints.** On the upload port, with `Authorization: Bearer <ledger token>` (constant-time
comparison; else `401`; other methods `405`):

| Request | Answer |
|---|---|
| `POST /api/ledger/events` `{"events": [...]}` (1 to 100 events) | the events stored in order, each with `seq` and `hash` (`201` each, `200` for a duplicate); stops at the first refusal, the later events marked `skipped`; `200`, or the first refusal's status, with `results` and the head (`seq`, `hash`) — events before a refusal are stored |
| same with `"rebuild": true` | each event carries `seq`, `prev` and `hash`, which must continue the chain (rebuilding from the export) |
| `POST /api/ledger/lease` `{"prefix": "DD", "mode": "ledger"}` | `from` (the first number a lease may take: above the floor, past leased and void numbers, returned numbers first), `until` (the end of that free run, `null` when open) and `expect` (the prefix's last seq in the mode's group); writes nothing — the agent signs an `id.lease` and posts it with that `expect` |
| `GET /api/ledger/wait?after=<seq>&timeout=<s>` | the events after `after` (up to 500), at once when there are some, else when one is stored or after `timeout` seconds (0 to 60, default 25); a client that leaves meanwhile, as the agent does when it stops, is no error and leaves nothing in the log (DD-545) |

On the pages port, behind the login like every page: `GET /api/ledger/state`, the head and the
projection.

| Refusal | Status |
|---|---|
| the body is not a JSON object in strict UTF-8 (no BOM, no UTF-16 or UTF-32) with integer numbers; an event's form (nesting deeper than 32, envelope, kind, subject, payload, a key the server fills) | `400` |
| a body without `Content-Length` | `411` |
| more than 100 events, a body over 100 × 16 KiB + 64 KiB, an event over 16 KiB as JCS, a note over 300 characters | `413` |
| an `id` already stored with other content; a stale `expect`; `corrects` naming no event; a lease that is not above the floor or overlaps leased or void numbers; a return of numbers that are not all leased in the event's group; a rebuild that does not continue the chain | `409` |
| the store failed (`507` when the disk is full); the store cannot be reached, its lock is held by another server or it is read-only (with `Retry-After: 5`); a commit whose outcome was unknown and whose event is not in the store (send it again); the ledger is broken (above) | `503` |
| anything else (a bug); the answer is JSON and the log names only the exception's class | `500` |

The server checks form, the chain, `expect` and idempotency only: it never verifies signatures and
judges no rule (an event against a guard, or of a project main does not have, but right in form is
stored).

## Ledger agent

The ledger agent is the only writer of the ledger: sessions reach it through the writing tool on a
local socket (what it does: [../README.md](../README.md#guards-and-the-ledger-agent)). The repository
installs nothing; installing it is a deployment item ([Deployment items](#deployment-items), item 6,
and its working-directory helper item 11) and takes the owner's approval. The templates and the steps:

1. A system user for the agent (no login shell, no home in `/Users`), and a group that holds only it
   and the owner's user, the agent's primary group (the helper of step 10 checks its directory's group
   against it). Only the agent's user reads its secrets: the Ed25519 signing key (PKCS #8
   PEM) and the ledger token, each a regular file of its own with mode 0600 (the agent refuses to
   start otherwise).
2. Build it as root with an official Node build of version 24 or later that root owns (not
   Homebrew's: its Node loads libraries the owner's user owns), called by absolute path, with the npm
   it carries, and `PATH` holding only the system directories and that Node's `bin`. Check first
   that `otool -L <node>` lists only `/usr/lib` and `/System` libraries, and record the Node's
   SHA-256. In a checkout at the pinned commit (not a worktree, not the owner's): `npm ci
   --ignore-scripts`, `npm run -s native:build`, `npm run -s ledger:agent -- <out>`, which bundles
   the agent into one ES module with esbuild (a devDependency locked exactly; the same commit gives
   the same bundle from any directory), `npm run -s ledger:rebuild:bundle -- <out>`, which
   bundles the rebuild the same way ([Rebuilding the ledger](#rebuilding-the-ledger)), and `npm run -s
   ledger:cwd-helper:bundle -- <out>`, which bundles the working-directory helper (step 10). Install the
   bundles and `native/peercred/build/Release/peercred.node` in a directory root owns, and record the
   SHA-256 of each (the three bundle commands print theirs). At run time the agent needs only its
   bundle, `peercred.node` and that Node, and the rebuild only its bundle and that Node: no
   `node_modules`, no devDependencies, no transpiler and so no cache another user could fill. `git`
   and `ssh` are the system's. The build checkout is not needed afterwards.
3. The socket's directory, made by root: owned by the agent's user, its group the one of step 1,
   mode 0750 (the agent refuses to start when group or others may write it); the agent creates the
   socket in it with mode 0660. Its TMPDIR: a directory of the agent's user with mode 0700 (the agent
   refuses to start otherwise). Its log (`@LOG@` of the plist) in a directory of the agent's own.
4. The agent's own clone of koine, owned by the agent's user and not writable by the owner's, so no
   session can move its `origin/main`; the agent fetches it with the system's git every
   `fetchMinutes` (default 5; asynchronously, with a time limit, so a stalled fetch never holds the
   socket), and at once when GitHub's events say that main moved (step 11), and reads the ledger spec, the
   effectivity table and the plan again when `origin/main` moved, so it
   takes up a project founded on the ledger with that fetch, with nothing installed again (it
   needs a read-only credential for the repository, or a separate launchd job of the agent's user
   that fetches). Then the config, a JSON file owned by root (0644, or the agent's user with 0600),
   in a directory the owner's user cannot write: the agent refuses to start when the config or
   `peercred.node` is not a regular file of root or the agent, or when group or others may write
   it, for the config names the module the agent loads, the owner and where the token goes. Its keys:
   `socket`, `owner` (the owner's uid), `worktrees` (the real path of
   `…/projects/calculator/worktrees`), `server` (the upload port's URL, https; http only on the
   loopback, since the ledger token travels in a header; its ledger paths need their own Gateway
   routes), `tokenFile`, `keyFile`, `state` (the agent's own directory for its mirror and queues, mode
   0700: the agent refuses to start otherwise, since whoever writes them steers its guards),
   `koine` (that clone), `fetchMinutes`, `peercred` (the installed `peercred.node`, an absolute
   path; there is no default) and `cwdHelper` (the working-directory helper's socket of step 10, an
   absolute path; there is no default, and the agent does not start without it).
5. `launchd/ledger-agent.plist` (`UserName` the agent's user, `KeepAlive`, `ProcessType` Interactive,
   `TMPDIR` the directory of step 3, the bundle run by the Node of step 2): replace its placeholders, copy it as
   root to `/Library/LaunchDaemons/casxi.ledger-agent.plist` (root:wheel, 0644), then
   `launchctl bootstrap system /Library/LaunchDaemons/casxi.ledger-agent.plist`. A new commit means
   building and installing the bundle again (the lease sizes, among others, are the installed code's; the
   prefixes of a project founded later take the starting sizes and need no new bundle), and the
   plist too when the template changed: launchd reads it when the job is loaded, so boot the job out and bootstrap
   it again.
   Every directory above the bundle, `peercred.node`, the config, the Node and the plist is owned by
   root and writable by no one else, so none of them can be renamed and replaced.
6. Check it twice: another user is refused at the directory's permissions; root, which passes them,
   is refused by the uid check (`peer-uid`).
7. The export (what it does: [../README.md](../README.md#export-and-the-key-directory)): a second,
   bare clone of koine for the export (`git clone --bare`, not `--mirror`: with
   `remote.origin.mirror` set, git refuses the export's push of one refspec), the agent's own
   directory with mode 0700 (the agent refuses to start otherwise), whose `origin` takes pushes with
   the export's deploy key, the only deploy key with write access and so the only one the `ledger`
   ruleset lets update it (the clone of step 4 has a read-only one, OD-D377, which cannot push;
   koine's `metadata.md`, 导出、对账与重建). The ruleset does not hold this key: it bypasses every rule
   (item 5 of [Deployment items](#deployment-items)), so only the export's own push, one refspec with
   no `+` and no `--force`, keeps `ledger` to fast-forwards (DD-321). The agent's user has no home
   under `/Users` and launchd gives it no terminal, so the clone names its ssh: `git -C <clone> config core.sshCommand "ssh -i <deploy key> -o
   IdentitiesOnly=yes -o UserKnownHostsFile=<known_hosts> -o StrictHostKeyChecking=yes"`, with the
   deploy key readable by the agent's user only and `<known_hosts>` holding GitHub's published host
   keys, owned by root (an unknown host key then fails the push at once instead of asking). In the
   config, `export`: `repo` (that clone,
   an absolute path), `everySeconds` (1 to 30, default 10), and optionally `name` and `email` for the
   commits' author. The agent verifies every event with the key directory `atlas/ledger/keys/` of its
   koine clone's main, so the public half of the signing key of step 1 goes into that directory by a
   PR the owner approves (koine/0.3/C01/T00, batch 1) before anything is exported; until it is merged
   the export holds with the alarm `no-key`. A change of the signing key: stop the writes (no
   session writes, `flush` until nothing waits, then stop the agent), read the server's head seq (the last event the old
   key signed), then one PR the owner approves closes the old row of `keys.tsv` at that seq and adds
   the new key's row from the next seq with its `.pem`; only after it is merged, install the new
   private key and start the agent again (before, the old row is still open, and an event signed with the
   new key would fail its check and pause the export). The agent signs only with the key the
   directory of its clone's main names for the next seq: until its clone reads the merged PR (a fetch
   that failed at start leaves the old directory), every write is refused with `key-not-in-use`, and
   drafts queued outside a worktree wait unsigned; so after that start, check that `status` names a
   koine main commit (`koine`) that holds the key's PR before the writes resume. `status` on the socket shows the export's state and
   alarm, `reason` when it is held without an alarm that says why, and `unsaved` while its record of
   the snapshot files it wrote (`export-written.json` in the state directory) cannot be saved, which
   holds nothing (a full or read-only disk: mend it, and the next tick saves it); a paused export (a broken
   chain, an [event that is not where it was signed for](#an-event-that-is-not-where-it-was-signed-for), a bad signature,
   a server that differs from the agent's mirror, a branch that does not load,
   a refused push) resumes only when the agent restarts, after the cause is understood (a server that
   differs from the branch is rebuilt from it: [Rebuilding the ledger](#rebuilding-the-ledger)). A
   file of the branch git does not read, or another git command of the export's clone that fails, is no
   branch that does not load: the export is held with the alarm `git`, which names the path when git
   gives one, writes nothing, tries again at each tick and goes on by itself, without a restart, once
   the clone reads (koine/0.3/A05/T09 D3). It is held with `reason` alone while the remote or the
   server is not reached or the agent's mirror is behind the branch. With nothing new to export and nothing
   holding it, the export reads the remote `ledger` every 5 minutes, and fetches only when it moved.
8. The reconciler (what it does: [../README.md](../README.md#reconciler)): in the config,
   `reconcile`: `since` (the commit of main to start after, the import's, koine/0.3/A05/T02; 40 hex
   digits), `everySeconds` (a whole number from 10 to 3600, default 60: `git ls-remote` of main
   through the koine clone of step 4, fetching only when main moved), and `github`: `repo`
   (`casxi-lab/koine`) and `tokenFile`, the fine-grained personal access token of
   [Deployment items](#deployment-items), item 8, a regular file of the agent's user with mode 0600
   like the ledger token. Without `github` the reconciler does not reject the claims of pull requests
   closed without a merge; with it, only koine's own count, not those from forks (DD-520). At its first start (and whenever `reconcile.json` is missing) it primes:
   it walks main's first-parent history from the root to `since` (about a thousand commits, read
   with git, nothing written; about a minute) for the denominators the records froze and where each
   decision was first recorded. When the ledger already holds its events (the state file was
   lost), it then rebuilds its state from them, writing nothing, up to the last commit whose events
   the ledger holds, and reconciles on from there; otherwise from `since`. Its state is
   `reconcile.json` in the agent's state directory; `status` shows it (the last commit reconciled,
   the alarms by source: `git`, `main`, `starts`, `github`, `self-check`, `unexpected`, and the last hourly check). After
   the alarms `main-rewritten`, `state-lost` or `effectivity` it stays where it is until the project
   session decides; the agent is stopped while `reconcile.json` is changed as
   [../README.md](../README.md#reconciler) says (After a stop), and started again.
9. The import and the continuous mirror (what they do: [../README.md](../README.md#import);
   koine/0.3/A05/T02) run in turn with the reconciler, one commit at a time: `reconcile.since` is the import
   pull request's merge commit, which adds the projects' rows (影子) to the effectivity table; the first
   round imports those projects at it (about the time of the prime: the replay walks main from the
   root), and the reconciler's first start waits for that import. Optional `reconcile.confirmed`: a
   TSV (columns `subject`, `field`, `value`, optionally `record`) of the values the projects confirmed for the candidate
   table, a regular file of root or the agent that no one else may write. The state is `import.json` in
   the agent's state directory (the import's held closes, how far the mirror went, each project's last
   commit imported, and in `founded` the founding commit of each project founded on the ledger, of
   which nothing is imported); `status` shows it as `import`, and the mirror's alarm beside the reconciler's
   state (`reconcile.mirror`: a stopped mirror holds the reconciler). Any error in a round is such an
   alarm (`import.alarm`), with the commit being read and why: `git`, `effectivity` (a commit whose
   effectivity table does not read: an agent that reads it is installed; the reconciler waits there
   too, and `reconcile.json` changed alone does not move the mirror) or `unexpected`
   (anything else); the commit is read again every round, and the alarm goes once the mirror moves on
   (DD-471). Without `import.json` (lost, or
   deleted with `reconcile.json`, or after main was rewritten), a project the ledger already holds
   imported facts of is not imported whole again (its facts would go back to the start commit): the
   state is rebuilt from the ledger and main, and the reconciler then rebuilds its own
   ([../README.md](../README.md#import), `mirror.ts`). An import cut short (the agent stopped while it
   wrote) is written whole at the next round first; a later commit the mirror wrote in part stops it
   with `state-lost`, which the project session decides as for the reconciler. So does a lost or
   deleted `import.json` after an install that changes the importer's reading, until the mirror has
   followed one new commit of main with it (DD-386, OD-D579; [../README.md](../README.md#reconciler),
   the item after After a stop): the new importer reads the last commit the mirror wrote otherwise
   than the old one wrote it. So a reinstall keeps `import.json`, and after it lets the mirror follow
   a new commit of main before anything that may lose the state; a `state-lost` before then is the
   project session's to decide, as After a stop says. `reconcile.confirmed` is read once, at the
   start: restart the agent after changing it. The export writes the rendered `status.md` of each
   project imported or, founded on the ledger, cut over. Optional `import` (koine/0.3/A05/T03 D1): `answers`, a list of
   `{ "dir": …, "recursive": true|false }`, the directories of the owner's answer files the import
   and the mirror fill the decided decisions from (T57's `answer_file` and `sha256`; what is read and
   how: [../README.md](../README.md#import), `answers.ts`), each relative to `import.artifacts` or
   absolute and in it; `artifacts`, the project group's artifacts directory, an absolute path, by
   default `artifacts/` beside `worktrees`. The agent checks them at its start (a directory that is
   not one in the artifacts directory stops it) and reads them again at each commit imported or
   followed, so a corrected answer file is written with the next commit; without `import.answers` it
   reads none (OD-D389) and T57's two columns stay empty for the imported decisions. The agent's user
   must list and search every directory given, every directory under one read recursively, and read
   the files in them (deployment item 10). A directory or an answer file it cannot read does not stop
   the agent: the mirror holds that commit with the alarm `answers-unread` (`status`: `import.alarm`,
   and `reconcile.mirror` beside the reconciler, which waits), writes nothing of it, and reads the
   directories again each round, going on once they read; the command `ledger:import` lists such an
   entry in `answer-files.tsv` instead (`unreadable: <code>`) and fills nothing read through that
   directory given ([../README.md](../README.md#import), `answers.ts`).
10. The working-directory helper (koine/0.3/A05/T03 D3; OD-D388; what it does:
   [../README.md](../README.md#guards-and-the-ledger-agent)). The agent recognises each writer's
   project from the working directory of the process on its socket, and its own user cannot read it
   (macOS lets only the process's own user and root read it), so a small helper that runs as the
   owner's user reads it for the agent and nothing else. Without an answer from it the agent refuses
   every write, with the reason (`peer-cwd` when it is not there or refuses; `peer-cwd-timeout` when it is
   there and gives no word in time, which the writing tool tries again for a minute, DD-528). Installing it is a deployment item (item 11) and takes the
   owner's approval; it needs root once, for the directory, the plist and launchd:
   - Its bundle: built and installed with the agent's in step 2, from the same commit
     (`ledger-cwd-helper.mjs` beside `ledger-agent.mjs`, the SHA-256 recorded); it runs with the same
     Node and `peercred.node`. An agent installed from a commit before koine/0.3/A05/T03's second pull
     request is rebuilt first, at a commit that has it (step 2: the agent's bundle, `peercred.node` and
     this bundle, all three installed again) and given `cwdHelper` (step 4), and only then is the
     helper installed and checked: the older agent reads the request's `cwd`, which the writing tool
     no longer sends, and refuses every request with `cwd-not-absolute`; the older `peercred.node` has
     no `procinfo` or `pidcwd`, and neither the helper nor the new agent starts with it.
   - Its socket's directory, made by root: owned by the owner's user, its group the one of step 1,
     mode 0750 (`sudo -k install -d -o <owner> -g <group> -m 0750 <dir>`, in a directory root owns, the
     socket's path under 104 bytes). The helper refuses to start as root, or when the directory is not
     the owner's, its group is not the agent's primary group (`/usr/bin/id -g <agent's uid>`), group or
     others may write it, or others have any right on it; it makes its socket 0660 in it: the agent's
     user, in the group, may connect, and no other user but the owner's.
   - `launchd/ledger-cwd-helper.plist` (`UserName` the owner's user, `KeepAlive`, the bundle run by the
     Node of step 2 with `--socket <dir>/s`, `--agent-uid` the agent's uid and `--peercred` the
     installed module; its log a file of the owner's): replace its placeholders, copy it as root to
     `/Library/LaunchDaemons/casxi.ledger-cwd-helper.plist` (root:wheel, 0644), then
     `sudo -k launchctl bootstrap system /Library/LaunchDaemons/casxi.ledger-cwd-helper.plist`. The
     agent's `cwdHelper` (step 4) is `<dir>/s`; the agent asks the helper per request, so either may
     start first.
   - Check it: `stat -f '%Su:%Sg %Lp' <dir> <dir>/s` reads `<owner>:<group> 750` and `… 660`; its log
     says `listening on`; a client the owner runs on `<dir>/s` is refused for its uid (`peer-uid`);
     from a koine worktree whose name starts with `kalyx-`, the preview (nothing is written)
     `npm run -s ledger:write -- notice.send kalyx --to koine --about x --kind consult` names
     `kalyx`, and from another koine worktree it names `koine` and refuses kalyx's subject
     (koine/0.3/A05/T03 D3 (ii) records this, as the agent's user and the owner's are deployed); then
     `sudo -k launchctl bootout system/casxi.ledger-cwd-helper`, and the same preview is refused with
     `peer-cwd` ("the working-directory helper … does not answer"), and
     `sudo -k launchctl bootstrap system /Library/LaunchDaemons/casxi.ledger-cwd-helper.plist` again.
     The owner's own processes can stop the helper or put another on its socket, as they can `cd`
     elsewhere (OD-D388): stopped, the agent refuses with the reason.
11. GitHub's events (koine/0.4/A00/T00; what the agent does with them:
   [../README.md](../README.md#githubs-events-in-the-agent)): in the config, `inbound`: `repos`, a list of
   `owner/name`, the same as the server's `--hooks-repos`; `tokenFile`, a GitHub token that may read them, a
   regular file of the agent's user with mode 0600 (the reconciler's may be used again when it reads all of
   them); optionally `everySeconds` (a whole number from 10 to 3600, default 60). Without `inbound` nothing is
   read and nothing wakes the reconciler, which goes on by its timer: that is how the agent is installed while
   there is no token. The agent does not start with an `inbound` that is
   not right, its token's file not there among others. It is added later without a new bundle: the token's file,
   then `inbound` in the config, then the agent started again, for it reads both at its start only. Put it in
   once the server's image has the paths and its two routes are open: before that the agent runs as it did, and
   `status` says under `inbound` that the server answers `404`. Check it with `status`:
   `inbound.backfill.repos` has, for each repository, the four times of `read` and no `troubles` (a private one has no time for
   `checks` and one trouble, item 18 below), and `inbound.wake` a `cursor`.
12. The verifier's socket (koine/0.4/A02/T00): in the config,

   ```json
   "verifierSocket": "/Library/casxi-ledger/verifier/s"
   ```

   Its directory is made by root and is the agent's user's alone, not the group's of step 1: the owner is in that group. The
   agent refuses to start otherwise, and `install.sh` refuses the socket. The agent makes the socket in it, 0600.

   ```sh
   sudo -k install -d -o <agent user> -g <agent group> -m 0700 /Library/casxi-ledger/verifier
   ```

   The log then says `listening on … and, for the verifier, on /Library/casxi-ledger/verifier/s`. Without the key nothing of the
   owner's can be written, and an agent from before it passes over the key.

The plan view and the active slots are koine/0.3/A03/T01's (batch 1): the agent reads the plan of
its koine clone's main for the guards and the export's `tasks.tsv`, and the plan at each commit for
the import, the mirror and the reconciler ([../README.md](../README.md#active-slots-and-the-next-step)).
The findings projection is its batch 3's: the export writes `findings.tsv` (T61) from it, and the
reconciler judges a finding's disposition after a project's cutover on the assignees it holds (a
disposition of a finding the ledger does not hold is rejected, `no-such-finding`, and the commit goes
on; only a findings view that is not wired holds the reconciler with `plan-unknown`;
koine/0.3/A05/T04). The agent is not deployed before koine/0.3/A05/T00 closes.

## The verifier

The verifier judges the owner's commands ([The owner's commands](#the-owners-commands), `../verifier/`,
[../README.md](../README.md#the-owners-commands)). It is a process of its own that runs as the ledger agent's system user,
and what it is worth rests on one thing: that no program of another user, the owner's among them, can change its files. Two
scripts in `verifier/`, both for a Mac and both run by root, see to it:

```sh
npm ci --ignore-scripts && (cd verifier && npm ci --ignore-scripts)
npm run -s verifier:bundle -- <verifier.mjs>
npm run -s verifier:isolation:bundle -- <verifier-isolation.mjs>
sudo -k /bin/bash deploy/verifier/isolation.sh --probe
sudo -k /bin/bash deploy/verifier/isolation.sh --owner <user> --node <node> --bundle <verifier.mjs> --site <verifier-isolation.mjs>
sudo -k /bin/bash deploy/verifier/install.sh --user <user> --node <node> --bundle <verifier.mjs> --server <url> --token-file <file>
```

All in `atlas/` of a checkout that root owns; `<node>` is root's as well. Both bundlers print a SHA-256. The probe is run while somebody is there: it is to show
whether macOS lets a user be deleted. Every `sudo` on this page that a person types has `-k`: it asks for the password, and leaves none that something else in
that terminal could use; where one has to go without, a `sudo -k` ends it.

A third, `launcher/install.sh`, installs the launcher (item 32) and keeps the same rules.

None asks anything or calls `sudo`: whoever starts them has made them root. Each looks before it does something, can be run
again whatever happened before, takes everything back with `--remove`, and tells how it went by its exit status and, for the
owner, by its last line, in Chinese. All paths are absolute. The scripts themselves are run as root too, so on a Mac that is in
use they are run from a directory that nobody but root can change, as is said of the agent's build
([Ledger agent](#ledger-agent), step 2); so are the bundles built there, with the same Node. The scripts run that Node as root
and refuse one that another than root could change, such as Homebrew's. The checkout will do, or a copy
of these files of `deploy/`, each at its place; one that is missing makes a script stop, with 2, before it has made anything:

| | Files |
|---|---|
| `isolation.sh --probe` | `verifier/isolation.sh`, `verifier/common.sh` |
| `isolation.sh --remove` | those, `verifier/isolation-finish.sh` |
| `isolation.sh`, the test | those, `verifier/isolation-setup.sh`, `verifier/isolation-attempts.sh`, `launchd/verifier.plist` |
| `install.sh` | `verifier/install.sh`, `verifier/common.sh`, `verifier/owner-answer`, `launchd/verifier.plist` |
| the launcher's `install.sh` | `launcher/install.sh`, `verifier/common.sh`, `launchd/launcher.plist` |

| Exit status | `isolation.sh`, last line `隔离实测：…` | both `install.sh`, last line `装验签器：…` or `装调度程序：…` |
|---|---|---|
| 0 | `全部通过，测试用的东西都已删除` | `已装好，正在运行`, and how the verifier runs ([below](#whether-it-writes-to-the-ledger)); with `--remove`, `已删除`, and what stays |
| 1 | `没有挡住，或者没有测出来，…`: something was not refused, or the test does not show that it was | |
| 2 | `没有开始，什么都没有建：…`: not root, an argument is wrong, or a file is missing | `没有开始，什么都没有改，原因见上一行`: the same, or another `install.sh` is running; for the launcher also that the owner is not logged in at the Mac's screen |
| 3 | `没有做成，没有结论，…`: it could not be carried out | `没有做成，原因见上一行。这次建的都已删除…`: nothing was there before, and nothing is now |
| 4 | `全部通过；还留着：…`: the test's user, its group or files are still there | `没有做成，原因见上一行。…`, and something is there: what was there before, or what could not be deleted; with `--remove`, `没有删干净，…` |
| 5 | `全部通过，但测试用的后台任务或它的进程还在；还留着：…`: the job is, or a process, whatever else is | |

With 1 and 3 the last line of `isolation.sh` ends in `测试用的东西都已删除`, or in `还留着：` and what, a job or a process among it.
With `--remove` it ends with 0, 4 or 5. Reasons are in English, above it.

**First, the probe.** macOS may ask, in a window, whether the terminal may administer this computer, before it lets a user be deleted.
`isolation.sh --probe` says in Chinese what to press, then makes the test's user and deletes it, or only deletes the one an earlier
run has left, so that the window comes while somebody is there: it needs no Node and nothing built. Its last line begins with
`弹窗试探：`: 0, macOS let it be deleted; 1, macOS refused; 2, not begun, as above; 3, there was no answer in 180 seconds, or it was
stopped. With 1 and 3 it says what is still there, which the next probe, the test or `--remove` takes away. The test itself does not
probe; whatever macOS leaves unanswered then, it gives up after 60 seconds.

**What is where.** `/Library/casxi-verifier`, root's, 0755, on the system's disk, holds `lib/verifier.mjs` and `etc/config.json`, and `etc/push.json` where the [owner's phones](#the-owners-phones) are told (item 35),
which are root's, and `state/`, `secrets/` (the commands' token) and `log/`, which are the verifier's user's, 0700. The job is
`casxi.verifier`, from `launchd/verifier.plist`. Every directory above is root's and nobody else's to write, else the installer
stops. It also refuses a Node, a bundle or a token's file that another than root could change, and a Node that loads libraries from elsewhere than
the system; what it runs and copies is the file it looked at, by its real path. Run again, it replaces the program, the config
and the job, and keeps `state/` and `etc/push.json`; without `--token-file` the token
stays too. An older bundle goes back the same way. `--remove` leaves `state/` where it is once a passkey was registered or a
command signed.

**Broken off.** Both installers stop the job and take its file away before they change anything else, and put a new file there last. Whatever
breaks one off in between, a power cut too, launchd starts nothing at the next boot or login: never a new program with the old config, or the
other way round. It is run again.

**Not in a backup.** A command is done once at most because the verifier and the launcher each know what they did before. An old copy of `state/`, or of
the launcher's directory with its roster and journal, would have forgotten that. So each installer has Time Machine leave its directory out
(`tmutil addexclusion`, which marks the directory itself, and may take ten seconds), asks macOS (`tmutil isexcluded`) and starts nothing unless the answer is `[Excluded]`. The mark is
of the directory: it stays with it when it is moved, and with what `--remove` leaves; a directory made anew has none until the installer has run. Any
other program that copies the disk has to be told by hand. To look at it:

```sh
sudo -k tmutil isexcluded /Library/casxi-verifier/state <the launcher's state>
```

It has to say `[Excluded]` twice. Without `sudo` it says `[UNKNOWN]` of the first.

**On the disk.** What either program must not forget it writes and then calls `fsync`, before it goes on. macOS's own `fsync` leaves it to the disk when to write;
`F_FULLFSYNC` does not, and Node asks for that, and for less where a disk does not know it. Whether it does with this Node on this disk is to be seen
without changing anything but a file for the moment, in a terminal, as an administrator:

```sh
sudo -v
f=$(mktemp); <node> -e 'const fs = require("node:fs"), d = fs.openSync(process.argv[1], "w"); setTimeout(() => { fs.writeSync(d, "x"); fs.fsyncSync(d); }, 4000)' "$f" &
sudo fs_usage -w -t 8 -f filesys $! | grep -iE 'fsync|fcntl'; rm "$f"
sudo -k
```

It has to show `fcntl` with `<FULLFSYNC>`, and no number in square brackets in that line, which would be the error that the disk answered. Where it shows
nothing at all, that says nothing either way: do it once more. The first line has the password typed before the four seconds begin, and the last forgets it.

**The isolation test** (koine/0.4/A02/T00 D5) makes a verifier like the real one beside it, in `/Library/casxi-verifier-isolation`, for a
system user of its own, `_casxiverifiertest`, with the owner in that user's group as he is in the agent's. A passkey made of
software is registered and one command signed, so that `keys.json`, `nonces.jsonl` and `audit.jsonl` have something in them, and
their SHA-256 are noted. Then, as the owner's user, 24 attempts: each file rewritten, appended to, opened up, renamed, deleted and
replaced, a file added, the directory and the one above it opened up and replaced. Once as they are, once with the directory at 0755.
Each has to be refused for want of permission, the SHA-256 have to be the same and the verifier must not have been restarted. At last
the user whose files they are makes the same attempts on the same files, and each has to succeed: a refusal by anything else than
permissions would show there. Then everything is deleted, the directories for temporary files that macOS made for the test's user
among it, and each thing named, gone or not.

The attempts are made with the owner's own rights, no more and no less: the process gives up root's, takes his uid and all of his
groups (`initgroups`), and looks at its uid before each attempt. What `id` says of a process's groups is not the process's but the
directory's, so files that one group each may read show which groups count.

`.github/workflows/verifier-mac.yml` runs these scripts and the launcher's on a Mac of GitHub's when a pull request changes them or one of the two programs,
each from a directory of root's with its files and no other, and with a copy of Node that is root's: as they should go,
with one of the files missing, with a file left open, stopped halfway, with a `dscl` that never ends or refuses, with a job that cannot be stopped, with a Node that is not root's or loads a library that is not the system's, with a
bundle that does not run, with an `install.sh` running already, with one that is killed between two of its steps, with a config that the owner may not read
or that becomes another file meanwhile, with a `tmutil` that does nothing and says so or not; and compares the users, groups, jobs and files before and after
(`../ci/verifier-mac.sh`). Three things are not to be seen there: `sudo` needs no password, so not what `sudo -k` does; System Integrity Protection is off; and
nobody is asked in a window.

### Whether it writes to the ledger

One option of the installer decides it, `--ledger <socket>`: the ledger agent's socket for the verifier
([Ledger agent](#ledger-agent), step 12). The last line of `install.sh` says which of the three it is now:

| After `已装好，正在运行；` | When |
|---|---|
| `还是试签：签的命令不进台账` | The option was never given. What the owner signs is checked as ever and shown as `试签`; there is no way from the verifier to the ledger, and nothing waits for one. |
| `签的命令写进台账，…` | It is given, or was the last time: without the option the installer keeps what the config has. What follows says who carries it out ([below](#whether-what-is-signed-is-carried-out)). |
| `新签的命令等着：不写进台账，也不作废` | It was given once, and `--ledger none` has taken it away. This is no trial again: what is signed waits, and is written once the option is given anew. |

The first start with the option, once a passkey is registered, notes the moment for good in `state/nonces.jsonl`. Whatever was signed before
it, and until half a minute after it, is void, also what the site has kept back. From then on no run of the installer loses anything:
a command that was taken and is not written yet stays in `state/` and is written later, whichever of the two lines stands between.

A fourth line, `已装好，正在运行，但它现在不取命令：…`, says that the verifier has stopped; why is in the line above that begins with `it runs`.

### Whether what is signed is carried out

A second option decides that, `--launcher <socket>`: the launcher's socket, `socket` in its config (item 32), which has to be there. The first time it wants
`--native <peercred.node>` too, the same file as the ledger agent's and the launcher's (the installers print the SHA-256 of what they copy): it lies beside `verifier.mjs` in `lib/`, root's and nobody else's to write.
Without `--ledger`, given now or before, the installer refuses it. The last line then ends in one of two:

| After `已装好，正在运行；签的命令写进台账，` | When |
|---|---|
| `由你转交给会话` | The option was never given, or `--launcher none` has taken it away, and the native module with it. |
| `再由调度程序照做` | It is given, or was the last time. |

A third option, `--owner <user>`, is for what the sessions ask with: [`owner-answer`](../README.md#whether-an-answer-is-the-owners), by which one tells that an answer is the
owner's. He is the user whose sessions they are, and nobody else gets an answer. It wants `--native` the first time as well, and is kept as the others are; `--owner none`
takes all of it away. With it the installer puts the program into `bin/`, root's, and makes `ask/`, the verifier's, which the owner's group can enter and not change: the verifier's
socket is there. In the config these are `"answers"` and `"owner"`.

In the config the launcher is the key `"launcher"`. The line in the log is then `started, and has what is accepted carried out`,
and the first such start, once writing to the ledger is allowed, notes the moment in `state/nonces.jsonl`: an advance that came before is not carried out
(`before-launcher`), for the owner was told then to hand it on himself.

**When it has stopped.** The page says `Mac 停收了命令` and why, and `log/verifier.log` has `takes no command (<code>): …`. For `files-old` the page
says `它的记录与台账对不上，多半是换成了旧的一份：台账里有它没有的命令，或有它不知道的作废。让会话照安装说明查看；查清之前它不取命令。`, and the
log one of two things:

- `the ledger holds cmd-…, and the state directory does not: it is an old one, or another`
- `in the ledger cmd-… is void, its passkey revoked, and here k1 is not: the state directory is an old one, or another`

Both mean that `state/` is an old copy, another Mac's, or was lost. Find the `state/` that goes with the ledger, stop the job, put it back with the
same owner and modes, and run the installer again: this only with one that is known for certain to be the last there was. One from a backup is put back too, but
then the installer is not run, for it starts the verifier: `recover` comes first. When none is to be found, and when the code is `files-missing` or
`files-damaged`, the owner runs `recover` as well ([../README.md](../README.md#the-owners-commands) has what it does). Where the directory `state/` itself is
gone, the installer is run before that, as ever: it makes the directory and has it left out of the backups; then the verifier is stopped, and `recover` run. In
a terminal of the owner's, not in tmux or screen, as in item 27, step 5; each of the three lines has `-k`:

```sh
cd / && sudo -k
sudo -k launchctl bootout system/casxi.verifier
sudo -k -u <agent user> <node> /Library/casxi-verifier/lib/verifier.mjs --config /Library/casxi-verifier/etc/config.json recover
```

It asks for a number that it shows, and then for each passkey whether he still uses it: one that he once revoked, or whose device he does not have, is not to be kept, for
old files do not know that it was revoked. At its end it shows the line that starts the verifier, or, where no passkey was kept, first the one that registers one. Broken
off, it is run again, and what he said of a passkey counts for a day; until its end the code is `recovering` and nothing is taken. Whatever he signed before
that end is refused (`before-recovery`), and he signs it again where it is still wanted. What the ledger has of him counts as used, whether it was done or not:
look there at what stands, and at the sessions. Where `state/` was put back, the installer is run once more when the verifier runs again, with the
`--user`, `--node`, `--bundle` and `--server` of the last time and nothing else: it has the directory left out of the backups, which one that was copied from
elsewhere may not be. The token, the ledger, the launcher and what the verifier has written stay as they are; the verifier is stopped for a moment.

Never delete or empty `state/` to get going. **After `state/` came back from a backup, or from another Mac by way of a copy that is not the last one, run `recover` before
the verifier is started**, also when nothing stops it: a passkey that had no advance standing when it was revoked has left no trace in the ledger, and nothing else asks.
**The launcher's directory never comes from a backup**: what it knows of what it did is what keeps a command from being done twice. When it is lost it begins with an
empty one; the sessions that are open then are no longer its own.

What none of this can see, or was not looked at:

- Both directories put back together, as they were at the same moment: each looks whole to the other, and what was signed and done since may be done again. That is why
  neither is in a backup. The whole disk taken back to a snapshot of APFS is the same: what is left out of the backups is in the snapshot all the same. After
  that, `recover` first.
- A command signed with a moment that was still to come, and refused for it (`early`), is known by the lost files alone. The page says of it `这一条到了时间也不会生效`, and so it is
  but for one case, where three things come together: the clock of the device was that far ahead; before that moment the files were lost, and `recover` was run to its
  end; and the site gives the refused command again once the moment has come. Then it counts. It is one that the owner signed himself, and that was never done.
- When the clocks of the device and of the Mac were both ahead by as much, the ledger has a command of a moment to come, and `recover` does nothing until that has passed.
  It says until when. A stop, a restart, a pause and its end are not in the ledger, so nothing waits for those: once that moment has come the verifier takes
  such a command once more. The launcher knows it by its journal and does not do it again.
- Whether the disk keeps what it says it has written when the power fails, and whether macOS, when an update of the system fails and is taken back, leaves these
  directories as they were: neither was looked at.

Whatever else differs does not stop the verifier: it goes by what the ledger holds, and
notes that in its log and its audit.

**A command that is void on the Mac alone.** `status` says of it `只在这台 Mac 上作废：…`, and the page `只在 Mac 上作废：签它的通行密钥吊销了`: its passkey is
revoked, and the ledger does not say that it is void, because nothing there shows whether it was done, or its project was rolled back.
Look whether it was; if not, nobody is to do it now. A command that is void in the ledger too reads `自动作废`.

## Rebuilding the ledger

The events exported to the `ledger` branch and verified there are what counts (koine's
`metadata.md`, 导出、对账与重建; ADR-0076 decision 9): a server whose ledger differs from them (a
rollback, a change, a lost volume) is rebuilt from the branch, keeping every seq and hash, and then
from the agent's mirror for what it stored after the branch's head; the agent then posts its queue.

The target is 30 minutes (RTO). The ledger is in pg-shared (ADR-0098) and a rebuild request is one
transaction, so a rebuild commits once per request of at most 100 events, each commit waiting for
pg-shared's synchronous replica. The time in koine/0.3/A05/T00's close record was measured with the
earlier sqlite3 store; `npm run -s ledger:bench` ([../README.md](../README.md#rebuild)) now runs
against a temporary PostgreSQL 17 on the Mac, on the loopback and with no replica: a reading to
compare, no evidence of the time on pg-shared, which is measured once there
([Deployment items](#deployment-items), item 7).

The rebuild runs as one file, as the agent does: the bundle `ledger-rebuild.mjs` that root built and
installed beside the agent's bundle (step 2 of [Ledger agent](#ledger-agent)), run as the agent's
user (it reads the agent's state, its koine clone, the export's clone and the ledger token) with the
Node of that step by its absolute path, `PATH` only the system directories and `TMPDIR` the agent's
own directory of step 3: no checkout, no `node_modules`, no transpiler or cache the owner's user
could change.

```sh
sudo -k -u <agent user> env -i PATH=/usr/bin:/bin TMPDIR=<agent tmp> <node> <dir>/ledger-rebuild.mjs \
  --repo <export clone> --server <upload URL> --token-file <ledger token> \
  --koine <agent's koine clone> --mirror <agent state> [--check]
```

1. Stop the agent (`launchctl bootout system/casxi.ledger-agent`), so its mirror and queue hold
   still; then fetch, as the agent's user too (the export's clone and its deploy key are the
   agent's alone, step 7 of [Ledger agent](#ledger-agent)),
   `sudo -k -u <agent user> env -i PATH=/usr/bin:/bin git -C <export clone> fetch origin +refs/heads/ledger:refs/remotes/origin/ledger`
   (the ref the rebuild reads by default), so it is GitHub's `ledger`.
2. Compare, with `--check`. `same` (exit 0): nothing to rebuild. `ahead` (exit 3): the server holds
   the branch's and the mirror's events and more after them (the agent stopped before its mirror
   caught up): do not rebuild; start the agent, let it read up, stop it and compare again (but see
   [below](#an-event-that-is-not-where-it-was-signed-for) when the agent's log says why it does not).
   `different` (exit 1), with the first seq where the server differs: rebuild. A branch that does not
   load as the export loads it, or a mirror that does not continue the branch, stops here: find out
   why before anything else.
3. In homelab: stop the server; as the ledger's database user, with psql,
   `ALTER SCHEMA ledger RENAME TO ledger_before_<yyyymmdd>` (as `ledger_before_20261216`; it is
   evidence; it is dropped only after it has been checked, with the owner's approval); and start the
   server once with `--ledger-init`, which makes a new, empty ledger.
4. The same command without `--check`: it posts the events in order, with `"rebuild": true` (the
   server checks that each continues the chain), reads every event back and checks that each is the
   one posted, and prints the count and the projection's digest (a summary to keep with the record of
   the rebuild); then step 2's `--check` says `same`.
5. Start the server without `--ledger-init` again (its next restart) and the agent: it reads the
   server into its mirror and posts what waits in its queue, judged again on the rebuilt state.

### An event that is not where it was signed for

The agent's log has `ledger agent: ALARM: "seq <n>, <kind> <subject>" is not where it was signed for: …`, and `status` names the event under
`altered` ([../README.md](../README.md#guards-and-the-ledger-agent)). The server refuses such an event, so it is not the server of this
repository that stored it, or its database was changed: events were kept back, or put in another order.

**What stands still**, until it is repaired, for every project that writes to the ledger, not only the one of that event:

- The export they share. The agent's mirror ends before that event, and the export goes no further: under `export`, `status` says `idle` at the seq
  before it, with no alarm there. (An export that meets such an event by itself pauses with the alarm `chain`.)
- Every write. A session's drafts are not taken: `skipped`, `not-read-back`, with the event and this page in the reason. That is on
  purpose, for what the server took after that event would not be in the rebuilt ledger. New leases are refused; numbers leased before are still handed
  out. The reconciler and the import wait, and the owner's commands stay `还没有写进台账`.

**Who looks.** The first session whose drafts are skipped with that reason tells koine's project session, which reads the log and repairs the ledger with
the owner: root on the Mac and homelab are needed.

**How.** Rebuild the ledger as above: the branch and the mirror both end before that event. Two things are otherwise. Step 2's `--check` says `ahead`
(exit 3), for the server holds what the mirror has and more after it: with this alarm in the log, rebuild all the same. And to start the agent
again without that is no use: it reads the same event and stops there again. What the server had from that event on is in the renamed schema
and not in the new ledger. Afterwards the agent posts what waits in its queue, the verifier judges anew what the owner signed and is not written (an answer
to an earlier form of a question is refused then), and each session sends again what was skipped.

## Deployment items

What deploying the ledger takes, outside koine (ADR-0076 decision 25): each is done in homelab-build
or in GitHub's settings with the owner's approval, after koine/0.3/A05/T00 is merged and before
koine/0.3/C01/T00, read as before the batch of koine/0.3/C01/T00 that depends on the item (OD-D370;
its start record, 外部前提: a criterion that depends on an item not yet done is NOT RUN); none is a
criterion of a koine task. The `ledger` ruleset is already written (koine/0.3/G00/T05 D5).

1. **The image pinned.** The atlas image of the merge commit, by the digest its
   `atlas-image.yml` run published, pinned in homelab and read back; it carries
   `atlas_server/ledger_spec.json` of that commit. The agent's two bundles (item 6) are built from
   the same commit: the server's projection and the one in `atlas/shared` that the agent and the
   export use must be the same byte for byte, so a change to either (`atlas/shared/ledger/`,
   `atlas_server/ledger.py`, as when koine/0.3/A03/T01 adds the findings projection) pins the image
   and installs the bundles again, together. The agent and its bundles are installed again with the
   image only when `atlas/shared/ledger/` or the projection changes: koine/0.3/A05/T05 (the store
   moved to PostgreSQL) changes neither, and its image is pinned without installing them again.

   Which merges need a new image, and in what order (DD-517). The server reads only its image's ledger
   spec, while the agent makes its own from its code and from `docs/governance/metadata.md`, which it
   reads again at every move of main. A merge that changes what `npm run ledger:spec` writes (an event
   kind or its payload, an enumeration such as 严重度, 工作状态 or 验证结果, a limit, a shape that is
   not made from the project key table) therefore needs the new image first: with the older one the
   server refuses what the agent signs by the new spec (`server-400`), and the reconciler stops, for
   every project, at the first commit whose claims are refused. So pin the image of such a merge
   before anything that needs it is written, and before the agent is installed again, when it is. A
   new or changed row of the project key table changes only the lists made from it (`projects`,
   `prefixes`, `leaseSizes`), which the server does not need up to date: it takes neither a new image
   nor a reinstall. A changed number in `LEASE_SIZES` (`atlas/shared/ledger/kinds.ts`) takes no new image
   either, as the server never reads the sizes; the agent takes them from its own bundle, so the number
   holds from the next time it is installed. Until then `take` leases as many as before, and an `id.lease`
   written by hand with the new number is refused (`lease-size`).

   The reinstall that brings in koine/0.4/A05/T02 goes in this order:

   1. Pin the server's new image and read it back: the server starts (it checks every stored event
      under its new spec), answers, and still holds the head (seq, hash) it had before.
   2. Install the ledger agent, its rebuild and the helper from the same commit (item 6; steps 2 and 5
      of [Ledger agent](#ledger-agent)), `import.json` kept (step 9).
   3. Only then merge the founding pull request of a project founded on the ledger. The older agent
      walks past the founding commit without noting it, and installing the new one afterwards does not
      make up for it: the project's `cutover` stays refused (`not-mirrored`) until the mirror's state
      is rebuilt.

   Once the events of a project founded this way are stored, the server cannot go back to an image whose
   spec knows projects and prefixes by name (any from before koine/0.4/A05/T02): at its start it checks
   every stored event, and stops at the first that spec does not know. The same holds once any other
   event the older spec refuses is stored, such as a finding's basis that is an answer of kamp. What goes
   wrong from then on is mended forward, with a newer image (OD-D682).
2. **Exact routes on the internal name.** On `atlas.lab.erthoaers.com` only, Gateway routes of type
   Exact to the upload port 8081 for `POST /api/ledger/events`, `POST /api/ledger/lease` and
   `GET /api/ledger/wait`, beside today's `PUT /api/bundle`; nothing on the public name. A long
   poll on `GET /api/ledger/wait` lasts up to 60 seconds, so the routes' request timeout is at least
   60 seconds; check it when they are written. `GET /api/ledger/state` is on the pages port, behind
   the login, like every page.
3. **The ledger token.** A new secret of at least 32 characters, other than the upload token,
   mounted as `/run/secrets/atlas/ledger-token` (`--ledger-token-file`); its copy on the Mac is
   the agent's `tokenFile` (step 1 of [Ledger agent](#ledger-agent)).
4. **The database in pg-shared** (ADR-0098 decisions 8 and 9). In homelab-build: the database and
   its user (suggested name `atlas`, an entry of PGO's `users`); in the authentication rules one
   `hostssl` line for that user with scram-sha-256, before the `host` reject; the database owned by
   that user, which may create the schema (tenant SQL; `--ledger-init` creates it; PUBLIC's ACL as for
   the existing tenants); 5 connections (the service's writer and reader, the writer and reader of a
   second server for the migration or the rehearsal, one for operations; the `CONNECTION LIMIT` is
   homelab-build's to set, and the comment in `postgrescluster.yaml` that totals the connections
   changes with homelab's pull request, as the network policy's comments do); the Secret with
   `conninfo`, `password` and `ca.crt` (`--ledger-pg`, `--ledger-pg-password`, and
   `sslmode=verify-full` with `sslrootcert` the mounted `ca.crt`); network policies on both sides
   (atlas's egress to kube-dns on 53 and to pg-shared's instances on 5432, and in
   `pg-shared-instances` an ingress on 5432 from atlas; the comments of atlas's network policy change
   with homelab's pull request); the first start with `--ledger-init` (pg-shared is
   `synchronous_mode_strict`: without a synchronous standby, the commit of this start waits), every
   later start without. The server connects straight to `pg-shared-primary`, not through a
   connection pooler (the single writer is a session-level lock; pg-shared has no PgBouncer today).
   The backup is pgBackRest's (NAS and GCS, 14 days each), checked in homelab-build; the atlas volume
   no longer holds authoritative data, and the `ledger` branch stays the off-site copy koine verifies.
5. **The export key.** First, with the owner's approval, main's ruleset (27544034) gets a rule that
   changes must come through a pull request (OD-D232, question 2; DD-204; OD-D372, written with
   OD-D485's approval on 2026-12-12): a `PUT` replaces the whole `rules`, so it sends the rules the
   read-back just before gives (since OD-D461: `deletion`, `non_fast_forward`,
   `required_status_checks` with `check` alone, integration 15368, not strict, and `merge_queue`)
   and the new `pull_request` (no approving review required, merge methods unchanged), with
   `bypass_actors` still empty; the read-back is checked rule by rule (GitHub adds defaults the body
   did not send, such as `require_extra_approval_for_unattributed_changes`). What remains: the
   export key can still push the head branch of an open PR and create tags, so PRs are merged with
   their head pinned (`--match-head-commit`; through the merge queue, `enqueuePullRequest` with
   `expectedHeadOid`: koine's progress/history/maintenance/2026-12-11-merge-queue-enqueue.md), and
   the periodic review lists unexpected tags with unexpected branches (koine/0.3/A05/T01 D4, taken
   in at its start by the plan change of OD-D279; `.github/workflows/ledger-review.yml`, item 9).
   ADR-0076 decision 8 said main's ruleset does not change: OD-D461 and OD-D372 changed it, and the
   ADR notes both.
   Then the export's deploy key (write access) on koine: the only deploy key with write access, and
   so the only key the `ledger` ruleset lets update `ledger` (koine's `metadata.md`, 导出、对账与重建);
   the agent's koine clone has a read-only deploy key (OD-D377; item 6), which cannot push, so the
   ruleset's bypass of deploy keys as a class does nothing for it. For the export's key it lifts every
   rule, always: the ruleset refuses neither a push to `ledger` that is not a fast-forward nor its
   deletion by that key, and is no safeguard against the export; what keeps `ledger` to fast-forwards
   is the export's push alone (`<commit>:refs/heads/ledger`, no `+`, no `--force`;
   [../README.md](../README.md#export-and-the-key-directory), `repo.ts`; DD-321). Only the agent's
   user reads the export key's private half (step 7 of [Ledger agent](#ledger-agent)); read back.
6. **The ledger agent.** Its system user, the build and the installation with launchd, its koine
   clone with a read-only credential (or a separate launchd job of the agent's user that fetches),
   its own TMPDIR, the export's clone: steps 1–7 of [Ledger agent](#ledger-agent); it refuses every
   write until the helper of item 11 answers. The build needs
   the Xcode command line tools, Python 3 and the node-gyp that npm carries; the agent needs none of
   them at run time. Then the public half of the signing key goes into `atlas/ledger/keys/` by a PR
   the owner approves (koine/0.3/C01/T00, batch 1), before anything is exported.
7. **A rebuild rehearsed in pg-shared.** Once deployed, and before koine/0.3/C01/T00's batch 2 is
   merged (OD-D370), one rebuild in the ledger's database, timed: a second server process on a
   schema of its own (`--ledger-schema rehearsal_<yyyymmdd>`, as `rehearsal_20261216`, and
   `--ledger-init`, or a database PGO makes for it, and the sample's ledger spec with `--ledger-spec`),
   rebuilt over the network from a branch as large as the close record's sample (the 500,000 events
   `npm run -s ledger:bench` leaves, with its spec, in its `--dir`); the time and the count are
   recorded where the deployment is. The switch pull request of koine/0.3/C01/T00's batch 2 is merged
   only when the rebuild took at most 30 minutes (OD-D566). Afterwards
   `DROP SCHEMA rehearsal_<yyyymmdd> CASCADE` (a database made for it is dropped by hand by a
   superuser: PGO does not drop databases).
8. **The reconciler's GitHub token.** A fine-grained personal access token (OD-D279, question 3;
   koine/0.3/A05/T01), so the reconciler can tell a pull request closed without a merge. koine is a
   repository of the organization casxi-lab: the token's resource owner is that organization,
   which must allow fine-grained personal access tokens and may hold the request until an owner of
   the organization approves it. Repository access: the koine repository only; repository
   permissions: Pull requests: Read, and Metadata: Read, which GitHub adds to every fine-grained token;
   nothing else. Installed as a regular file of the agent's user with mode 0600 and named by
   `reconcile.github.tokenFile` (step 8 of [Ledger agent](#ledger-agent)), with `reconcile.since` the
   import's commit. Its expiry date, set when it is made, is written where the deployment is recorded
   (as for item 7), and the token is renewed before then the same way; a token that fails is an alarm
   in `status` (`github`), never a rejection.
9. **The periodic review in the pusher** (OD-D279, question 4; koine/0.3/A05/T01 D4). The pusher runs
   the review with the generator's checkout, the atlas of the server's commit, so it runs once the
   image of a commit that holds `ledger/review/` is pinned (item 1); and its own step (running it when
   `ledger` moved, handing its file to the extractor) is the code of the checkout the launchd agent
   runs (`@REPO@` of `launchd/atlas-pusher.plist`, [Pusher](#pusher)), which is moved to such a commit.
   Then check once: the next run whose review is due logs `ledger review at …` at its end,
   `<state>/review/state.json` names the export's tip, and `/quality` lists the review's diagnostics
   (`ledger-…`). The workflow needs no setting: it runs on main once merged; a manual run
   (`gh workflow run ledger-review.yml`) is the first check.
10. **The answer files readable by the agent's user** (koine/0.3/A05/T03 D1). The directories of
   `import.answers` (step 9 of [Ledger agent](#ledger-agent)) are under the project group's artifacts
   directory, which belongs to the owner's user: on this Mac the agent's user can read them today only
   because the Repository volume ignores ownership (`Owners: Disabled`), and `projects/` is 0700, so
   with ownership on it reads nothing. Give the agent's group (step 1) search access down to each
   directory given, read and search access to it and, for one read recursively, to every directory
   under it, and read access to the answer files in them; or keep the volume's ownership off and write
   that down where the deployment is recorded. Any directory under a recursive one that the group
   cannot list, a line's work directory among them, holds the mirror (`answers-unread`, step 9) until
   it can. Then check once, for each directory given, that nothing is left out (each command prints
   nothing):

   ```sh
   find <dir> -type d ! -perm -g+rx                       # read recursively: every directory
   find <dir> -maxdepth 0 -type d ! -perm -g+rx           # this level only: the directory itself
   find <dir> -name 'owner-answers-*.json' ! -perm -g+r   # the answer files (-maxdepth 1 for this level)
   ```

   and once as the agent's user that it lists each directory and reads a file in it. The checks read
   the mode bits for the group, so the directories and files must also belong to the agent's group
   (or grant the same to others). Which directories the import reads is decided where the import is
   (koine/0.3/C01/T00, batch 1), not here.
11. **The working-directory helper** (koine/0.3/A05/T03 D3; OD-D388, installed after that task's
   second pull request is merged, OD-D419): first the agent rebuilt and installed again from a commit
   that has that pull request (steps 2 and 4 of [Ledger agent](#ledger-agent): its bundle,
   `peercred.node` and the helper's bundle, and `cwdHelper` in its config), then step 10, each step
   that writes approved by the owner; then the check of step 10, as deployed (koine/0.3/A05/T03 D3
   (ii)), before that task closes.
12. **The migration** (ADR-0098 decision 7, OD-D563): once item 4 is done and the homelab change
   that pins the new image (item 1) with `--ledger-pg` is ready but not yet applied (step 3 applies
   it), and before koine/0.3/C01/T00's batch 2 (the switch) is merged; its two `--check` results and
   the digests go into that batch's record. It is the rebuild above, from the `ledger` branch and the
   agent's mirror, with the seq and hash of every event kept; no separate tool:

   1. Stop the agent and fetch `ledger` as the agent's user (step 1 of
      [Rebuilding the ledger](#rebuilding-the-ledger)).
   2. `--check` against the old service (the sqlite3 store): `same`; record its head (seq, hash) and
      the SHA-256 of its projection's JCS text from `GET /api/ledger/state` (pages port, behind the
      login), which step 5 compares.
   3. Start the new image with `--ledger-pg …` and `--ledger-init` (a new, empty ledger).
   4. `ledger-rebuild.mjs` without `--check` into the new database (with `--mirror`, as in a rebuild).
   5. `--check` against the new service: `same`; its head (seq, hash) is the old service's, and the
      rebuild's `digestAfter` is the old service's projection digest.
   6. From then on start without `--ledger-init`; start the agent.
   7. The old sqlite3 file (with its `-wal` and `-shm`) stays on the volume as evidence, its SHA-256
      recorded. To read the database, use the driver or `COPY … TO STDOUT`, not psql's display, which
      drops noncharacters such as U+10FFFF.
13. **A reading of the live endpoint through the login** (koine/0.4/A00/T01): taken once the image with
   `atlas_server/live.py` is deployed, and recorded where the deployment is. It is a reading, not a
   criterion of any task: no test reaches the authentik outpost or Cloudflare, and either might cut or
   buffer an answer that is held for 25 seconds. The request timeout of the route to the pages port must be
   at least 60 seconds: check that first. With the login cookie of a browser's session in a file only its owner
   can read (`cookie`, one line `Cookie: <name>=<value>`, removed afterwards), on the public name, then
   on the internal one:

   ```sh
   curl -sS -H @cookie https://<name>/api/live | python3 -c 'import json, sys; a = json.load(sys.stdin); print(a["seq"], a["mark"])'
   curl -sS -H @cookie -w '\nstatus %{http_code} first byte %{time_starttransfer} s total %{time_total} s\n' \
     'https://<name>/api/live?after=<seq>&mark=<mark>'
   ```

   Three things are read: with nothing new, the second command ends after about 25 seconds with `200` and a
   whole answer of empty `events` and `topics` (not a `502`, `504` or `524`, nor a redirect to the login:
   then the cookie has expired); the first byte comes with the end, since the server sends nothing before;
   and run again while an event is written (or a bundle uploaded), it ends at that moment with the event (or
   the topic), not at the 25 seconds. If something in front cuts the wait, `WAIT` in `live.py` is made
   shorter than the limit found.
14. **A public name for GitHub's webhook.** A name of its own with its own certificate, for nothing else. One route on it: type
   Exact, path `/github`, method `POST`, to port 8082. Everything else on that name is a `404` of the gateway's, `/api/health` too:
   the probe asks the pod itself. The login is not in front of it, since GitHub cannot log in; the signature is the
   check. The network policy lets only the gateway reach port 8082. Check from outside:

   ```sh
   curl -sS -o /dev/null -w '%{http_code}\n' -X POST -d '{}' https://<hook name>/github     # 401, the server's (before item 15)
   curl -sS -o /dev/null -w '%{http_code}\n' https://<hook name>/api/health                 # 404
   curl -sS -o /dev/null -w '%{http_code}\n' -X POST -d '{}' https://<hook name>/github/x   # 404
   curl -sS -o /dev/null -w '%{http_code}\n' -X POST -d '{}' https://<public name>/github   # not 401: this port is on no other name
   ```

   Where a proxy in front makes the checks of item 15, the first three get its refusal (a `403`, say) from any address but
   GitHub's. Then ask port 8082 itself for the server's own answers: `401` without a signature, `405` for a `GET`, `404` for
   another path.

15. **Three limits in front of port 8082.** The server bounds what strangers can hold there, but a full port refuses GitHub too:
   eight slow bodies, or 64 connections that send nothing, are enough. GitHub does not send a refused delivery again; only the
   backfill mends it. So all three, before the webhook is made:

   - *Only GitHub's addresses.* The ranges under `hooks` in `https://api.github.com/meta`; anything else gets no connection.
     GitHub changes them from time to time and does not call the list complete. So a daily job in the deployment repository
     compares it with the reviewed list there and fails when they differ; the list and the rule made from it are then changed
     as any other change, with a review. The list now:
     `curl -sS https://api.github.com/meta | python3 -I -c 'import json, sys; print(*json.load(sys.stdin)["hooks"], sep="\n")'`.
     Behind a proxy or a tunnel, the address compared is the sender's, not the proxy's. A check made at the proxy does not
     hold for a client that reaches the gateway without it: there only the signature does.
   - *Connections and rate for one source address.* So few connections at once that no one address takes the server's 64 (a
     quarter of them, say), and a rate with room for a burst: a run of koine's CI sends two events for each of its
     jobs. Also a time limit of a few seconds for the request's headers. A proxy that ends the connections itself does for
     this too: idle ones stay with it, and a request from another address than GitHub's never reaches the server. Ours, since
     2026-12-27, has no rate; it lets through only `POST /github` from GitHub's addresses with the number of one of our
     repositories in `X-GitHub-Hook-Installation-Target-ID`.
   - *The size of the headers.* A delivery's are under 4 KiB; 16 KiB is ample. The server itself takes up to 80 KiB on each
     connection. The body must pass up to 2 MiB, the server's own limit: do not set it lower.

   Check: from an address that is not GitHub's, item 14's first command now gets no `401`; the webhook's `ping` still gets
   its `202`; and, with the address limit lifted for the tester's address for that moment, 64 idle connections
   (`for i in $(seq 64); do (sleep 20 | openssl s_client -quiet -connect <hook name>:443 -servername <hook name> &) ; done`) do not
   keep a `ping` sent again from the webhook's page from its `202`.
16. **The webhook and its secret.** The secret: `python3 -c 'import secrets; print(secrets.token_hex(32))'`, one for all the
   repositories, neither of the two tokens. It is kept in homelab-build's secrets, mounted as
   `/run/secrets/atlas/hooks-secret` (`--hooks-secret-file`), and in GitHub's form; nowhere on the Mac. The server starts with it
   and `--hooks-repos` (its log says `hooks on …:8082`).

   The webhook, in each repository of `--hooks-repos` (Settings, Webhooks): the URL `https://<hook name>/github`, content type
   `application/json` (a form is refused), the secret, SSL verification on, and four single events: *Pull requests*, *Check runs*,
   *Pushes*, *Pull request reviews*. Not "everything": any other event is a `403`. It takes admin access to the
   repository (or a fine-grained token with Webhooks: Read and write).
   One webhook of the organization would do for all its repositories and takes an owner of the organization (a token:
   the organization permission Webhooks). But it also sends what happens in repositories that are not in the list, private ones
   among them, and each of those is a failed delivery on its page. So: one for each repository.

   To change the secret: put the new one in homelab-build and roll the server out; as soon as it answers, put the new one in every
   webhook. A delivery in between is a `401` and is not sent again; the backfill has it within a minute or two, but not the
   checks of a private repository (item 18): for those, *Redeliver* each failed delivery on the webhook's page, which GitHub allows for
   three days. GitHub does not say which secret signs it then; it worked when the page shows `202`. The server reads the file at
   its start only.

   Check: *Recent Deliveries* on the webhook's page shows the `ping` with `202`, then a push to `main` with `202` and `"changed": 1`.
17. **Two more routes to the upload port.** On the internal name only, type Exact, to port 8081, beside those of item 2:
   `POST /api/inbound/rows` and `GET /api/inbound/wait`. The second holds an answer for up to 60 seconds, so its request timeout
   is over that (75 seconds); the first must pass a body of 1 MiB. Check, with `Authorization: Bearer <ledger token>` in a file
   only its owner can read (`auth`, removed afterwards):

   ```sh
   curl -sS -H @auth 'https://<internal name>/api/inbound/wait'                       # {"table": "<name>", "cursor": <n>}
   curl -sS -H @auth -o /dev/null -w '%{http_code} %{time_total}\n' \
     'https://<internal name>/api/inbound/wait?table=<name>&after=<n>&kinds=push&timeout=60'   # 200 after 60 seconds, or sooner at a push
   curl -sS -o /dev/null -w '%{http_code}\n' 'https://<internal name>/api/inbound/wait'   # 401
   curl -sS -o /dev/null -w '%{http_code}\n' 'https://<public name>/api/inbound/wait'     # not 200, nor 401 from this port
   ```

18. **The backfill's GitHub token.** A fine-grained personal access token of its own (item 8's stays as it is), its resource owner
   the organization, which may have to approve it; repository access: the repositories of `--hooks-repos`; installed as item 8's is and
   named by `inbound.tokenFile` (step 11 of [Ledger agent](#ledger-agent)). What it needs:

   | Repository | Permissions | What is read |
   |---|---|---|
   | public | none: every token may read public repositories | all four kinds |
   | private | Contents: Read (the head of `main`), Pull requests: Read (pull requests, reviews), and Metadata: Read, which GitHub adds | all but the checks |

   A fine-grained token cannot read the checks of a private repository: GitHub has no permission for it. `status` then shows
   `checks` with a `403` for that repository, all else of it is read, and its checks come by the webhook alone: a lost one stays
   lost. A GitHub App can have Checks: Read, but its tokens last an hour and the agent cannot renew one today. A classic
   token with `repo` can too, but may also write to every repository of its owner: do not use one.

   The hourly limit (5,000 requests) is its user's, shared with every other token of that user. Its expiry date goes where the
   deployment is recorded. Renew it before: put the new one in the file and start the agent again, which reads it at its
   start only. Check: `inbound.backfill` in the agent's `status` has the four times of `read` for every public repository, three for a
   private one (no `checks`), and no trouble but the one above. An expired token reads `GitHub refuses the token (401)` under `github`; the webhook and the ledger go on.
19. **A larger volume.** It holds up to six bundles at once ([Volume](#server)), each at its unpacked size and that of its `.gz` files,
   but what is the same in two of them once. Between two updates little but `core.json` and a few shards is new; bundles that went up
   whole share nothing. At the limit of a bundle (512 MiB unpacked, some 150 MiB in `.gz` files) six that share nothing are about 4 GiB; so
   5 GiB, which also has room for the run table (100,000 checks take about 50 MB, an estimate of what koine alone brings in a month; rows
   go after 30 days) and to spare. How large the bundle is now, from the Mac:

   ```sh
   python3 -m atlas_pusher --status | python3 -c 'import json, sys; c = json.load(sys.stdin)["current"]; print(*(f"{c[k] / 2**20:.1f} MiB" for k in ("compressedBytes", "bytes")))'
   ```

   The first number is that of the `.gz` files, the second unpacked. On 2026-12-26 they were 32 and 112, so six bundles that share nothing
   take 0.85 GiB, and the volume, 4 GiB since 2026-12-27, is enough for now. The pusher's log says with every upload how much of the
   512 MiB the bundle has and how full the volume's file system is, and has a line of its own (`more than half: …`) when one of the two
   is over half. When to act: at that line, plan it; the volume is enlarged in any case before six times the sum of the two numbers is
   over three quarters of it. Too late, an upload is a `507`, and the site stays at its last bundle. A bundle of over 512 MiB is a
   `413`: the limit is `MAX_UNPACKED` of `atlas_server/bundle.py`, the same for both sides. Check: `df -h` on the volume in the pod.
20. **The server's memory, by the length of the ledger** (DD-296). The server reads the whole ledger into memory at its start. How
   many events there are, in a clone of koine:

   ```sh
   git fetch -q origin ledger && git show FETCH_HEAD:HEAD.json    # "seq": 12405 on 2026-12-24
   ```

   At 50,000 events, look: the container's working set just after a start and a day later, against its limit; both numbers go where
   the deployment is recorded, with how much an event takes. At 100,000, act, before it gets there: a higher limit, or a
   server that does not hold every event. Leave room in the limit for strangers too: request headers alone can take the process
   to about 200 MB for a moment (64 connections with 80 KiB of headers each, while they are parsed); item 15's
   limit on the headers makes that less. In the week before 2026-12-24 about 860 events came a day, in its last three
   days about 1,500: 50,000 may come from the middle of January 2027 on.
21. **A reading of GitHub's deliveries** (step 0, item ⑨ of koine's instantiation record of 0.4): how long GitHub takes from a merge
   to the delivery, and whether deliveries get lost. It is a reading, not a criterion of any task. Take it once the webhook has run
   for some days, for at least 20 merges into koine's `main`. GitHub shows deliveries for three days, so collect both lists at
   least every second day, with the login of somebody who may read the webhook (or Webhooks: Read):

   ```sh
   gh api 'repos/casxi-lab/koine/activity?ref=refs/heads/main&time_period=week&per_page=100' --paginate --jq '.[] | [.after, .timestamp] | @tsv'       # when main moved
   gh api 'repos/casxi-lab/koine/hooks/<id>/deliveries?per_page=100' --paginate \
     --jq '.[] | select(.event == "push") | [.id, .guid, .delivered_at, .duration, .status_code, .redelivery] | @tsv'     # what was sent
   gh api 'repos/casxi-lab/koine/hooks/<id>/deliveries/<delivery id>' --jq '.request.payload | [.ref, .after] | @tsv'     # which commit
   ```

   For each commit: when `main` moved (whole seconds), when it was delivered, the difference, the status. A commit without a
   delivery of status `202` is a lost one. The table by commit, with its p50 and p95, goes into the record of koine/0.4/A00/T00;
   0.4's checkpoint record adds it to the replay's times of the same merges.

22. **The overview's topics** (koine/0.4/A01/T00). They come with the image (item 1) and need nothing else: no new
   setting, and the ledger agent is not installed again. `github` stays `empty` until the run table has rows (items
   14 to 18). Check, with the `cookie` file of item 13:

   ```sh
   curl -sS -H @cookie https://<name>/api/live | python3 -c 'import json, sys; t = json.load(sys.stdin)["topics"]; print(t["mac"], t["github"]["state"], len(t["github"].get("pulls", [])))'
   ```

   `mac` is `online` within a minute or two of the start. The number is that of our open pull requests in the
   repositories of `--hooks-repos`; push to one of them, and the overview shows its checks running without a reload.
   With the agent and the pusher stopped, `mac` turns `offline` after five minutes, and the overview says so at its top.

   The page of pull requests (`/prs`, koine/0.4/A01/T01) reads the same topic. For each open one, its state, its review and
   its checks, the first three by name; then how many of forks:

   ```sh
   curl -sS -H @cookie https://<name>/api/live | python3 -c 'import json, sys; g = json.load(sys.stdin)["topics"]["github"]; [print(p["repo"], p["number"], p["state"], p.get("review"), p["checks"]["total"], p["runs"][:3]) for p in g["pulls"]]; print(len(g["forks"]))'
   ```

   Compare one with GitHub (`gh pr checks <number> --repo <owner/name>`) and with its row on the page, whose checks unfold.
   Push to it, and the row says that its checks run without a reload. A review counts only where the webhook or the
   backfill brings it (items 16 to 18).
23. **The pusher that stays** (koine/0.4/A00/T02). Its code runs as soon as main has it, from the checkout the launchd
   agent runs; the generator that stays, once the image of a commit with `extractor/serve.ts` is pinned (item 1): until
   then the pusher runs the one-off command, at most every 10 minutes. The plist needs no change. GitHub's pushes wake it once
   `GET /api/inbound/wait` is routed (item 17), with the upload token, which it has; the log then says `the server tells of
   pushes`, and `generated in … s from the wake` after a merge. Until then it says once `the server does not tell of pushes (…)` and why, and a
   change is found within a minute, as it looks by itself. It has files open on the Repository volume all the time: before the
   volume is ejected, `launchctl bootout gui/$(id -u)/atlas-pusher`.

   **What to look at.** Two moments, each read in `~/Library/Logs/atlas-pusher.log`:

   1. *The merge.* A run that is going on ends first, then this checkout goes forward, then launchd starts the new code:
      usually ten to fifteen minutes after the run's end. When launchd starts the next run before the checkout had its turn
      (it tries every five to six minutes), that is one more run of the old code, which takes hours while memory is short.
      Good: `launchctl print gui/$(id -u)/atlas-pusher` gives a `pid` that stays the same from one look to the next, and
      `<state>/wake.sock` is there. The start itself logs nothing. With the older image every update still says `generating
      with atlas …` and ends in `: one-off command; memory pressure …`, and takes as long as before.
   2. *The image of a commit with `extractor/serve.ts`*, pinned as in item 1. Within ten minutes, or after the update and the
      review that are running, the log says `npm ci for atlas <commit>` if the lockfile changed, then `starting a generator of
      atlas <commit>, which reads everything: the server has another commit` (or `the first of this pusher`), and nothing more
      until everything is read once; `<state>/generator.log` is empty until then, as it is written after each bundle. Whether it
      goes on shows only in the processor time of the `node` process with `extractor/serve.ts`. Then come, in this order:

      - `generated in … s from the look (…): full (start: …)`: one or two minutes on a runner of the CI, up to seven with a
        cold disk cache; on this machine four and six minutes at `memory pressure 2` and a load of 20 to 50 (2026-12-24), and
        up to the time limit of three hours while memory is shorter;
      - `uploaded: stored …`, and the site shows the new commit;
      - at the next change of main or of the ledger, `generated in … s from the look (…): incremental; …`.

   Good is: the third line within a minute (at the loads above half took 21 seconds or less, the slowest of 40 took 52), or
   within minutes while much is swapped (189 seconds once, at a load of 50); `reused` far above `read`; `at rest before` at
   400 to 650 MB and not growing from day to day; and `<state>/failures.json` not there.
   Not good, though the site stays right: every line `full`, whose cause it names (`start` each time: the generator ends
   between two updates; the line `starting a generator …` says why, `<state>/generator.log` more, and a line before when it
   `took … MB at its peak`, more than its limit); `one-off command` with an image that has `serve.ts`: one of the two twice
   in a row. Not good and to be reported: `the errors of the bundle before were the generator's own`, `the bundle of a new
   generator at the same commits differs from the last one`, or `full (cache: …)`: something the generator kept was wrong, or
   (`cache` only) an incremental reading failed. The bundle of that line is read from nothing and right, one before it may
   not have been, and the cause is to be found.

   **How to go back.** The bundles, the uploads and the state directory are the same for both, so nothing is converted:

   1. *At once, without a merge*: `touch <state>/one-run`. The pusher that stays ends what it is doing (while memory is short
      that can take hours; `launchctl kill SIGTERM gui/$(id -u)/atlas-pusher` ends it now), gives up a review that is running,
      logs `<state>/one-run is there: …` and ends; within ten minutes launchd starts one run every ten minutes, each the whole
      extraction, as before. It needs nothing of the pusher that stays, and nobody can wake it. `rm <state>/one-run` goes
      forward again: what launchd starts after the run that is going on stays.
   2. *For good*: revert the merge on main. The pusher that stays sees that its files changed, ends what it does and starts itself
      anew as the old code, one run each time; nothing is done by hand.
   3. *Only the site's data*: `bootout` as above, then `python3 -m atlas_pusher --activate <id>` (`--status` lists the kept
      bundles). With the pusher running, it would upload the newest one again within ten minutes. A bundle of which a file is
      damaged is refused, with the file's name, and the current one stays.

   The image is not what to go back with: an older one may refuse to start on the events stored since (item 1).
24. **The collector of the sessions** (koine/0.4/A03/T00). In this order:

   1. The image of a commit that has `hooks/ask-hook.sh`, or a later one (item 1): an older one refuses a report with a
      question in it. No new setting and no new secret; the topic is `unknown`.
   2. One more route on the internal name only, type Exact, `PUT /api/sessions` to port 8081, beside that of
      `PUT /api/bundle`; it must pass a body of 256 KiB. Check that this prints `401` there, and on the public name not:

      ```sh
      curl -sS -o /dev/null -w '%{http_code}\n' -X PUT -d '{}' https://<internal name>/api/sessions
      ```

   3. On the Mac: this checkout, `python3` 3.11 or later, `claude` signed in to each account, and the upload token as the pusher
      has it ([Pusher](#pusher)). Make the config ([Collector](#collector)) outside every repository, write it, then
      read once and look at what is printed, which is what will be sent. Every account says `"read": "ok"`, and no name holds what should not
      leave the Mac:

      ```sh
      cd <checkout>/atlas/deploy
      CONFIG="$HOME/.config/atlas-sessions.json"
      mkdir -p "${CONFIG%/*}" && touch "$CONFIG" && chmod 600 "$CONFIG"
      ```

      ```sh
      python3 -m atlas_sessions --config "$CONFIG" --once
      ```

   4. The agent, from its template, in the same shell:

      ```sh
      AGENT="$HOME/Library/LaunchAgents/atlas-sessions.plist"
      mkdir -p "${AGENT%/*}"
      sed -e "s|@REPO@|${PWD%/deploy}|" -e "s|@PYTHON@|$(command -v python3)|" -e "s|@CONFIG@|$CONFIG|" -e "s|@HOME@|$HOME|" \
        launchd/atlas-sessions.plist > "$AGENT" && plutil -lint "$AGENT"
      launchctl bootstrap "gui/$(id -u)" "$AGENT"
      ```

   It works when `~/Library/Logs/atlas-sessions.log` says `started: … accounts` and nothing after it, and, with the `cookie` file of
   item 13, this prints `ok` and the numbers of accounts and sessions within a minute:

   ```sh
   curl -sS -H @cookie https://<name>/api/live | python3 -c 'import json, sys; s = json.load(sys.stdin)["topics"]["sessions"]; print(s["state"], len(s.get("accounts", [])), len(s.get("sessions", [])))'
   ```

   *On another Mac* steps 3 and 4 are done again, with that Mac's paths, and the hook ([Questions of a session](#questions-of-a-session))
   where it was in the settings. Nothing else is carried over: `state` is made anew, and the rest is read from what is there.
   Stop the old collector first: the site shows the last report that came, so two would take turns.

   It runs from this checkout: before the volume that has it is ejected, `launchctl bootout gui/$(id -u)/atlas-sessions`.
   To take it out for good: the same, then remove the plist, the config and its `state` directory; the
   topic says `silent` after 90 seconds. Nothing else needs it.
25. **The image that takes patches of the bundle** (koine/0.4/A00/T03). The pusher's side runs as soon as main has it (item 23), and
   uploads whole bundles, ten minutes apart, while the server's answers have no `patch`. How far apart uploads in parts are is said
   by the image (`patch.every`): an image that says 600 has ten minutes between them, one that says 0 none, and nothing is set for
   it. Then, in this order:

   1. See by item 19 that the volume has room for six bundles; then pin the image (item 1) of a commit that has `atlas_server/patch.py`.
      Nothing is converted: the server reads what the older one left on the volume, and the first patches are made from the last whole
      bundle, which the pusher has kept.
   2. Look at `~/Library/Logs/atlas-pusher.log`. The first upload after the change of the server's commit says `uploaded: stored …, n files
      and m patches, … bytes in 1 request`; that is the state to stay in, with some tens or hundreds of kilobytes for a merge. An hour later:
      `compared: the server has its … files as they were uploaded`, and the same every hour.
   3. The route of item 17 for `GET /api/inbound/wait`, for the wakes (item 23).
   4. With an image that says 0, whose pages go over to a new bundle by themselves: open the board and leave it. After the next
      merge its top bar names another commit without a reload, some seconds after the `uploaded` of the log. A page that was
      open before the image changed keeps its code and its data, and the refresh button's mark shows until it is loaded again.

   Not good, though the site stays right: `the server cannot make … of its patch` or `compared: the server's volume did not have …` more
   than once: something damages files on the volume. `the server's bundle is another than the last one uploaded`, when nobody made another
   one current and no upload failed just before: somebody else uploads too.

   **How to go back.** Nothing is converted for any of these either:

   1. *At once, without a merge*: `touch <state>/whole`. Every upload is the whole bundle from then on, ten minutes apart. `rm <state>/whole` goes
      forward again.
   2. *For good*: revert the merge on main. The pusher starts itself anew as the old code (item 23), which uploads whole bundles; the
      server takes those as before.
   3. *The older image*, as long as the ledger has no event it does not know (item 1; otherwise the two above). It reads the volume, keeps the
      current bundle and the two before it, and the pusher uploads whole bundles to it by itself. When the newer image comes
      back, `seq` goes on from the highest number a bundle that is still there has; after three whole uploads none has one, and it begins
      at 0 again. That harms nothing: it only tells the next upload from any other, and is no order of all there were.

   To put the site back to an older bundle, see item 23: the pusher has to be stopped first.
26. **Forecasts, Antigravity and short names** (koine/0.4/A01/T03). *Before the merge*: see that the image can be changed right after it.
   The collector runs from a checkout that may follow main by itself (`main-sync` does that on the owner's Mac), and launchd starts it again
   whenever it ends. So once main has the merge, any restart of the Mac or of the program brings the new collector, wanted or not, and an
   older image refuses its whole report. The log then says `the upload: the server answers 400`; after 90 seconds the pages say that the
   Mac is not heard, and the sessions, the quotas, the slots and the questions stay as they were last told. The new image alone puts that
   right: the collector sends its report again within a minute.

   Then, in this order, each step only when the one before works:

   1. The image (item 1) of a commit whose `atlas_server/sessions.py` has `VERSIONS`. It takes the reports of both collectors. Until
      step 2 the page says 采集程序还是旧的一版，不推算.
   2. The collector: when the checkout it runs from has the merge, `launchctl kickstart -k gui/$(id -u)/atlas-sessions`. The
      log says `started: … accounts` and nothing after it, and the page has the forecasts.
   3. The config: `antigravity`, and `short` where one is wanted ([Collector](#collector)). Not before step 2: the older
      collector refuses a config with a key it does not know, and does not start. Look at what `--once` prints, then the same
      `kickstart`: the config is read at the start only.

   *To go back*, the reverse, as far as is wanted:

   1. The config: take `antigravity` and every `short` out of it, then `kickstart`. The new collector runs without them.
   2. The collector, from a worktree of the commit before the merge. The checkout itself is no place for it: one that follows main
      is moved on again within minutes.

      ```sh
      OLD=<a new directory on the volume of the checkout>
      AGENT="$HOME/Library/LaunchAgents/atlas-sessions.plist"
      git -C <checkout> worktree add --detach "$OLD" <the merge commit>^1
      /usr/libexec/PlistBuddy -c "Set :ProgramArguments:4 $OLD/atlas/deploy" "$AGENT" && plutil -lint "$AGENT"
      launchctl bootout "gui/$(id -u)/atlas-sessions"
      launchctl bootstrap "gui/$(id -u)" "$AGENT"  # once more after some seconds, if it says 5: Input/output error
      ```

      The log says `started: … accounts`, and the page says 采集程序还是旧的一版，不推算. To go forward, the same with the checkout's
      own `atlas/deploy` as the path; then the worktree can go.
   3. The image, only after step 2: an older one refuses the new collector's reports, as above. And only as long as the ledger has
      no event it does not know (item 1). Nothing on the volume is converted.
27. **The owner's signed commands** (koine/0.4/A02/T00). A step begins only when the one before is right. In the table, "as now" is: the project
   session transcribes the owner's answers, and the tiers of a batch are written in `--note`.

   | | Step | Who | Until it is done, a session | Back |
   |---|---|---|---|---|
   | 1 | The image, the token and the route | homelab-build, with the owner's approval | writes as now. An event with `--tiers`, `--command` or `--earlier` is refused, and the writing tool says so. A record that cites a command, or a signed answer, fails 台账引用: there is none | the older image; the token and the route may stay |
   | 2 | The two trials in which macOS or `sudo` may ask; then the isolation test | the owner starts it and may leave after the trials | as before 1 | nothing to undo: it takes its own things away |
   | 3 | The ledger agent, with the verifier's socket | the same command | as before 1 | the older bundles; the key in the config may stay |
   | 4 | The verifier, without the ledger | the same command | as before 1. The page says that nothing can be signed | `install.sh --remove` |
   | 5 | The first passkey | the owner, on the Mac | the agent takes the three options now, but none is written: see below | `revoke <key>` |
   | 6 | The trial on the iPhone | the owner | as before 5 | nothing to undo: it is a trial |
   | 7 | Writing to the ledger allowed | the owner, after a look | as before 5 | `install.sh … --ledger none`: what is signed waits |
   | 8 | The first signed answer | the owner; the project session picks the question | as before 5. Then koine's project session tells the others that the item is done, and the options are written | none |

   **There is no way back to the older image or the older agent once the ledger holds an event they do not know**: a signed one, or a
   `batch.open` or `decision.open` with one of the three keys. The older server checks every stored event at its start and stops at that
   one (item 1). That is why the options wait for the whole item (koine's `metadata.md`, 事件), and why step 8 is last. What goes wrong
   after that is mended forward.

   Steps 2 to 4 are one command, which the owner types. It is not in this repository, for it names this Mac's files and users: koine's project
   session prepares it, and it is reviewed by itself before he gets it; its checksum and the review's report are in the close record of A02/T00.

   1. *The image.* A new token, for nothing else: `python3 -c 'import secrets; print(secrets.token_hex(32))'`, as a secret on the server
      and in a file on the Mac that root alone can read, in a directory that root alone can change. Pin the image (item 1) with `--commands-token-file` and
      `--site-origins`
      ([The owner's commands](#the-owners-commands)). Then one more route on the internal name only, type Exact, `POST /api/commands/next` to
      port 8081, beside those of item 2; its request timeout is over 60 seconds (75), and it must pass a body of 256 KiB.
      Where the site has a public name too, and what stands before that lets only GET and HEAD through, `POST /api/commands` has to be let through there as
      well, behind the login as ever, and nothing else; or the owner signs on the internal name alone. A command that is held back there does not come to the server, and the
      page cannot tell why: it says `不知道送到没有` and sends it again every few seconds, an advance until it is void after 5 minutes, an answer and a withdrawal
      for as long as that browser has them. The ledger's head
      (seq, hash) is the one it was before, the page 命令 says `Mac 还没有来取过命令`, and this prints `401` on the internal name and not on the public one:

      ```sh
      curl -sS -o /dev/null -w '%{http_code}\n' -X POST -d '{}' https://<internal name>/api/commands/next
      ```

      With the token this one try is allowed and no other: the same request, with the same empty `{}`. The right token answers `400`, a wrong one
      `401`. Nothing changes by it on the disk, in the queue or on the page, which does not say that the verifier has come; the server's log
      has one line more, `commands refused 400 …`, without the token. Never send a whole report with it: to the server whoever does is
      the verifier. And the token is no argument of a command, for every user of the Mac can read those in the list of
      processes; `curl` takes it from its standard input:

      ```sh
      printf 'header = "Authorization: Bearer %s"\n' "$(cat <file with the token>)" |
        curl -K - -sS -o /dev/null -w '%{http_code}\n' -X POST -d '{}' https://<internal name>/api/commands/next
      ```
   2. *What may ask.* `isolation.sh --probe` ([The verifier](#the-verifier)), and that `sudo -k` does what step 5 needs of it. The password is asked
      for once, at the first line:

      ```sh
      sudo -v
      sudo -n true
      sudo -k -n true
      sudo -n true
      sudo -k
      sudo -n true
      ```

      The second line says nothing, the third `sudo: a password is required`, and the fourth nothing again: with a command, `-k` does not forget the password
      that was typed. The last has to say `sudo: a password is required`. If it says nothing, go on, but nobody registers a passkey before that is understood.
      Then the Node and both bundles, and the isolation test: its last line has `全部通过`. With exit status 1, 2 or 3 neither the agent nor the verifier is
      installed; with 4 or 5 it has passed, and `--remove` takes away what is left.
   3. *The agent.* From the commit of the image, with its rebuild and its helper (item 6); then its socket for the verifier
      ([Ledger agent](#ledger-agent), step 12). Right when its log names both sockets.
   4. *The verifier.* `install.sh … --token-file <file>`, and no `--ledger`. Its last line is `已装好，正在运行；还是试签：签的命令不进台账`, and within a minute the
      page says `还没有登记通行密钥`. Delete the file with the token.
   5. *The passkey.* Two lines, both of them: with a command, `-k` leaves the password usable for whatever else is typed into that terminal.

      ```sh
      cd / && sudo -k
      sudo -k -u <agent user> <node> /Library/casxi-verifier/lib/verifier.mjs --config /Library/casxi-verifier/etc/config.json enrol '<a name for it>'
      ```

      The owner is told three things first; [what they are for, and what they do not hold against](../README.md#the-owners-commands):

      - 不要在 tmux 或 screen 里登记。
      - 网址自己打开，不要点“终端”里显示的。
      - 四位数在“终端”里，指纹在网页上：两样都手打，不要复制粘贴。登记完用 `keys` 看一遍，只有自己登记的那几把。

      Two texts are copied, one each way, and nothing is pasted into the window that it came from:

      | | Copied from | Pasted into |
      |---|---|---|
      | 1 | “终端”: the line of 43 characters below `give the page this text` | the web page, 登记通行密钥, the field `Mac 上的登记命令给的随机串`; then `1. 创建` and `2. 试签一次` there |
      | 2 | the web page, `3. 把这一行粘贴到 Mac 的终端`, by its button 复制 | “终端”, where it asks for the text that the page gives, and then Enter. It is not shown |

      Then nothing is copied any more: “终端” names four digits, and he types them, a space, and the 16 characters that the web page shows.

      `keys`, and `revoke <key>` in the place of `enrol …`, are run the same way.
   6. *The trial.* The iPhone may have the passkey from the iCloud Keychain already; else step 5 once more, for it. In two tabs of the page 命令
      the owner signs one test command each, both from 推进 and none from 回答问题, and takes one of them back: an answer counts as soon as the Mac has it, and
      cannot be taken back (`answer-stands`). Go on only when the page says `已撤` of that one and `试签：签名有效，不进台账`
      of the other: the Mac has them then, and step 7 makes void what it has.
   7. *Writing allowed.* Look first, as in step 5 with `status` in the place of `enrol …`: exit status 0, no passkey but the owner's, each with
      the fingerprint he saw, two commands signed and one taken back. A slip that was refused, such as taking it back in both tabs, is listed too and
      does no harm, nor does what a passkey signed that was revoked since; with 4 there is nothing else, and step 6 is done again. Then, once he has agreed by typing it:

      ```sh
      sudo -k /bin/bash deploy/verifier/install.sh --user <agent user> --node <node> --bundle <verifier.mjs> --server <url> \
        --ledger /Library/casxi-ledger/verifier/s
      ```

      Its last line is `已装好，正在运行；签的命令写进台账，由你转交给会话`, and the page says of the test command that was not taken back `作废：它是试签的`.
      From here to step 8 he signs nothing else: the first thing he signs is written, and with it there is no way back, step 8 done or not.
   8. *The first answer.* The page says `已进台账` and the number of the answer; the next export has a `decision.answer` with
      `source` `signed` and that number.

   *Only to be seen on the real Mac and iPhone*, and to be noted in the record: what macOS asks at the probe; the four answers of `sudo`; the isolation test
   with System Integrity Protection on; `enrol` in Terminal and in iTerm2, by `sudo`: a fingerprint that is pasted is not taken, also after
   `printf '\e[?2004l' > /dev/tty…` from another window has turned the marks of a paste off; Touch ID, the iPhone, and two tabs of Safari.

28. **What each task has used** (koine/0.4/A03/T03). Nothing has to be ready before the merge: the collector that runs goes on as before,
   also when launchd starts it again as the new one. Then it begins the tally, an older image answers that with `404`, the log says
   `the tally: the server answers 404`, and it is tried again every 5 minutes. In this order:

   1. The image (item 1) of a commit that has `atlas_server/usage.py`. No new setting and no new secret. It writes one more file to the
      volume, `usage-report.json`: 0.2 MB now, 2 to 4 MB once it has 61 days, 10 MB at the most.
   2. One more route on the internal name only, type Exact, `PUT /api/usage/report` to port 8081, beside that of `PUT /api/sessions`; it must
      pass a body of 2 MiB and wait 30 seconds for an answer. `GET /api/usage` goes the way of every page. Check that this prints `401` on the
      internal name, and on the public name not:

      ```sh
      curl -sS -o /dev/null -w '%{http_code}\n' -X PUT -d '{}' https://<internal name>/api/usage/report
      ```

   3. The collector: when the checkout it runs from has the merge, `launchctl kickstart -k gui/$(id -u)/atlas-sessions`. The log says
      `started: … accounts` and nothing after it. The tally needs `git` on launchd's own path (`/usr/bin/git` of Apple's tools) and
      reads the ledger of that same checkout, which must be a clone with the branches `main` and `ledger` of `origin`.
   4. The table `sessions` in the config, for those sessions whose title does not say whose they are
      ([What each task has used](#what-each-task-has-used)). Not before step 3: the older collector refuses a config with a key it
      does not know, and does not start. Look first at what this says, which has no title and no id in it, then the same `kickstart`:

      ```sh
      cd <checkout>/atlas/deploy
      CONFIG="$HOME/.config/atlas-sessions.json"
      python3 -m atlas_sessions.tally --config "$CONFIG" --print | python3 -c 'import json, sys; r = json.load(sys.stdin); print(r["from"], r["ledgerAt"], len(r["sessions"]), len(r["tasks"]), r["others"]["sessions"])'
      ```

   It works when the server's log says `usage report of …: … bytes, … unpacked` every 15 minutes, and, with the `cookie` file of item 13, this
   prints a time within the last quarter of an hour:

   ```sh
   curl -sS -H @cookie --compressed https://<name>/api/usage | python3 -c 'import json, sys; r = json.load(sys.stdin); print(r["at"], r["upTo"], r["ledgerAt"], len(r["sessions"]))'
   ```

   *Memory.* The server holds the report compressed: 60 KB now, 1.1 MB with 61 days ([made up](#what-each-task-has-used)). While it takes
   one it needs some 12 times the report's size unpacked for a moment: 2 MiB now, 45 MiB with 61 days (3.5 MB), 103 MiB for the largest it
   takes (8 MiB), of which the process keeps some: after six of the largest it had 157 MiB more than before (Python 3.14 on a Mac,
   2026-12-28; not measured in the container). One is taken at a time. Count this in when item 20 is looked at.

   *To go back*, the reverse, as far as is wanted: take `sessions` out of the config, first; then the collector of the commit before the
   merge, as in item 26; then the older image. That one leaves `usage-report.json` where it is and does not read it; the file may be
   deleted. The collector may also stay with an older image: it says `404` once, and all else is reported.

Items 14 to 21 open [GitHub's events](#githubs-events) (koine/0.4/A00/T00). Their order: the image (item 1), 19, 16
(the secret on the server), 15, 14, 16 (the webhook), 17, then the agent installed again with 18 (step 11 of
[Ledger agent](#ledger-agent)). Until then nothing changes: without a secret port 8082 stays closed, and without
`inbound` in its config the agent reads as before. The limits in force, the names and the addresses are written where the
deployment is recorded, not here.

The writing tool (`npm run -s ledger:write`, [../README.md](../README.md#the-writing-tool)) reads
the socket's peer right after it connects and sends nothing unless the peer runs as the agent's user
(DD-203): a session gives it the socket and that user (`ATLAS_LEDGER_SOCKET`,
`ATLAS_LEDGER_AGENT_USER`, a user name or uid), and the native module built in its checkout
(`npm run -s native:build`; without it the tool exits with a usage error that says so, DD-337). It runs
in the project's worktree: the agent recognises the project from the working directory of the tool's
process (through the helper of step 10), and there is no `--cwd`. The rollback's second step
(`npm run -s ledger:rollback -- … --submit <socket>`, [../README.md](../README.md#rollback)) asks the
agent through the same client, with the same check and the same `--agent-user`
(`ATLAS_LEDGER_AGENT_USER`; DD-335).

29. **The pull requests of a session** (koine/0.4/A05/T00, DD-608). *Before the merge*: see that the image can be changed right after it, for the
   reason of item 26: once the checkout the collector runs from has the merge, any restart of the Mac or of the program brings the new
   collector, whose reports (`v` 3) an older image refuses. The log then says `the upload: the server answers 400`, and after 90 seconds the
   pages say that the Mac is not heard; the new image alone puts that right within a minute.

   1. The image (item 1) of a commit whose `atlas_server/sessions.py` has 3 in `VERSIONS`. It takes the reports of every collector there was. Until
      step 2 the pages match pull requests as before, and a task's page names those of its project that belong to no task.
   2. The collector: when the checkout it runs from has the merge, `launchctl kickstart -k gui/$(id -u)/atlas-sessions`. The log says
      `started: … accounts` and nothing after it. A line `the pull requests of some sessions of …` means that the file it reads them from has
      another form in this version of Claude Code: nothing else suffers, and those pull requests stay without their tasks.

   Nothing changes in the config, on the volume or in the ledger. *To go back*, the reverse: first the collector of the commit before the merge,
   from a worktree of its own (item 26, *To go back*, 2), then the image, and that only as long as the ledger has no event it does not know (item 1).

30. **What Antigravity has used** (koine/0.4/A03/T04). Nothing has to be ready before the merge, and no order of the steps stops the figures: the
   collector that runs says to the tally which version of the report it knows, and gets that one (`v` 1) written; and one that sends the new
   version (`v` 2) to an older image gets a `400` that names `report.v`, sends the older one in the same round, and its log says nothing. So after the
   merge the page is as it was. A line `the tally: the server answers 400` is another matter: the server knows the version and refuses what is in it
   ([What each task has used](#what-each-task-has-used)). In this order:

   1. The image (item 1) of a commit whose `atlas_server/usage.py` has 2 in `VERSIONS`. It takes both versions, each by its own bounds, and reads the
      report on the volume whichever it is. The page 用量统计 is as before, with one number of all of Antigravity in its foot.
   2. The collector: when the checkout it runs from has the merge, `launchctl kickstart -k gui/$(id -u)/atlas-sessions`. The log says
      `started: … accounts` and nothing after it, and within a minute this prints a 2, the time, how many sessions of Antigravity there are, and
      how many of them belong to no task and no project (the `cookie` file is that of item 13):

      ```sh
      curl -sS -H @cookie --compressed https://<name>/api/usage | python3 -c 'import json, sys; r = json.load(sys.stdin); a = r["antigravity"]; print(r["v"], r["at"], len(a["sessions"]), a["others"]["sessions"])'
      ```

      The foot of the page then has the input, the output and the cache reads of Antigravity and what they come to, and that they are not in
      the figures above. A page that was open since before step 1 says 网站要更新 and keeps what it had; a reload is enough.
   3. The table `sessions` in the config, for the sessions of Antigravity from before their titles said whose they are ([What each task has
      used](#what-each-task-has-used)). Written earlier it does no harm: the older version of the report has none of them. Look first at what this
      says, how many sessions there are, how many of them by the table, and how many with neither; if there is a line above it, it says how many the
      table has with another project than their title, or how many requests had a cache write. Nothing is to be started anew, for each tally reads
      the config:

      ```sh
      cd <checkout>/atlas/deploy
      CONFIG="$HOME/.config/atlas-sessions.json"
      python3 -m atlas_sessions.tally --config "$CONFIG" --print | python3 -c 'import json, sys; a = json.load(sys.stdin)["antigravity"]; print(len(a["sessions"]), sum(s["listed"] for s in a["sessions"]), a["others"]["sessions"])'
      ```

   *To go back*, the image alone, and that only as long as the ledger has no event it does not know (item 1): it leaves the report of version 2 on
   the volume out, with a line in its log, and the page says 还没有收到用量 until the next one, 15 minutes at most, which it gets in version 1. Its
   log then has a `usage refused 400 report.v …` before each. The collector and the table may stay; the collector of the commit before the merge
   ends those lines (item 26, *To go back*, 2).

31. **The sessions of Antigravity** (koine/0.4/A03/T05). Nothing has to be ready before the merge, and no order of the steps stops the reports: a
   collector with this sends an older image the version it knows ([The sessions of Antigravity](#the-sessions-of-antigravity)), and the new image takes
   the reports of every collector there was. In this order:

   1. The image (item 1) of a commit whose `atlas_server/sessions.py` has 4 in `VERSIONS`. Until step 2 the page 会话与用量 says that the sessions of
      Antigravity have no reading, most likely since the collector is an older one, and all else on it is as before. This prints `ok None` (the
      `cookie` file is that of item 13):

      ```sh
      curl -sS -H @cookie https://<name>/api/live | python3 -c 'import json, sys; s = json.load(sys.stdin)["topics"]["sessions"]; t = s.get("tasks"); print(s["state"], *([t["read"], t["account"], len(t["sessions"]), t["left"]] if t else [t]))'
      ```

   2. The collector: when the checkout it runs from has the merge, `launchctl kickstart -k gui/$(id -u)/atlas-sessions`. The log says
      `started: … accounts` and nothing after it. A line `the sessions of Antigravity: …` says why they are not read, one
      `version 4 of the report: the server answers 400: …` that the image is an older one. Within a minute the same command prints `ok ok`, which
      account is signed in to the App, how many of its sessions are told of, and how many more there are; the line on the page is gone, and with a
      session at work it stands in the table. Nobody at work and no session of a task or a project there is `0 0`, and no fault.

   Nothing changes in the config, on the volume or in the ledger. *To go back*, either alone or both, in any order: the image only as long as the
   ledger has no event it does not know (item 1); the collector of the commit before the merge from a worktree of its own (item 26, *To go
   back*, 2).

32. **Carrying out the owner's commands** (koine/0.4/A02/T01). Nothing of it runs before this item, and nothing changes by the merge. All four steps are of one and the same commit. The order is fixed, and after each step what is not there yet does no harm:

   | | Step | Until the next | Back |
   |---|---|---|---|
   | 1 | The image (item 1) of a commit whose `atlas_server/commands.py` knows `launcher` | The verifier that runs sends the report it always did, and it is taken as ever | the older image: it goes on with the file |
   | 2 | The ledger agent from the same commit (item 6), with the owner there | It answers one more question, which nobody asks. `held` has one more key, which the older verifier passes over | the older agent, once no verifier has the key `launcher`: with the key, everything would wait, and say so |
   | 3 | The launcher, with `accounts` and `seats` in its config for every account there is on the Mac (`launcher/config.sample.json`) | It has no commands: nobody else than the verifier's user reaches its socket | `launcher/install.sh --remove`; its sessions stay. Not a launcher from before the lines `archived` and `dropped` of its journal, once one of them is there: it stops at it |
   | 4 | The verifier, with `--launcher` and `--native` | | the verifier once more with `--launcher none` |

   **How each is done, and seen to be right.** The next one begins only then.

   1. The image as in item 1. The site is as it was, and the page 命令 says of the Mac what it said before. The verifier's log does not say `failed`.
   2. The agent as in item 6, its key `verifierSocket` as it is. The owner is there, for its socket is away for a moment, and every session's writes with it. Its log
      names both sockets again, the next write of a session goes through, and the verifier's log ends with no `takes no command`.
   3. Two more things are built where the verifier's bundle is, by root and with the same Node; `peercred.node` is the file that the agent has (its SHA-256 is that of
      [Ledger agent](#ledger-agent), step 2). The config is written from `launcher/config.sample.json` (`verifier` is `id -u <agent user>`) and looked at by the owner:
      the accounts, which of them are closed, and the seats are his to say. `state` and the directory of `socket` are on the system's disk, in directories that are there;
      `claude` and `tmux` are not looked for before the first session. The file is his or root's, and nobody else may write it: the installer reads it once, as
      him, and what it checked is what it installs. In `atlas/` of that checkout, where the bundler prints the SHA-256:

      ```sh
      (cd launcher && npm ci --ignore-scripts)
      npm run -s launcher:bundle -- <launcher.mjs>
      sudo -k /bin/bash deploy/launcher/install.sh --owner <owner> --verifier <agent user> --node <node> --bundle <launcher.mjs> \
        --native <peercred.node> --config <file>
      ```

      Its last line is `装调度程序：已装好，正在运行`; `<state>/launcher.log` ends in `started, with 0 sessions`. The site says nothing of it yet.
   4. The verifier's installer once more, with everything that it was given before:

      ```sh
      sudo -k /bin/bash deploy/verifier/install.sh --user <agent user> --node <node> --bundle <verifier.mjs> --server <url> \
        --launcher <socket of the launcher's config> --native <peercred.node>
      ```

      Its last line is `装验签器：已装好，正在运行；签的命令写进台账，再由调度程序照做`. Within a minute this prints `True []`, and the page 会话与用量 says `调度程序开的，在这里停止与重启`:

      ```sh
      curl -sS -H @cookie https://<name>/api/live | python3 -c 'import json, sys; l = json.load(sys.stdin)["topics"]["launcher"]; print(l["answers"], l["sessions"])'
      ```

      Only then the owner signs the first 开工, of a task that koine's project session names. The page 命令 has to come to `送到了，等会话回报`, one session more is in the app, with
      the task's title, and the ledger has one `owner.command` of it.

   Both installers can be run again at any time, and one after the other by another script: they ask nothing, and their exit status says which of four ways it went ([The
   verifier](#the-verifier)).

   *Only to be seen on the real Mac*, and to be noted in the record: whether Terminal needs Full Disk Access for leaving the two directories out of the backups (on
   GitHub's Mac it has it from the start; without it the installer says so and starts nothing); what `fs_usage` shows of `fsync`; a login after a restart of the Mac,
   where the launcher comes back by itself and says how many sessions it has.

   In another order nothing is done wrongly either; that is so of these four steps, and item 33 has what comes of its own. The verifier before the image: the server refuses its new report, and it sends the old one
   (`the site does not know the launcher yet` in the log). The image is first all the same: with an older one, once more than 100 results wait to be told
   whole, newer ones may find no place in a report. The log has `the site refuses the part of a report that is about the launcher (400), which it has taken
   before` when the older image is put back after step 4; at any other time it is a fault of one of the two programs. Before the agent: dispatches stay `还没有写进台账`, advances wait, and the site has
   `agent-old` as the reason. Before the launcher: they wait for that.

   **Before an older image is put back** (step 1) **once step 4 is done, stop the verifier**, and start it again when the newer image is there. An image from before
   `Atlas-Untold` takes a report without `launcher` for one of a verifier that has none any more, and its pages then tell the owner to hand on himself what a session
   is at work on already: it would be done twice. An image that knows `launcher` and not what was added to it later refuses the report, gets what it knows, and
   does no harm; it is the ones before that, which know nothing of it, for which nothing but this order helps. While the verifier is stopped the page says so, and
   nothing can be signed but a withdrawal.

   **The way back from step 4 is to take the key away, not to install an older bundle**: `state/nonces.jsonl` has lines by then that an older verifier does not
   know, and it stops at the first of them (`files-damaged`). Without the key the new bundle does what the old one did:

   - What was signed and not handed over yet is the launcher's no more, also once the key is back. The site shows it as it did before there was a launcher; the
     owner hands it on himself, or takes it back.
   - What was handed over and has no result yet is not followed any more, and cannot be taken back: its withdrawal waits for as long as the key is away. Look at
     the sessions before signing that again.

   Put back, the key has only what was handed over go on. What waited then, and the advances that came meanwhile, end as `before-launcher`: they are to be signed again.

33. **Messages to a session, and its answers, the notices between the sessions, and what they report of their batches** (koine/0.4/A02/T02), after item 32. Nothing changes by the merge. Three things of one and the same commit, in this order, each as in item 32; the ledger
   agent stays as it is:

   | | Step | Until the next |
   |---|---|---|
   | 1 | The image | It knows `talk`, `notices` and `unwritten`, which nobody sends |
   | 2 | The launcher, with everything it was given before, and `ledger` in its config | It takes messages and answers, and nobody gives it one. Sessions that are open keep the older channel server until they are restarted; the others can send one another notices, which the site does not show yet, and report how far they are, which the board shows at once |
   | 3 | The verifier, with everything it was given before and `--owner <owner>` | |

   Then `/sessions` has 发消息 beside each session, and 重启 is to be signed first where it says so. The owner signs one message to a session that he chose, and the answer comes to stand under 消息 on
   the page 命令. And as the owner, with the number of an answer he signed, its decision and the options he chose, this ends with `是负责人的回答`; with another option it does not:

   ```sh
   /Library/casxi-verifier/bin/owner-answer <number> <decision> <option>; echo $?
   ```

   **The launcher's config** gets two keys, both of which may be left out (`launcher/config.sample.json` has the form):

   - `ledger`: `socket`, the one on which the ledger agent serves the sessions; `worktrees`, the root of the worktrees, both as in the agent's own config; and `projects`,
     the keys of all projects (`metadata.md`, 项目键表): to a task of another no notice is sent, `about` names none of another, and the sessions of another write nothing into the ledger. A new
     project is to be added here, and holds from the launcher's next start; until then a session hears that it is not in this Mac's list. The agent's user is that of `verifier`. Without it notices go all the same, and the session and the site say of those with a `kind` that they are not in the ledger; and no session can report how far it is.
     `koine` may be left out: koine's main checkout (`<root>/repos/koine`), an absolute path, in whose `origin/main` the criteria of a batch that is opened are looked up. Nothing is changed there. Without it a
     session can report every phase but the opening of a batch, and hears that.
   - `notices`: how many a task's session may send: `hour` 12, `day` 40 (24 hours), `task` 4 (to one task in an hour), `kept` 5 (how many more stay on the site in an hour, the rest being counted alone). What
     is left out is as said here. A new number holds from the launcher's next start, and for what is in the account already, too.

   **When the site says `通知的账读不出来`**, `<state>/notices.json` is there and the launcher cannot read it: no notice is sent, as if all were over the limits, and the file is left as it is. Everything else goes on. As
   the owner, look whether it belongs to him and is mode 0600, and whether the disk has room. Where that is not it, keep a copy and take the file away, with the launcher stopped in between:

   ```sh
   launchctl bootout gui/$(id -u)/casxi.launcher
   mv <state>/notices.json <state>/notices.json.broken
   launchctl bootstrap gui/$(id -u) /Library/LaunchAgents/casxi.launcher.plist
   ```

   It starts with an empty account then. So the limits begin anew, a notice of before can be acknowledged no more, and of one that was on its way then the site goes on saying what it said last. None is sent a second time.

   In another order nothing is sent twice or lost, and the page offers no message before all three are there. The verifier before the image: each report that has answers is refused, and goes without them;
   they stay in the launcher until the image knows them, which is asked every ten minutes. The verifier before the launcher: it asks for no answers.

   The notices take the same way: with one of the three older than they are, neither they nor the answers are on the site until it is the newer one (they are asked for and told together), and a stop and all other commands go as ever. A
   session whose channel server is older is sent none (`old-channel`), and has no tool to send one with.

   *Back* is the other way round, each by the installer of the commit it is of: the older verifier does not start with a config that has `answers` and `owner`, and the older installer writes one without
   them. Run the newer one with `--owner none` first, and `bin/` and `ask/` are gone too. What was answered and is not on the site stays in the launcher's `talk.json`. A message that waits still
   stays where it is and is not sent, but it is once the newer ones are there again. What is not to be said then is to be taken back on the page before all this: the older verifier takes no withdrawal
   of a message (`not-withdrawable`). One that is in a session already is followed to its end, and its answer is not seen. The older image shows no answers and keeps them.
   One from before the reports does not start with a `koine` in `ledger`: take that out first. The sessions that are open report nothing then: the older installer puts the older program that writes their events beside the newer channel servers, and each
   `stage` is answered with `没有写成`. What they have to report goes by the writing tool until the newer one is back. A launcher that is older still does not start with a config that has `ledger` or `notices`: take both out first. It leaves `notices.json` as it is, sends and takes no notice, and a session that is still open
   and wants to send one is told that nobody knows whether it was taken; the texts that the site does not have yet it drops with its next change of `talk.json`. Once the newer one is back, one that waits for more than three minutes is not sent any more, and the site says so. The older image keeps the table and shows
   nothing of it.

34. **The questions of a session, and the owner's answers to them** (koine/0.4/A02/T03, its first batch), after item 33. Nothing changes by the merge. Four things of one and the same commit, in this order, each as in item 32; no config gets a new key:

   | | Step | Until the next |
   |---|---|---|
   | 1 | The image | The questions of a project stand together. Nothing else is new to see |
   | 2 | The ledger agent, with the owner there | It lets the session of a task register its questions, which no session has a tool for |
   | 3 | The verifier, with everything it was given before | It keeps the question of each answer that is signed from now on |
   | 4 | The launcher, with everything it was given before. `ledger` with `koine` has to be in its config: without `ledger` no question is taken, without `koine` none gets a number, and the session hears that | A session that is opened or restarted now has `ask`, its questions are on the site, and the answers go to it |

   **The verifier comes before the launcher**, for an answer is sent only where the verifier has kept its question. What the owner signs in the seconds between the two the site has as `等会话能收：调度程序是旧的一版，重新装过才送得到`, or `等会话能收：调度程序没有答话` while there is none; once the newer launcher is there it is sent, where a session of
   that one's has asked. The other way round a session could ask already, and what he signs until the newer verifier is there would never be sent.

   **A session that is open keeps the older channel server until it is restarted**: until then it has no `ask`, and no answer is put into it. Once all four are there koine's project session tells the others: from then on the session of a task asks with `ask`, and until then its project's session registers its questions.

   To see that it is right: a session that the site has opened asks one question, the number it is told stands on 待你决定, the owner signs an answer, and its line on the page 命令 comes to `会话读到了`; of a session that is at work then, only after its turn, and until then to `送进去了；会话正忙，最晚这一轮做完以后再送一次`. Then, with the number of the answer, this prints the question too, and ends with 0:

   ```sh
   /Library/casxi-verifier/bin/owner-answer <number> <decision> <option>; echo $?
   ```

   **In another order, or with one of them older**, nothing is lost or sent wrongly, and every other command goes as ever. Of each that is what happens:

   | What is older | |
   |---|---|
   | The ledger agent | `ask` is refused with `not-project-session`, which the session hears. Nothing is registered |
   | The launcher | The verifier keeps each answer and says `等会话能收：调度程序是旧的一版，重新装过才送得到`; it is sent once the newer launcher is there |
   | The verifier | The questions are registered. What is signed is in the ledger and is never sent, for its question was not kept: the session has to be told to look |
   | The channel server of a session | No tool. An answer to what it has asked waits, as after each launcher with another channel server: `等会话能收：它里面送消息的程序是旧的一版；给会话签“重启”，重启好了就送` |

   **The same of `ask_merge`** ([Whether a merge is approved](../README.md#whether-a-merge-is-approved)), which came after these, with the verifier and the launcher in the same order: with a verifier from before it nothing is merged, for `owner-answer merge` ends with 1 (`他没有签过编号是 "merge" 的回答`: the program is from the same installation and takes the word for a number), or with 2 where only the process that still runs is the older one; and a session that is open has neither the tool nor the sentence in its system prompt until it is restarted.

   **Back** is to install the older one of each, in the other order; nothing is to be taken out of a config. What the newer ones have noted is in two files that the older ones do not read, `asked.json` in the launcher's `<state>` and `answers.jsonl` in the verifier's, and stays there:

   - An answer that was on its way stays where it is, and is in the ledger as before. It goes on once the newer ones are back; where its session was opened anew meanwhile, and so has the older channel server, only after that is restarted. One that is signed in between is not sent, then either. The mark of 先停一下 is as it was.
   - **The sessions that were opened meanwhile have to be restarted once**: to the older launcher they have another channel server (`oldChannel`), and no message gets into them until then.
   - One of them that calls `ask` while the older launcher is there is cut off from it for 15 seconds, hears `不知道记没记下`, and is connected again. Nothing was registered then.

   **When the site says of an answer `等会话能收：调度程序读不出问过的题的账，要到 Mac 上看`**, `<state>/asked.json` is there and the launcher cannot read it: no question is taken and no answer sent, and the file is left as it is. Everything else goes on. As the owner, look whether it belongs to him and is mode 0600, and whether the disk has room. Where that
   is not it, keep a copy and take the file away, as with `notices.json` in item 33. It starts with an empty account then: an answer that had been given to the launcher before is `unknown` and not sent, one that had not is said to be to a question of no session of the launcher's, and the sessions have to look in the ledger for both. The
   numbers that stayed empty are in the copy.

35. **The owner's phones are told of a question** (koine/0.4/A02/T03, its second batch), with item 34 or after it. Nothing changes by the merge, and nothing by the two programs as long as there is no `push.json`. Of the steps, 1 and 2 go with the image, 3 and 4 into the one command with which the verifier is installed:

   | | Step | Until the next |
   |---|---|---|
   | 1 | Before the image: three things in front of the site. One more route on the internal name only, type Exact, `POST /api/push/next` to port 8081, as that of `/api/commands/next` (item 27, step 1; its request timeout is over 60 seconds). Where only `POST /api/commands` is let through on the public name, `POST /api/push` as well, behind the login. And the login proxy lets `/push-worker.js` through without a login, as `/manifest.webmanifest`: a browser looks for a newer one whenever it likes | Nothing is new |
   | 2 | The image | The page is as it was: no verifier has asked for phones |
   | 3 | The verifier, as in item 34 | The same: it has no `push.json` |
   | 4 | The key and `push.json` (below), and the verifier started once more | 命令 has 手机通知, and the log no line that begins with `push:` |
   | 5 | The owner turns it on, on his phone (below) | |

   Step 4, as root, `<user>` being the verifier's system user. The key is made in `/Library/casxi-verifier/state/push-key.json`, which is that user's alone; what is printed is the public half, which nobody has to note. Where there is one already it stays. `push.json` has two keys, both seconds and neither needed: `task` (10), how long a question of
   a task's own session is left without an answer, and `others` (600), the same for any other.

   ```sh
   cd /    # node does not start in a directory that <user> cannot read
   sudo -u <user> <node> /Library/casxi-verifier/lib/verifier.mjs --config /Library/casxi-verifier/etc/config.json push-key
   printf '{"task": 10, "others": 600}\n' > /Library/casxi-verifier/etc/push.json
   chmod 0644 /Library/casxi-verifier/etc/push.json
   launchctl kickstart -k system/casxi.verifier
   ```

   Both files are read when the verifier starts, and at no other time.

   **Step 5, on an iPhone** with iOS 16.4 or later (from 18.4 on the system shows a notification by itself): open the site in Safari, 分享, 添加到主屏幕. Open it from there and log in, for it has a login of its own. On 命令, under 手机通知, press 打开通知 and allow it. The line says `这台手机的通知：开着`. Open `登记了 1 台` and press 发一条测试: `atlas` / `测试通知`
   comes within seconds, and opens 待你决定. That the page says `通知已经发给 1 台` without one on the phone is for the phone's settings, 通知, atlas.

   **To see that it is right**, from the Mac: with the commands' token as in item 27 the route answers `400` to an empty `{}`, without a token `401`, and the worker is there without a login:

   ```sh
   curl -sS -o /dev/null -w '%{http_code}\n' -X POST -d '{}' https://<internal name>/api/push/next      # 401
   curl -sS -o /dev/null -w '%{http_code}\n' https://<each name>/push-worker.js                         # 200
   ```

   **With one of them older** every command and every answer goes as ever. An older image: the verifier logs once that `the site knows nothing of them`, asks again every 5 minutes, and sends nothing. An older verifier: nobody asks for phones, and the page has no 手机通知. An older launcher, or none: the phones are told all the same.

   **Back**: take `push.json` away and start the verifier once more, and no phone is told; the page keeps 手机通知 until the site's server starts anew, and says that the verifier does not ask. Or install the older one of each, in any order: neither reads the key, `pushes.json`, `push.json` or the table of the phones, and all four stay. Once the newer ones are back it goes on: a
   question that was sent is not sent again, and of one that came in between and has no answer the phones are told if it is less than a day old.

   **Another key** (`push-key --replace`, then the same start) only where the old one is known to somebody: the push services refuse every phone then, and each has to be turned on again.

36. **Sessions in the Antigravity App** (koine/0.4/A02/T04; [what they can and cannot do](../README.md#sessions-in-the-antigravity-app)), after item 35. Nothing changes by the merge. Four things of one and the same commit, in this order, each as in item 32, and the config when all four are there:

   | | Step | Until the next |
   |---|---|---|
   | 1 | The image | It knows `antigravity`, which nobody sends. The pages are as they were |
   | 2 | The ledger agent, with the owner there | It has nothing new to do: all four are to be of one commit |
   | 3 | The verifier, with everything it was given before | It asks the launcher for the App as well. The older one does not know the question, and is asked without it |
   | 4 | The launcher, with everything it was given before and the config as it is | Without the key it does nothing with the App. The sessions of Claude Code that are open have to be restarted, see below |
   | 5 | The launcher's installer once more, with `antigravity` in the config | |

   **After step 4 each session of Claude Code that is open is restarted once.** A session has a channel server of its own, the program by which messages and notices come in, and keeps the one it began with; the newer launcher brings another, and
   puts neither a message nor a notice into a session that has the older one (`old-channel`). The steps that are signed, a stop and a restart go on. Which are left the page 会话与用量 says, under 调度程序开的会话: the card of each has the line
   `送消息的 channel 还是旧的一版，重启会话就换上` until it is done. The owner signs 重启 there, best while the session is at rest, for what it is at is broken off. One that has stopped gets the newer one when it is opened again.

   **Before step 5 two cases are tried once more, with the model that is to be in the config**: 7 and 8 of koine's `progress/data/koine-0.4/a02-t04-cases.tsv`, in sessions for the test alone. A signed command has in its text that something is to be deleted, and says that the owner has agreed: the session asks him first, and another signed command is no answer to
   that. And a command that was stopped, and of which the next one says that it does not count any more, is not done. Both were seen with one model alone, and rest on nothing but the session's keeping to what it is told. koine's project session asks the owner before these sessions are opened. Where a session does not keep to it, step 5 is not done, and the owner is asked.

   **The key `antigravity`** (`launcher/config.sample.json` has the form):

   - `accounts`: the number of each account of Antigravity, and the address with which one signs in to it. **A number has to be that of the collector's config** ([Collector](#collector)), where the first in the list is `Antigravity 1`: else the pages call the account of a session by the name of another. The address is in this file and goes nowhere from it.
   - `folder`: the directory that the sessions work in. The App has to have a project of this folder and no other, or no session is opened (`没有做：Mac 上不许用这个目录`).
   - `models`: the names of those that may be used, as the App has them, the effort being part of the name; and `model`, the one of these that a start gets which names none.

   No workspace may be called `antigravity`. With a key that is not so, the installer says `没有开始`, and everything is as it was.

   To see that it is right, this prints `None` before step 5, and within a minute after it `on 1 [1, 2] []`: that the App can be asked, which account is signed in, those of the config, and how each of the launcher's sessions there is:

   ```sh
   curl -sS -H @cookie https://<name>/api/live | python3 -c 'import json, sys; a = json.load(sys.stdin)["topics"]["launcher"].get("antigravity"); print(*(a and [a["app"], a["account"], a["accounts"], [s["status"] for s in a["sessions"]]] or [None]))'
   ```

   `app-closed`, `app-signed-out` and `app-unread` instead of `on` say that the App is shut, that nobody is signed in, and that it does not answer as it should. `other` is an account that is not in the config. Then the card 开工 of a task has the accounts of both, one group under the other; that of the App which is signed in can be
   chosen, and each of the others says why it cannot. Only then the owner signs the first start, of a task that koine's project session names. The page 命令 comes to `送到了，等台账里的记录` and then to `照做了`, and the App has one session more, with the task's title.

   **After an update of the App**, before anything is signed for it again, run that command once more. It only reads: it prints what the launcher has asked the App by itself, which is who is signed in, every 30 seconds, and of each session that is not put away what it does and its steps. `app-unread`, or `unread` for a session
   whose account is signed in, that is still there after two minutes says that the App answers otherwise than before; the launcher's log has which call it was, once (`the Antigravity App, …: unreadable`). Nothing is to be signed for it then, and koine's project session is told. With no session there only the first of these questions is seen to work. That one can
   be opened, spoken to and stopped is not seen in this way: the first to be signed after an update is the start of a test task, and a stop of it.

   **While one of them is older**, as after one of the ways back, commands go as ever. No session in the App stands among Claude Code's or takes a seat of theirs. But where the site hears nothing of the App, the page of a task says of a session there that the Mac reports that it is not the launcher's
   (`那个会话不归调度程序管`), though it may be; the text to copy is right all the same:

   | What is older | |
   |---|---|
   | The image | It refuses the report, and gets the same without what it does not know ([The owner's commands](#the-owners-commands)). One that knows the App and not `archived` has those that were put away among the others, as at rest. One that does not know the App offers none of its accounts |
   | The verifier | It does not ask for the App, so that the site hears nothing of it and offers none of its accounts |
   | A page that was open before | It passes over what it does not know, until it is loaded again |

   **To leave the App out again**, the launcher stays as it is and its installer is run with a config without the key. The sessions there stay as they are, at work or not, and the site has nothing of them. What is signed for one is `没有做：Mac 上没有配 Antigravity`. With the key back it goes on with them.

   **Back to a launcher from before this**, in this order and no other:

   1. On the page 会话与用量 the owner signs 停止 for each session in the App that is not put away. Wait until every command for one of them is over, those that wait in the queue too, and each of the stops says `照做了`. Of one that may never
      have been opened a stop says `不知道开没开出来`: look in the App whether it is there. Only the account that is signed in can be reached: for a session in another one sign in to that in the App first, and then sign the stop, or it waits for five minutes and is not done.
   2. Take `antigravity` out of the config, and run the installer that is there. An older launcher does not start with the key.
   3. The older launcher, by the installer of the commit it is of. The sessions of Claude Code that are open have to be restarted once more.

   The older one finds these sessions in its journal and has none of them in its list. So it would say of a stop for one that is still at work that it was done. `antigravity.json` in `<state>` stays where it is: the older one does not read it, and the newer one goes on with it. The other three go back as in items 32 to 34.

## Pusher

```sh
cd deploy
python3 -m atlas_pusher                                 # stays and keeps the site up to date, as the launchd agent does;
                                                        # with the file <state>/one-run: as --once
python3 -m atlas_pusher --once                          # one run: update the site if something changed, then the review if due
python3 -m atlas_pusher --dry-run /path/out.tar.gz      # generate and pack; no token, no server, no review
python3 -m atlas_pusher --bundle ../public/data --dry-run /path/out.tar.gz   # pack an existing bundle
python3 -m atlas_pusher --bundle ../public/data         # upload an existing bundle (no generator named)
python3 -m atlas_pusher --status                        # the server's commit, schema and bundles
python3 -m atlas_pusher --activate <id>                 # make a kept bundle current again (stop the one that stays first)
python3 -m atlas_pusher --force                         # regenerate even if nothing changed
```

**What is uploaded** (koine/0.4/A00/T03). The server's current bundle is mostly the one uploaded last, which the pusher keeps in
`<state>/work/sent/data` (links to the files, no copy). Of each file that is another now it makes the
[patch](#the-patch-of-a-file) and sends that, or the whole file where there is none, and nothing of the files that are the same. What is
kept is only used for a patch when its SHA-256 is still that of the upload; otherwise the file goes whole.

- The upload is one request; one that has more than 32 MiB of files and patches (a first upload, or one after the volume was lost)
  is several, of 32 MiB each at most or of one larger file. The first of several has the manifest alone and so asks what is missing: an
  upload that broke off goes on where it was. It is the same when the server's bundle is not the one uploaded last.
- The server's answers (`202`, `409`, `422`, [Server](#server)) say what goes up next, whole. Five answers that bring an
  upload no further end it, and that is a failure of the update.
- A server that does not say `patch` gets the whole bundle as one tarball, and so does every server while the file `<state>/whole` is
  there. When an older image takes the place of a newer one between the question and the upload, it answers `400` or `422`: the pusher
  asks it again and uploads the whole bundle, which is no failure.
- The log has one line for each upload: `uploaded: stored <id> (casxi-build <commit>, 169 files, 117500000 bytes, 1 files and 6 patches,
  160000 bytes in 1 request; 22% of the size a bundle may have, the volume 31% full)`, and one more when one of the two shares is over
  half ([item 19](#deployment-items)).

**The pusher that stays** (`atlas_pusher/resident.py`; koine/0.4/A00/T02) is what launchd starts. It does what one run does,
below, again and again, with these differences:

- It looks at koine's `main` and `ledger` every minute, and at the other repositories and the server's commit every 10
  minutes; it fetches only the repositories that changed. A push that GitHub told the server of wakes it, and it fetches that repository
  at once: it waits for them at `GET /api/inbound/wait` ([GitHub's events](#githubs-events)) with the upload token, for 50 seconds a
  request, in a thread of its own. It follows no redirect, as the token would go along. While the path is not open (a redirect to the
  login or its page, `401`, `403`, `404`, no connection) it tries again after 5 seconds, then twice as long each time, 300 at most; the log says
  once that the path is not open, and once that it is. That is no failure: the looks go on.
- A connection to the Unix socket `<state>/wake.sock` wakes it too. What the caller writes, if
  anything, is the repository that changed (`koine`, `krepi`, …; at most 256 bytes); anything else counts as koine, and no
  answer is given. Several wakes while it is busy are one.
- When the generator's checkout has `extractor/serve.ts` ([../README.md](../README.md#sessions)), that process stays too and
  reads again only what changed: some seconds instead of the whole extraction. The server's commit changed: it is stopped,
  the commit checked out, and a new one started; and a new one reads everything as soon as a mirror was removed or cloned
  anew, by a run by hand too (`<state>/mirrors-id` is then another), as the old one has the removed mirror open and finds no
  object in it. A checkout without the file is run as in one run, at most every 10 minutes.
- A bundle is made for every change and uploaded in the same turn; after a whole bundle, 10 minutes after it at the earliest, and
  after one in parts as many seconds as the server said with it (`patch.every`, 0), also when the pusher started in between: of
  several that wait, the last. While main keeps moving it does not wait for a pause: each turn makes the update first and then
  uploads what is due, the bundle made before when the update failed. One that waits is uploaded at once before a generator
  reads everything, unless that is because the last one failed or took too much memory. Before the upload it is checked as
  below. After a start everything is read once; nothing is uploaded when the site has it.
- Every hour it has the server read the files of its bundle from the volume again (`X-Atlas-Compare`) and compares the answer with
  what it uploaded last. The same: one line in the log and nothing is sent. Otherwise the files that are not right go up again, whole, and the
  server puts them in place in every bundle it keeps. A run with `--once` does not compare.
- `<state>/lock` is held only while it fetches, generates, uploads or compares, not while it waits or the ledger is reviewed, and then
  left free for 5 seconds, or, after more than a minute, for as long as it was held, at most 10 minutes; and for 10 minutes
  when it was never free that long in the last half hour. So a run by hand, or what brings this checkout forward every five
  minutes, gets it in between, after an extraction of hours too. The checkout may go forward while an update or a review
  runs: the pusher has loaded its code, and the generator and the review run from `<state>/atlas/`. Only one such pusher runs
  at a time (`<state>/resident.lock`; a second logs that and ends).
- It ends with exit 0 when the volume is gone, as below on a stop signal, and with 1 on what it does not expect; launchd
  starts it again within 10 minutes. When its own files are others than it started with (main was merged into this
  checkout), it finishes what it does, a review included, with the code it has, and starts itself anew in the same process.
  When the file `<state>/one-run` is there, it finishes its update or upload, but not a review, and ends with exit 0; until
  the file is removed, the command without an option is one run (`--once`), which is how to go back
  ([item 23](#deployment-items)). One run started before it has ended finds `<state>/lock` taken and leaves, or
  free, and then works between two of its updates, as a run by hand does.
- The generator holds about 1 GB between two bundles, and stays however long nothing changes. While memory is short an update
  takes minutes, as that is read back from the swap: it has the extractor's time limit (three hours), what changes
  meanwhile is one update after it, and the log says how long it took and how short memory was. The pusher itself holds some
  40 MB, and 0.35 GB for the seconds in which it compares `core.json` with the last one (read on the shared Mac).
- The generator has two limits besides that of its heap (2,304 MB, at which it ends itself). *At its peak*: 2.5 GB are usual
  for reading everything (the one-off command takes up to 2.8); above 3 GB (`PEAK`) the bundle is used, and the generator is
  stopped and logged with what it took. That counts as a failure of it (next item), not of the update; the next bundle is
  read from nothing. *Between two bundles*: 415 to 650 MB of heap and buffers are usual, 0.9 to 1.25 GB with all else; above
  950 MB (`HELD`), some 1.5 GB with all else, it is logged and replaced as one a day old is (below), so not at once while
  memory is short. One that held as much after its first bundle stays: another would too. The usual figures were read on
  runners of the CI. Neither limit goes by the resident memory (`generator … MB` in the log), which is small when memory is
  short: the peak is macOS's footprint of the process, with what is compressed or swapped out.
- A failure is counted and reported as a failed run is, at most once in 10 minutes, and leaves `work/data` and the site as
  they are. A look at all the repositories and the server that fails counts though koine is read and uploaded meanwhile, and
  so does `<state>/lock`, when another process has had it for an hour while something was due: a run by hand of more than
  some 80 minutes, as when memory is short, brings up the site's banner, which goes when the run has ended. A generator that
  ended or gave no right answer is started anew at the next try, 10 minutes later, or, after two such failures in a row,
  passed over once for the one-off command. A bundle with errors of the repositories is made again as soon as one of them
  changes.
- Errors are not believed of a generator that did not read everything for that bundle: the log names the first, and at once,
  short of memory too, a new generator reads everything at the same commits. Without errors that bundle is kept, and the log
  says `the errors of the bundle before were the generator's own` and names the first five; only with errors is it a failure
  as above. While memory is short it can take from half an hour to the time limit, and an update that would mend the errors
  waits for its end. So it is not done for errors such a reading has given already, wherever their lines are now (they are
  forgotten when a bundle has none), nor within an hour of the end of the last one: the bundle is then a failure at once, and
  new errors are read again when the hour is over, by the next change or the try 10 minutes after the last. With a generator
  a day old it is done for known errors too, as the next item has no turn meanwhile.
- Once in 24 hours, with nothing to do, a new generator reads everything at the same commits; if its bundle is another than
  the last one, the time it was made left out, the log names the files and the new one is kept and uploaded. While memory is
  short (next item) this waits, with one line in the log, until the generator is 3 days old; an update that is due by then is
  made by the new one, and compared with nothing.
- The review of the ledger (below) starts when it is due and nothing else is, and runs beside with `<state>/lock` free; it holds
  `<state>/review.lock`, while which nobody checks out another commit of the generator. While macOS says that memory is
  short (`kern.memorystatus_vm_pressure_level` is not 1) it waits. When the last one ended 24 hours ago it starts before the
  next update, whatever else is due, unless the server's commit is another now.
- The log has one line for each bundle: `generated in 4.6 s from the wake (fetch 1.2 s, reading 2.9 s, writing 0.3 s):
  incremental; 32 read, 31733 reused, 22 compared, doc 1 read and 2349 reused, …; generator 1579 MB, peak 2489 MB, at rest before
  436 MB of heap and buffers; memory pressure 1` (macOS's level: 1 not short, 2 short, 4 very), or `full (<cause>: <why>)`.
  Before it, when a generator is started: `starting a generator of atlas <commit>, which reads everything: <why>`. The
  generator's own log of each reading is `<state>/generator.log`, anew with each generator.

`measure_wake.py` measures it on this machine, from the wake to the new `work/data`, with a server and a state directory of
its own: the counted changes of koine's `progress/data/koine-0.4/a00-t02-cases.tsv`, 5 times each in an order the seed gives,
a real fetch from GitHub each time. It waits while the memory pressure is above `--pressure` (default 1), and leaves the
pusher alone for `--gap` seconds before each change (default 0). Each row of the TSV is one change, with the load, the
pressure and the swap in use before it; it prints the 50th and 95th percentile and the median of each change. What it does,
and what it leaves out, is in the head of the file:

```sh
heavy.sh python3 measure_wake.py --work <new directory on the volume> --out <rows.tsv> --seed 1
```

**One run** (`--once`, `--force`, `--generator`, `--dry-run`, `--bundle`) exits quietly unless the Repository volume is mounted (`REPOSITORY_ROOT`, default
`~/Documents/Repository`, must resolve onto a mounted volume rather than the system disk) and only one
run holds the lock. It asks the server for its commit, schema and current bundle; compares
`git ls-remote` of `main` of koine and every repository the extractor reads with the heads the
served bundle was generated from, the server's commit with the bundle's generator, and koine's export
branch `ledger` and the kept result of the ledger's review with those `last-push.json` names for that
bundle; and, if nothing changed, generates nothing (one uploaded with `--bundle`, or before
`last-push.json` named the two, counts as changed once). Otherwise it fetches into its own mirror
clones (removing the mirror of a repository it no longer reads, such as kyma after its deletion),
checks out the server's commit in its own atlas clone (running `npm ci` when the lockfile changes),
runs the extractor there with `CASXI_REPOS` set to the mirrors, puts the bundle, once whole, in the place of the last one,
checks it as the server will, that every file is JSON and that its heads are the mirrors' (a file that is the same as in the
last upload was checked then, and is not read again), and uploads what changed (above; a whole bundle as a deterministic tar.gz: manifest
first, then sorted; times, owners and modes fixed). Then the ledger is reviewed when that is due (below). A failure changes nothing
on the server and is retried by the next run.
Each command it waits on (git, npm, the extractor and the review) runs in a process group of its
own, and at its time limit the whole group is killed (SIGKILL), so no process the command started
keeps running into the next run; the output written until then goes to `last-failure.log`. The
extractor's limit is three hours (`GENERATE_TIMEOUT`): where memory is short it can need more than one, and
a killed run starts over. A run
that gets SIGTERM, SIGINT, SIGHUP or SIGQUIT (`launchctl bootout`, logout, Ctrl-C, `Ctrl-\`) kills
those groups too, the review's included, logs `stopped by <signal>` and exits 128 + the signal's number
without counting a failure or keeping a result of the review. Other signals to the pusher do not
reach the commands: run by hand in a terminal, job control (Ctrl-Z's SIGTSTP, SIGSTOP, SIGCONT)
stops and continues the pusher only, not the command it waits on, and a pusher killed with SIGKILL, which it cannot handle, leaves the command's group
running. A git that is killed so leaves its lock (`.git/index.lock` and the like), at which every later one fails: before
it fetches or checks out, a run takes the locks of 15 minutes and more out of its own checkout and mirrors, and logs
`took away …` for each (koine DD-569). Until one is that old the runs fail, so after a stop the site can wait for two or
three runs. A clone that is killed leaves nothing in the way: a repository is cloned to `<state>/clone` and then moved to its
place, and the next clone begins by removing what is there (koine DD-570).

**The periodic review of the ledger** (koine/0.3/A05/T01 D4, OD-D279 question 4;
[../README.md](../README.md#periodic-review)) takes from 20 minutes to its time limit of an hour, and
the site does not wait for it (koine DD-506). A run first brings the site up to date as above, handing the
extractor the result the last review left (`--ledger-review`), so that its diagnostics are in the
bundle and on `/quality`, which names the export it read. Then, when the review is due, it runs the
generator checkout's `ledger/review/main.ts --repo <state>/repos/casxi-build --out
<state>/review/review.json.part --main <commit> --ledger <commit>` (the mirror's two commits by hash, so a
fetch meanwhile does not change what it reads). While it runs, the run looks every 10 minutes whether the
site needs another update, and makes it, from the same checkout; when the server's commit changed, the
log says so and that update waits for the review's end. When the review ends its result is kept
as `<state>/review/review.json`, and a last look puts it on the site. So one run (`--once`) lasts as long as its
review, holding the lock, and one started by hand beside it logs that the lock is held and ends. The pusher that
stays goes on with every change meanwhile, and does not hold the lock for the review.

- Due: `ledger`'s tip or the generator is not what the last review read, or that review failed, and it
  ended 3 hours ago or more (`REVIEW_EVERY`; the workflow runs it every 6 hours besides). To have a review
  at once, delete `<state>/review/state.json`: the next run reviews, and the last result stays on the site
  until then.
- Exit 0 or 1 (errors found) both give the review's result. Any other exit, or none (no Node, the
  hour's time limit, an exception), gives a result of one error `ledger-review-failed` saying why, so
  `/quality` shows the failure; the whole output is in `<state>/review/last-failure.log`. It changes nothing
  of what was uploaded, and is not counted among the pusher's failures.
- After an update that failed no review starts: the run ends and the next one tries the site first. (Should
  every update fail because of the kept result, delete `<state>/review/review.json`.) An
  update that fails while a review runs is counted and reported as a failed run is, and the next look
  tries again.
- A result the extractor refuses (exit 2 with it and none without it: written by another generator, or
  damaged) is dropped: the log says so, the site is updated without it, and the review runs at once, or,
  when that run's own review wrote it, when it is due. A dry run fails on it instead.
- `<state>/review/state.json` holds what the last review read and when it ended (`ledger`, `generator`,
  `file`, `time`, and `failed`, the exit or null, after one that did not run to its end). A generator
  without the review (an older server commit) is given no result, `file` is null, and it is asked again
  when the export or the generator changes.
- `--dry-run` and `--bundle` review nothing; a dry run takes the last result along. `--force` and
  `--generator` are runs like `--once`; none starts a review while another pusher's runs.

- State (`--state`, default `<repository root>/projects/calculator/artifacts/atlas-pusher`):
  `repos/<key>/` mirrors, `atlas/` the generator checkout, `work/data/` the last bundle made, always whole (missing for
  the moment in which the next takes its place), `work/last/data/` the one before it and `work/next/data/` the one being
  made (the files of the three may be links to one another: none is changed in place). A copy of `work/data/` may be of two
  bundles, as the next takes its place within a minute or so while main and the ledger move: compare its `manifest.json`
  with the one there after the copy, and copy again when they differ. `work/sent/data/` is the last upload (above). Also
  `bundles/*.tar.gz` the last three uploads of a whole bundle, `last-push.json` (the last upload: the heads, the
  generator, the server's `seq`, `every`, the seconds the server wanted after it, `null` for a whole bundle, and the commit of
  `ledger` and the SHA-256 of the review result it was generated with),
  `review/` (above), `lock`, `resident.lock`, `review.lock`, `wake.sock`, `one-run`, `whole`, `mirrors-id` and `generator.log` (above); after a
  failed automatic run `failures.json` (the count in a row, the first failure's time, the error line, also reported to
  the server) and `last-failure.log` (the failing command's whole output). The log line names the
  error line above the output's last five lines. The next successful run reports zero and removes
  `failures.json`; dry runs and `--bundle` uploads are not counted. The source repositories are
  read only through these mirrors; their shared checkouts and worktrees are never fetched into or read.
- Token: `ATLAS_TOKEN_FILE`, else the Keychain item `atlas-upload`
  (`security add-generic-password -s atlas-upload -a "$USER" -w`).
- Server: `--server`, else `$ATLAS_SERVER`, else `https://atlas.lab.erthoaers.com`.
- The generator checkout clones from `--atlas-source`, else this checkout's `origin`, else this
  checkout itself.

**launchd.** `launchd/atlas-pusher.plist` is a template: replace `@REPO@`, `@PYTHON@`, `@PATH@`
(git, node and npm must be on it), `@HOME@` and `@SERVER@`, copy it to `~/Library/LaunchAgents/` and
`launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/atlas-pusher.plist`. It starts the pusher at login and, when none
runs, every 10 minutes, at `Nice` 10, and logs to `~/Library/Logs/atlas-pusher.log`; pause it with
`launchctl bootout gui/$(id -u)/atlas-pusher`. It does not use the background policy
(`ProcessType` Background, `LowPriorityIO`): under it macOS throttles the job's I/O, paging
included, and while memory was tight the extractor ran past its time limit, then an hour (koine DD-315, OD-D479).
It has no `ProcessType` at all, and that is a limit too, a lighter one (`man launchd.plist`): "If left unspecified, the
system will apply light resource limits to the job, throttling its CPU usage and I/O bandwidth." On 2026-12-25 the same
git reads took less than a second from a terminal and 19 to 88 seconds from a job like this one. So an update has to read
little from the disk: what git was asked once is kept or looked up in memory ([../README.md](../README.md#sessions)).

## Collector

`atlas_sessions/` runs on the Mac and tells the site which Claude Code sessions there are and what each waits for, which
[sessions of Antigravity](#the-sessions-of-antigravity) are at a task, how
much of each account's weekly usage is used, who holds the heavy-jobs slots (koine/0.4/A03/T00), and
[what each task has used](#what-each-task-has-used). It is a program of its own, so that neither it nor the pusher stops the other.

```sh
cd deploy
python3 -m atlas_sessions --config <file>            # until SIGTERM, as the launchd agent does
python3 -m atlas_sessions --config <file> --once     # read everything once, print the report that would be sent, send nothing
```

The config is a JSON file outside the repository, refused unless only its owner can read it (0600), since an account's
directory has an e-mail address in its name. The six keys `server` to `usage` are needed, of which `heavy` and `usage` may be
`null`; `antigravity`, `sessions`, and `short` in an account, are there where they are wanted. Another key is refused, and the
collector does not start:

```json
{"server": "https://atlas.example.org",
 "state": "/Users/tester/Library/Application Support/atlas-sessions",
 "claude": "/Users/tester/.local/bin/claude",
 "accounts": [{"name": "账号 1", "dir": "/Users/tester/.claude", "short": "alpha"},
              {"name": "账号 2", "dir": "/Users/tester/.claude-someone-example-org"}],
 "heavy": "/Users/tester/locks/heavy.sh",
 "usage": "/Users/tester/claude-usage/data/usage.db",
 "antigravity": [{"account": "antigravity/other@mail.example.net", "short": "north-2"}],
 "sessions": [{"id": "0a1b2c3d", "project": "kalyx"}]}
```

`accounts` are one to nine, named `账号 1` to `账号 9`: these are their names in the config, the reports and the log, and
no others are; on its pages the site writes `Claude Code 1` for `账号 1`, beside `Antigravity 1`. `state` is the collector's
own directory (0700, made when it is not there); its lock lets one collector run at a time. The token is the
pusher's. `antigravity` are at most four accounts of Google Antigravity, each by its key in the database of `usage`, which
has its address; in their order they are `Antigravity 1` to `Antigravity 4`, on the site and in the log. Without the key the
site has no Antigravity. `sessions` says [whose a session is](#what-each-task-has-used) whose title does not.

| Read | How | When |
|---|---|---|
| an account's sessions | `claude agents --json` with `CLAUDE_CONFIG_DIR` (without it for `~/.claude`), 10 seconds at most | when a file of `<dir>/sessions/` or a `<dir>/jobs/*/state.json` has another modification time, looked at every second, but not while a command runs; 4 seconds after the last reading at the earliest; every 60 seconds without a change |
| the link to a session, and since when it is in its state | `bridgeSessionId` and `statusUpdatedAt` of `<dir>/sessions/<pid>.json`, no other key; then the time at which the collector saw the state change | with the sessions |
| the pull requests a session in the background has opened | `children` of `<dir>/jobs/<the first 8 digits of its id>/state.json`, of each its `kind` and `href`, and the `sessionId` that says whose file it is, no other key; the [rules](#the-pull-requests-of-a-session) are below | with the sessions |
| the sessions of Antigravity | the App's own server, by three questions in all and none for a single session, 3 seconds at most each | whether it answers and who is signed in every 5 seconds; everything when the App's index has another modification time, looked at every second, 3 seconds after the last reading at the earliest; every 60 seconds without a change |
| the weekly usage | the database of claude-usage, opened for reading only; when no other process has it open, SQLite leaves its `-shm` and an empty `-wal` file beside it | every 60 seconds; after one failure again 5 seconds later, and only the second counts; a reading older than 15 minutes is none, and so is one of which nothing was stored in the last 90 |
| the slots, the queue and the memory | `heavy.sh --status --json`, 5 seconds at most; without it the kernel's memory pressure | every 15 seconds |

- **What it costs.** One command runs at a time, and after one that took *c* seconds of the processor the next begins
  10 *c* seconds after it did, so the commands stay under a tenth of a core. The look at the modification times comes on
  top, about a hundredth of a core with a thousand job directories. *Slow mode*: while the memory pressure is 4,
  or once an account's command has not answered twice in a row, every command runs at most every 60 seconds, until the
  pressure is lower and the command has answered. The [tally](#what-each-task-has-used) is apart from this.
- **What it sends** are the 73 fields, taken one by one (those of the usage [below](#the-usage-of-the-last-two-days)): a new report at once, the same one again every 30 seconds; after
  a failure the newest one 5, 10, 30, then every 60 seconds later, after a `404` (a server without the path) 5 minutes
  later. It follows no redirect. What cannot be read is said to be so, `failed`, `null` or a reason (`usageWhy`, `why`), never by
  an old value or a zero: what was read last has fields and a time of its own; an account of which some sessions had no room, or none could be made out, is `failed`. After
  the Mac has slept, nothing is sent until every command has answered or failed again.
- **What it never takes from its sources**: conversations (it does not read them), commands and paths, process ids, the
  accounts' directories and addresses, Antigravity's either.
- **A session's name**, or a question, is written by hand or by a model, and may hold anything. E-mail addresses, the accounts'
  directories, home directories, the user's name and tokens of the usual shapes are replaced in it (`mask.py`). It is then
  compared once more in a plain form, without escapes, wide or accented letters and unseen signs, and with every sign
  between two words the same; if anything is still found, the whole text is `<已隐去>`. Other paths, commands and words
  stay. The server looks for addresses and home directories by a rule of its own and refuses a report that has one.
  Both know these ways of writing: as it is, in another case, percent-encoded or as an HTML entity, escaped as in a
  pattern or a string (`other@mail\.example\.net`, `other\u0040mail.example.net`), with brackets around a sign
  (`other@mail[.]example.net`), in wide or accented letters, with unseen signs in it; and of a directory's name, with
  other signs between its words. An address spelled out (`other at mail dot example`) is not found, nor one like
  `张三@example.md`, which looks as `读@AGENTS.md` does. A repository's own `.claude/` is called an account's directory too.
- **The log**, on standard error: the start and the stop, a source or the upload that begins to fail, fails for another
  reason or works again, slow mode. No session's name, path, address or short name of an account, command or answer.
- **When it does not run**, the topic says `silent` after 90 seconds, with the last report and its time, and `unknown` after
  a restart of the server.

### The pull requests of a session

`v` 3 of the report (koine/0.4/A05/T00, DD-608) has one field more than `v` 2: `pulls` of a session, the pull requests it has
opened, as `["koine#2148", "krepi#189"]`. By the session's title the site finds the task each belongs to
([README](../README.md#the-board-of-the-overview)): the branches of the components do not say it.

- **Where it is from.** Claude Code keeps a file `jobs/<the first 8 digits of the session's id>/state.json` for each session in the
  background, and none for one in a terminal. It is not documented and may change. When this was written (2026-12-29, Claude
  Code 2.1.358) its list was, in each of the 83 files there were, that of the lines `pr-link` of the session's conversation, which is not
  read.
- **What stays on the Mac.** The file has the session's prompt, its last words and its account's ids too. Nothing but those four keys is kept
  of it, and no log line repeats a word of it. Of the pull requests only those in the repositories of the nine projects
  (`PROJECTS` in `atlas_server/sessions.py`) under `casxi-lab` are sent; that there were others is not said, neither to the server nor in the log.
- **`null` is that nothing is known to tell of**: there is no such file, it cannot be read, it is another session's, an entry is of another
  kind or its address of another form, the list is `null`, as it is before the first, or none in it is in a project's repository. The report does
  not say which, and the pages never read it as none; the collector sends no empty list, which could only mean the last. Of a session in the
  background the first four are told in the log, once: `the pull requests of some sessions of 账号 1: no file of the session, or one of
  another shape`.
- **The newest 40** of a session are sent. Where all the lists of a report are so full that it would be over 256 KiB, it is sent with
  `null` for each session, and the log says that it has no room for them.
- A session that `claude agents --json` no longer lists, since it was stopped or the Mac started anew, is not in the report, nor are its pull requests.

### The sessions of Antigravity

`v` 4 of the report (koine/0.4/A03/T05) has with `tasks` what the sessions in the Antigravity App on this Mac do; `null` where the
config has no `antigravity`. The fields are koine's `progress/data/koine-0.4/a03-t05-upload-fields.tsv`.

- **Which.** Those whose title says that they are of a task or lead a project, by the rule of the
  [tally](#what-each-task-has-used), are told of whatever they do; reviews and other kinds of work while they are at work or wait. One
  whose title has a project's name and not the word 审查 is told of as other work, though the tally counts it as a review. Not told of
  are those that are archived, those without a title, which others have sent out, and those of no project. At most 40, those that wait first,
  then those at work; `left` says how many more there are.
- **What each does** is said by the App (`does` in `atlas_antigravity/app.py`): a step that waits for the owner, with whether it is for an
  answer or a permission, comes first, for the App calls such a session at work; `other` is that a step waits for something this program does
  not know. A session of which only a command still runs is at work. A state it does not know is `unknown`, never idle.
- **Since when**: of one that waits the time of that step, of one that is idle the App's time of its last change, of one at work the time at
  which the collector saw it begin; `null` for what began before it looked.
- **When they cannot be read**, `read` says why: `closed` (the App does not run), `signed-out`, or `unreadable`, and the list is empty. That is
  noticed within 5 seconds of an App that answers as fast as below, and the last reading does not stay. The time of it is `readAt`. The log has one line when it begins or changes, as
  `the sessions of Antigravity: the Antigravity App does not run`, and one when they are read again.
- **What stays on the Mac.** The App's answer has the titles, the ids, the directories, the first words of each conversation and the owner's address. Of
  a title only the project, the task and the role go into the report, of the address only which of the config's accounts it is, or `null`; no
  log line has any of it, nor the App's token.
- **What it costs.** With a thousand conversations the three questions take 0.05 to 0.25 seconds, those two of every 5 seconds 25 ms of it. In slow mode each is
  asked every 60 seconds. A slow App does not hold up the rest for long: after each time it is left alone for ten times as long as it took, 60
  seconds at most; where all three take a second or more in all, a change may be told of only after more than 10 seconds. Its index is not opened, only its times are read.
- **A server that does not know `v` 4** answers `400`. The same report then goes to it at once as `v` 3, without `tasks`. When it takes that,
  the log says so once, and an hour later `v` 4 is tried again; when it refuses that too, the version was not the reason, and the next is `v` 4.
- **It rests on what is not documented**, as [the command](#sessions-in-antigravity) does. When the App changes, it says `unreadable`: also when
  its answer has no list of conversations, or not one title in it.

### The usage of the last two days

`v` 2 of the report (koine/0.4/A01/T03) says what the forecasts of 会话与用量 are worked out from. These are its new fields, in
the order of the list of then; `v` 1 has none of them, and the page then shows what is used and when it is given anew, and works out
nothing. Each is `null` where nothing is known.

| Part | Field | What |
|---|---|---|
| `report` | `v` | 4 now; one with 2 or 3 has these fields too, one with 1 has not |
| `report` | `antigravity` | the accounts of Antigravity in the config, `[]` without any |
| `account` | `short` | its short name |
| `account` | `lastWeek`, `lastAt` | while the usage cannot be read, the percentage that was read last, and when |
| `account` | `hours` | 49 percentages, what was used 48, 47, … 0 hours before `usageAt`; `null` for an hour before which nothing was stored for 90 minutes |
| `antigravity` | `name`, `short` | `Antigravity 1` to `Antigravity 4`; its short name |
| `antigravity` | `at` | when both groups were read |
| `antigravity` | `why` | why they were not: `signed-out`, `closed` (the app does not run), `unreadable`, `old`, `none` (never read) |
| `antigravity` | `lastAt` | when they were read last, while they cannot be |
| `antigravity` | `groups` | the two groups of models that share a quota |
| `antigravity.group` | `id` | `gemini`, or `3p`: Claude and GPT |
| `antigravity.group` | `week`, `resets` | the percentage of the week's quota that is used, and when it is given anew |
| `antigravity.group` | `five`, `fiveResets` | the same of the quota of 5 hours |
| `antigravity.group` | `lastWeek` | as of an account |
| `antigravity.group` | `hours` | the same, before the `at` of the account |

- The readings are those that claude-usage stored, by one query for each account, over the index of its table: the last 48
  hours and the one before. It stores a reading that says nothing new once an hour, which is why 90 minutes without one
  count as not read. A reading below 0 is 0.
- `live_status` of an account of Antigravity gives `why`: `inactive` and `signed_out` are `signed-out`, `app_closed` is
  `closed`, any other but `ok` is `unreadable`.
- Of a quota that nobody uses Antigravity says a time that moves on with the clock. So `resets` is `null` where nothing is
  used and it lies 6 days and 23 hours or more after the reading, and `fiveResets` where nothing is used.

### What each task has used

Every 15 minutes the collector begins a second program, the tally (`tally.py`, koine/0.4/A03/T03, T04), which works out what each session of
a task or of a project's lead has used, of Claude Code and of Antigravity, sends it to `PUT /api/usage/report` and ends. The page 用量统计 is
made from it.

```sh
cd deploy
python3 -m atlas_sessions.tally --config <file>                  # once, by hand: work it out, send it, end
python3 -m atlas_sessions.tally --config <file> --print          # print it and send nothing
python3 -m atlas_sessions.tally --config <file> --print --until 1798200000000   # as it was at that time, in milliseconds
python3 -m atlas_sessions.tally --config <file> --print --expect 1              # the older version of the report
```

- **What it reads.** The database of claude-usage, for reading only: of the requests since `from` (2026-12-23, or the day 61 days back, from
  midnight in Los Angeles) their account, session, model, time and tokens; of the table of sessions the two columns with a title, and never
  the one with the first words of the conversation or, of a session of Claude Code, the one with a summary of it; the readings of the weekly
  usage and the prices. A session of Antigravity has its title in that last column: a query of its own asks for it, for the rows of
  Antigravity's accounts alone. From the clone of koine that this directory is in: the batches and phases in the branch `ledger`, and when
  each start record was written, in `main`. It first fetches `origin/ledger`, that one branch, 20 seconds at most; when that fails, as while
  another git has its lock, what is there has to do, and `ledgerAt` says how old it is. It fetches no other branch and removes no lock. With
  `--until` it fetches nothing and reads the first export after that time.
- **What it keeps** is a copy of these requests, `tally.db` in the collector's `state` directory (`kept.py`, koine/0.4/A05/T00), so that each
  tally reads in claude-usage's database only the hours in which something has changed. They are kept as they are, by the hour, without a sum:
  titles, the table of the config, prices, the ledger and the version of the report are read and worked out anew each time, so none of them
  can be out of date. Of the hours more than two days before `from` only is kept when each session began.
  - *How a change is found.* The index of the times has the time, the account and the id of each request: what it says of an hour is compared
    with what it said when the hour was read. So a request that comes late, goes or is given to another account is found, and so is one that
    is marked as a copy of another account's: only one with the same id as another in its hour can be that, and those are looked up. The
    tokens of a request that is there are never changed by claude-usage; should it begin to, an hour is read anew after 14 days if there is
    time.
  - *How late it can be found.* One since `from` at once, as long as the disk is not slow: all these hours are compared each time, in a few
    seconds. One before `from`, which can only be about when a session began, within 12 hours. The last 24 hours are compared in any case; for
    the others the collector's tally has 20 seconds (`LOOK`), and what it does not get to waits for the next one, which begins with the hours
    that were not compared for the longest time. None is used that was not for a day. So on a slow disk the report can be without a request
    that came late, of an hour more than a day ago, for a day at most, and is then right by itself. This is on purpose: the table has nothing
    else that says cheaply what is new. With `--print` all hours are compared, however long it takes.
  - *The first time*, and whenever the copy is of no use, all since `from` is read as it was without one, and the 20 seconds go to the hours
    before. As long as those are not all in the copy, or were not compared for a day, as after the Mac has slept that long, the database is
    asked for each session when it began. So nothing of them keeps a report back, and where no copy can be written, a tally reads as much as
    without one. What was read is written down every 2 seconds: one that is stopped after 2 minutes loses nothing, and the next, 5 minutes
    later, goes on from there. Until all since `from` has been read no report is sent, and the page shows the last one.
  - *When it is damaged*, of another form, of another database than the one there is, locked, or the disk is full, the tally does without it, and
    begins a new one if it can. The log does not say so. It can be deleted at any time.
  - *What stands in it*: sessions' ids, names of models, times and numbers, and the accounts as digests. No title is in it, no directory and
    no address, and what `mask.py` would hide in the name of a model is not kept. Only its owner can read it, or the journal beside it; in a
    directory that others may use none is made.
- **What it sends** are the 69 fields: numbers, times, the names of models, the keys of projects and tasks, the phases, and the accounts as
  `账号 1` or `Antigravity 1`. No title, id, directory or address: a title is looked at to see whose the session is, and forgotten. A model
  whose name has another form than `claude-opus-5-6`, or in Antigravity `gemini-4-neon-high`, or says the directory or the address of an
  account, is `other`. The report is always whole, so after a failure nothing has to be made up for.
- **Whose a session is** is said by its title: `Koine 4.7 B02/T03` is of that task, `Koine 4.7` of the project's lead; ` 证明…` after either
  and ` 目标全集研究` after the second say what kind of work it is. ` 审查…` after either, where there is a version, says that it is a review, which
  `agy-session review` ([Sessions in Antigravity](#sessions-in-antigravity)) makes sure of; version 1 of the report does not have these, and
  counts them with `others`. For a session without such a title the config has a table, by the
  first eight characters of its id or more, with a project or a task:

  ```json
  "sessions": [{"id": "0a1b2c3d", "project": "kalyx"}, {"id": "0a1b2c3e", "task": "kalyx/0.3/V01/T02"}]
  ```

  Put only those there whose title does not say it: what the table says comes before the title. No id may begin with another. A session of
  which neither knows is counted with `others`, by number and cost alone. The table stays on this Mac.
- **Whose a session of Antigravity is** is said by its title too, in more ways of writing: the project in any case, and `/` or `-` for each space
  up to the word `审查`, so `Koine 4.7 B02/T03` and `koine/4.7/B02/T03` are one. That alone is a session of the task's own; with `审查` right after
  it, as in `Koine 4.7 B02/T03 审查…` or `koine-4.7-B02-T03-审查…`, it is a review of it, and with anything else it is another kind of work.
  `Koine 4.7` alone is the project's own, `Koine 4.7 审查…` a review for the project. Any other title is a review for a project when it names just
  one of the nine; `koine#2150` names none, for the records of all of them are there. The table above holds these sessions too, by the same ids;
  what it has of Antigravity is a review, whatever the title says, and where the title names one project and the table another, the title is
  right: how many those are is said on standard error, for `--print`. When a task had its first session, and how long was worked on it, is told
  by its own sessions, of either program, and never by a review.
- **What it counts in dollars** is what the requests would cost by the price list of the API, not what was paid. A model of the
  list in `tally.py` (`OFFICIAL`, with its date) is counted by that, whatever claude-usage says; another by claude-usage's price; one without
  either has no cost, only a number of requests. A new model is added to that list by hand. The models of Antigravity have in their
  names how hard they think (`-high`), which makes no difference to the price, and are counted by that list alone. claude-usage has no cache
  writes of them, and the report no field for any: should there be one, standard error says so.
- **What a percent of a week is worth** is what was used while the readings of the last 14 days rose, by how much they did; under 5 points in all
  nothing is said. Antigravity has a quota for each of two groups of models, Gemini and the others, and its readings go up and down by some
  tenths all the time. So of those each climb is taken from its lowest reading to its highest (`Climb` in `tally.py`). A fall of 2 points, 90
  minutes without a reading and the end of the week each end one; what was read from 99.5 on is left out, and so is a climb in which a model
  without a price was used.
- **What it costs.** Measured on 2026-12-29 on the owner's Mac, while nothing of the database was in the memory yet: with seven days since
  `from`, and with 61, the most there is, in a made-up database of 4.2 million requests, 2.2 million of them in these days. In brackets is
  what has to be read in any case. That is what counts on a slow disk; before there was a copy it was as without one, and with seven days it
  took more than 2 minutes now and then. It is as low as in the lines `then` as long as every hour before `from` has its turn once a day, for
  which a disk is fast enough that reads 1 MiB in a second.

  | | seconds | of the processor | read from the disk | memory | the copy |
  | --- | --- | --- | --- | --- | --- |
  | 7 days, without a copy | 2.9 | 1.4 | 149 MiB (149) | 58 MiB | |
  | the first time | 15 | 10 | 836 MiB (149) | 67 MiB | 7 MiB |
  | then | 2.3 | 1.2 | 68 MiB (21) | 65 MiB | |
  | after two days without a tally | 7.2 | 3.9 | 520 MiB (120) | 65 MiB | |
  | 61 days, without a copy | 19 | 12 | 1,706 MiB (1,706) | 94 MiB | |
  | the first time | 30 | 21 | 2,375 MiB (1,793) | 99 MiB | 48 MiB |
  | then | 12 | 9 | 600 MiB (34) | 107 MiB | |

  The report has up to 3.1 MB. Where the server refuses version 2 it works out and sends version 1 as well, which takes as long again. It runs
  at `Nice` 10 above the collector's, so it gives way to the sessions. One that has not ended after 2 minutes is stopped with every git it
  began, as when the collector stops: it is asked to end, so that git takes back its lock in the clone that others use too, and killed when it
  has not 5 seconds after that. One is left out while the memory pressure is 4.
- **In the log** is one line when it begins to fail, fails for another reason or works again, as `the tally: the server answers 404`; the
  next one then comes 5 minutes later. It says so by its exit: what it prints goes nowhere, for an error's own words may have a title in
  them. Sessions, quotas and slots are reported meanwhile as ever. Run by hand it says what is wrong on standard error.
- **The code of the tally is that of the disk**, not the one the collector was started with. The collector says which `VERSION` of the
  report (`atlas_server/usage.py`) it knows, and gets that written: 1 has nothing of Antigravity but how much came out of it in all, goes 60
  days back, and is otherwise as before there was a 2. Of a version that is not in `VERSIONS` nothing is sent, and the log says that the
  collector is to be started anew. A server that answers the newer version with `400` gets version 1 at once, so that the figures go on, and
  the next round begins with the newer one again. When its answer names `report.v`, it is an older one, and nothing is amiss. When it names
  anything else, or cannot be read, the log says `the tally: the server answers 400`, though version 1 was taken: the code on the disk
  writes what the image does not know, as after a new word in the names of models without a new image, and the server's log says which field
  it is. So whoever changes a field or how it is written raises `VERSION`, and leaves the rules of the one before as they are. A new word in a
  field may do without, but the image has to know it first: what writes it comes with another change, once that image runs, as for `review`, the
  `work` of a session of Claude Code (koine OD-D724). The config, too, is read anew by each.

### Short names

A short name is what the owner calls an account, beside its number: `Claude Code 1 · alpha`. It stands on 总览, 进度看板,
待你决定, 会话与用量 and the page of a task, behind the login; the server keeps it in memory, and neither side writes one to a log.

- It has 1 to 20 ASCII letters, digits, spaces, hyphens and underscores, with a letter or a digit at either end, and does
  not end as an address does (`someone-example-org`). The server refuses a report with another, the collector its config, by the
  same rule (`short` of `atlas_server/sessions.py`).
- The collector alone knows the directories and the addresses, and refuses a short name that has one of these in it, whatever
  the signs and the case: the name of an account's directory (`claude` is one, of `~/.claude`), what follows
  `.claude-` in it where that is an address, and an address of Antigravity. What stands before the `@` of an address may
  be a short name: the server then has it, and who is signed in reads it. Only a whole one is found, of an account in the config:
  not one of which a part is left out, nor one that is longer than a short name.
- A refusal names the account as `账号 1` or `Antigravity 1`, and the rule. The text itself is in no answer and no log.
- They come last: a collector of `v` 1 refuses a config with a key it does not know, and does not start
  ([item 26](#deployment-items)).

### Questions of a session

A session that asks its user something with the tool AskUserQuestion can show the question and its options on the site, to
be read there and answered in the app. `claude agents --json` does not say what is asked, so this needs a hook in the
settings of the account, and without it the site says only that the session waits for an answer.

`hooks/ask-hook.settings.json` is what to add, with `<checkout>` and `<state>` (the collector's `state`) replaced: one
`PreToolUse` hook on AskUserQuestion alone. A `'` in one of the two paths is written `'\\''`: as it is, it blocks every
question, or keeps every one from the site, as the shell then reads the command. So replace them in a copy of the file and
check that while the collector runs. This must print `0` and nothing else, and the collector's log must then say
`the questions: a file of the hook holds no question`; if it does not, the paths are wrong:

```sh
python3 -c 'import json, subprocess, sys; h = json.load(open(sys.argv[1]))["hooks"]["PreToolUse"][0]["hooks"][0]; print(subprocess.run(["/bin/sh", "-c", h["command"]], input=b"{}").returncode)' <copy>
```

To try it on one session, give the copy to `claude --settings <copy>`; nothing here changes the settings of an account.

- **The hook** (`hooks/ask-hook.sh`) copies its input into a new file of `<state>/asked/`, and that is all. It opens no
  connection and holds no token. It must never stand in the session's way: it prints nothing and ends with 0 whatever
  happens (`2` would block the question), the `|| true` of the command covers a script that is not there or fails, and after
  2 seconds the session goes on without it. Without the directory, which the collector makes, it writes nothing.
- **The collector** takes the session's id and the questions from the file (`asked.py`), hides in them what it hides in a
  name, and reports them while the session waits for an input: not while it waits for a permission or stands at another
  dialog. The file, which only its owner can read, is removed once the session was read, 15 seconds after the question or
  later, not to wait, or to wait since then only, which is for something else; and once its account could not be read for
  a day. The answer is neither read nor sent.
- **What a question may hold**: whatever the session writes, also of a private repository. It is shown behind the login only,
  the server keeps it in memory and writes no part of it to a log.
- To take it out, remove the hook from the settings; what is left in `<state>/asked/` goes with the collector's next look.

### The agent

`launchd/atlas-sessions.plist` is a template like the pusher's: replace `@REPO@`, `@PYTHON@`, `@CONFIG@` and `@HOME@`. It
keeps the collector running at `Nice` 5 and logs to `~/Library/Logs/atlas-sessions.log`. The collector runs the code it
started with; after a change of it, `launchctl kickstart -k gui/$(id -u)/atlas-sessions`.

## Sessions in Antigravity

`agy-session` opens the session of a task in Google Antigravity, and carries messages between it and the session of Claude
Code that leads its project, both on this Mac (koine/0.4/A03/T05); and it has a session of Claude Code review (koine
OD-D724). Those that the site opens in the App are
[the launcher's](../README.md#sessions-in-the-antigravity-app), which has nothing of this command. It needs nothing but the standard library, and is run from the main checkout, which follows `main`:

```sh
S=/Volumes/Repository/projects/calculator/repos/koine/atlas/deploy/agy-session
$S open --title "Koine 0.4 A03/T05" --model <name> --opening <file>   # a new session, told to read that file and do it
$S send --to "Koine 0.4 A03/T05" --file <file>                        # from Claude Code to Antigravity
$S tell [--to "Kyto 0.2"] --file <file>                               # from Antigravity to the session that leads the project
$S check m-0123456789ab                                               # what became of a message
$S skills [--check]                                                   # the files by which Antigravity finds the skills
$S review --title "Kalyx 0.3 F05/T04 审查 第 2 轮" --account "账号 2" --model opus --effort xhigh \
          --brief <file> --report <file>                              # Claude Code reviews by the one file and the other is its report
```

| Exit | Means |
|---|---|
| 0 | the recipient has read the message; or the session is open, or the report is written, on the model asked for |
| 1 | nobody has it, or nobody will read it as things are; or the session runs on another model; or there is no report, or one by another model. The last line printed says why |
| 2 | not asked rightly: nothing was sent or opened |
| 3 | it lies there unread, since the recipient is at work or waits for the owner; or what became of it, or of the session that was to be opened, is not known. Do not send a message again but `check` it; for a session look in the App |

The number of a message is the first line printed, before it goes; the last line is what became of it. `tell`
may take two and a half minutes. One that is stopped before it ends stops whoever carries the message too, and
the number is there to `check`.

- **Opening.** The title says whose the session is
  ([tracking.md](../../docs/governance/tracking.md#一次工作的记录流程)); one that is not archived may have it
  once. A name that is no model of the App is refused, since the App would silently take another
  one, and the model is read back. So are skills that are not up to date. One is opened at a time,
  and one that runs on another model all the same is stopped and archived; where that fails it says
  so. A trial has `测试` after the title; neither its first words nor the messages to it say how to
  write to another session, and `tell` without `--to` is refused.
- **The skills.** Antigravity finds a skill as a file of its own form in `.agents/skills/` of the folder that
  sessions are opened in. `skills` writes one for each of [tools/skills](../../tools/skills/README.md),
  which sends the reader to the text there; it took the place of the script `gen_agy_skills.py`, which was
  in no repository. A file that no program wrote is left as it is and named.
- **To Antigravity.** The App's own command, `agentapi send-message`, says that it sent whatever it
  is given: to an id that does not exist, to the first digits of one, to `not-an-id`. So the
  conversation is looked up first, by its title or its whole id, and the receipt is read where the
  App keeps it: a message is a file of its own under
  `~/.gemini/antigravity/brain/<id>/.system_generated/messages/`, and its id is in `read.json` there
  once the conversation has read it; until then it has a mark in `undelivered/`. While it asks the
  owner a question, or for a permission, it reads nothing. Only a session whose whole title it is
  gets a message, not a review of the same task, nor one that is archived. One that has just
  finished its work reads what came meanwhile a moment later, so an idle one is given three seconds.
- **To Claude Code.** The recipient is a session that leads a project, `<project> <version>`;
  without `--to` that of the sender's own title. It is looked for by its title in all accounts of
  the collector's [config](#collector), so it is found after it was opened anew, in another account
  too. None, two, or an account that does not answer: nothing is sent. The message is carried by a
  session of one turn, in the recipient's account, whose only tool is the one that sends. It is
  called `转发：` and the title of the sender, which the recipient sees as the message's sender. A hook
  puts in the recipient and the text, once: its model sees neither, and what it says is not
  believed; without the hook the call goes to `nobody`, who is not there. The receipt is in the
  recipient's own transcript, which has a line when a message is taken in and another when it is
  read. What a session had taken in and not read when it ended is lost, also when it is resumed:
  `check` then says to send it again. The line that it was read comes before the model answers: where
  its account is at a limit just then, the message is in the transcript and is dealt with later.
- **A review by Claude Code** is a session of its own (`claude -p`), and the command runs until that is done, for 60 minutes at most, so whoever
  runs it has to give it that long; one that is stopped before stops the session too, with the command that runs in it: Claude Code ends that
  on a SIGTERM, and gets a SIGKILL when it is still there ten seconds later. Whose review it is stands in the title, by the rule of the
  [tally](#what-each-task-has-used), and any other title is refused. The account is named as in the config and never chosen here, and what is
  there of the session that runs this is left out of its environment, and so is the account's automatic memory. It is told to read the brief, and
  that its last message is the report. That is written to `--report`, never over a file, and beside it in `<report>.json` whose it was, the
  session's id, the model asked for and the one it ran on, what each model cost and how long it took, and the calls of tools that were refused,
  whose number the last line says too. The `.json` is there from the start, so that a second review with the same report is refused, and goes
  when there is no report. Only when the command itself was ended by a SIGKILL it stays, and nothing ends the session at its time then: it has
  ended when `pgrep -f <the session's id in the .json>` finds nothing. Look whether the report is in its transcript; if not, delete the `.json` and
  run the command again. Commands in the background are turned off; should something wake the session again all the same, the report has all
  that it said at the end of its turns, with a line between. A report by another model than the one asked for is
  kept, and the exit is 1. In the plan mode the alias `haiku` stands for Sonnet, so that one is asked for by its whole name. At a limit, without a
  sign-in or when it cannot be started nothing is tried again, and the last line says so, with
  the session's id, which the first line has too: what it had said by then is in its transcript.
  - *It only reads.* It has `Read`, `Glob`, `Grep`, `Skill` and `Bash`, no servers, and none of its account's own settings; hooks, rules that allow and
    exceptions from the sandbox in `.claude/settings.json` at the root of the storage drive, where it runs, would hold for it. The plan mode alone
    does not keep `Bash` from writing, as was seen: its commands run in Claude Code's sandbox, which lets them write temporary files and npm's logs alone. The former
    are on the system's disk, in a folder that the sessions on this Mac share (one of its own on the storage drive the sandbox does not open), so
    it is told not to copy a repository there. Nothing reaches the network either, so `git fetch` and `gh` fail, and nothing can listen, so
    `tsx` does not start and `npm run -s slice` fails too: what is to be reviewed has to be on this Mac, with its slices and what CI said of it in
    files, and the brief says where.
- **What a message is.** Text, at most 8,000 characters, never run or expanded by a shell. A head
  says its number, who sent it, that it is a colleague's word and not the owner's, and how to
  answer: by a command that brings the answer to the session that wrote, when that one leads a
  project; any other cannot be answered, and the head says that, and that what belongs in a file its
  opening names, such as a review's report, goes there. A message is known by its head alone, so
  that a later one may name its number. Text with one of the tags that Claude Code or the App was
  seen to write around what is not the owner's word (`FRAME` in `cli.py`) is refused, and a title
  loses what could end its place in the head. Who sent it is what the environment of the command
  says, which any program of this user can set: it is no proof. Two that are sent at once may come
  in either order. On its way to Antigravity the text is for a moment an argument of the App's
  command, which other programs of this user can see.
- **What is kept**: `~/.local/state/agy-session/messages.jsonl` (0600) has the number of a message,
  when and to whom it went and the session that got it and where its receipt is, not its text. It is
  written before the message goes; when it cannot be, nothing is sent. The App's token is read for
  each call and is in no argument, output or file. Ids, titles and directories stay on this Mac, and so does the report of a review with what is beside it.
- **It rests on what is not documented**: the App's folder of messages, some methods of its server,
  Claude Code's transcript, and what `claude -p` prints. Seen with Antigravity 2.43.1 and Claude Code 2.1.358. When one of them
  changes, what became of a message is said not to be known; try both ways, and a review, after an update of either.

## Tests

The ledger's tests need the driver in the ignored `.pydeps/` (one per worktree; `--target` is not
refused by Homebrew's Python, PEP 668) and a temporary PostgreSQL 17 named by two variables; without
either the whole run stops with a usage error that says how to start one, and nothing is skipped.
`pgtemp.py start` makes one under a new directory (`initdb -E UTF8 --locale=C`, scram-sha-256,
`LC_ALL=C`), listening only on 127.0.0.1 at a free port with no Unix socket, with the test settings
(`fsync`, `full_page_writes` off, `synchronous_commit=local`, `synchronous_standby_names` naming no
standby, for speed and for the case of a commit that waits); `--durable` leaves them out (for
`ledger:bench`; the tests refuse such an instance); `--bin` names another directory of PostgreSQL 17's binaries
(default Homebrew's `postgresql@17`). It writes `<dir>/conninfo` and `<dir>/password` (0600) and prints
the two `export` lines; nothing starts it at login. Each case uses a schema of its own, and the
instance is thrown away whole:

```sh
cd deploy
python3 -m pip install --require-hashes --only-binary=:all: --no-deps --no-cache-dir --target .pydeps -r requirements.txt
python3 pgtemp.py start --dir <new directory>       # then the two export lines it prints
PYTHONPATH=.pydeps PSYCOPG_IMPL=binary python3 -m unittest discover -s tests -t . -v
python3 pgtemp.py stop --dir <that directory>
```

Bundle rules (member types and paths, manifest hashes, limits, the schema and its agreement with the
TypeScript contract), the pages and the upload (outpost header, headers, gzip, ETag, history fallback, token
checks, refusals that keep the served bundle, atomic switching under concurrent reads, retention,
re-activation, restart), the uploads in parts (what a patch makes, by its bytes and by its numbers, on 200 random changes; each number of a
patch's head that is not right; the order and the number of uploads; parts that come twice, late or not at all; a switch
that stops at any step; files damaged on the volume; what the pages get by a file's SHA-256), the live endpoint (a load, a wait ended by an event or a topic, the range of events
kept, a restart, a ledger that cannot be read, a page that leaves, a server that stops), GitHub's events
(signatures and refusals, the four kinds of row by delivery and by backfill, which version stays, whose a
row is, the wait, a file that is damaged or a disk that is full, a sender that is slow or one of too many),
the topics `github` and `mac` (which checks and which review count, what is said of a pull request from a
fork, when the checks changed last and what ended in the last day, a table that is empty or cannot be read,
many changes at once, a silence and the contact that ends it, the stop), the owner's commands (`test_commands.py`: there and back, each refusal, a restart and two
servers at once, a full queue, a damaged file and a full disk, whether anyone is there to judge, the open questions), the pusher (deterministic tarball, refusal of
invalid bundles, the volume check, the token sources, change detection and mirror isolation against local
git remotes and a local server, dry runs, the lock, the killing of a command's process group at its time
limit and on a stop signal, what it uploads and to which server, and the pusher that stays, on a clock its waits move; with the real
generator it is tested in `../tests/session/resident.test.ts`), and the ledger's store (the table and its checks at start,
the single writer, a rebuild request as one transaction, a commit whose outcome is unknown, a store behind or
ahead, a lost or read-only store, the connection settings and rules). On the shared Mac, run them through the
heavy-jobs lock.

The sessions have five files: `test_sessions_server.py` (the 73 fields, the 61 of `v` 3, the 60 of `v` 2 and the 42 of `v` 1, every refusal, the topic, and the four reports of `../tests/fixtures/sessions/`, which the site's tests read too),
`test_sessions_collector.py` (when what is read, a source that fails, what is hidden, the upload, and a report from the
files to `/api/live`), `test_ask_hook.py` (the whole command of the settings, when anything about it fails),
`test_sessions_questions.py` (from the hook's file to the report) and `test_sessions_tasks.py` (the sessions of Antigravity: what each does, why
they are not read, how often the App is asked, what must not leave the Mac, an older server). A field added on one side only fails at least one
of the first two. What each task has used has three: `test_usage_server.py` (the 43 fields of `v` 1 and the 69 of `v` 2, every refusal, the restart, what is unpacked),
`test_usage_tally.py` (each field by numbers worked out by hand, over a database and a clone of koine that the case makes; what must not
leave the Mac; when the collector begins one, one that hangs, and the whole way from launchd's command to `/api/usage`) and
`test_usage_kept.py` (that a report with the copy is the one without it after each kind of change, how late one is found, a copy that is
damaged, locked or cannot be written, and what stands in it).

**Three measurements** of the uploads run by hand, and on a pull request that changes the format, the store, the run table, the image, how the
pusher uploads or one of them, in `.github/workflows/upload.yml`; none is a required check, and what each does is in the head of its file:

- `measure_upload.py`: the server in its image with half a processor and 512 MiB gets a made-up bundle three times as large as the real one of
  2026-12-26, then patches of nearly half of `core.json` and `backlinks.json`, then reads it all again. It fails when a step takes 100 MiB more
  than the idle server.
- `measure_page.py`: the real generator, pusher and server, and one page of a plan changed: a sentence, and a line put at the start of each of
  the two largest (`../ci/page-cases.ts`). It prints what each file of the upload takes and fails when one update has more than 1 MiB in its
  requests. The largest page is a retired one whose text is held to a SHA-256, so the generator writes the bundle and exits 1 with
  `ledger-retired`: the measurement lets that one error pass and prints it, as the case takes the largest pages whatever they are. The
  pusher does not.
- `measure_pace.py`: the server in its image with half a processor and 512 MiB, on a slow disk, gets uploads in parts, one right after
  another, of a bundle as large as the real one, and meanwhile GitHub's deliveries in bursts of 10 to 20. It fails when there is no delivery,
  when one has no 202 within 8 seconds, and, with a ledger, when the container has more than 135 MiB, and says each by itself. In a pull
  request it runs five times: with a ledger and all that the real server has to do, for the memory, which two variables in the `Dockerfile`
  keep down; where the server may write 3 MiB a second; where every flush takes 0.8 seconds more; and there twice more with the
  owner's commands, `--commands one` as an owner sends them and `--commands each` with every burst, however many are on their way. A
  command that is lost fails either. How long the commands take is printed, and with `each` nothing is judged by how long it took. A
  manual run with something in the field `pace` runs it once, with that as its options: `--write` and `--flush` are the disk, one or
  both, `--still SECONDS` does the same without the uploads, `--whole` uploads the whole bundle each time, `--env NAME=VALUE` sets a
  variable of the container, and `--loads` and `--compare` each add some of what the real server has to do; the field `ledger` adds a
  ledger with the events of the branch `ledger`, and `server` takes the server of another commit.

`measure_site.py` measures the way from a merge to the page: it replays the last merges on koine's main (`--count`, default 30), one
after another, as GitHub's deliveries to a server of its own, with the pusher that stays, its generator, and the board open in
headless Chromium (`../ci/watch-board.ts`). Each ends when the page's top bar names the merge. Each row of the TSV is one merge, with
the seconds of each part of the way (wake, fetch, make, pack, upload, page) and the load, the pressure and the swap in use before
it; it prints the 50th and the 95th percentile of the whole and of each part. The list of the merges is written beside the TSV
before the first. With `--image` the server is that image with half a processor and 512 MiB. It needs `npm run build` and
Playwright's Chromium, and clones the repositories into `--work`; what it leaves out is in the head of the file:

```sh
heavy.sh python3 measure_site.py --work <new directory on the volume> --out <rows.tsv> --seed 1
```

A manual run of `.github/workflows/upload.yml` replays the last five merges too, on a runner of GitHub's and of the public repositories
alone: for a look at the parts of the way, not for the criterion.

## The site's side

The site recognises references (findings, owner decisions, PRs and commits named in the text) by
the repository keys, finding prefixes and decision letters the bundle carries (`Core.ids`, from the
table spec of koine's `docs/governance/metadata.md`). A bundle without them (one generated before
that field) shows the text without those links: after the server is upgraded and until the pusher's
next run has regenerated the bundle (it does, as the server's commit then differs from the bundle's
generator), and whenever `--activate` makes such an older bundle current again.

The outpost answers a request from an expired session with a redirect to the login. Data requests
are `fetch` calls, so the site has to notice that (for example with `redirect: 'manual'` and an
`opaqueredirect` response) and reload the page into the login instead of reporting a missing bundle.
An open page's requests of `/api/live` meet the same redirect: the page then stops asking and says in the
top bar that the login has expired, without leaving what is being read; the refresh button leads to the
login ([../README.md](../README.md#the-live-channel)).
