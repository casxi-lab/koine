#!/bin/bash
# Installs the verifier of the owner's commands (koine/0.4/A02/T00; deploy/README.md, The verifier) in /Library/casxi-verifier
# and has launchd run it, or takes it away again.
#
#   sudo bash install.sh --user <user> --node <node> --bundle <verifier.mjs> --server <url> [--token-file <file>] [--ledger <socket>|none]
#                        [--launcher <socket>|none] [--owner <user>|none] [--native <peercred.node>]
#   sudo bash install.sh --remove
#
# --user: the system user it runs as, the ledger agent's; it is not made here. --node and --bundle: files that nobody but
# root can change, in directories nobody but root can change; Node 24 or later, which stays where it is. --server: the
# address of the site's upload port. --token-file: the token of the commands, a file as those are, which is copied; without it the
# one from the last time stays. Paths are absolute. It asks nobody anything. Run again, it replaces the program, the config and the job
# and keeps what the verifier has written; an older bundle goes back the same way.
#
# --ledger: the ledger agent's socket for the verifier (`verifierSocket` in the agent's config). From then on what the owner
# signs is written to the ledger, and whatever he signed before is void, for good: until it is given all of it is a trial.
# Without the option it stays as it was the last time; `none` takes it away, and what is signed then waits.
#
# --launcher: the launcher's socket (`socket` in its config; ../launcher/install.sh). From then on it carries out what the owner signs;
# without it he hands that on himself. It wants --ledger, for what is carried out has to be in the ledger first, and --native the first time:
# the module that says who is at the other end, a file as --node and --bundle are, and the very one that the ledger agent has (its SHA-256 is
# printed). Without the option it stays as it was the last time; `none` takes it away. The last line says how it is now.
#
# --owner: the owner's user, the one that his sessions run as. Whatever runs as he does can then ask the verifier whether an answer is his, with
# /Library/casxi-verifier/bin/owner-answer (../../README.md, Whether an answer is the owner's); nobody else is told. It wants --native as the
# launcher does. Without the option it stays as it was the last time; `none` takes it away.
#
# What the verifier writes is left out of the Mac's backups, for an old copy of it put back would have a command done twice. It does not start
# until macOS has said that it is.
#
# --remove takes the job, the program, the config, the token and the log. The passkeys, the commands that were signed and the
# audit log stay once there are any: they say what was commanded, and which commands are used up. They are still left out of the backups.
#
# Broken off anywhere, also by a power cut, it leaves nothing that launchd would start with one half of it old and the other new:
# the job's file is taken away first and put there last.
#
# Exit status, with the last line (the owner reads it):
#   0  installed, and it runs; with --remove, removed
#   2  nothing was done: not root, something about the arguments is wrong, another install.sh is running, or common.sh beside
#      this script or ../launchd/verifier.plist, the two files it needs, is missing
#   3  it failed, and what this run made is removed again; nothing was there before
#   4  it failed, and something is there: what was there before, partly or wholly replaced, or what could not be removed
# None of them touches a file, a job or a user of the ledger agent.

. "$(dirname "${BASH_SOURCE[0]}")/common.sh" || { echo '装验签器：没有开始，什么都没有改，原因见上一行'; exit 2; }
exec < /dev/null
WHAT=装验签器
BASE=/Library/casxi-verifier
JOB=casxi.verifier
PLIST=/Library/LaunchDaemons/$JOB.plist

# Everything but what the verifier has written, once it has, a recovery that is not finished and what one has put aside among it.
KEPT=
remove() {
  local left=0 d
  unhook "$JOB" "$PLIST" || left=1
  if [ -s "$BASE/state/keys.json" ] || [ -s "$BASE/state/nonces.jsonl" ] || ls "$BASE"/state/{recovering.json,*.before-*} 2> /dev/null | grep -q .; then
    KEPT=$BASE/state
    for d in bin ask lib etc secrets log; do gone "$BASE/$d" "$BASE/$d" || left=1; done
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

missing=$(needs owner-answer ../launchd/verifier.plist)
[ -z "$missing" ] || nothing "$missing is missing"
user='' NODE='' bundle='' server='' native='' token=''
was() { sed -n "s/.*\"$1\": \"\([^\"]*\)\".*/\1/p" "$BASE/etc/config.json" 2> /dev/null; }
ledger=$(was ledger) launcher=$(was launcher)
owner=$(sed -n 's/.*"owner": \([0-9]*\).*/\1/p' "$BASE/etc/config.json" 2> /dev/null)
while [ $# -gt 0 ]; do
  [ $# -ge 2 ] || nothing "$1 has no value"
  case $1 in
    --user) user=$2 ;;
    --node) NODE=$2 ;;
    --bundle) bundle=$2 ;;
    --server) server=$2 ;;
    --token-file) token=$2 ;;
    --ledger) ledger=${2#none} ;;
    --launcher) launcher=${2#none} ;;
    --owner) owner=${2#none} ;;
    --native) native=$2 ;;
    *) nothing "unknown option $1" ;;
  esac
  shift 2
