#!/bin/bash
# The pusher under test beside what is live now: the server and the generator stay at the live commit, and the state
# directory is the one the live pusher leaves. One run of the live pusher, then two of the new one.
# usage: rehearse-live.sh <atlas/deploy of the live commit> <live commit> <atlas/deploy of the version> <new work dir> <a directory on a mounted volume>
set -euo pipefail
old=$1 commit=$2 new=$3 dir=$4 root=$5
[ ! -e "$dir" ] || { echo "$dir exists" >&2; exit 2; }
mkdir -p "$dir/site" "$dir/data" "$dir/state"; echo '<!doctype html><title>rehearsal</title>' > "$dir/site/index.html"
python3 -c 'import secrets;print(secrets.token_urlsafe(48))' > "$dir/token"; chmod 600 "$dir/token"
(cd "$old" && exec python3 -m atlas_server serve --site "$dir/site" --data "$dir/data" --port 18080 --upload-port 18081 --token-file "$dir/token" --commit "$commit") > "$dir/server.log" 2>&1 &
server=$!
# The resident memory of the node processes, by what they run, every 5 s.
( while :; do ps -axo rss=,args= | awk -v t="$(date -u +%T)" '/extractor\/main.ts/ && $1>e {e=$1} /ledger\/review\/main.ts/ && $1>r {r=$1} END {if (e||r) printf "%s extractor %d MB review %d MB\n", t, e/1024, r/1024}'; sleep 5; done ) > "$dir/memory.log" &
mem=$!; trap 'kill $server $mem 2>/dev/null || true' EXIT
sleep 2
export ATLAS_TOKEN_FILE=$dir/token
for run in old new new; do
  echo "== $run pusher $(date -u +%FT%TZ)"; code=0
  if [ "$run" = old ]; then cd "$old"; else cd "$new"; fi
  python3 -m atlas_pusher --server http://127.0.0.1:18081 --state "$dir/state" --repository-root "$root" --verbose || code=$?
  echo "== exit $code $(date -u +%FT%TZ)"
  python3 -c 'import json,sys;d=json.load(open(sys.argv[1]));print({k:d.get(k) for k in ("time","bundle","generator","buildHead","ledger","review")})' "$dir/state/last-push.json"
  cat "$dir/state/review/state.json"; ls "$dir/state"
  [ "$code" = 0 ]
done
echo "largest extractor and review, MB: $(awk '{if($3>e)e=$3; if($6>r)r=$6; if($3>0&&$6>0&&$3+$6>b)b=$3+$6} END {print e, r, "together", b}' "$dir/memory.log")"
