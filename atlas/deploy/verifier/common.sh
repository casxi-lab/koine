# What the isolation test and install.sh share (koine/0.4/A02/T00; deploy/README.md, The verifier): steps that say what
# they do, a user's own rights, and the verifier's files and job. Sourced, by root and by macOS's own bash (3.2).
#
# A script that uses it has no question for a person, not for a password either: whoever starts it has made it root. It tells
# how it went by its exit status and, for the owner, by its last line, which is in Chinese as the site is.

set -u
PATH=/usr/bin:/bin:/usr/sbin:/sbin
LC_ALL=C
export PATH LC_ALL
umask 022
HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)
# Not in a directory a system user may not search.
cd /

# What the isolation test makes, and nothing else has these names.
TEST=_casxiverifiertest                 # its user, and the group that is this user's first
TEST_BASE=/Library/casxi-verifier-isolation
TEST_JOB=casxi.verifier-isolation
# How many seconds macOS gets each time a user or a group is made or deleted: it may ask first, in a window, whether the
# terminal may administer the computer, and `dscl` waits for the answer without a word. And how many the probe for that has in
# all, when somebody is there to answer; UNTIL is then the second (of $SECONDS) after which nothing is waited for.
LIMIT=60
PROBE_LIMIT=180
UNTIL=
# How many seconds launchd gets to be rid of a job, and a process to be gone once it is killed.
STOP=30
KILLED=10

say() { printf '%s\n' "$*"; }

# Stop here: the trap of the script (EXIT) takes back what it made. The words are kept for the last line.
WHY=
fail() {
  WHY=$*
  say "FAILED: $WHY"
  exit 3
}

# needs <file...>: the first of these, by its place from here, that is not there; nothing when all are.
needs() {
  local f
  for f in "$@"; do [ -f "$HERE/$f" ] || { printf '%s' "$HERE/$f"; return; }; done
}

# step <what> <command...>: run it, and say so; when it fails, stop with its own words.
step() {
  local what=$1 said
  shift
  if said=$("$@" 2>&1); then say "  $what"; else fail "$what (exit $?): $said"; fi
}

# directory <dscl arguments...>: change the Mac's directory of users, but give up when the time is over. In a process of its
# own, which takes the dscl with it when it is stopped: left behind, that one would hold what waits for its words.
directory() (
  until=$((SECONDS + LIMIT))
  [ -z "$UNTIL" ] || until=$UNTIL
  trap 'kill -KILL "$pid"; exit 1' INT TERM HUP
  dscl . "$@" &
  pid=$!
  while kill -0 "$pid" 2> /dev/null; do
    if [ "$SECONDS" -ge "$until" ]; then
      kill -KILL "$pid"
      { wait "$pid"; } 2> /dev/null
      echo 'macOS did not answer in time; it may be asking, in a window, whether the terminal may administer this computer'
      exit 1
    fi
    sleep 0.05
  done
  wait "$pid"
)

# Why <path>, or a directory above it, could be changed by another than root; nothing when it could not.
not_roots() {
  local p=$1 owner mode
  while :; do
    owner=$(stat -f %u "$p") mode=$(stat -f %Lp "$p") || { printf '%s cannot be read' "$p"; return; }
    [ "$owner" = 0 ] || { printf "%s belongs to uid %s, not to root" "$p" "$owner"; return; }
    [ $((0$mode & 022)) = 0 ] || { printf '%s has mode %s: others than root may write it' "$p" "$mode"; return; }
    if ls -lde "$p" | grep -q ' allow '; then printf '%s has an access control list that allows more than its mode' "$p"; return; fi
    [ "$p" != / ] || return
    p=$(dirname "$p")
  done
}

