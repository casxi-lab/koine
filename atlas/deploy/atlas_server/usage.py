"""What the Mac's tally (atlas_sessions/tally.py) says of the usage: how much each session of a task or of a project's
lead has used, by hour, model, batch and phase (koine/0.4/A03/T03), Antigravity's among them (koine/0.4/A03/T04). PUT
/api/usage/report on the upload port, with the upload token, and GET /api/usage on the pages port, behind the login.

`PARTS` is all that may come, by the version that the report says it is of (`v`), by the rules of sessions.py: the 43 fields
listed in koine's progress/data/koine-0.4/a03-t03-upload-fields.tsv, and with 2 the 26 more of a03-t04-upload-fields.tsv beside
it. The tally asks the same of its report before it sends it. There are numbers, times, the names of models, projects, tasks
and phases, and accounts as `账号 1` or `Antigravity 1`; no session's name or id. A refusal, in the answer and in the log,
names the field and the rule but no value.

Each report is whole and takes the place of the one before. The last one is kept on the volume, so that a restart of the
server does not leave the page without it for a quarter of an hour; the pages get it in the version it came in. `VERSION`
goes up with every change of a field or of how it is written: the tally runs the code that is on the disk, and the collector,
which still runs the code it started with, tells it the number it knows.
"""

import gzip
import hashlib
import json
import re
import threading
import time
import zlib
from pathlib import Path
from typing import NamedTuple

from .bundle import Refused
from .sessions import (_ACCOUNT, _YES_NO, ANTIGRAVITY, PROJECTS, SECOND, _like, _list, _no_two, _object, _one_of, _or_null,
                       _refuse, _rule, _time, _whole, given)
from .sessions import UploadPath as _UploadPath
from .store import _write_json

VERSIONS = (1, 2)
VERSION = 2
PATH, PAGE = "/api/usage/report", "/api/usage"  # on the upload port and on the pages port
FILE = "usage-report.json"  # on the volume
MAX_BODY = 2 << 20
MAX_REPORT = 8 << 20  # unpacked

# By version. `review` came later than the rest of 2: a server from before that refuses the whole report.
WORK = {1: ("main", "proof", "research"), 2: ("main", "proof", "research", "review")}
ANTIGRAVITY_WORK = ("main", "review", "other")
BEFORE = "before"  # a task's first batch
PHASES = ("opened", "implementing", "review", "fixing", "verifying", "awaiting-owner", "ready", "recording")
BATCHES = 99  # the last number a batch can have; the first is 1, and 0 goes with BEFORE
PRICES = ("official", "library", "none")
OTHER = "other"  # any model whose name is not of the form below
HOURS = {1: 1465, 2: 1489}  # by version: of 61 days, or of 62, one of which has 25
STAGE = re.compile(r"[0-9]{1,2}\.[0-9]{1,2}")
TASK = re.compile(rf"({'|'.join(PROJECTS)})/{STAGE.pattern}/[A-Z][0-9]{{2}}/[A-Z][0-9]{{2}}")
MODEL = re.compile(r"claude-[a-z]{2,20}(-[0-9]{1,3}){1,2}(-[0-9]{8})?(-[a-z]{2,10})?")
# Antigravity's have how hard they think at the end. Google's are made of numbers and of these words alone.
EFFORTS = ("low", "medium", "high", "xhigh")
_WORDS = "|".join(("neon", "carbon", "hydrogen", "pro", "flash", "control", "tiered", "orchestrator", *EFFORTS))
ANTIGRAVITY_MODEL = re.compile(rf"{MODEL.pattern}|gemini(-([0-9]{{1,2}}(\.[0-9]{{1,2}})?|{_WORDS})){{1,6}}")
# A day begins in Los Angeles at 7 or 8 o'clock UTC. Which of the two on that day is not looked up: the server need not
# have the time zones.
DAWN = re.compile(r".*T0[78]:00:00Z")


def _row(*rules):
    """A list of as many values as there are rules, each by its own."""
    def check(value, path):
        if not isinstance(value, list) or len(value) != len(rules):
            _refuse(path, f"is not a list of {len(rules)}")
        for n, (one, rule) in enumerate(zip(value, rules)):
            rule(one, f"{path}[{n}]")
    return check


_AT = _time(SECOND)
_AMOUNT = _whole(0, 10**15)  # tokens, or costs in ten-thousandths of a dollar
_COUNT = _whole(0, 10**9)
_PROJECT = _one_of(PROJECTS)
_TASK = _like(TASK, "a task")
_ITS_ACCOUNT = _like(ANTIGRAVITY, "an Antigravity account's name")
_GROUP = _one_of((0, 1))  # of its models: Gemini; Claude and GPT, which have a quota of their own
_PER_PERCENT = _or_null(_rule("a number from 0 to 100000 with at most two decimals", lambda v: (
    type(v) in (int, float) and 0 <= v <= 100_000 and round(v, 2) == v)))


