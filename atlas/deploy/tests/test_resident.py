"""The pusher that stays (atlas_pusher/resident.py; koine/0.4/A00/T02), against a local server and local remotes. Its clock
is moved by its own waits, so nothing here waits for a minute to pass: a test's script is resumed after the seconds it
yields. The generator is a stand-in in this process, or, for its protocol, a script in place of tsx."""

import contextlib
import importlib
import io
import json
import os
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

import measure_site
import measure_wake
from atlas_pusher import __main__ as command
from atlas_pusher import pusher, resident
from atlas_pusher.pusher import PushError
from atlas_pusher.resident import Bell, Failed, Generator, Pushes, Resident
from atlas_server import inbound, store
from atlas_server.server import Site, make_servers

from . import test_pusher
from .helpers import COMMIT, TOKEN, commit, git, make_remote, write_bundle
from .test_pusher import HOUR, OTHER, Clock, FakeGenerator, ReviewingGenerator
from .test_pusher_processes import gone_within

DAY = 24 * HOUR
Served = test_pusher.EndToEndTest  # not in this module's own classes, whose tests would run again


class Checkout(ReviewingGenerator):
    """The checkout of a generator that stays (`serves`) or of one that does not, with a review (`reviews`)."""

    def __init__(self, *args, serves=True, reviews=False, **kw):
        super().__init__(*args, **kw)
        self.serves, self.reviews_too, self.one_off = serves, reviews, 0

    def prepare_generator(self, commit):
        app = super().prepare_generator(commit) if self.reviews_too else FakeGenerator.prepare_generator(self, commit)
        serve = app / "extractor" / "serve.ts"
        serve.parent.mkdir(parents=True, exist_ok=True)
        serve.write_text("// stays\n") if self.serves else serve.unlink(missing_ok=True)
        return app

    def generate(self, atlas_dir, out_dir, review=None):
        self.one_off += 1
        super().generate(atlas_dir, out_dir, review)


class ResidentTest(unittest.TestCase):
    """`play` runs a resident pusher until its script ends, then takes its volume away."""
    tearDown, snapshot, pusher, pusher_with = Served.tearDown, staticmethod(Served.snapshot), Served.pusher, Served.pusher_with
    push, export, served_head, wait = Served.push, Served.export, Served.served_head, staticmethod(Served.wait)

    def setUp(self):
        Served.setUp(self)
        self.clock = Clock()
        self.started, self.asked = [], []  # the commits of the generators started, and the requests
        self.stopped = 0
        self.errors = []  # what every bundle has
        self.faults = []  # for the next requests: an exception to raise, or what the answer has in place of its own
        self.follows = False  # whether the pusher waits for GitHub's pushes too: that thread logs at a time of its own
        test, follow = self, Pushes.start

        class StandIn:
            def __init__(self, atlas, commit, env, log, serve):
                self.atlas, self.commit, self.first = atlas, commit, True

            def start(self):
                test.started.append(self.commit)

            def ask(self, request, timeout):
                test.asked.append(request)
                fault = test.faults.pop(0) if test.faults else {}
                if isinstance(fault, Exception):
                    raise fault
                FakeGenerator.generate(test.p, self.atlas, Path(request["out"]), request.get("review"))
                cause = {"cause": "start"} if self.first else {}
                self.first = False
                return {"ok": True, "mode": "full" if cause else "incremental", **cause, "ms": 2900, "write": 300, "compared": 4,
                        "leaves": {"doc": {"read": 1, "reused": 9}}, "memory": {"rss": 1500, "peak": 2400}, "errors": list(test.errors), **fault}

            def stop(self):
                test.stopped += 1

        for patch in (mock.patch.object(resident, "Generator", StandIn),
                      mock.patch.object(Pushes, "start", lambda pushes: follow(pushes) if self.follows else None)):
            patch.start()
            self.addCleanup(patch.stop)

    def play(self, script, pressure=lambda: 1, settings=None, **kw):
        """Run a resident pusher through `script`, a generator function called with it; returns its exit code."""
        self.p, self.out = self.pusher_with(Checkout, clock=self.clock, **kw)
        self.executed = []
        r = self.r = Resident(self.p, clock=self.clock, wait=lambda seconds: self.pass_time(seconds), pressure=pressure,
                              execute=lambda *args: self.executed.append(args))
        for name, value in (settings or {}).items():
            setattr(r, name, value)
        self.script, self.resume = script(r), self.clock.t
        return r.run()

    def pass_time(self, seconds):
        self.clock.t += seconds
        if self.clock.t < self.resume:
            return
        try:
            self.resume = self.clock.t + next(self.script)
        except StopIteration:
            self.p.volume_mounted = lambda: False

    def lines(self, start):
        """The log's lines that start so, without their times."""
        return [line for line in (each.partition(" ")[2] for each in self.out.getvalue().splitlines()) if line.startswith(start)]

    def head(self, at="data"):
        """The koine commit of a bundle in the state directory."""
        return json.loads((self.state / "work" / at / "manifest.json").read_text())["buildHead"]

    def free(self):
        """Whether the lock main-sync needs is free."""
        held = self.p.lock()
        if held is None:
            return False
        held.close()
        return True

    def uploads(self):
        return len(self.lines("uploaded"))

    def whys(self):
        """Why each generator was started, by the log."""
        return [line.partition(", which reads everything: ")[2] for line in self.lines("starting a generator of atlas ")]

    def astray(self, r):
        """The bundle in place is one of a generator that went astray, which the pusher takes for right."""
        data = self.state / "work" / "data"
        files = {f.relative_to(data).as_posix(): f.read_bytes() for f in data.rglob("*.json") if f.name != "manifest.json"}
        manifest = json.loads((data / "manifest.json").read_text())
        write_bundle(data, {**files, "backlinks.json": b'{"astray":[]}'}, build_head=manifest["buildHead"], repos=manifest["repos"])
        r.made = r.made._replace(manifest=resident.manifest_digest(data))


