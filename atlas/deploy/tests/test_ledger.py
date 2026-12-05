"""The ledger (koine/0.3/A05/T00 batch 1, D1 and D2): the samples both languages answer alike
(tests/fixtures/ledger/: JCS, form, chain, projection), the store (WAL, synchronous=FULL, one writer
thread, the table, the chain at start, idempotency, `expect`, the numbers: floor, returned and void
numbers, shadow leases, concurrent leases) and the four endpoints with their tokens and refusals.
Each test names the inventory rows of the start record it covers
(progress/data/koine-0.3/a05-t00-inventory.tsv, column `no`)."""

import base64
import hashlib
import http.client
import json
import sqlite3
import tempfile
import threading
import unittest
from pathlib import Path

from atlas_server import ledger as L
from atlas_server.server import Site, make_servers, open_ledger
from atlas_server.store import Store

from .helpers import COMMIT, ROOT, TOKEN

FIXTURES = ROOT / "tests" / "fixtures" / "ledger"
SPEC = L.load_spec(FIXTURES / "spec.json")
LEDGER_TOKEN = "l" * 40
TASK = "koine/0.3/A05/T00"


def load(name):
    return json.loads((FIXTURES / name).read_text(encoding="utf-8"))


def sig(seed):
    return base64.b64encode(hashlib.sha512(seed.encode()).digest()).decode()


_n = [0]


def ev(type_, subject, payload, expect=0, **extra):
    _n[0] += 1
    ident = f"test-{_n[0]:06d}-{type_}"
    return {"id": ident, "type": type_, "project": "koine", "subject": subject, "expect": expect, "mode": "ledger",
            "source": "session", "actor": {"session": "project", "label": "calculator-12"},
            "at": "2026-12-05T05:00:00Z", "payload": payload, "sig": sig(ident), **extra}


def floor(prefix, value, project="koine"):
    return ev("genesis", project, {"fact": "id.floor", "value": {"prefix": prefix, "max": value},
                                   "source": "koine@9bfc435a:progress/projects/koine-0.3.md:1"},
              mode="derived", source="importer")


class LedgerCase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.path = Path(self.tmp.name) / "ledger.sqlite3"
        self.ledger = L.Ledger(self.path, SPEC)

    def tearDown(self):
        self.ledger.close()
        self.tmp.cleanup()

    def reopen(self):
        self.ledger.close()
        self.ledger = L.Ledger(self.path, SPEC)

    def store(self, *events, chain=False):
        status, results = self.ledger.submit(list(events), chain)
        self.assertEqual(status, 200, results)
        return results

    def put(self, *events):
        """Store events one by one, each with `expect` read from the projection just before."""
        out = []
        for e in events:
            group = "shadow" if e["mode"] == "shadow" else "main"
            out += self.store({**e, "expect": self.subject_seq(e["subject"], group)})
        return out

    def refused(self, event, status):
        got, results = self.ledger.submit([event])
        self.assertEqual(got, status, results)
        return results[-1]["error"]

    def subject_seq(self, subject, group="main"):
        return self.ledger.state()["projection"]["groups"][group]["subjects"].get(subject, 0)


