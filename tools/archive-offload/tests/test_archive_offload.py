"""Tests for archive-offload: synthetic batches only, a fake gcloud (fake_gcloud.py) and a
fake heavy.sh, age keys generated in the test's own temporary directory.

Run from tools/archive-offload/ through the lock (README.md, Tests):

    TMPDIR=<short directory on the Repository volume> \\
      heavy.sh python3 -I -m unittest discover -s tests -v
"""

import base64
import contextlib
import gc
import gzip
import hashlib
import importlib.util
import io
import json
import os
import shutil
import signal
import stat
import subprocess
import sys
import tarfile
import tempfile
import time
import unittest
import warnings
from unittest import mock

HERE = os.path.dirname(os.path.abspath(__file__))
TOOL_DIR = os.path.dirname(HERE)
SCRIPT = os.path.join(TOOL_DIR, "archive-offload.py")
WRAPPER = os.path.join(TOOL_DIR, "archive-offload")
FAKE_GCLOUD = os.path.join(HERE, "fake_gcloud.py")
BUCKET = "test-bucket"
SA = "repo-archive-offload@test-project.iam.gserviceaccount.com"
READER_ROLE = "projects/test-project/roles/archiveOffloadBucketReader"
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

    def __init__(self, testcase, root_via_link=False, **cfg_over):
        self.tc = testcase
        # repository_root through the link, as ~/Documents/Repository is on the Mac (DD-327)
        self.root_via_link = root_via_link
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
# fake heavy.sh: options, then the command; --status prints {self.S}/heavy-status.json;
# heavy-lanes.log gets the lane and the command of each call
lane=normal
while [ $# -gt 0 ]; do
  case "$1" in
    --short) lane=short; shift ;;
    --normal|--low|--front) shift ;;
    --tag|--need) shift 2 ;;
    --status) cat {self.S}/heavy-status.json 2>/dev/null || echo '{{"slots":[]}}'; exit 0 ;;
    --version) echo 'heavy.sh 2.0.1'; exit 0 ;;
    --) shift; break ;;
    *) break ;;
  esac
