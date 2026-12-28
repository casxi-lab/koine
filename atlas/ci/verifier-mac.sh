#!/bin/bash
# What .github/workflows/verifier-mac.yml runs on a Mac of GitHub's (koine/0.4/A02/T00, case 54): the isolation test and the
# installing of the verifier (atlas/deploy/verifier/), the very scripts that later run on the owner's Mac, as they should go,
# as they should not, and broken off; and that nothing of them is left. The user who runs this plays the owner; he may `sudo`
# without a password, so what `sudo -k` does is not to be seen here, nor is the window in which macOS asks. By /bin/bash
# throughout, which is what a Mac has, and, as there, from directories of root's that hold the files a script needs and no more.
#
#   /bin/bash atlas/ci/verifier-mac.sh <node> <verifier.mjs> <verifier-isolation.mjs>        # absolute paths
#
# Not for a Mac somebody uses: it is an administrator's from the first case to the last. Exit status: 0 when every case went
# as it should.

set -u
[ $# = 3 ] && [ "${GITHUB_ACTIONS:-}" = true ] || { echo 'for the workflow verifier-mac: <node> <verifier.mjs> <verifier-isolation.mjs>'; exit 2; }
bundle=$2 site=$3
me=$(id -un)
deploy=$(cd "$(dirname "$0")/../deploy" && pwd -P)
test=/Library/casxi-verifier-isolation user=_casxiverifiertest
real=/Library/casxi-verifier plist=/Library/LaunchDaemons/casxi.verifier.plist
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
# copy <name> <file of deploy/...>: these files alone, root's, in $copies/<name>. Not in /private/var/tmp, which anyone may
# write: Node is there too, which the scripts run as root, and the one of this Mac is its user's.
copies=$(sudo mktemp -d /Library/casxi-verifier-mac.XXXXXX)
sudo chmod 0755 "$copies"
sudo install -o root -g wheel -m 0755 "$1" "$copies/node"
node=$copies/node
args=(--owner "$me" --node "$node" --bundle "$bundle" --site "$site")
copy() {
  local to=$copies/$1 f
  shift
  for f in "$@"; do sudo install -d -o root -g wheel -m 0755 "$to" "$to/${f%/*}" && sudo install -o root -g wheel -m 0644 "$deploy/$f" "$to/$f"; done
}
# What each needs, as deploy/README.md (The verifier) has it.
probe_files=(verifier/isolation.sh verifier/common.sh)
isolation_files=(verifier/isolation.sh verifier/common.sh verifier/isolation-setup.sh verifier/isolation-attempts.sh verifier/isolation-finish.sh launchd/verifier.plist)
install_files=(verifier/install.sh verifier/common.sh launchd/verifier.plist)
copy probe "${probe_files[@]}"
copy isolation "${isolation_files[@]}"
copy install "${install_files[@]}"
scripts=$copies/isolation/verifier
isolation=(sudo /bin/bash "$scripts/isolation.sh")

expect 0 '弹窗试探：macOS 让删除用户；测试用的东西都已删除' 'the probe' sudo /bin/bash "$copies/probe/verifier/isolation.sh" --probe
expect 2 '弹窗试探：没有开始，什么都没有建：要以管理员权限运行' 'the probe without being root' /bin/bash "$copies/probe/verifier/isolation.sh" --probe
expect 2 '弹窗试探：没有开始，什么都没有建：参数不对' 'the probe with an argument' sudo /bin/bash "$copies/probe/verifier/isolation.sh" --probe --remove
expect 0 '测试用的东西都已删除' 'nothing there to remove' "${isolation[@]}" --remove
expect 2 '要以管理员权限运行' 'without being root' /bin/bash "$scripts/isolation.sh" "${args[@]}"
expect 2 '参数不对' 'an owner who does not exist' "${isolation[@]}" --owner nobody-of-this-name "${args[@]:2}"
expect 2 '参数不对' 'a Node that is not root'"'"'s' "${isolation[@]}" --owner "$me" --node "$1" "${args[@]:4}"
expect 0 '全部通过，测试用的东西都已删除' 'the whole test' "${isolation[@]}" "${args[@]}"

# One file missing, each in turn: it stops before it makes anything.
all_but() {
  local name=$1 but=$2 f
  shift 2
  sudo rm -rf "$copies/$name"
  for f in "$@"; do [ "$f" = "$but" ] || copy "$name" "$f"; done
}
for f in "${isolation_files[@]:1}"; do
  all_but fewer "$f" "${isolation_files[@]}"
  expect 2 '隔离实测：没有开始，什么都没有建：缺文件' "the whole test without $f" sudo /bin/bash "$copies/fewer/verifier/isolation.sh" "${args[@]}"
done
for f in "${install_files[@]:1}"; do
  all_but fewer "$f" "${install_files[@]}"
  expect 2 '装验签器：没有开始，什么都没有改' "install without $f" sudo /bin/bash "$copies/fewer/verifier/install.sh" --user "$me" --node "$node" --bundle "$bundle" --server http://127.0.0.1:9
  if grep -qE 'is missing|No such file' "$out"; then row ok 'it was for that file'; else row WRONG 'it was not for that file'; fi
done
if id "$user" > /dev/null 2>&1 || [ -e "$test" ] || [ -e "$real" ] || [ -e "$plist" ]; then row WRONG 'something was made without that file'; else row ok 'nothing was made without that file'; fi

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
expect 0 '全部通过，测试用的东西都已删除' 'the whole test over what a killed one has left' "${isolation[@]}" "${args[@]}"
stopped() {
  local pid
  sudo /bin/bash "$scripts/isolation.sh" "${args[@]}" &
  pid=$!
  until [ -e "$test/node" ] || ! kill -0 "$pid" 2> /dev/null; do sleep 0.2; done
  sudo pkill -TERM -f 'isolation.sh --owner'
  wait "$pid"
}
expect 3 '没有做成，没有结论，原因见上面以 FAILED 或 STOPPED 开头的行；测试用的东西都已删除' 'the whole test, stopped halfway' stopped

# What does not come about here by itself: a copy of the scripts that finds other programs before the system's, and waits for
# seconds instead of minutes. The scripts themselves have no way to be given one.
fakes=$copies/fakes
copy fakes "${isolation_files[@]}"
sudo mkdir "$fakes/bin"
sudo sed -i '' -e "s|^PATH=|PATH=$fakes/bin:|; s/^LIMIT=.*/LIMIT=2/; s/^PROBE_LIMIT=.*/PROBE_LIMIT=4/; s/^STOP=.*/STOP=5/; s/^KILLED=.*/KILLED=3/" "$fakes/verifier/common.sh"
# fake <program> <what it does first>; the one before goes.
fake() {
  sudo rm -f "$fakes"/bin/*
  printf '#!/bin/bash\n%s\nexec %s "$@"\n' "$2" "$1" | sudo tee "$fakes/bin/${1##*/}" > /dev/null
  sudo chmod 0755 "$fakes/bin/${1##*/}"
}
faked=(sudo /bin/bash "$fakes/verifier/isolation.sh")
both='还留着：测试用户 _casxiverifiertest，测试用户组 _casxiverifiertest'
# As when macOS asks in its window, and nobody answers.
fake /usr/bin/dscl 'if [ "$2" = -delete ]; then exec /bin/sleep 1000; fi'
expect 3 "弹窗试探：等了 4 秒，macOS 没有答复，可能有窗口还在等人点“好”；$both" 'the probe, when macOS does not answer' "${faked[@]}" --probe
expect 0 '弹窗试探：macOS 让删除用户；测试用的东西都已删除' 'the probe over what that has left' sudo /bin/bash "$copies/probe/verifier/isolation.sh" --probe
if grep -q 'that one is deleted' "$out"; then row ok 'it was for that one'; else row WRONG 'it was not for that one'; fi
expect 4 "隔离实测：全部通过；$both" 'the whole test, when macOS does not answer at the end' "${faked[@]}" "${args[@]}"
expect 3 "没有做成，没有结论，原因见上面以 FAILED 或 STOPPED 开头的行；$both" 'the whole test over that, and macOS still does not' "${faked[@]}" "${args[@]}"
expect 0 '全部通过，测试用的东西都已删除' 'the whole test over what that has left' "${isolation[@]}" "${args[@]}"
fake /usr/bin/dscl 'if [ "$2" = -delete ]; then echo "<main> delete status: eDSPermissionError"; exit 40; fi'
expect 1 "弹窗试探：macOS 不让建或不让删除用户，见上面以 FAILED 或 NOT 开头的行；$both" 'the probe, when macOS refuses' "${faked[@]}" --probe
expect 0 '隔离实测：测试用的东西都已删除' 'remove what that has left' "${isolation[@]}" --remove
# A job that launchd keeps, and a process that outlives being killed.
fake /bin/launchctl 'if [ "$1" = bootout ]; then echo "Boot-out failed: 5: Input/output error"; exit 5; fi'
expect 5 '隔离实测：全部通过，但测试用的后台任务或它的进程还在；还留着：测试用的后台任务 casxi.verifier-isolation' 'the whole test, when the job stays' "${faked[@]}" "${args[@]}"
expect 5 '隔离实测：还留着：测试用的后台任务 casxi.verifier-isolation' 'remove it, when the job stays' "${faked[@]}" --remove
expect 0 '隔离实测：测试用的东西都已删除' 'remove the job' "${isolation[@]}" --remove
expect 0 '' 'first part, for a user with a process' sudo /bin/bash "$scripts/isolation-setup.sh" "${args[@]}"
sudo -u "$user" /bin/sleep 600 &
until pgrep -U "$user" sleep > /dev/null || ! kill -0 $! 2> /dev/null; do sleep 0.2; done
fake /usr/bin/pkill 'exit 0'
expect 5 '，测试用户 _casxiverifiertest，测试用户组 _casxiverifiertest' 'remove it, when a process of the user stays' "${faked[@]}" --remove
if [[ $(tail -1 "$out") == '隔离实测：还留着：测试用户的进程 '* ]]; then row ok 'the process is named'; else row WRONG 'the process is not named'; fi
expect 0 '隔离实测：测试用的东西都已删除' 'remove the process' "${isolation[@]}" --remove

