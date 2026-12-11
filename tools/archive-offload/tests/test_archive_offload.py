"""Tests for archive-offload: synthetic batches only, a fake gcloud (fake_gcloud.py) and a
fake heavy.sh, age keys generated in the test's own temporary directory.

Run from tools/archive-offload/ through the lock (README.md, Tests):

    TMPDIR=<short directory on the Repository volume> \\
      heavy.sh --short python3 -I -m unittest discover -s tests -v
"""

import base64
import gzip
import hashlib
import importlib.util
import json
import os
import shutil
import stat
import subprocess
import sys
import tempfile
import time
import unittest
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))
TOOL_DIR = os.path.dirname(HERE)
SCRIPT = os.path.join(TOOL_DIR, "archive-offload.py")
WRAPPER = os.path.join(TOOL_DIR, "archive-offload")
FAKE_GCLOUD = os.path.join(HERE, "fake_gcloud.py")
BUCKET = "test-bucket"
SA = "repo-archive-offload@test-project.iam.gserviceaccount.com"
VOLUME = "/Volumes/Repository"
BATCH = "20261001T000000Z-test"
KEY = f"calculator:disk-cleanup/{BATCH}"
RUN_ID = "20261026T081253Z"


def load_module():
    spec = importlib.util.spec_from_file_location("archive_offload", SCRIPT)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


AO = load_module()


def which(name):
    for d in ("/opt/homebrew/bin", "/usr/bin", "/bin", "/usr/sbin", "/usr/local/bin"):
        p = os.path.join(d, name)
        if os.path.exists(p):
            return p
    return shutil.which(name)


def volume_uuid():
    import plistlib
    r = subprocess.run(["/usr/sbin/diskutil", "info", "-plist", VOLUME], capture_output=True)
    return plistlib.loads(r.stdout)["VolumeUUID"]


def setUpModule():
    tmp = os.path.realpath(tempfile.gettempdir())
    if not tmp.startswith(VOLUME + "/"):
        raise unittest.SkipTest(f"TMPDIR must be on {VOLUME} (it is {tmp}); see README.md, Tests")
    for p in ("zstd", "age", "age-keygen", "bsdtar", "shasum", "git", "lsof"):
        if not which(p):
            raise unittest.SkipTest(f"{p} is not installed")


def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def snapshot(root):
    """rel -> (type, mode, sha256 | link text, mtime_ns for files) excluding reserved names."""
    out = {}
    for rel, name, st in AO.walk_tree(root):
        if AO.is_reserved(rel):
            continue
        mode = stat.S_IMODE(st.st_mode)
        if stat.S_ISDIR(st.st_mode):
            out[rel] = ("d", mode)
        elif stat.S_ISLNK(st.st_mode):
            out[rel] = ("l", os.readlink(os.path.join(root, rel)))
        else:
            with open(os.path.join(root, rel), "rb") as f:
                out[rel] = ("f", mode, sha(f.read()), st.st_mtime_ns)
    return out


