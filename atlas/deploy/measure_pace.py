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

With `--still` nothing is uploaded after the whole bundle, and all the rest goes on for so many seconds, the same deliveries at the
same moments: what fails then does not fail for the uploads.

The server of that day had more to do than this. Each of these adds one thing of it, to see what it does to the memory:

- `--ledger` and `--postgres`: a real ledger. Some 15,000 events are in the database when the server starts, as they were on that
  day, and the last LEFT are written one by one, one every few seconds; the ledger's agent waits for the next, as the pages do;
- `--loads N`: N browsers that open the site again and again, and so get the ledger's projection whole (GET /api/live without a
  query), every second one what a phone asks for;
- `--compare N`: after every Nth upload the server reads all its files again, as the pusher has it do every hour;
- `--commands one`: the owner sends a command (atlas_server/commands.py) at the moment at which a burst of deliveries begins,
  unless the last one is still on its way, and with the burst IN_A_ROW five, one every few seconds, without waiting for the
  answers. Like the page he sends a command again that got no answer or was not taken, and what stands in for the verifier
  fetches it and says what became of it. The two write to one disk, and each command makes two commits of five flushes. At the
  end it prints how long the commands took, and what the pushes that came with one waited, and the other deliveries. One that
  was never taken, or was taken and did not get to the verifier, is a failure; that it took long is not.
- `--commands each`: the same with a command in every burst, however many are on their way. That is more than an owner does, and
  what is slow then is printed (NOTE) and not judged, the deliveries included. A command that is lost still is a failure.

With `--whole` each upload is the whole bundle in one request, as from an older pusher or while there is <state>/whole.

