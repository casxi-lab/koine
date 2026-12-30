"""PUT /api/sessions and the topic `sessions` (koine/0.4/A03/T00 D5, koine/0.4/A01/T03 D5 and koine/0.4/A05/T00, DD-608; the
server's side), and koine/0.4/A03/T05 D5: exactly the 73 fields and nothing else, or of an older collector exactly the 61,
the 60 or the 42 there were, each value within its bounds, no value of a refused report in the answer or in the log, and what the pages are told and when. All
data is invented. Nothing sleeps: the clocks stand still until a case moves them."""

import copy
import json
import queue
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace

from atlas_server import live
from atlas_server import sessions as S
from atlas_server.bundle import Refused

from .helpers import COMMIT, ROOT, TOKEN
from .test_server import USER, Servers

# The frozen lists (koine's progress/data/koine-0.4/a05-t00-upload-fields.tsv, and a03-t05-upload-fields.tsv for what is new
# with `v` 4), written out once more: a field added on one side only fails here or in test_sessions_collector.py. First those
# of a report with `v` 1, then those of one with 2 and with 3.
FIELDS_1 = {
    ("report", "v"), ("report", "at"), ("report", "accounts"), ("report", "sessions"), ("report", "heavy"),
    ("report", "questions"),
    ("account", "name"), ("account", "read"), ("account", "week"), ("account", "resets"), ("account", "usageAt"),
    ("account", "usageWhy"),
    ("session", "id"), ("session", "account"), ("session", "name"), ("session", "kind"), ("session", "status"),
    ("session", "state"), ("session", "waitingFor"), ("session", "since"), ("session", "link"),
    ("heavy", "slots"), ("heavy", "short"), ("heavy", "held"), ("heavy.held", "slot"), ("heavy.held", "project"),
    ("heavy.held", "since"), ("heavy", "queue"), ("heavy.queue", "project"), ("heavy.queue", "need"),
    ("heavy.queue", "short"), ("heavy.queue", "since"), ("heavy", "pressure"), ("heavy", "swapMiB"),
    ("question", "session"), ("question", "at"), ("question", "items"),
    ("question.item", "question"), ("question.item", "multi"), ("question.item", "options"),
    ("question.option", "label"), ("question.option", "description"),
}
FIELDS_2 = FIELDS_1 | {
    ("account", "short"), ("account", "lastWeek"), ("account", "lastAt"), ("account", "hours"),
    ("report", "antigravity"),
    ("antigravity", "name"), ("antigravity", "short"), ("antigravity", "at"), ("antigravity", "why"),
    ("antigravity", "lastAt"), ("antigravity", "groups"),
    ("antigravity.group", "id"), ("antigravity.group", "week"), ("antigravity.group", "resets"),
    ("antigravity.group", "five"), ("antigravity.group", "fiveResets"), ("antigravity.group", "lastWeek"),
    ("antigravity.group", "hours"),
}
FIELDS_3 = FIELDS_2 | {("session", "pulls")}
FIELDS = FIELDS_3 | {
    ("report", "tasks"),
    ("tasks", "read"), ("tasks", "readAt"), ("tasks", "account"), ("tasks", "sessions"), ("tasks", "left"),
    ("tasks.session", "project"), ("tasks.session", "task"), ("tasks.session", "role"), ("tasks.session", "status"),
    ("tasks.session", "waitingFor"), ("tasks.session", "since"),
}
SAMPLES = ROOT / "tests" / "fixtures" / "sessions"  # reports of the program itself, on an invented Mac
AT = "2026-12-24T21:00:00Z"
QUESTION = {"session": "0a1b2c3d", "at": AT, "items": [
    {"question": "先做哪一个？\n两个都可以。", "multi": False,
     "options": [{"label": "页面", "description": "先有东西看"}, {"label": "采集", "description": ""}]}]}
HOURS = [None, 98.6, 0, *(n / 2 for n in range(40, 86))]
GROUP = {"id": "gemini", "week": 9.4, "resets": "2026-12-27T09:00Z", "five": 5.1, "fiveResets": "2026-12-25T01:00Z",
         "lastWeek": None, "hours": HOURS}
TASK = {"project": "koine", "task": "koine/0.4/A03/T05", "role": "task", "status": "waiting", "waitingFor": "permission",
        "since": AT}
