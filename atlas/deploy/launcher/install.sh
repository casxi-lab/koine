#!/bin/bash
# Installs the launcher of the sessions of the owner's commands (koine/0.4/A02/T01; ../../README.md, The launcher) in
# /Library/casxi-launcher and has launchd run it as the owner's user while he is logged in, or takes it away again.
#
#   sudo bash install.sh --owner <user> --verifier <user> --node <node> --bundle <launcher.mjs> --native <peercred.node> --config <file>
#   sudo bash install.sh --remove --owner <user>
#
# --owner: the user whose sessions they are. --verifier: the verifier's system user, whose group may reach the launcher's socket.
# --node, --bundle, --native: files that nobody but root can change, in directories nobody but root can change; Node 24 or
# later, which stays where it is. --config: the launcher's config (config.sample.json has its form), the owner's or root's and writable by nobody
# else, with every account that is on this Mac, those too in which no session of a task is to be opened, whose numbers go into `closed` of
# `seats`. It is read once, as the owner, into a directory of root's that is there while this runs: that copy is checked, and installed. Paths are absolute.
# Run again, it replaces all of that and keeps the roster and the journal. An older bundle goes back the same way, but not to one that does
# not know the lines `archived` and `dropped` once the journal has one: that stops at it (../../README.md, The launcher). Sessions that
# are open stay open, and go on with the channel server they have until they are restarted.
#
# --remove takes the job, the program and the config. The roster and the journal stay, left out of the backups as they are, and so do the
# sessions that are open.
#
# The roster and the journal are left out of the Mac's backups, for an old copy of them put back would have a command done twice. The launcher
# does not start until macOS has said that they are. Broken off anywhere, also by a power cut, this leaves nothing that launchd would start with
# one half of it old and the other new: the job's file is taken away first and put there last. It asks nobody anything.
#
# Exit status, with the last line (the owner reads it), as of ../verifier/install.sh:
#   0  installed, and it runs; with --remove, removed
#   2  nothing was done: not root, something about the arguments or the config is wrong, the owner is not logged in at the Mac's screen,
#      another install.sh is running, or ../verifier/common.sh or ../launchd/launcher.plist is missing
#   3  it failed, and what this run made is removed again; nothing was there before, but perhaps the roster and the journal, which stay
#   4  it failed, and something is there: what was there before, partly or wholly replaced, or what could not be removed
. "$(dirname "${BASH_SOURCE[0]}")/../verifier/common.sh" || { echo '装调度程序：没有开始，什么都没有改，原因见上一行'; exit 2; }
exec < /dev/null
WHAT=装调度程序
BASE=/Library/casxi-launcher
JOB=casxi.launcher
PLIST=/Library/LaunchAgents/$JOB.plist
# For the config while this runs. `last` deletes it; what a run that was killed has left, the next one does.
READ=$BASE.config

# The owner's directories that this run has made: he deletes them himself, as he made them.
MADE_STATE= MADE_SOCKETS=
remove() {
  local left=0 d
  unhook "$JOB" "$PLIST" || left=1
  gone "$BASE" "$BASE" || left=1
  gone "$READ" "$READ" || left=1
  for d in "$MADE_STATE" "$MADE_SOCKETS"; do
    [ -n "$d" ] || continue
    as "$owner" /bin/rm -rf "$d"
    if [ -e "$d" ]; then say "NOT removed: $d"; left=1; else say "  removed: $d"; fi
  done
  return $left
}

[ "$(id -u)" = 0 ] || nothing 'this has to run as root'
# One at a time, until this process ends.
exec 9< "$(dirname "$PLIST")" && lockf -s -t 0 9 || nothing 'another install.sh is running'
missing=$(needs ../launchd/launcher.plist)
[ -z "$missing" ] || nothing "$missing is missing"
owner='' verifier='' NODE='' bundle='' native='' config='' removes=''
while [ $# -gt 0 ]; do
  if [ "$1" = --remove ]; then removes=1; shift; continue; fi
  [ $# -ge 2 ] || nothing "$1 has no value"
  case $1 in
    --owner) owner=$2 ;;
    --verifier) verifier=$2 ;;
    --node) NODE=$2 ;;
    --bundle) bundle=$2 ;;
    --native) native=$2 ;;
    --config) config=$2 ;;
    *) nothing "unknown option $1" ;;
  esac
  shift 2
done
uid=$(id -u "$owner" 2> /dev/null) && [ -n "$owner" ] && [ "$uid" -ge 500 ] || nothing "--owner: \"$owner\" is no person's user"
DOMAIN=gui/$uid

if [ -n "$removes" ]; then
  [ -z "$verifier$NODE$bundle$native$config" ] || nothing '--remove goes with --owner alone'
  remove || last 4 '没有删干净，见上面以 NOT 开头的行'
  last 0 '已删除；名册、流水与开着的会话都留着'
fi