class Sandbox:
    """A repository root on the Repository volume with one or more synthetic batches, the
    tool's state directory, a fake gcloud, a fake heavy.sh, age keys, notes that cite the
    batch and a git repository with an origin."""

    def __init__(self, testcase, **cfg_over):
        self.tc = testcase
        self.S = os.path.realpath(tempfile.mkdtemp(prefix="ao-"))
        os.chmod(self.S, 0o700)
        self.repo = os.path.join(self.S, "repo")
        self.link = os.path.join(self.S, "link")
        os.makedirs(self.repo)
        os.symlink(self.repo, self.link)
        self.sdir = os.path.join(self.repo, "projects/calculator/artifacts/archive-offload")
        os.makedirs(self.sdir, mode=0o700)
        os.chmod(self.sdir, 0o700)
        self.archives = os.path.join(self.repo, "projects/calculator/archives")
        self.gcs = os.path.join(self.S, "gcs")
        os.makedirs(self.gcs)
        self.bin = os.path.join(self.S, "bin")
        os.makedirs(self.bin)
        self._fakes()
        self._keys()
        self.cfg_over = cfg_over
        self.cfg_path = os.path.join(self.S, "test.toml")
        self.write_config()
        self.write_bucket()
        self.notes = os.path.join(self.repo, "projects/calculator/artifacts/notes")
        os.makedirs(self.notes)
        self.memory = os.path.join(self.S, "memory", "p1", "memory")
        os.makedirs(self.memory)
        self._git()

    def cleanup(self):
        AO.rm_tree(self.S)

    # -- environment
    def _fakes(self):
        gc = os.path.join(self.bin, "gcloud")
        with open(gc, "w") as f:
            f.write(f"#!/bin/sh\nexec {sys.executable} -I {FAKE_GCLOUD} {self.gcs} \"$@\"\n")
        os.chmod(gc, 0o755)
        hv = os.path.join(self.bin, "heavy.sh")
        with open(hv, "w") as f:
            f.write(f"""#!/bin/sh
# fake heavy.sh: options, then the command; --status prints {self.S}/heavy-status.json
while [ $# -gt 0 ]; do
  case "$1" in
    --short|--normal|--low|--front) shift ;;
    --tag|--need) shift 2 ;;
    --status) cat {self.S}/heavy-status.json 2>/dev/null || echo '{{"slots":[]}}'; exit 0 ;;
    --version) echo 'heavy.sh 2.0.1'; exit 0 ;;
    --) shift; break ;;
    *) break ;;
  esac
done
echo "$*" >> {self.S}/heavy-calls.log
if [ -e {self.S}/heavy-not-run ]; then
  echo "heavy.sh: the command was NOT run and no slot is held (exit 125)" >&2
  exit 125
fi
export HEAVY_LEASE=L000000001
exec "$@"
""")
        os.chmod(hv, 0o755)

    def _keys(self):
        keydir = os.path.join(self.S, "home", ".config", "archive-offload")
        os.makedirs(keydir)
        os.chmod(keydir, 0o700)
        self.identity = os.path.join(keydir, "age-identity.txt")
        self.breakglass = os.path.join(self.S, "breakglass.txt")
        pubs = []
        for path in (self.identity, self.breakglass):
            subprocess.run([which("age-keygen"), "-o", path], check=True, capture_output=True)
            os.chmod(path, 0o600)
            pubs.append(subprocess.run([which("age-keygen"), "-y", path], check=True,
                                       capture_output=True).stdout.decode().strip())
        self.recipients = os.path.join(self.sdir, "recipients.txt")
        with open(self.recipients, "w") as f:
            f.write("\n".join(pubs) + "\n")
        with open(self.recipients, "rb") as f:
            rsha = sha(f.read())
        with open(os.path.join(self.sdir, "site.toml"), "w") as f:
            f.write(f'recipients_sha256 = "{rsha}"\n')

    def write_config(self):
        o = dict(part_max_mib=1, part_max_members=6, min_payload_mib=0, k3_path_mib=1,
                 min_age_days=0, crc32c="true", deep_sample_parts=3, short_max_files=50000)
        o.update(self.cfg_over)
        text = f"""schema = 1
[paths]
repository_root = "{self.repo}"
volume_link = "{self.link}"
volume_target = "{self.repo}"
volume_mount = "{VOLUME}"
volume_uuid = "{volume_uuid()}"
state_dir = "projects/calculator/artifacts/archive-offload"
archives_dir = "projects/calculator/archives"
group = "calculator"
categories = ["disk-cleanup", "retired-worktrees", "cas-functional-worktrees"]
heavy = "{os.path.join(self.bin, 'heavy.sh')}"
identity = "{self.identity}"
[gcs]
project = "test-project"
bucket = "{BUCKET}"
service_account = "{SA}"
prefix = "v1"
storage_class = "ARCHIVE"
soft_delete_seconds = 7776000
retention_field = ""
bucket_iam = [
  {{ role = "roles/storage.legacyBucketOwner", members = ["projectOwner:test-project"] }},
  {{ role = "roles/storage.objectCreator", members = ["serviceAccount:{SA}"] }},
  {{ role = "roles/storage.objectViewer", members = ["serviceAccount:{SA}"] }},
]
[programs.zstd]
path = "{which('zstd')}"
version_regex = 'v(\\d+\\.\\d+\\.\\d+)'
min = "1.5.0"
below = "1.6.0"
[programs.age]
path = "{which('age')}"
version_regex = 'v(\\d+\\.\\d+\\.\\d+)'
min = "1.3.0"
below = "1.4.0"
[programs."age-keygen"]
path = "{which('age-keygen')}"
[programs.gcloud]
path = "{os.path.join(self.bin, 'gcloud')}"
version_regex = 'Google Cloud SDK (\\d+\\.\\d+\\.\\d+)'
min = "583.0.0"
below = "584.0.0"
[programs.bsdtar]
path = "{which('bsdtar')}"
version_regex = 'bsdtar (\\d+\\.\\d+\\.\\d+)'
min = "3.5.0"
below = "4.0.0"
[programs.shasum]
path = "{which('shasum')}"
[programs.lsof]
path = "{which('lsof')}"
[programs.git]
path = "{which('git')}"
[compression]
recipients = 2
level = 3
fast_level = 1
compressed_fraction = 0.8
long = 27
threads = 1
compressed_exts = [".gz", ".bundle"]
[limits]
part_max_mib = {o['part_max_mib']}
part_max_members = {o['part_max_members']}
stub_cap_min_gib = 1
stub_cap_fraction = 0.05
min_payload_mib = {o['min_payload_mib']}
k1_top_mib = 16
k1_scripts_mib = 1
k3_path_mib = {o['k3_path_mib']}
k3b_file_mib = 4
k3b_token_mib = 64
k4_mib = 4
min_free_gib = 1
pack_headroom_gib = 1
restore_headroom_gib = 1
short_max_mib = 2048
short_max_files = {o['short_max_files']}
plan_short_max_gib = 4
restore_heavy_gib = 1
restore_confirm_gib = 5
retrieval_usd_per_gib = 0.17
deep_sample_parts = {o['deep_sample_parts']}
upload_tries = 3
upload_timeout_s = 600
fsync_every = 2
crc32c = {o['crc32c']}
[eligibility]
min_age_days = {o['min_age_days']}
state_recent_days = 14
lsof_timeout_s = 300
doc_globs = ["README*", "MANIFEST*"]
result_globs = ["cleanup-result.json", "result.txt", "*result*.json", "RESULT*"]
[citations]
artifact_globs = ["projects/*/artifacts"]
memory_globs = ["{self.S}/memory/*/memory"]
repo_globs = ["projects/*/repos/*"]
k4_repos = ["projects/calculator/repos/koine"]
skip_paths = ["projects/calculator/artifacts/archive-offload"]
skip_dir_names = [".git", "node_modules"]
max_text_mib = 16
min_name_len = 6
generic_names = ["evidence", "scripts", "lists", "bundles", "cited", "bigdir"]
[secrets]
name_globs = ["*.agekey", "*-key.json", "id_*", "kubeconfig*"]
patterns = ['AGE-SECRET-KEY-1', '-----BEGIN [A-Z ]*PRIVATE KEY-----', '"private_key":']
max_text_mib = 16
[audit]
remote_max_days = 35
drill_parts = 2
"""
        with open(self.cfg_path, "w") as f:
            f.write(text)

    def write_bucket(self, **over):
        b = {"name": BUCKET, "location": "US-WEST1", "default_storage_class": "ARCHIVE",
             "soft_delete_policy": {"retentionDurationSeconds": "7776000"},
             "versioning_enabled": False, "object_retention": {"mode": "Enabled"},
             "uniform_bucket_level_access": True}
        b.update(over)
        with open(os.path.join(self.gcs, "bucket.json"), "w") as f:
            json.dump(b, f)
        with open(os.path.join(self.gcs, "iam.json"), "w") as f:
            json.dump({"bindings": [
                {"role": "roles/storage.legacyBucketOwner",
                 "members": ["projectOwner:test-project"]},
                {"role": "roles/storage.objectCreator", "members": [f"serviceAccount:{SA}"]},
                {"role": "roles/storage.objectViewer", "members": [f"serviceAccount:{SA}"]}]},
                f)

    def _git(self):
        g = which("git")
        bare = os.path.join(self.S, "remotes", "koine.git")
        subprocess.run([g, "init", "-q", "--bare", "-b", "main", bare], check=True)
        self.koine = os.path.join(self.repo, "projects/calculator/repos/koine")
        subprocess.run([g, "clone", "-q", bare, self.koine], check=True, capture_output=True)
        self.git_commit("README.md", "koine\n")

    def git_commit(self, rel, text):
        g = which("git")
        p = os.path.join(self.koine, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w") as f:
            f.write(text)
        env = dict(os.environ, GIT_AUTHOR_NAME="t", GIT_AUTHOR_EMAIL="t@t",
                   GIT_COMMITTER_NAME="t", GIT_COMMITTER_EMAIL="t@t")
        subprocess.run([g, "-C", self.koine, "add", "-A"], check=True, env=env)
        subprocess.run([g, "-C", self.koine, "commit", "-q", "-m", "x"], check=True, env=env)
        subprocess.run([g, "-C", self.koine, "push", "-q", "origin", "HEAD:main"], check=True,
                       env=env, capture_output=True)

    # -- batches
    def batch_dir(self, name=BATCH, cat="disk-cleanup"):
        return os.path.join(self.archives, cat, name)

    def make_batch(self, name=BATCH, extra=None):
        root = self.batch_dir(name)
        os.makedirs(root)
        files = {
            "README.md": b"# cleanup batch\nevidence: `evidence/run.log`\n",
            "cleanup-result.json": b'{"removed": 3}\n',
            "evidence/run.log": b"log\n" * 100,
            "evidence/data/p1.bin": os.urandom(300 * 1024),
            "evidence/data/p2.bin": os.urandom(300 * 1024),
            "evidence/data/p3.bin": os.urandom(300 * 1024),
            "evidence/data/p4.bin": os.urandom(300 * 1024),
            "evidence/data/ro.bin": os.urandom(5000),
            "evidence/empty.txt": b"",
            "evidence/非 ASCII 名前.bin": os.urandom(2000),
            "evidence/" + "/".join(["d" * 50] * 4) + "/long-" + "x" * 90 + ".bin":
                os.urandom(3000),
            "cited/report.json": b'{"cited": true}\n',
            "bigdir/a.bin": os.urandom(700 * 1024),
            "bigdir/b.bin": os.urandom(700 * 1024),
            f"runs/{RUN_ID}/summary.json": b'{"run": 1}\n',
            "k4/receipt.json": b'{"cited by sha": 1}\n',
            "worktrees/feature-branch-x/src/main.rs": b"fn main() {}\n",
        }
        files.update(extra or {})
        for rel, data in files.items():
            p = os.path.join(root, rel)
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, "wb") as f:
                f.write(data)
        with open(os.path.join(root, "SHA256SUMS"), "w") as f:
            f.write(f"{sha(files['evidence/run.log'])}  evidence/run.log\n")
        os.chmod(os.path.join(root, "evidence/data/ro.bin"), 0o444)
        outside = os.path.join(self.S, "outside")
        os.makedirs(outside, exist_ok=True)
        with open(os.path.join(outside, "secret.txt"), "w") as f:
            f.write("outside the batch\n")
        os.symlink(outside, os.path.join(root, "abs-link"))
        os.symlink("no/such/target", os.path.join(root, "evidence/broken-link"))
        self.files = files
        return root

    def cite(self, text, name="notes.md"):
        p = os.path.join(self.notes, name)
        with open(p, "a") as f:
            f.write(text + "\n")
        old = time.time() - 30 * 86400
        os.utime(p, (old, old))

    def standard_citations(self):
        rel = f"projects/calculator/archives/disk-cleanup/{BATCH}"
        self.cite(f"Evidence: `/Volumes/Repository/{rel}/cited/report.json`.")
        self.cite(f"Big inputs: ~/Documents/Repository/{rel}/bigdir/ (two files)")
        self.cite(f"The run {RUN_ID} of archives/disk-cleanup/{BATCH} produced a summary.")
        self.git_commit("progress/x.md", "receipt " + sha(self.files["k4/receipt.json"]) + "\n")

    # -- running the tool
    def env(self, **extra):
        env = {k: v for k, v in os.environ.items() if not k.startswith("HEAVY_")}
        env.update(extra)
        return env

    def run(self, *args, ok=True, env=None):
        r = subprocess.run([sys.executable, "-I", SCRIPT, "--config", self.cfg_path, *args],
                           capture_output=True, env=env or self.env(), timeout=900)
        out = r.stdout.decode() + r.stderr.decode()
        if ok is True and r.returncode != 0:
            self.tc.fail(f"archive-offload {' '.join(args)} exited {r.returncode}:\n{out}")
        if ok is False and r.returncode == 0:
            self.tc.fail(f"archive-offload {' '.join(args)} unexpectedly succeeded:\n{out}")
        return r.returncode, out

    def state(self, key=KEY):
        with open(os.path.join(self.sdir, "state", AO.keyfs(key) + ".json")) as f:
            return json.load(f)

    def save_state(self, st):
        p = os.path.join(self.sdir, "state", AO.keyfs(st["batch"]) + ".json")
        with open(p, "w") as f:
            json.dump(st, f)

    def approval(self, choice="delete", key=KEY, tamper=None):
        st = self.state(key)
        with open(st["question"]) as f:
            q = json.load(f)
        block = q["approval_template"]
        for b in block["batches"]:
            b["choice"] = choice
        if tamper:
            tamper(block)
        doc = {"answer_id": "test", "number": ["OD-DTEST"], "answered_before": AO.now_iso(),
               "archive_offload": block}
        path = os.path.join(self.S, f"approval-{time.time_ns()}.json")
        with open(path, "w") as f:
            json.dump(doc, f)
        return path

    def objects(self):
        try:
            with open(os.path.join(self.gcs, "objects.json")) as f:
                return json.load(f)["objects"]
        except FileNotFoundError:
            return []

    def owner(self, *args):
        """gcloud as the owner (no impersonation): a principal with delete rights."""
        return subprocess.run([os.path.join(self.bin, "gcloud"), *args], capture_output=True)

    def calls(self):
        with open(os.path.join(self.gcs, "calls.jsonl")) as f:
            return [json.loads(x) for x in f]

    def faults(self, *faults):
        with open(os.path.join(self.gcs, "faults.json"), "w") as f:
            json.dump(list(faults), f)

    def cfg(self):
        return AO.Config(self.cfg_path)

    def to_verified(self, deep="sample"):
        self.make_batch()
        self.standard_citations()
        self.run("plan", "--batch", KEY)
        self.tc.assertEqual(self.state()["state"], "planned", self.state().get("reasons"))
        self.run("run", "--batch", KEY, "--deep", deep)
        self.tc.assertEqual(self.state()["state"], "verified")


