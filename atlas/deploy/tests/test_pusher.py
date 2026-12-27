"""The pusher: change detection, mirror isolation, the volume check, the token, the
deterministic tarball and refusal to upload an invalid bundle, against a local server."""

import gzip
import hashlib
import http.client
import io
import json
import os
import re
import subprocess
import sys
import tarfile
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest import mock

from atlas_pusher import pusher
from atlas_pusher.pusher import Pusher, PushError, check_bundle, pack, read_token, volume_mounted
from atlas_server.server import Site, make_servers
from atlas_server.store import Store

from .helpers import BUILD_HEAD, COMMIT, ROOT, TOKEN, commit, contents, git, make_remote, manifest_for, write_bundle

OTHER = "2" * 40


class PackTest(unittest.TestCase):
    def test_tarball_is_deterministic(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "data"
            write_bundle(root)
            manifest = check_bundle(root)
            one, two = Path(tmp) / "one.tar.gz", Path(tmp) / "two.tar.gz"
            size, sha = pack(root, manifest, one)
            os.utime(root / "core.json", (1, 1))
            os.chmod(root / "search.json", 0o600)
            self.assertEqual(pack(root, manifest, two), (size, sha))
            data = one.read_bytes()
            self.assertEqual(data[4:8], b"\0\0\0\0")  # gzip mtime 0
            self.assertEqual(data[3] & 0x08, 0)  # no file name in the gzip header
            with tarfile.open(one, "r:gz") as tf:
                members = tf.getmembers()
            self.assertEqual([m.name for m in members],
                             ["manifest.json", "backlinks.json", "core.json", "docs/plans-0.json", "search.json",
                              "timeline.json"])
            for m in members:
                self.assertEqual((m.mtime, m.mode, m.uid, m.gid, m.uname, m.gname, m.type),
                                 (0, 0o644, 0, 0, "", "", tarfile.REGTYPE))


class CheckBundleTest(unittest.TestCase):
    def check(self, mutate, pattern, heads=None, **kw):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "data"
            files = mutate(contents()) if mutate else contents()
            write_bundle(root, files, **kw)
            with self.assertRaisesRegex(PushError, pattern):
                check_bundle(root, heads=heads)

    def test_refusals(self):
        self.check(None, "fixture", fixture=True)
        self.check(None, "no casxi-build commit", build_head="")
        self.check(None, "schema 2", schema=2)
        self.check(None, "not generated from the mirrored casxi-build head", heads={"casxi-build": OTHER})
        self.check(None, "read kalyx", heads={"casxi-build": BUILD_HEAD},
                   repos=[{"key": "casxi-build", "ref": "origin/main", "head": BUILD_HEAD},
                          {"key": "kalyx", "ref": "origin/main", "head": OTHER}])
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "data"
            write_bundle(root)
            (root / "docs" / "stale-0.json").write_text("{}")
            with self.assertRaisesRegex(PushError, "stale-0.json is not in the manifest"):
                check_bundle(root)
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "data"
            files = {**contents(), "search.json": b"[1, 2"}
            write_bundle(root, files)
            with self.assertRaisesRegex(PushError, "search.json is not JSON"):
                check_bundle(root)


class EnvironmentTest(unittest.TestCase):
    def test_app_dir_finds_the_site_at_the_root_or_in_atlas(self):
        with tempfile.TemporaryDirectory() as t:
            root = Path(t)
            with self.assertRaises(pusher.PushError):
                pusher.app_dir(root)
            (root / "atlas").mkdir()
            (root / "atlas" / "package.json").write_text("{}")
            self.assertEqual(pusher.app_dir(root), root / "atlas")      # koine after the import
            (root / "package.json").write_text("{}")
            self.assertEqual(pusher.app_dir(root), root)                # casxi-atlas, imported commits

    def test_sources_are_the_extractor_repositories(self):
        text = (ROOT / "extractor" / "lib" / "repos.ts").read_text()
        keys = re.findall(r"'([a-z-]+)'", re.search(r"REPO_KEYS = \[(.*?)\]", text, re.S).group(1))
        self.assertEqual(list(pusher.SOURCES), keys)

    def test_volume_check(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.assertFalse(volume_mounted(Path(tmp) / "missing"))
            link = Path(tmp) / "Repository"
            link.symlink_to(Path(tmp) / "unmounted-volume")
            self.assertFalse(volume_mounted(link))  # a dangling link: the volume is not mounted
            real = os.path.realpath(tmp)
            with mock.patch("os.path.ismount", side_effect=lambda p: str(p) == "/"):
                self.assertFalse(volume_mounted(tmp))  # on the system disk
            with mock.patch("os.path.ismount", side_effect=lambda p: str(p) in ("/", real)):
                self.assertTrue(volume_mounted(tmp))

    def test_unmounted_volume_is_a_quiet_no_op(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = io.StringIO()
            p = Pusher(root=Path(tmp) / "Repository", out=out, env={})
            self.assertEqual(p.run(), 0)
            self.assertEqual(out.getvalue(), "")
            self.assertFalse((Path(tmp) / "Repository").exists())

    def test_token_sources(self):
        with tempfile.TemporaryDirectory() as tmp:
            f = Path(tmp) / "token"
            f.write_text(TOKEN + "\n")
            self.assertEqual(read_token({"ATLAS_TOKEN_FILE": str(f)}), TOKEN)
        calls = []

        def keychain(args, **kw):
            calls.append(args)
            return subprocess.CompletedProcess(args, 0, stdout=TOKEN + "\n", stderr="")

        self.assertEqual(read_token({}, keychain, "darwin"), TOKEN)
        self.assertEqual(calls, [["security", "find-generic-password", "-s", "atlas-upload", "-w"]])
        missing = lambda args, **kw: subprocess.CompletedProcess(args, 44, stdout="", stderr="not found")  # noqa: E731
        with self.assertRaisesRegex(PushError, "set ATLAS_TOKEN_FILE or add the Keychain item 'atlas-upload'"):
            read_token({}, missing, "darwin")
        with self.assertRaisesRegex(PushError, "set ATLAS_TOKEN_FILE"):
            read_token({}, keychain, "linux")

    def test_server_default_and_override(self):
        self.assertEqual(Pusher(root="/nonexistent", env={}).server, "https://atlas.lab.erthoaers.com")
        self.assertEqual(Pusher(root="/nonexistent", env={"ATLAS_SERVER": "http://127.0.0.1:9/"}).server,
                         "http://127.0.0.1:9")
        self.assertEqual(Pusher(server="http://127.0.0.1:8", root="/nonexistent",
                                env={"ATLAS_SERVER": "http://127.0.0.1:9"}).server, "http://127.0.0.1:8")

    def test_up_to_date(self):
        served = {"current": {"generator": COMMIT, "repos": [{"key": "casxi-build", "head": BUILD_HEAD}]}}
        self.assertTrue(Pusher.up_to_date(served, {"casxi-build": BUILD_HEAD, "kyto": None}, COMMIT))
        self.assertFalse(Pusher.up_to_date(served, {"casxi-build": OTHER}, COMMIT))
        self.assertFalse(Pusher.up_to_date(served, {"casxi-build": BUILD_HEAD}, OTHER))
        self.assertFalse(Pusher.up_to_date({"current": None}, {"casxi-build": BUILD_HEAD}, COMMIT))
        both = {"current": {"generator": COMMIT, "repos": [{"key": "casxi-build", "head": BUILD_HEAD},
                                                           {"key": "kyto", "head": BUILD_HEAD}]}}
        self.assertFalse(Pusher.up_to_date(both, {"casxi-build": BUILD_HEAD, "kyto": OTHER}, COMMIT))
        self.assertFalse(Pusher.up_to_date(both, {"casxi-build": BUILD_HEAD, "kyto": None}, COMMIT))  # deleted
        # A repository the served bundle did not read does not count.
        self.assertTrue(Pusher.up_to_date(served, {"casxi-build": BUILD_HEAD, "kyto": OTHER}, COMMIT))


class FakeGenerator(Pusher):
    """Stands in for the atlas checkout and its extractor: writes a small bundle that
    names the mirrored heads, as the extractor does."""

    def __init__(self, *args, corrupt=False, failing=0, refusing=0, **kw):
        super().__init__(*args, **kw)
        self.generated, self.prepared, self.corrupt, self.failing, self.refusing = [], [], corrupt, failing, refusing
        self.reviews = []  # the review file each generation was given

    def volume_mounted(self):
        return True

    def prepare_generator(self, commit):
        self.prepared.append(commit)
        return self.state / "atlas"

    def generate(self, atlas_dir, out_dir, review=None):
        self.reviews.append(review)
        if self.failing:
            # As the real extractor fails: an error line above a stack trace, via run_cmd.
            self.failing -= 1
            script = "import sys; print('TypeError: Cannot read properties of undefined', file=sys.stderr); " \
                     "[print(f'    at frame{i}', file=sys.stderr) for i in range(8)]; sys.exit(1)"
            self.run_cmd([sys.executable, "-c", script])
        if self.refusing:
            # A usage error of the extractor (sync returns 2).
            self.refusing -= 1
            self.run_cmd([sys.executable, "-c", "import sys; print('--ledger-review f: not JSON', file=sys.stderr); sys.exit(2)"])
        repos = self.state / "repos"
        heads = {d.name: git("rev-parse", "refs/remotes/origin/main", cwd=d) for d in sorted(repos.iterdir())}
        self.generated.append(heads)
        out_dir.mkdir(parents=True, exist_ok=True)
        for old in out_dir.rglob("*.json"):
            old.unlink()
        files = contents(heads["casxi-build"][:8])
        manifest = manifest_for(files, build_head=heads["casxi-build"],
                                repos=[{"key": k, "ref": "origin/main", "head": h} for k, h in heads.items()])
        if self.corrupt:
            files = {**files, "core.json": files["core.json"] + b" "}
        write_bundle(out_dir, files, manifest)


class ReviewingGenerator(FakeGenerator):
    """A generator checkout that holds the periodic review (ledger/review/main.ts): its runs are
    recorded, and each writes a result file and exits with `code`."""

    def __init__(self, *args, code=1, **kw):
        super().__init__(*args, **kw)
        self.code, self.ran, self.mains = code, [], []

    def prepare_generator(self, commit):
        app = super().prepare_generator(commit)
        (app / "ledger" / "review").mkdir(parents=True, exist_ok=True)
        (app / "ledger" / "review" / "main.ts").write_text("// the review\n")
        return app

    def run_review(self, atlas_dir, out, main, ledger):
        self.ran.append(ledger)
        self.mains.append(main)
        if self.code in (0, 1):
            Path(out).write_text(json.dumps({"main": main, "ledger": ledger, "diagnostics": [
                {"level": "error", "code": "ledger-reconcile-mismatch", "message": "m"}]}) + "\n")
        return self.code, '{"levels":{"error":1}}\n', "ledger:review: git failed\n" if self.code == 3 else ""


class Clock:
    """The pusher's clock for the reviews' interval, moved by hand."""

    def __init__(self, t=1_800_000_000):
        self.t = t

    def __call__(self):
        return self.t


HOUR = 3600


class EndToEndTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        base = Path(self.tmp.name)
        self.build_url, self.build_work = make_remote(base, "casxi-build", "build one")
        self.krepi_url, _ = make_remote(base, "krepi", "krepi one")
        # The owner's shared checkout, with work in progress: the pusher must never touch it.
        self.shared = base / "shared" / "casxi-build"
        git("clone", "--quiet", self.build_url, str(self.shared))
        (self.shared / "draft.md").write_text("unsaved work\n")
        self.shared_before = self.snapshot(self.shared)
        site = base / "site"
        site.mkdir()
        (site / "index.html").write_text("<!doctype html><title>t</title>")
        self.store = Store(base / "volume")
        self.logs = []
        self.servers = make_servers(Site(site), self.store, TOKEN, COMMIT, port=0, upload_port=0, log=self.logs.append)
        for s in self.servers:
            threading.Thread(target=s.serve_forever, args=(0.02,), daemon=True).start()
        token = base / "token"
        token.write_text(TOKEN)
        self.env = {"PATH": os.environ.get("PATH", ""), "HOME": str(base), "ATLAS_TOKEN_FILE": str(token),
                    "GIT_CONFIG_GLOBAL": "/dev/null", "GIT_CONFIG_NOSYSTEM": "1"}
        self.state = base / "state"

    def tearDown(self):
        for s in self.servers:
            s.shutdown()
            s.server_close()
        self.tmp.cleanup()

    @staticmethod
    def snapshot(repo):
        return (git("rev-parse", "HEAD", cwd=repo), git("for-each-ref", cwd=repo),
                git("status", "--porcelain", "--untracked-files=all", cwd=repo))

    def pusher(self, **kw):
        out = io.StringIO()
        p = FakeGenerator(server=f"http://127.0.0.1:{self.servers[1].server_port}", state=self.state,
                          root=self.tmp.name, sources={"casxi-build": self.build_url, "krepi": self.krepi_url},
                          out=out, env=self.env, **kw)
        return p, out

    def test_change_detection_and_mirror_isolation(self):
        p, out = self.pusher()
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual(p.prepared, [COMMIT])  # the server's commit is the generator
        cur = self.store.current()
        build_head = git("rev-parse", "HEAD", cwd=self.build_work)
        self.assertEqual((cur.meta["buildHead"], cur.meta["generator"]), (build_head, COMMIT))
        self.assertTrue((self.state / "repos" / "casxi-build" / ".git").is_dir())
        self.assertTrue((self.state / "repos" / "krepi" / ".git").is_dir())
        self.assertEqual((self.state / "work" / "sent" / "data" / "core.json").read_bytes(), (cur.path / "core.json").read_bytes())
        self.assertEqual(json.loads((self.state / "last-push.json").read_text())["bundle"], cur.id)
        self.assertEqual(self.snapshot(self.shared), self.shared_before)

        # Nothing changed: no fetch, no generation, no upload, nothing logged (koine/0.4/A00/T03, case 8).
        p, out = self.pusher()
        uploads = len([line for line in self.logs if line.startswith("upload")])
        self.assertEqual((p.run(), p.generated, out.getvalue()), (0, [], ""))
        self.assertEqual(len([line for line in self.logs if line.startswith("upload")]), uploads)

        # casxi-build main moves: the next run regenerates from the new head.
        new_head = commit(self.build_work, "build two")
        git("push", "--quiet", "origin", "main", cwd=self.build_work)
        p, out = self.pusher()
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual(p.generated[0]["casxi-build"], new_head)
        self.assertEqual(self.store.current().meta["buildHead"], new_head)
        self.assertEqual(self.snapshot(self.shared), self.shared_before)

        # A different generator commit (the server's image changed) also regenerates.
        p, out = self.pusher()
        self.assertEqual(p.run(generator=OTHER), 0, out.getvalue())
        self.assertEqual((p.prepared, self.store.current().meta["generator"]), ([OTHER], OTHER))

    # The review of the ledger. Since koine's DD-506 the site is updated before the review, not after it, and the review
    # runs at most every REVIEW_EVERY: a run that reviews generates twice, first with the result kept so far, then with
    # the new one. The cases that were here before assert the same results, errors, files and quiet runs, now with both
    # generations spelled out and the interval gone over by the clock.

    def last_push(self):
        return json.loads((self.state / "last-push.json").read_text())

    def review_json(self, name="review.json"):
        return json.loads((self.state / "review" / name).read_text())

    def push(self, text):
        """A new commit on casxi-build's main."""
        head = commit(self.build_work, text)
        git("push", "--quiet", "origin", "main", cwd=self.build_work)
        return head

    def export(self):
        """koine's export branch moves to main's commit; main does not."""
        git("push", "--quiet", "--force", "origin", "main:ledger", cwd=self.build_work)
        return git("rev-parse", "main", cwd=self.build_work)

    def served_head(self):
        cur = self.store.current()
        return cur.meta["buildHead"] if cur else None

    @staticmethod
    def wait(condition, seconds=20):
        """Whether `condition` holds within `seconds`: how a review that stands in for a long one waits for the site."""
        deadline = time.monotonic() + seconds
        while not condition():
            if time.monotonic() > deadline:
                return False
            time.sleep(0.02)
        return True

    def test_the_ledger_review_runs_on_a_new_export(self):
        clock = Clock()
        # The first run: the site first, without a result (none was kept yet), then the review (nothing reviewed yet),
        # whose result goes to the extractor in the same run.
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        head = git("rev-parse", "main", cwd=self.build_work)
        result = self.state / "review" / "review.json"
        self.assertEqual((p.ran, p.mains, p.reviews), ([None], [head], [None, result]))
        self.assertEqual(self.review_json("state.json"),
                         {"ledger": None, "generator": COMMIT, "file": "review.json", "time": "2027-01-15T08:00:00Z"})
        self.assertIn("ledger review at None: exit 1", out.getvalue())
        self.assertEqual((self.last_push()["ledger"], self.last_push()["review"]),
                         (None, hashlib.sha256(result.read_bytes()).hexdigest()))
        # Nothing changed: no review, no generation, nothing logged, whether or not the interval is over.
        for _ in range(2):
            p, out = self.pusher_with(ReviewingGenerator, clock=clock)
            self.assertEqual((p.run(), p.ran, p.generated, out.getvalue()), (0, [], [], ""))
            clock.t += 3 * HOUR
        # koine's export branch moves while main does not: the bundle is regenerated from it, and it is reviewed again.
        clock.t -= 3 * HOUR
        tip = self.export()
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual((p.ran, p.reviews, len(p.generated)), ([tip], [result, result], 2))
        self.assertEqual((self.review_json("state.json")["ledger"], self.review_json()["ledger"]), (tip, tip))
        self.assertEqual(self.last_push()["ledger"], tip)
        # main moves, the export does not: the last result is given again, without a review.
        self.push("build two")
        clock.t += 3 * HOUR
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual((p.ran, p.reviews), ([], [result]))

    def test_the_review_waits_for_its_interval_and_the_site_does_not(self):
        clock = Clock()
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        result = self.state / "review" / "review.json"
        # The export moves a second before the interval is over: on the site at once, with the last result; no review.
        clock.t += 3 * HOUR - 1
        self.push("build two")
        tip = self.export()
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual((p.ran, p.reviews), ([], [result]))
        self.assertEqual((self.last_push()["ledger"], self.review_json("state.json")["ledger"]), (tip, None))
        # Then quiet until the interval is over; the site needs nothing when the review runs, and gets its result.
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual((p.run(), p.ran, p.generated, out.getvalue()), (0, [], [], ""))
        clock.t += 1
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual((p.ran, p.reviews), ([tip], [result]))
        self.assertEqual(self.last_push()["review"], hashlib.sha256(result.read_bytes()).hexdigest())
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual((p.run(), p.ran, p.generated, out.getvalue()), (0, [], [], ""))

    def test_the_site_is_updated_while_a_review_runs(self):
        # DD-506: a review that does not end holds nothing up. The stand-in returns only once the site has what main
        # and the export became while it ran (or, when the site waits for the review, after 20 seconds without that).
        p, out = self.pusher_with(ReviewingGenerator, review_poll=0.02)
        first = git("rev-parse", "main", cwd=self.build_work)
        seen = []

        def review(atlas_dir, part, *read):
            seen.append(self.served_head())  # uploaded before the review began
            head = self.push("build two")
            tip = self.export()
            seen.append(self.wait(lambda: self.served_head() == head and self.last_push().get("ledger") == tip))
            Path(part).write_text(json.dumps({"diagnostics": []}))
            return 0, "", ""

        p.run_review = review
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual(seen, [first, True], out.getvalue())
        # While it ran the generator's checkout was left alone; the result went up when it ended. (Three generations, or
        # four when a look came between the two pushes.)
        self.assertEqual((p.reviews[:2], p.reviews[-1]), ([None, None], self.state / "review" / "review.json"))
        self.assertEqual(p.prepared, [COMMIT, COMMIT])
        self.assertEqual(self.review_json("state.json")["ledger"], None)  # what it was given, not what came after

    def test_an_update_that_fails_while_a_review_runs_is_counted_and_tried_again(self):
        p, out = self.pusher_with(ReviewingGenerator, review_poll=0.02)
        seen = []

        def review(atlas_dir, part, *read):
            p.failing = 1
            head = self.push("build two")
            seen.append(self.wait(lambda: self.store.pusher_status() is not None))
            seen.append(self.wait(lambda: self.served_head() == head and self.store.pusher_status()["failures"] == 0))
            return 3, "", "ledger:review: git failed\n"

        p.run_review = review
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual(seen, [True, True], out.getvalue())
        self.assertEqual(out.getvalue().count("FAILED"), 2)  # the update and the review
        self.assertFalse((self.state / "failures.json").exists())

    def test_the_servers_commit_changes_while_a_review_runs(self):
        # The review runs from the generator's checkout, so nothing checks the new commit out before it ends.
        p, out = self.pusher_with(ReviewingGenerator, review_poll=0.02)
        probe, server, seen = p.probe, [COMMIT], []
        p.probe = lambda token: {**probe(token), "commit": server[0]}
        first = git("rev-parse", "main", cwd=self.build_work)

        def review(atlas_dir, part, *read):
            server[0] = OTHER
            self.push("build two")
            seen.append(self.wait(lambda: "the server's commit is 222222222222 now" in out.getvalue()))
            seen.extend([list(p.prepared), self.served_head()])
            Path(part).write_text(json.dumps({"diagnostics": []}))
            return 0, "", ""

        p.run_review = review
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual(seen, [True, [COMMIT], first], out.getvalue())
        self.assertEqual(p.prepared, [COMMIT, OTHER])
        self.assertEqual((self.store.current().meta["generator"], self.served_head()),
                         (OTHER, git("rev-parse", "main", cwd=self.build_work)))
        self.assertEqual(self.review_json("state.json")["generator"], COMMIT)

    def test_a_review_that_cannot_run_gives_one_error_and_the_run_uploads(self):
        # Review 1, low 2 (a): the run uploads as usual, and /quality shows why the review failed.
        clock = Clock()
        p, out = self.pusher_with(ReviewingGenerator, code=3, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        result = self.state / "review" / "review.json"
        self.assertEqual(p.reviews, [None, result])  # uploaded before it, and again with the failure
        failed = json.loads(result.read_text())
        self.assertEqual((failed["failed"], [d["code"] for d in failed["diagnostics"]], failed["diagnostics"][0]["level"]),
                         (3, ["ledger-review-failed"], "error"))
        self.assertRegex(failed["diagnostics"][0]["message"],
                         r"^the periodic review \(ledger/review/main.ts of 1664344aaaaa\) on the export None exited 3: ledger:review: git failed$")
        self.assertIn("FAILED the periodic review", out.getvalue())
        self.assertIn("--- stderr ---\nledger:review: git failed", (self.state / "review" / "last-failure.log").read_text())
        self.assertEqual(self.review_json("state.json")["failed"], 3)
        self.assertIsNotNone(self.store.current())
        self.assertEqual(self.last_push()["review"], hashlib.sha256(result.read_bytes()).hexdigest())
        self.assertFalse((self.state / "failures.json").exists())
        # A review that does not run at all (no Node, a time-out) the same; a later good one replaces it.
        clock.t += 3 * HOUR
        p, out = self.pusher_with(ReviewingGenerator, code=None, clock=clock)
        p.run_review = lambda atlas_dir, part, main, ledger: (None, "", "the review did not run to its end: timed out")
        self.assertEqual(p.run(force=True, generator=OTHER), 0, out.getvalue())
        self.assertRegex(json.loads(result.read_text())["diagnostics"][0]["message"], r"exited None: the review did not run to its end: timed out$")
        # Without an exit `failed` is there all the same, null: the extractor tells a failure by the key.
        self.assertEqual((json.loads(result.read_text())["failed"], self.review_json("state.json")["failed"]), (None, None))
        self.export()
        clock.t += 3 * HOUR
        p, out = self.pusher_with(ReviewingGenerator, code=1, clock=clock)
        self.assertEqual(p.run(generator=OTHER), 0, out.getvalue())
        self.assertEqual([d["code"] for d in json.loads(result.read_text())["diagnostics"]], ["ledger-reconcile-mismatch"])
        self.assertNotIn("failed", self.review_json("state.json"))

    def test_an_exception_in_the_reviews_thread_is_a_review_that_did_not_run_to_its_end(self):
        p, out = self.pusher_with(ReviewingGenerator)

        def review(*read):
            raise RuntimeError("boom")

        p.run_review = review
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertRegex(self.review_json()["diagnostics"][0]["message"], r"exited None: the review did not run to its end: RuntimeError: boom$")
        self.assertIn("RuntimeError: boom", out.getvalue())
        self.assertIn("Traceback", (self.state / "review" / "last-failure.log").read_text())
        self.assertEqual(len(p.generated), 2)

    def test_a_failed_review_runs_again_when_the_interval_is_over(self):
        # Verification 1, low 2: a failure that passes (a time-out) does not stay until the export moves. It was tried
        # again in the next run that generated anyway; now after the interval, without waiting for any change.
        clock = Clock()
        p, out = self.pusher_with(ReviewingGenerator, code=3, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual(self.review_json("state.json")["failed"], 3)
        result = self.state / "review" / "review.json"
        # Nothing changed and the interval is not over: no run, the failure not retried yet.
        p, out = self.pusher_with(ReviewingGenerator, code=1, clock=clock)
        self.assertEqual((p.run(), p.ran, p.generated), (0, [], []))
        # main moves within the interval: the site is updated with the failure still on it.
        self.push("build two")
        p, out = self.pusher_with(ReviewingGenerator, code=1, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual((p.ran, p.reviews), ([], [result]))
        # The interval is over and nothing else changed: the review runs again, and its result goes up.
        clock.t += 3 * HOUR
        p, out = self.pusher_with(ReviewingGenerator, code=1, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual((p.ran, len(p.generated)), ([None], 1))
        self.assertEqual([d["code"] for d in json.loads(result.read_text())["diagnostics"]], ["ledger-reconcile-mismatch"])
        self.assertNotIn("failed", self.review_json("state.json"))
        # A good result is not run again when main moves.
        self.push("build three")
        clock.t += 3 * HOUR
        p, out = self.pusher_with(ReviewingGenerator, code=1, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual((p.ran, p.reviews), ([], [result]))

    def test_a_result_the_extractor_refuses_is_dropped(self):
        # Another generator than the one that wrote it may refuse it, or the file is damaged, and the next review may be
        # 3 hours away: the site goes on without it at once, and the review runs in the same run.
        clock = Clock()
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        result = self.state / "review" / "review.json"
        result.write_text("{")
        clock.t += 60
        head = self.push("build two")
        p, out = self.pusher_with(ReviewingGenerator, clock=clock, refusing=1)
        seen = []
        run_review = p.run_review
        p.run_review = lambda *a: (seen.append((self.served_head(), self.last_push()["review"], result.exists())), run_review(*a))[1]
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertRegex(out.getvalue(), "refused the kept result of the review; generating without it: .*--ledger-review f: not JSON")
        self.assertEqual(seen, [(head, None, False)])
        self.assertEqual((p.reviews, len(p.ran)), ([result, None, result], 1))
        self.assertEqual(self.last_push()["review"], hashlib.sha256(result.read_bytes()).hexdigest())
        self.assertFalse((self.state / "failures.json").exists())
        # Exit 2 for another reason fails without the file too: the result stays.
        self.push("build three")
        p, out = self.pusher_with(ReviewingGenerator, clock=clock, refusing=2)
        self.assertEqual((p.run(), p.reviews, p.ran), (1, [result, None], []), out.getvalue())
        self.assertTrue(result.exists())
        self.assertEqual(json.loads((self.state / "failures.json").read_text())["failures"], 1)

    def test_a_result_of_the_runs_own_review_is_not_reviewed_again_when_refused(self):
        # The same generator would write it again: the next review keeps its interval.
        clock = Clock()
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        run_review = p.run_review
        p.run_review = lambda *a: (setattr(p, "refusing", 1), run_review(*a))[1]
        self.assertEqual(p.run(), 0, out.getvalue())
        result = self.state / "review" / "review.json"
        self.assertEqual((p.reviews, len(p.ran), result.exists()), ([None, result, None], 1, False), out.getvalue())
        self.assertIsNone(self.last_push()["review"])
        clock.t += 60
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual((p.run(), p.ran, p.reviews), (0, [], []), out.getvalue())

    def test_a_review_due_that_cannot_be_prepared_is_counted_each_time(self):
        clock = Clock()
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        clock.t += 3 * HOUR
        (self.state / "review" / "state.json").write_text(json.dumps({**self.review_json("state.json"), "failed": 3}))
        for n in (1, 2, 3):
            p, out = self.pusher_with(ReviewingGenerator, clock=clock)
            p.sync_mirrors = lambda heads: (_ for _ in ()).throw(PushError("git fetch exited 128"))
            self.assertEqual((p.run(), p.ran), (1, []), out.getvalue())
            self.assertEqual(self.store.pusher_status()["failures"], n)

    def test_an_answer_cut_short_is_a_failure_of_the_run(self):
        p, out = self.pusher()
        for broken in (http.client.IncompleteRead(b"{"), http.client.BadStatusLine("x")):
            with mock.patch("urllib.request.urlopen", side_effect=broken), self.assertRaises(PushError):
                p.request("t")

    def test_after_an_update_that_fails_the_site_is_tried_again_before_a_review(self):
        p, out = self.pusher_with(ReviewingGenerator, failing=1)
        self.assertEqual((p.run(), p.ran, p.reviews), (1, [], [None]), out.getvalue())
        self.assertEqual(json.loads((self.state / "failures.json").read_text())["failures"], 1)
        p, out = self.pusher_with(ReviewingGenerator)
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual((p.ran, p.reviews), ([None], [None, self.state / "review" / "review.json"]))
        self.assertFalse((self.state / "failures.json").exists())

    def test_the_files_of_the_pusher_before_are_taken_over(self):
        # state.json without `time`, last-push.json without `ledger` and `review`, a time-out's result with `failed` null.
        clock = Clock()
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        result = self.state / "review" / "review.json"
        result.write_text(json.dumps({"ledger": None, "generator": COMMIT, "failed": None, "diagnostics": []}))
        (self.state / "review" / "state.json").write_text(json.dumps(
            {"ledger": None, "generator": COMMIT, "file": "review.json", "failed": None}))
        last = {k: v for k, v in self.last_push().items() if k not in ("ledger", "review")}
        (self.state / "last-push.json").write_text(json.dumps(last))
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual((p.ran, p.reviews), ([None], [result, result]))
        # Once: the next run is quiet.
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual((p.run(), p.ran, p.generated, out.getvalue()), (0, [], [], ""))
        # state.json deleted, as the README says, to have a review at once: the site keeps the last result until then.
        (self.state / "review" / "state.json").unlink()
        p, out = self.pusher_with(ReviewingGenerator, clock=clock)
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual((p.ran, p.generated), ([None], []))  # the same result: nothing to upload

    def test_a_generator_without_the_review_gives_none(self):
        p, out = self.pusher()
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual(p.reviews, [None])
        self.assertIn("has no periodic review of the ledger", out.getvalue())
        self.assertEqual(self.review_json("state.json")["file"], None)
        p, out = self.pusher()
        self.assertEqual((p.run(), p.generated), (0, []))
        # One that has it is asked at once; after it an older one gets no result, though there is one, and no loop follows.
        p, out = self.pusher_with(ReviewingGenerator)
        self.assertEqual(p.run(generator=OTHER), 0, out.getvalue())
        self.assertEqual((p.ran, len(p.reviews)), ([None], 2))
        (self.state / "atlas" / "ledger" / "review" / "main.ts").unlink()
        p, out = self.pusher()
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual(p.reviews, [None])
        p, out = self.pusher()
        self.assertEqual((p.run(), p.generated, out.getvalue()), (0, [], ""))

    def test_a_dry_run_reviews_nothing_and_takes_the_last_result_along(self):
        target = str(Path(self.tmp.name) / "dry.tar.gz")
        p, out = self.pusher_with(ReviewingGenerator)
        self.assertEqual(p.run(dry_run=target, generator=COMMIT), 0, out.getvalue())
        self.assertEqual((p.ran, p.reviews), ([], [None]))
        self.assertEqual(p.run(), 0, out.getvalue())
        self.export()
        p, out = self.pusher_with(ReviewingGenerator)
        self.assertEqual(p.run(dry_run=target, generator=OTHER), 0, out.getvalue())
        self.assertEqual((p.ran, p.reviews), ([], [self.state / "review" / "review.json"]))

    def pusher_with(self, cls, **kw):
        out = io.StringIO()
        p = cls(server=f"http://127.0.0.1:{self.servers[1].server_port}", state=self.state,
                root=self.tmp.name, sources={"casxi-build": self.build_url, "krepi": self.krepi_url},
                out=out, env=self.env, **kw)
        return p, out

    def test_untracked_mirror_is_removed(self):
        p, out = self.pusher()
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertTrue((self.state / "repos" / "krepi").is_dir())
        # krepi is deleted upstream and dropped from SOURCES; the generator still reads every
        # mirror it finds, so a stale one would end in "the bundle read krepi at …".
        out = io.StringIO()
        p = FakeGenerator(server=f"http://127.0.0.1:{self.servers[1].server_port}", state=self.state,
                          root=self.tmp.name, sources={"casxi-build": self.build_url}, out=out, env=self.env)
        self.assertEqual(p.run(force=True), 0, out.getvalue())
        self.assertFalse((self.state / "repos" / "krepi").exists())
        self.assertEqual(list(p.generated[0]), ["casxi-build"])
        self.assertEqual([r["key"] for r in self.store.current().meta["repos"]], ["casxi-build"])

    def test_invalid_bundle_is_never_uploaded(self):
        p, out = self.pusher(corrupt=True)
        self.assertEqual(p.run(), 1)
        self.assertIn("FAILED invalid bundle", out.getvalue())
        self.assertIsNone(self.store.current())
        self.assertEqual([line for line in self.logs if line.startswith("upload")], [])

    def test_dry_run_needs_no_token_or_server(self):
        env = {k: v for k, v in self.env.items() if k != "ATLAS_TOKEN_FILE"}
        out = io.StringIO()
        p = FakeGenerator(server="http://127.0.0.1:9", state=self.state, root=self.tmp.name,
                          sources={"casxi-build": self.build_url}, out=out, env=env)
        target = Path(self.tmp.name) / "dry.tar.gz"
        self.assertEqual(p.run(dry_run=str(target), generator=COMMIT), 0, out.getvalue())
        with tarfile.open(target, "r:gz") as tf:
            self.assertEqual(tf.getnames()[0], "manifest.json")
        self.assertIsNone(self.store.current())
        bundle = Path(self.tmp.name) / "manual" / "data"
        write_bundle(bundle)
        self.assertEqual(p.run(dry_run=str(target), bundle=str(bundle)), 0, out.getvalue())
        with gzip.open(target) as f:
            self.assertGreater(len(f.read()), 1024)

    def test_manual_bundle_upload_names_no_generator(self):
        bundle = Path(self.tmp.name) / "manual" / "data"
        write_bundle(bundle)
        p, out = self.pusher()
        self.assertEqual(p.run(bundle=str(bundle)), 0, out.getvalue())
        self.assertIsNone(self.store.current().meta["generator"])
        self.assertEqual(p.generated, [])

    def test_lock_allows_one_run(self):
        p, out = self.pusher()
        held = p.lock()
        try:
            self.assertEqual(p.run(), 0)
            self.assertIn("holds the lock", out.getvalue())
            self.assertEqual(p.generated, [])
        finally:
            held.close()

    def test_failures_are_counted_reported_and_cleared(self):
        p, out = self.pusher(failing=2)
        self.assertEqual(p.run(), 1)
        log = out.getvalue()
        self.assertIn("TypeError: Cannot read properties of undefined", log)  # above the trace's tail
        self.assertIn("at frame7", log)
        first = self.store.pusher_status()
        self.assertEqual((first["failures"], first["lastError"]), (1, "TypeError: Cannot read properties of undefined"))
        detail = (self.state / "last-failure.log").read_text()
        self.assertIn("--- stderr ---", detail)
        self.assertIn("at frame0", detail)  # the whole output, not just the tail
        self.assertEqual(p.run(), 1)
        second = self.store.pusher_status()
        self.assertEqual((second["failures"], second["since"]), (2, first["since"]))
        self.assertIsNone(self.store.current())
        # The next run succeeds: zero is reported and the local count goes.
        self.assertEqual(p.run(), 0, out.getvalue())
        self.assertEqual(self.store.pusher_status()["failures"], 0)
        self.assertFalse((self.state / "failures.json").exists())
        self.assertIsNotNone(self.store.current())
        # Runs without failures report nothing.
        before = self.store.pusher_status()["receivedAt"]
        self.assertEqual(p.run(), 0)
        self.assertEqual(self.store.pusher_status()["receivedAt"], before)
        self.assertEqual(len([line for line in self.logs if line.startswith("pusher status")]), 3)

    def test_manual_runs_are_not_counted(self):
        p, out = self.pusher(failing=1)
        self.assertEqual(p.run(dry_run=str(Path(self.tmp.name) / "dry.tar.gz"), generator=COMMIT), 1)
        self.assertFalse((self.state / "failures.json").exists())
        self.assertIsNone(self.store.pusher_status())

    def test_unreachable_server_fails_without_change(self):
        out = io.StringIO()
        p = FakeGenerator(server="http://127.0.0.1:9", state=self.state, root=self.tmp.name,
                          sources={"casxi-build": self.build_url}, out=out, env=self.env)
        self.assertEqual(p.run(), 1)
        self.assertIn("cannot reach", out.getvalue())
        self.assertEqual(p.generated, [])
        # Counted locally; the report cannot reach the server either.
        self.assertEqual(json.loads((self.state / "failures.json").read_text())["failures"], 1)
        self.assertIn("status report failed", out.getvalue())


if __name__ == "__main__":
    unittest.main()
