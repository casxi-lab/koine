"""The requests in claude-usage's database, of which a copy is kept from one tally to the next (tally.py; koine/0.4/A05/T00,
DD-609). A tally has to go through all requests of 61 days. To read them there takes minutes when the disk is slow, for they lie
scattered in a large file; so it reads there only the hours in which something has changed, and all the others in the copy.

What is kept are the rows as they are, no sum of them and nothing that was worked out. So what becomes of them, by the titles, the
config, the prices and the ledger, is worked out anew each time, and only a change of the rows themselves has to be found. It is
found by the index of their times, which is small and has the time, the account and the id of each row: what it says of an hour is
compared with what it said when the hour was read. A row that comes late, goes, or is given to another account changes that. What it
does not have is whether a row is a copy of another account's (`dup`): only one with the same id as another in its hour can become
that, for all copies of a request have its time; and those are looked up one by one, with all that are one already. Nothing else of
a row that is there is ever changed by claude-usage, which adds rows and leaves the others alone (read on 2026-12-29).

Of the last day every hour is compared each time. The others are too, those first that were not for the longest time, but for no
longer than LOOK when nobody waits for the answer: a disk that is so slow has the rest wait for the next tally. None is used that was
not compared within a DAY. Those that the report is made of are compared or read then, however long it takes, and what was done is
kept when the tally is stopped. Of those before them only is wanted when a session began, and as long as the copy cannot say it the
database is asked for each session, as if there were no copy.

The copy is a database of its own in the collector's state directory, `tally.db`, for its owner alone. An account stands there as a
digest, for its name is that of a directory or an address. What the mask (mask.py) would change is not kept, nor is any title: these
are not read here at all. Without the copy, with one that is damaged, of another form or of another database, and where none can be
written, all is read in claude-usage's database as if there had never been one.
"""

import contextlib
import functools
import hashlib
import json
import os
import sqlite3
import time
import zlib

from . import sources
from .sources import HOUR

NAME = "tally.db"
FORM = 1  # of the copy; one of another is thrown away
DAY = 24 * HOUR
AGED = 14 * DAY  # after which an hour is read anew if there is time, should claude-usage change its ways
LOOK = 20  # seconds
SAVE = 2  # seconds of work at most that are lost when the tally is stopped
WAIT = 5  # seconds, for another tally that writes to the copy
OLDEST = 1780272000_000  # 2026-06-01T00:00:00Z: what is from before that is one piece, as if it were the hour before

ROWS = """SELECT account, session, model, speed, sidechain, ts, input, output, cw5, cw1, cr, msg_id, dup FROM messages
          WHERE ts >= ? AND ts < ? ORDER BY ts, account, msg_id"""  # as the index has them, so that each time gives the same order
TS, ID, DUP = 5, 11, 12  # in a row of that; those before ID are what a request is to the tally
INDEX = "SELECT ts, account, msg_id FROM messages WHERE ts >= ? AND ts < ? ORDER BY ts, account, msg_id"
FIRST = "SELECT min(ts) FROM messages WHERE account = ? AND session = ? AND ts <= ? AND dup = 0"
IS_DUP = "SELECT dup FROM messages WHERE account = ? AND msg_id = ?"
# Each account that has a row, by one look into the table for each, for to go through all rows takes long.
ACCOUNTS = """WITH RECURSIVE one (account) AS (SELECT min(account) FROM messages UNION ALL
                  SELECT (SELECT min(account) FROM messages WHERE account > one.account) FROM one WHERE account IS NOT NULL)
              SELECT account FROM one WHERE account IS NOT NULL"""
TABLE = "SELECT name, sql FROM sqlite_master WHERE tbl_name = 'messages' ORDER BY name"
MAKE = ("CREATE TABLE about (base TEXT NOT NULL)", """CREATE TABLE hours (hour INTEGER PRIMARY KEY, read INTEGER NOT NULL,
        looked INTEGER NOT NULL, whole INTEGER NOT NULL, stamp TEXT NOT NULL)""",
        "CREATE TABLE pieces (hour INTEGER PRIMARY KEY, piece BLOB NOT NULL)",
        "CREATE TABLE loose (hour INTEGER PRIMARY KEY, piece BLOB NOT NULL)", f"PRAGMA user_version = {FORM}")
# What says nothing against the copy itself: another tally is at it, or the disk is full or away.
PASSING = {sqlite3.SQLITE_BUSY, sqlite3.SQLITE_LOCKED, sqlite3.SQLITE_FULL, sqlite3.SQLITE_IOERR, sqlite3.SQLITE_CANTOPEN,
           sqlite3.SQLITE_READONLY, sqlite3.SQLITE_PERM, sqlite3.SQLITE_AUTH, sqlite3.SQLITE_NOMEM}
