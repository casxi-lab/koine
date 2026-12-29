"""What each source says, as the report has it (atlas_server/sessions.py, `PARTS`): every value is taken by its name and
nothing is passed on whole, so that what a source adds one day stays here.

Read are the answer of `claude agents --json`, documented for scripts; two keys of a session's own file, and the pull
requests in the one Claude Code keeps of a session in the background; the weekly usage, of Claude Code and of Antigravity,
in claude-usage's database, which belongs to another project and may change; the answer of `heavy.sh --status --json`. No
conversation is read.
"""

import bisect
import contextlib
import glob
import json
import os
import re
import sqlite3
import time
from datetime import datetime, timezone
from pathlib import Path

from atlas_server import sessions as rules
from atlas_server.bundle import Refused

UNNAMED = "未命名"
WAITS = {"permission prompt": "permission", "input needed": "input", "sandbox request": "sandbox",
         "worker request": "worker", "dialog open": "dialog"}
FILE_KEYS = ("sessionId", "bridgeSessionId", "statusUpdatedAt")
JOB_KEYS = ("sessionId", "children", "kind", "href")
OWNER = "casxi-lab"  # whose repositories the projects' are
PULL = re.compile(r"https://github\.com/([\w.-]+)/([\w.-]+)/pull/([1-9][0-9]{0,6})", re.A)
LOCKED = 1  # seconds to wait while another process writes to claude-usage's database
OLD = 900  # seconds after which a reading of the usage says nothing of now; claude-usage reads every 5 minutes
HOUR = 3600_000  # this and the next in milliseconds, as claude-usage has its times
GAP = 90 * 60_000  # it stores a reading that says nothing new once an hour, so after this long there was none
IDLE = 167 * 3600  # seconds from a reading to the reset of a week of which nothing is used: 7 days, or it has begun
SIGNED_OUT = {"inactive": "signed-out", "signed_out": "signed-out", "app_closed": "closed"}
PLACE = re.compile(r"/(worktrees|artifacts|repos)/([^/]+)(?:/([a-z]+)-)?")
EPOCH = datetime(1970, 1, 1, tzinfo=timezone.utc)
# What an answer of another shape, or a file that cannot be read, raises here.
ODD = (Refused, ValueError, TypeError, KeyError, AttributeError, OverflowError, RecursionError, OSError)


def utc(seconds, form=rules.SECOND):
    return time.strftime(form, time.gmtime(seconds))


def stamps(directory):
    """When the files changed that Claude Code writes as the state of an account's sessions changes; none is opened."""
    found = {}
    for pattern in ("sessions/*.json", "jobs/*/state.json"):
        for name in glob.glob(pattern, root_dir=directory):
            with contextlib.suppress(OSError):  # gone since
                found[name] = os.stat(os.path.join(directory, name)).st_mtime_ns
    return found


def session_file(directory, pid, ident, now):
    """(link, when the status last changed) by the file of the session `ident`, None for what it does not say. Its form
    is not documented and it holds a token as well, so nothing but FILE_KEYS is kept of it, not even here."""
    if type(pid) is not int:
        return None, None
    try:
        text = Path(directory, "sessions", f"{pid}.json").read_bytes()
        given = json.loads(text, object_pairs_hook=lambda pairs: {k: v for k, v in pairs if k in FILE_KEYS})
        if given["sessionId"] != ident:
            return None, None
    except ODD:
        return None, None
    link, changed = given.get("bridgeSessionId"), given.get("statusUpdatedAt")
    return (link if isinstance(link, str) and rules.LINK.fullmatch(link) else None,
            utc(changed / 1000) if type(changed) is int and 0 < changed / 1000 <= now else None)


def session_pulls(directory, ident):
    """(the pull requests a session has opened, as `krepi#189`, the newest PULLS of them, or None when there is none to
    tell of or that is not known; whether its file is there and as it should be). Claude Code keeps the file of each
    session in the background, and has none of one in a terminal. It lists them all, also those in repositories that are
    nobody's business here: these stay on this Mac, and nothing says that there were any. An empty list would, for it is
    null before the first. The file is not documented either, and has the session's prompt, its last words and its
    account's ids beside them: nothing but JOB_KEYS is kept of it, not even here. An entry that is not understood makes
    the whole not known, for a list without it would say too little."""
    try:
        text = Path(directory, "jobs", ident[:8], "state.json").read_bytes()
        given = json.loads(text, object_pairs_hook=lambda pairs: {k: v for k, v in pairs if k in JOB_KEYS})
        if given["sessionId"] != ident:
            return None, False
        if given["children"] is None:  # as it is before the first
            return None, True
        if not isinstance(given["children"], list):
            return None, False
        found = {}
        for child in given["children"]:
            where = PULL.fullmatch(child["href"])
            if child["kind"] != "pr" or where is None:
                return None, False
            owner, repo, number = where.groups()
            if owner.lower() == OWNER and repo.lower() in rules.PROJECTS:
                found[f"{repo.lower()}#{number}"] = True
    except ODD:
        return None, False
    return [*found][-rules.PULLS:] or None, True


