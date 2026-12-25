"""The questions sessions ask with the tool AskUserQuestion, from the files its hook leaves (../hooks/ask-hook.sh).
Such a file holds the whole input of the hook, which has paths in it: it stays on this Mac, and only the session's id
and the questions are taken from it. A file is removed once its question no longer stands. No answer is read."""

import contextlib
import json
import os
from pathlib import Path

from atlas_server import sessions as rules

from . import sources

FOLDER = "asked"  # in the collector's state directory; the hook writes nowhere else
SETTLE = 3  # seconds after a question within which its session may not be said to wait yet
LATE = 15  # seconds after a question within which the wait for its answer begins; a later one is for something else
LEFT = 60  # seconds after which a file the hook did not finish is removed
MOST = 20
SIZE = 128 << 10  # of all questions together, so that the report stays under the server's limit


def question(text, at, mask):
    """The report's question of the hook's input `text`. Raises one of sources.ODD when it is none."""
    given = json.loads(text)
    value = {
        "session": given["session_id"][:8], "at": sources.utc(at),
        "items": [{
            "question": mask(q["question"], 2000, lines=True),
            "multi": q.get("multiSelect") is True,
            "options": [{"label": mask(o["label"], 200),
                         "description": mask(o.get("description") or "", 1000, lines=True)} for o in q["options"]],
        } for q in given["tool_input"]["questions"]]}
    rules.check("question", value)
    return value


def standing(state, accounts, mask, now, keep=False):
    """(the questions whose sessions wait now, the longest first; why some are not among them, or None). `accounts`: the
    collector's. The files of the others are removed, unless `keep`."""
    def remove(path):
        if not keep:
            with contextlib.suppress(OSError):
                path.unlink()

    files, odd, found = [], None, {}
    with contextlib.suppress(OSError):  # the directory is not there
        for path in Path(state, FOLDER).iterdir():
            with contextlib.suppress(OSError):  # gone since
                files.append((path.stat().st_mtime, path))
    waiting = {s["id"] for a in accounts for s in a.sessions or () if s["status"] == "waiting"}
    for at, path in sorted(files, reverse=True):
        if not path.name.startswith("asked."):  # the hook writes it at this moment, or was cut off
            if now - at > LEFT:
                remove(path)
            continue
        try:
            asked = question(path.read_bytes(), at, mask)
        except sources.ODD:
            odd = "a file of the hook holds no question"
            remove(path)
            continue
        session = asked["session"]
        if session in found or _over(session, at, accounts):
            remove(path)
        elif session in waiting:
            found[session] = asked
    given, size = [], 0
    for asked in reversed(found.values()):
        size += len(json.dumps(asked, ensure_ascii=False).encode())
        if len(given) == MOST or size > SIZE:
            return given, "too many questions, the rest left out"
        given.append(asked)
    return given, odd


def _over(session, at, accounts):
    """Whether the session has been read since the question, and does not wait, or not for its answer. One that is in no
    account's list is over once all of them have been read."""
    seen = [(a, s) for a in accounts for s in a.sessions or () if s["id"] == session]
    if any(s["status"] == "waiting" for _, s in seen):
        began = [since for a, _ in seen for ident, (_, since, said) in a.seen.items() if said and ident[:8] == session]
        return bool(began) and min(began) > sources.utc(at + LATE)
    return all(a.sessions is not None and a.read_at >= at + SETTLE for a in ([a for a, _ in seen] or accounts))
