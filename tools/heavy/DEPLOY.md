# Deploying heavy.sh on the live lock directory

These steps replace the installed `heavy.sh` 2.0.1 by 2.1.0, and are the pattern for later
versions. The lock directory is shared by every running session. Nothing below stops or
signals a running job, and nothing is ever written in place: each live file changes only by
`rename(2)` of a complete file written next to it. Perl reads the whole script when it
starts, so every running 2.0.1 process (wrappers, guardians, waiters already queued) keeps
running 2.0.1 to its end; new calls, also the nested calls of 2.0.1 jobs, run 2.1.0. The
two versions share the lock directory (README.md, "Upgrading from 2.0.1"; test
`t_backfill_upgrade`), so the switch needs no quiet moment.

`heavy.conf` does not change in this upgrade: 2.1.0 reads the same keys (it gives
`short_max_seconds` a second use, as the bound of the backfill), and the installed file is
the one kept in koine. Only `heavy.sh` and `README.md` are replaced.

Run the commands with `/bin/bash` or zsh as written (no backquotes anywhere).

```sh
L=/Volumes/Repository/projects/calculator/artifacts/casxi-cas/locks
S=<koine tools/heavy at the reviewed commit>   # heavy.sh, heavy.conf, README.md, SHA256SUMS, tests/
D=/Volumes/Repository/projects/calculator/artifacts/doc-governance-2026-11-17/koine-03/maint-heavy-short-backfill/deploy   # evidence directory (outside locks/)
E=$D/deploy-$(date -u +%Y%m%dT%H%M%SZ)     # evidence for this deployment
```

## 0. Preconditions

1. The storage volume is mounted and the stable link resolves:
   `test -d "$L" && [ "$(readlink ~/Documents/Repository)" = /Volumes/Repository ]`.
2. The installed files are the expected ones:
   `"$L/heavy.sh" --version` prints `heavy.sh 2.0.1`, and
   `shasum -a 256 "$L/heavy.sh" "$L/heavy.conf" "$L/README.md"` gives
   `3bf86af7a92a3ed31a149c75b2647ad48e889b11c8f93d0031d1ac650b9cc833` (heavy.sh),
   `139f9f72e3f039ee0ed81859ade4b36a5879d687b3b4fe891bf6f7640f638778` (heavy.conf) and
   `672daede28b1c999a490a3a2c019cc0503749a04a7545b318ce6b7dbf41eaa5e` (README.md), the
   checksums koine kept for 2.0.1 (`tests/heavy-2.0.1.sh` is the same `heavy.sh`).
   If `heavy.conf` differs, the policy was changed since: bring that change into koine
   first, and do not replace it here.
3. The files to install are the reviewed ones. `$S/SHA256SUMS`, committed and reviewed
   with them, holds the SHA-256 of `heavy.sh`, `heavy.conf` and `README.md` (compare its
   hashes with the review); check the files against it:

   ```sh
   (cd "$S" && shasum -a 256 -c SHA256SUMS)     # heavy.sh: OK, heavy.conf: OK, README.md: OK; exit 0
   ```

   Any other line or a nonzero exit stops the deployment. A change to any of the three files
   regenerates the checksum file in the same commit
   (`shasum -a 256 heavy.sh heavy.conf README.md > SHA256SUMS` in `tools/heavy/`).
4. `cmp "$S/heavy.conf" "$L/heavy.conf"` reports no difference, and the suite passes on
   exactly that script. The suite is in `$S/tests/` and tests `$S/heavy.sh`, the script
   beside it. It is a heavy job of about five minutes, so it runs through the installed lock
   on the short lane:
   `"$L/heavy.sh" --short /bin/bash "$S/tests/test_heavy.sh"`
   ends with `passed N, failed 0`. Many checks measure timing, and under this machine's usual
   load a full run can fail a few of them; its last line then reads
   `rerun the groups that failed: …/test_heavy.sh t_a t_b`. Rerun those groups the same way
   (`"$L/heavy.sh" --short /bin/bash "$S/tests/test_heavy.sh" t_a t_b`);
   every group must pass, in the full run or in the rerun. The suite runs fake jobs on
   private lock roots under `$S/tests/run/` (ignored by Git) and never touches `$L`: it
   first clears every `HEAVY_*` variable but `HEAVY_TEST_SRC` (the outer `heavy.sh` hands its
   job `HEAVY_LEASE`, `HEAVY_LEASE_DIR` and `HEAVY_SLOTS_HELD`), so none of its calls joins or
   grows the outer lease or takes an option from the caller's environment.