class TurnTest(ResidentTest):
    @mock.patch.object(store, "EVERY", 600)
    def test_a_wake_is_generated_at_once_and_uploads_wait(self):
        first = git("rev-parse", "main", cwd=self.build_work)

        def script(r):
            yield 1
            self.assertEqual((self.head(), self.served_head(), self.started), (first, first, [COMMIT]))
            for n in (2, 3):
                head = self.push(f"build {n}")
                r.bell.ring("casxi-build", self.clock())
                r.bell.ring("casxi-build", self.clock())  # one of several wakes
                yield 10
                self.assertEqual((self.head(), len(self.asked)), (head, n))
            self.assertEqual((self.head("last/data"), self.served_head()), (git("rev-parse", "main~1", cwd=self.build_work), first))
            yield 560
            self.assertEqual(self.served_head(), first)
            yield 60
            self.assertEqual((self.served_head(), self.uploads()), (head, 2))

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        # One generator for all, each bundle beside the last one, whose place it is told.
        self.assertEqual((len(self.started), self.p.one_off, self.stopped), (1, 0, 1))
        self.assertEqual({(r["out"], r["last"]) for r in self.asked}, {(str(self.state / "work" / "next" / "data"), str(self.state / "work" / "data"))})
        lines = self.lines("generated in")
        self.assertRegex(lines[0], r"^generated in \d+\.\d s from the look \(fetch \d+\.\d s, reading 2\.9 s, writing 0\.3 s\): full \(start\); 1 read, 9 reused, "
                                   r"4 compared, doc 1 read and 9 reused; generator 1500 MB, peak 2400 MB; memory pressure 1$")
        self.assertRegex(lines[1], r"^generated in \d+\.\d s from the wake \(fetch .*\): incremental; ")
        self.assertEqual(len(lines), 3)
        self.assertEqual(self.snapshot(self.shared), self.shared_before)

    def test_without_a_wake_it_looks(self):
        def script(r):
            yield 1
            head = self.push("build two")
            yield 62
            self.assertEqual(self.head(), head)
            tip = self.export()  # the export alone
            yield 62
            self.assertEqual((len(self.asked), self.r.made.at.ledger), (3, tip))
            other = commit(self.krepi_work, "krepi two")
            git("push", "--quiet", "origin", "main", cwd=self.krepi_work)
            yield 300
            self.assertEqual(len(self.asked), 3)
            yield 300
            self.assertEqual((len(self.asked), self.r.made.repos["krepi"]), (4, other))
            # Woken for it, at once; what it does not know counts as koine.
            other = commit(self.krepi_work, "krepi three")
            git("push", "--quiet", "origin", "main", cwd=self.krepi_work)
            r.bell.ring("krepi", self.clock())
            yield 10
            self.assertEqual(self.r.made.repos["krepi"], other)
            r.bell.ring("casxi-build", self.clock())  # nothing new: fetched, not generated (koine/0.4/A00/T03, case 8)
            yield 10
            self.assertEqual(len(self.asked), 5)
            self.assertTrue(self.wait(lambda: self.lines("the server does not tell of pushes (it answers 404)")))

        self.krepi_work, self.follows = Path(self.tmp.name) / "krepi-work", True
        self.assertEqual(self.play(script), 0, self.out.getvalue())
        # This server has no path to wait at, which is no failure (case 37 there).
        self.assertEqual((self.lines("FAILED"), len(self.lines("the server does not tell of pushes"))), ([], 1))

    def test_a_site_that_is_up_to_date_gets_no_upload_at_the_start(self):
        self.assertEqual(self.play(lambda r: iter([1])), 0, self.out.getvalue())
        self.clock.t += 700
        self.assertEqual(self.play(lambda r: iter([1, 700])), 0, self.out.getvalue())
        self.assertEqual((len(self.started), self.uploads()), (2, 0))

    def test_the_last_upload_counts_after_a_start(self):
        # As the server said then, and after a whole bundle ten minutes (case 15).
        push = self.state / "last-push.json"
        for whole, apart in ((False, 100), (True, 600)):
            if whole:
                (self.state / "whole").touch()
                self.push("build two")
                self.clock.t += apart
            with mock.patch.object(store, "EVERY", 100):
                self.play(lambda r: iter([1]))
            stamp = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime(self.clock.t))
            push.write_text(json.dumps({**json.loads(push.read_text()), "time": stamp}))
            head = self.push(f"another build after {apart}")

            def script(r):
                yield apart - 10
                self.assertEqual((self.head(), self.uploads()), (head, 0), whole)
                yield 20
                self.assertEqual((self.served_head(), self.uploads()), (head, 1), whole)

            self.assertEqual(self.play(script), 0, self.out.getvalue())

    def test_the_lock_is_free_between_turns(self):
        free = []

        def script(r):
            yield 1
            for n in range(2, 5):
                self.push(f"build {n}")
                r.bell.ring("casxi-build", self.clock())
                for _ in range(8):
                    free.append(self.free())
                    yield 1
            held = self.p.lock()
            self.push("build nine")
            r.bell.ring("casxi-build", self.clock())
            yield 30
            self.assertEqual(self.head(), git("rev-parse", "main~1", cwd=self.build_work))
            held.close()
            yield 2
            self.assertEqual(self.head(), git("rev-parse", "main", cwd=self.build_work))

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        self.assertEqual((set(free), len(self.lines("another pusher run holds the lock"))), ({True}, 1))

    def test_a_long_turn_leaves_the_lock_free_as_long(self):
        def script(r):
            yield 1
            slow = r.generate

            def generate(*args):
                self.clock.t += 200
                slow(*args)

            r.generate = generate
            self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 201
            self.push("build three")
            r.bell.ring("casxi-build", self.clock())
            yield 180
            self.assertEqual(len(self.asked), 2)
            yield 230
            self.assertEqual(len(self.asked), 3)

        self.assertEqual(self.play(script), 0, self.out.getvalue())

    def test_long_turns_leave_the_lock_free_for_what_asks_every_five_minutes(self):
        # Turns of 150 s with as long between them could hold it at each of the tries of main-sync, 300 s apart.
        turns = []

        def script(r):
            yield 1
            slow = r.generate

            def generate(*args):
                began = self.clock.t
                self.clock.t += 150
                slow(*args)
                turns.append((began, self.clock.t))

            r.generate = generate
            for n in range(30):
                self.push(f"build {n + 2}")
                yield 200

        self.assertEqual(self.play(script, settings={"UPLOAD_EVERY": 10**6}), 0, self.out.getvalue())
        between = [b - a for (_, a), (b, _) in zip(turns, turns[1:])]
        room = [b for (_, a), (b, _) in zip(turns, turns[1:]) if b - a >= 600]
        self.assertTrue(all(150 <= gap < 700 for gap in between), between)
        self.assertGreaterEqual(len(room), 2)
        self.assertLessEqual(max(b - a for a, b in zip([turns[0][0], *room], room)), 1800 + 600 + 500)

    def test_a_turn_of_hours_makes_one_bundle_and_leaves_the_lock_free_after_it(self):
        turns = []

        def script(r):
            yield 1
            slow = r.generate

            def generate(*args):
                began = self.clock.t
                self.clock.t += 3 * HOUR - 1
                slow(*args)
                turns.append((began, self.clock.t))

            r.generate = generate
            self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 3 * HOUR + 700

        # The daily start is due when the update ends, and has a turn of its own.
        self.assertEqual(self.play(script, settings={"RENEW_EVERY": 2 * HOUR}), 0, self.out.getvalue())
        self.assertEqual((len(turns), len(self.started), "from the daily start" in self.lines("generated in")[-1]), (2, 2, True))
        self.assertGreaterEqual(turns[1][0] - turns[0][1], 600)

    def test_a_repository_that_cannot_be_read_counts_though_koine_goes_on(self):
        def script(r):
            look = self.p.look
            yield 1
            self.p.look = lambda *args: (_ for _ in ()).throw(PushError("git ls-remote --heads exited 128"))
            for n in range(8):
                self.push(f"build {n + 2}")
                yield 300
            # Four looks at everything failed; those at koine, and the uploads, did not.
            self.assertEqual((self.store.pusher_status()["failures"], self.uploads() >= 4), (4, True))
            self.p.look = look
            yield 700
            self.assertEqual((self.store.pusher_status()["failures"], (self.state / "failures.json").exists()), (0, False))

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        self.assertEqual(self.lines("FAILED"), ["FAILED git ls-remote --heads exited 128"] * 4)

    def test_a_daily_start_that_failed_and_is_not_due_any_more_is_no_failure(self):
        def script(r):
            look, prepare = self.p.look, self.p.prepare_generator
            yield 995
            self.p.look = self.p.prepare_generator = lambda *args: (_ for _ in ()).throw(PushError("cannot reach GitHub"))
            yield 1300
            self.assertEqual((r.failed, r.generator, self.store.pusher_status()["failures"] > 1), ({"look", "update"}, None, True))
            self.p.look, self.p.prepare_generator = look, prepare
            yield 700  # nothing changed
            self.assertEqual((r.failed, self.store.pusher_status()["failures"], len(self.started)), (set(), 0, 1))

        self.assertEqual(self.play(script, settings={"RENEW_EVERY": 1000}), 0, self.out.getvalue())

    def test_a_failure_with_an_image_that_was_taken_back_is_over(self):
        def script(r):
            probe, prepare = self.p.probe, self.p.prepare_generator
            yield 1
            self.p.probe = lambda token: {**probe(token), "commit": OTHER}
            self.p.prepare_generator = lambda *args: (_ for _ in ()).throw(PushError("npm ci exited 1"))
            yield 1300
            self.assertEqual((r.failed, self.store.pusher_status()["failures"] > 1), ({"update"}, True))
            self.p.probe, self.p.prepare_generator = probe, prepare
            yield 700
            self.assertEqual((r.failed, self.store.pusher_status()["failures"]), (set(), 0))
            self.p.probe, self.errors = lambda token: {**probe(token), "commit": OTHER}, ["error: x"]
            yield 700
            self.assertEqual((r.rejected is None, self.store.pusher_status()["failures"] > 0), (False, True))
            self.p.probe, self.errors = probe, []
            yield 1300
            self.assertEqual((r.rejected, self.store.pusher_status()["failures"]), (None, 0))

        self.assertEqual(self.play(script), 0, self.out.getvalue())

    def test_a_lock_another_has_for_an_hour_is_a_failure(self):
        def script(r):
            yield 1
            held = self.p.lock()
            head = self.push("build two")
            yield 3600  # the change is seen after a minute
            self.assertEqual((self.lines("FAILED"), len(self.lines("another pusher run holds the lock"))), ([], 1))
            yield 1200
            self.assertEqual(self.store.pusher_status()["failures"], 3)
            held.close()
            yield 10
            self.assertEqual((self.served_head(), self.store.pusher_status()["failures"], r.failed), (head, 0, set()))
            held = self.p.lock()  # and from the start again
            self.push("build three")
            yield 3600
            held.close()
            yield 10

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        self.assertEqual(self.lines("FAILED"), [f"FAILED another process has {self.state / 'lock'} for an hour or longer: nothing is fetched, made or uploaded"] * 3)

    def test_one_stays_and_a_second_leaves(self):
        def script(r):
            yield 1
            out = io.StringIO()
            other = FakeGenerator(state=self.state, root=self.tmp.name, sources=self.p.sources, out=out, env=self.env)
            self.assertEqual(Resident(other).run(), 0)
            self.assertIn("another pusher run holds the lock", out.getvalue())
            # A run by hand gets the lock the resident one does not hold.
            self.assertEqual(self.pusher()[0].run(dry_run=str(Path(self.tmp.name) / "dry.tar.gz"), generator=OTHER), 0)
            yield 601

        self.push("build two")
        self.assertEqual(self.play(script), 0, self.out.getvalue())

    @mock.patch.object(store, "EVERY", 600)
    def test_a_bundle_put_there_by_hand_is_not_uploaded(self):
        def script(r):
            yield 1
            head = self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 10
            write_bundle(self.state / "work" / "data")
            yield 600
            self.assertEqual((self.served_head(), self.head()), (git("rev-parse", "main~1", cwd=self.build_work), head))
            yield 600
            self.assertEqual(self.served_head(), head)

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        self.assertEqual(len(self.lines("work/data is not the bundle made last")), 1)


