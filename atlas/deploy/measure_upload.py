"""How much memory the server takes for a bundle three times as large as today's, in a small container (koine/0.4/A00/T03,
case 13 of koine's progress/data/koine-0.4/a00-t03-cases.tsv).

    docker build -t atlas:measure -f deploy/Dockerfile .          # from atlas/, with some dist/index.html
    python3 deploy/measure_upload.py --work <new directory> --out <rows.tsv> atlas:measure

The bundle is made up from a fixed seed (`Sample`): as many elements, of the same sizes, as the real one of NOW had, times
--scale. The pusher of this checkout uploads it to an empty server; then, as patches, one in which the commit moved and 45% of
the entities and of the backlinks are others, so that each of the two patches is nearly half of its file, the most a patch may
be; then it has the server read all of it again. The container has half a processor and 512 MiB, without swap; /data is a volume
on the disk, as what is on a tmpfs would count as its memory, and /tmp has 64 MB, too few to put a request there.

What counts is the server's VmHWM, set back before each step, less its VmRSS while idle: the cgroup's memory.peak has the file
cache in it, and is at the limit after a few hundred megabytes whatever the server does. Where VmHWM cannot be set back, it is
the largest VmRSS of a sample every 50 ms, and `peak by` says so. `anon` is the cgroup's, for comparison.

Fails when a step takes more than MORE above idle, a request has 64 MiB or more, a page does not get what was uploaded, or the
sample is not like a real bundle: compressed to between a third and an eighth, with the two patches 40% to 50% of their files.
"""

import argparse
import gzip
import hashlib
import hmac
import io
import json
import random
import secrets
import subprocess
import sys
import tarfile
import threading
import time
import urllib.request
import uuid
from pathlib import Path

from atlas_pusher.pusher import Pusher
from atlas_server.bundle import MAX_PART

NOW = "2026-12-26"  # the day of these numbers
# How many elements each list has, and the mean bytes of one.
COUNTS = {"entities": (19_548, 1671), "edges": (4_402, 259), "diagnostics": (906, 382), "backlinks": (10_263, 1103), "commits": (2_091, 168),
          "events": (9_745, 361)}
DOCS, DOCS_BYTES = 168, 67_977_303
DOCS_DECILES = (11_304, 171_720, 281_477, 319_626, 377_058, 441_178, 483_663, 509_197, 517_455, 520_933, 1_232_430)
CHANGED = 0.45
MIB = 1 << 20
MORE = 100 * MIB
COLUMNS = ["step", "seconds", "requests", "largest_body", "bodies", "idle_mib", "peak_mib", "more_mib", "peak_by", "anon_mib"]


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode()


def core_of(head, entities, edges, diagnostics):
    """core.json at the commit `head`, of the elements of its lists."""
    return b"".join((b'{"schema":1,"generatedAt":"', head[:1].encode(), b'","repos":', compact([{"key": "casxi-build", "head": head}]), b',"entities":[',
                     entities, b'],"edges":[', edges, b'],"diagnostics":[', diagnostics, b"]}"))


def timeline_of(commits, events):
    return b"".join((b'{"commits":[', commits, b'],"events":[', events, b"]}"))


def manifest_of(head, listed):
    """The manifest of a bundle: `listed` has the size and SHA-256 of each file."""
    return compact({"schema": 1, "generatedAt": f"{NOW}T00:00:00Z", "buildHead": head, "repos": [{"key": "casxi-build", "ref": "origin/main", "head": head}],
                    "files": [{"file": name, "bytes": size, "sha256": sha} for name, (size, sha) in listed.items()]})


