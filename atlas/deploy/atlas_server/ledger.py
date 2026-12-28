"""The ledger: events in PostgreSQL and their projection (koine/0.3/A05/T00 batch 1, D1 and D2; the store
since koine/0.3/A05/T05).

The server keeps the events and checks only their form (the ledger spec), the chain, `expect` and
idempotency; it does not verify signatures or judge rules (ADR-0076 decision 4). The form is
written once, in atlas/shared/ledger/kinds.ts; the image carries the ledger spec made from it
(`npm run ledger:spec`, ledger_spec.json beside this module), and this module only interprets it,
as atlas/shared/ledger/validate.ts does. The projection is the one of
atlas/shared/ledger/projection.ts; tests/fixtures/ledger/ holds the samples both sides must answer
byte for byte alike (JCS, form, chain, projection).

Storage: the table `<schema>.events` of a PostgreSQL database in UTF8 (ADR-0098), created only when
asked (`init`); the driver (psycopg, deploy/requirements.txt) is loaded only by a server with a ledger.
Every write goes through one writer thread on one write connection, which holds a session-level
advisory lock keyed by the schema's name, so a second server cannot write the same ledger; the long
poll reads on one shared read connection; the lease quote and the state read the in-memory projection
under a lock. A normal write commits each event on its own; a rebuild request is one transaction. At
start every stored event is checked (JSON, its JCS form, its form under the current spec, the chain,
each column against the body); any mismatch stops the server with the seq. The projection is then
the replay of the stored events, and each new event is applied to it as it is stored (the two give the
same JCS text). An event that is stored but cannot be applied (a bug) marks the ledger broken: it
answers 503 to every later write, lease and state until a restart, which then names the event. When the
store cannot be reached the ledger answers 503 and reconnects, at most every 5 seconds, without a
restart; a store found behind this server after a reconnection (a failover lost answered events) breaks
the ledger on every path.
"""

import copy
import datetime
import hashlib
import json
import os
import queue
import re
import sys
import threading
import time
from pathlib import Path

MAX_SAFE = 2 ** 53 - 1  # ADR-0078 decision 9: JCS takes integers within ±2^53 only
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


def parse_json(text):
    """JSON text (a str, or bytes in strict UTF-8 without a BOM) as the ledger reads it: numbers with a
    fraction, an exponent, NaN or Infinity are refused."""
    if isinstance(text, (bytes, bytearray)):
        text = bytes(text).decode("utf-8")
    return json.loads(text, parse_float=_no_float, parse_constant=_no_float)


# --- the spec and the form --------------------------------------------------------------------

class LedgerSpec:
    def __init__(self, data):
        if not isinstance(data, dict) or data.get("version") != 1:
            raise LedgerError("the ledger spec is not version 1")
        self.data = data
        self.limits = data["limits"]
        self.envelope = data["envelope"]
        self.kinds = data["kinds"]
        # The image's page's; a prefix of a project founded later is added as it is met (`learn_prefix`).
        self.prefixes = dict(data["prefixes"])
        self.shared_prefixes = tuple(data.get("sharedPrefixes", ()))
        self.work = data["work"]
        self.finding = data["finding"]
        self.wait_reasons = data["waitReasons"]
        self.chain_keys = tuple(data["chainKeys"])
        self.zero_hash = data["zeroHash"]
        self.finding_kind = re.compile(data["findingKind"])
        self.main_events = data["mainEvents"]
        self.shapes = {name: re.compile(rx) for name, rx in data["shapes"].items()}

    def kind_of(self, type_):
        """The kind of a type (only the kinds the spec names; validate.ts's specKind)."""
        return self.kinds.get(type_) if isinstance(type_, str) else None

    def is_shape(self, name, value):
        return isinstance(value, str) and self.shapes[name].fullmatch(value) is not None

    def learn_prefix(self, prefix, project):
        """The project of a prefix the image's page lacks (a project founded after the image was built): the project of
        its first floor or lease, which the agent gives to no other project's (guards.ts, other-project-subject)."""
        if isinstance(prefix, str) and prefix not in self.shared_prefixes:
            self.prefixes.setdefault(prefix, project)


def load_spec(path):
    try:
        return LedgerSpec(json.loads(Path(path).read_text(encoding="utf-8")))
    except (OSError, ValueError, KeyError, TypeError, re.error) as e:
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


def deeper_than(value, limit):
    """Whether objects and lists nest deeper than `limit` in `value` (validate.ts's deeperThan; no recursion)."""
    stack = [(value, 1)]
    while stack:
        v, d = stack.pop()
        if not isinstance(v, (dict, list)):
            continue
        if d > limit:
            return True
        stack.extend((c, d + 1) for c in (v if isinstance(v, list) else v.values()))
    return False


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
        if not t.get("open"):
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
    if k == "map":
        if not isinstance(value, dict):
            return f"{path} is not an object"
        for key, v in value.items():
            if not spec.is_shape(t["key"], key):
                return f"{path} has a key that is not a {t['key']}"
            e = type_error(spec, t["of"], v, f"{path}.{key}")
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
    if deeper_than(ev, spec.limits["depth"]):
        return 400, f"objects and lists nest deeper than {spec.limits['depth']}"
    body = {k: v for k, v in ev.items() if k not in spec.chain_keys}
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
        if key in spec.chain_keys:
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
    return {"subjects": {}, "tasks": {}, "decisions": {}, "leases": {}, "notices": {}, "slots": {}, "cutovers": {}, "acks": {},
            "findings": {}}


def empty_projection():
    return {"seq": 0, "groups": {"main": _empty_group(), "shadow": _empty_group()}}


def group_of(mode):
    return "shadow" if mode == "shadow" else "main"


def group_of_event(spec, ev, main=None):
    """The group an event acts on: main for the spec's mainEvents (a cutover, a rollback, a floor), else by its mode;
    with `main` (the main group before the event), an id.void of a project whose cutover there reads rollback acts on
    main when every number it names lies in a segment of main's lease of its subject that is still leased; a trial's
    lease and void stay in the shadow (projection.ts's groupOfEvent; OD-D303; koine/0.3/A05/T02 no 128, review 1 M-1)."""
    payload = ev.get("payload")
    fact = payload.get("fact") if isinstance(payload, dict) else None
    for m in spec.main_events:
        if m["type"] == ev.get("type") and ("fact" not in m or m["fact"] == fact):
            return "main"
    if ev.get("type") == "id.void" and main is not None:
        cut = main["cutovers"].get(ev.get("project")) if isinstance(ev.get("project"), str) else None
        if (cut is not None and cut["state"] == "rollback" and isinstance(ev.get("subject"), str) and isinstance(payload, dict)
                and _still_leased(main, ev["subject"], payload.get("from"), payload.get("to"))):
            return "main"
    return group_of(ev.get("mode"))


def _still_leased(g, prefix, start, end):
    """Whether every number of [start, end] lies in a segment of the prefix's lease in `g` that is still leased (the
    segments are sorted and disjoint; projection.ts's stillLeased)."""
    if not _is_int(start) or not _is_int(end) or start > end:
        return False
    nxt = start
    lease = g["leases"].get(prefix)
    for s in lease["segments"] if lease is not None else []:
        if s["state"] == "leased" and s["from"] <= nxt <= s["to"]:
            nxt = s["to"] + 1
    return nxt > end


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
            "stopped": False, "paused": False, "closed": False, "result": spec.work["result"],
            "checked": [], "pending": [], "rejected": [], "progress": {}, "work": spec.work["planned"], "seq": 0,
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
    for key in ("subjects", "tasks", "decisions", "leases", "slots", "findings"):
        for k in list(s[key]):
            if owner_of(spec, k) == project:
                del s[key][k]
    for k in list(s["notices"]):
        if s["notices"][k]["project"] == project:
            del s["notices"][k]
        elif project in s["notices"][k]["acked"]:
            # The project's trial acknowledgements of other projects' shadow notices go too.
            s["notices"][k]["acked"] = [f for f in s["notices"][k]["acked"] if f != project]
    for k in list(s["acks"]):
        left = [f for f in s["acks"][k] if f != project]
        if left:
            s["acks"][k] = left
        else:
            del s["acks"][k]
    for k, c in list(s.get("commands", {}).items()):
        if c["project"] == project:
            del s["commands"][k]


