"""The owner's commands on their way to the Mac (koine/0.4/A02/T00 D3; ADR-0072 decision 8): the page /commands signs one
and sends it to the pages port, it waits here, and the verifier on the Mac (atlas/verifier) fetches it with a long
poll on the upload port and says what became of it.

This server judges nothing. It looks at a command's size and at the few things it needs to give it its number, which it
works out itself, and keeps it. It does not check the signature and never says that a command was accepted, only that it
is here, and what the Mac said of it. One without an assertion is taken too: to refuse it is the verifier's, which has
every refusal in its audit log. So of a queue that somebody changed, nothing is carried out that the owner did not sign.

While the Mac is away or has stopped, a withdrawal is taken and nothing else (OD-D702), once the verifier has named a
passkey to this server. What was signed before that waits here, and the owner may think better of it until the Mac has it;
withdrawals are handed out first, so one that comes while the Mac sleeps is there before the command it takes back. For
anything new nobody could say what becomes of it.

The queue is not the record: that is the Mac's audit log and the ledger. A page keeps what it signed until it sees what
became of it, and sends it again when it is not here, so a lost volume loses no answer; an advance that never reached
the Mac is void after 5 minutes. But nobody shall sign twice for a restart, so the queue is a file on the volume,
`commands.sqlite3`, and a command is on the disk before it is answered. It is apart from the run table (inbound.py) and
unlike it in two ways:

- no WAL: SQLite before 3.51.3 can damage a file in WAL mode that two connections write, and the image has 3.46.1. With a
  rollback journal and one connection there is no such case, and while a new server takes over from an old one, the
  file's lock has them take turns. `synchronous=EXTRA` is the strictest; with a journal that is emptied, not deleted, it
  flushes what FULL does.
- a file that is damaged stays as it is, and nothing takes its place: every request here is a 503 until a person has
  looked, and all else goes on.

A commit is five flushes (the journal, its directory, the journal's head, the file, the emptied journal), and the disk may
take 0.8 seconds for each. So a command makes two commits in all: when it comes, and with what became of it. That it was
handed to the Mac is written nowhere: it is handed out until its result is here, and the verifier knows it again by its
digest.

What a session answered to a message of the owner's (koine/0.4/A02/T02) stands beside its command, and comes and goes with it: the first
that came, for there is one alone. The Mac says it until it was told 200. It is in the list that the pages get behind the login, and
neither in a topic of the live channel nor in the log.

The notices that the sessions sent one another stand in a table of their own, which has nothing of a command's: they are neither counted with
the commands nor handed to the Mac. The Mac says each again when it has changed, with a greater `rev`; the greatest counts.
"""

import contextlib
import hashlib
import hmac
import json
import re
import sqlite3
import threading
import time
import unicodedata
from pathlib import Path

from .bundle import Refused
from .inbound import RETRY, Quiet, body_length, failure
from .ledger import jcs, parse_json, type_error
from .signals import Heard

FILE = "commands.sqlite3"
PATH = "/api/commands"  # the pages port
NEXT = "/api/commands/next"  # the upload port
FORMAT = "atlas-command/1"  # atlas/shared/command/command.ts; a page of an older build may send an older one

MAX_COMMAND, MAX_BRIEF, MAX_ASSERTION = 8 << 10, 32 << 10, 4 << 10  # bytes, as there (LIMITS)
MAX_BODY = 128 << 10  # a brief full of line breaks and quotes is twice as long in JSON
MAX_REPORT = 256 << 10
MAX_WAITING = 100
# Of those the Mac has answered, as many as may wait: when it is back after a night it works through a full queue in
# one go, and each page must still find the result of what it sent.
KEEP = MAX_WAITING
BATCH = 10  # commands in one answer to the Mac
LISTED = 100  # results, and commands in the verifier's hands, in one report
RECENT = 5  # in the topic
WAIT_MAX = 60  # seconds, as of /api/ledger/wait
SILENCE = 90  # the verifier asks at least every 25 seconds, and after failures every 30
BUSY = 10  # seconds for the commit of another server, on a slow disk
# Seconds a command may wait for its turn. After 30 (TIMEOUT, atlas/src/data/commands.ts) the page has given up, and sends it
# again when the list does not have it: so it is not taken later. One whose turn has come by then is in the list, which waits for it.
PATIENCE = 20

SHA256 = re.compile(r"[0-9a-f]{64}")
NUMBER = re.compile(r"cmd-[0-9]{8}T[0-9]{6}Z-[0-9a-f]{8}")
WORD = re.compile(r"[a-z][a-z-]{0,31}")  # a status or a reason: which there are is the verifier's and the page's to know
ANSWER = re.compile(r"[a-z][a-z0-9-]{0,40}-[0-9]{8}T[0-9]{6}Z")
CREDENTIAL = re.compile(r"[A-Za-z0-9_-]{1,1400}")
# Of the launcher's part of a report (atlas/verifier/carry.ts, LauncherReport; atlas/launcher/protocol.ts, SessionReport). The
# verifier keeps to the same (atlas/verifier/launcher.ts, TAKEN), and its tests compare the two.
DETAIL = re.compile(r"[a-z0-9][a-z0-9.-]{0,31}")
TASK = re.compile(r"[a-z][a-z0-9-]{0,31}/[0-9]{1,3}\.[0-9]{1,3}/[A-Z][0-9]{2}/T[0-9]{2}")
STAGE = re.compile(r"[a-z][a-z0-9-]{0,31}/[0-9]{1,3}\.[0-9]{1,3}")
SESSION = re.compile(r"[0-9a-f]{8}")
SESSION_STATUS = {"stopped", "lost", "opening", "idle", "shell", "busy", "waiting", "unread", "other"}
MODEL = re.compile(r"[!-~]{1,64}")  # as Claude Code writes it, which may be `name[1m]`
SESSIONS = 50
LEADS = 32  # the sessions that lead a stage
UNSEEN = {"Cc", "Cf", "Zl", "Zp"}  # Unicode's categories of what is in no name of a program (atlas/launcher/protocol.ts, PROGRAM)
SWAP = {"tight", "very-tight", "unread", None}
PROGRAMS = 10
TALK, REPLY = 10, 4000  # answers in one report, and the characters of one (atlas/shared/session-text.ts)
# Of a notice from one session to another (atlas/launcher/protocol.ts, NoticeReport).
NOTICE_NUMBER = re.compile(r"notice-[0-9]{8}T[0-9]{6}Z-[0-9a-f]{8}")
ABOUT = re.compile(r"(?:[a-z][a-z0-9-]{0,31}#[1-9][0-9]{0,6}|[a-z][a-z0-9-]{0,31}/[0-9]{1,3}\.[0-9]{1,3}/[A-Z][0-9]{2}/T[0-9]{2}(?: D[1-9][0-9]?)?)")
NOTICE_STATES = {"waiting", "sending", "delivered", "unknown", "left"}
ENTRIES = {"writing", "stored", "queued", "unknown", "refused", "failed"}  # what became of its event in the ledger
NOTICES = 5  # in one report
NOTICE = 2000  # the characters of one
REASON = 200  # and of what the ledger agent says of an event
SUBJECT = 80
REJECTED = 5  # events of others that it spoke of
APPS = {"on", "app-closed", "app-signed-out", "app-unread"}  # how the Antigravity App is (koine/0.4/A02/T04)
APP_STATUS = {"opening", "unsure", "idle", "shell", "busy", "waiting", "stopping", "lost", "unread"}
QUEUED = 5  # commands of one session that may still wait in the App, or came out of it late
UNWRITTEN = 5  # of a session's own reports, those that the ledger does not have (atlas/launcher/protocol.ts, SessionReport)
# Notices that are kept, in all and of one task's sessions: one that sends many drives out none of another's.
KEEP_NOTICES, KEEP_OF_ONE = 200, 50
MOST = 10_000_000  # no number of these is beyond it
# The verifier has a launcher, or had one, and says nothing of it this time: a server refused the report that did.
UNTOLD = "Atlas-Untold"
ORIGIN = re.compile(r"https?://[a-z0-9.-]+(?::[0-9]+)?")

