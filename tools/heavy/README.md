# heavy.sh v2

`heavy.sh` runs one heavy command (a build, a test suite, a proof gate, an extraction) while
holding one of a fixed number of machine-wide slots, so that the sessions sharing this
machine do not run more heavy jobs at once than it can take. v2 replaces the 23-line bash
script of 2026-10-17 (`locks/heavy.sh`, SHA-256 `4c5a07a9…6549`, called "v1" below). It is a
single Perl file (`/usr/bin/perl` 5.34 and core modules only) plus its policy file
`heavy.conf`. Both are installed in the lock directory, together with this file
(`README.md`):

```text
/Volumes/Repository/projects/calculator/artifacts/casxi-cas/locks/
~/Documents/Repository/projects/calculator/artifacts/casxi-cas/locks/   (same directory)
```

The three files are kept under version control in casxi-build (`tools/heavy/`, with
`SHA256SUMS`, their checksums; `DEPLOY.md`, the steps that replace the installed files; and
`tests/`, the test suite, see "Tests" below). This file describes version 2.1.0
(`heavy.sh --version`). Development material (it may be removed by a later cleanup;
nothing here depends on it): the design survey
`artifacts/casxi-cas/scratch/check-speed/plan2/u5-heavy-lock.md`.

## Changes in 2.1.0

