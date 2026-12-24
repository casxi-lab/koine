# archive-offload

`archive-offload` moves the payload of finished cleanup-archive batches into a private Google
Cloud Storage bucket, encrypted with age, and leaves a stub in each batch directory: the files
the batch's own notes and the repositories cite, every directory and link, an index of what
was removed and how to get it back. Removing the local copy needs the owner's approval of that
exact upload, bound by object generation.

This page is the only usage document: thresholds and mechanisms are written here and in
`archive-offload.toml`, nowhere else. [`RECOVERY.md`](RECOVERY.md) is the manual recovery
procedure (also stored in the bucket), [`DEPLOY.md`](DEPLOY.md) the installation steps.

## Files

| file | role |
| --- | --- |
| `archive-offload.py` | the tool: one file, Python 3.12 or newer, standard library only |
| `archive-offload` | executable wrapper (`/bin/sh`): runs `archive-offload.py` from its real directory with the interpreter linked as `python3` next to it (`DEPLOY.md`, step 2; without that link, as in a checkout, `python3` from `PATH`; a link that is there but broken or not executable is an error, never a reason to use `PATH`) |
| `archive-offload.toml` | policy: paths, bucket, program versions, limits, citation scan |
| `RECOVERY.md` | manual recovery without the tool |
| `DEPLOY.md` | installation, one-time setup, wave 0 |
| `SHA256SUMS` | SHA-256 of the installed files; `doctor` checks it |
| `tests/` | local tests (not run in CI), a fake `gcloud` |

External programs run as subprocesses: `zstd`, `age`, `age-keygen`, `gcloud`, `bsdtar`,
`shasum`, `lsof`, `git`. The tool writes no HTTP, JWT, encryption or compression code of its
own. Each program's path and tested version range are in `[programs.*]`; every command checks
the versions it uses when it starts and refuses one outside the range. Widen a range only
after `selftest` and wave 0 pass with the new version.

## Commands

The wrapper installed by `DEPLOY.md` is
`"$HOME/Documents/Repository/projects/calculator/artifacts/archive-offload/bin/archive-offload"`;
the stubs write it that way, quoted, so it pastes into zsh, bash and fish alike. `--config FILE`
selects another configuration (default: `archive-offload.toml` next to the tool);
`REPOSITORY_ROOT` overrides `paths.repository_root`.