done
echo "$*" >> {self.S}/heavy-calls.log
echo "$lane $*" >> {self.S}/heavy-lanes.log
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
                 min_age_days=0, crc32c="true", deep_sample_parts=3, short_max_files=50000,
                 retention_field="", restore_heavy_gib=1, unfetched_repos="[]")
        o.update(self.cfg_over)
        text = f"""schema = 1
[paths]
repository_root = "{self.link if self.root_via_link else self.repo}"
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
retention_field = "{o['retention_field']}"
bucket_iam = [
  {{ role = "roles/storage.legacyBucketOwner", members = ["projectOwner:test-project"] }},
  {{ role = "roles/storage.objectCreator", members = ["serviceAccount:{SA}"] }},
  {{ role = "roles/storage.objectViewer", members = ["serviceAccount:{SA}"] }},
  {{ role = "{READER_ROLE}", members = ["serviceAccount:{SA}"] }},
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
restore_heavy_gib = {o['restore_heavy_gib']}
restore_confirm_gib = 5
retrieval_usd_per_gib = 0.17
deep_sample_parts = {o['deep_sample_parts']}
upload_tries = 3
upload_timeout_s = 600
fsync_every = 2
crc32c = {o['crc32c']}
crc32c_probe_mib = 1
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
unfetched_repos = {o['unfetched_repos']}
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
        self.write_iam()

    def write_iam(self, reader=True, extra=(), reader_permissions=AO.READER_PERMISSIONS,
                  drop=()):
        """The bucket policy (the service account's rights in the fake gcloud) and the custom
        reader role's permissions (OD-D476); drop leaves out predefined roles' bindings."""
        bindings = [
            {"role": "roles/storage.legacyBucketOwner", "members": ["projectOwner:test-project"]},
            {"role": "roles/storage.objectCreator", "members": [f"serviceAccount:{SA}"]},
            {"role": "roles/storage.objectViewer", "members": [f"serviceAccount:{SA}"]}]
        bindings = [b for b in bindings if b["role"] not in drop]
        if reader:
            bindings.append({"role": READER_ROLE, "members": [f"serviceAccount:{SA}"]})
        bindings += list(extra)
        with open(os.path.join(self.gcs, "iam.json"), "w") as f:
            json.dump({"bindings": bindings}, f)
        with open(os.path.join(self.gcs, "roles.json"), "w") as f:
            json.dump({READER_ROLE: list(reader_permissions)}, f)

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

    def lanes(self, step):
        """The heavy.sh lane of each run of an inner step, in order."""
        try:
            with open(os.path.join(self.S, "heavy-lanes.log")) as f:
                rows = [ln.split(" ", 1) for ln in f.read().splitlines()]
        except FileNotFoundError:
            return []
        return [lane for lane, cmd in rows if f" {step} " in cmd]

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

    # -- restored objects (regen)
    def live_generation(self, obj):
        live = [o["generation"] for o in self.objects() if o["name"] == obj and o["live"]]
        return live[0] if live else None

    def delete_and_restore(self, obj, gen):
        """The owner deletes obj#gen and restores it; it comes back with a new generation."""
        url = f"gs://{BUCKET}/{obj}#{gen}"
        for args in (("storage", "rm", url), ("storage", "restore", url)):
            r = self.owner(*args)
            self.tc.assertEqual(r.returncode, 0, r.stderr)
        new = self.live_generation(obj)
        self.tc.assertNotIn(new, (None, gen))
        return new

    def generations(self):
        return AO.read_jsonl(os.path.join(self.sdir, "log", "generations.jsonl"))

    def stub_generations(self, name=BATCH):
        return [(e["object"], e["old"], e["new"]) for e in
                AO.read_jsonl(os.path.join(self.batch_dir(name), "offload", "events.jsonl"))
                if e.get("event") == "generation"]

    def gen_question(self):
        d = os.path.join(self.sdir, "questions")
        return max((os.path.join(d, n) for n in os.listdir(d) if "-generation-" in n),
                   key=lambda p: os.stat(p).st_mtime_ns)

    def gen_approval(self, tamper=None):
        """The owner's answer to the latest regen question (its approval_template)."""
        with open(self.gen_question()) as f:
            block = json.load(f)["approval_template"]
        if tamper:
            tamper(block)
        doc = {"answer_id": "test-gen", "number": ["OD-DTEST2"],
               "answered_before": AO.now_iso(), "archive_offload": block}
        path = os.path.join(self.S, f"gen-approval-{time.time_ns()}.json")
        with open(path, "w") as f:
            json.dump(doc, f)
        return path


def xattr_touch(path):
    """Change only a file's ctime, as Finder or Spotlight metadata would (an extended
    attribute)."""
    subprocess.run(["/usr/bin/xattr", "-w", "org.casxi.test", str(time.time_ns()), path],
                   check=True)


class LsofHook:
    """Puts a wrapper in place of [programs.lsof] that, once armed, changes one file's mode and
    so its ctime (chmod u+x: a chmod to the mode the file already has may leave the ctime
    alone, and the files' mode depends on the umask) and then runs the real lsof. The freeze
    check runs lsof after its lstat pass and before the unlink loop, so the change lands
    between the freeze check and the unlink."""

    def __init__(self, sb, target):
        self.trig = os.path.join(sb.S, "touch-on-lsof")
        w = os.path.join(sb.bin, "lsof")
        with open(w, "w") as f:
            f.write(f"#!/bin/sh\nif [ -e '{self.trig}' ]; then rm -f '{self.trig}'; "
                    f"chmod u+x '{target}'; fi\nexec {which('lsof')} \"$@\"\n")
        os.chmod(w, 0o755)
        with open(sb.cfg_path) as f:
            text = f.read()
        old = f'[programs.lsof]\npath = "{which("lsof")}"'
        assert old in text
        with open(sb.cfg_path, "w") as f:
            f.write(text.replace(old, f'[programs.lsof]\npath = "{w}"'))

    def arm(self):
        open(self.trig, "w").close()


def tree(root):
    """rel -> (type, mode, sha256 | link text, mtime_ns), without reserved names and the
    parts' own lists."""
    out = {}
    for rel, name, st in AO.walk_tree(root):
        if AO.is_reserved(rel) or rel.split("/")[0] == AO.PARTS_DIR:
            continue
        mode = stat.S_IMODE(st.st_mode)
        if stat.S_ISDIR(st.st_mode):
            out[rel] = ("d", mode, None, st.st_mtime_ns)
        elif stat.S_ISLNK(st.st_mode):
            out[rel] = ("l", None, os.readlink(os.path.join(root, rel)), st.st_mtime_ns)
        else:
            with open(os.path.join(root, rel), "rb") as f:
                out[rel] = ("f", mode, sha(f.read()), st.st_mtime_ns)
    return out


def tree_diff(before, after, mtime_types=("f", "d", "l"), whole_seconds=False):
    """Missing and extra entries, content (type, mode, sha256, link text) and mtime."""
    out = {"missing": [], "extra": sorted(set(after) - set(before)), "content": [], "mtime": []}
    for rel, b in before.items():
        a = after.get(rel)
        if a is None:
            out["missing"].append(rel)
            continue
        if a[:3] != b[:3]:
            out["content"].append((rel, b[:3], a[:3]))
        if b[0] in mtime_types:
            bm, am = (b[3] // 10 ** 9, a[3] // 10 ** 9) if whole_seconds else (b[3], a[3])
            if bm != am:
                out["mtime"].append(rel)
    return out


class Base(unittest.TestCase):
    sandbox_options: dict = {}

    def setUp(self):
        self.sb = Sandbox(self, **self.sandbox_options)

    def tearDown(self):
        self.sb.cleanup()

    def partly_removed(self, rel="evidence/data/p3.bin"):
        """run --approval with rel's ctime changed between the freeze check and its unlink."""
        sb = self.sb
        sb.to_verified(deep="none")
        target = os.path.join(sb.batch_dir(), rel)
        LsofHook(sb, target).arm()
        rc, out = sb.run("run", "--approval", sb.approval(), ok=None)
        self.assertEqual(rc, 3, out)
        return target, out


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
        obj, old = part["object"], part["generation"]
        r = sb.owner("storage", "rm", f"gs://{BUCKET}/{obj}#{old}")
        self.assertEqual(r.returncode, 0, r.stderr)
        rc, out = sb.run("run", "--approval", sb.approval(), ok=False)
        self.assertIn("is not there", out)
        self.assertEqual(sb.state()["state"], "verified")
        self.assertFalse(os.path.exists(os.path.join(sb.batch_dir(), "OFFLOADED.md")))
        # the owner restores it within the soft-delete period: it comes back with a new
        # generation (wave 0, item 0.13), which nothing follows until regen maps it
        r = sb.owner("storage", "restore", f"gs://{BUCKET}/{obj}#{old}")
        self.assertEqual(r.returncode, 0, r.stderr)
        new = sb.live_generation(obj)
        self.assertNotIn(new, (None, old))
        rc, out = sb.run("run", "--approval", sb.approval(), ok=False)
        self.assertIn(f"live generation {new}", out)
        self.assertIn(f"regen --object {obj} --old {old}", out)
        # the batch is verified, its removal not done: regen checks, writes the question and
        # records nothing until the owner approves (OD-D499)
        rc, out = sb.run("regen", "--object", obj, "--old", old, ok=None)
        self.assertEqual(rc, 3, out)
        self.assertEqual(sb.generations(), [])
        sb.run("regen", "--object", obj, "--old", old, "--approval", sb.gen_approval())
        (line,) = sb.generations()
        self.assertEqual((line["old"], line["new"], line["sha256"]), (old, new, part["sha256"]))
        self.assertEqual(line["approval"]["number"], ["OD-DTEST2"])
        sb.run("run", "--approval", sb.approval())
        st = sb.state()
        self.assertEqual(st["state"], "offloaded")
        # the recorded generation stays the identity: the part is in the deletion set
        self.assertEqual(st["parts"][-1]["generation"], old)
        d = next(x for x in st["approval"]["describe"] if x["object"] == obj)
        self.assertEqual((d["generation"], d["live_generation"]), (old, new))
        plan, entries = AO.load_plan(sb.cfg(), st)
        deleted = AO.read_jsonl(os.path.join(sb.batch_dir(), "offload/deleted.jsonl"))
        self.assertEqual({x["p"] for x in deleted},
                         {e["p"] for e in entries if e["t"] == "f" and not e["keep"]})
        # the stub, written after the mapping, lists it too (OD-D500)
        self.assertEqual(sb.stub_generations(), [(obj, old, new)])
        sb.run("audit", "--remote")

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

    def test_file_changed_between_freeze_check_and_unlink_is_kept(self):
        sb = self.sb
        target, out = self.partly_removed()
        root = sb.batch_dir()
        self.assertTrue(os.path.exists(target), out)
        deleted = {d["p"] for d in AO.read_jsonl(os.path.join(root, "offload/deleted.jsonl"))}
        self.assertNotIn("evidence/data/p3.bin", deleted)
        self.assertIn("evidence/data/p1.bin", deleted)
        self.assertFalse(os.path.lexists(os.path.join(root, "evidence/data/p1.bin")))
        st = sb.state()
        self.assertEqual(st["state"], "stubbed", out)
        self.assertEqual(st["removal_partial"]["skipped_paths"], ["evidence/data/p3.bin"])

    def test_link_in_place_of_the_batch_directory_is_not_planned(self):
        sb = self.sb
        real = sb.make_batch()
        sb.standard_citations()
        # the batch name is a link to a directory outside the archives (here: a worktree)
        other = os.path.join(sb.repo, "projects/calculator/worktrees/koine/live")
        os.makedirs(os.path.dirname(other))
        os.rename(real, other)
        os.symlink(other, real)
        rc, out = sb.run("plan", "--batch", KEY, ok=None)
        self.assertIn("a link is not a batch", out)
        self.assertFalse(os.path.exists(os.path.join(sb.sdir, "state", AO.keyfs(KEY) + ".json")))
        with self.assertRaises(AO.Fail):
            AO.batch_real(sb.cfg(), KEY)
        rc, out = sb.run("plan", "--all")
        self.assertNotIn(KEY, out)
        self.assertTrue(os.path.exists(os.path.join(other, "evidence/data/p1.bin")))

    def test_payload_directory_swapped_for_a_link_to_a_copy_before_removal(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        d = os.path.join(sb.batch_dir(), "evidence/data")
        copy = os.path.join(sb.S, "outside3", "data")
        shutil.copytree(d, copy, symlinks=True)
        moved = os.path.join(sb.S, "moved-data")
        os.rename(d, moved)
        os.symlink(copy, d)
        rc, out = sb.run("run", "--batch", KEY, ok=None)
        self.assertNotEqual(rc, 0, out)
        self.assertEqual(sorted(os.listdir(copy)), sorted(os.listdir(moved)))

    def test_hardlinks_made_after_the_plan_stop_removal(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        root = sb.batch_dir()
        os.link(os.path.join(root, "evidence/data/p1.bin"), os.path.join(sb.S, "hard-p1.bin"))
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("evidence/data/p1.bin: lstat differs", out)
        os.unlink(os.path.join(sb.S, "hard-p1.bin"))
        os.link(os.path.join(root, "evidence/data/p2.bin"),
                os.path.join(root, "evidence/p2-hard.bin"))
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("new entry", out)
        self.assertTrue(os.path.exists(os.path.join(root, "evidence/data/p2.bin")))

    def test_ctime_changed_after_the_stub_is_hashed_again_and_removed(self):
        """Between --until stub and the removal (the canary's review) only the ctime of a
        payload file changes: the freeze check hashes it again and it is removed."""
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        target = os.path.join(sb.batch_dir(), "evidence/data/p3.bin")
        xattr_touch(target)
        sb.run("run", "--batch", KEY)
        st = sb.state()
        self.assertEqual(st["state"], "offloaded")
        self.assertEqual(st["removal"]["rechecked"], 1)
        self.assertFalse(os.path.lexists(target))
        (line,) = [d for d in AO.read_jsonl(os.path.join(sb.batch_dir(), "offload/deleted.jsonl"))
                   if d["p"] == "evidence/data/p3.bin"]
        self.assertNotIn("recovered", line)
        self.assertNotIn("moved_out", line)

    def test_new_content_after_the_stub_stops_and_the_way_on_works(self):
        """New content after the stub, before any removal: the run stops; moving the file out
        and pinning its path, as the message says, lets the removal go on."""
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        rel = "evidence/data/p3.bin"
        target = os.path.join(sb.batch_dir(), rel)
        with open(target, "r+b") as f:
            f.write(b"new content")
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn(f"{rel}: lstat differs from the index and it was hashed again: its "
                      "content differs from the index", out)
        self.assertIn("move it out of the batch and 'pin' this path", out)
        self.assertTrue(os.path.exists(target))
        self.assertEqual(sb.state()["state"], "stubbed")
        kept = os.path.join(sb.S, "kept-p3.bin")
        os.rename(target, kept)
        sb.run("pin", f"archives/disk-cleanup/{BATCH}/{rel}")
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "offloaded")
        with open(target, "rb") as f:
            self.assertEqual(f.read(), sb.files[rel])
        with open(kept, "rb") as f:
            self.assertTrue(f.read().startswith(b"new content"))


class TestPartialRemoval(Base):
    """A removal that kept a changed file (design 10.1: Spotlight may touch a file's ctime):
    the batch stays stubbed and its attempt approved and protected."""

    def removed_part(self):
        st = self.sb.state()
        plan, entries = AO.load_plan(self.sb.cfg(), st)
        n = next(e["part"] for e in entries if e["p"] == "evidence/data/p1.bin")
        return st["parts"][n]

    def test_audit_remote_still_checks_the_batch(self):
        sb = self.sb
        self.partly_removed()
        part = self.removed_part()
        sb.run("audit", "--remote")
        r = sb.owner("storage", "rm", f"gs://{BUCKET}/{part['object']}#{part['generation']}")
        self.assertEqual(r.returncode, 0, r.stderr)
        rc, out = sb.run("audit", "--remote", ok=False)
        self.assertIn(part["object"], out)

    def test_plan_is_refused_and_gc_report_keeps_the_objects(self):
        sb = self.sb
        self.partly_removed()
        history = sb.state().get("history", [])
        rc, out = sb.run("plan", "--batch", KEY, ok=None)
        self.assertIn("not planned again", out)
        self.assertEqual(sb.state().get("history", []), history)
        rc, out = sb.run("gc-report")
        self.assertNotIn("gcloud storage rm", out)
        d = os.path.join(sb.S, "d1")
        sb.run("restore", "--batch", KEY, "--path", "evidence/data/p1.bin", "--dest", d)
        with open(os.path.join(d, BATCH, "evidence/data/p1.bin"), "rb") as f:
            self.assertEqual(f.read(), sb.files["evidence/data/p1.bin"])

    def test_run_again_removes_a_kept_file_whose_content_is_unchanged(self):
        sb = self.sb
        target, _ = self.partly_removed()
        sb.run("run", "--batch", KEY)
        st = sb.state()
        self.assertEqual(st["state"], "offloaded")
        self.assertNotIn("removal_partial", st)
        self.assertEqual(st["removal"]["rechecked"], 1)
        self.assertFalse(os.path.lexists(target))
        deleted = AO.read_jsonl(os.path.join(sb.batch_dir(), "offload/deleted.jsonl"))
        self.assertIn("evidence/data/p3.bin", {d["p"] for d in deleted})
        sb.run("audit", "--remote")
        d = os.path.join(sb.S, "d3")
        sb.run("restore", "--batch", KEY, "--path", "evidence/data/p3.bin", "--dest", d)
        with open(os.path.join(d, BATCH, "evidence/data/p3.bin"), "rb") as f:
            self.assertEqual(f.read(), sb.files["evidence/data/p3.bin"])

    def test_a_kept_file_with_new_content_stops_until_moved_out(self):
        sb = self.sb
        target, _ = self.partly_removed()
        with open(target, "r+b") as f:
            f.write(b"new content")
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("evidence/data/p3.bin: changed after the removal started", out)
        self.assertIn("move it out of the batch", out)
        self.assertTrue(os.path.exists(target))
        self.assertEqual(sb.state()["state"], "stubbed")
        kept = os.path.join(sb.S, "kept-p3.bin")
        os.rename(target, kept)
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "offloaded")
        with open(kept, "rb") as f:
            self.assertTrue(f.read().startswith(b"new content"))

    def test_change_after_approval_keeps_the_attempt(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "approve")
        self.assertEqual(sb.state()["state"], "approved")
        root = sb.batch_dir()
        aside = os.path.join(sb.S, "aside")
        os.rename(root, aside)
        os.mkdir(root)
        rc, out = sb.run("run", "--batch", KEY, ok=None)
        self.assertEqual(rc, 3, out)
        st = sb.state()
        self.assertEqual(st["state"], "approved", out)
        self.assertIn("attempt", st)
        rc, out = sb.run("gc-report")
        self.assertNotIn("gcloud storage rm", out)
        os.rmdir(root)
        os.rename(aside, root)
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "offloaded")

    def test_a_kept_file_moved_out_by_hand_is_logged_as_moved_out(self):
        sb = self.sb
        target, _ = self.partly_removed()
        with open(target, "r+b") as f:
            f.write(b"new content")
        sb.run("run", "--batch", KEY, ok=False)
        os.rename(target, os.path.join(sb.S, "kept-p3.bin"))
        sb.run("run", "--batch", KEY)
        st = sb.state()
        self.assertEqual(st["state"], "offloaded")
        self.assertEqual((st["removal"]["moved_out"], st["removal"]["recovered"]), (1, 0))
        (line,) = [d for d in AO.read_jsonl(os.path.join(sb.batch_dir(), "offload/deleted.jsonl"))
                   if d["p"] == "evidence/data/p3.bin"]
        self.assertIs(line.get("moved_out"), True)
        self.assertNotIn("recovered", line)

    def test_a_kept_file_unlinked_before_a_crash_is_logged_as_recovered(self):
        """The contrast: a later run removes the kept file and crashes before its log line;
        the next run logs it as recovered, not as moved out."""
        sb = self.sb
        target, _ = self.partly_removed()
        cfg = sb.cfg()
        AO.preflight(cfg)
        st = AO.load_state(cfg, KEY)
        real_unlink = os.unlink

        def crashing_unlink(path, *a, dir_fd=None):
            real_unlink(path, *a, dir_fd=dir_fd)
            if dir_fd is not None:
                raise SystemExit("simulated crash after unlink, before the log line")

        with mock.patch.object(AO.os, "unlink", crashing_unlink):
            with self.assertRaises(SystemExit):
                AO.remove_payload(cfg, st)
        self.assertFalse(os.path.lexists(target))
        sb.run("run", "--batch", KEY)
        st = sb.state()
        self.assertEqual(st["state"], "offloaded")
        self.assertEqual((st["removal"]["moved_out"], st["removal"]["recovered"]), (0, 1))
        (line,) = [d for d in AO.read_jsonl(os.path.join(sb.batch_dir(), "offload/deleted.jsonl"))
                   if d["p"] == "evidence/data/p3.bin"]
        self.assertIs(line.get("recovered"), True)
        self.assertNotIn("moved_out", line)

    def interrupted_then_changed(self):
        """A removal interrupted before its second unlink, without skipping a file (no
        removal_partial); p4.bin, still there, then gets new content, and the next run stops
        on it and names it in its freeze-check-failed event."""
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        cfg = sb.cfg()
        AO.preflight(cfg)
        st = AO.load_state(cfg, KEY)
        real_unlink = os.unlink
        n = {"c": 0}

        def interrupted_unlink(path, *a, dir_fd=None):
            if dir_fd is not None:
                n["c"] += 1
                if n["c"] == 2:
                    raise SystemExit("simulated interruption before the second unlink")
            real_unlink(path, *a, dir_fd=dir_fd)

        with mock.patch.object(AO.os, "unlink", interrupted_unlink):
            with self.assertRaises(SystemExit):
                AO.remove_payload(cfg, st)
        target = os.path.join(sb.batch_dir(), "evidence/data/p4.bin")
        self.assertTrue(os.path.exists(target))
        self.assertNotIn("removal_partial", sb.state())
        with open(target, "r+b") as f:
            f.write(b"new content")
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("evidence/data/p4.bin: changed after the removal started", out)
        self.assertIn("move it out of the batch, then run again", out)
        (failed,) = [e for e in AO.read_jsonl(os.path.join(sb.batch_dir(), "offload/events.jsonl"))
                     if e.get("event") == "freeze-check-failed"]
        self.assertEqual(failed["changed_paths"], ["evidence/data/p4.bin"])
        return target

    def test_a_file_moved_out_after_an_interrupted_removal_is_logged_as_moved_out(self):
        """Check 2's Q7 (DD-316, W1): the file the freeze check named after an interrupted
        removal, moved out as told, is logged moved_out, before the run removes anything."""
        sb = self.sb
        target = self.interrupted_then_changed()
        os.rename(target, os.path.join(sb.S, "kept-p4.bin"))
        sb.run("run", "--batch", KEY)
        st = sb.state()
        self.assertEqual(st["state"], "offloaded")
        self.assertEqual((st["removal"]["moved_out"], st["removal"]["recovered"]), (1, 0))
        log = AO.read_jsonl(os.path.join(sb.batch_dir(), "offload/deleted.jsonl"))
        (i,) = [i for i, d in enumerate(log) if d["p"] == "evidence/data/p4.bin"]
        self.assertEqual(i, 1)  # after the interrupted removal's one line, before this run's
        self.assertIs(log[i].get("moved_out"), True)
        self.assertNotIn("recovered", log[i])

    def test_a_named_file_put_back_and_unlinked_before_a_crash_is_logged_as_recovered(self):
        """The contrast: the named file is put back as it was, a later removal starts, unlinks
        it and crashes before its log line; the next run logs it as recovered, since a removal
        has started after the freeze check that named it."""
        sb = self.sb
        target = self.interrupted_then_changed()
        with open(target, "r+b") as f:
            f.write(sb.files["evidence/data/p4.bin"][:len(b"new content")])
        cfg = sb.cfg()
        AO.preflight(cfg)
        st = AO.load_state(cfg, KEY)
        real_unlink = os.unlink

        def crashing_unlink(path, *a, dir_fd=None):
            real_unlink(path, *a, dir_fd=dir_fd)
            if dir_fd is not None and path == "p4.bin":
                raise SystemExit("simulated crash after unlink, before the log line")

        with mock.patch.object(AO.os, "unlink", crashing_unlink):
            with self.assertRaises(SystemExit):
                AO.remove_payload(cfg, st)
        self.assertFalse(os.path.lexists(target))
        sb.run("run", "--batch", KEY)
        st = sb.state()
        self.assertEqual(st["state"], "offloaded")
        self.assertEqual((st["removal"]["moved_out"], st["removal"]["recovered"]), (0, 1))
        (line,) = [d for d in AO.read_jsonl(os.path.join(sb.batch_dir(), "offload/deleted.jsonl"))
                   if d["p"] == "evidence/data/p4.bin"]
        self.assertIs(line.get("recovered"), True)
        self.assertNotIn("moved_out", line)

    def test_audit_remote_checks_the_receipt_object_without_the_state_file(self):
        """The receipt names every object but itself; the stub's log names the receipt object
        (DD-316, W2). audit --remote counts it once with the state file and still checks it
        without one."""
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval())
        st = sb.state()
        rc = st["receipt"]
        events = os.path.join(sb.batch_dir(), "offload/events.jsonl")
        (stubbed,) = [e for e in AO.read_jsonl(events) if e.get("event") == "stubbed"]
        self.assertEqual(stubbed["receipt"],
                         {k: rc[k] for k in ("object", "generation", "sha256", "md5_b64")})
        meta = [m for m in AO.read_jsonl(os.path.join(sb.sdir, "log", "meta-objects.jsonl"))
                if m.get("generation")]
        summary = f"audit --remote: {len(AO.attempt_objects(st)) + len(meta)} objects, 0 problems"
        rc_, out = sb.run("audit", "--remote")
        self.assertIn(summary, out)
        os.unlink(os.path.join(sb.sdir, "state", AO.keyfs(KEY) + ".json"))
        rc_, out = sb.run("audit", "--remote")
        self.assertIn(summary, out)
        r = sb.owner("storage", "rm", f"gs://{BUCKET}/{rc['object']}#{rc['generation']}")
        self.assertEqual(r.returncode, 0, r.stderr)
        rc_, out = sb.run("audit", "--remote", ok=False)
        self.assertIn(f"{KEY}: {rc['object']}#{rc['generation']} is not there", out)
        # a stub whose log no longer names it says so rather than passing over it
        lines = AO.read_jsonl(events)
        for e in lines:
            e.pop("receipt", None)
        with open(events, "w") as f:
            f.write("".join(json.dumps(e) + "\n" for e in lines))
        rc_, out = sb.run("audit", "--remote", ok=False)
        self.assertIn(f"{KEY}: neither offload/events.jsonl nor a state file names the receipt "
                      "object", out)

    def test_audit_remote_checks_a_stub_whose_state_lost_the_approval(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval())
        st = sb.state()
        part = self.removed_part()
        st.setdefault("history", []).append({
            "attempt": st["attempt"], "status": "abandoned",
            "objects": [{"object": o["object"], "generation": o["generation"],
                         "sha256": o["sha256"]} for o in AO.attempt_objects(st)]})
        st["state"] = "held"
        sb.save_state(st)
        rc, out = sb.run("audit", "--remote")
        r = sb.owner("storage", "rm", f"gs://{BUCKET}/{part['object']}#{part['generation']}")
        self.assertEqual(r.returncode, 0, r.stderr)
        rc, out = sb.run("audit", "--remote", ok=False)
        self.assertIn(f"{part['object']}#{part['generation']} is not there", out)

    def test_a_stub_is_never_planned_again_nor_listed_whatever_the_state_says(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval())
        st = sb.state()
        # a state file that lost the approval: held, the attempt closed as abandoned
        st.setdefault("history", []).append({
            "attempt": st["attempt"], "status": "abandoned",
            "objects": [{"object": o["object"], "generation": o["generation"],
                         "sha256": o["sha256"]} for o in AO.attempt_objects(st)]})
        st["state"] = "held"
        sb.save_state(st)
        rc, out = sb.run("gc-report")
        self.assertNotIn("gcloud storage rm", out)
        rc, out = sb.run("plan", "--batch", KEY, ok=None)
        self.assertIn("stub written; not planned again", out)
        self.assertEqual(sb.state()["state"], "held")


