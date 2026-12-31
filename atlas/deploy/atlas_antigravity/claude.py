"""The sessions of Claude Code on this Mac: finds one by its title in every account, and hands it a message; and has one
review.

Claude Code has no command that sends a message; its sessions have a tool for that. So a session of one turn is begun that
has this tool and no other, no settings, no skills and no servers, and a hook that puts in the recipient and the text
(relay_hook.py). What that session says of it is not believed. The receipt is in the recipient's own transcript: one line
when the message is taken in, also while the session is at work, and another when the session reads it. What was only
taken in is lost when the session ends, also for one that is resumed.
"""

import concurrent.futures
import contextlib
import functools
import json
import os
import re
import shlex
import signal
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from typing import NamedTuple

from atlas_pusher.pusher import kill_group, run_in_group

# Not the standard input of whoever runs this: `claude -p` would read it, and take it for a part of what it is asked.
run_alone = functools.partial(run_in_group, stdin=subprocess.DEVNULL)
ANSWER = 15  # seconds an account's command is given
CARRY = 90  # seconds the session that carries a message is given
SEEN = 5  # seconds for the recipient to take it in, after that
WAIT = 20  # and to read it
SOCKETS = "/tmp/cc-socks"
MODEL = "haiku"
ASKED = ('Call SendMessage once, with to = "nobody" and message = "-". Both are replaced on the way. '
         "Then answer with the one word: done.")
REVIEW = 3600  # seconds a review is given
GRACE = 10  # seconds it is given to end once it is told to
TOOLS = "Bash,Read,Glob,Grep,Skill"  # of a review: none that writes a file, begins an agent or writes to a session
# As it says that itself, seen with 2.1.358: "You've hit your weekly limit · resets …", "Not logged in · Please run /login".
LIMIT = re.compile(r"hit your .*limit|usage limit|out of (?:\w+ )?usage", re.I)
SIGNED_OUT = re.compile(r"not logged in|/login|login expired", re.I)
STAY = "不换账号，告诉协调你的项目会话"


class Found(NamedTuple):
    account: str  # its neutral name, `账号 1`
    directory: str
    pid: int
    session: str


class Carried(NamedTuple):
    sent: bool  # false only when it is certain that it was not
    why: str


class Reviewed(NamedTuple):
    report: str | None
    why: str  # there is none
    said: dict  # by Claude Code, of the whole session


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


def titled(config, title, run=run_alone):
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
    transcript nothing else is looked at or kept. It is read once its line is there, which is before the model answers."""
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


def head(mark):
    """How the message with this mark begins. By that alone it is known: a later one may well name the mark too."""
    return f"【消息 {mark}｜"


def _message(text, mark):
    """Whether the message with this mark is in the text, as another session's."""
    return isinstance(text, str) and bool(re.search(rf"<cross-session-message [^\n]*>\n{re.escape(head(mark))}", text))


def status(config, found, run=run_alone):
    """What a session does, as its Claude Code has it (`busy`, `waiting`, `idle`); `ended`, also when it was resumed since,
    as another process; None when that cannot be told, as when its process now has another session."""
    listed = _listed(config, found.directory, run)
    if listed is None:
        return None
    for one in listed:
        if one.get("pid") == found.pid:
            return one.get("status") if one.get("sessionId") == found.session else None
    return "ended" if not listed or any(type(one.get("pid")) is int for one in listed) else None


