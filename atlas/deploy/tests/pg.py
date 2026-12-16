"""The temporary PostgreSQL of the ledger's tests (deploy/pgtemp.py): its connection, a new schema for each
case (the instance is thrown away whole after the run, so nothing is dropped one by one), and a TCP relay
that can cut the server off."""

import os
import secrets
import socket
import threading

import pgtemp
from atlas_server import ledger as L

CONNINFO, PASSWORD = pgtemp.files()
CONFIG = L.PgConfig.from_files(CONNINFO, PASSWORD)


def new_schema():
    return "t_" + secrets.token_hex(6)


def admin(config=CONFIG):
    """A connection of the test's own (the instance's superuser), autocommit."""
    return L.driver().connect(**config.params("atlas-ledger-test"), password=config.password, autocommit=True)


def port():
    return int(CONFIG.params("x")["port"])


def rows(schema, columns="seq, id, prev, hash, expect, mode, type, subject, body"):
    with admin() as conn:
        return conn.execute(f'SELECT {columns} FROM "{schema}".events ORDER BY seq').fetchall()


def terminate(pid):
    with admin() as conn:
        return conn.execute("SELECT pg_terminate_backend(%s, 5000)", (pid,)).fetchone()[0]


class Relay:
    """A TCP relay on 127.0.0.1 to the test PostgreSQL. cut() closes every connection through it and
    refuses new ones until resume(); drop_next_answer() drops the next bytes the server sends on any
    connection and closes that connection (the server has done what it was asked; the client never hears)."""

    def __init__(self):
        self.target = ("127.0.0.1", port())
        self._sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        self._sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        self._sock.bind(("127.0.0.1", 0))
        self._sock.listen(16)
        self._sock.settimeout(0.2)
        self.port = self._sock.getsockname()[1]
        self._lock = threading.Lock()
        self._pairs = []
        self._open = True
        self._closed = False
        self._drop_next = False
        threading.Thread(target=self._accept, daemon=True).start()

    def config(self, **params):
        return CONFIG.with_params(port=self.port, **params)

    def _accept(self):
        while not self._closed:
            try:
                client, _ = self._sock.accept()
            except (socket.timeout, OSError):
                continue
            if not self._open:
                _shut(client)
                continue
            try:
                server = socket.create_connection(self.target, timeout=5)
                server.settimeout(None)
            except OSError:
                _shut(client)
                continue
            client.settimeout(None)
            with self._lock:
                self._pairs.append((client, server))
            threading.Thread(target=self._pump, args=(client, server, False), daemon=True).start()
            threading.Thread(target=self._pump, args=(server, client, True), daemon=True).start()

    def _pump(self, src, dst, answers):
        try:
            while True:
                data = src.recv(65536)
                if not data:
                    break
                if answers:
                    with self._lock:
                        drop, self._drop_next = self._drop_next, False
                    if drop:
                        break
                dst.sendall(data)
        except OSError:
            pass
        finally:
            _shut(src)
            _shut(dst)

    def drop_next_answer(self):
        with self._lock:
            self._drop_next = True

    def cut(self):
        with self._lock:
            self._open = False
            pairs, self._pairs = self._pairs, []
        for a, b in pairs:
            _shut(a)
            _shut(b)

    def resume(self):
        self._open = True

    def close(self):
        self._closed = True
        self.cut()
        self._sock.close()


def _shut(s):
    try:
        s.shutdown(socket.SHUT_RDWR)
    except OSError:
        pass
    try:
        s.close()
    except OSError:
        pass


def env_without_postgresql():
    return {k: v for k, v in os.environ.items() if k not in (pgtemp.ENV_CONNINFO, pgtemp.ENV_PASSWORD)}
