#!/bin/bash
# Installs the verifier of the owner's commands (koine/0.4/A02/T00; deploy/README.md, The verifier) in /Library/casxi-verifier
# and has launchd run it, or takes it away again.
#
#   sudo bash install.sh --user <user> --node <node> --bundle <verifier.mjs> --server <url> [--token-file <file>] [--ledger <socket>|none]
#   sudo bash install.sh --remove
#
# --user: the system user it runs as, the ledger agent's; it is not made here. --node and --bundle: files that nobody but
# root can change, in directories nobody but root can change; Node 24 or later, which stays where it is. --server: the
# address of the site's upload port. --token-file: the token of the commands, which is copied; without it the one from the
# last time stays. Paths are absolute. It asks nobody anything. Run again, it replaces the program, the config and the job
# and keeps what the verifier has written; an older bundle goes back the same way.
#
# --ledger: the ledger agent's socket for the verifier (`verifierSocket` in the agent's config). From then on what the owner
# signs is written to the ledger, and whatever he signed before is void, for good: until it is given all of it is a trial.
# Without the option it stays as it was the last time; `none` takes it away, and what is signed then waits. The last line says
# which of the three it is.
#
# --remove takes the job, the program, the config, the token and the log. The passkeys, the commands that were signed and the
# audit log stay once there are any: they say what was commanded, and which commands are used up.
#
# Exit status, with the last line (the owner reads it):
#   0  installed, and it runs; with --remove, removed
#   2  nothing was done: not root, something about the arguments is wrong, another install.sh is running, or common.sh beside
#      this script or ../launchd/verifier.plist, the two files it needs, is missing
#   3  it failed, and what this run made is removed again; nothing was there before
#   4  it failed, and something is there: what was there before, partly or wholly replaced, or what could not be removed
# None of them touches a file, a job or a user of the ledger agent.

. "$(dirname "${BASH_SOURCE[0]}")/common.sh" || { echo '装验签器：没有开始，什么都没有改，原因见上一行'; exit 2; }
BASE=/Library/casxi-verifier
JOB=casxi.verifier
PLIST=/Library/LaunchDaemons/$JOB.plist

last() {
  trap - EXIT
  printf '装验签器：%s\n' "$2"
  exit "$1"
}
nothing() {
  say "$1"
  last 2 '没有开始，什么都没有改，原因见上一行'
}

# Everything but what the verifier has written, once it has.
KEPT=
remove() {
  local left=0 d
  stop_job "$JOB" || left=1
  gone "$PLIST" "$PLIST" || left=1
  if [ -s "$BASE/state/keys.json" ] || [ -s "$BASE/state/nonces.jsonl" ]; then
    KEPT=$BASE/state
    for d in lib etc secrets log; do gone "$BASE/$d" "$BASE/$d" || left=1; done
  else
    gone "$BASE" "$BASE" || left=1
  fi
  return $left
}

[ "$(id -u)" = 0 ] || nothing 'this has to run as root'
# One at a time, until this process ends: of two that found nothing here, the one that fails would take away what the other made.
exec 9< "$(dirname "$PLIST")" && lockf -s -t 0 9 || nothing 'another install.sh is running'
if [ "$*" = --remove ]; then
  remove || last 4 '没有删干净，见上面以 NOT 开头的行'
  [ -z "$KEPT" ] || last 0 "已删除；登记的钥匙、签过的命令与审计留在 $KEPT"
  last 0 '已删除'
fi

missing=$(needs ../launchd/verifier.plist)
[ -z "$missing" ] || nothing "$missing is missing"
user='' NODE='' bundle='' server='' token=$BASE/secrets/commands-token
ledger=$(sed -n 's/.*"ledger": "\([^"]*\)".*/\1/p' "$BASE/etc/config.json" 2> /dev/null)
while [ $# -gt 0 ]; do
  [ $# -ge 2 ] || nothing "$1 has no value"
  case $1 in
    --user) user=$2 ;;
    --node) NODE=$2 ;;
    --bundle) bundle=$2 ;;
    --server) server=$2 ;;
    --token-file) token=$2 ;;
    --ledger) ledger=${2#none} ;;
    *) nothing "unknown option $1" ;;
  esac
  shift 2