class Fixtures(unittest.TestCase):
    """Rows 36, 37, 89 (and 1–30 through validate.json): the same answers as the TypeScript side."""

    def test_jcs_cases(self):
        for case in load("jcs.json"):
            with self.subTest(case["name"]):
                if case.get("error"):
                    with self.assertRaises(L.JcsError):
                        L.jcs(case["value"])
                else:
                    text = L.jcs(case["value"])
                    self.assertEqual(text, case["jcs"])
                    self.assertEqual(hashlib.sha256(text.encode()).hexdigest(), case["sha256"])

    def test_validate_cases(self):
        for case in load("validate.json"):
            with self.subTest(case["name"]):
                got = L.validate_event(SPEC, case["event"], case.get("chain", False))
                self.assertEqual(got[0] if got else 0, case["status"], got)

    def test_spec_is_the_generated_one(self):
        # The server reads only the spec JSON; it is built from atlas/shared/ledger/kinds.ts and the
        # table spec (tests/ledger/ledger.test.ts checks spec.json is exactly that).
        data = load("spec.json")
        self.assertEqual(set(data["kinds"]), {*SPEC.kinds})
        self.assertEqual(SPEC.prefixes["DD"], "koine")
        self.assertTrue(SPEC.is_shape("task", TASK))
        self.assertFalse(SPEC.is_shape("task", TASK + "\n"))

    def test_chain_hashes(self):
        prev = L.ZERO_HASH
        for e in load("events.json"):
            self.assertEqual(e["prev"], prev)
            self.assertEqual(L.event_hash(e), e["hash"])
            prev = e["hash"]

    def test_projection_replay(self):
        events = load("events.json")
        self.assertEqual(L.jcs(L.replay(SPEC, events)), load("projection.json")["final"])


