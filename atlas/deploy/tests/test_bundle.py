"""Bundle rules: tar members and paths, manifest hashes, size limits and the schema."""

import contextlib
import gzip
import io
import json
import re
import tarfile
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from atlas_server import bundle
from atlas_server.bundle import Refused, parse_manifest, read_dir, unpack

from .helpers import ROOT, bundle_tar, contents, manifest_for, tar_gz, write_bundle


def with_headers(name, headers, data=b"{}"):
    """A file for tar_gz with pax headers."""
    info = tarfile.TarInfo(name)
    info.pax_headers = headers
    return info, data


@contextlib.contextmanager
def unpacked():
    """How many bytes each read of a compressed file gave."""
    came, read = [], gzip.GzipFile.read

    def counted(file, n=-1):
        data = read(file, n)
        came.append(len(data))
        return data

    with mock.patch.object(gzip.GzipFile, "read", counted):
        yield came


class Unreadable(io.RawIOBase):
    def read(self, n=-1):
        raise AssertionError("the body must not be read")


class UnpackTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.n = 0

    def tearDown(self):
        self.tmp.cleanup()

    def unpack(self, body, length=None, **kw):
        self.n += 1
        dest = Path(self.tmp.name) / f"u{self.n}"
        dest.mkdir()
        stream = body if not isinstance(body, bytes) else io.BytesIO(body)
        return unpack(stream, len(body) if length is None else length, dest, **kw), dest

    def refused(self, status, body, pattern="", **kw):
        with self.assertRaises(Refused) as cm:
            self.unpack(body, **kw)
        self.assertEqual(cm.exception.status, status, str(cm.exception))
        if pattern:
            self.assertRegex(str(cm.exception), pattern)

    def test_valid_bundle(self):
        files = contents()
        (manifest, sha), dest = self.unpack(bundle_tar(files))
        self.assertEqual(set(manifest["files"]), set(files))
        self.assertEqual(manifest["buildHead"], "f0b5f3e0e43f89b3c6fa115017535b06ed71307b")
        for name, body in files.items():
            self.assertEqual((dest / name).read_bytes(), body)
        self.assertRegex(sha, r"^[0-9a-f]{64}$")

    def test_manifest_may_come_last(self):
        files = contents()
        body = tar_gz([*sorted(files.items()), ("manifest.json", manifest_for(files))])
        (manifest, _), _ = self.unpack(body)
        self.assertEqual(len(manifest["files"]), len(files))

    def test_hash_and_size_mismatch(self):
        files = contents()
        listed = manifest_for(files)
        changed = {**files, "search.json": b'["x"]'}
        self.refused(422, tar_gz([("manifest.json", listed), *changed.items()]), "search.json does not match")
        bigger = {**files, "backlinks.json": b"{} "}
        self.refused(422, tar_gz([("manifest.json", listed), *bigger.items()]), "backlinks.json does not match its size")

    def test_files_must_equal_the_manifest(self):
        files = contents()
        listed = manifest_for(files)
        extra = tar_gz([("manifest.json", listed), *files.items(), ("docs/stale-0.json", b"{}")])
        self.refused(422, extra, "docs/stale-0.json is not in the manifest")
        missing = tar_gz([("manifest.json", listed), *[(n, b) for n, b in files.items() if n != "search.json"]])
        self.refused(422, missing, "search.json is in the manifest but not in the upload")
        self.refused(400, tar_gz(sorted(files.items())), "no manifest.json")

    def test_member_paths(self):
        files = contents()
        for bad in ("/core.json", "../core.json", "./core.json", "docs/../core.json", "evil.json", "core.json.gz",
                    "docs/Plans-0.json", "docs/a/b.json", "docs/.hidden.json", ".atlas-meta.json", "index.html"):
            with self.subTest(bad=bad):
                self.refused(400, tar_gz([("manifest.json", manifest_for(files)), (bad, b"{}")]), "not a bundle path")

    def test_member_types(self):
        files = contents()
        specials = []
        for kind in (tarfile.SYMTYPE, tarfile.LNKTYPE, tarfile.DIRTYPE, tarfile.FIFOTYPE, tarfile.CHRTYPE):
            info = tarfile.TarInfo("core.json" if kind != tarfile.DIRTYPE else "docs")
            info.type = kind
            info.linkname = "/etc/passwd" if kind in (tarfile.SYMTYPE, tarfile.LNKTYPE) else ""
            specials.append(info)
        for info in specials:
            with self.subTest(type=info.type):
                self.refused(400, tar_gz([("manifest.json", manifest_for(files)), info]), "not a regular file")

    def test_duplicate_member(self):
        files = contents()
        body = tar_gz([("manifest.json", manifest_for(files)), *files.items(), ("core.json", files["core.json"])])
        self.refused(400, body, "core.json appears twice")

    def test_compressed_limit_is_checked_before_reading(self):
        with self.assertRaises(Refused) as cm:
            unpack(Unreadable(), (128 << 20) + 1, Path(self.tmp.name))
        self.assertEqual(cm.exception.status, 413)
        self.refused(413, bundle_tar(), "compressed", max_compressed=100)
        # One of a size up to the limit is read: here it fails only for its body, which is empty.
        for length in ((64 << 20) + 1, 128 << 20):
            self.refused(400, b"", "ended before Content-Length", length=length)

    def test_unpacked_limit(self):
        files = {**contents(), "docs/big-0.json": b"[" + b"0," * 5000 + b"0]"}
        self.refused(413, bundle_tar(files), "unpack", max_unpacked=8000)
        # By the sizes the manifest lists, before any of its files is read.
        m = json.loads(manifest_for(contents()))

        def manifest(total):
            m["files"][0]["bytes"] = total - sum(f["bytes"] for f in m["files"][1:])
            return json.dumps(m).encode()

        parse_manifest(manifest(512 << 20))
        with self.assertRaisesRegex(Refused, "larger than 512 MiB unpacked"):
            parse_manifest(manifest((512 << 20) + 1))

    def test_gzip_bomb_stops_at_the_budget(self):
        # 200 MiB of zeros compresses to about 200 KiB; it must stop long before it is unpacked.
        raw = io.BytesIO()
        with gzip.GzipFile(fileobj=raw, mode="wb", mtime=0) as gz:
            for _ in range(200):
                gz.write(bytes(1 << 20))
        self.refused(413, raw.getvalue(), "", max_unpacked=1 << 20)

    def test_file_count_limit(self):
        files = {**contents(), **{f"docs/s-{i}.json": b"{}" for i in range(10)}}
        self.refused(413, bundle_tar(files), "more than 8 files", max_files=8)

    def test_default_limits(self):
        self.assertEqual(bundle.MAX_COMPRESSED, 128 * 1024 * 1024)
        self.assertEqual(bundle.MAX_UNPACKED, 512 * 1024 * 1024)

    def test_schema_mismatch_is_409(self):
        self.refused(409, bundle_tar(schema=2), "schema 2 does not match the server's schema 1")
        # Checked before the rest of the manifest: a future manifest of another shape is still 409.
        self.refused(409, tar_gz([("manifest.json", b'{"schema": 2, "parts": {}}')]), "schema 2")

    def test_bad_manifests(self):
        files = contents()
        cases = {
            b"not json": "not JSON",
            b"[" * 200_000: "not JSON",
            b"[]": "not an object",
            b'{"files": []}': "no integer schema",
            json.dumps({"schema": 1, "fixture": True, "files": []}).encode(): "fixture",
            json.dumps({"schema": 1, "files": [{"file": "core.json", "bytes": "1", "sha256": "x"}]}).encode(): "integer bytes",
            json.dumps({"schema": 1, "files": []}).encode(): "does not list core.json",
        }
        for data, pattern in cases.items():
            with self.subTest(pattern=pattern):
                self.refused(400, tar_gz([("manifest.json", data), *files.items()]), pattern)

    def test_not_a_gzip_tar(self):
        self.refused(400, b"plain text, not gzip", "not a gzip tar")
        self.refused(400, gzip.compress(b"x" * 2048), "not a gzip tar")
        body = bundle_tar()
        self.refused(400, body + b"trailing", "not a gzip tar")
        self.refused(400, body, "ended before Content-Length", length=len(body) + 10)

    def test_a_header_tarfile_cannot_read(self):
        for headers in ({"GNU.sparse.map": "x"}, {"GNU.sparse.major": "1", "GNU.sparse.minor": "0"}):
            with self.subTest(headers):
                self.refused(400, tar_gz([with_headers("manifest.json", headers), *contents().items()]), "not a gzip tar")

    def test_files_before_the_manifest_stop_at_the_limit_together(self):
        # Nothing says yet how large they may be, and each is within the limit.
        files = {**contents(), "docs/made-0.json": b"[]" + b" " * 60_000, "docs/made-1.json": b"[]" + b" " * 60_000}
        body, larger = [*files.items(), ("manifest.json", manifest_for(files))], sum(map(len, files.values())) + len(manifest_for(files))
        self.unpack(tar_gz(body), max_unpacked=larger)
        self.refused(413, tar_gz(body), "more than the limit", max_unpacked=100_000)

    def test_a_large_header_is_not_read(self):
        # Neither before the first file nor behind one: the server would have it in memory several times over.
        files, large = contents(), {"comment": "x" * 400_000}
        for members in ([with_headers("manifest.json", large, manifest_for(files)), *files.items()],
                        [("manifest.json", manifest_for(files)), with_headers("core.json", large, files["core.json"])]):
            with self.subTest(len(members)), unpacked() as came:
                self.refused(413, tar_gz(members), "more than the limit")
            self.assertLess(sum(came), 50_000)

    def test_content_must_be_json(self):
        files = {**contents(), "search.json": b"<!doctype html>"}
        self.refused(400, bundle_tar(files), "search.json is not JSON")

    def test_schema_matches_the_typescript_contract(self):
        write = (ROOT / "extractor" / "write.ts").read_text()
        model = (ROOT / "shared" / "model.ts").read_text()
        self.assertRegex(write, re.compile(r"interface Manifest \{\s*schema: %d;" % bundle.SCHEMA))
        self.assertRegex(model, re.compile(r"interface Core \{\s*schema: %d;" % bundle.SCHEMA))

    def test_real_shard_names_are_bundle_paths(self):
        for name in ("docs/history-cas-0.json", "docs/plans-archive-1.json", "docs/status-0.json", "docs/misc-0.json"):
            self.assertTrue(bundle.is_data_path(name), name)


class ReadDirTest(unittest.TestCase):
    def test_directory_rules(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp) / "data"
            write_bundle(root)
            manifest, _ = read_dir(root)
            self.assertIn("core.json", manifest["files"])
            (root / "docs" / "stale-0.json").write_text("{}")
            with self.assertRaises(Refused) as cm:
                read_dir(root)
            self.assertEqual(cm.exception.status, 422)
            (root / "docs" / "stale-0.json").unlink()
            (root / "core.json").write_text("{}")
            with self.assertRaises(Refused) as cm:
                read_dir(root)
            self.assertIn("core.json does not match", str(cm.exception))


if __name__ == "__main__":
    unittest.main()
