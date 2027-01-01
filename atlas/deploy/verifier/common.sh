# What the isolation test, install.sh and the launcher's install.sh (../launcher/) share (koine/0.4/A02/T00 and T01; deploy/README.md,
# The verifier): steps that say what they do, a user's own rights, the verifier's files, a job, and how an installer ends.
# Sourced, by root and by macOS's own bash (3.2).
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
# Launchd's domain that the job is in; that of a login for the launcher's.
DOMAIN=system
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

# Why the native module <file> will not do for <user> and the Node in $NODE, for it was built for another, or does not give what is
# named after it; nothing when it will. After `unfit_for`.
unfit_native() {
  local user=$1 file=$2 said
  shift 2
  said=$(as "$user" "$NODE" -e 'const [file, ...names] = process.argv.slice(1);
try {
  const native = require(file), none = names.find(n => typeof native[n] !== "function");
  if (none) throw new Error("it gives no " + none);
} catch (e) { console.log(e.message.split("\n")[0]); process.exitCode = 1; }' "$file" "$@" 2>&1) || printf '%s will not do: %s' "$file" "$said"
}

# put_verifier <base> <user> <bundle> <server> <token file> [<the agent's socket> <the launcher's> <peercred.node> <the owner's uid>]: the
# verifier's files. What it runs and reads is root's, what it writes is its user's alone, and the directories above are root's: nobody
# else can rename one of them and put another in its place. Empty: there is no such thing. With the owner's uid there is `owner-answer`
# besides, and a directory for its socket, which the verifier alone writes and the group that is the owner's first may search.
put_verifier() {
  local base=$1 user=$2 bundle=$3 server=$4 token=$5 ledger=${6:-} launcher=${7:-} native=${8:-} owner=${9:-} group why d
  group=$(id -g "$user")
  why=$(not_roots "$(dirname "$base")")
  [ -z "$why" ] || fail "$why"
  # A volume that was attached may keep no owners (`noowners`), and then keeps nobody out.
  [ "$(stat -f %d "$(dirname "$base")")" = "$(stat -f %d /private/var)" ] || fail "$(dirname "$base") is not on the system's disk"
  step "$base, with lib and etc: root's, 0755" install -d -o root -g wheel -m 0755 "$base" "$base/lib" "$base/etc"
  step "$base/state, secrets and log: $user's, 0700" install -d -o "$user" -g "$group" -m 0700 "$base/state" "$base/secrets" "$base/log"
  step "$base/lib/verifier.mjs, SHA-256 $(shasum -a 256 "$bundle" | cut -c1-64)" install -o root -g wheel -m 0644 "$bundle" "$base/lib/verifier.mjs"
  [ "$token" = "$base/secrets/commands-token" ] || step "$base/secrets/commands-token: $user's, 0600" install -o "$user" -g "$group" -m 0600 "$token" "$base/secrets/commands-token"
  if [ -z "$launcher$owner" ]; then
    gone "$base/lib/peercred.node" "$base/lib/peercred.node" || fail "$base/lib/peercred.node cannot be deleted"
  elif [ "$native" != "$base/lib/peercred.node" ]; then
    step "$base/lib/peercred.node, SHA-256 $(shasum -a 256 "$native" | cut -c1-64)" install -o root -g wheel -m 0644 "$native" "$base/lib/peercred.node"
  fi
  if [ -z "$owner" ]; then
    for d in bin ask; do gone "$base/$d" "$base/$d" || fail "$base/$d cannot be deleted"; done
  else
    step "$base/bin: root's, 0755" install -d -o root -g wheel -m 0755 "$base/bin"
    sed -e "s|@NODE@|$NODE|g; s|@BASE@|$base|g" "$HERE/owner-answer" > "$base/etc/owner-answer.new" || fail "$base/etc/owner-answer.new cannot be written"
    step "$base/bin/owner-answer: root's, 0755" install -o root -g wheel -m 0755 "$base/etc/owner-answer.new" "$base/bin/owner-answer"
    rm -f "$base/etc/owner-answer.new"
    step "$base/ask: $user's, 0750, for uid $owner" install -d -o "$user" -g "$(id -g "$owner")" -m 0750 "$base/ask"
    owner=", \"answers\": \"$base/ask/socket\", \"owner\": $owner"
  fi
  [ -z "$ledger" ] || ledger=", \"ledger\": \"$ledger\""
  [ -z "$launcher" ] || launcher=", \"launcher\": \"$launcher\""
  printf '{"state": "%s/state", "server": "%s", "tokenFile": "%s/secrets/commands-token"%s%s%s}\n' "$base" "$server" "$base" "$ledger" "$launcher" "$owner" > "$base/etc/config.new" || fail "$base/etc/config.new cannot be written"
  # Whole or not at all: what the next run is not told, it reads there.
  step "$base/etc/config.json" mv -f "$base/etc/config.new" "$base/etc/config.json"
}

# out_of_backups <directory> [as <user>]: have Time Machine leave it out, and stop unless macOS says then that it does: what tmutil
# ends with does not tell. An old copy put back would have done once more what was done since. $DO is what the owner can do.
out_of_backups() {
  local dir=$1 said is
  shift
  said=$("$@" tmutil addexclusion "$dir" 2>&1)
  is=$("$@" tmutil isexcluded "$dir" 2>&1)
  if [[ $is == '[Excluded]'* ]]; then say "  $dir: left out of backups"; return; fi
  case $said in
    *'Full Disk Access'*) DO='在“系统设置”的“隐私与安全性 → 完全磁盘访问权限”里打开你用的终端，' ;;
    *) DO='让会话看上一行，查清为什么备份不肯跳过它的数据，' ;;
  esac
  fail "$dir would still be backed up: ${is:-tmutil says nothing}; when it was to be left out: ${said:-nothing}"
}