class Base(unittest.TestCase):
    sandbox_options: dict = {}

    def setUp(self):
        self.sb = Sandbox(self, **self.sandbox_options)

    def tearDown(self):
        self.sb.cleanup()


class TestFullCycle(Base):
    def test_offload_where_restore_and_restore_all_in_place(self):
        sb = self.sb
        sb.to_verified(deep="all")
        root = sb.batch_dir()
        before = snapshot(root)
        st = sb.state()
        self.assertGreater(len(st["parts"]), 3)
        self.assertEqual(sorted(st["deep"]["done"]), [p["n"] for p in st["parts"]])
        for c in sb.calls():
            if c["args"][:1] == ["storage"] and c["args"][1] != "hash":
                self.assertIn(f"--impersonate-service-account={SA}", c["args"], c)
        cps = [c for c in sb.calls() if c["args"][:2] == ["storage", "cp"]]
        self.assertTrue(all("--if-generation-match=0" in c["args"] for c in cps))
        self.assertTrue(all(any(a.startswith("--content-md5=") for a in c["args"]) for c in cps))
        # the cloud copy is not sealed: nothing ever touched retention
        self.assertFalse([c for c in sb.calls() if "update" in c["args"]])
        sb.run("run", "--approval", sb.approval())
        st = sb.state()
        self.assertEqual(st["state"], "offloaded")
        plan, entries = AO.load_plan(sb.cfg(), st)
        byp = {e["p"]: e for e in entries}
        # kept: K1 top files, K2 manifests, K3 cited, K3b run, K4 cited sha, K5 links
        for rel, label in (("README.md", "top"), ("SHA256SUMS", "top"),
                           ("evidence/run.log", "top"), ("cited/report.json", "cited_path"),
                           (f"runs/{RUN_ID}/summary.json", "cited_run"),
                           ("k4/receipt.json", "cited_sha"), ("abs-link", "link"),
                           ("evidence/broken-link", "link")):
            self.assertEqual(byp[rel]["keep"], label, rel)
            self.assertTrue(os.path.lexists(os.path.join(root, rel)), rel)
        for rel in ("evidence/data/p1.bin", "evidence/data/ro.bin", "bigdir/a.bin",
                    "evidence/非 ASCII 名前.bin"):
            self.assertFalse(os.path.lexists(os.path.join(root, rel)), rel)
        self.assertFalse(os.path.exists(os.path.join(root, "evidence/data")))  # rmdir
        self.assertTrue(os.path.isfile(os.path.join(root, "bigdir/_OFFLOADED.txt")))
        self.assertEqual(plan["cited_but_offloaded"][0]["path"], "bigdir")
        with open(os.path.join(root, "OFFLOADED.md"), encoding="utf-8") as f:
            md = f.read()
        self.assertIn('"$HOME/Documents/Repository/projects/calculator/artifacts/'
                      'archive-offload/bin/archive-offload" restore', md)
        self.assertIn("云端对象不加封", md)
        with open(os.path.join(root, "README.md"), "rb") as f:
            self.assertEqual(f.read(), sb.files["README.md"])  # never rewritten
        deleted = AO.read_jsonl(os.path.join(root, "offload/deleted.jsonl"))
        self.assertEqual({d["p"] for d in deleted},
                         {e["p"] for e in entries if e["t"] == "f" and not e["keep"]})
        # the outside link target was never touched
        self.assertTrue(os.path.exists(os.path.join(sb.S, "outside", "secret.txt")))
        # where: by path, by SHA prefix, by glob
        rc, out = sb.run("where", f"archives/disk-cleanup/{BATCH}/evidence/data/p2.bin")
        self.assertIn("cloud only", out)
        self.assertIn(f"gs://{BUCKET}/v1/calculator/disk-cleanup/{BATCH}/", out)
        rc, out = sb.run("where", sha(sb.files["evidence/data/p3.bin"])[:12])
        self.assertIn("evidence/data/p3.bin", out)
        rc, out = sb.run("where", "--glob", "*/bigdir/*.bin")
        self.assertEqual(out.count("cloud only"), 2)
        # restore one path to the default destination, a prefix to --dest
        rc, out = sb.run("restore", "--batch", KEY, "--path", "evidence/data/p2.bin")
        dest = out.strip().rsplit(" under ", 1)[1]
        with open(os.path.join(dest, "evidence/data/p2.bin"), "rb") as f:
            self.assertEqual(f.read(), sb.files["evidence/data/p2.bin"])
        d2 = os.path.join(sb.S, "dest")
        sb.run("restore", "--batch", KEY, "--prefix", "bigdir/", "--dest", d2)
        for n in ("a.bin", "b.bin"):
            with open(os.path.join(d2, BATCH, "bigdir", n), "rb") as f:
                self.assertEqual(f.read(), sb.files["bigdir/" + n])
        # undo the offload: everything back in place, byte for byte, modes and mtimes
        sb.run("restore", "--batch", KEY, "--all", "--in-place")
        self.assertEqual(sb.state()["state"], "restored")
        after = snapshot(root)
        for rel, v in before.items():
            self.assertEqual(after.get(rel), v, rel) if v[0] != "d" else \
                self.assertEqual(after.get(rel), v, rel)
        self.assertEqual(set(after) - set(before), set())
        self.assertEqual(oct(os.lstat(os.path.join(root, "evidence/data/ro.bin")).st_mode & 0o777),
                         "0o444")
        # gc-report never lists the objects of an approved attempt or a restored batch
        rc, out = sb.run("gc-report")
        self.assertNotIn("gcloud storage rm", out)
        # audit --local and --remote are clean
        sb.run("audit", "--remote")


