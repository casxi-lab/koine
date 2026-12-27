"""The patch of a file (atlas_server/patch.py; koine/0.4/A00/T03): applied by the bytes, as the server does, and by the
numbers of the elements, as a page does, it gives the new file; and a head that is wrong in any way is refused."""

import hashlib
import io
import json
import random
import unittest
from unittest import mock

from atlas_server import patch
from atlas_server.bundle import Refused

FILE = "core.json"
A, B, C, D = (c * 40 for c in "abcd")
WORDS = ["plan", "状态", "a \"quoted\" word", "back\\slash", "line\nend", "\u2028", "😀", "", "0", "commit", A, C]


def text(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode()


def by_bytes(data, old):
    body, out = io.BytesIO(data), io.BytesIO()
    head = patch.head(body.readline())
    patch.apply(head, io.BytesIO(old), body, out)
    return out.getvalue()


def by_numbers(data, old):
    """What a page makes of it, from the old file parsed and the numbers of the elements in the head."""
    line, new = data.split(b"\n", 1)
    head = json.loads(line)
    swap = patch.swapper(head["swap"])

    def commits(value):
        if isinstance(value, str):
            return swap(value.encode()).decode()
        if isinstance(value, dict):
            return {commits(k): commits(v) for k, v in value.items()}
        return [commits(v) for v in value] if isinstance(value, (list, tuple)) else value

    def elements(value):
        return [list(member) for member in value.items()] if isinstance(value, dict) else value

    def level(of, had):
        out = []
        for part in of["parts"]:
            if isinstance(part, dict):
                out.append([part["key"], level(part, [] if part["from"] is None else elements(before[part["from"]][1]))])
                continue
            kind, first, count, start, end = part
            got = (commits(had[first:first + count]) if kind == "=" else
                   elements(json.loads(of["is"].encode() + new[start:end] + patch.CLOSE[of["is"]].encode())))
            assert len(got) == count
            out += got
        assert len(out) == of["count"]
        return dict(out) if of["is"] == "{" else out

    before = elements(json.loads(old))
    return text(level(head["body"], before))


class RandomJson:
    def __init__(self, seed):
        self.r = random.Random(seed)

    def leaf(self):
        r = self.r
        return r.choice([None, True, False, -r.randrange(10**6), r.random() * 10 ** r.randrange(-12, 25), " ".join(r.choices(WORDS, k=r.randrange(9)))])

    def key(self):
        return self.r.choice(["", "é", "k\"", "\\", A, ""]) + f"key-{self.r.randrange(10**6)}"

    def value(self, deep=2):
        kind = self.r.randrange(4) if deep else 0
        if kind == 1:
            return [self.value(deep - 1) for _ in range(self.r.randrange(5))]
        return {self.key(): self.value(deep - 1) for _ in range(self.r.randrange(5))} if kind == 2 else self.leaf()

    def many(self, kind):
        n = self.r.choice([0, 1, 3, 30])
        return [self.value() for _ in range(n)] if kind is list else {self.key(): self.value() for _ in range(n)}

    def file(self):
        r = self.r
        if r.random() < 0.2:
            return self.many(list)
        return {self.key(): self.many(r.choice([list, dict])) if r.random() < 0.5 else self.value() for _ in range(r.randrange(12))}

    def change(self, value, deep=1):
        """The same with some elements changed, added, removed and in another order."""
        r, items = self.r, list(value.items()) if isinstance(value, dict) else list(enumerate(value))
        items = [(k, self.change(v, 0) if deep and isinstance(v, (dict, list)) and r.random() < 0.7 else v) for k, v in items]
        for _ in range(r.randrange(4)):
            at = r.randrange(len(items) + 1)
            what = r.randrange(5)
            if what == 0 or not items:
                items.insert(at, (self.key(), self.value()))
            elif what == 1:
                items.pop(at - 1)
            elif what == 2:
                items[at - 1] = items[at - 1][0], self.value()
            elif what == 3:
                items.append(items.pop(at - 1))
            else:  # the member is another kind now
                items[at - 1] = items[at - 1][0], self.many(r.choice([list, dict]))
        return dict(items) if isinstance(value, dict) else [v for _, v in items]


class PatchCase(unittest.TestCase):
    big = 200

    def setUp(self):
        big = mock.patch.object(patch, "BIG", self.big)
        big.start()
        self.addCleanup(big.stop)

    def made(self, old, new, pairs=()):
        """The patch, after both ways of applying it gave the new file; None when there is none."""
        old, new = (value if isinstance(value, bytes) else text(value) for value in (old, new))
        data = patch.make(FILE, old, new, pairs)
        if data is not None:
            self.assertEqual(by_bytes(data, old), new)
            self.assertEqual(by_numbers(data, old), new)
            self.assertLessEqual(2 * len(data), len(new))
        return data

    @staticmethod
    def head_of(data):
        return json.loads(data.split(b"\n", 1)[0])


class MakeTest(PatchCase):
    def test_random_files_come_out_the_same_both_ways(self):
        # case 26 (the server's half). Padded, as a patch over half of its file is not made.
        made = 0
        for seed in range(400):
            with self.subTest(seed):
                r = RandomJson(seed)
                old = r.file()
                new = json.loads(text(r.change(old)).replace(A.encode(), B.encode()))
                pad = {"pad": ["p" * 90] * 400}
                old, new = ({**f, **pad} if isinstance(f, dict) else [*f, *pad["pad"]] for f in (old, new))
                made += self.made(old, new, [(A, B)]) is not None
        self.assertGreater(made, 300)

    def test_what_a_merge_does_to_core_json(self):
        entities = [{"id": f"e{n}", "src": {"sha": A, "line": n}, "text": "x" * 80} for n in range(200)]
        old = {"schema": 1, "generatedAt": "1", "heads": {"koine": A}, "entities": entities, "edges": [1] * 300}
        new = json.loads(text(old).replace(A.encode(), B.encode()))
        new["generatedAt"] = "2"
        new["entities"][7]["text"] = "changed"
        new["entities"].insert(100, {"id": "new"})
        data = self.made(old, new, [(A, B)])
        head = self.head_of(data)
        self.assertEqual(head["swap"], [[A, B]])
        heads, entity = head["body"]["parts"][2], head["body"]["parts"][3]
        self.assertEqual((heads[:3], entity["key"], entity["from"], entity["count"]), (["=", 2, 1], "entities", 3, 201))
        self.assertEqual([part[:3] for part in entity["parts"]],
                         [["=", 0, 7], ["+", 1, 1], ["=", 8, 92], ["+", 2, 1], ["=", 100, 100]])
        self.assertLess(len(data), 1500)
        # Without the swap nearly every element is another.
        self.assertIsNone(self.made(old, new))

    def test_commits_are_swapped_at_once_and_each_place_once(self):
        # Design row 5: values and keys; of a -> b and b -> c the first is left out, or its places would be swapped twice.
        pad = ["p" * 90] * 50
        old = [A, B, {A: C, "k": B}, f"{A} {C}", *pad]
        data = self.made(old, [B, C, {A: D, "k": C}, f"{A} {D}", *pad], [(A, B), (B, C), (C, D)])
        self.assertEqual(self.head_of(data)["swap"], [[C, D]])
        data = self.made(old, [D, B, {D: C, "k": B}, f"{D} {C}", *pad], [(A, D), (D, D)])
        self.assertEqual((self.head_of(data)["swap"], self.head_of(data)["body"]["parts"]), ([[A, D]], [["=", 0, 54, 1, len(text(old)) - 1]]))
        # At most 16, and only those the old file has.
        many = [(f"{n:040x}", f"{n + 100:040x}") for n in range(20)]
        data = self.made([a for a, _ in many] + pad, [b for _, b in many] + pad, many)
        self.assertEqual(len(self.head_of(data)["swap"]), 16)
        self.assertEqual(self.head_of(self.made([1, *pad], [2, *pad], many))["swap"], [])

    def test_a_copy_is_no_longer_than_a_segment_may_be(self):
        # Design row 7: split between two elements; one that is longer itself is brought.
        with mock.patch.object(patch, "MAX_COPY", 1000):
            old = ["p" * 298] * 40
            parts = self.head_of(self.made(old, ["new", *old]))["body"]["parts"]
            self.assertEqual([part[:3] for part in parts], [["+", 0, 1], *[["=", n, 3] for n in range(0, 39, 3)], ["=", 39, 1]])
            old = ["q" * 1001, *["p" * 298] * 40]
            self.assertEqual(self.head_of(self.made(old, old))["body"]["parts"][0][:3], ["+", 0, 1])

    def test_members_that_are_new_gone_or_of_another_kind(self):
        many, pad = ["m" * 90] * 10, ["p" * 90] * 100
        for old, new, whence in (({"pad": pad}, {"pad": pad, "many": many}, None), ({"many": many, "pad": pad}, {"pad": pad}, "gone"),
                                 ({"many": {"a": 1}, "pad": pad}, {"many": many, "pad": pad}, None), ({"many": [], "pad": pad}, {"many": many, "pad": pad}, 0),
                                 ({"many": "text", "pad": pad}, {"many": many, "pad": pad}, None), ({"x": 1, "many": many[:1], "pad": pad}, {"many": many, "pad": pad}, 1)):
            with self.subTest(old=text(old)[:40], new=text(new)[:40]):
                parts = self.head_of(self.made(old, new))["body"]["parts"]
                self.assertEqual(next((p["from"] for p in parts if isinstance(p, dict) and p["key"] == "many"), "gone"), whence)
        # Of equal elements the run goes on.
        self.assertEqual(self.head_of(self.made({"pad": pad}, {"pad": pad}))["body"]["parts"][0]["parts"], [["=", 0, 100, 8, 8 + 93 * 100 - 1]])

    def test_empty_files_and_values(self):
        pad = {"pad": "p" * 2000}
        for old, new in (({}, {}), ([], []), ({"a": []}, {"a": {}}), ([], {}), ({}, [])):
            self.assertIsNone(self.made(old, new))  # a head is longer than these
        self.made({"a": [], "b": {}, "c": -1.5e-7, **pad}, {"b": {}, "a": [], "d": None, **pad})
        self.made({"a": [[]], **pad}, {"a": [[], {}], **pad})

    def test_when_the_whole_file_is_sent(self):
        # Design row 6, and case 26: keys that a page keeps in another order, and equal ones.
        pad, plain = ["p" * 90] * 30, {"a": 1, "pad": "p" * 3000}
        self.assertIsNotNone(self.made(plain, {**plain, "a": 2}))
        self.assertIsNone(patch.make(FILE, None, text(plain)))
        for key in ("0", "17", "4294967296", "__proto__"):
            for one in ({**plain, key: 1}, {**plain, "deep": {key: pad}}):
                with self.subTest(key=key, one=text(one)[-20:]):
                    self.assertIsNone(self.made(one, {**one, "a": 2}))
                    self.assertIsNone(self.made(one, {**plain, "a": 2} if key in one else {**plain, "deep": {"k": pad}}))
        for key in ("01", "-1", "1.5", "1e3", "proto"):
            self.assertIsNotNone(self.made({**plain, key: 1}, {**plain, key: 1, "a": 2}), key)
        # In a small member they are no elements of their own.
        self.assertIsNotNone(self.made({**plain, "deep": {"0": 1}}, {**plain, "deep": {"0": 1}, "a": 2}))
        whole = text(plain)
        for twice in (whole[:-1] + b',"a":1}', whole[:-1] + b',"\\u0061":1}'):
            self.assertIsNone(self.made(whole, twice))
            self.assertIsNone(self.made(twice, whole))
        # Written otherwise than JSON.stringify writes, and more than half of it new.
        self.assertIsNone(self.made(plain, json.dumps(plain).encode()))
        self.assertIsNone(self.made(whole.replace(b'"pad"', b'"p\\u0061d"'), plain))
        self.assertIsNone(self.made([1], pad))
        self.assertIsNone(self.made(b"not JSON", plain))
        half = {**plain, "\ud800": ["p" * 90] * 800}  # a large member's key is half a surrogate pair, which is JSON as an escape
        self.assertIsNone(self.made(*(json.dumps(value, separators=(",", ":")).encode() for value in (half, {**half, "a": 2}))))
        with mock.patch.object(patch, "MAX_SEGMENTS", 2):
            self.assertIsNone(self.made(plain, {"x": 1, "a": 1, "y": 1, "pad": plain["pad"]}))
        with mock.patch.object(patch, "MAX_HEAD", 100):
            self.assertIsNone(self.made(plain, {**plain, "a": 2}))

    def test_a_new_file_that_is_not_json_is_found_out(self):
        good = text({"a": [1, 2], "b": "é"})
        for bad in (b"", b"{", good[:-1], good + b"x", good.replace(b"1,2", b"1,,2"), good.replace(b"1,2", b"1 2"), good.replace(b":", b"", 1),
                    good.replace("é".encode(), b"\xe9"), b'{"a":[}]', b"[" * 100_000):
            for old in (None, good):
                with self.subTest(bad=bad[:30], old=old), self.assertRaises(ValueError):
                    patch.make(FILE, old, bad)


class HeadTest(PatchCase):
    """case 32: what the head of a patch may not be, each a 400, but for a length that is not the new file's (case 30, 413)."""

    def setUp(self):
        super().setUp()
        self.old = {"a": 1, "many": ["m" * 90] * 40, "b": A}
        self.new = {"a": 2, "many": [*self.old["many"], "one more"], "b": B}
        self.data = self.made(self.old, self.new, [(A, B)])
        self.head = self.head_of(self.data)

    def refused(self, head, status=400, why="."):
        with self.assertRaises(Refused) as caught:
            patch.head(head if isinstance(head, bytes) else text(head) + b"\n")
        self.assertEqual(caught.exception.status, status, str(caught.exception))
        self.assertRegex(str(caught.exception), why)

    def changed(self, *path, to):
        head = json.loads(text(self.head))
        at = head
        for key in path[:-1]:
            at = at[key]
        at[path[-1]] = to
        return head

    def test_the_head_as_it_is(self):
        head = patch.head(self.data.split(b"\n", 1)[0] + b"\n")
        self.assertEqual((head.file, head.new, head.text), (FILE, (len(text(self.new)), hashlib.sha256(text(self.new)).hexdigest()), len(b'"a":2"one more"')))
        self.assertEqual(self.head["body"]["parts"][0][0], "+")

    def test_ranges(self):
        size, member = len(text(self.old)), self.head["body"]["parts"][1]
        self.assertEqual(member["parts"][0][:3], ["=", 0, 40])
        at = ("body", "parts", 1, "parts", 0)
        for part, why in (([0, 40, 5, size + 1], "does not have"), ([0, 40, -1, 9], "whole one"), ([-1, 40, 5, 9], "whole one"), ([0, 40, 9, 9], "empty"), ([0, 40, 9, 5], "empty"),
                          ([0, 0, 5, 9], "empty"), ([0, True, 5, 9], "whole one"), ([0, 40, 5.0, 9], "whole one"), ([0, 40, "5", 9], "whole one"), ([0, 40, 5], "is \\["), ([0, 40, 0, 10**15], "does not have"), ([0, 40, 0, 10**30], "whole one")):
            with self.subTest(part):
                self.refused(self.changed(*at, to=["=", *part]), why=why)
        for part in (["+", 0, 1, 0, 9], ["+", 1, 1, 0, 9], ["+", 1, 1, 7, 9], ["+", 2, 1, 5, 9]):  # not where the last one ended
            self.refused(self.changed("body", "parts", 1, "parts", 1, to=part), why="not in order")
        for part in (None, 5, "=", [], ["*", 0, 1, 0, 1], {"key": "x"}):
            self.refused(self.changed(*at, to=part))
        with mock.patch.object(patch, "MAX_COPY", 1000):
            self.refused(self.head, why="more than")

    def test_counts_and_sizes(self):
        with mock.patch.object(patch, "MAX_SEGMENTS", 2):
            self.refused(self.head, why="at most 2 segments")
        self.refused(b'"' + b"x" * patch.MAX_HEAD + b'"\n', why="one line of at most 4 MiB")
        self.refused(text(self.head), why="one line")  # it goes on
        self.refused(self.changed("body", "count", to=4), why="has 3 elements")
        self.refused(self.changed("body", "parts", 1, "count", to=40), why="has 41 elements")
        self.refused(self.changed("new", 0, to=len(text(self.new)) + 1), 413, "makes")
        short = self.changed("body", "parts", 1, "parts", 0, 4, to=self.head["body"]["parts"][1]["parts"][0][4] - 1)
        self.refused(short, 413, "makes")
        # Beyond what a page's numbers are exact for; Python writes none of over 4300 digits, and the sum of these is one.
        self.refused(self.changed("body", "parts", 0, 2, to=2**53), why="a number of a patch")
        self.refused(self.changed("body", "parts", to=[["=", 0, int("9" * 4299), 1, 9]] * 12), why="a number of a patch")

    def test_shapes(self):
        self.refused(b"not JSON\n", why="not JSON")
        self.refused(b"\xff\n", why="not JSON")
        for bad in (b"[" * 100_000 + b"\n", b'{"v":' * 100_000 + b"\n"):
            self.refused(bad, why="not JSON")
        for bad in ([], None, 1, {}, {**self.head, "more": 1}, {k: v for k, v in self.head.items() if k != "swap"}):
            self.refused(bad, why="has exactly")
        for path, to in ((("v",), 2), (("v",), True), (("file",), "../core.json"), (("file",), "manifest.json"), (("file",), None), (("old",), [1]), (("old",), [-1, "a" * 64]),
                         (("new", 1), "a" * 63), (("new", 1), "A" * 64), (("body",), []), (("body", "is"), "("), (("body", "is"), None), (("body", "parts"), {}), (("body", "count"), "3"),
                         (("body", "is"), "["), (("body", "parts", 1, "key"), 5), (("body", "parts", 1, "key"), "\ud800"), (("body", "parts", 1, "from"), -1), (("body", "parts", 1, "from"), None),
                         (("body", "parts", 1, "parts", 0), self.head["body"]["parts"][1])):
            with self.subTest(path=path, to=to if not isinstance(to, dict) else "a member"):
                head = self.changed(*path, to=to)
                self.refused(json.dumps(head).encode() + b"\n")

    def test_swaps(self):
        many = [[f"{n:040x}", f"{n + 100:040x}"] for n in range(17)]
        for to in ("x", [A], [[A]], [[A, B, C]], [[A, "b" * 39]], [["A" * 40, B]], [[A, "g" * 40]], [[A, None]], many, [[A, B], [A, C]], [[A, B], [B, C]], [[A, A]]):
            with self.subTest(to):
                self.refused(self.changed("swap", to=to))

    def test_what_is_not_there_when_it_is_applied(self):
        line, new = self.data.split(b"\n", 1)
        for old, body, status in ((text(self.old)[:-50], new, 422), (text(self.old), new[:-1], 400), (text(self.old), b"", 400)):
            with self.assertRaises(Refused) as caught:
                patch.apply(patch.head(line + b"\n"), io.BytesIO(old), io.BytesIO(body), io.BytesIO())
            self.assertEqual(caught.exception.status, status)


if __name__ == "__main__":
    unittest.main()
