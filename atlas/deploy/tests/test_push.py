"""The phones that are told of a question, and the verifier that asks for them (atlas_server/push.py; koine/0.4/A02/T03, D4). "Case n" is a row of
progress/data/koine-0.4/a02-t03-cases.tsv; what the verifier makes of it is atlas/verifier/tests/pushes.test.ts. The addresses are invented. No case
waits for time to go by: the clocks stand still until a case moves them."""

import contextlib
import json
import threading
from types import SimpleNamespace
from unittest import mock

from atlas_server import commands as C
from atlas_server import ledger as L
from atlas_server import live
from atlas_server import push as P

from . import test_commands as T
from .helpers import COMMIT
from .test_server import USER, Servers

KEY = "B" * 87
TASK = "koine/0.4/A02/T03"
MARK = "zzmark"  # in what only a question has


def phone(n=1, service="https://web.push.apple.com/"):
    return {"endpoint": f"{service}sample-{n}", "p256dh": "B" * 87, "auth": "a" * 22}


class PushCase(T.CommandsCase):
    def setUp(self):
        self.ledger = T.Asked.Ledger()
        super().setUp()

    def start(self, waiter=None):
        self.waiting, hub = threading.Semaphore(0), live.Hub(COMMIT)
        self.queue = C.Commands(self.file, hub.publish, self.logs.append, self.now, self.clock)
        self.push = P.Push(self.queue, self.ledger, hub.publish, self.logs.append, self.now, self.clock,
                           lambda cond, predicate, timeout: (self.waiting.release(), cond.wait(0.005)))
        services = {"commands": C.Service(self.queue, T.KEY, T.ORIGINS, self.ledger, self.logs.append), "push": P.Service(self.push, T.KEY, T.ORIGINS, self.logs.append)}
        self.s = Servers(self.root, hub=hub, mac=SimpleNamespace(contact=lambda: None), **services)
        stop = contextlib.ExitStack()
        for one in (self.s.stop, self.queue.close, hub.close):
            stop.callback(one)
        self.addCleanup(stop.close)
        self.stop = stop.close

    def page(self, body=None, **headers):
        """A page's request: (status, answer)."""
        given = {**USER, "Content-Type": "application/json", "Origin": T.ORIGINS[0], **{k.replace("_", "-"): v for k, v in headers.items()}}
        status, _, data = self.s.call(self.s.pages, "GET" if body is None else "POST", P.PATH, None if body is None else json.dumps(body).encode(), {k: v for k, v in given.items() if v})
        return status, json.loads(data)

    def opens(self, n=1, **more):
        """A phone turns its notifications on; its id."""
        status, value = self.page({"phone": phone(n), **more})
        self.assertEqual(status, 200, value)
        return value["id"]

    def asks(self, token=T.KEY, **report):
        """The verifier asks: what it is given."""
        status, _, data = self.s.call(self.s.upload, "POST", P.NEXT, json.dumps({"key": KEY, "mark": "", "wait": 0, "phones": [], "tested": [], **report}).encode(), {"Authorization": f"Bearer {token}"})
        return (status, json.loads(data)) if status != 200 else json.loads(data)

    def registers(self, name, task=TASK, own=True, **more):
        """A question is registered."""
        self.ledger.add("decision.open", name, {"question": f"{MARK} {name}？", "options": [f"{MARK} 甲"], "tasks": [task] if task else [], "criteria": [], "asked_by": "Koine 0.4 A02/T03"},
                        actor={"session": "task" if own else "project", "label": "x"}, **more)
        with self.ledger.cond:
            self.ledger.cond.notify_all()


