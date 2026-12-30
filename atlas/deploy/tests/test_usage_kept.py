"""What a tally keeps of the requests for the next one (atlas_sessions/kept.py; koine/0.4/A05/T00, DD-609): that each reads only what is
new, that a report made with it is the one made without, whatever has changed in between, that the copy says nothing which must
not stand there, and that one which is damaged, locked or cannot be written keeps no report back. "Without" is a tally whose
state directory is not there. The database is invented (test_usage_tally.py, `Mac`), and the time is the case's own."""

import contextlib
import json
import os
import random
import sqlite3
import subprocess
import sys
import tempfile
import threading
import unittest
import zlib
from pathlib import Path
from unittest import mock

from atlas_sessions import tally as T

from .test_sessions_collector import GOOGLE, ONE, OTHER, SECOND_GOOGLE, TWO
from .test_usage_tally import DAY, FROM, HAIKU, HOME, HOUR, IDENT, KEY, LEAD, MARKS, NEON, NOON, OPUS, TASK, Case, Mac, at, opened, phase

AGAIN = f"{TASK} 审查"  # a title of Antigravity's


def noted(mac):
    """The list of the time of each row of which the table of the requests is read from now on: that of the index alone does not count,
    which has no session."""
    seen = []

    class Noted(sqlite3.Connection):
        def __init__(self, *args, **kw):
            super().__init__(*args, **kw)
            self.create_function("noted", 2, lambda ts, session: (seen.append(ts), session)[1])

    if not mac.db.execute("SELECT 1 FROM sqlite_master WHERE type = 'view'").fetchone():
        columns = [name for _, name, *_ in mac.db.execute("PRAGMA table_info(messages)")]
        mac.db.executescript(f"""ALTER TABLE messages RENAME TO table_of_them; CREATE VIEW messages AS SELECT
            {', '.join('noted(ts, session) AS session' if c == 'session' else c for c in columns)} FROM table_of_them;""")
    connect = sqlite3.connect
    return seen, mock.patch.object(T.sources.sqlite3, "connect", lambda *args, **kw: connect(*args, **{"factory": Noted, **kw}))


class KeptCase(Case):
    def filled(self, now=NOON, days=3, **kw):
        """Requests of all kinds, one or more in most hours of these days and some before `FROM`, by chance but always the same."""
        mac, chance = self.mac(now=now, **kw), random.Random(609)
        titles = [(TASK, HOME), (TASK, OTHER), (LEAD, HOME), ("Kalyx 4.3 B01/T02", OTHER), ("a walk", HOME), (AGAIN, GOOGLE),
                  (TASK, GOOGLE), ("Koine 4.7 A03/T02", HOME), (LEAD, SECOND_GOOGLE)]
        for _ in range(60 * days):
            title, account = chance.choice(titles)
            there = account.startswith("antigravity/")
            mac.ask(title, now * 1000 - chance.randrange(days * DAY * 1000), chance.randrange(3000), account, chance.randrange(2),
                    model=chance.choice((NEON, "gemini-4-carbon", "claude-opus-5-5-high") if there else (OPUS, HAIKU, "claude-nobody-1")),
                    sent=chance.randrange(9000), five=0 if there else chance.randrange(500), read=chance.randrange(90000))
        for before in (1, 30 * HOUR, 20 * DAY):
            mac.ask("Koine 4.7 A03/T02", FROM - before)
            mac.ask(TASK, FROM - before - 1, account=GOOGLE)
        return mac

    def change(self, mac, *statements):
        """Each a statement, or (statement, values); the row it means is there."""
        for one in statements:
            text, values = (one, ()) if isinstance(one, str) else one
            self.assertGreater(mac.db.execute(text, values).rowcount, 0, text)
        mac.db.commit()

    def without(self, mac, **kw):
        """The report of a tally that has nothing from before."""
        return mac.report(state=str(mac.base / "nowhere"), **kw)

    def same(self, mac, **kw):
        """The report, which is that of a tally that has nothing from before, in the same order too."""
        report = mac.report(**kw)
        self.assertEqual(json.dumps(report), json.dumps(self.without(mac, **kw)))
        return report

    def file(self, mac):
        return Path(mac.given["state"]) / T.kept.NAME

    def looked(self, mac, sql, *values):
        with contextlib.closing(sqlite3.connect(self.file(mac))) as db:
            found = db.execute(sql, values).fetchall()
            db.commit()
            return found