class TestFreezeAndChanges(Base):
    def test_new_entry_after_stub_stops_removal(self):
        sb = self.sb
        sb.to_verified()
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        self.assertEqual(sb.state()["state"], "stubbed")
        with open(os.path.join(sb.batch_dir(), "evidence", "late.txt"), "w") as f:
            f.write("written after the plan\n")
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("freeze check failed", out)
        self.assertIn("late.txt", out)
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))
        self.assertEqual(sb.state()["state"], "stubbed")
        # a Finder file is ignored
        os.unlink(os.path.join(sb.batch_dir(), "evidence", "late.txt"))
        with open(os.path.join(sb.batch_dir(), ".DS_Store"), "w") as f:
            f.write("x")
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "offloaded")

    def test_payload_file_missing_before_any_removal_stops(self):
        sb = self.sb
        sb.to_verified()
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        os.unlink(os.path.join(sb.batch_dir(), "evidence/data/p1.bin"))
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("evidence/data/p1.bin: missing", out)
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p2.bin")))

    def test_rewrite_in_place_keeping_mtime_is_caught(self):
        sb = self.sb
        sb.to_verified()
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        p = os.path.join(sb.batch_dir(), "evidence/data/p1.bin")
        st = os.lstat(p)
        time.sleep(0.01)
        with open(p, "r+b") as f:
            f.write(b"\0" * 16)
        os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns))
        self.assertEqual(os.lstat(p).st_mtime_ns, st.st_mtime_ns)
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("evidence/data/p1.bin: lstat differs", out)
        self.assertTrue(os.path.exists(p))

    def test_change_during_pack_voids_the_attempt(self):
        sb = self.sb
        sb.make_batch()
        sb.run("plan", "--batch", KEY)
        p = os.path.join(sb.batch_dir(), "evidence/data/p3.bin")
        st = os.lstat(p)
        with open(p, "r+b") as f:
            f.write(b"changed")
        os.utime(p, ns=(st.st_atime_ns, st.st_mtime_ns))
        rc, out = sb.run("run", "--batch", KEY, ok=None)
        self.assertEqual(rc, 3, out)
        st = sb.state()
        self.assertEqual(st["state"], "changed")
        self.assertEqual(st["history"][-1]["status"], "changed")
        self.assertNotIn("attempt", st)
        # a new plan opens a new attempt and goes through
        sb.run("plan", "--batch", KEY)
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "verified")

    def test_directory_swapped_for_a_link_is_not_followed(self):
        sb = self.sb
        sb.make_batch()
        sb.run("plan", "--batch", KEY)
        d = os.path.join(sb.batch_dir(), "evidence", "data")
        moved = os.path.join(sb.S, "outside", "data")
        os.rename(d, moved)
        os.symlink(moved, d)
        rc, out = sb.run("run", "--batch", KEY, ok=None)
        self.assertEqual(rc, 3, out)
        self.assertEqual(sb.state()["state"], "changed")

    def test_object_gone_at_approval_check(self):
        sb = self.sb
        sb.to_verified()
        part = sb.state()["parts"][-1]
        r = sb.owner("storage", "rm", f"gs://{BUCKET}/{part['object']}#{part['generation']}")
        self.assertEqual(r.returncode, 0, r.stderr)
        rc, out = sb.run("run", "--approval", sb.approval(), ok=False)
        self.assertIn("is not there", out)
        self.assertEqual(sb.state()["state"], "verified")
        self.assertFalse(os.path.exists(os.path.join(sb.batch_dir(), "OFFLOADED.md")))
        # the owner restores it within the soft-delete period; the same generation comes back
        sb.owner("storage", "restore", f"gs://{BUCKET}/{part['object']}#{part['generation']}")
        sb.run("run", "--approval", sb.approval())
        self.assertEqual(sb.state()["state"], "offloaded")

    def test_object_gone_at_freeze_check(self):
        sb = self.sb
        sb.to_verified()
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        ix = sb.state()["index"]
        sb.owner("storage", "rm", f"gs://{BUCKET}/{ix['object']}#{ix['generation']}")
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("freeze check failed", out)
        self.assertIn("is not there", out)
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))

    def test_bucket_assertion_failure_stops_removal(self):
        sb = self.sb
        sb.to_verified()
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        sb.write_bucket(soft_delete_policy={"retentionDurationSeconds": "0"})
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("soft delete is", out)
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))

    def test_new_citation_after_stub_then_pin(self):
        sb = self.sb
        sb.to_verified()
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        sb.cite(f"New: archives/disk-cleanup/{BATCH}/evidence/data/p4.bin", "late.md")
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("new citation of offloaded 'evidence/data/p4.bin'", out)
        sb.run("pin", f"archives/disk-cleanup/{BATCH}/evidence/data/p4.bin")
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "offloaded")
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p4.bin")))
        sb.run("audit", "--citations")
        sb.run("audit", "--local")


