#!/bin/bash
# A rehearsal of the pusher against a server of its own: one automatic run from nothing (site, review, site again),
# then a second one. Nothing of the live pusher or server is touched.
# usage: rehearse.sh <atlas/deploy of the version> <its commit> <new work dir> <a directory on a mounted volume>
set -euo pipefail
deploy=$1 commit=$2 dir=$3 root=$4
[ ! -e "$dir" ] || { echo "$dir exists" >&2; exit 2; }
mkdir -p "$dir/site" "$dir/data" "$dir/state"; echo '<!doctype html><title>rehearsal</title>' > "$dir/site/index.html"
python3 -c 'import secrets;print(secrets.token_urlsafe(48))' > "$dir/token"; chmod 600 "$dir/token"
cd "$deploy"
python3 -m atlas_server serve --site "$dir/site" --data "$dir/data" --port 18080 --upload-port 18081 --token-file "$dir/token" --commit "$commit" > "$dir/server.log" 2>&1 &
server=$!; trap 'kill $server 2>/dev/null || true' EXIT
sleep 2
export ATLAS_TOKEN_FILE=$dir/token
push() { python3 -m atlas_pusher --server http://127.0.0.1:18081 --state "$dir/state" --repository-root "$root" --verbose "$@"; }
for run in 1 2; do
  echo "== run $run $(date -u +%FT%TZ)"; code=0; push || code=$?; echo "== exit $code $(date -u +%FT%TZ)"
  cat "$dir/state/last-push.json" | python3 -c 'import json,sys;d=json.load(sys.stdin);print({k:d.get(k) for k in ("time","bundle","generator","buildHead","ledger","review","bytes")})'
  cat "$dir/state/review/state.json"; ls "$dir/state"
  python3 - "$dir/state/work/data/core.json" <<'P'
import json,sys
c=json.load(open(sys.argv[1])); print('ledgerReview', c.get('ledgerReview'), 'ledger', {k:c['ledger'][k] for k in ('sha','seq')} if 'ledger' in c else None, 'entities', len(c['entities']))
P
  [ "$code" = 0 ]
done
