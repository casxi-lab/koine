"""A temporary PostgreSQL 17 for the ledger's tests and local servers, on this machine.

    python3 pgtemp.py start --dir <new directory> [--bin <directory>] [--durable]
    python3 pgtemp.py stop --dir <directory>
    python3 pgtemp.py check [--settings]

`start` makes a cluster in <dir>/data with the binaries of --bin (default Homebrew's postgresql@17; the
major version must be 17): `initdb -E UTF8 --locale=C`, scram-sha-256, superuser `postgres` with a
random password, started with LC_ALL=C, listening on 127.0.0.1 only, on a free port, and on no Unix
socket. It writes <dir>/conninfo (the connection string) and <dir>/password (mode 0600) and prints the
two exports the tests and the local servers read:

    export ATLAS_LEDGER_TEST_PG=<dir>/conninfo
    export ATLAS_LEDGER_TEST_PG_PASSWORD=<dir>/password

Unless --durable, it runs with the test settings (fsync and full_page_writes off, synchronous_commit
local, and a synchronous standby that never comes, `atlas_test_none`, so a commit that asks for it
waits): fast, and no evidence of a durable store's times. `stop` stops it (the directory stays; delete
it when done). Nothing goes into launchd and nothing starts at login.

`check` reads the two variables and connects with the driver (deploy/.pydeps or the image's): the
server must answer and be PostgreSQL 17 in UTF8, and with --settings run with the test settings (what
deploy/tests need). It exits 2 with what to do when not.
"""

import argparse
import os
import re
import secrets
import socket
import stat
import subprocess
import sys
from pathlib import Path

DEFAULT_BIN = "/opt/homebrew/opt/postgresql@17/bin"
MAJOR = 17
STANDBY = "atlas_test_none"
TEST_SETTINGS = (("fsync", "off"), ("full_page_writes", "off"), ("synchronous_commit", "local"),
                 ("synchronous_standby_names", STANDBY))
ENV_CONNINFO, ENV_PASSWORD = "ATLAS_LEDGER_TEST_PG", "ATLAS_LEDGER_TEST_PG_PASSWORD"
HERE = Path(__file__).resolve().parent
HOW = (f"start one with `python3 {HERE / 'pgtemp.py'} start --dir <new directory>` (PostgreSQL {MAJOR}; "
       "on a Mac Homebrew's postgresql@17) and export the two lines it prints; see atlas/README.md, Local PostgreSQL")


class UsageError(Exception):
    """The tests or a local server cannot run: no PostgreSQL 17 as they need it."""


def _bin(directory, name):
    path = Path(directory) / name
    if not path.is_file():
        raise UsageError(f"{path} does not exist: --bin names the binaries of PostgreSQL {MAJOR}")
    return str(path)


def _major(directory):
    out = subprocess.run([_bin(directory, "postgres"), "--version"], capture_output=True, text=True, check=True).stdout
    m = re.search(r"\(PostgreSQL\) ([0-9]+)(\.[0-9]+)?", out)  # postgres (PostgreSQL) 17.12 (Homebrew)
    if not m:
        raise UsageError(f"cannot read the version of {directory}/postgres: {out.strip()}")
    return int(m.group(1)), m.group(1) + (m.group(2) or "")