VERSION = 1
SCHEMA = f"""
CREATE TABLE commands (seq INTEGER PRIMARY KEY, number TEXT NOT NULL UNIQUE, digest TEXT NOT NULL UNIQUE,
  received TEXT NOT NULL, withdraws INTEGER NOT NULL, command TEXT NOT NULL, assertion TEXT, brief TEXT,
  changed INTEGER NOT NULL, status TEXT, reason TEXT, answer TEXT, more TEXT);
PRAGMA user_version = {VERSION};
"""
# What came with the launcher, as JSON: a file from before has no such column and gets it, and the server from before, which
# names its columns, goes on with a file that has it. So the version stays.
MORE = "ALTER TABLE commands ADD COLUMN more TEXT"
# What the sessions answered: the same holds of this table.
REPLIES = "CREATE TABLE IF NOT EXISTS replies (number TEXT PRIMARY KEY, text TEXT NOT NULL)"
# The notices: `body` is all but the text, as JSON.
NOTICES_TABLE = ("CREATE TABLE IF NOT EXISTS notices (number TEXT PRIMARY KEY, source TEXT NOT NULL, rev INTEGER NOT NULL, "
                 "changed INTEGER NOT NULL, text TEXT NOT NULL, body TEXT NOT NULL)")
# The phones that are told of a question (push.py), the same again.
PHONES_TABLE = ("CREATE TABLE IF NOT EXISTS phones (id TEXT PRIMARY KEY, endpoint TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL, auth TEXT NOT NULL, "
                "origin TEXT NOT NULL, after INTEGER NOT NULL, opened TEXT NOT NULL, seen TEXT NOT NULL, test TEXT)")
CHANGED = "(SELECT coalesce(max(changed), 0) + 1 FROM commands)"
UNUSABLE = "the commands' file cannot be used"
SHUT = "no command is taken now"


class _Unfit(Exception):
    pass


def _utc(t):
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime(t))


def _fits(text, most, what):
    """Refuse a text that is too long, or that is none."""
    if not isinstance(text, str):
        raise Refused(400, f"{what} is not a text")
    try:
        size = len(text.encode("utf-8"))
    except UnicodeEncodeError:
        raise Refused(400, f"{what} holds an unpaired surrogate") from None
    if size > most:
        raise Refused(413, f"{what} is larger than {most} bytes")


def identify(text):
    """The number, the digest and the value of a command. All come from the text alone, never from what a page says of it."""
    _fits(text, MAX_COMMAND, "the command")
    try:
        value = parse_json(text)
        canonical = isinstance(value, dict) and jcs(value) == text
    except (ValueError, RecursionError):  # JcsError is a ValueError
        canonical = False
    if not canonical:
        raise Refused(400, "the command is not a JSON object in its canonical form")
    if value.get("format") != FORMAT:
        raise Refused(400, f"the command is not of the format {FORMAT}")
    if type_error(None, {"t": "datetime"}, value.get("at"), "at"):
        raise Refused(400, "the command does not say when it was issued")
    digest = hashlib.sha256(text.encode("utf-8")).hexdigest()
    issued = value["at"].replace("-", "").replace(":", "")
    return f"cmd-{issued}-{digest[:8]}", digest, value


def takes_back(command, assertion, keys):
    """Whether a command is a withdrawal and nothing besides, by its form (FORMS of atlas/shared/command/command.ts), and its
    assertion names one of `keys`. Only this one is looked at so closely, as it is taken when nothing else is. Nothing is
    verified by that: the ids stand in the list each page reads. It turns away no more than the least trouble, that of
    somebody who is logged in and sends one without any passkey."""
    target, signed = command.get("target"), None if assertion is None else json.loads(assertion)
    return (set(command) == {"format", "kind", "at", "nonce", "target", "object", "body"} and command["kind"] == "withdraw"
            and isinstance(target, dict) and set(target) == {"command"} and _like(NUMBER, target["command"])
            and _like(SHA256, command["object"]) and command["body"] == {}
            and isinstance(signed, dict) and signed.get("id") in keys)


def parse_command(body):
    """The command, the assertion (its JSON) and the brief of a request's body, each None where there is none."""
    try:
        value = parse_json(body)
        wrong = not isinstance(value, dict) or set(value) - {"command", "assertion", "brief"} or "command" not in value
        assertion = None if wrong or value.get("assertion") is None else json.dumps(value["assertion"], ensure_ascii=False)
    except (ValueError, RecursionError):
        wrong = True
    if wrong:
        raise Refused(400, "the body is {\"command\": ..., \"assertion\": ..., \"brief\": ...} in UTF-8")
    if assertion is not None:
        _fits(assertion, MAX_ASSERTION, "the assertion")
    if value.get("brief") is not None:
        _fits(value["brief"], MAX_BRIEF, "the brief")
    return value["command"], assertion, value.get("brief")


