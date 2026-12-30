"""What the Mac's collector (atlas_sessions) says of the sessions, the usage, the heavy-jobs slots and the questions
asked (koine/0.4/A03/T00): PUT /api/sessions on the upload port, with the upload token, published as the topic
`sessions` of the live channel (live.py).

`PARTS` is all that may come: the 13 fields listed in koine's progress/data/koine-0.4/a03-t05-upload-fields.tsv, and but
for `v`, which both have, the 61 of a05-t00-upload-fields.tsv beside it. A report has exactly these, each of its type and
within its bounds; of any other nothing is taken. One of an older collector has exactly the fields its version had: with
`v` 3 those 61, before the sessions of Antigravity; with `v` 2 the 60 there were before the pull requests of a session;
with `v` 1 the 42 there were before a01-t03-upload-fields.tsv. The collector hides what a free text must not say, and
here each one is looked at once more, apart from it.

A session's name and a question may tell of a private repository, and an account's short name is its owner's own. So
nothing of a report is written to the volume, and a refusal, in the answer and in the log, names the field and the rule
but no value.
"""

import hmac
import html
import json
import re
import time
import unicodedata
from datetime import datetime
from urllib.parse import unquote

from .bundle import Refused
from .inbound import body_length, failure
from .signals import Heard

PATH = "/api/sessions"
MAX_BODY = 256 << 10
SILENCE = 90  # the collector reports at least every 30 seconds

PROJECTS = ("krepi", "kalyx", "kosmo", "kyto", "kamp", "krino", "koine", "kyklo", "ktema")
VERSIONS = (1, 2, 3, 4)  # of a report
GROUPS = ("gemini", "3p")  # of Antigravity's models: Gemini; Claude and GPT
KINDS = ("interactive", "background")
STATUSES = ("busy", "waiting", "idle", "none")
STATES = ("working", "blocked", "done", "failed", "stopped")
WAITS = ("permission", "input", "sandbox", "worker", "dialog", "other")
SECOND, MINUTE = "%Y-%m-%dT%H:%M:%SZ", "%Y-%m-%dT%H:%MZ"
HOURS = 49  # readings of a week's usage: one for each hour of the last 48, and the one now
ACCOUNT = re.compile(r"账号 [1-9]")
ANTIGRAVITY = re.compile(r"Antigravity [1-4]")
SHORT = re.compile(r"[A-Za-z0-9](?:[A-Za-z0-9 _-]{0,18}[A-Za-z0-9])?")
# How an address ends that is written without its signs, as an account's directory has it: someone-example-org.
ENDINGS = frozenset("""com net org edu gov mil int info biz io ai app dev cc me co tv xyz top site online tech cloud
    club shop email cn hk tw jp kr sg in uk us ca eu de fr nl ch at it es se no fi pl ru au nz br""".split())
SESSION = re.compile(r"[0-9a-f]{8}")
LINK = re.compile(r"session_[A-Za-z0-9]{1,56}")
SLOT = re.compile(r"s?[0-9]{1,2}")
PULL = re.compile(rf"(?:{'|'.join(PROJECTS)})#[1-9][0-9]{{0,6}}")  # by the repository, which has its project's name
PULLS = 40  # of one session in a report
TASK = re.compile(rf"(?=.{{1,40}}\Z)({'|'.join(PROJECTS)})/[0-9]{{1,2}}\.[0-9]{{1,2}}/[A-Z][0-9]{{2}}/T[0-9]{{2}}")
TASKS = 40  # sessions of Antigravity in a report
# In what `private` makes of a text: `koine@0a1b2c3:README.md`, `koine@main...HEAD` and `@AGENTS.md` are no addresses, the
# last one not after a quote or a Chinese character either.
EMAIL = re.compile(r"[\w\"'+-]@(?!(?:(?<=[\"']@)|(?<=[^\x00-\x7f]@))[\w-]+\.md(?![\w.-]))"
                   r"[\w-]+(?:\.[\w-]+)*\.[^\W\d_]{2}")