def sessions(text, account, directory, seen, mask, now):
    """(the sessions in the answer of `claude agents --json`; what to give as `seen` the next time: by session its
    state, since when it is in it and whether its file says when; whether some could not be made out: without an id they
    are left out, and a process whose status is not known is `none`; whether the file with the pull requests of one in the
    background was not there or not understood). Raises one of ODD when the answer is no list, or none
    of its entries is a session: an account of which nothing was understood has not been read."""
    listed = json.loads(text)
    if not isinstance(listed, list):
        raise ValueError("not a list")
    found, states, partly, unread = {}, {}, False, False
    for given in listed:
        ident = given.get("sessionId") if isinstance(given, dict) else None
        if not isinstance(ident, str) or not rules.SESSION.fullmatch(ident[:8]):
            partly = True
            continue
        if ident[:8] in found:
            continue
        kind = "background" if given.get("kind") == "background" else "interactive"
        status = given.get("status") if given.get("status") in rules.STATUSES else "none"
        partly = partly or (status == "none" and given.get("pid") is not None)
        state = given.get("state") if kind == "background" and given.get("state") in rules.STATES else None
        waits = WAITS.get(str(given.get("waitingFor")), "other") if status == "waiting" else None
        link, said = session_file(directory, given.get("pid"), ident, now)
        # A wait is as old as the file says: one that follows another at once looks the same but for that.
        since = said
        if ident in seen and not (status == "waiting" and said):
            before, since, _ = seen[ident]
            if before != (status, state, waits):
                since = utc(now)
        states[ident] = (status, state, waits), since, said is not None
        pulls, whole = session_pulls(directory, ident)
        unread = unread or (kind == "background" and not whole)
        name = given.get("name")
        name = mask(name, 80).strip() if isinstance(name, str) else ""
        found[ident[:8]] = {"id": ident[:8], "account": account, "name": name or UNNAMED, "kind": kind,
                            "status": status, "state": state, "waitingFor": waits, "since": since, "link": link,
                            "pulls": pulls}
    if listed and not found:
        raise ValueError("no entry is a session")
    return [found[key] for key in sorted(found)], states, partly, unread


def no_usage(why, reading=None):
    """`reading`: the last one there is, (when, payload)."""
    used, at = None, None
    if reading is not None:
        with contextlib.suppress(*ODD):
            used, at = _percent(_claude(reading[1])[0]), utc(reading[0] / 1000)
    return {"week": None, "resets": None, "usageAt": None, "usageWhy": why, "lastWeek": used, "lastAt": at,
            "hours": None}


def no_quota(why):
    return {"at": None, "why": why, "lastAt": None, "groups": []}


def database(file):
    """claude-usage's database, open for reading only."""
    return contextlib.closing(sqlite3.connect(f"{Path(file).absolute().as_uri()}?mode=ro", uri=True, timeout=LOCKED))


def usage(file, accounts, antigravity, now):
    """What each of `accounts` (the names of their directories) and of `antigravity` (their keys in the database) has
    used of its week. Raises sqlite3.Error when the database cannot be read or has no such table or column."""
    asked = "SELECT live_at, live_status FROM accounts WHERE account = ? AND product = ?"
    # The readings since then and the one before them, by the table's own index.
    stored = """SELECT fetched_at, payload FROM snapshots WHERE account = :account AND fetched_at <= :now
                AND fetched_at >= coalesce((SELECT max(fetched_at) FROM snapshots
                                            WHERE account = :account AND fetched_at <= :since), 0) ORDER BY fetched_at"""
    found, end = {}, int(now * 1000)
    with database(file) as db:
        for product, names, said in (("claude", accounts, _week), ("antigravity", antigravity, _quota)):
            for account in names:
                row = db.execute(asked, (account, product)).fetchone()
                given = row is not None and row[1] == "ok" and type(row[0]) is int
                since = row[0] - (rules.HOURS - 1) * HOUR if given else end  # else the last one is enough
                found[account] = said(row, db.execute(
                    stored, {"account": account, "now": end, "since": since}).fetchall(), now)
    return found


def _claude(payload):
    """(how much of the week is used, when it is reset) in an answer of /usage."""
    week = json.loads(payload)["seven_day"]
    precise = week.get("utilization_precise")
    return week["utilization"] if precise is None else precise, week["resets_at"]


def _google(group, window):
    """The function that finds the same of a group of Antigravity's models in a reading of it, for one of its windows."""
    def find(payload):
        given = {g["id"]: g for g in json.loads(payload)["groups"]}[group][window]
        return given["utilization"], given.get("resets_at")
    return find


def _percent(used):
    """As the report has it: with one decimal, and what is under 0 is 0."""
    if type(used) not in (int, float) or not used <= 1000:  # nor is NaN
        raise ValueError("no percentage")
    return max(0, round(used, 1))


def _seconds(reset):
    return (datetime.fromisoformat(reset) - EPOCH).total_seconds()


