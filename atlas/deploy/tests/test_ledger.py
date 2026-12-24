"""The ledger (koine/0.3/A05/T00 batch 1, D1 and D2; in PostgreSQL since koine/0.3/A05/T05): the samples
both languages answer alike (tests/fixtures/ledger/: JCS, form, chain, projection, the fixed-seed chain,
the edge projection, the order of strings), the store (the table, UTF8, bodies byte for byte, one writer
thread, the form, JCS, chain and columns at start, a projection that fails after a write, idempotency,
`expect`, the numbers: floor, returned and void numbers, shadow leases, concurrent leases, main events of
any mode), the connections (the single writer's lock, a rebuild request in one transaction, a commit of
unknown outcome, a store behind the server, a read-only store, an unreachable store, the read connection,
the settings and the connection files) and the four endpoints with their tokens and refusals.
Each case runs on a schema of its own in the temporary PostgreSQL (tests/pg.py). Each test names the rows
it covers: of the inventory of koine/0.3/A05/T00 (progress/data/koine-0.3/a05-t00-inventory.tsv, column
`no`), or of the design of koine/0.3/A05/T05 (a05-t05-design.tsv, written "design n")."""

import base64
import hashlib
import http.client
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path

from atlas_server import ledger as L
from atlas_server.server import Site, make_servers, open_ledger
from atlas_server.store import Store

from . import pg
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


PSYCOPG = L.driver()


def open_ledger_on(schema, config=pg.CONFIG, init=False, **kw):
    """A ledger in `schema` of the test PostgreSQL; tests reconnect at once (no 5-second wait)."""
    return L.Ledger(config, SPEC, schema=schema, init=init, reconnect_every=kw.pop("reconnect_every", 0), **kw)


class LedgerCase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.schema = pg.new_schema()
        self.logs = []
        self.ledger = open_ledger_on(self.schema, init=True, log=self.logs.append)

    def tearDown(self):
        self.ledger.close()
        self.tmp.cleanup()

    def reopen(self, **kw):
        self.ledger.close()
        self.ledger = open_ledger_on(self.schema, log=self.logs.append, **kw)

    def sql(self, statement, params=()):
        """Run SQL on the case's schema as the test's own connection (`{t}` is the events table)."""
        with pg.admin() as conn:
            cur = conn.execute(statement.format(t=f'"{self.schema}".events', s=f'"{self.schema}"'), params)
            return cur.fetchall() if cur.description else None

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


# The catalogue as the start's probe P6 read it (koine/0.3/A05/T05 start record, a05-t05-probes.tsv; the
# probe's own queries below): 9 columns, the constraints, no sequence the table owns.
P6 = """seq bigint - NO - NO
id text C NO - NO
prev text C NO - NO
hash text C NO - NO
expect bigint - NO - NO
mode text C NO - NO
type text C NO - NO
subject text C NO - NO
body text C NO - NO
events_id_key u UNIQUE (id)
events_pkey p PRIMARY KEY (seq)
events_seq_check c CHECK ((seq >= 1))
sequences owned by the table 0"""