done
uid=$(id -u "$user" 2> /dev/null) && [ -n "$user" ] && [ "$uid" -gt 0 ] && [ "$uid" -lt 500 ] || nothing "--user: \"$user\" is no system user"
for f in NODE bundle ${native:+native} ${token:+token}; do
  # By its real path from here on: what is looked at is what is run and copied, wherever a link above it leads by then.
  real=$([[ ${!f} == /* ]] && realpath "${!f}" 2> /dev/null)
  # The characters that need no care in a plist, in JSON or in sed.
  [[ $real =~ ^/[A-Za-z0-9._/-]+$ ]] && [ -f "$real" ] || nothing "\"${!f}\" is no file by an absolute path"
  why=$(not_roots "$real")
  [ -z "$why" ] || nothing "$why"
  printf -v "$f" %s "$real"
done
if [ -n "$owner" ]; then
  owner=$(id -u "$owner" 2> /dev/null) && [ "$owner" -ge 500 ] || nothing '--owner is no person'\''s user'
fi
[[ $server =~ ^https?://[A-Za-z0-9.:-]+/?$ ]] || nothing "--server: \"$server\" is no address"
token=${token:-$BASE/secrets/commands-token}
[ -f "$token" ] || nothing "there is no token: $token"
[[ $(cat "$token") =~ ^[A-Za-z0-9_.~+/=-]{32,}$ ]] || nothing "$token does not hold one token of 32 characters or more"
if [ -n "$ledger" ]; then
  [[ $ledger =~ ^/[A-Za-z0-9._/-]+$ ]] && [ -S "$ledger" ] || nothing "--ledger: \"$ledger\" is no socket: is the ledger agent running, with verifierSocket in its config?"
  [ "$(stat -f '%u %Lp' "$(dirname "$ledger")")" = "$uid 700" ] || nothing "$(dirname "$ledger") is not $user's alone (0700)"
fi
why=$(unfit_for "$user")
[ -z "$why" ] || nothing "$why"
if [ -n "$launcher" ]; then
  [ -n "$ledger" ] || nothing '--launcher: what is carried out has to be in the ledger first: --ledger <socket> as well, or --launcher none'
  # As the verifier's user: root gets everywhere.
  [[ $launcher =~ ^/[A-Za-z0-9._/-]+$ ]] && as "$user" /bin/test -S "$launcher" || nothing "--launcher: \"$launcher\" is no socket that $user gets to: is the launcher running?"
fi
if [ -n "$launcher$owner" ]; then
  native=${native:-$BASE/lib/peercred.node}
  [ -f "$native" ] || nothing '--launcher and --owner want --native as well: there is no peercred.node from the last time'
  why=$(unfit_native "$user" "$native" peercred)
  [ -z "$why" ] || nothing "$why"
elif [ -n "$native" ]; then nothing '--native is for --launcher and --owner'
fi

BEFORE=
[ ! -e "$BASE/etc" ] && [ ! -e "$PLIST" ] || BEFORE=1
trap broken_off EXIT
trap 'fail "stopped by a signal"' INT TERM HUP

unhook "$JOB" "$PLIST" || fail "the job $JOB cannot be taken away"
put_verifier "$BASE" "$user" "$bundle" "$server" "$token" "$ledger" "$launcher" "$native" "$owner"
# In the middle of a recovery there are none to read, and the verifier says itself that it takes no command.
[ -e "$BASE/state/recovering.json" ] || step "its passkeys, read as $user" as "$user" "$NODE" "$BASE/lib/verifier.mjs" --config "$BASE/etc/config.json" keys
out_of_backups "$BASE/state"
put_job verifier.plist "$PLIST" "$BASE" "$JOB" "$user" "$BASE/state"
start_job "$JOB" "$PLIST" "$BASE/log/verifier.log" "$user"
ls -ld "$BASE" "$BASE"/* "$BASE"/{lib,etc}/* ${owner:+"$BASE/bin/owner-answer"} "$PLIST"
case $STARTED in
  *'takes no command'*) last 0 '已装好，正在运行，但它现在不取命令：原因见上面以 it runs 开头的一行' ;;
  *'is only tried'*) last 0 '已装好，正在运行；还是试签：签的命令不进台账' ;;
  *'signed waits'*) last 0 '已装好，正在运行；新签的命令等着：不写进台账，也不作废' ;;
  *'accepted carried out'*) last 0 '已装好，正在运行；签的命令写进台账，再由调度程序照做' ;;
  *) last 0 '已装好，正在运行；签的命令写进台账，由你转交给会话' ;;
esac