class TestCrashAndResume(Base):
    def test_resume_by_steps(self):
        sb = self.sb
        sb.make_batch()
        sb.run("plan", "--batch", KEY)
        sb.run("run", "--batch", KEY, "--until", "pack")
        self.assertEqual(sb.state()["state"], "packed")
        self.assertEqual(sb.objects(), [])
        sb.run("run", "--batch", KEY, "--until", "upload")
        self.assertEqual(sb.state()["state"], "uploaded")
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "verified")

    def test_crash_after_unlink_before_log(self):
        sb = self.sb
        sb.to_verified()
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        cfg = sb.cfg()
        AO.preflight(cfg)
        st = AO.load_state(cfg, KEY)
        real_unlink = os.unlink
        count = {"n": 0}

        def crashing_unlink(path, *a, dir_fd=None):
            real_unlink(path, *a, dir_fd=dir_fd)
            if dir_fd is not None:
                count["n"] += 1
                if count["n"] == 3:
                    raise SystemExit("simulated crash after unlink, before the log line")

        with mock.patch.object(AO.os, "unlink", crashing_unlink):
            with self.assertRaises(SystemExit):
                AO.remove_payload(cfg, st)
        logged = AO.read_jsonl(os.path.join(sb.batch_dir(), "offload/deleted.jsonl"))
        self.assertEqual(len(logged), 2)
        sb.run("run", "--batch", KEY)
        st = sb.state()
        self.assertEqual(st["state"], "offloaded")
        self.assertEqual(st["removal"]["recovered"], 1)
        logged = AO.read_jsonl(os.path.join(sb.batch_dir(), "offload/deleted.jsonl"))
        self.assertEqual(sum(1 for x in logged if x.get("recovered")), 1)

    def test_upload_failures_are_resolved_by_describe(self):
        sb = self.sb
        sb.make_batch()
        sb.run("plan", "--batch", KEY)
        sb.faults({"op": "cp", "match": "*part-0001-*", "action": "fail_before", "count": 1},
                  {"op": "cp", "match": "*part-0002-*", "action": "fail_after_create",
                   "count": 1})
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "verified")
        names = [o["name"] for o in sb.objects()]
        self.assertEqual(len(names), len(set(names)))

    def test_corrupt_upload_is_name_taken(self):
        sb = self.sb
        sb.make_batch()
        sb.run("plan", "--batch", KEY)
        sb.faults({"op": "cp", "match": "*part-0001-*", "action": "corrupt", "count": 1})
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("name taken", out)
        st = sb.state()
        self.assertEqual(st["state"], "failed")
        self.assertEqual(st["history"][-1]["status"], "name_taken")
        rc, out = sb.run("gc-report")
        self.assertIn("part-0001-", out)
        self.assertIn("name taken", out)

    def test_truncated_readback_fails_verification(self):
        sb = self.sb
        sb.make_batch()
        sb.run("plan", "--batch", KEY)
        sb.faults({"op": "cat", "match": "*part-0000-*", "action": "truncate", "count": 1})
        rc, out = sb.run("run", "--batch", KEY, ok=None)
        self.assertEqual(rc, 3, out)
        st = sb.state()
        self.assertEqual(st["state"], "failed")
        self.assertEqual(st["history"][-1]["status"], "failed_verify")
        rc, out = sb.run("gc-report")
        self.assertIn("failed_verify", out)

    def test_replan_opens_new_attempt_and_gc_lists_the_old(self):
        sb = self.sb
        sb.make_batch()
        sb.run("plan", "--batch", KEY)
        sb.run("run", "--batch", KEY, "--until", "upload")
        old = sb.state()["attempt"]
        time.sleep(1.1)
        sb.run("plan", "--batch", KEY)
        st = sb.state()
        self.assertEqual(st["history"][-1]["attempt"], old)
        self.assertEqual(st["history"][-1]["status"], "abandoned")
        sb.run("run", "--batch", KEY)
        new = sb.state()["attempt"]
        self.assertNotEqual(old, new)
        sb.run("run", "--approval", sb.approval())
        rc, out = sb.run("gc-report")
        self.assertIn(f"/{old}/", out)
        self.assertNotIn(f"/{new}/", out)

    def test_withdraw_and_keep_local(self):
        sb = self.sb
        sb.to_verified()
        sb.run("run", "--approval", sb.approval("keep_local"))
        st = sb.state()
        self.assertEqual(st["state"], "kept_local")
        self.assertTrue(st["receipt"]["v3"])
        self.assertFalse(os.path.exists(os.path.join(sb.batch_dir(), "OFFLOADED.md")))
        rc, out = sb.run("gc-report")
        self.assertNotIn("gcloud storage rm", out)


