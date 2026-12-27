"""What changed in one file of the bundle, shared by the server and the pusher (koine/0.4/A00/T03). The format is written down
in deploy/README.md, "The patch of a file".

A merge moves the commit that nearly every element of core.json names, and changes few elements otherwise. So a patch first
swaps the commits, then copies the elements that are the same after that from the old file and brings the others. The
elements are those of the file's top level and, one level further in, those of its large members. A segment says which
elements it is of, by their number, and which bytes they are: the server goes by the bytes (`apply`) and never parses a file, a
page by the numbers, as it has the old file parsed. Both come from one comparison (`make`).
"""

import codecs
import hashlib
import json
import re
from typing import NamedTuple

from .bundle import CHUNK, SHA256, Refused, is_data_path

VERSION = 1
MAX_HEAD = 4 << 20  # bytes of the head, its line end with it
MAX_SEGMENTS = 200_000
MAX_COPY = 8 << 20  # bytes one segment copies: they are in memory at once, for the commits in them
MAX_SWAPS = 16
MAX_NUMBER = 2**53 - 1  # above it a page's numbers are not exact
BIG = 64 << 10  # a member whose array or object takes more bytes is compared element by element
COMMIT = re.compile(r"[0-9a-f]{40}")
# The keys an object of JavaScript does not keep where they were written, so that a number would mean another member there.
MOVED = re.compile(r"0|[1-9][0-9]*|__proto__")
COPY, NEW = "=", "+"
CLOSE = {"[": "]", "{": "}"}


def swapper(pairs):
    """What replaces the first commit of each pair by the second in some bytes: all in one pass, each place once."""
    if not pairs:
        return lambda data: data
    to = {a.encode(): b.encode() for a, b in pairs}
    found = re.compile(b"|".join(to))
    return lambda data: found.sub(lambda m: to[m[0]], data)


# Making a patch (the pusher) ------------------------------------------------------------------------------------------------


class _Unfit(Exception):
    """A file of which no patch is made: its elements are not next to each other, or a page would count them otherwise."""


class _Level:
    """The elements of the array or object that begins at `at`: where each is, and the keys of an object."""

    def __init__(self, text, at):
        self.text, self.kind, self.spans, self.keys = text, text[at], [], []
        close, at = CLOSE[self.kind], at + 1
        self.values = []  # where the value of each member begins
        while text[at] != close:
            if self.spans:
                if text[at] != ",":
                    raise _Unfit
                at += 1
            start = at
            if self.kind == "{":
                key, at = DECODER.raw_decode(text, at)
                if not isinstance(key, str) or text[at] != ":":
                    raise _Unfit
                at += 1
                self.keys.append(key)
                self.values.append(at)
            at = self.value(at)
            self.spans.append((start, at))
        self.end = at + 1

    def value(self, at):
        return DECODER.raw_decode(self.text, at)[1]

    def name(self, i):
        """The key of the member `i`, decoded: the text has a character for each byte (`_File`)."""
        raw = self.text[self.spans[i][0]:self.values[i] - 1]
        return self.keys[i] if raw.isascii() and "\\" not in raw else json.loads(raw.encode("latin-1"))

    def countable(self):
        """Raise _Unfit unless a page counts the members in this order."""
        names = [self.name(i) for i in range(len(self.keys))]
        if len(set(names)) < len(names) or any(MOVED.fullmatch(name) for name in names):
            raise _Unfit
        return names


class _File(_Level):
    """The top level of a file, and that of the members `deep` says yes to (their key and the size of their value). Read as
    Latin-1, so that a character is a byte; the large members are read element by element, so that nothing large is made of
    them. Raises ValueError when the file is not JSON, _Unfit when it is and there is no patch of it."""

    def __init__(self, data, deep):
        try:
            text, self.inner = data.decode("latin-1"), {}
            if not text.startswith(tuple(CLOSE)):
                raise _Unfit
            super().__init__(text, 0)
            if self.end != len(text):
                raise _Unfit
            utf8 = codecs.getincrementaldecoder("utf-8")()
            for at in range(0, len(data), CHUNK):
                utf8.decode(data[at:at + CHUNK], at + CHUNK >= len(data))
            self.names = self.countable()
            number = {start: i for i, start in enumerate(self.values)}
            self.inner = {number[at]: level for at, level in self.inner.items() if deep(self.names[number[at]], level.end - at)}
            for level in self.inner.values():
                level.countable()
        except (ValueError, IndexError, RecursionError, _Unfit) as e:
            try:
                json.loads(data)  # is it JSON at all?
            except RecursionError:
                raise ValueError("nested too deeply") from None
            raise _Unfit from e

    def value(self, at):
        if self.kind == "[" or self.text[at] not in CLOSE:
            return super().value(at)
        self.inner[at] = level = _Level(self.text, at)
        return level.end


DECODER = json.JSONDecoder()


