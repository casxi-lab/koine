"""How long a change takes from the wake of the resident pusher to the new bundle in work/data (koine/0.4/A00/T02 D3).

    python3 measure_wake.py --work <new directory> --out <rows.tsv> [--seed 1] [--rounds 5] [--generator <commit>]

It runs the pusher of this checkout (atlas_pusher/resident.py) with a state directory, a server and a token of its own under
`--work`, which must be on a mounted volume (the Repository one) with room for clones of all repositories, and whose path must
be short enough for a socket in it (macOS: 104 bytes); the installed pusher and its state are not touched. The generator is
atlas at `--generator` (this checkout's HEAD), fetched from the checkout's origin.

The changes are the counted rows of koine's progress/data/koine-0.4/a00-t02-cases.tsv, each `--rounds` times, in an order
the seed gives. They are commits made in the mirrors before the first is measured, one chain from the main that was fetched
(ci/wake-cases.ts): a change, the merge that takes it back, the next change. So each reading is of one change, from the same
files, and every main is ahead of the last one, as a real one is: none makes the generator read everything (`history`). The
merges that take a change back are read in the same way and not counted.

For each: leave the pusher alone for `--gap` seconds, wait until the lock is free again and memory is not shorter than
`--pressure` says (macOS's level: 1 not short, 2 short, 4 very; until then it waits, and says so), note the load, the pressure
and the swap in use, wake the pusher through its socket, and take the time from before the call to the moment the bundle is in
place. In between the pusher fetches from GitHub, as always; then the mirrors' `main` is put at the commit of the change, and
`ledger` back at the export of the start. There are no looks, uploads (after the first bundle), reviews and daily starts
meanwhile, and a bundle with errors counts (a change may break a link), with their number in its row.

Two things make the times shorter than those of the installed pusher. Without a gap two wakes are some ten seconds apart, so
the generator's memory is still there; between two merges are minutes, in which macOS may put it away when memory is short,
and it is read back first. `--gap 300` shows what that takes. And the fetch asks GitHub, but mostly finds nothing new there, as
the commits are made here: what a real one downloads and unpacks is not in the times.

Prints the 50th and the 95th percentile (nearest rank: of 40, the 20th and the 38th) and the median of each change. It runs at
Nice 10, as launchd runs the pusher. On the shared Mac it is a heavy task: run it through heavy.sh.
"""

import argparse
import contextlib
import math
import os
import random
import secrets
import socket
import statistics
import subprocess
import sys
import threading
import time
from pathlib import Path

from atlas_pusher.pusher import CHECKOUT, Pusher
from atlas_pusher.resident import KOINE, Resident, memory_pressure
from atlas_server.server import Site, make_servers
from atlas_server.store import Store

CASES = "progress/data/koine-0.4/a00-t02-cases.tsv"
COLUMNS = ["n", "case", "commit", "seconds", "mode", "fetch_s", "read_s", "write_s", "errors", "load", "pressure", "swap_mb"]
NEVER = 10**9  # seconds


def order(table, rounds, seed):
    """The counted cases of the table (its text), each `rounds` times, in the order of the seed."""
    head, *rows = [line.split("\t") for line in table.splitlines() if line]
    names = [row[head.index("case")] for row in rows if row[head.index("counted")] == "是"] * rounds
    random.Random(seed).shuffle(names)
    return names


def rank(values, percent):
    """The nearest-rank percentile."""
    return sorted(values)[math.ceil(len(values) * percent / 100) - 1]


def summary(rows):
    """What is printed of the (case, seconds) of the rows."""
    seconds = [s for _, s in rows]
    cases = sorted({c for c, _ in rows})
    return [f"n {len(rows)}", f"p50 {rank(seconds, 50):.2f} s", f"p95 {rank(seconds, 95):.2f} s", f"max {max(seconds):.2f} s",
            *(f"median {c} {statistics.median(s for d, s in rows if d == c):.2f} s" for c in cases)]


def swap_used():
    """Megabytes of swap in use (macOS), or -1."""
    with contextlib.suppress(OSError, ValueError, IndexError, subprocess.SubprocessError):
        out = subprocess.run(["/usr/sbin/sysctl", "-n", "vm.swapusage"], capture_output=True, text=True, timeout=10).stdout
        return round(float(out.split("used = ")[1].split("M")[0]))
    return -1


class Measured(Pusher):
    """Fetches from GitHub as the pusher does, then puts the mirrors where the measurement wants them."""
    pins, tip, placed, over = {}, None, 0.0, False

    def volume_mounted(self):
        return not self.over and super().volume_mounted()

    def sync_mirrors(self, heads, only=None):
        got = super().sync_mirrors(heads, only)
        if not self.pins:
            self.pins, self.tip = got, super().mirror_ledger()
        for key in self.pins if only is None else only & self.pins.keys():
            self.git("update-ref", "refs/remotes/origin/main", self.pins[key], cwd=self.state / "repos" / key)
        if self.tip and (only is None or KOINE in only):
            self.git("update-ref", "refs/remotes/origin/ledger", self.tip, cwd=self.state / "repos" / KOINE)
        return dict(self.pins)

    def put_in_place(self, new):
        data = super().put_in_place(new)
        self.placed = time.monotonic()
        return data