def _free_port():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def start(directory, bin_dir=DEFAULT_BIN, durable=False):
    d = Path(directory).resolve()
    if d.exists() and any(d.iterdir()):
        raise UsageError(f"{d} is not empty: give a new directory")
    major, version = _major(bin_dir)
    if major != MAJOR:
        raise UsageError(f"{bin_dir} holds PostgreSQL {version}, not {MAJOR}")
    d.mkdir(parents=True, exist_ok=True, mode=0o700)
    os.chmod(d, 0o700)
    env = {**os.environ, "LC_ALL": "C", "LANG": "C"}
    password = d / "password"
    fd = os.open(password, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(secrets.token_urlsafe(24) + "\n")
    with open(d / "initdb.log", "w") as log:
        subprocess.run([_bin(bin_dir, "initdb"), "-D", str(d / "data"), "-U", "postgres", "-A", "scram-sha-256",
                        f"--pwfile={password}", "-E", "UTF8", "--locale=C"], env=env, stdout=log, stderr=subprocess.STDOUT,
                       check=True)
    settings = () if durable else TEST_SETTINGS
    for attempt in range(3):
        port = _free_port()
        options = " ".join([f"-c listen_addresses=127.0.0.1 -c port={port} -c unix_socket_directories=",
                            *(f"-c {k}={v}" for k, v in settings)])
        r = subprocess.run([_bin(bin_dir, "pg_ctl"), "-D", str(d / "data"), "-l", str(d / "server.log"), "-w", "-t", "60",
                            "-o", options, "start"], env=env, capture_output=True, text=True)
        if r.returncode == 0:
            break
    else:
        raise UsageError(f"PostgreSQL did not start: see {d / 'server.log'}")
    (d / "conninfo").write_text(f"host=127.0.0.1 port={port} dbname=postgres user=postgres sslmode=disable\n")
    os.chmod(d / "conninfo", 0o600)
    print(f"export {ENV_CONNINFO}={d / 'conninfo'}")
    print(f"export {ENV_PASSWORD}={password}")


def stop(directory, bin_dir=DEFAULT_BIN):
    d = Path(directory).resolve()
    if not (d / "data" / "PG_VERSION").is_file():
        raise UsageError(f"{d} holds no cluster made by pgtemp.py")
    r = subprocess.run([_bin(bin_dir, "pg_ctl"), "-D", str(d / "data"), "-m", "fast", "-w", "-t", "60", "stop"],
                       env={**os.environ, "LC_ALL": "C"}, capture_output=True, text=True)
    if r.returncode != 0 and "is the server running" not in r.stderr:
        raise UsageError(f"pg_ctl stop failed: {r.stderr.strip()}")


def files(env=None):
    """The two files the variables name, both present; UsageError otherwise."""
    env = os.environ if env is None else env
    out = []
    for name in (ENV_CONNINFO, ENV_PASSWORD):
        value = env.get(name)
        if not value:
            raise UsageError(f"{name} is not set: the ledger's tests and local servers need a temporary PostgreSQL {MAJOR}; {HOW}")
        if not Path(value).is_file():
            raise UsageError(f"{name} names {value}, which is not a file; {HOW}")
        mode = stat.S_IMODE(os.stat(value).st_mode)
        if name == ENV_PASSWORD and mode & 0o077:
            raise UsageError(f"{value} is readable by others (mode {mode:o}): the password file is 0600")
    return Path(env[ENV_CONNINFO]), Path(env[ENV_PASSWORD])


def check(settings=False, env=None):
    """Connect as the tests do and check the server; returns its version. UsageError when it does not fit."""
    conninfo, password = files(env)
    sys.path.insert(0, str(HERE))
    try:
        from atlas_server import ledger as L
        config = L.PgConfig.from_files(conninfo, password)
        pg = L.driver()
    except Exception as e:
        raise UsageError(f"cannot use the PostgreSQL driver or the connection files: {e}; install the driver with "
                         "`python3 -m pip install --require-hashes --only-binary=:all: --no-deps --no-cache-dir "
                         f"--target {HERE / '.pydeps'} -r {HERE / 'requirements.txt'}`") from None
    try:
        with pg.connect(**config.params("atlas-ledger-check"), password=config.password, autocommit=True) as conn:
            version = conn.execute("SHOW server_version").fetchone()[0]
            number = int(conn.execute("SHOW server_version_num").fetchone()[0])
            encoding = conn.execute("SHOW server_encoding").fetchone()[0]
            got = {k: conn.execute(f"SHOW {k}").fetchone()[0] for k, _ in TEST_SETTINGS}
    except pg.Error as e:
        raise UsageError(f"PostgreSQL at {config.describe()} does not answer ({type(e).__name__}); {HOW}") from None
    if number // 10000 != MAJOR:
        raise UsageError(f"PostgreSQL at {config.describe()} is {version}, not {MAJOR}; {HOW}")
    if encoding != "UTF8":
        raise UsageError(f"PostgreSQL at {config.describe()} is in {encoding}, not UTF8; {HOW}")
    if settings:
        wrong = [f"{k}={got[k]} (not {v})" for k, v in TEST_SETTINGS if got[k] != v]
        if wrong:
            raise UsageError(f"PostgreSQL at {config.describe()} does not run with the test settings: {', '.join(wrong)}; "
                             f"start it without --durable; {HOW}")
    return version


def main(argv=None):
    ap = argparse.ArgumentParser(prog="pgtemp.py", description="A temporary PostgreSQL 17 for the ledger's tests.")
    sub = ap.add_subparsers(dest="command", required=True)
    s = sub.add_parser("start", help="make and start a cluster in a new directory")
    s.add_argument("--dir", required=True)
    s.add_argument("--bin", default=DEFAULT_BIN, help=f"PostgreSQL {MAJOR}'s binaries (default {DEFAULT_BIN})")
    s.add_argument("--durable", action="store_true", help="without the test settings (fsync on, no standby to wait for)")
    t = sub.add_parser("stop", help="stop the cluster of a directory")
    t.add_argument("--dir", required=True)
    t.add_argument("--bin", default=DEFAULT_BIN)
    c = sub.add_parser("check", help="check the server the two variables name")
    c.add_argument("--settings", action="store_true", help="also the test settings")
    args = ap.parse_args(argv)
    try:
        if args.command == "start":
            start(args.dir, args.bin, args.durable)
        elif args.command == "stop":
            stop(args.dir, args.bin)
        else:
            print(f"PostgreSQL {check(args.settings)}")
    except UsageError as e:
        print(f"pgtemp.py: {e}", file=sys.stderr)
        return 2
    except subprocess.CalledProcessError as e:
        print(f"pgtemp.py: {Path(e.cmd[0]).name} failed with {e.returncode}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