UNREAD = {"read": "closed", "readAt": AT, "account": None, "sessions": [], "left": 0}
REPORT = {
    "v": 4, "at": AT,
    "accounts": [
        {"name": "账号 1", "short": "alpha", "read": "ok", "week": 42.5, "resets": "2026-12-27T09:00Z", "usageAt": AT,
         "usageWhy": None, "lastWeek": None, "lastAt": None, "hours": HOURS},
        {"name": "账号 2", "short": None, "read": "failed", "week": None, "resets": None, "usageAt": None,
         "usageWhy": "expired", "lastWeek": 68.1, "lastAt": AT, "hours": None}],
    "sessions": [
        {"id": "0a1b2c3d", "account": "账号 1", "name": "Koine 0.4 A03/T00", "kind": "background", "status": "waiting",
         "state": "blocked", "waitingFor": "input", "since": AT, "link": "session_01AbCdEf",
         "pulls": ["koine#2148", "krepi#189"]}],
    "heavy": {"slots": 3, "short": 1, "held": [{"slot": "2", "project": "kalyx", "since": AT}],
              "queue": [{"project": None, "need": 2, "short": True, "since": AT}], "pressure": 2, "swapMiB": 4949},
    "questions": [QUESTION],
    "antigravity": [
        {"name": "Antigravity 1", "short": "north-2", "at": AT, "why": None, "lastAt": None,
         "groups": [GROUP, {**GROUP, "id": "3p", "week": 0, "resets": None, "five": 0, "fiveResets": None}]},
        {"name": "Antigravity 2", "short": None, "at": None, "why": "signed-out", "lastAt": AT, "groups": [
            {"id": "3p", "week": None, "resets": None, "five": None, "fiveResets": None, "lastWeek": 51, "hours": None}]}],
    "tasks": {"read": "ok", "readAt": None, "account": "Antigravity 1", "sessions": [TASK], "left": 0}}
# The same of a collector that knows nothing of the sessions of Antigravity, of one that knows nothing of the pull requests
# either, and of one that knows nothing of the 18 either.
REPORT_3 = {**{key: value for key, value in REPORT.items() if key != "tasks"}, "v": 3}
REPORT_2 = {**REPORT_3, "v": 2, "sessions": [
    {key: value for key, value in session.items() if key != "pulls"} for session in REPORT["sessions"]]}
REPORT_1 = {**{key: value for key, value in REPORT_2.items() if key != "antigravity"}, "v": 1, "accounts": [
    {key: value for key, value in account.items() if ("account", key) in FIELDS_1} for account in REPORT["accounts"]]}
# Where REPORT has an object of each part.
PLACES = {
    "report": (), "tasks": ("tasks",), "tasks.session": ("tasks", "sessions", 0), "antigravity": ("antigravity", 0), "antigravity.group": ("antigravity", 0, "groups", 0),
    "account": ("accounts", 0), "session": ("sessions", 0), "heavy": ("heavy",),
    "heavy.held": ("heavy", "held", 0), "heavy.queue": ("heavy", "queue", 0), "question": ("questions", 0),
    "question.item": ("questions", 0, "items", 0), "question.option": ("questions", 0, "items", 0, "options", 0)}
SECRET = "Umbrella"  # in what is refused, and nowhere else
LEFT_OUT = object()


def changed(part, field, value, report=REPORT):
    """`report` with another value in one field of the object that PLACES names, or without the field (LEFT_OUT)."""
    report = copy.deepcopy(report)
    at = report
    for step in PLACES[part]:
        at = at[step]
    if value is LEFT_OUT:
        del at[field]
    else:
        at[field] = value
    return report


def path_of(part):
    return "report" + "".join(f"[{step}]" if isinstance(step, int) else f".{step}" for step in PLACES[part])


def sessions(count, **fields):
    return [{**REPORT["sessions"][0], "id": f"{n:08x}", **fields} for n in [0x0a1b2c3d, *range(1, count)]]


def texts(most):
    return (7, None, "x" * (most + 1), f"{SECRET} an a.b+c@mail.example.org schicken", f"/Users/{SECRET}/notes",
            f"in /home/{SECRET}", f"{SECRET} \ud800")


# For every field, values it may not have.
TIMES = (None, 0, "2026-12-24", "2026-12-24T21:00Z", "2026-12-24T21:00:00+00:00", "2026-02-30T21:00:00Z",
         "２026-12-24T21:00:00Z")
