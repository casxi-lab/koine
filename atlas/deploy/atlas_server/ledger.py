"""The ledger: events in sqlite3 and their projection (koine/0.3/A05/T00 batch 1, D1 and D2).

The server keeps the events and checks only their form (the ledger spec), the chain, `expect` and
idempotency; it does not verify signatures or judge rules (ADR-0076 decision 4). The form is
written once, in atlas/shared/ledger/kinds.ts; the image carries the ledger spec made from it
(`npm run ledger:spec`, ledger_spec.json beside this module), and this module only interprets it,
as atlas/shared/ledger/validate.ts does. The projection is the one of
atlas/shared/ledger/projection.ts; tests/fixtures/ledger/ holds the samples both sides must answer
byte for byte alike (JCS, form, chain, projection).

Storage: one sqlite3 file in WAL mode with synchronous=FULL. Every write goes through one writer
thread; readers (the lease quote, the long poll, the state) read the in-memory projection under a
lock, or the file through their own read-only connection. At start the whole chain is re-hashed and
a mismatch stops the server; the projection is then the replay of the stored events, and each new
event is applied to it as it is stored (the two give the same JCS text).
"""

import copy
import hashlib
import json
import queue
import re
import sqlite3
import threading
from pathlib import Path

CHAIN_KEYS = ("seq", "prev", "hash")
ZERO_HASH = "0" * 64
MAX_SAFE = 2 ** 53 - 1
WAIT_LIMIT = 500


class JcsError(ValueError):
    pass


class LedgerError(Exception):
    """The stored ledger cannot be used (a broken chain, an unreadable spec)."""


class Refused(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


# --- JCS (RFC 8785) under ADR-0078 decision 9 -------------------------------------------------

def _check(value, path):
    if isinstance(value, bool) or value is None:
        return
    if isinstance(value, int):
        if not -MAX_SAFE <= value <= MAX_SAFE:
            raise JcsError(f"{path}: only integers within ±2^53 are allowed")
    elif isinstance(value, float):
        raise JcsError(f"{path}: only integers within ±2^53 are allowed")
    elif isinstance(value, str):
        try:
            value.encode("utf-8")
        except UnicodeEncodeError:
            raise JcsError(f"{path}: a lone surrogate") from None
    elif isinstance(value, list):
        for i, v in enumerate(value):
            _check(v, f"{path}[{i}]")
    elif isinstance(value, dict):
        for k, v in value.items():
            if not isinstance(k, str):
                raise JcsError(f"{path}: a key is not a string")
            if any(ord(c) > 0xFFFF for c in k):
                raise JcsError(f"{path}: a key holds a character above U+FFFF")
            _check(k, path)
            _check(v, f"{path}.{k}")
    else:
        raise JcsError(f"{path}: not a JSON value")


def _ser(value):
    if value is None:
        return "null"
    if value is True:
        return "true"
    if value is False:
        return "false"
    if isinstance(value, int):
        return str(value)
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, list):
        return "[" + ",".join(_ser(v) for v in value) + "]"
    # Keys hold no character above U+FFFF, so code point order is UTF-16 code unit order.
    return "{" + ",".join(json.dumps(k, ensure_ascii=False) + ":" + _ser(value[k]) for k in sorted(value)) + "}"


def jcs(value):
    """The JCS text of a JSON value; JcsError outside the two limits or on a lone surrogate."""
    _check(value, "$")
    return _ser(value)


def event_hash(ev):
    """SHA-256 (hex) of the JCS text of the event without `hash`."""
    return hashlib.sha256(jcs({k: v for k, v in ev.items() if k != "hash"}).encode("utf-8")).hexdigest()


def _no_float(text):
    raise ValueError(f"{text} is not an integer")


def parse_json(data):
    """JSON text as the ledger reads it: numbers with a fraction, an exponent, NaN or Infinity are refused."""
    return json.loads(data, parse_float=_no_float, parse_constant=_no_float)


# --- the spec and the form --------------------------------------------------------------------