def _like(pattern, value):
    return isinstance(value, str) and pattern.fullmatch(value) is not None


def _is_program(value):
    """Whether it is the name of a file that runs, and not its path."""
    return isinstance(value, str) and 0 < len(value) <= 64 and not any(c == "/" or unicodedata.category(c) in UNSEEN for c in value)


def _result(one, more=()):
    """Whether `one` says what became of a command."""
    return (isinstance(one, dict) and {"digest", "status"} <= set(one) <= {"digest", "status", "number", *more}
            and _like(SHA256, one["digest"]) and _like(WORD, one["status"])
            and all(name not in one or _like(pattern, one[name])
                    for name, pattern in (("number", NUMBER), ("reason", WORD), ("answer", ANSWER), ("of", NUMBER)))
            and ("stage" not in one or _stage(one["stage"])))


def _is_time(value):
    return type_error(None, {"t": "datetime"}, value, "a time") is None


def _stage(value):
    """Whether `value` says how far a command is on its way to being carried out (atlas/shared/command/stages.ts)."""
    return (isinstance(value, dict) and {"at"} <= set(value) <= {"at", "reason", "detail", "over", "since"} and _like(WORD, value["at"])
            and all(name not in value or _like(pattern, value[name]) for name, pattern in (("reason", WORD), ("detail", DETAIL)))
            and value.get("over", True) is True and ("since" not in value or _is_time(value["since"])))


def _tuning(value):
    return (isinstance(value, dict) and set(value) == {"model", "effort", "ultracode"}
            and (value["model"] is None or _like(MODEL, value["model"])) and (value["effort"] is None or _like(WORD, value["effort"]))
            and (value["ultracode"] is None or type(value["ultracode"]) is bool))


def _is_account(value):
    return type(value) is int and 1 <= value <= 9


def _is_count(value):
    return type(value) is int and 0 <= value <= MOST


def _is_percent(value):
    return type(value) is int and 0 <= value <= 100


def _unwritten(value):
    """What of a session's reports of its batch the ledger does not have (`unwritten`), and events of others that the ledger agent refused (`refused`)."""
    reports, others = value.get("unwritten", []), value.get("refused", [])
    return (isinstance(reports, list) and len(reports) <= UNWRITTEN and isinstance(others, list) and len(others) <= UNWRITTEN
            and all(isinstance(one, dict) and {"batch", "phase", "is"} <= set(one) <= {"batch", "phase", "round", "edge", "is", "code"}
                    and _is_count(one["batch"]) and _like(WORD, one["phase"]) and _is_count(one.get("round", 0)) and one.get("edge", "out") in ("out", "back")
                    and isinstance(one["is"], str) and one["is"] in ENTRIES - {"writing", "stored"} and _like(DETAIL, one.get("code", "x")) for one in reports)
            and all(isinstance(one, dict) and {"type", "code"} <= set(one) <= {"type", "code", "task"} and _like(DETAIL, one["type"]) and _like(DETAIL, one["code"])
                    and ("task" not in one or _like(TASK, one["task"])) for one in others))


def _session(value):
    return (isinstance(value, dict)
            and set(value) - {"archived", "record", "context", "unwritten", "refused"} == {"session", "task", "account", "status", "dialog", "asked", "actual", "otherVersion", "oldChannel"}
            and _like(SESSION, value["session"]) and _like(TASK, value["task"]) and _is_account(value["account"])
            and ("archived" not in value or _is_time(value["archived"])) and value.get("record", "unread") == "unread" and _is_percent(value.get("context", 0))
            and isinstance(value["status"], str) and value["status"] in SESSION_STATUS
            and all(type(value[name]) is bool for name in ("dialog", "otherVersion", "oldChannel"))
            and _tuning(value["asked"]) and _tuning(value["actual"]) and _unwritten(value))


def _lead(value):
    """A session that leads a project's stage (koine/0.4/A03/T01; LeadReport of atlas/launcher/protocol.ts): the one that it has taken over from
    (`from`); the one that has taken over from it (`handed`), if one has, and since when; and the note that still counts of one that is stopped,
    which says all, or may not (`note`)."""
    def session(one):
        return _like(SESSION, one["session"]) and _is_account(one["account"])

    needs, handed = {"session", "stage", "account", "status", "asked", "actual"}, {"session", "account"}
    return (isinstance(value, dict) and needs <= set(value) <= needs | {"context", "from", "handed", "note"} and session(value) and _like(STAGE, value["stage"])
            and isinstance(value["status"], str) and value["status"] in SESSION_STATUS and _tuning(value["asked"]) and _tuning(value["actual"])
            and _is_percent(value.get("context", 0)) and _like(SESSION, value.get("from", "00000000")) and value.get("note", "whole") in ("whole", "partial")
            and ("handed" not in value or isinstance(value["handed"], dict) and handed <= set(value["handed"]) <= handed | {"at"} and session(value["handed"])
                 and _is_time(value["handed"].get("at", "2027-01-01T00:00:00Z"))))


def _seats(value):
    """How many tasks have a session, of how many, together and in each account; or the accounts for which nobody can tell."""
    def pair(two):
        return isinstance(two, list) and len(two) == 2 and all(_is_count(one) for one in two)

    if not isinstance(value, dict):
        return False
    if set(value) == {"unread"}:
        return isinstance(value["unread"], list) and 0 < len(value["unread"]) <= 9 and all(_is_account(one) for one in value["unread"])
    return (set(value) == {"total", "accounts"} and pair(value["total"]) and isinstance(value["accounts"], dict)
            and all(re.fullmatch(r"[1-9]", name) and pair(two) for name, two in value["accounts"].items()))


def _memory(value):
    return (isinstance(value, dict) and set(value) == {"swap", "programs"} and (value["swap"] is None or isinstance(value["swap"], str)) and value["swap"] in SWAP
            and (value["programs"] == "unread" or isinstance(value["programs"], list) and len(value["programs"]) <= PROGRAMS
                 and all(isinstance(one, dict) and set(one) == {"name", "mb"} and _is_program(one["name"]) and _is_count(one["mb"]) for one in value["programs"])))


