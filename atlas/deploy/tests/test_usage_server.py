"""PUT /api/usage/report and GET /api/usage (koine/0.4/A03/T03 D1, the server's side): exactly the 43 fields and nothing else,
each value within its bounds, no value of a refused report in the answer or in the log, how much is unpacked of a body, and
the one report that is kept. All data is invented. Nothing sleeps, but one case that waits for a thread."""

import copy
import errno
import gzip
import json
import threading
import unittest
from unittest import mock

from atlas_server import sessions as S
from atlas_server import usage as U
from atlas_server.bundle import Refused
from atlas_server.store import Store

from .helpers import ROOT, TOKEN, memory
from .test_server import USER
from .test_sessions_server import LEFT_OUT, SAMPLES, SECRET, TIMES, Clock, Served, encoded

# The frozen list (koine's progress/data/koine-0.4/a03-t03-upload-fields.tsv), written out once more: a field added on one
# side only fails here or in test_usage_tally.py.
FIELDS = {(part, field) for part, fields in {
    "report": "v at from upTo readAt ledgerAt accounts sessions tasks projects others models antigravity",
    "account": "name perPercent",
    "session": "account project task work stage listed first last context requests tokens cost models hours steps",
    "task": "task first started batched active",
    "project": "project firstTask active",
    "others": "sessions cost",
    "model": "model price requests"}.items() for field in fields.split()}
AT = "2026-12-25T12:00:00Z"
FIRST, LAST = "2026-12-23T09:10:11Z", "2026-12-25T11:00:00Z"
TASK = "koine/0.4/A03/T03"
SESSION = {
    "account": "账号 1", "project": "koine", "task": TASK, "work": "main", "stage": None, "listed": False, "first": FIRST,
    "last": LAST, "context": 180_000, "requests": [3, 1], "tokens": [[10, 200, 3000, 40_000], [1, 2, 3, 4]],
    "cost": [[1, 40, 188, 80], [0, 0, 0, 0]], "models": [["claude-opus-5-6", 309, 0], ["claude-haiku-4-5-20251001", 0, 0]],
    "hours": [[1, 300, 0, 150, 0], [51, 9, 0, 50, 2]], "steps": [[0, "before", 9, 0, 50, 0], [1, "review", 300, 0, 150, 2]]}
LEAD = {**SESSION, "account": "账号 2", "project": "kalyx", "task": None, "work": "proof", "stage": "0.3", "listed": True,
        "steps": None}
REPORT = {
    "v": 1, "at": AT, "from": "2026-12-23T08:00:00Z", "upTo": "2026-12-25T11:58:00Z", "readAt": "2026-12-25T11:55:00Z",
    "ledgerAt": "2026-12-25T11:50:00Z",
    "accounts": [{"name": "账号 1", "perPercent": 65.25}, {"name": "账号 2", "perPercent": None}],
    "sessions": [SESSION, LEAD],
    "tasks": [{"task": TASK, "first": FIRST, "started": "2026-12-23T09:00:00Z", "batched": True, "active": 95}],
    "projects": [{"project": "koine", "firstTask": FIRST, "active": 0}, {"project": "kalyx", "firstTask": None, "active": 12}],
    "others": {"sessions": 2, "cost": 1234},
    "models": [{"model": "claude-opus-5-6", "price": "official", "requests": 7},
               {"model": "claude-haiku-4-5-20251001", "price": "official", "requests": 1},
               {"model": "other", "price": "none", "requests": 2}],
    "antigravity": 5000}
# Where REPORT has an object of each part.
PLACES = {"report": (), "account": ("accounts", 0), "session": ("sessions", 0), "task": ("tasks", 0),
          "project": ("projects", 0), "others": ("others",), "model": ("models", 0)}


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


def many(one, count):
    return [one] * count


def whole(least, most):
    """What is no whole number of these bounds."""
    return (least - 1, most + 1, 1.5, 1.0, "1", True, SECRET)


LARGE = 10**15
KINDS = (None, [], {}, [[1, 2, 3, 4]], [[1, 2, 3, 4]] * 3, [[1, 2, 3, 4], [1, 2, 3]], [[1, 2, 3, 4], [1, 2, 3, 4, 5]],
         [[1, 2, 3, 4], 7], *([[1, 2, 3, 4], [1, 2, odd, 4]] for odd in (*whole(0, LARGE), None)))