def _owner_command(g, ev):
    """A signed command, an answer too, or that one is void: what became of it and of the one it takes back
    (projection.ts's ownerCommand). The group has no `commands` before the first."""
    commands = g.setdefault("commands", {})
    c = ev["payload"].get("command")
    if not isinstance(c, dict):
        if ev["subject"] in commands:
            commands[ev["subject"]].update(state="voided", by=ev["seq"])
        return
    number = _str_or(ev.get("id"))
    was = commands.get(number, {"state": "stands", "by": None})
    commands[number] = {"kind": _str_or(c.get("kind")), "project": ev["project"], "digest": _str_or(ev["payload"].get("digest")),
                        "state": was["state"], "by": was["by"], "seq": ev["seq"]}
    target = c["target"].get("command") if c.get("kind") == "withdraw" and isinstance(c.get("target"), dict) else None
    if isinstance(target, str):
        commands.setdefault(target, {"kind": None, "project": ev["project"], "digest": _str_or(c.get("object")), "seq": None}).update(
            state="withdrawn", by=ev["seq"])


def _mark(t, verb, crit):
    """A checked claim's verb on criteria of task t (projection.ts's mark)."""
    if verb == "propose":
        t["pending"] = _sorted_unique([*t["pending"], *crit])
        t["rejected"] = [c for c in t["rejected"] if c not in crit]
    if verb == "confirm":
        t["pending"] = [c for c in t["pending"] if c not in crit]
        t["rejected"] = [c for c in t["rejected"] if c not in crit]
        t["checked"] = _sorted_unique([*t["checked"], *crit])
    if verb == "reject":
        t["pending"] = [c for c in t["pending"] if c not in crit]
        t["rejected"] = _sorted_unique([*t["rejected"], *crit])


_STATUS_PAGE = re.compile(r"progress/projects/[a-z]+-([0-9]+\.[0-9]+)(?:-[a-z][0-9]{2})?\.md")


def _imported_stage(spec, v):
    """The stage an imported slots.set holds for (DD-233; projection.ts's importedStage): its value's
    stage, else that of the status page it was read from, else None (a value whose stage cannot be told
    changes nothing)."""
    if spec.is_shape("stage", v.get("stage")):
        return v["stage"]
    m = _STATUS_PAGE.fullmatch(v["page"]) if isinstance(v.get("page"), str) else None
    return m.group(1) if m else None


def _genesis_fact(spec, g, ev, fact, v):
    """A genesis fact named after an event kind acts as that kind would (projection.ts's genesisFact;
    koine/0.3/A05/T02): task.stop, task.pause, wait.set, slots.set, and decision.row as a decision
    asked or answered, with its answer file's file and sha256 when the import found them
    (koine/0.3/A05/T03 D1); removed: true undoes it; other facts change nothing."""
    gone = v.get("removed") is True
    if fact in ("task.stop", "task.pause", "wait.set") and isinstance(v.get("task"), str) and spec.is_shape("task", v["task"]):
        if fact == "wait.set" and not gone and not isinstance(v.get("reason"), str):
            return
        t = _task(spec, g, v["task"])
        if fact == "task.stop":
            t["stopped"] = not gone
        elif fact == "task.pause":
            t["paused"] = not gone
        else:
            t["wait"] = None if gone else {"reason": v["reason"], "criteria": _str_list(v.get("criteria")),
                                           "on": _str_or_none(v.get("on")), "until": _str_or_none(v.get("until"))}
        t["work"] = _work_of(spec, t)
        t["seq"] = ev["seq"]
    elif fact == "slots.set":
        # The importer holds one N per project (its page's): a removal takes the project's N away.
        stage = _imported_stage(spec, v)
        if gone:
            g["slots"].pop(ev["subject"], None)
        elif stage is not None and _is_int(v.get("slots")) and v["slots"] >= 1:
            g["slots"].setdefault(ev["subject"], {})[stage] = {
                "slots": v["slots"], "decision": v["decision"] if isinstance(v.get("decision"), str) else "",
                "date": v["date"] if isinstance(v.get("date"), str) else "", "seq": ev["seq"]}
    elif fact == "decision.row" and isinstance(v.get("id"), str) and spec.is_shape("decision", v["id"]):
        if gone:
            g["decisions"].pop(v["id"], None)
        else:
            g["decisions"][v["id"]] = {"state": "open" if v.get("table") == "open" else "answered", "tasks": [], "criteria": [],
                                       "file": _str_or_none(v.get("file")), "sha256": _str_or_none(v.get("sha256")),
                                       "seq": ev["seq"]}
    elif fact == "finding.row" and isinstance(v.get("id"), str) and spec.is_shape("finding", v["id"]):
        if gone:
            g["findings"].pop(v["id"], None)
            return
        # The row as imported; the pending dispositions stay (projection.ts).
        prev = g["findings"].get(v["id"])
        g["findings"][v["id"]] = {
            "stage": _str_or(v.get("stage")), "date": _str_or(v.get("date")), "severity": _str_or(v.get("severity")),
            "state": _str_or(v.get("state")), "origin": _str_or(v.get("origin")),
            "text": _GRADE_PREFIX.sub("", _cell_at(v.get("cells"), 4), count=1), "suggestion": _cell_at(v.get("cells"), 5),
            "assignees": _str_list(v.get("assignees")), "to_project": _str_list(v.get("to_project")), "to_id": _str_list(v.get("to_id")),
            "from_id": _str_or_none(v.get("from_id")), "pending": list(prev["pending"]) if prev is not None else [], "seq": ev["seq"],
            "registered": ev["seq"], "notes": ""}


_GRADE_PREFIX = re.compile(r"^（[高中低]）")


def _str_or(v):
    return v if isinstance(v, str) else ""


def _cell_at(cells, i):
    return cells[i] if isinstance(cells, list) and i < len(cells) and isinstance(cells[i], str) else ""


def _nth_sunday(y, month, n):
    first = datetime.date(y, month, 1).weekday()  # Monday 0 … Sunday 6
    return 1 + (6 - first) % 7 + 7 * (n - 1)


_UTC = re.compile(r"([0-9]{4})-([0-9]{2})-([0-9]{2})T([0-9]{2}):([0-9]{2}):([0-9]{2})Z")


def la_day(at):
    """The day in America/Los_Angeles of a UTC time (projection.ts's laDay): daylight time from the second Sunday of
    March, 10:00 UTC, to the first Sunday of November, 09:00 UTC; '' for another value (not a real time, or a year
    before 2007). No time zone database."""
    m = _UTC.fullmatch(at) if isinstance(at, str) else None
    if not m:
        return ""
    y, mo, d, h, mi, se = (int(x) for x in m.groups())
    if y < 2007:
        return ""
    try:
        t = datetime.datetime(y, mo, d, h, mi, se)
    except ValueError:
        return ""
    summer = datetime.datetime(y, 3, _nth_sunday(y, 3, 2), 10) <= t < datetime.datetime(y, 11, _nth_sunday(y, 11, 1), 9)
    return (t - datetime.timedelta(hours=7 if summer else 8)).date().isoformat()


def _copy_finding(f):
    return {**f, "assignees": list(f["assignees"]), "to_project": list(f["to_project"]), "to_id": list(f["to_id"]),
            "pending": list(f["pending"])}