def _is_text(value, most):
    """Whether it is a text that may be shown. What else one may not hold is the verifier's to know, which puts a word of its own in the
    place of such a one: here it would stand in the way of all that is said after it."""
    return isinstance(value, str) and 0 < len(value) <= most and not any(c not in "\n\t" and unicodedata.category(c) in ("Cc", "Cs") for c in value)


def _reply(value):
    """What a session answered to the message of a number."""
    return isinstance(value, dict) and set(value) == {"number", "text"} and _like(NUMBER, value["number"]) and _is_text(value["text"], REPLY)


def _party(value, needs):
    return (isinstance(value, dict) and needs <= set(value) <= {"task", "account", "session"} and _like(TASK, value["task"])
            and ("account" not in value or _is_account(value["account"])) and ("session" not in value or _like(SESSION, value["session"])))


def _entry(value):
    """What became of an event in the ledger, where there is one (`ledger`), and the events of others that the agent spoke of (`rejected`)."""
    ledger, rejected = value.get("ledger", {"is": "writing"}), value.get("rejected", [])
    return (isinstance(ledger, dict) and {"is"} <= set(ledger) <= {"is", "seq", "code", "reason"} and isinstance(ledger["is"], str) and ledger["is"] in ENTRIES
            and _is_count(ledger.get("seq", 0)) and _like(DETAIL, ledger.get("code", "x")) and _is_text(ledger.get("reason", "x"), REASON)
            and isinstance(rejected, list) and len(rejected) <= REJECTED
            and all(isinstance(one, dict) and set(one) == {"type", "subject", "code", "reason"} and _like(DETAIL, one["type"]) and _like(DETAIL, one["code"])
                    and _is_text(one["subject"], SUBJECT) and _is_text(one["reason"], REASON) for one in rejected))


def _notice(value):
    """A notice from one session to another: who, when, how far it is and why, the text unless that is here already, and the receipt (`ack`)."""
    needs, entry = {"number", "rev", "at", "from", "to", "state"}, {"ledger", "rejected"}
    if not isinstance(value, dict) or not needs <= set(value) <= needs | entry | {"why", "since", "kind", "about", "ack", "text"}:
        return False
    ack = value.get("ack", {"at": value["at"]})
    return (_like(NOTICE_NUMBER, value["number"]) and _is_count(value["rev"]) and _is_time(value["at"])
            and _party(value["from"], {"task"}) and _party(value["to"], {"task"}) and isinstance(value["state"], str) and value["state"] in NOTICE_STATES
            and _like(WORD, value.get("why", "x")) and _is_time(value.get("since", value["at"])) and _like(WORD, value.get("kind", "x"))
            and ("about" not in value or _like(ABOUT, value["about"])) and _entry(value)
            and isinstance(ack, dict) and {"at"} <= set(ack) <= {"at"} | entry and _is_time(ack["at"]) and _entry(ack)
            and _is_text(value.get("text", "x"), NOTICE))


def _notices(value):
    """The notices that have changed (`list`), how many of a task's were not taken (`missed`), and whether the Mac's account of them cannot be read."""
    return (isinstance(value, dict) and {"list", "missed"} <= set(value) <= {"list", "missed", "unread"} and value.get("unread", True) is True
            and isinstance(value["list"], list) and len(value["list"]) <= NOTICES and all(_notice(one) for one in value["list"])
            and isinstance(value["missed"], list) and len(value["missed"]) <= SESSIONS
            and all(isinstance(one, dict) and set(one) == {"task", "n"} and _like(TASK, one["task"]) and _is_count(one["n"]) for one in value["missed"]))


def _antigravity(value):
    """The Antigravity App: how it is, which of the config's accounts is signed in, and the sessions that the launcher has opened in it, which are not
    among those of Claude Code. None of these is an address, a title or an id of the App's own."""
    def numbers(given):
        return isinstance(given, list) and 0 < len(given) <= QUEUED and all(_like(NUMBER, one) for one in given)

    def session(one):
        return (isinstance(one, dict) and set(one) - {"archived", "queued", "late"} == {"session", "task", "account", "status", "asked", "actual"}
                and _like(SESSION, one["session"]) and _like(TASK, one["task"]) and _is_account(one["account"])
                and isinstance(one["status"], str) and one["status"] in APP_STATUS
                and _like(MODEL, one["asked"]) and (one["actual"] is None or _like(MODEL, one["actual"]))
                and ("archived" not in one or _is_time(one["archived"]))
                and all(name not in one or numbers(one[name]) for name in ("queued", "late")))

    return (isinstance(value, dict) and set(value) == {"app", "account", "accounts", "sessions"} and isinstance(value["app"], str) and value["app"] in APPS
            and (value["account"] is None or value["account"] == "other" or _is_account(value["account"]))
            and isinstance(value["accounts"], list) and len(value["accounts"]) <= 9 and all(_is_account(one) for one in value["accounts"])
            and isinstance(value["sessions"], list) and len(value["sessions"]) <= SESSIONS and all(session(one) for one in value["sessions"]))


def _launcher(value):
    """Whether `value` is what the verifier says of the launcher: whether it answers, since when not, its sessions, the
    tasks that are told to pause, how the seats and the memory are, and what its sessions answered to the owner that he
    does not have yet (`talk`, which one that can hear no answer has not) and sent one another (`notices`), its sessions in the
    Antigravity App (`antigravity`), and those that lead a project's stage (`leads`); or that there is none any more (null). No title, no link, no path and no name of an account is among it, but for what stands in an answer or a notice."""
    if value is None:
        return True
    needs, more = {"answers", "sessions", "paused"}, {"since", "seats", "memory", "talk", "notices", "antigravity", "leads"}
    return (isinstance(value, dict) and needs <= set(value) <= needs | more
            and type(value["answers"]) is bool and ("since" not in value or _is_time(value["since"]))
            and all(isinstance(value[name], list) and len(value[name]) <= SESSIONS for name in ("sessions", "paused"))
            and all(_session(one) for one in value["sessions"]) and all(_like(TASK, one) for one in value["paused"])
            and ("seats" not in value or _seats(value["seats"])) and ("memory" not in value or _memory(value["memory"]))
            and ("notices" not in value or _notices(value["notices"])) and ("antigravity" not in value or _antigravity(value["antigravity"]))
            and ("leads" not in value or isinstance(value["leads"], list) and len(value["leads"]) <= LEADS and all(_lead(one) for one in value["leads"]))
            and ("talk" not in value or isinstance(value["talk"], list) and len(value["talk"]) <= TALK and all(_reply(one) for one in value["talk"])))