class Sample:
    """The made-up bundles. An element depends on the seed, its list, its number and its version alone, so the second bundle has
    those of the first but for the ones it changes."""

    def __init__(self, scale, seed=1):
        self.scale, self.seed, rng = scale, seed, random.Random(seed)
        letters, signs = "abcdefghijklmnopqrstuvwxyz", [chr(c) for c in range(0x4E00, 0x4E00 + 2000)]
        words = ["".join(rng.choices(letters, k=rng.randint(2, 10))) for _ in range(2000)] + ["".join(rng.choices(signs, k=rng.randint(1, 4))) for _ in range(700)]
        rng.shuffle(words)
        # Some phrases often and most seldom, as in what people write: evenly drawn words would compress half as well.
        phrases = [" ".join(rng.choices(words, k=rng.randint(2, 6))) for _ in range(6000)]
        self.pool = " ".join(rng.choices(phrases, [1 / (n + 4) for n in range(len(phrases))], k=400_000))
        self.wide = len(self.pool.encode()) / len(self.pool)  # bytes of a character

    def text(self, rng, size):
        n = max(1, int(size / self.wide))
        at = rng.randrange(len(self.pool) - n)
        return self.pool[at:at + n]

    def element(self, kind, i, version, head):
        rng, size = random.Random(f"{self.seed} {kind} {i} {version}"), COUNTS[kind][1]
        if kind == "backlinks":
            return compact(f"e{i}") + b":" + compact([{"from": f"e{rng.randrange(20_000)}", "kind": "mentions", "in": f"plans/{rng.randrange(300)}.md", "line": rng.randrange(4000)}
                                                      for _ in range(size // 64)])
        value = {"id": f"{kind}/{i}", "kind": kind, "at": rng.randrange(10**9), "text": ""}
        if kind == "entities":
            value["src"] = {"repo": "casxi-build", "path": f"plans/{i % 300}.md", "line": rng.randrange(4000), "sha": head}
        value["text"] = self.text(rng, size - len(compact(value)))
        return compact(value)

    def elements(self, kind, head, second=False):
        """The elements of a list, one after another with commas."""
        other = lambda i: second and random.Random(f"{self.seed} other {kind} {i}").random() < CHANGED  # noqa: E731
        return b",".join(self.element(kind, i, int(other(i)), head) for i in range(int(COUNTS[kind][0] * self.scale)))

    def files(self, second=False):
        """The files of a bundle, one after another."""
        head = ("b" if second else "a") * 40
        of = lambda kind, change=False: self.elements(kind, head, second and change)  # noqa: E731
        yield "core.json", core_of(head, of("entities", True), of("edges"), of("diagnostics"))
        yield "timeline.json", timeline_of(of("commits"), of("events"))
        yield "backlinks.json", b"{" + of("backlinks", True) + b"}"
        yield "search.json", b"[]"
        n = int(DOCS * self.scale)
        # Along the deciles, and then all by the same factor to the sum.
        sizes = []
        for i in range(n):
            at = 10 * i / n
            low, high = DOCS_DECILES[int(at)], DOCS_DECILES[int(at) + 1]
            sizes.append(low + (high - low) * (at - int(at)))
        factor = DOCS_BYTES * self.scale / sum(sizes)
        for i, size in enumerate(sizes):
            rng, members = random.Random(f"{self.seed} docs {i}"), max(1, int(size / 20_000))
            yield f"docs/made-{i}.json", compact({f"docs/made/{i}-{m}.md": self.text(rng, size * factor / members) for m in range(members)})

    def write(self, root, second=False):
        """Write a bundle to the new directory `root`; returns the bytes of its files, and the size and SHA-256 of each."""
        (root / "docs").mkdir(parents=True)
        listed = {}
        for name, data in self.files(second):
            (root / name).write_bytes(data)
            listed[name] = len(data), hashlib.sha256(data).hexdigest()
        (root / "manifest.json").write_bytes(manifest_of(("b" if second else "a") * 40, listed))
        return listed


class Container:
    """The server in its image, run as by smoke-container.py but for the limits and the volume above. `hooks`: with the port for
    GitHub's deliveries too, the file of its secret, the repositories and the commit the server is to say it is of; and then
    `arguments`, more of the server's. `options`: more of the engine's `run`. `network`: a container whose network this one is to
    share, and which publishes its ports."""

    def __init__(self, engine, image, token_file, hooks=None, options=(), arguments=(), network=None):
        self.engine, self.name = engine, "atlas-measure-" + secrets.token_hex(4)
        self.run("volume", "create", self.name)
        self.publisher, ports = network or self.name, ("8080", "8081", *(["8082"] if hooks else []))
        reached = [f"--network=container:{network}"] if network else [f"--publish=127.0.0.1::{port}" for port in ports]
        # Not --rm: a container that was killed for its memory is looked at first (`end`).
        self.run("run", "-d", "--name", self.name, "--cpus", "0.5", "--memory", "512m", "--memory-swap", "512m", *reached,
                 "--read-only", "--tmpfs", "/tmp:size=64m", "-v", f"{self.name}:/data", "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
                 "-v", f"{token_file}:/run/secrets/atlas/upload-token:ro", *options, *([image] if hooks is None else self.hooked(image, *hooks)), *arguments)
        self.pages, self.upload = map(self.address, ("8080/tcp", "8081/tcp"))
        self.hooks = None if hooks is None else self.address("8082/tcp")
        self.pid = int(self.run("inspect", "--format", "{{.State.Pid}}", self.name))

    def run(self, *args, check=True):
        done = subprocess.run([self.engine, *args], capture_output=True, text=True)
        if check and done.returncode:
            raise RuntimeError(f"{self.engine} {args[0]} exited {done.returncode}: {done.stderr.strip()}")
        return done.stdout.strip()

    def address(self, port):
        return f"http://127.0.0.1:{self.run('port', self.publisher, port).splitlines()[0].rpartition(':')[2]}"

    @staticmethod
    def hooked(image, secret_file, repos, commit):
        secrets = "/run/secrets/atlas"
        return ["-v", f"{secret_file}:{secrets}/hooks-secret:ro", image, "serve", "--site", "/app/site", "--data", "/data",
                "--bind", "0.0.0.0", "--token-file", f"{secrets}/upload-token", "--hooks-secret-file", f"{secrets}/hooks-secret",
                "--hooks-repos", repos, "--commit", commit]

    def status(self, field):
        """A number of the server's /proc/<pid>/status; it is process 1 of the container."""
        for line in Path(f"/proc/{self.pid}/status").read_text().splitlines():
            if line.startswith(field + ":"):
                return int(line.split()[1])
        raise RuntimeError(f"/proc/{self.pid}/status has no {field}")

    def memory(self, field):
        """One that is an amount of memory, in bytes."""
        return self.status(field) << 10

    def forget_peak(self):
        """Set VmHWM back to VmRSS; whether that worked."""
        done = subprocess.run([self.engine, "exec", self.name, "sh", "-c", "echo 5 > /proc/1/clear_refs"], capture_output=True)
        return done.returncode == 0

    def anon(self):
        for line in self.run("exec", self.name, "cat", "/sys/fs/cgroup/memory.stat").splitlines():
            if line.startswith("anon "):
                return int(line.split()[1])
        return -1

    def end(self):
        """Take it away; returns how it was: whether it was killed for its memory, its exit code, whether it still ran, and its log."""
        state = self.run("inspect", "--format", "killed for its memory: {{.State.OOMKilled}}, exit {{.State.ExitCode}}, running: {{.State.Running}}", self.name, check=False)
        log = subprocess.run([self.engine, "logs", "--tail", "40", self.name], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True).stdout
        self.run("rm", "-f", self.name, check=False)
        self.run("volume", "rm", self.name, check=False)
        return f"{state}\n{log}"


class Peak:
    """The most memory of the server while the block runs."""

    def __init__(self, server):
        self.server = server

    def __enter__(self):
        self.by = "VmHWM" if self.server.forget_peak() else "VmRSS every 50 ms"
        self.most, self.over = 0, threading.Event()
        self.thread = threading.Thread(target=self.sample, daemon=True)
        self.thread.start()
        return self

    def sample(self):
        while not self.over.wait(0.05):
            try:
                self.most = max(self.most, self.server.memory("VmRSS"))
            except (OSError, RuntimeError):  # it is gone, which the upload meets too
                return

    def __exit__(self, *_):
        self.over.set()
        self.thread.join()

    def bytes(self):
        return self.server.memory("VmHWM") if self.by == "VmHWM" else self.most


def fetched(server, name, packed=False):
    """The SHA-256 of a file as a page gets it; `packed`: from its compressed copy, as a browser does."""
    digest, headers = hashlib.sha256(), {"X-authentik-username": "measure", **({"Accept-Encoding": "gzip"} if packed else {})}
    with urllib.request.urlopen(urllib.request.Request(f"{server.pages}/data/{name}", headers=headers), timeout=120) as r:
        file = gzip.GzipFile(fileobj=r) if packed else r
        while data := file.read(MIB):
            digest.update(data)
    return digest.hexdigest()


def hook(server, secret, event, body, timeout=30):
    """Deliver `body` to the server's hooks port, signed as GitHub does; returns the status."""
    signed = "sha256=" + hmac.digest(secret.encode(), body, "sha256").hex()
    request = urllib.request.Request(server.hooks + "/github", data=body, headers={
        "Content-Type": "application/json", "X-GitHub-Event": event, "X-GitHub-Delivery": str(uuid.uuid4()), "X-Hub-Signature-256": signed})
    with urllib.request.urlopen(request, timeout=timeout) as r:
        r.read()
        return r.status


def healthy(server):
    for _ in range(150):
        try:
            with urllib.request.urlopen(server.pages + "/api/health", timeout=5):
                return
        except OSError:
            time.sleep(0.2)
    raise RuntimeError("the server does not answer")


def measure(server, work, out, first, second):
    """The three steps; returns what is not as it has to be."""
    wrong, bodies = [], []
    said = io.StringIO()
    pusher = Pusher(server=server.upload, state=work / "state", root=work, out=said, env={"ATLAS_TOKEN_FILE": str(work / "token")})
    token, request = (work / "token").read_text(), pusher.request

    def recorded(token, data=b"", headers=None, length=None):
        if length is not None:
            with tarfile.open(fileobj=data, mode="r|gz") as tf:
                bodies.append((length, {m.name: m.size for m in tf}))
            data.seek(0)
        return request(token, data, headers, length)

    pusher.request = recorded
    healthy(server)
    with urllib.request.urlopen(urllib.request.Request(server.pages + "/", headers={"X-authentik-username": "measure"}), timeout=30) as r:
        r.read()
    time.sleep(5)
    idle = server.memory("VmRSS")
    print("\t".join(COLUMNS), file=out, flush=True)
    steps = (("the whole bundle in parts", first, lambda: pusher.deliver(work / "first", 1, None, "1" * 40, token)),
             ("patches of nearly half", second, lambda: pusher.deliver(work / "second", 1, None, "1" * 40, token)), ("read again", second, lambda: pusher.compare(token)))
    for step, listed, do in steps:
        bodies.clear()
        with Peak(server) as peak:
            began = time.monotonic()
            do()
            seconds = time.monotonic() - began
            if fetched(server, "core.json") != listed["core.json"][1]:
                wrong.append(f"{step}: a page gets another core.json than was uploaded")
        most, sizes = peak.bytes(), [length for length, _ in bodies]
        row = [step, f"{seconds:.1f}", len(sizes), max(sizes, default=0), sum(sizes), *(f"{n / MIB:.1f}" for n in (idle, most, most - idle)), peak.by, f"{server.anon() / MIB:.1f}"]
        print("\t".join(map(str, row)), file=out, flush=True)
        print(said.getvalue().splitlines()[-1], file=sys.stderr)
        if most - idle > MORE:
            wrong.append(f"{step}: {(most - idle) / MIB:.1f} MiB more than idle")
        if max(sizes, default=0) >= MAX_PART:
            wrong.append(f"{step}: a request of {max(sizes)} bytes")
        if listed is first:
            ratio = sum(size for size, _ in first.values()) / sum(sizes)
            print(f"the sample compresses {ratio:.1f} times", file=sys.stderr)
            if not 3 <= ratio <= 8:
                wrong.append(f"the sample compresses {ratio:.1f} times, and a real bundle 3 to 8")
        elif sizes:
            for name in ("core.json", "backlinks.json"):
                share = sum(members.get(name + ".patch", 0) for _, members in bodies) / second[name][0]
                print(f"the patch of {name} is {100 * share:.1f}% of it", file=sys.stderr)
                if not 0.4 <= share <= 0.5:
                    wrong.append(f"the patch of {name} is {100 * share:.1f}% of it, not 40% to 50%")
    if sizes or "compared: the server has its" not in said.getvalue():
        wrong.append("the server did not have its files as they were uploaded")
    return wrong


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0], epilog="What it does is in the head of the file.")
    ap.add_argument("--work", required=True, type=Path, help="a new directory, for all it writes: some 1.5 GB")
    ap.add_argument("--out", required=True, type=Path, help="the rows, as TSV")
    ap.add_argument("--scale", type=float, default=3, help=f"how many times the bundle of {NOW}")
    ap.add_argument("--engine", default="docker")
    ap.add_argument("image")
    args = ap.parse_args(argv)
    began, work = time.monotonic(), args.work.resolve()
    work.mkdir(parents=True)
    (work / "token").write_text(secrets.token_hex(24))
    (work / "token").chmod(0o644)  # readable by the image's uid
    sample = Sample(args.scale)
    first, second = sample.write(work / "first"), sample.write(work / "second", second=True)
    print(f"made {sum(size for size, _ in first.values())} bytes in {len(first)} files, core.json {first['core.json'][0]}, backlinks.json {first['backlinks.json'][0]}, "
          f"timeline.json {first['timeline.json'][0]}: {time.monotonic() - began:.0f} s", file=sys.stderr)
    server = Container(args.engine, args.image, work / "token")
    wrong = ["it did not come to its end"]
    try:
        with open(args.out, "w") as out:
            wrong = measure(server, work, out, first, second)
    finally:
        end = server.end()
        if wrong:
            print(end, file=sys.stderr)
    print(args.out.read_text(), end="")
    print(f"all of it took {time.monotonic() - began:.0f} s", file=sys.stderr)
    for line in wrong:
        print(f"FAIL {line}", file=sys.stderr)
    return 1 if wrong else 0


if __name__ == "__main__":
    sys.exit(main())