# What a piece that is damaged raises when it is taken apart.
DAMAGED = (zlib.error, ValueError, TypeError, KeyError, IndexError, OverflowError, RecursionError)


def digest(text):
    return hashlib.blake2b(text.encode(), digest_size=16).hexdigest()


def stamped(index, loose):
    """What an hour is known by: what the index says of it, and the rows that are or can become copies of another account's, as
    [its place in the hour, `dup`] each."""
    return digest(f"{index!r}{loose!r}")


class Hour:
    """What is known of an hour that is kept. `read`, `looked`: when it was read and when it was last compared, in milliseconds.
    `whole`: its requests are kept, not only when each session's first was. `stamp`: `stamped` of it."""

    __slots__ = ("read", "looked", "whole", "stamp")

    def __init__(self, *given):
        self.read, self.looked, self.whole, self.stamp = given


class Copy:
    """The copy in the directory `state`, of the database that `base` says. `ok`: it can be read; `open`: and be written to."""

    def __init__(self, state, base):
        self.file = os.path.join(state, NAME)
        self.db, self.ok, self.open = None, False, False
        self.saved = time.monotonic()
        with contextlib.suppress(OSError):
            if os.stat(state).st_mode & 0o077:  # others may use it
                return
            for _ in range(2):  # the second time anew
                if self._begin(base):
                    return

    def _begin(self, base):
        """Open it, or make it. False: what was there was of no use and is gone."""
        os.close(os.open(self.file, os.O_RDWR | os.O_CREAT | os.O_NOFOLLOW, 0o600))
        os.chmod(self.file, 0o600)
        with self._guard():
            self.db = sqlite3.connect(self.file, timeout=WAIT)
            self.db.execute("PRAGMA secure_delete = ON")  # what is taken out is not left in the file
            if self._empty():
                self.db.execute("BEGIN IMMEDIATE")
                if self._empty():  # still: another tally may have made it meanwhile
                    for one in MAKE:
                        self.db.execute(one)
                    self.db.execute("INSERT INTO about VALUES (?)", (base,))
                self.db.commit()
            if (self.db.execute("PRAGMA user_version").fetchone() == (FORM,)
                    and self.db.execute("SELECT base FROM about").fetchall() == [(base,)]):
                self.ok = self.open = True
            else:
                self._throw_away()
        return self.db is not None

    def _empty(self):
        return self.db.execute("PRAGMA schema_version").fetchone() == (0,)

    @contextlib.contextmanager
    def _guard(self, reading=False):
        """What goes wrong with it is no failure of the tally: it does without. What cannot be read once is not asked for again, for
        each time may take as long as WAIT."""
        try:
            yield
        except (sqlite3.Error, UnicodeDecodeError) as e:  # the latter when SQLite's message has a piece of a damaged table's name
            self.open = False
            if getattr(e, "sqlite_errorcode", sqlite3.SQLITE_CORRUPT) & 0xff not in PASSING:  # none: a text that is not one
                self._throw_away()
                return
            self.ok = self.ok and not reading
            if self.db is not None:
                with contextlib.suppress(sqlite3.Error):
                    self.db.rollback()

    def _throw_away(self):
        self.ok = self.open = False
        self.close()
        for more in ("", "-journal", "-wal", "-shm"):
            with contextlib.suppress(OSError):
                os.unlink(self.file + more)

    def close(self):
        if self.db is not None:
            with contextlib.suppress(sqlite3.Error):
                self.db.close()
            self.db = None

    def hours(self):
        """All that it has, by the hour."""
        found = {}
        if self.ok:
            with self._guard(reading=True):
                for hour, read, looked, whole, stamp in self.db.execute("SELECT hour, read, looked, whole, stamp FROM hours"):
                    if type(read) is type(looked) is int:  # else it is damaged
                        found[hour] = Hour(read, looked, bool(whole), stamp)
        return found if self.ok else {}

    def piece(self, table, hour):
        """What `put` was given for that hour; None when there is nothing that can be used."""
        if self.ok:
            with self._guard(reading=True):
                row = self.db.execute(f"SELECT piece FROM {table} WHERE hour = ?", (hour,)).fetchone()
                with contextlib.suppress(*DAMAGED):
                    return row and json.loads(zlib.decompress(row[0]))
        return None

    def put(self, hour, of, piece, loose=None):
        """Keep that of the hour, and its loose rows when there are any; None: as they are. Whether it is kept."""
        def packed(what):
            return hour, zlib.compress(json.dumps(what, separators=(",", ":")).encode(), 3)

        if self.open:
            with self._guard():
                if loose is not None:
                    self.db.execute("DELETE FROM loose WHERE hour = ?", (hour,))
                    if loose:
                        self.db.execute("INSERT INTO loose VALUES (?, ?)", packed(loose))
                self.db.execute("INSERT OR REPLACE INTO pieces VALUES (?, ?)", packed(piece))
                self.db.execute("INSERT OR REPLACE INTO hours VALUES (?, ?, ?, ?, ?)", (hour, of.read, of.looked, of.whole, of.stamp))
                self.save(SAVE)
        return self.open

    def drop(self, hour):
        if self.open:
            with self._guard():
                for table in ("hours", "pieces", "loose"):
                    self.db.execute(f"DELETE FROM {table} WHERE hour = ?", (hour,))

    def looked(self, hour, at):
        if self.open:
            with self._guard():
                self.db.execute("UPDATE hours SET looked = ? WHERE hour = ?", (at, hour))
                self.save(SAVE)

    def save(self, after=0):
        """Write down what was done, if that was not for so many seconds."""
        if self.open and time.monotonic() >= self.saved + after:
            with self._guard():
                self.db.commit()
            self.saved = time.monotonic()