def _dawn(value, path):
    _AT(value, path)
    if not DAWN.fullmatch(value):
        _refuse(path, "is not the beginning of a day in Los Angeles")


def _model(form):
    return _rule(f"a model's name or {OTHER}", lambda v: isinstance(v, str) and (v == OTHER or bool(form.fullmatch(v))))


def _models(name):
    return _list(_row(name, _AMOUNT, _AMOUNT), 32)


def _kinds(count):
    """Of the main session and its agents, by kind of token: input, output, cache write, cache read; of 3, without the third."""
    return _row(*[_row(*[_AMOUNT] * count)] * 2)


def _hours(hours, *more):
    """`more`: what a row has after its hour, beside the amounts, so that there may be two of an hour."""
    rows, keys = _list(_row(_whole(0, hours - 1), *more, *[_AMOUNT] * 4), hours * (1 + len(more))), 1 + len(more)

    def check(value, path):
        rows(value, path)
        for n, (before, one) in enumerate(zip(value, value[1:]), 1):
            if one[:keys] <= before[:keys]:
                _refuse(f"{path}[{n}]", "is not after the hour before it")
    return check


def _steps(*more):
    """`more`: what a row has after its batch and its phase, beside the amounts."""
    rows, keys = _list(_row(_whole(0, BATCHES), _one_of((BEFORE, *PHASES)), *more, *[_AMOUNT] * 4), 512), 2 + len(more)

    def check(value, path):
        rows(value, path)
        for n, (batch, phase, *_) in enumerate(value):
            if (batch == 0) != (phase == BEFORE):
                _refuse(f"{path}[{n}]", f"is not batch 0 with {BEFORE}, or another batch with a phase")
        _no_two([tuple(one[:keys]) for one in value], path, "a phase of a batch")
    return check


def _parts(version):
    """The parts of a report of that version, but for Antigravity's. 2 goes a day further back, and has the tasks that have no
    session of their own."""
    active, model = _whole(0, 60 * HOURS[version]), _model(MODEL)
    parts = {
        "account": {
            "name": _ACCOUNT,
            "perPercent": _PER_PERCENT,
        },
        "session": {
            "account": _ACCOUNT,
            "project": _PROJECT,
            "task": _or_null(_TASK),
            "work": _one_of(WORK[version]),
            "stage": _or_null(_like(STAGE, "a stage")),
            "listed": _YES_NO,
            "first": _AT,
            "last": _AT,
            "context": _COUNT,
            "requests": _row(_COUNT, _COUNT),
            "tokens": _kinds(4),
            "cost": _kinds(4),
            "models": _models(model),
            "hours": _hours(HOURS[version]),
            "steps": _or_null(_steps()),
        },
        "task": {
            "task": _TASK,
            "first": _AT if version == 1 else _or_null(_AT),
            "started": _or_null(_AT),
            "batched": _or_null(_YES_NO),
            "active": active,
        },
        "project": {
            "project": _PROJECT,
            "firstTask": _or_null(_AT),
            "active": active,
        },
        "others": {
            "sessions": _whole(0, 100_000),
            "cost": _whole(0, 10**12),
        },
        "model": {
            "model": model,
            "price": _one_of(PRICES),
            "requests": _COUNT,
        },
    }
    parts["report"] = {
        "v": _one_of(VERSIONS),
        "at": _AT,
        "from": _dawn,
        "upTo": _or_null(_AT),
        "readAt": _or_null(_AT),
        "ledgerAt": _or_null(_AT),
        "accounts": _list(parts["account"], 9),
        "sessions": _list(parts["session"], 5000),
        "tasks": _list(parts["task"], 2000),
        "projects": _list(parts["project"], 32),
        "others": _object(parts["others"]),
        "models": _list(parts["model"], 32),
        "antigravity": _or_null(_AMOUNT),
    }
    return parts


PARTS = {version: _parts(version) for version in VERSIONS}
# And in version 2 those of Antigravity.
_NEW, _ITS_MODEL = PARTS[2], _model(ANTIGRAVITY_MODEL)
_NEW["antigravity.account"] = {
    "name": _ITS_ACCOUNT,
    "perPercent": _row(_PER_PERCENT, _PER_PERCENT),  # by group
}
_NEW["antigravity.session"] = {
    **_NEW["session"],
    "account": _ITS_ACCOUNT,
    "work": _one_of(ANTIGRAVITY_WORK),
    "tokens": _kinds(3),
    "cost": _kinds(3),
    "models": _models(_ITS_MODEL),
    "hours": _hours(HOURS[2], _GROUP),
    "steps": _or_null(_steps(_GROUP)),
}
_NEW["antigravity.others"] = _NEW["others"]
_NEW["antigravity.model"] = {
    "model": _ITS_MODEL,
    "price": _one_of(("official", "none")),
    "requests": _COUNT,
}
_NEW["antigravity"] = {
    "accounts": _list(_NEW["antigravity.account"], 4),
    "sessions": _list(_NEW["antigravity.session"], 5000),
    "others": _object(_NEW["antigravity.others"]),
    "models": _list(_NEW["antigravity.model"], 32),
}
_NEW["report"]["antigravity"] = _or_null(_object(_NEW["antigravity"]))