class StoreTests(LedgerCase):
    def test_table_shape(self):  # rows 31, 34; design 1, 5
        lines = [" ".join(str(v) for v in r) for r in self.sql(
            "SELECT column_name, data_type, coalesce(collation_name,'-'), is_nullable, coalesce(column_default,'-'), is_identity "
            "FROM information_schema.columns WHERE table_schema=%s AND table_name='events' ORDER BY ordinal_position", (self.schema,))]
        lines += [" ".join(r) for r in self.sql("SELECT conname::text, contype::text, pg_get_constraintdef(oid) FROM pg_constraint "
                                                 "WHERE conrelid=%s::regclass ORDER BY conname", (f'"{self.schema}".events',))]
        owned = self.sql("SELECT count(*) FROM pg_depend d JOIN pg_class c ON c.oid=d.objid AND c.relkind='S' "
                         "WHERE d.refobjid=%s::regclass", (f'"{self.schema}".events',))[0][0]
        self.assertEqual("\n".join([*lines, f"sequences owned by the table {owned}"]), P6)
        self.assertEqual(self.sql("SELECT pg_encoding_to_char(encoding) FROM pg_database WHERE datname=current_database()"), [("UTF8",)])
        # a table of another shape is refused at start
        self.ledger.close()
        self.sql("ALTER TABLE {t} ADD COLUMN extra text")
        with self.assertRaisesRegex(L.LedgerError, "another shape"):
            open_ledger_on(self.schema)
        self.sql("ALTER TABLE {t} DROP COLUMN extra")
        self.ledger = open_ledger_on(self.schema)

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
        rows = pg.rows(self.schema, "seq, prev, hash, body")
        self.assertEqual(rows[0][1], SPEC.zero_hash)
        self.assertEqual(rows[1][1], rows[0][2])
        for seq, prev, hash_, body in rows:
            stored = json.loads(body)
            self.assertEqual((stored["seq"], stored["prev"], stored["hash"]), (seq, prev, hash_))
            self.assertEqual(L.event_hash(stored), hash_)
            self.assertEqual(body, L.jcs(stored))

    def test_writer_sends_chain_keys(self):  # row 1
        self.refused({**ev("task.resume", TASK, {"basis": "x"}), "seq": 1}, 400)

    def test_broken_chain_stops_the_server(self):  # row 1; design 5
        self.store(ev("task.resume", TASK, {"basis": "x"}), ev("task.resume", TASK, {"basis": "y"}, expect=1))
        self.ledger.close()
        body = json.loads(self.sql("SELECT body FROM {t} WHERE seq = 1")[0][0])
        body["payload"]["basis"] = "z"
        self.sql("UPDATE {t} SET body = %s WHERE seq = 1", (L.jcs(body),))
        with self.assertRaisesRegex(L.LedgerError, r"seq 1: the chain breaks \(hash\)"):
            open_ledger_on(self.schema)
        self.schema = pg.new_schema()
        self.ledger = open_ledger_on(self.schema, init=True)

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
        seqs = [r[0] for r in pg.rows(self.schema, "seq")]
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

    def opens_within(self, schema, seconds=30):
        box = {}

        def opener():
            try:
                open_ledger_on(schema).close()
                box["r"] = "opened"
            except L.LedgerError as e:
                box["r"] = e

        t = threading.Thread(target=opener, daemon=True)
        t.start()
        t.join(seconds)
        self.assertIn("r", box, "the ledger hung at start")
        return box["r"]

    def test_start_refuses_a_stored_event_of_another_form(self):  # row 1 (M1); design 5
        self.ledger.close()
        for name, payload, body in (("payload a list", [1], None), ("body a list", None, "[]")):
            with self.subTest(name):
                schema = pg.new_schema()
                open_ledger_on(schema, init=True).close()
                if body is None:
                    e = {**ev("batch.open", TASK, {"batch": 1, "criteria": []}), "payload": payload, "seq": 1, "prev": "0" * 64}
                    e["hash"] = L.event_hash(e)
                    text, h = L.jcs(e), e["hash"]
                else:
                    text, h = body, "0" * 64
                with pg.admin() as conn:
                    conn.execute(f'INSERT INTO "{schema}".events VALUES (1, %s, %s, %s, 0, %s, %s, %s, %s)',
                                 (e["id"] if body is None else "stored-0001", "0" * 64, h, "ledger", "batch.open", TASK, text))
                got = self.opens_within(schema)
                self.assertIsInstance(got, L.LedgerError)
                self.assertIn("seq 1", str(got))
        self.ledger = open_ledger_on(self.schema)

    def stored_pair(self):
        """Two events stored; the ledger closed."""
        self.store(ev("task.resume", TASK, {"basis": "x"}), ev("task.resume", TASK, {"basis": "y"}, expect=1))
        self.ledger.close()

    def test_start_refuses_a_body_not_in_jcs(self):  # design 3, 5
        self.stored_pair()
        self.sql("UPDATE {t} SET body = replace(body, '\"basis\":', '\"basis\": ') WHERE seq = 2")
        got = self.opens_within(self.schema)
        self.assertIsInstance(got, L.LedgerError)
        self.assertRegex(str(got), "at seq 2: the stored body is not in its JCS form")
        self.schema = pg.new_schema()
        self.ledger = open_ledger_on(self.schema, init=True)

    def test_start_refuses_a_column_that_differs_from_the_body(self):  # design 5 (each column as the body's field)
        self.stored_pair()
        for column, value in (("subject", "koine/0.3/A05/T09"), ("expect", 7), ("mode", "shadow"), ("id", "other-id-0001")):
            with self.subTest(column):
                old = self.sql(f"SELECT {column} FROM {{t}} WHERE seq = 2")[0][0]
                self.sql(f"UPDATE {{t}} SET {column} = %s WHERE seq = 2", (value,))
                got = self.opens_within(self.schema)
                self.assertIsInstance(got, L.LedgerError)
                self.assertRegex(str(got), f"at seq 2: the column {column} differs from the body")
                self.sql(f"UPDATE {{t}} SET {column} = %s WHERE seq = 2", (old,))
        self.ledger = open_ledger_on(self.schema)
        self.assertEqual(self.ledger.head()["seq"], 2)

    def test_bodies_read_back_byte_for_byte(self):  # design 3 (probes P2, P2b): through the driver, as str
        sets = {
            "events.json": load("events.json"),
            "random.json": load("random.json")["events"],
            "projection-edge.json": load("projection-edge.json")["events"],
        }
        texts = []
        for name, events in sets.items():
            for e in events:
                try:
                    texts.append((name, L.jcs(e)))
                except L.JcsError:
                    pass  # outside JCS: the form check refuses it before storage
        edges = {"nul": "a\u0000b", "ctl": "\u0001\u001f\u007f", "crlf": "x\r\ny", "bmp_end": "\uffff\ufffe",
                 "astral": "\U0010ffff\U0001f600", "nfc": "\u00e9", "nfd": "e\u0301", "cjk": "\u53f0\u8d26\u3000\u306e",
                 "quote_bs": "\"\\/", "bidi": "\u202e\u200d", "bom": "\ufeffz"}
        texts += [("edge " + k, L.jcs({"k": v, "n": [1, -9007199254740991]})) for k, v in edges.items()]
        counts = {n: sum(1 for m, _ in texts if m == n) for n in sets}
        self.assertEqual(counts, {"events.json": 76, "random.json": 400, "projection-edge.json": 42})
        self.assertEqual(len(texts), 529)
        self.sql('CREATE TABLE {s}.bodies (k bigint PRIMARY KEY, body text COLLATE "C" NOT NULL)')
        with pg.admin() as conn:
            with conn.cursor() as cur:
                cur.executemany(f'INSERT INTO "{self.schema}".bodies VALUES (%s, %s)', [(i, t) for i, (_, t) in enumerate(texts)])
            back = conn.execute(f'SELECT body FROM "{self.schema}".bodies ORDER BY k').fetchall()
            nfc_nfd = conn.execute(f'SELECT a.body = b.body FROM "{self.schema}".bodies a, "{self.schema}".bodies b '
                                   "WHERE a.k = %s AND b.k = %s", (len(texts) - 6, len(texts) - 5)).fetchone()[0]
        for (name, text), (got,) in zip(texts, back):
            self.assertIsInstance(got, str)
            self.assertEqual(got.encode("utf-8"), text.encode("utf-8"), name)
        self.assertFalse(nfc_nfd)  # no normalization: NFC and NFD of one letter stay unequal
        # and through the ledger itself: the fixture chain stored and read back by the long poll
        for e in load("events.json"):
            self.store(e, chain=True)
        got = self.ledger.wait(0, 0)["events"]
        self.assertEqual([L.jcs(x) for x in got], [L.jcs(x) for x in load("events.json")])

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

    def test_missing_schema_needs_init(self):  # row 31 (L7); design 4
        schema = pg.new_schema()
        with self.assertRaisesRegex(L.LedgerError, f"has no schema {schema}; pass --ledger-init"):
            open_ledger_on(schema)
        self.assertEqual(self.sql("SELECT count(*) FROM pg_namespace WHERE nspname = %s", (schema,)), [(0,)])
        open_ledger_on(schema, init=True).close()
        open_ledger_on(schema).close()  # created once, it opens without the flag

    def test_refuses_a_database_not_in_utf8(self):  # row 31 (L3); design 2
        name = pg.new_schema()
        with pg.admin() as conn:
            conn.execute(f"CREATE DATABASE {name} ENCODING 'SQL_ASCII' TEMPLATE template0")
        try:
            with self.assertRaisesRegex(L.LedgerError, "is not in UTF8 \\(database SQL_ASCII, server SQL_ASCII, client UTF8\\)"):
                open_ledger_on("ledger", config=pg.CONFIG.with_params(dbname=name), init=True)
            with pg.admin(pg.CONFIG.with_params(dbname=name)) as conn:  # nothing was created
                self.assertIsNone(conn.execute("SELECT to_regnamespace('ledger')").fetchone()[0])
        finally:
            with pg.admin() as conn:
                conn.execute(f"DROP DATABASE {name} WITH (FORCE)")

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

    def test_a_schema_without_the_events_table_needs_init(self):  # row 31 (V4); design 4
        schema = pg.new_schema()
        self.sql(f'CREATE SCHEMA "{schema}"; CREATE TABLE "{schema}".other (x int)')
        with self.assertRaisesRegex(L.LedgerError, "holds no events table; pass --ledger-init"):
            open_ledger_on(schema)
        open_ledger_on(schema, init=True).close()
        open_ledger_on(schema).close()  # created once, it opens without the flag

    def test_a_full_store_answers_507_and_stays_usable(self):  # row 38 (V2), through the real write path; design 12
        full = [True]

        def disk_full(conn, seq):  # the store refuses the INSERT as a full disk would (53100)
            if full[0]:
                raise PSYCOPG.errors.DiskFull("simulated: could not extend file")

        self.ledger.faults["insert"] = disk_full
        tmp = Path(self.tmp.name)
        (tmp / "site").mkdir()
        (tmp / "site" / "index.html").write_text("<!doctype html><title>a</title>")
        logs = []
        page_srv, upload = make_servers(Site(tmp / "site"), Store(tmp / "volume"), TOKEN, COMMIT, port=0, upload_port=0,
                                        log=logs.append, ledger=self.ledger, ledger_token=LEDGER_TOKEN)
        for srv in (page_srv, upload):
            threading.Thread(target=srv.serve_forever, daemon=True).start()
        try:
            body = json.dumps({"events": [ev("task.resume", TASK, {"basis": "台" * 1500})]}).encode()
            c = http.client.HTTPConnection("127.0.0.1", upload.server_port, timeout=60)
            try:
                c.request("POST", "/api/ledger/events", body, {"Content-Length": str(len(body)), "Authorization": f"Bearer {LEDGER_TOKEN}"})
                r = c.getresponse()
                status, answer = r.status, json.loads(r.read())
            finally:
                c.close()
            self.assertEqual(status, 507, answer)
            self.assertIn("disk is full", answer["error"])
            self.assertNotIn("simulated", answer["error"])
            self.assertIsNone(self.ledger._broken)
            self.assertEqual(self.ledger.head()["seq"], 0)
            self.assertEqual(pg.rows(self.schema, "seq"), [])
            full[0] = False
            self.store(ev("task.resume", TASK, {"basis": "small"}))
            self.assertEqual(json.loads(self.ledger.projection_text())["seq"], 1)
            self.assertTrue(any("store error DiskFull" in line for line in logs))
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


