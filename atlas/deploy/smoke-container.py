#!/usr/bin/env python3
"""Smoke-test the server image the way the cluster runs it.

Runs the image read-only as its non-root user with a token file, a hooks secret, the commands' token and
empty /tmp and /data, with its own command and the options of the last two after it, then checks health on the three ports,
the outpost header, the site and its headers, the history fallback, that the image holds no bundle,
token checks, the probe's commit and schema, an upload and the data it serves, that refused uploads
(hash mismatch, schema mismatch) leave it served, a report of the usage there and back, a signed and an
unsigned delivery, and a command on its way from the page to the verifier and what became of it back.

    python3 deploy/smoke-container.py --engine docker --commit "$GITHUB_SHA" localhost/atlas:ci
    python3 deploy/smoke-container.py --local --site dist     # the same checks on a local process
"""

import argparse
import gzip
import hashlib
import hmac
import io
import json
import os
import re
import secrets
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

DEPLOY = Path(__file__).resolve().parent
USER = {"X-authentik-username": "smoke"}
ORIGIN = "https://smoke.example"


def request(url, data=None, headers=None, method=None):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, {k.lower(): v for k, v in r.headers.items()}, r.read()
    except urllib.error.HTTPError as e:
        with e:
            return e.code, {k.lower(): v for k, v in e.headers.items()}, e.read()


def bundle(tag, schema=1, tamper=False):
    files = {"core.json": json.dumps({"schema": 1, "smoke": tag}).encode(), "timeline.json": b"{}",
             "backlinks.json": b"{}", "search.json": b"[]",
             "docs/misc-0.json": json.dumps({"misc/a.md": "smoke " * 400}).encode()}
    manifest = json.dumps({"schema": schema, "generatedAt": "2026-11-12T00:00:00Z", "buildHead": "0" * 40,
                           "repos": [{"key": "casxi-build", "ref": "origin/main", "head": "0" * 40}],
                           "files": [{"file": n, "bytes": len(b), "sha256": hashlib.sha256(b).hexdigest()}
                                     for n, b in files.items()]}).encode()
    if tamper:
        files["search.json"] = b'["x"]'
    raw = io.BytesIO()
    with gzip.GzipFile(fileobj=raw, mode="wb", mtime=0) as gz:
        with tarfile.open(fileobj=gz, mode="w|", format=tarfile.USTAR_FORMAT) as tf:
            for name, body in [("manifest.json", manifest), *files.items()]:
                info = tarfile.TarInfo(name)
                info.size = len(body)
                tf.addfile(info, io.BytesIO(body))
    return raw.getvalue(), files["core.json"]


def wait_healthy(url):
    for _ in range(100):
        try:
            if request(url)[0] == 200:
                return
        except OSError:
            pass
        time.sleep(0.2)


def ping(hooks, secret):
    """The status of a ping of GitHub's, signed with `secret`; None: not signed."""
    body = b'{"zen": "smoke", "hook_id": 1}'
    signature = {} if secret is None else {
        "X-Hub-Signature-256": "sha256=" + hmac.new(secret.encode(), body, "sha256").hexdigest()}
    return request(hooks + "/github", body, {"X-GitHub-Event": "ping", "X-GitHub-Delivery": str(uuid.uuid4()),
                                             "Content-Type": "application/json", **signature}, "POST")[0]


def usage(pages, upload, token):
    """A report of the usage there and back."""
    out, path, page = {}, upload + "/api/usage/report", pages + "/api/usage"
    report = {"v": 1, "at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "from": "2026-12-23T08:00:00Z", "upTo": None,
              "readAt": None, "ledgerAt": None, "accounts": [{"name": "账号 1", "perPercent": None}], "sessions": [], "tasks": [],
              "projects": [], "others": {"sessions": 0, "cost": 0}, "models": [], "antigravity": None}
    body, headers = gzip.compress(json.dumps(report).encode()), {"Content-Encoding": "gzip", "Authorization": f"Bearer {token}"}
    out["no usage before the first report"] = request(page, headers=USER)[0] == 404
    out["usage report without token refused"] = request(path, body, {"Content-Encoding": "gzip"}, "PUT")[0] == 401
    out["usage report with a key more refused"] = request(
        path, gzip.compress(json.dumps({**report, "title": "smoke"}).encode()), headers, "PUT")[0] == 400
    out["usage report taken"] = request(path, body, headers, "PUT")[0] == 200
    status, h, body = request(page, headers={**USER, "Accept-Encoding": "gzip"})
    out["usage served"] = (status == 200 and h.get("content-encoding") == "gzip" and json.loads(gzip.decompress(body)) == report)
    out["usage revalidated"] = request(page, headers={**USER, "If-None-Match": h.get("etag", "")})[0] == 304
    out["usage refused without the outpost header"] = request(page)[0] == 401
    return out