class Phones(PushCase):
    def test_case_51_one_line_for_each_phone_ten_at_most_and_from_a_page_of_this_site_alone(self):
        first = self.opens()
        self.assertEqual([self.opens(), self.opens(1)], [first, first])
        for n in range(2, 11):
            self.opens(n)
        self.assertEqual(self.page({"phone": phone(11)}), (409, {"error": "10 phones are here already"}))
        self.assertEqual(self.page({"remove": first})[1]["id"], first)
        self.assertEqual([p["id"] == first for p in self.page()[1]["phones"]], [False] * 9)
        self.opens(11)
        for more, status in (({"X_authentik_username": None}, 401), ({"Origin": "https://atlas.example.evil"}, 403), ({"Origin": None}, 403), ({"Content_Type": "text/plain"}, 415)):
            self.assertEqual(self.page({"phone": phone(12)}, **more)[0], status, more)
        self.assertEqual(self.page(X_authentik_username=None)[0], 401)
        self.assertEqual(len(self.page()[1]["phones"]), 10)

    def test_case_49_no_address_but_one_of_the_three_services_is_kept(self):
        for n, (service, name) in enumerate([("https://web.push.apple.com/", "Apple"), ("https://fcm.googleapis.com/fcm/send/", "Google"), ("https://updates.push.services.mozilla.com/wpush/v2/", "Mozilla")]):
            self.assertEqual(self.page({"phone": phone(n, service)})[1]["phones"][-1]["service"], name)
        for bad in ("http://web.push.apple.com/", "https://web.push.apple.com:8443/", "https://u:p@web.push.apple.com/", "https://web.push.apple.com.evil.example/", "https://evilpush.apple.com/",
                    "https://xfcm.googleapis.com/", "https://127.0.0.1/", "https://localhost/", "https://evil.example/https://web.push.apple.com/", "https://evil.example\\.push.apple.com/", "web.push.apple.com/", ""):
            self.assertEqual(self.page({"phone": phone(9, bad)})[0], 400, bad)
        for wrong in ({**phone(), "p256dh": "x"}, {**phone(), "auth": "a" * 23}, {**phone(), "more": 1}, {"endpoint": 1, "p256dh": KEY, "auth": "a" * 22}, None):
            self.assertEqual(self.page({"phone": wrong})[0], 400, wrong)
        self.assertEqual(len(self.page()[1]["phones"]), 3)

    def test_what_a_page_gets_has_neither_an_address_nor_a_key_of_a_phone_and_the_log_neither(self):
        id_ = self.opens()
        self.asks(phones=[{"id": id_, "sent": T.AT}])
        self.assertEqual(self.page(), (200, {"key": KEY, "phones": [{"id": id_, "service": "Apple", "origin": T.ORIGINS[0], "opened": "2027-01-15T07:59:59Z", "seen": "2027-01-15T07:59:59Z", "sent": T.AT}]}))
        for text in (json.dumps(self.page({"test": id_})), *self.logs, json.dumps(self.topics())):
            self.assertNotIn("sample-1", text)
            self.assertNotIn("a" * 22, text)

    def topics(self):
        return json.loads(self.s.get("/api/live", USER)[2])["topics"]

    def test_case_52_what_shows_a_notification_is_given_without_a_login_and_nothing_else_is(self):
        self.stop()
        (self.root / "site" / "push-worker.js").write_text("self")
        self.start()
        status, headers, body = self.s.get("/push-worker.js")
        self.assertEqual((status, headers["content-type"].partition(";")[0], body), (200, "text/javascript", b"self"))
        for path in ("/", P.PATH, "/commands", "/assets/index-AbC123.js"):
            self.assertEqual(self.s.get(path)[0], 401, path)

    def test_a_phone_that_is_seen_again_says_when_and_one_that_is_not_here_is_told_so(self):
        id_, n = self.opens(), phone()["endpoint"]
        self.now.t += 3600
        self.assertEqual(self.page({"seen": id_, "endpoint": n})[1]["id"], id_)
        self.assertEqual(self.page()[1]["phones"][0]["seen"], "2027-01-15T08:59:59Z")
        for gone in ({"seen": "0" * 16, "endpoint": n}, {"seen": id_, "endpoint": phone(2)["endpoint"]}, {"remove": "0" * 16}, {"test": "0" * 16}):
            self.assertEqual(self.page(gone)[1]["id"], None, gone)
        for wrong in ({}, [], {"seen": id_}, {"remove": 1}, {"remove": id_, "test": id_}, {"remove": [id_]}):
            self.assertEqual(self.page(wrong)[0], 400, wrong)
        self.assertEqual(len(self.page()[1]["phones"]), 1)

    def test_a_phone_to_which_nothing_goes_any_more_begins_anew_and_has_one_line_still(self):
        for state in ("reopen", "refused"):
            old = self.opens()
            self.asks(phones=[{"id": old, "state": state}])
            self.assertEqual(self.page()[1]["phones"][0]["state"], state)
            self.registers(f"OD-D9{len(self.ledger.events):02}")
            new = self.opens()
            self.assertNotEqual(new, old)
            self.assertEqual([p.get("state") for p in self.page()[1]["phones"]], [None])
            self.assertEqual(self.asks()["questions"], [])
        # With a new key of the verifier's its address is another one: it says which it was.
        self.opens(2, instead=new)
        self.assertEqual(len(self.page()[1]["phones"]), 1)


    def test_what_was_read_before_a_change_is_not_noted_after_it(self):
        id_, real, has_read, may_go = self.opens(), self.queue.file, threading.Event(), threading.Event()

        @contextlib.contextmanager
        def file(change=False):
            with real(change) as db:
                yield db
            if threading.current_thread() is reader:
                has_read.set()
                may_go.wait(10)

        reader = threading.Thread(target=self.push.read)
        with mock.patch.object(self.queue, "file", file):
            reader.start()
            has_read.wait(10)
            self.assertEqual(self.page({"remove": id_})[1]["phones"], [])
            may_go.set()
            reader.join()
        self.assertEqual(self.push._shown()["phones"], [])


