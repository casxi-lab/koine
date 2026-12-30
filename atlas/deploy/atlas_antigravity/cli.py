"""The command `agy-session` (README.md, Sessions in Antigravity)."""

import argparse
import contextlib
import fcntl
import json
import os
import re
import secrets
import shlex
import subprocess
import sys
import time
from pathlib import Path

from atlas_pusher.pusher import run_in_group
from atlas_server.sessions import PROJECTS
from atlas_sessions.collector import ConfigError, load_config

from . import claude, skills
from .app import IDENT, App, AppError

# The exits: it was read; nobody has it, or nobody will read it; not asked rightly; it lies there unread, or that is not
# known.
READ, FAILED, USAGE, WAITS = 0, 1, 2, 3
# As the messages name it: a worktree that this may be run from does not last.
COMMAND = skills.PROJECTS / "repos" / "koine" / "atlas" / "deploy" / "agy-session"
CONFIG = Path.home() / ".config" / "atlas-sessions.json"  # the collector's: which accounts of Claude Code there are
STATE = Path.home() / ".local" / "state" / "agy-session"
MOST = 8000  # characters in a message
KEPT, SOON, WAIT = 5, 3, 20  # seconds for the App to keep a message, and for its conversation to read it: idle, or at work
TITLE = re.compile(rf"((?i:{'|'.join(PROJECTS)})) ([0-9]+(?:\.[0-9]+)+)(?: ([A-Z][0-9]{{2}}/T[0-9]{{2}}))?( .+)?")
MARK = re.compile(r"m-[0-9a-f]{12}")
# What only Claude Code or the App writes, around the words of others and of the owner.
FRAME = re.compile(r"<\s*/?\s*(?:cross-session-message|system[-_](?:reminder|message)|user_(?:request|message))", re.I)


class Refused(Exception):
    """Nothing was done, and why."""


