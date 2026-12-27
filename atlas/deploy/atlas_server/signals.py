"""Two topics of the live channel (live.py) for the site's overview and its page of pull requests, both facts outside
the ledger and kept nowhere: they are worked out again when the server starts.

`github`: the open pull requests of our own and the head of main of each repository, each with the checks of its
commit, and those of our own that ended in the last day, from the run table (inbound.py). Each time is GitHub's own, not
that of its delivery. Those of a fork are apart and in numbers alone: a stranger can write each word
of them, the names of the checks too, for a fork may change the workflows. One thread follows the table. GitHub sends
the checks of a commit some tens at once, so two readings are GAP seconds apart; the last change is always among them.

`mac`: whether the Mac that writes the ledger and uploads the bundles still reaches this server. Every request on
the upload port with a valid token is a contact, but for the reports of the sessions (sessions.py), whose program may
run alone; the ledger agent there asks at least every minute.
"""

import threading
import time

from . import inbound
from .bundle import Refused

GAP = 2  # seconds between two readings of the run table
SHOWN = (inbound.PULL, inbound.CHECK, inbound.HEAD, inbound.REVIEW)
NAMED = 5  # failed checks given by name
RUNS = 60  # checks of a pull request given one by one
CLOSED = 30  # pull requests that ended in the last day
HEAD = 9  # characters of a pull request's head
# A check that ended with another conclusion (cancelled, stale) neither passed nor failed: "cancelled".
ENDED = {"success": "passed", "neutral": "skipped", "skipped": "skipped",
         "failure": "failed", "timed_out": "failed", "startup_failure": "failed"}
VERDICTS = ("approved", "changes_requested")
SILENCE = 300  # the Mac counts as offline once more seconds than these went by without a contact


def _latest(rows, origin="own"):
    """The checks of a commit that count, by name: of those of one name the latest (a run again has a larger id)."""
    latest = {}
    for row in rows:
        if row["origin"] == origin and row["id"] > latest.get(row["name"], {"id": 0})["id"]:
            latest[row["name"]] = row
    return latest


def _states(latest):
    return {name: ENDED.get(row["conclusion"], "cancelled") if row["status"] == "completed" else "running"
            for name, row in latest.items()}


def _at(latest):
    """When the last of these checks ended or, of one that has not, began; GitHub may give no time."""
    times = [row["completedAt"] if row["status"] == "completed" else row["startedAt"] for row in latest.values()]
    last = max((t for t in times if t), default=None)
    return {"at": last} if last else {}


def _counts(states):
    of = list(states.values()).count
    return {"total": len(states), "running": of("running"), "failed": of("failed"), "cancelled": of("cancelled")}


def _checks(states):
    failed = sorted(name for name, state in states.items() if state == "failed")
    return {**_counts(states), "failed": failed[:NAMED], "failures": len(failed)}


def _runs(states):
    """The checks one by one, those that failed first; `more`: how many are left out."""
    runs = sorted(([name, state] for name, state in states.items()), key=lambda run: (run[1] != "failed", run[0]))
    return {"runs": runs[:RUNS], **({"more": len(runs) - RUNS} if len(runs) > RUNS else {})}


def _review(rows):
    """What the last review of a member says that takes a side and stands: a comment takes none, a dismissed one does not
    stand. The table has no authors, so it is the last one whoever wrote it, not the last of each reviewer: an approval
    after a request for changes may be another's, and is "mixed"."""
    said = [row for row in rows if row["member"] and row["state"] in VERDICTS]
    if not said:
        return {}
    last = max(said, key=lambda row: (row["submittedAt"], row["id"]))["state"]
    return {"review": "mixed" if last == "approved" and any(row["state"] != last for row in said) else last}


def _lines(pull):
    """[added, removed, files] of an open pull request; absent until a delivery of its head has said them."""
    lines = [pull.get(name) for name in inbound.LINES]
    return {} if None in lines else {"lines": lines}


def github_value(work):
    """The topic's value for what `Runs.open_work` gave."""
    if not work["repos"]:
        return {"state": "empty"}
    latest = {at: _latest(rows) for at, rows in work["checks"].items()}
    states = {at: _states(rows) for at, rows in latest.items()}
    ended = [{"repo": p["repo"], "number": p["number"], "state": p["state"], "at": p["closedAt"]}
             for p in work["ended"]]
    return {"state": "ok",
            "repos": [{"repo": repo, "checks": checked} for repo, checked in work["repos"].items()],
            "pulls": [{"repo": p["repo"], "number": p["number"], "state": p["state"], "branch": p["branch"],
                       "head": p["head"][:HEAD], **_lines(p),
                       "checks": _checks(states[p["repo"], p["head"]]), **_runs(states[p["repo"], p["head"]]),
                       **_at(latest[p["repo"], p["head"]]),
                       **_review(work["reviews"][p["repo"], p["number"]])} for p in work["pulls"]],
            "forks": [{"repo": p["repo"], "number": p["number"], "state": p["state"],
                       "checks": _counts(_states(_latest(work["checks"][p["repo"], p["head"]], "fork")))}
                      for p in work["forks"]],
            **({"moreForks": work["moreForks"]} if work["moreForks"] else {}),
            **({"ended": ended[:CLOSED]} if ended else {}),
            **({"moreEnded": len(ended) - CLOSED} if len(ended) > CLOSED else {}),
            **({"moreClosed": dropped} if (dropped := sum(p["state"] == "closed" for p in ended[CLOSED:])) else {}),
            "mains": [{"repo": h["repo"], "head": h["head"], "checks": _checks(states[h["repo"], h["head"]]),
                       **_at(latest[h["repo"], h["head"]])} for h in work["heads"]]}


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
