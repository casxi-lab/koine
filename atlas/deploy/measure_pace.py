"""Whether the server answers GitHub in time, and its memory has a bound, while one upload in parts follows another
(koine/0.4/A00/T03, DD-588).

    docker build -t atlas:measure -f deploy/Dockerfile .          # from atlas/, with some dist/index.html
    python3 deploy/measure_pace.py --work <new directory> --out <rows.tsv> atlas:measure

It does again what a server could not do on 2026-12-27. In one hour that got 24 uploads in parts, each of 13 to 357 KB, and for
each wrote some 54 MB to its volume, as core.json and its compressed copy are made anew. Its memory went from 103 to 337 MiB and
stayed there, and during one slow upload 15 deliveries failed: with a 503, or GitHub gave up after its 10 seconds.

The bundle is made up (measure_upload.py `Sample`), as large as the real one. The pusher of this checkout uploads it to an empty
server, and then `--count` others, one right after another: in each the commit moved, and some tens to some hundreds of elements
are others, which stand together as those of a few pages do, so that most of core.json is copied in pieces as large as a patch
may have. As many files change as did in the uploads of that hour (PATCHES). Meanwhile come deliveries, 10 to 20 within a second
or two and the next ones 5 to 15 seconds later: a push, a pull request and checks, of 5 to 40 KB, and in every third burst a push
of some hundred KB. Two clients wait at /api/inbound/wait and four pages at /api/live, always; and after every third upload a page
gets core.json, which has to be the one uploaded.

The container has half a processor and 512 MiB, without swap, and may write `--write` MiB a second to the disk its /data is on
(docker's --device-write-bps, which is wbps in io.max of cgroup v2). On that day it was 1 to 3 MB a second at worst, and 10 or
more otherwise. The limit holds for files written through the page cache too, as the server writes them: with cgroup v2, and on a
file system that keeps account of who wrote a page (ext4, as GitHub's runners have it; btrfs, xfs), what is written back later or
by fsync counts for the cgroup that wrote it. To be sure, some MiB are written so and flushed before anything else, and unless
that takes as long as the limit says, nothing is measured. What waits for the disk stands in one queue: a delivery, which is
answered once it is on the disk, waits for the megabytes of an upload before it, as on a disk that is slow by itself.

The rows are one for each upload, read when it is over: the seconds from its first request to the answer, what the container has
written since its start, the server's anonymous memory (RssAnon), the container's (memory.current less inactive_file, the page
cache that can be had back: what `kubectl top` shows), and the deliveries that ended since the last row. The deliveries, one by
one, are in <rows>-deliveries.tsv, by the same clock (at_s).

It goes on to the end whatever happens, unless the server is gone, and then fails for each of these by itself:

- a delivery was answered with something else than a 202, or after 10 s or more, when GitHub gives up;
- the container took more than MORE above idle after an upload. It is the container that counts, as a server that takes 300 MiB is
  put back to the version before. Of these, one with the ledger and the site, which this one is without, had 103 at its start, and
  some 40 more after days without uploads in parts;
- the anonymous memory still rises at the end: its median over the last quarter of the uploads is more than RISE above that over
  the quarter before. The server's and not the container's, in which page cache that is in use goes up and down. On that day the
  memory lay in some 18 mappings of 7 to 34 MiB each: one more of these, unless it is among the smallest, shows;
- an upload failed, a page got another file, or the server was killed.

`--env NAME=VALUE`, as often as needed, sets a variable of the container, to measure what one change does alone, for example
MALLOC_ARENA_MAX=2.
"""

import argparse
import collections
import contextlib
import hashlib
import http.client
import io
import itertools
import json
import os
import random
import secrets
import shutil
import statistics
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

from atlas_pusher.pusher import Pusher, PushError
from measure_site import REPO
from measure_upload import COUNTS, MIB, Container, Sample, compact, core_of, fetched, healthy, hook, manifest_of, timeline_of
from measure_wake import rank