class TestKeysAtRemoval(Base):
    def new_working_identity(self):
        sb = self.sb
        os.unlink(sb.identity)
        subprocess.run([which("age-keygen"), "-o", sb.identity], check=True,
                       capture_output=True)
        os.chmod(sb.identity, 0o600)

    def test_recipients_rotated_after_packing_stop_the_approval(self):
        sb = self.sb
        sb.to_verified(deep="none")
        # the working identity is replaced; recipients.txt and site.toml are rewritten for the
        # new key and the same breakglass key
        self.new_working_identity()
        pubs = [subprocess.run([which("age-keygen"), "-y", p], check=True,
                               capture_output=True).stdout.decode().strip()
                for p in (sb.identity, sb.breakglass)]
        with open(sb.recipients, "w") as f:
            f.write("\n".join(pubs) + "\n")
        with open(sb.recipients, "rb") as f:
            rsha = sha(f.read())
        with open(os.path.join(sb.sdir, "site.toml"), "w") as f:
            f.write(f'recipients_sha256 = "{rsha}"\n')
        rc, out = sb.run("run", "--approval", sb.approval(), ok=False)
        self.assertIn("recipients.txt changed since the attempt was packed", out)
        self.assertEqual(sb.state()["state"], "verified")
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))

    def test_working_identity_lost_after_the_stub_stops_removal(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        self.new_working_identity()
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("freeze check failed", out)
        self.assertIn("does not open the attempt's manifest", out)
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))


class TestWayOnAfterTheApproval(Base):
    """After the approval plan refuses the batch: every message names a way on that works."""

    def test_batch_replaced_after_the_approval_says_put_it_back(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "approve")
        root = sb.batch_dir()
        aside = os.path.join(sb.S, "aside")
        os.rename(root, aside)
        os.mkdir(root)
        rc, out = sb.run("run", "--batch", KEY, ok=None)
        self.assertEqual(rc, 3, out)
        self.assertIn("the attempt stays approved and protected (plan refuses the batch): put "
                      "the batch back as it was, then run again", out)
        self.assertNotIn("plan again", out)
        rc, out = sb.run("plan", "--batch", KEY, ok=None)
        self.assertIn("approved; not planned again ('run' continues the approved attempt", out)
        rc, out = sb.run("pin", f"archives/disk-cleanup/{BATCH}/evidence/data/p1.bin", ok=False)
        self.assertIn("'run' writes it first", out)
        self.assertEqual(sb.state()["state"], "approved")
        os.rmdir(root)
        os.rename(aside, root)
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "offloaded")

    def test_keys_rotated_after_the_stub_say_put_them_back(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        site = os.path.join(sb.sdir, "site.toml")
        saved = {}
        for p in (sb.recipients, site, sb.identity):
            with open(p, "rb") as f:
                saved[p] = f.read()
        os.unlink(sb.identity)
        subprocess.run([which("age-keygen"), "-o", sb.identity], check=True, capture_output=True)
        pubs = [subprocess.run([which("age-keygen"), "-y", p], check=True,
                               capture_output=True).stdout.decode().strip()
                for p in (sb.identity, sb.breakglass)]
        with open(sb.recipients, "w") as f:
            f.write("\n".join(pubs) + "\n")
        with open(sb.recipients, "rb") as f:
            rsha = sha(f.read())
        with open(site, "w") as f:
            f.write(f'recipients_sha256 = "{rsha}"\n')
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("Put back the recipients.txt and site.toml the attempt was packed with, "
                      "and its working identity, then run again", out)
        self.assertNotIn("Plan again", out)
        rc, out = sb.run("plan", "--batch", KEY, ok=None)
        self.assertIn("stubbed; not planned again ('pin' keeps a file", out)
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))
        for p, data in saved.items():
            with open(p, "wb") as f:
                f.write(data)
        os.chmod(sb.identity, 0o600)
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "offloaded")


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


class TestCitationsLane(Base):
    """DD-399: plan runs the citation scan on heavy.sh --short only when the scan's size is
    within limits.short_max_files and limits.plan_short_max_gib, otherwise on a normal slot."""

    def plan(self):
        sb = self.sb
        sb.make_batch()
        sb.standard_citations()
        rc, out = sb.run("plan", "--batch", KEY)
        return sb.lanes("_citations"), out

    def test_within_the_limits_short(self):
        # notes.md under the artifacts, the koine repository's two files; nothing in memory
        lanes, out = self.plan()
        self.assertEqual(lanes, ["short"], out)
        self.assertIn("citation scan: 3 files", out)

    def test_over_the_limits_normal(self):
        sb = self.sb
        sb.cfg_over["short_max_files"] = 1
        sb.write_config()
        lanes, out = self.plan()
        self.assertEqual(lanes, ["normal"], out)
        self.assertIn("citation scan: over 1 files", out)
        # counting stops at the first file over a limit (here the bytes)
        self.assertEqual(AO.citation_scan_size(sb.cfg(), 10**6, 1)[0], 1)

    def test_size_not_read_normal(self):
        # a repository without origin/main: what the scan's fetch brings is not known
        sb = self.sb
        fresh = os.path.join(sb.repo, "projects/calculator/repos/fresh")
        subprocess.run([which("git"), "init", "-q", fresh], check=True)
        lanes, out = self.plan()
        self.assertEqual(lanes, ["normal"], out)
        self.assertIn("size not read (projects/calculator/repos/fresh has no origin/main", out)

    def test_counting_past_its_budget(self):
        # the walk itself checks the budget: with no repository to count, the clock passes
        # the deadline right after the first file the walk counts (notes.md)
        sb = self.sb
        sb.cite("A note.")
        cfg = sb.cfg()
        cfg.C["repo_globs"] = []
        with mock.patch.object(AO.time, "monotonic", side_effect=[0.0, 100.0]) as clock, \
                self.assertRaisesRegex(AO.SizeUnknown, "not counted within 60 s"):
            AO.citation_scan_size(cfg, 10**6, 1 << 40, budget_s=60)
        self.assertEqual(clock.call_count, 2)


