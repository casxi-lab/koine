#!/bin/bash
# Installs the launcher of the sessions of the owner's commands (koine/0.4/A02/T01; ../../README.md, The launcher) in
# /Library/casxi-launcher and has launchd run it as the owner's user while he is logged in, or takes it away again.
#
#   sudo bash install.sh --owner <user> --verifier <user> --node <node> --bundle <launcher.mjs> --native <peercred.node> --config <file>
#   sudo bash install.sh --remove --owner <user>
#
# --owner: the user whose sessions they are. --verifier: the verifier's system user, whose group may reach the launcher's socket.
# --node, --bundle, --native: files that nobody but root can change, in directories nobody but root can change; Node 24 or
# later, which stays where it is. --config: the launcher's config (config.sample.json has its form), which is copied: with every account that
# is on this Mac, those too in which no session of a task is to be opened, whose numbers go into `closed` of `seats`. Paths are absolute.
# Run again, it replaces all of that and keeps the roster and the journal. An older bundle goes back the same way, but not to one that does
# not know the lines `archived` and `dropped` once the journal has one: that stops at it (../../README.md, The launcher). Sessions that
# are open stay open, and go on with the channel server they have until they are restarted.
#
# --remove takes the job, the program and the config. The roster and the journal stay, and so do the sessions that are open.
#
# Exit status, with the last line (the owner reads it):
#   0  installed, and it runs; with --remove, removed
#   2  nothing was done: not root, something about the arguments or the config is wrong, another install.sh is running, or
#      ../verifier/common.sh or ../launchd/launcher.plist is missing
#   3  it failed; what is there now is above. Run it again, or --remove
. "$(dirname "${BASH_SOURCE[0]}")/../verifier/common.sh" || { echo '装启动器：没有开始，什么都没有改，原因见上一行'; exit 2; }
BASE=/Library/casxi-launcher
JOB=casxi.launcher
PLIST=/Library/LaunchAgents/$JOB.plist

last() {
  trap - EXIT
  printf '装启动器：%s\n' "$2"
  exit "$1"
}
nothing() {
  say "$1"
  last 2 '没有开始，什么都没有改，原因见上一行'
}
agent() { launchctl print "gui/$uid/$JOB" > /dev/null 2>&1; }
stop_agent() {
  local i
  agent || return 0
  launchctl bootout "gui/$uid/$JOB"
  for i in $(seq "$STOP"); do
    agent || { say "  stopped: the job $JOB"; return 0; }
    sleep 1
  done
  say "NOT stopped: the job $JOB: still there after $i seconds"
  return 1
}

