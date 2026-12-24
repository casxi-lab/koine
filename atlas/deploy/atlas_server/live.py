"""GET /api/live: what an open page follows, so that it shows new facts without loading again.

A page first loads from the top (no query): the ledger's projection at one seq, and the topics. It then
asks again and again with the seq and the mark it holds, and each answer brings the events stored since and
the topics that changed; with nothing new the request waits, at most WAIT seconds. The page applies the
events itself (atlas/shared/ledger/projection.ts).

Events: the hub keeps the last KEEP in memory, read from the store at start, so a restart of the server does
not make the open pages load again. A page whose seq is outside what is kept, or past the ledger's head, is
told to (`reload`).

Topics: facts outside the ledger, by name, each with its current value only and no history. A topic is added
by calling `Hub.publish(name, value)` whenever its value may have changed. The mark says which values a page
has seen: `<this start>.<count>`, opaque to the page; one of another start counts as none seen.

One thread follows the ledger through its public methods and every page waits on the hub alone, so the number
of open pages does not change what the store is asked. This path only reads: it stores nothing anywhere.
"""

import gzip
import json
import re
import secrets
import threading
import zlib
from urllib.parse import parse_qs

from . import ledger as ledger_mod
from .bundle import Refused

PATH = "/api/live"
KEEP = 2000  # events kept, about a day of writing
BATCH = 500  # events in one answer, and in one read of the store
WAIT = 25  # seconds a request with nothing new is held
FOLLOW = 1  # seconds the thread waits in the ledger at a time, so that close() gets it back soon
RETRY = 5  # seconds before a ledger that cannot be read is tried again
GZIP_MIN = 1024
SEQ = re.compile(r"[0-9]{1,16}")
MARK = re.compile(r"([0-9a-f]{16})\.([0-9]{1,16})")
BEHIND = "the store does not hold the events up to the ledger's head"


class Unread(Exception):
    """The ledger cannot be read at the moment: `why` is the error, which the hub logged when it began."""

    def __init__(self, why):
        super().__init__(type(why).__name__)
        self.why = why


def parse(query):
    """(after, mark) of a query string, (None, None) for a load from the top."""
    given = parse_qs(query, keep_blank_values=True)
    if set(given) - {"after", "mark"} or any(len(values) > 1 for values in given.values()):
        raise Refused(400, "the query is empty, or after=<seq>&mark=<mark>, each once")
    if not given:
        return None, None
    after = given.get("after", [""])[0]
    if not SEQ.fullmatch(after):
        raise Refused(400, "after is a seq ≥ 0")
    return int(after), given.get("mark", [""])[0]