HOUR, STEP = SESSION["hours"][0], SESSION["steps"][1]
TASKS = ("", "koine/0.4", "koine/0.4/A03", "koine/0.4/a03/T03", "koine/0.4/A3/T03", "koine/0.4/A003/T03", "koine/0.4/A03/T03 ",
         "koine/123.4/A03/T03", "koine/0.123/A03/T03", "koine/0.４/A03/T03", f"{SECRET}/0.4/A03/T03", f"{TASK}\n", 7)
# For every field, values it may not have.
WRONG = {
    ("report", "v"): (0, 2, "1", True, 1.0, None),
    ("report", "at"): TIMES,
    ("report", "from"): (*TIMES, "2026-12-23T00:00:00Z", "2026-12-23T08:00:01Z", "2026-12-23T09:00:00Z"),
    ("report", "upTo"): TIMES[1:],
    ("report", "readAt"): TIMES[1:],
    ("report", "ledgerAt"): TIMES[1:],
    ("report", "accounts"): ({}, None, many(REPORT["accounts"][0], 10), ["账号 1"]),
    ("report", "sessions"): ({}, None, many(SESSION, 5001), [[]]),
    ("report", "tasks"): ({}, None, many(REPORT["tasks"][0], 2001), [TASK], many(REPORT["tasks"][0], 2)),
    ("report", "projects"): ({}, None, many(REPORT["projects"][0], 33), ["koine"], many(REPORT["projects"][0], 2)),
    ("report", "others"): (None, [], 0),
    ("report", "models"): ({}, None, many(REPORT["models"][0], 33), ["other"], many(REPORT["models"][0], 2)),
    ("report", "antigravity"): whole(0, LARGE),
    ("account", "name"): ("账号 0", "账号 10", "账号1", SECRET, f".claude-{SECRET}", None),
    ("account", "perPercent"): (-1, 100_000.01, 1.234, "65", True, [65]),
    ("session", "account"): (SECRET, f"{SECRET}@example.org", None, "账号 3"),
    ("session", "project"): (SECRET, "Koine", "", None, 1, "krepi"),
    ("session", "task"): (*TASKS, "krepi/0.1/A03/T03", "koine/0.4/A03/T04"),
    ("session", "work"): ("lead", "", None, SECRET),
    ("session", "stage"): ("0", "0.", "0.4.1", "123.4", "0.123", "0.4 ", "０.4", 0.4, SECRET),
    ("session", "listed"): (0, None, "no"),
    ("session", "first"): TIMES,
    ("session", "last"): TIMES,
    ("session", "context"): (*whole(0, 10**9), None),
    ("session", "requests"): (None, 3, [], [1], [1, 2, 3], *([1, odd] for odd in (*whole(0, 10**9), None))),
    ("session", "tokens"): KINDS,
    ("session", "cost"): KINDS,
    ("session", "models"): (None, {}, ["other"], [["other", 1]], [["other", 1, 2, 3]], many(["other", 1, 2], 33),
                            [["claude-opus-5-5", 1, 2]], [["other", 1, -1]], [["other", 1.5, 1]], [[SECRET, 1, 2]]),
    ("session", "hours"): (None, {}, [HOUR[:4]], [[*HOUR, 0]], [HOUR, HOUR], [[3, 1, 1, 1, 1], [2, 1, 1, 1, 1]],
                           [[-1, 1, 1, 1, 1]], [[1465, 1, 1, 1, 1]], [[0, 1, 1, 1, LARGE + 1]], [["0", 1, 1, 1, 1]],
                           [[n, 0, 0, 0, 0] for n in range(1466)]),
    ("session", "steps"): ({}, [STEP[:5]], [[*STEP, 0]], [STEP, STEP], [[100, "review", 0, 0, 0, 0]], [[0, "review", 0, 0, 0, 0]],
                           [[1, "before", 0, 0, 0, 0]], [[1, "open", 0, 0, 0, 0]], [[1, SECRET, 0, 0, 0, 0]],
                           [[1, "review", 0, 0, 0, None]], [[n % 64 + 1, U.PHASES[n % 8], 0, 0, 0, 0] for n in range(513)]),
    ("task", "task"): (*TASKS, None),
    ("task", "first"): TIMES,
    ("task", "started"): TIMES[1:],
    ("task", "batched"): (0, 1, "yes"),
    ("task", "active"): (*whole(0, 87_900), None),
    ("project", "project"): (SECRET, "Koine", None),
    ("project", "firstTask"): TIMES[1:],
    ("project", "active"): (*whole(0, 87_900), None),
    ("others", "sessions"): (*whole(0, 100_000), None),
    ("others", "cost"): (*whole(0, 10**12), None),
    ("model", "model"): ("", None, 7, "gpt-5", "Other", "claude-opus", "claude-opus-5-6 ", "Claude-opus-5-6", "claude-opus-5-6-7",
                         "claude-someone-example-org", "claude-me-example-5", f"claude-{SECRET}-5", "claude-opus-5-6[1m]",
                         "claude-opus-5-6-2025100", "claude-opus-５", "claude-opus-5-6\n", "<synthetic>"),
    ("model", "price"): ("like", "", None),
    ("model", "requests"): (*whole(0, 10**9), None),
}