HOME = re.compile(r"/(?:users|home)/\w", re.I)
SURROGATE = re.compile("[\ud800-\udfff]")
COLOUR = re.compile(r"\x1b\[[0-9;?]*[A-Za-z]")
CODE = re.compile(r"\\u([0-9a-fA-F]{4})|\\x([0-9a-fA-F]{2})")


def _refuse(path, why):
    raise Refused(400, f"{path} {why}")


# A rule is called with a value and its path in the report, and refuses the value or does nothing.

def _rule(says, holds):
    def check(value, path):
        if not holds(value):
            _refuse(path, f"is not {says}")
    return check


def _whole(least, most=None):
    return _rule(f"an integer from {least}" + (f" to {most}" if most is not None else ""),
                 lambda v: type(v) is int and least <= v and (most is None or v <= most))


def _one_of(values):
    return _rule(f"one of {', '.join(map(str, values))}", lambda v: type(v) is type(values[0]) and v in values)


def _like(pattern, says):
    return _rule(says, lambda v: isinstance(v, str) and pattern.fullmatch(v) is not None)


def _time(form):
    def holds(value):
        try:
            return isinstance(value, str) and datetime.strptime(value, form).strftime(form) == value
        except ValueError:
            return False
    return _rule(f"a time like {datetime(2026, 1, 31, 23, 59, 59).strftime(form)}", holds)


def private(text):
    """Why a text may not be shown, or None. The collector has hidden all this by rules of its own; this one is wider,
    and looks at each character in its simplest form, without those that are not seen. It knows the ways of writing
    that deploy/README.md lists (Collector), not every one."""
    for _ in range(3):  # escaped, maybe more than once
        text = CODE.sub(lambda c: chr(int(c[1] or c[2], 16)), COLOUR.sub("", unquote(html.unescape(text))))
        text = "".join(c for c in unicodedata.normalize("NFKD", text)
                       if c.isspace() or unicodedata.category(c)[0] not in "CM")
    text = re.sub(r"\\+([.@-])|[\[({]([.@])[\])}]", lambda c: c[1] or c[2], text)  # as in a pattern: a\.b, a[.]b
    text = re.sub("(?<=[A-Za-z0-9])。(?=[a-z0-9])", ".", text)
    text = re.sub(r"[\\/]+", "/", text)
    return "holds an e-mail address" if EMAIL.search(text) else "holds a home directory" if HOME.search(text) else None


def short(text):
    """Why a text may not be an account's short name, or None. The collector asks the same of its config, and there
    also whether it says a directory or an address (its mask.py)."""
    why = private(text)
    if why is not None:
        return why
    if not SHORT.fullmatch(text):
        return ("is not 1 to 20 ASCII letters, digits, spaces, hyphens or underscores with a letter or a digit at "
                "either end")
    return "ends as an address does" if re.split("[ _-]", text)[-1].casefold() in ENDINGS else None


def _short(value, path):
    why = short(value) if isinstance(value, str) else "is not text"
    if why is not None:
        _refuse(path, why)


def _text(most):
    def check(value, path):
        if not isinstance(value, str):
            _refuse(path, "is not text")
        if len(value) > most:
            _refuse(path, f"is longer than {most} characters")
        why = private(value)
        if why is not None:
            _refuse(path, why)
        if SURROGATE.search(value):  # no page could be sent it
            _refuse(path, "is not Unicode text")
    return check


def _or_null(rule):
    return lambda value, path: None if value is None else rule(value, path)


def _hours(value, path):
    if not isinstance(value, list) or len(value) != HOURS:
        _refuse(path, f"is not a list of {HOURS}")
    for n, one in enumerate(value):
        _or_null(_PERCENT)(one, f"{path}[{n}]")


