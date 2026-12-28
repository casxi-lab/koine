#!/bin/bash
# The third part of the isolation test (isolation.sh runs all three): compares the SHA-256 of the three files with those from
# before, stops the verifier, has its own user do on the same files what the owner's was refused, and deletes everything the
# test made, naming what is gone and what is not.
#
#   sudo bash isolation-finish.sh [--remove]
#
# --remove only deletes; it is also for a test that was broken off, and fine where there is nothing.
#
# Exit status: 0 as it should be, and nothing is left; 1 a file has changed, or the user whose files they are could not
# change them either; 2 an argument is wrong; 3 there is no test to finish; 4 nothing wrong but that something is left, on the
# lines that begin with NOT removed.

. "$(dirname "${BASH_SOURCE[0]}")/common.sh"

usage() {
  say "$1"
  say 'usage: sudo bash isolation-finish.sh [--remove]'
  exit 2
}
case $#:${1:-} in 0: | 1:--remove) ;; *) usage 'unknown option' ;; esac
[ "$(id -u)" = 0 ] || usage 'this has to run as root'

# delete_record <what> <path>
delete_record() {
  local said
  dscl . -read "$2" > /dev/null 2>&1 || return 0
  said=$(dscl . -delete "$2" 2>&1)
  if dscl . -read "$2" > /dev/null 2>&1; then say "NOT removed: $1: $said"; return 1; else say "  removed: $1"; fi
}
remove() {
  local left=0 uid
  stop_job "$TEST_JOB" || left=1
  uid=$(id -u "$TEST" 2> /dev/null) && pkill -KILL -U "$uid" && say "  stopped: what else ran as $TEST"
  gone "$TEST_BASE" "$TEST_BASE" || left=1
  delete_record "the user $TEST" "/Users/$TEST" || left=1
  delete_record "the group $TEST" "/Groups/$TEST" || left=1
  dsmemberutil flushcache
  return $left
}

wrong=0
if [ $# = 0 ]; then
  [ -s "$TEST_BASE/sums" ] || { say "there is no test in $TEST_BASE that was set up"; exit 3; }
  say 'the SHA-256 after:'
  (cd "$TEST_BASE/state" && shasum -a 256 keys.json nonces.jsonl audit.jsonl) | tee "$TEST_BASE/sums.after"
  cmp "$TEST_BASE/sums" "$TEST_BASE/sums.after" && say '  they are the same' || { say 'NOT the same as before'; wrong=1; }
  pid=$(pid_of "$TEST_JOB")
  [ -n "$pid" ] && [ "$pid" = "$(cat "$TEST_BASE/pid")" ] && say "  the verifier, process $pid, ran all the time" || { say 'NOT running all the time: the verifier'; wrong=1; }
  stop_job "$TEST_JOB"

  # The same files, in a directory above them that is the test user's too, for of root's it could not change that one either.
  NODE=$TEST_BASE/node control=$TEST_BASE/control
  say "the same attempts by $TEST:"
  install -d -o "$TEST" -g "$TEST" -m 0700 "$control" "$control/above" && mv "$TEST_BASE/state" "$control/above/state" \
    && as "$TEST" /bin/bash "$TEST_BASE/lib/isolation-attempts.sh" --as "$TEST" --state "$control/above/state" --own "$control" --expect done || wrong=1
fi
remove
left=$?
[ "$wrong" = 0 ] || exit 1
[ "$left" = 0 ] || exit 4
