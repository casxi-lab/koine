"""What GitHub says of the repositories' work (koine/0.4/A00/T00): the run table, the hooks port that GitHub
delivers to, and the two paths of the upload port that fill the table and wait on it.

The run table is one SQLite file on the volume, apart from the ledger: this module does not know the ledger.
One row per object, of four kinds (`pull_request`, `check_run`, `push` for the head of main,
`pull_request_review`), with the fields written down in `_pull`, `_check`, `_head` and `_review` and no others:
no title, no text, no author. A write that changes a row moves the cursor by one, in the same transaction.
Everything in it can be read from GitHub again, so a file that is damaged is replaced by a new one under a new
random name (`table`), and nothing here keeps the pages, the uploads or the ledger from working.

Rows come from two sides, GitHub's deliveries and the backfill that reads GitHub's REST API and posts what it
read, in any order. Both go through `row_of`, so the same object gives the same row, and `_compare` decides
which of two versions stays.

What a pull request from a fork brings is written by strangers. Whose a row is (`fork`, `origin`) is decided
here from the repository names GitHub gives and from the pull requests in the table, never from a name that a
stranger can choose.
"""

import contextlib
import hmac
import io
import json
import re
import secrets
import sqlite3
import sys
import threading
import time
from collections import deque
from datetime import datetime, timezone
from http.client import LineTooLong
from http.server import ThreadingHTTPServer
from pathlib import Path
from typing import NamedTuple
from urllib.parse import parse_qs, urlsplit

from .bundle import Refused

FILE = "inbound.sqlite3"
HOOK = "/github"
HEALTH = "/api/health"
ROWS = "/api/inbound/rows"
WAIT = "/api/inbound/wait"
KINDS = PULL, CHECK, HEAD, REVIEW = "pull_request", "check_run", "push", "pull_request_review"
MAIN = "refs/heads/main"

DAY = 86400
KEEP_DELIVERIES = 7 * DAY  # GitHub offers a redelivery for 3 days
KEEP_ROWS = 30 * DAY  # after its last change for a check or a review, after its close for a pull request
MAX_DELIVERY = 2 << 20
MAX_BODY = 1 << 20  # of a backfill
MAX_ROWS = 500  # in one backfill, and in one answer of a wait
WAIT_DEFAULT, WAIT_MAX = 25, 60  # seconds, as of /api/ledger/wait
RETRY = 5  # seconds before a table that cannot be used is opened again, and the Retry-After of a 503

# The hooks port is the one a stranger can reach. GitHub ends a delivery after 10 seconds, so a request that
# has not arrived in 8 is of no use to anyone, and 2 are left for the write and the answer.
READ_SECONDS = 8  # for the request line, the headers and the body together, from the connection on
MAX_HEAD = 80 << 10  # the request line and the headers; the library alone would hold 6 MiB of them, and parse them
ANSWER_SECONDS = 5  # for a client that does not take its answer
READERS = 8  # bodies held at once, so 16 MiB at most; each until its row is made, not while that waits for the disk
SLOT_SECONDS = 3  # a body waits this long for its turn; what is left of READ_SECONDS is enough to read it
CONNECTIONS = 64  # threads and descriptors, which are the pages' too; GitHub sends a run's checks some tens at once
LOGGED = 400  # changes in SQLite's log before they are copied into the table's file, some two hundred deliveries
LOG_PAGES = 10_000  # of 4 KiB, when that does not come about: the log, inbound.sqlite3-wal, never has more than some 42 MB
LOG_EVERY = 60  # seconds between two lines that say the same
FORKS = 50  # open pull requests from forks given to the pages: strangers can open any number of them

MAX_SAFE = 2 ** 53 - 1  # the largest integer JavaScript reads exactly
MAX_NAME = 200
MAX_BRANCH = 255
SHA = re.compile(r"[0-9a-f]{40}|[0-9a-f]{64}")
WORD = re.compile(r"[A-Za-z_]{1,40}")
SIGNATURE = re.compile(r"sha256=[0-9a-f]{64}")
DELIVERY = re.compile(r"[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}")
LENGTH = re.compile(r"[0-9]{1,16}")
REPO = re.compile(r"[A-Za-z0-9._-]+/[A-Za-z0-9._-]+")
PULL_URL = re.compile(r".*/pulls/([0-9]{1,15})")
TABLE = re.compile(r"[0-9a-f]{16}")

UNSIGNED = "a valid signature is required"  # whatever is wrong with it
UNUSABLE = "the run table cannot be used now"
UNLISTED = "the repository is not in this server's list"

# --- one object of GitHub's to one row ----------------------------------------------------------


class Row(NamedTuple):
    kind: str
    key: int  # the number of a pull request, the id of a check or a review, 0 for a head
    ref: str  # what ties rows together: the commit; of a review, the number of its pull request
    value: dict  # what is stored and given out
    before: str | None = None  # of a delivered push: the head it moved


def _text(v):
    return v if isinstance(v, str) else None


def _word(v):
    return v.lower() if isinstance(v, str) and WORD.fullmatch(v) else None


def _sha(v):
    return v if isinstance(v, str) and SHA.fullmatch(v) else None


def _number(v):
    return v if type(v) is int and 0 < v <= MAX_SAFE else None


def _count(v):
    return v if type(v) is int and 0 <= v <= MAX_SAFE else None


def _bool(v):
    return v if isinstance(v, bool) else None


def _object(v):
    return v if isinstance(v, dict) else None


def _time(v):
    """`YYYY-MM-DDTHH:MM:SSZ`: a push gives its commit's time with an offset, the REST API in UTC."""
    try:
        t = datetime.fromisoformat(v)
        return t.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ") if t.tzinfo and t.year >= 1970 else None
    except (TypeError, ValueError, OverflowError):
        return None