def chained(n, start=None):
    """`n` events of one subject chained after `start` (a (seq, hash) head whose events are all of that subject;
    default the empty ledger), as a rebuild posts them."""
    seq, prev = start or (0, SPEC.zero_hash)
    out = []
    for i in range(n):
        e = {**ev("task.resume", TASK, {"basis": f"r{i}"}, expect=seq), "seq": seq + 1, "prev": prev}
        e["hash"] = L.event_hash(e)
        out.append(e)
        seq, prev = e["seq"], e["hash"]
    return out


class FoundedAfterTheImage(LedgerCase):
    """A project founded after the image was built (OD-D676): kyklo has no prefix on the sample page."""

    def on(self, shapes=None):
        self.ledger.close()
        spec = L.LedgerSpec({**load("spec.json"), **({"shapes": load(shapes)} if shapes else {})})
        self.ledger = L.Ledger(pg.CONFIG, spec, schema=self.schema, reconnect_every=0, log=self.logs.append)

    def test_its_numbers_are_stored_by_the_images_form_only(self):
        lease = ev("id.lease", "YD", {"from": 1, "to": 5}, project="kyklo")
        self.assertIn("subject", self.refused(lease, 400))  # the page's strict form
        with self.assertRaises(L.Refused):
            self.ledger.quote("YD", "ledger")
        self.on("server-shapes.json")
        self.assertEqual(self.ledger.quote("YD", "ledger")["from"], 1)
        self.store(lease)
        self.assertEqual(self.ledger.quote("YD", "ledger")["from"], 6)
        self.assertEqual(self.ledger.spec.prefixes["YD"], "kyklo")
        self.refused(ev("id.lease", "Y1", {"from": 1, "to": 5}, project="kyklo"), 400)
        before = self.ledger.state()["projection"]
        self.on("server-shapes.json")  # a restart reads the same from the store
        self.assertEqual(self.ledger.state()["projection"], before)
        with self.assertRaises(L.LedgerError) as e:  # an image of the strict form does not start on it any more
            self.on()
        self.assertIn("does not fit the ledger spec", str(e.exception))