def parse_report(body):
    """What the verifier says when it asks: the ids of the passkeys that count (`keys`), why it takes no command (`halt`,
    or null), what became of commands (`results`), the commands it holds that are not carried out (`held`), and how long
    it would wait (`wait`, seconds). One that has a launcher, or had one, says how that is (`launcher`), and of each command
    how far it is (`stage`) or which one is in its way (`of`)."""
    try:
        value = parse_json(body)
        good = (isinstance(value, dict) and set(value) - {"launcher"} == {"keys", "halt", "results", "held", "wait"}
                and all(isinstance(value[name], list) and len(value[name]) <= LISTED for name in ("keys", "results", "held"))
                and all(_like(CREDENTIAL, one) for one in value["keys"])
                and (value["halt"] is None or _like(WORD, value["halt"]))
                and all(_result(one, ("reason", "answer", "of", "stage")) for one in value["results"])
                and ("launcher" not in value or _launcher(value["launcher"]))
                and all(_result(one) and "number" in one for one in value["held"])
                and type(value["wait"]) is int and 0 <= value["wait"] <= WAIT_MAX)
    except (ValueError, RecursionError):
        good = False
    if not good:
        raise Refused(400, "the body is not a verifier's report")
    return value


class Presence(Heard):
    """Whether the verifier asks: `unknown` until it first does, `on` with its passkeys and why it takes nothing, and
    `silent` after SILENCE seconds without a request."""

    def __init__(self, publish, now, clock):
        super().__init__("commands", SILENCE, {"state": "unknown"}, publish, now, clock)

    def silent(self, said, last):
        return {**said, "state": "silent", "last": last}