def _object(part):
    """`part`: the name of one of PARTS, or its fields themselves (usage.py)."""
    def check(value, path):
        fields = PARTS[part] if isinstance(part, str) else part
        if not isinstance(value, dict):
            _refuse(path, "is not an object")
        for name in fields:
            if name not in value:
                _refuse(path, f"lacks {name}")
        if len(value) > len(fields):
            _refuse(path, "has a key that is not in the list of fields")
        for name, rule in fields.items():
            rule(value[name], f"{path}.{name}")
    return check


def _list(part, most, least=0):
    """`part`: as of `_object`, or a rule."""
    rule = part if callable(part) else _object(part)

    def check(value, path):
        if not isinstance(value, list) or not least <= len(value) <= most:
            _refuse(path, f"is not a list of {least} to {most}")
        for n, one in enumerate(value):
            rule(one, f"{path}[{n}]")
    return check


_YES_NO = _rule("true or false", lambda v: isinstance(v, bool))
_ACCOUNT = _like(ACCOUNT, "an account's short name")
_ANTIGRAVITY = _like(ANTIGRAVITY, "an Antigravity account's name")
_SESSION = _like(SESSION, "the first 8 digits of a session's id")
_PERCENT = _rule("a number from 0 to 1000 with at most one decimal",
                 lambda v: type(v) in (int, float) and 0 <= v <= 1000 and round(v, 1) == v)

PARTS = {
    "report": {
        "v": _one_of(VERSIONS),
        "at": _time(SECOND),
        "accounts": _list("account", 9),
        "sessions": _list("session", 200),
        "heavy": _or_null(_object("heavy")),
        "questions": _list("question", 20),
        "antigravity": _list("antigravity", 4),
        "tasks": _or_null(_object("tasks")),
    },
    "tasks": {
        "read": _one_of(("ok", "closed", "signed-out", "unreadable")),
        "readAt": _or_null(_time(SECOND)),
        "account": _or_null(_ANTIGRAVITY),
        "sessions": _list("tasks.session", TASKS),
        "left": _whole(0, 9999),
    },
    "tasks.session": {
        "project": _one_of(PROJECTS),
        "task": _or_null(_like(TASK, "a task")),
        "role": _one_of(("task", "lead", "review", "other")),
        "status": _one_of(("busy", "waiting", "idle", "unknown")),
        "waitingFor": _or_null(_one_of(("permission", "input", "other"))),
        "since": _or_null(_time(SECOND)),
    },
    "account": {
        "name": _ACCOUNT,
        "short": _or_null(_short),
        "read": _one_of(("ok", "failed")),
        "week": _or_null(_PERCENT),
        "resets": _or_null(_time(MINUTE)),
        "usageAt": _or_null(_time(SECOND)),
        "usageWhy": _or_null(_one_of(("expired", "unreadable", "old", "none"))),
        "lastWeek": _or_null(_PERCENT),
        "lastAt": _or_null(_time(SECOND)),
        "hours": _or_null(_hours),
    },
    "antigravity": {
        "name": _ANTIGRAVITY,
        "short": _or_null(_short),
        "at": _or_null(_time(SECOND)),
        "why": _or_null(_one_of(("signed-out", "closed", "unreadable", "old", "none"))),
        "lastAt": _or_null(_time(SECOND)),
        "groups": _list("antigravity.group", 2),
    },
    "antigravity.group": {
        "id": _one_of(GROUPS),
        "week": _or_null(_PERCENT),
        "resets": _or_null(_time(MINUTE)),
        "five": _or_null(_PERCENT),
        "fiveResets": _or_null(_time(MINUTE)),
        "lastWeek": _or_null(_PERCENT),
        "hours": _or_null(_hours),
    },
    "session": {
        "id": _SESSION,
        "account": _ACCOUNT,
        "name": _text(80),
        "kind": _one_of(KINDS),
        "status": _one_of(STATUSES),
        "state": _or_null(_one_of(STATES)),
        "waitingFor": _or_null(_one_of(WAITS)),
        "since": _or_null(_time(SECOND)),
        "link": _or_null(_like(LINK, "the App's id of a session")),
        "pulls": _or_null(_list(_like(PULL, "a pull request of a project, as krepi#189"), PULLS)),
    },
    "heavy": {
        "slots": _whole(0, 99),
        "short": _whole(0, 99),
        "held": _list("heavy.held", 99),
        "queue": _list("heavy.queue", 99),
        "pressure": _or_null(_one_of((1, 2, 4))),
        "swapMiB": _or_null(_whole(0)),
    },
    "heavy.held": {
        "slot": _like(SLOT, "a slot"),
        "project": _or_null(_one_of(PROJECTS)),
        "since": _time(SECOND),
    },
    "heavy.queue": {
        "project": _or_null(_one_of(PROJECTS)),
        "need": _whole(1, 99),
        "short": _YES_NO,
        "since": _time(SECOND),
    },
    "question": {
        "session": _SESSION,
        "at": _time(SECOND),
        "items": _list("question.item", 4, 1),
    },
    "question.item": {
        "question": _text(2000),
        "multi": _YES_NO,
        "options": _list("question.option", 8),
    },
    "question.option": {
        "label": _text(200),
        "description": _text(1000),
    },
}
# The parts of an older report that are not as above: with `v` 3 without what koine/0.4/A03/T05 added, with `v` 2 also
# without the field of koine/0.4/A05/T00, with `v` 1 also without those of koine/0.4/A01/T03.
PARTS["report of v 3"] = {name: rule for name, rule in PARTS["report"].items() if name != "tasks"}
PARTS["session of v 2"] = {name: rule for name, rule in PARTS["session"].items() if name != "pulls"}
PARTS["report of v 2"] = {**PARTS["report of v 3"], "sessions": _list("session of v 2", 200)}
PARTS["account of v 1"] = {name: rule for name, rule in PARTS["account"].items()
                           if name not in ("short", "lastWeek", "lastAt", "hours")}