class TestScanLanes(Base):
    """DD-401: the other two callers of the citation scan. The removal step scans again in its
    freeze check, so its lane follows the scan's size too; audit --citations scans in an inner
    step through heavy.sh, never in the top-level process."""

    def scan_over_the_limit(self):
        """The scan reads more files than limits.short_max_files; the payload has fewer."""
        sb = self.sb
        for i in range(40):
            sb.cite("A note.", f"n{i}.md")
        sb.cfg_over["short_max_files"] = 30
        sb.write_config()

    def test_removal_takes_the_scan_s_lane(self):
        sb = self.sb
        sb.to_verified(deep="none")
        appr = sb.approval()
        self.scan_over_the_limit()
        rc, out = sb.run("run", "--approval", appr)
        self.assertEqual(sb.state()["state"], "offloaded")
        self.assertLess(sb.state()["removal"]["files"], 30)
        self.assertEqual(sb.lanes("_remove"), ["normal"], out)
        self.assertIn("citation scan: over 30 files", out)

    def test_removal_within_the_limits_short(self):
        sb = self.sb
        sb.to_verified(deep="none")
        rc, out = sb.run("run", "--approval", sb.approval())
        self.assertEqual(sb.lanes("_remove"), ["short"], out)

    def test_audit_citations_scans_through_heavy(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval())
        before = len(sb.lanes("_citations"))
        rc, out = sb.run("audit", "--citations")
        self.assertEqual(sb.lanes("_citations")[before:], ["short"], out)
        self.scan_over_the_limit()
        sb.cite(f"Late: archives/disk-cleanup/{BATCH}/evidence/data/p4.bin", "late.md")
        rc, out = sb.run("audit", "--citations", ok=False)
        self.assertEqual(sb.lanes("_citations")[before:], ["short", "normal"], out)
        self.assertIn("evidence/data/p4.bin\tcloud only, not in cited_but_offloaded", out)
        # heavy.sh does not run the scan: nothing is judged and nothing is logged as an audit
        log = os.path.join(sb.sdir, "log", "audit.jsonl")
        done = len(AO.read_jsonl(log))
        with open(os.path.join(sb.S, "heavy-not-run"), "w"):
            pass
        rc, out = sb.run("audit", "--citations", ok=False)
        self.assertIn("heavy.sh did not run '_citations'", out)
        self.assertEqual(len(AO.read_jsonl(log)), done)


class TestCitationScan(Base):
    """What the scan reads of a file (DD-402) and what counts as the citing line (DD-526)."""

    CITED = f"archives/disk-cleanup/{BATCH}/cited/report.json"

    def note(self, name, data):
        p = os.path.join(self.sb.notes, name)
        with open(p, "wb") as f:
            f.write(data)
        return p

    def scan(self):
        cfg = self.sb.cfg()
        cfg.C["repo_globs"] = []
        cfg.C["k4_repos"] = []
        return AO.CitationScan(cfg, [KEY], {KEY: ["feature-branch-x"]}).run()["batches"][KEY]

    def test_a_binary_is_read_to_its_first_8_kib_and_text_whole(self):
        cite = f"see {self.CITED}\n".encode()
        binary = self.note("a.bin", b"\x7fELF\x00" + b"x" * (3 << 20) + cite)
        # by the rule only the first 8 KiB decide: this one is text, cited after 2 MiB
        late_nul = self.note("b.txt", b"y" * 8192 + b"\x00" + b"y\n" * (1 << 20) + cite)
        small = self.note("c.txt", cite)
        read = {}
        real = os.read

        def counting(fd, n):
            b = real(fd, n)
            ino = os.fstat(fd).st_ino
            read[ino] = read.get(ino, 0) + len(b)
            return b

        with mock.patch.object(AO.os, "read", counting):
            got = self.scan()
        self.assertEqual(read[os.stat(binary).st_ino], 8192)
        for p in (late_nul, small):
            self.assertEqual(read[os.stat(p).st_ino], os.stat(p).st_size)
        self.assertEqual([c.rsplit("/", 1)[1] for c in got["citers"]], ["b.txt", "c.txt"])
        self.assertEqual(list(got["paths"]), ["cited/report.json"])

    def test_one_line_json_is_judged_by_its_decoded_lines(self):
        foreign, near = sha(b"another batch"), sha(b"beside the citation")
        text = json.dumps({"docs": [
            {"id": "a", "text": f"first\nsee {self.CITED} ({near})\nlast"},
            {"id": "b", "text": f"another record: {foreign}"},
            {"id": "c", "text": "worktree feature-branch-x\n" + foreign}]})
        self.assertNotIn("\n", text)
        self.note("search.json", text.encode() + b"\n")
        got = self.scan()
        self.assertEqual(list(got["line_shas"]), [near])
        # what the file cites is read from its text as before
        self.assertEqual(list(got["paths"]), ["cited/report.json"])
        self.assertIn(foreign, got["prefixes"])

    def line_shas(self, text, keys=(KEY,), names=None):
        """What one file with this text puts on the citing lines, per batch."""
        scan = AO.CitationScan(self.sb.cfg(), list(keys), names or {KEY: ["feature-branch-x"]})
        scan.scan_text("artifacts:f.json", text)
        return {k: sorted(scan.out[k]["line_shas"]) for k in keys}

    def test_what_a_citing_record_of_one_line_json_holds_counts(self):
        near, foreign = sha(b"near"), sha(b"foreign")
        path = self.CITED
        other = {"path": "elsewhere", "sha256": foreign, "more": [{"sha256": foreign}]}
        for name, record in (
                ("beside", {"path": path, "sha256": near}),
                ("path as the key", {path: near}),
                ("key of an object", {path: {"sha256": near, "size": 3}}),
                ("an object below", {"path": path, "digest": {"sha256": near}}),
                ("a list below", {"batch": path, "files": [{"name": "a", "sha256": near}]}),
                ("far below", {"batch": path, "a": [[{"b": {"c": [near]}}]]}),
                ("beside a text", {"text": f"see {path}\nnext line", "sha256": near}),
                ("a list below a text", {"text": f"see {path}\nnext", "files": [[near]]}),
                ("a text beside", {"path": path, "text": f"one\n{near}"}),
                ("a text below", {"path": path, "notes": [{"text": f"one\n{near}"}]}),
                ("above, a list", {"sha256": near, "paths": [path]}),
                ("above, an object", {"sha256": near, "file": {"path": path, "size": 3}}),
                ("above, as the key", {near: {"path": path}}),
                ("above, in a list", [[path], near]),
                ("far above", {"head": near, "a": [{"b": {"worktree": "feature-branch-x"}}]}),
                ("above a text", {"sha256": near, "notes": [{"text": f"see {path}\nnext"}]}),
                ("a command and its output", {"argv": ["shasum", path], "stdout": near + "\n"}),
                ("each ends in a newline", {"path": path + "\n", "sha256": near + "\n"}),
                ("not what is only beside it", {"sha256": near, "paths": [path],
                                                "other": {"sha256": foreign}, "more": [foreign],
                                                "text": f"one\n{foreign}"}),
                ("on a line of a text", {"text": f"{foreign}\n{path} {near}\n{foreign}"}),
                ("texts of other documents", {"a.md": f"see {path}\n{near} {path}",
                                              "b.md": f"one\n{foreign}"}),
                ("by worktree name", {"worktree": "feature-branch-x", "head": near})):
            with self.subTest(name):
                got = self.line_shas(json.dumps([other, record, other]))
                self.assertEqual(got[KEY], [near])

    def test_one_line_json_is_judged_for_each_batch(self):
        k2 = "calculator:disk-cleanup/20261028T070300Z"
        one, two, both = sha(b"1"), sha(b"2"), sha(b"3")
        got = self.line_shas(json.dumps([
            {"path": self.CITED, "sha256": one},
            {"path": "archives/disk-cleanup/20261028T070300Z/x", "sha256": two},
            {"worktree": "in-both-batches", "sha256": both}]), (KEY, k2),
            {KEY: ["in-both-batches"], k2: ["in-both-batches"]})
        self.assertEqual(got, {KEY: sorted([one, both]), k2: sorted([two, both])})

    def test_one_line_json_with_a_key_given_twice_keeps_both(self):
        one, two = sha(b"1"), sha(b"2")
        got = self.line_shas(f'[{{"path": "{self.CITED}", "sha256": "{one}", '
                             f'"sha256": "{two}"}}]')
        self.assertEqual(got[KEY], sorted([one, two]))

    def test_one_line_json_that_the_records_do_not_explain_is_one_line(self):
        near, far = sha(b"near"), sha(b"far")
        # as JSON writes it the character does not run on from the name; decoded it does
        text = json.dumps([{"t": f"feature-branch-x\u7684 {near}"}, {"t": far},
                           {"t": self.CITED}])
        self.assertIn("feature-branch-x\\u7684", text)
        self.assertEqual(self.line_shas(text)[KEY], [near])
        # cited in the text, by no decoded string: the whole line, as in 1.0.2
        text = f'[{{"t": "feature-branch-x\\u0041 {near}"}}, "{far}"]'
        self.assertEqual(json.loads(text)[1], far)
        self.assertEqual(self.line_shas(text)[KEY], sorted([near, far]))
        # nested deeper than the decoder follows
        deep = "[" * 200_000 + "]" * 200_000
        text = f'["{self.CITED}", ["{near}"], {deep}, "{far}"]'
        self.assertEqual(self.line_shas(text)[KEY], sorted([near, far]))

    def test_other_files_are_judged_by_their_own_lines(self):
        shas = [sha(str(i).encode()) for i in range(4)]
        # not JSON after all; JSON over several lines; one JSON record per line
        self.note("cut.json", f'{{"a": "{self.CITED}", "b": ["{shas[0]}"'.encode())
        self.note("two.json", f'{{"a": "{self.CITED}",\n"b": "{shas[1]}"}}'.encode())
        self.note("rows.jsonl", f'{{"a": "{self.CITED}", "b": {{"c": "{shas[2]}"}}}}\n'
                  f'{{"b": "{shas[3]}"}}\n'.encode())
        self.assertEqual(sorted(self.scan()["line_shas"]), sorted([shas[0], shas[2]]))

    def test_plan_is_not_held_by_a_generated_one_line_file(self):
        sb = self.sb
        sb.make_batch()
        sb.standard_citations()
        page = {"text": f"Evidence: {self.CITED}\nnext line"}
        self.note("search.json", json.dumps([page, {"text": sha(b"foreign")}]).encode())
        sb.run("plan", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "planned", sb.state()["reasons"])
        for record in (dict(page, sha256=sha(b"gone")), {self.CITED: {"sha256": sha(b"gone")}}):
            self.note("search.json", json.dumps([record, {"text": sha(b"foreign")}]).encode())
            rc, out = sb.run("plan", "--batch", KEY, ok=None)
            self.assertEqual([(r["reason"], r["detail"]) for r in sb.state()["reasons"]],
                             [("cited_sha_missing", [sha(b"gone")])], out)