def carry(config, found, text, sender, run=run_alone):
    """Have a session of one turn hand over the text."""
    try:
        with tempfile.TemporaryDirectory(prefix="agy-session-", ignore_cleanup_errors=True) as folder:
            folder = Path(folder)
            message, empty = folder / "message.json", folder / "empty"
            empty.mkdir()
            message.write_text(json.dumps({"to": f"uds:{SOCKETS}/{found.pid}.sock", "message": text}), encoding="utf-8")
            hook = shlex.join([sys.executable, "-I", str(Path(__file__).with_name("relay_hook.py")), str(message)])
            settings = {"hooks": {"PreToolUse": [{"matcher": "*", "hooks": [
                {"type": "command", "command": hook, "timeout": 10}]}]}}
            # By its name the recipient sees from whom the message is.
            args = [config.claude, "-p", "--name", f"转发：{sender}", "--model", MODEL, "--tools", "SendMessage",
                    "--strict-mcp-config", "--setting-sources", "", "--settings", json.dumps(settings),
                    "--no-session-persistence", "--disable-slash-commands", "--permission-prompts", "none",
                    "--output-format", "stream-json", "--verbose",
                    "--system-prompt", "You carry one message with your one tool, SendMessage.", ASKED]
            try:
                done = run(args, CARRY, cwd=str(empty), env=environment(found.directory))
                sent, why = _answers(done.stdout)
                why = why or (f"the session that carries it ended with {done.returncode} and sent nothing: is its account "
                              "at a limit?")
            except subprocess.TimeoutExpired as e:
                sent, why = _answers(e.stdout or "")
                why = why or f"the session that carries it did not end in {CARRY} seconds"
            if message.exists():
                sent = False  # the hook has not given it out
    except OSError as e:
        return Carried(False, f"the session that carries it cannot be started ({type(e).__name__})")
    return Carried(sent is not False, why)


def _answers(stream):
    """(whether the tool said that it sent, None when it said nothing that is known; why not) in the output of the session
    that carries a message."""
    calls, sent, why = set(), None, ""
    for line in stream.splitlines():
        try:
            for part in json.loads(line)["message"]["content"]:
                if part["type"] == "tool_use" and part["name"] == "SendMessage":
                    calls.add(part["id"])
                elif part["type"] == "tool_result" and part["tool_use_id"] in calls:
                    said = part["content"]
                    said = said if isinstance(said, str) else "".join(one.get("text", "") for one in said)
                    success = json.loads(said)["success"]
                    if type(success) is bool:
                        sent = sent or success
                        why = "" if sent else "the tool that sends says no"
        except (ValueError, TypeError, KeyError, AttributeError):
            continue
    return sent, why


def own_title(environ, config, run=run_alone):
    """The title of the session of Claude Code that runs this; None when it is none, or cannot be read."""
    ident, directory = environ.get("CLAUDE_CODE_SESSION_ID"), environ.get("CLAUDE_CONFIG_DIR", str(Path.home() / ".claude"))
    listed = _listed(config, directory, run) if ident else None
    title = next((one.get("name") for one in listed or () if one.get("sessionId") == ident), None)
    return title if isinstance(title, str) else None


def put_away(p):
    """End a session of Claude Code: SIGTERM first, on which it ends the command it runs too, as 2.1.358 was seen to. That has a
    process group of its own, which a SIGKILL of the session's does not reach."""
    if p.returncode is None:
        with contextlib.suppress(OSError):  # it is gone already
            os.killpg(p.pid, signal.SIGTERM)
        with contextlib.suppress(subprocess.TimeoutExpired):
            p.wait(GRACE)
        kill_group(p)