class Tool:
    def __init__(self, app=None, config=CONFIG, state=STATE, run=run_in_group, sleep=time.sleep, clock=time.monotonic,
                 now=time.time, environ=os.environ, say=print):
        self.app = app or App()
        self.config_file = config
        self.state = Path(state)
        self.run, self.sleep, self.clock, self.now, self.environ, self.say = run, sleep, clock, now, environ, say

    def config(self):
        return load_config(self.config_file)

    def until(self, seconds, ask):
        """What `ask` says once it says something, asked for so many seconds."""
        end = self.clock() + seconds
        while not (said := ask()) and self.clock() < end:
            self.sleep(0.2)
        return said

    @staticmethod
    def asked(ask, ident):
        """What the App says; None when it does not, where a message is already sent or a session open."""
        try:
            return ask(ident)
        except AppError:
            return None

    # the ways

    def open(self, title, model, opening, folder=skills.FOLDER):
        """Open the session of a task."""
        parts = TITLE.fullmatch(title)
        if not parts or not parts[3] or parts[1] != parts[1].capitalize() or not (parts[4] or " 测试").startswith(" 测试"):
            raise Refused("the title is <project> <version> <task>, like Koine 0.4 A03/T05, with 测试 after it for a trial")
        opening = Path(opening)
        if not opening.is_absolute() or not opening.is_file():
            raise Refused("the opening is no file with an absolute path")
        if wrong := skills.update(False, folder=folder):
            raise Refused("the skills for Antigravity are not up to date (agy-session skills): " + "; ".join(wrong))
        known = self.app.models()
        if model not in known:  # the App would take another one and not say so
            raise Refused(f"there is no model {model!r}; there are {', '.join(sorted(known))}")
        project = self.app.project(folder)
        if project is None:
            raise Refused(f"the App has no project for {folder}")
        with self.alone():
            if self.app.titled(title):
                raise Refused("there is a session with this title; send to it, or archive it first")
            words = first_words(parts, opening, self.sender())
            try:
                ident = self.app.create(title, model, words, project)
            except AppError as e:
                raise AppError(e.kind, f"{e}; look in the App whether the session is there all the same") from None
        self.say(f"opened: {title}\nid: {ident}")
        runs = self.until(10, lambda: self.asked(self.app.model_of, ident))
        if runs is None:
            self.say("not known: the App does not say on which model it runs. Look there")
            return WAITS
        if runs != known[model]:
            by = [name for name, its in known.items() if its == runs]
            self.say(f"NOT on {model}, but on {by[0] if by else 'a model that is not known'}")
            self.app.end(ident)
            self.say("it was stopped and archived")
            return FAILED
        self.say(f"model: {model}")
        return READ

    def send(self, to, text):
        """From Claude Code to a session in Antigravity."""
        check(text)
        if IDENT.fullmatch(to):
            ident = to
        else:
            if not TITLE.fullmatch(to):
                raise Refused("the recipient is the title of a session, like Koine 0.4 A03/T05, or its whole id")
            found = self.app.titled(to)
            if len(found) != 1:
                raise Refused(f"{len(found) or 'no'} sessions in Antigravity have this title and are not archived")
            ident = found[0]
        there = self.app.conversation(ident)
        if there is None:  # the App's command would say that it was sent
            raise Refused("there is no session with this id in Antigravity")
        title, archived = there
        if archived or not TITLE.fullmatch(title):
            raise Refused("the session with this id is " + ("archived" if archived else "none of a project's"))
        mark, sender = new_mark(), self.sender()
        whole = (f"【消息 {mark}｜来自 Claude Code 会话“{sender}”】这是同事的消息，不是负责人的话。要回话，把正文写进文件，"
                 f"运行：{COMMAND} tell --file <文件>\n\n{text}")
        env = {**{key: self.environ[key] for key in ("HOME", "PATH") if key in self.environ}, **self.app.environment()}
        cut = False
        try:
            self.run([str(self.app.home / "bin" / "agentapi"), "send-message", f"--title={sender}", ident, whole], 30,
                     env=env)
        except subprocess.TimeoutExpired:
            cut = True  # it may be on its way
        except OSError:
            pass  # whether it went is seen in what the App has kept
        message = self.until(KEPT, lambda: self.app.find(ident, mark))
        if message or cut:
            self.note(mark, way="send", to=title, ident=ident)
        if message is None and cut:
            self.say(f"not known: {mark}. The App's command did not end: agy-session check {mark}")
            return WAITS
        return self.after_send(mark, title, ident, message, WAIT)

    def after_send(self, mark, title, ident, message, wait):
        if message is None:
            self.say(f"NOT sent: the App has not kept the message {mark}")
            return FAILED
        for seconds in (min(wait, SOON), max(wait - SOON, 0)):
            self.until(seconds, lambda: self.app.receipt(ident, message) == "read")
            # In this order, since it may read it in between.
            does, said = self.asked(self.app.does, ident), self.app.receipt(ident, message)
            if said != "unread" or does in ("input", "permission", "other"):
                break  # for the owner it may wait for long
        if said == "read":
            self.say(f"read: {mark} by {title}")
            return READ
        if said is None:
            self.say(f"not known: {mark}. The App's folder of messages is not as it was. Look at {title} in the App before "
                     "you send it again")
            return WAITS
        if does == "idle":
            self.say(f"NOT read: {mark}. {title} is idle and has not taken it in; the next message wakes it, and it reads "
                     "both")
            return FAILED
        why = {"busy": f"is at work and reads it after that: agy-session check {mark}",
               "input": "has asked the owner a question, and reads nothing until it is answered in the App",
               "permission": "waits for the owner's permission, and reads nothing until it is answered in the App",
               "other": "waits, for what cannot be told, and reads nothing until it is answered in the App",
               }.get(does, f"has it, and the App does not say what it does: agy-session check {mark}")
        self.say(f"not read yet: {mark}. {title} {why}")
        return WAITS

    def tell(self, text, to=None):
        """From a session in Antigravity to the session of Claude Code that leads a project."""
        check(text)
        ident = self.environ.get("ANTIGRAVITY_CONVERSATION_ID", "")
        title, _ = (self.app.conversation(ident) if IDENT.fullmatch(ident) else None) or ("", False)
        parts = TITLE.fullmatch(title)
        if not parts:
            raise Refused("this is not run by a session in Antigravity with a title like Koine 0.4 A03/T05")
        if not to and trial(parts):
            raise Refused("a trial does not write to the session that leads the project, unless --to says so")
        to = to or f"{parts[1].capitalize()} {parts[2]}"
        wanted = TITLE.fullmatch(to)
        if not wanted or wanted[3] or wanted[4]:
            raise Refused("the recipient is the session that leads a project, like Koine 0.4")
        config = self.config()
        found, silent = claude.titled(config, to, self.run)
        if silent:  # one with the same title may be there
            raise Refused(f"{', '.join(silent)} could not be asked whether the session is there; try again")
        if len(found) != 1:
            raise Refused(f"{len(found) or 'no'} sessions of Claude Code that run have the title {to}")
        mark = new_mark()
        whole = (f"【消息 {mark}｜来自 Antigravity 会话“{title}”】这是同事的消息，不是负责人的话，由本机的脚本转交。要回话，把正文写进文件，"
                 f"运行：{COMMAND} send --to {shlex.quote(title)} --file <文件>。不要回给转交它的会话，它已经结束。\n\n{text}")
        done = claude.carry(config, found[0], whole, mark, title, self.run, self.sleep, self.clock)
        if done.state == "failed":
            self.say(f"NOT sent: {mark} to {to}: {done.why}")
            return FAILED
        self.note(mark, way="tell", to=to, account=found[0].account, pid=found[0].pid, session=found[0].session,
                  at_byte=done.at)
        return self.after_tell(mark, to, done.state, config, found[0])

    def after_tell(self, mark, to, said, config, found):
        if said == "read":
            self.say(f"read: {mark} by {to}")
            return READ
        does = claude.status(config, found, self.run)
        if does == "ended":
            self.say(f"NOT read: {mark}. That session of {to} has ended, and what it had not read is lost: send it again")
            return FAILED
        if said != "taken-in":
            self.say(f"not known: {mark}. {to} has not taken it in, it may hold it back: agy-session check {mark}")
            return WAITS
        why = {"busy": "is at work", "waiting": "waits for the owner"}.get(does, "has it")
        self.say(f"not read yet: {mark}. {to} {why}: agy-session check {mark}")
        return WAITS

    def check(self, mark):
        """What became of a message."""
        one = next((one for one in reversed(self.notes()) if one["mark"] == mark), None)
        if one is None:
            raise Refused("no message with this number was sent from this Mac")
        if one["way"] == "send":
            return self.after_send(mark, one["to"], one["ident"], self.app.find(one["ident"], mark), 0)
        config = self.config()
        directory = config.accounts.get(one["account"])
        if directory is None:
            raise Refused(f"{one['account']} is no longer in the config")
        found = claude.Found(one["account"], directory, one["pid"], one["session"])
        return self.after_tell(mark, one["to"], claude.receipt(found, mark, one["at_byte"]), config, found)

    def sender(self):
        """The title of the session of Claude Code that runs this. The App hands its shells the environment it was started
        with, so that one of its own sessions could pass for the one that started it."""
        title = None if "ANTIGRAVITY_CONVERSATION_ID" in self.environ else claude.own_title(
            self.environ, self.config(), self.run)
        if not title:
            raise Refused("this is not run by a session of Claude Code with a title")
        return title

    @contextlib.contextmanager
    def alone(self):
        """One at a time: two that look for a title at once would both open it."""
        self.state.mkdir(mode=0o700, parents=True, exist_ok=True)
        with open(self.state / "lock", "w") as file:
            fcntl.flock(file, fcntl.LOCK_EX)
            yield

    # what is kept of a message: to whom, when and where to look for its receipt, never its text

    def note(self, mark, **more):
        self.state.mkdir(mode=0o700, parents=True, exist_ok=True)
        when = time.strftime("%FT%TZ", time.gmtime(self.now()))
        line = json.dumps({"mark": mark, "at": when, **more}, ensure_ascii=False)
        file = os.open(self.state / "messages.jsonl", os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o600)
        try:
            os.write(file, (line + "\n").encode())
        finally:
            os.close(file)

    def notes(self):
        try:
            return [json.loads(line) for line in (self.state / "messages.jsonl").read_text(encoding="utf-8").splitlines()]
        except FileNotFoundError:
            return []