class Commands:
    """The queue, those who wait on it, and the topic `commands` of the live channel.

    `publish`: Hub.publish. `now`: the time in seconds. `clock`: a clock that never goes back, for RETRY and the
    verifier's silence. `wait_hook`, `waiter`: a wait's start and the wait itself (tests). It never raises at the start: a
    file that cannot be used is a 503 for each request here, and is tried again every RETRY seconds.
    """

    def __init__(self, path, publish, log=None, now=time.time, clock=time.monotonic, wait_hook=None, waiter=None):
        self.path = Path(path)
        self.publish = publish
        self.log = log or (lambda line: None)
        self.now = now
        self.clock = clock
        self.wait_hook = wait_hook
        self.waiter = waiter or (lambda cond, predicate, timeout: cond.wait_for(predicate, timeout))
        # Taken by the presence's thread with its own lock held; so nothing here calls the presence with this one held.
        self._cond = threading.Condition()
        self._db = None
        self._again = 0
        self._closed = False
        self._mac = {"state": "unknown"}
        self._held = []
        self._waiting, self._recent = 0, []
        self._noticed = 0  # the last change of a notice
        self._notices = {"missed": []}  # what the Mac said of them last, besides
        self._launcher = {}  # the topic `launcher`: null, there is none any more; {}, nothing was said of one; under _order
        self._asked = 0  # how many requests of the verifier have come; the number of the last
        self._numbers = threading.Lock()  # held for no longer than it takes to count one
        self._order = threading.Lock()  # taken before the presence's lock and `_cond`, never within them
        with self._cond:
            self._open()
        self.presence = Presence(self._heard, now, clock)

    @property
    def closed(self):
        return self._closed

    def describe(self):
        with self._cond:
            return f"on, {self._waiting} waiting" if self._db is not None else "not usable (503)"

    def close(self):
        """Answer everyone who waits, and close the file. To be called while the listeners still run."""
        with self._cond:
            self._closed = True
            self._release()
            self._cond.notify_all()
        self.presence.close()

    # what the pages are told (under _cond)

    def _heard(self, _, value):
        with self._cond:
            self._mac = value
            self._tell()

    def _shut(self):
        """Why no command is taken now but a withdrawal (`_takes_back`), or None: only while the Mac asks and has a passkey
        to check it with is there anybody to judge one."""
        if self._db is None:
            return {"why": "unusable"}
        if self._mac["state"] != "on":
            return {"why": self._mac["state"], **({"last": self._mac["last"]} if "last" in self._mac else {})}
        if self._mac["halt"] is not None:
            return {"why": "halted", "halt": self._mac["halt"]}
        return None if self._mac["keys"] else {"why": "no-key"}

    def _takes_back(self):
        """Whether a withdrawal is taken: also while the Mac is silent or has stopped, once it has asked with a passkey."""
        return self._db is not None and bool(self._mac.get("keys"))

    def _state(self):
        why = self._shut()
        return {"open": True} if why is None else {"open": False, **why, **({"withdraw": True} if self._takes_back() else {})}

    def _tell(self):
        """Publish the topic. A page that sees another value asks for the list: the commands that changed last are in it, so
        each change makes it another, also one of the stage alone (`changed` counts them). No text of a command, for it goes to
        every page of the site. Of the notices, where there are any, only what makes it another value when there is something new of them."""
        missed = sum(one["n"] for one in self._notices["missed"])
        mark = [self._noticed, missed, "unread" in self._notices]
        self.publish("commands", {**self._state(), "waiting": self._waiting, "recent": self._recent, **({"notices": mark} if any(mark) else {})})

    # the pages port

    def submit(self, command, assertion, brief):
        """Keep a command. Returns whether it is new here, and its row. The same one again changes nothing."""
        number, digest, value = identify(command)
        with self._turn():
            self._usable()
            # Nothing is taken now: a browser whose connection broke sent it again itself, and its page hears only this answer.
            if here := self._rows("WHERE digest = ? AND assertion IS ? AND brief IS ?", digest, assertion, brief):
                return False, here[0]
            if (why := self._shut()) and not (self._takes_back() and takes_back(value, assertion, self._mac["keys"]) and brief is None):
                raise Refused(503, SHUT, **why)
            with self._change() as db:
                row = db.execute("SELECT digest, assertion, brief FROM commands WHERE number = ?", (number,)).fetchone()
                if row not in (None, (digest, assertion, brief)):  # or it was signed twice: which of the two would count?
                    raise Refused(409, "another command has this number, or this one came with another signature")
                if row is None:
                    if self._count(db) >= MAX_WAITING:
                        raise Refused(429, f"{MAX_WAITING} commands wait for the Mac")
                    db.execute("INSERT INTO commands (number, digest, received, withdraws, command, assertion, brief, changed) "
                               f"VALUES (?, ?, ?, ?, ?, ?, ?, {CHANGED})",
                               (number, digest, _utc(self.now()), value.get("kind") == "withdraw", command, assertion, brief))
            if row is None:
                self.log(f"commands: {number} is here")
                self._cond.notify_all()
            return row is None, self._rows("WHERE digest = ?", digest)[0]

    @contextlib.contextmanager
    def _turn(self):
        if not self._cond.acquire(timeout=PATIENCE):
            raise Refused(503, "the disk is slow: this request is not taken", why="busy")
        try:
            yield
        finally:
            self._cond.release()

    def read(self):
        """What the page shows: whether commands are taken, the passkeys, and the commands here, the last first. Those that
        the Mac holds and this file does not have (of a volume that was lost) come with their number and digest, which is
        what a withdrawal needs."""
        with self._cond:
            self._usable()
            rows = self._rows("ORDER BY seq DESC")
            here = {row["digest"] for row in rows}
            notices = self._read_notices()
            return {**self._state(), "keys": self._mac.get("keys", []),
                    "commands": [*rows, *(one for one in self._held if one["digest"] not in here)],
                    **({"notices": {"list": notices, **self._notices}} if notices or self._notices["missed"] or "unread" in self._notices else {})}

    def _read_notices(self):
        try:
            found = self._db.execute("SELECT body, text FROM notices ORDER BY number DESC").fetchall()
        except sqlite3.Error as e:
            self._undo(e)
        return [{**json.loads(body), "text": text} for body, text in found]

    @contextlib.contextmanager
    def file(self, change=False):
        """The file for push.py, whose table is in it: to read there, or as one change."""
        with self._turn():
            self._usable()
            if change:
                with self._change() as db:
                    yield db
                return
            try:
                yield self._db
            except sqlite3.Error as e:
                self._undo(e)

    def _rows(self, which, *given):
        """Rows as the pages get them, without the signature: nobody but the verifier needs it."""
        names = "number", "digest", "received", "command", "status", "reason", "answer", "reply", "more"
        try:
            found = self._db.execute("SELECT number, digest, received, command, status, reason, answer, text, more "
                                     f"FROM commands LEFT JOIN replies USING (number) {which}", given).fetchall()
        except sqlite3.Error as e:
            self._undo(e)
        return [{**{name: value for name, value in zip(names[:-1], row) if value is not None}, **json.loads(row[-1] or "{}")} for row in found]

    # the upload port

    def _launcher_said(self, report, untold):
        """The topic `launcher`, a topic of its own: a session is at work and at rest all the time, and a page asks for its list
        anew whenever `commands` changes. Of a verifier that never had a launcher there is none.

        That there is none any more says the verifier alone. When it says nothing of it, then what it said last stands, as of a
        launcher that does not answer. And where nothing was heard before, `untold` says that there is something to tell: else a
        page would have the owner hand on himself what a session may be at work on."""
        if "launcher" in report:
            self._launcher = report["launcher"]
            if self._launcher and "talk" in self._launcher:  # every page of the site gets the topic: that there is such a thing, and no word of it
                self._launcher = {**self._launcher, "talk": True}
            if self._launcher:
                self._launcher = {name: value for name, value in self._launcher.items() if name != "notices"}
        elif self._launcher == {}:
            self._launcher = {"untold": True} if untold else {}
        elif self._launcher is not None and self._launcher.get("answers"):
            self._launcher = {**self._launcher, "answers": False, "since": _utc(self.now())}
        if self._launcher != {}:
            self.publish("launcher", self._launcher)

    def next(self, report, untold=False):
        """Store the results of `report`, then give the commands that have none: at once, or as soon as one comes.

        The verifier asks again only once it has given the last request up. That one may still be here, waiting for its turn
        while others are written to a slow disk, and what it says is no longer so: it changes nothing, and is refused, so that
        whoever does listen to it still says its results again. `untold`: see `_launcher_said`."""
        def current():
            if mine != self._asked:
                raise Refused(503, "the verifier has asked again since", why="overtaken")

        with self._numbers:
            mine = self._asked = self._asked + 1
        with self._order:  # else an older one could be heard after a newer one
            with self._cond:
                # One that has stopped and cannot read its keys names none: those it named last still count here.
                keys = report["keys"] or (self._mac.get("keys", []) if report["halt"] is not None else [])
            current()
            self.presence.heard({"state": "on", "keys": keys, "halt": report["halt"]})
            self._launcher_said(report, untold)
        with self._cond:
            current()
            self._usable()
            self._held = report["held"]
            launcher = report.get("launcher") or {}
            talk, notices = launcher.get("talk", []), launcher.get("notices")
            if notices:
                self._notices = {name: value for name, value in notices.items() if name != "list"}
            if report["results"] or talk or notices and notices["list"]:
                self._store(report["results"], "launcher" in report, talk, notices["list"] if notices else ())
            self._look()  # another server may have taken a command while this one takes over from it, or the reverse
            if report["halt"] is not None:
                return self._hold(lambda: False, report["wait"])
            return self._hold(lambda: self._waiting > 0, report["wait"])

    def _hold(self, due, timeout):
        def over():
            return self._closed or self._db is None or due()

        if not over() and timeout > 0:
            if self.wait_hook:
                self.wait_hook()
            self.waiter(self._cond, over, timeout)
        if self._closed or not due():
            return []
        self._usable()
        try:
            # The withdrawals before all else, and so each before the command it takes back: whichever of the two reaches the
            # Mac first counts, and after a night in which both waited here the command would always win.
            found = self._db.execute("SELECT command, assertion, brief FROM commands WHERE status IS NULL "
                                     "ORDER BY withdraws DESC, seq LIMIT ?", (BATCH,)).fetchall()
        except sqlite3.Error as e:
            self._undo(e)
        return [{"command": command, **({"assertion": json.loads(assertion)} if assertion is not None else {}),
                 **({"brief": brief} if brief is not None else {})} for command, assertion, brief in found]

    def _store(self, results, told, talk=(), notices=()):
        """What became of commands, what sessions answered to them (`talk`), and what they sent one another. A command that is not here is left out: its page
        will send it again and be told. How far one is stands while its status does and a report says nothing of the launcher
        (not `told`): that one cannot say it."""
        done = []
        with self._change() as db:
            for one in results:
                more = {name: one[name] for name in ("of", "stage") if name in one}
                new = one["status"], one.get("reason"), one.get("answer"), json.dumps(more, sort_keys=True) if more else None
                row = db.execute("SELECT number, status, reason, answer, more FROM commands WHERE digest = ?", (one["digest"],)).fetchone()
                if row is not None and not told and not more and row[1] == one["status"]:
                    new = *new[:3], row[4]
                if row is not None and row[1:] != new:
                    db.execute(f"UPDATE commands SET status = ?, reason = ?, answer = ?, more = ?, changed = {CHANGED} WHERE digest = ?",
                               (*new, one["digest"]))
                    stage = more.get("stage", {})
                    done.append(f"commands: {row[0]} {' '.join(filter(None, (*new[:2], stage.get('at'), stage.get('reason'))))}")
            for one in talk:
                known = db.execute(f"UPDATE commands SET changed = {CHANGED} WHERE number = ? AND number NOT IN (SELECT number FROM replies)", (one["number"],))
                if known.rowcount:
                    db.execute("INSERT INTO replies (number, text) VALUES (?, ?)", (one["number"], one["text"]))
                    done.append(f"commands: {one['number']} has an answer")
            if done:
                db.execute("DELETE FROM commands WHERE status IS NOT NULL AND seq NOT IN "
                           "(SELECT seq FROM commands WHERE status IS NOT NULL ORDER BY seq DESC LIMIT ?)", (KEEP,))
                db.execute("DELETE FROM replies WHERE number NOT IN (SELECT number FROM commands)")
            for one in notices:
                row = db.execute("SELECT rev, text FROM notices WHERE number = ?", (one["number"],)).fetchone()
                text = one.get("text") or (row and row[1])
                # Without its text it is one that was driven out, or of a volume that was lost.
                if text is None or row is not None and row[0] >= one["rev"]:
                    continue
                db.execute("INSERT OR REPLACE INTO notices (number, source, rev, changed, text, body) VALUES (?, ?, ?, (SELECT coalesce(max(changed), 0) + 1 FROM notices), ?, ?)",
                           (one["number"], one["from"]["task"], one["rev"], text, json.dumps({name: value for name, value in one.items() if name != "text"})))
                db.execute("DELETE FROM notices WHERE source = ? AND number NOT IN (SELECT number FROM notices WHERE source = ? ORDER BY number DESC LIMIT ?)",
                           (one["from"]["task"], one["from"]["task"], KEEP_OF_ONE))
                db.execute("DELETE FROM notices WHERE number NOT IN (SELECT number FROM notices ORDER BY number DESC LIMIT ?)", (KEEP_NOTICES,))
                done.append(f"commands: {one['number']} {one['from']['task']} to {one['to']['task']}: {'acked' if 'ack' in one else one['state']}")
        for line in done:
            self.log(line)

    # the file (all of it under _cond)

    @staticmethod
    def _count(db):
        return db.execute("SELECT count(*) FROM commands WHERE status IS NULL").fetchone()[0]

    def _look(self):
        """Read what the topic says, and tell it."""
        try:
            self._waiting = self._count(self._db)
            self._recent = [list(row) for row in self._db.execute(
                "SELECT number, status, changed FROM commands ORDER BY changed DESC, seq DESC LIMIT ?", (RECENT,))]
            self._noticed = self._db.execute("SELECT coalesce(max(changed), 0) FROM notices").fetchone()[0]
        except sqlite3.Error as e:
            self._undo(e)
        self._tell()

    @contextlib.contextmanager
    def _change(self):
        try:
            self._db.execute("BEGIN IMMEDIATE")
            yield self._db
            self._db.execute("COMMIT")
        except BaseException as e:
            self._undo(e)
        self._look()

    def _usable(self):
        if self._closed:
            raise Refused(503, "the server is stopping")
        if self._db is None and self.clock() >= self._again:
            self._open()
        if self._db is None:
            raise Refused(503, UNUSABLE, why="unusable")

    def _open(self):
        try:
            self._db = self._connect()
        except (sqlite3.Error, UnicodeDecodeError, _Unfit) as e:  # the second of a message that quotes the file
            self._release()
            self.log(f"commands: {UNUSABLE} and stays as it is ({_name(e)})")
        else:
            with contextlib.suppress(Refused):  # then it is not open, and is tried again
                self._look()

    def _connect(self):
        db = sqlite3.connect(self.path, timeout=BUSY, isolation_level=None, check_same_thread=False)
        try:
            mode = db.execute("PRAGMA journal_mode = TRUNCATE").fetchone()[0]
            db.execute("PRAGMA synchronous = EXTRA")
            tables = "SELECT 1 FROM sqlite_master LIMIT 1"
            if not db.execute(tables).fetchone():
                db.execute("BEGIN IMMEDIATE")
                if not db.execute(tables).fetchone():  # another server that starts too may have made them just now
                    for statement in SCHEMA.split(";"):
                        db.execute(statement)
                db.execute("COMMIT")
            if (mode != "truncate" or db.execute("PRAGMA synchronous").fetchone()[0] != 3  # 3: EXTRA
                    or db.execute("PRAGMA user_version").fetchone()[0] != VERSION
                    or db.execute("PRAGMA integrity_check(1)").fetchone()[0] != "ok"):
                raise _Unfit
            if not self._has_more(db):
                db.execute("BEGIN IMMEDIATE")
                if not self._has_more(db):
                    db.execute(MORE)
                db.execute("COMMIT")
            db.execute(REPLIES)
            db.execute(NOTICES_TABLE)
            db.execute(PHONES_TABLE)
        except BaseException:
            db.close()
            raise
        return db

    @staticmethod
    def _has_more(db):
        return "more" in {column[1] for column in db.execute("PRAGMA table_info(commands)")}

    def _release(self):
        db, self._db = self._db, None
        self._again = self.clock() + RETRY
        if db is not None:
            with contextlib.suppress(sqlite3.Error):
                db.close()
        self._tell()

    def _undo(self, e):
        """After an error: no transaction stays open, and SQLite's own errors become a refusal. The connection is kept
        only when the disk is full or another server holds the file; otherwise the file is opened, and so checked, again."""
        kept = getattr(e, "sqlite_errorcode", 0) & 0xFF in (sqlite3.SQLITE_FULL, sqlite3.SQLITE_BUSY)
        broken = isinstance(e, sqlite3.Error) and not kept
        try:
            if self._db.in_transaction:
                self._db.execute("ROLLBACK")
        except sqlite3.Error:
            broken = True
        if broken:
            self._release()
            self._cond.notify_all()
        if not isinstance(e, sqlite3.Error):
            raise e
        self.log(f"commands: the file failed ({_name(e)})")
        if getattr(e, "sqlite_errorcode", 0) & 0xFF == sqlite3.SQLITE_FULL:
            raise Refused(507, "the command cannot be kept: the disk is full") from None
        raise Refused(503, UNUSABLE, why="unusable") from None


