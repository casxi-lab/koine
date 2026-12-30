"""The sessions of Antigravity as the collector tells of them (atlas_sessions/tasks.py; koine/0.4/A03/T05 D2 to D5): what each
does and since when, which are told of, what is said when the App does not say, how often it is asked, and what stays on this
Mac. The App is the made-up one of test_agy_session.py. All data is invented."""

import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from atlas_antigravity.app import App, AppError
from atlas_server import sessions as S
from atlas_sessions import collector as C
from atlas_sessions import tasks as T
from atlas_sessions.tally import whose_antigravity

from .test_agy_session import ADDRESS, IDENT, IDLE, RUNS, TOKEN, FakeApp
from .test_sessions_server import AT, REPORT, Clock, encoded

FIRST, SECOND = "Antigravity 1", "Antigravity 2"
ACCOUNTS = {FIRST: f"antigravity/{ADDRESS}", SECOND: "antigravity/other@mail.example.net"}
NOON = 1798200000  # 2026-12-25T12:00:00Z
TASK = "Koine 0.4 A03/T05"
MODIFIED, BEGUN = "2026-12-25T11:40:00.123456Z", "2026-12-25T11:50:00Z"


class SaidApp(FakeApp):
    """With the calls the collector makes, and the index whose times it looks at."""

    def __init__(self, home):
        super().__init__(home)
        self.valid, self.address = True, ADDRESS
        self.touches = 0
        self.touch()

    def touch(self):
        self.touches += 1
        (self.home / T.INDEX).write_text("x" * self.touches)

    def add(self, n, title, state=None, **more):
        self.touch()
        return super().add(n, title, state, **more)

    def change(self, n, **more):
        self.touch()
        vars(self.conversations[IDENT.format(n)]).update(more)

    def answer(self, method, body):
        if method == "GetAuthStatus":
            return 200, {"authResult": {"hasValidAuth": self.valid}}
        if method == "GetUserStatus":
            return 200, {"userStatus": {"email": self.address, "name": "Someone"}}
        code, said = super().answer(method, body)
        if method == "GetAllCascadeTrajectories":
            for ident, one in said["trajectorySummaries"].items():
                of = self.conversations[ident]
                one |= {"lastModifiedTime": MODIFIED, "summary": "what it talks about", "workspaces": [
                    {"workspaceFolderAbsoluteUri": f"file://{self.home}/a-folder"}], "annotations": {
                    **({"title": of.title} if of.title else {}), **({"archived": True} if of.archived else {})}}
                for step in one.get("waitingSteps", ()):
                    step["step"]["metadata"] = {"createdAt": BEGUN}
        return code, said