def _finding_in(p, g, id_):
    """The finding `id_` of `g`; on the shadow group, one only main holds is copied in first (projection.ts's findingIn)."""
    f = g["findings"].get(id_)
    if f is not None or g is p["groups"]["main"]:
        return f
    m = p["groups"]["main"]["findings"].get(id_)
    if m is None:
        return None
    f = g["findings"][id_] = _copy_finding(m)
    return f


def _finding_event(spec, p, g, ev):
    """A finding event (projection.ts's findingEvent; 发现)."""
    pl = ev["payload"]
    st = spec.finding
    subject = ev["subject"]
    # A registration acts on this group's own; a correction, as every other kind, on a copy of main's in the shadow group.
    correcting = ev["type"] == "finding.open" and _is_int(ev.get("corrects"))
    f = g["findings"].get(subject) if ev["type"] == "finding.open" and not correcting else _finding_in(p, g, subject)
    if ev["type"] == "finding.open":
        if f is not None and correcting:
            # A correction rewrites what the registration wrote; what later events made stays.
            f.update(stage=_str_or(pl.get("stage")), date=_str_or(pl.get("date")), severity=_str_or(pl.get("severity")),
                     origin=_str_or(pl.get("origin")), text=_str_or(pl.get("text")), suggestion=_str_or(pl.get("suggestion")) + f["notes"],
                     from_id=_str_or_none(pl.get("from")), seq=ev["seq"], registered=ev["seq"])
            return
        g["findings"][subject] = {
            "stage": _str_or(pl.get("stage")), "date": _str_or(pl.get("date")), "severity": _str_or(pl.get("severity")),
            "state": st["open"], "origin": _str_or(pl.get("origin")), "text": _str_or(pl.get("text")),
            "suggestion": _str_or(pl.get("suggestion")), "assignees": _str_list(pl.get("assignees")), "to_project": [], "to_id": [],
            "from_id": _str_or_none(pl.get("from")), "pending": list(f["pending"]) if f is not None else [], "seq": ev["seq"],
            "registered": ev["seq"], "notes": ""}
        # Receiving (ADR-0082 decision 5): the source, in this group, records the new number.
        src = g["findings"].get(pl["from"]) if isinstance(pl.get("from"), str) else None
        if src is not None and ev["project"] in src["to_project"]:
            i = src["to_project"].index(ev["project"])
            if (src["to_id"][i] if i < len(src["to_id"]) else "-") == "-":
                while len(src["to_id"]) < len(src["to_project"]):
                    src["to_id"].append("-")
                src["to_id"][i] = subject
                if all(x != "-" for x in src["to_id"]):
                    src["state"] = st["transferred"]
                src["seq"] = ev["seq"]
        return
    if f is None:
        return
    typ = ev["type"]
    if typ == "finding.grade":
        f["severity"] = _str_or(pl.get("severity"))
    elif typ == "finding.assign":
        f["assignees"] = _str_list(pl.get("assignees"))
    elif typ == "finding.transfer":
        to = [pl["to"]] if isinstance(pl.get("to"), str) else _str_list(pl.get("to"))
        ids = [pl["to_id"]] if isinstance(pl.get("to_id"), str) else pl["to_id"] if isinstance(pl.get("to_id"), list) else []
        before = {x: (f["to_id"][i] if i < len(f["to_id"]) else "-") for i, x in enumerate(f["to_project"])}
        f["to_project"] = to
        f["to_id"] = [ids[i] if i < len(ids) and isinstance(ids[i], str) and ids[i] != "-" else before.get(x, "-")
                      for i, x in enumerate(to)]
        if to and all(x != "-" for x in f["to_id"]):
            f["state"] = st["transferred"]
    elif typ == "finding.reopen":
        f["state"] = st["open"]
        f["assignees"] = _str_list(pl.get("assignees"))
    elif typ == "finding.note":
        note = f"；补记（{la_day(ev.get('at'))}，{_str_or(pl.get('basis'))}）：{_str_or(pl.get('text'))}"
        f["suggestion"] += note
        f["notes"] += note
    f["seq"] = ev["seq"]


_DISPOSITIONS = ("resolves", "absorbs", "defers", "rejects")


def _disposition(spec, p, g, ev, verb):
    """A claim `finding` on a finding (projection.ts's disposition)."""
    f = _finding_in(p, g, ev["subject"])
    if f is None:
        return
    pl = ev["payload"]
    v = pl["values"] if isinstance(pl.get("values"), dict) else {}
    keys = [k for k in _DISPOSITIONS if ev["subject"] in _str_list(v.get(k))]
    items = [f"{k} {_str_or(pl.get('record'))}" for k in keys]
    st = spec.finding
    if verb == "propose":
        f["pending"] = _sorted_unique([*f["pending"], *items])
    else:
        f["pending"] = [x for x in f["pending"] if x not in items]
    if verb == "confirm":
        for k in keys:
            if k == "resolves" and f["state"] in (st["open"], st["deferred"]):
                f["state"] = st["resolved"]
            elif k == "absorbs" and f["state"] == st["open"]:
                f["state"] = st["absorbed"]
            elif k == "defers" and f["state"] == st["open"]:
                f["state"] = st["deferred"]
            elif k == "rejects" and isinstance(v.get("task"), str):
                f["assignees"] = [a for a in f["assignees"] if a != v["task"]]
    f["seq"] = ev["seq"]


