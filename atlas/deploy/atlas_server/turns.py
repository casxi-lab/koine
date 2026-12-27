"""Who writes to the volume next: the commits of GitHub's deliveries (inbound.py), or an upload (store.py).

What is written to a disk stands in one queue there, and a delivery is answered once its commit is on the disk: behind the 34 MB
of an upload's core.json, on a slow one, that is later than GitHub waits. So an upload never has much in that queue: it writes a
file in pieces, each flushed before the next (store.py `_Flushed`), and before each it lets the commits through that wait.

Only the upload waits here. A commit does not, so an upload that fails, or whose sender is slow or gone, holds up none. And the
upload waits for those commits alone that were there when it asked, WAIT seconds at most: however many come, it goes on.
"""

import contextlib
import os
import threading

WAIT = 2  # seconds: a commit that takes longer waits for the disk itself, and the upload with it
# TEMPORARY, to measure what each change does by itself (measure_pace.py --env): `old` is neither pieces nor turns, `pieces` no turns.
TRY = os.environ.get("ATLAS_TRY", "")


class Turns:
    def __init__(self):
        self._cond, self._there = threading.Condition(), set()

    @contextlib.contextmanager
    def first(self):
        """Around a commit that someone waits for."""
        one = object()
        with self._cond:
            self._there.add(one)
        try:
            yield
        finally:
            with self._cond:
                self._there.remove(one)
                self._cond.notify_all()

    def after(self):
        """Before a piece of an upload: wait for the commits that are there now, not for those that come meanwhile."""
        if TRY in ("old", "pieces"):
            return
        with self._cond:
            before = set(self._there)
            self._cond.wait_for(lambda: self._there.isdisjoint(before), WAIT)