class Connections(LedgerCase):
    """The single writer, transactions, unknown outcomes and the connections (design 7–19)."""

    def until(self, f, seconds=20):
        """f() until it returns a true value (then that value), at most `seconds`."""
        end = time.monotonic() + seconds
        while True:
            got = f()
            if got or time.monotonic() > end:
                return got
            time.sleep(0.1)

    def test_a_second_server_cannot_write(self):  # design 7
        with self.assertRaisesRegex(L.LedgerError, "another server holds the lock"):
            open_ledger_on(self.schema)
        other = open_ledger_on(pg.new_schema(), init=True)  # another schema: another lock
        other.close()
        key = self.sql("SELECT hashtextextended(%s, 1802463598)", (self.schema,))[0][0]
        held = self.sql("SELECT a.application_name FROM pg_locks l JOIN pg_stat_activity a ON a.pid = l.pid "
                        "WHERE l.locktype = 'advisory' AND l.objsubid = 1 AND ((l.classid::bigint << 32) | l.objid::bigint) = %s", (key,))
        self.assertEqual(held, [("atlas-ledger-write",)])

    def test_the_lock_goes_with_the_session(self):  # design 7
        pid = self.ledger._call(lambda conn: conn.info.backend_pid)
        self.assertTrue(pg.terminate(pid))
        second = self.until(lambda: self._try_open(), 10)
        self.assertIsInstance(second, L.Ledger)
        try:
            # the first cannot write any more: its connection is gone and the lock is the second's
            with self.assertRaises(PSYCOPG.OperationalError):
                self.ledger.submit([ev("task.resume", TASK, {"basis": "x"})])
            with self.assertRaises(L.Unavailable):
                self.ledger.submit([ev("task.resume", TASK, {"basis": "x"})])
            self.assertEqual(second.submit([ev("task.resume", TASK, {"basis": "y"})])[0], 200)
        finally:
            second.close()

    def _try_open(self):
        try:
            return open_ledger_on(self.schema)
        except L.LedgerError:
            return None

    def test_a_rebuild_request_is_one_transaction(self):  # design 9; DD-216
        events = chained(3)
        events[2] = {**events[2], "prev": "1" * 64}
        events[2]["hash"] = L.event_hash(events[2])
        status, results = self.ledger.submit(events, chain=True)
        self.assertEqual(status, 409)
        self.assertEqual([r["status"] for r in results], [409, 409, 409])
        self.assertEqual([r.get("rolledBack") for r in results], [True, True, None])
        for r in results[:2]:
            self.assertNotIn("seq", r)
            self.assertRegex(r["error"], r"^rolled back: the request's event 2 \(seq 3\) was refused: the chain breaks")
        self.assertIn("chain breaks", results[2]["error"])
        self.assertEqual(pg.rows(self.schema, "seq"), [])
        self.assertEqual(self.ledger.head(), {"seq": 0, "hash": SPEC.zero_hash})
        self.assertEqual(self.ledger.projection_text(), L.jcs(L.empty_projection()))
        # the same request without the broken link: all three, in one transaction
        good = chained(3)
        status, results = self.ledger.submit(good, chain=True)
        self.assertEqual((status, [r["status"] for r in results]), (200, [201, 201, 201]))
        self.assertEqual([r[0] for r in pg.rows(self.schema, "seq")], [1, 2, 3])
        # a refusal after stored events keeps them: only the request's own events go
        more = chained(2, (3, good[2]["hash"]))
        more[1] = {**more[1], "seq": 9}
        status, _ = self.ledger.submit(more, chain=True)
        self.assertEqual(status, 409)
        self.assertEqual(self.ledger.head()["seq"], 3)
        self.assertEqual(self.ledger.projection_text(), L.jcs(L.replay(SPEC, good)))

    def test_a_rebuild_cut_midway_leaves_nothing(self):  # design 9
        inserts = []

        def cut(conn, seq):
            inserts.append(seq)
            if len(inserts) == 2:
                self.assertTrue(pg.terminate(conn.info.backend_pid))

        self.ledger.faults["insert"] = cut
        events = chained(3)
        with self.assertRaises(PSYCOPG.OperationalError):
            self.ledger.submit(events, chain=True)
        self.assertEqual(inserts, [1, 2])
        self.assertEqual(pg.rows(self.schema, "seq"), [])
        self.assertEqual(self.ledger.head()["seq"], 0)
        self.assertFalse(self.ledger.connected)
        del self.ledger.faults["insert"]
        status, results = self.ledger.submit(events, chain=True)  # reconnects, reloads, and the same request is written
        self.assertEqual((status, [r["status"] for r in results]), (200, [201, 201, 201]))
        self.assertEqual([r[0] for r in pg.rows(self.schema, "seq")], [1, 2, 3])
        self.assertEqual(self.ledger.projection_text(), L.jcs(L.replay(SPEC, events)))

    def test_a_rebuild_that_fails_otherwise_leaves_nothing(self):  # design 9 (an error neither a refusal nor the store's)
        def bug(conn, seq):  # as a bug in the server's own code after the second INSERT
            if seq == 2:
                raise RuntimeError("simulated")

        self.ledger.faults["insert"] = bug
        with self.assertRaises(RuntimeError):
            self.ledger.submit(chained(3), chain=True)
        del self.ledger.faults["insert"]
        self.assertEqual(self.ledger._call(lambda conn: int(conn.info.transaction_status)), 0)  # no transaction left open
        self.assertEqual(pg.rows(self.schema, "seq"), [])
        self.assertEqual(self.ledger.head(), {"seq": 0, "hash": SPEC.zero_hash})
        self.assertEqual(self.ledger.projection_text(), L.jcs(L.empty_projection()))
        self.store(ev("task.resume", TASK, {"basis": "after"}))  # the next write is seq 1, in a transaction of its own
        self.assertEqual([r[0] for r in pg.rows(self.schema, "seq")], [1])

    def test_a_rebuild_whose_reload_fails_the_checks_breaks_the_ledger(self):  # design 9, 11
        good = chained(3)
        self.store(good[0], chain=True)
        body = json.loads(self.sql("SELECT body FROM {t} WHERE seq = 1")[0][0])
        body["payload"]["basis"] = "changed"  # the store no longer reads back as this ledger
        self.sql("UPDATE {t} SET body = %s WHERE seq = 1", (L.jcs(body),))
        request = [good[1], {**good[2], "prev": "1" * 64}]  # the second is refused after the first moved the head
        request[1]["hash"] = L.event_hash(request[1])
        status, results = self.ledger.submit(request, chain=True)
        self.assertEqual((status, [r.get("rolledBack") for r in results]), (409, [True, None]))
        self.assertEqual(self.ledger.head(), {"seq": 1, "hash": good[0]["hash"]})  # the head before the request
        self.assertFalse(self.ledger.connected)
        self.assertEqual([r[0] for r in pg.rows(self.schema, "seq")], [1])
        for call in (lambda: self.ledger.submit([ev("task.resume", TASK, {"basis": "x"}, expect=1)]),
                     lambda: self.ledger.quote("DD", "ledger"), self.ledger.state, lambda: self.ledger.wait(0, 0)):
            with self.assertRaises(L.Refused) as c:
                call()
            self.assertEqual(c.exception.status, 503)
            self.assertRegex(str(c.exception), r"broken: .* at seq 1: the chain breaks \(hash\)")
        self.assertIn("ledger store error LedgerError; the connection is dropped", self.logs)

    def waiting_for_a_standby(self):
        self.ledger.close()  # each commit waits for a standby that is never there; commit_wait cancels it
        self.ledger = open_ledger_on(self.schema, config=pg.CONFIG.with_params(options="-c synchronous_commit=on"),
                                     commit_wait=1, log=self.logs.append)

    def broken_everywhere(self, why):
        for call in (lambda: self.ledger.submit([ev("task.resume", TASK, {"basis": "z"}, expect=1)]),
                     self.ledger.state, lambda: self.ledger.wait(0, 0)):
            with self.assertRaises(L.Refused) as c:
                call()
            self.assertEqual(c.exception.status, 503)
            self.assertRegex(str(c.exception), why)

    def test_an_unconfirmed_commit_read_back_that_fails_the_checks_breaks_the_ledger(self):  # design 5, 10
        self.waiting_for_a_standby()
        t = '"%s".events' % self.schema
        self.ledger.faults["commit"] = lambda conn, seq: conn.execute(f"UPDATE {t} SET body = body || ' ' WHERE seq = %s", (seq,))
        status, results = self.ledger.submit([ev("task.resume", TASK, {"basis": "x"})])
        del self.ledger.faults["commit"]
        self.assertEqual((status, results[0]["status"]), (503, 503), results)
        self.broken_everywhere(r"broken: .* at seq 1: the stored body is not in its JCS form")

    def test_an_unconfirmed_rebuild_read_back_that_fails_the_checks_breaks_the_ledger(self):  # design 5, 9, 10
        good = chained(2)
        self.store(good[0], chain=True)
        self.waiting_for_a_standby()
        body = json.loads(self.sql("SELECT body FROM {t} WHERE seq = 1")[0][0])
        body["payload"]["basis"] = "changed"  # the store no longer reads back as this ledger
        self.sql("UPDATE {t} SET body = %s WHERE seq = 1", (L.jcs(body),))
        with self.assertRaises(L.Refused) as c:
            self.ledger.submit([good[1]], chain=True)
        self.assertEqual(c.exception.status, 503)
        self.broken_everywhere(r"broken: .* at seq 1: the chain breaks \(hash\)")

    def test_a_commit_waiting_for_a_standby_is_read_back(self):  # design 10 (probe P4)
        self.ledger.close()  # the table is made; the connection string now asks each commit to wait for the standby
        self.ledger = open_ledger_on(self.schema, config=pg.CONFIG.with_params(options="-c synchronous_commit=on"),
                                     commit_wait=1, log=self.logs.append)
        e = ev("task.resume", TASK, {"basis": "x"})
        t = time.monotonic()
        status, results = self.ledger.submit([e])
        self.assertGreaterEqual(time.monotonic() - t, 1)
        self.assertEqual((status, results[0]["status"], results[0]["seq"]), (200, 201, 1))
        self.assertEqual(pg.rows(self.schema, "seq, id"), [(1, e["id"])])
        self.assertIn("ledger commit unconfirmed seq 1: found in the store", self.logs)
        self.assertEqual(self.ledger.head()["seq"], 1)
        status, results = self.ledger.submit([e])  # the same id again: a duplicate, never a second row
        self.assertEqual((status, results[0]["status"], results[0].get("duplicate")), (200, 200, True))
        self.assertEqual(len(pg.rows(self.schema, "seq")), 1)

    def test_a_commit_cut_by_the_network_is_read_back(self):  # design 10
        relay = pg.Relay()
        try:
            self.ledger.close()
            self.ledger = open_ledger_on(self.schema, config=relay.config(), log=self.logs.append)
            self.ledger.faults["commit"] = lambda conn, seq: relay.drop_next_answer()
            e = ev("task.resume", TASK, {"basis": "x"})
            status, results = self.ledger.submit([e])
            self.assertEqual((status, results[0]["status"], results[0]["seq"]), (200, 201, 1))
            self.assertEqual(pg.rows(self.schema, "seq, id"), [(1, e["id"])])
            self.assertIn("ledger commit unconfirmed seq 1: found in the store", self.logs)
            del self.ledger.faults["commit"]
            self.assertEqual(self.ledger.submit([e])[1][0].get("duplicate"), True)
            self.assertEqual(self.ledger.submit([ev("task.resume", TASK, {"basis": "y"}, expect=1)])[1][0]["seq"], 2)
        finally:
            self.ledger.close()
            relay.close()
            self.ledger = open_ledger_on(self.schema)

    def test_a_store_behind_the_memory_breaks_the_ledger(self):  # design 11
        self.store(ev("task.resume", TASK, {"basis": "x"}), ev("task.resume", TASK, {"basis": "y"}, expect=1))
        self.sql("DELETE FROM {t} WHERE seq = 2")  # as a failover that lost an answered event
        pg.terminate(self.ledger._call(lambda conn: conn.info.backend_pid))
        later = ev("task.resume", TASK, {"basis": "z"}, expect=2)
        with self.assertRaises(PSYCOPG.OperationalError):  # the connection is gone: 503
            self.ledger.submit([later])
        with self.assertRaises(L.Refused) as c:  # reconnected: the store is behind
            self.ledger.submit([later])
        self.assertEqual(c.exception.status, 503)
        self.assertRegex(str(c.exception), "broken: the store's head is seq 1 and this server's seq 2")
        for call in (lambda: self.ledger.submit([later]), lambda: self.ledger.quote("DD", "ledger"), self.ledger.state,
                     lambda: self.ledger.wait(0, 0)):
            with self.assertRaises(L.Refused) as c:
                call()
            self.assertEqual(c.exception.status, 503)
        self.reopen()  # a restart reads the store
        self.assertEqual(self.ledger.head()["seq"], 1)

    def test_a_store_ahead_of_the_memory_is_read_and_applied(self):  # design 11 (a commit whose answer was lost)
        events = chained(2)
        self.store(events[0], chain=True)
        stored = {**events[1]}
        with pg.admin() as conn:
            conn.execute(f'INSERT INTO "{self.schema}".events VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)',
                         (2, stored["id"], stored["prev"], stored["hash"], stored["expect"], stored["mode"], stored["type"],
                          stored["subject"], L.jcs(stored)))
        pg.terminate(self.ledger._call(lambda conn: conn.info.backend_pid))
        with self.assertRaises(PSYCOPG.OperationalError):
            self.ledger.submit([ev("task.resume", TASK, {"basis": "z"})])
        self.assertEqual(self.ledger.quote("DD", "ledger")["from"], 1)  # reconnected and caught up
        self.assertEqual(self.ledger.head()["seq"], 2)
        self.assertEqual(self.ledger.projection_text(), L.jcs(L.replay(SPEC, events)))

    def test_a_read_only_store_is_dropped(self):  # design 12, 15
        name = pg.new_schema()
        with pg.admin() as conn:
            conn.execute(f"CREATE DATABASE {name} ENCODING 'UTF8' TEMPLATE template0")
        config = pg.CONFIG.with_params(dbname=name)
        led = open_ledger_on("ledger", config=config, init=True, log=self.logs.append)
        try:
            self.assertEqual(led.submit([ev("task.resume", TASK, {"basis": "a"})])[0], 200)
            with pg.admin() as conn:
                conn.execute(f"ALTER DATABASE {name} SET default_transaction_read_only = on")
            led._call(lambda conn: conn.execute("SET default_transaction_read_only = on"))  # a demoted primary
            with self.assertRaises(PSYCOPG.errors.ReadOnlySqlTransaction):
                led.submit([ev("task.resume", TASK, {"basis": "b"}, expect=1)])
            self.assertFalse(led.connected)
            self.assertIn("ledger store error ReadOnlySqlTransaction; the connection is dropped", self.logs)
            with self.assertRaises(L.Unavailable):  # target_session_attrs=read-write refuses the session
                led.submit([ev("task.resume", TASK, {"basis": "b"}, expect=1)])
            with pg.admin() as conn:
                conn.execute(f"ALTER DATABASE {name} RESET default_transaction_read_only")
            self.assertEqual(led.submit([ev("task.resume", TASK, {"basis": "b"}, expect=1)])[0], 200)  # no restart
            self.assertEqual(led.head()["seq"], 2)
        finally:
            led.close()
            with pg.admin() as conn:
                conn.execute(f"DROP DATABASE {name} WITH (FORCE)")

    def test_a_long_poll_recovers_after_the_read_connection_drops(self):  # design 14
        self.store(ev("task.resume", TASK, {"basis": "x"}))
        self.assertEqual([e["seq"] for e in self.ledger.wait(0, 0)["events"]], [1])
        pid = self.ledger._rconn.info.backend_pid
        self.assertTrue(pg.terminate(pid))
        self.store(ev("task.resume", TASK, {"basis": "y"}, expect=1))
        self.assertEqual([e["seq"] for e in self.ledger.wait(1, 0)["events"]], [2])
        self.assertNotEqual(self.ledger._rconn.info.backend_pid, pid)
        self.assertEqual([e["seq"] for e in self.ledger.wait(0, 0)["events"]], [1, 2])  # one read connection, reused

    def test_connection_settings(self):  # design 15
        self.store(ev("task.resume", TASK, {"basis": "x"}))
        self.ledger.wait(0, 0)  # opens the read connection
        names = ("statement_timeout", "lock_timeout", "idle_in_transaction_session_timeout", "default_transaction_read_only",
                 "tcp_keepalives_idle", "tcp_keepalives_interval", "tcp_keepalives_count", "tcp_user_timeout", "client_encoding",
                 "application_name")
        show = lambda conn: {n: conn.execute(f"SHOW {n}").fetchone()[0] for n in names}  # noqa: E731
        source = lambda conn: conn.execute("SELECT source FROM pg_settings WHERE name = 'tcp_user_timeout'").fetchone()[0]  # noqa: E731
        write = self.ledger._call(lambda conn: (show(conn), conn.info.get_parameters(), conn.info.backend_pid, source(conn)))
        with self.ledger._read_lock:
            conn = self.ledger._rconn
            read = (show(conn), conn.info.get_parameters(), conn.info.backend_pid, source(conn))
        # SHOW tcp_user_timeout goes through its show hook (PostgreSQL's pqcomm.c, show_tcp_user_timeout): the server
        # socket's value in ms without a unit, and only where the server's platform has TCP_USER_TIMEOUT (Linux:
        # pg-shared, CI); elsewhere (macOS) always 0. Ask the server which it is, not this process's platform.
        with pg.admin() as probe:
            probe.execute("SET tcp_user_timeout = 12345")
            supported = probe.execute("SHOW tcp_user_timeout").fetchone()[0] == "12345"
        user_timeout = "60000" if supported else "0"
        self.assertEqual((write[3], read[3]), ("session", "session"))  # the SET was sent, also where SHOW reads 0
        common = {"tcp_keepalives_idle": "30", "tcp_keepalives_interval": "10", "tcp_keepalives_count": "3",
                  "tcp_user_timeout": user_timeout, "client_encoding": "UTF8"}
        self.assertEqual(write[0], {**common, "statement_timeout": "30s", "lock_timeout": "5s",
                                    "idle_in_transaction_session_timeout": "1min", "default_transaction_read_only": "off",
                                    "application_name": "atlas-ledger-write"})
        self.assertEqual(read[0], {**common, "statement_timeout": "10s", "lock_timeout": "0",
                                   "idle_in_transaction_session_timeout": "0", "default_transaction_read_only": "on",
                                   "application_name": "atlas-ledger-read"})
        for params in (write[1], read[1]):
            self.assertEqual({k: params.get(k) for k in L.CONNECTION}, L.CONNECTION)
        apps = dict(self.sql("SELECT pid, application_name FROM pg_stat_activity WHERE pid IN (%s, %s)", (write[2], read[2])))
        self.assertEqual(apps, {write[2]: "atlas-ledger-write", read[2]: "atlas-ledger-read"})
        # a connection string cannot change them
        config = pg.CONFIG.with_params(connect_timeout=99, target_session_attrs="any", keepalives=0)
        self.assertEqual({k: config.params("x")[k] for k in ("connect_timeout", "target_session_attrs", "keepalives")},
                         {"connect_timeout": "10", "target_session_attrs": "read-write", "keepalives": "1"})

    def test_conninfo_rules(self):  # design 16
        d = Path(self.tmp.name)
        password = d / "password"
        password.write_text("not-the-test-password-9f3a\n")
        cases = (("host=127.0.0.1 dbname=a user=b password=x", "holds a password"),
                 ("host=db.example dbname=a user=b", "sslmode=verify-full"),
                 ("host=db.example dbname=a user=b sslmode=require sslrootcert=/ca.crt", "sslmode=verify-full"),
                 ("host=db.example dbname=a user=b sslmode=verify-full", "sslrootcert"),
                 ("host=localhost hostaddr=192.0.2.1 dbname=a user=b", "sslmode=verify-full"),
                 ("dbname=a user=b", "sslmode=verify-full"))
        for i, (text, why) in enumerate(cases):
            with self.subTest(text):
                (d / f"c{i}").write_text(text + "\n")
                with self.assertRaisesRegex(L.LedgerError, why):
                    L.PgConfig.from_files(d / f"c{i}", password)
        (d / "ok").write_text("host=pg-shared-primary.databases.svc.cluster.local. port=5432 dbname=atlas user=atlas "
                              "sslmode=verify-full sslrootcert=/run/secrets/atlas/ledger-pg/ca.crt\n")
        config = L.PgConfig.from_files(d / "ok", password)
        self.assertEqual(config.describe(), "host=pg-shared-primary.databases.svc.cluster.local. dbname=atlas user=atlas")
        (d / "empty").write_text("\n")
        with self.assertRaisesRegex(L.LedgerError, "is empty"):
            L.PgConfig.from_files(d / "ok", d / "empty")
        # the password goes to the driver, never into a log line or an error
        logs = []
        down = L.PgConfig.from_files(pg.CONNINFO, password).with_params(port=1, connect_timeout=1)
        led = open_ledger_on(self.schema, config=down, log=logs.append)  # unreachable: starts, answers 503
        try:
            with self.assertRaises(L.Unavailable) as c:
                led.submit([ev("task.resume", TASK, {"basis": "x"})])
            self.assertFalse(led.connected)
        finally:
            led.close()
        wrong = L.PgConfig.from_files(pg.CONNINFO, password)  # reachable, the password refused
        led = open_ledger_on(self.schema, config=wrong, log=logs.append)
        led.close()
        text = "\n".join([*logs, str(c.exception), repr(config.params("x")), config.describe()])
        self.assertTrue(logs)
        self.assertNotIn("not-the-test-password-9f3a", text)

    def test_pusher_and_a_server_without_ledger_need_no_driver(self):  # design 19
        deploy = Path(__file__).resolve().parents[1]
        d = Path(self.tmp.name)
        (d / "site").mkdir()
        (d / "site" / "index.html").write_text("<!doctype html><title>a</title>")
        (d / "token").write_text(TOKEN)
        code = ("import sys; sys.modules['psycopg'] = None; sys.path.insert(0, sys.argv[1]); import atlas_pusher, atlas_pusher.__main__; "
                "from atlas_server.__main__ import main; sys.exit(main(sys.argv[2:]))")
        child = subprocess.Popen([sys.executable, "-I", "-c", code, str(deploy), "serve", "--site", str(d / "site"),
                                  "--data", str(d / "data"), "--port", "0", "--upload-port", "0", "--token-file", str(d / "token")],
                                 stderr=subprocess.PIPE, text=True, env={"PATH": os.environ.get("PATH", "/usr/bin:/bin")})
        try:
            line = child.stderr.readline()
            self.assertRegex(line, r"pages on 127\.0\.0\.1:[0-9]+, upload on .*ledger off")
        finally:
            child.terminate()
            child.wait(30)
            child.stderr.close()
        importing = subprocess.run([sys.executable, "-I", "-c", "import sys; sys.path.insert(0, sys.argv[1]); "
                                    "import atlas_pusher, atlas_pusher.__main__, atlas_server.server, atlas_server.ledger; "
                                    "print('psycopg' in sys.modules)", str(deploy)], capture_output=True, text=True, timeout=60)
        self.assertEqual(importing.stdout.strip(), "False", importing.stderr)