def _name(e):
    return getattr(e, "sqlite_errorname", None) or type(e).__name__


class Questions:
    """The questions that wait for the owner, as this server's ledger has them: of each open decision the event that
    asked it, or corrected it, last. The four things an answer's digest is made of (atlas/shared/command/digest.ts), and
    nothing else. None while the ledger cannot be read. A decision imported without its question is not among them."""

    def __init__(self, ledger, log=None):
        self.ledger = ledger
        self.log = log or (lambda line: None)
        self._asked = {}  # seq -> the question: an event never changes

    def __call__(self):
        if self.ledger is None:
            return None
        try:
            asked = {seq: self._asked[seq] if seq in self._asked else self._read(seq, decision)
                     for decision, seq in self.ledger.open_decisions().items()}
        except Exception as e:  # the store, or a broken ledger: the rest of the page does without
            self.log(f"commands: the open questions cannot be read ({type(e).__name__})")
            return None
        self._asked = asked
        return [question for _, question in sorted(asked.items()) if question]

    def _read(self, seq, decision):
        event, = self.ledger.events_after(seq - 1, 1)
        if event["type"] != "decision.open" or event["subject"] != decision:
            return {}
        payload = event["payload"]
        return {"decision": decision, "question": payload["question"], "options": payload["options"], "earlier": payload.get("earlier", [])}