class _Parts:
    """The segments of a patch, and the text of its new elements."""

    def __init__(self, old, new):
        self.old, self.new, self.count, self.brought, self.text, self.size = old, new, 0, 0, [], 0

    def of(self, spans, had, inner=lambda i: None):
        """The parts of the elements `spans` of the new file, of which `had` are those of the old one; `inner`: the part of an
        element that is compared further in, or None."""
        parts, last, at = [], None, {}
        for i, (start, end) in enumerate(had):
            at.setdefault(self.old[start:end], i)
        for i, (start, end) in enumerate(spans):
            within = inner(i)
            if within is not None:
                parts.append(within)
                last = None
                continue
            text = self.new[start:end]
            follows = last is not None and last[0] == COPY and last[1] + last[2]
            # What comes next in the old file first: of equal elements `at` knows the first alone.
            k = follows if follows and follows < len(had) and self.old[slice(*had[follows])] == text else at.get(text)
            if k is not None and end - start <= MAX_COPY:
                if follows and k == follows and had[k][1] - last[3] <= MAX_COPY:
                    last[2], last[4] = last[2] + 1, had[k][1]
                    continue
                last = [COPY, k, 1, *had[k]]
            elif last is not None and last[0] == NEW:
                self.bring("," + text)
                last[2], last[4] = last[2] + 1, self.size
                continue
            else:
                begin = self.size
                self.bring(text)
                last = [NEW, self.brought - 1, 1, begin, self.size]
            parts.append(last)
            self.count += 1
        return parts

    def bring(self, text):
        self.text.append(text)
        self.size += len(text)
        self.brought += 1


def make(file, old, new, pairs=()):
    """The patch that makes the bytes `new` of the bytes `old` of the JSON file `file`, after `pairs` of commits (old, new) are
    swapped; None when the whole file is to be sent, as without `old`. Raises ValueError when `new` is not JSON."""
    try:
        after = _File(new, lambda key, size: size > BIG)
    except _Unfit:
        return None
    if old is None:
        return None
    to = {a: b for a, b in pairs if a != b}
    swaps = [(a, b) for a, b in to.items() if a.encode() in old and b not in to][:MAX_SWAPS]
    named = {after.names[i] for i in after.inner}
    try:
        before = _File(swapper(swaps)(old), lambda key, size: key in named)
    except (ValueError, _Unfit):
        return None
    if before.kind != after.kind:
        return None
    parts, had = _Parts(before.text, after.text), {before.names[i]: i for i in before.inner}

    def inner(i):
        level = after.inner.get(i)
        if level is None:
            return None
        key = after.names[i]
        whence = had.get(key)
        there = before.inner.get(whence)
        if there is None or there.kind != level.kind:
            whence, there = None, None
        return {"key": key, "from": whence, "is": level.kind, "count": len(level.spans),
                "parts": parts.of(level.spans, there.spans if there else [])}

    for i in after.inner:
        start, value = after.spans[i][0], after.values[i]
        if json.dumps(after.names[i], ensure_ascii=False) + ":" != new[start:value].decode():
            return None  # written in another way than `head` would write it, or half a surrogate pair, which it cannot write
    body = {"is": after.kind, "count": len(after.spans), "parts": parts.of(after.spans, before.spans, inner)}
    if parts.count > MAX_SEGMENTS:
        return None
    line = _dumps({"v": VERSION, "file": file, "old": _entry(old), "new": _entry(new), "swap": swaps, "body": body}) + b"\n"
    if len(line) > MAX_HEAD or 2 * (len(line) + parts.size) > len(new):
        return None
    return line + "".join(parts.text).encode("latin-1")


