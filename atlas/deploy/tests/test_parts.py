"""An upload in parts, on the server (atlas_server/store.py `receive_part`; koine/0.4/A00/T03): what is taken, in what order and
how much of it, that readers see whole bundles only, which bundles stay, and files the volume no longer has as uploaded.
`# case n` is the row of koine's progress/data/koine-0.4/a00-t03-cases.tsv."""

import contextlib
import errno
import gzip
import hashlib
import io
import json
import os
import shutil
import socket
import tempfile
import threading
import unittest
import uuid
from concurrent.futures import ThreadPoolExecutor
from itertools import pairwise
from pathlib import Path
from unittest import mock

from atlas_server import bundle as bundle_rules
from atlas_server import inbound, patch, server, store, turns
from atlas_server.store import Store

from .helpers import COMMIT, TOKEN, bad_tars, bundle_tar, entry, manifest_for, memory, tar_gz
from .test_patch import by_numbers, text
from .test_pusher import Clock
from .test_server import USER, Servers

A, B, C, D = (c * 40 for c in "abcd")
DOC = "docs/plans-0.json"


def sha(data):
    return hashlib.sha256(data).hexdigest()


def bundle(head=A, note="one", n=1000, **more):
    """The files of a bundle, written as the extractor writes them: `n` entities that name the commit `head`, one of them with
    the text `note`."""
    entities = [{"id": f"e{i}", "src": {"sha": head, "line": i}, "text": note if i == 7 else f"entity {i}"} for i in range(n)]
    return {
        "core.json": text({"schema": 1, "generatedAt": f"{head[0]} {note}", "repos": [{"key": "casxi-build", "head": head}], "entities": entities}),
        "timeline.json": text({"commits": [f"commit {i}" for i in range(500)], "events": []}),
        "backlinks.json": text({f"e{i}": [i, i + 1] for i in range(300)}),
        "search.json": b"[]",
        DOC: text({"plans/a.md": "# A " * 400, "plans/b.md": note}),
        **more,
    }


def patches(old, new):
    """The members that make `new` of `old`: of what changed the patch, or the file where there is none."""
    out, heads = [], [json.loads(files["core.json"])["repos"][0]["head"] for files in (old, new) if files]
    for name, data in new.items():
        if old.get(name) != data:
            made = patch.make(name, old.get(name), data, [heads])
            out.append((name, data) if made is None else (name + ".patch", made))
    return out