class TestLocksAndHeavy(Base):
    def test_inner_step_needs_the_inherited_lock(self):
        sb = self.sb
        sb.make_batch()
        sb.run("plan", "--batch", KEY)
        rc, out = sb.run("_pack", "--batch", KEY, "--part", "0", "--result",
                         os.path.join(sb.S, "r.json"), ok=False)
        self.assertIn("--internal-lock-fd", out)
        # an fd that is the lock file but does not hold the lock (another process does)
        lockp = os.path.join(sb.sdir, "locks", AO.keyfs(KEY) + ".lock")
        holder = subprocess.Popen([sys.executable, "-c",
                                   "import fcntl,os,sys,time\n"
                                   f"fd=os.open({lockp!r},os.O_RDWR)\n"
                                   "fcntl.flock(fd,fcntl.LOCK_EX)\n"
                                   "print('held',flush=True)\ntime.sleep(60)"],
                                  stdout=subprocess.PIPE)
        try:
            holder.stdout.readline()
            fd = os.open(lockp, os.O_RDWR)
            r = subprocess.run([sys.executable, "-I", SCRIPT, "--config", sb.cfg_path, "_pack",
                                "--batch", KEY, "--part", "0", "--result",
                                os.path.join(sb.S, "r.json"), "--internal-lock-fd", str(fd)],
                               pass_fds=(fd,), capture_output=True, env=sb.env())
            os.close(fd)
            self.assertEqual(r.returncode, 1)
            self.assertIn(b"held by another process", r.stderr)
            # and a top-level run skips the locked batch
            rc, out = sb.run("run", "--batch", KEY, ok=None)
            self.assertEqual(rc, 3)
            self.assertIn("locked by another run", out)
        finally:
            holder.kill()
            holder.wait()
            holder.stdout.close()

    def test_orphaned_child_keeps_the_lock(self):
        sb = self.sb
        sb.make_batch()
        sb.run("plan", "--batch", KEY)
        lockp = os.path.join(sb.sdir, "locks", AO.keyfs(KEY) + ".lock")
        code = ("import fcntl,os,subprocess,sys\n"
                f"fd=os.open({lockp!r},os.O_RDWR)\n"
                "fcntl.flock(fd,fcntl.LOCK_EX)\n"
                "p=subprocess.Popen(['/bin/sleep','60'],pass_fds=(fd,),stdin=subprocess.DEVNULL,"
                "stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,start_new_session=True)\n"
                "print(p.pid,flush=True)\nos._exit(0)\n")
        r = subprocess.run([sys.executable, "-c", code], capture_output=True)
        child = int(r.stdout.decode().strip())
        try:
            rc, out = sb.run("run", "--batch", KEY, ok=None)
            self.assertEqual(rc, 3)
            self.assertIn("locked by another run", out)
            self.assertEqual(sb.state()["state"], "planned")
        finally:
            try:
                os.kill(child, 9)
            except ProcessLookupError:
                pass
        time.sleep(0.2)
        sb.run("run", "--batch", KEY, "--until", "pack")
        self.assertEqual(sb.state()["state"], "packed")

    def test_heavy_not_run_is_reported_and_nothing_changes(self):
        sb = self.sb
        sb.make_batch()
        sb.run("plan", "--batch", KEY)
        open(os.path.join(sb.S, "heavy-not-run"), "w").close()
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("did not run '_pack' (exit 125", out)
        self.assertEqual(sb.state()["state"], "planned")
        self.assertEqual(sb.state()["parts"], [])

    def test_refused_inside_heavy(self):
        sb = self.sb
        rc, out = sb.run("run", env=sb.env(HEAVY_LEASE="L1"), ok=False)
        self.assertIn("must not run inside heavy.sh", out)

    def test_batch_named_by_a_heavy_slot_is_not_removed(self):
        sb = self.sb
        sb.to_verified()
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        with open(os.path.join(sb.S, "heavy-status.json"), "w") as f:
            json.dump({"slots": [{"cwd": sb.batch_dir()}]}, f)
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("heavy.sh slot", out)


