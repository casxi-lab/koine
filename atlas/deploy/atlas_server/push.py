"""The owner's phones and the questions that they are told of (koine/0.4/A02/T03, design rows 53 to 58): which phones, that is kept here, and the
verifier on the Mac (atlas/verifier/pushes.ts) sends the notifications. It alone has the key that the push services know, so neither this server nor a
session of the Mac can have one shown.

A phone turns its notifications on from a page behind the login, as its browser gives the address and the keys. That is not signed: there is nothing
in a notification that one who is logged in does not see here. The phones are a table in the file of the commands (commands.py), ten at most.
A page gets neither the address nor the keys back, only whose service it is, from which address of the site it came and how the phone stands.

The verifier asks with a long poll on the upload port and the token of the commands: POST /api/push/next. It says how each phone stands, and is given the
phones and the questions without an answer, at once when they are not what it has seen (`mark`), and else when it has waited. Of a question these are the project, the task, the event that
registered it first and its time, and whether the task's own session did: neither the number of the decision nor a word of it. A correction
is no new question, so the first event counts.
"""

import contextlib
import hashlib
import json
import re
import secrets
import threading
import time

from . import commands as C
from .bundle import Refused
from .inbound import Quiet, body_length, failure
from .ledger import MAX_SAFE

PATH = "/api/push"  # the pages port
NEXT = "/api/push/next"  # the upload port
TOPIC = "push"
MOST = 10  # phones
LISTED = 1000  # questions, as many as the verifier takes
MAX_BODY = 8 << 10
LOOK = 1  # seconds between two looks at the questions while the verifier waits

# The services as the verifier knows them, which looks at each address once more before it goes there (atlas/verifier/push.ts).
SERVICE = re.compile(r"https://(?:fcm\.(googleapis)\.com|[a-z0-9.-]+\.push\.(apple)\.com|[a-z0-9.-]+\.push\.services\.(mozilla)\.com)/[!-~]{1,1000}")
NAMES = {"googleapis": "Google", "apple": "Apple", "mozilla": "Mozilla"}
POINT, SECRET = re.compile(r"[A-Za-z0-9_-]{87}"), re.compile(r"[A-Za-z0-9_-]{22}")
ID, TEST = re.compile(r"[0-9a-f]{16}"), re.compile(r"test-[0-9a-f]{16}")
COLUMNS = ("id", "endpoint", "p256dh", "auth", "origin", "after", "opened", "seen", "test")


def _has(value, needs, more=()):
    return isinstance(value, dict) and set(needs) <= set(value) <= {*needs, *more}


def _stands(one):
    """Whether it says how a phone stands: when something was sent to it last, what was not and why, and that it has to turn notifications on again."""
    return (_has(one, ("id",), ("sent", "failed", "state")) and C._like(ID, one["id"]) and C._is_time(one.get("sent", "2027-01-01T00:00:00Z"))
            and one.get("state", "reopen") in ("reopen", "refused")
            and ("failed" not in one or _has(one["failed"], ("at", "why")) and C._is_time(one["failed"]["at"]) and C._like(C.DETAIL, one["failed"]["why"])))


def _json(body):
    try:
        return C.parse_json(body)
    except (ValueError, RecursionError):
        raise Refused(400, "the body is not JSON in UTF-8") from None


def parse_report(body):
    """What the verifier says when it asks: its public key, the mark of what it was given last, how long it would wait, how the phones stand, and the tests that nothing more comes of."""
    value = _json(body)
    if not (_has(value, ("key", "mark", "wait", "phones", "tested")) and C._like(POINT, value["key"]) and isinstance(value["mark"], str)
            and type(value["wait"]) is int and 0 <= value["wait"] <= C.WAIT_MAX
            and all(isinstance(value[name], list) and len(value[name]) <= MOST for name in ("phones", "tested"))
            and all(_stands(one) for one in value["phones"]) and all(C._like(TEST, one) for one in value["tested"])):
        raise Refused(400, "the body does not say how the phones stand")
    return value