class Usage(unittest.TestCase):
    def test_usage_error_without_postgresql(self):  # design 20
        deploy = Path(__file__).resolve().parents[1]
        r = subprocess.run([sys.executable, "-m", "unittest", "discover", "-s", "tests", "-t", "."], cwd=deploy,
                           env=pg.env_without_postgresql(), capture_output=True, text=True, timeout=120)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("ATLAS_LEDGER_TEST_PG is not set", r.stderr)
        self.assertIn("pgtemp.py start --dir", r.stderr)
        self.assertNotIn("skipped", r.stderr)
        # a server of another major version, or without the test settings, is a usage error too
        import pgtemp
        with self.assertRaisesRegex(pgtemp.UsageError, "not set"):
            pgtemp.check(env={})
        self.assertRegex(pgtemp.check(settings=True), r"^17\.")


class Unreachable(unittest.TestCase):
    """design 13: the store cut off through a relay, over HTTP."""

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.relay = pg.Relay()

    def tearDown(self):
        self.s.stop()
        self.relay.close()
        self.tmp.cleanup()

    def post(self, value):
        headers = {}
        body = json.dumps(value).encode()
        status, answer = self.s.call(self.s.upload, "POST", "/api/ledger/events", body,
                                     {"Content-Length": str(len(body)), "Authorization": f"Bearer {LEDGER_TOKEN}"}, headers)
        return status, answer, headers

    def written(self, e, seconds=20):
        end = time.monotonic() + seconds
        while True:
            status, answer, _ = self.post({"events": [e]})
            if status == 200 or time.monotonic() > end:
                return status, answer
            time.sleep(0.2)

    def test_unreachable_store_answers_503_and_recovers(self):
        self.s = Servers(self.tmp.name, config=self.relay.config())
        self.assertEqual(self.post({"events": [ev("task.resume", TASK, {"basis": "x"})]})[0], 200)
        self.relay.cut()
        later = ev("task.resume", TASK, {"basis": "y"}, expect=1)
        for _ in range(2):  # the connection lost, then the reconnection refused
            status, answer, headers = self.post({"events": [later]})
            self.assertEqual((status, headers.get("Retry-After")), (503, "5"), answer)
        for path in ("/api/ledger/state",):
            self.assertEqual(self.s.call(self.s.pages, "GET", path, headers={"X-authentik-username": "o"})[0], 503)
        self.assertEqual(self.s.post("/api/ledger/lease", {"prefix": "DD", "mode": "ledger"})[0], 503)
        self.assertEqual(self.s.get("/api/ledger/wait?after=0&timeout=0")[0], 503)
        self.assertEqual(self.s.call(self.s.pages, "GET", "/api/status", headers={"X-authentik-username": "o"})[0], 200)  # pages as ever
        self.relay.resume()
        status, answer = self.written(later)  # no restart
        self.assertEqual((status, answer["results"][0]["seq"]), (200, 2), answer)
        self.assertEqual([e["seq"] for e in self.s.get("/api/ledger/wait?after=0&timeout=0")[1]["events"]], [1, 2])

    def test_a_server_started_while_the_store_is_down(self):
        self.relay.cut()
        self.s = Servers(self.tmp.name, config=self.relay.config())
        self.assertFalse(self.s.ledger.connected)
        self.assertTrue(any("unreachable at start" in line for line in self.s.logs))
        status, answer, headers = self.post({"events": [ev("task.resume", TASK, {"basis": "x"})]})
        self.assertEqual((status, headers.get("Retry-After")), (503, "5"), answer)
        self.assertEqual(self.s.call(self.s.pages, "GET", "/api/status", headers={"X-authentik-username": "o"})[0], 200)
        self.relay.resume()
        status, answer = self.written(ev("task.resume", TASK, {"basis": "x"}))
        self.assertEqual((status, answer["results"][0]["seq"]), (200, 1), answer)

    def stopped_on_every_path(self, fatal, why):
        """The server first reached the store, which failed the checks of the start: the ledger stopped (on_fatal
        once, `fatal` set) and every path answers 503, the long poll included; the pages as ever."""
        self.assertIsInstance(self.s.ledger.fatal, L.LedgerError)
        self.assertRegex(str(self.s.ledger.fatal), why)
        self.assertEqual(fatal, [self.s.ledger.fatal])
        self.assertTrue(any(line.startswith("ledger stops: ") for line in self.s.logs))
        self.assertFalse(self.s.ledger.connected)
        for name, (got, answer) in (
            ("write", self.post({"events": [ev("task.resume", TASK, {"basis": "y"})]})[:2]),
            ("lease", self.s.post("/api/ledger/lease", {"prefix": "DD", "mode": "ledger"})),
            ("wait", self.s.get("/api/ledger/wait?after=0&timeout=0")),
            ("state", self.s.call(self.s.pages, "GET", "/api/ledger/state", headers={"X-authentik-username": "o"})),
        ):
            with self.subTest(name):
                self.assertEqual(got, 503, answer)
                self.assertIn("broken", answer["error"])
        self.assertEqual(self.s.call(self.s.pages, "GET", "/api/status", headers={"X-authentik-username": "o"})[0], 200)
        self.assertEqual(len(fatal), 1)

    def test_a_store_first_reached_that_fails_the_checks_stops_the_server(self):  # design 13
        fatal = []
        self.relay.cut()
        self.s = Servers(self.tmp.name, config=self.relay.config(), init=False, on_fatal=fatal.append)  # no such schema
        self.assertFalse(self.s.ledger.connected)
        self.relay.resume()
        status, answer, headers = self.post({"events": [ev("task.resume", TASK, {"basis": "x"})]})
        self.assertEqual((status, headers.get("Retry-After")), (503, None), answer)
        self.assertIn("pass --ledger-init", answer["error"])
        self.stopped_on_every_path(fatal, "has no schema t_[0-9a-f]+; pass --ledger-init")

    def test_a_lock_held_when_the_store_is_first_reached_stops_the_server(self):  # design 7, 13
        fatal = []
        self.relay.cut()
        self.s = Servers(self.tmp.name, config=self.relay.config(), on_fatal=fatal.append, lock_wait=0.2)
        other = open_ledger_on(self.s.ledger.schema, init=True)  # a second server, reaching the store, holds the lock
        try:
            self.relay.resume()
            status, answer, headers = self.post({"events": [ev("task.resume", TASK, {"basis": "x"})]})
            self.assertEqual((status, headers.get("Retry-After")), (503, None), answer)
            self.assertIn("another server holds the lock", answer["error"])
            self.stopped_on_every_path(fatal, "another server holds the lock of .*; stop it first")
        finally:
            other.close()
        # the lock free again, this server still answers 503: it never takes the lock of the one it ran beside
        self.assertEqual(self.post({"events": [ev("task.resume", TASK, {"basis": "z"})]})[0], 503)
        self.assertFalse(self.s.ledger.connected)


