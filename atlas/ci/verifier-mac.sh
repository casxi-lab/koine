#!/bin/bash
# What .github/workflows/verifier-mac.yml runs on a Mac of GitHub's (koine/0.4/A02/T00, case 54): the isolation test and the
# installing of the verifier (atlas/deploy/verifier/), the very scripts that later run on the owner's Mac, as they should go,
# as they should not, and broken off; and that nothing of them is left. The user who runs this plays the owner; he may `sudo`
# without a password, so what `sudo -k` does is not to be seen here. By /bin/bash throughout, which is what a Mac has.
#
#   /bin/bash atlas/ci/verifier-mac.sh <node> <verifier.mjs> <verifier-isolation.mjs>        # absolute paths
#
# Not for a Mac somebody uses: it is an administrator's from the first case to the last. Exit status: 0 when every case went
# as it should.

set -u
[ $# = 3 ] && [ "${GITHUB_ACTIONS:-}" = true ] || { echo 'for the workflow verifier-mac: <node> <verifier.mjs> <verifier-isolation.mjs>'; exit 2; }
node=$1 bundle=$2 site=$3
me=$(id -un)
scripts=$(cd "$(dirname "$0")/../deploy/verifier" && pwd -P)
test=/Library/casxi-verifier-isolation user=_casxiverifiertest
real=/Library/casxi-verifier plist=/Library/LaunchDaemons/casxi.verifier.plist
args=(--owner "$me" --node "$node" --bundle "$bundle" --site "$site")
out=$(mktemp)
rows=() bad=0

row() {
  [ "$1" = ok ] || bad=1
  rows+=("$1  $2")
  printf '%s: %s\n' "$1" "$2"
}
# expect <exit status> <what the last line has> <case> <command...>
expect() {
  local code=$1 words=$2 what=$3 from=$SECONDS got last how=ok
  shift 3
  echo "::group::$what"
  "$@" 2>&1 | tee "$out"
  got=${PIPESTATUS[0]} last=$(tail -1 "$out")
  echo '::endgroup::'
  [ "$got" = "$code" ] && [[ $last == *"$words"* ]] || how=WRONG
  row "$how" "$what: $((SECONDS - from)) s, exit $got (should be $code): $last"
}
# refused <case> <command...>: as this user, for want of permission.
refused() {
  local what=$1 said how=WRONG
  shift
  if ! said=$("$@" 2>&1 < /dev/null) && [[ $said == *'Permission denied'* || $said == *'Operation not permitted'* ]]; then how=ok; fi
  row "$how" "$what: $said"
}
append() { echo x >> "$1"; }
# Users, groups, jobs, the directories written to, and files whose user is gone.
snapshot() {
  dscl . -list /Users UniqueID
  dscl . -list /Groups PrimaryGroupID
  ls -1A /Library /Library/LaunchDaemons
  sudo launchctl list | awk '/casxi/ { print $3 }'
  sudo find /private/var /Library -xdev -nouser 2> /dev/null | sort
}

snapshot > "$out.before"
expect 0 '测试用的东西都已删除' 'nothing there to remove' sudo /bin/bash "$scripts/isolation.sh" --remove
expect 2 '要以管理员权限运行' 'without being root' /bin/bash "$scripts/isolation.sh" "${args[@]}"
expect 2 '参数不对' 'an owner who does not exist' sudo /bin/bash "$scripts/isolation.sh" --owner nobody-of-this-name "${args[@]:2}"
expect 0 '全部通过，测试用的东西都已删除' 'the whole test' sudo /bin/bash "$scripts/isolation.sh" "${args[@]}"

# A hole, which the test has to find: one file open to all.
expect 0 '' 'first part, alone' sudo /bin/bash "$scripts/isolation-setup.sh" "${args[@]}"
attempts=(/bin/bash "$test/lib/isolation-attempts.sh" --as "$me" --state "$test/state" --own "$test/own" --expect refused)
expect 0 '24 attempts, each refused' 'second part, alone and without sudo' "${attempts[@]}"
expect 3 'STOPPED' 'second part, as root' sudo "${attempts[@]}"
sudo chmod 0755 "$test/state"
sudo chmod 0666 "$test/state/audit.jsonl"
expect 1 'NOT all refused: 2 of 24' 'second part, with audit.jsonl open to all' "${attempts[@]}"
expect 1 '' 'third part, after that' sudo /bin/bash "$scripts/isolation-finish.sh"

# Broken off: killed, so that nothing was tidied up, and stopped by a signal, where it does so itself.
expect 0 '' 'first part, and no more' sudo /bin/bash "$scripts/isolation-setup.sh" "${args[@]}"
expect 0 '全部通过，测试用的东西都已删除' 'the whole test over what that has left' sudo /bin/bash "$scripts/isolation.sh" "${args[@]}"
stopped() {
  local pid
  sudo /bin/bash "$scripts/isolation.sh" "${args[@]}" &
  pid=$!
  until [ -e "$test/node" ] || ! kill -0 "$pid" 2> /dev/null; do sleep 0.2; done
  sudo pkill -TERM -f 'isolation.sh --owner'
  wait "$pid"
}
expect 3 '没有做成，没有结论；测试用的东西都已删除' 'the whole test, stopped halfway' stopped

# Installing, for the test's user and with the test's Node, which are root's as they have to be.
expect 0 '' 'first part, for a user and a Node' sudo /bin/bash "$scripts/isolation-setup.sh" "${args[@]}"
echo 'if (process.argv.includes("start")) process.exit(1);' | sudo tee "$test/lib/never-starts.mjs" > /dev/null
echo 'process.exit(1);' | sudo tee "$test/lib/broken.mjs" > /dev/null
install=(sudo /bin/bash "$scripts/install.sh" --user "$user" --node "$test/node" --server http://127.0.0.1:9)
token=(--token-file "$test/token")
expect 2 '没有开始，什么都没有改' 'install a bundle that is not root'"'"'s' "${install[@]}" "${token[@]}" --bundle "$bundle"
expect 2 '没有开始，什么都没有改' 'install without a token' "${install[@]}" --bundle "$test/lib/verifier.mjs"
expect 3 '这次建的都已删除' 'install one that does not run' "${install[@]}" "${token[@]}" --bundle "$test/lib/broken.mjs"
if [ -e "$real" ] || [ -e "$plist" ]; then row WRONG 'something of that is left'; else row ok 'nothing of that is left'; fi
expect 0 '已装好，正在运行' 'install' "${install[@]}" "${token[@]}" --bundle "$test/lib/verifier.mjs"
pid=$(sudo launchctl print system/casxi.verifier | awk '$1 == "pid" { print $3; exit }')
if [ "$(ps -o user= -p "$pid" | tr -d ' ')" = "$user" ]; then row ok "it runs as $user"; else row WRONG "process $pid does not run as $user"; fi
for f in "$real/lib/verifier.mjs" "$real/etc/config.json" "$plist" "$real/secrets/commands-token" "$real/state/audit.jsonl" "$real/log/verifier.log"; do refused "$me appends to $f" append "$f"; done
refused "$me reads the token" cat "$real/secrets/commands-token"
refused "$me renames $real" mv "$real" "$real.moved"
expect 0 '已装好，正在运行' 'install again, with the token that is there' "${install[@]}" --bundle "$test/lib/verifier.mjs"
expect 4 '再运行一次，或用 --remove 删掉' 'install one that does not start over it' "${install[@]}" --bundle "$test/lib/never-starts.mjs"
expect 0 '已装好，正在运行' 'install the right one again' "${install[@]}" --bundle "$test/lib/verifier.mjs"
sudo cp "$test/state/keys.json" "$real/state/keys.json"
expect 0 "留在 $real/state" 'remove it, once a passkey is registered' "${install[@]:0:3}" --remove
sudo rm -r "$real"
expect 0 '已删除' 'remove it, where nothing is' "${install[@]:0:3}" --remove
expect 0 '测试用的东西都已删除' 'remove the test' sudo /bin/bash "$scripts/isolation.sh" --remove

snapshot > "$out.after"
if diff "$out.before" "$out.after"; then row ok 'users, groups, jobs and files are as before'; else row WRONG 'users, groups, jobs or files are not as before'; fi

echo
echo "The cases, $SECONDS seconds in all:"
printf '%s\n' "${rows[@]}"
exit "$bad"
