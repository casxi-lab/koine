"""The exports of the two versions, compared. One kind of difference is expected (koine#1913, DD-418): on a rendered status
page the name of a milestone, the text before `；<n> 个任务` in the last cell of its row, is the plan's in the new one.
Every other difference counts as `other`: another line, a file one side does not write, a file that is no status page.
Prints the names and where the others are, never an event's text. usage: python3 -I reinstall-diff.py <old> <new> <out.json>"""
import json
import re
import sys
from pathlib import Path

old, new, out = (Path(p) for p in sys.argv[1:])
ROW = re.compile(r"\| ([a-z][a-z0-9-]*/[0-9]+\.[0-9]+/[A-Z][0-9]{2}) \| ([^|]*) \| ([^|]*) \| (.+?)；([0-9]+ 个任务.*) \|")
files = {side: {str(p.relative_to(root)) for p in root.rglob("*") if p.is_file()} for side, root in (("old", old), ("new", new))}
r = {"files": len(files["new"]), "same": 0, "pages": 0, "names": 0, "other": 0}


def other(what):
    r["other"] += 1
    if r["other"] <= 40:
        print(f"PROBE other: {what}")


for f in sorted(files["old"] ^ files["new"]):
    other(f"{f}: only the {'old' if f in files['old'] else 'new'} one writes it")
for f in sorted(files["old"] & files["new"]):
    a, b = ((root / f).read_bytes() for root in (old, new))
    if a == b:
        r["same"] += 1
        continue
    if Path(f).name != "status.md":
        other(f"{f}: differs")
        continue
    x, y = a.decode().split("\n"), b.decode().split("\n")
    if len(x) != len(y):
        other(f"{f}: {len(x)} lines, {len(y)} in the new one")
        continue
    r["pages"] += 1
    for i, (s, t) in enumerate(zip(x, y), 1):
        if s == t:
            continue
        m, n = ROW.fullmatch(s), ROW.fullmatch(t)
        if m and n and m.group(1, 2, 3, 5) == n.group(1, 2, 3, 5):
            r["names"] += 1
            print(f"PROBE name: {m.group(1)}: {m.group(4)} -> {n.group(4)}")
        else:
            other(f"{f}:{i}: differs otherwise than in a milestone's name")
out.write_text(json.dumps(r) + "\n", encoding="utf-8")
print(f"PROBE export: {json.dumps(r)}")
sys.exit(0 if r["files"] > 0 and r["other"] == 0 else 1)