def apply_event(spec, p, ev):
    """Apply one stored event (projection.ts's applyEvent)."""
    g = p["groups"][group_of_event(spec, ev, p["groups"]["main"])]
    pl = ev["payload"]
    g["subjects"][ev["subject"]] = ev["seq"]
    p["seq"] = ev["seq"]
    t = _task(spec, g, ev["subject"]) if spec.is_shape("task", ev["subject"]) else None
    typ = ev["type"]
    if typ == "batch.open":
        t.update(batch=pl["batch"], phase="opened", round=None)
        if isinstance(pl.get("command"), str) and pl["command"] in g.get("commands", {}):
            g["commands"][pl["command"]].update(state="used", by=ev["seq"])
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
        # N by project, then by the stage it holds for: each stage keeps its own (DD-233; review 1, M-2).
        g["slots"].setdefault(ev["subject"], {})[pl["stage"]] = {"slots": pl["slots"], "decision": pl["decision"], "date": pl["date"],
                                                                "seq": ev["seq"]}
    elif typ == "decision.open":
        g["decisions"][ev["subject"]] = {"state": "open", "tasks": _str_list(pl.get("tasks")),
                                         "criteria": _str_list(pl.get("criteria")), "file": None, "sha256": None,
                                         "seq": ev["seq"]}
    elif typ == "decision.answer":
        d = g["decisions"].setdefault(ev["subject"], {"state": "open", "tasks": [], "criteria": [], "file": None,
                                                      "sha256": None, "seq": ev["seq"]})
        d.update(state="answered", file=_str_or_none(pl.get("file")), sha256=_str_or_none(pl.get("sha256")), seq=ev["seq"])
        d.pop("signed", None)
        if isinstance(pl.get("command"), dict):  # signed on the site: the answer's number in place of a file (projection.ts)
            d["signed"] = _str_or(pl.get("number"))
            _owner_command(g, ev)
    elif typ == "owner.command":
        _owner_command(g, ev)
    elif typ in ("id.lease", "id.return", "id.void"):
        spec.learn_prefix(ev["subject"], ev["project"])
        lease = _lease(g, ev["subject"])
        state = {"id.lease": "leased", "id.return": "returned", "id.void": "void"}[typ]
        lease["segments"] = paint(lease["segments"], pl["from"], pl["to"], state, ev["seq"])
    elif typ == "notice.send":
        g["notices"][str(ev["seq"])] = {"kind": pl["kind"], "about": pl["about"], "to": _sorted_unique(_str_list(pl.get("to"))),
                                        "acked": [], "project": ev["project"], "seq": ev["seq"]}
    elif typ == "notice.ack":
        # Recorded in the acknowledgement's own group: on the notice, or a shadow trial's of a notice in
        # main in the group's acks (projection.ts); main's acked comes from main's acknowledgements only.
        key = str(pl["notice"])
        n = g["notices"].get(key)
        if n is not None:
            n["acked"] = _sorted_unique([*n["acked"], pl["from"]])
        elif g is not p["groups"]["main"] and key in p["groups"]["main"]["notices"]:
            g["acks"][key] = _sorted_unique([*g["acks"].get(key, []), pl["from"]])
    elif typ == "cutover":
        g["cutovers"][ev["subject"]] = {"state": "cutover", "stage": pl["stage"], "commit": pl["commit"],
                                        "deadline": _str_or_none(pl.get("deadline")), "seq": ev["seq"]}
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
            spec.learn_prefix(v["prefix"], ev["project"])
            lease = _lease(g, v["prefix"])
            lease["floor"] = max(lease["floor"], v["max"])
        else:
            _genesis_fact(spec, g, ev, pl.get("fact"), v)
    elif typ in ("claim.propose", "claim.confirm", "claim.reject") and t is None:
        if pl.get("claim") == "finding":
            _disposition(spec, p, g, ev, typ[len("claim."):])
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
            _mark(t, verb, crit)
            # Other tasks' criteria (criteria_others, criterion references): marked on the task each names.
            for ref in _str_list(v.get("criteria_others")):
                if "#" in ref:
                    other, c = ref.rsplit("#", 1)
                    if spec.is_shape("task", other):
                        _mark(_task(spec, g, other), verb, [c])
        elif claim == "progress" and verb == "confirm" and isinstance(v.get("criteria_progress"), dict):
            # A criterion key counts for the subject; a criterion reference for the task it names.
            for key, x in v["criteria_progress"].items():
                if not isinstance(x, str):
                    continue
                if "#" not in key:
                    t["progress"][key] = x
                else:
                    other, crit = key.rsplit("#", 1)
                    if spec.is_shape("task", other):
                        _task(spec, g, other)["progress"][crit] = x
        elif claim == "close" and verb == "confirm":
            t["closed"] = True
            if isinstance(v.get("result"), str):
                t["result"] = v["result"]
        elif claim == "merged" and verb == "confirm" and isinstance(v.get("criteria_reopened"), list):
            # Criteria a merged plan change reopens (projection.ts): back to unchecked for the task the
            # confirmation is about; entries naming another task are not read.
            for r in v["criteria_reopened"]:
                if isinstance(r, dict) and r.get("task") == ev["subject"]:
                    drop = _str_list(r.get("criteria"))
                    t["checked"] = [c for c in t["checked"] if c not in drop]
    elif spec.finding_kind.fullmatch(typ):
        _finding_event(spec, p, g, ev)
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


def return_error(p, group, prefix, start, end):
    """Why numbers cannot be returned: each of start..end must be leased in the group (not void, returned or never leased)."""
    lease = p["groups"][group]["leases"].get(prefix)
    n = start
    for s in sorted(lease["segments"] if lease else [], key=lambda s: s["from"]):
        if s["to"] < n or s["from"] > end:
            continue
        if s["from"] > n or s["state"] != "leased":
            break
        n = s["to"] + 1
        if n > end:
            return None
    return f"{prefix} {start}–{end} is not all leased in {group}: only leased numbers can be returned"


def lease_overlap(p, group, prefix, start, end):
    if start <= _floor(p, prefix):
        return f"{prefix}{start} is not above the floor {_floor(p, prefix)}"
    for s in _allocated(p, group, prefix):
        if s["from"] <= end and s["to"] >= start:
            return f"{prefix} {start}–{end} overlaps {s['from']}–{s['to']} ({s['state']}, seq {s['seq']})"
    return None


# --- the store: PostgreSQL --------------------------------------------------------------------

DEFAULT_SCHEMA = "ledger"
SCHEMA_NAME = re.compile(r"[a-z_][a-z0-9_]{0,62}")
LOCK_SEED = 1802463598  # ASCII "koin": the advisory lock's key is hashtextextended(<schema>, LOCK_SEED)
LOAD_BATCH = 2000
COMMIT_WAIT = 10.0  # seconds a COMMIT may wait for the synchronous standby before it is cancelled
RECONNECT_EVERY = 5.0  # at most one reconnection every this many seconds
LOCK_WAIT = 2.0  # on a reconnection, how long the lock is tried again (our own old session ending)
RETRY_AFTER = 5
COLUMNS = ("seq", "id", "prev", "hash", "expect", "mode", "type", "subject")
APP_WRITE, APP_READ = "atlas-ledger-write", "atlas-ledger-read"
LOOPBACK = {"127.0.0.1", "::1", "localhost"}

# Connection parameters the server sets; a connection string cannot change them.
CONNECTION = {
    "target_session_attrs": "read-write", "connect_timeout": "10", "client_encoding": "UTF8",
    "keepalives": "1", "keepalives_idle": "30", "keepalives_interval": "10", "keepalives_count": "3",
    "tcp_user_timeout": "60000",
}
# Set on both connections after connecting: the server side's keepalive, so a session whose client
# vanished (and the lock it holds) ends within about a minute rather than the kernel's two hours.
SERVER_KEEPALIVE = (("tcp_keepalives_idle", "30"), ("tcp_keepalives_interval", "10"), ("tcp_keepalives_count", "3"),
                    ("tcp_user_timeout", "60000"))
WRITE_SESSION = (("statement_timeout", "30s"), ("lock_timeout", "5s"), ("idle_in_transaction_session_timeout", "60s"))
READ_SESSION = (("default_transaction_read_only", "on"), ("statement_timeout", "10s"))


def table_ddl(schema):
    return (f'CREATE TABLE "{schema}".events (seq bigint PRIMARY KEY CHECK (seq >= 1), id text COLLATE "C" NOT NULL UNIQUE, '
            'prev text COLLATE "C" NOT NULL, hash text COLLATE "C" NOT NULL, expect bigint NOT NULL, '
            'mode text COLLATE "C" NOT NULL, type text COLLATE "C" NOT NULL, subject text COLLATE "C" NOT NULL, '
            'body text COLLATE "C" NOT NULL)')


# The table as `table_shape` reads it: column, type, collation, nullable, default, identity; then the
# constraints; then the sequences the table owns.
SHAPE = (
    "seq bigint - NO - NO", "id text C NO - NO", "prev text C NO - NO", "hash text C NO - NO",
    "expect bigint - NO - NO", "mode text C NO - NO", "type text C NO - NO", "subject text C NO - NO",
    "body text C NO - NO",
    "events_id_key u UNIQUE (id)", "events_pkey p PRIMARY KEY (seq)", "events_seq_check c CHECK ((seq >= 1))",
    "sequences 0",
)


def table_shape(conn, schema):
    """The events table of `schema` as lines (SHAPE when it is the table this server writes)."""
    lines = [" ".join(str(v) for v in r) for r in conn.execute(
        "SELECT column_name, data_type, coalesce(collation_name, '-'), is_nullable, coalesce(column_default, '-'), is_identity "
        "FROM information_schema.columns WHERE table_schema = %s AND table_name = 'events' ORDER BY ordinal_position",
        (schema,)).fetchall()]
    table = f'"{schema}".events'
    lines += [" ".join(r) for r in conn.execute(
        "SELECT conname::text, contype::text, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid = %s::regclass "
        "ORDER BY conname", (table,)).fetchall()]
    owned = conn.execute("SELECT count(*) FROM pg_depend d JOIN pg_class c ON c.oid = d.objid AND c.relkind = 'S' "
                         "WHERE d.refobjid = %s::regclass", (table,)).fetchone()[0]
    return [*lines, f"sequences {owned}"]


