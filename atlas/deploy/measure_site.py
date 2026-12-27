"""How long a merge takes from GitHub's delivery to a page that is open (koine/0.4/A00/T03 D5).

    npm ci && npm run build                                       # in atlas/; and `npx playwright install chromium`
    python3 measure_site.py --work <new directory> --out <rows.tsv> [--count 30] [--seed 1]

It runs, on this machine, a server with a hooks port, the pusher of this checkout that stays, its generator, and headless
Chromium with the board page open (ci/watch-board.ts), all with ports, directories and secrets of their own. `--work` has room for
clones of all repositories, on the shared Mac on its volume, and a path short enough for a socket in it (macOS: 104 bytes).
The installed pusher and its state are not touched. The generator is atlas at `--generator` (this checkout's HEAD), fetched
from the checkout's origin.

What is replayed are the last `--count` merges on koine's main, or on the first-parent chain of `--rev`, oldest first; the list
is in <rows>-merges.tsv before the first is. The site begins with the bundle of the commit before them. For each merge: some
seconds after the page showed the last one (1 to 15, from the seed), its push is delivered to the hooks port, signed as GitHub
does. The server tells the pusher that waits there, which fetches from GitHub, as always; then the mirror's main is put at the
merge, as measure_wake.py does it, and the `ledger` branch stays at the export of the start. The pusher makes the bundle, checks,
packs and uploads it, the page is told of it and goes over to it. The time ends when the page's top bar names the merge.

Every merge counts, also one for which the generator reads everything, and a bundle with errors does. What is not in the times:
the way from the merge to the delivery, which is GitHub's; waiting for an update that is under way, as each begins when the last
one is over; what a real fetch downloads, as the merges are in the mirror already; the looks by the clock, the ledger's review
and the daily reading of everything, which there are none of here; and memory that was given away: the generator's is still in
place some seconds after a bundle, where minutes pass between two merges on main and what was swapped out is read back first.
How far apart the merges really were is printed. The first is delivered once the lock is free after the start, in which
everything is read; where everything is read later on, that and what is waited for after it count. With `--image` the server is
that image in a container with half a processor and 512 MiB (measure_upload.py), so that the upload and the switch are timed there.

The parts of the way: wake, from just before the delivery to the start of the fetch, with the seconds the pusher leaves the lock
free after its last turn; fetch; make, until the bundle is in place; pack, until the first request with files is sent: the check
of the bundle and its patches; upload, until the answer that the last one is current; page, until the top bar names the merge.
Prints for the whole and for each part the 50th and the 95th percentile (nearest rank: of 30, the 15th and the 29th),
and what the machine is. `--sources` leaves out repositories that cannot be read here. On a shared machine it is a heavy task.
"""

import argparse
import hmac
import json
import os
import platform
import random
import re
import secrets
import subprocess
import sys
import threading
import time
import urllib.request
import uuid
from pathlib import Path

from atlas_pusher.pusher import CHECKOUT, SOURCES
from atlas_pusher.resident import KOINE, Resident, memory_pressure
from measure_upload import Container, healthy
from measure_wake import Driver, Measured, rank, swap_used

REPO = "casxi-lab/koine"
MAIN = "refs/remotes/origin/main"
GAP = 1, 15  # seconds
LIMIT = 3600  # seconds for one merge
PARTS = ["wake_s", "fetch_s", "make_s", "pack_s", "upload_s", "page_s"]
COLUMNS = ["n", "commit", "seconds", *PARTS, "mode", "errors", "load", "pressure", "swap_mb"]


class Local:
    """The server of this checkout, in a process of its own."""

    def __init__(self, site, data, token, secret, commit):
        self.process = subprocess.Popen(
            [sys.executable, "-m", "atlas_server", "serve", "--site", str(site), "--data", str(data), "--port", "0", "--upload-port", "0", "--hooks-port", "0",
             "--token-file", str(token), "--hooks-secret-file", str(secret), "--hooks-repos", REPO, "--commit", commit],
            cwd=Path(__file__).parent, stderr=subprocess.PIPE, text=True)
        for line in self.process.stderr:
            ports = re.search(r"pages on (\S+), upload on (\S+), .* hooks on (\S+), ", line)
            if ports:
                self.pages, self.upload, self.hooks = (f"http://{at}" for at in ports.groups())
                break
            print(line, end="", file=sys.stderr)
        else:
            raise RuntimeError("the server did not start (above)")
        threading.Thread(target=self.process.stderr.read, daemon=True).start()  # what it says of each request, or it would wait

    def end(self):
        self.process.terminate()
        self.process.wait()


