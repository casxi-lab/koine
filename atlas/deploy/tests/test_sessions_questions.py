"""The questions of the sessions, from the file the hook leaves to the report (atlas_sessions/asked.py,
koine/0.4/A03/T00 D4): what is taken of it and hidden in it, how long it stands, and that a file of any other content
does no harm. The hook itself is in test_ask_hook.py. All data is invented; nothing sleeps."""

import json
import os
import unittest
from unittest import mock

from atlas_server import sessions as S
from atlas_sessions import asked as A
from atlas_sessions import collector as C

from .test_ask_hook import ASKED
from .test_sessions_collector import IDENT, NOON, ONE, OTHER, TWO, Case, listed, pull

WAITING = {"status": "waiting", "state": "blocked", "waitingFor": "input needed"}
FORM = {"session": "0a1b2c31", "items": [
    {"question": "用哪一种？", "multi": False,
     "options": [{"label": "甲", "description": "快"}, {"label": "乙", "description": ""}]}]}


class Questions(Case):
    def setUp(self):
        self.m = self.machine().settled()
        self.folder = self.m.config.state / A.FOLDER
        self.folder.mkdir(parents=True)
        self.m.config.state.chmod(0o700)
        self.files = 0

    def ask(self, n=1, name=None, text=None, questions=None, **more):
        """The hook has left a file, now; `questions`: other ones than ASKED's."""
        self.files += 1
        file = self.folder / (name or f"asked.{self.files}.json")
        given = {**ASKED, "session_id": IDENT.format(n), "cwd": "/Users/tester/secret", **more}
        if questions is not None:
            given["tool_input"] = {"questions": questions}
        file.write_text(json.dumps(given) if text is None else text)
        os.utime(file, ns=(0, int(self.m.now.t * 10**9)))
        return file

    def waits(self, account=ONE, n=1, **more):
        self.m.answers[account] = self.m.list(listed(n, **{**WAITING, **more}))
        self.m.touch(account)

    def last(self):
        return self.m.sent[-1][1]["questions"]

    def test_from_the_question_to_the_answer(self):
        m, asked = self.m, self.ask()
        at = m.clock.t
        self.waits()
        m.go(2)
        self.assertEqual(self.last(), [{**FORM, "at": "2026-12-25T12:00:05Z"}])
        self.assertEqual(m.sent[-1][0], at)  # with the state that says the session waits
        S.parse(m.sent[-1][2])
        m.go(3600)  # it stands as long as the session waits
        self.assertEqual((len(self.last()), asked.exists()), (1, True))
        m.answers[ONE] = m.list(listed(1))
        m.touch(ONE)
        m.go(5)
        self.assertEqual((self.last(), asked.exists(), m.logs), ([], False, []))

    def test_a_session_that_is_not_said_to_wait_yet(self):
        m, asked = self.m, self.ask()
        m.touch(ONE)  # read at once, and still at work
        m.go(3)
        self.assertEqual((self.last(), asked.exists()), ([], True))
        self.waits()
        m.go(5)
        self.assertEqual(len(self.last()), 1)

    def test_answered_before_it_was_seen(self):
        asked = self.ask()
        for _ in range(14):  # it may take the session as long to stand at the question
            self.m.touch(ONE)
            self.m.go(1)
        self.assertEqual((self.last(), asked.exists()), ([], True))
        self.m.go(61)
        self.assertEqual((self.last(), asked.exists()), ([], False))

    def test_not_while_it_waits_for_something_else(self):
        m, asked = self.m, self.ask()
        for waits, stands in (("permission prompt", 0), ("input needed", 1), ("dialog open", 0), ("sandbox request", 0),
                              ("worker request", 0), ("a new one", 0), ("input needed", 1)):
            self.waits(waitingFor=waits)
            m.go(5)
            self.assertEqual((len(self.last()), asked.exists()), (stands, True), waits)

    def test_each_file_is_read_once(self):
        m, asked = self.m, self.ask()
        self.waits()
        with mock.patch.object(A, "question", side_effect=A.question) as question:
            m.go(100)
            self.assertEqual((question.call_count, len(self.last())), (1, 1))
            asked.unlink()
            m.go(2)
        self.assertEqual((self.last(), m.collector._asked), ([], {}))

    def test_answered_and_waiting_for_something_else_at_once(self):
        m, asked = self.m, self.ask()
        start = m.now.t
        for late, stands in ((1, True), (15, True), (None, True), (17, False)):  # None: the file does not say it
            m.file(statusUpdatedAt=late and int((start + late) * 1000))
            self.waits()
            m.go(20)
            self.assertEqual((len(self.last()), asked.exists()), (stands, stands), late)

    def test_since_when_another_session_of_the_account_waits_does_not_count(self):
        m = self.m
        m.answers[ONE] = m.list(listed(2, **WAITING), listed(1, **WAITING))
        for late, other, stands in ((1, 60, True), (60, 1, False)):
            asked = self.ask()
            for n, seconds in ((1, late), (2, other)):
                m.file(pid=4200 + n, sessionId=IDENT.format(n), statusUpdatedAt=int((m.now.t + seconds) * 1000))
            m.pass_time(70)
            m.touch(ONE)
            m.go(5)
            self.assertEqual((len(self.last()), asked.exists()), (stands, stands))

    def test_the_newest_of_a_session_and_each_session_s_own(self):
        m, first = self.m, self.ask()
        m.go(1)
        self.ask(2, questions=[{"question": "二", "options": []}])
        m.go(1)
        self.ask(questions=[{"question": "三", "options": []}])
        self.waits()
        self.waits(TWO, 2)
        m.go(8)
        self.assertEqual([(q["session"], q["items"][0]["question"]) for q in self.last()],
                         [("0a1b2c32", "二"), ("0a1b2c31", "三")])  # the longest asked first
        self.assertFalse(first.exists())

    def test_a_session_of_no_account(self):
        m, asked = self.m, self.ask(7)
        m.answers[TWO] = (1, "", 0)
        m.go(130)
        self.assertTrue(asked.exists())  # it may be one of the account that cannot be read
        later = self.ask(7)
        for _ in range(A.DAY // 50):
            m.pass_time(50)
            m.collector.read_questions()
        self.assertEqual((asked.exists(), later.exists()), (False, True))  # but not for ever
        m.answers[TWO] = m.list()
        m.go(80)
        self.assertFalse(later.exists())
        self.assertEqual(self.last(), [])

    def test_one_that_has_stood_for_more_than_a_day(self):
        def failed():
            m.answers[TWO] = 1, "", 0
            m.go(70)
            self.assertEqual(self.last(), [])

        def slept():
            m.pass_time(2 * A.DAY)
            failed()

        m, asked = self.m, self.ask(2)
        self.waits(TWO, 2)
        for happens in (failed, m.start, slept):
            for _ in range(A.DAY // 50 + 20):
                m.pass_time(49)
                m.go(1)
            happens()
            self.waits(TWO, 2)
            m.go(70)
            self.assertEqual((len(self.last()), asked.exists()), (1, True), happens)

    def test_a_file_that_holds_no_question(self):
        self.waits()
        whole = json.dumps(ASKED)
        good = ASKED["tool_input"]["questions"][0]
        for text in ("", whole[:-9], "[]", "null", "\xff", "{}", '{"session_id": "x"}', '{"session_id": 7}', *(
                json.dumps({**ASKED, "session_id": IDENT.format(1), "tool_input": given}) for given in (
                    None, [], {}, {"questions": None}, {"questions": []}, {"questions": [good] * 5}, {"questions": [7]},
                    {"questions": [{**good, "question": None}]}, {"questions": [{**good, "question": 7}]},
                    {"questions": [{**good, "options": None}]},
                    {"questions": [{**good, "options": good["options"] * 5}]},
                    {"questions": [{**good, "options": [{}]}]}))):
            with self.subTest(text[:90]):
                self.m.logs.clear()
                asked = self.ask(text=text)
                self.m.go(2)
                self.assertEqual((self.last(), asked.exists()), ([], False))
                self.assertEqual(self.m.logs, ["the questions: a file of the hook holds no question",
                                               "the questions: works again"])

    def test_a_file_the_hook_did_not_finish(self):
        half = self.ask(name=".asked.Ab12Cd34")
        self.waits()
        self.m.go(60)
        self.assertEqual((self.last(), half.exists()), ([], True))
        self.m.go(2)
        self.assertEqual((half.exists(), self.m.logs), (False, []))

    def test_what_is_hidden_and_cut(self):
        private = f"tester@example.org {self.m.dirs[TWO]} tester\n{self.m.home}/x"
        self.ask(questions=[{"question": private + "问" * 2000, "header": private, "multiSelect": True, "preview": "x",
                             "options": [{"label": private, "description": private, "preview": "secret"}]}])
        self.waits()
        self.m.go(2)
        (item,) = self.last()[0]["items"]
        hidden = "<邮箱> <账号目录> <用户>"
        self.assertEqual((item["multi"], item["options"]),
                         (True, [{"label": f"{hidden} ~/x", "description": f"{hidden}\n~/x"}]))
        self.assertEqual(item["question"], f"{hidden}\n~/x{'问' * 2000}"[:1999] + "…")
        for word in ("tester", OTHER, "@", "/Users", "secret", "preview", IDENT.format(1), "transcript"):
            self.assertNotIn(word, self.m.sent[-1][2].decode())

    def test_more_than_the_server_takes(self):
        # As much as the hook lets through in one file, nearly.
        long = {"question": "问" * 2000, "header": "头" * 40,
                "options": [{"label": "选" * 200, "description": "述" * 1000}] * 8}
        self.m.answers[ONE] = self.m.list(*(
            listed(n, sessionId=f"0a1b2c{n:02x}-0", name="名" * 80, **WAITING) for n in range(199)))  # and one of TWO
        many = [pull("krepi", 9_999_900 + k) for k in range(40)]
        for n in range(199):
            self.ask(questions=[long], session_id=f"0a1b2c{n:02x}-0")
            self.m.job(*many, ident=f"0a1b2c{n:02x}-0")
        self.m.touch(ONE)
        self.m.go(5)
        self.assertEqual(len(self.last()), 3)
        # There is no room for the pull requests beside them: then none is known, and the rest is taken as ever.
        self.assertEqual([s["pulls"] for s in S.parse(self.m.sent[-1][2])["sessions"]], [None] * 200)
        self.assertLessEqual(len(self.m.sent[-1][2]), S.MAX_BODY)
        self.assertEqual(self.m.logs, ["the questions: too many questions, the rest left out",
                                       "the pull requests: the report has no room for them, all left out"])
        for file in self.folder.iterdir():
            file.unlink()
        for n in range(21):
            self.ask(session_id=f"0a1b2c{n:02x}-0")
        self.m.go(2)
        self.assertEqual(len(self.last()), 20)
        self.assertEqual({len(s["pulls"]) for s in self.m.sent[-1][1]["sessions"] if s["account"] == ONE}, {40})
        self.assertLessEqual(len(self.m.sent[-1][2]), S.MAX_BODY)

    def test_a_session_that_the_report_has_no_room_for(self):
        self.m.answers[ONE] = self.m.list(*(listed(1, sessionId=f"0a1b2c{n:02x}-0", **WAITING) for n in range(201)))
        for n in (0, 200):
            self.ask(session_id=f"0a1b2c{n:02x}-0")
        self.m.touch(ONE)
        self.m.go(2)
        self.assertEqual([q["session"] for q in self.last()], ["0a1b2c00"])
        S.parse(self.m.sent[-1][2])

    def test_without_the_hook_or_the_directory(self):
        self.folder.rmdir()
        self.waits()
        self.m.go(5)
        self.assertEqual((self.last(), self.m.logs), ([], []))
        with C.lock(self.m.config.state):
            self.assertEqual(self.folder.stat().st_mode & 0o777, 0o700)

    def test_a_single_reading_leaves_the_files_to_the_collector_that_runs(self):
        self.waits()
        files = [self.ask(), self.ask(7), self.ask(text="{")]
        self.m.pass_time(100)
        self.assertEqual(len(self.m.report()["questions"]), 1)
        self.assertTrue(all(f.exists() for f in files))


if __name__ == "__main__":
    unittest.main()
