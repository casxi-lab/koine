"""The resident pusher for resident.test.ts: `resident-pusher.py <deploy> <directory> <atlas> <serve>`. It is
atlas_pusher/resident.py as launchd starts it, with a server of its own, whose generator is the checkout <atlas> as it is,
with the entry <serve>. It looks only when woken through its socket, tries again after a second and reviews nothing. SIGUSR1 kills its generator."""

import os
import signal
import sys
import threading
from pathlib import Path

deploy, base, atlas, serve = map(Path, sys.argv[1:])
sys.path.insert(0, str(deploy))

from atlas_pusher.pusher import SOURCES, Pusher, kill_group  # noqa: E402
from atlas_pusher.resident import Resident  # noqa: E402
from atlas_server.server import Site, make_servers  # noqa: E402
from atlas_server.store import Store  # noqa: E402


class Checkout(Pusher):
    def volume_mounted(self):
        return True

    def prepare_generator(self, commit):
        return atlas


class Woken(Resident):
    LOOK = LOOK_ALL = 10**6
    UPLOAD_EVERY, COUNT_EVERY, FREE, TICK = 1, 0, 0.1, 0.1

    def review_wanted(self):
        return False


(base / "site").mkdir()
(base / "site" / "index.html").write_text("<!doctype html><title>t</title>")
(base / "token").write_text("t" * 40)
servers = make_servers(Site(base / "site"), Store(base / "server"), "t" * 40, "1" * 40, port=0, upload_port=0, log=lambda line: None)
for s in servers:
    threading.Thread(target=s.serve_forever, daemon=True).start()
pusher = Checkout(server=f"http://127.0.0.1:{servers[1].server_port}", state=base / "state", root=base,
                  sources={"casxi-build": SOURCES["casxi-build"]}, env={**os.environ, "ATLAS_TOKEN_FILE": str(base / "token")})
resident = Woken(pusher, serve=serve)
resident.pushes.start = lambda: None  # this server tells of none, and the thread would log so at any time


def kill_generator(signum, frame):
    kill_group(resident.generator.process)
    pusher.log("killed the generator")


signal.signal(signal.SIGUSR1, kill_generator)
sys.exit(resident.run())