WHAT = {_text: "a string", _word: "one of GitHub's words", _sha: "a commit", _number: "a positive integer",
        _count: "an integer of 0 or more", _bool: "a boolean", _object: "an object", _time: "a time with its offset"}


def _field(value, path, read, null=False):
    """The field at `path` as `read` gives it. The refusal names the field, never what was in it."""
    for name in path.split("."):
        if not isinstance(value, dict) or name not in value:
            raise Refused(400, f"{path} is missing")
        value = value[name]
    if value is None and null:
        return None
    got = read(value)
    if got is None:
        raise Refused(400, f"{path} is not {WHAT[read]}")
    return got


def _clean(text, limit):
    """Names go to logs and pages: no control, formatting or half characters, and an end."""
    return "".join(c for c in text if c.isprintable())[:limit]


def _from_fork(v):
    """Whether a pull request's branch is outside its repository; `head.repo` is null when that fork is gone."""
    base = _field(v, "base.repo.full_name", _text)
    if _field(v, "head.repo", _object, null=True) is None:
        return True
    return _field(v, "head.repo.full_name", _text).lower() != base.lower()


# How large a pull request is, by the row's names. Only a delivery has them: the REST API's lists do not.
LINES = {"additions": "additions", "deletions": "deletions", "changedFiles": "changed_files"}


def _pull(repo, v):
    state = _field(v, "state", _word)
    if state not in ("open", "closed"):
        raise Refused(400, "state is not open or closed")
    draft, fork = _field(v, "draft", _bool), _from_fork(v)
    merged = _field(v, "merged_at", _time, null=True) is not None  # `merged` itself is not in the REST API's lists
    closed = state == "closed"
    state = ("merged" if merged else "closed") if closed else ("draft" if draft else "open")
    number, head = _field(v, "number", _number), _field(v, "head.sha", _sha)
    lines = {name: _field(v, field, _count) if field in v else None for name, field in LINES.items()}
    return Row(PULL, number, head, {
        "repo": repo, "number": number, "state": state, "head": head,
        "branch": None if fork else _clean(_field(v, "head.ref", _text), MAX_BRANCH), "fork": fork,
        "updatedAt": _field(v, "updated_at", _time), "closedAt": _field(v, "closed_at", _time) if closed else None,
        # Before the merge GitHub names the commit of its own trial merge here.
        "mergeCommit": _field(v, "merge_commit_sha", _sha, null=True) if state == "merged" else None,
        **(dict.fromkeys(LINES) if fork else lines)})


def _check(repo, v):
    ident, head = _field(v, "id", _number), _field(v, "head_sha", _sha)
    return Row(CHECK, ident, head, {
        "repo": repo, "id": ident, "name": _clean(_field(v, "name", _text), MAX_NAME), "head": head,
        "status": _field(v, "status", _word), "conclusion": _field(v, "conclusion", _word, null=True),
        "startedAt": _field(v, "started_at", _time, null=True),
        "completedAt": _field(v, "completed_at", _time, null=True), "origin": "unknown"})


def _head(repo, v):
    """Of a delivery the payload itself; of the REST API a commit (GET /repos/{owner}/{repo}/commits/main)."""
    if "after" in v:
        sha, at, before = (_field(v, "after", _sha), _field(v, "head_commit.timestamp", _time),
                           _field(v, "before", _sha))
    else:
        sha, at, before = _field(v, "sha", _sha), _field(v, "commit.committer.date", _time), None
    return Row(HEAD, 0, sha, {"repo": repo, "head": sha, "committedAt": at}, before)


def _review(repo, v):
    """`state` is lower case in a delivery and upper case in the REST API; only a delivery brings the pull request."""
    url = PULL_URL.fullmatch(_field(v, "pull_request_url", _text))
    number = _number(int(url[1])) if url else None
    if number is None:
        raise Refused(400, "pull_request_url does not end in a pull request's number")
    ident = _field(v, "id", _number)
    origin = "unknown"
    if "pull_request" in v:
        origin = "fork" if _from_fork(_field(v, "pull_request", _object)) else "own"
    return Row(REVIEW, ident, str(number), {
        "repo": repo, "number": number, "id": ident, "state": _field(v, "state", _word),
        "commit": _field(v, "commit_id", _sha, null=True), "submittedAt": _field(v, "submitted_at", _time),
        "member": _field(v, "author_association", _word) in ("owner", "member", "collaborator"), "origin": origin})


READ = {PULL: _pull, CHECK: _check, HEAD: _head, REVIEW: _review}


def row_of(kind, repo, value):
    """The row of an object as GitHub gives it, in a delivery or by the REST API; Refused names the field at fault."""
    return READ[kind](repo, value)


def delivered(event, payload):
    """The object a delivery is about, or None when there is nothing to keep of it."""
    if event == HEAD:
        if _field(payload, "ref", _text) != MAIN or _field(payload, "deleted", _bool):
            return None
        return payload
    if event == REVIEW:
        return {**_field(payload, "review", _object), "pull_request": _field(payload, "pull_request", _object)}
    return _field(payload, event, _object)


# --- two versions of one object -----------------------------------------------------------------

ORIGINS = ("unknown", "fork", "own")  # a row only ever moves up: a head that moved on takes nothing back
FINAL = ("merged", "dismissed")  # what GitHub cannot undo
TIMES = {PULL: "updatedAt", REVIEW: "submittedAt"}


def _progress(check):
    """queued < in_progress < completed (GitHub's other states come before the run); then by time."""
    return ({"completed": 2, "in_progress": 1}.get(check["status"], 0),
            check["completedAt"] or check["startedAt"] or "")


