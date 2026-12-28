# What the isolation test and install.sh share (koine/0.4/A02/T00; deploy/README.md, The verifier): steps that say what
# they do, a user's own rights, and the verifier's files and job. Sourced, by root and by macOS's own bash (3.2).
#
# A script that uses it has no question for a person and no call of `sudo`: whoever starts it has made it root. It tells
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

say() { printf '%s\n' "$*"; }

# Stop here: the trap of the script (EXIT) takes back what it made. The words are kept for the last line.
WHY=
fail() {
  WHY=$*
  say "FAILED: $WHY"
  exit 3
}

# step <what> <command...>: run it, and say so; when it fails, stop with its own words.
step() {
  local what=$1 said
  shift
  if said=$("$@" 2>&1); then say "  $what"; else fail "$what (exit $?): $said"; fi
}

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

# put_verifier <base> <label> <user> <bundle> <server> <token file> <plist>: the verifier's files. What it runs and reads
# is root's, what it writes is its user's alone, and the directories above are root's: nobody else can rename one of them
# and put another in its place.
put_verifier() {
  local base=$1 label=$2 user=$3 bundle=$4 server=$5 token=$6 plist=$7 group why
  group=$(id -g "$user")
  why=$(not_roots "$(dirname "$base")")
  [ -z "$why" ] || fail "$why"
  # A volume that was attached may keep no owners (`noowners`), and then keeps nobody out.
  [ "$(stat -f %d "$(dirname "$base")")" = "$(stat -f %d /private/var)" ] || fail "$(dirname "$base") is not on the system's disk"
  step "$base, with lib and etc: root's, 0755" install -d -o root -g wheel -m 0755 "$base" "$base/lib" "$base/etc"
  step "$base/state, secrets and log: $user's, 0700" install -d -o "$user" -g "$group" -m 0700 "$base/state" "$base/secrets" "$base/log"
  step "$base/lib/verifier.mjs, SHA-256 $(shasum -a 256 "$bundle" | cut -c1-64)" install -o root -g wheel -m 0644 "$bundle" "$base/lib/verifier.mjs"
  [ "$token" = "$base/secrets/commands-token" ] || step "$base/secrets/commands-token: $user's, 0600" install -o "$user" -g "$group" -m 0600 "$token" "$base/secrets/commands-token"
  printf '{"state": "%s/state", "server": "%s", "tokenFile": "%s/secrets/commands-token"}\n' "$base" "$server" "$base" > "$base/etc/config.json" || fail "$base/etc/config.json cannot be written"
  sed -e "s|@LABEL@|$label|g; s|@USER@|$user|g; s|@NODE@|$NODE|g; s|@BASE@|$base|g" "$HERE/../launchd/verifier.plist" > "$plist" || fail "$plist cannot be written"
  step "$plist" plutil -lint "$plist"
}

running() { launchctl print "system/$1" > /dev/null 2>&1; }
# The process of a job, while it has one.
pid_of() { launchctl print "system/$1" 2> /dev/null | awk '$1 == "pid" { print $3; exit }'; }

# start_verifier <base> <label> <plist>: load the job, and wait until the verifier says it has started.
start_verifier() {
  local log=$1/log/verifier.log label=$2 had=0 i
  [ ! -e "$log" ] || had=$(stat -f %z "$log")
  step "load the job $label" launchctl bootstrap system "$3"
  for i in $(seq 30); do
    if tail -c "+$((had + 1))" "$log" 2> /dev/null | grep -q '^[^ ]*Z started'; then
      say "  it runs: $(tail -c "+$((had + 1))" "$log" | grep -m 1 '^[^ ]*Z started')"
      return
    fi
    sleep 1
  done
  say "its log: $(tail -c "+$((had + 1))" "$log" 2>&1 | tail -5)"
  fail "the job $label does not say within $i seconds that it has started"
}

# Unload the job, if it is there, and wait until its process is gone, so that it can be loaded again.
stop_job() {
  local label=$1 said i
  running "$label" || return 0
  said=$(launchctl bootout "system/$label" 2>&1)
  for i in $(seq 30); do
    running "$label" || { say "  removed: the job $label"; return 0; }
    sleep 1
  done
  say "NOT removed: the job $label, after $i seconds: $said"
  return 1
}

# gone <what> <path>: delete a file or a directory.
gone() {
  local said
  [ -e "$2" ] || [ -L "$2" ] || return 0
  if said=$(rm -rf "$2" 2>&1); then say "  removed: $1"; else say "NOT removed: $1: $said"; return 1; fi
}
