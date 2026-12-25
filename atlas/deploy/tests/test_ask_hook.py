"""The hook that passes a session's question on (hooks/ask-hook.sh, koine/0.4/A03/T00 D4). A session must go on whatever
happens to the hook, so each case runs the command of the settings sample as a whole, as the session would, and expects
the exit code 0 and no output: 2 would block the question, and what a hook prints may decide about it. No collector and
no server runs in any of them."""

import json
import os
import signal
import subprocess
import tempfile
import time
import unittest
from pathlib import Path

HOOKS = Path(__file__).resolve().parent.parent / "hooks"
SAMPLE = json.loads((HOOKS / "ask-hook.settings.json").read_text())
ASKED = {
    "session_id": "00000000-0000-4000-8000-000000000001",
    "hook_event_name": "PreToolUse",
    "tool_name": "AskUserQuestion",
    "tool_input": {"questions": [
        {"question": "用哪一种？", "header": "做法", "multiSelect": False,
         "options": [{"label": "甲", "description": "快"}, {"label": "乙", "description": ""}]}]},
}
INPUT = json.dumps(ASKED).encode()


class AskHook(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.temp = Path(temp.name)
        self.install("it's a folder")  # a quote and blanks: the reader of the sample must quote too

    def install(self, folder):
        self.root = self.temp / folder
        self.checkout = self.root / "checkout"
        self.script = self.checkout / "atlas/deploy/hooks/ask-hook.sh"
        self.script.parent.mkdir(parents=True)
        self.script.write_bytes((HOOKS / "ask-hook.sh").read_bytes())
        self.asked = self.root / "state/asked"
        self.asked.mkdir(parents=True, mode=0o700)

    def command(self):
        (entry,) = SAMPLE["hooks"]["PreToolUse"]
        (hook,) = entry["hooks"]
        quoted = lambda p: str(p).replace("'", "'\\''")
        command = hook["command"].replace("<checkout>", quoted(self.checkout))
        return command.replace("<state>", quoted(self.asked.parent))

    def run_hook(self, data=INPUT, before=""):
        """Run the sample's command on `data`; the session sees neither an error nor an output."""
        done = subprocess.run(["/bin/sh", "-c", before + self.command()], input=data, capture_output=True, timeout=20)
        self.assertEqual((done.returncode, done.stdout, done.stderr), (0, b"", b""))
        return sorted(p.name for p in self.asked.iterdir()) if self.asked.is_dir() else None

    def test_the_sample_is_one_hook_on_the_question_tool_alone(self):
        self.assertEqual(list(SAMPLE), ["hooks"])
        self.assertEqual(list(SAMPLE["hooks"]), ["PreToolUse"])
        (entry,) = SAMPLE["hooks"]["PreToolUse"]
        self.assertEqual(entry["matcher"], "AskUserQuestion")
        self.assertEqual([(h["type"], h["timeout"]) for h in entry["hooks"]], [("command", 2)])

    def test_the_question_is_left_in_a_file_only_the_owner_can_read(self):
        (name,) = self.run_hook()
        self.assertRegex(name, r"^asked\.\w+\.json$")
        self.assertEqual((self.asked / name).read_bytes(), INPUT)
        self.assertEqual((self.asked / name).stat().st_mode & 0o777, 0o600)
        self.assertEqual(len(self.run_hook()), 2)  # each question has its own file

    def test_paths_of_all_kinds(self):
        for folder in ("with blanks  in it", "中文的 目录", "a \"b\" $HOME `date` \\ ; & * 'c'", "'", "-n"):
            with self.subTest(folder):
                self.install(folder)
                self.assertEqual(len(self.run_hook()), 1)
                self.script.unlink()
                self.assertEqual(len(self.run_hook()), 1)

    def test_no_directory(self):
        self.asked.rmdir()
        self.assertIsNone(self.run_hook())  # and it makes none

    @unittest.skipIf(os.geteuid() == 0, "root writes everywhere")
    def test_a_directory_that_takes_nothing(self):
        self.asked.chmod(0o500)
        self.addCleanup(self.asked.chmod, 0o700)
        self.assertEqual(self.run_hook(), [])

    def test_a_disk_that_takes_nothing(self):
        self.assertEqual(self.run_hook(before="ulimit -f 0; "), [])

    def test_an_input_that_is_too_large_or_no_json(self):
        with subprocess.Popen(["/bin/sh", "-c", self.command()], stdin=subprocess.PIPE) as hook:
            hook.stdin.write(b"x" * 3_000_000)  # all of it is read: the writer sees no broken pipe
        self.assertEqual(hook.returncode, 0)
        (name,) = [p.name for p in self.asked.iterdir()]
        self.assertEqual((self.asked / name).stat().st_size, 65536)
        self.assertEqual(len(self.run_hook(b"")), 2)
        self.assertEqual(len(self.run_hook(b"\xff\x00{")), 3)

    def test_the_script_without_the_command_around_it(self):
        for asked in (self.asked, self.root / "nowhere"):
            done = subprocess.run(["/bin/sh", self.script, asked], input=INPUT, capture_output=True, timeout=20)
            self.assertEqual((done.returncode, done.stdout, done.stderr), (0, b"", b""))
        self.assertEqual(len(list(self.asked.iterdir())), 1)

    def test_no_script(self):
        self.script.unlink()
        self.assertEqual(self.run_hook(), [])

    def test_a_script_that_fails(self):
        self.script.write_text("echo out; echo err >&2; exit 2\n")
        self.assertEqual(self.run_hook(), [])

    def test_cut_off_at_the_time_limit(self):
        # The session ends the hook after the sample's `timeout`. An input that never ends stands for what holds it up.
        with subprocess.Popen(["/bin/sh", "-c", self.command()], stdin=subprocess.PIPE, start_new_session=True) as hook:
            hook.stdin.write(b"{")
            hook.stdin.flush()
            deadline = time.monotonic() + 20
            while not list(self.asked.glob(".asked.*")):
                self.assertLess(time.monotonic(), deadline)
                time.sleep(0.01)
            os.killpg(hook.pid, signal.SIGKILL)
        self.assertEqual(list(self.asked.glob("asked.*.json")), [])  # nothing half written is found as a question


if __name__ == "__main__":
    unittest.main()