class OnlyWhatIsNew(KeptCase):
    def test_the_next_tally_reads_only_the_hours_that_have_changed(self):
        mac = self.filled()
        mac.ask(TASK, at("24 09:10"))
        seen, watched = noted(mac)
        with watched:
            first = mac.report()
            rows, = mac.db.execute("SELECT count(*) FROM table_of_them").fetchone()
            self.assertGreaterEqual(len(seen), rows)
            seen.clear()
            self.assertEqual(mac.report(), first)
            self.assertEqual(seen, [])  # nothing is new, and nothing is read
            mac.db.execute("INSERT INTO table_of_them SELECT account, 'late', session, cwd, model, speed, sidechain, ts + 60000, "
                           "input, 7, cw5, cw1, cr, dup FROM table_of_them WHERE ts = ?", (at("24 09:10") * 1000,))
            mac.db.commit()
            last = mac.report()
            self.assertEqual({ts // 3600_000 for ts in seen}, {at("24 09:00") // 3600})
            self.assertNotEqual(last, first)
            self.assertEqual(last, self.without(mac))

    def test_one_that_is_stopped_each_time_is_done_in_the_end(self):
        """The copy keeps what each has read, also when it is killed at any moment, so the next goes on from there."""
        mac = self.filled(days=2)
        seen, watched = noted(mac)
        rows, = mac.db.execute("SELECT count(*) FROM table_of_them").fetchone()
        real, most, rounds = T.sources.database, rows // 4, 0

        @contextlib.contextmanager
        def database(file):
            with real(file) as db:
                def limit():
                    return len(seen) >= most  # which stops the statement, as a signal does
                db.set_progress_handler(limit, 1)
                yield db

        # Of a tally without a copy there is nothing to be saved, and it never ends.
        with (watched, mock.patch.object(T.sources, "database", database),
              mock.patch.object(getattr(T, "kept", T), "SAVE", 0, create=True)):
            for rounds in range(1, 9):
                seen.clear()
                with contextlib.suppress(sqlite3.OperationalError):
                    report = mac.report()
                    break
            else:
                self.fail("it never came to its end")
        self.assertGreater(rounds, 2)
        with watched:
            self.assertEqual(report, self.without(mac))

    def test_the_rows_are_those_of_one_plain_question(self):
        """In the order of that too, also of requests of the same moment."""
        mac = self.filled()
        for account in (OTHER, HOME, GOOGLE, HOME):
            mac.ask(LEAD, NOON - 5 * HOUR, account=account)
        end, begin = NOON * 1000, T.begins(NOON * 1000)
        rows = mac.db.execute("SELECT account, session, model, speed, sidechain, ts, input, output, cw5, cw1, cr FROM messages "
                              "WHERE ts >= ? AND ts <= ? AND dup = 0 ORDER BY ts", (begin, end)).fetchall()
        firsts = dict(((account, session), ts) for account, session, ts in mac.db.execute(
            "SELECT account, session, min(ts) FROM messages WHERE ts < ? AND dup = 0 GROUP BY account, session", (begin,)))
        every = mac.db.execute("SELECT DISTINCT account, session FROM messages").fetchall()
        self.assertLess(len(firsts), len(every))
        config = T.load_config(mac.write())
        for since in (begin, begin, end):  # at first nothing is kept, then all, then the hours are older than what is needed
            with (T.sources.database(mac.database) as db, contextlib.closing(T.kept.Requests(
                    db, config, T.hider(config), end, since, begin, end)) as requests):
                self.assertEqual(list(requests), rows)
                self.assertEqual({key: ts for key in every if (ts := requests.before(*key)) is not None}, firsts)
                self.assertIsNotNone(requests._before)  # it was not asked of claude-usage's database


class WhatChanges(KeptCase):
    """After each change of something that a report is made from, the next one is that of a tally without a copy, and another
    than before."""

    def late(self, when, dup=0, name="late"):
        """One of the task's own session."""
        return ("INSERT INTO messages SELECT account, ?, session, NULL, ?, 'standard', 0, ?, 1, 2, 3, 4, 5, ? FROM sessions "
                "WHERE account = ? AND custom_title = ?", (name, OPUS, when * 1000, dup, HOME, TASK))

    def test_a_row_of_the_database(self):
        twin = ("INSERT INTO messages SELECT ?, msg_id, session, cwd, model, speed, sidechain, ts, input, output, cw5, cw1, cr, 0 "
                "FROM messages WHERE msg_id = 'msg_1'", (OTHER,))
        one, two = ("UPDATE messages SET dup = ? WHERE msg_id = 'msg_1' AND account = ?", (1, HOME)), (
            "UPDATE messages SET dup = ? WHERE msg_id = 'msg_1' AND account = ?", (1, OTHER))
        back = "UPDATE messages SET dup = 0 WHERE dup = 1"
        cases = {
            "one comes late": [self.late(at("23 20:30"))],
            "in an hour that had none": [("DELETE FROM messages WHERE ts / 3600000 = ?", (at("23 20:00") // 3600,)), None,
                                         self.late(at("23 20:30"))],
            "at the same moment as another": [self.late(NOON - 50 * HOUR), None, (
                "INSERT INTO messages SELECT account, 'earlier', session, cwd, model, speed, sidechain, ts, 9, 9, 9, 9, 9, 0 "
                "FROM messages WHERE msg_id = 'late'", ())],
            "before all others": [self.late(FROM - 40 * DAY)],
            "before all that is kept by the hour": [self.late(T.kept.OLDEST // 1000 - 1)], "in 1970": [self.late(1)],
            "one goes": ["DELETE FROM messages WHERE msg_id = 'msg_1'"],
            "a whole hour goes": [("DELETE FROM messages WHERE ts / 3600000 = (SELECT ts / 3600000 FROM messages WHERE msg_id = 'msg_1')")],
            "one is given to another account": [f"UPDATE messages SET account = '{SECOND_GOOGLE}' WHERE account = '{GOOGLE}'"],
            "a copy comes": [twin], "a copy is marked": [twin, None, two], "the first one is marked, not the copy": [twin, None, one],
            "the mark moves": [twin, one, None, back, two], "the mark goes": [twin, one, None, back],
            "one is marked and the other goes": [twin, two, None, f"DELETE FROM messages WHERE msg_id = 'msg_1' AND account = '{HOME}'",
                                                 None, back],
            "the first of a task": [f"DELETE FROM messages WHERE ts = {FROM * 1000 - 20 * DAY * 1000}"],
            "the first of a task is a copy": [self.late(FROM - 40 * DAY, dup=1), None, back]}
        for name, statements in cases.items():
            with self.subTest(name):
                mac = self.filled(days=2)
                mac.ask(TASK, NOON - 30 * HOUR)  # none of these by the case's chance: one row whose id and place are known
                self.change(mac, "UPDATE messages SET msg_id = 'was_1' WHERE msg_id = 'msg_1'",
                            (f"UPDATE messages SET msg_id = 'msg_1' WHERE ts = {(NOON - 30 * HOUR) * 1000}"))
                report = self.same(mac, antigravity=[{"account": GOOGLE}, {"account": SECOND_GOOGLE}])
                for one_of_them in statements:
                    if one_of_them is None:
                        report = self.same(mac, antigravity=[{"account": GOOGLE}, {"account": SECOND_GOOGLE}])
                    else:
                        self.change(mac, one_of_them)
                after = self.same(mac, antigravity=[{"account": GOOGLE}, {"account": SECOND_GOOGLE}])
                self.assertNotEqual(after, report)

    def test_all_that_is_no_row(self):
        """None of it is in the copy, so all of it is as it is now."""
        mac = self.with_history()
        mac.price("claude-nobody-1", 1, 2, .1, 1, 2)
        for n, title in enumerate((TASK, "a walk", LEAD, AGAIN, None)):
            for hours in (1, 30):
                mac.ask(mac.title(title, GOOGLE if title is AGAIN else HOME), NOON - hours * HOUR - n, 100 + n,
                        GOOGLE if title is AGAIN else HOME, model=NEON if title is AGAIN else ("claude-nobody-1", OPUS)[n % 2])
        mac.ask("Kalyx 4.3 B01/T02", NOON - 30 * HOUR, account=OTHER)
        reports = [self.same(mac)]

        def then(what, **kw):
            with self.subTest(what):
                reports.append(self.same(mac, **kw))
                self.assertNotIn({**reports[-1], "ledgerAt": None}, [{**one, "ledgerAt": None} for one in reports[:-1]])

        self.change(mac, "UPDATE sessions SET custom_title = 'Koine 4.7 A03/T04' WHERE custom_title = 'a walk'")
        then("a title")
        self.change(mac, ("UPDATE sessions SET agent_name = ? WHERE custom_title IS NULL AND ai_title LIKE '%A01/T00%'", (LEAD,)))
        then("a title that there was not")
        self.change(mac, ("UPDATE sessions SET ai_title = ? WHERE ai_title = ?", ("Krepi 4.7 A03/T03 审查", AGAIN)))
        then("a title of Antigravity's")
        self.change(mac, "UPDATE prices SET po = 9")
        then("claude-usage's prices")
        with mock.patch.dict(T.OFFICIAL, {(OPUS, "standard"): (1, 2, 3, 4, 5)}):
            then("our own")
        table = [{"id": IDENT.format(14), "project": "krino"}]
        then("the config's table", sessions=table)
        accounts = [{"name": ONE, "dir": str(mac.home / OTHER)}, {"name": TWO, "dir": str(mac.home / HOME)}]
        then("the accounts", accounts=accounts)
        then("one account less", accounts=accounts[1:])
        then("another of Antigravity", antigravity=[{"account": SECOND_GOOGLE}])
        then("none of Antigravity", antigravity=[])
        mac.export(NOON - 60, opened(NOON - 31 * HOUR))
        then("an event of the ledger")
        mac.export(NOON - 50, phase(NOON - 30 * HOUR - 1, "review"))
        then("one that comes late")
        mac.record(NOON - 40, "2026-12-23-a03-t04-start.md", task="koine/4.7/A03/T04")
        mac.fetch("main")
        then("a start record")
        then("the older version", version=1)
        then("another time", until=NOON - 29 * HOUR)
        then("one before all of it", until=NOON - 31 * HOUR)
        mac.now.t += HOUR
        then("an hour later")

    def test_what_is_written_meanwhile_is_for_the_next_one(self):
        """The index, the rows and what is a copy are all from one moment, however long a tally takes."""
        mac, compare = self.filled(days=2), T.kept.Requests._compare
        mac.db.execute("PRAGMA journal_mode = WAL")  # as claude-usage has it: it can write while another reads
        self.change(mac, ("INSERT INTO messages SELECT ?, msg_id, session, cwd, model, speed, sidechain, ts, 1, 1, 1, 1, 1, dup "
                          "FROM messages WHERE account = ?", (OTHER, HOME)))
        for first in (True, False):  # without a copy, and with one
            with self.subTest(first=first):
                before, to_write = self.without(mac), [
                    *(self.late(NOON - n * HOUR, name=f"late_{first}_{n}") for n in (1, 30)),
                    ("UPDATE messages SET dup = 1 WHERE account = ? AND msg_id = (SELECT max(msg_id) FROM messages "
                     "WHERE account = ? AND dup = 0 AND msg_id IN (SELECT msg_id FROM messages WHERE account = ?))",
                     (OTHER, OTHER, HOME))]

                def then(requests, hour):
                    if to_write:
                        self.change(mac, to_write.pop())
                    compare(requests, hour)

                with mock.patch.object(T.kept.Requests, "_compare", then):
                    self.assertEqual(json.dumps(mac.report()), json.dumps(before))
                self.assertEqual(to_write, [])
                self.assertNotEqual(self.same(mac), before)

    def test_the_window_moves_on(self):
        """An hour that has left it says only when each session began, although it is not read again for that; and when it is needed
        after all, it is."""
        mac, aged = self.filled(), mock.patch.object(T.kept, "AGED", 999 * T.kept.DAY)
        mac.ask(TASK, NOON - 60)
        self.same(mac)
        aged.start()
        self.addCleanup(aged.stop)
        for day in (56, 57, 58, 59, 60, 61, 62, 63, 64, 80):
            mac.now.t = NOON + day * DAY
            mac.ask(LEAD, mac.now.t - 60)
            for version in (2, 1):
                with self.subTest(day=day, version=version):
                    self.same(mac, version=version)
        self.assertEqual({hour >= T.begins(mac.now.t * 1000) - 2 * T.kept.DAY for hour, in self.looked(
            mac, "SELECT hour FROM hours WHERE whole")}, {True})
        self.same(mac, until=NOON)
        self.same(mac, until=NOON + 57 * DAY)
        self.same(mac)

    def test_a_time_before_the_window(self):
        """In the middle of an hour in which one session has its first request before that and another after it."""
        mac, hour = self.filled(days=1), FROM - DAY
        mac.ask(9001, hour + 10 * 60)
        mac.ask(9002, hour + 50 * 60)
        self.same(mac)
        config, end = T.load_config(mac.write()), (hour + 30 * 60) * 1000
        for state in (config.state, mac.base / "nowhere"):
            with (self.subTest(state.name), T.sources.database(mac.database) as db, contextlib.closing(T.kept.Requests(
                    db, config._replace(state=state), T.hider(config), NOON * 1000, 0, T.begins(end), end)) as requests):
                self.assertEqual(list(requests), [])
                self.assertEqual([requests.before(HOME, IDENT.format(n)) for n in (9001, 9002)], [(hour + 10 * 60) * 1000, None])
                self.assertEqual(requests._before is None, state != config.state)

    def test_another_database(self):
        """One put in the place of the other, as after a backup."""
        mac = self.filled(days=1)
        before = self.same(mac)
        copy = mac.base / "copy.db"
        with contextlib.closing(sqlite3.connect(copy)) as db:
            mac.db.backup(db)
            db.execute("UPDATE messages SET output = output + 1")
            db.commit()
        mac.close()
        copy.replace(mac.database)
        self.assertNotEqual(self.same(mac), before)

    def test_what_claude_usage_never_does_is_found_in_the_end(self):
        """A row whose numbers change: nothing of it shows in the index."""
        mac = self.filled(days=2)
        mac.report()
        self.change(mac, "UPDATE messages SET output = output + 1")
        mac.now.t += 13 * DAY
        self.assertNotEqual(mac.report(), self.without(mac))
        mac.now.t += DAY
        self.same(mac)


class Patience(KeptCase):
    """How long a change can go unseen: on a disk that is so slow that there is no time for the hours that need not be compared."""

    def round(self, mac, patience=0):
        return T.report(T.load_config(mac.write()), mac.repo, None, mac.now, 2, lambda line: None, patience)

    def late(self, mac, when):
        mac.ask("Kalyx 4.3 B01/T02", when, 12345, account=OTHER)

    def test_the_last_day_is_compared_each_time(self):
        mac = self.filled()
        self.round(mac)
        self.late(mac, NOON - 23 * HOUR)
        self.assertEqual(self.round(mac), self.without(mac))

    def test_the_rest_is_never_used_when_it_was_not_for_a_day(self):
        mac = self.filled()
        before = self.round(mac, T.kept.LOOK)
        self.late(mac, NOON - 40 * HOUR)
        self.late(mac, FROM - 10 * DAY)
        self.assertEqual(self.round(mac), before)  # as it was
        mac.now.t += DAY - 1
        self.assertNotEqual(self.round(mac), self.without(mac))
        mac.now.t += 1
        self.assertEqual(self.round(mac), self.without(mac))

    def test_the_clock_was_wrong(self):
        """An hour that was compared in a time to come was not."""
        mac = self.filled()
        mac.now.t += 30 * DAY
        self.round(mac, T.kept.LOOK)
        mac.now.t = NOON
        for when in (NOON - 40 * HOUR, FROM - 10 * DAY):
            self.late(mac, when)
            self.assertEqual(self.round(mac), self.without(mac))

    def test_what_is_before_keeps_no_report_back(self):
        """Of the hours before `from` none has to be read or compared, neither the first time, nor after a week, nor when nothing can be
        kept: then it is asked for each session, as if there were no copy."""
        mac, read, compared = self.filled(), [], []
        real, compare = T.kept.Requests.read, T.kept.Requests._compare
        with (mock.patch.object(T.kept.Requests, "read", lambda requests, hour: (read.append(hour), real(requests, hour))[1]),
              mock.patch.object(T.kept.Requests, "_compare", lambda requests, hour: (compared.append(hour), compare(requests, hour))[1])):
            def turn(name, patience=0, before=0):
                read.clear(), compared.clear()
                with self.subTest(name):
                    self.assertEqual(self.round(mac, patience), good)
                    self.assertEqual(len({hour for hour in (*read, *compared) if hour < FROM * 1000}), before)

            good = self.without(mac)
            self.assertTrue(read and min(read) >= FROM * 1000)
            every = len(range(min(ts for ts, in mac.db.execute("SELECT ts FROM messages")) // 3600_000, FROM // 3600))
            turn("the first time")
            turn("when there is time for them", T.kept.LOOK, every)
            turn("the next")
            mac.now.t += 7 * DAY
            good = self.without(mac)
            turn("after a week")
            turn("when there is time for them after a week", T.kept.LOOK, every)
            turn("and then not again", T.kept.LOOK)

    def test_those_before_have_their_turn_too(self):
        """Also on a disk that is always so slow that there is never time for all hours, not even for all since `from`."""
        mac, ticks, known = self.filled(days=5), iter(range(10**9)), []
        self.round(mac)  # after which none of those before is known
        compare, before = T.kept.Requests._compare, T.kept.Requests.before
        with (mock.patch.object(T.kept.Requests, "_compare", lambda requests, hour: (next(ticks), compare(requests, hour))[1]),
              mock.patch.object(T.kept.Requests, "before", lambda requests, *key: (
                  known.append((mac.now.t, requests._before is not None)), before(requests, *key))[1]),
              mock.patch.object(T.kept.time, "monotonic", lambda: next(ticks))):
            for _ in range(30 * 4):  # each quarter of an hour for 30 hours
                mac.now.t += 900
                self.round(mac, 200)  # with time for some 40 of 580 hours, beside the last day's
        told = [said for _, said in sorted(set(known))]
        self.assertEqual((len(told), told[0]), (30 * 4, False))
        self.assertTrue(all(told[told.index(True):]))
        self.assertLess(told.index(True), 6 * 4)

    def test_those_first_that_were_not_for_the_longest_time(self):
        """So with time for only some of them each time all have their turn."""
        mac = self.filled(days=2)
        self.round(mac, T.kept.LOOK)
        old = [hour for hour, in self.looked(mac, "SELECT hour FROM hours WHERE hour BETWEEN ? AND ? ORDER BY hour",
                                             FROM * 1000, (NOON - DAY) * 1000)]
        self.assertGreater(len(old), 20)
        ticks = iter(range(10**9))
        real = T.kept.Requests._compare
        turns = []

        def compare(requests, hour):
            turns.append(hour)
            next(ticks)
            return real(requests, hour)

        with (mock.patch.object(T.kept.Requests, "_compare", compare),
              mock.patch.object(T.kept.time, "monotonic", lambda: next(ticks))):
            for _ in range(40):
                mac.now.t += 60
                self.round(mac, 100)  # of which the last day takes the most
        turns = [hour for hour in turns if hour in old]
        self.assertGreater(len(turns), len(old))
        self.assertEqual(sorted(turns[:len(old)]), old)  # each once before any comes again
        times = [turns.count(hour) for hour in old]
        self.assertLessEqual(max(times) - min(times), 2)  # and then in turn, but for those that had theirs in the same round

    def test_there_is_time_for_all_on_a_disk_that_is_not_slow(self):
        mac = self.filled()
        self.round(mac, T.kept.LOOK)
        self.late(mac, NOON - 40 * HOUR)
        self.assertEqual(self.round(mac, T.kept.LOOK), self.without(mac))

    def test_by_hand_all_are_compared_and_the_collector_s_has_so_long(self):
        mac, given = self.filled(days=1), []
        mac.write()
        real = T.report
        with mock.patch.object(T, "report", lambda *args: (given.append(args[-1]), real(*args))[1]), \
                contextlib.redirect_stdout(open(os.devnull, "w")) as out:
            for args in (["--print"], ["--print", "--until", str(NOON * 1000)], []):
                T.main(["--config", str(mac.config), *args], mac.repo, lambda *_: (200, b""), lambda: "t", mac.now)
            out.close()
        self.assertEqual(given, [None, None, T.kept.LOOK])
        self.assertLess(T.kept.LOOK, T.collector.TALLY_LIMIT / 4)


class Damaged(KeptCase):
    """The copy is of no use, or cannot be had: the report is as without it, and the next tally has one again."""

    def test_what_is_there_is_no_copy(self):
        def other(statement):
            def do(file):
                with contextlib.closing(sqlite3.connect(file)) as db:
                    db.executescript(statement)
            return do

        cases = {
            "text": lambda file: file.write_text("Not a database. " * 999), "nothing": lambda file: file.write_bytes(b""),
            "the half": lambda file: os.truncate(file, file.stat().st_size // 2), "the beginning": lambda file: os.truncate(file, 100),
            "another form": other("PRAGMA user_version = 99"), "another base": other("UPDATE about SET base = 'x'"),
            "no base": other("DELETE FROM about"), "no table of the hours": other("DROP TABLE hours"),
            "no table of the pieces": other("DROP TABLE pieces"), "other columns": other("ALTER TABLE hours DROP COLUMN whole"),
            "no table of the copies": other("DROP TABLE loose"), "no copies": other("DELETE FROM loose"),
            "other copies": other("UPDATE loose SET piece = x'00'"),
            "none of its rows": other("DELETE FROM pieces"), "empty ones": other("UPDATE pieces SET piece = x''"),
            "texts for numbers": other("UPDATE hours SET looked = 'x', read = 'y'"),
            "from the time to come": other("UPDATE hours SET looked = 9e15"),
            "the pieces of other hours": other("UPDATE pieces SET piece = (SELECT piece FROM pieces p WHERE p.hour > pieces.hour LIMIT 1)"
                                               " WHERE hour < (SELECT max(hour) FROM pieces)"),
            "something else in them": lambda file: self.pieces(file, lambda piece: {"a": 1}),
            "an account that is not there": lambda file: self.pieces(file, lambda piece: json.loads(
                json.dumps(piece).replace(T.kept.digest(HOME), "f" * 32))),
            "numbers that lead nowhere": lambda file: self.pieces(file, lambda piece: [*piece[:-1], [piece[-1][0], [
                [n + 1 for n in column] for column in piece[-1][1]]]] if piece[1] else piece),
            "a column that is too short": lambda file: self.pieces(file, lambda piece: [*piece[:-1], [piece[-1][0], [
                *piece[-1][1][:-1], piece[-1][1][-1][1:]]]] if piece[1] else piece),
            "a sign of a table's own words": lambda file: file.write_bytes(
                file.read_bytes().replace(b"CREATE TABLE pieces", b"CREATE \xd4ABLE pieces")),
            "a journal that is none": lambda file: Path(f"{file}-journal").write_bytes(b"\xd9\xd5\x05\xf9 \xa1c\xd7" + b"x" * 4096)}
        mac = self.filled(days=2)
        self.change(mac, f"INSERT INTO messages SELECT '{OTHER}', msg_id, session, cwd, model, speed, sidechain, ts, 1, 1, 1, 1, 1, dup "
                         f"FROM messages WHERE account = '{HOME}'")
        self.change(mac, f"UPDATE messages SET dup = 1 WHERE account = '{OTHER}' AND msg_id IN (SELECT msg_id FROM messages "
                         f"WHERE account = '{HOME}')")
        good = mac.report()
        for name, damage in cases.items():
            with self.subTest(name):
                damage(self.file(mac))
                self.assertEqual(mac.report(), good)
                self.assertEqual(mac.report(), good)
                self.reads_nothing(mac)

    def pieces(self, file, change):
        with contextlib.closing(sqlite3.connect(file)) as db:
            for hour, piece in db.execute("SELECT hour, piece FROM pieces").fetchall():
                piece = change(json.loads(zlib.decompress(piece)))
                db.execute("UPDATE pieces SET piece = ? WHERE hour = ?", (zlib.compress(json.dumps(piece).encode()), hour))
            db.commit()

    def reads_nothing(self, mac):
        """The copy is whole again."""
        with mock.patch.object(T.kept.Requests, "read", side_effect=AssertionError("an hour is read")):
            mac.report()

    def test_a_byte_here_and_there(self):
        """At places by chance: whatever is hit, the report is right, and after a round or two so is the copy."""
        mac, chance = self.filled(days=2), random.Random(4)
        good = mac.report()
        whole = self.file(mac).read_bytes()
        used = [n for n in range(0, len(whole), 16) if any(whole[n:n + 16])]
        for n in range(40):
            with self.subTest(n):
                damaged = bytearray(whole)
                for _ in range(chance.choice((1, 20))):
                    damaged[chance.choice(used) + chance.randrange(16)] ^= 1 << chance.randrange(8)
                self.file(mac).write_bytes(damaged)
                self.assertEqual([mac.report() == good for _ in range(3)], [True] * 3)

    def test_a_disk_that_is_full(self):
        """At any moment; what was there before is still of use."""
        mac = self.filled(days=2)
        connect = sqlite3.connect

        def full(pages):
            def opened_one(file, *args, **kw):
                db = connect(file, *args, **kw)
                if str(file).endswith(T.kept.NAME):
                    db.execute(f"PRAGMA max_page_count = {pages}")
                return db
            return mock.patch.object(T.kept.sqlite3, "connect", opened_one)

        for pages in (1, 2, 4, 5):
            with self.subTest(pages), full(pages):
                self.file(mac).unlink(missing_ok=True)
                self.assertEqual(mac.report(), self.without(mac))
                mac.ask(TASK, NOON - 2 * HOUR)
                self.assertEqual(mac.report(), self.without(mac))
        self.same(mac)
        self.reads_nothing(mac)
        its, (pages,), chance = self.file(mac).stat().st_ino, self.looked(mac, "PRAGMA page_count")[0], random.Random(5)
        for _ in range(900):  # more than there is room for
            mac.ask(TASK, NOON - 2 * HOUR - chance.randrange(1, HOUR), chance.randrange(10**6), read=chance.randrange(10**9))
        with full(pages):
            self.same(mac)
        self.assertEqual(self.file(mac).stat().st_ino, its)
        with mock.patch.object(T.kept.Requests, "read", autospec=True, side_effect=T.kept.Requests.read) as read:
            report = mac.report()
        self.assertEqual({hour for (_, hour), _ in read.call_args_list}, {(NOON - 3 * HOUR) * 1000})
        self.assertEqual(report, self.without(mac))

    def test_no_place_for_it(self):
        """Nor is one made where others could read it."""
        mac = self.filled(days=1)
        state = Path(mac.given["state"])
        for name, do, undo in (
                ("no directory", lambda: state.rmdir(), lambda: state.mkdir(0o700)),
                ("a directory for all", lambda: state.chmod(0o755), lambda: state.chmod(0o700)),
                ("one that cannot be written to", lambda: state.chmod(0o500), lambda: state.chmod(0o700)),
                ("a link in its place", lambda: self.file(mac).symlink_to(mac.base / "elsewhere"), lambda: self.file(mac).unlink()),
                ("a directory in its place", lambda: self.file(mac).mkdir(), lambda: self.file(mac).rmdir())):
            with self.subTest(name):
                do()
                self.same(mac)
                self.assertFalse(self.file(mac).is_file() or (mac.base / "elsewhere").exists() or (mac.base / "nowhere").exists())
                undo()

    def test_another_one_that_is_at_it(self):
        """It is read all the same, or done without; nobody waits for long, and nothing of the other's is lost."""
        mac = self.filled(days=1)
        mac.report()
        its = self.file(mac).stat().st_ino
        for lock in ("IMMEDIATE", "EXCLUSIVE"):
            with self.subTest(lock), contextlib.closing(sqlite3.connect(self.file(mac), isolation_level=None)) as db, \
                    mock.patch.object(T.kept, "WAIT", 0.05):
                db.execute(f"BEGIN {lock}")
                mac.ask(TASK, NOON - 60)
                self.same(mac)
                db.execute("COMMIT")
            self.assertEqual(self.file(mac).stat().st_ino, its)
            self.same(mac)
            self.reads_nothing(mac)

    def test_one_that_comes_while_it_is_read(self):
        """It is waited for once, and not at each hour."""
        mac, waited = self.filled(days=1), []
        good = mac.report()
        hours, piece = T.kept.Copy.hours, T.kept.Copy.piece
        with contextlib.closing(sqlite3.connect(self.file(mac), isolation_level=None)) as db, mock.patch.object(T.kept, "WAIT", 0.05):
            def then(copy):
                found = hours(copy)
                db.execute("BEGIN EXCLUSIVE")
                return found

            def noted_piece(copy, *args):
                waited.append(copy.ok)
                return piece(copy, *args)

            with mock.patch.object(T.kept.Copy, "hours", then), mock.patch.object(T.kept.Copy, "piece", noted_piece):
                self.assertEqual(mac.report(), good)
            db.execute("COMMIT")
        self.assertEqual(waited.count(True), 1)
        self.reads_nothing(mac)

    def test_many_at_once(self):
        """The command, from no copy at all, and while claude-usage writes."""
        mac = self.filled(days=2)
        mac.now.t = NOON
        config, until = mac.write(), str(NOON * 1000)
        good = json.dumps({**mac.report(state=str(mac.base / "nowhere"), until=NOON), "at": None})
        stop = threading.Event()

        def write():
            with contextlib.closing(sqlite3.connect(mac.database, timeout=30)) as db:
                n = 0
                while not stop.wait(0.005):
                    n += 1
                    db.execute("INSERT INTO messages SELECT account, ?, session, cwd, model, speed, sidechain, ?, 1, 1, 1, 1, 1, 0 "
                               "FROM messages LIMIT 1", (f"later_{n}", NOON * 1000 + n))
                    db.commit()

        writer = threading.Thread(target=write)
        writer.start()
        try:
            for _ in range(2):
                running = [subprocess.Popen(
                    [sys.executable, "-m", "atlas_sessions.tally", "--config", config, "--print", "--until", until],
                    cwd=Path(T.__file__).parents[1], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True) for _ in range(4)]
                for one in running:
                    out, err = one.communicate(timeout=60)
                    self.assertEqual((one.returncode, err), (0, ""))
                    # By the real clock, and with the clone of koine that this file is in, whose ledger says nothing here.
                    found = json.loads(out)
                    for said in (found, expected := json.loads(good)):
                        said.update(at=None, ledgerAt=None, readAt=None)
                        for part in (said["sessions"], said["antigravity"]["sessions"]):
                            for session in part:
                                session["steps"] = None
                        for task in said["tasks"]:
                            task.update(started=None, batched=None)
                    self.assertEqual(found, expected)
        finally:
            stop.set()
            writer.join()
        self.assertEqual(self.looked(mac, "PRAGMA integrity_check"), [("ok",)])


class WhatItSays(KeptCase):
    """The copy is for its owner alone, and says nothing that must not stand there."""

    def said(self, mac):
        """All that is in the file, as it is, with what was taken out; and unpacked."""
        texts = [zlib.decompress(piece).decode() for piece, in self.looked(mac, "SELECT piece FROM pieces")]
        texts += [zlib.decompress(piece).decode() for piece, in self.looked(mac, "SELECT piece FROM loose")]
        texts += [str(row) for table in ("hours", "about", "sqlite_master") for row in self.looked(mac, f"SELECT * FROM {table}")]
        return self.file(mac).read_bytes().decode("latin-1"), "\n".join(texts)

    def test_no_title_directory_or_address(self):
        mac = self.filled(days=2)
        for n, name in enumerate((MARKS["address"], OTHER, OTHER.strip("."), f"/Users/{MARKS['config']}/x", "gemini-4-" + GOOGLE)):
            mac.ask(f"{TASK} {MARKS['title']}", NOON - n * HOUR - 60, model=name)
            mac.ask(f"{TASK} 审查 {MARKS['its title']}", NOON - n * HOUR - 60, account=(GOOGLE, SECOND_GOOGLE)[n % 2], speed=name)
        mac.ask("a walk", NOON - 8 * HOUR, account=HOME)
        report = self.same(mac)
        self.assertIn("other", [one["model"] for one in report["models"]])
        file, text = self.said(mac)
        self.assertIn(IDENT.format(10), text)  # so it is looked for in the right place
        for word in (*MARKS.values(), "@", "someone", "example", "/Users", ".claude", OTHER, OTHER.strip("."), "antigravity", TASK, "A03",
                     "Koine", "koine", "Kalyx", "a walk", "审查", "\\u5ba1", str(mac.base), "msg_"):
            with self.subTest(word):
                self.assertNotIn(word, text)
                self.assertTrue(len(word) == 1 or word not in file)  # one sign may stand for a number there

    def test_a_name_that_must_not_be_there_any_more(self):
        """Once the config has a directory that is called like a model, what was kept with that name is taken out."""
        name = "claude-me-163-com"
        mac = self.filled(days=1)
        mac.ask(LEAD, NOON - 60, model=name)
        self.same(mac)
        self.assertIn(name, self.said(mac)[1])
        (piece,), = self.looked(mac, "SELECT piece FROM pieces WHERE hour = ?", (NOON - 60) // HOUR * HOUR * 1000)
        self.assertIn(piece[8:40], self.file(mac).read_bytes())
        accounts = [{"name": ONE, "dir": str(mac.home / HOME)}, {"name": TWO, "dir": str(mac.home / f".{name}")}]
        self.assertNotIn(name, [one["model"] for one in self.same(mac, accounts=accounts)["models"]])
        self.assertFalse([True for text in self.said(mac) if name in text])
        self.assertNotIn(piece[8:40], self.file(mac).read_bytes())  # nor is it left where it was

    def test_only_its_owner_can_read_it(self):
        """The journal beside it too, while there is one, whatever the umask."""
        mac, modes = self.filled(days=1), {}
        state = Path(mac.given["state"])
        real = T.kept.Copy.put

        def put(*args):
            done = real(*args)
            modes.update({file.name: file.stat().st_mode & 0o777 for file in state.iterdir()})
            return done

        before = os.umask(0)
        self.addCleanup(os.umask, before)
        with mock.patch.object(T.kept.Copy, "put", put), mock.patch.object(T.kept, "SAVE", 9):
            mac.report()
            self.assertEqual(modes, {T.kept.NAME: 0o600, f"{T.kept.NAME}-journal": 0o600})
            self.file(mac).chmod(0o644)
            mac.report()
        self.assertEqual({file.name: file.stat().st_mode & 0o777 for file in state.iterdir()}, {T.kept.NAME: 0o600})

    def test_nothing_of_it_is_printed_or_logged(self):
        """A bug in it is told of by its place alone."""
        mac = self.filled(days=1)
        mac.write()
        with tempfile.TemporaryFile("w+") as err, contextlib.redirect_stderr(err), \
                mock.patch.object(T.kept.Requests, "read", side_effect=KeyError(MARKS["title"])):
            self.assertEqual(T.main(["--config", str(mac.config)], mac.repo, None, lambda: "t", mac.now), T.collector.BROKEN)
            err.seek(0)
            self.assertRegex(err.read(), r"^\S+ failed: KeyError at [a-z]+\.py:[0-9]+\n$")


if __name__ == "__main__":
    unittest.main()