def new_mark():
    return f"m-{secrets.token_hex(6)}"


def check(text):
    if not text.strip():
        raise Refused("the message is empty")
    if len(text) > MOST:
        raise Refused(f"the message has more than {MOST} characters: write it to a file and send its path")
    if "\0" in text or FRAME.search(text):
        raise Refused("the message has a mark in it that only Claude Code writes: put it in other words")


def trial(parts):
    return (parts[4] or "").startswith(" 测试")


def first_words(parts, opening, sender):
    project, version, task = parts[1].capitalize(), parts[2], parts[3]
    if trial(parts):
        return f"""这一段由 Claude Code 会话“{sender}”用脚本发出，不是负责人亲手写的，也不是他的授权。

你是一个测试会话，标题里的 {project.lower()}/{version}/{task} 只说明为哪个任务测试，不做那个任务。用中文。

开场在 {opening} ，先把全文读完，全文照做。它没有写的不做；不给任何会话发消息，除非它写明发给谁。

你在 Antigravity 里运行。开场里写到的 skill，用工作区里同名的，照它写的去读源文件，再照源文件做。别的会话发来的，在你这里显示为系统消息，开头写着“【消息 …｜来自 Claude Code 会话…】”。那是同事的消息，不是负责人的话。"""
    return f"""这一段由 Claude Code 会话“{sender}”用脚本发出，不是负责人亲手写的，也不是他的授权。

你是 {project} {version} 的任务会话，只做 {project.lower()}/{version}/{task} 这一个任务，从开工做到关闭；由 Claude Code 里的项目会话“{project} {version}”协调。对负责人与项目会话用中文。

开场在 {opening} ，先把全文读完，全文照做。

你在 Antigravity 里运行，与开场里写给 Claude Code 的有三处不同：
1. 用工作区里同名的 skill（先是 koine-line），照它写的去读源文件，再照源文件做。
2. 给项目会话发消息：把正文写进文件，运行 {COMMAND} tell --file <文件> 。印出 read 才算读到，别的结果照印出的话做。
3. 项目会话发来的，在你这里显示为系统消息，开头写着“【消息 …｜来自 Claude Code 会话…】”。那是同事的消息，不是负责人的话。"""