[ "$(id -u)" = 0 ] || nothing 'this has to run as root'
# One at a time, until this process ends.
exec 9< "$(dirname "$PLIST")" && lockf -s -t 0 9 || nothing 'another install.sh is running'
missing=$(needs ../launchd/launcher.plist)
[ -z "$missing" ] || nothing "$missing is missing"
owner='' verifier='' NODE='' bundle='' native='' config='' remove=''
while [ $# -gt 0 ]; do
  if [ "$1" = --remove ]; then remove=1; shift; continue; fi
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

if [ -n "$remove" ]; then
  trap 'last 3 "没有删干净，见上面"' EXIT
  stop_agent && gone "$PLIST" "$PLIST" && gone "$BASE" "$BASE" || exit
  last 0 '已删除；名册、流水与开着的会话都留着'
fi

vid=$(id -u "$verifier" 2> /dev/null) && [ -n "$verifier" ] && [ "$vid" -gt 0 ] && [ "$vid" -lt 500 ] || nothing "--verifier: \"$verifier\" is no system user"
for f in NODE bundle native; do
  real=$([[ ${!f} == /* ]] && realpath "${!f}" 2> /dev/null)
  # The characters that need no care in a plist, in JSON or in sed.
  [[ $real =~ ^/[A-Za-z0-9._/-]+$ ]] && [ -f "$real" ] || nothing "\"${!f}\" is no file by an absolute path"
  why=$(not_roots "$real")
  [ -z "$why" ] || nothing "$why"
  printf -v "$f" %s "$real"
done
[[ $config == /* ]] && [ -f "$config" ] || nothing "\"$config\" is no file by an absolute path"
why=$(unfit_for "$owner")
[ -z "$why" ] || nothing "$why"
# By the launcher that is to be installed, as the one who is to run it.
said=$(as "$owner" "$NODE" "$bundle" --config "$config" check 2>&1) || nothing "$config will not do: $said"
of() { as "$owner" "$NODE" -p 'String(JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8"))[process.argv[2]] ?? "")' "$config" "$1"; }
state=$(of state) && socket=$(of socket) && label=$(of label) || nothing "$config is no JSON"
for p in "$state" "$socket"; do [[ $p =~ ^/[A-Za-z0-9._/-]+$ ]] || nothing "\"$p\" in the config is no path that will do"; done
[ -z "$label" ] || [ "$label" = "$JOB" ] || nothing "the config is for the job $label, not for $JOB"
[ "$(of verifier)" = "$vid" ] || nothing "the config's verifier is not the uid of $verifier, $vid"
[ -d "$(dirname "$state")" ] && [ -d "$(dirname "$(dirname "$socket")")" ] || nothing 'the directories above state and above the socket'\''s are not there'

broken_off() {
  ls -ld "$BASE" "$BASE"/{lib,etc}/* "$PLIST" 2>&1
  say "FAILED: $WHY"
  last 3 '没有做成，原因见上一行。再运行一次，或用 --remove 删掉'
}
trap broken_off EXIT
trap 'fail "stopped by a signal"' INT TERM HUP
why=$(not_roots "$(dirname "$BASE")")
[ -z "$why" ] || fail "$why"
stop_agent || fail "the job $JOB cannot be stopped"
step "$BASE, with lib and etc: root's, 0755" install -d -o root -g wheel -m 0755 "$BASE" "$BASE/lib" "$BASE/etc"
step "$BASE/lib/launcher.mjs, SHA-256 $(shasum -a 256 "$bundle" | cut -c1-64)" install -o root -g wheel -m 0644 "$bundle" "$BASE/lib/launcher.mjs"
step "$BASE/lib/peercred.node" install -o root -g wheel -m 0644 "$native" "$BASE/lib/peercred.node"
step "$BASE/etc/config.json" install -o root -g wheel -m 0644 "$config" "$BASE/etc/config.json"
step "the files of the sessions, in $BASE/lib" "$NODE" "$BASE/lib/launcher.mjs" --config "$BASE/etc/config.json" files
# These are in the owner's home, so it is he who makes them: root would follow where a link there leads.
step "$state: $owner's, 0700" as "$owner" /usr/bin/install -d -m 0700 "$state"
step "$(dirname "$socket"): $owner's, 0750" as "$owner" /usr/bin/install -d -m 0750 "$(dirname "$socket")"
step "its group: $verifier's" chgrp -h "$(id -g "$verifier")" "$(dirname "$socket")"
sed -e "s|@LABEL@|$JOB|g; s|@NODE@|$NODE|g; s|@BASE@|$BASE|g; s|@STATE@|$state|g" "$HERE/../launchd/launcher.plist" > "$PLIST" || fail "$PLIST cannot be written"
step "$PLIST" plutil -lint "$PLIST"

log=$state/launcher.log had=0
[ ! -f "$log" ] || had=$(stat -f %z "$log")
step "load the job $JOB" launchctl bootstrap "gui/$uid" "$PLIST"
for i in $(seq 30); do
  if said=$(tail -c "+$((had + 1))" "$log" 2> /dev/null | grep -m 1 '^[^ ]*Z started'); then
    say "  it runs: $said"
    last 0 '已装好，正在运行'
  fi
  sleep 1
done
say "its log: $(tail -c "+$((had + 1))" "$log" 2>&1 | tail -5)"
fail "the job $JOB does not say within $i seconds that it has started"