class Asks(PushCase):
    def test_case_44_the_project_the_task_and_whose_question_it_is_and_nothing_else(self):
        self.registers("OD-D900")
        self.assertEqual(self.asks(), {"mark": mock.ANY, "phones": [], "questions": []})
        id_ = self.opens()
        self.registers("OD-D901")
        self.registers("OD-D902", task=None, own=False)
        given = self.asks()
        self.assertEqual(given["phones"], [{"id": id_, **phone(), "origin": T.ORIGINS[0], "after": 1}])
        self.assertEqual(given["questions"], [{"seq": 2, "at": T.AT, "project": "koine", "task": TASK, "own": True}, {"seq": 3, "at": T.AT, "project": "koine", "own": False}])
        for never in (MARK, "OD-D"):
            self.assertNotIn(never, json.dumps(given))

    def test_case_41_a_correction_is_no_new_question(self):
        self.registers("OD-D901", task=None, own=False)
        self.opens()
        self.registers("OD-D902", own=False)
        self.registers("OD-D901", corrects=1)
        self.registers("OD-D902", task=TASK, corrects=2)
        self.registers("OD-D902", task=None, corrects=4)
        # One that was there before the phone is none of its; of the other the first event counts, and the task that it has by now.
        self.assertEqual(self.asks()["questions"], [{"seq": 2, "at": T.AT, "project": "koine", "own": False}])

    def test_it_waits_until_there_is_something_new_and_no_longer(self):
        self.opens()
        mark = self.asks()["mark"]
        waits = self.pool.submit(self.asks, mark=mark, wait=25)
        for _ in range(3):
            self.assertTrue(self.waiting.acquire(timeout=T.LIMIT))
        self.registers("OD-D901")
        given = waits.result(T.LIMIT)
        self.assertEqual([q["seq"] for q in given["questions"]], [1])
        # It is answered.
        waits = self.pool.submit(self.asks, mark=given["mark"], wait=25)
        self.assertTrue(self.waiting.acquire(timeout=T.LIMIT))
        self.ledger.add("decision.answer", "OD-D901", {"answer": "x", "answered_by": "负责人", "file": "x", "sha256": "0" * 64})
        given = waits.result(T.LIMIT)
        self.assertEqual((given["questions"], given["mark"]), ([], mark))
        # A phone is new.
        waits = self.pool.submit(self.asks, mark=mark, wait=25)
        self.opens(2)
        self.assertEqual(len(waits.result(T.LIMIT)["phones"]), 2)
        # Nothing is: it has waited as long as it would.
        mark = self.asks()["mark"]
        while self.waiting.acquire(blocking=False):
            pass
        waits = self.pool.submit(self.asks, mark=mark, wait=3)
        self.assertTrue(self.waiting.acquire(timeout=T.LIMIT))
        self.clock.t += 3
        self.assertEqual(waits.result(T.LIMIT)["mark"], mark)

    def test_a_test_is_given_until_nothing_more_comes_of_it(self):
        id_ = self.opens()
        self.assertEqual(self.page({"test": id_})[1]["phones"][0]["testing"], True)
        test = self.asks()["phones"][0]["test"]
        self.assertEqual(test, {"id": mock.ANY, "at": "2027-01-15T07:59:59Z"})
        self.assertRegex(test["id"], r"^test-[0-9a-f]{16}$")
        self.assertEqual(self.asks(tested=[f"test-{'0' * 16}"])["phones"][0]["test"], test)
        self.assertNotIn("test", self.asks(tested=[test["id"]])["phones"][0])
        self.assertNotIn("testing", self.page()[1]["phones"][0])

    def test_what_is_no_word_of_the_verifiers_is_refused(self):
        self.assertEqual(self.asks(token="x" * 40)[0], 401)
        for wrong in ({"key": "x"}, {"mark": 1}, {"wait": 61}, {"wait": True}, {"phones": [{"id": "x"}]}, {"phones": [{"id": "0" * 16, "state": "x"}]}, {"phones": [{"id": "0" * 16, "failed": {"at": T.AT, "why": "No such"}}]},
                      {"phones": [{"id": "0" * 16}] * 11}, {"tested": ["x"]}, {"more": 1}):
            self.assertEqual(self.asks(**wrong)[0], 400, wrong)
        self.assertEqual(self.page()[1]["key"], None)

    def test_without_the_ledger_it_is_told_so_and_no_phone_is_taken(self):
        id_ = self.opens()
        self.ledger.fail(L.Unavailable("the store is away"))
        self.assertEqual(self.asks(phones=[{"id": id_, "sent": T.AT}])[0], 503)
        self.assertEqual(self.page()[1]["phones"][0]["sent"], T.AT)  # what it said is taken all the same
        self.assertEqual(self.page({"phone": phone(2)})[0], 503)
        self.ledger.fail(None)
        self.assertEqual(len(self.asks()["phones"]), 1)