_pg = None


def driver():
    """psycopg, loaded on first use: only a server with a ledger needs it (the pusher and a server
    without a ledger import nothing outside the standard library). Its binary implementation only."""
    global _pg
    if _pg is None:
        os.environ.setdefault("PSYCOPG_IMPL", "binary")
        try:
            import psycopg
        except ImportError as e:
            raise LedgerError(f"the PostgreSQL driver is not installed (deploy/requirements.txt): {e}") from None
        import psycopg.conninfo  # noqa: F401 (PgConfig reads connection strings with it)
        if psycopg.pq.__impl__ != "binary":
            raise LedgerError(f"the PostgreSQL driver runs its {psycopg.pq.__impl__} implementation, not the binary one")
        _pg = psycopg
    return _pg


def store_error(e):
    """'full' for a full disk, 'store' for another error of the store (the driver's, or the store not
    connected), None for anything else; without loading the driver."""
    pg = sys.modules.get("psycopg")
    if pg is not None and isinstance(e, pg.errors.DiskFull):
        return "full"
    if isinstance(e, Unavailable) or (pg is not None and isinstance(e, pg.Error)):
        return "store"
    return None


class Unavailable(Refused):
    """The store is not connected (unreachable, its lock held, read-only): 503 with Retry-After."""

    def __init__(self, message):
        super().__init__(503, message)
        self.retry_after = RETRY_AFTER


class PgConfig:
    """Where the ledger's database is: a libpq connection string (key=value, without a password) and the
    password, each from a file. A host other than the loopback needs sslmode=verify-full and sslrootcert."""

    def __init__(self, params, password):
        self._params = dict(params)
        self.password = password
        if "password" in self._params:
            raise LedgerError("the connection string holds a password: give it in its own file (--ledger-pg-password)")
        hosts = [h.strip() for h in self._params.get("host", "").split(",")]
        addrs = [a.strip() for a in self._params.get("hostaddr", "").split(",") if a.strip()]
        local = all(h in LOOPBACK for h in hosts) and all(a in ("127.0.0.1", "::1") for a in addrs)
        if not local and (self._params.get("sslmode") != "verify-full" or not self._params.get("sslrootcert")):
            raise LedgerError("a host other than the loopback needs sslmode=verify-full and sslrootcert in the connection string")

    @classmethod
    def from_files(cls, conninfo_file, password_file):
        conninfo_to_dict = driver().conninfo.conninfo_to_dict
        try:
            text = Path(conninfo_file).read_text(encoding="utf-8").strip()
            password = Path(password_file).read_text(encoding="utf-8").split("\n")[0].rstrip("\r")
        except (OSError, UnicodeDecodeError) as e:
            raise LedgerError(f"cannot read the ledger's connection files: {type(e).__name__}") from None
        if not password:
            raise LedgerError(f"the password file {password_file} is empty")
        try:
            params = conninfo_to_dict(text)
        except Exception as e:
            raise LedgerError(f"the connection string in {conninfo_file} cannot be read ({type(e).__name__})") from None
        return cls(params, password)

    def with_params(self, **params):
        return PgConfig({**self._params, **{k: str(v) for k, v in params.items()}}, self.password)

    def params(self, app):
        return {**self._params, **CONNECTION, "application_name": app}

    def describe(self):
        return " ".join(f"{k}={self._params[k]}" for k in ("host", "dbname", "user") if k in self._params)


class _CommitWatch:
    """One thread that cancels a COMMIT still waiting after its time (cancel_safe): arm before the
    COMMIT, disarm when it returns. Disarming and the cancel exclude each other, so no cancel is sent
    after disarm() returns."""

    def __init__(self):
        self._c = threading.Condition()
        self._conn = None
        self._deadline = None
        self._fired = False
        self._closed = False
        threading.Thread(target=self._run, name="ledger-commit-watch", daemon=True).start()

    def arm(self, conn, seconds):
        with self._c:
            self._conn, self._deadline, self._fired = conn, time.monotonic() + seconds, False
            self._c.notify_all()

    def disarm(self):
        """Whether the cancel was sent."""
        with self._c:
            self._conn = self._deadline = None
            return self._fired

    def close(self):
        with self._c:
            self._closed = True
            self._c.notify_all()

    def _run(self):
        with self._c:
            while not self._closed:
                if self._deadline is None:
                    self._c.wait()
                    continue
                left = self._deadline - time.monotonic()
                if left > 0:
                    self._c.wait(left)
                    continue
                self._fired, conn, self._deadline = True, self._conn, None
                try:
                    conn.cancel_safe(timeout=5.0)
                except Exception:  # the connection is gone too: the COMMIT then fails, an unknown outcome as well
                    pass