- **`--short` jobs backfill normal slots the head cannot use.** While the head of the queue
  waits for more normal slots than are free (a `--need 2` or `--need 3` job, also the
  `--front --need 2` check), the first `--short` ticket behind it may take the free ones
  instead of leaving them empty. Protection (owner's decision OD-D510): slots held by
  backfills count as the head's, and no new backfill starts while the head is a `--front`
  ticket or once it has waited `short_max_seconds`; jobs already backfilled run on. See
  "Short lane and backfill".
- **`short-overrun` for every `--short` job**, whatever slot it holds (2.0.1 logged it only
  in a short slot), since the backfill's bound rests on short jobs keeping to that limit.
- **Log and `--status`.** `admit`, `release` and `short-overrun` of a backfilled job carry
  `backfill` (the head's lease); `defer` has the reasons `backfill-head-front` and
  `backfill-head-waited` (the protection at work); `--status` marks a backfilled slot.
- **Nothing else changes**: tickets, leases and slot directories keep their format,
  `heavy.conf` has no new key, and the short lane, memory admission and the v1 rules are as
  before. 2.0.1 and 2.1.0 can run on the lock directory at once (see "Upgrading from
  2.0.1").

## Changes in 2.0.1

- **Processes a job leaves running keep its slots.** The wrapper releases only when its
  job has exited and nothing else holds the job's lease lock any more: a child the job did
  not wait for, or the rest of a process tree whose top was killed by pid (also with
  `kill -9`), keeps the slots until it ends. 2.0.0 released when the job exited. See
  "Leftover processes".
- **Waits for `state.lock` keep their turn and stay responsive.** A busy lock is waited for
  in the lock's own queue, through a short-lived child, instead of by polling, so a release
  under heavy contention no longer waits 5 s (`state-lock-stuck`); TERM/INT/HUP and Ctrl-Z
  act within 0.25 s also while a call waits for the lock; a lease poll waits for it at most
  5 s and leaves that wait when the job ends. See "The state lock".
- **The release and the guardian.** The release begins by removing the lease's `nested`
  file, so a nested call that starts during it no longer runs inline; the wrapper stops its
  guardian only after it has released, and the guardian finishes a release that a
  `kill -9` interrupted. A guardian that saw the lease lock free while its wrapper lived
  stays until the wrapper is gone (in 2.0.0 it could exit and leave the slot to the next
  census when the wrapper was stopped and then killed).
- **Upgrade from 2.0.0.** Both versions can run on the lock directory at once (see
  "Upgrading from 2.0.0").

## Usage

```sh
heavy.sh <command> [args...]                 # long job, normal slot, strict FIFO
heavy.sh --short <command> [args...]         # any job known to end within ~15 min: may also use the short slot, or backfill normal slots the head cannot use
heavy.sh --front <command> [args...]         # only the reviewed, next-to-merge full check
heavy.sh --low <command> [args...]           # run under taskpolicy -c utility
heavy.sh --normal <command> [args...]        # cancel the automatic low priority
heavy.sh --need K <command> [args...]        # hold K normal slots at once
heavy.sh --tag TEXT <command> [args...]      # free text recorded in the log
heavy.sh -- <command starting with -> ...

heavy.sh --status [--json]     # read-only: slots, holders (backfill marked), queue, v1 processes, memory
heavy.sh --reclaim [--json]    # like --status, after removing slots/tickets of dead holders
heavy.sh --check               # parse heavy.conf, print the effective policy (JSON)
heavy.sh --want N [--wait S]   # inside a job: ask for N extra slots, print the grant
heavy.sh --version
```

Options go before the command. Environment equivalents: `HEAVY_CLASS=short`,
`HEAVY_FRONT=1`, `HEAVY_PRIO=low|normal`, `HEAVY_NEED=K`, `HEAVY_TAG=TEXT`; options win.
`HEAVY_SLOTS` is ignored (a warning is printed when it differs from `heavy.conf`).

Typical calls:

```sh
heavy.sh cargo xtask check --slow
heavy.sh cargo xtask formal run --target prime-field        # low priority automatically
heavy.sh lake build Casxi.Spec.Binary64
heavy.sh --short cargo xtask check                          # a check known to end within ~15 min
heavy.sh --front --need 2 cargo xtask check --slow          # the reviewed head about to be merged
nohup heavy.sh cargo xtask check --slow > LOG 2>&1; echo "exit $?" >> LOG
```

What stays as in v1:

- the argv form `heavy.sh <command...>`; the wrapper's process arguments are exactly what was
  typed (`/usr/bin/perl /…/locks/heavy.sh cargo xtask check --slow`), so
  `pgrep -f 'heavy.sh cargo xtask check --slow'` finds it; with options, the pattern must
  contain them as typed (`pgrep -f 'heavy.sh --front cargo xtask'`);
- both path spellings (`/Users/erthoaers/Documents/Repository/…` and `/Volumes/Repository/…`)
  reach the same lock directory, which is found from the script's resolved path;
- stderr gets exactly `heavy.sh: slot N acquired <date -u +%FT%TZ>` when the job starts, one
  line per held slot (`--need K` prints K lines; the short slot prints `slot s1`), and
  nothing else in normal operation (one more line says so when processes the job left
  running keep its slots after it has ended, see "Leftover processes");
- `slot-*/cmd` holds `$PWD: argv` (the caller's logical `$PWD`, so a symlinked spelling is
  kept), `slot-*/pid` the wrapper's pid, `slot-*/since` the UTC start time, so
  `validate/sample-load.sh` and anyone listing `slot-*` keep working;
- the exit status is the command's, `128+n` if it died of signal `n`; works under `nohup`.

What changes: the command must be a program (a file found in `PATH` or given by path). v1
ran `"$@"` inside bash, so a shell builtin or an exported shell function also worked as the
command; v2 runs the program itself and exits 127 for anything else. Shell code goes through
a shell: `heavy.sh bash -c '…'`. (No current caller is affected: every call found starts with
`cargo`, `lake` or a script.)

New exit codes: `127` when the command is not found (checked before queueing, not after the
wait); `125` when heavy.sh itself fails (bad usage, `heavy.conf` missing or invalid, lock
directory unusable, perl unable to load a module, internal error). With `125` from heavy.sh
the command has **not** run and nothing is held: heavy.sh never runs a command without its
slot. The message says so:

```text
heavy.sh: internal error: cannot read …/heavy.conf: No such file or directory
heavy.sh: the command was NOT run and no slot is held (exit 125)
```

`125` normally means heavy.sh's own error, but a command may itself exit 125 (then there is
no such message and the log has a `release` event). Only a perl that cannot start at all (for
example a broken module named in `PERL5OPT`) ends with perl's own status (255) and message;
the command does not run in that case either.

## Policy (heavy.conf)

| Key | Default file | Meaning |
| --- | --- | --- |
| `slots` | 3 | normal slots `slot-1 … slot-N` (v1 used `HEAVY_SLOTS`, default 3) |
| `short_slots` | 1 | extra slots `slot-s1 …` for `--short` jobs (any `--short` job); 0 disables the lane (not the backfill) |
| `short_max_seconds` | 900 | a `--short` job running longer is logged (`short-overrun`), not stopped; once the head of the queue has waited this long, no new backfill starts (0 turns backfilling off, and makes every `--short` job that runs longer than about a second log `short-overrun`) |
| `poll_seconds` | 5 | how often a waiter re-checks (v1: 20 s) |
| `lease_poll_seconds` | 2 | how often a running wrapper serves the want/granted handshake |
| `sample_seconds` | 60 | per-job process-tree RSS and swap-out baseline sampling |
| `pressure_max` | 2 | admit a 2nd+ concurrent slot only while `kern.memorystatus_vm_pressure_level` ≤ this (1 normal, 2 warning, 4 critical) |
| `swap_used_max_mib` | 40960 | … and `vm.swapusage` used ≤ this |
| `swapout_rate_max` | 2000 | … and swap-outs over the last 1–120 s ≤ this many pages/s (16 KiB pages) |
| `v1_starting_grace_seconds` | 60 | see "v1 compatibility" |
| `v1_defer_seconds` | 25 | how long the head leaves a freed normal slot to an older v1 waiter |
| `v1_cache_seconds` | 10 | how long the shared v1 process picture (`state/v1`) may be reused |
| `stalled_polls` | 3 | a waiter that missed this many polls (+1 s) is passed over (16 s) |
| `auto_low` (repeatable) | 2 regexes | argv (joined by spaces) matching one runs at low priority |
| `sysctl`, `vm_stat`, `taskpolicy`, `ps` | system paths | tool paths; only tests change them |

`heavy.conf` is re-read on every decision, so a change applies to jobs already waiting. A file
that does not parse is ignored by running instances (they keep the last good values and log
`conf-error`) and makes new instances exit 125. Replace it only by writing a new file and
`mv -f` over the old one. A waiting `--need K` job whose K no longer fits (after `slots` was
lowered) exits 125 at its next poll (`need-exceeds-slots`), so it never blocks the queue.

## Scheduling

- **Queue.** Every waiter holds a ticket `queue/<seq>`. Normal slots go strictly in ticket
  order: only the head is admitted, and only when it can get all `--need` slots, so a stream
  of 1-slot jobs cannot starve a 3-slot job. `--front` tickets come before all others (FIFO
  among themselves). The one exception is a backfill by a `--short` job: while the head
  waits for more slots than are free, the first short ticket behind it may use them, within
  a bound (see "Short lane and backfill"). Other jobs never backfill: free slots that the
  head cannot use stay free for it unless a short job takes them.
- **Stopped waiters.** Each waiter touches its ticket on every poll. A ticket not touched for
  `stalled_polls × poll_seconds + 1 s` (16 s; a waiter stopped with Ctrl-Z or SIGSTOP) is
  passed over, logged once as `head-stalled` by the waiter that goes first; the stopped
  waiter keeps its ticket and its place, and is admitted in order once it polls again. The
  waiter that judges counts that time up to its own previous poll, not up to now, so a
  stopped waiter is passed over 16–21 s after its last poll, and a pause of every waiter at
  once (a system sleep, a stopped process group, a long wait for `state.lock`) never
  reorders the queue.
- **The state lock.** Every v2 decision, also the release of a finished job, is made under
  `state.lock`, held for milliseconds. A busy lock is waited for in `flock(2)`, which
  serves its waiters in order: a short-lived child (`heavy-lock <lockdir>`) waits in that
  queue on the caller's own open file, so the lock it gets is the caller's. The caller
  stays free meanwhile: TERM/INT/HUP end its wait within 0.25 s (a new call, which holds
  nothing yet, then exits at once), and Ctrl-Z stops it within 0.25 s (it queues again
  after SIGCONT). Ctrl-Z (TSTP), and TTIN/TTOU, cannot stop a process while it holds the
  lock: they are blocked until it is released, then act. Only an explicit `kill -STOP`
  (which cannot be blocked) of a v2 process that holds the lock (for milliseconds), or that
  waits for it when its turn comes, pauses v2 decisions until `kill -CONT`; v1 instances
  are not affected. (A stopped `heavy-lock` child does not: the lock then stays free, and
  the other waiters also try it without queueing every 0.25 s.) Meanwhile a wrapper whose
  job has ended (also one waiting for the lock in a lease poll: it leaves that wait when the
  job ends) and a waiter that gives up wait at most 5 s for the lock, then remove their own
  directories or ticket without it (logged `state-lock-stuck`) and return, so the caller is
  not held and v1 waiters get the slots. A queue of instances that each hold the lock for
  long can also last 5 s (seen only in stress tests that made every `ps` call inside the
  lock take 1.5–2.5 s). Going on without the lock is safe: only the owner removes a
  directory whose lease lock it holds, a census that saw it as held never gives its index
  away, and one that resumes having judged it dead leaves an index that a v1 process took
  meanwhile to that process (it counts as a v1 waiter there).
- **Short lane and backfill.** The short slots are open to every `--short` job, from any
  repository: a job known to end within about 15 minutes (`short_max_seconds`) may say so.
  A `--short` job is in the normal queue like any other, and two more ways are open to it.
  v1 never looks at `slot-s*`.
  - *Short slots.* The first short ticket that the lane can serve (`--need` ≤
    `short_slots`) takes a short slot whenever one is free. A short job takes the short slot
    first, and a normal slot as the head only when no short slot is free, so the normal slot
    stays for the long job behind it.
  - *Backfill.* When the head needs more normal slots than are free, those slots would stay
    empty until enough are free for it. The first short ticket behind the head (in queue
    order; it may need more than one slot) takes them instead when all of these hold: no
    short slot serves it; the free normal slots are enough for all its `--need`, and they
    and the normal slots that backfills already hold are together fewer than the head's
    `--need`; the head is not a `--front` ticket; and the head has waited less than
    `short_max_seconds` since it took its ticket (its `since`; a ticket whose time cannot
    be read counts as having waited that long). When the head can get all its slots
    they are left to it, also while memory admission or an older v1 waiter defers it. Later
    short tickets do not backfill past the first one, even while it cannot use the free
    slots, so a stream of 1-slot short jobs cannot starve a `--short --need 2` one, as in
    the queue itself. A backfill is a normal slot in every other respect: it leaves free
    slots to older v1 waiters for `v1_defer_seconds` and passes memory admission. It is
    logged as `admit` with `backfill` (the head's lease), and `heavy.sh --status` marks the
    slot `[backfill behind L<seq>]`.
  - *The bound.* While the head is a `--front` ticket, or once it has waited
    `short_max_seconds`, no new backfill starts (`defer` with `reason` `backfill-head-front`
    or `backfill-head-waited`); jobs already backfilled run to their end. A short job's
    length is a convention only: one that runs longer than `short_max_seconds` is logged
    (`short-overrun`, for every `--short` job, whatever slot it holds), not stopped. Slots
    that backfills hold count as the head's: no backfill starts once the free normal slots
    and those held by backfills are together enough for the head. So, if short jobs keep to
    the limit, every backfill that keeps a head waiting started before that head would have
    got its slots without backfilling: a head, `--front` or not, gets its slots at most
    `short_max_seconds` (15 min) later than without backfilling, and, as no backfill starts
    once it has waited `short_max_seconds`, the backfills that keep it waiting end within
    2 × `short_max_seconds` of its ticket. A head queued behind an earlier head that
    backfilling delayed starts that much later too, as behind any job that starts late. A
    short job that overruns delays the head by as much as it overruns; memory admission and
    v1 waiters delay a head as before; the backfilled jobs' own memory use counts in the
    head's memory admission; and a head passed over while stopped (see "Stopped waiters") is
    not protected until it polls again.
- **Memory admission.** With nothing held the head is always admitted (background load cannot
  block the machine forever). A second or later concurrent slot (any lane, also a lease's
  extra slot) is deferred while memory pressure, swap used or the swap-out rate exceed the
  limits; each change of reason is logged (`defer`). A rate needs two samples at least 1 s
  apart: running wrappers sample every `sample_seconds` (first one 1 s after start), and a
  waiter without a recent baseline samples again one second later. If the probes fail,
  admission falls back to v1 behaviour (slots only) and says `probe-failed`.
- **Low priority.** `--low`, `HEAVY_PRIO=low`, or an `auto_low` match runs the command as
  `taskpolicy -c utility -- <command>` (same pid). On this machine the utility clamp costs
  nothing when the machine is free and yields almost entirely under contention (survey §3.5;
  `nice` had no effect and `taskpolicy -b` ran 3.4× slower even when idle). The clamp is
  inherited by every child process and fixed for the job's lifetime. Defaults: target-only
  gate runs (`cargo xtask formal run --target …`, also `cargo run -p xtask -- formal run
  --target=…`) and trial extractions where the command itself is `charon` or `aeneas`
  (`charon …`, `/path/aeneas …`, `env VAR=x charon …`; not `cargo build -p charon`). A low
  job still holds its slot.
- **Liveness.** A slot belongs to a lease; the lease is alive while some process holds the
  flock on `leases/<id>.lock`. The wrapper holds it and the job inherits it, and so does
  every process the job starts that keeps its inherited descriptors. The wrapper releases
  the slots when its job has exited, every nested `heavy.sh` call made inside the lease has
  ended, and no other process holds the lease lock any more (see "Leftover processes"). If
  the wrapper is killed, the lease lives on in the same way, as long as any process holds
  the inherited lock: the job, its nested calls, and anything else it left running. No pid
  is trusted for v2 slots, so pid reuse cannot keep or steal a slot.
- **Signals.** While waiting, also for `state.lock`, TERM/INT/HUP leave the queue (exit
  143/130/129). While running, they are forwarded to the job and the wrapper waits for it;
  a HUP ignored by `nohup` stays ignored. While the wrapper waits for a nested call left
  running, they are forwarded to that call; while it waits for other processes the job left
  running, they are not forwarded (their pids are not known) and the wrapper keeps waiting.
  `kill -9` of the wrapper: the job keeps its slot (see the guardian); `kill -9` of the job:
  the wrapper keeps the slots while processes the job left running still hold the lease
  lock, then releases and exits 137.

## Leftover processes

The job inherits the lease lock, and so does every process it starts that keeps its
inherited descriptors: a child it starts in the background and does not wait for, a build
tool's workers, or the rest of a process tree whose top was killed by pid (also with
`kill -9`). Such processes still use the machine, so they keep the job's slots. When the job
has exited and no inline nested call is left, the wrapper checks whether anything else still
holds the lease lock (it takes the lock on a new open file after dropping its own). If so,
it logs `orphans` (or `nested-lost`, below) with the job's status, writes the time into
`leases/L<seq>/orphans` (`--status` then shows
`[job ended; kept by processes it left running since …]` for the slot), prints one line on
stderr:

```text
heavy.sh: the command has ended, but processes it left running still hold lease L000000123; its slots stay held until they end (lsof /…/locks/leases/L000000123.lock lists them)
```

and keeps the slots until no other process holds the lease lock. Then it releases (the
`release` event has `orphans_seconds`) and returns the job's own status. `lsof` on the lease
lock lists the processes that keep it, together with the lease's guardian (listed as
`perl`; `ps` shows it as `heavy-guard …`), which has the file open but does not hold the
lock.

- While it waits, TERM/INT/HUP are not forwarded (the wrapper does not know those pids) and
  the wrapper keeps waiting. Ending the leftover processes ends the wait; `kill -9` of the
  wrapper leaves the slots to the guardian until they end, as for any killed wrapper.
- A nested `heavy.sh` call that a leftover process makes (it holds the inherited lock too)
  runs inline in the lease, as one made by the job would; the release waits for it as well.
- Only an inherited hold counts. A process started with its inherited descriptors closed
  (Python's `subprocess` closes them by default) does not keep the slots, and nothing that a
  job starts on purpose to outlive it (a daemon) should keep the lease lock: such a process
  closes the descriptor open on `$HEAVY_LEASE_DIR.lock` before it detaches. A process that
  keeps it and never ends (also one that is stopped) keeps the slots for as long.

## Nested calls

A `heavy.sh` run by a job inside a live lease (it sees `HEAVY_LEASE` and the lease lock is
held) does not wait for a slot that its own caller holds, which would deadlock when all
slots are full. Each lease has one "unit" per nesting level:

- The first nested call of the job takes the unit and runs inline in the caller's lease
  (logged `nested`); it stays as a small wrapper process around its command, forwards
  signals, applies `--low`/`auto_low`, and exits with the command's status. Other options
  (`--need`, `--short`, `--front`) do not apply to an inline call.
- An inline call lends its unit to its own nested calls (`HEAVY_NESTED=<lease>:<pid>`), so
  sequential nesting at any depth runs inline.
- A second nested call while the unit is busy (two nested calls in parallel) queues for a
  slot of its own like any other job, and also takes the unit, inline, as soon as it is free
  (`nested` with `waited`). So parallel nested calls use real slots when there are any, and
  otherwise run one after the other inside the lease; they never deadlock.
- When the job exits while an inline call it started in the background still runs, the
  wrapper keeps the lease and its slots until that call ends (logged `leftover`; the
  `release` event has `leftover_seconds`), and only then returns, with its own job's status.
  A call that starts after the release has begun is no longer inline and queues normally:
  the release begins by removing `leases/L<seq>/nested`, which an inline call needs (it
  never creates that file).
- An inline call that is killed with `kill -9` cannot clean up, but its command keeps
  running in the lease (it holds the inherited lease lock). Its marker
  `leases/L<seq>/inline.<pid>` is then no longer held. When the job has exited, the wrapper
  treats the orphaned command as any other leftover process (see "Leftover processes"),
  logged `nested-lost` (with the killed calls' pids) instead of `orphans`; the `release`
  event has `nested_lost_seconds` besides `orphans_seconds`. The guardian stays, and takes
  over as usual if the wrapper is killed meanwhile, also after the orphaned command has
  ended. A nested call that was queued for a slot of its own (it holds the inherited lock
  too) can still take the freed unit and run inline, so the two never wait for each other.
- A lease made by heavy.sh 2.0.0 has no `nested` file until its first nested call, and its
  lock file is empty; a nested call creates the file there, as 2.0.0 does (see "Upgrading
  from 2.0.0").

## The guardian

Each running job has one small helper process, shown as
`heavy-guard /dev/fd/N --guard <lockdir> L<seq> <wrapper-pid> <fd>`. It runs the wrapper's own
code (read through the still-open script file, so a later replacement of `heavy.sh` does not
change it), ignores INT and HUP, and is in its own session, so `pkill -f heavy.sh`, a terminal
Ctrl-C or a kill of the process group does not reach it. It acts only when the wrapper is
gone:

1. When the wrapper dies (it sees the end of a pipe only the wrapper holds), it writes its
   own pid into the lease's `slot-*/pid`, so v1 waiters keep seeing a live holder while the
   orphaned job runs, and writes `granted` = 0 (`wrapper-lost`). From then on it returns
   extra slots as the job lowers `want` (`shrink` with `by: guardian`); it never grows the
   lease.
2. When the lease ends with the wrapper gone, it removes the slot directories at once
   (`reclaim` with `by: guardian`), so v1 waiters are not left waiting for a v2 census.
3. When the wrapper is killed during its release (which begins by removing
   `leases/L<seq>/nested`, once nothing else holds the lease lock), it finishes that
   release at once (`reclaim` with `reason: release-interrupted`, or `lease-ended` when it
   saw the lock free first).

In normal operation the wrapper stops its guardian right after it has released its slots.
Until then the guardian stays, also when it finds the lease lock free while the wrapper
lives (once the job's leftover processes have ended, or during the release): the release
is then the wrapper's, and the guardian does it only if the wrapper dies first (also one
that was stopped for a while and then killed).

## Per-phase slots (lease API)

The job sees `HEAVY_LEASE=L<seq>`, `HEAVY_LEASE_DIR=<lockdir>/leases/L<seq>` and
`HEAVY_SLOTS_HELD=<k>`. A job with a parallel phase writes the number of extra slots it uses
or wants into `$HEAVY_LEASE_DIR/want` (atomically: write a temporary file, rename) and starts
a unit on extra worker `j` only while `j <= $(cat $HEAVY_LEASE_DIR/granted)`. Every
`lease_poll_seconds` the wrapper returns surplus slots at once, takes one more when `want` is
higher, nobody waits (no ticket and no v1 waiter), a slot is free and memory admits, and
writes `granted`; while anyone waits, and after the wrapper was killed, `granted` is 0 and
the job lowers `want` as its extra workers finish. Once the job has ended the lease no
longer grows. A lease poll waits for `state.lock` at most 5 s (it tries again at the next
one) and leaves that wait as soon as the job ends. Extras are never awaited (no hold-and-wait
deadlock), never jump the queue, and die with the lease. Shell helper:
`heavy.sh --want N --wait S` prints the grant. Extra slots are ordinary `slot-<i>`
directories, marked by an `extra` file (their `cmd` also ends in ` (extra)`, for readers;
only the file counts).

## v1 compatibility

v1 instances that were started before the switch keep running the old script (bash reads
the old inode), keep polling every 20 s and keep using `slot-1 … slot-3`. v2:

- treats a `slot-<i>` directory without a `lease` file as a v1 holder. It is occupied while
  its pid is alive as v1's own `kill -0` sees it (a pid of another user, such as pid 1 after
  a reboot, is dead) and, once a process picture newer than the directory exists, still a v1
  process (a reused pid is dead: `reclaim` with `why: pid-not-v1`). A directory without a
  `pid` file (v1 between `mkdir` and writing its pid) is occupied until no v1 process is left
  and it is older than `v1_starting_grace_seconds`;
- holds a real `slot-<i>` directory, with `pid`, `cmd` and `since` written as v1 writes them,
  for every normal slot it leases, so v1 waiters see the slot as taken; `mkdir` is the
  exclusive step for both versions;
- makes its slot directories mode `0555` once filled: v1's `rm -rf` of a directory whose pid
  it believes dead fails (`Permission denied`) and leaves it in place; v2 itself makes the
  directory writable before removing it;
- removes a dead directory (v1's or its own) only when no v1 waiter exists. v1 checks a pid
  and deletes afterwards; a v1 waiter between those two steps would delete whatever is at that
  index by then. While a v1 waiter exists, v2 leaves dead directories to v1 (making a dead v2
  directory writable for it, logged `left-to-v1`); v1 reclaims them within its 20 s poll;
- keeps the place of v1 waiters in the queue. A v1 waiter holds no ticket and looks only
  every 20 s, so a v2 head (polling every 5 s) would otherwise take nearly every freed slot
  first. While a v1 waiter that started before the head's ticket exists and is not stopped,
  the head leaves it enough free normal slots, for up to `v1_defer_seconds` (25 s) per freed
  slot (`defer` with `reason: v1-waiter`, then `v1-defer-expired` if the v1 waiter did not
  take it, for example because its `HEAVY_SLOTS` excludes that index). `--front` tickets and
  the short lane do not wait for v1 waiters; a backfill does, as any normal slot.

A v1 instance is a `bash [options] <lockdir>/heavy*.sh …` process: the form the kernel gives
a `#!/bin/bash` script, with option clusters that do not contain `c` (a
`bash -c '…/heavy.sh …; …'` parent is not one). It is a waiter when its pid is in no
`slot-*/pid`. The picture comes from one `ps` call: taken fresh before removing any
directory and by a head that has already waited; otherwise the copy in `state/v1` is reused
for up to `v1_cache_seconds`, so a first-poll admission costs no `ps` (a v1 waiter that
started within those 10 s before such an admission can be missed; after the switch no new v1
waiters appear).

The only double-grant path left is the v1-against-v1 race of the old script, which exists
today and ends with the last v1 instance. One known inconvenience: if both a wrapper and its
guardian are killed (`kill -9` of each, by pid) during the transition, the dead 0555 directory
waits for the next v2 census (any `heavy.sh` call, or `heavy.sh --reclaim`).

## Upgrading from 2.0.1

`heavy.sh` is replaced by a rename (koine `tools/heavy/DEPLOY.md`). Every 2.0.1 process keeps
running 2.0.1 to its end (wrappers, guardians, waiters already queued, which run their jobs
under 2.0.1 rules once admitted); new calls, also the nested calls of 2.0.1 jobs, run 2.1.0.
The format of the lock directory does not change: tickets, leases, slot directories and
`state.lock` are the same, a 2.1.0 lease lock holds `2.1.0`, and a backfilled 2.1.0 lease
has one more file, `leases/L<seq>/backfill`, which 2.0.1 ignores and removes with the lease
like any other. While both run:

- Only 2.1.0 waiters backfill. A 2.1.0 short ticket judges the head by the head's ticket,
  which both versions write the same way (`need`, `rank`, `since`), so a 2.0.1 head is
  protected as a 2.1.0 one is: slots that backfills hold count as its own, and no backfill
  past a `--front` head or one that has waited `short_max_seconds`. The 2.0.1 head is not
  told: it sees those slots held, as it sees any holder, and is admitted once it can get all
  its slots.
- A 2.0.1 short ticket never backfills. While it is the first short ticket behind the head,
  the 2.1.0 short tickets behind it do not backfill either (they keep their order) until it
  is served as before; this lasts only while 2.0.1 waiters queued before the switch remain.
- 2.0.1 waiters count a backfilled slot as an ordinary held normal slot; the `--status` of
  2.0.1 does not mark it.
- Nested calls are unchanged: one inside a 2.1.0 lease runs inline under either version
  (the lease lock is not empty and `nested` exists from admission, as with 2.0.1), and so
  does a 2.1.0 nested call inside a 2.0.1 lease.
- `short-overrun` comes from 2.1.0 short jobs in any slot, from 2.0.1 ones only in a short
  slot; the log carries both versions in `v`.
- After a rollback to 2.0.1 (`DEPLOY.md`, step 5), backfilled jobs keep their slots until
  they end; 2.0.1 treats them as normal holders; 2.1.0 waiters still queued may backfill
  until they are admitted.

## Upgrading from 2.0.0

`heavy.sh` is replaced by a rename (casxi-build `tools/heavy/DEPLOY.md`). Perl reads the
whole script when it starts, so every 2.0.0 process keeps running 2.0.0 to its end:
wrappers, their guardians (which read the old file through their open descriptor), and
waiters already queued, which run their jobs under 2.0.0 rules once admitted. New calls,
also the nested calls of those jobs, run 2.0.1. The two versions share the lock directory
and its format (tickets, leases, slot directories, `state.lock`), so the queue order and the
slot bound hold across them. The differences while both run:

- A 2.0.0 lease releases when its job exits, as before (no wait for leftover processes),
  and its release does not remove `nested`.
- A 2.0.0 lease creates `leases/L<seq>/nested` only at its first nested call, and its lock
  file is empty, while 2.0.1 creates `nested` at admission and writes its version into the
  lock file. A 2.0.1 nested call inside a 2.0.0 lease creates `nested`, as 2.0.0 does, so
  it still runs inline (without that it would queue for a slot its own caller holds).
- The log carries both versions in `v`.

## Files in the lock directory

| Path | Writer | Content |
| --- | --- | --- |
| `heavy.sh`, `heavy.conf`, `README.md` | maintainer (rename only) | script, policy, this file |
| `state.lock` | all v2 instances | empty; `flock` held briefly around each state change |
| `seq` | v2 | last ticket number |
| `queue/<seq>` | waiter | JSON ticket: seq, rank (0 = front), need, class, prio, pid, since, cmd, tag; mtime = last poll |
| `leases/L<seq>.lock` | wrapper (+ job) | the version of heavy.sh that made the lease (empty for 2.0.0); flocked while the lease lives |
| `leases/L<seq>/want`, `granted` | job / wrapper | lease API |
| `leases/L<seq>/nested`, `unit.<level>`, `inline.<pid>` | nested calls / wrapper | locks of inline nested calls (`nested` exists from admission until the release begins; `inline.<pid>` holds the call's command, no longer held once that call was killed) |
| `leases/L<seq>/orphans` | wrapper | UTC time since which the job has ended and processes it left running keep the slots |
| `leases/L<seq>/backfill` | wrapper | a `--short` job admitted by backfill: the lease of the head whose slots it uses (2.1.0); later short tickets count the lease's normal slots as the head's |
| `slot-<i>/`, `slot-s<i>/` | holder | `lease` (v2 only), `pid`, `cmd`, `since`, `extra` (an extra slot of the lease API only); mode 0555 for v2 |
| `state/mem` | v2 | JSON list of recent `{t, swapouts}` samples (swap-out baseline) |
| `state/v1` | v2 | JSON `{t, procs}`: the last v1 process picture (pid, start, state, strict) |
| `log/heavy-YYYY-MM.jsonl` | v2 | event log, below |

## Event log

`log/heavy-YYYY-MM.jsonl` (UTC month), one JSON object per line, appended with a single
`write(2)` under `O_APPEND` (lines from concurrent writers do not interleave), mode 0644, no
rotation beyond the monthly file. `cmd` is `"$PWD: argv"` cut at 2,000 characters. Every
line has:

| Field | Meaning |
| --- | --- |
| `ts` | UTC time with milliseconds, `2026-10-27T11:24:46.439Z` |
| `event` | event name, below |
| `pid` | pid of the process that wrote the line (wrapper, guardian, nested call or a census) |
| `v` | heavy.sh version, `2.1.0` (`2.0.1` from processes that started before the upgrade) |
| `lease` | `L<seq>` (most events) |

| Event | Written when | Further fields |
| --- | --- | --- |
| `enqueue` | a waiter takes its ticket | `need`, `class` (normal/short), `prio` (low/normal), `front` (bool), `tag`, `cmd`, `nested_in` (lease, for a nested call that queues) |
| `admit` | slots granted | `slots` (`["1"]`, `["s1"]`, `["1","2"]`), `lane`, `prio`, `waited` (s), `memory` (idle/ok/probe-failed), `mem` (sample: `t`, `pressure`, `swap_used_mib`, `swapouts`, `swapout_rate`), `occupied_before`, `cmd`; for a backfill (lane normal) also `backfill` (the head's lease), `head_need`, `head_waited` (s) |
| `defer` | the head may not take its slot yet, or a short job may not backfill (on each change of reason) | `reason` (pressure/swap-used/swap-rate/swap-rate-unknown with `mem`; v1-waiter with `v1_waiters`; backfill-head-front/backfill-head-waited, the protection, with `head`, `head_need`, `head_waited` (s), `free_normal`), `occupied` |
| `v1-defer-expired` | the head stops waiting for an older v1 waiter | `v1_waiters`, `seconds` |
| `head-stalled` | a waiter passes a stopped one | `stalled` (its seq), `stalled_pid`, `idle` (s) |
| `need-exceeds-slots` | a waiter's `--need` no longer fits `heavy.conf` (it exits 125) | `need`, `slots`, `short_slots`, `waited` |
| `admit-retry` | a v1 instance took an index between census and `mkdir` | `wanted` |
| `abandon` | a waiter left on a signal | `signal`, `waited` or `after`; a call that left while waiting for `state.lock` to enqueue has no `lease` and `phase: enqueue` |
| `nested` | a nested call runs inline | `lease` (the caller's), `level`, `prio`, `cmd`, `waited` (if it queued first) |
| `leftover` | the job ended while an inline nested call still runs | `inline` (pids), `status` |
| `orphans` | the job ended and processes it left running still hold the lease lock: the wrapper keeps the slots until none does | `status` |
| `nested-lost` | the same, and an inline nested call had been killed (`kill -9`), so its command may be among them (logged instead of `orphans`) | `inline` (pids of the killed calls), `status` |
| `release` | the job ended and the wrapper released | `slots`, `status` (exit code, 128+n for signals), `signal` (forwarded, if any), `seconds` (the job's run time), `peak_tree_rss_kib`, `prio`, `lane`, `backfill` (if admitted by backfill), `leftover_seconds` (if it waited for a nested call), `orphans_seconds` (if it waited for leftover processes, after `orphans` or `nested-lost`), `nested_lost_seconds` (after `nested-lost`) |
| `grow` / `shrink` | a lease took / returned an extra slot | `slot`, `held`, `memory` (grow); `by: guardian` (shrink after the wrapper died) |
| `short-overrun` | a `--short` job passed `short_max_seconds`, in any slot (2.0.1: only in a short slot) | `seconds`, `limit`, `lane`, `backfill` (if admitted by backfill) |
| `wrapper-lost` | the guardian saw its wrapper die | `wrapper_pid`, `slots` (pid files rewritten) |
| `reclaim` | a dead holder's slots were removed | census: `slot`, `kind` (v1/v2), `holder_pid`, `since`, `cmd`, `why` (pid-not-v1, if so), `by: census`; guardian: `slots`, `left_to_v1`, `reason` (wrapper-lost/lease-ended/release-interrupted), `by: guardian`. When a lease's last holder ends, a waiter's census may come before its guardian |
| `left-to-v1` | a dead v2 directory was made writable for a v1 waiter | `slot`, `holder_pid`, `v1_waiters` |
| `reclaim-ticket` | a dead waiter's ticket was removed | `ticket` |
| `ignored-env` | `HEAVY_SLOTS` differed from `heavy.conf` | `heavy_slots`, `cmd` |
| `conf-error` | `heavy.conf` did not parse | `error` |
| `guardian-missing` / `guardian-lost` | the guardian could not start / exited while its wrapper lived | `error` / `guardian_pid`, `status` |
| `state-lock-stuck` | a release (or a waiter giving up) waited 5 s for `state.lock` (a process stopped inside it, or a long queue of slow holders) and removed its own directories or ticket without it | `lease`, `phase`, `seconds` |
| `internal-error` | heavy.sh caught an error | `error`, `phase` |

Example (one job, 3 lines; values illustrative, `cmd` shortened):

```json
{"class":"normal","cmd":"/Users/…/worktrees/casxi-cas/wave7: cargo xtask formal run --target prime-field","event":"enqueue","front":false,"lease":"L000000041","need":1,"pid":57388,"prio":"low","tag":null,"ts":"2026-10-27T11:24:46.439Z","v":"2.1.0"}
{"cmd":"…","event":"admit","lane":"normal","lease":"L000000041","mem":{"pressure":1,"swap_used_mib":3683,"swapout_rate":0,"swapouts":58895,"t":1793100286.44},"memory":"ok","occupied_before":2,"pid":57388,"prio":"low","slots":["3"],"ts":"2026-10-27T11:24:46.443Z","v":"2.1.0","waited":0}
{"event":"release","lane":"normal","lease":"L000000041","peak_tree_rss_kib":2843120,"pid":57388,"prio":"low","seconds":1980.4,"signal":null,"slots":["3"],"status":0,"ts":"2026-10-27T11:57:46.900Z","v":"2.1.0"}
```

`artifacts/casxi-cas/scratch/check-speed/plan2/scripts/u5/heavy_log_report.py LOGDIR
[--window START END] [--leases]` summarises the log (per-lease wait, run time, slots,
priority, status, peak RSS; time-weighted held slots; deferrals).

## Costs

`tests/bench_latency.sh 20` (real probes, the `heavy.conf` of that time, 2026-10-27 while
other sessions kept the load average at 74–75 on 10 cores; the outputs are in
`artifacts/casxi-cas/scratch/check-speed/heavy-v2/tests/run/`, `bench.out`). "Added" is wall
time minus the job's own run time; the same one-line perl job run directly took 13 ms. The
bench raises the three memory limits out of reach (the probes still run), so that real
memory pressure measures their cost rather than a deferral; a re-run on 2.0.0 (load 22–27,
pressure level 2; `bench-r3.out`) gave lower figures everywhere, release 3 / 6 ms and no
baseline 1161 / 1241 ms, and one with the queued wait for `state.lock` of 2.0.1 (load
54–60, pressure level 2; `bench-r4.out`) gave idle 81 / 152 ms, release 4 / 19 ms and no
baseline 1178 / 1195 ms. (2.0.1 adds one open and one `flock` of the lease lock to each
release, a few microseconds; 2.1.0 adds, for a `--short` waiter behind the head while a
normal slot is free, one look at the queue it already holds and one date parse per poll;
the bench was re-run for neither.) A release takes
`state.lock` at the first try when it is free; when it is busy it waits in the lock's
queue, in its turn like every other instance (one `heavy-lock` child, about 3 ms to fork),
and goes on without it after 5 s (`state-lock-stuck`).

| Scenario (free slot) | added, median / max (ms) | where it goes |
| --- | --- | --- |
| nothing else held | 81 / 133 | perl start 51, decision 6 (max 60: the one `ps` when the shared v1 picture expires), fork+exec 14, release 5 |
| beside a v2 holder (memory probes) | 98 / 1194 | decision 20; the max is a run without a swap-out baseline yet |
| with `--front --tag` | 92 / 170 | options cost nothing extra |
| `--low` | 205 / 557 | launch 102 / 472: `taskpolicy` exec, then the job starts under the utility clamp, which yields at this load |
| v1 picture never reused (`v1_cache_seconds = 0`: one `ps` per admission) | 149 / 274 | decision 73 / 213 |
| a dead directory left to a v1 waiter (fresh `ps` per census; deferral expiring at once) | 140 / 192 | decision 76 / 128 |
| no swap-out baseline | 1167 / 1200 | one extra sample a second later |

Worst case per acquisition with a free slot: about 1.2 s, only for a second concurrent job
when no swap-out sample at least 1 s old exists (the first second after the previous job
started, or after a baseline gap); otherwise under 0.3 s at this load (0.56 s for `--low`,
whose job starts clamped). Not counted as overhead are the waits that are policy: memory
deferrals, and during the transition up to `v1_defer_seconds` (25 s) per freed slot while an
older v1 waiter exists. When all slots are busy, the head waiter notices a freed slot within
`poll_seconds` (5 s; v1: 20 s). Each running job adds one idle guardian process and, every
`sample_seconds`, one `ps` plus one `sysctl` and one `vm_stat`. The v1 picture costs at most
one `ps` per `v1_cache_seconds` for first-poll admissions, and one per poll for a head that
has waited and is about to take a slot.

## Tests

The suite is in casxi-build `tools/heavy/tests/` and tests the `heavy.sh` beside that
directory. It is a heavy job of about five minutes, so it runs through the installed lock on
the short lane, from the root of a casxi-build checkout:

```sh
L=/Volumes/Repository/projects/calculator/artifacts/casxi-cas/locks
"$L/heavy.sh" --short /bin/bash tools/heavy/tests/test_heavy.sh            # every group
"$L/heavy.sh" --short /bin/bash tools/heavy/tests/test_heavy.sh t_a t_b    # only these groups
```

A passing run ends with `passed N, failed 0 in S s` and exits 0 (the groups are listed in
`ALL` at the end of `tests/test_heavy.sh`). Everything runs against private lock roots
under `tests/run/` (ignored by Git) with fake jobs; nothing touches the live lock directory,
and the suite first clears every `HEAVY_` variable but `HEAVY_TEST_SRC`, so that none of its
calls joins or grows the outer lease or takes an option from the caller's environment.
`tests/v1-heavy.sh` is a byte copy of the v1 script, and `tests/heavy-2.0.0.sh` and
`tests/heavy-2.0.1.sh` are byte copies of heavy.sh 2.0.0 and 2.0.1 (all three SHA-256
checked), which the interoperation and upgrade tests run beside this version on the same
lock directory (`t_upgrade` for 2.0.0, `t_backfill_upgrade` for 2.0.1); the backfill
groups are `t_backfill`, `t_backfill_guard`, `t_backfill_chain`, `t_backfill_edges` and
`t_backfill_upgrade`.
`tests/sample-load.sh` is a load sampler written for v1 that reads the slot directories,
which one of them runs on a v2 slot. Many checks
measure timing, so on a heavily loaded machine one can fail now and then; the last line then
names the groups to rerun (`rerun the groups that failed: …/test_heavy.sh t_a t_b`), and
every group must pass, in the full run or in a rerun. `HEAVY_TEST_SRC=<file>` runs the
suite on another copy of the script (a reviewed one, to see that a regression test fails
there). `tests/jobctl.pl` starts a waiter in a process group of its own inside a new
session, so that TSTP acts on it without a terminal; `tests/detach.pl` runs a command with
the inherited lease lock closed. `tests/bench_latency.sh [RUNS]` measures the added latency
per phase (also under the lock, on a private root under `tests/run/bench/`).