class UploadsTest(ResidentTest):
    """When it uploads and compares (koine/0.4/A00/T03); what it sends is in test_upload.py. The looks are left out: each asks
    the remotes."""
    FEW = {"LOOK": 100_000, "LOOK_ALL": 100_000}
    HOURS = {**FEW, "TICK": 10}  # what the scripts wait for falls on tens of seconds

    def change(self, text):
        self.push(text)
        self.r.bell.ring("casxi-build", self.clock())

    def served(self):
        """What each upload brought last, by the server's log."""
        return [line.partition(": ")[2].partition(", body=")[0] for line in self.logs if line.startswith(("upload stored", "upload mended"))]

    def test_the_server_says_how_often_and_whole_bundles_keep_ten_minutes(self):
        # case 15, and the first of the old image in case 14
        def script(r):
            yield 1
            self.assertEqual(self.served(), ["5 files, 0 patches"])
            last = self.clock()
            for n, (whole, apart) in enumerate(((False, 100), (True, 100), (True, 600), (False, 600), (False, 100))):
                (self.state / "whole").touch() if whole else (self.state / "whole").unlink(missing_ok=True)
                before = self.served_head()
                self.change(f"build {n}")
                while self.served_head() == before and self.clock() < last + 1000:
                    yield 1
                self.assertAlmostEqual(self.clock() - last, apart, delta=5, msg=n)
                last = self.clock()
                self.assertEqual("whole" in self.served()[-1], whole)

        with mock.patch.object(store, "EVERY", 100):
            self.assertEqual(self.play(script, settings=self.FEW), 0, self.out.getvalue())
        self.assertEqual(self.lines("FAILED"), [])

    def test_a_server_that_takes_whole_bundles_alone(self):
        # case 14: ten minutes between two, no comparison, no failure.
        info = self.store.info
        self.store.info = lambda: {key: value for key, value in info().items() if key not in ("patch", "seq", "volume")}

        def script(r):
            yield 10
            self.change("build two")
            yield 570  # ten seconds before its time
            self.assertEqual(self.served(), ["the whole bundle"])
            yield 20
            self.assertEqual(self.served(), ["the whole bundle"] * 2)
            yield 3600

        self.assertEqual(self.play(script, settings=self.HOURS), 0, self.out.getvalue())
        self.assertEqual((self.lines("FAILED"), self.lines("compared"), [line for line in self.logs if line.startswith("compare")]), ([], [], []))

    def test_every_hour_the_server_reads_its_files_again(self):
        # cases 16 and 17
        def script(r):
            yield 3590
            self.assertEqual(self.lines("compared"), [])
            yield 20
            self.assertEqual(self.lines("compared"), ["compared: the server has its 5 files as they were uploaded"])
            self.assertEqual(len(self.served()), 1)
            path = self.store.current().path / "timeline.json"
            right = path.read_bytes()
            path.unlink()
            path.write_bytes(right.replace(b"commits", b"commitz"))
            yield 3580
            self.assertEqual(len(self.lines("compared")), 1)
            yield 30
            self.assertEqual(self.lines("compared")[1:], ["compared: the server's volume did not have timeline.json as uploaded; 1 file(s) sent again"])
            self.assertEqual((path.read_bytes(), self.served()[1:]), (right, ["1 files, 0 patches"]))
            with self.store.lock:  # another upload: a failure, tried again in ten minutes
                yield 3600
                self.assertEqual(len(self.lines("FAILED the server did not read its files again: 503")), 1)
            yield 600
            self.assertEqual(self.lines("compared")[2:], ["compared: the server has its 5 files as they were uploaded"])

        self.assertEqual(self.play(script, settings=self.HOURS), 0, self.out.getvalue())
        self.assertEqual((len(self.lines("FAILED")), self.uploads()), (1, 1))

    def test_a_comparison_that_failed_is_over_with_an_older_image(self):
        def script(r):
            with self.store.lock:  # another upload
                yield 3610
            self.assertEqual((len(self.lines("FAILED the server did not read its files again")), self.store.pusher_status()["failures"]), (1, 1))
            info = self.store.info
            self.store.info = lambda: {key: value for key, value in info().items() if key not in ("patch", "seq", "volume")}
            yield 700
            self.assertEqual((r.failed, self.store.pusher_status()["failures"]), (set(), 0))

        self.assertEqual(self.play(script, settings={"LOOK": 100_000, "TICK": 10}), 0, self.out.getvalue())

    def test_a_push_the_server_tells_of_is_generated_at_once(self):
        # case 36, with the run table of the server: only the repository that was pushed is fetched.
        waits, fetched = threading.Semaphore(0), []
        runs = inbound.Runs(Path(self.tmp.name) / "inbound.sqlite3", wait_hook=waits.release)
        for s in self.servers:
            s.shutdown()
            s.server_close()
        self.servers = make_servers(Site(Path(self.tmp.name) / "site"), self.store, TOKEN, COMMIT, port=0, upload_port=0, log=self.logs.append,
                                    inbound=inbound.Inbound(runs, None, None, inbound.Quiet(self.logs.append)))
        for s in self.servers:
            threading.Thread(target=s.serve_forever, args=(0.02,), daemon=True).start()
        self.addCleanup(runs.close)
        work, self.follows = Path(self.tmp.name) / "krepi-work", True

        def told(repo, head):
            """GitHub tells the server of a push to the repository's main."""
            self.assertTrue(waits.acquire(timeout=30))  # the pusher waits there
            runs.fill([inbound.row_of("push", repo, {"before": "0" * 40, "after": head, "head_commit": {"id": head, "timestamp": "2026-12-26T12:00:00Z"}})])

        def script(r):
            yield 1
            sync = r.p.sync_mirrors
            r.p.sync_mirrors = lambda remote, only=None: fetched.append(only) or sync(remote, only)
            told("someone/other", "e" * 40)  # not one of the sources: nobody is woken
            head = commit(work, "krepi two")
            git("push", "--quiet", "origin", "main", cwd=work)
            told("casxi-lab/krepi", head)
            self.assertTrue(r.bell.rung.wait(30))
            yield 10  # some seconds after the last turn the lock is left free
            self.assertEqual((fetched, r.made.repos["krepi"], len(self.asked)), ([{"krepi"}], head, 2))

        self.assertEqual(self.play(script, settings=self.FEW), 0, self.out.getvalue())
        self.assertEqual((self.lines("FAILED"), self.lines("the server")), ([], ["the server tells of pushes"]))