class Board:
    """The open page: when it first named each commit."""

    def __init__(self):
        self.process = subprocess.Popen([str(CHECKOUT / "node_modules" / ".bin" / "tsx"), "ci/watch-board.ts"], cwd=CHECKOUT,
                                        stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        self.seen = {}
        threading.Thread(target=self.read, daemon=True).start()

    def open(self, address):
        print(address, file=self.process.stdin, flush=True)

    def read(self):
        for line in self.process.stdout:
            at, commit = line.split()
            self.seen.setdefault(commit, int(at) / 1000)

    def named(self, commit):
        """The time, or None. The page shortens a commit."""
        if self.process.poll() is not None:
            raise RuntimeError("the page is gone (above)")
        return next((at for short, at in self.seen.items() if commit.startswith(short)), None)

    def end(self):
        self.process.stdin.close()
        self.process.wait()


class Replayed(Measured):
    """The mirror of koine begins at the commit before the merges; and it is noted when each part of the way began and ended."""
    count, rev, merges = 0, None, None

    def volume_mounted(self):
        return not self.over  # wherever the directory is: a runner has no such volume

    def sync_mirrors(self, heads, only=None):
        self.at = {"fetch": time.time()}
        got = super().sync_mirrors(heads, only)
        if self.merges is None:
            koine = self.state / "repos" / KOINE
            log = self.git("log", "--first-parent", "--min-parents=2", f"--max-count={self.count}", "--format=%H %P %ct", self.rev or got[KOINE], "--", cwd=koine)
            self.merges = [(line[0], line[1], int(line[-1])) for line in map(str.split, reversed(log.splitlines()))]
            if len(self.merges) < self.count:
                raise RuntimeError(f"there are {len(self.merges)} merges")
            self.pins[KOINE] = got[KOINE] = self.merges[0][1]
            self.git("update-ref", MAIN, got[KOINE], cwd=koine)
        self.at["fetched"] = time.time()
        return got

    def put_in_place(self, new):
        data = super().put_in_place(new)
        self.at["made"] = time.time()
        return data

    def request(self, token, data=b"", headers=None, length=None):
        if length is not None:
            self.at.setdefault("upload", time.time())
        answer = super().request(token, data, headers, length)
        if length is not None:
            self.at["uploaded"] = time.time()
        return answer


class Replay(Driver):
    between = Resident.between  # as the server says

    def __init__(self, pusher, args, out, server, board, secret):
        super().__init__(pusher, args, out)
        self.server, self.board, self.secret = server, board, secret

    def measure(self):
        p, rng = self.p, random.Random(self.args.seed)
        while self.made is None or self.pending:
            yield
        times = [at for _, _, at in p.merges]
        listed = self.args.out.with_name(f"{self.args.out.stem}-merges.tsv")
        listed.write_text("n\tcommit\tcommitted\n" + "".join(
            f"{n}\t{commit}\t{time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(at))}\n" for n, (commit, _, at) in enumerate(p.merges, 1)))
        self.apart = [b - a for a, b in zip(times, times[1:])]
        self.board.open(self.server.pages)
        before = p.merges[0][1]
        yield from self.shown(before)
        while self.clock() < self.free_at:
            yield
        print("\t".join(COLUMNS), file=self.out, flush=True)
        for n, (commit, _, at) in enumerate(p.merges, 1):
            until = self.clock() + rng.uniform(*GAP)
            while self.clock() < until:
                yield
            machine = [f"{os.getloadavg()[0]:.1f}", self.pressure(), swap_used()]
            p.pins[KOINE], last, began = commit, self.made, time.time()
            self.deliver(before, commit, at)
            shown = yield from self.shown(commit)
            if self.made is last:
                raise RuntimeError(f"the page named {commit} before there was a bundle of it")
            way = [began, *(p.at[name] for name in ("fetch", "fetched", "made", "upload", "uploaded")), shown]
            parts = [b - a for a, b in zip(way, way[1:])]
            print("\t".join(map(str, [n, commit[:8], *(f"{s:.2f}" for s in (shown - began, *parts)), self.answer["mode"], self.errors, *machine])),
                  file=self.out, flush=True)
            self.rows.append((shown - began, *parts))
            before = commit

    def shown(self, commit):
        """Until the page names the commit: the time it did."""
        until = self.clock() + LIMIT
        while (at := self.board.named(commit)) is None:
            if self.clock() > until:
                raise RuntimeError(f"the page does not name {commit}")
            yield
        return at

    def deliver(self, before, commit, at):
        """The push of a merge, as GitHub delivers it."""
        body = json.dumps({"ref": "refs/heads/main", "before": before, "after": commit, "deleted": False, "repository": {"full_name": REPO},
                           "head_commit": {"timestamp": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(at))}}).encode()
        signed = "sha256=" + hmac.digest(self.secret.encode(), body, "sha256").hex()
        request = urllib.request.Request(self.server.hooks + "/github", data=body, headers={
            "Content-Type": "application/json", "X-GitHub-Event": "push", "X-GitHub-Delivery": str(uuid.uuid4()), "X-Hub-Signature-256": signed})
        with urllib.request.urlopen(request, timeout=30) as r:
            r.read()


