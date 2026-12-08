"""The ledger (koine/0.3/A05/T00 batch 1, D1 and D2): the samples both languages answer alike
(tests/fixtures/ledger/: JCS, form, chain, projection, the fixed-seed chain, the edge projection,
the order of strings), the store (WAL, synchronous=FULL, one writer thread, the table, the form and
chain at start, a projection that fails after a write, idempotency, `expect`, the numbers: floor,
returned and void numbers, shadow leases, concurrent leases, main events of any mode) and the four
endpoints with their tokens and refusals.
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
        self.ledger = L.Ledger(self.path, SPEC, init=True)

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
            out += self.store({**e, "expect": self.subject_seq(e["subject"], L.group_of_event(SPEC, e))})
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
        prev = SPEC.zero_hash
        for e in load("events.json"):
            self.assertEqual(e["prev"], prev)
            self.assertEqual(L.event_hash(e), e["hash"])
            prev = e["hash"]

    def test_projection_replay(self):
        events = load("events.json")
        self.assertEqual(L.jcs(L.replay(SPEC, events)), load("projection.json")["final"])

    def test_edge_projection(self):  # row 37 (M3): keys like __proto__, criteria above the BMP
        edge = load("projection-edge.json")
        self.assertEqual(L.jcs(L.replay(SPEC, edge["events"])), edge["final"])

    def test_sort_by_code_point(self):  # row 37 (M3)
        sort = load("sort.json")
        self.assertEqual(sorted(sort["input"]), sort["sorted"])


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

    def test_rebuild_of_the_fixture_chain_matches_each_step(self):  # rows 37, 44, 89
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
        self.assertEqual(rows[0][1], SPEC.zero_hash)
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
        with self.assertRaisesRegex(L.LedgerError, r"seq 1: the chain breaks \(hash\)"):
            L.Ledger(self.path, SPEC)
        self.ledger = L.Ledger(Path(self.tmp.name) / "other.sqlite3", SPEC, init=True)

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
        self.assertEqual([r.get("status") for r in results], [201, 409, None])
        self.assertTrue(results[2]["skipped"])

    def test_chain_rebuild_refusals(self):  # row 44
        e = ev("task.resume", TASK, {"basis": "x"})
        good = {**e, "seq": 1, "prev": SPEC.zero_hash}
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


class Robustness(LedgerCase):
    def test_random_chain_rebuilds_step_by_step_and_restarts(self):  # row 37 (M6): the fixed-seed sequence
        random = load("random.json")
        for i, e in enumerate(random["events"]):
            self.store(e, chain=True)
            self.assertEqual(hashlib.sha256(self.ledger.projection_text().encode()).hexdigest(), random["steps"][i], i + 1)
        self.assertEqual(self.ledger.projection_text(), random["final"])
        self.reopen()
        self.assertEqual(self.ledger.projection_text(), random["final"])
        self.assertEqual(self.ledger.head()["seq"], random["count"])

    def opens_within(self, path, seconds=30):
        box = {}

        def opener():
            try:
                L.Ledger(path, SPEC)
                box["r"] = "opened"
            except L.LedgerError as e:
                box["r"] = e

        t = threading.Thread(target=opener, daemon=True)
        t.start()
        t.join(seconds)
        self.assertIn("r", box, "the ledger hung at start")
        return box["r"]

    def test_start_refuses_a_stored_event_of_another_form(self):  # row 1 (M1)
        self.ledger.close()
        for name, payload, body in (("payload a list", [1], None), ("body a list", None, "[]")):
            with self.subTest(name):
                path = Path(self.tmp.name) / f"{name.replace(' ', '-')}.sqlite3"
                L.Ledger(path, SPEC, init=True).close()
                conn = sqlite3.connect(path)
                if body is None:
                    e = {**ev("batch.open", TASK, {"batch": 1, "criteria": []}), "payload": payload, "seq": 1, "prev": "0" * 64}
                    e["hash"] = L.event_hash(e)
                    text, h = L.jcs(e), e["hash"]
                else:
                    text, h = body, "0" * 64
                conn.execute("INSERT INTO events VALUES (1, 'stored-0001', ?, ?, 0, 'ledger', 'batch.open', 's', ?)",
                             ("0" * 64, h, text))
                conn.commit()
                conn.close()
                got = self.opens_within(path)
                self.assertIsInstance(got, L.LedgerError)
                self.assertIn("seq 1", str(got))
        self.ledger = L.Ledger(self.path, SPEC)

    def test_a_projection_that_fails_after_the_write_marks_the_ledger_broken(self):  # row 37 (M1)
        real = L.apply_event
        calls = []

        def failing(spec, p, e):
            calls.append(e["seq"])
            raise TypeError("simulated")

        L.apply_event = failing
        try:
            status, results = self.ledger.submit([ev("task.resume", TASK, {"basis": "x"})])
        finally:
            L.apply_event = real
        self.assertEqual((status, calls), (503, [1]))
        self.assertIn("broken", results[0]["error"])
        for call in (lambda: self.ledger.submit([ev("task.resume", TASK, {"basis": "y"}, expect=1)]),
                     lambda: self.ledger.quote("DD", "ledger"), self.ledger.state):
            with self.assertRaises(L.Refused) as c:
                call()
            self.assertEqual(c.exception.status, 503)
        self.reopen()  # the event was stored; a restart applies it again
        self.assertEqual(self.ledger.head()["seq"], 1)
        self.assertEqual(self.subject_seq(TASK), 1)

    def test_deep_nesting_is_refused_before_any_recursion(self):  # row 43 (M2)
        for n in (600, 5000, 50000):
            v = []
            for _ in range(n):
                v = [v]
            self.assertTrue(L.deeper_than(v, 32))
            deep = ev("genesis", "koine", {"fact": "task.row", "value": {"x": v}, "source": "koine@c0ffee00:a.md:1"},
                      mode="derived", source="importer")
            self.assertEqual(L.validate_event(SPEC, deep)[0], 400)

    def test_skipped_after_the_first_refusal(self):  # row 38 (L4)
        status, results = self.ledger.submit([ev("task.resume", TASK, {"basis": "a"}, expect=3),
                                              ev("task.resume", TASK, {"basis": "b"}),
                                              ev("task.resume", TASK, {"basis": "c"})])
        self.assertEqual(status, 409)
        self.assertEqual([r.get("status") for r in results], [409, None, None])
        self.assertEqual([r.get("skipped") for r in results], [None, True, True])
        self.assertEqual(self.ledger.head()["seq"], 0)

    def test_missing_file_needs_init(self):  # row 31 (L7)
        with self.assertRaisesRegex(L.LedgerError, "--ledger-init"):
            L.Ledger(Path(self.tmp.name) / "absent.sqlite3", SPEC)

    def test_journal_mode_must_be_wal(self):  # row 31 (L3)
        with self.assertRaisesRegex(L.LedgerError, "cannot use WAL"):
            L.Ledger(":memory:", SPEC, init=True)

    def test_three_states_of_criteria(self):  # row 37 (L8)
        # D3 is rejected and then confirmed by a later record: it leaves the rejected state (V5)
        # before the last event, the plan change's reopen
        t = L.replay(SPEC, load("events.json")[:-1])["groups"]["main"]["tasks"][TASK]
        self.assertEqual((t["checked"], t["pending"], t["rejected"]), (["D1", "D3"], [], ["D2"]))

    def test_a_reopen_unchecks_the_criteria_it_names(self):  # koine/0.3/A05/T01 inventory no 11, 29
        events = load("events.json")
        self.assertEqual((events[-1]["type"], events[-1]["payload"]["claim"]), ("claim.confirm", "merged"))
        g = L.replay(SPEC, events)["groups"]["main"]
        self.assertEqual(g["tasks"][TASK]["checked"], ["D3"])
        self.assertEqual(g["tasks"][TASK]["rejected"], ["D2"])
        self.assertEqual(g["tasks"]["koine/0.3/A05/T01"]["checked"], ["D1"])
        # the last confirmation on the task before the reopen, checking D1 again in a later record
        last = next(e for e in reversed(events[:-1]) if e["type"] == "claim.confirm" and e["subject"] == TASK)
        again = {**last, "seq": len(events) + 1,
                 "payload": {"claim": "checked", "record": "progress/history/koine/2026-12-08-a05-t00-batch3.md",
                             "values": {"criteria_checked": ["D1"]}, "commit": "c" * 40}}
        self.assertEqual(L.replay(SPEC, [*events, again])["groups"]["main"]["tasks"][TASK]["checked"], ["D1", "D3"])

    def test_genesis_facts_act_as_their_kinds(self):  # koine/0.3/A05/T02 inventory no 13, 16, 17 (shared/ledger/genesis.ts)
        g = L.replay(SPEC, load("events.json"))["groups"]["main"]
        self.assertEqual({k: v for k, v in g["slots"]["kyto"]["0.1"].items() if k != "seq"}, {"slots": 2, "decision": "OD-M12", "date": "2026-12-05"})
        # N preset for 0.4 while 0.3 runs: each stage keeps its own (DD-233; review 1, M-2)
        self.assertEqual({s: v["slots"] for s, v in g["slots"]["koine"].items()}, {"0.3": 4, "0.4": 2})
        self.assertEqual(g["decisions"]["OD-D230"]["state"], "answered")
        self.assertNotIn("OD-D246", g["decisions"])
        self.assertEqual((g["tasks"]["koine/0.3/C00/T05"]["stopped"], g["tasks"]["koine/0.3/C00/T05"]["work"]), (False, "PLANNED"))
        self.assertEqual((g["tasks"]["koine/0.3/C00/T04"]["paused"], g["tasks"]["koine/0.3/C00/T04"]["work"]), (True, "BLOCKED"))
        self.assertEqual(g["tasks"]["koine/0.3/G00/T04"]["wait"], {"reason": "owner-decision", "criteria": [], "on": "—", "until": "—"})

    def test_counts_by_criterion_reference_and_the_result(self):  # row 29 (DD-209)
        g = L.replay(SPEC, load("events.json"))["groups"]["main"]
        self.assertEqual(g["tasks"][TASK]["progress"], {"D1": "41/41", "D5": "1/6"})
        self.assertEqual(g["tasks"]["koine/0.3/A05/T01"]["progress"], {"D2": "3/9"})
        self.assertEqual(g["tasks"][TASK]["result"], "PASS")
        self.assertNotIn("verdict", g["tasks"][TASK])

    def test_shadow_acks_go_with_the_acknowledging_project(self):  # row 26 (batch 2 verification r2)
        def ev(seq, typ, subject, payload, project):
            return {"seq": seq, "type": typ, "project": project, "subject": subject, "mode": "shadow", "payload": payload}
        events = [
            ev(1, "notice.send", "koine", {"to": ["krepi", "kalyx"], "about": "a", "kind": "consult"}, "koine"),
            ev(2, "notice.ack", "krepi", {"notice": 1, "from": "krepi", "summary": "s"}, "krepi"),
            ev(3, "notice.ack", "kalyx", {"notice": 1, "from": "kalyx", "summary": "s"}, "kalyx"),
        ]
        self.assertEqual(L.replay(SPEC, events)["groups"]["shadow"]["notices"]["1"]["acked"], ["kalyx", "krepi"])
        cut = ev(4, "cutover", "krepi", {"stage": "0.1", "commit": "c" * 40, "deadline": "2027-01-04"}, "krepi")
        self.assertEqual(L.replay(SPEC, [*events, cut])["groups"]["shadow"]["notices"]["1"]["acked"], ["kalyx"])

    def test_cross_group_ack_and_criteria_others(self):  # rows 26, 29 (batch 2 review 1 M7, verification N2)
        events = load("events.json")
        g = L.replay(SPEC, events)["groups"]
        self.assertEqual(g["main"]["notices"]["46"]["acked"], [])
        self.assertEqual(g["shadow"]["acks"], {"46": ["krepi"]})
        cut = {"seq": len(events) + 1, "type": "cutover", "project": "krepi", "subject": "krepi", "mode": "shadow",
               "payload": {"stage": "0.1", "commit": "c" * 40, "deadline": "2027-01-04"}}
        after = L.replay(SPEC, [*events, cut])["groups"]
        self.assertEqual(after["shadow"]["acks"], {})
        self.assertEqual(after["main"]["notices"]["46"]["acked"], [])
        self.assertEqual(g["main"]["tasks"]["koine/0.3/A05/T01"]["checked"], ["D1"])
        self.assertEqual(L.replay(SPEC, events[:-1])["groups"]["main"]["tasks"][TASK]["checked"], ["D1", "D3"])

    def test_findings_in_the_projection(self):  # koine/0.3/A03/T01 inventory no 25–33 (发现; projection.ts)
        events = load("events.json")
        g = L.replay(SPEC, events)["groups"]
        f = g["main"]["findings"]["DD-205"]
        self.assertEqual((f["state"], f["severity"], f["assignees"], f["pending"]), ("RESOLVED", "高", ["koine/0.3/A05/T01"], []))
        self.assertEqual(f["suggestion"], "建议改归 koine/0.3/A05/T01；补记（2026-12-04，koine#1036）：复核时补的依据")
        self.assertEqual((g["main"]["findings"]["DD-206"]["state"], g["main"]["findings"]["DD-206"]["to_id"]), ("TRANSFERRED", ["KD-300", "CD-40"]))
        self.assertEqual(g["main"]["findings"]["KD-300"]["from_id"], "DD-206")
        self.assertEqual((g["main"]["findings"]["DD-206"]["severity"], g["shadow"]["findings"]["DD-206"]["severity"]), ("中", "低"))
        self.assertEqual(g["main"]["findings"]["DD-190"]["text"], "导入的行")
        proposed = next(e["seq"] for e in events if e["type"] == "claim.propose" and e["subject"] == "DD-205")
        self.assertEqual(L.replay(SPEC, events[:proposed])["groups"]["main"]["findings"]["DD-205"]["pending"],
                         ["resolves progress/history/koine/2026-12-06-a05-t00-batch1.md"])
        cut = {"seq": len(events) + 1, "type": "cutover", "project": "koine", "subject": "koine", "mode": "ledger",
               "payload": {"stage": "0.3", "commit": "c" * 40, "deadline": "2027-01-04"}}
        self.assertEqual(L.replay(SPEC, [*events, cut])["groups"]["shadow"]["findings"], {})

    def test_la_day_is_the_time_zone_databases(self):  # koine/0.3/A03/T01 inventory no 30 (finding.note's date)
        import datetime
        try:
            from zoneinfo import ZoneInfo
            tz = ZoneInfo("America/Los_Angeles")
        except Exception:  # no time zone database on this machine: the edge fixture still compares the two sides
            self.skipTest("no time zone database")
        utc = datetime.timezone.utc
        t = datetime.datetime(2007, 1, 1, tzinfo=utc)
        while t.year < 2031:
            self.assertEqual(L.la_day(t.strftime("%Y-%m-%dT%H:%M:%SZ")), t.astimezone(tz).date().isoformat())
            t += datetime.timedelta(hours=7, minutes=13)
        for y in range(2007, 2031):
            for month, days in ((3, range(7, 16)), (11, range(1, 9))):
                for day in days:
                    for h in range(6, 12):
                        for back in (1, 0):
                            u = datetime.datetime(y, month, day, h, tzinfo=utc) - datetime.timedelta(seconds=back)
                            self.assertEqual(L.la_day(u.strftime("%Y-%m-%dT%H:%M:%SZ")), u.astimezone(tz).date().isoformat())
        for bad in ("2006-07-01T12:00:00Z", "2026-02-29T12:00:00Z", "2026-12-05T24:00:00Z", "2026-12-05T12:00:60Z",
                    "2026-12-05T12:00:00+00:00", "2026-12-05", 20261205, None):
            self.assertEqual(L.la_day(bad), "")

    def test_a_file_without_the_events_table_needs_init(self):  # row 31 (V4)
        for name, prep in (("empty file", lambda p: p.write_bytes(b"")),
                           ("database without the table", lambda p: sqlite3.connect(p).execute("CREATE TABLE other (x)").connection.commit())):
            with self.subTest(name):
                path = Path(self.tmp.name) / f"{name.replace(' ', '-')}.sqlite3"
                prep(path)
                with self.assertRaisesRegex(L.LedgerError, "no events table; pass --ledger-init"):
                    L.Ledger(path, SPEC)
                L.Ledger(path, SPEC, init=True).close()
                L.Ledger(path, SPEC).close()  # created once, it opens without the flag

    def test_a_full_store_answers_507_and_stays_usable(self):  # row 38 (V2), through the real store
        pages = self.ledger._call(lambda conn: conn.execute("PRAGMA page_count").fetchone()[0])
        self.ledger._call(lambda conn: conn.execute(f"PRAGMA max_page_count={pages + 2}").fetchone())
        tmp = Path(self.tmp.name)
        (tmp / "site").mkdir()
        (tmp / "site" / "index.html").write_text("<!doctype html><title>a</title>")
        logs = []
        page_srv, upload = make_servers(Site(tmp / "site"), Store(tmp / "volume"), TOKEN, COMMIT, port=0, upload_port=0,
                                        log=logs.append, ledger=self.ledger, ledger_token=LEDGER_TOKEN)
        for srv in (page_srv, upload):
            threading.Thread(target=srv.serve_forever, daemon=True).start()
        try:
            answers = []
            for i in range(40):
                body = json.dumps({"events": [ev("task.resume", TASK, {"basis": "台" * 1500}, expect=self.ledger.head()["seq"])]}).encode()
                c = http.client.HTTPConnection("127.0.0.1", upload.server_port, timeout=60)
                try:
                    c.request("POST", "/api/ledger/events", body, {"Content-Length": str(len(body)), "Authorization": f"Bearer {LEDGER_TOKEN}"})
                    r = c.getresponse()
                    answers.append((r.status, json.loads(r.read())))
                finally:
                    c.close()
                if r.status != 200:
                    break
            status, answer = answers[-1]
            self.assertEqual(status, 507, answers)
            self.assertIn("disk is full", answer["error"])
            self.assertIsNone(self.ledger._broken)
            head = self.ledger.head()["seq"]
            self.assertEqual(head, len(answers) - 1)
            self.assertEqual(json.loads(self.ledger.projection_text())["seq"], head)
            self.ledger._call(lambda conn: conn.execute("PRAGMA max_page_count=1073741823").fetchone())
            self.store(ev("task.resume", TASK, {"basis": "small"}, expect=head))
            self.assertTrue(any("store error" in line for line in logs))
        finally:
            for srv in (page_srv, upload):
                srv.shutdown()
                srv.server_close()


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

    def test_the_shared_adr_prefix(self):  # koine/0.3/A03/T01 no 20; OD-D301 questions 2 and 4
        self.put(floor("ADR", 83))
        self.assertEqual(self.ledger.quote("ADR", "ledger")["from"], 84)
        self.assertEqual(self.lease("ADR", 84, 84, project="kalyx")[0], 200)
        q = self.ledger.quote("ADR", "ledger")
        self.assertEqual((q["from"], q["expect"]), (85, self.subject_seq("ADR", "main")))
        self.assertEqual(self.lease("ADR", 85, 85)[0], 200)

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

    def test_returned_numbers_cannot_be_returned_again_nor_across_a_gap(self):  # rows 24, 68 (V5)
        self.lease("OD-D", 1, 10)
        self.put(ev("id.return", "OD-D", {"from": 1, "to": 4}))
        again = ev("id.return", "OD-D", {"from": 1, "to": 4}, expect=self.subject_seq("OD-D"))
        self.assertIn("only leased numbers", self.refused(again, 409))
        self.lease("OD-D", 11, 15)
        self.lease("OD-D", 31, 35)  # 16–30 are free: a gap
        self.put(ev("id.return", "OD-D", {"from": 13, "to": 14}))  # within one lease
        across = ev("id.return", "OD-D", {"from": 15, "to": 31}, expect=self.subject_seq("OD-D"))
        self.assertIn("only leased numbers", self.refused(across, 409))
        adjacent = ev("id.return", "OD-D", {"from": 9, "to": 12}, expect=self.subject_seq("OD-D"))
        self.store(adjacent)  # two adjacent leases, no gap: allowed

    def test_only_leased_numbers_are_returned(self):  # rows 24, 68 (M4)
        self.lease("OD-D", 1, 10)
        self.put(ev("id.void", "OD-D", {"from": 8, "to": 10}))
        for start, end, why in ((8, 10, "void"), (5, 9, "partly void"), (20, 30, "never leased"), (10, 11, "past the lease")):
            with self.subTest(why):
                e = ev("id.return", "OD-D", {"from": start, "to": end}, expect=self.subject_seq("OD-D"))
                self.assertIn("only leased numbers", self.refused(e, 409))
        q = self.ledger.quote("OD-D", "ledger")
        self.assertEqual((q["from"], q["until"]), (11, None))
        self.assertEqual(self.lease("OD-D", 8, 10)[0], 409)  # void stays void
        self.put(ev("id.return", "OD-D", {"from": 6, "to": 7}))
        self.assertEqual(self.ledger.quote("OD-D", "ledger")["from"], 6)
        # a shadow lease cannot be returned in main, nor a main lease in shadow
        self.lease("DD", 1, 5, mode="shadow")
        e = ev("id.return", "DD", {"from": 4, "to": 5}, expect=self.subject_seq("DD"))
        self.assertEqual(self.refused(e, 409).count("main"), 1)

    def test_main_events_act_on_main_in_any_mode(self):  # rows 7, 87, 88 (M5)
        self.put(floor("DD", 10))
        self.lease("DD", 11, 20)
        self.lease("DD", 21, 30, mode="shadow")
        self.put(ev("rollback", "koine", {"stage": "0.3", "commit": "c" * 40}, mode="shadow"))
        groups = self.ledger.state()["projection"]["groups"]
        self.assertEqual(groups["main"]["leases"]["DD"]["floor"], 20)  # main's floor, not shadow's
        self.assertEqual(groups["shadow"]["leases"]["DD"]["floor"], 0)
        self.assertEqual(groups["main"]["cutovers"]["koine"]["state"], "rollback")
        self.assertEqual(self.ledger.quote("DD", "ledger")["from"], 21)
        self.put(ev("cutover", "koine", {"stage": "0.3", "commit": "c" * 40, "deadline": "2027-01-04"}, mode="shadow"),
                 {**floor("DD", 40), "mode": "shadow"})
        state = self.ledger.state()["projection"]["groups"]
        self.assertEqual(state["main"]["cutovers"]["koine"]["state"], "cutover")
        self.assertEqual(state["shadow"]["cutovers"], {})
        self.assertEqual(state["shadow"]["leases"], {})
        self.assertEqual(state["main"]["leases"]["DD"]["floor"], 40)
        self.assertEqual(state["main"]["subjects"]["koine"], 6)  # expect is checked against main

    def test_void_after_rollback_acts_on_main(self):  # koine/0.3/A05/T02 no 128
        self.put(floor("DD", 10))
        self.lease("DD", 11, 20)
        self.put(ev("rollback", "koine", {"stage": "0.3", "commit": "c" * 40}, mode="shadow"))
        # the session writes the void while the row reads 已回退 (mode shadow); expect is main's
        self.store(ev("id.void", "DD", {"from": 14, "to": 20}, expect=self.subject_seq("DD"), mode="shadow"))
        groups = self.ledger.state()["projection"]["groups"]
        self.assertEqual([(s["from"], s["to"], s["state"]) for s in groups["main"]["leases"]["DD"]["segments"]],
                         [(11, 13, "leased"), (14, 20, "void")])
        self.assertNotIn("DD", groups["shadow"]["leases"])

    def test_trial_void_after_rollback_stays_in_shadow(self):  # OD-D303; koine/0.3/A05/T02 review 1 M-1
        # only a void of numbers main still holds leased acts on main; a trial's lease and void stay in shadow
        self.put(floor("DD", 10))
        self.lease("DD", 11, 20)
        self.put(ev("rollback", "koine", {"stage": "0.3", "commit": "c" * 40}, mode="shadow"))
        # the rollback's void (the unused tail of main's lease) acts on main
        self.store(ev("id.void", "DD", {"from": 14, "to": 20}, expect=self.subject_seq("DD"), mode="shadow"))
        # a trial in the shadow: a lease past main's floor, a void of part of it, and a void reaching past the
        # numbers main holds leased
        self.assertEqual(self.lease("DD", 21, 30, mode="shadow")[0], 200)
        self.store(ev("id.void", "DD", {"from": 25, "to": 30}, expect=self.subject_seq("DD", "shadow"), mode="shadow"))
        self.store(ev("id.void", "DD", {"from": 13, "to": 21}, expect=self.subject_seq("DD", "shadow"), mode="shadow"))
        # a later void of numbers main still holds leased (a stage close's) acts on main
        self.store(ev("id.void", "DD", {"from": 11, "to": 12}, expect=self.subject_seq("DD"), mode="shadow"))
        groups = self.ledger.state()["projection"]["groups"]
        segs = lambda g: [(s["from"], s["to"], s["state"]) for s in groups[g]["leases"]["DD"]["segments"]]  # noqa: E731
        self.assertEqual(segs("main"), [(11, 12, "void"), (13, 13, "leased"), (14, 20, "void")])
        self.assertEqual(segs("shadow"), [(13, 21, "void"), (22, 24, "leased"), (25, 30, "void")])
        self.assertEqual(max(s[1] for s in segs("main")), 20)  # the floor after the rollback stays 20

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
    def __init__(self, root, ledger=True, wait_hook=None, waiter=None):
        root = Path(root)
        site = root / "site"
        site.mkdir()
        (site / "index.html").write_text("<!doctype html><title>atlas</title>")
        self.ledger = L.Ledger(root / "ledger.sqlite3", SPEC, init=True, wait_hook=wait_hook, waiter=waiter) if ledger else None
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
        self.assertEqual(self.s.post("/api/ledger/events", {"events": [stray], "rebuild": True})[0], 409)
        self.assertEqual(self.s.post("/api/ledger/events", {"events": [stray], "rebuild": "yes"})[0], 400)
        self.assertEqual(self.s.post("/api/ledger/events", {"events": [stray], "import": True})[0], 400)  # the old key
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
        (tokens / "other").write_text(LEDGER_TOKEN)
        with self.assertRaisesRegex(SystemExit, "--ledger-init"):
            open_ledger(tokens / "absent.sqlite3", tokens / "other", FIXTURES / "spec.json", TOKEN)
        led, _ = open_ledger(tokens / "new.sqlite3", tokens / "other", FIXTURES / "spec.json", TOKEN, init=True)
        led.close()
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

    def test_body_encodings_and_depth(self):  # rows 43 (L5, M2)
        e = ev("task.resume", TASK, {"basis": "x"})
        body = json.dumps({"events": [e]})
        for name, raw in (("UTF-16", body.encode("utf-16")), ("UTF-8 with a BOM", b"\xef\xbb\xbf" + body.encode()),
                          ("nested 5000 deep", ('{"events":[' + json.dumps({**e, "payload": "P"}).replace('"P"', "[" * 5000 + "]" * 5000) + "]}").encode())):
            with self.subTest(name):
                status, answer = self.s.post("/api/ledger/events", None, raw=raw)
                self.assertEqual(status, 400, answer)
                # refused while parsing (older Python) or by the depth limit (a JSON answer either way)
                self.assertTrue("error" in answer or answer["results"][0]["status"] == 400, answer)
        self.assertEqual(self.s.ledger.head()["seq"], 0)

    def test_store_errors_answer_json_without_detail(self):  # row 38 (M2)
        real = self.s.ledger.submit
        for exc, status in ((sqlite3.OperationalError("database or disk is full"), 507),
                            (sqlite3.OperationalError("database is locked: secret detail"), 503),
                            (RuntimeError("secret detail"), 500)):
            with self.subTest(status):
                def boom(*args, exc=exc):
                    raise exc
                self.s.ledger.submit = boom
                try:
                    got, answer = self.s.post("/api/ledger/events", {"events": [ev("task.resume", TASK, {"basis": "x"})]})
                finally:
                    self.s.ledger.submit = real
                self.assertEqual(got, status)
                self.assertNotIn("secret", json.dumps(answer))
        self.assertFalse(any("secret" in line for line in self.s.logs))

    def test_a_broken_ledger_answers_503_on_every_path(self):  # rows 38–41 (V1), through HTTP
        real = L.apply_event

        def failing(spec, p, e):
            raise TypeError("simulated")

        L.apply_event = failing
        try:
            status, body = self.s.post("/api/ledger/events", {"events": [ev("task.resume", TASK, {"basis": "x"})]})
        finally:
            L.apply_event = real
        self.assertEqual(status, 503)
        later = ev("task.resume", TASK, {"basis": "y"}, expect=1)
        for name, (got, answer) in (
            ("write", self.s.post("/api/ledger/events", {"events": [later]})),
            ("rebuild", self.s.post("/api/ledger/events", {"events": [later], "rebuild": True})),
            ("lease", self.s.post("/api/ledger/lease", {"prefix": "DD", "mode": "ledger"})),
            ("state", self.s.call(self.s.pages, "GET", "/api/ledger/state", headers={"X-authentik-username": "o"})),
        ):
            with self.subTest(name):
                self.assertEqual(got, 503, answer)
                self.assertIn("broken", answer["error"])
        self.assertEqual(self.s.get("/api/ledger/wait?after=0&timeout=0")[0], 200)  # reading the file still works

    def test_state(self):  # row 41
        self.s.post("/api/ledger/events", {"events": [ev("batch.open", TASK, {"batch": 1, "criteria": ["D1"]})]})
        status, body = self.s.call(self.s.pages, "GET", "/api/ledger/state", headers={"X-authentik-username": "o"})
        self.assertEqual(status, 200)
        self.assertEqual(body["projection"]["groups"]["main"]["tasks"][TASK]["batch"], 1)
        self.assertEqual(self.s.call(self.s.pages, "GET", "/api/ledger/state")[0], 401)
        self.assertEqual(self.s.call(self.s.pages, "POST", "/api/ledger/state", b"",
                                     {"Content-Length": "0", "X-authentik-username": "o"})[0], 405)


class InjectedWait(unittest.TestCase):
    def test_a_poll_that_times_out_answers_empty(self):  # row 40 (L1)
        waited = []

        def waiter(cond, predicate, timeout):
            waited.append(timeout)  # the clock: no time passes, the poll times out
            return predicate()

        with tempfile.TemporaryDirectory() as tmp:
            s = Servers(tmp, waiter=waiter)
            try:
                status, body = s.get("/api/ledger/wait?after=0&timeout=17")
                self.assertEqual((status, body, waited), (200, {"seq": 0, "events": []}, [17]))
            finally:
                s.stop()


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
