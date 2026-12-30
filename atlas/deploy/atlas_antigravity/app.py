"""What the Antigravity App on this Mac says and does by its local server, and how it keeps a conversation's messages.

The server listens on 127.0.0.1 at a port of its own, and takes only calls with a token. Both are in a file that the App
writes when it starts. The token is read from it for each call: it is in no argument, no output and no error.

Of its two services only the first is documented, and the folder of messages is not. What has another shape than known is
`unreadable`, and is never taken for a success.
"""

import http.client
import json
import os
import re
import urllib.error
import urllib.request
from pathlib import Path

HOME = Path.home() / ".gemini" / "antigravity"
IDENT = re.compile(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
CONVERSATIONS = "product.v1.ConversationService"  # documented by a skill that the App brings along
SERVER = "exa.language_server_pb.LanguageServerService"
PAGE, PAGES = 100, 50  # conversations in an answer, the most it gives; answers that are asked for
ODD = (ValueError, TypeError, KeyError, AttributeError, RecursionError)
STATUS = {"CASCADE_RUN_STATUS_IDLE": "idle", "CASCADE_RUN_STATUS_RUNNING": "busy", "CASCADE_RUN_STATUS_BUSY": "busy",
          "CASCADE_RUN_STATUS_CANCELING": "busy"}
# What a step that waits asks for, by the kinds the server knows; `askQuestion` and `permission` were seen.
INPUT = {"askQuestion", "elicitation"}
PERMISSION = {"permission", "filePermission", "runCommand", "mcp", "readUrlContent", "openBrowserUrl", "browserAction",
              "openBrowserSetup", "confirmBrowserSetup", "executeBrowserJavascript", "captureBrowserScreenshot",
              "clickBrowserPixel", "runExtensionCode", "sendCommandInput", "deploy", "approvalInteraction"}


class AppError(Exception):
    """The App does not say. `kind`: `closed`, `signed-out`, `unreadable`, or `none`: it knows nothing of what was asked."""

    def __init__(self, kind, why):
        super().__init__(why)
        self.kind = kind


def _alive(pid):
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        pass
    return True


def does(summary):
    """What a conversation does by the server's summary of it: `busy`, also while only a command of its own still runs;
    `idle`; or, when a step of it waits for the owner, `input`, `permission` or, when that is not known, `other`, by what it
    asks for. A summary of another shape than known is one of ODD."""
    steps = summary.get("waitingSteps") or []
    if steps:
        asked = {kind for step in steps for kind in step["step"].get("requestedInteraction") or {"": None}}
        return "input" if asked & INPUT else "permission" if asked & PERMISSION else "other"
    return "busy" if STATUS[summary["status"]] == "busy" or summary.get("notFullyIdle") else "idle"


class App:
    """`home`: its directory. The tests give another one, with a server of their own. `timeout`: the seconds it is given for an
    answer."""

    def __init__(self, home=HOME, timeout=10):
        self.home = Path(home)
        self.timeout = timeout
        # No proxy of the environment: the token goes to this Mac only. Nor is a redirect followed with it.
        self._open = urllib.request.build_opener(urllib.request.ProxyHandler({}), _NoRedirect).open

    def _hub(self):
        """(port, token) of the App that runs."""
        found = []
        for file in (self.home / "daemon").glob("hub_*.json"):
            try:
                hub = json.loads(file.read_bytes())
                if _alive(hub["pid"]):
                    found.append((file.stat().st_mtime_ns, int(hub["httpPort"]), str(hub["csrfToken"])))
            except (OSError, *ODD):
                continue
        if not found:
            raise AppError("closed", "the Antigravity App does not run")
        return max(found)[1:]

    def call(self, method, body, service=CONVERSATIONS):
        port, token = self._hub()
        request = urllib.request.Request(
            f"http://127.0.0.1:{port}/{service}/{method}", data=json.dumps(body).encode(), method="POST",
            headers={"Content-Type": "application/json", "Connect-Protocol-Version": "1",
                     "x-antigravity-csrf-token": token})
        try:
            with self._open(request, timeout=self.timeout) as answer:
                given = json.loads(answer.read())
        except urllib.error.HTTPError as e:
            with e:
                kind = {401: "signed-out", 404: "none"}.get(e.code, "unreadable")
                try:
                    kind = kind if kind != "none" or json.loads(e.read())["code"] == "not_found" else "unreadable"
                except (OSError, http.client.HTTPException, *ODD):
                    kind = "unreadable"
            raise AppError(kind, f"the Antigravity App answers {e.code} to {method}") from None
        except urllib.error.URLError as e:
            refused = isinstance(e.reason, ConnectionRefusedError)
            raise AppError("closed" if refused else "unreadable",
                           "the Antigravity App does not listen" if refused else
                           f"the Antigravity App does not answer {method} ({type(e.reason).__name__})") from None
        except (OSError, http.client.HTTPException, ValueError) as e:  # also when it ends in the middle of an answer
            raise AppError("unreadable", f"the Antigravity App does not answer {method} ({type(e).__name__})") from None
        if not isinstance(given, dict):
            raise AppError("unreadable", f"the Antigravity App's answer to {method} has another shape")
        return given

    def _said(self, method, body, take, service=CONVERSATIONS):
        given = self.call(method, body, service)
        try:
            return take(given)
        except ODD:
            raise AppError("unreadable", f"the Antigravity App's answer to {method} has another shape") from None

    def titled(self, title):
        """The ids of the conversations with this title that are not archived."""
        found, body = [], {"pageSize": PAGE}
        for _ in range(PAGES):
            listed, more = self._said("ListConversations", body, lambda given: (
                [(one["id"], one.get("annotations") or {}) for one in given.get("conversations", [])],
                given.get("nextPageToken")))
            found += [ident for ident, its in listed if its.get("title") == title and not its.get("archived")]
            if not more:
                return found
            body = {**body, "pageToken": more}
        raise AppError("unreadable", f"more than {PAGE * PAGES} conversations")

    def conversation(self, ident):
        """(title, whether it is archived) of a conversation, the title "" when it has none; None when there is no
        conversation with this id."""
        try:
            its = self._said("GetConversation", {"conversationId": _ident(ident)},
                             lambda given: {**(given.get("annotations") or {})})
        except AppError as e:
            if e.kind != "none":
                raise
            return None
        return its.get("title") or "", bool(its.get("archived"))

    def models(self):
        """The names a conversation can be opened with -> what the server calls the model."""
        return self._said("GetAvailableModels", {}, lambda given: {
            name: one["model"] for name, one in given["response"]["models"].items()}, SERVER)

    def model_of(self, ident):
        """What the server calls the model a conversation runs on; None when it does not say."""
        def take(given):
            config = given["metadata"].get("staticConfig") or {}
            planner = ((config.get("cascadeConfig") or {}).get("plannerConfig") or {}).get("planModel")
            return (config.get("builtinAgent") or {}).get("model") or planner
        return self._said("GetConversationMetadata", {"conversationId": ident}, take, SERVER)

    def does(self, ident):
        """What a conversation does, as of `does`."""
        return self._said("GetAllCascadeTrajectories", {}, lambda given: does(given["trajectorySummaries"][ident]), SERVER)

    def stop(self, ident):
        """Stop what a conversation does."""
        self.call("CancelCascadeInvocation", {"cascadeId": ident}, SERVER)

    def archive(self, ident):
        self.call("UpdateConversation", {"conversationId": ident, "annotations": {"archived": True}})

    def create(self, title, model, prompt, project):
        """Open a conversation with its first words, and give its id."""
        body = {"title": title, "model": model, "prompt": [{"text": prompt}], "projectId": project}
        return self._said("CreateConversation", body, lambda given: _ident(given["conversation"]["id"]))

    def project(self, folder):
        """The id of the App's project that is this folder; None when there is none."""
        for file in sorted((self.home.parent / "config" / "projects").glob("*.json")):
            try:
                given = json.loads(file.read_bytes())
                if [one["folderUri"] for one in given["projectResources"]["resources"]] == [Path(folder).as_uri()]:
                    return given["id"]
            except (OSError, *ODD):
                continue
        return None

    def environment(self):
        """What the App's own command (`agentapi`) needs in its environment."""
        port, token = self._hub()
        return {"ANTIGRAVITY_LS_ADDRESS": f"127.0.0.1:{port}", "ANTIGRAVITY_CSRF_TOKEN": token}

    # Each message is a file of its own in the recipient's folder, whoever that is and whether or not there is one, and
    # has a mark in `undelivered` until the conversation has read it; then its id is in read.json. That, and not the
    # command's answer, is the receipt.

    def _messages(self, ident):
        return self.home / "brain" / _ident(ident) / ".system_generated" / "messages"

    def find(self, ident, head):
        """The id of the message to `ident` that begins with `head`; None when there is none."""
        for file in self._messages(ident).glob("*.json"):
            try:
                given = json.loads(file.read_bytes())
                if given["recipient"] == ident and given["content"].startswith(head):
                    return file.stem
            except (OSError, *ODD):
                continue
        return None

    def receipt(self, ident, message):
        """`read` or `unread`; None when the folder says neither."""
        folder = self._messages(ident)
        try:
            if json.loads((folder / "read.json").read_bytes()).get(message) is True:
                return "read"
        except (OSError, *ODD):
            pass  # there is none before the first is read
        return "unread" if (folder / "undelivered" / message).exists() else None


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def _ident(text):
    if not isinstance(text, str) or not IDENT.fullmatch(text):
        raise ValueError("no id")
    return text
