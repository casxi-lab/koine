"""The sessions of Claude Code on this Mac: finds one by its title in every account, and hands it a message.

Claude Code has no command that sends a message; its sessions have a tool for that. So a session of one turn is begun that
has this tool and no other, no settings, no skills and no servers, and a hook that puts in the recipient and the text
(relay_hook.py). What that session says of it is not believed. The receipt is in the recipient's own transcript: one line
when the message is taken in, also while the session is at work, and another when the session reads it. What was only
taken in is lost when the session ends, also for one that is resumed.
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
SEEN = 5  # seconds for the recipient to take it in, after that
WAIT = 20  # and to read it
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
    # `read`; `taken-in`; `failed`: it was not sent; `unknown`: it may have been, and the transcript has nothing of it
    state: str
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


def _listed(config, directory, run):
    """What `claude agents --json` says of the sessions of an account; None when it does not."""
    try:
        done = run([config.claude, "agents", "--json"], ANSWER, cwd="/", env=environment(directory))
        listed = json.loads(done.stdout) if done.returncode == 0 else None
    except (OSError, subprocess.SubprocessError, ValueError):
        return None
    return listed if isinstance(listed, list) and all(isinstance(one, dict) for one in listed) else None


def titled(config, title, run=run_in_group):
    """(the sessions with this title that run, the neutral names of the accounts that could not be asked)."""
    def ask(account):
        name, directory = account
        listed = _listed(config, directory, run)
        return name, None if listed is None else [
            Found(name, directory, one["pid"], one["sessionId"]) for one in listed
            if one.get("name") == title and type(one.get("pid")) is int and type(one.get("sessionId")) is str]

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


def receipt(found, mark, at=0):
    """`read`, `taken-in` or None: what the transcript, from byte `at` on, says of the message with this mark. Of the
    transcript nothing else is looked at or kept."""
    file, said = transcript(found), None
    if file is None:
        return None
    with open(file, "rb") as f:
        f.seek(at)
        for line in f:
            if mark.encode() not in line:
                continue
            try:
                given = json.loads(line)
                kind = given["type"]
                if kind == "user" and _message(given["message"]["content"], mark):
                    return "read"
                if kind == "attachment" and _message(given["attachment"]["prompt"], mark):  # read while it was at work
                    return "read"
                if kind == "queue-operation" and given["operation"] == "enqueue" and _message(given["content"], mark):
                    said = "taken-in"
            except (ValueError, TypeError, KeyError, AttributeError):
                continue
    return said


def _message(text, mark):
    """Whether it is a message of another session, and not the output of a command that names the mark."""
    return isinstance(text, str) and "<cross-session-message " in text and mark in text


def status(config, found, run=run_in_group):
    """What a session does, as its Claude Code has it (`busy`, `waiting`, `idle`); `ended`, also when it was resumed since,
    as another process; None when that cannot be read."""
    listed = _listed(config, found.directory, run)
    if listed is None:
        return None
    return next((one.get("status") for one in listed
                 if one.get("sessionId") == found.session and one.get("pid") == found.pid), "ended")


def carry(config, found, text, mark, sender, run=run_in_group, sleep=time.sleep, clock=time.monotonic):
    at = size(found)
    with tempfile.TemporaryDirectory(prefix="agy-session-") as folder:
        folder = Path(folder)
        message, empty = folder / "message.json", folder / "empty"
        empty.mkdir()
        message.write_text(json.dumps({"to": f"uds:{SOCKETS}/{found.pid}.sock", "message": text}), encoding="utf-8")
        hook = shlex.join([sys.executable, "-I", str(Path(__file__).with_name("relay_hook.py")), str(message)])
        settings = {"hooks": {"PreToolUse": [{"matcher": "*", "hooks": [
            {"type": "command", "command": hook, "timeout": 10}]}]}}
        # By its name the recipient sees from whom the message is.
        args = [config.claude, "-p", "--name", f"转发：{sender}", "--model", MODEL, "--tools", "SendMessage", "--strict-mcp-config",
                "--setting-sources", "", "--settings", json.dumps(settings), "--no-session-persistence",
                "--disable-slash-commands", "--permission-prompts", "none", "--output-format", "stream-json", "--verbose",
                "--system-prompt", "You carry one message with your one tool, SendMessage.", ASKED]
        try:
            done = run(args, CARRY, cwd=str(empty), env=environment(found.directory))
            sent, why = _answers(done.stdout)
            why = why or (f"the session that carries it ended with {done.returncode} and sent nothing: is its account at a "
                          "limit?")
        except subprocess.TimeoutExpired as e:
            sent, why = _answers(e.stdout or "")
            why = why or f"the session that carries it did not end in {CARRY} seconds"
        except OSError as e:
            return Carried("failed", f"Claude Code cannot be started ({type(e).__name__})", at)
        if sent is None and message.exists():
            sent = False  # the hook has not given it out
    begun = clock()
    while (said := receipt(found, mark, at)) != "read":
        if clock() >= begun + (WAIT if said else 1 if sent is False else SEEN):
            break
        sleep(0.2)
    return Carried(said or ("failed" if sent is False else "unknown"), why if sent is False and not said else "", at)


def _answers(stream):
    """(whether the tool said that it sent, None when it said nothing; why not) in the output of the session that carries a
    message."""
    calls, sent, why = set(), None, ""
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
                        sent = sent or False
                    why = "" if sent else "the tool that sends says no"
        except (ValueError, TypeError, KeyError, AttributeError):
            continue
    return sent, why


def own_title(environ, config, run=run_in_group):
    """The title of the session of Claude Code that runs this; None when it is none, or cannot be read."""
    ident, directory = environ.get("CLAUDE_CODE_SESSION_ID"), environ.get("CLAUDE_CONFIG_DIR", str(Path.home() / ".claude"))
    listed = _listed(config, directory, run) if ident else None
    title = next((one.get("name") for one in listed or () if one.get("sessionId") == ident), None)
    return " ".join(title.split())[:80] if isinstance(title, str) else None