class TestUnfetchedRepository(Base):
    """A repository whose remote is gone (citations.unfetched_repos) is scanned at the
    origin/main it has; one that is not listed and cannot be fetched still stops a removal."""

    REL = "projects/calculator/repos/frozen"

    def freeze(self):
        """A second repository, the only one that cites p2.bin, its remote then deleted."""
        sb = self.sb
        g = which("git")
        bare = os.path.join(sb.S, "remotes", "frozen.git")
        subprocess.run([g, "clone", "-q", "--bare", os.path.join(sb.S, "remotes", "koine.git"),
                        bare], check=True, capture_output=True)
        repo = os.path.join(sb.repo, self.REL)
        subprocess.run([g, "clone", "-q", bare, repo], check=True, capture_output=True)
        with open(os.path.join(repo, "old.md"), "w") as f:
            f.write(f"See archives/disk-cleanup/{BATCH}/evidence/data/p2.bin .\n")
        ident = ["-c", "user.name=t", "-c", "user.email=t@t"]
        subprocess.run([g, "-C", repo, "add", "-A"], check=True)
        subprocess.run([g, "-C", repo, *ident, "commit", "-q", "-m", "x"], check=True)
        subprocess.run([g, "-C", repo, "push", "-q", "origin", "HEAD:main"], check=True,
                       capture_output=True)
        shutil.rmtree(bare)

    def test_listed_is_scanned_and_stops_nothing(self):
        sb = self.sb
        sb.cfg_over["unfetched_repos"] = f'["{self.REL}"]'
        sb.write_config()
        self.freeze()
        sb.to_verified(deep="none")
        rc, out = sb.run("run", "--approval", sb.approval())
        self.assertEqual(sb.state()["state"], "offloaded", out)
        self.assertNotIn("git fetch failed", out)
        self.assertIn(self.REL, sb.state()["citation_repos"])
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p2.bin")))
        self.assertFalse(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))
        sb.run("audit", "--citations")

    def test_not_listed_stops_the_removal(self):
        sb = self.sb
        self.freeze()
        sb.to_verified(deep="none")
        rc, out = sb.run("run", "--approval", sb.approval(), ok=False)
        self.assertIn(f"citations: {self.REL}: git fetch failed", out)
        self.assertEqual(sb.state()["state"], "stubbed")
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))

    def test_the_list_is_checked_when_the_configuration_is_read(self):
        sb = self.sb
        for value in (f'"{self.REL}"', "[1]", f'["{self.REL}", "projects/calculator/repos/koine"]'):
            with self.subTest(value):
                sb.cfg_over["unfetched_repos"] = value
                sb.write_config()
                rc, out = sb.run("status", ok=False)
                self.assertIn("citations.unfetched_repos must be a list of repositories, none "
                              "of them in citations.k4_repos", out)
                self.assertNotIn("Traceback", out)

    def test_listed_without_origin_main_is_an_error(self):
        sb = self.sb
        subprocess.run([which("git"), "init", "-q", os.path.join(sb.repo, self.REL)], check=True)
        cfg = sb.cfg()
        cfg.C["unfetched_repos"] = [self.REL]
        errors = AO.CitationScan(cfg, [KEY], {}).run()["errors"]
        self.assertIn(f"{self.REL}: no origin/main to scan, and it is never fetched "
                      "(citations.unfetched_repos)", errors)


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

    def test_audit_local_reports_changed_stub_files(self):
        sb = self.sb
        self.offloaded()
        root = sb.batch_dir()
        sb.run("audit", "--local")
        for rel in ("offload/receipt.json", "OFFLOADED.md", "bigdir/_OFFLOADED.txt"):
            with open(os.path.join(root, rel), "ab") as f:
                f.write(b"\n")
        rc, out = sb.run("audit", "--local", ok=False)
        for rel in ("offload/receipt.json", "OFFLOADED.md", "bigdir/_OFFLOADED.txt"):
            self.assertIn(f"{rel}\tSTUB CHANGED", out)

    def test_audit_remote_checks_a_verified_attempt(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("audit", "--remote")
        part = sb.state()["parts"][-1]
        sb.owner("storage", "rm", f"gs://{BUCKET}/{part['object']}#{part['generation']}")
        rc, out = sb.run("audit", "--remote", ok=False)
        self.assertIn(f"{part['object']}#{part['generation']} is not there", out)

    def test_restore_refuses_an_object_whose_md5_differs(self):
        sb = self.sb
        self.offloaded()
        st = sb.state()
        plan, entries = AO.load_plan(sb.cfg(), st)
        e = next(x for x in entries if x["p"] == "evidence/data/p1.bin")
        part = st["parts"][e["part"]]
        p = os.path.join(sb.gcs, "objects.json")
        with open(p) as f:
            db = json.load(f)
        for o in db["objects"]:
            if o["name"] == part["object"]:
                o["md5"] = base64.b64encode(b"\0" * 16).decode()
        with open(p, "w") as f:
            json.dump(db, f)
        rc, out = sb.run("restore", "--batch", KEY, "--path", "evidence/data/p1.bin", ok=False)
        self.assertIn("size or MD5 differs", out)

    def test_a_dest_that_is_a_link_is_refused_before_anything_is_made(self):
        # DD-329
        sb = self.sb
        self.offloaded()
        real = os.path.join(sb.S, "real")
        os.makedirs(real)
        link, dangling = os.path.join(sb.S, "to-real"), os.path.join(sb.S, "to-nothing")
        os.symlink(real, link)
        os.symlink(os.path.join(sb.S, "nothing"), dangling)
        for heavy_gib, sel in ((1, ("--path", "evidence/data/p1.bin")), (0, ("--all",))):
            sb.cfg_over["restore_heavy_gib"] = heavy_gib
            sb.write_config()
            for dest in (link, link + "/", dangling):
                rc, out = sb.run("restore", "--batch", KEY, *sel, "--dest", dest, ok=False)
                self.assertIn(f"--dest {dest} is a link", out)
                self.assertNotIn("Traceback", out)
        self.assertEqual(os.listdir(real), [])
        self.assertFalse(os.path.lexists(os.path.join(sb.S, "nothing")))
        self.assertEqual(sb.lanes("_restore"), [])  # refused before a slot is asked for
        # a link above the directory is fine: ~/Documents/Repository is one on the Mac
        sb.run("restore", "--batch", KEY, "--path", "evidence/data/p1.bin", "--dest",
               os.path.join(link, "new"))
        self.assertTrue(os.path.isfile(os.path.join(real, "new", BATCH, "evidence/data/p1.bin")))

    def test_restore_three_ways_matches_the_batch(self):
        """The tool to --dest, RECOVERY.md by hand from the bucket's bytes, the tool in place."""
        sb = self.sb
        sb.to_verified(deep="none")
        root = sb.batch_dir()
        before = tree(root)
        sb.run("run", "--approval", sb.approval())
        self.assertEqual(sb.state()["state"], "offloaded")
        d1 = os.path.join(sb.S, "dest-all")
        sb.run("restore", "--batch", KEY, "--all", "--dest", d1)
        dest = tree_diff(before, tree(os.path.join(d1, BATCH)))
        st = sb.state()
        manual = os.path.join(sb.S, "manual")
        os.makedirs(os.path.join(manual, "x"))
        for p in sorted(st["parts"], key=lambda p: (p["role"] != "stub", p["n"])):
            url = f"gs://{BUCKET}/{p['object']}#{p['generation']}"
            data = subprocess.run([os.path.join(sb.bin, "gcloud"), "storage", "cat", url],
                                  check=True, capture_output=True).stdout
            self.assertEqual(sha(data), p["object"].rsplit("-", 1)[1].split(".")[0])
            pf = os.path.join(manual, "p.age")
            with open(pf, "wb") as f:
                f.write(data)
            r = subprocess.run(["/bin/sh", "-c", f'"{which("age")}" -d -i "{sb.identity}" "{pf}"'
                                f' | "{which("zstd")}" -d --long=31 | /usr/bin/tar -xpf - -C '
                                f'"{manual}/x"'], capture_output=True)
            self.assertEqual(r.returncode, 0, r.stderr)
            lst = os.path.join(manual, "x", BATCH, AO.PARTS_DIR, f"part-{p['n']:04d}.SHA256SUMS")
            if os.path.getsize(lst):  # RECOVERY.md step 6: an empty list is skipped
                r = subprocess.run([which("shasum"), "-a", "256", "-c", lst],
                                   cwd=os.path.join(manual, "x", BATCH), capture_output=True)
                self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            os.unlink(pf)
        by_hand = tree_diff(before, tree(os.path.join(manual, "x", BATCH)), mtime_types=("f",),
                            whole_seconds=True)
        sb.run("restore", "--batch", KEY, "--all", "--in-place")
        in_place = tree_diff(before, tree(root))
        for name, d in (("--dest", dest), ("by hand", by_hand), ("--in-place", in_place)):
            for k in ("missing", "extra", "content", "mtime"):
                self.assertEqual(d[k], [], f"{name}: {k}")

    def test_in_place_restore_and_pin_do_not_follow_a_link_where_a_directory_was(self):
        sb = self.sb
        self.offloaded()
        root = sb.batch_dir()
        self.assertFalse(os.path.lexists(os.path.join(root, "evidence/data")))  # rmdir'ed
        outside = os.path.join(sb.S, "outside2")
        os.makedirs(outside)
        os.symlink(outside, os.path.join(root, "evidence/data"))
        rc, out = sb.run("restore", "--batch", KEY, "--path", "evidence/data/p1.bin",
                         "--in-place", ok=False)
        self.assertEqual(os.listdir(outside), [])
        rc, out = sb.run("pin", f"archives/disk-cleanup/{BATCH}/evidence/data/p1.bin", ok=False)
        self.assertEqual(os.listdir(outside), [])

    def test_extractor_refuses_escaping_members(self):
        sb = self.sb
        dest = os.path.join(sb.S, "xdest")
        tmp = os.path.join(sb.S, "xtmp")
        os.makedirs(dest)
        os.makedirs(tmp)
        names = (f"{BATCH}/../evil", "/abs/evil", "OTHER/evil", f"{BATCH}/a/../../evil")
        buf = io.BytesIO()
        with tarfile.open(fileobj=buf, mode="w|", format=tarfile.PAX_FORMAT) as t:
            for name in names:
                ti = tarfile.TarInfo(name)
                ti.size = 4
                t.addfile(ti, io.BytesIO(b"evil"))
        want = {"../evil": {"t": "f", "s": 4, "h": sha(b"evil"), "m": "0644", "mt": 0}}
        refused = 0
        for name in names:
            ex = AO.Extractor(dest, BATCH, want, tmp, False, os.path.join(sb.S, "j.jsonl"))
            buf.seek(0)
            with tarfile.open(fileobj=buf, mode="r|") as t:
                for m in t:
                    if m.name != name:
                        continue
                    try:
                        ex.member(t, m)
                    except AO.Fail:
                        refused += 1
        self.assertEqual(refused, 4)
        self.assertFalse(os.path.lexists(os.path.join(sb.S, "evil")))
        self.assertEqual(os.listdir(dest), [])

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
                     "0.6 gcloud storage hash CRC32C", "0.7 retention refused"):
            self.assertIn(item, out)
        tlog = os.path.join(sb.sdir, "log", "test-objects.jsonl")
        (t,) = AO.read_jsonl(tlog)
        # what regen compares a restored test object with
        self.assertRegex(t["sha256"], "^[0-9a-f]{64}$")
        self.assertEqual((t["bytes"], len(t["md5_b64"]), len(t["crc32c_b64"])), (1024, 24, 8))
        sb.run("audit", "--remote", "--include-test")
        url = f"gs://{BUCKET}/{t['object']}#{t['generation']}"
        sb.owner("storage", "rm", url)
        rc, out = sb.run("audit", "--remote", "--include-test", ok=False)
        self.assertIn(f"{t['object']}#{t['generation']} is not there", out)
        sb.owner("storage", "restore", url)
        new = sb.live_generation(t["object"])
        self.assertNotIn(new, (None, t["generation"]))
        rc, out = sb.run("audit", "--remote", "--include-test", ok=False)
        self.assertIn(f"{t['object']}#{t['generation']} is not there (live generation {new}", out)
        # as wave 0's line (1.0.0 wrote only the object and the generation): regen takes the
        # object's own sha256 metadata, V3 must give it; a test object is recorded at once and
        # the owner told afterwards (OD-D499)
        with open(tlog, "w") as f:
            f.write(json.dumps({k: t[k] for k in ("object", "generation", "time")}) + "\n")
        rc, out = sb.run("regen", "--object", t["object"], "--old", t["generation"])
        self.assertIn("tell the owner now", out)
        (line,) = sb.generations()
        self.assertEqual((line["new"], line["sha256"], line["approval"]), (new, t["sha256"], None))
        rc, out = sb.run("audit", "--remote", "--include-test")
        self.assertIn(f"{t['object']}#{new} is there", out)
        rc, out = sb.run("gc-report")
        self.assertIn(f"{t['object']}#{new}'  # wave-0 test object", out)
        self.assertNotIn(f"#{t['generation']}'", out)

    def test_wrapper_runs_the_linked_interpreter(self):
        sb = self.sb
        d = os.path.join(sb.S, "installed")
        os.makedirs(d)
        for n in ("archive-offload", "archive-offload.py", "archive-offload.toml"):
            shutil.copy2(os.path.join(TOOL_DIR, n), os.path.join(d, n))
        os.symlink(os.path.realpath(sys.executable), os.path.join(d, "python3"))
        # a PATH whose python3 is too old (as /usr/bin/python3 3.9 is)
        old = os.path.join(sb.S, "oldpy")
        os.makedirs(old)
        with open(os.path.join(old, "python3"), "w") as f:
            f.write("#!/bin/sh\necho 'Python 3.9 from PATH' >&2; exit 9\n")
        os.chmod(os.path.join(old, "python3"), 0o755)
        env = dict(sb.env(), PATH=old + ":/usr/bin:/bin")
        link = os.path.join(sb.S, "ao-link")
        os.symlink(os.path.join(d, "archive-offload"), link)
        for exe in (os.path.join(d, "archive-offload"), link):
            r = subprocess.run([exe, "--version"], capture_output=True, env=env)
            self.assertEqual(r.stdout.decode().strip(), AO.TOOL_ID, r.stderr)
        os.unlink(os.path.join(d, "python3"))
        r = subprocess.run([os.path.join(d, "archive-offload"), "--version"],
                           capture_output=True, env=env)
        self.assertEqual(r.returncode, 9)

    def test_selftest_remote_times_the_crc32c_on_a_local_file(self):
        sb = self.sb
        rc, out = sb.run("selftest", "--remote")
        self.assertIn("ok    0.6 gcloud storage hash of a local 1 MiB file (not uploaded)", out)
        # the fake hashes in pure Python: either reading may come out, depending on the load
        self.assertRegex(out, r"MiB/s after gcloud's start; about \d+ s for a part of 1 MiB|"
                              r"faster than this can measure: under \d+ s for a part of 1 MiB")
        hashes = [c for c in sb.calls() if c["args"][:2] == ["storage", "hash"]]
        self.assertEqual(len(hashes), 3)  # 1 KiB twice (cold, then gcloud's start), the probe
        probe = [c for c in hashes if c["args"][-1].endswith("-crc32c-probe.bin")]
        self.assertEqual(len(probe), 1)
        self.assertEqual(hashes[0]["args"][-1], hashes[1]["args"][-1])
        self.assertEqual(probe[0]["as"], "owner")  # local only: no impersonation, no bucket
        self.assertFalse(os.path.exists(probe[0]["args"][-1]))
        self.assertFalse(os.path.exists(hashes[0]["args"][-1]))
        self.assertEqual([o["name"] for o in sb.objects() if "probe" in o["name"]], [])

    def timed_selftest_remote(self, costs):
        """selftest --remote in this process, on a clock that only the `gcloud storage hash`
        calls move: costs are the seconds of the 1 KiB call, of its second call and of the
        probe's call, in that order. Returns (result, output)."""
        cfg = self.sb.cfg()
        AO.preflight(cfg)
        clock = {"t": 1000.0}
        left = list(costs)
        real = AO.GCS.crc32c

        def timed(gcs, path):
            v = real(gcs, path)
            clock["t"] += left.pop(0)
            return v

        out = io.StringIO()
        with mock.patch.object(AO.GCS, "crc32c", timed), \
                mock.patch.object(AO.time, "monotonic", lambda: clock["t"]), \
                contextlib.redirect_stdout(out):
            ok = AO.selftest_remote(cfg)
        self.assertEqual(left, [])
        return ok, out.getvalue()

    def test_crc32c_timing_takes_the_warm_start_and_says_when_it_cannot_measure(self):
        """DD-316, W3: gcloud's start is the second 1 KiB call (the first is its cold start);
        a probe hashed in less than 0.5 s beyond that start gets no MiB/s, only a bound."""
        ok, out = self.timed_selftest_remote([5.0, 0.3, 1.3])
        self.assertTrue(ok, out)
        self.assertIn("(5.0 s for 1 KiB, cold; 0.3 s the second time)", out)
        self.assertIn("1.3 s, gcloud's start 0.3 s; 1 MiB/s after gcloud's start; about 1 s for "
                      "a part of 1 MiB", out)
        self.assertNotIn("faster than this can measure", out)

    def test_crc32c_timing_faster_than_it_can_measure_prints_no_rate(self):
        ok, out = self.timed_selftest_remote([5.0, 0.3, 0.6])
        self.assertTrue(ok, out)
        self.assertIn("0.6 s, gcloud's start 0.3 s; the hash took less than 0.5 s beyond the "
                      "start, faster than this can measure: under 1 s for a part of 1 MiB", out)
        self.assertNotIn("MiB/s", out)

    def assert_the_other_items_ran(self, out):
        for item in ("ok    0.2 rm refused", "ok    0.2/0.4 overwrite refused",
                     "ok    0.2 overwrite without a precondition refused",
                     "ok    0.3 wrong MD5 refused", "ok    0.7 retention refused"):
            self.assertIn(item, out)
        work = os.path.join(self.sb.sdir, "work")
        self.assertEqual([n for n in os.listdir(work) if n.startswith("selftest-")], [])

    def test_crc32c_probe_that_cannot_be_opened_skips_no_other_item(self):
        """DD-316, W3: an OSError opening the probe file fails item 0.6 only; 0.2, 0.3 and 0.7
        still run and no local file is left."""
        cfg = self.sb.cfg()
        AO.preflight(cfg)
        real_open = os.open

        def failing_open(path, flags, *a, **kw):
            if str(path).endswith("-crc32c-probe.bin"):
                raise OSError(28, "No space left on device", path)
            return real_open(path, flags, *a, **kw)

        out = io.StringIO()
        with mock.patch.object(AO.os, "open", failing_open), contextlib.redirect_stdout(out):
            ok = AO.selftest_remote(cfg)
        self.assertFalse(ok)
        self.assertIn("FAIL  0.6 gcloud storage hash of a local 1 MiB file: [Errno 28] No space "
                      "left on device", out.getvalue())
        self.assert_the_other_items_ran(out.getvalue())

    def test_crc32c_probe_that_fails_while_written_is_removed(self):
        cfg = self.sb.cfg()
        AO.preflight(cfg)
        real_urandom = os.urandom

        def failing_urandom(n):
            if n == AO.MiB:
                raise OSError(5, "Input/output error")
            return real_urandom(n)

        out = io.StringIO()
        with mock.patch.object(AO.os, "urandom", failing_urandom), \
                contextlib.redirect_stdout(out):
            ok = AO.selftest_remote(cfg)
        self.assertFalse(ok)
        self.assertIn("FAIL  0.6 gcloud storage hash of a local 1 MiB file: [Errno 5]",
                      out.getvalue())
        self.assert_the_other_items_ran(out.getvalue())

    def test_any_error_of_the_crc32c_items_skips_no_other_item(self):
        cfg = self.sb.cfg()
        AO.preflight(cfg)

        def broken(gcs, path):
            raise RuntimeError("unexpected output")

        out = io.StringIO()
        with mock.patch.object(AO.GCS, "crc32c", broken), contextlib.redirect_stdout(out):
            ok = AO.selftest_remote(cfg)
        self.assertFalse(ok)
        self.assertIn("FAIL  0.6 gcloud storage hash: unexpected output", out.getvalue())
        self.assert_the_other_items_ran(out.getvalue())

    def test_wrapper_ignores_cdpath_and_never_falls_back_from_a_broken_link(self):
        sb = self.sb
        inst = os.path.join(sb.S, "inst")
        d = os.path.join(inst, "bin")
        os.makedirs(d)
        for n in ("archive-offload", "archive-offload.py", "archive-offload.toml"):
            shutil.copy2(os.path.join(TOOL_DIR, n), os.path.join(d, n))
        link = os.path.join(d, "python3")
        os.symlink(os.path.realpath(sys.executable), link)
        old = os.path.join(sb.S, "oldpy")
        os.makedirs(old)
        with open(os.path.join(old, "python3"), "w") as f:
            f.write("#!/bin/sh\necho 'Python 3.9 from PATH' >&2; exit 9\n")
        os.chmod(os.path.join(old, "python3"), 0o755)
        # CDPATH names a directory that also has a bin/: cd must not use it (nor print it)
        other = os.path.join(sb.S, "other")
        os.makedirs(os.path.join(other, "bin"))
        env = dict(sb.env(), PATH=old + ":/usr/bin:/bin", CDPATH=other)

        def run():
            return subprocess.run(["bin/archive-offload", "--version"], capture_output=True,
                                  env=env, cwd=inst)
        r = run()
        self.assertEqual((r.returncode, r.stdout.decode().strip()), (0, AO.TOOL_ID), r.stderr)
        # a link to nothing, and a link to a file that is not executable: an error, not PATH
        os.unlink(link)
        os.symlink(os.path.join(sb.S, "no-such-python"), link)
        r = run()
        self.assertEqual(r.returncode, 1, r.stderr)
        self.assertIn(b"is not an executable interpreter", r.stderr)
        plain = os.path.join(sb.S, "plain-file")
        with open(plain, "w") as f:
            f.write("not a program\n")
        os.chmod(plain, 0o644)
        os.unlink(link)
        os.symlink(plain, link)
        r = run()
        self.assertEqual(r.returncode, 1, r.stderr)
        self.assertIn(b"is not an executable interpreter", r.stderr)
        # no link at all (a checkout): python3 from PATH
        os.unlink(link)
        r = run()
        self.assertEqual(r.returncode, 9, r.stderr)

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


