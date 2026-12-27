"""What the pusher uploads (atlas_pusher/pusher.py `deliver` and `compare`; koine/0.4/A00/T03), against a server in this process.
`# case n` is the row of koine's progress/data/koine-0.4/a00-t03-cases.tsv; the pusher that stays is in test_resident.py."""

import contextlib
import errno
import io
import json
import os
import re
import shutil
import tarfile
import tempfile
import threading
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest import mock

import measure_pace
import measure_page
import measure_site
from atlas_pusher import pusher
from atlas_pusher.pusher import InvalidBundle, Pusher, PushError
from atlas_server import store

from .helpers import COMMIT, TOKEN, manifest_for, write_bundle
from .test_parts import A, B, C, D, DOC, PartsCase, bundle, sha, text

OTHER = "2" * 40
BOARD = "docs/board.json"
KEPT = "work/sent/data"


class Upload(PartsCase):
    def setUp(self):
        super().setUp()
        volume = mock.patch.object(shutil, "disk_usage", return_value=SimpleNamespace(total=1000, free=900))
        volume.start()
        self.addCleanup(volume.stop)
        self.state, self.out, self.n = Path(self.tmp.name) / "state", io.StringIO(), 0
        token = Path(self.tmp.name) / "token"
        token.write_text(TOKEN)
        self.p = Pusher(server="http://127.0.0.1:1", state=self.state, root=self.tmp.name, out=self.out, env={"ATLAS_TOKEN_FILE": str(token)})
        self.bodies, self.before, self.after = [], lambda n: None, lambda n: None  # the members of each request that had a body
        real = self.p.request

        def request(token, data=b"", headers=None, length=None):
            self.p.server = f"http://127.0.0.1:{self.s.upload.server_port}"  # another after each start
            if length is None:
                return real(token, data, headers, length)
            with tarfile.open(fileobj=data, mode="r:gz") as tf:
                self.bodies.append({m.name: m.size for m in tf})
            data.seek(0)
            self.assertLess(length, 64 << 20)
            self.before(len(self.bodies))
            answer = real(token, data, headers, length)
            self.after(len(self.bodies))
            return answer

        self.p.request = request

    def bundle(self, files):
        """The files as the generator leaves them, in a directory of their own."""
        self.n += 1
        head = json.loads(files["core.json"])["repos"][0]["head"]
        root = Path(self.tmp.name) / f"made-{self.n}"
        write_bundle(root, files, manifest_for(files, build_head=head, repos=[{"key": "casxi-build", "ref": "origin/main", "head": head}]))
        return root

    def deliver(self, files, generator=COMMIT, carries=None):
        """Upload the bundle; what the requests with a body carried, but for the manifest, which each has first."""
        self.bodies.clear()
        self.assertEqual(self.p.deliver(self.bundle(files), 1, None, generator, TOKEN, carries=carries), 0)
        for body in self.bodies:
            self.assertEqual(next(iter(body)), "manifest.json")
        return [sorted(name for name in body if name != "manifest.json") for body in self.bodies]

    def assert_both(self, files):
        """The server and the pusher have these files."""
        self.assert_serves(files)
        kept = self.state / KEPT
        self.assertEqual({p.relative_to(kept).as_posix(): p.read_bytes() for p in kept.rglob("*") if p.is_file() and p.name != "manifest.json"}, files)
        self.assertEqual(sha((kept / "manifest.json").read_bytes()), self.store.current().sha("manifest.json"))
        push = json.loads((self.state / "last-push.json").read_text())
        self.assertEqual((push["bundle"], push["seq"]), (self.store.current().id, self.store.seq))

    def last_line(self):
        return self.out.getvalue().splitlines()[-1].partition(" ")[2]

    def missing_answer(self, status, answer):
        """Every request with a body gets this one."""
        return mock.patch.object(self.p, "put_part", side_effect=lambda *args: (status, answer, 1))