class Driver(Resident):
    LOOK = LOOK_ALL = UPLOAD_EVERY = RENEW_EVERY = RENEW_BY = NEVER

    def __init__(self, pusher, args, out):
        super().__init__(pusher, wait=self.go_on)
        self.args, self.rows, self.out, self.errors, self.fetch = args, [], out, 0, 0
        self.script = self.measure()

    def review_wanted(self):
        return False

    def judge(self, errors):
        self.errors = len(errors)

    def between(self, every):
        return NEVER  # whatever the server says: it is the bundle that is waited for

    def make(self, what, since, took):
        self.fetch = took
        super().make(what, since, took)

    def go_on(self, seconds):
        """The pusher waits: on with the measurement until that waits for the pusher."""
        if self.failed:
            raise RuntimeError("the pusher failed (above); nothing more is measured")
        if next(self.script, "over") == "over":
            self.p.over = True
        else:
            self.bell.wait(seconds)

    def measure(self):
        """The measurement; it yields whenever the pusher has to do something, or time to pass."""
        p = self.p
        while self.made is None or self.pending:
            yield
        if self.answer is None:
            raise RuntimeError(f"atlas {self.at.generator[:12]} has no {self.serve}")
        names = order(p.git("show", f"{p.pins[KOINE]}:{CASES}", cwd=p.state / "repos" / KOINE), self.args.rounds, self.args.seed)
        p.log(f"making {len(names)} changes, each {self.args.gap:g} s or more after the last bundle")
        lines = p.run_cmd([str(self.at.atlas / "node_modules" / ".bin" / "tsx"), "ci/wake-cases.ts", str(p.state / "index"), *names],
                          cwd=self.at.atlas, env={"CASXI_REPOS": str(p.state / "repos")}).splitlines()
        print("\t".join(COLUMNS), file=self.out, flush=True)
        for n, line in enumerate(lines, 1):
            case, key, commit, undo = line.split("\t")
            until = self.clock() + self.args.gap
            while self.clock() < until:
                yield
            yield from self.quiet()
            before = [f"{os.getloadavg()[0]:.1f}", self.pressure(), swap_used()]
            seconds = yield from self.change(key, commit)
            a = self.answer
            row = [n, case, commit[:8], f"{seconds:.2f}", a["mode"], f"{self.fetch:.2f}", f"{a['ms'] / 1000:.2f}", f"{a['write'] / 1000:.2f}", self.errors, *before]
            print("\t".join(map(str, row)), file=self.out, flush=True)
            self.rows.append((case, seconds))
            yield from self.quiet()
            yield from self.change(key, undo)

    def quiet(self):
        """Until the lock is free again and memory is not shorter than it may be."""
        said = False
        while self.clock() < self.free_at or self.pressure() > self.args.pressure:
            if self.clock() >= self.free_at and not said:
                self.p.log(f"waiting: the memory pressure is above {self.args.pressure}")
                said = True
            yield

    def change(self, key, commit):
        """Put the repository at `commit`, wake the pusher, and give the seconds until the bundle is in place."""
        self.p.pins[key], last = commit, self.made
        name = self.p.sources[key].rsplit("/", 1)[-1].removesuffix(".git")
        began = time.monotonic()
        with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as s:
            s.connect(str(self.bell.path))
            s.sendall(f"{name}\n".encode())
        while self.made is last:
            yield
        return self.p.placed - began


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0], epilog="What it does is in the head of the file.")
    ap.add_argument("--work", required=True, type=Path, help="a new directory on a mounted volume, for all it writes")
    ap.add_argument("--out", required=True, type=Path, help="the rows, as TSV")
    ap.add_argument("--seed", type=int, default=1)
    ap.add_argument("--rounds", type=int, default=5)
    ap.add_argument("--pressure", type=int, choices=(1, 2, 4), default=1, help="the highest memory pressure to measure at")
    ap.add_argument("--gap", type=float, default=0, help="seconds to leave the pusher alone before each change")
    ap.add_argument("--generator", help="the atlas commit that generates (default: this checkout's HEAD)")
    args = ap.parse_args(argv)
    work = args.work.resolve()
    work.mkdir(parents=True)
    if memory_pressure() > args.pressure:
        print(f"the memory pressure is above {args.pressure}: the changes wait until it is not", file=sys.stderr)
    os.nice(max(0, 10 - os.nice(0)))
    token = work / "token"
    token.touch(mode=0o600)
    token.write_text(secrets.token_hex(24))
    (work / "site").mkdir()
    (work / "site" / "index.html").write_text("<!doctype html><title>measure</title>")
    head = args.generator or subprocess.run(["git", "rev-parse", "HEAD"], cwd=CHECKOUT, check=True, capture_output=True, text=True).stdout.strip()
    servers = make_servers(Site(work / "site"), Store(work / "server"), token.read_text(), head, port=0, upload_port=0, log=lambda _line: None)
    for s in servers:
        threading.Thread(target=s.serve_forever, daemon=True).start()
    p = Measured(server=f"http://127.0.0.1:{servers[1].server_port}", state=work / "state", root=work,
                 env={**os.environ, "ATLAS_TOKEN_FILE": str(token)})
    try:
        with open(args.out, "w") as out:
            driver = Driver(p, args, out)
            code = driver.run()
    finally:
        for s in servers:
            s.shutdown()
            s.server_close()
    if driver.rows:
        print("\n".join(summary(driver.rows)))
    return code


if __name__ == "__main__":
    sys.exit(main())