class Push:
    """The phones and the questions, and the verifier that waits for them. `commands`: a commands.Commands, in whose file the phones are. `clock`, `waiter`: as there."""

    def __init__(self, commands, ledger, publish, log=None, now=time.time, clock=time.monotonic, waiter=None):
        self.commands = commands
        self.ledger = ledger
        self.publish = publish
        self.log = log or (lambda line: None)
        self.now = now
        self.clock = clock
        self.waiter = waiter or (lambda cond, predicate, timeout: cond.wait_for(predicate, timeout))
        self._cond = threading.Condition()
        self._phones = []  # as the table has them, those first that have been here longest
        self._changes = 0  # how often that was read anew
        self._stands = {}  # by the phone's id, as the verifier said last
        self._key, self._heard = None, None  # the verifier's public key, and when it last asked
        self._asked = {}  # the event in force of a question -> the question: an event never changes

    # the pages

    def read(self):
        """What a page shows, from the file as it is now: also before a verifier has asked."""
        self._look()
        return self._shown()

    def _shown(self):
        """The key that a phone needs, None while no verifier asks for the phones, and how each stands."""
        with self._cond:
            is_there = self._heard is not None and self.clock() - self._heard <= C.SILENCE
            return {"key": self._key if is_there else None,
                    "phones": [{"id": p["id"], "service": NAMES[next(filter(None, SERVICE.fullmatch(p["endpoint"]).groups()))], "origin": p["origin"], "opened": p["opened"], "seen": p["seen"],
                                **({"testing": True} if p["test"] else {}), **self._stands.get(p["id"], {})} for p in self._phones]}

    def act(self, given, origin):
        """What a page asks for; the id of the phone that it is about, None where there is no such phone."""
        if _has(given, ("phone",), ("instead",)) and _has(phone := given["phone"], ("endpoint", "p256dh", "auth")) and C._like(POINT, phone["p256dh"]) and C._like(SECRET, phone["auth"]):
            if not C._like(SERVICE, phone["endpoint"]):
                raise Refused(400, "the address is of no push service that is known here")
            return self._enrol(phone, given.get("instead"), origin)
        if _has(given, ("seen", "endpoint")):
            return self._one("UPDATE phones SET seen = ? WHERE id = ? AND endpoint = ?", C._utc(self.now()), given["seen"], given["endpoint"])
        if _has(given, ("remove",)):
            return self._one("DELETE FROM phones WHERE id = ?", given["remove"])
        if _has(given, ("test",)):
            return self._one("UPDATE phones SET test = ? WHERE id = ?", json.dumps({"id": f"test-{secrets.token_hex(8)}", "at": C._utc(self.now())}), given["test"])
        raise Refused(400, "the body is none of those that a page sends here")

    def _enrol(self, phone, instead, origin):
        """A phone is told of what comes after this. The same one again stays as it is, unless nothing is sent to it any more: then it begins anew, as one that was not here. `instead`: the id that it had before."""
        after, at = self._from_ledger(lambda ledger: ledger.wait(MAX_SAFE, 0)["seq"], 0), C._utc(self.now())  # past any event: its head
        with self._change() as db:
            here = db.execute("SELECT id FROM phones WHERE endpoint = ?", (phone["endpoint"],)).fetchone()
            if here and "state" not in self._stands.get(here[0], {}):
                db.execute("UPDATE phones SET p256dh = ?, auth = ?, origin = ?, seen = ? WHERE id = ?", (phone["p256dh"], phone["auth"], origin, at, here[0]))
                return here[0]
            db.execute("DELETE FROM phones WHERE endpoint = ? OR id = ?", (phone["endpoint"], instead if C._like(ID, instead) else None))
            if db.execute("SELECT count(*) FROM phones").fetchone()[0] >= MOST:
                raise Refused(409, f"{MOST} phones are here already")
            new = secrets.token_hex(8)
            db.execute(f"INSERT INTO phones ({', '.join(COLUMNS)}) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)", (new, phone["endpoint"], phone["p256dh"], phone["auth"], origin, after, at, at))
            return new

    def _one(self, statement, *given):
        """Change the phone whose id is given, after the time if there is one."""
        if not all(isinstance(one, str) for one in given):
            raise Refused(400, "an id is a text")
        id_ = given[1] if len(given) > 1 else given[0]
        with self._change() as db:
            return id_ if db.execute(statement, given).rowcount else None

    @contextlib.contextmanager
    def _change(self):
        with self.commands.file(change=True) as db:
            yield db
        self._look()

    def _look(self):
        """Read the phones, and tell the pages and whoever waits. All in one turn of the file, or what was read before a change could be noted after it."""
        with self.commands.file() as db:
            rows = [dict(zip(COLUMNS, row)) for row in db.execute(f"SELECT {', '.join(COLUMNS)} FROM phones ORDER BY rowid")]
            with self._cond:
                if rows != self._phones:
                    self._phones = rows
                    self._changes += 1
                    self._cond.notify_all()
        if self._heard is not None:  # of a verifier that tells no phones there is nothing for a page
            self.publish(TOPIC, _mark(self._shown()))

    # the verifier

    def next(self, report):
        """Note how the phones stand, then give the phones and the questions: at once when they are not what the verifier has, and else when its time is over."""
        with self._cond:
            self._key, self._heard = report["key"], self.clock()
            self._stands |= {one["id"]: {name: value for name, value in one.items() if name != "id"} for one in report["phones"]}
            done = [p["id"] for p in self._phones if p["test"] and json.loads(p["test"])["id"] in report["tested"]]
        if done:
            with self.commands.file(change=True) as db:
                db.executemany("UPDATE phones SET test = NULL WHERE id = ?", [(one,) for one in done])
        self._look()
        until = self.clock() + report["wait"]
        while True:
            changes, value = self._changes, self._value()
            left = until - self.clock()
            if value["mark"] != report["mark"] or left <= 0 or self.commands.closed:
                return value
            with self._cond:
                self.waiter(self._cond, lambda: self._changes != changes, min(left, LOOK))

    def _value(self):
        phones = [{**{name: p[name] for name in COLUMNS[:6]}, **({"test": json.loads(p["test"])} if p["test"] else {})} for p in self._phones]
        questions = self._questions(min(p["after"] for p in phones)) if phones else []
        return {"mark": _mark([phones, questions]), "phones": phones, "questions": questions}

    def _questions(self, after):
        """Those without an answer that were registered after that event."""
        self._asked = self._from_ledger(lambda ledger: {seq: self._asked[seq] if seq in self._asked else self._read(seq) for seq in ledger.open_decisions().values()}, {})
        return sorted((q for q in self._asked.values() if q and q["seq"] > after), key=lambda q: q["seq"])[-LISTED:]

    def _from_ledger(self, read, without):
        """What `read` gets from the ledger; `without` one, that."""
        try:
            return read(self.ledger) if self.ledger is not None else without
        except Exception as e:  # the store, or a broken ledger
            self.log(f"push: the ledger cannot be read ({type(e).__name__})")
            raise Refused(503, "the ledger cannot be read now") from None

    def _read(self, seq):
        """The question whose event in force this is. A decision imported without its question is none."""
        def event_at(seq):
            return self.ledger.events_after(seq - 1, 1)[0]

        event = first = event_at(seq)
        while first.get("corrects", first["seq"]) < first["seq"]:
            first = event_at(first["corrects"])
        if event["type"] != "decision.open" or first["type"] != "decision.open":
            return None
        return {"seq": first["seq"], "at": first["at"], "project": first["project"], "own": first["actor"]["session"] == "task",
                **({"task": event["payload"]["tasks"][0]} if event["payload"]["tasks"] else {})}