MORE = 150 * MIB  # 300 less the 103 and the 40 above, rounded down
RISE = 8 * MIB
LATE = 10  # seconds
PATCHES = (3, 17, 3, 14, 3, 12, 21, 8, 11, 4, 11, 4, 4, 14, 17, 3, 3, 2, 2, 22, 3, 10, 3, 25)
PAUSE = 5, 15  # seconds between two bursts of deliveries
REST = 10  # seconds from the end of everything to the last reading
FIRST = "a" * 40  # the commit the elements are made with; each bundle has another in its place
GENERATOR = "1" * 40
STAMP = "%Y-%m-%dT%H:%M:%SZ"
COLUMNS = ["n", "patches", "at_s", "seconds", "body", "written_mib", "anon_mib", "container_mib", "threads", "deliveries", "not_202", "slowest_s"]
# Writes as many MiB as it is told, as the server does, and prints the seconds until they are on the disk.
PROBE = """
import os, sys, time
data, began = os.urandom(1 << 20), time.monotonic()
with open("/data/.probe", "xb") as out:
    for _ in range(int(sys.argv[1])):
        out.write(data)
    out.flush()
    os.fsync(out.fileno())
print(time.monotonic() - began)
os.unlink("/data/.probe")
"""

Reading = collections.namedtuple("Reading", "anon container threads written")
Delivery = collections.namedtuple("Delivery", "at burst event bytes status seconds")