launchctl print "$DOMAIN" > /dev/null 2>&1 || nothing "$owner is not logged in at this Mac's screen, where the launcher runs"
vid=$(id -u "$verifier" 2> /dev/null) && [ -n "$verifier" ] && [ "$vid" -gt 0 ] && [ "$vid" -lt 500 ] || nothing "--verifier: \"$verifier\" is no system user"
for f in NODE bundle native; do
  real=$([[ ${!f} == /* ]] && realpath "${!f}" 2> /dev/null)
  # The characters that need no care in a plist, in JSON or in sed.
  [[ $real =~ ^/[A-Za-z0-9._/-]+$ ]] && [ -f "$real" ] || nothing "\"${!f}\" is no file by an absolute path"
  why=$(not_roots "$real")
  [ -z "$why" ] || nothing "$why"
  printf -v "$f" %s "$real"
done
why=$(unfit_for "$owner")
[ -z "$why" ] || nothing "$why"
why=$(unfit_native "$owner" "$native" peercred procinfo pidcwd)
[ -z "$why" ] || nothing "$why"
why=$(not_roots "$(dirname "$BASE")")
[ -z "$why" ] || nothing "$why"

# The rule for a file that is installed (`checkInstalledFile`), and then its text: both as the owner, and from here on the copy alone.
[[ $config == /* ]] && [ -n "$(as "$owner" /usr/bin/find "$config" -maxdepth 0 -type f \( -user 0 -o -user "$uid" \) ! -perm +022 2> /dev/null)" ] ||
  nothing "\"$config\" is no file by an absolute path that is $owner's or root's and that nobody else may write"
trap 'nothing "stopped by a signal"' INT TERM HUP
TEMP=$READ
gone "$READ" "$READ" && mkdir -m 0755 "$READ" || nothing "$READ cannot be made"
as "$owner" /bin/cat "$config" | /bin/cat > "$READ/config.json"
[ "${PIPESTATUS[*]}" = '0 0' ] || nothing "$config cannot be read as $owner"
# By the launcher that is to be installed, as the one who is to run it.
said=$(as "$owner" "$NODE" "$bundle" --config "$READ/config.json" check 2>&1) || nothing "$config will not do: $said"
of() { as "$owner" "$NODE" -p 'String(JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8"))[process.argv[2]] ?? "")' "$READ/config.json" "$1"; }
state=$(of state) && socket=$(of socket) && label=$(of label) || nothing "$config is no JSON"
sockets=$(dirname "$socket")
for p in "$state" "$socket"; do [[ $p =~ ^/[A-Za-z0-9._/-]+$ ]] || nothing "\"$p\" in the config is no path that will do"; done
[ -z "$label" ] || [ "$label" = "$JOB" ] || nothing "the config is for the job $label, not for $JOB"
[ "$(of verifier)" = "$vid" ] || nothing "the config's verifier is not the uid of $verifier, $vid"
[ -d "$(dirname "$state")" ] && [ -d "$(dirname "$sockets")" ] || nothing 'the directories above state and above the socket'\''s are not there'

BEFORE=
[ ! -e "$BASE/etc" ] && [ ! -e "$PLIST" ] || BEFORE=1
trap broken_off EXIT
trap 'fail "stopped by a signal"' INT TERM HUP
unhook "$JOB" "$PLIST" || fail "the job $JOB cannot be taken away"
step "$BASE, with lib and etc: root's, 0755" install -d -o root -g wheel -m 0755 "$BASE" "$BASE/lib" "$BASE/etc"
step "$BASE/lib/launcher.mjs, SHA-256 $(shasum -a 256 "$bundle" | cut -c1-64)" install -o root -g wheel -m 0644 "$bundle" "$BASE/lib/launcher.mjs"
step "$BASE/lib/peercred.node, SHA-256 $(shasum -a 256 "$native" | cut -c1-64)" install -o root -g wheel -m 0644 "$native" "$BASE/lib/peercred.node"
step "$BASE/etc/config.json" install -o root -g wheel -m 0644 "$READ/config.json" "$BASE/etc/config.json"
step "the files of the sessions, in $BASE/lib" "$NODE" "$BASE/lib/launcher.mjs" --config "$BASE/etc/config.json" files
# These are in the owner's home, so it is he who makes them: root would follow where a link there leads.
[ -e "$state" ] || MADE_STATE=$state
step "$state: $owner's, 0700" as "$owner" /usr/bin/install -d -m 0700 "$state"
[ -e "$sockets" ] || MADE_SOCKETS=$sockets
step "$sockets: $owner's, 0750" as "$owner" /usr/bin/install -d -m 0750 "$sockets"
# Of the directory that was looked at: from inside it.
give_group() (
  cd -P "$sockets" || exit 1
  [ "$(stat -f %u .)" = "$uid" ] || { echo "it belongs to uid $(stat -f %u .)"; exit 1; }
  chgrp "$(id -g "$verifier")" .
)
step "its group: $verifier's" give_group
out_of_backups "$state" as "$owner"
put_job launcher.plist "$PLIST" "$BASE" "$JOB" "$owner" "$state"
start_job "$JOB" "$PLIST" "$state/launcher.log" "$owner"
ls -ld "$BASE" "$BASE"/{lib,etc}/* "$PLIST"
last 0 '已装好，正在运行'