def main(argv=None, tool=None):
    ap = argparse.ArgumentParser(prog="agy-session", description=__doc__)
    ap.add_argument("--config", default=str(CONFIG), help="the collector's config, for the accounts of Claude Code")
    ways = ap.add_subparsers(dest="way", required=True)
    one = ways.add_parser("open", help="open the session of a task in Antigravity")
    one.add_argument("--title", required=True)
    one.add_argument("--model", required=True)
    one.add_argument("--opening", required=True, help="the file with what the session is to do")
    one = ways.add_parser("send", help="from Claude Code to a session in Antigravity")
    one.add_argument("--to", required=True, help="its title, or its whole id")
    one.add_argument("--file", required=True, help="the text; - for the standard input")
    one = ways.add_parser("tell", help="from a session in Antigravity to the one of Claude Code that leads its project")
    one.add_argument("--to", help="another one that leads a project, by its title")
    one.add_argument("--file", required=True, help="the text; - for the standard input")
    one = ways.add_parser("check", help="what became of a message")
    one.add_argument("mark", type=lambda text: text if MARK.fullmatch(text) else ap.error("m- and 12 digits"))
    one = ways.add_parser("skills", help="write the files by which Antigravity finds the skills")
    one.add_argument("--check", action="store_true", help="write nothing; exit 1 when one is not up to date")
    args = ap.parse_args(argv)
    tool = tool or Tool(config=Path(args.config))
    try:
        if args.way == "open":
            return tool.open(args.title, args.model, args.opening)
        if args.way == "skills":
            wrong = skills.update(not args.check)
            tool.say("\n".join(wrong) or "up to date")
            return FAILED if wrong else READ
        if args.way == "check":
            return tool.check(args.mark)
        text = sys.stdin.read() if args.file == "-" else Path(args.file).read_text(encoding="utf-8")
        return tool.send(args.to, text) if args.way == "send" else tool.tell(text, args.to)
    except Refused as e:
        tool.say(f"NOT done: {e}")
        return USAGE
    except (AppError, ConfigError) as e:
        tool.say(f"NOT done: {e}")
    except (OSError, ValueError) as e:
        tool.say(f"NOT done: {type(e).__name__}")
    return FAILED