def _compare(row, old):
    """What `row` does to the version in the table: "new" takes its place; "time" only notes its time, which is no
    news to a reader (a comment moves a pull request's `updated_at`); None leaves it, being older or the same."""
    new = row.value
    if row.kind == HEAD:
        if new["head"] == old["head"]:
            return None
        # A push says which head it moved: that one is older whatever the commits' times.
        return "new" if new["committedAt"] >= old["committedAt"] or row.before == old["head"] else None
    if row.kind == CHECK:
        return "new" if new != old and _progress(new) >= _progress(old) else None
    at = TIMES[row.kind]
    if new == old or new[at] < old[at] or (old["state"] in FINAL and new["state"] != old["state"]):
        return None
    return "time" if new == {**old, at: new[at]} else "new"


# --- the run table ------------------------------------------------------------------------------

VERSION = 1  # another one, or a file without it, is replaced
SCHEMA = f"""
CREATE TABLE meta (id TEXT NOT NULL, cursor INTEGER NOT NULL);
CREATE TABLE rows (kind TEXT NOT NULL, repo TEXT NOT NULL, key INTEGER NOT NULL, ref TEXT NOT NULL,
  cursor INTEGER NOT NULL, expires INTEGER, value TEXT NOT NULL, PRIMARY KEY (kind, repo, key)) WITHOUT ROWID;
CREATE INDEX rows_cursor ON rows (cursor);
CREATE INDEX rows_ref ON rows (repo, ref);
CREATE INDEX rows_expires ON rows (expires) WHERE expires IS NOT NULL;
CREATE TABLE deliveries (id TEXT NOT NULL PRIMARY KEY, expires INTEGER NOT NULL) WITHOUT ROWID;
CREATE INDEX deliveries_expires ON deliveries (expires);
PRAGMA user_version = {VERSION};
"""


class _Damaged(Exception):
    pass


# What SQLite says of a file that is no run table: SQLITE_ERROR for one that is a database but not as SCHEMA makes it,
# and no code (0) when Python cannot decode a text of it.
DAMAGE = (sqlite3.SQLITE_CORRUPT, sqlite3.SQLITE_NOTADB, sqlite3.SQLITE_ERROR, 0)


def _code(e):
    return (getattr(e, "sqlite_errorcode", None) or 0) & 0xFF  # an extended code carries the primary one there


def _name(e):
    return getattr(e, "sqlite_errorname", None) or type(e).__name__


class _Change:
    """One transaction: the rows written in it, each of which moves the cursor by one."""

    def __init__(self, db, cursor, now):
        self.db = db
        self.cursor = cursor
        self.now = now
        self.latest = {}

    def put(self, row):
        repo = row.value["repo"]
        found = self.db.execute("SELECT value FROM rows WHERE kind = ? AND repo = ? AND key = ?",
                                (row.kind, repo, row.key)).fetchone()
        old = json.loads(found[0]) if found else None
        if old and row.kind == PULL:
            old = {**dict.fromkeys(LINES), **old}  # a row of before they were kept
            if old["head"] == row.ref:  # of the same commit they are still what the last delivery said
                row.value.update({name: old[name] for name in LINES if row.value[name] is None})
        if "origin" in row.value:
            row.value["origin"] = max(row.value["origin"], old["origin"] if old else "unknown",
                                      self._origin(row.kind, repo, row.ref), key=ORIGINS.index)
        if old is None:
            expires = self._expires(row.kind, row.value)
            if expires is not None and expires <= self.now:
                return  # closed too long ago to be kept: it would come and go with every backfill
        else:
            what = _compare(row, old)
            if what is None:
                if row.kind == PULL and old["head"] == row.ref and any(old[n] is None and row.value[n] is not None for n in LINES):
                    # A delivery overtaken by an answer of the lists, which cannot say how large the commit is.
                    self._store(PULL, repo, row.key, row.ref, {**old, **{n: row.value[n] for n in LINES}})
                return
            if what == "time":
                self.db.execute("UPDATE rows SET value = ? WHERE kind = ? AND repo = ? AND key = ?",
                                (json.dumps(row.value), row.kind, repo, row.key))
                return
        self._store(row.kind, repo, row.key, row.ref, row.value)
        # What came before the pull request, or before the head, could not be told whose it was.
        if row.kind == PULL:
            self._relabel(repo, CHECK, row.ref)
            self._relabel(repo, REVIEW, str(row.key))
        elif row.kind == HEAD:
            self._relabel(repo, CHECK, row.ref)

    def _expires(self, kind, value):
        if kind == PULL:
            closed = value["closedAt"]
            return None if closed is None else int(datetime.fromisoformat(closed).timestamp()) + KEEP_ROWS
        return None if kind == HEAD else self.now + KEEP_ROWS

    def _store(self, kind, repo, key, ref, value):
        self.cursor += 1
        self.latest[kind] = self.cursor
        self.db.execute("INSERT OR REPLACE INTO rows (kind, repo, key, ref, cursor, expires, value) "
                        "VALUES (?, ?, ?, ?, ?, ?, ?)",
                        (kind, repo, key, ref, self.cursor, self._expires(kind, value), json.dumps(value)))

    def _origin(self, kind, repo, ref):
        """Whose a check or a review is, by the rows of its repository; "unknown" is never taken for its own."""
        if kind == REVIEW:
            found = self.db.execute("SELECT kind, value FROM rows WHERE kind = ? AND repo = ? AND key = ?",
                                    (PULL, repo, int(ref)))
        else:  # by the commit: a head of main, pull requests, and its other checks
            found = self.db.execute("SELECT kind, value FROM rows WHERE repo = ? AND ref = ?", (repo, ref))
        origins = ["unknown"]
        for of, text in found:
            value = json.loads(text)
            # A check that comes when the head has moved on finds only the checks before it that still know.
            origins.append("own" if of == HEAD else value["origin"] if of == CHECK
                           else "fork" if value["fork"] else "own")
        return max(origins, key=ORIGINS.index)

    def _relabel(self, repo, kind, ref):
        origin = self._origin(kind, repo, ref)
        for key, text in self.db.execute("SELECT key, value FROM rows WHERE repo = ? AND ref = ? AND kind = ? "
                                         "ORDER BY cursor", (repo, ref, kind)).fetchall():
            value = json.loads(text)
            if ORIGINS.index(origin) > ORIGINS.index(value["origin"]):
                self._store(kind, repo, key, ref, {**value, "origin": origin})