class GeneratorsTest(ResidentTest):
    def test_one_that_does_not_stay_is_run_as_before(self):
        def script(r):
            yield 1
            self.assertEqual((self.p.one_off, self.uploads()), (1, 1))
            self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 300
            self.push("build three")
            yield 290
            self.assertEqual(self.p.one_off, 1)  # at most every ten minutes
            yield 20
            self.assertEqual((self.p.one_off, self.served_head()), (2, git("rev-parse", "main", cwd=self.build_work)))

        self.assertEqual(self.play(script, serves=False), 0, self.out.getvalue())
        self.assertEqual((self.started, len(self.lines("generating with atlas"))), ([], 2))
        self.assertRegex(self.lines("generated in")[0], r"^generated in \d+\.\d s from the look \(fetch \d+\.\d s\): one-off command; memory pressure 1$")
        # The site is up to date: nothing is generated at the start.
        self.clock.t += 700
        self.assertEqual(self.play(lambda r: iter([1, 700]), serves=False), 0, self.out.getvalue())
        self.assertEqual((self.p.one_off, self.out.getvalue()), (0, ""))

    def test_the_servers_commit_changes_the_generator(self):
        def script(r):
            yield 1
            real = self.p.probe
            self.p.probe = lambda token: {**real(token), "commit": OTHER}
            yield 601
            self.assertEqual((self.started, self.stopped, self.p.prepared), ([COMMIT, OTHER], 1, [COMMIT, OTHER]))
            self.assertEqual(self.store.current().meta["generator"], OTHER)
            self.p.serves = False  # an image from before: the one-off command again
            self.p.probe = lambda token: {**real(token), "commit": COMMIT}
            yield 1201
            self.assertEqual((self.p.one_off, self.stopped, self.store.current().meta["generator"]), (1, 2, COMMIT))

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        self.assertEqual(self.lines("starting a generator"), [f"starting a generator of atlas {commit[:12]}, which reads everything: {why}" for commit, why in
                                                              ((COMMIT, "the first of this pusher"), (OTHER, "the server has another commit"))])

    def test_a_generator_that_fails_is_replaced_and_twice_in_a_row_passed_over(self):
        def script(r):
            yield 1
            head = self.head()
            self.faults = [Failed("the resident generator ended (exit -9) without an answer"), {"ok": False, "error": "TypeError: x", "detail": "TypeError: x\n    at f"}]
            new = self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 590
            # The bundle there stays; the failure is counted once, though more wakes come.
            r.bell.ring("casxi-build", self.clock())
            self.assertEqual((self.head(), self.started, self.stopped, self.store.pusher_status()["failures"]), (head, [COMMIT], 1, 1))
            yield 20
            self.assertEqual((self.head(), len(self.started), self.stopped, self.store.pusher_status()["failures"]), (head, 2, 2, 2))
            self.assertIn("    at f", (self.state / "last-failure.log").read_text())
            yield 600
            self.assertEqual((self.head(), self.p.one_off, self.served_head(), self.store.pusher_status()["failures"]), (new, 1, new, 0))
            self.push("build three")
            r.bell.ring("casxi-build", self.clock())
            yield 10
            self.assertEqual((len(self.started), self.p.one_off, self.head()), (3, 1, git("rev-parse", "main", cwd=self.build_work)))

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        self.assertEqual(self.lines("FAILED"), ["FAILED the resident generator ended (exit -9) without an answer", "FAILED the resident generator failed: TypeError: x"])
        self.assertEqual(self.whys(), ["the first of this pusher", "the last one failed", "the last one failed"])

    def test_a_bundle_with_errors_changes_nothing_until_main_does(self):
        def script(r):
            yield 1
            head = self.head()
            self.errors = ["error: broken-link: x (docs/a.md:3)", "error: y"]
            self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 60
            # As it goes on from the last, and by a new generator.
            self.assertEqual((self.head(), len(self.asked), len(self.started), self.stopped, self.uploads()), (head, 3, 2, 1, 1))
            self.assertEqual((self.store.pusher_status()["lastError"], self.store.pusher_status()["failures"]), ("error: broken-link: x (docs/a.md:3)", 1))
            yield 600
            self.assertEqual((self.head(), len(self.asked), len(self.started)), (head, 4, 2))  # tried again
            self.errors = []
            new = self.push("build three")
            r.bell.ring("casxi-build", self.clock())
            yield 10
            self.assertEqual((self.head(), len(self.started), self.stopped), (new, 2, 1))
            yield 600
            self.assertEqual((self.served_head(), self.store.pusher_status()["failures"]), (new, 0))

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        first = "FAILED the bundle has 2 error(s): error: broken-link: x (docs/a.md:3)"
        self.assertEqual(self.lines("FAILED"), [first, first])
        self.assertEqual((len(self.lines("the bundle has")), self.lines("the errors of the bundle before")), (1, []))

    def test_known_errors_are_not_read_again_and_new_ones_once_an_hour(self):
        def script(r):
            other = "error: broken-link: x (docs/a.md:3)"

            def change():
                head = self.push(f"at {self.clock.t}")
                r.bell.ring("casxi-build", self.clock())
                return head

            yield 1
            for line in range(10, 16):  # every export moves the lines
                self.errors = [f"error: finding-assignee-unknown: progress/s.md:{line}: F-1 names T09 (progress/s.md:{line})"]
                change()
                yield 300
            self.assertEqual((len(self.started), len(self.asked) >= 8, self.lines(resident.UNCONFIRMED)), (2, True, []))
            # A new one half an hour after that reading: a failure at once, and read again when the hour is over.
            self.errors = [*self.errors, other]
            change()
            yield 1700
            self.assertEqual((len(self.started), len(self.lines(resident.UNCONFIRMED))), (2, 1))
            yield 800
            self.assertEqual(len(self.started), 3)
            change()
            yield 4000
            self.assertEqual(len(self.started), 3)
            # A bundle without errors: none is known after it.
            self.errors = []
            head = change()
            yield 10
            self.assertEqual((self.head(), len(self.started)), (head, 3))
            self.errors = [other]
            change()
            yield 10
            self.assertEqual((self.head(), len(self.started)), (head, 4))

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        self.assertEqual((len(self.lines("the bundle has")), self.lines("the errors of the bundle before")), (3, []))
        self.assertEqual(resident.without_lines(["error: c: a/b.md:12: x of T1 (a/b.md:12)", "error: c: a/b.md:7: x of T1 (a/b.md:7)", "error: d: x (line 3), a.md#L4-L5"]),
                         {"error: c: a/b.md: x of T1 (a/b.md)", "error: d: x (line), a.md"})

    def test_known_errors_are_not_believed_of_a_generator_a_day_old(self):
        def script(r):
            yield 1
            self.errors = ["error: y"]
            self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 10
            self.assertEqual(len(self.started), 2)
            # It is mended, but this generator goes on with what it had: now, and at the tries after 10, 20, 30 and 40 minutes.
            self.errors, self.faults = [], [{"errors": ["error: y"]} for _ in range(5)]
            head = self.push("build three")
            r.bell.ring("casxi-build", self.clock())
            yield 2300
            self.assertEqual((len(self.started), len(self.faults), len(self.lines(resident.RENEWAL_WAITS))), (2, 1, 1))
            yield 200
            self.assertEqual((self.head(), len(self.started), self.faults), (head, 3, []))

        self.assertEqual(self.play(script, pressure=lambda: 2, settings={"RENEW_EVERY": 1000, "RENEW_BY": 2000}), 0, self.out.getvalue())
        self.assertEqual(len(self.lines("the errors of the bundle before were the generator's own")), 1)

    def test_errors_of_the_generators_own_are_no_failure(self):
        def script(r):
            yield 1
            self.faults = [{"errors": [f"error: doc-unreadable: docs/{n}.md" for n in range(7)]}]
            new = self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 10
            self.assertEqual((self.head(), len(self.asked), len(self.started), self.stopped, self.p.prepared), (new, 3, 2, 1, [COMMIT, COMMIT]))
            yield 3700
            self.assertEqual((self.served_head(), len(self.asked)), (new, 3))
            # The new one ends instead: that is its failure, and the one after it reads everything too.
            self.faults = [{"errors": ["error: x"]}, Failed("the resident generator ended (exit -9) without an answer"), {}]
            new = self.push("build three")
            r.bell.ring("casxi-build", self.clock())
            yield 610
            self.assertEqual((self.head(), len(self.asked), len(self.started), self.p.one_off), (new, 6, 4, 0))

        # Short of memory too.
        self.assertEqual(self.play(script, pressure=lambda: 2), 0, self.out.getvalue())
        again = "the errors of the last one's bundle"
        self.assertEqual(self.whys(), ["the first of this pusher", again, again, "the last one failed"])
        self.assertEqual(self.lines("FAILED"), ["FAILED the resident generator ended (exit -9) without an answer"])
        self.assertEqual(self.lines("the bundle has")[0], "the bundle has 7 error(s): error: doc-unreadable: docs/0.md; it was not read from "
                         "nothing, so a new generator reads everything at the same commits")
        self.assertEqual(self.lines("the errors of the bundle before"), ["the errors of the bundle before were the generator's own: a new one "
                         "gives none at the same commits; 7 error(s): " + "; ".join(f"error: doc-unreadable: docs/{n}.md" for n in range(5))])

    def test_a_mirror_cloned_anew_changes_the_generator(self):
        krepi = self.state / "repos" / "krepi"

        def script(r):
            keys = lambda: sorted(each["key"] for each in json.loads((self.state / "work/data/manifest.json").read_text())["repos"])  # noqa: E731
            yield 1
            shutil.rmtree(krepi)  # by somebody; what comes next is of the other repository
            head = self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 10
            self.assertEqual((self.head(), keys(), len(self.started), self.stopped), (head, ["casxi-build", "krepi"], 2, 1))
            # By a run by hand, and nothing has changed but that: the next wake finds it.
            by_hand, _ = self.pusher()
            shutil.rmtree(krepi)
            by_hand.sync_mirrors(by_hand.remote_heads())
            r.bell.ring("casxi-build", self.clock())
            yield 10
            self.assertEqual((len(self.asked), len(self.started), self.stopped), (3, 3, 2))
            # Gone upstream for a while.
            real = self.p.remote_heads
            self.p.remote_heads = lambda: {**real(), "krepi": None}
            yield 601
            self.assertEqual((keys(), len(self.started)), (["casxi-build"], 4))
            self.p.remote_heads = real
            yield 601
            self.assertEqual((keys(), len(self.started)), (["casxi-build", "krepi"], 5))
            self.push("build three")
            r.bell.ring("casxi-build", self.clock())
            yield 10
            self.assertEqual((len(self.asked), len(self.started)), (6, 5))

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        self.assertEqual((self.whys(), self.lines("FAILED")), (["the first of this pusher", *["a mirror was taken away or cloned anew"] * 4], []))

    @mock.patch.object(store, "EVERY", 600)
    def test_a_bundle_that_waits_goes_up_before_everything_is_read(self):
        there = []  # the uploads when a new generator begins

        def script(r):
            made = r.generate

            def generate(*args):
                if len(there) < len(self.started) - 1:
                    there.append((self.served_head(), self.uploads()))
                    self.clock.t += 3000
                made(*args)

            def change():
                head = self.push(f"at {self.clock.t}")
                r.bell.ring("casxi-build", self.clock())
                return head

            r.generate = generate
            yield 1
            one = change()
            yield 10
            self.assertEqual((self.head(), self.uploads()), (one, 1))  # made, and waits for its ten minutes
            shutil.rmtree(self.state / "repos" / "krepi")
            change()
            yield 10
            self.assertEqual(there, [(one, 2)])
            yield 1000
            self.assertEqual(self.uploads(), 3)
            two = change()
            yield 10
            self.faults = [{"errors": ["error: x"]}]
            change()
            yield 10
            self.assertEqual(there[1:], [(two, 4)])
            yield 1000
            # One that is refused holds nothing up.
            change()
            yield 10
            deliver = self.p.deliver
            self.p.deliver = lambda *args, **kw: (_ for _ in ()).throw(PushError("upload refused: 503"))
            shutil.rmtree(self.state / "repos" / "krepi")
            last = change()
            yield 10
            self.p.deliver = deliver
            self.assertEqual((len(there), self.head(), self.lines("FAILED")), (3, last, ["FAILED upload refused: 503"]))
            yield 1300
            self.assertEqual((self.served_head(), self.store.pusher_status()["failures"]), (last, 0))

        self.assertEqual(self.play(script), 0, self.out.getvalue())

    def test_the_daily_start_waits_for_the_upload(self):
        def script(r):
            yield 995
            r.upload_at = self.clock() + 300  # the last one was five minutes ago
            head = self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 200
            self.assertEqual((self.head(), len(self.started), self.uploads()), (head, 1, 1))
            yield 120
            self.assertEqual((self.served_head(), len(self.started), self.uploads()), (head, 2, 2))

        self.assertEqual(self.play(script, settings={"RENEW_EVERY": 1000}), 0, self.out.getvalue())

    def test_a_bundle_of_an_old_schema_waits_for_the_update(self):
        def script(r):
            yield 1
            seen, ours, r.pending, r.upload_at = r.seen, r.made.schema, True, self.clock()
            for commit, schema, due in ((COMMIT, ours, True), (OTHER, ours, True), (OTHER, ours + 1, False), (COMMIT, ours + 1, True)):
                r.seen = seen._replace(generator=commit, info={**seen.info, "schema": schema})
                self.assertEqual(r.upload_due(), due, (commit, schema))
            r.seen, r.pending = seen, False

        self.assertEqual(self.play(script), 0, self.out.getvalue())

    def test_an_answer_of_another_version(self):
        self.faults = [{"errors": None}, {"leaves": None}]
        self.assertEqual(self.play(lambda r: iter([1, 605])), 0, self.out.getvalue())
        self.assertEqual((self.lines("FAILED"), self.stopped), (["FAILED the resident generator's answer does not say whether there are errors"], 2))
        self.assertRegex(self.lines("generated in")[0], r"\): a report that does not read \((TypeError|AttributeError): .*\); memory pressure 1$")

    def test_a_bundle_of_other_commits_is_not_put_in_place(self):
        def script(r):
            yield 1
            head = self.head()
            real = self.p.sync_mirrors
            self.p.sync_mirrors = lambda *args: {**real(*args), "krepi": OTHER}
            self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 10
            self.assertEqual((self.head(), self.stopped), (head, 1))

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        self.assertRegex(self.lines("FAILED")[0], r"^FAILED the bundle read krepi at [0-9a-f]{12}, the mirror holds 222222222222$")

    def test_a_new_one_every_day_gives_the_same_or_says_what_differs(self):
        def script(r):
            yield 999
            self.assertEqual((len(self.started), self.uploads()), (1, 1))
            yield 10
            self.assertEqual((len(self.started), self.stopped, self.uploads(), self.lines("the bundle of a new")), (2, 1, 1, []))
            # A reader that went astray: what the new one reads is kept, and uploaded.
            self.astray(r)
            yield 1001
            self.assertEqual((len(self.started), self.uploads(), (self.state / "work" / "data" / "backlinks.json").read_bytes()), (3, 2, b"{}"))

        self.assertEqual(self.play(script, settings={"RENEW_EVERY": 1000}), 0, self.out.getvalue())
        self.assertEqual(self.lines("the bundle of a new"), ["the bundle of a new generator at the same commits differs from the last one, and is kept; 1 file(s): backlinks.json"])
        self.assertIn("from the daily start", self.lines("generated in")[1])
        self.assertEqual(self.whys(), ["the first of this pusher", "the daily start", "the daily start"])

    def test_what_a_daily_start_of_ten_minutes_corrects_is_uploaded(self):
        def script(r):
            made = r.generate

            def generate(*args):
                self.clock.t += 1500  # the next look at everything comes before the lock has been free as long
                r.RENEW_EVERY = DAY
                made(*args)

            yield 700
            self.astray(r)
            r.generate = generate
            yield 3500
            self.assertEqual((len(self.started), self.uploads(), len(self.lines("the bundle of a new generator"))), (2, 2, 1))
            self.assertFalse(r.pending)

        self.assertEqual(self.play(script, settings={"RENEW_EVERY": 1000}), 0, self.out.getvalue())

    def test_it_goes_before_the_updates_when_the_generator_is_three_days_old(self):
        def script(r):
            made = r.generate

            def generate(*args):
                self.clock.t += 700
                made(*args)

            r.generate = generate
            for n in range(8):  # a change whenever the lock is free again, and memory is short
                self.push(f"build {n + 2}")
                yield 600
            self.assertEqual((self.whys(), len(self.lines("generated in")) > 5), (["the first of this pusher", "the daily start"], True))

        self.assertEqual(self.play(script, pressure=lambda: 2, settings={"RENEW_EVERY": 1000, "RENEW_BY": 6000}), 0, self.out.getvalue())

    def test_with_a_change_to_make_it_is_part_of_that_update(self):
        def script(r):
            yield 5900
            held = self.p.lock()  # a run by hand, which fetches the change
            head = self.push("build two")
            git("fetch", "--quiet", "origin", cwd=self.state / "repos" / "casxi-build")
            yield 300
            held.close()
            yield 10
            self.assertEqual((self.head(), len(self.asked), self.whys()), (head, 2, ["the first of this pusher", "the daily start"]))

        self.assertEqual(self.play(script, pressure=lambda: 2, settings={"RENEW_EVERY": 1000, "RENEW_BY": 6000}), 0, self.out.getvalue())
        self.assertEqual(self.lines("FAILED"), [])

    def test_after_a_wake_with_nothing_new_it_is_compared_as_every_day(self):
        def script(r):
            yield 5900
            held = self.p.lock()  # until it is three days old
            self.astray(r)
            yield 300
            r.bell.ring("casxi-build", self.clock())
            held.close()
            yield 700
            self.assertEqual((len(self.asked), self.whys()), (2, ["the first of this pusher", "the daily start"]))
            self.assertEqual((len(self.lines("the bundle of a new generator")), self.uploads()), (1, 2))

        self.assertEqual(self.play(script, pressure=lambda: 2, settings={"RENEW_EVERY": 1000, "RENEW_BY": 6000}), 0, self.out.getvalue())

    def test_the_new_one_waits_while_memory_is_short_for_three_days_at_most(self):
        short, asked = [2], []

        def pressure():
            asked.append(self.clock.t)
            return short[0]

        def script(r):
            yield 1500
            self.assertEqual((len(self.started), len(self.lines("the daily start of the generator is due and waits"))), (1, 1))
            # For the log of the first bundle, and then once a minute.
            self.assertGreaterEqual(len(asked), 8)
            self.assertTrue(all(b - a >= 60 for a, b in zip(asked, asked[1:])), asked)
            short[0] = 1
            yield 70
            self.assertEqual(len(self.started), 2)
            short[0] = 2
            yield 2800  # due again, and said again; not yet three times a day old
            self.assertEqual((len(self.started), len(self.lines("the daily start of the generator is due and waits"))), (2, 2))
            yield 250
            self.assertEqual(len(self.started), 3)

        self.assertEqual(self.play(script, pressure=pressure, settings={"TICK": 5, "RENEW_EVERY": 1000, "RENEW_BY": 3000}), 0, self.out.getvalue())
        self.assertEqual((Resident.RENEW_EVERY, Resident.RENEW_BY), (DAY, 3 * DAY))


    @mock.patch.object(store, "EVERY", 600)
    def test_one_that_takes_more_than_its_limit_is_stopped(self):
        def script(r):
            def change():
                head = self.push(f"at {self.clock.t}")
                r.bell.ring("casxi-build", self.clock())
                return head

            yield 1
            self.faults = [{"memory": {"rss": 40, "peak": peak}} for peak in (3072, 3073, 3500)]
            for started, stopped in ((1, 0), (1, 1), (2, 2)):  # at the limit, above it, and the next one too
                head = change()
                yield 10
                self.assertEqual((self.head(), len(self.started), self.stopped), (head, started, stopped))
            self.assertEqual(self.uploads(), 1)  # not one before each new generator
            head = change()
            yield 580
            self.assertEqual((self.head() == head, self.p.one_off), (False, 0))
            yield 30
            self.assertEqual((self.head(), self.p.one_off), (head, 1))
            head = change()
            yield 10
            change()
            yield 10
            self.assertEqual((len(self.started), self.stopped, self.p.one_off), (3, 2, 1))

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        self.assertEqual(self.lines("the generator took"), [f"the generator took {peak} MB at its peak, more than 3072: it is stopped, and that "
                                                            "counts as a failure of it" for peak in (3073, 3500)])
        self.assertEqual((self.lines("FAILED"), (self.state / "failures.json").exists()), ([], False))
        self.assertEqual(self.whys(), ["the first of this pusher", *["the last one took more than its limit"] * 2])

    def test_one_that_has_grown_is_replaced_when_there_is_nothing_to_do(self):
        short = [2]

        def script(r):
            def change(heap):
                self.faults = [{"rest": {"rss": 60, "peak": 2400, "heap": heap, "external": 110}}]
                self.push(f"at {self.clock.t}")
                r.bell.ring("casxi-build", self.clock())

            yield 1
            for heap, said in ((840, 0), (841, 1), (900, 1)):
                change(heap)
                yield 10
                self.assertEqual((len(self.started), len(self.lines("the generator held"))), (1, said))
            yield 700  # until the last one is uploaded, and longer
            self.assertEqual((len(self.started), len(self.lines(resident.RENEWAL_WAITS))), (1, 1))
            short[0] = 1
            yield 70
            self.assertEqual((len(self.started), self.stopped), (2, 1))
            self.assertRegex(self.lines("generated in")[-1], r"^generated in \d+\.\d s from the limit at rest \(.*\): full \(start\)")
            # This one holds as much after its first bundle: another would too.
            for _ in range(2):
                change(841)
                yield 500
            self.assertEqual((len(self.started), len(self.lines("the generator held"))), (2, 2))

        self.assertEqual(self.play(script, pressure=lambda: short[0]), 0, self.out.getvalue())
        self.assertRegex(self.lines("generated in")[1], ", at rest before 950 MB of heap and buffers; memory pressure 2$")
        self.assertEqual(self.whys(), ["the first of this pusher", "the limit at rest"])
        self.assertEqual([line.rpartition(": ")[2] for line in self.lines("the generator held 951 MB")],
                         ["a new one takes its place when there is nothing to do", "it did from the first, so it stays"])