class Slow(Container):
    """The server in a container that writes no more than `rate` bytes a second to the disk of its /data. What is read of it is read
    on the host: `docker exec` would write to the same disk, and be part of what is measured."""

    def __init__(self, engine, image, token_file, hooks, rate, env):
        self.engine, self.rate = engine, rate
        at = self.run("run", "--rm", "--entrypoint", "python3", image, "-c", "import os; at = os.stat('/data').st_dev; print(f'{os.major(at)}:{os.minor(at)}')")
        disk = Path("/sys/dev/block", at).resolve(strict=True)
        if (disk / "partition").exists():  # the kernel limits whole disks alone
            disk = disk.parent
        self.disk, self.device = f"/dev/{disk.name}", (disk / "dev").read_text().strip()
        variables = itertools.chain(*(("--env", one) for one in env))
        super().__init__(engine, image, token_file, hooks, ["--device-write-bps", f"{self.disk}:{rate}", *variables])
        self.cgroup = Path("/sys/fs/cgroup" + Path(f"/proc/{self.pid}/cgroup").read_text().strip().removeprefix("0::"))

    def check(self):
        """Raise unless what is written through the page cache is as slow as it is to be."""
        limits, size = (self.cgroup / "io.max").read_text().strip(), max(1, 4 * self.rate // MIB)
        speed = size * MIB / float(self.run("exec", self.name, "python3", "-c", PROBE, str(size)))
        print(f"{self.disk}, {limits or 'without a limit'}: {size} MiB written and flushed at {speed / MIB:.2f} MiB a second", file=sys.stderr)
        if f"wbps={self.rate}" not in limits or not 0.5 < speed / self.rate < 1.5:
            raise RuntimeError("the container does not write as slowly as it is to")

    def read(self):
        memory, written = dict(line.split() for line in (self.cgroup / "memory.stat").read_text().splitlines()), 0
        for line in (self.cgroup / "io.stat").read_text().splitlines():
            device, *counts = line.split()
            if device == self.device:
                written = int(dict(count.split("=") for count in counts)["wbytes"])
        container = int((self.cgroup / "memory.current").read_text()) - int(memory["inactive_file"])
        return Reading(self.memory("RssAnon"), container, self.status("Threads"), written)

    def said(self):
        """What else tells of the memory and the disk, at the end."""
        kinds = [line for line in (self.cgroup / "memory.stat").read_text().splitlines()
                 if line.split()[0] in ("anon", "kernel", "active_file", "inactive_file")]
        files = [self.cgroup / "memory.events", self.cgroup / "io.pressure"]  # the second only where the kernel keeps it
        return [f"the most the server had resident at once: {self.memory('VmHWM') / MIB:.0f} MiB", f"memory.stat: {', '.join(kinds)}",
                *(f"{file.name}: {', '.join(file.read_text().splitlines())}" for file in files if file.exists())]


class Timed(Pusher):
    """`requests`: of each that had a body, when it began and ended, and its bytes."""

    def request(self, token, data=b"", headers=None, length=None):
        began = time.monotonic()
        try:
            return super().request(token, data, headers, length)
        finally:
            if length is not None:
                self.requests.append((began, time.monotonic(), length))


class Bundles:
    """One bundle after another, in the directory `root`; `listed` has the size and SHA-256 of each file."""

    def __init__(self, sample, work, seed=1):
        self.sample, self.work, self.rng, self.n, self.root = sample, work, random.Random(seed), 0, work / "bundle-0"
        self.listed = sample.write(self.root)
        self.docs = [name for name in self.listed if name.startswith("docs/")]
        self.lists = {kind: [sample.element(kind, i, 0, FIRST) for i in range(int(count * sample.scale))] for kind, (count, _) in COUNTS.items()}

    def change(self, kind, runs):
        """Make others of some elements: `runs` times 1 to 15 in a row, all of them within some hundred."""
        elements, rng = self.lists[kind], self.rng
        page = rng.randrange(len(elements))
        for _ in range(runs):
            first = page + rng.randrange(400)
            for i in range(first, first + rng.randint(1, 15)):
                elements[i % len(elements)] = self.sample.element(kind, i % len(elements), self.n, FIRST)

    def next(self, patches):
        """Make the next bundle, in which `patches` files are others, and search.json, which is too small for a patch."""
        self.n += 1
        rng, lists, head = self.rng, self.lists, hashlib.sha1(f"bundle {self.n}".encode()).hexdigest()
        for _ in range(1 if patches < 5 else 3):
            self.change("entities", rng.randint(2, 5) if patches < 5 else rng.randint(5, 12))
        for kind, more in (("commits", 1), ("events", rng.randint(1, 12))):
            lists[kind] += [self.sample.element(kind, len(lists[kind]) + i, 0, FIRST) for i in range(more)]
        of = {kind: b",".join(elements) for kind, elements in lists.items()}
        new = {"core.json": core_of(head, of["entities"].replace(FIRST.encode(), head.encode()), of["edges"], of["diagnostics"]),
               "timeline.json": timeline_of(of["commits"], of["events"]), "search.json": compact([self.sample.text(rng, 3600)])}
        if patches > 16:
            self.change("backlinks", 40)
            new["backlinks.json"] = b"{" + b",".join(lists["backlinks"]) + b"}"
        for name in rng.sample(self.docs, min(patches + 1 - len(new), len(self.docs))):
            texts = json.loads((self.root / name).read_bytes())
            one = rng.choice(list(texts))
            texts[one] = self.sample.text(rng, len(texts[one].encode()))
            new[name] = compact(texts)
        last, self.root = self.root, self.work / f"bundle-{self.n}"
        (self.root / "docs").mkdir(parents=True)
        for name in self.listed:
            if name in new:
                (self.root / name).write_bytes(new[name])
                self.listed[name] = len(new[name]), hashlib.sha256(new[name]).hexdigest()
            else:
                os.link(last / name, self.root / name)
        (self.root / "manifest.json").write_bytes(manifest_of(head, self.listed))
        shutil.rmtree(last)


class GitHub:
    """Delivers from `start` to `end`, each delivery on a connection of its own; `sent` has those that are over, with the time
    since `clock` at which each began."""

    def __init__(self, server, secret, sample, clock, seed=2):
        self.server, self.secret, self.sample, self.clock, self.rng = server, secret, sample, clock, random.Random(seed)
        self.sent, self.told, self.threads, self.over = [], 0, [], threading.Event()

    def start(self):
        self.thread(self.go_on)

    def thread(self, target, *args):
        self.threads.append(threading.Thread(target=target, args=args, daemon=True))
        self.threads[-1].start()

    def go_on(self):
        for n in itertools.count(1):
            for event, body in list(self.burst(n)):
                self.thread(self.deliver, n, event, body)
                self.over.wait(self.rng.uniform(0, 0.2))
            if self.over.wait(self.rng.uniform(*PAUSE)):
                return

    def burst(self, n):
        """What a merge brings, as (event, body): its push, its pull request, and checks that begin and end."""
        rng, now, commit = self.rng, time.strftime(STAMP, time.gmtime()), hashlib.sha1(f"merge {n}".encode()).hexdigest()
        yield "push", self.body(*((300_000, 900_000) if n % 3 == 0 else (5_000, 40_000)), ref="refs/heads/main", before="0" * 40, after=commit,
                                deleted=False, head_commit={"timestamp": now})
        yield "pull_request", self.body(20_000, 40_000, pull_request={
            "number": n, "state": "closed", "draft": False, "updated_at": now, "closed_at": now, "merged_at": now, "merge_commit_sha": commit,
            "head": {"sha": commit, "ref": f"topic-{n}", "repo": {"full_name": REPO}}, "base": {"repo": {"full_name": REPO}}})
        for i in range(rng.randint(8, 18)):
            over = i % 2 == 1
            yield "check_run", self.body(6_000, 16_000, check_run={
                "id": 100 * n + i // 2, "name": f"check {i // 2}", "head_sha": commit, "status": "completed" if over else "in_progress",
                "conclusion": "success" if over else None, "started_at": now, "completed_at": now if over else None})

    def body(self, least, most, **payload):
        """A payload, with so many other fields that it has some `least` to `most` bytes."""
        more = {f"field {i}": self.sample.text(self.rng, 100) for i in range(self.rng.randint(least, most) // 118)}
        return compact({"repository": {"full_name": REPO}, **payload, "more": more})

    def deliver(self, burst, event, body):
        began = time.monotonic()
        try:
            status = hook(self.server, self.secret, event, body, LATE)
        except urllib.error.HTTPError as e:
            with e:
                status = e.code
        except (OSError, http.client.HTTPException) as e:
            why = getattr(e, "reason", e)
            status = "no answer" if isinstance(why, TimeoutError) else type(why).__name__
        self.sent.append(Delivery(began - self.clock, burst, event, len(body), status, time.monotonic() - began))

    def since(self):
        """Those that are over since it was asked last."""
        last, self.told = self.told, len(self.sent)
        return self.sent[last:self.told]

    def end(self):
        self.over.set()
        for one in self.threads:  # the first of them starts the others
            one.join()


class Waiting:
    """The clients that always have a request open; `answers` counts what became of the requests."""

    def __init__(self, server, token):
        pusher = server.upload, {"Authorization": f"Bearer {token}"}, "/api/inbound/wait", "/api/inbound/wait?table={table}&after={cursor}&kinds=push&timeout=60"
        page = server.pages, {"X-authentik-username": "measure"}, "/api/live", "/api/live?after=0&mark={mark}"
        self.clients, self.answers, self.over = [pusher] * 2 + [page] * 4, collections.Counter(), threading.Event()

    def start(self):
        for client in self.clients:
            threading.Thread(target=self.wait, args=client, daemon=True).start()

    def wait(self, server, headers, first, then):
        """Ask `first`, and then again and again `then`, with what the last answer says."""
        path = first
        while not self.over.is_set():
            try:
                with urllib.request.urlopen(urllib.request.Request(server + path, headers=headers), timeout=90) as r:
                    path = then.format(**json.load(r))
                self.answers["answered"] += 1
            except (OSError, http.client.HTTPException, ValueError, KeyError) as e:
                self.answers[type(e).__name__] += 1
                path = first
                self.over.wait(1)


def measure(server, work, out, bundles, secret, count):
    """The uploads, with all that goes on beside them; returns the readings, the first while idle, the deliveries, and what
    failed."""
    healthy(server)
    time.sleep(REST / 2)
    token, began, readings, wrong = (work / "token").read_text(), time.monotonic(), [], []
    pusher = Timed(server=server.upload, state=work / "state", root=work, out=io.StringIO(), env={"ATLAS_TOKEN_FILE": str(work / "token")})
    pusher.requests = []
    github, waiting = GitHub(server, secret, bundles.sample, began), Waiting(server, token)

    def show(*values):
        for file in (out, sys.stdout):  # there too, at once: the log of a job that is stopped has what there was
            print("\t".join(map(str, values)), file=file, flush=True)

    def read(n, patches=""):
        now, sent, upload = server.read(), github.since(), ["", "", ""]
        if pusher.requests:
            begins, ends, sizes = zip(*pusher.requests)
            upload = [f"{begins[0] - began:.1f}", f"{ends[-1] - begins[0]:.1f}", sum(sizes)]
        show(n, patches, *upload, *(f"{size / MIB:.1f}" for size in (now.written, now.anon, now.container)), now.threads,
             len(sent), sum(one.status != 202 for one in sent), f"{max((one.seconds for one in sent), default=0):.1f}")
        return now

    show(*COLUMNS)
    try:
        readings.append(read("idle"))
        for n, patches in enumerate((0, *itertools.islice(itertools.cycle(PATCHES), count))):  # first the whole bundle
            if n == 1:
                github.start()
                waiting.start()
            if n:
                bundles.next(patches)
            pusher.requests = []
            try:
                pusher.deliver(bundles.root, 1, None, GENERATOR, token)
                if n % 3 == 0 and fetched(server, "core.json", packed=True) != bundles.listed["core.json"][1]:
                    wrong.append(f"upload {n}: a page gets another core.json")
            except (PushError, OSError) as e:
                wrong.append(f"upload {n}: {e}")
            readings.append(read(n, patches))
        github.end()
        time.sleep(REST)
        pusher.requests = []
        read("rest")
    except (OSError, RuntimeError) as e:
        wrong.append(f"after {len(readings) - 1} uploads it went no further: {e}")
    waiting.over.set()
    github.end()
    print(f"the requests that wait: {dict(waiting.answers)}", file=sys.stderr)
    return readings, github.sent, wrong


def judge(readings, sent):
    """What the readings, the first while idle, and the deliveries say against the server."""
    wrong, idle, uploads = [], readings[0], readings[1:]
    late = collections.Counter("202 too late" if one.status == 202 else one.status for one in sent if one.status != 202 or one.seconds >= LATE)
    if late:
        what = ", ".join(f"{status}: {n}" for status, n in late.most_common())
        wrong.append(f"deliveries: {sum(late.values())} of {len(sent)} had no 202 within {LATE} s ({what})")
    most = max((one.container for one in uploads), default=idle.container) - idle.container
    if most > MORE:
        wrong.append(f"memory: the container took {most / MIB:.0f} MiB more than idle, and may take {MORE // MIB}")
    quarter = len(uploads) // 4
    if quarter:
        before, last = (statistics.median(one.anon for one in part) / MIB for part in (uploads[-2 * quarter:-quarter], uploads[-quarter:]))
        print(f"anonymous memory, median of the last {quarter} uploads: {last:.1f} MiB, of the {quarter} before them: {before:.1f}", file=sys.stderr)
        if last - before > RISE / MIB:
            wrong.append(f"memory: it still rises at the end, by {last - before:.0f} MiB in {quarter} uploads, and may by {RISE // MIB}")
    return wrong


def main(argv=None):
    ap = argparse.ArgumentParser(description=" ".join(__doc__.split("\n\n")[0].split()), epilog="What it does is in the head of the file.")
    ap.add_argument("--work", required=True, type=Path, help="a new directory, for all it writes: some 400 MB, better on another disk than the volume")
    ap.add_argument("--out", required=True, type=Path, help="the rows, as TSV")
    ap.add_argument("--count", type=int, default=36, help="how many uploads after the first")
    ap.add_argument("--write", type=float, default=3, help="MiB a second the container may write")
    ap.add_argument("--env", action="append", default=[], metavar="NAME=VALUE", help="a variable of the container")
    ap.add_argument("--scale", type=float, default=1, help="how many times the real bundle (measure_upload.py)")
    ap.add_argument("--engine", default="docker")
    ap.add_argument("image")
    args = ap.parse_args(argv)
    began, work = time.monotonic(), args.work.resolve()
    work.mkdir(parents=True)
    token, secret = work / "token", work / "secret"
    for file in (token, secret):
        file.write_text(secrets.token_hex(24))
        file.chmod(0o644)  # readable by the image's uid
    bundles = Bundles(Sample(args.scale), work)
    server = Slow(args.engine, args.image, token, (secret, REPO, GENERATOR), int(args.write * MIB), args.env)
    wrong = ["it did not come to its end"]
    try:
        server.check()
        with open(args.out, "w") as out:
            readings, sent, wrong = measure(server, work, out, bundles, secret.read_text(), args.count)
        with open(args.out.with_name(f"{args.out.stem}-deliveries.tsv"), "w") as out:
            print("\t".join(["at_s", *Delivery._fields[1:]]), file=out)
            for one in sorted(sent, key=lambda one: one.at):
                print(f"{one.at:.1f}", *one[1:-1], f"{one.seconds:.2f}", sep="\t", file=out)
        took = [one.seconds for one in sent if one.status == 202]
        if took:
            print(f"{len(took)} of {len(sent)} deliveries got a 202, after p50 {rank(took, 50):.2f}, p95 {rank(took, 95):.2f}, max {max(took):.2f} s",
                  file=sys.stderr)
        if readings:
            wrong += judge(readings, sent)
        with contextlib.suppress(OSError, RuntimeError):  # it is gone
            print("\n".join(server.said()), file=sys.stderr)
    finally:
        end = server.end()
        if wrong:
            print(end, file=sys.stderr)
    if end.startswith("killed for its memory: true"):
        wrong.append("memory: the server was killed for it")
    print(f"all of it took {time.monotonic() - began:.0f} s", file=sys.stderr)
    for line in wrong:
        print(f"FAIL {line}", file=sys.stderr)
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
