"""Which sessions of Antigravity work on a task or lead a project, and what each does (koine/0.4/A03/T05), as the report has
it (atlas_server/sessions.py, `tasks`). Asked is the App's own server on this Mac (atlas_antigravity/app.py), two or three
calls at a time and none for a single session.

The App keeps an index of its conversations, whose files change within a second when one of them begins, stops or ends. Each
look sees their times and opens none; when they have changed, everything is read, at most every GAP seconds, and without a
change every EVERY. That the App ended, or that somebody signed out or in, changes no index: so whether it answers, and who
is signed in, is asked every ALIVE seconds, and what no longer holds is not reported any more. An App that is slow is asked
less often: after each time it is left alone for twenty times as long as it took, REST seconds at most.

A title says whose a session is, by the tally's rule for it, and stays here, as do ids and addresses.
"""

import os
import re
from typing import NamedTuple

from atlas_antigravity.app import ODD, SERVER, App, AppError, does
from atlas_server import sessions as rules

from .sources import utc

ALIVE = 5
GAP = 3
EVERY = 60
LIMIT = 3  # seconds the App is given for an answer
SHARE = 0.05  # of the time, at most, is spent on waiting for its answers
REST = 60  # seconds it is left alone at most
INDEX = "conversation_summaries.db"
TIME = re.compile(r"(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d)(?:\.\d+)?Z")
ORDER = {"waiting": 0, "busy": 1}


class Doing(NamedTuple):
    status: str
    waiting: str | None
    since: str | None


def second(text):
    """A time of the App's as the report has it; None for what is no time."""
    found = TIME.fullmatch(text) if isinstance(text, str) else None
    return found and f"{found[1]}Z"


class Tasks:
    """`accounts`: the neutral name of each account of Antigravity -> its key in the config, which has its address. `whose`: the
    tally's rule, called with an id and a title; without it nothing can be told."""

    def __init__(self, accounts, whose, now, clock, app=None):
        self.accounts = {key.partition("/")[2].casefold(): name for name, key in accounts.items()}
        self.whose, self.now, self.clock = whose, now, clock
        self.app = app or App(timeout=LIMIT)
        self.why = None  # what the log is to say of the last reading that failed
        self._busy = {}  # the id of a session that is at work -> since when, None when it was before it was first seen
        self._stamps = None
        self._changed = True
        self._asked = self._read = float("-inf")  # when the App was asked last, and when for everything
        self._rest = float("-inf")
        self._heard = None  # the time of day of the last reading
        self.said = {"read": "unreadable", "readAt": None, "account": None, "sessions": [], "left": 0}

    def anew(self):
        """After a sleep of the Mac: nothing read before counts."""
        self._asked = self._read = self._rest = float("-inf")

    def look(self, slow=False):
        """Ask what is due."""
        if self.whose is None:
            self.why = "the rule that reads a title cannot be loaded"
            return
        at, stamps = self.clock(), self._stamp()
        if stamps != self._stamps:
            self._stamps, self._changed = stamps, True
        if at < self._rest or at < self._asked + (EVERY if slow else ALIVE) and not (
                self._changed and at >= self._read + (EVERY if slow else GAP)):
            return
        self._asked = at
        everything = self._changed or self.said["read"] != "ok" or at >= self._read + EVERY
        try:
            account = self._signed_in()
            if everything or account != self.said["account"]:
                self._changed, self._read = False, at
                listed = self.app.call("GetAllCascadeTrajectories", {}, SERVER)
                self.said, self._heard = self._made(listed, account), utc(self.now())
            self.why = None
        except (AppError, *ODD) as e:
            kind = e.kind if isinstance(e, AppError) and e.kind != "none" else "unreadable"
            self.why = str(e) if isinstance(e, AppError) else "the App's answer has another shape"
            self.said = {"read": kind, "readAt": self._heard, "account": None, "sessions": [], "left": 0}
            self._busy, self._changed, self._read = {}, False, at  # it is read as soon as it answers again
        end = self.clock()
        self._rest = end + min(REST, (end - at) / SHARE)

    def _stamp(self):
        stamps = []
        for name in (INDEX, f"{INDEX}-wal"):
            try:
                its = os.stat(self.app.home / name)
                stamps.append((its.st_mtime_ns, its.st_size))
            except OSError:
                stamps.append(None)
        return stamps

    def _signed_in(self):
        """The neutral name of the account that is signed in; None for one that the config does not name."""
        if self.app.call("GetAuthStatus", {}, SERVER)["authResult"].get("hasValidAuth") is not True:
            raise AppError("signed-out", "nobody is signed in to the App")
        address = self.app.call("GetUserStatus", {}, SERVER)["userStatus"].get("email")
        if not address:
            raise AppError("signed-out", "nobody is signed in to the App")
        return self.accounts.get(address.casefold())

    def _made(self, listed, account):
        now, found, busy = utc(self.now()), [], {}
        summaries = listed["trajectorySummaries"] if listed else {}  # an empty answer is that there is no conversation
        if summaries and not any((one.get("annotations") or {}).get("title") for one in summaries.values()):
            raise AppError("unreadable", "the App's answer has no title in it")
        for ident, one in summaries.items():
            its = one.get("annotations") or {}
            of = self.whose(ident, its["title"]) if its.get("title") and not its.get("archived") else None
            if of is None:
                continue
            # The config's table takes more for a task than the report does.
            task = of.task if of.task and rules.TASK.fullmatch(of.task) else None
            role = "task" if of.work == "main" and task else "lead" if of.work == "main" else of.work
            if role == "review" and not of.listed and "审查" not in its["title"]:
                role = "other"  # the tally counts whatever else names one project as a review of it
            doing = self._doing(ident, one, now)
            if doing.status == "busy":
                busy[ident] = doing.since
            if role in ("task", "lead") or doing.status in ORDER:
                found.append((ORDER.get(doing.status, 2), second(one.get("lastModifiedTime")) or "", {
                    "project": of.project, "task": task, "role": role, "status": doing.status,
                    "waitingFor": doing.waiting, "since": doing.since}))
        self._busy = busy
        found.sort(key=lambda one: one[1], reverse=True)
        found.sort(key=lambda one: one[0])
        sessions = [said for _, _, said in found[:rules.TASKS]]
        said = {"read": "ok", "readAt": None, "account": account, "sessions": sessions,
                "left": min(len(found) - len(sessions), 9999)}
        try:
            rules.check("tasks", said)
        except rules.Refused as e:  # the server would not take the whole report
            raise AppError("unreadable", f"what is made of the App's answer cannot be reported: {e}") from None
        return said

    def _doing(self, ident, one, now):
        try:
            said = does(one)
        except ODD:
            return Doing("unknown", None, None)
        if said == "busy":
            # When this program sees it begin it knows since when; the App has no time for it.
            seen = self.said["read"] == "ok"
            begun = self._busy[ident] if ident in self._busy else now if seen else None
            return Doing("busy", None, begun)
        if said == "idle":
            return Doing("idle", None, second(one.get("lastModifiedTime")))
        begun = [second((step["step"].get("metadata") or {}).get("createdAt")) for step in one["waitingSteps"]]
        return Doing("waiting", said, min(begun) if all(begun) else None)
