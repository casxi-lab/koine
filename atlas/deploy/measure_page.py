"""How many bytes the pusher uploads when one page of a plan changed (koine/0.4/A00/T03, case 10 of koine's
progress/data/koine-0.4/a00-t03-cases.tsv).

    python3 measure_page.py --work <new directory> --repos <directory of clones> --out <rows.tsv>

The generator (the one-off command), the pusher and the server are those of this checkout, whose atlas/node_modules is there.
`--repos` has a clone of each repository to read by its key, as CASXI_REPOS for the extractor: the changes are commits made in
that of koine (ci/page-cases.ts), whose `origin/main` is put at one after another, so it is one of the command's own. A
repository without a clone is not read. The bundle of the main that is there goes up first, and then that of each change, each
of one page more than the last.

The largest page of plans/ is a retired one: extractor/sources/id-ledger.ts holds its text to a SHA-256, so with a line more the
generator writes the bundle, says `ledger-retired` and exits 1. Case 10 takes the largest pages whatever they are, so that one
error is let pass, here and not in the pusher, and printed; the changes after it have it too. With any other error it fails.

Prints a row for each file of an upload: how it went, its bytes, and those compressed alone; then the bodies of the requests of
each change. Fails when those of one change are more than LIMIT.
"""

import argparse
import json
import os
import secrets
import subprocess
import sys
import tarfile
import threading
import time
import zlib
from pathlib import Path

from atlas_pusher.pusher import CHECKOUT, Pusher, PushError, Ready
from atlas_server.bundle import MANIFEST, PATCH, SCHEMA
from atlas_server.server import Site, make_servers
from atlas_server.store import Store

LIMIT = 1 << 20
MAIN = "refs/remotes/origin/main"
RETIRED = "ledger-retired"
COLUMNS = ["change", "file", "as", "bytes", "compressed"]


def only_retired(e, bundle):
    """Whether the generator that failed with `e` wrote the whole bundle, its manifest last, and has RETIRED alone against it."""
    try:
        errors = {d["code"] for d in json.loads((bundle / "core.json").read_text())["diagnostics"] if d["level"] == "error"}
    except (OSError, ValueError):
        return False
    return e.code == 1 and (bundle / MANIFEST).is_file() and errors == {RETIRED}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0], epilog="What it does is in the head of the file.")
    ap.add_argument("--work", required=True, type=Path, help="a new directory, for all it writes")
    ap.add_argument("--repos", required=True, type=Path, help="the clones, in which it may move a branch")
    ap.add_argument("--out", required=True, type=Path, help="the rows, as TSV")
    args = ap.parse_args(argv)
    began, work = time.monotonic(), args.work.resolve()
    state = work / "state"
    state.mkdir(parents=True)
    (state / "repos").symlink_to(args.repos.resolve())
    (work / "token").write_text(secrets.token_hex(24))
    (work / "site").mkdir()
    (work / "site" / "index.html").write_text("<!doctype html><title>measure</title>")
    token = (work / "token").read_text()
    servers = make_servers(Site(work / "site"), Store(work / "server"), token, "0" * 40, port=0, upload_port=0, log=lambda line: print(line, file=sys.stderr))
    for s in servers:
        threading.Thread(target=s.serve_forever, daemon=True).start()
    p = Pusher(server=f"http://127.0.0.1:{servers[1].server_port}", state=state, root=work, env={**os.environ, "ATLAS_TOKEN_FILE": str(work / "token")})
    koine, bodies, passed, request, generate = state / "repos" / "casxi-build", [], [], p.request, p.generate

    def recorded(token, data=b"", headers=None, length=None):
        if length is not None:
            with tarfile.open(fileobj=data, mode="r:gz") as tf:
                bodies.append((length, [(m.name, m.size, len(zlib.compress(tf.extractfile(m).read(), 6))) for m in tf]))
            data.seek(0)
        return request(token, data, headers, length)

    def generated(atlas, new, review=None):
        try:
            generate(atlas, new, review)
        except PushError as e:
            if not only_retired(e, new):
                raise
            passed.append(f"{change}: {e.line}")

    p.request, p.generate = recorded, generated
    generator = subprocess.run(["git", "rev-parse", "HEAD"], cwd=CHECKOUT, check=True, capture_output=True, text=True).stdout.strip()
    lines = p.run_cmd([str(CHECKOUT / "node_modules" / ".bin" / "tsx"), "ci/page-cases.ts", str(work / "index")], cwd=CHECKOUT, env={"CASXI_REPOS": str(args.repos.resolve())})
    changes = [("the bundle before", p.mirror_head("casxi-build")), *(line.split("\t") for line in lines.splitlines())]
    totals = {}
    try:
        with open(args.out, "w") as out:
            print("\t".join(COLUMNS), file=out)
            for change, commit in changes:
                p.git("update-ref", MAIN, commit, cwd=koine)
                heads = {d.name: p.mirror_head(d.name) for d in (state / "repos").iterdir()}
                at, bodies[:] = Ready(generator, CHECKOUT, heads, p.mirror_ledger()), []
                root, carries = p.make(at, False)
                p.deliver(root, SCHEMA, heads, generator, token, carries=carries)
                if change == changes[0][0]:
                    continue
                totals[change] = sum(length for length, _ in bodies)
                for _, members in bodies:
                    for name, size, alone in members:
                        kind = "patch" if name.endswith(PATCH) else "manifest" if name == MANIFEST else "whole"
                        print("\t".join(map(str, (change, name.removesuffix(PATCH), kind, size, alone))), file=out, flush=True)
    finally:
        for s in servers:
            s.shutdown()
            s.server_close()
    print(args.out.read_text(), end="")
    for change, total in totals.items():
        print(f"{'FAIL' if total > LIMIT else 'ok'} {change}: the requests have {total} bytes, {100 * total / LIMIT:.1f}% of what they may")
    for line in passed:
        print(f"let pass {line}")
    print(f"all of it took {time.monotonic() - began:.0f} s", file=sys.stderr)
    return 1 if any(total > LIMIT for total in totals.values()) else 0


if __name__ == "__main__":
    sys.exit(main())