class Case(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.home = Path(folder.name)
        self.app = SaidApp(self.home / "antigravity")
        self.addCleanup(self.app.close)
        self.now, self.clock = Clock(NOON), Clock(1000)
        config = C.Config("https://atlas.example.org", self.home, "/bin/claude", {}, None, None, ACCOUNTS)
        self.tasks = T.Tasks(ACCOUNTS, C.whose_antigravity(config), self.now, self.clock, App(self.app.home, timeout=2))

    def go(self, seconds):
        for _ in range(seconds):
            self.clock.t += 1
            self.now.t += 1
            self.tasks.look()

    def said(self):
        """What a report has of them, which the server takes."""
        self.go(T.GAP)
        said = self.tasks.said
        report = {**REPORT, "antigravity": [{**REPORT["antigravity"][0], "name": name} for name in ACCOUNTS], "tasks": said}
        self.assertEqual(S.parse(encoded(report))["tasks"], said)
        return said

    def one(self):
        [session] = self.said()["sessions"]
        return session

    def asked(self):
        """The calls since the last time."""
        calls, self.app.calls = [method for method, _ in self.app.calls], []
        return calls


class What(Case):
    def test_whose_and_which(self):
        for n, (title, state) in enumerate((
                (TASK, IDLE), ("Koine 0.4", IDLE), (f"{TASK} 审查 第 1 轮", RUNS), (f"{TASK} 审查 第 2 轮", IDLE),
                ("Krepi 0.1 F04/T00 试跑", RUNS), ("Krepi 0.1 F04/T00 写作", IDLE), ("my notes", RUNS),
                ("审查 krepi 的一页", RUNS), ("写 kamp 的周报", RUNS)), 1):
            self.app.add(n, title, state)
        self.app.add(10, "Kyto 0.2", archived=True)
        self.app.add(11, None, RUNS)  # a worker of another session
        said = self.said()
        self.assertEqual([(s["project"], s["task"], s["role"], s["status"]) for s in said["sessions"]], [
            ("koine", "koine/0.4/A03/T05", "review", "busy"), ("krepi", "krepi/0.1/F04/T00", "other", "busy"),
            ("krepi", None, "review", "busy"), ("kamp", None, "other", "busy"),
            ("koine", "koine/0.4/A03/T05", "task", "idle"), ("koine", None, "lead", "idle")])
        self.assertEqual((said["read"], said["readAt"], said["account"], said["left"]), ("ok", None, FIRST, 0))

    def test_what_it_does_and_since_when(self):
        self.app.add(1, TASK)
        base = {"project": "koine", "task": "koine/0.4/A03/T05", "role": "task"}
        idle = {**base, "status": "idle", "waitingFor": None, "since": "2026-12-25T11:40:00Z"}
        self.assertEqual(self.one(), idle)
        self.app.change(1, state=RUNS)
        busy = self.one()
        self.assertEqual({**busy, "since": None}, {**base, "status": "busy", "waitingFor": None, "since": None})
        self.assertRegex(busy["since"], "^2026-12-25T12:00:0[1-9]Z$")
        self.app.change(1)
        self.go(30)
        self.assertEqual(self.one(), busy)
        for kind, what in (("askQuestion", "input"), ("permission", "permission"), ("runCommand", "permission"),
                           ("newKind", "other"), ("?", "other")):
            self.app.change(1, waits=kind)
            self.assertEqual(self.one(), {**base, "status": "waiting", "waitingFor": what, "since": BEGUN}, kind)
        self.app.change(1, waits=None, state=IDLE, behind=True)  # only a command of its own still runs
        self.assertEqual(self.one()["status"], "busy")
        self.app.change(1, behind=False)
        self.assertEqual(self.one(), idle)
        self.app.change(1, state="CASCADE_RUN_STATUS_NEW")
        self.assertEqual(self.one(), {**base, "status": "unknown", "waitingFor": None, "since": None})

    def test_what_the_table_of_the_config_says(self):
        self.app.add(1, "an old one", RUNS)
        self.app.add(2, "another", RUNS)
        self.app.add(3, TASK)
        listed = {IDENT.format(1): ("koine", "koine/0.4/A03/Q05"), IDENT.format(2): ("krepi", "krepi/0.1/F04/T00")}
        self.tasks.whose = lambda ident, title: whose_antigravity(ident, title, listed)[0]
        self.assertEqual([(s["task"], s["role"]) for s in self.said()["sessions"]],  # the server takes no task that is no T
                         [(None, "review"), ("krepi/0.1/F04/T00", "review"), ("koine/0.4/A03/T05", "task")])

    def test_several_steps_wait(self):
        self.app.add(1, TASK, RUNS, waits="permission")
        given = self.app.answer

        def answer(method, body):
            code, said = given(method, body)
            for one in said.get("trajectorySummaries", {}).values():
                one["waitingSteps"] += [{"step": {"requestedInteraction": {"permission": {}}, "metadata": {"createdAt": at}}}
                                        for at in ("2026-12-25T11:45:00Z", "2026-12-25T11:55:00Z")]
            return code, said
        self.app.answer = answer
        self.assertEqual(self.one()["since"], "2026-12-25T11:45:00Z")

    def test_no_conversation_at_all(self):
        self.app.answer = lambda method, body: (200, {}) if method == "GetAllCascadeTrajectories" else (
            SaidApp.answer(self.app, method, body))
        self.assertEqual((self.said()["read"], self.tasks.why), ("ok", None))

    def test_at_work_before_it_was_first_seen(self):
        self.app.add(1, TASK, RUNS)
        self.assertIsNone(self.one()["since"])
        self.go(100)
        self.assertIsNone(self.one()["since"])

    def test_more_than_there_is_room_for(self):
        for n in range(45):
            self.app.add(n, "Koine 0.4 A03/T05")
        self.app.add(44, "Koine 0.4 A03/T04", RUNS)
        self.app.add(43, "Koine 0.4 A03/T03", RUNS, waits="permission")
        said = self.said()
        self.assertEqual([s["status"] for s in said["sessions"][:3]], ["waiting", "busy", "idle"])
        self.assertEqual((len(said["sessions"]), said["left"]), (40, 5))


class WhyNot(Case):
    """D4: from at work to each of the three."""

    def setUp(self):
        super().setUp()
        self.app.add(1, TASK, RUNS)
        self.assertEqual(self.one()["status"], "busy")

    def gone(self, kind):
        self.go(T.ALIVE)
        said = self.tasks.said
        self.assertEqual({**said, "readAt": None}, {"read": kind, "readAt": None, "account": None, "sessions": [], "left": 0})
        self.assertRegex(said["readAt"], "^2026-12-25T12:0[0-9]:[0-5][0-9]Z$")
        S.parse(encoded({**REPORT, "tasks": said}))
        self.assertNotIn(TOKEN, self.tasks.why)

    def test_closed(self):
        self.app.change(1, state=IDLE)
        self.one()
        self.app.change(1, state=RUNS)
        self.assertIsNotNone(self.one()["since"])  # seen when it began
        (self.app.home / "daemon" / "hub_1.json").unlink()
        self.gone("closed")
        self.app.hub()
        self.go(T.ALIVE)
        self.assertEqual((self.one()["status"], self.tasks.why), ("busy", None))
        self.assertIsNone(self.one()["since"])  # it may have stopped in between

    def test_signed_out(self):
        self.app.valid = False
        self.gone("signed-out")
        self.app.valid, self.app.address = True, ""
        self.gone("signed-out")

    def test_not_to_be_read(self):
        self.app.status = 500
        self.gone("unreadable")
        self.app.status = 200
        self.app.answer = lambda method, body: (200, {"authResult": []})
        self.gone("unreadable")

    def test_an_answer_that_ends_in_the_middle(self):
        self.app.cut = True
        self.gone("unreadable")
        self.app.status = 404
        self.gone("unreadable")

    def test_an_app_that_has_changed(self):
        """What this program looks for is not where it was: that is not a day without sessions."""
        def renamed(said):
            return {"summaries": said["trajectorySummaries"]}

        def moved(said):
            return {"trajectorySummaries": {ident: {**one, "annotations": {}, "title": one["annotations"]["title"]}
                                            for ident, one in said["trajectorySummaries"].items()}}
        for change in (renamed, moved):
            self.app.answer = lambda method, body: (200, change(SaidApp.answer(self.app, method, body)[1])
                                                    if method == "GetAllCascadeTrajectories" else
                                                    SaidApp.answer(self.app, method, body)[1])
            self.go(T.EVERY)
            self.gone("unreadable")
            self.app.answer = lambda method, body: SaidApp.answer(self.app, method, body)
            self.go(T.ALIVE)
            self.assertEqual(self.one()["status"], "busy")

    def test_what_the_server_would_refuse(self):
        self.tasks.accounts = {ADDRESS: "Antigravity 9"}
        self.go(T.EVERY)
        self.assertEqual((self.tasks.said["read"], self.tasks.said["sessions"]), ("unreadable", []))
        self.assertEqual(self.tasks.why, "what is made of the App's answer cannot be reported: tasks.account is not an "
                                         "Antigravity account's name")

    def test_never_read(self):
        self.app.status = 500
        tasks = T.Tasks(ACCOUNTS, lambda ident, title: None, self.now, self.clock, App(self.app.home))
        self.assertEqual(tasks.said["read"], "unreadable")
        tasks.look()
        self.assertEqual((tasks.said["read"], tasks.said["readAt"]), ("unreadable", None))

    def test_a_tally_that_cannot_be_read(self):
        with mock.patch.dict(sys.modules, {"atlas_sessions.tally": None}):
            tasks = T.Tasks(ACCOUNTS, C.whose_antigravity(None), self.now, self.clock, App(self.app.home))
        tasks.look()
        self.assertEqual((tasks.said["read"], tasks.why),
                         ("unreadable", "the rule that reads a title cannot be loaded"))

    def test_another_account(self):
        self.app.address = "Other@mail.example.net"
        self.go(T.ALIVE)
        self.assertEqual(self.said()["account"], SECOND)
        self.app.address = "third@mail.example.net"  # which the config does not name
        self.go(T.ALIVE)
        self.assertIsNone(self.said()["account"])
        self.app.status = 500
        self.go(T.ALIVE)
        self.assertEqual(self.tasks.said["read"], "unreadable")
        self.app.status = 200
        self.go(T.ALIVE)
        self.assertEqual(self.tasks.said["read"], "ok")


class HowOften(Case):
    def test_nothing_changes(self):
        self.app.add(1, TASK)
        self.said()
        self.asked()
        self.go(60)
        calls = self.asked()
        self.assertLessEqual(calls.count("GetAllCascadeTrajectories"), 1)
        self.assertEqual(calls.count("GetAuthStatus"), 60 // T.ALIVE)

    def test_the_second_file_of_the_index(self):
        self.app.add(1, TASK)
        self.said()
        vars(self.app.conversations[IDENT.format(1)])["state"] = RUNS
        (self.app.home / f"{T.INDEX}-wal").write_text("x")
        self.go(1)
        self.assertEqual(self.tasks.said["sessions"][0]["status"], "busy")

    def test_while_it_cannot_be_read(self):
        for change in ({"status": 500}, {"status": 200, "valid": False}):
            vars(self.app).update(change)
            self.go(T.ALIVE)
            self.asked()
            self.go(60)
            self.assertLessEqual(self.asked().count("GetAuthStatus"), 60 // T.ALIVE, change)
            for _ in range(60):
                self.app.touch()
                self.go(1)
            self.assertLessEqual(self.asked().count("GetAuthStatus"), 60 // T.GAP, change)

    def test_a_slow_app_takes_a_small_share_of_the_time(self):
        self.app.add(1, TASK)
        given, spent = self.tasks.app.call, []

        def call(*args):
            self.clock.t += 0.2
            spent.append(0.2)
            return given(*args)
        self.tasks.app.call = call
        begun = self.clock.t
        while self.clock.t < begun + 600:
            self.app.touch()
            self.go(1)
        self.assertEqual(self.tasks.said["read"], "ok")
        self.assertLessEqual(sum(spent), 600 * T.SHARE + 1)
        self.assertGreater(sum(spent), 10)

    def test_something_changes_each_second(self):
        self.app.add(1, TASK, RUNS)
        self.said()
        self.asked()
        for _ in range(60):
            self.app.change(1)
            self.go(1)
        self.assertLessEqual(self.asked().count("GetAllCascadeTrajectories"), 60 // T.GAP)

    def test_when_the_mac_is_short_of_memory(self):
        self.app.add(1, TASK)
        self.said()
        self.asked()
        for _ in range(60):
            self.app.change(1)
            self.clock.t += 1
            self.tasks.look(slow=True)
        self.assertLessEqual(len(self.asked()), 3)

    def test_an_app_that_does_not_answer_in_time_is_left_alone(self):
        self.go(1)
        calls = []

        def call(*args):
            calls.append(args)
            self.clock.t += T.LIMIT
            raise AppError("unreadable", "the Antigravity App does not answer (TimeoutError)")
        self.tasks.app.call = call
        self.go(T.ALIVE)
        self.assertEqual((len(calls), self.tasks.said["read"]), (1, "unreadable"))
        rest = round(T.LIMIT / T.SHARE)
        self.go(rest - 5)
        self.assertEqual(len(calls), 1)
        self.go(10)
        self.assertEqual(len(calls), 2)


class Sent(Case):
    def collector(self, replies=(200,)):
        config = C.Config("https://atlas.example.org", self.home, "/bin/claude", {"账号 1": str(self.home / ".claude")}, None,
                          None, ACCOUNTS)
        (self.home / ".claude").mkdir()
        self.sent, self.logs, self.replies = [], [], [*replies]

        def put(url, token, body):
            self.sent.append((self.clock.t, json.loads(body), body.decode()))
            return self.replies.pop(0) if len(self.replies) > 1 else self.replies[0]

        self.c = C.Collector(config, run=lambda args, timeout, env=None: (0, "[]" if args[0] == "/bin/claude" else "2\n", 0),
                             put=put, token=lambda: "upload", now=self.now, clock=self.clock, log=self.logs.append,
                             app=App(self.app.home))

    def steps(self, seconds):
        for _ in range(seconds):
            self.c.step()
            self.clock.t += 1
            self.now.t += 1

    def test_what_never_leaves_the_mac(self):
        for n, title in enumerate((f"{TASK} 审查 Umbrella", "Koine 0.4", "Umbrella notes"), 1):
            self.app.add(n, title, RUNS)
        self.collector()
        self.steps(10)
        self.app.status = 500
        self.steps(10)
        (self.app.home / "daemon" / "hub_1.json").unlink()
        self.steps(10)
        self.assertEqual({report["tasks"]["read"] for _, report, _ in self.sent}, {"ok", "unreadable", "closed"})
        said = "\n".join([*(body for *_, body in self.sent), *self.logs])
        for word in ("Umbrella", "审查", "a-folder", TOKEN, ADDRESS, ADDRESS.partition("@")[0], "Someone", IDENT.format(1), IDENT.format(1)[:8],
                     str(self.home), "what it talks about"):
            self.assertNotIn(word, said, word)

    def test_an_app_that_ends_does_not_stop_the_rest(self):
        self.app.add(1, TASK)
        self.collector()
        self.steps(5)
        self.app.cut = True
        self.steps(40)
        report = self.sent[-1][1]
        self.assertEqual((report["tasks"]["read"], report["accounts"][0]["read"]), ("unreadable", "ok"))

    def test_when_the_mac_is_short_of_memory(self):
        self.app.add(1, TASK)
        self.collector()
        self.steps(5)
        self.asked()
        for _ in range(60):
            self.c.slow = True
            self.app.change(1)
            self.steps(1)
        self.assertLessEqual(self.asked().count("GetAllCascadeTrajectories"), 2)

    def test_what_says_nothing_new_is_not_sent(self):
        self.app.add(1, TASK)
        self.collector()
        self.steps(10)
        self.sent.clear()
        for _ in range(29):  # the index changes, and nothing of what is told
            self.app.touch()
            self.steps(1)
        self.assertLessEqual(len(self.sent), 1)

    def test_a_change_is_sent_soon(self):
        self.app.add(1, TASK)
        self.collector()
        self.steps(10)
        self.sent.clear()
        begun = self.clock.t
        self.app.change(1, state=RUNS)
        self.steps(5)
        at, report, _ = self.sent[0]
        self.assertEqual(report["tasks"]["sessions"][0]["status"], "busy")
        self.assertLessEqual(at - begun, T.GAP)

    def test_a_server_that_knows_the_version_before(self):
        self.app.add(1, TASK)
        self.collector([400, 200])
        self.steps(3)
        (first, new, _), (second, old, _) = self.sent[:2]
        self.assertEqual((new["v"], old["v"], first), (4, 3, second))  # at once
        self.assertNotIn("tasks", old)
        S.parse(encoded(old))
        self.assertEqual(len([line for line in self.logs if "version 4" in line]), 1)
        self.steps(C.OLDER - 10)
        self.assertEqual({report["v"] for _, report, _ in self.sent[1:]}, {3})
        self.steps(60)
        self.assertEqual(self.sent[-1][1]["v"], 4)
        self.assertIn("version 4 of the report: works again", self.logs)

    def test_a_server_that_refuses_both(self):
        self.collector([400])
        self.steps(4)
        self.assertEqual([report["v"] for _, report, _ in self.sent], [4, 3])
        self.assertEqual([line for line in self.logs if "400" in line], ["the upload: the server answers 400"])
        self.replies = [200]  # what it refused is gone: its version was not the reason
        self.sent.clear()
        self.steps(60)
        self.assertEqual({report["v"] for _, report, _ in self.sent}, {4})

    def test_no_account_of_antigravity_in_the_config(self):
        self.collector()
        config = self.c.config._replace(antigravity={})
        c = C.Collector(config, run=self.c.run, put=self.c.put, token=self.c.token, now=self.now, clock=self.clock)
        c.read_all()
        self.assertIsNone(c.report()["tasks"])
        self.assertEqual(self.asked(), [])


if __name__ == "__main__":
    unittest.main()
