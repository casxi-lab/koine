#!/usr/bin/env python3
"""Smoke-test the server image the way the cluster runs it.

Runs the image read-only as its non-root user with a token file, a hooks secret and empty /tmp and
/data, with its own command and the hooks' options after it, then checks health on the three ports,
the outpost header, the site and its headers, the history fallback, that the image holds no bundle,
token checks, the probe's commit and schema, an upload and the data it serves, that refused uploads
(hash mismatch, schema mismatch) leave it served, and a signed and an unsigned delivery.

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


def checks(pages, upload, hooks, token, secret, commit, container):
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
                                                       "sessions": {"state": "unknown"}}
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
    token, secret = secrets.token_hex(32), secrets.token_hex(32)
    pages, upload, hooks = (f"http://127.0.0.1:{args.port + n}" for n in range(3))
    with tempfile.TemporaryDirectory() as tmp:
        token_file, secret_file = Path(tmp) / "upload-token", Path(tmp) / "hooks-secret"
        for path, value in ((token_file, token), (secret_file, secret)):
            path.write_text(value)
            path.chmod(0o644)  # readable by the image's uid 10001
        if args.local:
            data = Path(tmp) / "data"
            proc = subprocess.Popen([sys.executable, "-m", "atlas_server", "serve", "--site", args.site, "--data",
                                     str(data), "--port", str(args.port), "--upload-port", str(args.port + 1),
                                     "--token-file", str(token_file), "--commit", args.commit or "local",
                                     "--hooks-port", str(args.port + 2), "--hooks-secret-file", str(secret_file),
                                     "--hooks-repos", "example/one"],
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
                            "-v", f"{secret_file}:/run/secrets/atlas/hooks-secret:ro", args.image, *command,
                            "--hooks-secret-file", "/run/secrets/atlas/hooks-secret", "--hooks-repos", "example/one"],
                           check=True)
            container = (args.engine, name)
        results, logs = {}, ""
        try:
            wait_healthy(pages + "/api/health")
            results = checks(pages, upload, hooks, token, secret, args.commit, container)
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
    if token in logs or secret in logs:
        print("FAIL the token or the hooks secret appears in the server log")
        return 1
    if not results or not all(results.values()):
        print(logs, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