The container has half a processor and 512 MiB, without swap, and may write `--write` MiB a second to the disk its /data is on
(docker's --device-write-bps, which is wbps in io.max of cgroup v2). On that day it was 1 to 3 MB a second at worst, and 10 or
more otherwise. The limit holds for files written through the page cache too, as the server writes them: with cgroup v2, and on a
file system that keeps account of who wrote a page (ext4, as GitHub's runners have it; btrfs, xfs), what is written back later or
by fsync counts for the cgroup that wrote it. What waits for the disk stands in one queue: a delivery, which is answered once it
is on the disk, waits for the megabytes of an upload before it, as on a disk that is slow by itself.

With `--flush MS` every flush takes so many milliseconds more, however little there is to flush, and one waits for the other:
FLUSH, a library that is loaded before the C library, has the fsync and fdatasync that the server and SQLite call. So it was on
that day too, for minutes and without an upload: the storage merges its snapshots from time to time, and the disk is slow
meanwhile. There is no limit to what is written then, unless `--write` is given too.

To be sure of either, something is written so and flushed before anything else, and unless that takes as long as it is to, nothing
is measured.

The rows are one for each upload, read when it is over: the seconds from its first request to the answer, what the container has
written since its start, the server's anonymous memory (RssAnon), the container's (memory.current less inactive_file, the page
cache that can be had back: what `kubectl top` shows), the deliveries that ended since the last row, and how many anonymous
mappings have BLOCK or more resident, and how much they have together. The deliveries, one by one, are in <rows>-deliveries.tsv,
by the same clock (at_s). At the end it prints the largest twenty of the mappings.

It goes on to the end whatever happens, unless the server is gone, and then fails for each of these by itself:

- there was no delivery, or one was answered with something else than a 202, or after LATE seconds or more. GitHub gives up after
  GIVES_UP, and so does this; the rest is for the way between the two, which is not here;
- with a ledger, the container had more than MOST after an upload. MOST is by the most that it had in 40 uploads with `--write 10
  --loads 3 --compare 12`: 112 to 120 MiB with the two variables the Dockerfile sets, 124 to 126 with MALLOC_MMAP_THRESHOLD_
  alone, 159 with MALLOC_ARENA_MAX alone, 149 with that and a threshold of 32 MiB, 265 with neither. In 200 uploads with both it
  was 121. Without a ledger the memory is printed and not judged;
- an upload failed, a page got another file, a request that waits had no answer, a command was not taken, or the server was
  killed. How long a command takes is printed and not judged.

`--env NAME=VALUE`, as often as needed, sets a variable of the container, to measure what one change does alone, for example
MALLOC_ARENA_MAX=8.
"""

import argparse
import collections
import contextlib
import csv
import gzip
import hashlib
import http.client
import io
import itertools
import json
import os
import random
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

from atlas_pusher.pusher import WHOLE, Pusher, PushError
from atlas_server import ledger as ledger_mod
from measure_site import REPO
from measure_upload import COUNTS, MIB, Container, Sample, compact, core_of, fetched, healthy, hook, manifest_of, timeline_of
from measure_wake import rank

MOST = 135  # MiB
LATE, GIVES_UP = 8, 10  # seconds
PAUSE = 5  # seconds
BLOCK = 4 * MIB
ORIGIN = "https://atlas.example"  # of the page that sends the commands
IN_A_ROW, ROW, SIGNS = 3, 5, 3  # the burst that so many commands come with, one after so many seconds
ANSWERS, AGAIN = 30, 5  # seconds the page waits for an answer (TIMEOUT, ../src/data/commands.ts), and until it sends again
LONG, NEVER = 60, 300  # seconds after which a command took long, and after which it was not taken
LIBRARY = "/flush.so"
ARENA = 64 * MIB  # malloc starts what it maps for its arenas at multiples of this
PATCHES = (3, 17, 3, 14, 3, 12, 21, 8, 11, 4, 11, 4, 4, 14, 17, 3, 3, 2, 2, 22, 3, 10, 3, 25)
LEFT = 500  # events
WRITE = 1, 6  # seconds between two of them
LOAD = 5  # seconds from one load of the whole projection to the next
REST = 10  # seconds from the end of everything to the last reading
FIRST = "a" * 40  # the commit the elements are made with; each bundle has another in its place
GENERATOR = "1" * 40
STAMP = "%Y-%m-%dT%H:%M:%SZ"
COLUMNS = ["n", "patches", "at_s", "seconds", "body", "written_mib", "anon_mib", "container_mib", "threads", "deliveries", "not_202", "slowest_s",
           "blocks", "blocks_mib"]
MAPPING = re.compile(r"([0-9a-f]+)-([0-9a-f]+) \S+ \S+ \S+ (\d+) *(.*)")  # the first line of each in /proc/<pid>/smaps
# Writes so many MiB, as the server does, and prints the seconds until they are on the disk.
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
# The seconds of a flush of a file, and of a commit of SQLite's as inbound.py makes them.
FLUSHES = """
import os, sqlite3, time
def mean(once):
    began = time.monotonic()
    for _ in range(5):
        once()
    return (time.monotonic() - began) / 5
with open("/data/.probe", "xb", buffering=0) as out:
    file = mean(lambda: (out.write(b"x"), os.fsync(out.fileno())))
db = sqlite3.connect("/data/.probe.sqlite3", isolation_level=None)
for sql in ("PRAGMA journal_mode = WAL", "PRAGMA synchronous = FULL", "CREATE TABLE x (y)"):
    db.execute(sql)
print(file, mean(lambda: db.execute("INSERT INTO x VALUES (1)")))
db.close()
for name in (".probe", ".probe.sqlite3"):
    os.unlink("/data/" + name)
"""
# Has a flush of its own begin when the last one is over and take FLUSH_MS, then does what the C library does.
FLUSH = """
#define _GNU_SOURCE
#include <dlfcn.h>
#include <errno.h>
#include <pthread.h>
#include <time.h>

static int slowly(const char *name, int fd) {
    static pthread_mutex_t lock = PTHREAD_MUTEX_INITIALIZER;
    static long long last;
    struct timespec at;
    pthread_mutex_lock(&lock);
    clock_gettime(CLOCK_MONOTONIC, &at);
    long long now = at.tv_sec * 1000000000LL + at.tv_nsec;
    last = (now > last ? now : last) + FLUSH_MS * 1000000LL;
    at.tv_sec = last / 1000000000LL;
    at.tv_nsec = last % 1000000000LL;
    pthread_mutex_unlock(&lock);
    while (clock_nanosleep(CLOCK_MONOTONIC, TIMER_ABSTIME, &at, 0) == EINTR);
    return ((int (*)(int)) dlsym(RTLD_NEXT, name))(fd);
}

int fsync(int fd) { return slowly("fsync", fd); }
int fdatasync(int fd) { return slowly("fdatasync", fd); }
"""

Reading = collections.namedtuple("Reading", "anon container threads written blocks")
Delivery = collections.namedtuple("Delivery", "at burst event bytes status seconds")


class Slow(Container):
    """The server in a container whose /data is on a slow disk, with a Ledger or without: it writes no more than `write` bytes a
    second, or each flush takes `flush` milliseconds more, or both; and with an Owner's commands or without. What is
    read of it is read on the host: `docker exec` would write to the same disk, and be part of what is measured."""

    def __init__(self, engine, image, token_file, hooks, env, write=None, flush=None, ledger=None, owner=None):
        self.engine, self.limit, self.flush = engine, write, flush
        at = self.run("run", "--rm", "--entrypoint", "python3", image, "-c", "import os; at = os.stat('/data').st_dev; print(f'{os.major(at)}:{os.minor(at)}')")
        disk = Path("/sys/dev/block", at).resolve(strict=True)
        if (disk / "partition").exists():  # the kernel limits whole disks alone
            disk = disk.parent
        self.disk, self.device = f"/dev/{disk.name}", (disk / "dev").read_text().strip()
        slow = ["--device-write-bps", f"{self.disk}:{write}"] if write else []
        if flush:
            library = Path(token_file).with_name("flush.so")
            subprocess.run(["cc", "-shared", "-fPIC", "-O2", f"-DFLUSH_MS={flush}", "-x", "c", "-", "-o", library], input=FLUSH, text=True, check=True)
            slow += ["-v", f"{library}:{LIBRARY}:ro", "--env", f"LD_PRELOAD={LIBRARY}"]
        variables = itertools.chain(*(("--env", one) for one in env))
        has = [one for one in (ledger, owner) if one]
        super().__init__(engine, image, token_file, hooks, [*slow, *variables, *(option for one in has for option in one.options)],
                         [argument for one in has for argument in one.arguments], ledger and ledger.postgres)
        self.cgroup = Path("/sys/fs/cgroup" + Path(f"/proc/{self.pid}/cgroup").read_text().strip().removeprefix("0::"))

    def check(self):
        """Raise unless what is written through the page cache is as slow as it is to be."""
        slow = []
        if self.flush:
            took = [float(seconds) for seconds in self.run("exec", self.name, "python3", "-c", FLUSHES).split()]
            loaded = LIBRARY in self.smaps()
            print(f"{self.flush} ms more for each flush: one byte written and flushed in {took[0]:.3f} s, a commit in {took[1]:.3f} s, "
                  f"the library {'is' if loaded else 'is not'} in the server", file=sys.stderr)
            slow += [loaded, *(1 <= 1000 * seconds / self.flush < 1.5 for seconds in took)]
        if self.limit:
            limits, size = (self.cgroup / "io.max").read_text().strip(), max(1, 4 * self.limit // MIB)
            speed = size / float(self.run("exec", self.name, "python3", "-c", PROBE, str(size)))
            print(f"{self.disk}, {limits or 'without a limit'}: {size} MiB written and flushed at {speed:.2f} MiB a second", file=sys.stderr)
            slow += [f"wbps={self.limit}" in limits.split(), 0.5 < speed * MIB / self.limit < 1.5]
        if not all(slow):
            raise RuntimeError("the container does not write as slowly as it is to")

    def read(self):
        memory, wrote = dict(line.split() for line in (self.cgroup / "memory.stat").read_text().splitlines()), {}
        for line in (self.cgroup / "io.stat").read_text().splitlines():
            device, *counts = line.split()
            if device == self.device:
                wrote = dict(count.split("=") for count in counts)
        container = int((self.cgroup / "memory.current").read_text()) - int(memory["inactive_file"])
        blocks = [resident for _, _, _, resident in self.mappings() if resident >= BLOCK]
        return Reading(self.memory("RssAnon"), container, self.status("Threads"), int(wrote.get("wbytes", 0)), blocks)

    def smaps(self):
        """For root alone, as the server runs as another user."""
        command = [*(["sudo", "-n"] if os.geteuid() else []), "cat", f"/proc/{self.pid}/smaps"]
        return subprocess.run(command, check=True, capture_output=True, text=True).stdout

    def mappings(self):
        """Its anonymous mappings, those with the most resident first: (what it is, start, size, resident)."""
        found = []
        for line in self.smaps().splitlines():
            if first := MAPPING.fullmatch(line):
                start, end, inode, name = int(first[1], 16), int(first[2], 16), first[3], first[4]
                what = "heap" if name == "[heap]" else "other" if start % ARENA else "arena"
                if inode != "0" or name and not name.startswith(("[heap]", "[anon")):  # a file, a stack or the kernel's
                    what = None
            elif what and line.startswith("Rss:") and (resident := int(line.split()[1]) << 10):
                found.append((what, start, end - start, resident))
        return sorted(found, key=lambda one: -one[3])

    def said(self):
        """What else tells of the memory and the disk, at the end."""
        kinds = [line for line in (self.cgroup / "memory.stat").read_text().splitlines()
                 if line.split()[0] in ("anon", "kernel", "active_file", "inactive_file")]
        files = [self.cgroup / "memory.events", self.cgroup / "io.pressure"]  # the second only where the kernel keeps it
        mappings, sums = self.mappings(), []
        for what, says in (("heap", "[heap]"), ("arena", "other arenas of malloc"), ("other", "mapped by themselves, Python's own arenas among them")):
            has = [resident for one, _, _, resident in mappings if one == what]
            sums.append(f"{sum(has) / MIB:.0f} MiB in {len(has)} ({says})")
        return [f"the most the server had resident at once: {self.memory('VmHWM') / MIB:.0f} MiB", f"memory.stat: {', '.join(kinds)}",
                *(f"{file.name}: {', '.join(file.read_text().splitlines())}" for file in files if file.exists()),
                f"anonymous mappings: {', '.join(sums)}; the largest:",
                *(f"  {start:x} {what}: {size / MIB:.1f} MiB, resident {resident / MIB:.1f}" for what, start, size, resident in mappings[:20])]


class Ledger:
    """The ledger for a server: a table in the PostgreSQL of the container `postgres`, whose network the server's container shares (the
    image trusts what comes from 127.0.0.1). `events` is the directory of that name of koine's branch `ledger`."""

    def __init__(self, engine, postgres, events, work, seed=3):
        self.postgres, self.rng, self.token = postgres, random.Random(seed), secrets.token_hex(24)
        lines = [line for file in sorted(events.glob("*.jsonl")) for line in file.read_text(encoding="utf-8").split("\n") if line]
        self.first, self.left, rows = len(lines) - LEFT, lines[-LEFT:], io.StringIO()
        table = csv.writer(rows, lineterminator="\n")
        for line in lines[:-LEFT]:
            event = json.loads(line)
            table.writerow([*(event[name] for name in ledger_mod.COLUMNS), line])
        schema = ledger_mod.DEFAULT_SCHEMA
        done = subprocess.run([engine, "exec", "-i", postgres, "psql", "-q", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-c", f'CREATE SCHEMA "{schema}"',
                               "-c", ledger_mod.table_ddl(schema), "-c", f'COPY "{schema}".events FROM STDIN (FORMAT csv)'],
                              input=rows.getvalue().encode(), capture_output=True)
        if done.returncode:
            raise RuntimeError(f"the events did not get into the database: {done.stderr.decode().strip()}")
        self.options, self.arguments, self.took, self.wrong, self.over = [], [], [], [], threading.Event()
        for name, text in (("pg", "host=127.0.0.1 port=5432 dbname=postgres user=postgres sslmode=disable"), ("pg-password", "none"), ("token-file", self.token)):
            file, there = work / f"ledger-{name}", f"/run/secrets/atlas/ledger-{name}"
            file.write_text(text)
            file.chmod(0o644)
            self.options += ["-v", f"{file}:{there}:ro"]
            self.arguments += [f"--ledger-{name}", there]

    def start(self, server):
        self.thread = threading.Thread(target=self.write, args=(server,), daemon=True)
        self.thread.start()

    def write(self, server):
        for n, line in enumerate(self.left, self.first + 1):
            if self.over.wait(self.rng.uniform(*WRITE)):
                return
            event = {name: value for name, value in json.loads(line).items() if name not in ("seq", "prev", "hash")}
            began = time.monotonic()
            try:
                with urllib.request.urlopen(urllib.request.Request(server.upload + "/api/ledger/events", data=compact({"events": [event]}),
                                                                   headers={"Authorization": f"Bearer {self.token}"}), timeout=30) as r:
                    r.read()
            except (OSError, http.client.HTTPException) as e:  # those after it may build on it
                return self.wrong.append(f"the ledger did not take event {n}: {e}")
            self.took.append(time.monotonic() - began)

    def end(self):
        self.over.set()
        self.thread.join()


class Owner:
    """The owner, who sends commands from the page, and the verifier on the Mac, which asks for them all the time and takes every one.
    `each`: with every burst. `took`: the seconds until each was taken; `bursts`: those that one came with; `again`: why one was
    sent again; `slow`: what is only told."""

    def __init__(self, work, each=False):
        self.each = each
        self.token, self.file, there = secrets.token_hex(24), work / "commands-token", "/run/secrets/atlas/commands-token"
        self.file.write_text(self.token)
        self.file.chmod(0o644)
        self.options, self.arguments = ["-v", f"{self.file}:{there}:ro"], ["--commands-token-file", there, "--site-origins", ORIGIN]
        self.took, self.wrong, self.slow, self.done, self.over = [], [], [], [], threading.Event()
        self.bursts, self.signing, self.taken, self.given, self.again = set(), threading.Lock(), {}, set(), collections.Counter()

    def start(self, server):
        self.server = server
        self.fetch(0)  # until the verifier has asked, no command is taken
        threading.Thread(target=self.go_on, daemon=True).start()

    def go_on(self):
        while not self.over.is_set():
            try:
                self.fetch(25)
            except (OSError, http.client.HTTPException, ValueError) as e:
                if not self.over.is_set():
                    self.slow.append(f"the verifier had no answer: {e}")
                self.over.wait(1)

    def fetch(self, wait):
        report = {"keys": ["AAAA"], "halt": None, "results": self.done, "held": [], "wait": wait}
        given = self.ask(self.server.upload + "/api/commands/next", report, {"Authorization": f"Bearer {self.token}"})["commands"]
        self.done = [{"digest": hashlib.sha256(one["command"].encode()).hexdigest(), "status": "accepted"} for one in given]
        self.given.update(one["digest"] for one in self.done)

    def send(self, n):
        if self.each:
            self.bursts.add(n)
            self.sign(n)
        elif self.signing.acquire(blocking=False):
            try:
                self.bursts.add(n)
                signs = [threading.Thread(target=self.sign, args=(f"{n}.{i}",), daemon=True) for i in range(ROW if n == IN_A_ROW else 1)]
                for i, one in enumerate(signs):
                    if i:
                        time.sleep(SIGNS)
                    one.start()
                for one in signs:
                    one.join()
            finally:
                self.signing.release()

    def sign(self, n):
        command = json.dumps({"at": time.strftime(STAMP, time.gmtime()), "format": "atlas-command/1", "kind": "advance", "nonce": str(n)}, separators=(",", ":"))
        assertion = dict.fromkeys(("id", "clientDataJSON", "authenticatorData", "signature"), "A" * 200)
        began = time.monotonic()
        while time.monotonic() - began < NEVER:
            try:
                self.ask(self.server.pages + "/api/commands", {"command": command, "assertion": assertion, "brief": "x" * 4000},
                         {"X-authentik-username": "measure", "Origin": ORIGIN, "Content-Type": "application/json"}, ANSWERS)
            except urllib.error.HTTPError as e:
                with e:
                    self.again[f"a {e.code}"] += 1
            except (OSError, http.client.HTTPException):
                self.again["no answer"] += 1
            else:
                self.took.append(time.monotonic() - began)
                self.taken[hashlib.sha256(command.encode()).hexdigest()] = n
                return
            time.sleep(AGAIN)
        (self.slow if self.each else self.wrong).append(f"command {n} was not taken in {NEVER} seconds")

    def lost(self):
        """Of the commands that were taken, those the verifier is not given, however long it asks."""
        until = time.monotonic() + LONG
        while not self.taken.keys() <= self.given and time.monotonic() < until:
            time.sleep(0.1)
        return [f"command {n} was taken and did not get to the verifier" for digest, n in self.taken.items() if digest not in self.given]

    @staticmethod
    def ask(url, body, headers, timeout=60):
        with urllib.request.urlopen(urllib.request.Request(url, data=compact(body), headers=headers), timeout=timeout) as r:
            return json.load(r)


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
    """Delivers from `start` to `end`, each delivery on a connection of its own, with PAUSE to three times PAUSE seconds between two
    bursts; `sent` has those that are over, with the time since `clock` at which each began. With each burst's first, its push, the
    `owner`, if there is one, sends a command."""

    def __init__(self, server, secret, sample, clock, owner=None, seed=2):
        self.server, self.secret, self.sample, self.clock, self.owner, self.rng = server, secret, sample, clock, owner, random.Random(seed)
        self.sent, self.told, self.threads, self.over = [], 0, [], threading.Event()

    def start(self):
        self.thread(self.go_on)

    def thread(self, target, *args):
        self.threads.append(threading.Thread(target=target, args=args, daemon=True))
        self.threads[-1].start()

    def go_on(self):
        for n in itertools.count(1):
            burst = list(self.burst(n))
            if self.owner:
                self.thread(self.owner.send, n)
            for event, body in burst:
                self.thread(self.deliver, n, event, body)
                self.over.wait(self.rng.uniform(0, 0.2))
            if self.over.wait(self.rng.uniform(PAUSE, 3 * PAUSE)):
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
            status = hook(self.server, self.secret, event, body, GIVES_UP)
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
    """The clients that always have a request open, and the browsers that load; `answers` counts what became of the requests."""

    def __init__(self, server, token, loads, ledger):
        browser = server.pages, {"X-authentik-username": "measure", "Accept-Encoding": "gzip"}
        pusher = server.upload, {"Authorization": f"Bearer {token}"}, "/api/inbound/wait", "/api/inbound/wait?table={table}&after={cursor}&kinds=push&timeout=60"
        self.clients = [pusher] * 2 + [(*browser, "/api/live", "/api/live?after={seq}&mark={mark}")] * 4
        for n in range(loads):
            path = "/api/live?view=board" if n % 2 else "/api/live"
            self.clients.append((*browser, path, path, LOAD))
        if ledger:
            wait = "/api/ledger/wait?timeout=50&after="
            self.clients.append((server.upload, {"Authorization": f"Bearer {ledger.token}"}, f"{wait}{ledger.first}", wait + "{seq}"))
        self.answers, self.over = collections.Counter(), threading.Event()

    def start(self):
        for client in self.clients:
            threading.Thread(target=self.wait, args=client, daemon=True).start()

    def wait(self, server, headers, first, then, rest=0):
        """Ask `first`, and then again and again, after `rest` seconds, `then`, with what the last answer says."""
        path, seq = first, 0
        while not self.over.wait(rest):
            try:
                with urllib.request.urlopen(urllib.request.Request(server + path, headers=headers), timeout=90) as r:
                    answer = json.load(gzip.GzipFile(fileobj=r) if r.headers["Content-Encoding"] == "gzip" else r)
                seq = (answer.get("events") or [answer])[-1].get("seq", seq)  # as a page: the last it has
                path = first if "reload" in answer else then.format(**{**answer, "seq": seq})
                self.answers["reload" if "reload" in answer else "answered"] += 1
            except (OSError, http.client.HTTPException, ValueError, KeyError) as e:
                self.answers[type(e).__name__] += 1
                path = first
                self.over.wait(1)


def measure(server, work, out, bundles, secret, args, ledger=None, owner=None):
    """The uploads, with all that goes on beside them; returns the readings, the first while idle, the deliveries, and what
    failed. `args`: what `options` gives."""
    healthy(server)
    time.sleep(REST / 2)
    token, began, readings, wrong = (work / "token").read_text(), time.monotonic(), [], []
    pusher = Timed(server=server.upload, state=work / "state", root=work, out=io.StringIO(), env={"ATLAS_TOKEN_FILE": str(work / "token")})
    pusher.requests = []
    if args.whole:
        pusher.state.mkdir(exist_ok=True)
        (pusher.state / WHOLE).touch()
    github, waiting = GitHub(server, secret, bundles.sample, began, owner), Waiting(server, token, args.loads, ledger)

    def show(*values):
        for file in (out, sys.stdout):  # there too, at once: the log of a job that is stopped has what there was
            print("\t".join(map(str, values)), file=file, flush=True)

    def read(n, patches=""):
        now, sent, upload = server.read(), github.since(), ["", "", ""]
        if pusher.requests:
            begins, ends, sizes = zip(*pusher.requests)
            upload = [f"{begins[0] - began:.1f}", f"{ends[-1] - begins[0]:.1f}", sum(sizes)]
        show(n, patches, *upload, *(f"{size / MIB:.1f}" for size in (now.written, now.anon, now.container)), now.threads,
             len(sent), sum(one.status != 202 for one in sent), f"{max((one.seconds for one in sent), default=0):.1f}",
             len(now.blocks), f"{sum(now.blocks) / MIB:.1f}")
        return now

    show(*COLUMNS)
    try:
        readings.append(read("idle"))
        for n, patches in enumerate((0, *itertools.islice(itertools.cycle(PATCHES), args.count))):  # first the whole bundle
            if n == 1:
                if owner:
                    owner.start(server)
                github.start()
                waiting.start()
                if ledger:
                    ledger.start(server)
            still = n and args.still is not None
            if n and not still:
                bundles.next(patches)
            pusher.requests = []
            try:
                if still:
                    time.sleep(args.still / args.count)
                else:
                    pusher.deliver(bundles.root, 1, None, GENERATOR, token)
                if n and args.compare and n % args.compare == 0:
                    pusher.compare(token)
                    if "as they were uploaded" not in pusher.out.getvalue().splitlines()[-1]:
                        wrong.append(f"upload {n}: the server does not have its files as they were uploaded")
                if n % 3 == 0 and fetched(server, "core.json", packed=True) != bundles.listed["core.json"][1]:
                    wrong.append(f"upload {n}: a page gets another core.json")
            except (PushError, OSError) as e:
                wrong.append(f"upload {n}: {e}")
            readings.append(read(n, "" if still else patches))
        github.end()
        time.sleep(REST)
        pusher.requests = []
        read("rest")
    except (OSError, RuntimeError, subprocess.CalledProcessError) as e:
        wrong.append(f"after {len(readings) - 1} uploads it went no further: {e}")
    waiting.over.set()
    github.end()
    if owner:
        wrong += owner.wrong + owner.lost()
        owner.over.set()
        if not owner.took:
            wrong.append("commands: none was taken")
        print(f"commands that took more than {LONG} s: {sum(one > LONG for one in owner.took)}; sent again after: {dict(owner.again)}", file=sys.stderr)
        pushes, others = ([one.seconds for one in github.sent if one.status == 202 and (one.event == "push" and one.burst in owner.bursts) == with_one]
                          for with_one in (True, False))
        for what, took in (("commands, taken", owner.took), ("pushes that came with one, a 202", pushes), ("other deliveries, a 202", others)):
            if took:
                print(f"{len(took)} {what} after p50 {rank(took, 50):.2f}, p95 {rank(took, 95):.2f}, max {max(took):.2f} s", file=sys.stderr)
    if ledger and len(readings) > 1:
        ledger.end()
        wrong += ledger.wrong
        if ledger.took:
            print(f"{len(ledger.took)} events written, after p50 {rank(ledger.took, 50):.2f}, max {max(ledger.took):.2f} s", file=sys.stderr)
    print(f"the requests that wait: {dict(waiting.answers)}", file=sys.stderr)
    if set(waiting.answers) - {"answered", "reload"}:
        wrong.append(f"requests that wait: {dict(waiting.answers)}")
    return readings, github.sent, wrong


def judge(readings, sent, limit):
    """What the readings and the deliveries say against the server; `limit`: the MiB the container may have, None for any."""
    wrong = [] if sent else ["deliveries: there was none"]
    late = collections.Counter("202 too late" if one.status == 202 else one.status for one in sent if one.status != 202 or one.seconds >= LATE)
    if late:
        what = ", ".join(f"{status}: {n}" for status, n in late.most_common())
        wrong.append(f"deliveries: {sum(late.values())} of {len(sent)} had no 202 within {LATE} s ({what})")
    most = max(one.container for one in readings) / MIB
    if limit and most > limit:
        wrong.append(f"memory: the container had {most:.0f} MiB, and may have {limit}")
    return wrong


def options(argv=None):
    ap = argparse.ArgumentParser(description=" ".join(__doc__.split("\n\n")[0].split()), epilog="What it does is in the head of the file.")
    ap.add_argument("--work", required=True, type=Path, help="a new directory, for all it writes: some 400 MB, better on another disk than the volume")
    ap.add_argument("--out", required=True, type=Path, help="the rows, as TSV")
    ap.add_argument("--count", type=int, default=36, help="how many uploads after the first")
    ap.add_argument("--write", type=float, help="MiB a second the container may write; without this and --flush 3")
    ap.add_argument("--flush", type=int, metavar="MS", help="milliseconds each flush takes more")
    ap.add_argument("--whole", action="store_true", help="upload the whole bundle in one request each time")
    ap.add_argument("--still", type=float, metavar="SECONDS", help="upload nothing after the first, for so long, with as many rows")
    ap.add_argument("--ledger", type=Path, metavar="EVENTS", help="with a ledger: the directory `events` of koine's branch `ledger`")
    ap.add_argument("--postgres", metavar="CONTAINER", help="its database: a running container of the image postgres, which publishes the ports 8080 to 8082")
    ap.add_argument("--loads", type=int, default=0, help="browsers that load the ledger's projection whole, again and again")
    ap.add_argument("--compare", type=int, default=0, metavar="N", help="have the server read its files again after every Nth upload")
    ap.add_argument("--commands", choices=("one", "each"), help="the owner's commands, one after the other or one with each burst of deliveries")
    ap.add_argument("--env", action="append", default=[], metavar="NAME=VALUE", help="a variable of the container")
    ap.add_argument("--engine", default="docker")
    ap.add_argument("image")
    args = ap.parse_args(argv)
    if (args.ledger is None) != (args.postgres is None) or args.loads and args.ledger is None:
        ap.error("--ledger and --postgres go together, and --loads needs them")
    if not args.write and not args.flush:
        args.write = 3
    return args


def main(argv=None):
    args = options(argv)
    began, work = time.monotonic(), args.work.resolve()
    work.mkdir(parents=True)
    token, secret = work / "token", work / "secret"
    for file in (token, secret):
        file.write_text(secrets.token_hex(24))
        file.chmod(0o644)  # readable by the image's uid
    bundles = Bundles(Sample(1), work)
    ledger = Ledger(args.engine, args.postgres, args.ledger, work) if args.ledger else None
    owner = Owner(work, args.commands == "each") if args.commands else None
    server = Slow(args.engine, args.image, token, (secret, REPO, GENERATOR), args.env, args.write and int(args.write * MIB), args.flush, ledger, owner)
    wrong = ["it did not come to its end"]
    try:
        server.check()
        with open(args.out, "w") as out:
            readings, sent, wrong = measure(server, work, out, bundles, secret.read_text(), args, ledger, owner)
        with open(args.out.with_name(f"{args.out.stem}-deliveries.tsv"), "w") as out:
            print("\t".join(["at_s", *Delivery._fields[1:]]), file=out)
            for one in sorted(sent, key=lambda one: one.at):
                print(f"{one.at:.1f}", *one[1:-1], f"{one.seconds:.2f}", sep="\t", file=out)
        took = [one.seconds for one in sent if one.status == 202]
        if took:
            print(f"{len(took)} of {len(sent)} deliveries got a 202, after p50 {rank(took, 50):.2f}, p95 {rank(took, 95):.2f}, max {max(took):.2f} s",
                  file=sys.stderr)
        if readings:
            said = judge(readings, sent, MOST if ledger else None)
            (owner.slow if owner and owner.each else wrong).extend(said)
        with contextlib.suppress(OSError, RuntimeError, subprocess.CalledProcessError):  # it is gone
            print("\n".join(server.said()), file=sys.stderr)
    finally:
        end = server.end()
        if wrong:
            print(end, file=sys.stderr)
    if end.startswith("killed for its memory: true"):
        wrong.append("memory: the server was killed for it")
    print(f"all of it took {time.monotonic() - began:.0f} s", file=sys.stderr)
    for line in owner.slow if owner else ():
        print(f"NOTE {line}", file=sys.stderr)
    for line in wrong:
        print(f"FAIL {line}", file=sys.stderr)
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