def sent_by_page(request, origins, most):
    """The body of a request that a page of this site has sent, which a page of another one cannot."""
    if request.headers.get("Content-Type", "").partition(";")[0].strip().lower() != "application/json":
        raise Refused(415, "the body is JSON")
    if request.headers.get("Origin") not in origins:
        raise Refused(403, "the request is not from a page of this site")
    return request.rfile.read(body_length(request.headers, most))


class PagesPath:
    """GET and POST /api/commands on the pages port, behind the login; the first path there that stores anything. The
    login says who may look, not who may command: that is the signature's alone. What is asked of a POST beyond the
    login keeps other sites from filling the queue with the owner's cookie. A browser says in `Origin` which page
    sends it, and asks this server first (OPTIONS, which it refuses) before it sends JSON to it from another site."""

    def __init__(self, commands, origins, questions, log):
        self.commands = commands
        self.origins = origins
        self.questions = questions
        self.log = log

    def answer(self, request):
        """Answer `request`, a request handler of the server that has seen the login."""
        try:
            if request.command == "POST":
                new, row = self._post(request)
                return request.json(201 if new else 200, row)
            value = self.commands.read()
        except (ConnectionError, TimeoutError):
            raise
        except Exception as e:
            code, value, headers = failure(e, "commands", self.log)
            return request.json(code, {**value, **getattr(e, "more", {})}, headers, close=True)
        request.json(200, {**value, "questions": self.questions()})

    def _post(self, request):
        return self.commands.submit(*parse_command(sent_by_page(request, self.origins, MAX_BODY)))


class UploadPath:
    """POST /api/commands/next on the upload port, with a token of its own. It is no contact for the topic `mac`: that
    says whether the agent and the pusher reach the server, and the verifier runs apart from them."""

    name = "commands"  # in the log

    def __init__(self, commands, token, log):
        self.commands = commands
        self.expected = f"Bearer {token}".encode()
        self.log = log

    def answer(self, request):
        """Answer `request`, a request handler of the server, on this path."""
        if request.command != "POST":
            return request.json(405, {"error": "method not allowed"}, {"Allow": "POST"}, close=True)
        sent = request.headers.get("Authorization", "").encode("utf-8", "surrogateescape")
        if not hmac.compare_digest(sent, self.expected):
            return request.json(401, {"error": "a valid token is required"}, {"WWW-Authenticate": "Bearer"}, close=True)
        code, headers = 200, {}
        try:
            value = self._next(request)
        except (ConnectionError, TimeoutError):
            raise
        except Exception as e:
            code, value, headers = failure(e, self.name, self.log)
            value |= getattr(e, "more", {})
        try:
            request.json(code, value, headers, close=code != 200 or self.commands.closed)
        except ConnectionError:
            request.close_connection = True  # it left while it waited, and will ask again

    def _next(self, request):
        report = parse_report(request.rfile.read(body_length(request.headers, MAX_REPORT)))
        return {"commands": self.commands.next(report, request.headers.get(UNTOLD) == "launcher")}


class Service:
    """The commands of a server: the queue and what its two paths need."""

    def __init__(self, commands, token, origins, ledger, log):
        self.commands = commands
        self.pages = PagesPath(commands, origins, Questions(ledger, log), log)
        self.upload = UploadPath(commands, token, log)
        self.describe, self.close = commands.describe, commands.close


def origins_of(token, origins, tokens):
    """The options of `serve`: the site's origins, or None without a token. `tokens`: the server's others, which this one
    must differ from: each opens its own paths, and whoever has this one says what became of a command."""
    if token is None:
        if origins is not None:
            raise SystemExit("--site-origins needs --commands-token-file")
        return None
    if token in tokens:
        raise SystemExit("the commands' token must differ from the upload token, the ledger token and the hooks secret")
    given = tuple((origins or "").split(","))
    if not all(ORIGIN.fullmatch(one) for one in given):
        raise SystemExit("--commands-token-file needs --site-origins, the site's origins (https://host) with commas between them")
    return given


def open_commands(data, token, origins, ledger, publish, log):
    quiet = Quiet(log)
    return Service(Commands(Path(data) / FILE, publish, quiet), token, origins, ledger, quiet)