class Form(unittest.TestCase):
    def refusal(self, report):
        with self.assertRaises(Refused) as caught:
            U.parse(report if isinstance(report, bytes) else encoded(report))
        self.assertEqual(caught.exception.status, 400)
        self.assertNotIn(SECRET, str(caught.exception))
        return str(caught.exception)

    def test_the_43_fields_and_no_other(self):
        self.assertEqual(len(FIELDS), 43)
        self.assertEqual({part: set(fields) for part, fields in U.PARTS.items()},
                         {part: {f for p, f in FIELDS if p == part} for part in PLACES})

    def test_what_is_taken(self):
        self.assertEqual(U.parse(encoded(REPORT)), REPORT)
        empty = {**REPORT, "accounts": [], "sessions": [], "tasks": [], "projects": [], "models": [], "upTo": None,
                 "readAt": None, "ledgerAt": None, "antigravity": None, "others": {"sessions": 0, "cost": 0}}
        self.assertEqual(U.parse(encoded(empty)), empty)
        for part, field, value in (
                ("report", "from", "2027-05-01T07:00:00Z"), ("report", "antigravity", LARGE), ("account", "perPercent", 100_000),
                ("account", "perPercent", 0), ("session", "steps", None), ("session", "steps", []), ("session", "hours", []),
                ("session", "hours", [[n, 0, 0, 0, 0] for n in range(1465)]), ("session", "context", 10**9),
                ("session", "steps", [[n // 8 + 1, U.PHASES[n % 8], 0, 0, 0, LARGE] for n in range(512)]),
                ("session", "stage", "12.34"), ("task", "active", 87_900), ("task", "batched", None), ("task", "started", None),
                ("others", "cost", 10**12), *(("model", "price", price) for price in ("official", "library", "none"))):
            with self.subTest(part=part, field=field):
                U.parse(encoded(changed(part, field, value)))
        for name in ("claude-opus-5", "claude-fable-5-2", "claude-haiku-4-5-20251001", "claude-opus-5-6-fast", "other"):
            with self.subTest(name):
                U.parse(encoded({**empty, "models": [{"model": name, "price": "library", "requests": 1}]}))

    def test_one_key_more_or_one_fewer_in_any_object(self):
        for part, field in sorted(FIELDS):
            with self.subTest(part=part, without=field):
                self.assertEqual(self.refusal(changed(part, field, LEFT_OUT)), f"{path_of(part)} lacks {field}")
        for part in PLACES:
            for more in (f"cwd{SECRET}", "title", "id", "short"):
                with self.subTest(part=part, more=more):
                    self.assertEqual(self.refusal(changed(part, more, SECRET)),
                                     f"{path_of(part)} has a key that is not in the list of fields")

    def test_a_value_out_of_its_bounds(self):
        self.assertEqual(set(WRONG), FIELDS)
        for (part, field), values in WRONG.items():
            for value in values:
                with self.subTest(part=part, field=field, value=repr(value)[:60]):
                    self.assertTrue(self.refusal(changed(part, field, value)).startswith((
                        f"{path_of(part)}.{field}", *(  # said of the session that names it, when it is a name
                            {"account": ["report.sessions[0].account"], "task": ["report.sessions[0].task"],
                             "project": ["report.sessions[0].project"]}.get(part, []) if field in ("name", part) else []))))

    def test_what_one_part_says_of_another(self):
        for part, field, value, said in (
                ("report", "accounts", many(REPORT["accounts"][0], 2), "report.accounts has an account twice"),
                ("report", "tasks", many(REPORT["tasks"][0], 2), "report.tasks has a task twice"),
                ("report", "projects", many(REPORT["projects"][0], 2), "report.projects has a project twice"),
                ("report", "models", many(REPORT["models"][0], 2), "report.models has a model twice"),
                ("report", "accounts", REPORT["accounts"][1:], "report.sessions[0].account is not among the accounts"),
                ("report", "tasks", [], "report.sessions[0].task is not among the tasks"),
                ("report", "projects", REPORT["projects"][:1], "report.sessions[1].project is not among the projects"),
                ("report", "models", REPORT["models"][:1], "report.sessions[0].models[1] is not among the models"),
                ("session", "project", "kalyx", "report.sessions[0].task is of another project"),
                ("session", "task", None, "report.sessions[0].steps is there without a task, or without the ledger"),
                ("report", "ledgerAt", None, "report.sessions[0].steps is there without a task, or without the ledger")):
            with self.subTest(said):
                self.assertEqual(self.refusal(changed(part, field, value)), said)

    def test_a_body_that_is_not_json_or_has_a_key_twice(self):
        text = encoded(REPORT)
        for body in (b"", text[:-1], text.replace(b"65.25", b"NaN"), text.replace(b'"v": 1', b'"v": 1, "v": 1'),
                     json.dumps(REPORT).encode("utf-16"), b"[" * 100_000, b'{"' + SECRET.encode()):
            with self.subTest(body[:20]):
                self.assertEqual(self.refusal(body), "the body is not JSON in UTF-8 with each key once")

    def test_the_phases_are_those_of_the_ledger(self):
        spec = json.loads((ROOT / "tests" / "fixtures" / "ledger" / "spec.json").read_text())
        self.assertEqual(spec["phases"], list(U.PHASES))


def packed(report):
    return gzip.compress(report if isinstance(report, bytes) else encoded(report))


class Taken(Served):
    """The two listeners with the usage and the topic of the sessions, and no ledger."""

    def more(self):
        self.lines, self.noon = [], Clock(1798200060)  # a minute after AT
        self.usage = U.Usage(self.volume, self.lines.append, self.noon)
        return {"usage": self.usage}

    def send(self, report=REPORT, body=None, headers=None, **kw):
        return self.s.put(packed(report) if body is None else body, {"Content-Encoding": "gzip", **(headers or {})},
                          path=U.PATH, **kw)

    def page(self, **headers):
        """(status, headers, the JSON) of the page's request."""
        status, headers, body = self.s.get(U.PAGE, {**USER, **headers})
        if headers.get("content-encoding") == "gzip":
            body = gzip.decompress(body)
        return status, headers, json.loads(body or b"null")


class Pages(Taken):
    def test_the_last_report_and_none_before_the_first(self):
        self.assertEqual(self.page()[::2], (404, {"error": "no usage report yet"}))
        self.assertEqual(self.send(), (200, {"ok": True}))
        for how in ({}, {"Accept-Encoding": "gzip"}, {"Accept-Encoding": "gzip;q=0"}):
            with self.subTest(how):
                status, headers, value = self.page(**how)
                self.assertEqual((status, value, headers["cache-control"], headers["vary"], headers["content-type"]),
                                 (200, REPORT, "private, no-cache", "Accept-Encoding", "application/json; charset=utf-8"))
                self.assertEqual(headers.get("content-encoding"), "gzip" if how == {"Accept-Encoding": "gzip"} else None)
        later = {**REPORT, "at": "2026-12-25T12:15:00Z", "antigravity": None}
        self.assertEqual(self.send(later)[0], 200)
        self.assertEqual(self.page()[2], later)

    def test_a_page_that_has_it_is_told_so(self):
        self.send()
        etag = self.page()[1]["etag"]
        status, headers, value = self.page(**{"If-None-Match": etag})
        self.assertEqual((status, value, headers["etag"], headers["cache-control"]), (304, None, etag, "private, no-cache"))
        self.send({**REPORT, "at": "2026-12-25T12:15:00Z"})
        status, headers, _ = self.page(**{"If-None-Match": etag})
        self.assertEqual(status, 200)
        self.assertNotEqual(headers["etag"], etag)

    def test_only_after_the_login_and_only_to_be_read(self):
        self.send()
        self.assertEqual(self.s.get(U.PAGE)[0], 401)
        self.assertEqual(self.s.get(U.PAGE, USER, method="HEAD")[::2], (200, b""))
        for method in ("PUT", "POST", "DELETE"):
            with self.subTest(method):
                status, headers, _ = self.s.call(self.s.pages, method, U.PAGE, headers=USER)
                self.assertEqual((status, headers["allow"]), (405, "GET, HEAD"))
        self.assertEqual(self.s.get(U.PATH, USER)[0], 404)
        self.assertEqual(self.s.call(self.s.upload, "GET", U.PAGE, headers={"Authorization": f"Bearer {TOKEN}"})[0], 404)


class Requests(Taken):
    def refused(self, status, error, *args, **kw):
        """A request that changes nothing and is logged without a value."""
        before = self.usage.held
        self.s.logs.clear()
        self.lines.clear()
        self.assertEqual(self.send(*args, **kw), (status, {"error": error}))
        self.assertIs(self.usage.held, before)
        self.assertEqual((self.s.logs, self.lines), ([f"usage refused {status} {error}"], []))

    def test_a_refusal_says_no_value_and_changes_nothing(self):
        self.send()
        for part, field, value, said in (
                ("account", "name", f".claude-{SECRET}", "report.accounts[0].name is not an account's short name"),
                ("session", "title", SECRET, "report.sessions[0] has a key that is not in the list of fields"),
                ("session", SECRET, 1, "report.sessions[0] has a key that is not in the list of fields"),
                ("session", "task", f"koine/0.4/{SECRET}", "report.sessions[0].task is not a task"),
                ("model", "model", f"claude-{SECRET}", "report.models[0].model is not a model's name or other")):
            with self.subTest(field):
                self.refused(400, said, changed(part, field, value))
        self.assertEqual(self.page()[2], REPORT)
        self.assertNotIn(SECRET, (self.volume / U.FILE).read_text())

    def test_the_token(self):
        for token in (None, "l" * 40, TOKEN + "x"):
            with self.subTest(token):
                self.assertEqual(self.send(token=token), (401, {"error": "a valid token is required"}))
        self.assertIsNone(self.usage.held)

    def test_the_method(self):
        for method in ("GET", "HEAD", "POST", "DELETE", "PATCH", "OPTIONS"):
            with self.subTest(method):
                status, headers, _ = self.s.call(self.s.upload, method, U.PATH, headers={"Authorization": f"Bearer {TOKEN}"})
                self.assertEqual((status, headers["allow"]), (405, "PUT"))

    def test_a_body_that_is_not_one_gzip_member(self):
        good, end = packed(REPORT), "the body is not one whole gzip member and nothing after it"
        for what, body, said in (
                ("nothing", b"", end), ("JSON as it is", encoded(REPORT), "the body is not gzip"), ("cut off", good[:-9], end),
                ("a wrong checksum", good[:-8] + bytes(4) + good[-4:], "the body is not gzip"), ("two members", good * 2, end),
                ("something behind it", good + b"x", end), ("an empty member behind it", good + gzip.compress(b""), end)):
            with self.subTest(what):
                self.refused(400, said, body=body)
        for encoding in ("", "br", "gzip, gzip"):
            with self.subTest(encoding=encoding):
                self.refused(415, "Content-Encoding is not gzip", headers={"Content-Encoding": encoding})

    def test_how_large_a_body_may_be(self):
        # One that is not read may cost the sender the answer, so this says its length and sends none.
        self.refused(413, "the body is larger than 2097152 bytes", body=b"", headers={"Content-Length": str((2 << 20) + 1)})
        status, _, _ = self.s.call(self.s.upload, "PUT", U.PATH, None, {
            "Authorization": f"Bearer {TOKEN}", "Content-Encoding": "gzip", "Transfer-Encoding": "chunked"})
        self.assertEqual(status, 411)
        text = encoded(REPORT)
        with mock.patch.object(U, "MAX_REPORT", len(text)):
            self.assertEqual(self.send(body=gzip.compress(text))[0], 200)
            self.refused(413, f"the report is larger than {len(text)} bytes", body=gzip.compress(text + b" "))

    def test_no_more_is_unpacked_than_that(self):
        body = gzip.compress(bytes(64 << 20))  # some 64 KB
        with mock.patch.object(U, "MAX_REPORT", 1 << 20), memory() as most:
            self.refused(413, "the report is larger than 1048576 bytes", body=body)
        self.assertLess(most[0], 8)

    def test_an_older_one_does_not_take_the_place_of_a_later_one(self):
        self.send()
        self.refused(409, "a later report is here", {**REPORT, "at": "2026-12-25T11:59:59Z"})
        self.assertEqual(self.send()[0], 200)  # the same once more
        ahead = {**REPORT, "at": "2027-12-25T12:00:00Z"}  # by a clock that was wrong: it keeps nobody out
        self.assertEqual(self.send(ahead)[0], 200)
        self.assertEqual(self.send()[0], 200)
        self.assertEqual(self.page()[2], REPORT)

    def test_it_is_no_contact_of_the_mac_and_changes_no_topic(self):
        before = self.live()
        self.send()
        self.assertEqual((self.contacts, self.live()), ([], before))

    def test_the_log_has_its_size_and_its_time(self):
        body = packed(REPORT)
        self.send(body=body)
        self.assertEqual((self.lines, self.s.logs),
                         ([f"usage report of {AT}: {len(body)} bytes, {len(encoded(REPORT))} unpacked"], []))


class Volume(Taken):
    def again(self):
        """The server after a restart."""
        self.lines.clear()
        return U.Usage(self.volume, self.lines.append, self.noon).held

    def test_it_is_there_after_a_restart(self):
        self.assertIsNone(self.again())
        self.assertEqual(self.lines, [])
        self.send()
        Store(self.volume)  # which clears what is its own at its start
        self.assertEqual((self.again(), self.lines), (self.usage.held, []))
        self.assertEqual([f.name for f in self.volume.iterdir() if f.is_file() and f.name != "state.json"], [U.FILE])

    def test_one_that_this_version_does_not_know_is_left_out(self):
        file = self.volume / U.FILE
        for text, said in (("{", "the body is not JSON in UTF-8 with each key once"), ("", "the body is not JSON in UTF-8 with each key once"),
                           (json.dumps({**REPORT, "v": 2}), "report.v is not one of 1"),
                           (json.dumps({**REPORT, SECRET: SECRET}), "report has a key that is not in the list of fields")):
            with self.subTest(said):
                file.write_text(text)
                self.assertIsNone(self.again())
                self.assertEqual(self.lines, [f"usage: the report on the volume is left out: {said}"])
                self.assertEqual(file.read_text(), text)  # a newer server may come back to it
        file.unlink()
        file.mkdir()
        self.assertIsNone(self.again())
        self.assertEqual(self.lines, ["usage: the report on the volume cannot be read (IsADirectoryError)"])
        file.rmdir()
        self.assertEqual(self.send()[0], 200)
        self.assertEqual(self.again(), self.usage.held)

    def test_one_is_taken_at_a_time(self):
        """Else the older of two would be written last, and stay."""
        later = {**REPORT, "at": "2026-12-25T12:01:00Z"}
        second, waits, write = threading.Thread(target=self.usage.take, args=(packed(later),)), [], U._write_json

        def slow(*args):
            if second.ident is None:
                second.start()
                second.join(0.3)
                waits.append(second.is_alive())
            write(*args)

        with mock.patch.object(U, "_write_json", slow):
            self.usage.take(packed(REPORT))
            second.join(10)
        self.assertEqual((waits, self.page()[2], self.again()), ([True], later, self.usage.held))

    def test_a_full_volume_keeps_the_last_one(self):
        self.send()
        later = {**REPORT, "at": "2026-12-25T12:15:00Z"}
        with mock.patch.object(U, "_write_json", side_effect=OSError(errno.ENOSPC, "No space left on device")):
            self.assertEqual(self.send(later), (507, {"error": "the volume cannot store the report"}))
        self.assertEqual((self.page()[2], self.again()), (REPORT, self.usage.held))


class OlderImage(Served):
    def test_it_has_neither_path(self):
        self.assertEqual(self.s.put(packed(REPORT), {"Content-Encoding": "gzip"}, path=U.PATH), (404, {"error": "not found"}))
        self.assertEqual(self.s.get(U.PAGE, USER)[0], 404)


class OlderCollector(Taken):
    def test_its_reports_of_the_sessions_are_taken_as_before(self):
        for version in (1, 2, 3):
            with self.subTest(version):
                body = (SAMPLES / f"report-v{version}.json").read_bytes()
                self.assertEqual(self.s.put(body, path=S.PATH), (200, {"ok": True}))
                self.assertEqual(self.topic()["state"], "ok")
        self.assertEqual(self.page()[0], 404)


if __name__ == "__main__":
    unittest.main()