| command | what it does |
| --- | --- |
| `doctor [--offline]` | installed files against `SHA256SUMS`, the interpreter link `bin/python3`, volume, free space, programs, heavy.sh, state directory mode, recipients, identity, gcloud settings; bucket settings and IAM unless `--offline`; warns when `audit --remote` is overdue |
| `plan (--batch KEY ... \| --all) [--waive REASON:KEY]` | V0: citation scan, inventory, keep set, parts, eligibility; a new plan opens a new attempt |
| `run [--batch KEY ...] [--until STEP] [--deep none\|sample\|all]` | pack (V1), upload (V2), read back (V3), deep check (V4), then write the owner's question file |
| `run --approval FILE [--until STEP]` | approval check, receipt, stub, freeze check, removal |
| `status [--json]` | every batch's state, attempt, hold reasons and last error; last `audit --remote` |
| `where QUERY [--glob]` | offline: find a path, a SHA-256 or a prefix of 8+ hex digits in the stub indexes; says whether each hit is on disk or cloud only |
| `restore --batch KEY (--path P \| --prefix P \| --all) [--dest DIR \| --in-place] [--yes-cost]` | restore from the cloud (default destination `<state>/restore/<UTC>-<key>/`; a `DIR` that is itself a link is refused) |
| `pin archives/<category>/<batch>/<path> [--yes-cost]` | put one file back in place for good; later freeze checks and audits keep it |
| `audit --local \| --citations \| --remote [--include-test]` | the stub files (`offload/receipt.json`, `offload/index.jsonl.gz`, `offload/SHA256SUMS.gz`, `OFFLOADED.md`, `_OFFLOADED.txt`) against the SHA-256 recorded when the stub was written, and the kept and pinned files against the index; new citations of cloud-only files; every object of the attempts in `uploaded`, `verified` and the approved states at their current generation (following `regen`), and of the attempt each stub names whatever the state file says (the objects its `offload/receipt.json` binds and the receipt object, which the `stubbed` line of its `offload/events.jsonl` names), the `_meta` objects and the bucket assertions; with `--include-test` also the wave-0 test objects (`DEPLOY.md`, wave 0, item 0.13) |
| `drill [--seed N]` | read back `audit.drill_parts` payload parts, weighted by size, decrypt with the working identity and check every member against the index |
| `gc-report` | print generation-bound `gcloud storage rm` lines (each object at its current generation); a session never runs them, only the owner does, with their own login |
| `regen --object NAME --old GEN [--approval FILE]` | after the owner restored an object from soft delete: check it and record its new generation ([Restored objects](#restored-objects)) |
| `selftest [--remote]` | synthetic batch: pack, V1, the tool's restore, the manual recipe under zsh, bash and fish; `--remote` adds the wave-0 bucket checks and times `gcloud storage hash` on a local file of `limits.crc32c_probe_mib` (never uploaded) |

`KEY` is `<group>:<category>/<batch>`, for example
`calculator:disk-cleanup/20261029T032334Z-casxi-cas-target-retired`.

`run` steps, in order: `pack`, `upload`, `verify`, `approve`, `stub`, `remove`. `--until STEP`
stops after that step. Without `--approval`, `run` stops at `verified`. `run` without `--batch`
takes every batch in a running state (with `--approval`: those the file names, and those
already approved or stubbed). Every step can be repeated; a run that stopped (crash, Ctrl-C,
exit 125 from heavy.sh) continues where it stopped.

There is no `seal` command and no separate removal command: removal only happens inside
`run --approval`, after the approval check and the freeze check.

Exit codes: 0 done; 1 failure (message on stderr); 2 usage; 3 a batch was held, changed,
failed, locked by another run or not planned, or a mapping `regen` checked needs the owner's
approval (the message says which). The tool never exits
125, so heavy.sh's "not run" status cannot be mistaken for it.

## States

`planned` → `packed` → `uploaded` → `verified` → `approved` → `stubbed` → `offloaded`.

| side state | meaning | way out |
| --- | --- | --- |
| `held` | the plan found a reason not to offload (below); never set once removal has started | fix, or `--waive` a waivable reason, then `plan` |
| `changed` | before the approval, the batch changed under the tool (lstat, hash, dev/ino, a directory became a link); the attempt is void | `plan` again |
| `failed` | before the approval, `failed_verify` (V3 or V4 differed) or `name_taken` (an object name was already used); the attempt is void | `plan` again; `gc-report` lists the void objects |
| `kept_local` | the owner chose to keep the local copy; the cloud copy stays as a backup | none needed |
| `withdrawn` | the owner withdrew the attempt | `gc-report` lists its objects |
| `restored` | `restore --all --in-place` put the whole batch back | never planned again |

A new `plan` closes the open attempt as `abandoned`. Once the attempt is approved the batch is
never planned again: `plan` reads the state again under the batch lock and refuses a batch that
is `approved` or in a later state, or that has `offload/receipt.json`, and says what to do
instead (`run` continues an approved attempt; after the stub `pin` keeps more files).

After the approval nothing voids the attempt. A change, a failed read-back or keys that no
longer fit leave the batch `approved` or `stubbed` (the message is in `last_error`) and the
attempt approved, so `audit --remote` checks it and `gc-report` never lists its objects. The
way on depends on what was noticed:

- The batch changed (before the stub: the batch directory was replaced; from the stub on: a
  kept file, a directory or a link changed, or there is a new entry): put it back as it was,
  then `run` again. If that cannot be done, stop and tell the owner; the attempt stays
  protected meanwhile.
- `recipients.txt` or the working identity changed: put back the `recipients.txt` and
  `site.toml` the attempt was packed with and its working identity, then `run` again.
  (Before the approval the approval check stops instead, the batch stays `verified`, and a new
  `plan` packs for the new keys.)
- A payload file changed after the stub: below.
- An object is not there, its generation changed, or the receipt's read-back failed:
  [Failures](#failures).

From the stub on (`stubbed`), a payload file whose lstat changed (Spotlight may touch a file's
ctime, for example while the owner reviews the stub after `--until stub`) is hashed again by
the freeze check: a plain file with one link and the indexed size and content, whose fstat did
not change while it was hashed, is removed, and its unlink compares it with the stat it was
hashed at. One whose content differs is not in the cloud and stops the run:

- before any removal: put it back as it was, or, to keep that version, move it out of the batch
  and `pin` its path (pin puts the indexed version back for good: before any removal a missing
  payload file stops the run); then run again;
- after a removal has started: to keep that version, move it out of the batch, then run again
  (the indexed version stays in the cloud; `pin` can put it back later). The failed check
  names it under `changed_paths` in its `freeze-check-failed` line of `offload/events.jsonl`,
  also when that removal was interrupted and skipped nothing.

A removal that skips changed files (the last check before each `unlink`, below) leaves the
batch `stubbed`, with the skipped paths under `removal_partial` in `status --json`; `run`
again handles them as above. A skipped file, or one a failed check named as above, that is
gone before any later removal has started was moved out by hand: `offload/deleted.jsonl` logs
it with `"moved_out": true` (the tool did not remove it; below).

Hold reasons: `credential` (a file name or content that looks like a key), `hardlink`,
`special_file`, `unreadable`, `readonly_dir`, `name_newline`, `name_encoding` (not UTF-8),
`reserved_name` (a name the tool reserves is already there), `already_offloaded`,
`manifest_mismatch` (an existing `SHA256SUMS` or similar list disagrees with the files),
`too_new` (the newest mtime in the tree is younger than `eligibility.min_age_days`), `in_use`
(an open file or working directory under the batch, or a heavy.sh slot naming it),
`small_payload` (`limits.min_payload_mib`), `stub_cap` (the stub would exceed
max(`limits.stub_cap_min_gib`, `limits.stub_cap_fraction` of the batch)),
`changed_during_plan`, and the
waivable `mentioned_in_state` (a `STATE.md` or similar note changed in
the last `eligibility.state_recent_days` days names the batch), `cited_sha_missing` (a cited
SHA-256 on the same line as a citation of the batch matches no file; for the lines of one-line
JSON see [below](#what-stays-on-disk-the-stub)) and `incomplete_docs` (no README or result
file). `plan --waive REASON:KEY` waives one of the three for one batch; the
waiver is recorded in the plan, the question and the receipt.

## What stays on disk (the stub)

| label | rule |
| --- | --- |
| `top` (K1) | files at the batch root up to `limits.k1_top_mib`; files directly in a top-level `scripts/` or `lists/` up to `limits.k1_scripts_mib`; paths that a root README or MANIFEST names in backquotes |
| `manifest` (K2) | manifest-like names (`manifest.json`, `*manifest*.json` but not `lake-manifest.json`, `MANIFEST*`, names containing `SUMS`, `*.sha256`, `*sha256*.txt`, `*sha256*.json`) at any depth, and README files at depth 3 or less |
| `cited_path` (K3) | every path under the batch that a note or repository cites: a file up to `limits.k3_path_mib`, a directory whose files total at most that; a larger cited file or directory is offloaded, listed as cited but offloaded in the receipt, the question and `OFFLOADED.md`, and a directory gets `_OFFLOADED.txt` |
| `cited_run` (K3b) | files of up to `limits.k3b_file_mib` whose path holds a cited run id (`YYYYMMDDTHHMMSSZ`) or whose SHA-256 starts with a cited hex prefix (8 or more digits), at most `limits.k3b_token_mib` per id or prefix |
| `cited_sha` (K4) | files whose SHA-256 is cited on `origin/main` of `citations.k4_repos`, up to `limits.k4_mib` (never the empty file's) |
| `link` (K5) | every symbolic link, stored as its text, never followed |

Citations are read from the text files (up to `citations.max_text_mib`) under
`citations.artifact_globs`, the session memory directories (`citations.memory_globs`) and
`origin/main` of every repository under `citations.repo_globs` (after `git fetch origin`, never
`--prune`), skipping `citations.skip_paths`, `citations.skip_dir_names` and other repository
snapshots. A file with a NUL in its first 8 KiB is binary: nothing more of it is read. A
repository in `citations.unfetched_repos` (its remote is gone) is scanned at the `origin/main`
it has; any other that cannot be fetched is an error, which stops a removal. The freeze check
scans again; a new citation of a cloud-only file stops removal until it is pinned.

A SHA-256 counts as cited with the batch when both are on one line. A file that is one JSON
object or array written on one line (generated data) has no lines of its own, so its decoded
content says what belongs together. An object or array with a key or string that cites the batch
counts whole, every SHA-256 it holds at any depth, and so do the keys and strings of the objects
and arrays around it. The exception is a text, a string with newlines before its end such as a
document: it has lines of its own, and only the citing ones count. A text counts whole only when
a key or a string that is no text cites the batch beside it, or anything directly in an object or
array around its own does. Three things therefore do not count; in generated files they belong
to other documents, and counting them brings the false alarms of DD-526 back:

- what a different object or array beside the citing one holds: `{"meta": {"batch": …}, "files":
  [{"sha256": …}]}`, two parallel arrays;
- a text whose object cites the batch only further in: `{"argv": ["shasum", "<batch>/a", …],
  "stdout": "<several lines>"}`;
- a text beside which only another text cites: a command of several lines and its output of
  several lines.

When the file does not decode, or nothing decoded cites the batch, the whole line counts, as in
any other file. Paths, run ids, prefixes and the citing files are read from the text as it is.

Names the tool reserves, at any depth or at the batch root: `OFFLOADED.md`, `offload/`,
`_OFFLOADED.txt`, and the tar member directory `.offload-parts/`. They are not inventoried,
never removed, and a batch that already has one is held.

Stub files: `OFFLOADED.md` (Chinese: what moved, the parts table, the restore commands, the
manual recipe), `offload/receipt.json`, `offload/index.jsonl.gz`, `offload/SHA256SUMS.gz`,
`offload/events.jsonl` (its `stubbed` line names the receipt object and generation, which the
receipt, written before its upload, cannot hold; its `generation` lines list the attempt's
objects restored from soft delete with their old and new generation:
[Restored objects](#restored-objects)), `offload/deleted.jsonl`, `offload/pins.jsonl`, and
`_OFFLOADED.txt` in each directory that lost cited content. Existing files such as
`README.md` are never rewritten.

## The pipeline

- **V0, plan** (heavy.sh, `--short` when the batch has at most `limits.short_max_files` files
  and `limits.plan_short_max_gib`): every entry lstat'ed and every file hashed, with (dev, ino,
  size, mtime, ctime); keep set; parts. Stub parts come first (every directory, link and kept
  file); payload parts are cut at `limits.part_max_mib` plaintext or
  `limits.part_max_members` members. The plan, the inventory and the citation scan are files
  under `<state>/plans/` and `<state>/citations/`, bound by SHA-256.
  The citation scan (`_citations`, heavy.sh) runs first, on `--short` only when it is within
  the same two limits (the same rule gives the lane of `audit --citations`, and with the
  payload's file count that of the removal, whose freeze check scans again): the tool counts,
  with lstat only, the files the scan reads (the text files above, up to
  `citations.max_text_mib`, with the same skips) and the files of every repository's
  `origin/main` before the scan fetches (`git ls-tree -l`). Over either limit it takes a normal
  slot, and so does a count that cannot be made (a repository without `origin/main`, git
  failing) or that takes more than about 60 seconds (the time is checked at each file counted
  and before each repository, not while the walk passes files it does not count). The count
  stops at the first file over a limit, so the top-level command makes it itself, outside
  heavy.sh, as `plan` counts the batch.
- **V1, pack** (heavy.sh, `--short` for parts up to `limits.short_max_mib`): tar (PAX, stream
  mode, members in path order, uid/gid 0, mode and mtime kept, no xattrs) → `zstd -<level>
  --long=<long> -T<threads>` → `age -e -R recipients.txt` into an exclusive temporary file. Each
  file is opened with `O_NOFOLLOW`, its fstat must equal the plan, and its hash is recomputed
  while it is read. The part starts with a member `<batch>/.offload-parts/part-NNNN.SHA256SUMS`.
  The age header must have exactly `compression.recipients` X25519 stanzas. One read of the
  ciphertext then feeds SHA-256, MD5 and `age -d | zstd -d --long=31 | tar` (V1), comparing
  every member with the plan. Parts mostly made of compressed files (`compression.compressed_exts`
  above `compression.compressed_fraction`) use `compression.fast_level`.
- **V2, upload** (no heavy.sh; one upload at a time under `<state>/locks/upload.lock`):
  `gcloud storage cp --if-generation-match=0 --content-md5=<md5> --storage-class=ARCHIVE
  --custom-metadata=...`, impersonating the upload service account. On any failure the name is
  described: absent → retry (up to `limits.upload_tries`); present with the same MD5 and size →
  accepted; anything else → `name_taken`, the attempt fails. Composite uploads are off; the
  CRC32C from `gcloud storage hash` is compared when `limits.crc32c` is on.
- **V3, read back**: `gcloud storage cat gs://<bucket>/<object>#<generation>`; SHA-256 and
  length must equal. Then the encrypted index, then the manifest (uploaded last: it means the
  upload is complete).
- **V4, deep check** (heavy.sh): download the generation, `age -d`, `zstd -d`, `bsdtar -x -p`,
  the tar stream's SHA-256 against V1, `shasum -a 256 -c` the part's list, and a byte compare
  with the originals. `--deep sample` (default) checks `limits.deep_sample_parts` parts chosen
  from the attempt; `--deep all` every part.
- **Question**: `<state>/questions/<UTC>-<key>.json`: the summary for the owner and an
  `approval_template` with the bindings.
- **Approval check** (`run --approval`): the file's bindings must equal the local state item by
  item, and every bound object must still be there at its generation (or the one `regen`
  mapped it to with the owner's approval) with its MD5. Then the receipt is uploaded
  (encrypted) and read back, and the stub is written.
- **Freeze check and removal** (heavy.sh, inside the slot, holding the batch lock; `--short`
  only when the payload has at most `limits.short_max_files` files and the citation scan is
  within its limits, V0):
  `recipients.txt` is still the file the attempt was packed for and the working identity opens
  the attempt's encrypted manifest (checked at the approval check too: otherwise the parts may
  open only with the breakglass key); no new entries (Finder's `.DS_Store` and `__pycache__`
  ignored); every entry to remove has the planned lstat; kept files have their hashes; every
  object is there by generation (likewise) with its MD5; the bucket assertions hold; no open
  file, working directory or heavy.sh slot under the batch; citations scanned again (pins
  honoured). Then each file is checked once more with `fstatat` (dev, ino, size, mtime, ctime,
  type) and removed with `unlink` relative to its directory fd; a file that differs is kept
  (see States).
  `offload/deleted.jsonl` is written as it goes (fsync every `limits.fsync_every`), empty
  directories are removed. A crash between an unlink and its log line is recovered on the next
  run (the line is added with `"recovered": true`: the tool removed the file). A file that an
  earlier run kept (`removal_partial`) or that a failed freeze check named after a removal had
  started (`changed_paths`), and that is gone before any later removal has started, was moved
  out by hand: its line has `"moved_out": true` (the tool did not remove it; the cloud holds
  the indexed version, the moved one is wherever it was moved) and is written before the run
  removes anything. Once a later removal has started, such a file that is gone counts as
  recovered, since that removal may have unlinked it.

The deletion set is the intersection of: plan entries packed in V1, the manifest of the same
plan, parts V3-verified by generation, the owner's `delete` choice, minus kept files and pins.

## The approval file

The owner's answer file (named by koine's answer number and stored with the koine project
session's answer files, OD-D472; an approval alone registers no OD-D number under koine's delivery
plan, so its `number` is `-`) holds a block (top level or under `archive_offload`):

```json
{
  "answer_id": "...", "number": "-", "answered_before": "2026-12-11T17:37:27Z",
  "archive_offload": {
    "schema": "casxi.archive-offload.approval.v1",
    "batches": [
      {"batch": "calculator:disk-cleanup/<batch>", "attempt": "<UTC>",
       "plan_sha256": "...", "manifest_sha256": "...",
       "objects": [{"object": "v1/...", "generation": "...", "sha256": "..."}],
       "choice": "delete"}
    ]
  }
}
```

Copy `approval_template` from the question file and set `choice` to `delete`, `keep_local` or
`withdraw`. The objects are every part, the index and the manifest of that attempt. The file's
SHA-256, `answer_id`, `number` and `answered_before` go into the receipt and the stub.

## heavy.sh

Every heavy step runs through the shared lock `heavy.sh` (`paths.heavy`), as a separate inner
command of the same script (`_citations` for `plan` and `audit --citations`, `_plan`, `_pack`,
`_deep`, `_remove`, `_restore`).
The batch lock (a non-blocking `flock` on `<state>/locks/<key>.lock`) is held by the top-level
process and inherited by the inner step (`--internal-lock-fd`); the inner step checks that the
descriptor is that file (dev, ino), that `flock` on it succeeds and that a fresh open of the
file cannot be locked. A leftover inner process keeps the lock, so a new run skips that batch.

- The top-level commands refuse to run when `HEAVY_LEASE` is set: they take slots themselves.
- Exit 125 with `the command was NOT run and no slot is held`: the step did not run and
  nothing changed. Fix what heavy.sh printed and run again; never run a step outside heavy.sh.
- `--short` is used for steps known to end within 15 minutes (the limits above); restores of
  more than `limits.restore_heavy_gib` run without it.

## Restore

- `restore` reads the stub index offline, fetches only the parts it needs, by generation (the
  receipt's, or the one `regen` mapped it to), and
  checks each part's size and MD5 (described) and ciphertext SHA-256 against the receipt.
  Members are unpacked by the tool itself: absolute paths, `..`, and members leaving
  `<batch>/` are refused; files are written to a temporary file on the same volume, hashed
  while written and linked into place only when the hash matches; links are recreated, never
  followed; modes and mtimes (links' too) are set without following links.
- `--dest` may lie below a link (the stable path to the volume is one) but may not be a link
  itself: that is refused before anything is made or a slot is asked for.
- The citation scan reads what is restored below `citations.artifact_globs`
  (`projects/*/artifacts`): a restored text that names a file of its own batch is then a new
  citation, and the next removal of that batch stops after its whole scan. Before a removal
  restore to the default destination, which the scan skips, or remove such a copy first.
- Every placed path is journalled; if a part turns out bad, the placed paths are removed.
- In place, an existing entry that matches the index (type, size, SHA-256, link text) is
  counted as verified and skipped; one that differs stops the restore and is never
  overwritten.
- Reading more than `limits.restore_confirm_gib` of ciphertext needs `--yes-cost` (the cost is
  printed, `limits.retrieval_usd_per_gib`). A case-insensitive destination with index names
  that differ only in case is refused.
- `restore --all --in-place` sets the batch to `restored`; the cloud copy stays and
  `gc-report` never lists it.

## Restored objects

An object the owner restores from soft delete comes back with a new generation and the same
bytes, size, MD5, CRC32C, storage class and metadata (wave 0, item 0.13). The generation
recorded at upload stays the object's identity: the state file, the manifest, the receipt, the
stub, the approval bindings and the deletion set keep it (owner decision OD-D500). `regen`
records the new generation, and every read of the bucket follows the recorded mappings, one
after another for an object restored more than once: the approval check, the freeze check, V3,
V4, `restore`, `where`, `drill`, `audit --remote` and `gc-report`.

`regen --object NAME --old GEN` maps only objects the tool recorded (the attempts in the state
files, a stub's receipt and receipt object, `log/meta-objects.jsonl`,
`log/test-objects.jsonl`); `GEN` is the object's current generation as the tool knows it. It
checks, as the service account, and records nothing if anything differs (the refusal goes to
`log/events.jsonl`; tell the owner):

- `GEN` is not there any more, and the name has a live generation it never had before;
- the live object's size, MD5 and CRC32C equal the recorded ones; its `sha256` metadata and the
  SHA-256 in its name equal the recorded SHA-256 (for a wave-0 test object listed without
  one, its own `sha256` metadata stands for it); a batch object's `attempt` and `plan-sha256`
  metadata are its attempt's; ARCHIVE, not composite;
- then V3 by the new generation: the whole object is read back, and its SHA-256 and length must
  equal the recorded ones. This decides that the bytes are the same.

Who decides (owner decision OD-D499):

- **The owner**, for the current attempt of a batch that is `verified`, `approved` or `stubbed`
  or whose removal was partial, and for a stub's attempt that no state file holds. Without
  `--approval`, `regen` writes `<state>/questions/<UTC>-generation-<key>-<hex>.json` (the
  readings and an `approval_template`), records nothing and exits 3. The owner's answer file
  holds the template's block (below); with `--approval FILE` it must bind the batch, the
  attempt, the object, both generations and the SHA-256 exactly, and its SHA-256, `answer_id`,
  `number` and `answered_before` go into the mapping. For these batches the approval check and
  the freeze check follow approved mappings only.
- **The session**, for `offloaded`, `kept_local` and `restored` batches, closed attempts (their
  objects are for `gc-report`), `_meta` and wave-0 test objects: recorded after the checks; the
  session tells the owner afterwards.
- **Nobody** for an attempt not verified yet (`packed`, `uploaded`): plan again, which closes it
  as abandoned; then its objects are mapped for `gc-report`. Nor for a name that another upload
  took (`name_taken`).

The mappings are only appended: every one to `<state>/log/generations.jsonl`, and one of an
object of a stub's attempt also as a `generation` line to the stub's `offload/events.jsonl`
(those recorded before the stub is written are copied when it is written). `receipt.json`,
`OFFLOADED.md` and the index stay as written, with the generations of the upload (owner
decision OD-D500). A line holds `object`, `old`, `new`, the recorded generation, the SHA-256,
size, MD5 and CRC32C, the V3 time, the tool and the approval (null when the session recorded
it). `gc-report` protects every generation an approved attempt's objects had and prints the
deletes of closed attempts and test objects at their current generation.

```json
{
  "answer_id": "...", "number": "-", "answered_before": "...",
  "archive_offload": {
    "schema": "casxi.archive-offload.generation-approval.v1",
    "objects": [
      {"batch": "calculator:disk-cleanup/<batch>", "attempt": "<UTC>", "object": "v1/...",
       "old_generation": "...", "new_generation": "...", "sha256": "..."}
    ]
  }
}
```

## Failures

- **An object is not there** (approval check, freeze check, `audit --remote`, `restore`):
  nothing is written or removed; the message names the name's live generation, if it has one.
  Tell the owner now: they restore the generation within the 90-day soft-delete period
  (`gcloud storage restore 'gs://<bucket>/<object>#<generation>'`). The restored object comes
  back with a new generation (wave 0, item 0.13), which the tool follows only once `regen` has
  checked it and recorded the mapping ([Restored objects](#restored-objects)); then run again.
  The attempt stays as it is meanwhile (the object is still found by name and its SHA-256,
  [`RECOVERY.md`](RECOVERY.md)).
- **A bucket assertion fails** (soft delete not 90 days, versioning on, per-object retention
  off, default class, IAM differs from `gcs.bucket_iam`): removal stops; the owner puts the
  setting back.
- **`name_taken`, `failed_verify`, `changed`** before the approval: the attempt is void; plan
  again. `gc-report` prints the owner's delete lines for the void objects. After the approval
  they leave the attempt approved ([States](#states)): a changed batch is put back; a failed
  read-back of the receipt is run again and, if it fails again, reported to the owner, as is a
  name taken.
- **A log line is not a JSON object** (the stub's `offload/events.jsonl`, `deleted.jsonl` or
  `pins.jsonl`, or a log under `<state>/log/`): the command stops before it changes anything
  and names the file, the line and the byte it starts at; the tool never repairs a log. A last
  line without its newline was cut off by a crash or a power loss: keep a copy, cut the file
  there and run again ([`RECOVERY.md`](RECOVERY.md#a-half-written-log-line)); any other bad
  line: leave the file and tell the owner. `audit --remote` reports a stub whose
  `offload/events.jsonl` has such a line as a problem and goes on with the others.
- **`audit --remote` is overdue**: the cloud copies are not sealed (owner decision); their
  protection is the upload service account without delete rights, the 90-day soft delete and a
  monthly `audit --remote` (at most `audit.remote_max_days` days apart). `status` and `doctor`
  warn when it is overdue.

## Doctor

`doctor` runs as the session; its bucket checks, like the freeze check and `audit --remote`,
read the bucket settings and IAM policy as the service account, never with the owner's login.
The service account reads them through a custom role that holds only `storage.buckets.get` and
`storage.buckets.getIamPolicy`, bound on this bucket alone (owner decision OD-D476; `DEPLOY.md`,
step 1); that binding is part of `gcs.bucket_iam`. Without it the bucket checks fail closed and
nothing is removed; a binding that is not in `gcs.bucket_iam` (for example one that adds delete
rights) fails them too. The service account cannot read the custom role's definition: the owner
reads it (`gcloud iam roles describe <role id> --project <project>`, printed by `doctor`), and
wave 0, item 0.2, shows that the service account still cannot delete. Principals with delete or
bucket-update rights at project level are read by the owner
(`gcloud projects get-iam-policy <project>`). The service account must have no user-managed
keys.

## Configuration

| table | keys |
| --- | --- |
| `[paths]` | `repository_root`, `volume_link`/`volume_target`/`volume_mount`/`volume_uuid` (checked on every call), `state_dir`, `archives_dir`, `group`, `categories`, `heavy`, `identity` |
| `[gcs]` | `project`, `bucket`, `service_account`, `prefix`, `storage_class`, `soft_delete_seconds`, `retention_field` (the bucket field that shows per-object retention is enabled; empty = the known names), `bucket_iam` (the exact policy, with the custom reader role's binding) |
| `[programs.<name>]` | `path`, `version_regex`, `min`, `below` |
| `[compression]` | `recipients`, `level`, `fast_level`, `compressed_fraction`, `long`, `threads`, `compressed_exts` |
| `[limits]` | part size and members, stub cap, keep-set sizes, free space and headroom, `--short` limits, restore limits, deep sample, upload tries and timeout, `fsync_every`, `crc32c`, `crc32c_probe_mib` (the local file `selftest --remote` times `gcloud storage hash` on) |
| `[eligibility]` | `min_age_days`, `state_recent_days`, `lsof_timeout_s`, `doc_globs`, `result_globs` |
| `[citations]` | where to scan and what to skip (above); `unfetched_repos`, the repositories whose remote is gone (none of `k4_repos`; take one out again if its remote comes back); `min_name_len` and `generic_names` for worktree names |
| `[secrets]` | `name_globs`, `patterns`, `max_text_mib` |
| `[audit]` | `remote_max_days`, `drill_parts` |

Site facts written once at setup live in `<state>/site.toml`: `recipients_sha256`, the SHA-256
of the approved `recipients.txt` (the one the last breakglass drill used). Packing refuses
any other recipients file; the approval check and the freeze check refuse any file other than
the one the attempt was packed for.

State directory (`paths.state_dir`, mode 0700): `bin/` (the installed tool and its `python3`
link), `recipients.txt`, `site.toml`, `state/` (one JSON per batch), `plans/`, `citations/`,
`questions/`, `locks/`,
`log/` (`events.jsonl`, `audit.jsonl`, `drills.jsonl`, `meta-objects.jsonl`,
`test-objects.jsonl`, `generations.jsonl`), `work/` (attempts, temporary files, gcloud tracker
files), `restore/`.

## Bucket layout

`v1/_meta/` holds `RECOVERY-<sha256>.md`, `tool/archive_offload-<sha256>.py` and
`recipients-<sha256>.txt` (content-addressed: the service account cannot replace an object).
Batches are under `v1/<group>/<category>/<batch>/<attempt>/`: `part-NNNN-<sha256>.tar.zst.age`,
`index-…`, `manifest-…`, `receipt-…`. Wave-0 test objects are under `test/<UTC>/`.
[`RECOVERY.md`](RECOVERY.md) explains each object.

## Tests

`tests/` runs locally, not in CI: synthetic batches only, a fake `gcloud`
(`tests/fake_gcloud.py`: create-only, failures exit 1, a wrong `--content-md5` is refused,
reads by `#generation`, the service account has the rights the bucket policy gives it through
the predefined roles and the custom reader role, so it cannot delete, the owner can delete and
restore, and a restored object has a new generation)
and a fake `heavy.sh`; age keys are generated with `age-keygen` inside the test's temporary
directory. `TMPDIR` must be on the Repository volume. The suite took about 15 minutes on a
loaded machine, so it runs through heavy.sh without `--short`, from this directory:

```sh
TMPDIR=<short directory on the Repository volume> \
  <heavy.sh> python3 -I -m unittest discover -s tests -v
```

The tests skip when `zstd`, `age`, `age-keygen`, `bsdtar`, `shasum`, `git` or `lsof` is
missing.
