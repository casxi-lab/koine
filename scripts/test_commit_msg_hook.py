"""Regression checks for the commit message hook .githooks/commit-msg: Conventional Commits headers of at most 72
characters, the special Git messages, comment lines and the scissors line of `git commit -v`, and a blank line after
the header when the message has more than the header (DD-164, OD-D130)."""
from __future__ import annotations

import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
HOOK = ROOT / ".githooks" / "commit-msg"

# The ways the hook is run: through its shebang, as Git runs it, and with each other POSIX shell found on PATH
# (dash is /bin/sh on the Ubuntu runners of CI, bash is /bin/sh on macOS).
RUNNERS = [[str(HOOK)]] + [[shell, str(HOOK)] for shell in ("dash", "bash") if shutil.which(shell)]

# What `git commit -v` writes below the message: comment lines, the scissors line and the diff (Git 2.50).
TEMPLATE = "\n".join([
    "# Please enter the commit message for your changes. Lines starting",
    "# with '#' will be ignored, and an empty message aborts the commit.",
    "#",
    "# On branch main",
    "# Changes to be committed:",
    "#\tmodified:   f",
    "#",
])
SCISSORS = "\n".join([
    "# ------------------------ >8 ------------------------",
    "# Do not modify or remove the line above.",
    "# Everything below it will be ignored.",
    "diff --git a/f b/f",
    "index 7898192..422c2b7 100644",
    "--- a/f",
    "+++ b/f",
    "@@ -1 +1,2 @@",
    " a",
    "+b",
])
TITLE_72 = "docs(plan): " + "x" * 60

NOT_CONVENTIONAL = "header does not follow Conventional Commits"
TOO_LONG = "keep it at most 72"
NOT_BLANK = "the line after the header is not blank"

# (name, message, None when accepted or a part of the error when rejected)
CASES = [
    ("title only", "docs(plan): record the boundaries\n", None),
    ("title without a final newline", "docs(plan): record the boundaries", None),
    ("title, blank line and body", "docs(plan): record the boundaries\n\nWhy and how.\nMore of the body.\n", None),
    ("title with scope-less type and breaking mark", "feat!: change the evaluation result contract\n", None),
    ("title of exactly 72 characters", TITLE_72 + "\n\nBody.\n", None),
    ("leading blank lines", "\n  \ndocs(plan): record the boundaries\n\nBody.\n", None),
    ("whitespace-only line after the title", "docs(plan): record the boundaries\n \t \nBody.\n", None),
    ("trailing whitespace-only lines", "docs(plan): record the boundaries\n\n   \n\t\n", None),
    ("comment lines around the title", "# note\ndocs(plan): record the boundaries\n# note\n\nBody.\n", None),
    ("title typed on the first line of the editor template", "docs(plan): record the boundaries\n" + TEMPLATE + "\n",
     None),
    ("git commit -v, title only", "docs(plan): record the boundaries\n" + TEMPLATE + "\n" + SCISSORS + "\n", None),
    ("git commit -v, title and body",
     "docs(plan): record the boundaries\n\nBody.\n\n" + TEMPLATE + "\n" + SCISSORS + "\n", None),
    ("git commit -v, body text below the scissors line",
     "docs(plan): record the boundaries\n# ------------------------ >8 ------------------------\nnot kept\n", None),
    ("merge", "Merge branch 'topic'\n\n# Conflicts:\n#\tf\n", None),
    ("merge with text right after the title", "Merge pull request #1 from casxi-lab/topic\ntext\n", None),
    ("revert", "Revert \"docs(plan): record the boundaries\"\n\nThis reverts commit 0123456.\n", None),
    ("fixup", "fixup! docs(plan): record the boundaries\n", None),
    ("squash with text right after the title", "squash! docs(plan): record the boundaries\ntext\n", None),
    ("body right after the title", "docs(plan): record the boundaries\nWhy and how.\n", NOT_BLANK),
    ("body right after the title, as in koine commit f3b886f0",
     "docs(krepi): start krepi/0.1/V04/T00\nFreeze the criteria of krepi/0.1/V04/T00, the specification of the\n"
     "scheduling budget ledger.\n", NOT_BLANK),
    ("body after a comment line that Git drops", "docs(plan): record the boundaries\n# note\nWhy and how.\n", NOT_BLANK),
    ("git commit -v, body right after the title",
     "docs(plan): record the boundaries\nWhy and how.\n" + TEMPLATE + "\n" + SCISSORS + "\n", NOT_BLANK),
    ("empty description", "docs(plan): \n", NOT_CONVENTIONAL),
    ("no description", "docs(plan):\n", NOT_CONVENTIONAL),
    ("no type", "record the boundaries\n", NOT_CONVENTIONAL),
    ("unknown type", "feature(plan): record the boundaries\n", NOT_CONVENTIONAL),
    ("upper-case scope", "docs(Plan): record the boundaries\n", NOT_CONVENTIONAL),
    ("title of 73 characters", TITLE_72 + "x\n", TOO_LONG),
    ("title of 73 characters followed by a body", TITLE_72 + "x\n\nBody.\n", TOO_LONG),
    ("only comments", "# nothing but a comment\n\n", NOT_CONVENTIONAL),
    ("empty message", "", NOT_CONVENTIONAL),
    ("git commit -v with an empty message", TEMPLATE + "\n" + SCISSORS + "\n", NOT_CONVENTIONAL),
]