class Ledger:
    """The events of one PostgreSQL schema (`<schema>.events`) and their projection; every write on one
    writer thread over one write connection, which holds the advisory lock that keeps a second server out.

    `config`: a PgConfig. `init`: create the schema and the table when they do not exist (only when the
    database answers). `wait_hook`, `waiter`: a long poll's start and wait (tests). `log`: one line per
    call. `commit_wait`, `reconnect_every`, `lock_wait`: seconds (tests give less). `faults`: name ->
    callable(conn, seq), run at the points `insert` (after each INSERT) and `commit` (just before COMMIT),
    for tests. `on_fatal(error)`: called when a ledger first reached after the start fails its checks.
    """

    def __init__(self, config, spec, schema=DEFAULT_SCHEMA, init=False, wait_hook=None, waiter=None, log=None,
                 commit_wait=COMMIT_WAIT, reconnect_every=RECONNECT_EVERY, lock_wait=LOCK_WAIT, faults=None, on_fatal=None):
        if not isinstance(schema, str) or not SCHEMA_NAME.fullmatch(schema):
            raise LedgerError(f"the ledger schema {schema!r} is not a lower-case name of letters, digits and _")
        self.config = config
        self.spec = spec
        self.schema = schema
        self.init = init
        self.wait_hook = wait_hook
        self.waiter = waiter or (lambda cond, predicate, timeout: cond.wait_for(predicate, timeout))
        self.log = log or _log
        self.commit_wait = commit_wait
        self.reconnect_every = reconnect_every
        self.lock_wait = lock_wait
        self.faults = faults or {}
        self.on_fatal = on_fatal
        self.fatal = None
        self.where = f"the ledger {config.params(APP_WRITE).get('dbname', '-')}.{schema}"
        self._t = f'"{schema}".events'
        self._cond = threading.Condition()
        self._jobs = queue.Queue()
        self._projection = empty_projection()
        self._head = (0, spec.zero_hash)
        self._closed = False
        self._broken = None
        self._broken_reads = False
        self._loaded = False
        self._stale = False
        self._wconn = None
        self._connected = False
        self._last_try = None
        self._rconn = None
        self._read_lock = threading.Lock()
        self._watch = _CommitWatch()
        self._started = False
        self._ready = threading.Event()
        self._error = None
        self._writer = threading.Thread(target=self._run, name="ledger-writer", daemon=True)
        self._writer.start()
        self._ready.wait()
        if self._error is not None:
            self._writer.join()
            self._watch.close()
            raise self._error

    @property
    def writer_ident(self):
        return self._writer.ident

    @property
    def connected(self):
        return self._connected

    # writer thread

    def _run(self):
        try:
            self._ensure(force=True)
        except Unavailable as e:
            self.log(f"ledger store unreachable at start: {e}; the ledger answers 503 until it is reached")
        except Exception as e:  # anything else at start stops the server with a reason, never a hang
            self._error = e if isinstance(e, LedgerError) else LedgerError(f"cannot open {self.where}: {type(e).__name__}")
            self._drop()
            self._ready.set()
            return
        self._started = True
        self._ready.set()
        while True:
            job = self._jobs.get()
            if job is None:
                break
            fn, args, done, box = job
            try:
                box["result"] = fn(self._wconn, *args)
            except BaseException as e:  # handed back to the caller
                box["error"] = e
            done.set()
        self._drop()

    def _ensure(self, force=False):
        """The write connection, connected, checked and caught up (writer thread); Unavailable when the store
        cannot be reached now (at most one try every reconnect_every seconds unless forced)."""
        if self._connected:
            return self._wconn
        now = time.monotonic()
        if not force and self._last_try is not None and now - self._last_try < self.reconnect_every:
            raise Unavailable("the ledger store is not connected; it is tried again shortly")
        self._last_try = now
        try:
            self._open()
        except LedgerError as e:
            if not self._started:
                raise
            if not self._loaded:
                # First reached after the start and not a ledger this server can serve: stop, as at the start.
                self.fatal = e
                self._break(str(e), reads=True)
                self.log(f"ledger stops: {e}")
                if self.on_fatal:
                    self.on_fatal(e)
            else:
                self._break(str(e), reads=True)
            raise Refused(503, f"the ledger is broken: {self._broken}; restart the server") from None
        return self._wconn

    def _open(self):
        pg = driver()
        try:
            conn = pg.connect(**self.config.params(APP_WRITE), password=self.config.password, autocommit=True)
        except pg.Error as e:
            raise Unavailable(f"the ledger store does not answer ({type(e).__name__})") from None
        try:
            _session(conn, WRITE_SESSION)
            self._check_encoding(conn)
            if not self._take_lock(conn, 0 if not self._started else self.lock_wait):
                if not self._started or not self._loaded:  # at the start, or first reached after it: stop
                    raise LedgerError(f"another server holds the lock of {self.where}; stop it first")
                raise Unavailable("another session holds the ledger's lock")
            self._prepare(conn)
            if not self._loaded or self._stale:
                self._load(conn)
            else:
                self._sync(conn)
        except BaseException as e:
            _close(conn)
            if isinstance(e, pg.OperationalError):
                raise Unavailable(f"the ledger store failed while connecting ({type(e).__name__})") from None
            if isinstance(e, pg.Error):
                raise LedgerError(f"cannot open {self.where}: {type(e).__name__}: {_primary(e)}") from None
            raise
        self._wconn = conn
        self._connected = True
        if self._started:
            self.log(f"ledger store connected again, seq {self._head[0]}")

    def _check_encoding(self, conn):
        client = conn.execute("SHOW client_encoding").fetchone()[0]
        server = conn.execute("SHOW server_encoding").fetchone()[0]
        database = conn.execute("SELECT pg_encoding_to_char(encoding) FROM pg_database WHERE datname = current_database()").fetchone()[0]
        if (client, server, database) != ("UTF8", "UTF8", "UTF8"):
            raise LedgerError(f"{self.where} is not in UTF8 (database {database}, server {server}, client {client})")

    def _take_lock(self, conn, wait):
        deadline = time.monotonic() + wait
        while True:
            if conn.execute("SELECT pg_try_advisory_lock(hashtextextended(%s, %s))", (self.schema, LOCK_SEED)).fetchone()[0]:
                return True
            if time.monotonic() >= deadline:
                return False
            time.sleep(0.1)

    def _prepare(self, conn):
        """The schema and its table: created with --ledger-init when missing (one transaction), else
        refused; an existing table must have the shape this server writes."""
        has_schema = conn.execute("SELECT 1 FROM pg_namespace WHERE nspname = %s", (self.schema,)).fetchone() is not None
        has_table = has_schema and conn.execute("SELECT to_regclass(%s)", (self._t,)).fetchone()[0] is not None
        if not has_table:
            if not self.init:
                what = "has no schema " + self.schema if not has_schema else "holds no events table"
                raise LedgerError(f"{self.where} {what}; pass --ledger-init to create it")
            conn.execute("BEGIN")
            try:
                if not has_schema:
                    conn.execute(f'CREATE SCHEMA "{self.schema}"')
                conn.execute(table_ddl(self.schema))
                conn.execute("COMMIT")
            except BaseException:
                _rollback(conn)
                raise
        shape = table_shape(conn, self.schema)
        if tuple(shape) != SHAPE:
            first = next((f"{a!r} where {b!r} is expected" for a, b in zip(shape, SHAPE) if a != b), "a different number of lines")
            raise LedgerError(f"{self.where}: the events table has another shape ({first})")

    def _check_row(self, row, seq_expected, prev):
        """The stored event of one row (seq, id, prev, hash, expect, mode, type, subject, body), checked: JSON,
        its JCS form, its form under the current spec, the seq after the last, prev, hash, and each column the
        same as the body's field. Returns the event."""
        seq, body = row[0], row[8]
        where = f"{self.where} at seq {seq}"
        try:
            ev = parse_json(body)
        except ValueError as e:
            raise LedgerError(f"{where}: the stored body is not JSON ({e})") from None
        try:
            canonical = jcs(ev) == body
        except JcsError:
            canonical = False
        if not canonical:
            raise LedgerError(f"{where}: the stored body is not in its JCS form")
        refusal = validate_event(self.spec, ev, chain=True)
        if refusal:
            raise LedgerError(f"{where}: the stored event does not fit the ledger spec: {refusal[1]}")
        if seq != seq_expected or ev["seq"] != seq:
            raise LedgerError(f"{self.where} skips to seq {seq}")
        if row[2] != prev or ev["prev"] != prev:
            raise LedgerError(f"{where}: the chain breaks (prev)")
        if row[3] != ev["hash"] or event_hash(ev) != row[3]:
            raise LedgerError(f"{where}: the chain breaks (hash)")
        for name, value in zip(COLUMNS, row[:8]):
            if ev.get(name) != value:
                raise LedgerError(f"{where}: the column {name} differs from the body")
        return ev

    def _load(self, conn):
        """Read every stored event in seq order through a server-side cursor, check each and replay the
        projection; the head and projection are replaced only when all is well."""
        prev, events = self.spec.zero_hash, []
        conn.execute("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY")
        try:
            with conn.cursor(name="ledger_load") as cur:
                cur.itersize = LOAD_BATCH
                cur.execute(f"SELECT seq, id, prev, hash, expect, mode, type, subject, body FROM {self._t} ORDER BY seq")
                for row in cur:
                    ev = self._check_row(row, len(events) + 1, prev)
                    prev = ev["hash"]
                    events.append(ev)
            conn.execute("COMMIT")
        except BaseException:
            _rollback(conn)
            raise
        p = empty_projection()
        for ev in events:
            try:
                apply_event(self.spec, p, ev)
            except Exception as e:
                raise LedgerError(f"{self.where} at seq {ev['seq']}: the projection fails ({type(e).__name__})") from None
        with self._cond:
            self._projection = p
            self._head = (len(events), prev)
            self._loaded = True
            self._stale = False
            self._cond.notify_all()

    def _sync(self, conn):
        """After a reconnection: the store's head against the server's. Behind (a failover lost answered
        events) or another hash at the same seq breaks the ledger; ahead (a commit whose answer was lost) is
        read, checked and applied."""
        row = conn.execute(f"SELECT seq, hash FROM {self._t} ORDER BY seq DESC LIMIT 1").fetchone()
        seq, hash_ = row if row else (0, self.spec.zero_hash)
        mine = self._head
        if seq < mine[0] or (seq == mine[0] and hash_ != mine[1]):
            self._break(f"the store's head is seq {seq} and this server's seq {mine[0]} (answered events are missing "
                        "from the store)", reads=True)
            raise Refused(503, f"the ledger is broken: {self._broken}; restart the server")
        if seq == mine[0]:
            return
        rows = conn.execute(f"SELECT seq, id, prev, hash, expect, mode, type, subject, body FROM {self._t} "
                            "WHERE seq > %s ORDER BY seq", (mine[0],)).fetchall()
        prev, events = mine[1], []
        for row in rows:
            ev = self._check_row(row, mine[0] + len(events) + 1, prev)
            prev = ev["hash"]
            events.append(ev)
        with self._cond:
            for ev in events:
                self._apply(ev)
            self._cond.notify_all()
        self.log(f"ledger read seq {mine[0] + 1}–{seq} from the store after a reconnection")

    def _apply(self, stored):
        """Apply a stored event to the head and the projection (under _cond)."""
        self._head = (stored["seq"], stored["hash"])
        try:
            apply_event(self.spec, self._projection, stored)
        except Exception as e:
            self._break(f"seq {stored['seq']} is stored but its projection failed ({type(e).__name__})")
            raise Refused(503, f"the ledger is broken: {self._broken}; restart the server") from None

    def _break(self, why, reads=False):
        if not self._broken:
            self._broken = why
        self._broken_reads = self._broken_reads or reads

    def _drop(self):
        """Close the write connection (its session's lock goes with it) and mark the store not connected."""
        conn, self._wconn, self._connected = self._wconn, None, False
        if conn is not None:
            _close(conn)

    def _failed(self, conn, e):
        """After a statement failed: roll back what is open; drop the connection when it is gone or the error
        is a lost connection or a write to a read-only database (a demoted primary); re-raise."""
        pg = driver()
        _rollback(conn)
        if conn.closed or conn.broken or isinstance(e, (pg.OperationalError, pg.errors.ReadOnlySqlTransaction)):
            self.log(f"ledger store error {type(e).__name__}; the connection is dropped")
            self._drop()

    def _fault(self, name, conn, seq):
        f = self.faults.get(name)
        if f:
            f(conn, seq)

    def _call(self, fn, *args):
        done, box = threading.Event(), {}
        self._jobs.put((fn, args, done, box))
        done.wait()
        if "error" in box:
            raise box["error"]
        return box["result"]

    def _checked(self, conn, ev, chain):
        """The event as it would be stored next (stored, text), or a duplicate's answer; Refused otherwise."""
        refusal = validate_event(self.spec, ev, chain)
        if refusal:
            raise Refused(*refusal)
        keys = self.spec.chain_keys
        body = {k: v for k, v in ev.items() if k not in keys}
        row = conn.execute(f"SELECT seq, hash, body FROM {self._t} WHERE id = %s", (ev["id"],)).fetchone()
        if row is not None:
            stored = parse_json(row[2])
            if jcs({k: v for k, v in stored.items() if k not in keys}) == jcs(body):
                return {"status": 200, "seq": row[0], "hash": row[1], "duplicate": True}, None
            raise Refused(409, f"id {ev['id']} is already the id of seq {row[0]} with other content")
        p = self._projection
        group = group_of_event(self.spec, ev, p["groups"]["main"])
        last = p["groups"][group]["subjects"].get(ev["subject"], 0)
        if ev["expect"] != last:
            raise Refused(409, f"stale expect {ev['expect']}: the last event of {ev['subject']} ({group}) is seq {last}")
        seq, prev = self._head[0] + 1, self._head[1]
        if "corrects" in ev and ev["corrects"] >= seq:
            raise Refused(409, f"corrects {ev['corrects']}: no such event")
        pl = ev["payload"]
        if ev["type"] == "id.lease":
            overlap = lease_overlap(p, group, ev["subject"], pl["from"], pl["to"])
            if overlap:
                raise Refused(409, overlap)
        if ev["type"] == "id.return":
            refused = return_error(p, group, ev["subject"], pl["from"], pl["to"])
            if refused:
                raise Refused(409, refused)
        stored = {**body, "seq": seq, "prev": prev}
        stored["hash"] = event_hash(stored)
        if chain and (ev["seq"] != seq or ev["prev"] != prev or ev["hash"] != stored["hash"]):
            raise Refused(409, f"the chain breaks: expected seq {seq} after {prev[:12]}…, got seq {ev['seq']}")
        return stored, jcs(stored)

    def _insert(self, conn, stored, text):
        conn.execute(f"INSERT INTO {self._t} (seq, id, prev, hash, expect, mode, type, subject, body) "
                     "VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)",
                     (stored["seq"], stored["id"], stored["prev"], stored["hash"], stored["expect"], stored["mode"],
                      stored["type"], stored["subject"], text))
        self._fault("insert", conn, stored["seq"])

    def _commit(self, conn, seq):
        """COMMIT, cancelled after commit_wait seconds of waiting (for the synchronous standby). True when it
        returned in time; False when its outcome is unknown (cancelled, or the connection lost)."""
        self._fault("commit", conn, seq)
        self._watch.arm(conn, self.commit_wait)
        try:
            conn.execute("COMMIT")
        except driver().Error:
            self._watch.disarm()
            return False
        return not self._watch.disarm()

    def _store_one(self, conn, ev, chain):
        """One event: in a transaction of its own (normal mode), or inside the rebuild request's (chain)."""
        checked, text = self._checked(conn, ev, chain)
        if text is None:
            return checked
        stored = checked
        if chain:  # inside the request's transaction: insert, then act on the head and projection in place
            self._insert(conn, stored, text)
            self._apply(stored)
            return {"status": 201, "seq": stored["seq"], "hash": stored["hash"]}
        conn.execute("BEGIN")
        try:
            self._insert(conn, stored, text)
        except BaseException as e:
            self._failed(conn, e)
            raise
        if not self._commit(conn, stored["seq"]):
            return self._unconfirmed(stored)
        with self._cond:
            try:
                self._apply(stored)
            finally:
                self._cond.notify_all()
        return {"status": 201, "seq": stored["seq"], "hash": stored["hash"]}

    def _unconfirmed(self, stored):
        """A COMMIT whose outcome is unknown: never sent again; the store is read (on this connection when it
        still answers, else on a new one) and the event is answered as stored when it is there."""
        conn = self._wconn
        if conn is None or conn.closed or conn.broken:
            self._drop()
            conn = self._ensure(force=True)  # catches up with the store, the event included when it is there
        else:
            try:
                self._sync(conn)
            except driver().Error as e:
                self._failed(conn, e)
                raise
            except LedgerError as e:  # read back, the store fails the checks: broken, as at a reconnection
                self._break(str(e), reads=True)
                raise Refused(503, f"the ledger is broken: {self._broken}; restart the server") from None
        row = conn.execute(f"SELECT seq, hash FROM {self._t} WHERE id = %s", (stored["id"],)).fetchone()
        if row is None:
            raise Refused(503, f"the commit of seq {stored['seq']} is unconfirmed and the event is not in the store: send it again")
        self.log(f"ledger commit unconfirmed seq {row[0]}: found in the store")
        return {"status": 201, "seq": row[0], "hash": row[1]}

    def _submit(self, conn, events, chain):
        if self._broken:
            raise Refused(503, f"the ledger is broken: {self._broken}; restart the server")
        conn = self._ensure()
        return self._rebuild(conn, events) if chain else self._normal(conn, events)

    def _normal(self, conn, events):
        results = []
        for i, ev in enumerate(events):
            ident = ev.get("id") if isinstance(ev, dict) else None
            if self._broken:
                raise Refused(503, f"the ledger is broken: {self._broken}; restart the server")
            try:
                results.append({"index": i, "id": ident, **self._store_one(conn, ev, False)})
            except Refused as e:
                results.append({"index": i, "id": ident, "status": e.status, "error": str(e)})
                results += [{"index": j, "id": later.get("id") if isinstance(later, dict) else None, "skipped": True}
                            for j, later in enumerate(events[i + 1:], i + 1)]
                return e.status, results
            except driver().Error as e:
                if self._wconn is conn:
                    self._failed(conn, e)
                raise
            conn = self._wconn if self._wconn is not None else conn
        return 200, results

    def _rebuild(self, conn, events):
        """A rebuild request in one transaction: the writer holds _cond throughout, each event is checked
        against the head and projection the previous one left (applied in place), and nothing is visible
        before the COMMIT; a refusal or an error rolls back and reloads the head and projection from the store."""
        with self._cond:
            results, before = [], self._head
            try:
                conn.execute("BEGIN")
                for i, ev in enumerate(events):
                    ident = ev.get("id") if isinstance(ev, dict) else None
                    try:
                        results.append({"index": i, "id": ident, **self._store_one(conn, ev, True)})
                    except Refused as e:
                        self._undo(conn, before)
                        why = f"rolled back: the request's event {i} (seq {ev.get('seq') if isinstance(ev, dict) else '-'}) " \
                              f"was refused: {e}"
                        for r in results:
                            for k in ("seq", "hash", "duplicate"):
                                r.pop(k, None)
                            r.update(status=e.status, rolledBack=True, error=why)
                        results.append({"index": i, "id": ident, "status": e.status, "error": str(e)})
                        results += [{"index": j, "id": later.get("id") if isinstance(later, dict) else None, "skipped": True}
                                    for j, later in enumerate(events[i + 1:], i + 1)]
                        return e.status, results
            except BaseException as e:  # anything but a refusal (the store's error or a bug) leaves nothing
                self._undo(conn, before, e)
                raise
            if not self._commit(conn, self._head[0]):
                return self._rebuild_unconfirmed(results, before)
            self._cond.notify_all()
            return 200, results

    def _undo(self, conn, before, error=None):
        """Roll the rebuild request back and reload the head and projection from the store; when the
        connection is lost (or the error drops it) or the reload fails, the connection is dropped, the memory
        is marked stale, to be reloaded at the next connection, and the head shown is the one before the
        request; a reload that fails the checks breaks the ledger, as at a reconnection."""
        pg = driver()
        try:
            conn.execute("ROLLBACK")
            if isinstance(error, (pg.OperationalError, pg.errors.ReadOnlySqlTransaction)):
                raise error
            self._load(conn)
        except BaseException as e:  # the store's error, a reload that fails its checks, or a bug
            if isinstance(e, LedgerError):
                self._break(str(e), reads=True)
            self.log(f"ledger store error {type(e).__name__}; the connection is dropped")
            self._stale, self._head = True, before
            self._drop()

    def _rebuild_unconfirmed(self, results, before):
        """A rebuild request whose COMMIT has an unknown outcome: the store is read again (reloaded) and the
        request is answered by whether the last event it inserted is there (it is one transaction)."""
        inserted = [r for r in results if r.get("status") == 201]
        self._stale, self._head = True, before
        conn = self._wconn
        if conn is None or conn.closed or conn.broken:
            self._drop()
            conn = self._ensure(force=True)
        else:
            try:
                self._load(conn)
            except driver().Error as e:
                self._failed(conn, e)
                raise
            except LedgerError as e:  # read back, the store fails the checks: broken, as at a reconnection
                self._break(str(e), reads=True)
                raise Refused(503, f"the ledger is broken: {self._broken}; restart the server") from None
        if not inserted:
            return 200, results
        found = conn.execute(f"SELECT seq FROM {self._t} WHERE id = %s", (inserted[-1]["id"],)).fetchone()
        if found is None:
            raise Refused(503, "the commit of the rebuild request is unconfirmed and its events are not in the store: send it again")
        self.log(f"ledger commit unconfirmed seq {found[0]}: found in the store")
        self._cond.notify_all()
        return 200, results

    # callers

    def _usable(self, reads=False):
        if self._broken and (self._broken_reads or not reads):
            raise Refused(503, f"the ledger is broken: {self._broken}; restart the server")
        if not self._connected:
            self._call(lambda conn: self._ensure())
            self._usable(reads)

    def submit(self, events, chain=False):
        """Store events in order; stops at the first refusal (the rest are marked skipped). Returns (status, results)."""
        if self._broken:
            raise Refused(503, f"the ledger is broken: {self._broken}; restart the server")
        if not isinstance(events, list) or not events:
            raise Refused(400, "events is a non-empty list")
        if len(events) > self.spec.limits["batchEvents"]:
            raise Refused(413, f"more than {self.spec.limits['batchEvents']} events in one request")
        return self._call(self._submit, events, chain)

    def quote(self, prefix, mode):
        self._usable()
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
        self._usable()
        with self._cond:
            return {"seq": self._head[0], "hash": self._head[1], "projection": copy.deepcopy(self._projection)}

    def open_decisions(self):
        """Each open decision of the projects' own events, with the seq of the event that asked or corrected it last."""
        self._usable(reads=True)
        with self._cond:
            held = self._projection["groups"]["main"]["decisions"]
            return {id_: decision["seq"] for id_, decision in held.items() if decision["state"] == "open"}

    def projection_text(self):
        with self._cond:
            return jcs(self._projection)

    def _read_connection(self):
        pg = driver()
        if self._rconn is None or self._rconn.closed or self._rconn.broken:
            self._rconn = None
            conn = pg.connect(**self.config.params(APP_READ), password=self.config.password, autocommit=True)
            try:
                _session(conn, READ_SESSION)
            except BaseException:
                _close(conn)
                raise
            self._rconn = conn
        return self._rconn

    def events_after(self, after, limit=WAIT_LIMIT):
        """The stored events after seq `after`, on the one read connection (serialized); a connection that
        fails is dropped and the read tried once more on a new one."""
        pg = driver()
        with self._read_lock:
            for attempt in (1, 2):
                try:
                    rows = self._read_connection().execute(
                        f"SELECT body FROM {self._t} WHERE seq > %s ORDER BY seq LIMIT %s", (after, limit)).fetchall()
                    break
                except pg.Error:
                    if self._rconn is not None:
                        _close(self._rconn)
                        self._rconn = None
                    if attempt == 2:
                        raise
        return [parse_json(r[0]) for r in rows]

    def wait(self, after, timeout, limit=WAIT_LIMIT):
        """Events after seq `after`; when there are none, wait up to `timeout` seconds for one."""
        self._usable(reads=True)
        with self._cond:
            if self._head[0] <= after and timeout > 0 and not self._closed:
                if self.wait_hook:
                    self.wait_hook()
                self.waiter(self._cond, lambda: self._head[0] > after or self._closed, timeout)
            head = self._head[0]
        return {"seq": head, "events": self.events_after(after, limit) if head > after else []}

    def close(self):
        with self._cond:
            self._closed = True
            self._cond.notify_all()
        self._jobs.put(None)
        self._writer.join()
        self._watch.close()
        with self._read_lock:
            if self._rconn is not None:
                _close(self._rconn)
                self._rconn = None


def _session(conn, settings):
    for name, value in (*settings, *SERVER_KEEPALIVE):
        conn.execute(f"SET {name} = '{value}'")


def _rollback(conn):
    """ROLLBACK when a transaction is open and the connection still answers; never raises."""
    try:
        if not conn.closed and not conn.broken and conn.info.transaction_status != 0:  # 0: idle
            conn.execute("ROLLBACK")
    except Exception:
        pass


def _close(conn):
    try:
        conn.close()
    except Exception:
        pass


def _primary(e):
    diag = getattr(e, "diag", None)
    return (diag.message_primary if diag is not None else None) or "-"


def _log(message):
    print(f"{time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())} {message}", file=sys.stderr, flush=True)