def commands(pages, upload, token, other):
    """One command through the queue: refused until the verifier has asked, and until it says what became of it, waiting."""
    out, path = {}, "/api/commands"
    text = json.dumps({"at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "format": "atlas-command/1", "kind": "answer"}, separators=(",", ":"))
    digest = hashlib.sha256(text.encode()).hexdigest()

    def send(**headers):
        given = {**USER, "Origin": ORIGIN, "Content-Type": "application/json", **headers}
        return request(pages + path, json.dumps({"command": text}).encode(), given, "POST")[0]

    def ask(key, results=()):
        report = {"keys": ["AAAA"], "halt": None, "results": list(results), "held": [], "wait": 0}
        status, _, body = request(upload + path + "/next", json.dumps(report).encode(), {"Authorization": f"Bearer {key}"}, "POST")
        return status, json.loads(body).get("commands")

    out["commands refused without the outpost header"] = request(pages + path)[0] == 401
    out["no command taken before the verifier asks"] = send() == 503
    out["the upload token opens no commands"] = ask(other) == (401, None)
    out["no command waits"] = ask(token) == (200, [])
    out["a command from another site refused"] = send(Origin="https://other.example") == 403
    out["a command taken"] = send() == 201
    out["the verifier is given it"] = ask(token) == (200, [{"command": text}])
    out["the verifier's word stored"] = ask(token, [{"digest": digest, "status": "refused", "reason": "malformed"}]) == (200, [])
    status, _, body = request(pages + path, headers=USER)
    value = json.loads(body) if status == 200 else {"commands": []}
    out["the page is told"] = value.get("open") is True and [(one["digest"], one.get("status")) for one in value["commands"]] == [(digest, "refused")]
    return out


def checks(pages, upload, hooks, token, secret, commands_token, commit, container):
    out = {}
    auth = {"Authorization": f"Bearer {token}"}
    status, _, body = request(pages + "/api/health")
    out["pages health"] = status == 200 and json.loads(body) == {"ok": True}
    out["upload health"] = request(upload + "/api/health")[0] == 200
    for path in ("/", "/roadmap", "/data/core.json", "/favicon.svg", "/apple-touch-icon-167x167.png", "/login.html",
                 "/api/status", "/api/live"):
        out[f"{path} refused without the outpost header"] = request(pages + path)[0] == 401
    status, h, _ = request(pages + "/apple-touch-icon.png")
    out["touch icon without the outpost header"] = status == 200 and h.get("content-type") == "image/png"
    status, h, body = request(pages + "/login?rd=%2Froadmap")
    out["login page without the outpost header"] = (status == 200 and b"/outpost.goauthentik.io/start" in body
                                                     and "'sha256-" in h.get("content-security-policy", ""))
    status, _, body = request(pages + "/api/status", headers=USER)
    out["status with the header"] = status == 200 and set(json.loads(body)) == {"pusher", "current"}
    # The image runs without a ledger here, so a load from the top has the topics only; its run table is empty.
    status, h, live = request(pages + "/api/live", headers=USER)
    live = json.loads(live) if status == 200 else {}
    out["live with the header"] = (set(live) == {"build", "mark", "topics"} and h.get("cache-control") == "private, no-store"
                                   and live["topics"] == {"status": json.loads(body), "github": {"state": "empty"},
                                                       "sessions": {"state": "unknown"},
                                                       "commands": {"open": False, "why": "unknown", "waiting": 0, "recent": []}}
                                   and (commit is None or live["build"] == commit))
    # The same without a ledger. Its table (board_view.json) the server reads at its start.
    status, _, part = request(pages + "/api/live?view=board", headers=USER)
    out["the board's part of live"] = status == 200 and set(json.loads(part)) == set(live)
    status, h, _ = request(pages + "/manifest.webmanifest")
    out["manifest without the outpost header"] = status == 200 and h.get("content-type") == "application/manifest+json"
    status, h, index = request(pages + "/", headers=USER)
    out["index with the header"] = status == 200 and b'<div id="root">' in index
    csp = h.get("content-security-policy", "")
    out["same-origin CSP"] = "default-src 'self'" in csp and "frame-ancestors 'none'" in csp
    out["referrer and nosniff"] = (h.get("referrer-policy"), h.get("x-content-type-options")) == ("no-referrer", "nosniff")
    out["private cache"] = h.get("cache-control", "").startswith("private")
    out["history fallback"] = request(pages + "/e/plans/krepi-0.1.md", headers=USER)[2] == index
    status, h, _ = request(pages + "/apple-touch-icon.png", headers=USER)
    out["touch icon is a PNG"] = status == 200 and h.get("content-type") == "image/png"
    assets = re.findall(rb'src="(/assets/[^"]+\.js)"', index)
    if assets:
        status, h, body = request(pages + assets[0].decode(), headers={**USER, "Accept-Encoding": "gzip"})
        out["hashed asset immutable"] = status == 200 and "immutable" in h.get("cache-control", "")
        out["asset gzip"] = h.get("content-encoding") == "gzip" and len(gzip.decompress(body)) > 0
    status, _, body = request(pages + "/data/core.json", headers=USER)
    out["no bundle in the image"] = status == 404
    tar, core = bundle("one")
    out["upload without token refused"] = request(upload + "/api/bundle", tar, method="PUT")[0] == 401
    out["wrong token refused"] = request(upload + "/api/bundle", tar, {"Authorization": "Bearer " + "0" * 64},
                                         "PUT")[0] == 401
    status, _, body = request(upload + "/api/bundle", b"", auth, "PUT")
    probe = json.loads(body) if status == 200 else {}
    out["probe names commit and schema"] = probe.get("schema") == 1 and bool(probe.get("commit")) and \
        (commit is None or probe.get("commit") == commit)
    out["GET /api/bundle not allowed"] = request(upload + "/api/bundle", headers=auth)[0] == 405
    status, _, body = request(upload + "/api/bundle", tar, {**auth, "Content-Type": "application/gzip"}, "PUT")
    out["upload accepted"] = status == 201
    status, h, body = request(pages + "/data/core.json", headers={**USER, "Accept-Encoding": "gzip"})
    served = gzip.decompress(body) if h.get("content-encoding") == "gzip" else body
    out["data served"] = status == 200 and served == core
    status, _, _ = request(pages + "/data/core.json", headers={**USER, "If-None-Match": h.get("etag", "")})
    out["data revalidated"] = status == 304
    out["data refused without the header"] = request(pages + "/data/core.json")[0] == 401
    out["hash mismatch refused"] = request(upload + "/api/bundle", bundle("two", tamper=True)[0], auth,
                                           "PUT")[0] == 422
    out["schema mismatch refused"] = request(upload + "/api/bundle", bundle("two", schema=2)[0], auth,
                                             "PUT")[0] == 409
    out["served bundle unchanged"] = json.loads(request(pages + "/data/core.json", headers=USER)[2]) == \
        {"schema": 1, "smoke": "one"}
    out["hooks health"] = request(hooks + "/api/health")[0] == 200
    out["signed ping accepted"] = ping(hooks, secret) == 202
    out["ping without a signature refused"] = ping(hooks, None) == 401
    out["ping with another secret refused"] = ping(hooks, "0" * 64) == 401
    status, _, body = request(upload + "/api/inbound/wait", headers=auth)
    out["run table on the volume"] = status == 200 and set(json.loads(body)) == {"table", "cursor"}
    out.update(usage(pages, upload, token))
    out.update(commands(pages, upload, commands_token, token))
    if container:
        engine, name = container
        run = lambda *a: subprocess.run([engine, "exec", name, *a], capture_output=True, text=True)  # noqa: E731
        out["runs as uid 10001"] = run("id", "-u").stdout.strip() == "10001"
        out["no data directory in the site"] = run("test", "-e", "/app/site/data").returncode != 0
        out["read-only root filesystem"] = run("touch", "/app/x").returncode != 0
        out["pusher not in the image"] = run("test", "-e", "/app/atlas_pusher").returncode != 0
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--engine", default="docker")
    ap.add_argument("--commit", help="the commit the server must report")
    ap.add_argument("--local", action="store_true", help="run the server from this checkout instead of an image")
    ap.add_argument("--site", default=str(DEPLOY.parent / "dist"), help="with --local: the built site")
    ap.add_argument("--port", type=int, default=18080, help="local pages port; the upload and hooks ports are the next two")
    ap.add_argument("image", nargs="?")
    args = ap.parse_args()
    if not args.local and not args.image:
        ap.error("give an image, or --local")
    token, secret, commands_token = (secrets.token_hex(32) for _ in range(3))
    pages, upload, hooks = (f"http://127.0.0.1:{args.port + n}" for n in range(3))
    with tempfile.TemporaryDirectory() as tmp:
        token_file, secret_file, commands_file = (Path(tmp) / name for name in ("upload-token", "hooks-secret", "commands-token"))
        for path, value in ((token_file, token), (secret_file, secret), (commands_file, commands_token)):
            path.write_text(value)
            path.chmod(0o644)  # readable by the image's uid 10001
        if args.local:
            data = Path(tmp) / "data"
            proc = subprocess.Popen([sys.executable, "-m", "atlas_server", "serve", "--site", args.site, "--data",
                                     str(data), "--port", str(args.port), "--upload-port", str(args.port + 1),
                                     "--token-file", str(token_file), "--commit", args.commit or "local",
                                     "--hooks-port", str(args.port + 2), "--hooks-secret-file", str(secret_file),
                                     "--hooks-repos", "example/one", "--commands-token-file", str(commands_file),
                                     "--site-origins", ORIGIN],
                                    cwd=DEPLOY, stderr=subprocess.PIPE, text=True,
                                    env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"})
            container = None
        else:
            name = "atlas-smoke-" + secrets.token_hex(4)
            # The image's own command, so that it is what runs: arguments given to `run` take its place.
            command = json.loads(subprocess.run([args.engine, "image", "inspect", "--format", "{{json .Config.Cmd}}",
                                                 args.image], check=True, capture_output=True, text=True).stdout)
            subprocess.run([args.engine, "run", "-d", "--rm", "--name", name,
                            "-p", f"127.0.0.1:{args.port}:8080", "-p", f"127.0.0.1:{args.port + 1}:8081",
                            "-p", f"127.0.0.1:{args.port + 2}:8082",
                            "--read-only", "--tmpfs", "/tmp", "--tmpfs", "/data:uid=10001,gid=10001",
                            "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
                            "-v", f"{token_file}:/run/secrets/atlas/upload-token:ro",
                            "-v", f"{secret_file}:/run/secrets/atlas/hooks-secret:ro",
                            "-v", f"{commands_file}:/run/secrets/atlas/commands-token:ro", args.image, *command,
                            "--hooks-secret-file", "/run/secrets/atlas/hooks-secret", "--hooks-repos", "example/one",
                            "--commands-token-file", "/run/secrets/atlas/commands-token", "--site-origins", ORIGIN],
                           check=True)
            container = (args.engine, name)
        results, logs = {}, ""
        try:
            wait_healthy(pages + "/api/health")
            results = checks(pages, upload, hooks, token, secret, commands_token, args.commit, container)
        finally:
            if container:
                p = subprocess.run([args.engine, "logs", container[1]], capture_output=True, text=True)
                logs = p.stdout + p.stderr
                subprocess.run([args.engine, "rm", "-f", container[1]], capture_output=True)
            else:
                proc.terminate()
                logs = proc.communicate(timeout=10)[1]
    for k, ok in results.items():
        print(("PASS " if ok else "FAIL ") + k)
    if any(value in logs for value in (token, secret, commands_token)):
        print("FAIL a token or the hooks secret appears in the server log")
        return 1
    if not results or not all(results.values()):
        print(logs, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