class LedgerSpec:
    def __init__(self, data):
        if not isinstance(data, dict) or data.get("version") != 1:
            raise LedgerError("the ledger spec is not version 1")
        self.data = data
        self.limits = data["limits"]
        self.envelope = data["envelope"]
        self.kinds = data["kinds"]
        self.prefixes = data["prefixes"]
        self.work = data["work"]
        self.wait_reasons = data["waitReasons"]
        self.shapes = {name: re.compile(rx) for name, rx in data["shapes"].items()}

    def kind_of(self, type_):
        if not isinstance(type_, str):
            return None
        if type_ in self.kinds and type_ != "finding.*":
            return self.kinds[type_]
        return self.kinds["finding.*"] if re.fullmatch(r"finding\.[a-z][a-z.-]*", type_) else None

    def is_shape(self, name, value):
        return isinstance(value, str) and self.shapes[name].fullmatch(value) is not None


def load_spec(path):
    try:
        return LedgerSpec(json.loads(Path(path).read_text(encoding="utf-8")))
    except (OSError, ValueError, KeyError) as e:
        raise LedgerError(f"cannot read the ledger spec {path}: {e}") from None


def _is_int(v):
    return isinstance(v, int) and not isinstance(v, bool) and -MAX_SAFE <= v <= MAX_SAFE