def _dumps(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode()


def _key(name):
    return _dumps(name) + b":"


def _entry(data):
    return [len(data), hashlib.sha256(data).hexdigest()]


# Reading one (the server) ---------------------------------------------------------------------------------------------------


class Head(NamedTuple):
    """The head of a patch, checked. `old`, `new`: the size and SHA-256 of the two files. `steps`: what the new file is made of
    in its order, bytes as they are or (copied, start, end). `text`: the size of the text behind the head."""
    file: str
    old: tuple
    new: tuple
    swap: list
    steps: list
    text: int


def head(line):
    """Read the head of a patch, its first line. Every number in it is checked, and that the parts make as many bytes as the
    new file has, so that nothing has to be written to find out. Raises Refused."""
    if len(line) > MAX_HEAD or not line.endswith(b"\n"):
        raise Refused(400, f"the head of a patch is one line of at most {MAX_HEAD >> 20} MiB")
    try:
        value = json.loads(line)
    except (ValueError, RecursionError):
        raise Refused(400, "the head of a patch is not JSON") from None
    given = _object(value, "a patch", "v", "file", "old", "new", "swap", "body")
    if given["v"] != VERSION or type(given["v"]) is not int:
        raise Refused(400, f"the format of a patch is {VERSION}")
    if not is_data_path(given["file"]):
        raise Refused(400, "the file of a patch is not a bundle path")
    old, new = _sized(given["old"]), _sized(given["new"])
    reader = _Reader(old[0])
    reader.level(given["body"], None)
    if reader.length != new[0]:
        raise Refused(413, f"the patch of {given['file']} makes {reader.length} bytes of {new[0]}")
    return Head(given["file"], old, new, _swaps(given["swap"]), reader.steps, reader.text)


def apply(head, old, body, out):
    """Write the new file to `out` (its `write`), from the open old file and the text behind the head; no more than a segment
    of it is in memory at once."""
    swap, held = swapper(head.swap), bytearray()
    for step in head.steps:
        if isinstance(step, bytes):
            held += step
            continue
        copied, start, end = step
        if copied:
            old.seek(start)
            data = old.read(end - start)
            if len(data) < end - start:
                raise Refused(422, f"the stored {head.file} is shorter than it was")
            held += swap(data)
        else:
            while start < end:
                data = body.read(min(end - start, CHUNK))
                if not data:
                    raise Refused(400, f"the patch of {head.file} ends too early")
                held += data
                start += len(data)
                if len(held) >= CHUNK:
                    out.write(held)
                    held = bytearray()
        if len(held) >= CHUNK:
            out.write(held)
            held = bytearray()
    out.write(held)


class _Reader:
    """Goes through the levels of a head: the steps they are, the bytes they make, and the text they take."""

    def __init__(self, old):
        self.old, self.steps, self.length, self.text, self.brought, self.segments = old, [], 0, 0, 0, 0

    def plain(self, data):
        self.steps.append(data)
        self.length += len(data)

    def level(self, value, key):
        """One level: the file's (`key` is None), or that of a member, which has no other in it and says by `from` which member
        of the old file it copies from."""
        names = ("is", "count", "parts") if key is None else ("key", "from", "is", "count", "parts")
        level = _object(value, "a level", *names)
        kind, parts = level["is"], level["parts"]
        if kind not in ("[", "{") or not isinstance(parts, list):
            raise Refused(400, "a level of a patch is of an array or an object, in parts")
        if key is not None and level["from"] is not None:
            _number(level["from"])
        try:
            self.plain((b"" if key is None else _key(key)) + kind.encode())
        except UnicodeEncodeError:  # half a surrogate pair
            raise Refused(400, "a key of a patch is not text") from None
        count = 0
        for i, part in enumerate(parts):
            if i:
                self.plain(b",")
            if isinstance(part, dict) and key is None and kind == "{":
                if not isinstance(part.get("key"), str):
                    raise Refused(400, "a member of a patch has a key")
                self.level(part, part["key"])
                count += 1
            else:
                count += self.segment(part, key is None or level["from"] is not None)
        self.plain(CLOSE[kind].encode())
        if count != _number(level["count"]):
            raise Refused(400, f"a level of a patch has {count} elements and says otherwise")

    def segment(self, part, copies):
        """One segment; returns how many elements it is of. New elements come in the order of the text, without a gap."""
        if not isinstance(part, list) or len(part) != 5 or part[0] not in (COPY, NEW):
            raise Refused(400, "a segment of a patch is [\"=\" or \"+\", first, count, start, end]")
        first, count, start, end = map(_number, part[1:])
        self.segments += 1
        if self.segments > MAX_SEGMENTS:
            raise Refused(400, f"a patch has at most {MAX_SEGMENTS} segments")
        if count == 0 or start >= end:
            raise Refused(400, "a segment of a patch is empty")
        if part[0] == COPY:
            if not copies or end > self.old:
                raise Refused(400, "a segment of a patch copies what the old file does not have")
            if end - start > MAX_COPY:
                raise Refused(400, f"a segment of a patch copies more than {MAX_COPY >> 20} MiB")
        else:
            if (first, start) != (self.brought, self.text):
                raise Refused(400, "the new elements of a patch are not in order")
            self.brought, self.text = first + count, end
        self.steps.append((part[0] == COPY, start, end))
        self.length += end - start
        return count


def _object(value, what, *keys):
    if not isinstance(value, dict) or set(value) != set(keys):
        raise Refused(400, f"{what} has exactly {', '.join(keys)}")
    return value


def _number(value):
    if type(value) is not int or not 0 <= value <= MAX_NUMBER:
        raise Refused(400, "a number of a patch is not a whole one from 0 to 2^53 - 1")
    return value


def _sized(value):
    if not isinstance(value, list) or len(value) != 2 or not isinstance(value[1], str) or not SHA256.fullmatch(value[1]):
        raise Refused(400, "a file of a patch is [bytes, SHA-256]")
    return _number(value[0]), value[1]


def _swaps(value):
    if not isinstance(value, list) or len(value) > MAX_SWAPS or not all(
            isinstance(pair, list) and len(pair) == 2 and all(isinstance(c, str) and COMMIT.fullmatch(c) for c in pair) for pair in value):
        raise Refused(400, f"a patch swaps at most {MAX_SWAPS} pairs of commits")
    olds = {a for a, _ in value}
    if len(olds) < len(value) or any(b in olds for _, b in value):
        raise Refused(400, "a commit is swapped twice")
    return value