class TestBucketIam(Base):
    """The custom reader role bound on the bucket to the service account (OD-D476)."""

    def test_missing_reader_binding_fails_closed(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        sb.write_iam(reader=False)
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("freeze check failed", out)
        self.assertIn("storage.buckets.get", out)
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))
        rc, out = sb.run("audit", "--remote", ok=False)
        self.assertIn("buckets describe failed (as the service account)", out)
        rc, out = sb.run("doctor", ok=None)
        self.assertIn("FAIL  bucket: gcloud storage buckets describe failed", out)
        # the binding put back: removal goes on
        sb.write_iam()
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "offloaded")

    def test_a_missing_binding_is_reported_by_name(self):
        """The policy is readable (the reader role is there) but the service account's
        objectCreator binding is gone: the freeze check, audit --remote and doctor name it."""
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        sb.write_iam(drop=("roles/storage.objectCreator",))
        missing = f"missing bucket IAM binding roles/storage.objectCreator serviceAccount:{SA}"
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("freeze check failed", out)
        self.assertIn(missing, out)
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))
        rc, out = sb.run("audit", "--remote", ok=False)
        self.assertIn(missing, out)
        rc, out = sb.run("doctor", ok=None)
        self.assertIn("FAIL  bucket: " + missing, out)
        sb.write_iam()
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "offloaded")

    def test_reader_binding_alone_is_not_enough_for_the_policy(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.write_iam(reader_permissions=("storage.buckets.get",))
        rc, out = sb.run("audit", "--remote", ok=False)
        self.assertIn("get-iam-policy failed (as the service account)", out)

    def test_an_extra_delete_right_fails(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("audit", "--remote")
        sb.write_iam(extra=[{"role": "roles/storage.objectAdmin",
                             "members": [f"serviceAccount:{SA}"]}])
        rc, out = sb.run("audit", "--remote", ok=False)
        self.assertIn(f"unexpected bucket IAM binding roles/storage.objectAdmin "
                      f"serviceAccount:{SA}", out)
        rc, out = sb.run("doctor", ok=None)
        self.assertIn("FAIL  bucket: unexpected bucket IAM binding roles/storage.objectAdmin", out)
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("freeze check failed", out)
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))

    def test_a_reader_role_that_can_delete_fails_wave_0(self):
        sb = self.sb
        sb.write_iam(reader_permissions=AO.READER_PERMISSIONS + ("storage.objects.delete",))
        rc, out = sb.run("selftest", "--remote", ok=False)
        self.assertIn("FAIL  0.2 the service account could delete the test object", out)
        rc, out = sb.run("doctor", ok=None)
        self.assertIn(f"gcloud iam roles describe archiveOffloadBucketReader "
                      f"--project=test-project", out)



