"""Two topics of the live channel (live.py) for the site's overview, both facts outside the ledger and kept
nowhere: they are worked out again when the server starts.

`github`: the open pull requests of our own and the head of main of each repository, each with the checks of its
commit, from the run table (inbound.py). Those of a fork are left out, with no count of them. One thread follows
the table. GitHub sends the checks of a commit some tens at once, so two readings are GAP seconds apart; the
last change is always among them.

`mac`: whether the Mac that writes the ledger and uploads the bundles still reaches this server. Every request on
the upload port with a valid token is a contact, but for the reports of the sessions (sessions.py), whose program may
run alone; the ledger agent there asks at least every minute.
"""

import threading
import time

from . import inbound
from .bundle import Refused

GAP = 2  # seconds between two readings of the run table
SHOWN = (inbound.PULL, inbound.CHECK, inbound.HEAD)
NAMED = 5  # failed checks given by name
PASSED = ("success", "neutral", "skipped")
FAILED = ("failure", "timed_out", "startup_failure")
SILENCE = 300  # the Mac counts as offline once more seconds than these went by without a contact


def _checks(rows):
    """What is said of a commit's checks: of those of one name the latest (a run again has a larger id). One that
    ended without a verdict (cancelled, stale) is counted apart: it neither passed nor failed."""
    latest = {}
    for row in rows:
        if row["origin"] == "own" and row["id"] > latest.get(row["name"], {"id": 0})["id"]:
            latest[row["name"]] = row
    ended = {name: row["conclusion"] for name, row in latest.items() if row["status"] == "completed"}
    failed = sorted(name for name, conclusion in ended.items() if conclusion in FAILED)
    return {"total": len(latest), "running": len(latest) - len(ended), "failed": failed[:NAMED], "failures": len(failed),
            "cancelled": sum(conclusion not in PASSED + FAILED for conclusion in ended.values())}


def github_value(work):
    """The topic's value for what `Runs.open_work` gave."""
    if not work["repos"]:
        return {"state": "empty"}
    checks = {at: _checks(rows) for at, rows in work["checks"].items()}
    return {"state": "ok",
            "repos": [{"repo": repo, "checks": checked} for repo, checked in work["repos"].items()],
            "pulls": [{"repo": p["repo"], "number": p["number"], "state": p["state"], "branch": p["branch"],
                       "checks": checks[p["repo"], p["head"]]} for p in work["pulls"]],
            "mains": [{"repo": h["repo"], "head": h["head"], "checks": checks[h["repo"], h["head"]]}
                      for h in work["heads"]]}


class Github:
    """Publishes `github` at once and after each change of `runs` (an inbound.Runs). `publish`: Hub.publish. `pause`:
    the wait between two readings (tests)."""

    def __init__(self, runs, publish, log=None, pause=None):
        self.runs = runs
        self.publish = publish
        self.log = log or (lambda line: None)
        self._stop = threading.Event()
        self.pause = pause or self._stop.wait
        self._seen = None  # the table and the cursor last read; None after a failure
        self._turn()  # here, not on the thread: a page that loads at the start finds the topic
        self._thread = threading.Thread(target=self._follow, name="github-topic", daemon=True)
        self._thread.start()

    def close(self):
        """End the thread. To be called after the run table closed, which ends the thread's wait on it."""
        self._stop.set()
        self._thread.join()

    def _follow(self):
        while not self.runs.closed:
            self.pause(inbound.RETRY if self._seen is None else GAP)
            self._turn()

    def _turn(self):
        """Wait for a change since the last reading, if there was one, and publish what the table says now."""
        try:
            if self._seen is not None:
                self.runs.wait(*self._seen, SHOWN, inbound.WAIT_MAX)
            work = self.runs.open_work()
        except Exception as e:  # the table (which logs why itself) or a bug: the pages are told, and the thread goes on
            if self.runs.closed:
                return
            if not isinstance(e, Refused):
                self.log(f"signals: the run table's topic failed ({type(e).__name__})")
            self._seen = None
            return self.publish("github", {"state": "unusable"})
        self._seen = work["table"], work["cursor"]
        self.publish("github", github_value(work))


def _utc(t):
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(t))


class Heard:
    """A topic of somebody who is heard from now and then: `first` until then, what was said last, and `silent` once
    more than `silence` seconds went by without a word. The same said again is not published, so that it wakes no page.

    `now`: the time of day in seconds. `clock`: a clock that never goes back, by which the silence is measured.
    """

    def __init__(self, topic, silence, first, publish, now=time.time, clock=time.monotonic):
        self.topic = topic
        self.silence = silence
        self.publish = publish
        self.now = now
        self.clock = clock
        self._cond = threading.Condition()  # held while publishing, so that the last value published is the last state
        self._closed = False
        self._at = None  # when it was last heard, by `clock`; None before the first time and in a silence
        self._last = None  # the same by `now`, kept in a silence
        self._said = first
        publish(topic, first)
        self._thread = threading.Thread(target=self._follow, name=f"{topic}-topic", daemon=True)
        self._thread.start()

    def silent(self, said, last):
        """The value in a silence, after `said`, last heard at `last`."""
        raise NotImplementedError

    def close(self):
        with self._cond:
            self._closed = True
            self._cond.notify_all()
        self._thread.join()

    def heard(self, value):
        with self._cond:
            again = self._at is None
            self._at, self._last = self.clock(), self.now()
            self._say(value)
            if again:
                self._cond.notify_all()

    def _say(self, value):
        if value != self._said:
            self._said = value
            self.publish(self.topic, value)

    def _follow(self):
        with self._cond:
            while not self._closed:
                self._cond.wait(self._look())

    def _look(self):
        """Tell of a silence that has lasted (under _cond); the seconds until it would have, None while nothing is
        heard."""
        if self._at is None:
            return None
        left = self._at + self.silence - self.clock()
        if left >= 0:
            return left
        self._at = None
        self._say(self.silent(self._said, _utc(self._last)))
        return None


class Mac(Heard):
    """Publishes `mac`: `unknown` until the first contact, then `online`, and `offline` after a silence. While it is
    online the value has no time in it, so that a contact wakes no page."""

    def __init__(self, publish, now=time.time, clock=time.monotonic):
        super().__init__("mac", SILENCE, {"state": "unknown", "since": _utc(now())}, publish, now, clock)

    def silent(self, said, last):
        return {"state": "offline", "last": last}

    def contact(self):
        """A request with a valid token has come."""
        self.heard({"state": "online"})