class Requests:
    """The requests from `begin` to `end` in `db`, a connection to claude-usage's database, of which one state is read from now on, and
    when a session had its first one before that. `config`: the collector's, which says where
    that database and the copy are. `mask`: hides in a text what the copy must not have. `at`: the time now, and `since`: from when
    on a tally of now needs the requests; all in milliseconds. `patience`: for how many seconds hours are compared that need
    not be; None: all of them are."""

    def __init__(self, db, config, mask, at, since, begin, end, patience=None):
        self.db, self.mask, self.at, self.since, self.begin, self.end = db, mask, at, since, begin, end
        db.execute("BEGIN")
        about = os.stat(config.usage)
        base = digest(json.dumps([about.st_ino, getattr(about, "st_birthtime", 0), db.execute(TABLE).fetchall()]))
        self.names = {digest(account): account for account, in db.execute(ACCOUNTS)}
        self.digests = {account: name for name, account in self.names.items()}
        self.plain = {}  # text -> whether it may be kept
        self.copy = Copy(config.state, base)
        self.known = self.copy.hours()  # those that are as they were
        first, = db.execute("SELECT min(ts) FROM messages").fetchone()
        first = end if first is None else min(first, end)
        self.hours = range(max(first // HOUR * HOUR, OLDEST - HOUR), end // HOUR * HOUR + HOUR, HOUR)
        if self.copy.ok:
            self._look(patience)
            self.copy.save()

    def close(self):
        self.copy.save()
        self.copy.close()

    # what has changed

    def _look(self, patience):
        until = None if patience is None else time.monotonic() + patience
        known, now = self.known, self.at

        def must(hour):
            return hour >= self.begin and (hour > now - DAY or not self._fresh(hour, DAY))

        def turn(hour):  # so all have theirs, however little time there is each time
            return known[hour].looked if self._fresh(hour, DAY) else 0

        later = []
        for hour in self.hours:
            if must(hour):
                self._compare(hour)
            # Those before `begin` only say when a session began: twice a day is enough.
            elif hour >= self.begin or patience is None or not self._fresh(hour, DAY // 2):
                later.append(hour)
        for hour in sorted(later, key=turn):
            if until is not None and time.monotonic() >= until:
                return
            self._compare(hour)
        for hour in self.hours:
            if hour in known and known[hour].read <= now - AGED and self.copy.open:
                if until is not None and time.monotonic() >= until:
                    return
                self.read(hour)

    def _fresh(self, hour, long):
        """Whether what is kept of the hour was compared no longer ago than that. Not when that was in the time to come: the clock was
        wrong then, or is now."""
        return hour in self.known and self.at - long < self.known[hour].looked <= self.at

    def _compare(self, hour):
        """Bring what is kept of the hour up to date."""
        if not self.copy.ok:  # it turned out to be damaged
            return
        of = self.known.pop(hour, None)
        if of is not None and (of.whole or hour < self.since) and self._same(hour, of):
            self.known[hour], of.looked = of, self.at
            self.copy.looked(hour, self.at)
            if of.whole and hour < self.since:  # its requests are not needed any more
                self._put(hour, of, self._kept(hour))
            return
        if self.copy.open:  # else it is read when it is needed, and not twice
            self.read(hour)

    def _same(self, hour, of):
        index, loose = self.db.execute(INDEX, self._span(hour)).fetchall(), self.copy.piece("loose", hour) or []
        return of.stamp == stamped(index, loose) and all(
            self.db.execute(IS_DUP, index[n][1:]).fetchone() == (dup,) for n, dup in loose)

    @staticmethod
    def _span(hour):
        return -2**63 if hour < OLDEST else hour, hour + HOUR

    # reading

    def read(self, hour):
        """The requests of that hour, as claude-usage has them, which are kept from now on."""
        rows = self.db.execute(ROWS, self._span(hour)).fetchall()
        ids, twice = set(), set()
        for row in rows:
            (twice if row[ID] in ids else ids).add(row[ID])
        loose = [[n, row[DUP]] for n, row in enumerate(rows) if row[DUP] != 0 or row[ID] in twice]
        of = Hour(self.at, self.at, True, stamped([(row[TS], row[0], row[ID]) for row in rows], loose))
        rows = [row[:ID] for row in rows if row[DUP] == 0]
        self._put(hour, of, rows, loose)
        return rows

    def _put(self, hour, of, rows, loose=None):
        self.known.pop(hour, None)
        if rows is None or not self.copy.open:
            return
        if not all(map(self._may_be_kept, {text for row in rows for text in row[1:4]})):
            self.copy.drop(hour)  # what it had of it before
            return
        of = Hour(of.read, of.looked, hour >= self.since, of.stamp)
        if of.whole:
            tables = [{} for _ in range(4)]
            columns = [[table.setdefault(row[n], len(table)) for row in rows] for n, table in enumerate(tables)]
            columns += [[row[n] for row in rows] for n in range(4, ID)]
            what = [[self.digests[account] for account in tables[0]], *map(list, tables[1:])], columns
        else:
            what = [[self.digests[account], session, ts] for (account, session), ts in _firsts(rows).items()]
        with contextlib.suppress(TypeError, ValueError):  # something that is neither a text nor a number
            if self.copy.put(hour, of, [hour, of.whole, of.stamp, what], loose):
                self.known[hour] = of

    def _may_be_kept(self, text):
        if text not in self.plain:
            self.plain[text] = isinstance(text, str) and self.mask(text, 80) == text
        return self.plain[text]

    def _kept(self, hour):
        """What the copy has of that hour: its requests, or when each session's first one was. None when that cannot be used: it is not
        known to be as it was, is damaged, was just written by another tally, or says what is now to be hidden."""
        of = self.known.get(hour)
        if of is None:
            return None
        with contextlib.suppress(*DAMAGED):
            *head, what = self.copy.piece("pieces", hour)
            if head != [hour, of.whole, of.stamp]:
                return None
            if not of.whole:
                return ({(self.names[account], session): ts for account, session, ts in what}
                        if all(self._may_be_kept(session) for _, session, _ in what) else None)
            (accounts, *texts), columns = what
            tables = [[self.names[account] for account in accounts], *texts]
            if all(self._may_be_kept(text) for table in texts for text in table):
                return list(zip(*(map(table.__getitem__, column) for table, column in zip(tables, columns)), *columns[4:], strict=True))
        return None

    # what the tally asks for

    def before(self, account, session):
        """When the first request of that session was, if it had one before `begin`."""
        if self._before is None:
            return self.db.execute(FIRST, (account, session, min(self.begin - 1, self.end))).fetchone()[0]
        return self._before.get((account, session))

    @functools.cached_property
    def _before(self):
        """That of each (account, session) that had one. None when the copy cannot say it of all these hours."""
        found, whole = {}, True
        for hour in self.hours:
            if hour >= self.begin:
                break
            kept = self._kept(hour) if self._fresh(hour, DAY) else None
            if kept is None:
                whole = False
                if self._fresh(hour, DAY):  # it is damaged: the next tally is to read it again
                    self.copy.drop(hour)
                continue
            for key, ts in (kept if isinstance(kept, dict) else _firsts(kept)).items():
                if ts <= self.end:
                    found.setdefault(key, ts)
        return found if whole else None

    def __iter__(self):
        """Each from `begin` to `end`, by time."""
        for hour in self.hours:
            if hour >= self.begin:
                kept = self._kept(hour)
                for row in kept if isinstance(kept, list) else self.read(hour):
                    if row[TS] <= self.end:
                        yield row


def _firsts(rows):
    found = {}
    for row in rows:
        found.setdefault((row[0], row[1]), row[TS])
    return found