def _json(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode()


class _Base:
    """The ledger's part of a load from the top, encoded and compressed once per seq; `whole` completes it with
    the part that is never kept (the topics). The answer is one gzip member, because a browser may read only the
    first of several: the compressor stops after the ledger's part and each answer goes on from a copy of it."""

    def __init__(self, value):
        self.key = value["seq"], value["hash"]
        self.text = _json(value)[:-1]
        self.compressor = zlib.compressobj(6, zlib.DEFLATED, 31)  # 31: the gzip format
        self.packed = self.compressor.compress(self.text) + self.compressor.flush(zlib.Z_SYNC_FLUSH)

    def whole(self, rest, gz):
        rest = b"," + _json(rest)[1:]
        if not gz:
            return self.text + rest
        end = self.compressor.copy()
        return self.packed + end.compress(rest) + end.flush()


class Hub:
    """The recent events and the topics, and the pages waiting for the next ones.

    `build`: the server's commit, in every answer. `ledger`: a ledger.Ledger, or None (topics only). `keep`:
    events kept (tests give less). `waiter`, `wait_hook`: a page's wait and its start, `pause`: the wait before
    the ledger is tried again (tests). `log`: one line when the ledger can no longer be read, and one when it
    can again.
    """

    def __init__(self, build, ledger=None, keep=KEEP, waiter=None, wait_hook=None, pause=None, log=None):
        self.build = build
        self.ledger = ledger
        self.keep = keep
        self.waiter = waiter or (lambda cond, predicate, timeout: cond.wait_for(predicate, timeout))
        self.wait_hook = wait_hook
        self._stop = threading.Event()
        self.pause = pause or self._stop.wait
        self.log = log or (lambda line: None)
        # The ledger is never called with _cond held: its own lock is held for as long as a rebuild request takes.
        self._cond = threading.Condition()
        self._start = secrets.token_hex(8)
        self._count = 0
        self._topics = {}  # name -> (the count it last changed at, its value)
        self._events = []  # the last `keep` events, without a gap
        self._floor = 0  # the seq before the first of them
        self._seq = self._hash = None  # the last of them; None until the ledger is first read
        self._reads = 0  # how many times the events were read anew
        self._failure = None
        self._base = None
        self._base_lock = threading.Lock()
        self._thread = None
        if ledger is not None:
            self._thread = threading.Thread(target=self._follow, name="live-follower", daemon=True)
            self._thread.start()

    @property
    def closed(self):
        return self._stop.is_set()

    def close(self):
        """Answer every waiting page now and end the thread. To be called before the ledger closes: a thread
        that asks a closed ledger would never come back."""
        with self._cond:
            self._stop.set()
            self._cond.notify_all()
        if self._thread is not None:
            self._thread.join()

    def publish(self, name, value):
        """Make `value` (JSON, not changed afterwards) the topic's current one; the same value wakes nobody."""
        with self._cond:
            if name in self._topics and self._topics[name][1] == value:
                return
            self._count += 1
            self._topics[name] = self._count, value
            self._cond.notify_all()

    # the ledger's follower (its own thread)

    def _follow(self):
        while not self._stop.is_set():
            try:
                self._turn()
            except Exception as e:  # the store, a refusal or a bug: the pages are told, and the thread goes on
                self._fail(e)
                self.pause(RETRY)

    def _turn(self):
        """Take in the events stored since the last one here, or read them anew: at first, and when the ledger is
        no longer the one they came from (its head went back, or another event follows the last one here)."""
        if self._seq is not None:
            # After a failure the first good read, not the next event, ends it.
            got = self.ledger.wait(self._seq, FOLLOW if self._failure is None else 0, BATCH)
            # The store may already show an event the ledger has not taken in: left for the next turn, so that
            # the events here never pass the ledger's head.
            events = [e for e in got["events"] if e["seq"] <= got["seq"]]
            if got["seq"] > self._seq and not events:
                raise ledger_mod.Unavailable(BEHIND)
            if got["seq"] >= self._seq and (not events or events[0]["prev"] == self._hash):
                return self._take(events)
        # A wait past any seq gives the head, as head() does, but first connects a ledger that started without its
        # store, and raises when it cannot be read.
        head = self.ledger.wait(ledger_mod.MAX_SAFE, 0)["seq"]
        floor = max(0, head - self.keep)
        events = []
        while floor + len(events) < head:
            at = floor + len(events)
            batch = self.ledger.events_after(at, min(BATCH, head - at))
            if not batch:
                raise ledger_mod.Unavailable(BEHIND)
            events += batch
        self._take(events, floor)

    def _take(self, events, floor=None):
        """Add the events, or put them in the place of all those here (`floor` given)."""
        with self._cond:
            if floor is not None:
                self._events, self._floor = [], floor
                self._reads += 1
            self._events += events
            over = len(self._events) - self.keep
            if over > 0:
                del self._events[:over]
                self._floor += over
            self._seq = self._floor + len(self._events)
            self._hash = self._events[-1]["hash"] if self._events else self.ledger.spec.zero_hash
            again, self._failure = self._failure is not None, None
            if events or floor is not None or again:
                self._cond.notify_all()
        if again:
            self.log(f"live: the ledger is read again, seq {self._seq}")

    def _fail(self, e):
        with self._cond:
            began = type(self._failure) is not type(e)
            self._failure = e
            self._cond.notify_all()
        if began:  # not every RETRY seconds for as long as it lasts
            # A refusal's text is the ledger's own account (why it is broken), which the pages are not given.
            why = f": {e}" if isinstance(e, ledger_mod.Refused) else ""
            self.log(f"live: the ledger cannot be read ({type(e).__name__}{why})")

    # the pages (each request on a thread of its own)

    def answer(self, after, mark, gz=False):
        """(body, whether it is gzip) for what `parse` gave; Unread, or what the ledger raises, when it cannot
        be read."""
        with self._cond:
            if self._stop.is_set():
                raise Unread(ledger_mod.Unavailable("the server is stopping"))
            if self._failure is not None:
                raise Unread(self._failure)
        if after is not None:
            value = self._poll(after, mark)
        elif self.ledger is not None:
            base = self._current_base()
            return base.whole(self._top(), gz), gz
        else:
            value = self._top()
        body = _json(value)
        return (gzip.compress(body, 6, mtime=0), True) if gz and len(body) > GZIP_MIN else (body, False)

    def _top(self):
        with self._cond:
            return {"build": self.build, "mark": self._mark(), "topics": self._changed(None)}

    def _current_base(self):
        """The ledger's part at its head now; pages that load at the same time wait for one encoding."""
        with self._base_lock:
            head = self.ledger.head()
            if self._base is None or self._base.key != (head["seq"], head["hash"]):
                state = self.ledger.state()
                self._base = _Base({"seq": state["seq"], "hash": state["hash"], "at": self._at(state["seq"], state["hash"]),
                                    "spec": self.ledger.spec.data, "projection": state["projection"]})
            return self._base

    def _at(self, seq, hash_):
        """When the event at `seq` happened (its `at`); None for the empty ledger."""
        if seq == 0:
            return None
        with self._cond:
            i = seq - self._floor - 1
            event = self._events[i] if 0 <= i < len(self._events) else None
        if event is None or event["hash"] != hash_:  # not taken in yet
            event = next(iter(self.ledger.events_after(seq - 1, 1)), None)
            if event is None or event["hash"] != hash_:
                raise ledger_mod.Unavailable(BEHIND)
        return event["at"]

    def _poll(self, after, mark):
        if self._beyond(after):
            return self._reload()
        with self._cond:
            reads = self._reads

            def due():
                return (self._stop.is_set() or self._failure is not None or self._reads != reads
                        or (self._seq is not None and self._seq > after) or bool(self._changed(mark)))

            if not due():
                if self.wait_hook:
                    self.wait_hook()
                self.waiter(self._cond, due, WAIT)
            if self._failure is not None:
                raise Unread(self._failure)
            if self._seq is not None and after < self._floor:
                return self._reload()
            start = after - self._floor
            events = self._events[start:start + BATCH] if self._seq is not None else []
            answer = {"build": self.build, "mark": self._mark(), "events": events, "topics": self._changed(mark)}
        # Read anew during the wait, the events may now end before the page's.
        return self._reload() if not events and self._beyond(after) else answer

    def _beyond(self, after):
        """Whether the page's seq is past the ledger's head. The ledger is asked, not only the events here, which
        follow it a moment later: a page that has just loaded from the top may be ahead of them."""
        with self._cond:
            if self._seq is None or after <= self._seq:
                return False
        return after > self.ledger.head()["seq"]

    def _reload(self):
        return {"build": self.build, "reload": True}

    def _mark(self):
        return f"{self._start}.{self._count}"

    def _changed(self, mark):
        """The topics changed since `mark` (under _cond): all of them for a mark that is not one of this start."""
        m = MARK.fullmatch(mark or "")
        seen = int(m[2]) if m and m[1] == self._start and int(m[2]) <= self._count else 0
        return {name: value for name, (count, value) in self._topics.items() if count > seen}