def _valid_date(s):
    m = re.fullmatch(r"([0-9]{4})-([0-9]{2})-([0-9]{2})", s)
    if not m:
        return False
    y, mo, d = (int(x) for x in m.groups())
    leap = (y % 4 == 0 and y % 100 != 0) or y % 400 == 0
    days = [31, 29 if leap else 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    return y >= 1 and 1 <= mo <= 12 and 1 <= d <= days[mo - 1]


def _valid_datetime(s):
    m = re.fullmatch(r"([0-9]{4}-[0-9]{2}-[0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})Z", s)
    return bool(m) and _valid_date(m.group(1)) and int(m.group(2)) < 24 and int(m.group(3)) < 60 and int(m.group(4)) < 60


def type_error(spec, t, value, path):
    """Why `value` is not of type `t` (None when it is); validate.ts's typeError."""
    k = t["t"]
    if k == "str":
        if not isinstance(value, str) or value == "":
            return f"{path} is not a non-empty string"
        if "max" in t and len(value) > t["max"]:
            return f"{path} is longer than {t['max']} characters"
        return None
    if k == "int":
        return None if _is_int(value) and value >= t["min"] else f"{path} is not an integer ≥ {t['min']}"
    if k == "enum":
        return None if isinstance(value, str) and value in t["of"] else f"{path} is not one of {', '.join(t['of'])}"
    if k == "shape":
        return None if spec.is_shape(t["shape"], value) else f"{path} is not a {t['shape']}"
    if k == "date":
        return None if isinstance(value, str) and _valid_date(value) else f"{path} is not a date YYYY-MM-DD"
    if k == "datetime":
        return None if isinstance(value, str) and _valid_datetime(value) else f"{path} is not a UTC time YYYY-MM-DDTHH:MM:SSZ"
    if k == "list":
        if not isinstance(value, list):
            return f"{path} is not a list"
        if len(value) < t.get("min", 0):
            return f"{path} has fewer than {t.get('min', 0)} items"
        for i, v in enumerate(value):
            e = type_error(spec, t["of"], v, f"{path}[{i}]")
            if e:
                return e
        return None
    if k == "obj":
        if not isinstance(value, dict):
            return f"{path} is not an object"
        for key in sorted(value):
            if key not in t["fields"]:
                return f"{path} has an unknown key {key}"
        for key, (ft, req) in t["fields"].items():
            if key not in value:
                if req:
                    return f"{path} lacks {key}"
                continue
            e = type_error(spec, ft, value[key], f"{path}.{key}")
            if e:
                return e
        return None
    if k == "anyobj":
        return None if isinstance(value, dict) else f"{path} is not an object"
    if k == "oneof":
        first = None
        for alt in t["of"]:
            e = type_error(spec, alt, value, path)
            if not e:
                return None
            first = first or e
        return first
    raise LedgerError(f"the ledger spec has an unknown type {k}")


def validate_event(spec, ev, chain=False):
    """Why an event is refused for its form, as (status, message), or None; validate.ts's validateEvent."""
    if not isinstance(ev, dict):
        return 400, "an event is a JSON object"
    body = {k: v for k, v in ev.items() if k not in CHAIN_KEYS}
    try:
        text = jcs(body)
    except JcsError as e:
        return 400, f"not representable in JCS: {e}"
    if len(text.encode("utf-8")) > spec.limits["eventBytes"]:
        return 413, f"the event is larger than {spec.limits['eventBytes']} bytes"
    note = ev.get("note")
    if isinstance(note, str) and len(note) > spec.limits["noteChars"]:
        return 413, f"note is longer than {spec.limits['noteChars']} characters"
    for key in sorted(ev):
        if key in CHAIN_KEYS:
            if not chain:
                return 400, f"{key} is the server's"
        elif key not in spec.envelope:
            return 400, f"unknown key {key}"
    if chain:
        if not (_is_int(ev.get("seq")) and ev["seq"] >= 1):
            return 400, "seq is not an integer ≥ 1"
        for key in ("prev", "hash"):
            if not spec.is_shape("sha256", ev.get(key)):
                return 400, f"{key} is not a sha256"
    for key, (t, req) in spec.envelope.items():
        if key not in ev:
            if req:
                return 400, f"lacks {key}"
            continue
        e = type_error(spec, t, ev[key], key)
        if e:
            return 400, e
    kind = spec.kind_of(ev["type"])
    if kind is None:
        return 400, f"unknown type {ev['type']}"
    if not any(spec.is_shape(s, ev["subject"]) for s in kind["subject"]):
        return 400, f"subject is not a {' or '.join(kind['subject'])}"
    e = type_error(spec, kind["payload"], ev["payload"], "payload")
    if e:
        return 400, e
    if ev["type"].startswith("id.") and ev["payload"]["to"] < ev["payload"]["from"]:
        return 400, "payload.to is less than payload.from"
    return None


# --- the projection (projection.ts) -----------------------------------------------------------

def _empty_group():
    return {"subjects": {}, "tasks": {}, "decisions": {}, "leases": {}, "notices": {}, "slots": {}, "cutovers": {}}


def empty_projection():
    return {"seq": 0, "groups": {"main": _empty_group(), "shadow": _empty_group()}}


def group_of(mode):
    return "shadow" if mode == "shadow" else "main"


def _str_list(v):
    return [x for x in v if isinstance(x, str)] if isinstance(v, list) else []


def _str_or_none(v):
    return v if isinstance(v, str) else None


def _sorted_unique(xs):
    return sorted(set(xs))


def _task(spec, g, task_id):
    if task_id not in g["tasks"]:
        g["tasks"][task_id] = {
            "start": "none", "batch": None, "phase": None, "round": None, "wait": None, "slot": None,
            "stopped": False, "paused": False, "closed": False, "verdict": spec.work["verdict"],
            "checked": [], "pending": [], "progress": {}, "work": spec.work["planned"], "seq": 0,
        }
    return g["tasks"][task_id]


def _work_of(spec, t):
    if t["closed"]:
        return spec.work["complete"]
    wait = t["wait"]
    if t["stopped"] or t["paused"] or (wait and spec.wait_reasons.get(wait["reason"], {}).get("blocked")):
        return spec.work["blocked"]
    return spec.work["active"] if t["start"] == "effective" else spec.work["planned"]


def paint(segments, start, end, state, seq):
    """Paint [start, end] with `state` over a prefix's segments (kept sorted and disjoint)."""
    out = []
    for s in segments:
        if s["to"] < start or s["from"] > end:
            out.append(s)
            continue
        if s["from"] < start:
            out.append({**s, "to": start - 1})
        if s["to"] > end:
            out.append({**s, "from": end + 1})
    out.append({"from": start, "to": end, "state": state, "seq": seq})
    return sorted(out, key=lambda s: s["from"])


def _lease(g, prefix):
    return g["leases"].setdefault(prefix, {"floor": 0, "segments": []})


def owner_of(spec, subject):
    if spec.is_shape("task", subject):
        return subject.split("/")[0]
    if spec.is_shape("prefix", subject):
        return spec.prefixes.get(subject)
    if spec.is_shape("finding", subject):
        return spec.prefixes.get(subject.split("-")[0])
    if spec.is_shape("decision", subject):
        return spec.prefixes.get(re.sub(r"[0-9]+$", "", subject))
    if spec.is_shape("recordPath", subject):
        return subject.split("/")[2]
    if spec.is_shape("project", subject):
        return subject
    return None


def _drop_shadow(spec, p, project):
    s = p["groups"]["shadow"]
    for key in ("subjects", "tasks", "decisions", "leases", "slots"):
        for k in list(s[key]):
            if owner_of(spec, k) == project:
                del s[key][k]
    for k in list(s["notices"]):
        if s["notices"][k]["project"] == project:
            del s["notices"][k]


def apply_event(spec, p, ev):
    """Apply one stored event (projection.ts's applyEvent)."""
    g = p["groups"][group_of(ev["mode"])]
    pl = ev["payload"]
    g["subjects"][ev["subject"]] = ev["seq"]
    p["seq"] = ev["seq"]
    t = _task(spec, g, ev["subject"]) if spec.is_shape("task", ev["subject"]) else None
    typ = ev["type"]
    if typ == "batch.open":
        t.update(batch=pl["batch"], phase="opened", round=None)
    elif typ == "batch.phase":
        t.update(batch=pl["batch"], phase=pl["phase"])
        if _is_int(pl.get("round")):
            t["round"] = pl["round"]
    elif typ in ("task.stop", "task.resume"):
        t["stopped"] = typ == "task.stop"
    elif typ in ("task.pause", "task.unpause"):
        t["paused"] = typ == "task.pause"
    elif typ == "wait.set":
        t["wait"] = {"reason": pl["reason"], "criteria": _str_list(pl.get("criteria")),
                     "on": _str_or_none(pl.get("on")), "until": _str_or_none(pl.get("until"))}
    elif typ == "wait.clear":
        t["wait"] = None
    elif typ in ("slot.assign", "slot.release"):
        t["slot"] = typ[len("slot."):]
    elif typ == "slots.set":
        g["slots"][ev["subject"]] = {"slots": pl["slots"], "decision": pl["decision"], "date": pl["date"], "seq": ev["seq"]}
    elif typ == "decision.open":
        g["decisions"][ev["subject"]] = {"state": "open", "tasks": _str_list(pl.get("tasks")),
                                         "criteria": _str_list(pl.get("criteria")), "file": None, "sha256": None,
                                         "seq": ev["seq"]}
    elif typ == "decision.answer":
        d = g["decisions"].setdefault(ev["subject"], {"state": "open", "tasks": [], "criteria": [], "file": None,
                                                      "sha256": None, "seq": ev["seq"]})
        d.update(state="answered", file=_str_or_none(pl.get("file")), sha256=_str_or_none(pl.get("sha256")), seq=ev["seq"])
    elif typ in ("id.lease", "id.return", "id.void"):
        lease = _lease(g, ev["subject"])
        state = {"id.lease": "leased", "id.return": "returned", "id.void": "void"}[typ]
        lease["segments"] = paint(lease["segments"], pl["from"], pl["to"], state, ev["seq"])
    elif typ == "notice.send":
        g["notices"][str(ev["seq"])] = {"kind": pl["kind"], "about": pl["about"], "to": _sorted_unique(_str_list(pl.get("to"))),
                                        "acked": [], "project": ev["project"], "seq": ev["seq"]}
    elif typ == "notice.ack":
        n = g["notices"].get(str(pl["notice"]))
        if n is not None:
            n["acked"] = _sorted_unique([*n["acked"], pl["from"]])
    elif typ == "cutover":
        g["cutovers"][ev["subject"]] = {"state": "cutover", "stage": pl["stage"], "commit": pl["commit"],
                                        "deadline": _str_or_none(pl.get("deadline")), "seq": ev["seq"]}
        if g is p["groups"]["main"]:
            _drop_shadow(spec, p, ev["subject"])
    elif typ == "rollback":
        g["cutovers"][ev["subject"]] = {"state": "rollback", "stage": pl["stage"], "commit": pl["commit"],
                                        "deadline": None, "seq": ev["seq"]}
        for prefix, project in sorted(spec.prefixes.items()):
            if project == ev["subject"] and prefix in g["leases"]:
                lease = g["leases"][prefix]
                lease["floor"] = max([lease["floor"], *(s["to"] for s in lease["segments"])])
    elif typ == "genesis":
        v = pl["value"] if isinstance(pl.get("value"), dict) else {}
        if pl.get("fact") == "id.floor" and isinstance(v.get("prefix"), str) and _is_int(v.get("max")):
            lease = _lease(g, v["prefix"])
            lease["floor"] = max(lease["floor"], v["max"])
    elif typ in ("claim.propose", "claim.confirm", "claim.reject") and t is not None:
        v = pl["values"] if isinstance(pl.get("values"), dict) else {}
        crit = _str_list(v.get("criteria_checked"))
        verb = typ[len("claim."):]
        claim = pl.get("claim")
        if claim == "start":
            if verb == "propose" and t["start"] != "effective":
                t["start"] = "pending"
            if verb == "confirm":
                t["start"] = "effective"
            if verb == "reject" and t["start"] == "pending":
                t["start"] = "none"
        elif claim == "checked":
            if verb == "propose":
                t["pending"] = _sorted_unique([*t["pending"], *crit])
            if verb == "confirm":
                t["pending"] = [c for c in t["pending"] if c not in crit]
                t["checked"] = _sorted_unique([*t["checked"], *crit])
            if verb == "reject":
                t["pending"] = [c for c in t["pending"] if c not in crit]
        elif claim == "progress" and verb == "confirm" and isinstance(v.get("criteria_progress"), dict):
            for key, x in v["criteria_progress"].items():
                if isinstance(x, str):
                    t["progress"][key] = x
        elif claim == "close" and verb == "confirm":
            t["closed"] = True
            if isinstance(v.get("verdict"), str):
                t["verdict"] = v["verdict"]
    if t is not None:
        t["work"] = _work_of(spec, t)
        t["seq"] = ev["seq"]


def replay(spec, events):
    p = empty_projection()
    for ev in events:
        apply_event(spec, p, ev)
    return p


# --- numbers: the lease quote and the overlap check -------------------------------------------

def _allocated(p, group, prefix):
    """The segments that hold numbers for a lease in `group`: leased or void, in main and, for shadow, in shadow too."""
    groups = ["main"] if group == "main" else ["main", "shadow"]
    segs = []
    for name in groups:
        lease = p["groups"][name]["leases"].get(prefix)
        if lease:
            segs += [s for s in lease["segments"] if s["state"] in ("leased", "void")]
    return sorted(segs, key=lambda s: s["from"])


def _floor(p, prefix):
    lease = p["groups"]["main"]["leases"].get(prefix)
    return lease["floor"] if lease else 0


def quote_range(p, group, prefix):
    """The first number a new lease of `prefix` may take in `group`, and the end of the free run (None: open)."""
    n = _floor(p, prefix) + 1
    for s in _allocated(p, group, prefix):
        if s["to"] < n:
            continue
        if s["from"] <= n:
            n = s["to"] + 1
            continue
        return n, s["from"] - 1
    return n, None


def lease_overlap(p, group, prefix, start, end):
    if start <= _floor(p, prefix):
        return f"{prefix}{start} is not above the floor {_floor(p, prefix)}"
    for s in _allocated(p, group, prefix):
        if s["from"] <= end and s["to"] >= start:
            return f"{prefix} {start}–{end} overlaps {s['from']}–{s['to']} ({s['state']}, seq {s['seq']})"
    return None


# --- the store --------------------------------------------------------------------------------

SCHEMA = """
CREATE TABLE IF NOT EXISTS events (
  seq INTEGER PRIMARY KEY,
  id TEXT NOT NULL UNIQUE,
  prev TEXT NOT NULL,
  hash TEXT NOT NULL,
  expect INTEGER NOT NULL,
  mode TEXT NOT NULL,
  type TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL
)
"""


class Ledger:
    """The events of one sqlite3 file and their projection; every write on one writer thread."""

    def __init__(self, path, spec, wait_hook=None):
        self.path = Path(path)
        self.spec = spec
        self.wait_hook = wait_hook  # called when a long poll starts to wait (tests)
        self._cond = threading.Condition()
        self._jobs = queue.Queue()
        self._projection = empty_projection()
        self._head = (0, ZERO_HASH)
        self._closed = False
        self._ready = threading.Event()
        self._error = None
        self._writer = threading.Thread(target=self._run, name="ledger-writer", daemon=True)
        self._writer.start()
        self._ready.wait()
        if self._error is not None:
            raise self._error

    @property
    def writer_ident(self):
        return self._writer.ident

    # writer thread

    def _run(self):
        try:
            conn = sqlite3.connect(self.path, isolation_level=None, check_same_thread=True)
            conn.execute("PRAGMA journal_mode=WAL")
            conn.execute("PRAGMA synchronous=FULL")
            conn.execute(SCHEMA)
            self._load(conn)
        except (sqlite3.Error, LedgerError, ValueError, KeyError) as e:
            self._error = e if isinstance(e, LedgerError) else LedgerError(f"cannot open the ledger {self.path}: {e}")
            self._ready.set()
            return
        self._ready.set()
        while True:
            job = self._jobs.get()
            if job is None:
                break
            fn, args, done, box = job
            try:
                box["result"] = fn(conn, *args)
            except BaseException as e:  # handed back to the caller
                box["error"] = e
            done.set()
        conn.close()

    def _load(self, conn):
        prev, events = ZERO_HASH, []
        for seq, prev_col, hash_col, body in conn.execute("SELECT seq, prev, hash, body FROM events ORDER BY seq"):
            ev = parse_json(body)
            if seq != len(events) + 1 or ev.get("seq") != seq:
                raise LedgerError(f"the ledger {self.path} skips to seq {seq}")
            if prev_col != prev or ev.get("prev") != prev:
                raise LedgerError(f"the ledger {self.path} breaks its chain at seq {seq}: prev")
            if hash_col != ev.get("hash") or event_hash(ev) != hash_col:
                raise LedgerError(f"the ledger {self.path} breaks its chain at seq {seq}: hash")
            prev = hash_col
            events.append(ev)
        self._projection = replay(self.spec, events)
        self._head = (len(events), prev)

    def _call(self, fn, *args):
        done, box = threading.Event(), {}
        self._jobs.put((fn, args, done, box))
        done.wait()
        if "error" in box:
            raise box["error"]
        return box["result"]

    def _pragmas(self, conn):
        return {"journal_mode": conn.execute("PRAGMA journal_mode").fetchone()[0],
                "synchronous": conn.execute("PRAGMA synchronous").fetchone()[0],
                "columns": [r[1] for r in conn.execute("PRAGMA table_info(events)")],
                "unique": sorted(r[1] for r in conn.execute("PRAGMA index_list(events)") if r[2])}

    def _store_one(self, conn, ev, chain):
        refusal = validate_event(self.spec, ev, chain)
        if refusal:
            raise Refused(*refusal)
        body = {k: v for k, v in ev.items() if k not in CHAIN_KEYS}
        row = conn.execute("SELECT seq, hash, body FROM events WHERE id = ?", (ev["id"],)).fetchone()
        if row is not None:
            stored = parse_json(row[2])
            if jcs({k: v for k, v in stored.items() if k not in CHAIN_KEYS}) == jcs(body):
                return {"status": 200, "seq": row[0], "hash": row[1], "duplicate": True}
            raise Refused(409, f"id {ev['id']} is already the id of seq {row[0]} with other content")
        p = self._projection
        group = group_of(ev["mode"])
        last = p["groups"][group]["subjects"].get(ev["subject"], 0)
        if ev["expect"] != last:
            raise Refused(409, f"stale expect {ev['expect']}: the last event of {ev['subject']} ({group}) is seq {last}")
        seq, prev = self._head[0] + 1, self._head[1]
        if "corrects" in ev and ev["corrects"] >= seq:
            raise Refused(409, f"corrects {ev['corrects']}: no such event")
        if ev["type"] == "id.lease":
            overlap = lease_overlap(p, group, ev["subject"], ev["payload"]["from"], ev["payload"]["to"])
            if overlap:
                raise Refused(409, overlap)
        stored = {**body, "seq": seq, "prev": prev}
        stored["hash"] = event_hash(stored)
        if chain and (ev["seq"] != seq or ev["prev"] != prev or ev["hash"] != stored["hash"]):
            raise Refused(409, f"the chain breaks: expected seq {seq} after {prev[:12]}…, got seq {ev['seq']}")
        text = jcs(stored)
        conn.execute("BEGIN IMMEDIATE")
        try:
            conn.execute("INSERT INTO events (seq, id, prev, hash, expect, mode, type, subject, body) "
                         "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
                         (seq, ev["id"], prev, stored["hash"], ev["expect"], ev["mode"], ev["type"], ev["subject"], text))
            conn.execute("COMMIT")
        except BaseException:
            conn.execute("ROLLBACK")
            raise
        with self._cond:
            apply_event(self.spec, self._projection, stored)
            self._head = (seq, stored["hash"])
            self._cond.notify_all()
        return {"status": 201, "seq": seq, "hash": stored["hash"]}

    def _submit(self, conn, events, chain):
        results = []
        for i, ev in enumerate(events):
            ident = ev.get("id") if isinstance(ev, dict) else None
            try:
                results.append({"index": i, "id": ident, **self._store_one(conn, ev, chain)})
            except Refused as e:
                results.append({"index": i, "id": ident, "status": e.status, "error": str(e)})
                return e.status, results
        return 200, results

    # callers

    def submit(self, events, chain=False):
        """Store events in order; stops at the first refusal. Returns (status, results)."""
        if not isinstance(events, list) or not events:
            raise Refused(400, "events is a non-empty list")
        if len(events) > self.spec.limits["batchEvents"]:
            raise Refused(413, f"more than {self.spec.limits['batchEvents']} events in one request")
        return self._call(self._submit, events, chain)

    def pragmas(self):
        return self._call(self._pragmas)

    def quote(self, prefix, mode):
        if not self.spec.is_shape("prefix", prefix):
            raise Refused(400, "prefix is not a lease prefix")
        if mode not in self.spec.data["modes"]:
            raise Refused(400, "mode is not one of " + ", ".join(self.spec.data["modes"]))
        group = group_of(mode)
        with self._cond:
            start, until = quote_range(self._projection, group, prefix)
            expect = self._projection["groups"][group]["subjects"].get(prefix, 0)
        return {"prefix": prefix, "mode": mode, "from": start, "until": until, "expect": expect}

    def head(self):
        with self._cond:
            return {"seq": self._head[0], "hash": self._head[1]}

    def state(self):
        with self._cond:
            return {"seq": self._head[0], "hash": self._head[1], "projection": copy.deepcopy(self._projection)}

    def projection_text(self):
        with self._cond:
            return jcs(self._projection)

    def events_after(self, after, limit=WAIT_LIMIT):
        conn = sqlite3.connect(self.path.resolve().as_uri() + "?mode=ro", uri=True)
        try:
            rows = conn.execute("SELECT body FROM events WHERE seq > ? ORDER BY seq LIMIT ?", (after, limit)).fetchall()
        finally:
            conn.close()
        return [parse_json(r[0]) for r in rows]

    def wait(self, after, timeout, limit=WAIT_LIMIT):
        """Events after seq `after`; when there are none, wait up to `timeout` seconds for one."""
        with self._cond:
            if self._head[0] <= after and timeout > 0 and not self._closed:
                if self.wait_hook:
                    self.wait_hook()
                self._cond.wait_for(lambda: self._head[0] > after or self._closed, timeout)
            head = self._head[0]
        return {"seq": head, "events": self.events_after(after, limit) if head > after else []}

    def close(self):
        with self._cond:
            self._closed = True
            self._cond.notify_all()
        self._jobs.put(None)
        self._writer.join()