5. The system perl has what heavy.sh needs (2.1.0 needs no other module than 2.0.1):
   `/usr/bin/perl -MJSON::PP -MTime::HiRes -e 1`.
6. None of the staging and rollback names exist yet (do not overwrite anything):
   `ls -ld "$L/heavy.sh.new" "$L/README.md.new" "$L/heavy-2.0.1.sh" "$L/heavy-2.1.0.sh" 2>&1`
   must report all four as missing.
7. Record the state before the switch:

   ```sh
   mkdir -p "$E"
   ls -la "$L" > "$E/locks-before.txt"
   "$L/heavy.sh" --status > "$E/status-before.txt"          # read-only
   ps -Ao pid,ppid,etime,command | grep -E 'locks/heavy|heavy-guard|heavy-lock' | grep -v grep > "$E/processes-before.txt"
   cp "$L/README.md" "$E/README-2.0.1.md"                   # for a rollback
   ```

## 1. Stage (no effect on anyone: nothing reads the `.new` names)

```sh
cp "$S/README.md" "$L/README.md.new" && chmod 0644 "$L/README.md.new"
cp "$S/heavy.sh"  "$L/heavy.sh.new"  && chmod 0755 "$L/heavy.sh.new"
shasum -a 256 "$L/heavy.sh.new" "$L/README.md.new"      # = the hashes in $S/SHA256SUMS
/usr/bin/perl -c "$L/heavy.sh.new"                       # "syntax OK"
# validate the script with the live policy in a private copy (heavy.sh reads heavy.conf next to itself)
mkdir -p "$E/check" && cp "$L/heavy.sh.new" "$E/check/heavy.sh" && cp "$L/heavy.conf" "$E/check/heavy.conf"
"$E/check/heavy.sh" --version                            # heavy.sh 2.1.0
"$E/check/heavy.sh" --check > "$E/check.json" && echo conf-ok
```

## 2. Install README.md

```sh
mv -f "$L/README.md.new" "$L/README.md"          # the usage and log reference that the AGENTS rule links
```

## 3. Switch (one rename)

```sh
ln "$L/heavy.sh" "$L/heavy-2.0.1.sh"         # second name for the 2.0.1 inode = rollback copy
mv -f "$L/heavy.sh.new" "$L/heavy.sh"        # atomic: new calls run 2.1.0 from now on
shasum -a 256 "$L/heavy.sh" "$L/heavy-2.0.1.sh" | tee "$E/switched.txt"
```

Never `cp` onto `heavy.sh`, edit it with an editor, or `>`-redirect into it: every call
reads the file as it starts, and a running wrapper starts its guardian from its own open
descriptor of the file it was started from, so an in-place write would hand both a changed
or half-written script. A rename leaves the old inode to the running wrappers. The same
holds for every later change of `heavy.conf` or `README.md` (write `X.new`, check,
`mv -f`).

## 4. Verify on the live lock without disturbing running jobs

1. Read-only checks:

   ```sh
   "$L/heavy.sh" --version                         # heavy.sh 2.1.0
   "$L/heavy.sh" --status | tee "$E/status-after.txt"
   ```

   The holders and waiters of `status-before.txt` are still there, unchanged; no directory
   was removed.
2. One smoke job, `--short` (it holds the short slot, a normal one as the head when the
   short slot is busy, or, from 2.1.0 on, a free normal slot by backfill when the head of the
   queue waits for more slots than are free, for about 0.1 s; if memory admission defers it,
   `timeout` ends the wait cleanly with exit 124):

   ```sh
   cd "$E" && /opt/homebrew/bin/timeout 120 "$L/heavy.sh" --short --tag deploy-smoke /usr/bin/true; echo "exit $?"
   LOG=$L/log/heavy-$(date -u +%Y-%m).jsonl
   lease=$(grep '"tag":"deploy-smoke"' "$LOG" | tail -n 1 | sed 's/.*"lease":"\(L[0-9]*\)".*/\1/')
   grep "\"lease\":\"$lease\"" "$LOG" | tee "$E/smoke-log.txt"
   ```

   Expect `heavy.sh: slot s1 acquired <time>` (or `slot N` for a normal slot), `exit 0`,
   and the events `enqueue` (with `"tag":"deploy-smoke"`), `admit` and `release` of that
   lease, all with `"v":"2.1.0"`, and no `orphans`. A normal slot taken by backfill shows as
   `"backfill":"L<seq>"` (the head's lease) in `admit` and `release`; either outcome is
   right. While the memory pressure level is above `pressure_max` (2) and other jobs hold
   slots, the smoke job is deferred: `defer` with `"reason":"pressure"` follows `enqueue`,
   then either `admit` and `release`, or, after 120 s, `abandon` with `"signal":"TERM"` and
   `exit 124`. That outcome is expected (memory admission at work), not a failure; repeat
   the smoke job later. A `defer` with `"reason":"backfill-head-front"` or
   `"backfill-head-waited"` is the backfill's protection at work (the smoke job waits as
   2.0.1 would have). Other sessions' events may come between these lines in the log, hence
   the `grep` by lease.