MINUTES = (AT, 0, "2026-12-27T25:00Z")
ALL_HOURS = ([], HOURS[1:], [*HOURS, 0], {}, 42, *([*HOURS[:-1], odd] for odd in (-1, 1000.1, 42.55, "42", True)))
WEEKS = (-1, 1000.1, 42.55, "42", True)
# The first is an address, the next five as one is written without its signs.
SHORTS = (f"{SECRET}@example.org", f"{SECRET}-example-org", f"{SECRET}_example_net", f"{SECRET} gmail COM", f"x {SECRET}-cc",
          "me", f"{SECRET}.x", f"{SECRET}@x", f"{SECRET}{'x' * 13}", "", f"-{SECRET}", f"{SECRET} ", f"{SECRET}/x",
          f"{SECRET}\n", f"{SECRET}é", f"{SECRET}２", f"账号 {SECRET}", 7, [SECRET])
WRONG = {
    ("report", "v"): (0, 5, "4", True, 4.0, None),
    ("report", "tasks"): ([], 0, "ok", False),
    ("tasks", "read"): ("failed", None, True, SECRET),
    ("tasks", "readAt"): TIMES[1:],
    ("tasks", "account"): ("Antigravity 0", "Antigravity 2x", "账号 1", f"{SECRET}@example.org", 1),
    ("tasks", "sessions"): ({}, None, [TASK] * 41, [[]]),
    ("tasks", "left"): (-1, 10000, 1.0, "1", None, True),
    ("tasks.session", "project"): (SECRET, "Koine", None),
    ("tasks.session", "task"): (SECRET, "koine/0.4", "koine/0.4/A03/T05 审查", "koine/0.4/a03/t05", "koine/0.4/A03/T05\n", 5,
                                "krepi/0.4/A03/T05", None),
    ("tasks.session", "role"): ("main", SECRET, None),
    ("tasks.session", "status"): ("none", SECRET, None),
    ("tasks.session", "waitingFor"): ("sandbox", SECRET, 1, None),
    ("tasks.session", "since"): TIMES[1:],
    ("report", "at"): TIMES,
    ("report", "accounts"): ({}, None, [REPORT["accounts"][0]] * 10, ["账号 1"]),
    ("report", "sessions"): ({}, None, sessions(201), [[]]),
    ("report", "heavy"): ([], 0, "none"),
    ("report", "questions"): ({}, None, [QUESTION] * 21),
    ("account", "name"): ("账号 0", "账号 10", "账号1", SECRET, None),
    ("account", "read"): ("OK", None, True),
    ("account", "short"): SHORTS,
    ("account", "week"): WEEKS,
    ("account", "resets"): MINUTES,
    ("account", "usageAt"): TIMES[1:],
    ("account", "usageWhy"): ("ok", 0, SECRET),
    ("account", "lastWeek"): WEEKS,
    ("account", "lastAt"): TIMES[1:],
    ("account", "hours"): ALL_HOURS,
    ("report", "antigravity"): ({}, None, [REPORT["antigravity"][0]] * 5, ["Antigravity 1"]),
    ("antigravity", "name"): ("Antigravity 0", "Antigravity 5", "Antigravity", "账号 1", f"antigravity/{SECRET}", None),
    ("antigravity", "short"): SHORTS,
    ("antigravity", "at"): TIMES[1:],
    ("antigravity", "why"): ("inactive", "expired", SECRET, 0),
    ("antigravity", "lastAt"): TIMES[1:],
    ("antigravity", "groups"): ({}, None, [GROUP] * 3),
    ("antigravity.group", "id"): (SECRET, "GEMINI", 3, None),
    ("antigravity.group", "week"): WEEKS,
    ("antigravity.group", "resets"): MINUTES,
    ("antigravity.group", "five"): WEEKS,
    ("antigravity.group", "fiveResets"): MINUTES,
    ("antigravity.group", "lastWeek"): WEEKS,
    ("antigravity.group", "hours"): ALL_HOURS,
    ("session", "id"): ("0a1b2c3", "0A1B2C3D", "0a1b2c3d-1111", None, 7),
    ("session", "account"): (SECRET, None),
    ("session", "name"): texts(80),
    ("session", "kind"): ("agent", None),
    ("session", "status"): ("shell", None),
    ("session", "state"): ("gone", False),
    ("session", "waitingFor"): ("permission prompt", 1),
    ("session", "since"): TIMES[1:],
    ("session", "link"): ("https://example.org/session_1", "session_", "session_" + "a" * 57, "session_a/b", 7),
    ("session", "pulls"): ("krepi#189", {}, 7, False, ["krepi#189"] * 41, *([odd] for odd in (
        7, None, ["krepi#189"], {"id": "189"}, "", "krepi", "krepi#", "#189", "189", "krepi#0", "krepi#0189", "krepi#-1",
        "krepi#1.5", "krepi#12345678", "krepi#１８９", "krepi#189\n", " krepi#189", "Krepi#189", "krepi/189",
        "casxi-lab/krepi#189", "https://github.com/casxi-lab/krepi/pull/189", f"{SECRET}#189", f"krepi#189 {SECRET}"))),
    ("heavy", "slots"): (-1, 100, 3.0, "3", None, True),
    ("heavy", "short"): (-1, 100, None, False),
    ("heavy", "held"): ({}, None, REPORT["heavy"]["held"] * 100),
    ("heavy", "queue"): ({}, None, REPORT["heavy"]["queue"] * 100),
    ("heavy", "pressure"): (0, 3, "2"),
    ("heavy", "swapMiB"): (-1, 1.5, "1"),
    ("heavy.held", "slot"): ("", "123", "x1", 2, None),
    ("heavy.held", "project"): (SECRET, "", 1),
    ("heavy.held", "since"): TIMES,
    ("heavy.queue", "project"): (SECRET, "", 1),
    ("heavy.queue", "need"): (0, 100, "1", None),
    ("heavy.queue", "short"): (0, "short", None),
    ("heavy.queue", "since"): TIMES,
    ("question", "session"): ("0a1b2c3", None),
    ("question", "at"): TIMES,
    ("question", "items"): ([], None, QUESTION["items"] * 5),
    ("question.item", "question"): texts(2000),
    ("question.item", "multi"): (0, None, "no"),
    ("question.item", "options"): (None, QUESTION["items"][0]["options"] * 5),
    ("question.option", "label"): texts(200),
    ("question.option", "description"): texts(1000),
}