class DeliverTest(Upload):
    def test_what_changed_goes_as_patches(self):
        one, two = bundle(A), {**bundle(B, "two"), BOARD: b"{}"}
        self.assertEqual(self.deliver(one), [[], sorted(one)])  # the first asks what is missing
        self.assert_both(one)
        self.assertEqual(self.deliver(two), [["core.json.patch", BOARD, DOC + ".patch"]])
        self.assert_both(two)
        self.assertRegex(self.last_line(), r"^uploaded: stored \S+ \(casxi-build b{12}, 6 files, \d+ bytes, 1 files and 2 patches, \d+ bytes in 1 request; 0% of the size a bundle may have, the volume 10% full\)$")
        self.assertFalse((self.state / "bundles").exists())
        self.assertEqual(self.p.every, 0)
        # The generator goes back to one without docs/board.json, and forth.
        three = bundle(C, "three")
        self.assertEqual(self.deliver(three), [["core.json.patch", DOC + ".patch"]])
        self.assert_both(three)
        self.deliver({**three, BOARD: b"[]"})
        self.assert_both({**three, BOARD: b"[]"})

    def test_the_ledgers_commit_is_swapped_too(self):
        # The export's commit is in no manifest: last-push.json has the one before.
        tasks = lambda ledger, head: {**bundle(head), "timeline.json": text([{"n": n, "by": ledger} for n in range(2000)])}  # noqa: E731
        self.deliver(tasks(C, A), carries={"ledger": C})
        self.assertEqual(self.deliver(tasks(D, B), carries={"ledger": D}), [["core.json.patch", "timeline.json.patch"]])
        self.assertLess(self.bodies[-1]["timeline.json.patch"], 1000)

    def test_only_the_generator_changed(self):
        # case 9: of docs/board.json as large as it is, and core.json, a patch of the time they were made at.
        def made(at):
            files = bundle(A)
            files["core.json"] = files["core.json"].replace(b'"generatedAt":"a one"', f'"generatedAt":"{at}"'.encode())
            return {**files, BOARD: text({"generatedAt": at, "stages": [{"id": n, "title": f"stage {n}"} for n in range(300)]})}

        one, two = made("2026-12-26T21:00:00Z"), made("2026-12-26T21:10:00Z")
        self.deliver(one)
        self.assertEqual(self.deliver(two, generator=OTHER), [["core.json.patch", BOARD + ".patch"]])
        self.assertLess(sum(size for name, size in self.bodies[0].items() if name != "manifest.json"), 1500)
        self.assertEqual(self.store.current().meta["generator"], OTHER)
        self.assert_both(two)
        # Not even the time: only the manifest.
        self.assertEqual(self.deliver(two, generator=COMMIT), [[]])
        self.assertEqual(self.store.current().meta["generator"], COMMIT)

    def test_the_server_has_another_bundle_than_it_said(self):
        # case 6: between the question and the upload somebody made the first bundle current again.
        one, two, three = bundle(A), bundle(B, "two"), {**bundle(C, "three"), BOARD: b"{}"}
        self.deliver(one)
        first = self.store.current().id
        self.deliver(two)
        self.before = lambda n: n == 1 and self.store.activate(first)
        self.assertEqual(self.deliver(three), [["core.json.patch", BOARD, DOC + ".patch"], ["core.json", BOARD, DOC]])
        self.assert_both(three)

    def test_the_server_has_another_bundle_than_the_last(self):
        # It is seen before the upload: the server says which files are missing. The next one goes as patches again.
        one, two, three = bundle(A), bundle(B, "two"), bundle(C, "three")
        self.deliver(one)
        first = self.store.current().id
        self.deliver(two)
        self.s.put(headers={"X-Atlas-Activate": first})
        said = "the server's bundle is another than the last one uploaded: what differs goes up whole"
        self.assertNotIn(said, self.out.getvalue())
        self.assertEqual(self.deliver(three), [[], ["core.json", DOC]])
        self.assert_both(three)
        self.assertEqual(self.deliver(one), [["core.json.patch", DOC + ".patch"]])
        self.assertEqual(self.out.getvalue().count(said), 1)

    def test_the_answer_is_lost(self):
        # case 7
        one = bundle(A)

        def lost(n):
            if n == 2:
                raise PushError("cannot reach the server: RemoteDisconnected")

        self.after = lost
        with self.assertRaises(PushError):
            self.deliver(one)
        self.assertEqual(self.store.seq, 1)
        self.assertFalse((self.state / KEPT).exists())
        self.assertEqual(self.deliver(one), [])
        self.assertRegex(self.last_line(), "^uploaded: unchanged .* it was there already;")
        self.assert_both(one)
        self.assertEqual(self.store.seq, 1)

    def test_a_bundle_of_many_requests(self):
        # case 11: the first, and after the volume was lost. Each request has at most 60,000 bytes of files, or one file.
        files = {**bundle(A, n=2000), **{f"docs/x-{n}.json": text(["x" * 25_000, n]) for n in range(7)}}
        with mock.patch.object(pusher, "BATCH", 60_000):
            for lost in (False, True):
                if lost:
                    self.s.stop()
                    shutil.rmtree(self.volume)
                    self.start()
                seen = []
                self.before = lambda n: seen.append((self.data("core.json")[0], self.store.seq))
                bodies = self.deliver(files)
                self.assertEqual((bodies[0], bodies[1]), ([], ["core.json"]))
                self.assertEqual(sorted(name for body in bodies for name in body), sorted(files))  # each once
                self.assertTrue(all(sum(len(files[name]) for name in body) <= 60_000 or len(body) == 1 for body in bodies))
                self.assertEqual(seen, [(404, 0)] * len(bodies))  # no data until the last
                self.assertEqual(self.store.seq, 1)
                self.assert_both(files)

    def test_the_server_starts_anew_between_two_requests(self):
        # case 12: what it had of the upload is gone, and it says so.
        files = {**bundle(A), **{f"docs/x-{n}.json": text(["x" * 25_000, n]) for n in range(5)}}
        self.after = lambda n: n == 3 and self.again()
        with mock.patch.object(pusher, "BATCH", 60_000):
            bodies = self.deliver(files)
        self.assertEqual(self.store.seq, 1)
        twice = [name for body in bodies[:3] for name in body]
        self.assertEqual(sorted(name for body in bodies for name in body), sorted([*files, *twice]))
        self.assert_both(files)

    def test_an_upload_that_broke_off_goes_on(self):
        # case 12: the pusher sends what is missing, and no file twice.
        one = bundle(A)
        self.deliver(one)
        files = {**bundle(B, "two"), **{f"docs/x-{n}.json": text(["x" * 25_000, n]) for n in range(5)}}

        def breaks(n):
            if n == 3:
                raise PushError("cannot reach the server: BrokenPipeError")

        with mock.patch.object(pusher, "BATCH", 60_000):
            self.before = breaks
            with self.assertRaises(PushError):
                self.deliver(files)
            came = [name for body in self.bodies[:2] for name in body if name != "manifest.json"]
            self.before = lambda n: None
            bodies = self.deliver(files)
        self.assertGreater(len(came), 0)
        self.assertEqual(sorted([*came, *(name for body in bodies for name in body)]), sorted(["core.json.patch", DOC + ".patch", *(n for n in files if n not in one)]))
        self.assert_both(files)

    def test_an_upload_that_comes_no_further_fails(self):
        info = self.s.put()[1]
        for status, answer, why in ((202, {**info, "missing": ["core.json"]}, "comes no further: 1 files are missing after 6 requests"),
                                    (409, {**info, "files": {}}, "comes no further: 5 files are missing after 5 requests"),
                                    (422, {**info, "error": "wrong", "files": ["core.json"], "missing": ["core.json"]}, "upload refused: 422 wrong"),
                                    (503, {**info, "error": "busy"}, "upload refused: 503 busy"), (507, {**info, "error": "full"}, "upload refused: 507 full"),
                                    (409, {"error": "schema"}, "upload refused: 409 schema"), (502, None, "upload refused: 502")):
            with self.subTest(status=status, why=why), self.missing_answer(status, answer), self.assertRaisesRegex(PushError, why):
                self.deliver(bundle(A))
        self.assertFalse((self.state / KEPT).exists())

    def test_what_was_uploaded_last_is_not_as_it_was(self):
        # case 19
        files, kept = bundle(A), self.state / KEPT
        self.deliver(files)
        for n, (harm, sent) in enumerate((
                (lambda: (kept / "core.json").unlink(), [["core.json", DOC + ".patch"]]),
                (lambda: [(kept / "core.json").unlink(), (kept / "core.json").write_bytes(b'{"other":1}')], [["core.json", DOC + ".patch"]]),
                (lambda: (kept / "manifest.json").unlink(), [[], ["core.json", DOC]]),
                (lambda: [(kept / "manifest.json").unlink(), (kept / "manifest.json").write_bytes(b"{}")], [[], ["core.json", DOC]]),
                (lambda: shutil.rmtree(self.state / "work"), [[], ["core.json", DOC]]))):
            harm()
            files = bundle((B, A)[n % 2], f"note {n}")
            self.assertEqual(self.deliver(files), sent)
            self.assert_both(files)

    def test_what_is_kept_does_not_change_with_the_generators_files(self):
        # The generator puts new files in the place of its old ones (extractor/write.ts); the kept ones are other names of those.
        root = self.bundle(bundle(A))
        self.p.deliver(root, 1, None, COMMIT, TOKEN)
        self.assertEqual((root / "core.json").stat().st_ino, (self.state / KEPT / "core.json").stat().st_ino)
        new = root / "core.json.part"
        new.write_bytes(b"{}")
        new.replace(root / "core.json")
        self.assert_both(bundle(A))
        link = os.link

        def elsewhere(old, new):
            if new.is_relative_to(self.state):
                raise OSError(errno.EXDEV, "cross-device link")
            link(old, new)

        with mock.patch.object(os, "link", elsewhere):  # a bundle from another volume
            self.deliver(bundle(B))
        self.assert_both(bundle(B))

    def test_a_bundle_that_is_not_right_is_not_uploaded(self):
        self.deliver(bundle(A))
        for files, why in (({**bundle(B), "core.json": bundle(B)["core.json"][:-1]}, "core.json is not JSON"),
                           ({**bundle(B), "docs/new-0.json": b"[1,]"}, "docs/new-0.json is not JSON"), ({**bundle(B), "docs/new-0.json": b'"\xff"'}, "docs/new-0.json is not JSON")):
            root = self.bundle(bundle(B))
            write_bundle(root, files)
            self.bodies.clear()
            with self.subTest(why), self.assertRaisesRegex(InvalidBundle, why):
                self.p.deliver(root, 1, None, COMMIT, TOKEN)
            self.assertEqual(self.bodies, [])
        root = self.bundle(bundle(B))
        (root / "docs" / "stale-0.json").write_text("{}")
        with self.assertRaisesRegex(InvalidBundle, "docs/stale-0.json is not in the manifest"):
            self.p.deliver(root, 1, None, COMMIT, TOKEN)

    def test_more_than_half_is_said(self):
        with mock.patch.object(pusher, "MAX_UNPACKED", 200_000):
            self.deliver(bundle(A))
        self.assertRegex(self.last_line(), r"^more than half: the bundle has \d+% of the 0 MiB it may have, and the server's volume is 10% full")
        shutil.disk_usage.return_value.free = 490
        self.deliver(bundle(B))
        self.assertRegex(self.last_line(), "^more than half: the bundle has 0% of the 512 MiB it may have, and the server's volume is 51% full")
        shutil.disk_usage.return_value = SimpleNamespace(total=0, free=0)  # as some file systems say
        self.deliver(bundle(C))
        self.assertRegex(self.last_line(), r"^uploaded: stored .* 0% of the size a bundle may have\)$")

    def test_a_file_too_large_for_a_request(self):
        with mock.patch.object(pusher, "MAX_PART", 1000), self.assertRaisesRegex(PushError, r"^core\.json, .*: \d+ bytes compressed, and a request has at most"):
            self.deliver(bundle(A))
        self.assertEqual((len(self.bodies), self.store.seq), (1, 0))  # the one that asks what is missing

    def test_a_name_too_long_for_a_header(self):
        # It is no reason to write another tar than plain ustar.
        name = f"docs/{'a' * 100}.json"
        with self.assertRaisesRegex(PushError, rf"^{name} has no place in a tar header"):
            self.deliver(bundle(A, **{name: b"{}"}))
        self.assertEqual(self.store.seq, 0)
        # Where only the patch's name does not fit, the file goes up whole.
        name = f"docs/{'a' * 90}.json"
        for note in ("one", "two"):
            self.deliver(bundle(A, **{name: text({"plans/a.md": "# A " * 400, "plans/b.md": note})}))
        self.assertRegex(self.last_line(), " 1 files and 0 patches, ")