def summary(rows, apart):
    """What is printed of the rows (the whole and its parts, in seconds) and of the seconds between the merges."""
    lines = [f"{name}: p50 {rank(values, 50):.2f}, p95 {rank(values, 95):.2f}, max {max(values):.2f}"
             for name, values in zip(["seconds", *PARTS], zip(*rows))]
    if apart:
        lines.append(f"the merges were {min(apart)} to {max(apart)} s apart, p50 {rank(apart, 50)}, p95 {rank(apart, 95)}")
    return [f"n {len(rows)}", *lines]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0], epilog="What it does is in the head of the file.")
    ap.add_argument("--work", required=True, type=Path, help="a new directory, for all it writes")
    ap.add_argument("--site", type=Path, default=CHECKOUT / "dist", help="the built site (default: this checkout's dist/)")
    ap.add_argument("--out", required=True, type=Path, help="the rows, as TSV")
    ap.add_argument("--count", type=int, default=30, help="how many merges")
    ap.add_argument("--seed", type=int, default=1, help="of the pauses between them")
    ap.add_argument("--rev", help="the koine commit whose last merges are replayed (default: main)")
    ap.add_argument("--generator", help="the atlas commit that generates (default: this checkout's HEAD)")
    ap.add_argument("--sources", default=",".join(SOURCES), help="the keys of the repositories to read, with commas between them (default: all)")
    ap.add_argument("--image", help="run the server from this image, in a small container")
    ap.add_argument("--engine", default="docker")
    args = ap.parse_args(argv)
    work = args.work.resolve()
    work.mkdir(parents=True)
    token, secret = work / "token", work / "secret"
    for file in (token, secret):
        file.write_text(secrets.token_hex(24))
        file.chmod(0o644)  # readable by the image's uid
    head = args.generator or subprocess.run(["git", "rev-parse", "HEAD"], cwd=CHECKOUT, check=True, capture_output=True, text=True).stdout.strip()
    server = Container(args.engine, args.image, token, (secret, REPO, head)) if args.image else Local(args.site.resolve(), work / "server", token, secret, head)
    board = driver = None
    try:
        healthy(server)
        board = Board()
        os.nice(max(0, 10 - os.nice(0)))  # as launchd runs the pusher; not the server and the page, which began before
        p = Replayed(server=server.upload, state=work / "state", root=work, sources={key: SOURCES[key] for key in args.sources.split(",")},
                     env={**os.environ, "ATLAS_TOKEN_FILE": str(token)})
        p.count, p.rev = args.count, args.rev
        with open(args.out, "w") as out:
            driver = Replay(p, args, out, server, board, secret.read_text())
            code = driver.run()
    finally:
        if board is not None:
            board.end()
        server.end()
    if driver.rows:
        print("\n".join(summary(driver.rows, driver.apart)))
        print(f"{platform.platform()}, {platform.machine()}, {os.cpu_count()} processors, memory pressure {memory_pressure()}"
              + (", the server in a container with 0.5 of one and 512 MiB" if args.image else ""))
    return code


if __name__ == "__main__":
    sys.exit(main())
