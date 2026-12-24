"""The pusher's commands run in process groups of their own: at a time limit, on an exception while
waiting and when the pusher gets SIGTERM, SIGINT, SIGHUP or SIGQUIT, the whole group is killed,
including a grandchild that ignores SIGTERM (as tsx's node child does in effect; koine DD-315)."""

import errno
import os
import signal
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path
from unittest import mock

from atlas_pusher import pusher
from atlas_pusher.pusher import Pusher, PushError

DEPLOY = Path(__file__).resolve().parents[1]

# A grandchild that ignores SIGTERM and writes "<pid> <pgid>" to argv[1] (atomically), then sleeps.
GRANDCHILD = """
import os, signal, sys, time
signal.signal(signal.SIGTERM, signal.SIG_IGN)
with open(sys.argv[1] + ".part", "w") as f:
    f.write(f"{os.getpid()} {os.getpgrp()}")
os.replace(sys.argv[1] + ".part", sys.argv[1])
time.sleep(120)
"""

# The command: writes its own "<pid> <pgid>" to argv[1].child, starts the grandchild, waits for its
# pid file, says so on stdout and stderr, then sleeps.
CHILD = """
import os, subprocess, sys, time
pidfile, grandchild = sys.argv[1], sys.argv[2]
with open(pidfile + ".child", "w") as f:
    f.write(f"{os.getpid()} {os.getpgrp()}")
subprocess.Popen([sys.executable, "-c", grandchild, pidfile])
deadline = time.monotonic() + 20
while not os.path.exists(pidfile) and time.monotonic() < deadline:
    time.sleep(0.02)
print("grandchild started", flush=True)
print("child on stderr", file=sys.stderr, flush=True)
time.sleep(120)
"""

# An automatic pusher run (in a process of its own) whose only step is the command above, with a long
# time limit. Its token is a file and its server unreachable, so a failure it recorded would be in
# failures.json and last-failure.log and its report a "status report failed" line in the log.
PUSHER = """
import signal, sys
for s in (signal.SIGTERM, signal.SIGINT, signal.SIGHUP, signal.SIGQUIT):
    signal.signal(s, signal.SIG_DFL)  # as launchd starts it, even if the test runs ignoring some
sys.path.insert(0, sys.argv[1])
from atlas_pusher.pusher import Pusher

class P(Pusher):
    def volume_mounted(self):
        return True

    def _run(self, dry_run, bundle, generator, force):
        self.run_cmd([sys.executable, "-c", sys.argv[4], sys.argv[3], sys.argv[5]], timeout=120)
        return 0

sys.exit(P(server="http://127.0.0.1:9", state=sys.argv[2], root=sys.argv[2],
          env={"ATLAS_TOKEN_FILE": sys.argv[6]}).run())
"""

# An automatic pusher run whose site needs nothing and whose review is the command above, from the atlas/
# of its state directory (GroupTest.stand_in). With argv[4] the main thread, meanwhile, is in an update that
# waits on another such command (its pid file); without, it waits for the review.
REVIEWING = """
import signal, sys
for s in (signal.SIGTERM, signal.SIGINT, signal.SIGHUP, signal.SIGQUIT):
    signal.signal(s, signal.SIG_DFL)
sys.path.insert(0, sys.argv[1])
from atlas_pusher.pusher import Pusher, Ready

class P(Pusher):
    def volume_mounted(self):
        return True

    def update(self, r, force=False, reviewing=None):
        if reviewing is None:
            r.ready = Ready("1" * 40, self.state / "atlas", {"casxi-build": "2" * 40}, None)
        else:
            self.run_cmd([sys.executable, "-c", sys.argv[5], sys.argv[4], sys.argv[6]], timeout=120)
        return True

sys.exit(P(server="http://127.0.0.1:9", state=sys.argv[2], root=sys.argv[2], env={"ATLAS_TOKEN_FILE": sys.argv[3]},
          review_poll=0.05 if sys.argv[4] else 600).run())
"""


def read_ids(path):
    """(pid, pgid) from a pid file, or None while it is not there."""
    try:
        pid, pgid = Path(path).read_text().split()
    except (OSError, ValueError):
        return None
    return int(pid), int(pgid)


def alive(pid):
    """Whether `pid` runs; a zombie its new parent has not reaped yet counts as gone."""
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    stat = subprocess.run(["ps", "-o", "stat=", "-p", str(pid)], capture_output=True, text=True).stdout.strip()
    return bool(stat) and not stat.startswith("Z")


def gone_within(pid, seconds):
    deadline = time.monotonic() + seconds
    while alive(pid):
        if time.monotonic() > deadline:
            return False
        time.sleep(0.05)
    return True


def wait_for(path, seconds=20):
    deadline = time.monotonic() + seconds
    while read_ids(path) is None:
        if time.monotonic() > deadline:
            raise AssertionError(f"{path} was not written within {seconds} s")
        time.sleep(0.02)
    return read_ids(path)