class Servers:
    def __init__(self, root, ledger=True, wait_hook=None, waiter=None, config=pg.CONFIG, init=True, **kw):
        root = Path(root)
        site = root / "site"
        site.mkdir()
        (site / "index.html").write_text("<!doctype html><title>atlas</title>")
        self.logs = []
        self.ledger = open_ledger_on(pg.new_schema(), config=config, init=init, wait_hook=wait_hook, waiter=waiter,
                                     log=self.logs.append, **kw) if ledger else None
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

    def call(self, server, method, path, body=None, headers=None, answer_headers=None):
        c = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=60)
        try:
            c.request(method, path, body=body, headers=headers or {})
            r = c.getresponse()
            data = r.read()
            if answer_headers is not None:
                answer_headers.update(r.getheaders())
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
        quiet = []
        with self.assertRaisesRegex(SystemExit, "differ"):
            open_ledger(pg.CONNINFO, pg.PASSWORD, tokens / "same", FIXTURES / "spec.json", TOKEN, log=quiet.append)
        with self.assertRaisesRegex(SystemExit, "needs --ledger-token-file"):
            open_ledger(pg.CONNINFO, pg.PASSWORD, None, None, TOKEN, log=quiet.append)
        with self.assertRaisesRegex(SystemExit, "needs --ledger-pg-password"):
            open_ledger(pg.CONNINFO, None, tokens / "same", None, TOKEN, log=quiet.append)
        with self.assertRaisesRegex(SystemExit, "need --ledger-pg"):
            open_ledger(None, None, None, None, TOKEN, schema="ledger", log=quiet.append)
        (tokens / "other").write_text(LEDGER_TOKEN)
        schema = pg.new_schema()
        with self.assertRaisesRegex(SystemExit, "--ledger-init"):
            open_ledger(pg.CONNINFO, pg.PASSWORD, tokens / "other", FIXTURES / "spec.json", TOKEN, schema=schema, log=quiet.append)
        led, _ = open_ledger(pg.CONNINFO, pg.PASSWORD, tokens / "other", FIXTURES / "spec.json", TOKEN, init=True, schema=schema,
                             log=quiet.append)
        led.close()
        with self.assertRaisesRegex(SystemExit, "ledger spec"):
            (tokens / "other").write_text(LEDGER_TOKEN)
            open_ledger(pg.CONNINFO, pg.PASSWORD, tokens / "other", tokens / "missing.json", TOKEN, schema=schema, log=quiet.append)
        self.assertTrue(all(pg.PASSWORD.read_text().strip() not in line for line in quiet))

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

    def test_store_errors_answer_json_without_detail(self):  # row 38 (M2); design 12
        real = self.s.ledger.submit
        for exc, status, after in ((PSYCOPG.errors.DiskFull("secret detail: could not extend file"), 507, None),
                                   (PSYCOPG.OperationalError("secret detail: server closed the connection"), 503, "5"),
                                   (PSYCOPG.errors.ReadOnlySqlTransaction("secret detail"), 503, "5"),
                                   (PSYCOPG.errors.UniqueViolation("secret detail"), 503, "5"),
                                   (L.Unavailable("the ledger store is not connected"), 503, "5"),
                                   (RuntimeError("secret detail"), 500, None)):
            with self.subTest(type(exc).__name__):
                def boom(*args, exc=exc):
                    raise exc
                self.s.ledger.submit = boom
                headers = {}
                try:
                    body = json.dumps({"events": [ev("task.resume", TASK, {"basis": "x"})]}).encode()
                    got, answer = self.s.call(self.s.upload, "POST", "/api/ledger/events", body,
                                              {"Content-Length": str(len(body)), "Authorization": f"Bearer {LEDGER_TOKEN}"}, headers)
                finally:
                    self.s.ledger.submit = real
                self.assertEqual(got, status)
                self.assertEqual(headers.get("Retry-After"), after)
                self.assertNotIn("secret", json.dumps(answer))
        self.assertFalse(any("secret" in line for line in self.s.logs))
        self.assertTrue(any("store error DiskFull" in line for line in self.s.logs))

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
        self.assertEqual(self.s.get("/api/ledger/wait?after=0&timeout=0")[0], 200)  # reading the store still works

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
