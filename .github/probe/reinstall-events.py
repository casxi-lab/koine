"""Every stored event as a server asks it at its start (atlas_server/ledger.py, `_check_row`): the form under the image's
spec, the seq, the chain, the hash; then the projection. Once with each version's server and spec. Prints counts and digests
only, never an event's text. usage: python3 -I reinstall-events.py <events.jsonl> <out.json> <side> <atlas_server> <spec> ..."""
import collections
import hashlib
import importlib.util
import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True
events, out, rest = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]
lines = events.read_text(encoding="utf-8").splitlines()
result = {"events": len(lines)}
for side, server, name in zip(rest[::3], rest[1::3], rest[2::3]):
    load = importlib.util.spec_from_file_location(f"ledger_{side}", Path(server) / "ledger.py")
    ledger = importlib.util.module_from_spec(load)
    sys.modules[load.name] = ledger
    load.loader.exec_module(ledger)
    spec = ledger.load_spec(name)
    prev, bad, p = spec.zero_hash, collections.Counter(), ledger.empty_projection()
    for i, line in enumerate(lines, 1):
        ev = ledger.parse_json(line)
        why = ledger.validate_event(spec, ev, chain=True)
        if why:
            bad["form"] += 1
            print(f"{side}: seq {ev['seq']} {ev['type']}: refused, {why[0]}")
        elif ev["seq"] != i or ev["prev"] != prev or ledger.event_hash(ev) != ev["hash"]:
            bad["chain"] += 1
            print(f"{side}: seq {ev['seq']}: the chain breaks")
        prev = ev["hash"]
        if not why:
            ledger.apply_event(spec, p, ev)
    result[side] = {"form": bad["form"], "chain": bad["chain"], "head": prev, "projection": hashlib.sha256(ledger.jcs(p).encode()).hexdigest()}
result["ok"] = all(result[s]["form"] == result[s]["chain"] == 0 for s in rest[::3]) and len({result[s]["projection"] for s in rest[::3]}) == 1
out.write_text(json.dumps(result, indent=1) + "\n", encoding="utf-8")
print(f"PROBE events: {json.dumps(result)}")
sys.exit(0 if result["ok"] else 1)