class EndTest(ResidentTest):
    def test_its_own_files_changed(self):
        def script(r):
            yield 1
            changed = mock.patch.object(resident, "code", lambda: "another")
            changed.start()
            self.addCleanup(changed.stop)
            held = self.p.lock()  # the merge that brings them
            yield 5
            self.assertEqual(self.stopped, 0)
            held.close()
            yield 5
            self.fail("it goes on")

        with mock.patch.object(sys, "orig_argv", ["python3", "-m", "atlas_pusher", "--server", "x"]):
            self.assertEqual(self.play(script), 0, self.out.getvalue())
        self.assertEqual((self.executed, self.stopped), ([(sys.executable, [sys.executable, "-m", "atlas_pusher", "--server", "x"])], 1))
        self.assertTrue(self.free())
        self.assertFalse((self.state / "wake.sock").exists())
        self.assertEqual(self.lines("the pusher's"), ["the pusher's own files changed; starting anew"])

    def test_a_stop_signal(self):
        def script(r):
            yield 1
            os.kill(os.getpid(), signal.SIGTERM)
            yield 1

        self.assertEqual(self.play(script), 128 + signal.SIGTERM, self.out.getvalue())
        self.assertEqual((self.stopped, self.lines("stopped by")), (1, ["stopped by SIGTERM; killed the commands it was waiting on"]))
        self.assertFalse((self.state / "failures.json").exists())

    def test_a_file_ends_it_after_what_it_is_doing(self):
        switch, second = self.state / "one-run", []

        def script(r):
            yield 1
            made = r.generate

            def generate(*args):
                switch.touch()
                other, out = self.pusher()  # one run, before this one has ended
                second.extend([other.run(), out.getvalue().partition(" ")[2]])
                made(*args)

            r.generate = generate
            second.append(self.push("build two"))
            r.bell.ring("casxi-build", self.clock())
            yield 60
            self.fail("it goes on")

        self.assertEqual(self.play(script), 0, self.out.getvalue())
        self.assertEqual((self.head(), *second[1:]), (second[0], 0, "another pusher run holds the lock\n"))
        self.assertEqual((self.stopped, self.executed, self.free(), (self.state / "wake.sock").exists()), (1, [], True, False))
        self.assertEqual(self.lines(str(switch)), [f"{switch} is there: this pusher ends, and what is started next does one run each time"])
        # One that starts all the same does nothing while the file is there, and stays when it is gone.
        self.assertEqual((self.play(lambda r: iter([1])), len(self.started)), (0, 1))
        switch.unlink()
        self.assertEqual((self.play(lambda r: iter([1])), len(self.started)), (0, 2))

    def test_the_command_does_one_run_while_the_file_is_there(self):
        args = ["--state", str(self.state), "--repository-root", self.tmp.name]
        self.state.mkdir()
        (self.state / "one-run").touch()
        # It needs nothing of the resident pusher, not even that it loads.
        with mock.patch.dict(sys.modules, {"atlas_pusher.resident": None}), mock.patch.object(command.Pusher, "run", return_value=7) as run:
            self.assertEqual(importlib.reload(command).main(args), 7)
        run.assert_called_once_with(dry_run=None, bundle=None, generator=None, force=False)
        (self.state / "one-run").unlink()
        with mock.patch.object(resident, "Resident") as r, mock.patch.object(command.Pusher, "run") as run:
            r.return_value.run.return_value = 8
            self.assertEqual((command.main(args), run.called), (8, False))

    def test_what_it_does_not_expect(self):
        def script(r):
            yield 1
            raise KeyError("x")

        self.assertEqual(self.play(script), 1)
        self.assertEqual((self.stopped, self.store.pusher_status()["failures"]), (1, 1))
        self.assertIn("Traceback", (self.state / "last-failure.log").read_text())

    def test_without_its_volume(self):
        p, out = self.pusher()
        p.volume_mounted = lambda: False
        self.assertEqual((Resident(p).run(), out.getvalue(), self.state.exists()), (0, "", False))

    def test_the_command_stays_unless_a_run_is_asked_for(self):
        for args, stays in (([], True), (["--verbose"], True), (["--once"], False), (["--force"], False), (["--generator", COMMIT], False),
                            (["--dry-run"], False), (["--bundle", "x"], False)):
            with self.subTest(args), mock.patch.object(resident, "Resident") as r, mock.patch.object(command.Pusher, "run", return_value=7) as run:
                r.return_value.run.return_value = 8
                self.assertEqual((command.main([*args, "--repository-root", self.tmp.name]), run.called), (8, False) if stays else (7, True))

    def test_the_code_is_that_of_the_package_and_the_rules_it_takes(self):
        from atlas_pusher import code
        self.assertRegex(code(), "^[0-9a-f]{64}$")
        read = []
        with mock.patch.object(Path, "read_bytes", lambda path: read.append(path.name) or b""):
            self.assertNotEqual(code(), resident.LOADED)
        self.assertLessEqual({"pusher.py", "resident.py", "__main__.py", "bundle.py", "patch.py"}, set(read))