class _Delivery:
    """One that waits to be stored, and what became of it: `over`, with an `error`, or with None there and in `changed`
    what `Runs.deliver` returns. It is an error until it is said to be stored, so none is taken for stored by mistake."""

    def __init__(self, ident, row):
        self.ident, self.row, self.over, self.changed = ident, row, False, None
        self.error = RuntimeError("a delivery was left out")


class Runs:
    """The run table and those who wait on it: one connection, but for `_copy_log`, and one lock for the writes and the waits.

    `now`: the time in seconds, for what expires. `clock`: a clock that never goes back, for RETRY. `wait_hook`,
    `waiter`: a wait's start and the wait itself (tests). It never raises at the start: a file that is damaged gives
    way to a new one; one that cannot be opened for another reason stays, every call is Refused (503), and it is
    tried again every RETRY seconds.

    A commit is on the disk when it returns (`synchronous=FULL`, not NORMAL): a delivery answered 202 is not sent
    again, and a cursor that went back after a power cut would hide the rows that then get the same numbers.
    """

    def __init__(self, path, now=time.time, clock=time.monotonic, log=None, wait_hook=None, waiter=None):
        self.path = Path(path)
        self.now = now
        self.clock = clock
        self.log = log or (lambda line: None)
        self.wait_hook = wait_hook
        self.waiter = waiter or (lambda cond, predicate, timeout: cond.wait_for(predicate, timeout))
        self._cond = threading.Condition()
        self._coming = deque()  # each _Delivery that waits; taken out under _cond
        self._db = None
        self._id = None
        self._cursor = 0
        self._latest = {}  # kind -> the cursor of its last change
        self._copied = 0  # the connection's changes when its log was last copied
        self._again = 0
        self._closed = False
        with self._cond:
            self._open()

    @property
    def closed(self):
        return self._closed

    def describe(self):
        with self._cond:
            return f"{self._id} cursor {self._cursor}" if self._db is not None else "not usable (503)"

    def close(self):
        """Answer everyone who waits, and close the file. To be called while the listeners still run."""
        with self._cond:
            self._closed = True
            self._release()
            self._cond.notify_all()

    # writing

    def deliver(self, delivery, row):
        """Store a delivery's row (None: nothing to keep) and its id, together or not at all. Returns how many rows
        changed, or None for an id seen in the last KEEP_DELIVERIES seconds, which changes nothing.

        A commit is a flush, and on a slow disk the last of twenty would wait for twenty. So those that come while
        one is written (CONNECTIONS at most) are stored together in the next, by whichever of them has the lock first,
        and each returns after that commit; one that comes alone waits for nobody."""
        one = _Delivery(delivery, row)
        self._coming.append(one)
        with self._cond:
            if not one.over:
                self._store_together()
        if one.error is not None:
            raise one.error
        return one.changed

    def _store_together(self):
        """Store those that wait, in the order they came (under _cond)."""
        some = []
        try:
            while self._coming:
                some.append(self._coming.popleft())
            with self._change() as change:
                for one in some:
                    self._take(change, one)
        except BaseException as e:  # the transaction's: not one of them is stored
            for one in some:
                one.error = e
        for one in some:
            one.over = True

    @staticmethod
    def _take(change, one):
        """Store one of the transaction's. What fails for its row alone leaves the others as they are."""
        db, first, latest = change.db, change.cursor, dict(change.latest)
        if db.execute("SELECT 1 FROM deliveries WHERE id = ?", (one.ident,)).fetchone():
            one.changed, one.error = None, None
            return
        db.execute("SAVEPOINT one")
        try:
            db.execute("INSERT INTO deliveries (id, expires) VALUES (?, ?)", (one.ident, change.now + KEEP_DELIVERIES))
            if one.row is not None:
                change.put(one.row)
            one.changed, one.error = change.cursor - first, None
        except sqlite3.Error:
            raise  # the table's
        except Exception as e:
            db.execute("ROLLBACK TO one")
            change.cursor, change.latest, one.error = first, latest, e
        db.execute("RELEASE one")

    def fill(self, rows):
        """Store the rows of a backfill in one transaction; the table's name, its cursor and how far it moved. The
        pull requests and heads go first: a check or a review stored before them would be written twice."""
        with self._cond:  # the cursor in the answer is that of these rows, not of a later write
            with self._change() as change:
                first = change.cursor
                for row in sorted(rows, key=lambda row: row.kind not in (PULL, HEAD)):
                    change.put(row)
            return {**self._top(), "changed": change.cursor - first}

    @contextlib.contextmanager
    def _change(self):
        with self._cond:
            self._usable()
            change = _Change(self._db, self._cursor, int(self.now()))
            try:
                self._db.execute("BEGIN IMMEDIATE")
                # From the file: while a new server takes over from an old one, both may write.
                change.cursor, = self._db.execute("SELECT cursor FROM meta").fetchone()
                for table in ("rows", "deliveries"):  # by index, so what is not due costs nothing
                    self._db.execute(f"DELETE FROM {table} WHERE expires <= ?", (change.now,))
                yield change
                self._db.execute("UPDATE meta SET cursor = ?", (change.cursor,))
                self._db.execute("COMMIT")
            except BaseException as e:
                self._undo(e)
            if change.cursor != self._cursor:
                self._cursor = change.cursor
                self._latest.update(change.latest)
                self._cond.notify_all()
            if self._db.total_changes - self._copied >= LOGGED:
                self._copied = self._db.total_changes
                with contextlib.suppress(RuntimeError):  # no thread to be had: the rows are stored all the same
                    threading.Thread(target=self._copy_log, daemon=True).start()

    def _copy_log(self):
        """A checkpoint, by a connection of its own. SQLite makes one within a commit when the log is long, and that is
        two flushes more, and one in the commit after it: the longest that a delivery waits for on a slow disk. Here a
        commit has at most to wait for one of its flushes. When it fails, what is stored stays stored, in the log, and it
        is tried again after as many changes; when it goes on failing, or commits come all the time, SQLite does it within
        a commit, once the log has LOG_PAGES.

        SQLite before 3.51.3 can damage a file when two connections checkpoint and commit at the very same moment
        (sqlite.org/wal.html, the WAL-reset bug; the image has 3.46.1). By that page it is no likelier than a disk that
        fails, and the table then gives way to a new one, which a backfill fills."""
        try:
            with contextlib.closing(sqlite3.connect(f"{self.path.absolute().as_uri()}?mode=rw", uri=True)) as db:
                db.execute("PRAGMA wal_checkpoint(PASSIVE)").fetchall()
        except sqlite3.Error as e:
            self.log(f"inbound: the run table's log was not copied ({_name(e)})")

    # waiting

    def wait(self, table=None, after=None, kinds=KINDS, timeout=0):
        """The rows of `kinds` changed after the cursor `after` of the table `table`; with none, wait up to
        `timeout` seconds for one. Without `table`, the table's name and cursor alone."""
        with self._cond:
            self._usable()
            if table is None:
                return self._top()

            def due():
                return (self._closed or self._db is None or self._id != table or after > self._cursor
                        or any(self._latest.get(kind, 0) > after for kind in kinds))

            if not due() and timeout > 0:
                if self.wait_hook:
                    self.wait_hook()
                self.waiter(self._cond, due, timeout)
            if self._closed:  # the reader goes on from where it was
                return {"table": table, "cursor": after, "rows": [], "more": False}
            self._usable()
            if self._id != table or after > self._cursor:
                return {**self._top(), "reset": True}
            asked = ", ".join("?" * len(kinds))
            try:
                # By that index, or SQLite would read every row of the kinds and sort them for the few new ones.
                found = self._db.execute("SELECT kind, cursor, value FROM rows INDEXED BY rows_cursor WHERE cursor > ? "
                                         f"AND kind IN ({asked}) ORDER BY cursor LIMIT ?",
                                         (after, *kinds, MAX_ROWS + 1)).fetchall()
            except sqlite3.Error as e:
                self._undo(e)
            rows = [{"kind": kind, "cursor": cursor, **json.loads(value)} for kind, cursor, value in found[:MAX_ROWS]]
            more = len(found) > MAX_ROWS
            return {"table": table, "cursor": rows[-1]["cursor"] if more else self._cursor, "rows": rows, "more": more}

    def _top(self):
        return {"table": self._id, "cursor": self._cursor}

    # reading for the pages (signals.py)

    def open_work(self):
        """What is going on at this cursor: the open pull requests of our own and the first FORKS of those from forks
        (`moreForks`: how many are left out), our own that were merged or closed in the last day, the last first
        (`ended`), the heads of main, the checks of their commits by (repository, commit), the reviews of our own by
        (repository, number), and each repository in the table with whether it has a check at all (GitHub keeps those of
        some repositories back: deploy/README.md, item 18)."""
        with self._cond:
            self._usable()

            def read(where, *given):
                return [json.loads(value) for value, in self._db.execute(f"SELECT value FROM rows WHERE {where}", given)]

            try:
                # Only a closed pull request expires, so of the closed ones of the last 30 days those of the last day
                # alone are parsed.
                opened = read("kind = ? AND expires IS NULL ORDER BY repo, key", PULL)
                ended = read("kind = ? AND expires > ? ORDER BY expires DESC, repo, key", PULL,
                             int(self.now()) + KEEP_ROWS - DAY)
                pulls = [row for row in opened if not row["fork"]]
                forks = [row for row in opened if row["fork"]]
                shown = forks[:FORKS]
                heads = read("kind = ? ORDER BY repo", HEAD)
                checks = {(repo, head): read("repo = ? AND ref = ? AND kind = ?", repo, head, CHECK)
                          for repo, head in sorted({(row["repo"], row["head"]) for row in (*pulls, *shown, *heads)})}
                reviews = {(row["repo"], row["number"]): read("repo = ? AND ref = ? AND kind = ?", row["repo"],
                                                              str(row["number"]), REVIEW) for row in pulls}
                repos = {repo: bool(self._db.execute("SELECT EXISTS (SELECT 1 FROM rows WHERE kind = ? AND repo = ?)",
                                                     (CHECK, repo)).fetchone()[0])
                         for repo, in self._db.execute("SELECT DISTINCT repo FROM rows ORDER BY repo").fetchall()}
            except sqlite3.Error as e:
                self._undo(e)
            return {**self._top(), "pulls": pulls, "forks": shown, "moreForks": len(forks) - len(shown),
                    "ended": [row for row in ended if not row["fork"]], "heads": heads, "checks": checks,
                    "reviews": reviews, "repos": repos}

    # the file (all of it under _cond)

    def _usable(self):
        if self._closed:
            raise Refused(503, "the server is stopping")
        if self._db is None and self.clock() >= self._again:
            self._open()
        if self._db is None:
            raise Refused(503, UNUSABLE)

    def _open(self):
        try:
            try:
                self._connect()
            except (sqlite3.Error, UnicodeDecodeError, _Damaged) as e:  # the second of a message that quotes the file
                if isinstance(e, sqlite3.Error) and _code(e) not in DAMAGE:
                    raise  # the disk, the rights, the descriptors or another process: the file may well be good
                self.log(f"inbound: the run table is damaged ({_name(e)}); a new one takes its place")
                for suffix in ("-wal", "-shm", ""):  # the file last: without it a log left behind belongs to nothing
                    Path(f"{self.path}{suffix}").unlink(missing_ok=True)
                self._connect()
        except (sqlite3.Error, OSError, _Damaged) as e:
            self._release()
            self.log(f"inbound: the run table cannot be opened ({_name(e)})")

    def _connect(self):
        db = sqlite3.connect(self.path, timeout=2, isolation_level=None, check_same_thread=False)
        try:
            db.execute("PRAGMA journal_mode = WAL")
            db.execute("PRAGMA synchronous = FULL")
            db.execute(f"PRAGMA wal_autocheckpoint = {LOG_PAGES}")
            tables = "SELECT 1 FROM sqlite_master LIMIT 1"
            if not db.execute(tables).fetchone():
                db.execute("BEGIN IMMEDIATE")
                if not db.execute(tables).fetchone():  # another server that starts too may have made them just now
                    for statement in SCHEMA.split(";"):
                        db.execute(statement)
                    db.execute("INSERT INTO meta VALUES (?, 0)", (secrets.token_hex(8),))
                db.execute("COMMIT")
            if (db.execute("PRAGMA user_version").fetchone()[0] != VERSION
                    or db.execute("PRAGMA integrity_check(1)").fetchone()[0] != "ok"):  # quick_check skips the indexes
                raise _Damaged
            top = db.execute("SELECT id, cursor FROM meta").fetchall()
            if len(top) != 1:
                raise _Damaged
            latest = dict(db.execute("SELECT kind, max(cursor) FROM rows GROUP BY kind").fetchall())
        except BaseException:
            db.close()
            raise
        self._db, (self._id, self._cursor), self._latest, self._copied = db, top[0], latest, 0

    def _release(self):
        db, self._db = self._db, None
        self._again = self.clock() + RETRY
        if db is not None:
            with contextlib.suppress(sqlite3.Error):
                db.close()

    def _undo(self, e):
        """After an error: no transaction stays open, and SQLite's own errors become a refusal. A connection is kept
        only when the disk is full or the file is held by someone else; otherwise the file is opened, and so
        checked, again."""
        broken = isinstance(e, sqlite3.Error) and _code(e) not in (sqlite3.SQLITE_FULL, sqlite3.SQLITE_BUSY,
                                                                   sqlite3.SQLITE_LOCKED)
        try:
            if self._db.in_transaction:
                self._db.execute("ROLLBACK")
        except sqlite3.Error:
            broken = True
        if broken:
            self._release()
            self._cond.notify_all()
        if not isinstance(e, sqlite3.Error):
            raise e
        self.log(f"inbound: the run table failed ({_name(e)})")
        if _code(e) == sqlite3.SQLITE_FULL:
            raise Refused(507, "the run table cannot be written: the disk is full") from None
        raise Refused(503, UNUSABLE) from None