class OldServer(Upload):
    """A server from before the patches, made of this one: it does not know the headers, and its answers do not say more than that
    one's did. pr1/old_server.py of the task ran the pusher against the real one."""

    def setUp(self):
        super().setUp()
        self.old = True
        self.start_as_told()

    def start_as_told(self):
        test, base = self, self.s.upload.RequestHandlerClass

        class Handler(base):
            def handle_put(self):
                if test.old:
                    for name in ("X-Atlas-Base", "X-Atlas-Seq", "X-Atlas-Compare"):
                        del self.headers[name]
                return super().handle_put()

            def json(self, code, value, *args, **kw):
                if test.old:
                    value = {k: v for k, v in value.items() if k not in ("patch", "seq", "volume", "files", "missing")}
                    for one in [value.get("current"), *value.get("previous", [])]:
                        (one or {}).pop("manifest", None)
                super().json(code, value, *args, **kw)

        self.s.upload.RequestHandlerClass = Handler

    def tarballs(self):
        return len(list((self.state / "bundles").glob("*.tar.gz")))

    def test_an_old_server_gets_whole_bundles_and_its_successor_patches_of_the_last(self):
        # case 14, the first kind
        one, two, three = bundle(A), bundle(B, "two"), {**bundle(C, "three"), BOARD: b"{}"}
        for n, files in enumerate((one, two), 1):
            self.assertEqual((self.deliver(files), self.tarballs(), self.p.every), ([sorted(files)], n, None))
            self.assert_serves(files)
        self.assertRegex(self.last_line(), r"^uploaded: stored \S+ \(casxi-build b{12}, 5 files, \d+ bytes, tarball \d+ bytes sha256 \w{16}; 0% of the size a bundle may have\)$")
        self.assertIsNone(json.loads((self.state / "last-push.json").read_text())["seq"])
        self.p.compare(TOKEN)  # it does not know that either
        self.assertEqual(len(self.bodies), 1)
        self.old = False
        self.assertEqual(self.deliver(three), [["core.json.patch", BOARD, DOC + ".patch"]])
        self.assertEqual((self.p.every, self.store.seq), (0, 3))
        self.assert_both(three)
        self.old = True  # back again
        self.assertEqual(self.deliver(one), [sorted(one)])

    def test_the_old_image_comes_back_between_the_question_and_the_upload(self):
        # case 14, the third kind: it answers 400 to a patch, and 422 when only whole files changed.
        one = bundle(A)
        self.old = False
        self.deliver(one)
        for n, two in enumerate((bundle(B, "two"), {**bundle(B, "two"), BOARD: b"{}"}), 1):
            self.old = False
            self.before = lambda n: setattr(self, "old", True)
            with self.subTest(n):
                parts = [["core.json.patch", DOC + ".patch"]] if n == 1 else [[BOARD]]
                self.assertEqual(self.deliver(two), [*parts, sorted(two)])
                self.assertRegex(self.out.getvalue(), "the server did not know what a part of a bundle is: asking it again")
                self.assert_serves(two)
                self.assertIsNone(self.p.every)
        # Between two requests of an upload that then has every file: that is a whole bundle to the old one.
        self.s.stop()
        shutil.rmtree(self.volume)
        self.start()
        self.start_as_told()
        self.old, self.before = False, lambda n: n == 2 and setattr(self, "old", True)
        self.assertEqual((self.deliver(one), self.p.every), ([[], sorted(one)], None))
        self.assert_serves(one)

    def test_the_file_for_whole_bundles(self):
        # case 15; that they keep their ten minutes is in test_resident.py
        self.old = False
        (self.state).mkdir(exist_ok=True)
        (self.state / "whole").touch()
        one, two, three = bundle(A), bundle(B, "two"), bundle(C, "three")
        for files in (one, two):
            self.assertEqual((self.deliver(files), self.p.every), ([sorted(files)], None))
            self.assert_both(files)
        (self.state / "whole").unlink()
        self.assertEqual((self.deliver(three), self.p.every), ([["core.json.patch", DOC + ".patch"]], 0))
        self.assert_both(three)