# Installing, for the test's user and with the test's Node, which are root's as they have to be.
expect 0 '' 'first part, for a user and a Node' sudo /bin/bash "$scripts/isolation-setup.sh" "${args[@]}"
echo 'if (process.argv.includes("start")) process.exit(1);' | sudo tee "$test/lib/never-starts.mjs" > /dev/null
echo 'process.exit(1);' | sudo tee "$test/lib/broken.mjs" > /dev/null
install=(sudo /bin/bash "$copies/install/verifier/install.sh" --user "$user" --node "$test/node" --server http://127.0.0.1:9)
token=(--token-file "$test/token")
expect 2 '没有开始，什么都没有改' 'install a bundle that is not root'"'"'s' "${install[@]}" "${token[@]}" --bundle "$bundle"
expect 2 '没有开始，什么都没有改' 'install without a token' "${install[@]}" --bundle "$test/lib/verifier.mjs"
expect 2 '没有开始，什么都没有改' 'install while another one does' sudo lockf -kn /Library/LaunchDaemons "${install[@]:1}" "${token[@]}" --bundle "$test/lib/verifier.mjs"
if grep -q 'another install.sh is running' "$out"; then row ok 'it was for the other one'; else row WRONG 'it was not for the other one'; fi
expect 3 '这次建的都已删除' 'install one that does not run' "${install[@]}" "${token[@]}" --bundle "$test/lib/broken.mjs"
if [ -e "$real" ] || [ -e "$plist" ]; then row WRONG 'something of that is left'; else row ok 'nothing of that is left'; fi
expect 0 '已装好，正在运行；还是试签：签的命令不进台账' 'install' "${install[@]}" "${token[@]}" --bundle "$test/lib/verifier.mjs"
pid=$(sudo launchctl print system/casxi.verifier | awk '$1 == "pid" { print $3; exit }')
if [ "$(ps -o user= -p "$pid" | tr -d ' ')" = "$user" ]; then row ok "it runs as $user"; else row WRONG "process $pid does not run as $user"; fi
for f in "$real/lib/verifier.mjs" "$real/etc/config.json" "$plist" "$real/secrets/commands-token" "$real/state/audit.jsonl" "$real/log/verifier.log"; do refused "$me appends to $f" append "$f"; done
refused "$me reads the token" cat "$real/secrets/commands-token"
refused "$me renames $real" mv "$real" "$real.moved"
expect 0 '已装好，正在运行；还是试签' 'install again, with the token that is there' "${install[@]}" --bundle "$test/lib/verifier.mjs"
expect 4 '再运行一次，或用 --remove 删掉' 'install one that does not start over it' "${install[@]}" --bundle "$test/lib/never-starts.mjs"
expect 0 '已装好，正在运行' 'install the right one again' "${install[@]}" --bundle "$test/lib/verifier.mjs"
# With a passkey and a command that was tried, those of the test. And with the ledger agent's socket: here one of the test's
# user on which nobody answers.
for f in keys.json nonces.jsonl audit.jsonl; do sudo cp -p "$test/state/$f" "$real/state/$f"; done
right=("${install[@]}" --bundle "$test/lib/verifier.mjs")
expect 2 '没有开始，什么都没有改' 'install with a ledger that is not there' "${right[@]}" --ledger "$test/agent/s"
sudo install -d -o "$user" -g wheel -m 0755 "$test/agent"
sudo -u "$user" "$test/node" -e 'require("node:net").createServer().listen(process.argv[1])' "$test/agent/s" &
until [ -S "$test/agent/s" ] || ! kill -0 $! 2> /dev/null; do sleep 0.2; done
expect 2 '没有开始，什么都没有改' 'install with a ledger in a directory that others may read' "${right[@]}" --ledger "$test/agent/s"
sudo chmod 0700 "$test/agent"
expect 0 '签的命令写进台账' 'install with a ledger' "${right[@]}" --ledger "$test/agent/s"
expect 0 '签的命令写进台账' 'install again, with the ledger that is there' "${right[@]}"
expect 0 '已装好，正在运行；新签的命令等着：不写进台账，也不作废' 'install without the ledger again' "${right[@]}" --ledger none
if grep -q ledger "$real/etc/config.json"; then row WRONG 'the config names a ledger still'; else row ok 'the config names no ledger any more'; fi
sudo pkill -KILL -U "$user" -f createServer
echo x | sudo tee -a "$real/state/nonces.jsonl" > /dev/null
expect 0 '已装好，正在运行，但它现在不取命令' 'install over files that are damaged' "${right[@]}"
expect 0 "留在 $real/state" 'remove it, once a passkey is registered' "${install[@]:0:3}" --remove
sudo rm -r "$real"
expect 0 '已删除' 'remove it, where nothing is' "${install[@]:0:3}" --remove
expect 0 '测试用的东西都已删除' 'remove the test' "${isolation[@]}" --remove
sudo rm -r "$copies"

snapshot > "$out.after"
if diff "$out.before" "$out.after"; then row ok 'users, groups, jobs and files are as before'; else row WRONG 'users, groups, jobs or files are not as before'; fi

echo
echo "The cases, $SECONDS seconds in all:"
printf '%s\n' "${rows[@]}"
exit "$bad"
