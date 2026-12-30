"""The sessions of Claude Code on this Mac: finds one by its title in every account, and hands it a message.

Claude Code has no command that sends a message; its sessions have a tool for that. So a session of one turn is begun that
has this tool and no other, no settings, no skills and no servers, and a hook that puts in the recipient and the text
(relay_hook.py). What that session says of it is not believed. The receipt is the line that the recipient's Claude Code
writes into the recipient's own transcript when it takes a message in, also while it is at work.
"""

import concurrent.futures
import json
import os
import shlex
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import NamedTuple

from atlas_pusher.pusher import run_in_group

ANSWER = 15  # seconds an account's command is given
CARRY = 90  # seconds the session that carries a message is given
SEEN = 10  # seconds for the recipient to take it in, after that
SOCKETS = "/tmp/cc-socks"
MODEL = "haiku"
ASKED = ('Call SendMessage once, with to = "nobody" and message = "-". Both are replaced on the way. '
         "Then answer with the one word: done.")


class Found(NamedTuple):
    account: str  # its neutral name, `账号 1`
    directory: str
    pid: int
    session: str


class Carried(NamedTuple):
    state: str  # `taken-in`, `sent` (the tool says so, the transcript does not) or `failed`
    why: str
    at: int  # where in the transcript to begin to look


def environment(directory):
    """That of a session of the account, without what is there of another session: the App hands on to its shells
    the environment it was started with, and that may have been a session's."""
    env = {key: value for key, value in os.environ.items()
           if not key.startswith(("CLAUDE", "ANTHROPIC", "ANTIGRAVITY"))}
    if Path(directory) != Path.home() / ".claude":
        env["CLAUDE_CONFIG_DIR"] = directory
    return env


def titled(config, title, run=run_in_group):
    """(the sessions with this title that run, the neutral names of the accounts that could not be asked)."""
    def ask(account):
        name, directory = account
        try:
            done = run([config.claude, "agents", "--json"], ANSWER, cwd="/", env=environment(directory))
            if done.returncode != 0:
                return name, None
            return name, [Found(name, directory, one["pid"], one["sessionId"]) for one in json.loads(done.stdout)
                          if one.get("name") == title and type(one.get("pid")) is int]
        except (OSError, subprocess.SubprocessError, ValueError, TypeError, KeyError, AttributeError):
            return name, None

    with concurrent.futures.ThreadPoolExecutor(len(config.accounts)) as pool:
        said = [*pool.map(ask, config.accounts.items())]
    return [one for _, found in said for one in found or ()], [name for name, found in said if found is None]


def transcript(found):
    """The file with the session's transcript; None when there is none."""
    files = [*Path(found.directory, "projects").glob(f"*/{found.session}.jsonl")]
    return max(files, key=lambda file: file.stat().st_mtime_ns, default=None)


def size(found):
    file = transcript(found)
    return file.stat().st_size if file else 0


def taken_in(found, mark, at=0):
    """Whether the transcript, from byte `at` on, says that the session has taken in the message with this mark. Of the
    transcript nothing else is looked at or kept."""
    file = transcript(found)
    if file is None:
        return False
    with open(file, "rb") as f:
        f.seek(at)
        for line in f:
            if mark.encode() not in line:
                continue
            try:
                given = json.loads(line)
                text = given.get("content") if given["type"] == "queue-operation" else given["message"]["content"]
                if (given["type"] == "user" or given.get("operation") == "enqueue") and _message(text, mark):
                    return True
            except (ValueError, TypeError, KeyError, AttributeError):
                continue
    return False


def _message(text, mark):
    """Whether it is a message of another session, and not the output of a command that names the mark."""
    return isinstance(text, str) and "<cross-session-message " in text and mark in text


def carry(config, found, text, mark, run=run_in_group, sleep=time.sleep, clock=time.monotonic):
    at = size(found)
    with tempfile.TemporaryDirectory(prefix="agy-session-") as folder:
        folder = Path(folder)
        message, empty = folder / "message.json", folder / "empty"
        empty.mkdir()
        message.write_text(json.dumps({"to": f"uds:{SOCKETS}/{found.pid}.sock", "message": text}), encoding="utf-8")
        hook = shlex.join([sys.executable, "-I", str(Path(__file__).with_name("relay_hook.py")), str(message)])
        settings = {"hooks": {"PreToolUse": [{"matcher": "*", "hooks": [
            {"type": "command", "command": hook, "timeout": 10}]}]}}
        args = [config.claude, "-p", "--model", MODEL, "--tools", "SendMessage", "--allowedTools", "SendMessage",
                "--strict-mcp-config", "--setting-sources", "", "--settings", json.dumps(settings),
                "--no-session-persistence", "--disable-slash-commands", "--permission-prompts", "none",
                "--output-format", "stream-json", "--verbose", "--system-prompt",
                "You carry one message with your one tool, SendMessage.", ASKED]
        try:
            done = run(args, CARRY, cwd=str(empty), env=environment(found.directory))
            sent, why = _answers(done.stdout)
            why = why or f"the session that carries it ended with {done.returncode} and sent nothing"
        except subprocess.TimeoutExpired as e:
            sent, why = _answers(e.stdout or "")
            why = why or f"the session that carries it did not end in {CARRY} seconds"
        except OSError as e:
            return Carried("failed", f"Claude Code cannot be started ({type(e).__name__})", at)
    until = clock() + (SEEN if sent else 1)
    while not (seen := taken_in(found, mark, at)) and clock() < until:
        sleep(0.2)
    return Carried("taken-in" if seen else "sent" if sent else "failed", "" if seen or sent else why, at)


def _answers(stream):
    """(whether the tool said that it sent, what it said when not) in the output of the session that carries a message."""
    calls, sent, why = set(), False, ""
    for line in stream.splitlines():
        try:
            for part in json.loads(line)["message"]["content"]:
                if part["type"] == "tool_use" and part["name"] == "SendMessage":
                    calls.add(part["id"])
                elif part["type"] == "tool_result" and part["tool_use_id"] in calls:
                    said = part["content"]
                    said = said if isinstance(said, str) else "".join(one.get("text", "") for one in said)
                    try:
                        sent = sent or json.loads(said)["success"] is True
                    except (ValueError, TypeError, KeyError):
                        pass
                    why = "" if sent else "the tool that sends says no"
        except (ValueError, TypeError, KeyError, AttributeError):
            continue
    return sent, why


def own_title(environ, config, run=run_in_group):
    """The title of the session of Claude Code that runs this; None when it is none, or cannot be read."""
    ident, directory = environ.get("CLAUDE_CODE_SESSION_ID"), environ.get("CLAUDE_CONFIG_DIR", str(Path.home() / ".claude"))
    if not ident:
        return None
    try:
        done = run([config().claude, "agents", "--json"], ANSWER, cwd="/", env=environment(directory))
        return next((one.get("name") for one in json.loads(done.stdout) if one.get("sessionId") == ident), None)
    except (OSError, subprocess.SubprocessError, ValueError, TypeError, AttributeError):
        return None