3. Watch the first real 2.1.0 jobs: their events carry `"v":"2.1.0"`; `heavy.sh --status`
   shows their slots as `v2 live L<seq>`, a backfilled one with `[backfill behind L<seq>]`;
   their lease lock files hold `2.1.0`. Backfills are `admit` events with `backfill`
   (`grep '"backfill":"L' "$LOG"`).
4. The 2.0.1 instances finish on their own: their events carry `"v":"2.0.1"` until the last
   one has ended (`ps -Ao pid,etime,command | grep -E 'perl .*locks/heavy|heavy-guard' | grep -v grep`
   lists the running wrappers and guardians; a 2.0.1 one started before the switch, as its
   elapsed time shows, and its lease lock file holds `2.0.1`). A 2.0.1 waiter that is the
   first short ticket behind the head keeps the 2.1.0 short tickets behind it from
   backfilling until it is served (README, "Upgrading from 2.0.1").

## 5. Rollback (at any time)

```sh
ln "$L/heavy.sh" "$L/heavy-2.1.0.sh"                          # keep 2.1.0 reachable for --status
mv -f "$L/heavy-2.0.1.sh" "$L/heavy.sh"                       # new calls run 2.0.1 again (the original inode)
cp "$E/README-2.0.1.md" "$L/README.md.new" && mv -f "$L/README.md.new" "$L/README.md"
```

Running 2.1.0 wrappers and guardians keep running 2.1.0 until their jobs end, under 2.1.0
rules (a backfilled job keeps its normal slot until it ends; 2.1.0 waiters still queued may
backfill until they are admitted); 2.0.1 processes treat those leases as live for as long,
since both judge a lease by its lock, and ignore the `backfill` file in a lease directory.
Leave `state.lock`, `seq`, `queue/`, `leases/`, `state/` and `log/` in place.

## 6. Afterwards

- Keep `heavy-2.0.1.sh` until the last 2.0.1 process has ended (step 4.4) and 2.1.0 has
  run for some days; then remove it (`rm "$L/heavy-2.0.1.sh"` removes a name, not a running
  script).
- Commit the installed `heavy.sh`, `heavy.conf` and `README.md` (with this file and their
  `SHA256SUMS`) to koine `tools/heavy/`, if the review was not already of that
  commit, so that the repository and the lock directory hold the same bytes.
- The lock rule in the project group's `AGENTS.md`
  (`/Volumes/Repository/projects/calculator/AGENTS.md`, section 重任务) links the installed
  README for the details and says that `--short` is only for jobs known to end within about
  15 minutes, never for long ones. 2.1.0 makes that convention carry more: the backfill's
  bound on how long it can delay the head rests on it. Proposed for the owner's decision, in
  one change, not made by this deployment: extend the short-job item with one sentence, that
  a `--short` job may also take a free normal slot the head of the queue cannot use (backfill,
  with the protection of OD-D510), and that one running longer than 15 minutes is logged
  (`short-overrun`) because the others' wait depends on it. No other item changes: the
  queue-jumping item (`--front --need 2`) and the lock-free list stay as they are.
- Tell the active project sessions (of the projects in the
  [project key table](../../docs/governance/metadata.md#项目键表)) once, before and after
  the switch: `--short` jobs may now backfill normal slots that the head of the
  queue cannot use, so short jobs start sooner while a `--need 2` or `--need 3` job waits;
  the head is protected (slots that backfills hold count as its own; no backfill past a
  `--front` head or one that has waited 15 minutes); `--status` marks a backfilled slot; a
  `--short` job running longer than 15 minutes is now logged in any slot. Nobody needs to
  change a command.
- Policy changes: write `$L/heavy.conf.new`, check it in a private copy as in step 1, then
  `mv -f "$L/heavy.conf.new" "$L/heavy.conf"`; waiting jobs pick it up on their next poll. A
  waiting `--need K` job that no longer fits a lowered `slots` exits 125
  (`need-exceeds-slots`) instead of blocking the queue. `short_max_seconds` bounds both the
  short-job convention and the backfill (0 turns backfilling off, and makes every `--short`
  job that runs longer than about a second log `short-overrun`).