class PartsCase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.volume, self.now = Path(self.tmp.name) / "volume", Clock()
        self.start()
        self.addCleanup(lambda: self.s.stop())

    def start(self):
        self.s = Servers(self.tmp.name, Store(self.volume, now=self.now))

    def again(self):
        """The server starts anew on its volume."""
        self.s.stop()
        self.start()

    @property
    def store(self):
        return self.s.store

    def part(self, files, members=None, base=None, seq=None, manifest=None, generator=None, put=None):
        """PUT a part of the bundle of `files` (all of them, or `members`), made from the current one unless `base` and `seq` say
        otherwise; returns the status and the answer."""
        cur = self.store.current()
        body = tar_gz([("manifest.json", manifest or manifest_for(files)), *(files.items() if members is None else members)])
        return (put or self.s.put)(body, {
            "X-Atlas-Base": base or (cur.sha("manifest.json") if cur else "none"), "X-Atlas-Seq": str(self.store.seq + 1 if seq is None else seq),
            **({"X-Atlas-Generator": generator} if generator else {})})

    def stored(self, files, members=None, **kw):
        status, answer = self.part(files, members, **kw)
        self.assertEqual(status, 201, answer.get("error"))
        return answer["stored"]

    def data(self, name, query="", **headers):
        status, h, body = self.s.get(f"/data/{name}{query}", {**USER, "Accept-Encoding": "gzip", **headers})
        return status, h, gzip.decompress(body) if h.get("content-encoding") == "gzip" else body

    def assert_serves(self, files):
        """Every file of the current bundle is this one, plain and compressed."""
        cur = self.store.current()
        self.assertEqual(set(cur.files), {*files, "manifest.json"})
        for name, data in files.items():
            with self.subTest(name):
                status, h, got = self.data(name)
                self.assertEqual((status, got, h["etag"]), (200, data, f'W/"{sha(data)}"'))
                self.assertEqual(self.data(name, **{"Accept-Encoding": "identity"})[2], data)
                self.assertEqual("content-encoding" in h, name in cur.gzipped)

    def staged(self):
        """The files in staging."""
        return sorted(p.name for p in (self.volume / "staging").rglob("*") if p.is_file())

    def inode(self, name, of=None):
        return os.stat((of or self.store.current()).path / name).st_ino

    def damage(self, name, of=None):
        """Another byte in the middle of a file of the volume, in place: every bundle that shares it has it."""
        path = (of or self.store.current()).path / name
        with open(path, "r+b") as f:
            f.seek(path.stat().st_size // 2)
            byte = f.read(1)
            f.seek(-1, os.SEEK_CUR)
            f.write(bytes([byte[0] ^ 1]))


class ReceiveTest(PartsCase):
    def test_a_patch_makes_the_next_bundle(self):
        # case 1
        one, two = bundle(A), {**bundle(B, "two"), "docs/new-0.json": b"{}"}
        self.assertEqual(self.part(one)[1]["seq"], 1)
        first = self.store.current()
        members = patches(one, two)
        self.assertEqual(sorted(name for name, _ in members), ["core.json.patch", "docs/new-0.json", DOC + ".patch"])
        status, answer = self.part(two, members, generator=COMMIT)
        self.assertEqual((status, answer["seq"], self.store.current().meta["seq"], answer["current"]["generator"]), (201, 2, 2, COMMIT))
        self.assertEqual((answer["current"]["manifest"], answer["patch"]), (sha(manifest_for(two)), {"every": 0}))
        self.assert_serves(two)
        for name in ("timeline.json", "timeline.json.gz", "backlinks.json", "backlinks.json.gz", "search.json"):
            self.assertEqual(self.inode(name), self.inode(name, first))
        self.assertNotEqual(self.inode("core.json"), self.inode("core.json", first))
        self.assertEqual((self.staged(), [b.id for b in self.store.kept()]), ([], [answer["stored"], first.id]))
        self.assertRegex(self.s.logs[-1], r"^upload stored \S+ seq=2 build=\w+ files=6: 1 files, 2 patches, body=\d+ generator=1664344aaaaa$")
        # Gone again, and nothing else: only the manifest is sent.
        three = {name: data for name, data in two.items() if name != "docs/new-0.json"}
        self.stored(three, [])
        self.assert_serves(three)

    def test_another_base_is_refused_with_what_there_is(self):
        # case 2
        one, two = bundle(A), bundle(B, "two")
        status, answer = self.part(one, base="0" * 64)  # there is none
        self.assertEqual((status, answer["files"], answer["seq"], answer["current"]), (409, {}, 0, None))
        self.assertEqual(self.data("core.json")[0], 404)
        self.stored(one)
        for base, seq in (("0" * 64, 2), ("none", 2), ("none", 1)):
            status, answer = self.part(two, patches(one, two), base=base, seq=seq)
            self.assertEqual((status, answer["seq"], answer["current"]["id"], answer["current"]["manifest"], answer["files"]),
                             (409, 1, self.store.current().id, sha(manifest_for(one)), {name: sha(data) for name, data in one.items()}))
        self.assert_serves(one)
        self.assertEqual(self.staged(), [])

    def test_a_patch_from_before_a_way_back_is_refused(self):
        # case 3: the base is right again, its number is not.
        one, two = bundle(A), bundle(B, "two")
        first, base = self.stored(one), sha(manifest_for(one))
        old = dict(files=two, members=patches(one, two), base=base, seq=2)
        self.stored(**old)
        self.assertEqual(self.s.put(headers={"X-Atlas-Activate": first})[1]["seq"], 3)
        self.assertEqual(self.part(**old)[0], 409)
        self.assert_serves(one)
        self.stored(two, patches(one, two), seq=4)

    def test_the_wrong_order(self):
        # case 4
        one, two, three = bundle(A), bundle(B, "two"), bundle(C, "three")
        self.stored(one)
        second = dict(files=two, members=patches(one, two), base=sha(manifest_for(one)), seq=2)
        third = dict(files=three, members=patches(two, three), base=sha(manifest_for(two)), seq=3)
        self.assertEqual([self.part(**p)[0] for p in (third, second, third)], [409, 201, 201])
        self.assertEqual(self.store.seq, 3)
        self.assert_serves(three)

    def test_the_same_twice(self):
        # case 5
        one, two = bundle(A), bundle(B, "two")
        self.stored(one)
        again = dict(files=two, members=patches(one, two), base=sha(manifest_for(one)), seq=2, generator=COMMIT)
        stored = self.stored(**again)
        files = {name: self.inode(name) for name in two}
        status, answer = self.part(**again)
        self.assertEqual((status, answer["unchanged"], answer["seq"], answer["current"]["id"]), (200, stored, 2, stored))
        self.assertEqual({name: self.inode(name) for name in two}, files)
        self.assertRegex(self.s.logs[-1], r"^upload unchanged \S+ seq=2 ")
        self.assertEqual(self.part(two, [])[0], 201)  # without a generator
        self.assertEqual(self.part(**again)[0], 409)
        self.assertEqual(self.store.seq, 3)
        # Of another generator it is another bundle, of the same files.
        self.assertEqual(self.part(two, [], generator="2" * 40)[1]["seq"], 4)
        self.assertEqual({name: self.inode(name) for name in two}, files)
        # A larger one too, though nobody looks at its files any more: it has more in it than may stand between two of them.
        three = {**two, "docs/made-0.json": json.dumps(["x" * 90] * 5000).encode()}
        again = dict(files=three, members=[("docs/made-0.json", three["docs/made-0.json"])], base=sha(manifest_for(two)), seq=5)
        self.assertEqual([self.part(**again)[0] for _ in range(2)], [201, 200])
        # An answer that waits for a large body is not lost: the server reads it to its end (64 MiB at most).
        big = os.urandom(3 << 20).hex().encode()
        self.assertEqual(self.part(two, [("core.json", b'"' + big + b'"')], base="0" * 64)[0], 409)
        self.assertEqual(self.s.put(bytes(30 << 20), {"X-Atlas-Base": "none", "X-Atlas-Seq": "1"})[0], 400)  # no gzip at all

    def test_parts_make_it_whole_and_then_current(self):
        # case 11
        files = bundle(A)
        first, *rest = [[member] for member in files.items()]
        status, answer = self.part(files, first)
        self.assertEqual((status, answer["missing"], answer["current"]), (202, [name for [(name, _)] in rest], None))
        self.assertEqual((self.data("core.json")[0], json.loads(self.data("core.json")[2])), (404, {"error": "no data bundle yet"}))
        for part in rest[:-1]:
            self.assertEqual(self.part(files, part)[0], 202)
        self.assertRegex(self.s.logs[-1], r"^upload not whole yet: 1 files, 0 patches, body=\d+, 1 files missing$")
        self.assertIsNone(self.store.current())
        self.assertEqual(self.part(files, rest[-1])[0], 201)
        self.assert_serves(files)
        # And from a bundle: until the last part it is the one that is served.
        two = {**bundle(B, "two"), "docs/a-0.json": b"[1]", "docs/b-0.json": b"[2]"}
        members = patches(files, two)
        for member in members[:-1]:
            self.assertEqual(self.part(two, [member])[0], 202)
        self.assert_serves(files)
        self.assertEqual(self.part(two, members[-1:])[0], 201)
        self.assert_serves(two)

    def test_parts_twice_and_in_the_wrong_order(self):
        # case 12
        files = bundle(A)
        parts = [[member] for member in files.items()]
        order = [parts[3], parts[1], parts[3], parts[1] + parts[0], parts[4]]
        self.assertEqual([len(self.part(files, part)[1]["missing"]) for part in order], [4, 3, 3, 2, 1])
        self.assertEqual(self.part(files, parts[2])[0], 201)
        self.assert_serves(files)
        # An earlier request that comes late takes nothing from the upload that goes on.
        cur, two = self.store.current().sha("manifest.json"), bundle(B, "two")
        self.assertEqual(self.part(two, [("core.json", two["core.json"])])[1]["missing"], [DOC])
        self.assertEqual(self.part(files, parts[2], base="none", seq=1)[0], 200)
        self.assertEqual(self.part(two, [(DOC, two[DOC])], base=cur, seq=2)[0], 201)
        self.assert_serves(two)

    def test_a_part_that_breaks_off(self):
        # case 12: what came whole before it stays, and the file it broke off in does not.
        files = bundle(A)
        names = list(files)
        self.assertEqual(len(self.part(files, [(names[0], files[names[0]])])[1]["missing"]), 4)
        noise = text({"noise": os.urandom(200_000).hex()})
        files = {**files, "docs/noise-0.json": noise}
        self.part(files, [])
        ended, receive = threading.Event(), self.store.receive_part

        def receiving(*args):
            try:
                return receive(*args)
            finally:
                ended.set()

        def half(body, headers):
            head = "".join(f"{k}: {v}\r\n" for k, v in {**headers, "Host": "x", "Authorization": f"Bearer {TOKEN}", "Content-Length": len(body)}.items())
            with socket.create_connection(("127.0.0.1", self.s.upload.server_port), timeout=30) as c:
                c.sendall(f"PUT /api/bundle HTTP/1.1\r\n{head}\r\n".encode() + body[:len(body) // 2])

        with mock.patch.object(self.store, "receive_part", receiving):
            self.part(files, [(names[1], files[names[1]]), ("docs/noise-0.json", noise)], put=half)
            self.assertTrue(ended.wait(30))
        self.assertEqual(self.staged(), [names[1], names[1] + ".gz"])
        status, answer = self.part(files, [])  # it asks what is missing
        self.assertEqual((status, answer["missing"]), (202, [name for name in files if name != names[1]]))
        self.assertEqual(self.part(files, [(name, files[name]) for name in answer["missing"]])[0], 201)
        self.assert_serves(files)

    def test_a_new_start_between_two_parts(self):
        # case 12
        files = bundle(A)
        names = list(files)
        self.part(files, [(names[0], files[names[0]])])
        self.again()
        self.assertEqual(self.staged(), [])
        status, answer = self.part(files, [(names[1], files[names[1]])])
        self.assertEqual((status, answer["missing"]), (202, [name for name in names if name != names[1]]))
        self.assertEqual(self.part(files, [(name, files[name]) for name in answer["missing"]])[0], 201)
        self.assert_serves(files)

    def test_a_whole_bundle_and_then_a_patch(self):
        # case 14: an older pusher, then a newer one.
        one, two = bundle(A), bundle(B, "two")
        self.assertEqual(self.s.put(bundle_tar(one))[0], 201)
        self.part({**two, "docs/x-0.json": b"{}"}, [])  # an upload that did not end goes with the next, of whichever kind
        self.assertEqual(self.s.put(bundle_tar(bundle(C)))[1]["seq"], 2)
        self.assertEqual(self.staged(), [])
        self.assertEqual(self.s.put(bundle_tar(one))[1]["seq"], 3)
        self.stored(two, patches(one, two))
        self.assert_serves(two)


class RefusalsTest(PartsCase):
    """What a part may not be. None of it changes what is served, and the server goes on."""

    def setUp(self):
        super().setUp()
        self.one, self.two = bundle(A), bundle(B, "two")
        self.stored(self.one)
        self.patch = dict(patches(self.one, self.two))["core.json.patch"]

    def refused(self, status, files, members, why=".", **kw):
        got, answer = self.part(files, members, **kw)
        self.assertEqual(got, status, answer)
        self.assertRegex(answer["error"], why)
        self.assertEqual((answer["seq"], self.store.seq, self.data("core.json")[2]), (1, 1, self.one["core.json"]))
        return answer

    def headed(self, **changes):
        """The patch with another head."""
        line, new = self.patch.split(b"\n", 1)
        return text({**json.loads(line), **changes}) + b"\n" + new

    def test_sizes(self):
        # case 30
        with mock.patch.object(store, "MAX_PART", 1000):
            self.refused(413, self.two, [("core.json", self.two["core.json"])], "compressed")
        c = "PUT /api/bundle HTTP/1.1\r\nHost: x\r\nX-Atlas-Base: none\r\nX-Atlas-Seq: 1\r\n"
        with socket.create_connection(("127.0.0.1", self.s.upload.server_port), timeout=30) as s:
            s.sendall(f"{c}Authorization: Bearer {TOKEN}\r\nContent-Length: {(64 << 20) + 1}\r\n\r\n".encode())
            self.assertIn(b" 413 ", s.recv(1000))  # by its length, before any of it
        self.refused(413, self.two, [("core.json", self.two["core.json"] + b" ")], "larger than the file")
        self.refused(413, self.two, [("search.json.patch", self.patch)], "larger than the file")
        self.refused(413, self.two, [("core.json.patch", self.headed(new=[len(self.two["core.json"]) + 1, "a" * 64]))], "makes")
        other = {**self.two, "core.json": self.two["core.json"] + b" "}
        self.refused(413, other, [("core.json.patch", self.patch)], "not those of the manifest")
        m = json.loads(manifest_for(self.two))
        m["files"][0]["bytes"] = 512 << 20
        self.refused(413, self.two, [], "larger than 512 MiB", manifest=text(m))
        m["files"] = [{"file": f"docs/x-{n}.json", "bytes": 1, "sha256": "a" * 64} for n in range(4097)]
        self.refused(413, self.two, [], "more than 4096 files", manifest=text(m))
        self.assertEqual(self.staged(), [])

    def test_a_bomb_stops_early(self):
        # case 30: 200 MiB of zeros in some 200 KB, after the manifest and before it.
        zeros, manifest = gzip.compress(bytes(1 << 20)) * 200, entry("manifest.json", manifest_for(self.two))
        core = entry("core.json", b"", size=b"%011o\0" % (200 << 20))
        with mock.patch.object(store, "_new_file", side_effect=AssertionError("nothing may be written")):
            headers = {"X-Atlas-Base": self.store.current().sha("manifest.json"), "X-Atlas-Seq": "2"}
            for before, status in ((manifest + core, 413), (b"", 400), (core, 400)):
                self.assertEqual(self.s.put(gzip.compress(before) + zeros, headers)[0], status)

    def test_names(self):
        # case 31
        for name in ("core.json.patch.patch", "manifest.json.patch", "../core.json.patch", "docs/../core.json", "/core.json", "core.json.gz", "x.patch", ".patch", "docs/A-0.json"):
            with self.subTest(name):
                self.refused(400, self.two, [(name, self.patch)], "not a bundle path")
        self.refused(422, self.two, [("docs/other-0.json.patch", self.patch)], "is not in the manifest")
        self.refused(422, self.two, [("docs/other-0.json", b"{}")], "is not in the manifest")
        self.refused(400, self.two, [("core.json", self.two["core.json"]), ("core.json.patch", self.patch)], "whole and as a patch")
        self.refused(400, self.two, [("core.json.patch", self.patch), ("core.json", self.two["core.json"])], "whole and as a patch")
        self.refused(400, self.two, [("core.json.patch", self.patch)] * 2, "appears twice")
        self.refused(400, self.two, [("manifest.json", b"{}")], "appears twice")
        status, answer = self.s.put(tar_gz([("core.json", self.two["core.json"]), ("manifest.json", manifest_for(self.two))]),
                                    {"X-Atlas-Base": self.store.current().sha("manifest.json"), "X-Atlas-Seq": "2"})
        self.assertEqual((status, "does not begin with" in answer["error"]), (400, True))
        self.assertEqual(self.part(self.two, [], manifest=manifest_for(self.two, schema=2))[0], 409)
        self.refused(400, self.two, [], "not JSON", manifest=b"[" * 200_000)

    def test_only_plain_ustar_is_read(self):
        # cases 5, 30, 31: in a whole bundle, in a part, and in what comes twice, where nobody looks at the files any more.
        cur, again = self.store.current().sha("manifest.json"), {"X-Atlas-Base": "none", "X-Atlas-Seq": "1"}
        one, two = ([("manifest.json", manifest_for(files)), *files.items()] for files in (self.one, self.two))
        self.assertEqual(self.s.put(tar_gz(one), again)[0], 200)
        for way, files, headers in (("whole", two, {}), ("a part", two, {"X-Atlas-Base": cur, "X-Atlas-Seq": "2"}), ("twice", one, again)):
            for what, (status, why, body) in bad_tars(files).items():
                with self.subTest(f"{way}: {what}"):
                    with memory() as most:
                        got, answer = self.s.put(body, headers)
                    self.assertEqual((got, answer["seq"], self.data("core.json")[2]), (status, 1, self.one["core.json"]), answer)
                    self.assertRegex(answer["error"], why)
                    self.assertLess(most[0], 8)
        self.assertEqual(self.s.put(tar_gz(one), again)[0], 200)
        # What comes twice may be no larger than its manifest says either.
        self.refused(413, self.one, [("core.json", self.one["core.json"] + b" ")], "larger than the file", base="none", seq=1)
        self.stored(self.two)

    def test_headers(self):
        for headers in ({"X-Atlas-Base": "none"}, {"X-Atlas-Seq": "2"}, {"X-Atlas-Base": "x", "X-Atlas-Seq": "2"}, {"X-Atlas-Base": "none", "X-Atlas-Seq": "-1"},
                        {"X-Atlas-Base": "none", "X-Atlas-Seq": "two"}, {"X-Atlas-Base": "none", "X-Atlas-Seq": "9" * 16}, {"X-Atlas-Base": "none", "X-Atlas-Seq": "2"}):
            with self.subTest(headers):  # the last one: no body
                self.assertEqual(self.s.put(b"" if headers.get("X-Atlas-Seq") == "2" and len(headers) == 2 else b"x", headers)[0], 400)
        self.assertEqual(self.s.put(b"x", {"X-Atlas-Compare": "a" * 64})[0], 400)

    def test_heads(self):
        # case 32: each of test_patch.HeadTest is refused by the one function that reads a head; here it comes through the port.
        for made in (b"not JSON\n", b"[" * 5000 + b"\n", b"no line end", b"", self.headed(v=2), self.headed(swap=[["x", B]]), self.headed(more=1), self.headed(file=DOC),
                     self.headed(old=[1, "a" * 64]), self.patch + b"x", self.patch[:-1],
                     self.headed(body={"is": "{", "count": 1, "parts": [["=", 0, int("9" * 4299), 1, 9]] * 12})):
            with self.subTest(made[:40]):
                self.refused(400, self.two, [("core.json.patch", made)])
        self.assertEqual(self.staged(), [])
        self.stored(self.two, patches(self.one, self.two))  # it goes on

    def test_digests(self):
        # case 33
        wrong = self.two["core.json"].replace(b'"two"', b'"tow"')
        answer = self.refused(422, self.two, [("core.json", wrong), (DOC, self.two[DOC])])
        self.assertEqual((answer["files"], answer["missing"]), (["core.json"], ["core.json"]))  # the other one came
        self.refused(422, self.two, [("core.json.patch", self.headed(new=[len(self.two["core.json"]), "a" * 64]))])
        self.refused(422, self.two, [("core.json.patch", self.headed(old=[len(self.one["core.json"]), "a" * 64]))])
        self.refused(422, self.two, [("core.json.patch", self.headed(swap=[[A, C]]))])
        # What the patch is made from is not as it was: another byte, too short, gone.
        path, data = self.store.current().path / "core.json", self.one["core.json"]
        for was in (data.replace(b"entity 9", b"entity 8"), data[:-5000], None):
            path.unlink()
            if was is not None:
                path.write_bytes(was)
            answer = self.part(self.two, [("core.json.patch", self.patch)])
            self.assertEqual((answer[0], answer[1]["files"]), (422, ["core.json"]))
        self.assertEqual(self.part(self.two, [("core.json", self.two["core.json"])])[0], 201)
        self.assert_serves(self.two)

    def test_what_is_promised_and_never_comes(self):
        # case 34
        for n in range(4):
            files = {**self.two, "docs/a-0.json": text(["x" * 3000, n]), "docs/b-0.json": b"[1]"}
            status, answer = self.part(files, [("docs/a-0.json", files["docs/a-0.json"])])
            self.assertEqual((status, answer["missing"], len(list((self.volume / "staging").iterdir()))), (202, ["core.json", DOC, "docs/b-0.json"], 1))
        staged = [p.stat() for p in (self.volume / "staging").rglob("*") if p.is_file() and p.suffix != ".gz"]
        self.assertLessEqual(sum(s.st_size for s in staged), sum(map(len, files.values())))
        self.assertEqual((self.store.seq, self.data("core.json")[2]), (1, self.one["core.json"]))

    def test_the_token(self):
        # case 35: the body is not read.
        body = tar_gz([("manifest.json", manifest_for(self.two)), *patches(self.one, self.two)])
        headers = {"X-Atlas-Base": self.store.current().sha("manifest.json"), "X-Atlas-Seq": "2"}
        with mock.patch.object(Store, "receive_part", side_effect=AssertionError), mock.patch.object(Store, "digests", side_effect=AssertionError):
            for token in (None, "wrong" * 8, TOKEN[:-1]):
                for sent, extra in ((body, headers), (b"", {"X-Atlas-Compare": headers["X-Atlas-Base"]})):
                    status, h, answer = self.s.call(self.s.upload, "PUT", "/api/bundle", sent, {"Content-Length": str(len(sent)), **extra, **({"Authorization": f"Bearer {token}"} if token else {})})
                    self.assertEqual((status, h["connection"], json.loads(answer)), (401, "close", {"error": "a valid bearer token is required"}))
        self.assertEqual(self.s.put(body, headers)[0], 201)

    def test_two_at_once(self):
        # The first is held where the server waits for the rest of its body.
        body = tar_gz([("manifest.json", manifest_for(self.two)), *patches(self.one, self.two)])
        head = {"Host": "x", "Authorization": f"Bearer {TOKEN}", "Content-Length": len(body), "X-Atlas-Base": self.store.current().sha("manifest.json"), "X-Atlas-Seq": 2}
        reading, read = threading.Event(), bundle_rules._Body.read

        def waits(of, n=-1):
            reading.set()
            return read(of, n)

        with mock.patch.object(bundle_rules._Body, "read", waits), socket.create_connection(("127.0.0.1", self.s.upload.server_port), timeout=30) as c:
            c.sendall("\r\n".join(["PUT /api/bundle HTTP/1.1", *(f"{k}: {v}" for k, v in head.items()), "", ""]).encode() + body[:100])
            self.assertTrue(reading.wait(30))
            self.refused(503, self.two, patches(self.one, self.two), "another upload is in progress")
            self.assertEqual(self.s.put(headers={"X-Atlas-Compare": "a" * 64})[0], 503)
            self.assertEqual(self.s.put(bundle_tar(self.two))[0], 503)
            c.sendall(body[100:])
            self.assertIn(b" 201 ", c.recv(1000))
        self.assert_serves(self.two)


class FailureTest(PartsCase):
    def test_a_full_volume(self):
        one, two = bundle(A), bundle(B, "two")
        self.stored(one)
        written = store._Written.write

        def write(file, data):
            if file.size + len(data) > 50_000:
                raise OSError(errno.ENOSPC, "No space left on device")
            written(file, data)

        with mock.patch.object(store._Written, "write", write):
            status, answer = self.part(two, patches(one, two))
        self.assertEqual((status, answer["error"], self.staged()), (507, "could not store the bundle: No space left on device", []))
        self.assert_serves(one)
        self.stored(two, patches(one, two))

    @mock.patch.object(store, "PIECE", 200)
    def test_a_switch_that_stops_at_any_step(self):
        # Each call of what the volume is changed by fails once, before it did anything and after it, the flush of each piece of a
        # file too. `killed`: the volume as it is when the process ends there. A start finds one whole bundle, whichever, and
        # nothing half made.
        one, two = bundle(A, n=5), {**bundle(B, "two", n=5), "docs/x-0.json": b"[1]"}
        body = tar_gz([("manifest.json", manifest_for(two)), *patches(one, two)])
        base, files = sha(manifest_for(one)), {sha(manifest_for(one)): one, sha(manifest_for(two)): two}
        whole = tar_gz([("manifest.json", manifest_for(one)), *one.items()])

        def assert_whole(s):
            cur = s.current()
            self.assertEqual(store._digests(cur), {**{name: sha(data) for name, data in files[cur.sha("manifest.json")].items()}, "manifest.json": cur.sha("manifest.json")})
            self.assertEqual((list(s.staging.iterdir()), sorted(p.name for p in s.bundles.iterdir())), ([], sorted(b.id for b in s.kept())))
            return cur.sha("manifest.json")

        def stopped_at(where, name, n, after):
            root, killed, calls = Path(self.tmp.name) / f"{name}-{n}-{after}", Path(self.tmp.name) / f"{name}-{n}-{after}-killed", []
            s, real = Store(root, now=self.now), getattr(where, name)
            self.assertEqual(s.receive_part(io.BytesIO(whole), len(whole), None, 1)[0], 201)

            def fail(*args, **kw):
                calls.append(name)
                if len(calls) != n:
                    return real(*args, **kw)
                if after:
                    real(*args, **kw)
                shutil.copytree(root, killed)
                raise OSError(errno.EIO, "stopped")

            with mock.patch.object(where, name, fail):
                try:
                    status = s.receive_part(io.BytesIO(body), len(body), base, 2)[0]
                except OSError:
                    status = 507
            if len(calls) < n:
                return False
            now = assert_whole(s)
            self.assertEqual((now == base, s.seq), (status == 507, 1 if status == 507 else 2))
            self.assertEqual(assert_whole(Store(root)), now)
            assert_whole(Store(killed))
            if status == 507:
                self.assertEqual(s.receive_part(io.BytesIO(body), len(body), base, 2)[0], 201)
            return True

        for where, name, least in ((os, "link", 4), (os, "replace", 2), (os, "fsync", 14), (store, "_write_json", 1)):
            for after in (False, True) if name != "fsync" else (False,):  # a sync that was done leaves nothing else than one that was not
                n = 1
                while stopped_at(where, name, n, after):
                    n += 1
                self.assertGreater(n, least, name)


class TurnsTest(PartsCase):
    """A file goes to the disk a piece at a time, and the commits of deliveries before each (atlas_server/turns.py)."""

    def setUp(self):
        super().setUp()
        self.one, self.two = bundle(A), bundle(B, "two")
        self.stored(self.one)
        self.runs, self.pool = inbound.Runs(self.volume / inbound.FILE, turn=self.store.turn), ThreadPoolExecutor(8)
        self.addCleanup(self.runs.close)
        self.addCleanup(self.pool.shutdown)
        # A wait that is not over by itself is seen: no case takes a minute.
        for what in (mock.patch.object(store, "PIECE", 5000), mock.patch.object(turns, "WAIT", 60)):
            what.start()
            self.addCleanup(what.stop)

    def upload(self, **kw):
        return self.pool.submit(lambda: self.part(self.two, patches(self.one, self.two), **kw)[0])

    def deliver(self):
        return self.pool.submit(self.runs.deliver, str(uuid.uuid4()), None)

    def test_all_of_a_file_is_flushed_and_little_at_once(self):
        flushed, fsync = {}, os.fsync  # by inode, the size at each

        def noted(fd):
            flushed.setdefault(os.fstat(fd).st_ino, [0]).append(os.fstat(fd).st_size)
            fsync(fd)

        def whole(files):
            body = tar_gz([("manifest.json", manifest_for(files)), *files.items()])
            self.assertEqual(self.s.put(body)[0], 201)

        def parts(files):
            self.stored(files, patches(self.one, files))

        # A file of a whole bundle is read and written by CHUNK, which is no less than a tar's end.
        for upload, files, most, least in ((parts, self.two, 2 * store.PIECE, 10), (whole, bundle(C, "three"), store.PIECE + 20_000, 3)):
            flushed.clear()
            with self.subTest(upload.__name__), mock.patch.object(os, "fsync", noted), mock.patch.object(bundle_rules, "CHUNK", 20_000):
                upload(files)
                for name in ("core.json", "core.json.gz", DOC):
                    sizes = flushed[self.inode(name)]
                    self.assertEqual(sizes[-1], (self.store.current().path / name).stat().st_size)
                    self.assertLessEqual(max(after - before for before, after in pairwise(sizes)), most)
                self.assertGreater(len(flushed[self.inode("core.json")]), least)
                self.assert_serves(files)

    def test_an_upload_waits_for_the_commits_that_are_there(self):
        asked, after, flush = threading.Event(), self.store.turn.after, mock.Mock(wraps=os.fsync)
        with mock.patch.object(self.store.turn, "after", lambda: asked.set() or after()), mock.patch.object(store.os, "fsync", flush):
            with self.store.turn.first():
                got = self.upload()
                self.assertTrue(asked.wait(30))
                self.assertEqual(self.deliver().result(30), 0)  # one that comes later waits for nobody, nor is it waited for
                flush.assert_not_called()
            self.assertEqual(got.result(30), 201)
        self.assert_serves(self.two)

    def test_an_upload_ends_however_many_commits_come(self):
        over, done = threading.Event(), []

        def come():
            while not over.is_set():
                done.append(self.runs.deliver(str(uuid.uuid4()), None))

        coming = [self.pool.submit(come) for _ in range(4)]
        try:
            self.assertEqual(self.upload().result(30), 201)
        finally:
            over.set()
        self.assertEqual({one.result(30) for one in coming}, {None})
        self.assertEqual(set(done), {0})
        self.assert_serves(self.two)

    def test_a_commit_that_does_not_end(self):
        with mock.patch.object(turns, "WAIT", 0.01), self.store.turn.first():
            self.assertEqual(self.upload().result(30), 201)
        self.assert_serves(self.two)

    def test_an_upload_that_fails_or_stands_still_holds_up_no_commit(self):
        with mock.patch.object(store._Flushed, "flush", side_effect=OSError(errno.ENOSPC, "No space left on device")):
            self.assertEqual(self.upload().result(30), 507)
        self.assertEqual(self.deliver().result(30), 0)
        # The other half of the body comes when a delivery is through, or never.
        ended, receive = threading.Semaphore(0), self.store.receive_part

        def receiving(*args):
            try:
                return receive(*args)
            finally:
                ended.release()

        def halves(rest):
            def put(body, headers):
                head = {**headers, "Host": "x", "Authorization": f"Bearer {TOKEN}", "Content-Length": len(body)}
                with socket.create_connection(("127.0.0.1", self.s.upload.server_port), timeout=30) as c:
                    c.sendall("\r\n".join(["PUT /api/bundle HTTP/1.1", *(f"{k}: {v}" for k, v in head.items()), "", ""]).encode() + body[:len(body) // 2])
                    self.assertEqual(self.deliver().result(30), 0)
                    self.assertFalse(ended.acquire(blocking=False))
                    if rest:
                        c.sendall(body[len(body) // 2:])
                        return int(c.recv(1000).split()[1]), None
                return None, None
            return put

        with mock.patch.object(self.store, "receive_part", receiving):
            self.assertIsNone(self.upload(put=halves(False)).result(30))
            self.assertTrue(ended.acquire(timeout=30))
            self.assertEqual(self.deliver().result(30), 0)
            self.assertEqual(self.upload(put=halves(True)).result(30), 201)
        self.assert_serves(self.two)

    def test_the_server_has_one_for_both(self):
        site, token = Path(self.tmp.name) / "site", Path(self.tmp.name) / "token"
        token.write_text(TOKEN)
        with mock.patch.object(server, "Store") as made, mock.patch.object(server.inbound_mod, "open_inbound", side_effect=SystemExit) as opened:
            self.assertRaises(SystemExit, server.serve, site, self.volume, token_file=token)
        self.assertIsInstance(made.call_args.kwargs["turn"], turns.Turns)
        self.assertIs(opened.call_args.args[-1], made.call_args.kwargs["turn"])


class MendTest(PartsCase):
    def digests(self):
        status, answer = self.s.put(headers={"X-Atlas-Compare": self.store.current().sha("manifest.json")})
        self.assertEqual(status, 200)
        return answer["files"]

    def wrong(self, files):
        listed = {**{name: sha(data) for name, data in files.items()}, "manifest.json": sha(manifest_for(files))}
        got = self.digests()
        self.assertEqual(set(got), set(listed))
        return [name for name in listed if got[name] != listed[name]]

    def mend(self, files, names):
        return self.part(files, [(name, files[name]) for name in names], seq=self.store.seq)

    def test_the_files_are_read_from_the_volume(self):
        # case 16, the server's side
        files = bundle(A)
        self.stored(files)
        self.assertEqual(self.wrong(files), [])
        self.assertEqual(self.s.put(headers={"X-Atlas-Compare": "a" * 64})[0], 409)
        self.assertEqual(self.s.logs[-2], "compare: read 6 files again")

    def test_what_is_damaged_is_found_and_mended_everywhere(self):
        # case 17: a byte in the file, one in its compressed copy, the file gone, the copy gone, the manifest.
        one, two, three = bundle(A), bundle(B, "two"), bundle(C, "three")
        for last, files in ((None, one), (one, two), (two, three)):
            self.stored(files, patches(last or {}, files))
        before = self.store.seq, self.store.current().id
        etag = self.data("timeline.json")[1]["etag"]
        gone = lambda name: (self.store.current().path / name).unlink()  # noqa: E731
        for name, harm in (("timeline.json", lambda: self.damage("timeline.json")), ("timeline.json", lambda: self.damage("timeline.json.gz")), ("timeline.json", lambda: gone("timeline.json")),
                           ("timeline.json", lambda: gone("timeline.json.gz")), ("core.json", lambda: self.damage("core.json")), ("manifest.json", lambda: self.damage("manifest.json"))):
            with self.subTest(name):
                harm()
                self.assertEqual(self.wrong(three), [name])
                status, answer = self.mend(three, [name] if name != "manifest.json" else [])
                self.assertEqual((status, answer["mended"], answer["seq"], answer["current"]["id"]), (200, [name] if name != "manifest.json" else [], *before))
                self.assertEqual((self.wrong(three), self.staged()), ([], []))
                self.assert_serves(three)
        # The older bundles have the file that was theirs too, and are whole.
        self.assertEqual([len(store._digests(b)) for b in self.store.kept()], [6, 6, 6])
        for b in self.store.kept():
            self.assertEqual([name for name, got in store._digests(b).items() if got != b.sha(name)], [])
            self.assertEqual(self.inode("timeline.json", b), self.inode("timeline.json"))
        # A browser that holds what was damaged gets the file once more, though it names the right content.
        self.assertEqual(self.data("timeline.json", **{"If-None-Match": etag})[0], 200)
        self.assertEqual(self.data(DOC, **{"If-None-Match": self.data(DOC)[1]["etag"]})[0], 304)
        self.assertRegex("\n".join(self.s.logs), r"(?m)^upload mended \S+ seq=3 build=\w+ files=5: 1 files, 0 patches, body=\d+ ")

    def test_a_mend_that_is_wrong_itself(self):
        files = bundle(A)
        self.stored(files)
        self.damage("timeline.json")
        self.assertEqual(self.part(files, [("timeline.json", b"[" + files["timeline.json"][1:])], seq=1)[0], 422)
        status, answer = self.part(files, [("timeline.json", files["timeline.json"])], seq=2)  # as if it were the next one
        self.assertEqual((status, "mended" in answer), (200, False))
        self.assertEqual(self.wrong(files), ["timeline.json"])
        self.assertEqual(self.mend(files, ["timeline.json"])[0], 200)

    def test_a_file_that_is_gone_is_missing_for_the_next_bundle(self):
        one, two = bundle(A), bundle(B, "two")
        self.stored(one)
        (self.store.current().path / "backlinks.json").unlink()
        status, answer = self.part(two, patches(one, two))
        self.assertEqual((status, answer["missing"]), (202, ["backlinks.json"]))
        self.assertEqual(self.part(two, [("backlinks.json", two["backlinks.json"])])[0], 201)
        self.assert_serves(two)

    def test_no_way_back_to_a_damaged_bundle(self):
        # case 18
        one, two = bundle(A), bundle(B, "two")
        first = self.stored(one)
        self.stored(two, patches(one, two))
        old = self.store.kept()[1]
        self.damage("core.json", old)
        status, answer = self.s.put(headers={"X-Atlas-Activate": first})
        self.assertEqual((status, answer["files"], answer["seq"]), (422, ["core.json"], 2))
        self.assertRegex(answer["error"], f"does not have {first} as it was uploaded: core.json")
        self.assert_serves(two)
        self.assertEqual(self.s.put(headers={"X-Atlas-Activate": first})[0], 422)


class PagesTest(PartsCase):
    def test_a_page_never_sees_a_mix_while_bundles_change(self):
        # case 23: a load takes the manifest, and then each file by the SHA-256 it gives.
        versions = [bundle((A, B)[n % 2], f"note {n % 5}", n=300) for n in range(10)]
        self.stored(versions[0])
        stop, wrong, loads = threading.Event(), [], [0, 0]

        def load():
            while not stop.is_set():
                manifest = json.loads(self.data("manifest.json")[2])
                got = {}
                for f in manifest["files"]:
                    status, h, data = self.data(f["file"], f"?v={f['sha256']}")
                    if status == 404:  # not kept any more: the page starts again, at the new one
                        loads[1] += 1
                        break
                    if (status, sha(data), h["etag"]) != (200, f["sha256"], f'W/"{f["sha256"]}"'):
                        wrong.append((status, f["file"]))
                    got[f["file"]] = data
                else:
                    loads[0] += 1
                    if got not in versions:
                        wrong.append("a mix")
                status, h, data = self.data("core.json")
                if status != 200 or h["etag"] != f'W/"{sha(data)}"':
                    wrong.append((status, "the current core.json"))

        readers = [threading.Thread(target=load) for _ in range(3)]
        for t in readers:
            t.start()
        try:
            for n in range(1, 51):
                old, new = versions[(n - 1) % 10], versions[n % 10]
                self.stored(new, patches(old, new))
        finally:
            stop.set()
            for t in readers:
                t.join()
        self.assertEqual((wrong, self.store.seq), ([], 51))
        self.assertGreater(loads[0], 3)

    def test_a_file_by_its_content(self):
        # case 24
        versions = [bundle(A, f"note {n}") for n in range(6)]
        for n, files in enumerate(versions):
            self.stored(files, patches(versions[n - 1], files) if n else None)
        for n, files in enumerate(versions):
            status, h, data = self.data("core.json", f"?v={sha(files['core.json'])}")
            if n in (0, 3, 4, 5):  # the first of these six hours, and the last three
                self.assertEqual((status, data, h["cache-control"]), (200, files["core.json"], "private, max-age=31536000, immutable"))
                self.assertEqual(self.data("core.json", f"?v={sha(files['core.json'])}", **{"If-None-Match": h["etag"]})[0], 304)
            else:
                self.assertEqual((status, json.loads(data)), (404, {"error": "no kept bundle has this file"}))
        for name, query in (("core.json", "?v="), ("core.json", "?v=x"), (DOC, f"?v={sha(versions[5]['core.json'])}"), ("docs/none-0.json", "?v=" + "a" * 64), ("state.json", "?v=" + "a" * 64)):
            self.assertEqual(self.data(name, query)[0], 404)
        self.assertEqual(self.data("core.json", "?other=1")[1]["cache-control"], "private, no-cache")
        self.assertEqual(self.s.get(f"/data/core.json?v={sha(versions[5]['core.json'])}")[0], 401)
        # One bundle lost the file, another has it too.
        self.stored({**versions[5], "docs/x-0.json": b"[]"}, [("docs/x-0.json", b"[]")])
        (self.store.current().path / "core.json").unlink()
        (self.store.current().path / "core.json.gz").unlink()
        self.assertEqual(self.data("core.json", f"?v={sha(versions[5]['core.json'])}")[2], versions[5]["core.json"])
        self.assertEqual(self.data("core.json")[0], 503)

    def walk(self, files, to):
        """What a page makes of core.json with the patches the server has, a step at a time; None when it has none."""
        have, steps = files["core.json"], 0
        while have != to["core.json"]:
            status, h, step = self.data("core.json", f"?from={sha(have)}")
            if status == 404:
                return None
            self.assertEqual((status, h["content-type"], h["cache-control"]), (200, "application/octet-stream", "private, no-store"))
            have, steps = by_numbers(step, have), steps + 1
            self.assertLess(steps, 32)
        return steps

    def test_the_patches_for_the_pages(self):
        # case 25
        versions = [bundle(head, f"note {n}") for n, head in enumerate((A, B, C, C, D))]
        for n, files in enumerate(versions):
            self.stored(files, patches(versions[n - 1], files) if n else None)
        self.assertEqual([self.walk(files, versions[4]) for files in versions], [4, 3, 2, 1, 0])
        self.assertIsNone(self.walk(bundle(A, "never uploaded"), versions[4]))
        self.assertEqual(self.data("core.json", f"?from={sha(versions[0]['core.json'])}", **{"Accept-Encoding": "identity"})[0], 404)
        for name, query in (("timeline.json", f"?from={sha(versions[0]['timeline.json'])}"), ("core.json", "?from="), ("x.json", "?from=" + "a" * 64)):
            self.assertEqual(self.data(name, query)[0], 404)
        # Back at the fourth, and on from there: from the fifth no way leads to the sixth.
        self.assertEqual(self.s.put(headers={"X-Atlas-Activate": self.store.kept()[1].id})[0], 200)
        sixth = bundle(B, "note 6")
        self.stored(sixth, patches(versions[3], sixth))
        self.assertEqual((self.walk(versions[2], sixth), self.walk(versions[3], sixth), self.walk(versions[4], sixth)), (2, 1, None))
        # A whole file breaks the chain, and so does a new start.
        whole = bundle(C, "note 7")
        self.stored(whole, [(name, whole[name]) for name, _ in ((n, d) for n, d in whole.items() if sixth[n] != d)])
        self.assertIsNone(self.walk(sixth, whole))
        self.again()
        self.assertIsNone(self.walk(versions[3], sixth))

    def test_the_oldest_patches_go(self):
        # case 25: 8 MiB of them at most, compressed.
        versions = [bundle(A, os.urandom(3000).hex()) for n in range(5)]
        with mock.patch.object(store, "STEPS", 5000):
            for n, files in enumerate(versions):
                self.stored(files, patches(versions[n - 1], files) if n else None)
            self.assertLessEqual(self.store.steps.size, 5000)
            self.assertEqual(self.store.steps.size, sum(map(len, self.store.steps.kept.values())))
            self.assertEqual([self.walk(files, versions[4]) for files in versions], [None, None, None, 1, 0])
        last = versions[4]
        with mock.patch.object(store, "STEPS", 1000):
            for size in (3000, 60_000):  # one that is larger itself is never kept, nor held in memory, and no other goes for it
                files = {**bundle((B, C)[size > 3000], os.urandom(size).hex(), n=4000), DOC: bundle(A, f"{size}")[DOC]}
                self.stored(files, patches(last, files))
                self.assertIsNone(self.walk(last, files))
                if size > 3000:
                    self.assertEqual(self.data(DOC, f"?from={sha(last[DOC])}")[0], 200)
                last = files
        self.assertEqual(store.STEPS, 8 << 20)


class NoLinksTest(PartsCase):
    def test_a_volume_without_hard_links(self):
        one, two = bundle(A), bundle(B, "two")
        with mock.patch.object(os, "link", side_effect=OSError(errno.EPERM, "Operation not permitted")):
            self.stored(one)
            self.stored(two, patches(one, two))
            self.assert_serves(two)
            self.assertNotEqual(*(self.inode("timeline.json", b) for b in self.store.kept()))
            for b in self.store.kept():
                self.damage("timeline.json", b)
            status, answer = self.part(two, [("timeline.json", two["timeline.json"])], seq=2)
            self.assertEqual((status, answer.get("mended"), self.staged()), (200, ["timeline.json"], []))
        for b in self.store.kept():
            self.assertEqual([name for name, got in store._digests(b).items() if got != b.sha(name)], [])


class RetentionTest(PartsCase):
    def test_which_bundles_stay(self):
        # case 41: from 05:00 on, twenty minutes apart, with the hours from 12 to 18 left out.
        midnight = 1_800_000_000 // 86400 * 86400
        times = [midnight + 60 * m for m in (*range(300, 720, 20), *range(1080, 1500, 20))]
        versions, ids, last = [], [], None
        for n, at in enumerate(times):
            self.now.t = at
            files = bundle(A, f"note {n}", n=5)
            versions.append(files)
            ids.append(self.stored(files, [(name, data) for name, data in files.items() if (last or {}).get(name) != data]))
            last = files
            periods = sorted({t // 21600 for t in times[:n + 1]})[-2:]
            firsts = [next(i for i, t in enumerate(times) if t // 21600 == period) for period in periods]
            stay = sorted({n, n - 1, n - 2, *firsts} & set(range(n + 1)), reverse=True)
            self.assertEqual([b.id for b in self.store.kept()], [ids[i] for i in stay])
            self.assertEqual(sorted(p.name for p in (self.volume / "bundles").iterdir()), sorted(ids[i] for i in stay))
        # In the end: the last three, the first after midnight, and the first after 18 o'clock.
        kept = self.store.kept()
        self.assertEqual([time - midnight for time in (times[ids.index(b.id)] for b in kept)], [60 * m for m in (1480, 1460, 1440, 1080)])
        # Each still reads, though the ones between, which shared most of their files, are gone; and is there after a start.
        for b in kept:
            self.assertEqual([name for name, got in store._digests(b).items() if got != b.sha(name)], [])
        self.again()
        self.assertEqual([b.id for b in self.store.kept()], [b.id for b in kept])
        self.assertEqual(self.s.put(headers={"X-Atlas-Activate": kept[-1].id})[0], 200)
        self.assert_serves(versions[ids.index(kept[-1].id)])
        # Of five the state names each, the two before the current one first.
        self.now.t += 3600
        self.stored(last, patches(versions[ids.index(kept[-1].id)], last))
        state = json.loads((self.volume / "state.json").read_text())
        self.assertEqual((state["seq"], state["previous"][:2]), (len(times) + 2, [kept[-1].id, kept[0].id]))

    def test_the_number_goes_on(self):
        # case 42, in part: an older server wrote state.json and a bundle without it. The whole of it is run against that server.
        one, two = bundle(A), bundle(B, "two")
        first = self.stored(one)
        self.stored(two, patches(one, two))
        self.s.put(headers={"X-Atlas-Activate": first})
        self.s.stop()
        path = self.volume / "state.json"
        path.write_text(json.dumps({k: v for k, v in json.loads(path.read_text()).items() if k != "seq"}))
        self.start()
        self.assertEqual((self.store.seq, json.loads(path.read_text())["seq"]), (3, 3))
        self.stored(two, patches(one, two))
        self.assertEqual(self.store.seq, 4)

    def test_a_start_on_a_full_volume(self):
        # A state without the number, as an older server writes it, is written anew at the start: it goes on without that.
        one, two = bundle(A), bundle(B, "two")
        self.stored(one)
        self.s.stop()
        path, said = self.volume / "state.json", io.StringIO()
        path.write_text(json.dumps({k: v for k, v in json.loads(path.read_text()).items() if k != "seq"}))
        with mock.patch.object(store, "_write_json", side_effect=OSError(errno.ENOSPC, "No space left on device")), contextlib.redirect_stderr(said):
            self.start()
        self.assertRegex(said.getvalue(), r"^\S+ state\.json is not written \(No space left on device\)\n$")
        self.assert_serves(one)
        self.stored(two, patches(one, two))
        self.assertEqual(json.loads(path.read_text())["seq"], 2)


if __name__ == "__main__":
    unittest.main()