# --- requests -----------------------------------------------------------------------------------

class Quiet:
    """A log in which the same line comes at most once in LOG_EVERY seconds; the next one says how many were left
    out. Nothing more is remembered of a line of which none was left out in that time: some name a command, and there is
    no end of those."""

    def __init__(self, log, clock=time.monotonic):
        self.log = log
        self.clock = clock
        self._lock = threading.Lock()
        self._last = {}  # line -> (when it was written, how many times it was left out since)

    def __call__(self, line):
        with self._lock:
            now = self.clock()
            at, missed = self._last.get(line, (None, 0))
            if at is not None and now - at < LOG_EVERY:
                self._last[line] = at, missed + 1
                return
            self._last = {one: said for one, said in self._last.items() if said[1] or now - said[0] < LOG_EVERY}
            self._last[line] = now, 0
        self.log(f"{line} (and {missed} more since the last such line)" if missed else line)


def body_length(headers, limit):
    sent = headers.get_all("Content-Length") or []
    if headers.get("Transfer-Encoding") is not None or len(sent) != 1 or not LENGTH.fullmatch(sent[0].strip()):
        raise Refused(411, "Content-Length is required")
    length = int(sent[0])
    if length > limit:
        raise Refused(413, f"the body is larger than {limit} bytes")
    return length


