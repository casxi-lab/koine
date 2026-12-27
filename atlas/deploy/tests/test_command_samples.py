"""The owner's commands as the server writes them (koine/0.4/A02/T00 D1, cases 1 to 3): the samples of
tests/fixtures/command/ get from the ledger's JCS writer (`atlas_server.ledger.jcs`) the very text, digest and
number the browser (e2e/commands.spec.ts) and Node (tests/command/command.test.ts) give, and a text that is not
written in that form is told by it."""

import hashlib
import json
import unittest

from atlas_server import ledger as L

from .helpers import ROOT

FIXTURES = ROOT / "tests" / "fixtures" / "command"


def load(name):
    return json.loads((FIXTURES / name).read_text(encoding="utf-8"))


def canonical(text):
    """Whether `text` is the one text of what it says."""
    try:
        return L.jcs(L.parse_json(text)) == text
    except ValueError:  # JcsError is one
        return False


class CommandSamples(unittest.TestCase):
    def test_case_1_and_2_text_digest_and_number(self):
        fixture = load("commands.json")
        self.assertEqual(fixture["kinds"], 20)
        self.assertGreaterEqual(len(fixture["samples"]), 27)
        for s in fixture["samples"]:
            with self.subTest(s["name"]):
                text = L.jcs(s["command"])
                self.assertEqual(text, s["text"])
                digest = hashlib.sha256(text.encode("utf-8")).hexdigest()
                self.assertEqual(digest, s["sha256"])
                issued = s["command"]["at"].replace("-", "").replace(":", "")
                self.assertEqual(f"cmd-{issued}-{digest[:8]}", s["number"])
                self.assertTrue(canonical(text))

    def test_case_3_texts_without_a_canonical_form(self):
        rows = [r for r in load("refused.json") if r["case"] == 3]
        self.assertEqual(len(rows), 5)
        for r in rows:
            with self.subTest(r["name"]):
                self.assertFalse(canonical(r["text"]))


if __name__ == "__main__":
    unittest.main()