class Mixed(PushCase):
    """Case 59: a server of this kind with an older verifier, and an older server once more."""

    def topics(self):
        return json.loads(self.s.get("/api/live", USER)[2])["topics"]

    def test_case_59_without_a_verifier_that_asks_for_phones_all_is_as_it_was(self):
        self.ask()
        self.assertNotIn("push", self.topics())
        self.assertEqual(self.page(), (200, {"key": None, "phones": []}))
        # One that did and does not any more: an older one is in its place again.
        self.opens()
        self.asks()
        self.assertEqual((self.page()[1]["key"], "push" in self.topics()), (KEY, True))
        self.clock.t += C.SILENCE + 1
        self.assertEqual(self.page()[1]["key"], None)

    def test_case_59_an_older_server_goes_on_with_the_file_and_a_newer_one_finds_the_phones_in_it(self):
        text, tables = T.command(), "SELECT sql FROM sqlite_master WHERE name != 'phones' AND tbl_name != 'phones' ORDER BY name"
        self.ask()
        self.send(text)
        id_, before = self.opens(), self.asked("PRAGMA user_version") + self.asked(tables)
        self.stop()
        with mock.patch.object(C, "PHONES_TABLE", "SELECT 1"):  # the one from before knows no such table
            self.start()
            self.assertEqual(self.given(), [text])
            self.assertEqual(self.ask(results=[T.result(text)])[0], 200)
            self.assertEqual(self.asked("PRAGMA user_version") + self.asked(tables), before)
            self.stop()
        self.start()
        self.assertEqual([p["id"] for p in self.page()[1]["phones"]], [id_])  # before the verifier has asked, too
        self.assertEqual(self.asks()["phones"][0]["id"], id_)
        self.assertEqual(self.states(), [(T.number(text), "accepted")])
