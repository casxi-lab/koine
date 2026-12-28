#!/bin/bash
# The first part of the isolation test (isolation.sh runs all three): makes a system user, a verifier that runs as that user
# under launchd, laid out as install.sh lays out the real one, and its three files, of which it notes the SHA-256.
#
#   sudo bash isolation-setup.sh --owner <user> --node <node> --bundle <verifier.mjs> --site <verifier-isolation.mjs>
#
# --owner is the user who is to be kept out: he is put into the test user's group, as the owner's user is in the ledger
# agent's. Node is copied, so it need not be root's. What an earlier run left is taken away first or used again.
#
# Exit status: 0 made; 2 nothing was done, for an argument is wrong; 3 it could not be made, and what was made is removed
# again, or named by a line that begins with NOT removed.

. "$(dirname "${BASH_SOURCE[0]}")/common.sh"

usage() {
  say "$1"
  say 'usage: sudo bash isolation-setup.sh --owner <user> --node <node> --bundle <verifier.mjs> --site <verifier-isolation.mjs>'
  exit 2
}
owner='' node='' bundle='' site=''
while [ $# -gt 0 ]; do
  [ $# -ge 2 ] || usage "$1 has no value"
  case $1 in
    --owner) owner=$2 ;;
    --node) node=$2 ;;
    --bundle) bundle=$2 ;;
    --site) site=$2 ;;
    *) usage "unknown option $1" ;;
  esac
  shift 2
done
[ "$(id -u)" = 0 ] || usage 'this has to run as root'
owner_uid=$(id -u "$owner" 2> /dev/null) && [ -n "$owner" ] && [ "$owner_uid" -ge 500 ] || usage "--owner: no person's user is called \"$owner\""
for f in "$node" "$bundle" "$site"; do
  case $f in /*) [ -f "$f" ] || usage "$f is not a file" ;; *) usage "\"$f\" is not an absolute path" ;; esac
done

MADE=
trap '[ -n "$MADE" ] || bash "$HERE/isolation-finish.sh" --remove' EXIT
trap 'fail "stopped by a signal"' INT TERM HUP

# The highest number from 499 down to 450, where macOS wants such users, that no user and no group has.
free_id() {
  local taken id
  taken=$(dscl . -list /Users UniqueID && dscl . -list /Groups PrimaryGroupID) || return 1
  for id in $(seq 499 -1 450); do
    printf '%s\n' "$taken" | awk -v id="$id" '$NF == id { exit 1 }' && { echo "$id"; return; }
  done
  return 1
}
# The number a record has, if it is there: user or group.
number() { dscl . -read "$1" "$2" 2> /dev/null | awk -v key="$2:" '$1 == key { print $2 }'; }

stop_job "$TEST_JOB" || fail "the job of an earlier run is still there"
gone "$TEST_BASE of an earlier run" "$TEST_BASE" || fail "$TEST_BASE of an earlier run is still there"

# A user that macOS would not delete, or half of one, is used again.
id=$(number "/Users/$TEST" UniqueID)
[ -n "$id" ] && [ "$id" = "$(number "/Groups/$TEST" PrimaryGroupID)" ] || id=$(free_id) || fail 'no number from 450 to 499 is free for a user and its group'
step "the group $TEST" dscl . -create "/Groups/$TEST"
step "its number, $id" dscl . -create "/Groups/$TEST" PrimaryGroupID "$id"
step "the user $TEST" dscl . -create "/Users/$TEST"
for line in "UniqueID $id" "PrimaryGroupID $id" 'NFSHomeDirectory /var/empty' 'UserShell /usr/bin/false' 'RealName casxi verifier isolation test' 'IsHidden 1' 'Password *'; do
  step "its $line" dscl . -create "/Users/$TEST" "${line%% *}" "${line#* }"
done
step "$owner into the group" dseditgroup -o edit -a "$owner" -t user "$TEST"
step 'forget the groups that were read before' dsmemberutil flushcache
test_gid=$(id -g "$TEST") || fail "macOS does not know the user $TEST"

NODE=$TEST_BASE/node
step "$TEST_BASE" install -d -o root -g wheel -m 0755 "$TEST_BASE"
step "a copy of $node" install -o root -g wheel -m 0755 "$node" "$NODE"
version=$(as "$TEST" "$NODE" --version 2>&1) || fail "the Node does not run as $TEST: $version"
say "  it runs: Node $version"
port=$("$NODE" -e 'const s = require("node:net").createServer().listen(0, "127.0.0.1", () => { console.log(s.address().port); s.close(); })') || fail 'no free port'
(umask 077 && openssl rand -hex 32 > "$TEST_BASE/token") || fail 'no token'
put_verifier "$TEST_BASE" "$TEST_JOB" "$TEST" "$bundle" "http://127.0.0.1:$port" "$TEST_BASE/token" "$TEST_BASE/job.plist"
start_verifier "$TEST_BASE" "$TEST_JOB" "$TEST_BASE/job.plist"
step 'the other side' install -o root -g wheel -m 0644 "$site" "$TEST_BASE/lib/verifier-isolation.mjs"
said=$(as "$TEST" "$NODE" "$TEST_BASE/lib/verifier-isolation.mjs" "$TEST_BASE/lib/verifier.mjs" "$TEST_BASE/etc/config.json" 2>&1) || fail "the verifier's files were not made: $said; its log: $(tail -3 "$TEST_BASE/log/verifier.log")"
say "  $said"

# For the second part. Files of one group each, which that group alone may read: what `id` says of a process's groups is
# what the directory has of its user, not what the kernel holds against the process (getgroups(2)).
step 'the second part, and a directory of its own for who runs it' install -o root -g wheel -m 0755 "$HERE/isolation-attempts.sh" "$TEST_BASE/lib/isolation-attempts.sh"
step "$TEST_BASE/groups" install -d -o root -g wheel -m 0755 "$TEST_BASE/groups" "$TEST_BASE/groups/in" "$TEST_BASE/groups/out"
step "$TEST_BASE/own" install -d -o "$owner" -g "$test_gid" -m 0700 "$TEST_BASE/own"
in=" $(id -G "$owner") "
case $in in *" $test_gid "*) ;; *) fail "$owner is not in the group $TEST:$in" ;; esac
for g in $in; do step "a file of the group $g" install -o root -g "$g" -m 0040 /dev/null "$TEST_BASE/groups/in/$g"; done
for g in $(id -G root); do
  case $in in *" $g "*) ;; *) step "a file of the group $g, which is root's and not $owner's" install -o root -g "$g" -m 0040 /dev/null "$TEST_BASE/groups/out/$g" ;; esac
done

for f in keys.json nonces.jsonl audit.jsonl; do [ -s "$TEST_BASE/state/$f" ] || fail "$f is empty"; done
(cd "$TEST_BASE/state" && shasum -a 256 keys.json nonces.jsonl audit.jsonl) > "$TEST_BASE/sums" || fail 'no SHA-256'
pid_of "$TEST_JOB" > "$TEST_BASE/pid"
ls -ld "$TEST_BASE" "$TEST_BASE"/* "$TEST_BASE"/state/*
say 'the SHA-256 before:'
cat "$TEST_BASE/sums"
MADE=1