done
uid=$(id -u "$user" 2> /dev/null) && [ -n "$user" ] && [ "$uid" -gt 0 ] && [ "$uid" -lt 500 ] || nothing "--user: \"$user\" is no system user"
for f in NODE bundle; do
  # By its real path from here on: what is looked at is what is run and copied, wherever a link above it leads by then.
  real=$([[ ${!f} == /* ]] && realpath "${!f}" 2> /dev/null)
  # The characters that need no care in a plist, in JSON or in sed.
  [[ $real =~ ^/[A-Za-z0-9._/-]+$ ]] && [ -f "$real" ] || nothing "\"${!f}\" is no file by an absolute path"
  why=$(not_roots "$real")
  [ -z "$why" ] || nothing "$why"
  printf -v "$f" %s "$real"
done
[[ $server =~ ^https?://[A-Za-z0-9.:-]+/?$ ]] || nothing "--server: \"$server\" is no address"
[ -f "$token" ] || nothing "there is no token: $token"
[[ $(cat "$token") =~ ^[A-Za-z0-9_.~+/=-]{32,}$ ]] || nothing "$token does not hold one token of 32 characters or more"
if [ -n "$ledger" ]; then
  [[ $ledger =~ ^/[A-Za-z0-9._/-]+$ ]] && [ -S "$ledger" ] || nothing "--ledger: \"$ledger\" is no socket: is the ledger agent running, with verifierSocket in its config?"
  [ "$(stat -f '%u %Lp' "$(dirname "$ledger")")" = "$uid 700" ] || nothing "$(dirname "$ledger") is not $user's alone (0700)"
fi
# What Node loads is as much the program as Node is: a build that takes libraries from elsewhere than the system will not do.
loads='process.report.excludeNetwork = true;
const other = process.report.getReport().sharedObjects.filter(p => p !== process.execPath && !/^\/(usr\/lib|System)\//.test(p));
if (parseInt(process.versions.node) < 24 || other.length > 0) { console.log(process.version, "loads", other.length, "libraries that are not the system'"'"'s:", other.slice(0, 3).join(", ")); process.exitCode = 1; }'
said=$(as "$user" "$NODE" -e "$loads" 2>&1) || nothing "$NODE will not do: $said"

# In capitals, for the trap runs inside the function that failed, among its own variables.
BEFORE=
[ ! -e "$BASE/etc" ] && [ ! -e "$PLIST" ] || BEFORE=1
why_not() { say "FAILED: $(printf '%s' "$WHY" | tr '\n' ' ')"; }
broken_off() {
  trap '' INT TERM HUP
  if [ -n "$BEFORE" ]; then
    if running "$JOB"; then say "the job $JOB is loaded"; else say "the job $JOB is not loaded"; fi
    ls -ld "$BASE" "$BASE"/* "$BASE"/{lib,etc}/* "$PLIST"
    why_not
    last 4 '没有做成，原因见上一行。原来装着的可能已经换掉一部分：再运行一次，或用 --remove 删掉'
  fi
  if remove; then
    why_not
    last 3 '没有做成，原因见上一行。这次建的都已删除'
  fi
  why_not
  last 4 '没有做成，原因见上一行。这次建的没有删干净，见上面以 NOT 开头的行'
}
trap broken_off EXIT
trap 'fail "stopped by a signal"' INT TERM HUP

stop_job "$JOB" || fail "the job $JOB cannot be stopped"
put_verifier "$BASE" "$JOB" "$user" "$bundle" "$server" "$token" "$PLIST" "$ledger"
step "its passkeys, read as $user" as "$user" "$NODE" "$BASE/lib/verifier.mjs" --config "$BASE/etc/config.json" keys
start_verifier "$BASE" "$JOB" "$PLIST"
ls -ld "$BASE" "$BASE"/* "$BASE"/{lib,etc}/* "$PLIST"
case $STARTED in
  *'takes no command'*) last 0 '已装好，正在运行，但它现在不取命令：原因见上面以 it runs 开头的一行' ;;
  *'is only tried'*) last 0 '已装好，正在运行；还是试签：签的命令不进台账' ;;
  *'signed waits'*) last 0 '已装好，正在运行；新签的命令等着：不写进台账，也不作废' ;;
  *) last 0 '已装好，正在运行；签的命令写进台账' ;;
esac