def _reset(reset):
    """It varies by less than a second, around the full minute, from one answer to the next."""
    return None if reset is None else utc(_seconds(reset) + 30, rules.MINUTE)


def _as_of(stored, moment):
    """What the last reading says that was stored until then; None when there is none, or it is too long ago."""
    n = bisect.bisect_right(stored, moment, key=lambda one: one[0]) - 1
    return stored[n][1] if n >= 0 and moment - stored[n][0] < GAP else None


def _hours(stored, at, find):
    """The report's `hours`: what is used as of `at` and as of each hour of the 48 before it, None where that is not
    known."""
    points = []
    for back in reversed(range(rules.HOURS)):
        point = None
        with contextlib.suppress(*ODD):  # also when there is no reading
            point = _percent(find(_as_of(stored, at - back * HOUR))[0])
        points.append(point)
    return points


def _standing(row, stored, now, whys):
    """((when, payload) of the last reading there is, or None; why it says nothing of now, or None). `row`: when and with
    what outcome claude-usage last asked. It stores an answer that is the same as before only once an hour, so the last
    one stored is as of `row` while the outcome is ok."""
    asked, outcome = row or (None, None)
    last = stored[-1] if stored else None
    if outcome != "ok":
        return last, "none" if outcome is None else whys.get(outcome, "unreadable")
    if asked is None or last is None:
        return last, "none"
    if type(asked) is not int:
        return last, "unreadable"
    payload = _as_of(stored, asked)
    if payload is None:
        return last, "old"
    return (asked, payload), "old" if now - asked / 1000 > OLD else None


def _week(row, stored, now):
    reading, why = _standing(row, stored, now, {"expired": "expired"})
    if why is None:
        try:
            at, payload = reading
            used, resets = _claude(payload)
            value = {"week": _percent(used), "resets": _reset(resets), "usageAt": utc(at / 1000), "usageWhy": None,
                     "lastWeek": None, "lastAt": None, "hours": _hours(stored, at, _claude)}
            rules.check("account", {"name": "账号 1", "short": None, "read": "ok", **value})
            return value
        except ODD:
            why = "unreadable"
    return no_usage(why, reading)


def _quota(row, stored, now):
    """The two groups of Antigravity's models. The App says it of the account that is signed in only, so of another one, or
    while it is closed, the last reading is all there is. A group of which a reading does not say it is left out."""
    reading, why = _standing(row, stored, now, SIGNED_OUT)
    if reading is None:
        return no_quota(why)
    at, payload = reading
    groups = []
    for name in rules.GROUPS:
        with contextlib.suppress(*ODD):
            groups.append(_group(name, stored, at, payload, why is None))
    if not groups:
        return no_quota(why or "unreadable")
    at = utc(at / 1000)
    return {"at": at if why is None else None, "why": why, "lastAt": None if why is None else at, "groups": groups}


def _group(name, stored, at, payload, of_now):
    find = _google(name, "seven_day")
    used, resets = find(payload)
    value = {"id": name, "week": None, "resets": None, "five": None, "fiveResets": None, "lastWeek": None, "hours": None}
    if not of_now:
        return {**value, "lastWeek": _percent(used)}
    # While nothing is used the App gives as the reset the time that is a whole window ahead, or none: it is no reset.
    week = _percent(used)
    begun = week > 0 or (resets is not None and _seconds(resets) - at / 1000 < IDLE)
    value.update(week=week, resets=_reset(resets) if begun else None, hours=_hours(stored, at, find))
    rules.check("antigravity.group", value)
    with contextlib.suppress(*ODD):
        used, resets = _google(name, "five_hour")(payload)
        five = _percent(used)
        both = {**value, "five": five, "fiveResets": _reset(resets) if five > 0 else None}
        rules.check("antigravity.group", both)
        return both
    return value


def heavy(text):
    """(the report's `heavy`, the memory pressure) of the answer of `heavy.sh --status --json`. Raises one of ODD when
    it has another shape."""
    given = json.loads(text)
    memory = given["memory"]
    pressure = {"1": 1, "2": 2, "4": 4}.get(str(memory.get("pressure")))
    value = {
        "slots": given["slots"], "short": given["short_slots"],
        "held": [{"slot": h["slot"], "project": project(h["cmd"]), "since": h["since"]} for h in given["holders"]
                 if not str(h.get("state")).startswith("dead")],  # the next job removes it
        "queue": [{"project": project(q["cmd"]), "need": q["need"], "short": q["class"] == "short", "since": q["since"]}
                  for q in given["queue"]],
        "pressure": pressure, "swapMiB": memory.get("swap_used_mib")}
    rules.check("heavy", value)
    return value, pressure


def project(command):
    """Whose job it is, by the working directory that `command` begins with; None when that does not say."""
    place = PLACE.search(str(command).partition(": ")[0])
    if place is None:
        return None
    kind, repo, topic = place.groups()
    # The other projects work on koine too, in worktrees named after themselves.
    if kind == "worktrees" and repo == "koine" and topic in rules.PROJECTS:
        return topic
    return repo if repo in rules.PROJECTS else None