def _named(part, path, fields):
    """By field, what the list of it in `part` has the names of. None is there twice."""
    named = {}
    for field in fields:
        names = [one["name" if field == "account" else field] for one in part[f"{field}s"]]
        _no_two(names, f"{path}.{field}s", f"{'an' if field == 'account' else 'a'} {field}")
        named[field] = {*names, None}  # a session of a project has no task
    return named


def _belong(sessions, path, named, ledger):
    """Refuse a session of something that is not in the lists of the report, or that does not go together."""
    for n, session in enumerate(sessions):
        at = f"{path}.sessions[{n}]"
        for field in ("account", "project", "task"):
            if session[field] not in named[field]:
                _refuse(f"{at}.{field}", f"is not among the {field}s")
        if session["task"] is not None and session["task"].partition("/")[0] != session["project"]:
            _refuse(f"{at}.task", "is of another project")
        for m, (model, *_) in enumerate(session["models"]):
            if model not in named["model"]:
                _refuse(f"{at}.models[{m}]", "is not among the models")
        if session["steps"] is not None and (session["task"] is None or ledger is None):
            _refuse(f"{at}.steps", "is there without a task, or without the ledger")


def parse(body):
    """The report that the JSON `body` is, or Refused."""
    report = given(body)
    version = report.get("v") if isinstance(report, dict) else None
    _object(PARTS[version if type(version) is int and version in VERSIONS else VERSION]["report"])(report, "report")
    named = _named(report, "report", ("task", "project", "model", "account"))
    _belong(report["sessions"], "report", named, report["ledgerAt"])
    if version > 1 and (other := report["antigravity"]) is not None:
        its = _named(other, "report.antigravity", ("model", "account"))
        _belong(other["sessions"], "report.antigravity", {**named, **its}, report["ledgerAt"])
    return report


def unpack(body):
    """What the gzip `body` holds, or Refused: no more than MAX_REPORT is unpacked of it, and one byte to see that there is
    more."""
    stream = zlib.decompressobj(31)
    try:
        text = stream.decompress(body, MAX_REPORT + 1)
    except zlib.error:
        raise Refused(400, "the body is not gzip") from None
    if len(text) > MAX_REPORT:
        raise Refused(413, f"the report is larger than {MAX_REPORT} bytes")
    if not stream.eof or stream.unused_data:
        raise Refused(400, "the body is not one whole gzip member and nothing after it")
    return text


class Held(NamedTuple):
    """The last report, as the pages get it."""
    at: str
    etag: str
    packed: bytes


def _held(report):
    text = json.dumps(report, ensure_ascii=False, separators=(",", ":")).encode()
    return Held(report["at"], f'W/"{hashlib.sha256(text).hexdigest()[:32]}"', gzip.compress(text, 6, mtime=0))


class Usage:
    """The last report, `held` in memory and on the volume (`root`); None before the first. `now`: the time of day."""

    def __init__(self, root, log, now=time.time):
        self.root, self.file, self.log, self.now = Path(root), Path(root) / FILE, log, now
        self._lock = threading.Lock()
        self.held = None
        try:
            self.held = _held(parse(self.file.read_bytes()))
        except FileNotFoundError:
            pass
        except OSError as e:
            log(f"usage: the report on the volume cannot be read ({type(e).__name__})")
        except Refused as e:  # another version of the server wrote it: the next report takes its place
            log(f"usage: the report on the volume is left out: {e}")

    def take(self, body):
        """Put the report that the gzip `body` holds in the place of the last one."""
        with self._lock:  # one at a time: unpacked and read it takes many times its size
            text = unpack(body)
            size, report = len(text), parse(text)
            # One that a wrong clock dated ahead would else keep all others out until then.
            if self.held is not None and report["at"] < self.held.at <= time.strftime(SECOND, time.gmtime(self.now())):
                raise Refused(409, "a later report is here")
            held = _held(report)
            try:
                _write_json(self.root, self.file, report)
            except OSError:
                raise Refused(507, "the volume cannot store the report") from None
            self.held = held
        self.log(f"usage report of {report['at']}: {len(body)} bytes, {size} unpacked")


class UploadPath(_UploadPath):
    """PUT /api/usage/report."""

    name, most = "usage", MAX_BODY

    def take(self, headers, body):
        if headers.get("Content-Encoding", "").strip().lower() != "gzip":
            raise Refused(415, "Content-Encoding is not gzip")
        self.to.take(body)