def _json_object(body):
    try:
        value = json.loads(body.decode("utf-8"))
    except (ValueError, RecursionError):
        value = None
    if not isinstance(value, dict):
        raise Refused(400, "the body is not a JSON object in UTF-8")
    return value


def parse_repos(text):
    repos = [name.strip() for name in text.split(",")]
    for name in repos:
        if not REPO.fullmatch(name):
            raise SystemExit("--hooks-repos is a list of owner/name with commas between them")
    return repos


class Inbound:
    """The run table with what the server was given for it: the repositories it takes (`repos`, owner/name; None
    without a list) and the hooks' secret (None: no hooks port).

    `clock`, `readers`, `slot_seconds` and `read_hook` (called when a body has its turn) are for tests.
    """

    def __init__(self, runs, repos=None, secret=None, log=None, clock=time.monotonic, readers=READERS,
                 slot_seconds=SLOT_SECONDS, read_hook=None):
        self.runs = runs
        self.repos = {name.lower(): name for name in repos} if repos else None
        self.secret = secret
        self.log = log or (lambda line: None)
        self.clock = clock
        self.slot_seconds = slot_seconds
        self.read_hook = read_hook
        self._slots = threading.BoundedSemaphore(readers)

    def close(self):
        self.runs.close()

    def _repo(self, name):
        """The repository as the list writes it, so that a row has one name whatever case it came in."""
        return self.repos.get(name.lower())

    # the hooks port

    def receive(self, headers, stream):
        """One delivery: the answer to a 202. Nothing of it is read before its signature has the right form, and
        nothing is made of it before the signature is right."""
        sent = headers.get("X-Hub-Signature-256", "")
        if not SIGNATURE.fullmatch(sent):
            raise Refused(401, UNSIGNED)
        length = body_length(headers, MAX_DELIVERY)
        if not self._slots.acquire(timeout=self.slot_seconds):
            raise Refused(503, "too many deliveries at once")
        try:
            if self.read_hook:
                self.read_hook()
            event, delivery, row = self._read(headers, stream, length)
        finally:
            self._slots.release()  # and the body is let go: those who wait for the disk keep nobody from being read
        if event == "ping":
            return {"ok": True}
        changed = self.runs.deliver(delivery, row)
        return {"ok": True, "duplicate": True} if changed is None else {"ok": True, "changed": changed}

    def _read(self, headers, stream, length):
        """The event, the id and the row (None: nothing to keep) of a delivery."""
        try:
            body = stream.read(length)
        except TimeoutError:
            raise Refused(408, "the body did not arrive in time") from None
        right = "sha256=" + hmac.digest(self.secret.encode(), body, "sha256").hex()
        if not hmac.compare_digest(right, headers["X-Hub-Signature-256"]):
            raise Refused(401, UNSIGNED)
        delivery = headers.get("X-GitHub-Delivery", "")
        if not DELIVERY.fullmatch(delivery):
            raise Refused(400, "X-GitHub-Delivery is not a delivery's id")
        payload = _json_object(body)
        event = headers.get("X-GitHub-Event", "")
        if event != "ping" and event not in KINDS:
            raise Refused(403, "the event is not one this server takes")
        if event != "ping" or "repository" in payload:  # an organization's hook pings without one
            repo = self._repo(_field(payload, "repository.full_name", _text))
            if repo is None:
                raise Refused(403, UNLISTED)
        found = delivered(event, payload) if event != "ping" else None
        return event, delivery.lower(), row_of(event, repo, found) if found is not None else None

    # the upload port

    def rows(self, request):
        if self.repos is None:
            raise Refused(404, "this server has no list of repositories (--hooks-repos)")
        body = _json_object(request.rfile.read(body_length(request.headers, MAX_BODY)))
        given = body.get("rows")
        if set(body) != {"rows"} or not isinstance(given, list):
            raise Refused(400, "the body is {\"rows\": [...]}")
        if len(given) > MAX_ROWS:
            raise Refused(413, f"more than {MAX_ROWS} rows")
        rows = []
        for n, one in enumerate(given, 1):
            try:
                rows.append(self._given(one))
            except Refused as e:
                raise Refused(400, f"row {n}: {e}") from None
        return self.runs.fill(rows)

    def _given(self, one):
        if not isinstance(one, dict) or set(one) != {"kind", "repo", "value"}:
            raise Refused(400, "a row is {\"kind\": ..., \"repo\": ..., \"value\": {...}}")
        if one["kind"] not in KINDS:
            raise Refused(400, f"kind is not one of {', '.join(KINDS)}")
        repo = self._repo(_field(one, "repo", _text))
        if repo is None:
            raise Refused(400, UNLISTED)
        return row_of(one["kind"], repo, _field(one, "value", _object))

    def wait(self, request):
        given = parse_qs(urlsplit(request.path).query, keep_blank_values=True)
        if set(given) - {"table", "after", "kinds", "timeout"} or any(len(v) > 1 for v in given.values()):
            raise Refused(400, "the query is table, after, kinds and timeout, each at most once")
        given = {name: values[0] for name, values in given.items()}
        table, after, timeout = given.get("table"), given.get("after"), given.get("timeout", str(WAIT_DEFAULT))
        kinds = tuple(dict.fromkeys(given["kinds"].split(","))) if "kinds" in given else KINDS
        if (table is None) != (after is None):
            raise Refused(400, "table and after go together")
        if table is not None and not (TABLE.fullmatch(table) and LENGTH.fullmatch(after)):
            raise Refused(400, "table and after are those of an earlier answer, or after=0")
        if not LENGTH.fullmatch(timeout) or int(timeout) > WAIT_MAX:
            raise Refused(400, f"timeout is 0 to {WAIT_MAX} seconds")
        if set(kinds) - set(KINDS):
            raise Refused(400, f"kinds are of {', '.join(KINDS)}, with commas between them")
        return self.runs.wait(table, None if after is None else int(after), kinds, int(timeout))


