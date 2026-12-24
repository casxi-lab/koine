#!/bin/bash
# The pusher that stays, from the state the one on main leaves: the server's image is the live one first, then one whose
# commit has extractor/serve.ts. Then wakes, a killed generator, a merge that changes the pusher's own files, a stop.
# koine is a bare clone of its own (git's url.insteadOf), so that its main can go forward here.
# After a turn of minutes the lock is left free as long, at most ten minutes: the first wake after a full reading waits for that.
# usage: rehearse-resident.sh <atlas/deploy of main> <live commit> <atlas/deploy of the version> <its commit> <koine.git> <new work dir> <a directory on a mounted volume>
set -euo pipefail
old=$1 live=$2 new=$3 commit=$4 koine=$5 dir=$6 root=$7
[ ! -e "$dir" ] || { echo "$dir exists" >&2; exit 2; }
mkdir -p "$dir/site" "$dir/data" "$dir/state"; echo '<!doctype html><title>rehearsal</title>' > "$dir/site/index.html"
python3 -c 'import secrets;print(secrets.token_urlsafe(48))' > "$dir/token"; chmod 600 "$dir/token"
export ATLAS_TOKEN_FILE=$dir/token
log=$dir/pusher.log; : > "$log"
say() { echo "== $(date -u +%FT%TZ) $*"; }
serve() { (cd "$1" && exec python3 -m atlas_server serve --site "$dir/site" --data "$dir/data" --port 18080 --upload-port 18081 --token-file "$dir/token" --commit "$2") >> "$dir/server.log" 2>&1 & server=$!; sleep 2; }
( while :; do ps -axo rss=,args= | awk -v t="$(date -u +%T)" '/extractor\/(main|serve).ts/ && $1>e {e=$1} /ledger\/review\/main.ts/ && $1>r {r=$1} END {printf "%s generator %d MB review %d MB\n", t, e/1024, r/1024}'; sleep 5; done ) > "$dir/memory.log" &
mem=$!
trap 'kill $server $mem ${pusher:-} 2>/dev/null || true; echo "== pusher.log"; cat "$log"' EXIT
# await <seconds> <pattern>: a line after `mark` that matches
mark() { from=$(($(wc -l < "$log") + 1)); }
await() { local end=$((SECONDS + $1)); until tail -n "+$from" "$log" | grep -E -m1 -- "$2"; do
  kill -0 "$pusher" 2>/dev/null || { say "the pusher ended before: $2"; exit 1; }
  [ $SECONDS -lt $end ] || { say "no line within $1 s: $2"; exit 1; }; sleep 1; done; }
wake() { python3 -c 'import socket,sys;s=socket.socket(socket.AF_UNIX);s.connect(sys.argv[1]);s.sendall(b"koine\n");s.close()' "$dir/state/wake.sock"; }
free() { flock -n "$dir/state/lock" true && echo "the lock is free" || echo "the lock is held"; }
# advance <text>: koine's main goes one commit forward, a sentence at the end of a page
advance() {
  local tree blob; export GIT_INDEX_FILE=$dir/index
  git -C "$koine" read-tree main
  blob=$( { git -C "$koine" show main:progress/WORKSPACE.md; printf '\n%s\n' "$1"; } | git -C "$koine" hash-object -w --stdin)
  git -C "$koine" update-index --cacheinfo "100644,$blob,progress/WORKSPACE.md"; tree=$(git -C "$koine" write-tree); unset GIT_INDEX_FILE
  git -C "$koine" update-ref refs/heads/main "$(git -C "$koine" -c user.name=probe -c user.email=probe@invalid commit-tree "$tree" -p main -m "docs: $1")"
  echo "main is $(git -C "$koine" rev-parse main)"
}
run=(python3 -m atlas_pusher --server http://127.0.0.1:18081 --state "$dir/state" --repository-root "$root")

serve "$old" "$live"
say "one run of the pusher of main"; (cd "$old" && "${run[@]}") >> "$log" 2>&1 && echo "exit 0"
cat "$dir/state/last-push.json"; ls "$dir/state"

say "the pusher that stays, the image still the live one"; advance "第一句。"; mark
(cd "$new" && exec "${run[@]}") >> "$log" 2>&1 & pusher=$!
await 2400 'generated in .*one-off command'; await 900 'uploaded:'; sleep 8; free
wake; sleep 20; free

say "the image of $commit"; kill $server; wait $server || true; mark; serve "$new" "$commit"
await 1500 'generated in .*full \(start\)'; await 900 'uploaded:'; sleep 8; free
for i in 2 3 4; do say "a wake"; advance "第 $i 句。"; mark; wake; await 900 'generated in .* from the wake .*incremental'; done
say "their upload, one"; from=1; until [ "$(python3 -c 'import json,sys;print(json.load(open(sys.argv[1]))["buildHead"])' "$dir/state/last-push.json")" = "$(git -C "$koine" rev-parse main)" ]; do sleep 5; [ $SECONDS -lt 12000 ] || exit 1; done; tail -1 "$log"

say "the generator is killed"; pkill -KILL -f extractor/serve.ts; advance "第 5 句。"; mark; wake
await 300 'FAILED the resident generator ended'; await 1500 'generated in .*full \(start\)'

say "the pusher's own files change"; mark; echo '# a line of a merge' >> "$new/atlas_pusher/pusher.py"
await 120 'starting anew'; await 1500 'generated in .*full \(start\)'; sleep 8; advance "第 6 句。"; mark; wake; await 900 'generated in .*incremental'

say "back to one run each time"; mark; touch "$dir/state/one-run"
await 120 'one-run is there'; code=0; wait "$pusher" || code=$?; echo "exit $code"; [ "$code" = 0 ]
! pgrep -af 'extractor/serve.ts|ledger/review/main.ts' || { say "left behind"; exit 1; }
advance "第 7 句。"; from=$(($(wc -l < "$log") + 1)); (cd "$new" && "${run[@]}") >> "$log" 2>&1; echo "one run, exit $?"; tail -n "+$from" "$log"
for want in 'generating with atlas' 'uploaded: stored'; do tail -n "+$from" "$log" | grep "$want" > /dev/null || { say "no line: $want"; exit 1; }; done
if tail -n "+$from" "$log" | grep 'generated in'; then say "the pusher that stays ran"; exit 1; fi
say "and forward again, after a kill that left the locks of git"; rm "$dir/state/one-run"; mark
locks=("$dir/state/atlas/.git/index.lock" "$dir/state/repos/casxi-build/.git/refs/remotes/origin/main.lock"); touch -d '20 minutes ago' "${locks[@]}"
 (cd "$new" && exec "${run[@]}") >> "$log" 2>&1 & pusher=$!
await 1500 'generated in .*full \(start\)'; sleep 8; [ "$(grep -c 'took away .*\.lock, which a git that was killed left 2[0-9] minutes ago' "$log")" = 2 ]; for l in "${locks[@]}"; do [ ! -e "$l" ]; done; advance "第 8 句。"; mark; wake; await 900 'generated in .*incremental'

say "a stop"; kill -TERM "$pusher"; code=0; wait "$pusher" || code=$?; echo "exit $code"; tail -1 "$log"; [ "$code" = 143 ]
sleep 1; ! pgrep -af 'extractor/serve.ts|ledger/review/main.ts' || { say "left behind"; exit 1; }
git -C "$new" checkout -q -- atlas_pusher/pusher.py
echo "largest, MB: $(awk '{if($3>e)e=$3; if($6>r)r=$6; if($3+$6>b)b=$3+$6} END {print "generator", e, "review", r, "together", b}' "$dir/memory.log")"