PARTS["report of v 1"] = {name: rule for name, rule in PARTS["report of v 2"].items() if name != "antigravity"}
PARTS["report of v 1"]["accounts"] = _list("account of v 1", 9)


def check(part, value):
    """Refuse a value that is not one of `part`; the collector asks it too, of what it made of heavy.sh's answer."""
    _object(part)(value, part)


def _no_two(values, path, what):
    if len(set(values)) < len(values):
        _refuse(path, f"has {what} twice")


def _once(pairs):
    value = dict(pairs)
    if len(value) < len(pairs):
        raise ValueError("a key is there twice")
    return value


def _no_constant(name):
    raise ValueError(f"{name} is not JSON")


def given(body):
    """The JSON that `body` is, or Refused."""
    try:
        return json.loads(body.decode("utf-8"), object_pairs_hook=_once, parse_constant=_no_constant)
    except (ValueError, RecursionError):
        raise Refused(400, "the body is not JSON in UTF-8 with each key once") from None


def parse(body):
    """The report that `body` is, or Refused."""
    report = given(body)
    version = report.get("v") if isinstance(report, dict) else None
    older = type(version) is int and version in VERSIONS[:-1]
    _object(f"report of v {version}" if older else "report")(report, "report")
    accounts = [a["name"] for a in report["accounts"]]
    _no_two(accounts, "report.accounts", "an account")
    _no_two([a["name"] for a in report.get("antigravity", ())], "report.antigravity", "an account")
    for n, account in enumerate(report.get("antigravity", ())):
        _no_two([g["id"] for g in account["groups"]], f"report.antigravity[{n}].groups", "a group")
    for n, session in enumerate(report["sessions"]):
        if session["account"] not in accounts:
            _refuse(f"report.sessions[{n}].account", "is not among the accounts")
    _no_two([(s["account"], s["id"]) for s in report["sessions"]], "report.sessions", "a session of one account")
    ids = {s["id"] for s in report["sessions"]}
    for n, question in enumerate(report["questions"]):
        if question["session"] not in ids:
            _refuse(f"report.questions[{n}].session", "is not among the sessions")
    if report.get("tasks") is not None:
        _tasks(report["tasks"], [a["name"] for a in report["antigravity"]])
    return report