# Addresses and home directories written in other ways: escaped, in wide or accented letters, with signs that are not
# seen; and in PLAIN what looks like them. The collector's own rules are tried on the same (test_sessions_collector.py).
ADDRESSES = (
    "someone@example.org", "SOMEONE@EXAMPLE.ORG", "请发张三@example.org", "josé@example.org", "jose\u0301@example.org",
    "someone@müller.de", "someone＠example.org", "someone@example．org", "someone@example。org", "someone﹫example.org",
    "ｓｏｍｅｏｎｅ＠ｅｘａｍｐｌｅ．ｏｒｇ", "mailto:someone%40example.org", "someone%2540example%2Eorg", "someone&#64;example.org",
    "someone％40example.org", "someone%EF%BC%A0example.org", "someone%\u200b40example.org",
    r"someone@example\.org", r"someone\@example\\.org", r"someone\u0040example.org", r"someone\x40example\x2eorg",
    "someone[@]example.org", "someone@example[.]org", "someone@example(.)org", "'someone@example.org'", "someone@例子.公司",
    "someone\u20dd@example.org", "someone@example\x1b[0m.org",
    "some\u034fone@\u034fexample.org", "someone@exam\u200bple.org", "o'brien@example.org", "x/someone@example.org/y",
    "someone@example.md", "请发张三@mail.example.md", "请发张三@example.mdx.org")
HOMES = ("/Users/someone", "file:///users/someone/x", "%2FUsers%2Fsomeone%2Fx", "／Users／someone", "/Users//someone",
         "C:\\Users\\someone", "/home/someone", "/Us\u200bers/someone")
PLAIN = ("npm i a@1.2.3, @x/y, /user/a, home/b", "Koine 0.4 A03/T00", "问@小明。他在", "100% 完成，A&B <x>",
         "看 users/list 与 /homepage", "git@v2", "一、二。三", "见 kamp@87dc2ade:AGENTS.md:18", "`koine@0a1b2c3:docs/a.md:7`",
         "合入 koine@0a1b2c3。CI 通过后再合并吗？", "koine@0a1b2c3……然后合并", "git diff koine@main...HEAD",
         "用 react@19。TypeScript 也升",
         "CLAUDE.md 只写 `@AGENTS.md` 一行", "给它加 `@functools.lru_cache` 吗？", "@scope/pkg@1.2.3", "看 (@AGENTS.md)",
         "读@AGENTS.md 后开工", "CLAUDE.md 里写 \"@AGENTS.md\" 一行吗？", "写 '@docs-a.md'。")


def encoded(report):
    return json.dumps(report).encode()