class MeasureTest(unittest.TestCase):
    def test_the_one_error_that_is_let_pass(self):
        # measure_page.py, for case 10: the largest page is a retired one, which the generator refuses once the bundle is there.
        with tempfile.TemporaryDirectory() as tmp:
            bundle = Path(tmp)

            def passes(code, *errors):
                (bundle / "core.json").write_text(json.dumps({"diagnostics": [{"level": "warning", "code": "w"}, *({"level": "error", "code": e} for e in errors)]}))
                return measure_page.only_retired(PushError("x", code=code), bundle)

            self.assertFalse(measure_page.only_retired(PushError("x", code=1), bundle))  # nothing is written
            self.assertFalse(passes(1, "ledger-retired"))  # not whole
            (bundle / "manifest.json").write_text("{}")
            self.assertTrue(passes(1, "ledger-retired"))
            for other in ((2, "ledger-retired"), (None, "ledger-retired"), (1,), (1, "link-broken"), (1, "ledger-retired", "link-broken")):
                self.assertFalse(passes(*other), other)

    def test_uploads_and_deliveries_at_once(self):
        rows, last, sent, said = self.pace("--count", "4", "--compare", "4")
        self.assertEqual(last["seq"], 5)
        self.assertEqual([row[:2] for row in rows], [["n", "patches"], ["idle", ""], ["0", "0"], ["1", "3"], ["2", "17"], ["3", "3"], ["4", "14"], ["rest", ""]])
        self.assertEqual({len(row) for row in rows}, {len(measure_pace.COLUMNS)})
        self.assertEqual((sum(int(row[9]) for row in rows[1:]), {one.status for one in sent}), (len(sent), {202}))
        self.assertTrue({"push", "pull_request", "check_run"} <= {one.event for one in sent})
        whole = self.pace("--count", "1", "--whole")[0]
        self.assertGreater(int(whole[3][4]), 10 * int(rows[3][4]))
        self.assertRegex(said, r"(?m)^the requests that wait: \{'answered': \d+\}$")

    def test_the_same_without_the_uploads(self):
        rows, last, sent, _ = self.pace("--count", "3", "--still", "0.6")
        self.assertEqual(last["seq"], 1)
        self.assertEqual([[*row[:2], *row[3:5]] for row in rows[4:]], [["2", "", "", ""], ["3", "", "", ""], ["rest", "", "", ""]])
        self.assertEqual({one.status for one in sent}, {202})
        # The first burst is the one that comes with uploads.
        self.assertEqual(*(sorted((one.event, one.bytes) for one in of if one.burst == 1) for of in (sent, self.pace("--count", "1")[2])))

    def test_a_command_with_a_burst(self):
        for given in ("one", "each"):
            with self.subTest(given), mock.patch.object(measure_pace, "SIGNS", 0.01):
                _, _, sent, said = self.pace("--count", "3", "--commands", given)
                self.assertEqual({one.status for one in sent}, {202})
                pushes, others = map(int, re.search(r"(?m)^commands that took more than 60 s: 0; sent again after: \{\}\n\d+ commands, taken after p50 .+\n"
                                                    r"(\d+) pushes that came with one, a 202 after p50 .+\n(\d+) other deliveries, ", said).groups())
                self.assertEqual(pushes + others, len(sent))

    def test_what_becomes_of_the_commands(self):
        """Sent again until it is taken; and one that is taken and does not get to the verifier is told."""
        with tempfile.TemporaryDirectory() as work:
            owner = measure_pace.Owner(Path(work))
        answers = [TimeoutError(), measure_pace.urllib.error.HTTPError("", 503, "", {}, io.BytesIO()), {}]
        owner.server = SimpleNamespace(pages="")
        with mock.patch.multiple(measure_pace, AGAIN=0, LONG=0), mock.patch.object(owner, "ask", side_effect=answers) as ask:
            owner.sign("3.0")
            self.assertEqual(len({one.args[1]["command"] for one in ask.call_args_list}), 1)
            self.assertEqual((ask.call_count, dict(owner.again), owner.wrong), (3, {"no answer": 1, "a 503": 1}, []))
            self.assertEqual(owner.lost(), ["command 3.0 was taken and did not get to the verifier"])
            owner.given.update(owner.taken)
            self.assertEqual(owner.lost(), [])
            with mock.patch.object(measure_pace, "NEVER", 0):
                owner.sign("4.0")
        self.assertEqual(owner.wrong, ["command 4.0 was not taken in 0 seconds"])

    def test_with_the_third_burst_five_in_a_row(self):
        with tempfile.TemporaryDirectory() as work:
            owner = measure_pace.Owner(Path(work))
        signed = []
        owner.sign = signed.append
        with mock.patch.object(measure_pace, "SIGNS", 0):
            for n in (2, 3):
                owner.send(n)
        self.assertEqual(sorted(signed), ["2.0", "3.0", "3.1", "3.2", "3.3", "3.4"])

    def test_no_command_while_the_last_one_is_on_its_way(self):
        with tempfile.TemporaryDirectory() as work:
            owner = measure_pace.Owner(Path(work))
        begun, taken = threading.Event(), threading.Event()
        owner.sign = lambda n: (begun.set(), taken.wait(10))
        first = threading.Thread(target=owner.send, args=(1,))
        first.start()
        self.assertTrue(begun.wait(10))
        owner.send(2)
        taken.set()
        first.join()
        owner.send(4)
        self.assertEqual(owner.bursts, {1, 4})

    def pace(self, *given):
        """measure_pace.py, but for the container: small bundles, and the server of this checkout."""
        class Here(measure_site.Local):
            def read(self):
                return measure_pace.Reading(1, 2, 3, 4, [5])

        said, args = io.StringIO(), measure_pace.options(["--work", "-", "--out", "-", *given, "image"])
        with tempfile.TemporaryDirectory() as tmp, mock.patch.multiple(measure_pace, REST=0, PAUSE=0.1), contextlib.redirect_stdout(said), contextlib.redirect_stderr(said):
            work = Path(tmp)
            (work / "index.html").write_text("<!doctype html>")
            for name in ("token", "secret"):
                (work / name).write_text(name * 10)
            bundles = measure_pace.Bundles(measure_pace.Sample(0.02), work)
            owner = measure_pace.Owner(work, args.commands == "each") if args.commands else None
            commands = ["--commands-token-file", str(owner.file), "--site-origins", measure_pace.ORIGIN] if owner else []
            server = Here(work, work / "data", work / "token", work / "secret", COMMIT, commands)
            self.addCleanup(server.process.stderr.close)
            try:
                with open(work / "rows.tsv", "w") as out:
                    readings, sent, wrong = measure_pace.measure(server, work, out, bundles, "secret" * 10, args, owner=owner)
            finally:
                server.end()
            rows = [line.split("\t") for line in (work / "rows.tsv").read_text().splitlines()]
            last = json.loads((work / "state" / "last-push.json").read_text())
        self.assertEqual((wrong, len(readings)), ([], args.count + 2))
        return rows, last, sent, said.getvalue()

    def test_what_the_pace_is_judged_by(self):
        def judged(deliveries, limit=135, *container):
            return measure_pace.judge([measure_pace.Reading(1, mib * measure_pace.MIB, 1, 1, []) for mib in container or (90, 135, 110)],
                                      [measure_pace.Delivery(0, 1, "push", 1, status, seconds) for status, seconds in deliveries], limit)

        good, memory = ((202, 7.9),), "memory: the container had 136 MiB, and may have 135"
        self.assertEqual(judged(good), [])
        self.assertEqual(judged(()), ["deliveries: there was none"])
        self.assertEqual(judged(((202, 1), (202, 8), (503, 3), (503, 3), ("no answer", 10))),
                         ["deliveries: 4 of 5 had no 202 within 8 s (503: 2, 202 too late: 1, no answer: 1)"])
        self.assertEqual(judged(good, 135, 90, 136, 110), [memory])
        self.assertEqual(judged(((503, 3),), 135, 90, 136, 110), ["deliveries: 1 of 1 had no 202 within 8 s (503: 1)", memory])
        self.assertEqual(judged(good, None, 90, 131, 110), [])  # without a ledger


