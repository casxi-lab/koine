"""What each source says, as the report has it (atlas_server/sessions.py, `PARTS`): every value is taken by its name and
nothing is passed on whole, so that what a source adds one day stays here.

Read are the answer of `claude agents --json`, documented for scripts; two keys of a session's own file; the weekly
usage in claude-usage's database, which belongs to another project and may change; the answer of `heavy.sh --status
--json`. No conversation is read.
"""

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
LOCKED = 1  # seconds to wait while another process writes to claude-usage's database
OLD = 900  # seconds after which a reading of the usage says nothing of now; claude-usage reads every 5 minutes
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


def sessions(text, account, directory, seen, mask, now):
    """(the sessions in the answer of `claude agents --json`; what to give as `seen` the next time: by session its
    state, since when it is in it and whether its file says when; whether some could not be made out: without an id they
    are left out, and a process whose status is not known is `none`). Raises one of ODD when the answer is no list, or none
    of its entries is a session: an account of which nothing was understood has not been read."""
    listed = json.loads(text)
    if not isinstance(listed, list):
        raise ValueError("not a list")
    found, states, partly = {}, {}, False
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
        name = given.get("name")
        name = mask(name, 80).strip() if isinstance(name, str) else ""
        found[ident[:8]] = {"id": ident[:8], "account": account, "name": name or UNNAMED, "kind": kind,
                            "status": status, "state": state, "waitingFor": waits, "since": since, "link": link}
    if listed and not found:
        raise ValueError("no entry is a session")
    return [found[key] for key in sorted(found)], states, partly


def no_usage(why):
    return {"week": None, "resets": None, "usageAt": None, "usageWhy": why}


def usage(file, accounts, now):
    """The weekly usage of each of `accounts` (the names of their directories). Raises sqlite3.Error when the database
    cannot be read or has no such table or column."""
    asked = "SELECT live_at, live_status FROM accounts WHERE account = ? AND product = 'claude'"
    stored = "SELECT payload FROM snapshots WHERE account = ? ORDER BY fetched_at DESC LIMIT 1"
    uri = f"{Path(file).absolute().as_uri()}?mode=ro"
    with contextlib.closing(sqlite3.connect(uri, uri=True, timeout=LOCKED)) as db:
        rows = {account: [db.execute(query, (account,)).fetchone() for query in (asked, stored)]
                for account in accounts}
    return {account: _week(*found, now) for account, found in rows.items()}


def _week(row, reading, now):
    """`row`: when and with what outcome claude-usage last asked. It stores an answer that is the same as before only
    once an hour, so the last one stored (`reading`) is as of `row` while the outcome is ok."""
    if row is None or None in row:
        return no_usage("none")
    asked, outcome = row
    if outcome != "ok":
        return no_usage("expired" if outcome == "expired" else "unreadable")
    if reading is None:
        return no_usage("none")
    try:
        if now - asked / 1000 > OLD:
            return no_usage("old")
        window = json.loads(reading[0])["seven_day"]
        used = window.get("utilization_precise")
        used = window["utilization"] if used is None else used
        resets = window["resets_at"]
        if resets is not None:  # it varies by less than a second, around the full minute, from one answer to the next
            resets = utc((datetime.fromisoformat(resets) - EPOCH).total_seconds() + 30, rules.MINUTE)
        value = {"week": round(used, 1), "resets": resets,
                 "usageAt": utc(asked / 1000), "usageWhy": None}
        rules.check("account", {"name": "账号 1", "read": "ok", **value})
    except ODD:
        return no_usage("unreadable")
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