def open_inbound(data, repos=None, secret=None, tokens=(), log=None):
    """The run table in the data directory with the options of `serve`; `tokens`: the server's others, which the
    secret must differ from."""
    if secret is not None and repos is None:
        raise SystemExit("--hooks-secret-file needs --hooks-repos")
    if secret is not None and secret in tokens:
        raise SystemExit("the hooks secret must differ from the upload token and the ledger token")
    repos = parse_repos(repos) if repos is not None else None
    quiet = Quiet(log or (lambda line: None))
    return Inbound(Runs(Path(data) / FILE, log=quiet), repos, secret, quiet)


class UploadPaths:
    """The two paths on the upload port. The rows are the ledger agent's to write, so only the ledger's token
    opens them and a server without a ledger does not have the path; either token may wait. `contact`: called for
    each request with the ledger's token. The pusher waits here all the time: its requests would say that the Mac
    is there while the agent is not."""

    def __init__(self, inbound, upload_token, ledger_token=None, contact=lambda: None):
        self.inbound = inbound
        self.contact = contact
        self._upload = f"Bearer {upload_token}".encode()
        tokens = [t for t in (upload_token, ledger_token) if t is not None]
        self._paths = {WAIT: ("GET", tokens, inbound.wait)}
        if ledger_token is not None:
            self._paths[ROWS] = ("POST", [ledger_token], inbound.rows)

    def __contains__(self, path):
        return path in self._paths

    def answer(self, request, path):
        """Answer `request`, a request handler of the server, on one of these paths."""
        method, tokens, handle = self._paths[path]
        if request.command != method:
            return request.json(405, {"error": "method not allowed"}, {"Allow": method}, close=True)
        sent = request.headers.get("Authorization", "").encode("utf-8", "surrogateescape")
        if not any([hmac.compare_digest(sent, f"Bearer {token}".encode()) for token in tokens]):
            return request.json(401, {"error": "a valid token is required"}, {"WWW-Authenticate": "Bearer"}, close=True)
        if not hmac.compare_digest(sent, self._upload):
            self.contact()
        code, headers = 200, {}
        try:
            value = handle(request)
        except (ConnectionError, TimeoutError):
            raise
        except Exception as e:
            code, value, headers = failure(e, "inbound", self.inbound.log)
        try:
            request.json(code, value, headers, close=code != 200 or self.inbound.runs.closed)
        except ConnectionError:
            request.close_connection = True  # it left while it waited: nothing to report