class TestPlanHolds(Base):
    def held(self, extra=None, setup=None):
        sb = self.sb
        root = sb.make_batch(extra=extra)
        if setup:
            setup(root)
        rc, out = sb.run("plan", "--batch", KEY, ok=None)
        self.assertEqual(rc, 3, out)
        st = sb.state()
        self.assertEqual(st["state"], "held")
        return {r["reason"] for r in st["reasons"]}

    def test_credential(self):
        self.assertIn("credential", self.held({"notes/key.txt": b"AGE-SECRET-KEY-1QQQ\n"}))

    def test_hardlink_and_special_file(self):
        def setup(root):
            os.link(os.path.join(root, "evidence/run.log"), os.path.join(root, "hard.log"))
            os.mkfifo(os.path.join(root, "fifo"))
        reasons = self.held(setup=setup)
        self.assertIn("hardlink", reasons)
        self.assertIn("special_file", reasons)

    def test_manifest_mismatch(self):
        def setup(root):
            with open(os.path.join(root, "evidence", "SHA256SUMS"), "w") as f:
                f.write("0" * 64 + "  run.log\n")
        self.assertIn("manifest_mismatch", self.held(setup=setup))

    def test_reserved_name_and_incomplete_docs(self):
        def setup(root):
            os.unlink(os.path.join(root, "cleanup-result.json"))
            open(os.path.join(root, "evidence", "_OFFLOADED.txt"), "w").close()
        reasons = self.held(setup=setup)
        self.assertIn("reserved_name", reasons)
        self.assertIn("incomplete_docs", reasons)

    def test_unreadable_file(self):
        def setup(root):
            os.chmod(os.path.join(root, "evidence/data/p1.bin"), 0o000)
        try:
            self.assertIn("unreadable", self.held(setup=setup))
        finally:
            os.chmod(os.path.join(self.sb.batch_dir(), "evidence/data/p1.bin"), 0o600)

    def test_recent_state_mention_and_waiver(self):
        sb = self.sb
        sb.make_batch()
        p = os.path.join(sb.notes, "STATE.md")
        with open(p, "w") as f:
            f.write(f"todo: archives/disk-cleanup/{BATCH}\n")
        rc, out = sb.run("plan", "--batch", KEY, ok=None)
        self.assertEqual(rc, 3)
        self.assertIn("mentioned_in_state", out)
        sb.run("plan", "--batch", KEY, "--waive", f"mentioned_in_state:{KEY}")
        self.assertEqual(sb.state()["state"], "planned")

    def test_recipients_must_be_the_approved_ones(self):
        sb = self.sb
        sb.make_batch()
        sb.run("plan", "--batch", KEY)
        with open(sb.recipients, "a") as f:
            f.write("# changed\n")
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("not the approved", out)
        self.assertEqual(sb.state()["parts"] if "parts" in sb.state() else [], [])


class TestRestoreAndAudit(Base):
    def offloaded(self):
        self.sb.to_verified()
        self.sb.run("run", "--approval", self.sb.approval())
        self.assertEqual(self.sb.state()["state"], "offloaded")

    def test_in_place_restore_meets_existing_entries(self):
        sb = self.sb
        self.offloaded()
        root = sb.batch_dir()
        # a matching file is verified and skipped
        sb.run("restore", "--batch", KEY, "--path", "evidence/data/p1.bin", "--in-place")
        rc, out = sb.run("restore", "--batch", KEY, "--path", "evidence/data/p1.bin",
                         "--in-place")
        self.assertIn("1 already there and verified", out)
        # a different file is never overwritten
        p = os.path.join(root, "evidence/data/p2.bin")
        with open(p, "wb") as f:
            f.write(b"someone else's file")
        rc, out = sb.run("restore", "--batch", KEY, "--path", "evidence/data/p2.bin",
                         "--in-place", ok=False)
        self.assertIn("exists and differs from the index; not overwritten", out)
        with open(p, "rb") as f:
            self.assertEqual(f.read(), b"someone else's file")

    def test_audit_remote_reports_a_deleted_object_and_settings(self):
        sb = self.sb
        self.offloaded()
        sb.run("audit", "--remote")
        part = sb.state()["parts"][-1]
        sb.owner("storage", "rm", f"gs://{BUCKET}/{part['object']}#{part['generation']}")
        sb.write_bucket(versioning_enabled=True)
        rc, out = sb.run("audit", "--remote", ok=False)
        self.assertIn("is not there", out)
        self.assertIn("versioning is on", out)
        self.assertIn("Tell the owner now", out)

    def test_status_warns_when_the_remote_audit_is_overdue(self):
        sb = self.sb
        self.offloaded()
        rc, out = sb.run("status")
        self.assertIn("no 'audit --remote' has run yet", out)
        old = AO.now_iso(time.time() - 40 * 86400)
        AO.append_jsonl(os.path.join(sb.sdir, "log", "audit.jsonl"),
                        {"time": old, "kind": "remote", "ok": True})
        rc, out = sb.run("status")
        self.assertIn("days ago", out)
        sb.run("audit", "--remote")
        rc, out = sb.run("status")
        self.assertNotIn("warning", out)

    def test_drill_and_audit_local(self):
        sb = self.sb
        self.offloaded()
        rc, out = sb.run("drill", "--seed", "7")
        self.assertEqual(out.count(": ok"), 2)
        sb.run("audit", "--local")
        with open(os.path.join(sb.batch_dir(), "README.md"), "ab") as f:
            f.write(b"bit rot\n")
        rc, out = sb.run("audit", "--local", ok=False)
        self.assertIn("README.md\tHASH DIFFERS", out)

    def test_restore_refuses_when_the_object_is_gone(self):
        sb = self.sb
        self.offloaded()
        st = sb.state()
        plan, entries = AO.load_plan(sb.cfg(), st)
        e = next(x for x in entries if x["p"] == "evidence/data/p1.bin")
        part = st["parts"][e["part"]]
        sb.owner("storage", "rm", f"gs://{BUCKET}/{part['object']}#{part['generation']}")
        rc, out = sb.run("restore", "--batch", KEY, "--path", "evidence/data/p1.bin", ok=False)
        self.assertIn("soft-delete period", out)