class ReviewTest(ResidentTest):
    def test_it_runs_beside_the_site_with_the_lock_free(self):
        go, began = threading.Event(), threading.Event()

        def script(r):
            real = self.p.run_review

            def review(*args):
                began.set()
                self.assertTrue(go.wait(20))
                return real(*args)

            self.p.run_review = review
            yield 10
            self.assertTrue(began.wait(20))
            self.assertTrue(self.free())
            self.assertIsNone(self.p.lock("review.lock"))
            head = self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 10
            self.assertEqual((self.head(), self.asked[-1].get("review")), (head, None))
            # Another commit of the server waits: the review runs from the checkout.
            probe = self.p.probe
            self.p.probe = lambda token: {**probe(token), "commit": OTHER}
            yield 1300
            self.assertEqual((self.started, self.p.prepared[-1]), ([COMMIT], COMMIT))
            go.set()
            self.r.review.thread.join(20)
            yield 10
            self.assertEqual((self.started, self.asked[-1]["review"]), ([COMMIT, OTHER], str(self.state / "review" / "review.json")))
            self.p.lock("review.lock").close()

        self.assertEqual(self.play(script, reviews=True), 0, self.out.getvalue())
        self.assertEqual(len(self.lines("the server's commit is 222222222222 now")), 1)
        self.assertEqual(len(self.lines("ledger review at None: exit 1")), 1)

    def test_the_checkout_goes_forward_while_it_runs(self):
        # main-sync takes the lock at once or not at all (lockf -t 0), in a process of its own, and brings other files.
        go, ask = threading.Event(), "import fcntl, sys; fcntl.flock(open(sys.argv[1], 'a'), fcntl.LOCK_EX | fcntl.LOCK_NB)"

        def script(r):
            real = self.p.run_review
            self.p.run_review = lambda *args: self.assertTrue(go.wait(20)) or real(*args)
            yield 10
            self.assertEqual((r.review is None, r.review_over()), (False, False))
            subprocess.run([sys.executable, "-I", "-c", ask, str(self.state / "lock")], check=True)
            changed = mock.patch.object(resident, "code", lambda: "another")
            changed.start()
            self.addCleanup(changed.stop)
            # Update and review go on, with the code and the checkout they have; then it starts anew.
            head = self.push("build two")
            r.bell.ring("casxi-build", self.clock())
            yield 20
            self.assertEqual((self.head(), self.executed, self.stopped, set(self.p.prepared)), (head, [], 0, {COMMIT}))
            go.set()
            r.review.thread.join(20)
            yield 5
            self.fail("it goes on")

        self.assertEqual(self.play(script, reviews=True), 0, self.out.getvalue())
        self.assertEqual((len(self.executed), self.stopped, len(self.lines("ledger review at None: exit 1"))), (1, 1, 1))
        self.assertTrue((self.state / "review" / "review.json").is_file())

    def test_the_file_for_one_run_does_not_wait_for_it(self):
        began = threading.Event()

        def script(r):
            self.review = self.p.run_review
            self.p.run_review = lambda *args: began.set() or self.p.run_cmd([sys.executable, "-c", "import time; time.sleep(120)"])
            yield 10
            self.assertTrue(began.wait(20))
            (self.state / "one-run").touch()
            yield 5
            self.fail("it goes on")

        self.assertEqual(self.play(script, reviews=True), 0, self.out.getvalue())
        self.assertEqual((self.p.ran, (self.state / "review" / "state.json").exists(), pusher._RUNNING), ([], False, set()))
        self.p.lock("review.lock").close()
        # The next run, one as before, finds it due.
        self.p.run_review = self.review
        self.assertEqual((self.p.run(), self.p.ran, self.p.one_off), (0, [None], 1), self.out.getvalue())
        self.assertTrue((self.state / "review" / "review.json").is_file())

    def test_it_waits_while_memory_is_short_for_a_day_at_most(self):
        short = [1]

        def script(r):
            yield 10
            self.assertTrue(self.r.review is None or self.r.review.done.wait(20))
            yield 10
            self.assertEqual(self.p.ran, [None])
            short[0] = 2
            tip = self.export()
            r.failed.add("review")  # a start that failed
            yield 4 * HOUR
            self.assertEqual((self.p.ran, len(self.lines("the review of the ledger is due and waits")), r.failed), ([None], 1, set()))
            yield 21 * HOUR
            self.assertTrue(self.r.review is None or self.r.review.done.wait(20))
            self.assertEqual(self.p.ran, [None, tip])

        self.assertEqual(self.play(script, pressure=lambda: short[0], reviews=True, settings={"TICK": 600, "LOOK": 1800, "LOOK_ALL": 7200, "RENEW_EVERY": 99 * HOUR}), 0, self.out.getvalue())

    def test_it_goes_before_the_updates_when_the_last_one_is_a_day_old(self):
        def script(r):
            made, ran = r.generate, []
            review = self.p.run_review
            self.p.run_review = lambda *args: ran.append(self.clock.t) or review(*args)

            def generate(*args):
                self.clock.t += 900
                made(*args)

            r.generate, began = generate, self.clock.t
            for _ in range(15):  # a change of main and of the ledger whenever the lock is free again, and memory is short
                self.push(f"at {self.clock.t}")
                self.export()
                yield 600
                if r.review is not None:
                    self.assertTrue(r.review.done.wait(20))
            # The first one, and one more when that is as old as it may be; the updates go on beside it.
            self.assertEqual(len(ran), 2)
            self.assertTrue(4 * HOUR <= ran[1] - ran[0] <= 5 * HOUR, [t - began for t in ran])  # a turn is 25 minutes
            self.assertGreater(len(self.lines("generated in")), 10)

        self.assertEqual(self.play(script, pressure=lambda: 2, reviews=True, settings={"TICK": 5, "REVIEW_BY": 4 * HOUR}), 0, self.out.getvalue())

    def test_a_result_the_generator_refuses_is_left_out(self):
        (self.state / "review").mkdir(parents=True)
        (self.state / "review" / "review.json").write_text("{")
        self.faults = [{"ok": False, "refused": True, "error": "the review's result review.json: not JSON"}]
        self.assertEqual(self.play(lambda r: iter([1]), reviews=True), 0, self.out.getvalue())
        self.assertEqual(([r.get("review") is None for r in self.asked[:2]], len(self.started), self.lines("FAILED")), ([False, True], 1, []))
        self.assertEqual(len(self.lines("the extractor refused the kept result of the review")), 1)

    def test_the_pressure_is_what_macos_says(self):
        says = lambda text: lambda args, **kw: subprocess.CompletedProcess(args, 0, stdout=text, stderr="")  # noqa: E731
        self.assertEqual([resident.memory_pressure(says(t), "darwin") for t in ("4\n", "x")], [4, 1])
        self.assertEqual(resident.memory_pressure(says("4\n"), "linux"), 1)


class MeasureTest(ResidentTest):
    """measure_wake.py and measure_site.py, with the stand-in for the generator and commits made here."""

    def test_the_changes_are_woken_for_one_after_another(self):
        table = self.build_work / measure_wake.CASES
        table.parent.mkdir(parents=True)
        table.write_text("case\tcounted\trepository\tpath\tchange\nplan\t是\tkoine\tp\tx\ncontract\t是\tkrepi\tc\tx\nledger\t否\tkoine\t-\tx\n")
        git("add", ".", cwd=self.build_work)
        self.push("the table")

        class Local(measure_wake.Measured, Checkout):
            pass

        self.p, self.out = self.pusher_with(Local)
        run, made = self.p.run_cmd, []

        def run_cmd(args, **kw):
            if not args[0].endswith("tsx"):
                return run(args, **kw)
            self.assertEqual((args[1], kw["env"]), ("ci/wake-cases.ts", {"CASXI_REPOS": str(self.state / "repos")}))
            lines, heads = [], {}
            for name in args[3:]:
                key = "krepi" if name == "contract" else "casxi-build"
                mirror = self.state / "repos" / key
                line = [name, key]
                for end in ("there", "back"):
                    heads[key] = git("commit-tree", "refs/remotes/origin/main^{tree}", "-p", heads.get(key, "refs/remotes/origin/main"), "-m", end, cwd=mirror)
                    line.append(heads[key])
                lines.append("\t".join(line))
                made.append(tuple(line))
            return "\n".join(lines) + "\n"

        self.p.run_cmd = run_cmd
        rows = io.StringIO()
        driver = measure_wake.Driver(self.p, SimpleNamespace(rounds=2, seed=1, pressure=2, gap=0.3), rows)
        short = iter([4, 4])  # at the first change: it waits for the level it may measure at
        driver.FREE, driver.TICK, driver.pressure = 0, 0.01, lambda: 2 if driver.made is None or driver.pending else next(short, 2)
        self.faults = [{}, {"errors": ["error: x"]}]
        began = time.monotonic()
        self.assertEqual(driver.run(), 0, self.out.getvalue())
        self.assertGreater(time.monotonic() - began, 4 * 0.3)
        head, *lines = [line.split("\t") for line in rows.getvalue().splitlines()]
        self.assertEqual((head, [line[1:3] for line in lines]), (measure_wake.COLUMNS, [[name, there[:8]] for name, _, there, _ in made]))
        self.assertEqual((self.lines("waiting"), {line[head.index("pressure")] for line in lines}), (["waiting: the memory pressure is above 2"], {"2"}))
        self.assertEqual((sorted(line[1] for line in lines), [line[head.index("errors")] for line in lines]), (["contract", "contract", "plan", "plan"], ["1", "0", "0", "0"]))
        # The first reading, and two of each change; the mirrors end where the last changes were taken back.
        self.assertEqual((len(self.asked), self.uploads()), (9, 1))
        self.assertEqual(driver.made.repos, {key: [back for _, k, _, back in made if k == key][-1] for key in ("casxi-build", "krepi")})

    def test_the_last_merges_are_replayed_one_after_another(self):
        # koine/0.4/A00/T03 D5; the delivery and the page are stood in for.
        merges = []
        for n in range(3):
            before = git("rev-parse", "HEAD", cwd=self.build_work)
            side = git("commit-tree", "HEAD^{tree}", "-p", before, "-m", f"change {n}", cwd=self.build_work)
            git("merge", "--quiet", "--no-ff", "-m", f"merge {n}", side, cwd=self.build_work)
            merges.append((before, git("rev-parse", "HEAD", cwd=self.build_work)))
        self.push("one that is no merge")

        class Local(measure_site.Replayed, Checkout):
            count = 2

        delivered, opened, seen, out = [], [], {}, Path(self.tmp.name) / "rows.tsv"
        board = SimpleNamespace(open=opened.append, named=lambda commit: seen.setdefault(commit, time.time()) if self.served_head() == commit else None)
        self.p, self.out = self.pusher_with(Local)
        with open(out, "w") as rows, mock.patch.object(measure_site, "GAP", (0.1, 0.2)):
            driver = measure_site.Replay(self.p, SimpleNamespace(seed=1, out=out), rows, SimpleNamespace(pages="http://pages"), board, "secret")
            driver.FREE, driver.TICK, driver.pressure = 0.5, 0.01, lambda: 2

            def deliver(before, commit, at):
                # The first once the lock is free after the start; what is left free after the others counts.
                self.assertEqual(driver.clock() >= driver.free_at, not delivered)
                delivered.append((before, commit))
                driver.bell.ring("casxi-build", driver.clock())

            driver.deliver = deliver
            self.assertEqual(driver.run(), 0, self.out.getvalue())
        self.assertEqual((delivered, opened, self.uploads()), (merges[1:], ["http://pages"], 3))
        listed = (out.parent / "rows-merges.tsv").read_text().splitlines()
        self.assertEqual([line.split("\t")[:2] for line in listed], [["n", "commit"], *([str(n), commit] for n, (_, commit) in enumerate(merges[1:], 1))])
        head, *lines = [line.split("\t") for line in out.read_text().splitlines()]
        self.assertEqual((head, [line[1] for line in lines]), (measure_site.COLUMNS, [commit[:8] for _, commit in merges[1:]]))
        for whole, *parts in driver.rows:
            self.assertGreaterEqual(min(parts), 0)
            self.assertAlmostEqual(sum(parts), whole)
        self.assertEqual(measure_site.summary([(3.0, *[0.5] * 6), (4.0, *[1.0] * 6)], [60, 600])[:3] + measure_site.summary([(3.0, *[0.5] * 6)], [60, 600])[-1:],
                         ["n 2", "seconds: p50 3.00, p95 4.00, max 4.00", "wake_s: p50 0.50, p95 1.00, max 1.00", "the merges were 60 to 600 s apart, p50 60, p95 600"])

    def test_the_order_and_the_percentiles(self):
        table = "case\tcounted\na\t是\nb\t否\nc\t是\n"
        names = measure_wake.order(table, 20, 7)
        self.assertEqual((names, sorted(names)), (measure_wake.order(table, 20, 7), ["a"] * 20 + ["c"] * 20))
        self.assertNotEqual(names, measure_wake.order(table, 20, 8))
        values = list(range(40, 0, -1))
        self.assertEqual((measure_wake.rank(values, 50), measure_wake.rank(values, 95)), (20, 38))
        self.assertEqual(measure_wake.summary([("a", 3.0), ("b", 1.0), ("a", 2.0)]),
                         ["n 3", "p50 2.00 s", "p95 3.00 s", "max 3.00 s", "median a 2.50 s", "median b 1.00 s"])