class GroupTest(unittest.TestCase):
    """Each test's processes are killed in tearDown by process group (by pid when one is in the test
    runner's own group, as the command is without the fix), so a failure leaves nothing running."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.dir = Path(self.tmp.name)
        self.pidfile = self.dir / "grandchild.pid"
        self.started = []  # Popen objects the test started itself, each leading its own session

    def tearDown(self):
        self.kill_leftovers()
        for p in self.started:
            if p.poll() is None:
                try:
                    os.killpg(p.pid, signal.SIGKILL)
                except OSError:
                    pass
                p.wait()
            for f in (p.stdout, p.stderr):
                if f is not None:
                    f.close()
        self.tmp.cleanup()

    def kill_leftovers(self):
        """SIGKILL the commands and the grandchildren named in the pid files, if they still run."""
        for path in self.dir.glob("*.pid*"):
            ids = read_ids(path)
            if ids is None or not alive(ids[0]):
                continue
            pid, pgid = ids
            try:
                if pgid != os.getpgrp():
                    os.killpg(pgid, signal.SIGKILL)
                else:
                    os.kill(pid, signal.SIGKILL)
            except OSError:
                pass

    def command(self):
        return [sys.executable, "-c", CHILD, str(self.pidfile), GRANDCHILD]

    def stand_in(self, atlas):
        """In the site directory `atlas`, a tsx that runs the command, whatever its arguments; returns its path."""
        tsx = atlas / "node_modules" / ".bin" / "tsx"
        tsx.parent.mkdir(parents=True)
        tsx.write_text(f"#!{sys.executable}\nimport sys\nsys.argv[1:] = [{str(self.pidfile)!r}, {GRANDCHILD!r}]\n"
                       f"exec(compile({CHILD!r}, 'child', 'exec'))\n")
        tsx.chmod(0o755)
        return tsx

    def assert_all_gone(self, pidfile=None):
        pidfile = pidfile or self.pidfile
        grandchild = read_ids(pidfile)
        self.assertIsNotNone(grandchild, "the grandchild never started")
        child = read_ids(f"{pidfile}.child")
        self.assertTrue(gone_within(grandchild[0], 5), f"grandchild {grandchild[0]} still runs")
        self.assertTrue(gone_within(child[0], 5), f"command {child[0]} still runs")


class TimeLimitTest(GroupTest):
    def test_run_cmd_kills_the_group_at_the_time_limit(self):
        args = self.command()
        p = Pusher(root=self.dir, state=self.dir / "state", env=dict(os.environ))
        started = time.monotonic()
        with self.assertRaises(PushError) as caught:
            p.run_cmd(args, timeout=5)
        self.assertLess(time.monotonic() - started, 5 + pusher.REAP_TIMEOUT)
        self.assert_all_gone()
        child, grandchild = read_ids(f"{self.pidfile}.child"), read_ids(self.pidfile)
        self.assertEqual(child[1], child[0])  # the command leads a group of its own ...
        self.assertEqual(grandchild[1], child[0])  # ... which the grandchild is in
        self.assertNotEqual(child[1], os.getpgrp())
        e = caught.exception
        self.assertEqual(str(e), f"{args[0]} failed: Command '{args}' timed out after 5 seconds")
        self.assertIsNone(e.line)  # so the failure record keeps the message above, as before
        self.assertIn("--- stdout until the time limit ---\ngrandchild started", e.detail or "")
        self.assertIn("--- stderr until the time limit ---\nchild on stderr", e.detail or "")

    def test_run_review_kills_the_group_at_the_time_limit(self):
        atlas = self.dir / "atlas"
        tsx = self.stand_in(atlas)
        p = Pusher(root=self.dir, state=self.dir / "state", env=dict(os.environ))
        out = self.dir / "review.json.part"
        args = [str(tsx), str(pusher.REVIEW), "--repo", str(self.dir / "state" / "repos" / "casxi-build"), "--out", str(out),
                "--main", "1" * 40, "--ledger", "2" * 40]
        with mock.patch.object(pusher, "REVIEW_TIMEOUT", 5):
            code, stdout, stderr = p.run_review(atlas, out, "1" * 40, "2" * 40)
        self.assert_all_gone()
        self.assertIsNone(code)
        self.assertEqual(stderr, f"the review did not run to its end: Command '{args}' timed out after 5 seconds")
        self.assertEqual(stdout, "grandchild started\n\n--- stderr until the time limit ---\nchild on stderr\n")

    def test_an_exception_while_waiting_kills_the_group(self):
        def interrupt(signum, frame):
            raise KeyboardInterrupt

        def ready(signum, frame):  # once the grandchild runs, interrupt the wait
            signal.signal(signal.SIGALRM, interrupt if read_ids(self.pidfile) else ready)
            signal.setitimer(signal.ITIMER_REAL, 0.05)

        previous = signal.signal(signal.SIGALRM, ready)
        try:
            signal.setitimer(signal.ITIMER_REAL, 0.05)
            p = Pusher(root=self.dir, state=self.dir / "state", env=dict(os.environ))
            with self.assertRaises(KeyboardInterrupt):
                p.run_cmd(self.command(), timeout=60)
        finally:
            signal.setitimer(signal.ITIMER_REAL, 0)
            signal.signal(signal.SIGALRM, previous)
        self.assertEqual(pusher._RUNNING, set())
        self.assert_all_gone()


class StopSignalTest(GroupTest):
    def test_a_stop_signal_kills_the_group_and_the_run_exits(self):
        token = self.dir / "token"
        token.write_text("not-a-token\n")
        for sig in (signal.SIGTERM, signal.SIGINT, signal.SIGHUP, signal.SIGQUIT):
            with self.subTest(signal=sig.name):
                self.kill_leftovers()  # of the previous signal, if it failed
                for f in self.dir.glob("grandchild.pid*"):
                    f.unlink()
                state = self.dir / f"state-{sig.name}"
                run = subprocess.Popen([sys.executable, "-c", PUSHER, str(DEPLOY), str(state), str(self.pidfile),
                                        CHILD, GRANDCHILD, str(token)], stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                                       text=True, start_new_session=True,
                                       env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"})
                self.started.append(run)
                wait_for(self.pidfile)
                os.kill(run.pid, sig)  # the pusher only, not its group: as launchd's SIGTERM to the job
                out, err = run.communicate(timeout=pusher.REAP_TIMEOUT + 10)
                self.assert_all_gone()
                self.assertEqual(run.returncode, 128 + sig, err)
                self.assertIn(f"stopped by {sig.name}; killed the commands it was waiting on", out)
                # Not counted, kept or reported as a failure (the run is automatic).
                self.assertFalse((state / "failures.json").exists())
                self.assertFalse((state / "last-failure.log").exists())
                self.assertNotIn("FAILED", out)
                self.assertNotIn("status report", out)

    def test_a_stop_signal_while_a_review_runs_kills_it_and_leaves_no_result(self):
        token = self.dir / "token"
        token.write_text("not-a-token\n")
        second = self.dir / "update.pid"
        for case, sig, update in (("waiting", signal.SIGTERM, ""), ("updating", signal.SIGHUP, str(second))):
            with self.subTest(case):
                self.kill_leftovers()
                for f in self.dir.glob("*.pid*"):
                    f.unlink()
                state = self.dir / f"state-{case}"
                self.stand_in(state / "atlas")
                (state / "atlas" / pusher.REVIEW).parent.mkdir(parents=True)
                (state / "atlas" / pusher.REVIEW).write_text("// the review\n")
                run = subprocess.Popen([sys.executable, "-c", REVIEWING, str(DEPLOY), str(state), str(token), update,
                                        CHILD, GRANDCHILD], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                                       start_new_session=True, env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"})
                self.started.append(run)
                wait_for(self.pidfile)
                if update:
                    wait_for(second)
                started = time.monotonic()
                os.kill(run.pid, sig)
                out, err = run.communicate(timeout=pusher.REAP_TIMEOUT + 10)
                self.assertLess(time.monotonic() - started, 10)
                self.assert_all_gone()
                if update:
                    self.assert_all_gone(second)
                self.assertEqual(run.returncode, 128 + sig, err)
                self.assertIn(f"stopped by {sig.name}; killed the commands it was waiting on", out)
                # The killed review is no failed one: nothing is kept of it, so the next run reviews.
                self.assertNotIn("FAILED", out)
                self.assertEqual([f.name for f in (state / "review").iterdir()], [])
                self.assertFalse((state / "failures.json").exists())

    def test_a_stop_signal_while_a_command_fails_to_start_stops_the_run(self):
        def popen(*args, **kwargs):
            pusher._on_stop_signal(signal.SIGTERM, None)  # the signal comes while starting ...
            raise OSError(errno.EAGAIN, "Resource temporarily unavailable")  # ... and the start fails

        p = Pusher(root=self.dir, state=self.dir / "state", env={})
        try:
            with mock.patch.object(subprocess, "Popen", popen), self.assertRaises(pusher.Stopped) as caught:
                p.run_cmd(["git", "cat-file", "-e", "HEAD"])  # not a PushError, which a caller may pass over
        finally:
            pusher._STOP["signal"] = None
        self.assertEqual(caught.exception.signum, signal.SIGTERM)
        self.assertIsInstance(caught.exception.__cause__, OSError)
        self.assertFalse(pusher._STOP["spawning"])
        self.assertEqual(pusher._RUNNING, set())

    def test_handlers_are_restored_after_a_run(self):
        before = {s: signal.getsignal(s) for s in pusher.STOP_SIGNALS}

        class P(Pusher):
            def volume_mounted(self):
                return True

            def _run(self, *args):
                self.inside = {s: signal.getsignal(s) for s in pusher.STOP_SIGNALS}
                return 0

        p = P(root=self.dir, state=self.dir / "state", env={}, out=open(os.devnull, "w"))
        try:
            self.assertEqual(p.run(dry_run=""), 0)
        finally:
            p.out.close()
        for s in pusher.STOP_SIGNALS:
            if before[s] is not signal.SIG_IGN:
                self.assertIs(p.inside[s], pusher._on_stop_signal)
        self.assertEqual({s: signal.getsignal(s) for s in pusher.STOP_SIGNALS}, before)


if __name__ == "__main__":
    unittest.main()