def review(config, account, title, model, effort, brief, folder, session, run=run_alone):
    """Have a session, with the id `session`, review what the file `brief` says, in `folder`. What it says is the report.

    The plan mode does not keep it from writing: which commands Bash runs there a model decides, and it was seen to let some
    through that write. So they run in a sandbox, in which no file but a temporary one can be written and nothing reaches the
    network. The settings of whoever uses the account are left out, those of the folder with its rules and skills are not."""
    settings = {"sandbox": {"enabled": True, "failIfUnavailable": True, "allowUnsandboxedCommands": False,
                            "autoAllowBashIfSandboxed": True, "filesystem": {"denyWrite": [str(folder)]}}}
    args = [config.claude, "-p", "--name", title, "--session-id", session, "--model", model, "--effort", effort,
            "--permission-mode", "plan", "--permission-prompts", "none", "--tools", TOOLS, "--strict-mcp-config", "--setting-sources", "project",
            "--settings", json.dumps(settings), "--output-format", "json",
            f"先完整读这个文件，照它做：{brief}\n\n你最后一条消息就是报告全文，由命令写进文件，你自己不写文件。"
            "Bash 在沙箱里运行，只能写临时文件，也没有网络。临时文件在系统盘上，不要把仓库复制到那里。"]
    # The sandbox lets nothing read ~/.ssh, and there git fails when its own config names a file in it. A command that ends in
    # the background would wake the session after its report, and the automatic memory is of whoever uses the account.
    env = {**environment(config.accounts[account]), "GIT_CONFIG_GLOBAL": os.devnull,
           "CLAUDE_CODE_DISABLE_BACKGROUND_TASKS": "1", "CLAUDE_CODE_DISABLE_AUTO_MEMORY": "1"}
    try:
        done = run(args, REVIEW, cwd=str(folder), env=env, end=put_away)
    except subprocess.TimeoutExpired:
        return Reviewed(None, f"it did not end in {REVIEW // 60} minutes and was stopped", {})
    except OSError as e:
        return Reviewed(None, f"it cannot be started ({type(e).__name__}). {STAY}", {})
    try:
        said = json.loads(done.stdout)
    except ValueError:
        said = None
    if not isinstance(said, dict):
        return Reviewed(None, f"it ended with {done.returncode} and what it said is no JSON ({_short(done.stderr)}). {STAY}", {})
    report = _parts(said)
    # `is_error` alone does not say it: it was seen to be true beside a whole report, when some commands could not be run.
    ended = said.get("terminal_reason", "api_error" if said.get("is_error") else "completed")
    if report and (said.get("subtype"), ended) == ("success", "completed"):
        return Reviewed(report, "", said)
    words = _short(said.get("result") or said.get("errors") or said.get("terminal_reason") or said.get("subtype"))
    if said.get("api_error_status") == 429 or LIMIT.search(words):
        return Reviewed(None, f"{account} is at its limit ({words}). {STAY}", said)
    if said.get("api_error_status") == 401 or SIGNED_OUT.search(words):
        return Reviewed(None, f"{account} is not signed in ({words}). {STAY}", said)
    return Reviewed(None, f"it broke off without a report ({words})", said)


def _parts(said):
    """What the session said at the end of each of its turns, in order. There is another turn when something wakes it, such
    as the end of a command in the background, and then the report may be in an earlier one."""
    earlier = said.get("earlier_results") or []
    parts = [one if isinstance(one, str) else json.dumps(one, ensure_ascii=False)
             for one in (earlier if isinstance(earlier, list) else [earlier])]
    parts += [said["result"]] if isinstance(said.get("result"), str) else []
    parts = [one.strip("\n") for one in parts if one.strip()]
    return "".join(f"\n\n---\n\n（会话后来又说的，第 {n} 段，共 {len(parts)} 段）\n\n{one}" if n > 1 else one
                   for n, one in enumerate(parts, 1))


def _short(words):
    return " ".join(str(words).split())[:200] or "it said nothing"


def ran_on(said):
    """The model that a session cost the most for, by its name: small ones do odd jobs beside it. None when that is not told."""
    try:
        return max(said["modelUsage"].items(), key=lambda one: (one[1]["costUSD"], one[1]["outputTokens"]))[0]
    except (AttributeError, KeyError, TypeError, ValueError):
        return None


def costs(said):
    """What each model cost in a session, by its name."""
    used = said.get("modelUsage")
    return {name: one.get("costUSD") if isinstance(one, dict) else None
            for name, one in used.items()} if isinstance(used, dict) else None


def is_model(asked, name):
    """Whether that is the name of the model asked for by its name, or by an alias like `opus`."""
    asked, name = (re.sub(r"(-[0-9]{8})?(\[\w+\])?$", "", one) for one in (asked, name))
    return name == asked or bool(re.fullmatch(rf"claude-{re.escape(asked)}-[0-9][0-9-]*", name))