class StoreTests(LedgerCase):
    def test_wal_full_and_table(self):  # rows 31, 32, 34
        p = self.ledger.pragmas()
        self.assertEqual(p["journal_mode"], "wal")
        self.assertEqual(p["synchronous"], 2)
        self.assertEqual(p["columns"], ["seq", "id", "prev", "hash", "expect", "mode", "type", "subject", "body"])
        self.assertEqual(len(p["unique"]), 1)
        conn = sqlite3.connect(self.path)
        try:
            idx = p["unique"][0]
            self.assertEqual([r[2] for r in conn.execute(f"PRAGMA index_info({idx})")], ["id"])
        finally:
            conn.close()

    def test_import_of_the_fixture_chain_matches_each_step(self):  # rows 37, 44, 89
        steps = load("projection.json")["steps"]
        for i, e in enumerate(load("events.json")):
            self.store(e, chain=True)
            self.assertEqual(hashlib.sha256(self.ledger.projection_text().encode()).hexdigest(), steps[i], i + 1)
        final = self.ledger.projection_text()
        self.assertEqual(final, load("projection.json")["final"])
        self.reopen()  # the replay at start gives the projection kept one event at a time
        self.assertEqual(self.ledger.projection_text(), final)

    def test_server_fills_the_chain(self):  # rows 1, 2, 34
        r = self.store(ev("batch.open", TASK, {"batch": 1, "criteria": ["D1"]}),
                       ev("batch.phase", TASK, {"batch": 1, "phase": "implementing"}, expect=1))
        self.assertEqual([x["seq"] for x in r], [1, 2])
        rows = sqlite3.connect(self.path).execute("SELECT seq, prev, hash, body FROM events ORDER BY seq").fetchall()
        self.assertEqual(rows[0][1], L.ZERO_HASH)
        self.assertEqual(rows[1][1], rows[0][2])
        for seq, prev, hash_, body in rows:
            stored = json.loads(body)
            self.assertEqual((stored["seq"], stored["prev"], stored["hash"]), (seq, prev, hash_))
            self.assertEqual(L.event_hash(stored), hash_)
            self.assertEqual(body, L.jcs(stored))

    def test_writer_sends_chain_keys(self):  # row 1
        self.refused({**ev("task.resume", TASK, {"basis": "x"}), "seq": 1}, 400)

    def test_broken_chain_stops_the_server(self):  # row 1
        self.store(ev("task.resume", TASK, {"basis": "x"}), ev("task.resume", TASK, {"basis": "y"}, expect=1))
        self.ledger.close()
        conn = sqlite3.connect(self.path)
        body = json.loads(conn.execute("SELECT body FROM events WHERE seq = 1").fetchone()[0])
        body["payload"]["basis"] = "z"
        conn.execute("UPDATE events SET body = ? WHERE seq = 1", (L.jcs(body),))
        conn.commit()
        conn.close()
        with self.assertRaisesRegex(L.LedgerError, "seq 1: hash"):
            L.Ledger(self.path, SPEC)
        self.ledger = L.Ledger(Path(self.tmp.name) / "other.sqlite3", SPEC)

    def test_idempotent_id(self):  # rows 2, 45
        e = ev("task.resume", TASK, {"basis": "x"})
        first = self.store(e)[0]
        again = self.store(e)[0]
        self.assertEqual((again["status"], again["seq"], again["duplicate"]), (200, first["seq"], True))
        self.assertIn("already the id", self.refused({**e, "payload": {"basis": "other"}}, 409))
        self.assertEqual(self.ledger.head()["seq"], 1)

    def test_expect(self):  # rows 6, 46
        self.store(ev("task.resume", TASK, {"basis": "x"}))
        self.assertIn("stale expect", self.refused(ev("task.resume", TASK, {"basis": "y"}, expect=0), 409))
        self.store(ev("task.resume", TASK, {"basis": "y"}, expect=1))
        # shadow writes are checked against the shadow group only
        self.store(ev("task.resume", TASK, {"basis": "z"}, expect=0, mode="shadow"))

    def test_corrects_must_name_an_event(self):  # row 13
        self.assertIn("no such event", self.refused(ev("task.resume", TASK, {"basis": "x"}, corrects=1), 409))
        self.store(ev("task.resume", TASK, {"basis": "x"}))
        self.store(ev("task.resume", TASK, {"basis": "y"}, expect=1, corrects=1))

    def test_form_only_no_signature_no_rules(self):  # rows 14, 35
        wrong_sig = ev("task.resume", TASK, {"basis": "x"})
        wrong_sig["sig"] = "A" * 86 + "=="  # the right form, not a signature of anything
        self.store(wrong_sig)
        # against the guards, right in form: a phase of a batch never opened, an answer never asked
        self.store(ev("batch.phase", TASK, {"batch": 7, "phase": "ready"}, expect=1),
                   ev("decision.answer", "OD-D999", {"answer": "a", "answered_by": "owner", "file": "f.json",
                                                     "sha256": "ab" * 32}, source="session"))

    def test_limits(self):  # rows 12, 47
        with self.assertRaises(L.Refused) as c:
            self.ledger.submit([ev("task.resume", TASK, {"basis": str(i)}) for i in range(SPEC.limits["batchEvents"] + 1)])
        self.assertEqual(c.exception.status, 413)
        self.refused(ev("task.resume", TASK, {"basis": "x" * SPEC.limits["eventBytes"]}), 413)
        self.refused(ev("task.resume", TASK, {"basis": "x"}, note="台" * 301), 413)
        self.store(ev("task.resume", TASK, {"basis": "x"}, note="𝄞" * 300))

    def test_stops_at_the_first_refusal(self):  # row 38
        status, results = self.ledger.submit([ev("task.resume", TASK, {"basis": "a"}),
                                              ev("task.resume", TASK, {"basis": "b"}, expect=5),
                                              ev("task.resume", TASK, {"basis": "c"}, expect=1)])
        self.assertEqual(status, 409)
        self.assertEqual([r["status"] for r in results], [201, 409])

    def test_chain_import_refusals(self):  # row 44
        e = ev("task.resume", TASK, {"basis": "x"})
        good = {**e, "seq": 1, "prev": L.ZERO_HASH}
        good["hash"] = L.event_hash(good)
        for name, bad in (("seq", {**good, "seq": 2}), ("prev", {**good, "prev": "1" * 64}),
                          ("hash", {**good, "hash": "2" * 64})):
            with self.subTest(name):
                status, results = self.ledger.submit([bad], chain=True)
                self.assertEqual(status, 409, results)
                self.assertIn("chain breaks", results[0]["error"])
        self.store(good, chain=True)

    def test_one_writer_thread(self):  # row 33
        seen = set()
        inner = self.ledger._store_one

        def spy(*args):
            seen.add(threading.get_ident())
            return inner(*args)

        self.ledger._store_one = spy
        errors = []

        def writer(k):
            task = f"koine/0.3/A05/T{k:02d}"
            last = 0
            for i in range(10):
                status, results = self.ledger.submit([ev("task.resume", task, {"basis": str(i)}, expect=last)])
                if status != 200:
                    errors.append(results)
                    return
                last = results[0]["seq"]

        threads = [threading.Thread(target=writer, args=(k,)) for k in range(8)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        self.assertEqual(errors, [])
        self.assertEqual(seen, {self.ledger.writer_ident})
        seqs = [r[0] for r in sqlite3.connect(self.path).execute("SELECT seq FROM events ORDER BY seq")]
        self.assertEqual(seqs, list(range(1, 81)))
        before = self.ledger.projection_text()
        self.reopen()
        self.assertEqual(self.ledger.projection_text(), before)


class Numbers(LedgerCase):
    def lease(self, prefix, start, end, mode="ledger", expect=None, project="koine"):
        group = "shadow" if mode == "shadow" else "main"
        e = ev("id.lease", prefix, {"from": start, "to": end}, mode=mode, project=project,
               expect=self.subject_seq(prefix, group) if expect is None else expect)
        return self.ledger.submit([e])

    def test_quote_from_the_floor(self):  # rows 39, 87
        self.assertEqual(self.ledger.quote("DD", "ledger")["from"], 1)
        self.put(floor("DD", 204))
        q = self.ledger.quote("DD", "ledger")
        self.assertEqual((q["from"], q["until"], q["expect"]), (205, None, 0))
        status, results = self.lease("DD", 200, 209)
        self.assertEqual(status, 409)
        self.assertIn("floor", results[0]["error"])
        self.assertEqual(self.lease("DD", 205, 214)[0], 200)
        self.assertEqual(self.ledger.quote("DD", "ledger")["from"], 215)

    def test_overlap(self):  # row 24
        self.put(floor("DD", 204))
        self.lease("DD", 205, 214)
        status, results = self.lease("DD", 214, 220)
        self.assertEqual(status, 409)
        self.assertIn("overlaps", results[0]["error"])

    def test_returned_numbers_come_first_void_never(self):  # rows 24, 68
        self.put(floor("DD", 204), floor("OD-D", 235))
        self.lease("DD", 205, 214)
        self.put(ev("id.return", "DD", {"from": 210, "to": 214}))
        q = self.ledger.quote("DD", "ledger")
        self.assertEqual((q["from"], q["until"]), (210, None))
        self.lease("DD", 215, 220)
        q = self.ledger.quote("DD", "ledger")
        self.assertEqual((q["from"], q["until"]), (210, 214))
        self.assertEqual(self.lease("DD", 210, 214)[0], 200)  # a returned range is leased again
        self.lease("OD-D", 236, 245)
        self.put(ev("id.void", "OD-D", {"from": 243, "to": 245}))
        self.assertEqual(self.ledger.quote("OD-D", "ledger")["from"], 246)
        self.assertEqual(self.lease("OD-D", 243, 243)[0], 409)

    def test_shadow_leases_take_no_numbers_and_drop_at_cutover(self):  # rows 7, 88
        self.put(floor("DD", 204), floor("KD", 99, project="krepi"))
        self.assertEqual(self.lease("DD", 205, 214, mode="shadow")[0], 200)
        self.assertEqual(self.lease("KD", 100, 109, mode="shadow", project="krepi")[0], 200)
        self.assertEqual(self.ledger.quote("DD", "ledger")["from"], 205)  # main is untouched
        self.assertEqual(self.ledger.quote("DD", "shadow")["from"], 215)
        self.assertEqual(self.lease("DD", 205, 214)[0], 200)
        self.assertEqual(self.ledger.quote("DD", "shadow")["from"], 215)  # shadow skips main's numbers too
        self.put(ev("cutover", "koine", {"stage": "0.3", "commit": "c" * 40, "deadline": "2027-01-04"}))
        shadow = self.ledger.state()["projection"]["groups"]["shadow"]["leases"]
        self.assertEqual(sorted(shadow), ["KD"])  # koine's trial leases are dropped, krepi's stay
        self.assertEqual(self.ledger.quote("DD", "shadow")["from"], 215)

    def test_rollback_floor(self):  # row 87
        self.put(floor("DD", 204))
        self.lease("DD", 205, 214)
        self.put(ev("id.return", "DD", {"from": 210, "to": 214}),
                 ev("rollback", "koine", {"stage": "0.3", "commit": "c" * 40}))
        self.assertEqual(self.ledger.quote("DD", "ledger")["from"], 215)

    def test_concurrent_leases_do_not_collide(self):  # rows 39, 85
        self.put(floor("DD", 204))
        barrier = threading.Barrier(2)
        got = []

        def take():
            q = self.ledger.quote("DD", "ledger")
            barrier.wait()  # both quotes are read before either lease is stored
            status, _ = self.lease("DD", q["from"], q["from"] + 9, expect=q["expect"])
            if status != 200:
                q = self.ledger.quote("DD", "ledger")
                status, _ = self.lease("DD", q["from"], q["from"] + 9, expect=q["expect"])
            got.append((status, q["from"]))

        threads = [threading.Thread(target=take) for _ in range(2)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        self.assertEqual(sorted(got), [(200, 205), (200, 215)])
        segs = self.ledger.state()["projection"]["groups"]["main"]["leases"]["DD"]["segments"]
        self.assertEqual([(s["from"], s["to"]) for s in segs], [(205, 214), (215, 224)])


class Servers:
    def __init__(self, root, ledger=True, wait_hook=None):
        root = Path(root)
        site = root / "site"
        site.mkdir()
        (site / "index.html").write_text("<!doctype html><title>atlas</title>")
        self.ledger = L.Ledger(root / "ledger.sqlite3", SPEC, wait_hook=wait_hook) if ledger else None
        self.logs = []
        self.pages, self.upload = make_servers(Site(site), Store(root / "volume"), TOKEN, COMMIT, port=0,
                                               upload_port=0, log=self.logs.append, ledger=self.ledger,
                                               ledger_token=LEDGER_TOKEN if ledger else None)
        for s in (self.pages, self.upload):
            threading.Thread(target=s.serve_forever, daemon=True).start()

    def stop(self):
        for s in (self.pages, self.upload):
            s.shutdown()
            s.server_close()
        if self.ledger:
            self.ledger.close()

    def call(self, server, method, path, body=None, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=60)
        try:
            c.request(method, path, body=body, headers=headers or {})
            r = c.getresponse()
            data = r.read()
            return r.status, json.loads(data or b"null")
        finally:
            c.close()

    def post(self, path, value, token=LEDGER_TOKEN, raw=None):
        body = raw if raw is not None else json.dumps(value).encode()
        return self.call(self.upload, "POST", path, body,
                         {"Content-Length": str(len(body)), "Authorization": f"Bearer {token}"})

    def get(self, path, token=LEDGER_TOKEN):
        return self.call(self.upload, "GET", path, headers={"Authorization": f"Bearer {token}"})


class Endpoints(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.hook = threading.Event()
        self.s = Servers(self.tmp.name, wait_hook=self.hook.set)

    def tearDown(self):
        self.s.stop()
        self.tmp.cleanup()

    def test_events(self):  # rows 38, 43
        status, body = self.s.post("/api/ledger/events", {"events": [ev("task.resume", TASK, {"basis": "x"})]})
        self.assertEqual((status, body["results"][0]["seq"], body["seq"]), (200, 1, 1))
        status, body = self.s.post("/api/ledger/events", {"events": [ev("task.resume", TASK, {"basis": "y"}, expect=9)]})
        self.assertEqual((status, body["results"][0]["status"]), (409, 409))
        status, body = self.s.post("/api/ledger/events", {"events": [{**ev("task.resume", TASK, {"basis": "y"}), "x": 1}]})
        self.assertEqual(status, 400)
        self.assertEqual(self.s.post("/api/ledger/events", None, raw=b'{"events": [{"expect": 1.0}]}')[0], 400)
        self.assertEqual(self.s.post("/api/ledger/events", None, raw=b"not json")[0], 400)
        self.assertEqual(self.s.post("/api/ledger/events", {"events": [], "x": 1})[0], 400)
        self.assertEqual(self.s.post("/api/ledger/events", {"events": []})[0], 400)
        many = [ev("task.resume", TASK, {"basis": str(i)}) for i in range(101)]
        self.assertEqual(self.s.post("/api/ledger/events", {"events": many})[0], 413)
        # replay and a broken chain over HTTP (rows 44, 45)
        first = ev("task.resume", TASK, {"basis": "z"}, expect=1)
        self.assertEqual(self.s.post("/api/ledger/events", {"events": [first]})[0], 200)
        status, body = self.s.post("/api/ledger/events", {"events": [first]})
        self.assertEqual((status, body["results"][0]["duplicate"], body["seq"]), (200, True, 2))
        stray = {**ev("task.resume", TASK, {"basis": "w"}, expect=2), "seq": 3, "prev": "1" * 64}
        stray["hash"] = L.event_hash(stray)
        self.assertEqual(self.s.post("/api/ledger/events", {"events": [stray], "import": True})[0], 409)
        self.assertEqual(self.s.post("/api/ledger/events", {"events": [stray], "import": "yes"})[0], 400)
        c = http.client.HTTPConnection("127.0.0.1", self.s.upload.server_port, timeout=60)
        try:  # the length alone is refused, before the body is read
            c.putrequest("POST", "/api/ledger/events")
            c.putheader("Content-Length", str(100 * 16384 + 65537))
            c.putheader("Authorization", f"Bearer {LEDGER_TOKEN}")
            c.endheaders()
            self.assertEqual(c.getresponse().status, 413)
        finally:
            c.close()
        status, _ = self.s.call(self.s.upload, "POST", "/api/ledger/events", b"{}",
                                {"Transfer-Encoding": "chunked", "Authorization": f"Bearer {LEDGER_TOKEN}"})
        self.assertEqual(status, 411)

    def test_tokens(self):  # row 42
        e = {"events": [ev("task.resume", TASK, {"basis": "x"})]}
        self.assertEqual(self.s.post("/api/ledger/events", e, token=TOKEN)[0], 401)
        self.assertEqual(self.s.post("/api/ledger/lease", {"prefix": "DD", "mode": "ledger"}, token=TOKEN)[0], 401)
        self.assertEqual(self.s.get("/api/ledger/wait?after=0&timeout=0", token=TOKEN)[0], 401)
        status, _ = self.s.call(self.s.upload, "PUT", "/api/bundle", b"",
                                {"Content-Length": "0", "Authorization": f"Bearer {LEDGER_TOKEN}"})
        self.assertEqual(status, 401)
        with self.assertRaises(SystemExit):
            make_servers(Site(Path(self.tmp.name) / "site"), Store(Path(self.tmp.name) / "v2"), TOKEN, COMMIT,
                         port=0, upload_port=0, ledger=self.s.ledger, ledger_token=TOKEN)
        tokens = Path(self.tmp.name)
        (tokens / "same").write_text(TOKEN)
        with self.assertRaisesRegex(SystemExit, "differ"):
            open_ledger(tokens / "x.sqlite3", tokens / "same", FIXTURES / "spec.json", TOKEN)
        with self.assertRaisesRegex(SystemExit, "needs --ledger-token-file"):
            open_ledger(tokens / "x.sqlite3", None, None, TOKEN)
        with self.assertRaisesRegex(SystemExit, "ledger spec"):
            (tokens / "other").write_text(LEDGER_TOKEN)
            open_ledger(tokens / "x.sqlite3", tokens / "other", tokens / "missing.json", TOKEN)

    def test_methods(self):  # rows 38–41
        self.assertEqual(self.s.call(self.s.upload, "GET", "/api/ledger/events",
                                     headers={"Authorization": f"Bearer {LEDGER_TOKEN}"})[0], 405)
        self.assertEqual(self.s.post("/api/ledger/wait", {})[0], 405)
        self.assertEqual(self.s.call(self.s.upload, "DELETE", "/api/ledger/lease")[0], 405)

    def test_lease(self):  # row 39
        status, q = self.s.post("/api/ledger/lease", {"prefix": "DD", "mode": "ledger"})
        self.assertEqual((status, q["from"], q["until"], q["expect"]), (200, 1, None, 0))
        self.assertEqual(self.s.post("/api/ledger/lease", {"prefix": "ZZ", "mode": "ledger"})[0], 400)
        self.assertEqual(self.s.post("/api/ledger/lease", {"prefix": "DD"})[0], 400)
        self.assertEqual(self.s.post("/api/ledger/lease", {"prefix": "DD", "mode": "live"})[0], 400)

    def test_wait(self):  # row 40
        status, body = self.s.get("/api/ledger/wait?after=0&timeout=0")
        self.assertEqual((status, body), (200, {"seq": 0, "events": []}))
        self.s.post("/api/ledger/events", {"events": [ev("task.resume", TASK, {"basis": "x"})]})
        status, body = self.s.get("/api/ledger/wait?after=0&timeout=0")
        self.assertEqual((body["seq"], [e["seq"] for e in body["events"]]), (1, [1]))
        self.assertEqual(body["events"][0]["payload"], {"basis": "x"})
        got = {}
        self.hook.clear()
        waiter = threading.Thread(target=lambda: got.update(r=self.s.get(f"/api/ledger/wait?after=1&timeout={60}")))
        waiter.start()
        self.assertTrue(self.hook.wait(60))  # the poll is waiting; now an event arrives
        self.s.post("/api/ledger/events", {"events": [ev("task.resume", TASK, {"basis": "y"}, expect=1)]})
        waiter.join()
        self.assertEqual([e["seq"] for e in got["r"][1]["events"]], [2])
        for q in ("after=-1", "timeout=1", "after=0&timeout=61", "after=x"):
            self.assertEqual(self.s.get(f"/api/ledger/wait?{q}")[0], 400, q)

    def test_state(self):  # row 41
        self.s.post("/api/ledger/events", {"events": [ev("batch.open", TASK, {"batch": 1, "criteria": ["D1"]})]})
        status, body = self.s.call(self.s.pages, "GET", "/api/ledger/state", headers={"X-authentik-username": "o"})
        self.assertEqual(status, 200)
        self.assertEqual(body["projection"]["groups"]["main"]["tasks"][TASK]["batch"], 1)
        self.assertEqual(self.s.call(self.s.pages, "GET", "/api/ledger/state")[0], 401)
        self.assertEqual(self.s.call(self.s.pages, "POST", "/api/ledger/state", b"",
                                     {"Content-Length": "0", "X-authentik-username": "o"})[0], 405)


class WithoutLedger(unittest.TestCase):
    def test_paths_are_absent(self):
        with tempfile.TemporaryDirectory() as tmp:
            s = Servers(tmp, ledger=False)
            try:
                self.assertEqual(s.post("/api/ledger/events", {"events": []})[0], 404)
                self.assertEqual(s.get("/api/ledger/wait?after=0")[0], 404)
                self.assertEqual(s.call(s.pages, "GET", "/api/ledger/state", headers={"X-authentik-username": "o"})[0], 404)
            finally:
                s.stop()


if __name__ == "__main__":
    unittest.main()