def _tasks(tasks, accounts):
    """What the fields of `tasks` say of each other: nothing of a session that was not read passes for one that is."""
    if tasks["read"] != "ok" and (tasks["sessions"] or tasks["left"]):
        _refuse("report.tasks.sessions", "is not empty, and they were not read")
    if tasks["read"] != "ok" and tasks["account"] is not None:
        _refuse("report.tasks.account", "is there, and it was not read")
    if tasks["read"] == "ok" and tasks["readAt"] is not None:
        _refuse("report.tasks.readAt", "is there, and they are read")
    if tasks["account"] is not None and tasks["account"] not in accounts:
        _refuse("report.tasks.account", "is not among the accounts of Antigravity")
    for n, one in enumerate(tasks["sessions"]):
        path = f"report.tasks.sessions[{n}]"
        if (one["status"] == "waiting") != (one["waitingFor"] is not None):
            _refuse(f"{path}.waitingFor", "is there without a wait, or a wait without it")
        if one["status"] == "unknown" and one["since"] is not None:
            _refuse(f"{path}.since", "is there, and what it does is not known")
        if one["role"] in ("review", "other") and one["status"] not in ("busy", "waiting"):
            _refuse(f"{path}.status", "is of one that is not told of then")
        if one["task"] is not None and one["task"].partition("/")[0] != one["project"]:
            _refuse(f"{path}.task", "is of another project")
        if (one["role"] == "task" and one["task"] is None) or (one["role"] == "lead" and one["task"] is not None):
            _refuse(f"{path}.task", "is not as the role has it")


class Sessions(Heard):
    """Publishes `sessions`: `unknown` until the first report, then `ok` with what the last one says, and after a
    silence `silent` with the same and the time of that report. The report's own time is left out, so that one that
    says nothing new wakes no page. What an older collector does not say is not there: nothing is put in its place."""

    def __init__(self, publish, now=time.time, clock=time.monotonic):
        super().__init__("sessions", SILENCE, {"state": "unknown"}, publish, now, clock)

    def silent(self, said, last):
        return {**said, "state": "silent", "last": last}

    def report(self, report):
        self.heard({"state": "ok", **{key: value for key, value in report.items() if key not in ("v", "at")}})


class UploadPath:
    """PUT /api/sessions, and with another `take` PUT /api/usage/report (usage.py). A report is no contact for the topic
    `mac`: that says whether the agent and the pusher reach the server, and the collector may run without them. `to`: what
    takes the reports."""

    name, most = "sessions", MAX_BODY

    def __init__(self, to, token, log):
        self.to = to
        self.expected = f"Bearer {token}".encode()
        self.log = log

    def take(self, headers, body):
        self.to.report(parse(body))

    def answer(self, request):
        """Answer `request`, a request handler of the server, on this path."""
        if request.command != "PUT":
            return request.json(405, {"error": "method not allowed"}, {"Allow": "PUT"}, close=True)
        sent = request.headers.get("Authorization", "").encode("utf-8", "surrogateescape")
        if not hmac.compare_digest(sent, self.expected):
            return request.json(401, {"error": "a valid token is required"}, {"WWW-Authenticate": "Bearer"}, close=True)
        try:
            self.take(request.headers, request.rfile.read(body_length(request.headers, self.most)))
        except (ConnectionError, TimeoutError):
            raise
        except Exception as e:
            code, value, headers = failure(e, self.name, self.log)
            return request.json(code, value, headers, close=True)
        request.json(200, {"ok": True})