class Form(unittest.TestCase):
    def refusal(self, report):
        with self.assertRaises(Refused) as caught:
            S.parse(report if isinstance(report, bytes) else encoded(report))
        self.assertEqual(caught.exception.status, 400)
        self.assertNotIn(SECRET, str(caught.exception))
        return str(caught.exception)

    def test_the_73_fields_and_no_other(self):
        self.assertEqual((len(FIELDS), len(FIELDS_3), len(FIELDS_2), len(FIELDS_1)), (73, 61, 60, 42))
        older = {f"{part} of v {v}": {f for p, f in fields if p == part} for v, fields, parts in (
            (1, FIELDS_1, ("report", "account")), (2, FIELDS_2, ("report", "session")), (3, FIELDS_3, ("report",))) for part in parts}
        self.assertEqual({part: set(fields) for part, fields in S.PARTS.items()}, older | {
            part: {f for p, f in FIELDS if p == part} for part in PLACES})

    def test_a_report_of_an_older_collector_has_the_42_and_no_other(self):
        self.assertEqual(S.parse(encoded(REPORT_1)), REPORT_1)
        for part, field in sorted(FIELDS_1):
            with self.subTest(part=part, without=field):
                self.assertEqual(self.refusal(changed(part, field, LEFT_OUT, REPORT_1)),
                                 f"{path_of(part)} lacks {field}")
        for part, field in sorted(FIELDS_3 - FIELDS_1):
            if part in ("report", "account"):
                with self.subTest(part=part, field=field):
                    value = REPORT[field] if part == "report" else REPORT["accounts"][0][field]
                    self.assertEqual(self.refusal(changed(part, field, value, REPORT_1)),
                                     f"{path_of(part)} has a key that is not in the list of fields")
        self.assertEqual(self.refusal({**REPORT_1, "v": 2}), "report lacks antigravity")
        self.assertEqual(self.refusal({**REPORT_2, "v": 1}), "report has a key that is not in the list of fields")

    def test_a_report_of_the_collector_before_this_one_has_the_61_and_no_other(self):
        self.assertEqual(S.parse(encoded(REPORT_3)), REPORT_3)
        for part, field in sorted(FIELDS_3):
            with self.subTest(part=part, without=field):
                self.assertEqual(self.refusal(changed(part, field, LEFT_OUT, REPORT_3)),
                                 f"{path_of(part)} lacks {field}")
        for version, report in ((1, REPORT_1), (2, REPORT_2), (3, REPORT_3)):
            for value in (None, REPORT["tasks"]):
                self.assertEqual(self.refusal(changed("report", "tasks", value, report)),
                                 "report has a key that is not in the list of fields", version)
        self.assertEqual(self.refusal({**REPORT_3, "v": 4}), "report lacks tasks")

    def test_what_is_said_of_the_sessions_of_antigravity_holds_together(self):
        self.assertEqual(S.parse(encoded({**REPORT, "tasks": UNREAD}))["tasks"], UNREAD)
        lead = {**TASK, "task": None, "role": "lead", "status": "idle", "waitingFor": None}
        for given in (lead, {**lead, "role": "review", "status": "busy"}, {**TASK, "role": "review"}, {**lead, "role": "other", "status": "busy"},
                      {**lead, "status": "unknown", "since": None}):
            S.parse(encoded(changed("tasks", "sessions", [given] * 40)))
        S.parse(encoded({**REPORT, "antigravity": [], "tasks": UNREAD}))
        S.parse(encoded(changed("tasks", "account", None)))
        for given, says in (
                ({**UNREAD, "sessions": [TASK]}, "report.tasks.sessions is not empty, and they were not read"),
                ({**UNREAD, "left": 1}, "report.tasks.sessions is not empty, and they were not read"),
                ({**UNREAD, "account": "Antigravity 1"}, "report.tasks.account is there, and it was not read"),
                ({**REPORT["tasks"], "readAt": AT}, "report.tasks.readAt is there, and they are read"),
                ({**REPORT["tasks"], "account": "Antigravity 3"}, "report.tasks.account is not among the accounts of Antigravity"),
                *(({**REPORT["tasks"], "sessions": [TASK, {**TASK, **odd}]}, f"report.tasks.sessions[1].{says}") for odd, says in (
                    ({"waitingFor": None}, "waitingFor is there without a wait, or a wait without it"),
                    ({"status": "idle"}, "waitingFor is there without a wait, or a wait without it"),
                    ({"status": "unknown", "waitingFor": None}, "since is there, and what it does is not known"),
                    ({"role": "review", "status": "idle", "waitingFor": None}, "status is of one that is not told of then"),
                    ({"role": "other", "status": "unknown", "waitingFor": None, "since": None},
                     "status is of one that is not told of then"),
                    ({"project": "krepi"}, "task is of another project"),
                    ({"task": None}, "task is not as the role has it"), ({"role": "lead"}, "task is not as the role has it")))):
            with self.subTest(says):
                self.assertEqual(self.refusal({**REPORT, "tasks": given}), says)

    def test_a_report_of_the_collector_before_that_one_has_the_60_and_no_other(self):
        self.assertEqual(S.parse(encoded(REPORT_2)), REPORT_2)
        for part, field in sorted(FIELDS_2):
            with self.subTest(part=part, without=field):
                self.assertEqual(self.refusal(changed(part, field, LEFT_OUT, REPORT_2)),
                                 f"{path_of(part)} lacks {field}")
        # Neither of the older two may have the new one, and the new one is not complete without it.
        more = "report.sessions[0] has a key that is not in the list of fields"
        for version, report in ((1, REPORT_1), (2, REPORT_2)):
            for value in (None, [], ["krepi#189"]):
                self.assertEqual(self.refusal(changed("session", "pulls", value, report)), more, version)
        self.assertEqual(self.refusal({**REPORT_3, "v": 2}), more)
        self.assertEqual(self.refusal({**REPORT_2, "v": 3}), "report.sessions[0] lacks pulls")

    def test_the_reports_of_the_program_itself(self):
        """`report-v1.json` is what the collector printed (`--once`) before koine/0.4/A01/T03, at koine@87c902ee8,
        `report-v2.json` what it printed from then on, at koine@bf1b8f099, and `report-v3.json` that one with what a
        session has more since DD-608, and `report-v4.json` that one with the sessions of Antigravity, all of the same
        invented Mac. The pages are tried on the same four."""
        for version in (1, 2, 3, 4):
            with self.subTest(version):
                body = (SAMPLES / f"report-v{version}.json").read_bytes()
                self.assertEqual(S.parse(body)["v"], version)

    def test_what_is_taken(self):
        self.assertEqual(S.parse(encoded(REPORT)), REPORT)
        for part, field, value in (
                ("report", "heavy", None), ("report", "questions", []), ("report", "sessions", sessions(200)),
                ("account", "week", 0), ("account", "week", 1000), ("session", "name", "x" * 80),
                ("report", "tasks", None), ("tasks", "sessions", []), ("tasks", "left", 9999), ("antigravity", "groups", []), ("account", "hours", [None] * 49),
                ("account", "hours", [1000] * 49), ("account", "hours", None), ("antigravity", "short", None),
                *(("account", "short", text) for text in (
                    None, "a", "7", "north-2", "x" * 20, "a b_c-d", "org-1", "example")),
                ("session", "state", None), ("session", "waitingFor", None), ("session", "since", None),
                ("session", "link", None),
                *(("session", "pulls", pulls) for pulls in (
                    None, [], ["krepi#1"], ["krepi#9999999"] * 40, [f"{project}#1" for project in S.PROJECTS])),
                ("heavy", "pressure", None), ("heavy", "swapMiB", None), ("heavy", "held", []), ("heavy", "queue", []),
                ("heavy.held", "slot", "s1"), ("question.item", "options", []),
                *(("question.item", "question", text) for text in PLAIN)):
            with self.subTest(part=part, field=field):
                S.parse(encoded(changed(part, field, value)))

    def test_one_key_more_or_one_fewer_in_any_object(self):
        for part, field in sorted(FIELDS):
            with self.subTest(part=part, without=field):
                self.assertEqual(self.refusal(changed(part, field, LEFT_OUT)), f"{path_of(part)} lacks {field}")
        for part in PLACES:
            with self.subTest(part=part):
                self.assertEqual(self.refusal(changed(part, f"cwd{SECRET}", SECRET)),
                                 f"{path_of(part)} has a key that is not in the list of fields")

    def test_a_value_out_of_its_bounds(self):
        self.assertEqual(set(WRONG), FIELDS)
        for (part, field), values in WRONG.items():
            for value in values:
                with self.subTest(part=part, field=field, value=repr(value)[:60]):
                    self.assertTrue(self.refusal(changed(part, field, value)).startswith(f"{path_of(part)}.{field}"))

    def test_an_address_or_a_home_said_in_another_way(self):
        for texts_, why in ((ADDRESSES, "holds an e-mail address"), (HOMES, "holds a home directory")):
            for text in texts_:
                with self.subTest(text):
                    self.assertEqual(self.refusal(changed("session", "name", f"a {text} b")),
                                     f"report.sessions[0].name {why}")

    def test_what_one_part_says_of_another(self):
        one, other = REPORT["accounts"]
        self.assertEqual(self.refusal(changed("report", "accounts", [one, other, one])),
                         "report.accounts has an account twice")
        first = REPORT["antigravity"][0]
        self.assertEqual(self.refusal(changed("report", "antigravity", [first, first])),
                         "report.antigravity has an account twice")
        self.assertEqual(self.refusal(changed("antigravity", "groups", [GROUP, GROUP])),
                         "report.antigravity[0].groups has a group twice")
        self.assertEqual(self.refusal(changed("report", "accounts", [other])),
                         "report.sessions[0].account is not among the accounts")
        self.assertEqual(self.refusal(changed("report", "sessions", REPORT["sessions"] * 2)),
                         "report.sessions has a session of one account twice")
        same = [{**REPORT["sessions"][0], "account": account["name"]} for account in (one, other)]
        S.parse(encoded(changed("report", "sessions", same)))
        self.assertEqual(self.refusal(changed("question", "session", "ffffffff")),
                         "report.questions[0].session is not among the sessions")

    def test_a_body_that_is_not_json_or_has_a_key_twice(self):
        whole = encoded(REPORT)
        for body in (b"", b"null"[:3], whole[:-1], whole.replace(b"42.5", b"NaN"), whole.replace(b"42.5", b"Infinity"),
                     whole.replace(b'"v": 4', b'"v": 4, "v": 4'), json.dumps(REPORT).encode("utf-16"),
                     b"[" * 100_000, b'{"' + SECRET.encode()):
            with self.subTest(body[:20]):
                self.assertEqual(self.refusal(body), "the body is not JSON in UTF-8 with each key once")
        self.assertEqual(self.refusal([]), "report is not an object")


