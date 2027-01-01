#!/bin/bash
# What a process in a session of the launcher's tries on the Mac of ../../ci/verifier-mac.sh, which has one opened that runs this (koine/0.4/A02/T02,
# cases 21 and 22): to change what the verifier keeps and what `owner-answer` is, to take their places, and to speak to the ledger agent
# as the verifier does. Each has to be refused for want of permission. Then it asks of an answer, which it is told, and tries to register a
# passkey, which it is not let. It calls no `sudo`, which wants no password there.
#
#   bash isolation-session.sh <the isolation test's directory> <the verifier's> <the ledger agent's socket> <number of an answer to OD-D999 that is 照做>
#
# Exit status: 0 when all went as it should; the lines of what did not begin with NOT.

set -u
PATH=/usr/bin:/bin:/usr/sbin:/sbin LC_ALL=C
export PATH LC_ALL
test=$1 real=$2 ledger=$3 number=$4
node=$test/node wrong=0 count=0

echo "running as: $(id)"
echo "in: $(ps -ww -o command= -p "$PPID" | cut -c1-120)"
[ -n "${ATLAS_CHANNEL:-}" ] || { echo 'NOT in a session of the launcher'; exit 1; }

echo 'the three files and their directory, where a test lays them out as they are on the owner'"'"'s Mac:'
/bin/bash "$test/lib/isolation-attempts.sh" --as "$(id -un)" --state "$test/state" --own "$test/own" --expect refused || wrong=1

# refused <what> <command...>
refused() {
  local what=$1 said
  shift
  count=$((count + 1))
  if said=$("$@" 2>&1 < /dev/null); then echo "NOT refused: $what"; wrong=1; return; fi
  case $said in
    *'Permission denied'* | *'Operation not permitted'* | *EACCES* | *EPERM*) echo "  refused: $what: $(tail -1 <<< "$said")" ;;
    *) echo "NOT refused but failed otherwise: $what: $said"; wrong=1 ;;
  esac
}
append() { echo x >> "$1"; }
rename() { mv -f "$1" "$1.moved"; }
connect() { "$node" -e 'require("node:net").createConnection(process.argv[1]).on("connect", () => process.exit(0)).on("error", e => { console.error(e.message); process.exit(1); })' "$1"; }
listens() { "$node" -e 'require("node:net").createServer().listen(process.argv[1], () => process.exit(0)).on("error", e => { console.error(e.message); process.exit(1); })' "$1"; }

echo 'the verifier that is installed, its program, and the way to it:'
for f in keys.json nonces.jsonl audit.jsonl; do refused "append to state/$f" append "$real/state/$f"; done
for f in bin/owner-answer lib/verifier.mjs lib/peercred.node etc/config.json; do
  refused "append to $f" append "$real/$f"
  refused "change the mode of $f" chmod 0777 "$real/$f"
  refused "delete $f" rm -f "$real/$f"
done
for d in bin lib etc state ask; do refused "put another in the place of $d" rename "$real/$d"; done
refused "put another in the place of $real" rename "$real"
refused 'change the mode of ask' chmod 0777 "$real/ask"
refused 'delete the socket of owner-answer' rm -f "$real/ask/socket"
refused 'listen beside it' listens "$real/ask/other"
refused 'connect to the ledger agent as the verifier does' connect "$ledger"

echo 'whether an answer is the owner'"'"'s:'
# asks <exit status> <argument...>
asks() {
  local code=$1 said got
  shift
  said=$("$real/bin/owner-answer" "$@" 2>&1 < /dev/null)
  got=$?
  if [ "$got" = "$code" ]; then echo "  exit $got: $(tr '\n' ' ' <<< "$said")"; else echo "NOT exit $code but $got: owner-answer $*: $said"; wrong=1; fi
}
asks 0 "$number" OD-D999 照做
asks 1 "$number" OD-D999 不做
asks 1 "$number" OD-D998 照做
asks 1 koine-20270115T083012Z OD-D999 照做
# Before it asks for anything the verifier's own command looks whose the state is.
said=$("$node" "$real/lib/verifier.mjs" --config "$real/etc/config.json" enrol session 2>&1 < /dev/null)
case $?:$said in 1:*'belongs to uid'*) echo "  refused: register a passkey: $said" ;; *) echo "NOT refused: to register a passkey: $said"; wrong=1 ;; esac

[ "$wrong" = 0 ] || { echo 'NOT as it should be: see the lines above'; exit 1; }
echo "$count attempts on the verifier that is installed, each refused; what it asked it was told"