class CompareTest(Upload):
    def compare(self):
        self.bodies.clear()
        self.p.compare(TOKEN)
        return [sorted(name for name in body if name != "manifest.json") for body in self.bodies]

    def test_nothing_to_compare(self):
        self.assertEqual(self.compare(), [])
        self.assertEqual(self.out.getvalue(), "")

    def test_the_same_on_both_sides(self):
        # case 16; that it is every hour is in test_resident.py
        self.deliver(bundle(A))
        cur, read, digest = self.store.current(), [], store._digest
        with mock.patch.object(store, "_digest", lambda path, *how: read.append(path.relative_to(cur.path).as_posix()) or digest(path, *how)):
            self.assertEqual(self.compare(), [])
        self.assertEqual(sorted(read), sorted([*cur.files, *(name + ".gz" for name in cur.gzipped)]))
        self.assertEqual(self.last_line(), "compared: the server has its 5 files as they were uploaded")

    def test_what_is_damaged_there_is_sent_again(self):
        # case 17
        files = bundle(A)
        self.deliver(files)
        path = self.store.current().path
        for name, harm in (("timeline.json", lambda: self.damage("timeline.json")), ("core.json", lambda: self.damage("core.json.gz")),
                           (DOC, lambda: (path / DOC).unlink()), ("manifest.json", lambda: self.damage("manifest.json"))):
            with self.subTest(name):
                harm()
                self.assertEqual(self.compare(), [[] if name == "manifest.json" else [name]])
                self.assertRegex(self.last_line(), rf"^compared: the server's volume did not have {name} as uploaded; 1 file\(s\) sent again$")
                self.assert_both(files)
                self.assertEqual(self.compare(), [])
        for name in ("timeline.json", "core.json", DOC):
            self.damage(name)
        with mock.patch.object(pusher, "BATCH", 1000):
            self.assertEqual(self.compare(), [["core.json"], ["timeline.json"], [DOC]])
        self.assertEqual((self.compare(), self.store.seq), ([], 1))

    def test_the_file_the_next_patch_is_made_from_is_damaged(self):
        # case 17: at once, not in an hour
        self.deliver(bundle(A))
        self.damage("core.json")
        two = bundle(B, "two")
        self.assertEqual(self.deliver(two), [["core.json.patch", DOC + ".patch"], ["core.json"]])
        self.assertRegex(self.out.getvalue(), "the server cannot make core.json of its patch: it goes up whole")
        self.assert_both(two)

    def test_another_bundle_and_a_server_that_is_busy(self):
        self.deliver(bundle(A))
        first = self.store.current().id
        self.deliver(bundle(B))
        self.store.activate(first)
        self.assertEqual(self.compare(), [])  # the next upload says so
        self.deliver(bundle(C))
        with self.store.lock, self.assertRaisesRegex(PushError, "did not read its files again: 503 another upload"):
            self.compare()


if __name__ == "__main__":
    unittest.main()