class TestApproval(Base):
    def test_approval_bindings_must_match(self):
        sb = self.sb
        sb.to_verified()

        def wrong_gen(block):
            block["batches"][0]["objects"][0]["generation"] = "1"
        rc, out = sb.run("run", "--approval", sb.approval(tamper=wrong_gen), ok=False)
        self.assertIn("objects differ", out)

        def wrong_plan(block):
            block["batches"][0]["plan_sha256"] = "0" * 64
        rc, out = sb.run("run", "--approval", sb.approval(tamper=wrong_plan), ok=False)
        self.assertIn("plan_sha256", out)
        rc, out = sb.run("run", "--approval", sb.approval(choice=None), ok=False)
        self.assertIn("choice must be one of", out)
        self.assertEqual(sb.state()["state"], "verified")

    def test_gc_report_never_lists_approved_attempts(self):
        sb = self.sb
        sb.to_verified()
        sb.run("run", "--approval", sb.approval())
        st = sb.state()
        # even if an approved attempt's objects were (wrongly) also in the history
        st.setdefault("history", []).append({"attempt": st["attempt"], "status": "abandoned",
                                             "objects": AO.attempt_objects(st)})
        sb.save_state(st)
        rc, out = sb.run("gc-report")
        self.assertNotIn("gcloud storage rm", out)


class TestFakeGcloud(Base):
    def test_semantics(self):
        sb = self.sb
        src = os.path.join(sb.S, "obj.bin")
        with open(src, "wb") as f:
            f.write(b"hello")
        md5 = base64.b64encode(hashlib.md5(b"hello").digest()).decode()
        gc = os.path.join(sb.bin, "gcloud")
        imp = f"--impersonate-service-account={SA}"
        url = f"gs://{BUCKET}/a/b"
        r = subprocess.run([gc, "storage", "cp", src, url, "--if-generation-match=0",
                            "--content-md5=" + base64.b64encode(b"x" * 16).decode(), imp],
                           capture_output=True)
        self.assertIn(b"MD5", r.stderr)
        self.assertEqual(r.returncode, 1)
        self.assertEqual(sb.objects(), [])
        r = subprocess.run([gc, "storage", "cp", src, url, "--if-generation-match=0",
                            "--content-md5=" + md5, imp], capture_output=True)
        self.assertEqual(r.returncode, 0)
        gen = sb.objects()[0]["generation"]
        for args in (["storage", "cp", src, url, "--if-generation-match=0", imp],
                     ["storage", "cp", src, url, imp],
                     ["storage", "rm", url + "#" + gen, imp]):
            self.assertEqual(subprocess.run([gc, *args], capture_output=True).returncode, 1)
        r = subprocess.run([gc, "storage", "cat", url + "#" + gen, imp], capture_output=True)
        self.assertEqual(r.stdout, b"hello")
        self.assertEqual(len(sb.objects()), 1)


class TestSelftest(Base):
    def test_selftest_local(self):
        rc, out = self.sb.run("selftest")
        self.assertIn("ok    pack and V1 round trip", out)
        self.assertIn("ok    restore with the tool's extractor", out)
        for sh in ("zsh", "bash", "fish"):
            if shutil.which(sh) or which(sh):
                self.assertIn(f"under {sh}", out)

    def test_selftest_remote_and_wave0_soft_delete_drill(self):
        sb = self.sb
        rc, out = sb.run("selftest", "--remote")
        for item in ("0.1/0.6 created", "0.2 rm refused", "0.2/0.4 overwrite refused",
                     "0.2 overwrite without a precondition refused", "0.3 wrong MD5 refused",
                     "0.7 retention refused"):
            self.assertIn(item, out)
        (t,) = AO.read_jsonl(os.path.join(sb.sdir, "log", "test-objects.jsonl"))
        sb.run("audit", "--remote", "--include-test")
        url = f"gs://{BUCKET}/{t['object']}#{t['generation']}"
        sb.owner("storage", "rm", url)
        rc, out = sb.run("audit", "--remote", "--include-test", ok=False)
        self.assertIn(f"{t['object']}#{t['generation']} is not there", out)
        sb.owner("storage", "restore", url)
        rc, out = sb.run("audit", "--remote", "--include-test")
        self.assertIn(f"{t['object']}#{t['generation']} is there", out)
        rc, out = sb.run("gc-report")
        self.assertIn("wave-0 test object", out)

    def test_wrapper_and_volume_checks(self):
        r = subprocess.run([WRAPPER, "--version"], capture_output=True)
        self.assertEqual(r.stdout.decode().strip(), AO.TOOL_ID)
        sb = self.sb
        with open(sb.cfg_path) as f:
            text = f.read()
        with open(sb.cfg_path, "w") as f:
            f.write(text.replace(volume_uuid(), "00000000-0000-0000-0000-000000000000"))
        rc, out = sb.run("status", ok=False)
        self.assertIn("has UUID", out)
        os.unlink(sb.link)
        os.symlink(sb.S, sb.link)
        rc, out = sb.run("status", ok=False)
        self.assertIn("points to", out)


if __name__ == "__main__":
    unittest.main()