def failure(e, where, log):
    """The status, answer and headers of a request that was refused or met a bug; logged without a word of it."""
    if isinstance(e, Refused):
        log(f"{where} refused {e.status} {e}")
        return e.status, {"error": str(e)}, ({"Retry-After": str(RETRY)} if e.status == 503 else {})
    log(f"{where} error {type(e).__name__}")
    return 500, {"error": "internal error"}, {}


class _Timed(io.RawIOBase):
    """What a socket sends until `seconds` from now, and no more than `room` bytes of it. A timeout for each read
    alone would let a client go on for ever, one byte at a time."""

    def __init__(self, sock, clock, seconds, room):
        self._sock = sock
        self._clock = clock
        self._until = clock() + seconds
        self.room = room

    def readable(self):
        return True

    def readinto(self, buffer):
        left = self._until - self._clock()
        if left <= 0:
            raise TimeoutError
        if not self.room:
            raise LineTooLong("request")  # the library answers it with a 431
        self._sock.settimeout(left)
        n = self._sock.recv_into(memoryview(buffer)[:self.room])
        self.room -= n
        return n


class _HooksServer(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = CONNECTIONS  # deliveries come in bursts; the library's 5 would drop some of them

    def __init__(self, address, handler, log):
        self.log = log
        self._free = threading.BoundedSemaphore(CONNECTIONS)
        super().__init__(address, handler)

    def process_request(self, request, client_address):
        if not self._free.acquire(blocking=False):
            self.log("hooks refused a connection: too many at once")
            return self.shutdown_request(request)
        try:
            super().process_request(request, client_address)
        except BaseException:  # no thread: process_request_thread will not give it back
            self._free.release()
            raise

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self._free.release()

    def handle_error(self, request, client_address):
        e = sys.exc_info()[1]
        if not isinstance(e, (ConnectionError, TimeoutError)):  # the client left
            self.log(f"hooks error {type(e).__name__}")


def hooks_server(base, inbound, bind, port):
    """The hooks port's listener, bound and not yet serving. `base`: the server's request handler, for its answers.
    Every request has a connection of its own, and no answer or log line repeats a word of it."""

    class Hooks(base):
        timeout = ANSWER_SECONDS

        def setup(self):
            super().setup()
            self.rfile.close()
            self.rfile = io.BufferedReader(_Timed(self.connection, inbound.clock, READ_SECONDS, MAX_HEAD))

        def send(self, *args, **kw):
            self.connection.settimeout(ANSWER_SECONDS)  # reading left it at what remained of READ_SECONDS
            super().send(*args, **kw)

        def fail(self, e, headers=None):
            code, value, more = failure(e, "hooks", inbound.log)
            self.json(code, value, {**more, **(headers or {})}, close=True)

        def refuse(self):
            allow = {HOOK: "POST", HEALTH: "GET"}.get(self.path.partition("?")[0])
            if allow is None:
                return self.fail(Refused(404, "not found"))
            self.fail(Refused(405, "method not allowed"), {"Allow": allow})

        do_HEAD = do_PUT = do_DELETE = do_PATCH = do_OPTIONS = refuse

        def do_GET(self):
            if self.path.partition("?")[0] != HEALTH:
                return self.refuse()
            self.json(200, {"ok": True}, close=True)

        def do_POST(self):
            if self.path.partition("?")[0] != HOOK:
                return self.refuse()
            self.rfile.raw.room = MAX_DELIVERY  # the headers are in; receive() reads no more than Content-Length
            try:
                value = inbound.receive(self.headers, self.rfile)
            except ConnectionError:
                self.close_connection = True
                return
            except Exception as e:
                return self.fail(e)
            self.json(202, value, close=True)

        def send_error(self, code, message=None, explain=None):
            # The library's own answers quote the request. 501 is its answer to a method without a do_ here.
            if code == 501:
                return self.refuse()
            self.fail(Refused(int(code), "not a request this server reads"))

    return _HooksServer((bind, port), Hooks, inbound.log)