class TestRootThroughALink(Base):
    """DD-327: the state directory and the archives reached through a link on the path, as
    paths.repository_root (~/Documents/Repository) is on the Mac. DirChain opens its root with
    O_NOFOLLOW_ANY, which refuses a link anywhere on the path."""

    sandbox_options = {"root_via_link": True}

    def test_the_state_directory_is_reached_through_the_link(self):
        cfg = self.sb.cfg()
        self.assertTrue(cfg.state.startswith(self.sb.link + "/"), cfg.state)
        self.assertNotEqual(os.path.realpath(cfg.state), cfg.state)

    def test_selftest_local(self):
        sb = self.sb
        rc, out = sb.run("selftest")
        self.assertIn("ok    pack and V1 round trip", out)
        self.assertIn("ok    restore with the tool's extractor", out)
        self.assertNotIn("FAIL", out)
        work = os.path.join(sb.sdir, "work")
        self.assertEqual([n for n in os.listdir(work) if n.startswith("selftest-")], [])

    def test_a_batch_goes_through_every_step_that_opens_directories_without_links(self):
        """plan (scan_batch, read_rel), pack, the deep check (compare_tree), the freeze check,
        the removal and rmdir, an in-place restore and pin (Extractor): every root they open
        is a batch's real path (batch_real) or below it."""
        sb = self.sb
        sb.to_verified(deep="all")
        sb.run("run", "--approval", sb.approval())
        self.assertEqual(sb.state()["state"], "offloaded")
        root = sb.batch_dir()
        self.assertFalse(os.path.lexists(os.path.join(root, "evidence/data")))  # rmdir
        sb.run("pin", f"archives/disk-cleanup/{BATCH}/evidence/data/p1.bin")
        with open(os.path.join(root, "evidence/data/p1.bin"), "rb") as f:
            self.assertEqual(f.read(), sb.files["evidence/data/p1.bin"])
        sb.run("audit", "--local")


class TestPipesAreClosed(Base):
    """DD-318: finish closes the parent's ends of a child's pipes once it has exited;
    kill_quietly, on error paths, only kills and reaps."""

    def test_finish_closes_stdout_and_stderr(self):
        p = AO.start([sys.executable, "-I", "-c",
                      "import sys; print('out'); print('err', file=sys.stderr)"],
                     stdout=subprocess.PIPE)
        self.assertEqual(p.stdout.read(), b"out\n")
        rc, err = AO.finish(p)
        self.assertEqual((rc, err), (0, "err"))
        self.assertTrue(p.stdout.closed)
        self.assertTrue(p.stderr.closed)

    @staticmethod
    def close_after_kill(p):
        p._ao_err[0].join(timeout=30)
        for f in (p.stdin, p.stdout, p.stderr):
            f.close()

    def test_kill_quietly_kills_and_leaves_the_pipes(self):
        p = AO.start(["/bin/sleep", "30"], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        AO.kill_quietly(p)
        self.assertIsNotNone(p.returncode)
        self.assertFalse(p.stdin.closed or p.stdout.closed or p.stderr.closed)
        self.close_after_kill(p)

    def test_kill_quietly_returns_while_a_grandchild_holds_the_pipes(self):
        """Closing a pipe that the stderr thread still reads waits for that read, and a
        grandchild holding the pipe keeps it open as long as it lives: kill_quietly must not
        wait for it."""
        p = AO.start(["/bin/sh", "-c", "sleep 60 & echo $!; exec sleep 1000"],
                     stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        grandchild = int(p.stdout.readline())
        try:
            t0 = time.monotonic()
            AO.kill_quietly(p)
            self.assertLess(time.monotonic() - t0, 30)
            self.assertIsNotNone(p.returncode)
        finally:
            with contextlib.suppress(ProcessLookupError):
                os.kill(grandchild, signal.SIGKILL)
            self.close_after_kill(p)

    def test_selftest_remote_in_process_leaves_no_pipe_to_the_collector(self):
        """The symptom: read-backs (gcloud storage cat through start and finish) left their
        pipes unclosed, and the in-process tests printed ResourceWarning."""
        cfg = self.sb.cfg()
        AO.preflight(cfg)
        with warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always", ResourceWarning)
            with contextlib.redirect_stdout(io.StringIO()):
                ok = AO.selftest_remote(cfg)
            gc.collect()
        self.assertTrue(ok)
        self.assertEqual([str(w.message) for w in caught
                          if issubclass(w.category, ResourceWarning)], [])


class TestBadLogLine(Base):
    """DD-319: a JSON Lines log whose line is not a JSON object stops the command with the
    file, the line, its first byte and the way on; nothing is changed or skipped."""

    def write(self, data):
        p = os.path.join(self.sb.S, "log.jsonl")
        with open(p, "wb") as f:
            f.write(data)
        return p

    def test_a_cut_off_last_line_is_named_with_the_byte_to_cut_at(self):
        good = b'{"a":1}\n\n{"b":2}\n'
        data = good + b'{"p":"evidence/da'
        p = self.write(data)
        with self.assertRaises(AO.Fail) as cm:
            AO.read_jsonl(p)
        self.assertIsInstance(cm.exception, ValueError)
        msg = str(cm.exception)
        self.assertIn(f"{p}: line 4 (from byte {len(good)}) is not a JSON object and has no "
                      "newline at its end", msg)
        self.assertIn(f"head -c {len(good)}", msg)
        self.assertIn("RECOVERY.md, A half-written log line", msg)
        with open(p, "rb") as f:
            self.assertEqual(f.read(), data)  # never repaired here

    def test_a_bad_line_that_is_not_the_last_says_tell_the_owner(self):
        for data in (b'{"a":1}\n{"p":"x{"time":"t"}\n{"b":2}\n', b'{"a":1}\n[1]\n',
                     b'{"a":1}\n\xff\xfe\n'):
            p = self.write(data)
            with self.assertRaises(AO.BadLogLine) as cm:
                AO.read_jsonl(p)
            self.assertIn(f"{p}: line 2 (from byte 8) is not a JSON object. Nothing was "
                          "changed. It is not a cut-off last line: keep the file as it is and "
                          "tell the owner", str(cm.exception))
            self.assertNotIn("head -c", str(cm.exception))

    def test_whole_lines_are_read_as_before(self):
        self.assertEqual(AO.read_jsonl(self.write(b'{"a":1}\n\n{"b":2}')),
                         [{"a": 1}, {"b": 2}])
        self.assertEqual(AO.read_jsonl(os.path.join(self.sb.S, "missing.jsonl")), [])

    def test_a_cut_off_stub_line_stops_the_run_and_the_recovery_recipe_works(self):
        """The stub's events.jsonl ends with half a line: run stops before it removes anything
        and names the line; audit --remote reports it; the RECOVERY.md recipe, run as written,
        lets the removal go on."""
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        od = os.path.join(sb.batch_dir(), "offload")
        events = os.path.join(od, "events.jsonl")
        size = os.path.getsize(events)
        with open(events, "ab") as f:
            f.write(b'{"time":"2026-12-12T00:00:00Z","event":"remo')
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn(f"offload/events.jsonl: line 2 (from byte {size}) is not a JSON object "
                      "and has no newline at its end", out)
        self.assertNotIn("Traceback", out)
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))
        self.assertEqual(AO.read_jsonl(os.path.join(od, "deleted.jsonl")), [])
        self.assertEqual(sb.state()["state"], "stubbed")
        rc, out = sb.run("audit", "--remote", ok=False)
        self.assertIn(f"{KEY}: offload/events.jsonl cannot be read: ", out)
        # RECOVERY.md, A half-written log line
        r = subprocess.run(["/bin/sh", "-c",
                            f'cd "{od}" && cp -p events.jsonl events.jsonl.cut-20261212T000000Z '
                            f'&& head -c {size} events.jsonl.cut-20261212T000000Z > '
                            'events.jsonl.new && chmod 600 events.jsonl.new && '
                            'mv events.jsonl.new events.jsonl'], capture_output=True)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(os.path.getsize(events), size)
        self.assertEqual(stat.S_IMODE(os.stat(events).st_mode), 0o600)
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "offloaded")
        sb.run("audit", "--remote")


class TestRetentionField(Base):
    """OD-D498: [gcs] retention_field names the field wave 0 read (item 0.7); the tool reads the
    bucket the same way."""

    sandbox_options = {"retention_field": "per_object_retention"}

    def test_the_configured_field_is_read(self):
        sb = self.sb
        sb.write_bucket(object_retention=None, per_object_retention={"mode": "Enabled"})
        cfg = sb.cfg()
        self.assertEqual(AO.bucket_problems(cfg, AO.GCS(cfg)), [])
        sb.write_bucket(per_object_retention={"mode": "Disabled"})
        (prob,) = AO.bucket_problems(cfg, AO.GCS(cfg))
        self.assertIn("per-object retention is not shown as enabled (fields "
                      "['per_object_retention']", prob)

    def test_the_shipped_configuration_names_the_field_wave_0_read(self):
        cfg = AO.Config(AO.default_config_path())
        self.assertEqual(cfg.gcs["retention_field"], "per_object_retention")
        # the bucket as wave 0 described it (deploy/w0/05-bucket-describe.json, the fields the
        # check reads) and the policy the configuration asserts
        described = {"default_storage_class": "ARCHIVE",
                     "per_object_retention": {"mode": "Enabled"},
                     "soft_delete_policy": {"retentionDurationSeconds": "7776000"}}
        policy = {"bindings": [dict(b) for b in cfg.gcs["bucket_iam"]]}

        class Bucket:
            def bucket_describe(self):
                return described

            def bucket_iam(self):
                return policy
        self.assertEqual(AO.bucket_problems(cfg, Bucket()), [])