class Hook(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)

    def run_hook(self, runner: list[str], message: str) -> subprocess.CompletedProcess[str]:
        path = Path(self.temp.name) / "COMMIT_EDITMSG"
        path.write_text(message)
        return subprocess.run([*runner, str(path)], capture_output=True, text=True)

    def test_the_hook_is_executable(self):
        self.assertTrue(os.access(HOOK, os.X_OK), HOOK)

    def test_cases(self):
        for runner in RUNNERS:
            for name, message, error in CASES:
                with self.subTest(runner=runner[0], case=name):
                    result = self.run_hook(runner, message)
                    if error is None:
                        self.assertEqual((result.returncode, result.stderr), (0, ""))
                    else:
                        self.assertEqual(result.returncode, 1, result.stderr)
                        self.assertIn(error, result.stderr)

    def test_a_missing_file_is_rejected(self):
        for runner in RUNNERS:
            with self.subTest(runner=runner[0]):
                result = subprocess.run([*runner, str(Path(self.temp.name) / "missing")], capture_output=True,
                                        text=True)
                self.assertEqual(result.returncode, 1)
                self.assertIn("expected a readable commit message file", result.stderr)


class Git(unittest.TestCase):
    """The hook as Git runs it, in a repository that uses it through core.hooksPath: with `git commit -v` the editor
    gets the message file with the scissors line and the diff; every accepted message has the header as its subject."""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        base = Path(self.temp.name).resolve()
        self.repo = base / "repo"
        self.message = base / "message.txt"
        editor = base / "editor.sh"
        # The editor types the message over the first line of the template, which Git leaves empty.
        editor.write_text(f'#!/bin/sh\n{{ cat "{self.message}"; awk \'NR > 1 || $0 != ""\' "$1"; }} > "$1.new" && '
                          'mv "$1.new" "$1"\n')
        editor.chmod(0o755)
        self.env = dict(os.environ, GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1", GIT_AUTHOR_NAME="t",
                        GIT_AUTHOR_EMAIL="t@example.invalid", GIT_COMMITTER_NAME="t",
                        GIT_COMMITTER_EMAIL="t@example.invalid", GIT_EDITOR=str(editor))
        self.git("init", "-q", "-b", "main", str(self.repo), cwd=base)
        self.git("config", "core.hooksPath", str(HOOK.parent))
        self.count = 0

    def git(self, *args: str, cwd: Path | None = None) -> subprocess.CompletedProcess[str]:
        return subprocess.run(["git", *args], cwd=cwd or self.repo, env=self.env, capture_output=True, text=True)

    def commit(self, *args: str, message: str = "") -> subprocess.CompletedProcess[str]:
        self.count += 1
        (self.repo / "f").write_text(f"{self.count}\n")
        self.assertEqual(self.git("add", "f").returncode, 0)
        self.message.write_text(message)
        return self.git("commit", "-q", *args)

    def subject(self) -> str:
        return self.git("log", "-1", "--format=%s").stdout.rstrip("\n")

    def test_git_commit_v(self):
        accepted = [("docs(plan): record the boundaries\n", "docs(plan): record the boundaries"),
                    ("docs(plan): record the boundaries\n\nWhy and how.\n", "docs(plan): record the boundaries")]
        for message, subject in accepted:
            with self.subTest(message=message):
                result = self.commit("-v", message=message)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(self.subject(), subject)
        head = self.git("rev-parse", "HEAD").stdout
        result = self.commit("-v", message="docs(plan): record the boundaries\nWhy and how.\n")
        self.assertEqual(result.returncode, 1)
        self.assertIn(NOT_BLANK, result.stderr)
        self.assertEqual(self.git("rev-parse", "HEAD").stdout, head)

    def test_git_commit_m(self):
        result = self.commit("-m", "docs(plan): record the boundaries", "-m", "Why and how.")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.subject(), "docs(plan): record the boundaries")
        result = self.commit("-m", "docs(plan): record the boundaries\nWhy and how.")
        self.assertEqual(result.returncode, 1)
        self.assertIn(NOT_BLANK, result.stderr)


if __name__ == "__main__":
    unittest.main()