# Why the Node in $NODE will not do for <user>; nothing when it will. What Node loads is as much the program as Node is: a build
# that takes libraries from elsewhere than the system will not do. `sudo` and not `as`: that would have root run this Node before
# anybody has looked at it.
LOADS='process.report.excludeNetwork = true;
const other = process.report.getReport().sharedObjects.filter(p => p !== process.execPath && !/^\/(usr\/lib|System)\//.test(p));
if (parseInt(process.versions.node) < 24 || other.length > 0) { console.log(process.version, "loads", other.length, "libraries that are not the system'"'"'s:", other.slice(0, 3).join(", ")); process.exitCode = 1; }'
unfit_for() {
  local said
  said=$(sudo -n -u "$1" "$NODE" -e "$LOADS" 2>&1) || printf '%s will not do: %s' "$NODE" "$said"
}

# as <user> <command...>: run it as that user, by the Node in $NODE. Not with `sudo -u`, which gives the process a fixed
# list of 16 groups at most: `initgroups` is what a login does, and the kernel then asks the directory for the user's
# groups, all of them and none of root's. The environment is not root's either.
AS='
const [user, uid, gid, program, ...args] = process.argv.slice(1);
process.initgroups(user, Number(gid));
process.setgid(Number(gid));
process.setuid(Number(uid));
const r = require("node:child_process").spawnSync(program, args, { stdio: "inherit", cwd: "/", env: { PATH: "/usr/bin:/bin:/usr/sbin:/sbin", LC_ALL: "C" } });
if (r.error) throw r.error;
process.exitCode = r.status ?? 1;
'
as() {
  local user=$1
  shift
  "$NODE" -e "$AS" -- "$user" "$(id -u "$user")" "$(id -g "$user")" "$@"
}

# put_verifier <base> <label> <user> <bundle> <server> <token file> <plist> [<the agent's socket>]: the verifier's files. What
# it runs and reads is root's, what it writes is its user's alone, and the directories above are root's: nobody else can
# rename one of them and put another in its place.
put_verifier() {
  local base=$1 label=$2 user=$3 bundle=$4 server=$5 token=$6 plist=$7 ledger=${8:-} group why
  group=$(id -g "$user")
  why=$(not_roots "$(dirname "$base")")
  [ -z "$why" ] || fail "$why"
  # A volume that was attached may keep no owners (`noowners`), and then keeps nobody out.
  [ "$(stat -f %d "$(dirname "$base")")" = "$(stat -f %d /private/var)" ] || fail "$(dirname "$base") is not on the system's disk"
  step "$base, with lib and etc: root's, 0755" install -d -o root -g wheel -m 0755 "$base" "$base/lib" "$base/etc"
  step "$base/state, secrets and log: $user's, 0700" install -d -o "$user" -g "$group" -m 0700 "$base/state" "$base/secrets" "$base/log"
  step "$base/lib/verifier.mjs, SHA-256 $(shasum -a 256 "$bundle" | cut -c1-64)" install -o root -g wheel -m 0644 "$bundle" "$base/lib/verifier.mjs"
  [ "$token" = "$base/secrets/commands-token" ] || step "$base/secrets/commands-token: $user's, 0600" install -o "$user" -g "$group" -m 0600 "$token" "$base/secrets/commands-token"
  [ -z "$ledger" ] || ledger=", \"ledger\": \"$ledger\""
  printf '{"state": "%s/state", "server": "%s", "tokenFile": "%s/secrets/commands-token"%s}\n' "$base" "$server" "$base" "$ledger" > "$base/etc/config.json" || fail "$base/etc/config.json cannot be written"
  sed -e "s|@LABEL@|$label|g; s|@USER@|$user|g; s|@NODE@|$NODE|g; s|@BASE@|$base|g" "$HERE/../launchd/verifier.plist" > "$plist" || fail "$plist cannot be written"
  step "$plist" plutil -lint "$plist"
}

running() { launchctl print "system/$1" > /dev/null 2>&1; }
# The process of a job, while it has one.
pid_of() { launchctl print "system/$1" 2> /dev/null | awk '$1 == "pid" { print $3; exit }'; }

# start_verifier <base> <label> <plist>: load the job, and wait until the verifier says it has started: that line, in $STARTED.
start_verifier() {
  local log=$1/log/verifier.log label=$2 had=0 i
  [ ! -e "$log" ] || had=$(stat -f %z "$log")
  step "load the job $label" launchctl bootstrap system "$3"
  for i in $(seq 30); do
    if tail -c "+$((had + 1))" "$log" 2> /dev/null | grep -q '^[^ ]*Z started'; then
      STARTED=$(tail -c "+$((had + 1))" "$log" | grep -m 1 '^[^ ]*Z started')
      say "  it runs: $STARTED"
      return
    fi
    sleep 1
  done
  say "its log: $(tail -c "+$((had + 1))" "$log" 2>&1 | tail -5)"
  fail "the job $label does not say within $i seconds that it has started"
}

# Unload the job, if it is there, and wait until launchd is rid of it, so that it can be loaded again.
stop_job() {
  local label=$1 said i
  running "$label" || return 0
  said=$(launchctl bootout "system/$label" 2>&1)
  for i in $(seq "$STOP"); do
    running "$label" || { say "  removed: the job $label"; return 0; }
    sleep 1
  done
  say "NOT removed: the job $label: still there after $i seconds: $said"
  return 1
}

# gone <what> <path>: delete a file or a directory.
gone() {
  local said
  [ -e "$2" ] || [ -L "$2" ] || return 0
  if said=$(rm -rf "$2" 2>&1); then say "  removed: $1"; else say "NOT removed: $1: $said"; return 1; fi
}

# exists <Users|Groups>: whether the test's user, or its group, is there.
exists() { dscl . -read "/$1/$TEST" > /dev/null 2>&1; }

# delete_record <Users|Groups> <what>: delete the test's user or its group.
delete_record() {
  local said
  exists "$1" || return 0
  said=$(directory -delete "/$1/$TEST" 2>&1)
  exists "$1" || { say "  removed: $2"; return 0; }
  say "NOT removed: $2: $said"
  return 1
}

# Kill what runs as the user of this number, and wait until it is gone.
kill_all() {
  local left i
  pgrep -U "$1" > /dev/null || return 0
  for i in $(seq "$KILLED"); do
    pkill -KILL -U "$1"
    sleep 1
    left=$(pgrep -U "$1" | tr '\n' ' ')
    [ -n "$left" ] || { say "  stopped: what else ran as $TEST"; return 0; }
  done
  say "NOT stopped: the processes ${left% }: still there, $i seconds after they were killed"
  return 1
}

# remove_user: the test's user with all that is its own, and its group. Exit status 4: something of that is still there; 5: a
# process of it is, and then the user is too, for by the user the process is found.
remove_user() {
  local left=0 uid d
  if uid=$(id -u "$TEST" 2> /dev/null) && [ "$uid" -ge 450 ] && [ "$uid" -lt 500 ]; then
    if ! kill_all "$uid"; then
      say "NOT removed: the user $TEST: a process of it still runs"
      ! exists Groups || say "NOT removed: the group $TEST: its user is still there"
      return 5
    fi
    # macOS gives each user that runs a program a directory for temporary files, /private/var/folders/<2>/<many>, and
    # leaves it there when the user goes. It is found by its owner, so also one that a broken-off test has left.
    for d in $(find /private/var/folders -mindepth 2 -maxdepth 2 -user "$uid" 2> /dev/null); do
      if [[ $d =~ ^/private/var/folders/[A-Za-z0-9_+-]{2}/[A-Za-z0-9_+-]+$ ]] && [ ! -L "$d" ] && [ -d "$d" ] && [ "$(stat -f %u "$d")" = "$uid" ]; then
        gone "its folders $d" "$d" || left=4
      else
        say "NOT removed: its folders $d: not what macOS makes for a user"
        left=4
      fi
    done
  fi
  delete_record Users "the user $TEST" || left=4
  delete_record Groups "the group $TEST" || left=4
  dsmemberutil flushcache
  return $left
}

# The highest number from 499 down to 450, where macOS wants such users, that no user and no group has.
free_id() {
  local taken id
  taken=$(dscl . -list /Users UniqueID && dscl . -list /Groups PrimaryGroupID) || return 1
  for id in $(seq 499 -1 450); do
    printf '%s\n' "$taken" | awk -v id="$id" '$NF == id { exit 1 }' && { echo "$id"; return; }
  done
  return 1
}

# make_user: the test's user and its group; stops the script when it cannot.
make_user() {
  local id line
  id=$(free_id) || fail 'no number from 450 to 499 is free for a user and its group'
  step "the group $TEST" directory -create "/Groups/$TEST"
  step "its number, $id" directory -create "/Groups/$TEST" PrimaryGroupID "$id"
  step "the user $TEST" directory -create "/Users/$TEST"
  for line in "UniqueID $id" "PrimaryGroupID $id" 'NFSHomeDirectory /var/empty' 'UserShell /usr/bin/false' 'RealName casxi verifier isolation test' 'IsHidden 1' 'Password *'; do
    step "its $line" directory -create "/Users/$TEST" "${line%% *}" "${line#* }"
  done
}