class TestRegen(Base):
    """DD-328: an object the owner restored from soft delete has a new generation; regen checks
    it and records old -> new (OD-D499, OD-D500); every read of the bucket follows it."""

    def tamper(self, obj, gen, change):
        """Change the fake bucket's record of obj#gen (or its bytes); returns the undo."""
        p = os.path.join(self.sb.gcs, "objects.json")
        with open(p) as f:
            keep = f.read()
        data = os.path.join(self.sb.gcs, "data", gen)
        with open(data, "rb") as f:
            kept_bytes = f.read()
        db = json.loads(keep)
        (o,) = [x for x in db["objects"] if x["name"] == obj and x["generation"] == gen]
        change(o, data)
        with open(p, "w") as f:
            json.dump(db, f)

        def undo():
            with open(p, "w") as f:
                f.write(keep)
            with open(data, "wb") as f:
                f.write(kept_bytes)
        return undo

    def test_every_check_refuses_and_records_nothing(self):
        sb = self.sb
        sb.to_verified(deep="none")
        st = sb.state()
        part = st["parts"][-1]
        obj, old = part["object"], part["generation"]
        rc, out = sb.run("regen", "--object", "v1/no/such/object", "--old", "1", ok=False)
        self.assertIn("not an object the tool recorded", out)
        rc, out = sb.run("regen", "--object", obj, "--old", old, ok=False)
        self.assertIn(f"{obj}#{old} is still there: nothing to map", out)
        new = sb.delete_and_restore(obj, old)
        rc, out = sb.run("regen", "--object", obj, "--old", "1", ok=False)
        self.assertIn(f"1 is not its current generation ({old}", out)

        def flip(o, data):
            with open(data, "rb") as f:
                b = bytearray(f.read())
            b[-1] ^= 0xFF
            with open(data, "wb") as f:
                f.write(b)
        zero16 = base64.b64encode(bytes(16)).decode()
        for change, want in (
                (lambda o, d: o.update(size=o["size"] + 1), "size"),
                (lambda o, d: o.update(md5=zero16), "MD5"),
                (lambda o, d: o.update(crc32c="AAAAAA=="), "CRC32C"),
                (lambda o, d: o["meta"].update(sha256="0" * 64), "sha256 metadata"),
                (lambda o, d: o["meta"].update(attempt="20000101T000000Z"), "attempt metadata"),
                (lambda o, d: o["meta"].update({"plan-sha256": "0" * 64}),
                 "plan-sha256 metadata"),
                (lambda o, d: o.update(storage_class="STANDARD"), "storage class STANDARD"),
                (lambda o, d: o.update(component_count=2), "a composite object"),
                (flip, f"V3 {obj}#{new}: read back")):
            undo = self.tamper(obj, new, change)
            rc, out = sb.run("regen", "--object", obj, "--old", old, ok=False)
            self.assertIn("not mapped, nothing was recorded", out)
            self.assertIn(want, out)
            undo()
        # every check passes: the batch is verified, so the owner approves first (OD-D499)
        rc, out = sb.run("regen", "--object", obj, "--old", old, ok=None)
        self.assertEqual(rc, 3, out)
        self.assertIn("needs the owner's approval", out)

        def other_new(block):
            block["objects"][0]["new_generation"] = old

        def other_sha(block):
            block["objects"][0]["sha256"] = "0" * 64
        for path, want in ((sb.gen_approval(tamper=other_new), "does not bind"),
                           (sb.gen_approval(tamper=other_sha), "does not bind"),
                           (sb.approval(), "no 'casxi.archive-offload.generation-approval.v1'")):
            rc, out = sb.run("regen", "--object", obj, "--old", old, "--approval", path, ok=False)
            self.assertIn(want, out)
        self.assertEqual(sb.generations(), [])
        refused = [e for e in AO.read_jsonl(os.path.join(sb.sdir, "log", "events.jsonl"))
                   if e["event"] == "regen-refused"]
        self.assertEqual(len(refused), 10)
        self.assertEqual(sb.state()["parts"], st["parts"])

    def test_an_offloaded_batch_is_mapped_at_once_and_every_read_follows(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval())
        st = sb.state()
        plan, entries = AO.load_plan(sb.cfg(), st)
        e = next(x for x in entries if x["p"] == "evidence/data/p1.bin")
        part = st["parts"][e["part"]]
        obj, g0 = part["object"], part["generation"]
        sb.run("audit", "--local")
        g1 = sb.delete_and_restore(obj, g0)
        rc, out = sb.run("restore", "--batch", KEY, "--path", "evidence/data/p1.bin", ok=False)
        self.assertIn(f"live generation {g1}", out)
        # offloaded: recorded after the checks, the owner told afterwards (OD-D499)
        rc, out = sb.run("regen", "--object", obj, "--old", g0)
        self.assertIn("tell the owner now", out)
        # lost and restored again: a chain g0 -> g1 -> g2
        g2 = sb.delete_and_restore(obj, g1)
        rc, out = sb.run("regen", "--object", obj, "--old", g0, ok=False)
        self.assertIn(f"{g0} is not its current generation ({g1}", out)
        sb.run("regen", "--object", obj, "--old", g1)
        self.assertEqual([(x["old"], x["new"]) for x in sb.generations()], [(g0, g1), (g1, g2)])
        self.assertEqual(sb.stub_generations(), [(obj, g0, g1), (obj, g1, g2)])
        # the stub's files are not rewritten (OD-D500)
        sb.run("audit", "--local")
        rc, out = sb.run("where", f"archives/disk-cleanup/{BATCH}/evidence/data/p1.bin")
        self.assertIn(f"{obj}#{g2}", out)
        rc, out = sb.run("restore", "--batch", KEY, "--path", "evidence/data/p1.bin")
        dest = out.strip().rsplit(" under ", 1)[1]
        with open(os.path.join(dest, "evidence/data/p1.bin"), "rb") as f:
            self.assertEqual(f.read(), sb.files["evidence/data/p1.bin"])
        sb.run("audit", "--remote")
        rc, out = sb.run("gc-report")
        self.assertNotIn("gcloud storage rm", out)
        # the receipt object, named only by the stub's log: the stub's copy of the mapping is
        # enough once the state file and the state directory's log are gone
        r0 = st["receipt"]["generation"]
        sb.delete_and_restore(st["receipt"]["object"], r0)
        sb.run("regen", "--object", st["receipt"]["object"], "--old", r0)
        os.unlink(os.path.join(sb.sdir, "state", AO.keyfs(KEY) + ".json"))
        os.unlink(os.path.join(sb.sdir, "log", "generations.jsonl"))
        rc, out = sb.run("audit", "--remote")
        self.assertIn(" 0 problems", out)

    def test_after_the_stub_the_owner_approves_and_an_unapproved_mapping_is_not_followed(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        st = sb.state()
        self.assertEqual(st["state"], "stubbed")
        obj, old = st["index"]["object"], st["index"]["generation"]
        new = sb.delete_and_restore(obj, old)
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn("freeze check failed", out)
        self.assertIn(f"live generation {new}", out)
        # a mapping written by hand, without the owner's approval, is not followed
        log = os.path.join(sb.sdir, "log", "generations.jsonl")
        AO.append_jsonl(log, {"event": "generation", "object": obj, "old": old, "new": new,
                              "batch": KEY, "attempt": st["attempt"], "approval": None})
        rc, out = sb.run("run", "--batch", KEY, ok=False)
        self.assertIn(f"generation {old} is mapped to {new} without the owner's approval", out)
        self.assertTrue(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))
        os.unlink(log)
        rc, out = sb.run("regen", "--object", obj, "--old", old, ok=None)
        self.assertEqual(rc, 3, out)
        sb.run("regen", "--object", obj, "--old", old, "--approval", sb.gen_approval())
        self.assertEqual(sb.stub_generations(), [(obj, old, new)])
        sb.run("run", "--batch", KEY)
        self.assertEqual(sb.state()["state"], "offloaded")
        self.assertFalse(os.path.exists(os.path.join(sb.batch_dir(), "evidence/data/p1.bin")))

    def test_an_unapproved_mapping_is_refused_at_the_approval_check(self):
        sb = self.sb
        sb.to_verified(deep="none")
        st = sb.state()
        part = st["parts"][-1]
        obj, old = part["object"], part["generation"]
        new = sb.delete_and_restore(obj, old)
        AO.append_jsonl(os.path.join(sb.sdir, "log", "generations.jsonl"),
                        {"event": "generation", "object": obj, "old": old, "new": new,
                         "batch": KEY, "attempt": st["attempt"], "approval": None})
        rc, out = sb.run("run", "--approval", sb.approval(), ok=False)
        self.assertIn(f"generation {old} is mapped to {new} without the owner's approval", out)
        self.assertIn("Restored objects); nothing was written or deleted", out)
        self.assertNotIn("freeze check failed", out)
        self.assertEqual(sb.state()["state"], "verified")
        self.assertFalse(os.path.exists(os.path.join(sb.batch_dir(), "offload")))
        self.assertFalse(os.path.exists(os.path.join(sb.batch_dir(), "OFFLOADED.md")))

    def test_a_stub_that_no_state_file_holds_needs_the_owner(self):
        """Whether such a batch's removal is done is not known (OD-D499)."""
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval())
        st = sb.state()
        self.assertEqual(st["state"], "offloaded")
        part = st["parts"][-1]
        obj, old = part["object"], part["generation"]
        os.unlink(os.path.join(sb.sdir, "state", AO.keyfs(KEY) + ".json"))
        new = sb.delete_and_restore(obj, old)
        rc, out = sb.run("regen", "--object", obj, "--old", old, ok=None)
        self.assertEqual(rc, 3, out)
        self.assertIn("that no state file holds", out)
        with open(sb.gen_question()) as f:
            (b,) = json.load(f)["approval_template"]["objects"]
        self.assertEqual((b["batch"], b["attempt"], b["object"], b["old_generation"],
                          b["new_generation"]), (KEY, st["attempt"], obj, old, new))
        self.assertEqual(sb.generations(), [])
        self.assertEqual(sb.stub_generations(), [])

    def test_an_answer_that_leaves_out_any_binding_is_refused(self):
        sb = self.sb
        sb.to_verified(deep="none")
        sb.run("run", "--approval", sb.approval(), "--until", "stub")
        part = sb.state()["parts"][-1]
        obj, old = part["object"], part["generation"]
        new = sb.delete_and_restore(obj, old)
        rc, out = sb.run("regen", "--object", obj, "--old", old, ok=None)
        self.assertEqual(rc, 3, out)
        for k in AO.GEN_BINDING:
            path = sb.gen_approval(tamper=lambda b, k=k: b["objects"][0].pop(k))
            rc, out = sb.run("regen", "--object", obj, "--old", old, "--approval", path,
                             ok=False)
            self.assertIn("does not bind", out, k)
            self.assertEqual(sb.generations(), [], k)
            self.assertEqual(sb.stub_generations(), [], k)
        sb.run("regen", "--object", obj, "--old", old, "--approval", sb.gen_approval())
        self.assertEqual(sb.stub_generations(), [(obj, old, new)])

    def test_an_unverified_attempt_is_refused_a_void_one_and_meta_are_mapped(self):
        sb = self.sb
        sb.make_batch()
        sb.run("plan", "--batch", KEY)
        sb.run("run", "--batch", KEY, "--until", "upload")
        self.assertEqual(sb.state()["state"], "uploaded")
        part = sb.state()["parts"][0]
        obj, old = part["object"], part["generation"]
        new = sb.delete_and_restore(obj, old)
        rc, out = sb.run("regen", "--object", obj, "--old", old, ok=False)
        self.assertIn("its attempt was not verified; plan again", out)
        sb.run("plan", "--batch", KEY)
        self.assertEqual(sb.state()["history"][-1]["status"], "abandoned")
        rc, out = sb.run("gc-report")
        self.assertNotIn(f"{obj}#", out)
        # a closed attempt: recorded at once, gc-report prints the new generation
        sb.run("regen", "--object", obj, "--old", old)
        rc, out = sb.run("gc-report")
        self.assertIn(f"{obj}#{new}'  # {KEY} attempt", out)
        self.assertIn(f"recorded as #{old}, mapped by regen", out)
        # a _meta object
        m = AO.read_jsonl(os.path.join(sb.sdir, "log", "meta-objects.jsonl"))[0]
        mnew = sb.delete_and_restore(m["object"], m["generation"])
        rc, out = sb.run("audit", "--remote", ok=False)
        self.assertIn(f"_meta: {m['object']}#{m['generation']} is not there (live generation "
                      f"{mnew}", out)
        sb.run("regen", "--object", m["object"], "--old", m["generation"])
        sb.run("audit", "--remote")


class TestGenMap(unittest.TestCase):
    def test_follow_chain_conflict_cycle_and_approval(self):
        def line(o, a, b, approval=None):
            return {"event": "generation", "object": o, "old": a, "new": b, "approval": approval}
        m = AO.GenMap([line("o", "1", "2"), line("o", "2", "3"), line("o", "1", "2"),
                       line("p", "1", "9", {"sha256": "x"})])
        self.assertEqual(m.chain("o", "1"), ["1", "2", "3"])
        self.assertEqual(m.follow("o", 2)[0], "3")
        self.assertEqual(m.follow("o", "7"), ("7", []))
        self.assertTrue(AO.unapproved(m.follow("o", "1")[1]))
        self.assertFalse(AO.unapproved(m.follow("p", "1")[1]))
        with self.assertRaisesRegex(AO.Fail, "mapped to both 2 and 4"):
            AO.GenMap([line("o", "1", "2"), line("o", "1", "4")])
        with self.assertRaisesRegex(AO.Fail, "cycle"):
            AO.GenMap([line("o", "1", "2"), line("o", "2", "1")]).follow("o", "1")


if __name__ == "__main__":
    unittest.main()