# What stands in for tsx: it answers requests as its arguments' script says, and starts a child that must go with it.
TSX = """#!{python}
import json, os, subprocess, sys
child = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(120)"], stdout=subprocess.DEVNULL)
print("on the log", sys.argv[1:], child.pid, file=sys.stderr, flush=True)
for line in sys.stdin:
    request = json.loads(line)
    if "exit" in request:
        print("Error: no memory", file=sys.stderr, flush=True)
        os._exit(request["exit"])
    sys.stdout.write(request["say"])
    sys.stdout.flush()
"""


class GeneratorTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.dir = Path(self.tmp.name)
        tsx = self.dir / "node_modules" / ".bin" / "tsx"
        tsx.parent.mkdir(parents=True)
        tsx.write_text(TSX.format(python=sys.executable))
        tsx.chmod(0o755)
        self.g = Generator(self.dir, COMMIT, dict(os.environ), self.dir / "generator.log")
        self.g.start()
        self.addCleanup(self.g.stop)

    def test_it_answers_until_it_is_stopped_with_all_it_started(self):
        for n in range(2):
            self.assertEqual(self.g.ask({"say": json.dumps({"ok": True, "n": n}) + "\n"}, 20), {"ok": True, "n": n})
        said = (self.dir / "generator.log").read_text()
        self.assertIn("['--max-old-space-size=2304', 'extractor/serve.ts']", said)
        self.assertIn(self.g.process, pusher._RUNNING)
        self.g.stop()
        self.assertEqual((self.g.process, pusher._RUNNING), (None, set()))
        self.assertTrue(gone_within(int(said.split()[-1]), 20))

    def test_its_peak_is_what_macos_counts(self):
        for peak, says in ((3300.5, 3300.5), (None, 2)):
            with self.subTest(peak), mock.patch.object(resident, "peak_footprint", lambda group: peak):
                answer = self.g.ask({"say": json.dumps({"ok": True, "memory": {"rss": 1, "peak": 2}}) + "\n"}, 20)
                self.assertEqual(answer["memory"], {"rss": 1, "peak": says})
        self.assertIsNone(resident.peak_footprint(self.g.process.pid, "linux"))
        if sys.platform == "darwin":
            self.assertTrue(1 < resident.peak_footprint(self.g.process.pid) < 500)

    def test_no_answer_is_a_failure_that_says_why(self):
        for request, seconds, says in (({"say": "[]\n"}, 20, "gave no answer that reads"), ({"say": "{"}, 0.05, "gave no answer within 0.05 seconds"),
                                       ({"exit": 9}, 20, r"ended \(exit 9\) without an answer: Error: no memory")):
            with self.subTest(request), self.assertRaisesRegex(Failed, says) as caught:
                self.g.ask(request, seconds)
            self.assertIn("on the log", caught.exception.detail)
        self.assertTrue(gone_within(int((self.dir / "generator.log").read_text().split("\n")[0].split()[-1]), 20))
        with self.assertRaisesRegex(PushError, "without an answer"):
            self.g.ask({"say": ""}, 20)


class BellTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.bell = Bell(Path(self.tmp.name) / "wake.sock", {"koine": "casxi-build", "krepi": "krepi"}, lambda: 5)

    def ring(self, said):
        with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as s:
            s.connect(str(self.bell.path))
            s.sendall(said)
            with contextlib.suppress(OSError):  # macOS: not connected, when the pusher has read it and closed by now
                s.shutdown(socket.SHUT_WR)
        self.assertTrue(self.bell.rung.wait(20))

    def test_a_connection_wakes_whatever_it_says(self):
        self.bell.path.write_text("left by one that was killed")
        self.bell.open()
        self.addCleanup(self.bell.close)
        self.assertEqual(self.bell.path.stat().st_mode & 0o777, 0o660)
        for said, key in ((b"koine\n", "casxi-build"), (b"krepi\n", "krepi"), (b"", "casxi-build"), (b"\xff" * 1000, "casxi-build")):
            with self.subTest(said):
                self.ring(said)
                self.assertEqual(self.bell.take(), ({key}, 5))
        self.assertEqual(self.bell.take(), (set(), None))
        self.assertFalse(self.bell.rung.is_set())

    def test_it_leaves_no_socket_and_no_thread(self):
        self.bell.open()
        self.bell.close()
        self.assertFalse(self.bell.path.exists())
        deadline = time.monotonic() + 20
        while any(t.name == "wake" for t in threading.enumerate()):
            self.assertLess(time.monotonic(), deadline)
            time.sleep(0.01)