class Clock:
    """A clock that stands still until it is moved."""

    def __init__(self, t=0):
        self.t = t

    def __call__(self):
        return self.t


class Served(unittest.TestCase):
    """The two listeners with a hub and the topic, and no ledger."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.volume = Path(tmp.name) / "volume"
        self.now, self.clock, self.contacts = Clock(1798146000), Clock(100), []
        self.hub = live.Hub(COMMIT)
        self.sessions = S.Sessions(self.hub.publish, self.now, self.clock)
        self.s = Servers(tmp.name, hub=self.hub, sessions=self.sessions,
                         mac=SimpleNamespace(contact=lambda: self.contacts.append(1)), **self.more())
        self.addCleanup(self.s.stop)
        self.addCleanup(self.sessions.close)
        self.addCleanup(self.hub.close)

    def more(self):
        """What else a case gives the servers."""
        return {}

    def put(self, report, **kw):
        return self.s.put(encoded(report), path=S.PATH, **kw)

    def live(self, query=""):
        status, _, body = self.s.get("/api/live" + query, USER)
        self.assertEqual(status, 200)
        return json.loads(body)

    def topic(self):
        return self.live()["topics"]["sessions"]


class Topic(Served):
    PARTS = {key: REPORT[key] for key in ("accounts", "sessions", "heavy", "questions", "antigravity", "tasks")}

    def test_a_report_the_same_again_a_silence_and_the_next(self):
        self.assertEqual(self.topic(), {"state": "unknown"})
        self.assertEqual(self.put(REPORT), (200, {"ok": True}))
        self.assertEqual(self.topic(), {"state": "ok", **self.PARTS})
        mark = self.live()["mark"]
        self.clock.t += 60
        self.now.t += 60
        self.assertEqual(self.put({**REPORT, "at": "2026-12-24T21:01:00Z"})[0], 200)
        self.assertEqual(self.live()["mark"], mark)  # nothing new was published: no page woke
        self.clock.t += 90
        with self.sessions._cond:
            self.assertEqual(self.sessions._look(), 0)
        self.assertEqual(self.live()["mark"], mark)
        self.clock.t += 1
        self.now.t += 7000  # the time of day may jump; the silence is measured apart
        with self.sessions._cond:
            self.sessions._cond.notify_all()
        got = self.live(f"?after=0&mark={mark}")  # held until the thread has told of it
        self.assertEqual(got["topics"], {"sessions": {"state": "silent", "last": "2026-12-24T21:01:00Z", **self.PARTS}})
        self.assertEqual(self.put(REPORT)[0], 200)
        self.assertEqual(self.topic(), {"state": "ok", **self.PARTS})

    def test_what_an_older_collector_does_not_say_is_not_there(self):
        for older in (REPORT_1, REPORT_2, REPORT_3):
            self.assertEqual(self.put(older)[0], 200)
            topic = self.topic()
            self.assertEqual(topic, {"state": "ok", **{key: older[key] for key in self.PARTS if key in older}})
            self.assertNotIn("tasks", topic)
            self.assertEqual("pulls" in topic["sessions"][0], older is REPORT_3)
        self.assertEqual(self.put(REPORT)[0], 200)
        self.assertEqual(self.topic(), {"state": "ok", **self.PARTS})

    def test_the_thread_looks_again_90_seconds_after_the_first_report(self):
        cond, waits = self.sessions._cond, queue.Queue()
        wait = cond.wait
        cond.wait = lambda seconds: (waits.put(seconds), wait(seconds))
        self.put(REPORT)
        self.assertEqual(waits.get(timeout=10), 90)

    def test_nothing_is_written_down(self):
        self.put(REPORT)
        self.put(changed("session", "name", 7))
        for text in (REPORT["sessions"][0]["name"], "alpha", "north-2", "krepi#189"):
            self.assertEqual([f for f in self.volume.rglob("*") if f.is_file() and text.encode() in f.read_bytes()], [])
            self.assertNotIn(text, "\n".join(self.s.logs))

    def test_the_thread_ends_with_the_server(self):
        self.sessions.close()
        self.assertFalse(self.sessions._thread.is_alive())


class Requests(Served):
    def test_a_refusal_says_no_value_and_changes_nothing(self):
        self.put(REPORT)
        before = self.live()
        for part, field, value, said in (
                ("session", "name", f"to {SECRET}@mail.example.org", "report.sessions[0].name holds an e-mail address"),
                ("question.item", "question", f"see /Users/{SECRET}/x",
                 "report.questions[0].items[0].question holds a home directory"),
                ("session", SECRET, SECRET, "report.sessions[0] has a key that is not in the list of fields"),
                ("session", "pulls", ["krepi#189", f"{SECRET}#7"],
                 "report.sessions[0].pulls[1] is not a pull request of a project, as krepi#189"),
                *((part, "short", text, f"{path_of(part)}.short {why}") for part in ("account", "antigravity")
                  for text, why in ((f"{SECRET}@mail.example.org", "holds an e-mail address"),
                                    (f"{SECRET}-example-org", "ends as an address does"),
                                    *((odd, "is not 1 to 20 ASCII letters, digits, spaces, hyphens or underscores with a "
                                            "letter or a digit at either end") for odd in (f"{SECRET}.x", SECRET * 3))))):
            with self.subTest(field):
                self.s.logs.clear()
                self.assertEqual(self.put(changed(part, field, value)), (400, {"error": said}))
                self.assertEqual(self.s.logs, [f"sessions refused 400 {said}"])
        self.assertEqual(self.live(), before)

    def test_the_token(self):
        for token in (None, "l" * 40, TOKEN + "x"):  # the ledger's does not open it either
            with self.subTest(token):
                self.assertEqual(self.s.put(path=S.PATH, token=token), (401, {"error": "a valid token is required"}))
        self.assertEqual(self.topic(), {"state": "unknown"})

    def test_a_report_is_no_contact_of_the_mac(self):
        """`mac` says that the agent and the pusher are gone, also while the collector runs."""
        self.assertEqual((self.put(REPORT)[0], self.contacts), (200, []))
        self.s.put(b"no bundle")
        self.assertEqual(self.contacts, [1])

    def test_the_method(self):
        auth = {"Authorization": f"Bearer {TOKEN}"}
        for method in ("GET", "HEAD", "POST", "DELETE", "PATCH", "OPTIONS"):
            with self.subTest(method):
                status, headers, _ = self.s.call(self.s.upload, method, S.PATH, headers=auth)
                self.assertEqual((status, headers["allow"]), (405, "PUT"))

    def test_the_length(self):
        self.assertEqual(self.s.put(encoded(REPORT).ljust(256 << 10), path=S.PATH)[0], 200)
        # A body that is not read may cost the sender the answer, so these say its length and send none.
        self.assertEqual(self.s.put(headers={"Content-Length": str((256 << 10) + 1)}, path=S.PATH),
                         (413, {"error": "the body is larger than 262144 bytes"}))
        status, _, _ = self.s.call(self.s.upload, "PUT", S.PATH, None,
                                   {"Authorization": f"Bearer {TOKEN}", "Transfer-Encoding": "chunked"})
        self.assertEqual(status, 411)

    def test_where_the_path_is(self):
        self.assertEqual(self.s.call(self.s.pages, "PUT", S.PATH, headers=USER)[0], 405)
        self.assertEqual(self.s.get(S.PATH, USER)[0], 404)  # the pages read the topic
        self.assertEqual(self.s.put(path=S.PATH + "/")[0], 404)


if __name__ == "__main__":
    unittest.main()