# put_job <plist of ../launchd> <where it goes> <base> <label> <user> <state>: the file by which launchd starts the job, at a boot or a
# login too. It comes last, whole, and after what it starts was written out; `unhook` takes it away first.
put_job() {
  local new=$3/etc/job.plist
  sed -e "s|@LABEL@|$4|g; s|@USER@|$5|g; s|@NODE@|$NODE|g; s|@BASE@|$3|g; s|@STATE@|$6|g" "$HERE/../launchd/$1" > "$new" || fail "$new cannot be written"
  step "the file of the job $4" plutil -lint "$new"
  sync
  step "$2" mv -f "$new" "$2"
}

running() { launchctl print "$DOMAIN/$1" > /dev/null 2>&1; }
# The process of a job, while it has one.
pid_of() { launchctl print "$DOMAIN/$1" 2> /dev/null | awk '$1 == "pid" { print $3; exit }'; }

# log_after <user> <log> <bytes>: what a log has after that many, as the user who writes it may read it, and only of a file.
log_after() { as "$1" /bin/sh -c 'if [ -f "$1" ]; then exec tail -c "+$(($2 + 1))" "$1"; else echo "$1 is no file"; fi' sh "$2" "$3"; }

# start_job <label> <plist> <log> <user>: load the job, and wait until its program says that it has started: that line, in $STARTED.
start_job() {
  local label=$1 log=$3 user=$4 had i
  had=$(as "$user" stat -f %z "$log" 2> /dev/null) || had=0
  step "load the job $label" launchctl bootstrap "$DOMAIN" "$2"
  for i in $(seq 30); do
    if STARTED=$(log_after "$user" "$log" "$had" 2> /dev/null | grep -m 1 '^[^ ]*Z started'); then
      say "  it runs: $STARTED"
      return
    fi
    sleep 1
  done
  say "its log: $(log_after "$user" "$log" "$had" 2>&1 | tail -5)"
  fail "the job $label does not say within $i seconds that it has started"
}

# Unload the job, if it is there, and wait until launchd is rid of it, so that it can be loaded again.
stop_job() {
  local label=$1 said i
  running "$label" || return 0
  said=$(launchctl bootout "$DOMAIN/$label" 2>&1)
  for i in $(seq "$STOP"); do
    running "$label" || { say "  removed: the job $label"; return 0; }
    sleep 1
  done
  say "NOT removed: the job $label: still there after $i seconds: $said"
  return 1
}

# unhook <label> <plist>: stop the job, and have nothing that would start it again, whatever becomes of its files from here on: broken
# off halfway, a new program could else run with the old config, or the old one with the new.
unhook() {
  local left=0
  stop_job "$1" || left=1
  gone "$2" "$2" || left=1
  sync
  return $left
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

# How an install.sh ends. It has set WHAT, the words that its last line begins with, BASE, JOB, PLIST, and BEFORE where something was
# there already; and has `remove`, which takes back what one run has made. TEMP: a directory for this run alone, once it has one.
TEMP=
last() {
  trap - EXIT
  [ -z "$TEMP" ] || rm -rf "$TEMP"
  printf '%s：%s\n' "$WHAT" "$2"
  exit "$1"
}
nothing() {
  say "$1"
  last 2 '没有开始，什么都没有改，原因见上一行'
}
why_not() { say "FAILED: $(printf '%s' "$WHY" | tr '\n' ' ')"; }
# In capitals what it reads, for it runs inside the function that failed, among that one's own variables.
DO=
broken_off() {
  trap '' INT TERM HUP
  if [ -n "$BEFORE" ]; then
    if running "$JOB"; then say "the job $JOB is loaded"; else say "the job $JOB is not loaded"; fi
    ls -ld "$BASE" "$BASE"/* "$BASE"/{lib,etc}/* "$PLIST"
    why_not
    last 4 "没有做成，原因见上一行。原来装着的可能已经换掉一部分：${DO}再运行一次，或用 --remove 删掉"
  fi
  if remove; then
    why_not
    last 3 "没有做成，原因见上一行。这次建的都已删除${DO:+。要装，先${DO}再运行一次}"
  fi
  why_not
  last 4 '没有做成，原因见上一行。这次建的没有删干净，见上面以 NOT 开头的行'
}