class PushesTest(unittest.TestCase):
    """What the pusher makes of each answer where it waits for GitHub's pushes. koine/0.4/A00/T03, case 37."""

    def setUp(self):
        self.answers, self.requests, self.elsewhere, self.rung, self.said, self.waits = [], [], [], [], [], []
        test = self

        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                test.requests.append((self.path, self.headers["Authorization"]))
                test.answers.pop(0)(self)

            def log_message(self, *args):
                pass

        class Elsewhere(Handler):
            def do_GET(self):
                test.elsewhere.append(self.headers["Authorization"])
                self.send_error(404)

        self.port, self.other = (self.serve(handler) for handler in (Handler, Elsewhere))
        self.tokens, self.untold = 0, {}  # how often the token was read, and what those times raised
        self.pushes = Pushes(f"http://127.0.0.1:{self.port}", self.token, {"koine": "casxi-build", "krepi": "krepi"}, self.rung.append, self.said.append)

    def token(self):
        self.tokens += 1
        if self.tokens in self.untold:
            raise self.untold[self.tokens]
        return "secret"

    def serve(self, handler):
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        threading.Thread(target=server.serve_forever, args=(0.02,), daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        return server.server_port

    def answer(self, code=200, body=b"", kind="application/json", **headers):
        """The next answer: a body as it is, or a value."""
        def give(handler):
            data = body if isinstance(body, bytes) else json.dumps(body).encode()
            handler.send_response(code)
            for name, value in {"Content-Type": kind, "Content-Length": str(len(data)), **headers}.items():
                handler.send_header(name, value)
            handler.end_headers()
            handler.wfile.write(data)
        self.answers.append(give)

    def cut(self):
        self.answers.append(lambda handler: handler.connection.shutdown(socket.SHUT_RDWR))

    def rows(self, cursor, *repos, **more):
        self.answer(body={"table": "t1", "cursor": cursor, "rows": [{"kind": "push", "cursor": cursor, "repo": repo} for repo in repos], "more": False, **more})

    def follow(self):
        """All answers one after another; the waits between them are only written down."""
        self.answers.append(lambda handler: (self.pushes.over.set(), handler.send_error(503)))
        over = self.pushes.over
        with mock.patch.object(over, "wait", self.waits.append):
            self.pushes._follow()

    def test_a_path_that_is_not_open_and_then_is(self):
        self.answer(302, Location=f"http://localhost:{self.other}/login")
        self.answer(body=b"<!doctype html><title>login</title>", kind="text/html")
        self.answer(404)
        self.answer(401)
        self.cut()
        self.answer(body={"ok": True})
        self.answer(body=[])
        self.answer(500)
        # The keychain does not answer in time, there is no token, and what nobody thought of.
        self.untold = {3: subprocess.TimeoutExpired("security", 30), 5: PushError("no token"), 7: OverflowError("x")}
        self.rows(5)
        self.rows(6, "casxi-lab/krepi", "someone/other")
        self.rows(7, "someone/other")
        self.rows(8, "casxi-lab/koine", "casxi-lab/krepi", "casxi-lab/koine")
        self.cut()
        self.answer(503)
        self.rows(9, "casxi-lab/krepi")
        self.follow()
        # From five seconds on, twice as long each time, five minutes at most; from the start again once it was open.
        self.assertEqual(self.waits, [5, 10, 20, 40, 80, 160, *[300] * 5, 1, 1, 5, 10, 5])
        self.assertEqual(self.rung, ["krepi", "casxi-build", "krepi", "krepi"])
        # One line for each time it opens or closes: of eleven failures in a row, for as good as as many reasons, the first.
        self.assertEqual([line.partition(":")[0] for line in self.said[:2]], ["the server does not tell of pushes (it answers 302)", "the server tells of pushes"])
        self.assertRegex(self.said[2], r"^the server does not tell of pushes \(")
        self.assertEqual(self.said[3:], ["the server tells of pushes"])
        # It asks from where it was, after a break too, for pushes alone; the token goes to the server and to nobody else.
        self.assertEqual([path for path, _ in self.requests], [
            *["/api/inbound/wait"] * 9, *(f"/api/inbound/wait?table=t1&after={n}&kinds=push&timeout=50" for n in (5, 6, 7, 8, 8, 8, 9))])
        self.assertEqual(({token for _, token in self.requests}, self.elsewhere), ({"Bearer secret"}, []))
        self.assertNotIn("secret", "".join(self.said))
        self.assertEqual(self.tokens, 1 + 11 + 2)  # read again after each failure, as it may be another one by then

    def test_it_looks_at_everything_when_it_cannot_tell(self):
        self.rows(5)
        self.answer(body={"table": "t2", "cursor": 1, "reset": True})
        self.rows(3, "someone/other", more=True)
        self.follow()
        self.assertEqual(self.rung, ["casxi-build", "krepi"] * 2)
        self.assertEqual(self.requests[2][0], "/api/inbound/wait?table=t2&after=1&kinds=push&timeout=50")

    def test_the_end_does_not_wait_for_it(self):
        asked, go = threading.Event(), threading.Event()
        self.addCleanup(go.set)
        self.answers.append(lambda handler: (asked.set(), go.wait(30)))
        self.pushes.start()
        self.assertTrue(asked.wait(30))
        [thread] = [t for t in threading.enumerate() if t.name == "pushes" and t.is_alive()]
        self.pushes.stop()
        self.assertTrue(thread.daemon)
        go.set()
        thread.join(30)
        self.assertEqual((thread.is_alive(), self.said, self.rung), (False, [], []))


class CheckoutTest(unittest.TestCase):
    """What the resident pusher asks of the mirrors and the generator's checkout, with git (pusher.py)."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.dir = Path(self.tmp.name)
        self.env = {"PATH": os.environ.get("PATH", ""), "GIT_CONFIG_GLOBAL": "/dev/null", "GIT_CONFIG_NOSYSTEM": "1"}

    def source(self):
        """A pusher whose generators come from a repository of two commits, and these."""
        source = self.dir / "atlas"
        git("init", "--quiet", "--initial-branch=main", str(source))
        for name in ("package.json", "package-lock.json"):
            (source / name).write_text("{}")
        git("add", ".", cwd=source)
        one, two = commit(source, "one"), commit(source, "two")
        p = pusher.Pusher(state=self.dir / "state", root=self.dir, atlas_source=str(source), out=io.StringIO(), env=self.env)
        run = p.run_cmd
        p.run_cmd = lambda args, cwd=None, **kw: (cwd / "node_modules").mkdir() if args[0] == "npm" else run(args, cwd=cwd, **kw)
        return p, one, two

    def leave(self, lock, minutes):
        """A lock such as a git leaves that is killed while it holds it."""
        lock.parent.mkdir(parents=True, exist_ok=True)
        lock.touch()
        at = time.time() - 60 * minutes
        os.utime(lock, (at, at))

    def test_a_checkout_goes_on_after_one_that_was_killed(self):
        p, one, two = self.source()
        app = p.prepare_generator(one)
        index, config = (self.dir / "state" / "atlas" / ".git" / name for name in ("index.lock", "config.lock"))
        self.leave(index, 14)  # may be of a git at work
        with self.assertRaisesRegex(PushError, "index.lock': File exists"):
            p.prepare_generator(two)
        self.assertTrue(index.exists())
        self.leave(index, 16)
        self.leave(config, 130)
        p.prepare_generator(two)
        self.assertEqual(((app / "README.md").read_text(), index.exists(), config.exists()), ("two\n", False, False))
        self.assertEqual(sorted(line.partition(" ")[2] for line in p.out.getvalue().splitlines() if "took away" in line),
                         ["took away atlas/.git/config.lock, which a git that was killed left 130 minutes ago",
                          "took away atlas/.git/index.lock, which a git that was killed left 16 minutes ago"])

    def test_a_fetch_goes_on_after_one_that_was_killed(self):
        build, work = make_remote(self.dir, "casxi-build")
        p = pusher.Pusher(state=self.dir / "state", root=self.dir, sources={"casxi-build": build}, out=io.StringIO(), env=self.env)
        p.sync_mirrors(p.remote_heads())
        two = commit(work, "two")
        git("push", "--quiet", "origin", "main", cwd=work)
        lock = self.dir / "state" / "repos" / "casxi-build" / ".git" / "refs" / "remotes" / "origin" / "main.lock"
        self.leave(lock, 14)
        with self.assertRaisesRegex(PushError, "main.lock': File exists"):
            p.sync_mirrors(p.remote_heads())
        self.leave(lock, 16)
        self.assertEqual((p.sync_mirrors(p.remote_heads()), lock.exists()), ({"casxi-build": two}, False))

    def test_a_clone_goes_on_after_one_that_was_killed(self):
        # case 38 (DD-570): half a repository was left, at which every later run failed.
        build, work = make_remote(self.dir, "casxi-build")
        p, one, _ = self.source()
        p.sources = {"casxi-build": build}
        killed = self.dir / "bin" / "git"
        killed.parent.mkdir()
        killed.write_text(f"""#!/bin/sh
[ "$1" = clone ] || exec {shutil.which("git")} "$@"
for into; do :; done
{shutil.which("git")} init --quiet "$into"
kill -9 $$
""")
        killed.chmod(0o755)
        heads = {"casxi-build": git("rev-parse", "main", cwd=work)}
        for what, do in (("a mirror", lambda: p.sync_mirrors(heads)), ("the checkout", lambda: p.prepare_generator(one))):
            with self.subTest(what):
                p.env = {**self.env, "PATH": f"{killed.parent}:{self.env['PATH']}"}
                with self.assertRaisesRegex(PushError, "git clone --quiet exited -9"):
                    do()
                p.env = self.env
                do()
        self.assertEqual((p.mirror_head("casxi-build"), (self.dir / "state" / "atlas" / "README.md").read_text()),
                         (heads["casxi-build"], "one\n"))

    def test_a_review_keeps_the_checkout_at_its_commit(self):
        p, one, two = self.source()
        app = p.prepare_generator(one)
        reviewing = p.lock("review.lock")
        self.assertEqual(p.prepare_generator(one), app)
        with self.assertRaisesRegex(PushError, "a review of the ledger runs from another commit of the checkout"):
            p.prepare_generator(two)
        self.assertEqual((app / "README.md").read_text(), "one\n")
        reviewing.close()
        p.prepare_generator(two)
        self.assertEqual((app / "README.md").read_text(), "two\n")

    def test_only_the_mirrors_named_are_fetched(self):
        (build, build_work), (krepi, krepi_work) = make_remote(self.dir, "casxi-build"), make_remote(self.dir, "krepi")
        p = pusher.Pusher(state=self.dir / "state", root=self.dir, sources={"casxi-build": build, "krepi": krepi, "kyto": build},
                          out=io.StringIO(), env=self.env)
        self.assertEqual(p.ls_remotes(build, "main", "ledger"), [git("rev-parse", "main", cwd=build_work), None])
        heads = {**p.remote_heads(), "kyto": None}
        had = p.sync_mirrors(heads)
        self.assertEqual(had, {k: h for k, h in heads.items() if h})
        new = {}
        for key, work in (("casxi-build", build_work), ("krepi", krepi_work)):
            new[key] = commit(work, "two")
            git("push", "--quiet", "origin", "main", cwd=work)
        self.assertEqual(p.sync_mirrors(heads, {"krepi"}), {**had, "krepi": new["krepi"]})
        ids = [p.mirrors_id()]
        self.assertEqual(p.sync_mirrors({**heads, "krepi": None}, {"casxi-build", "krepi"}), {"casxi-build": new["casxi-build"]})
        ids.append(p.mirrors_id())
        # What is missing is cloned too, and that some mirror is another shows in the id; a fetch does not change it.
        self.assertEqual(p.sync_mirrors(heads, {"casxi-build"}), new)
        ids.append(p.mirrors_id())
        p.sync_mirrors(heads)
        self.assertEqual((len(set(ids)), p.mirrors_id()), (3, ids[-1]))


class DifferingTest(unittest.TestCase):
    def test_the_time_a_bundle_was_made_at_is_no_difference_and_everything_else_is(self):
        with tempfile.TemporaryDirectory() as tmp:
            def bundle(name, minute, core="a", board="a", text="a"):
                root = Path(tmp) / name
                (root / "docs").mkdir(parents=True)
                shas = {"docs/a.json": text}
                for file, entity in (("core.json", core), ("docs/board.json", board)):
                    if entity is not None:
                        (root / file).write_text(json.dumps({"schema": 1, "generatedAt": f"2026-12-26T00:0{minute}:00Z", "entities": [entity]}))
                        shas[file] = f"{minute}{entity}"
                (root / "manifest.json").write_text(json.dumps({"files": [{"file": f, "sha256": sha} for f, sha in shas.items()]}))
                return root

            one = bundle("one", 1)
            self.assertEqual(resident.differing(one, bundle("later", 2)), [])
            for name in ("core", "board", "text"):
                file = {"core": "core.json", "board": "docs/board.json", "text": "docs/a.json"}[name]
                self.assertEqual(resident.differing(one, bundle(name, 2, **{name: "b"})), [file])
            # One of the time before the board's file: it differs in that, and from the next on there is none.
            old = bundle("old", 1, board=None)
            self.assertEqual((resident.differing(old, one), resident.differing(old, bundle("old again", 2, board=None))), (["docs/board.json"], []))


if __name__ == "__main__":
    unittest.main()