def _mark(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()[:16]


class PagesPath:
    """GET and POST /api/push on the pages port, behind the login. Each answer has all that a page shows, and that to a POST the `id` of the phone that it was about."""

    def __init__(self, push, origins, log):
        self.push = push
        self.origins = origins
        self.log = log

    def answer(self, request):
        code, headers, done = 200, {}, {}
        try:
            if request.command == "POST":
                done = {"id": self.push.act(_json(C.sent_by_page(request, self.origins, MAX_BODY)), request.headers["Origin"])}
            value = {**self.push.read(), **done}
        except (ConnectionError, TimeoutError):
            raise
        except Exception as e:
            code, value, headers = failure(e, TOPIC, self.log)
        request.json(code, value, headers, close=code != 200)


class UploadPath(C.UploadPath):
    """POST /api/push/next on the upload port, with the token of the commands."""

    name = TOPIC

    def __init__(self, push, token, log):
        super().__init__(push.commands, token, log)
        self.push = push

    def _next(self, request):
        return self.push.next(parse_report(request.rfile.read(body_length(request.headers, MAX_BODY))))


class Service:
    def __init__(self, push, token, origins, log):
        self.pages, self.upload = PagesPath(push, origins, log), UploadPath(push, token, log)


def open_push(commands, token, origins, ledger, publish, log):
    """Beside the commands of a server (`commands`: a commands.Service)."""
    quiet = Quiet(log)
    return Service(Push(commands.commands, ledger, publish, quiet), token, origins, quiet)
