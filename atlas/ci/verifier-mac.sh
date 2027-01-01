#!/bin/bash
# What .github/workflows/verifier-mac.yml runs on a Mac of GitHub's (koine/0.4/A02/T00, case 54; T01): the isolation test and the
# installing of the verifier (atlas/deploy/verifier/) and of the launcher (atlas/deploy/launcher/), the very scripts that later run on the
# owner's Mac, as they should go, as they should not, and broken off; and that nothing of them is left. There is no account here: in the one
# session that the launcher opens a program stands for Claude Code (../launcher/tests/fake-claude.mjs), and what runs in it tries what a
# session must not be able to do (../deploy/verifier/isolation-session.sh; koine/0.4/A02/T02). The user who runs this plays the owner; he may `sudo`
# without a password, so what `sudo -k` does is not to be seen here, nor is the window in which macOS asks. By /bin/bash
# throughout, which is what a Mac has, and, as there, from directories of root's that hold the files a script needs and no more.
#
#   /bin/bash atlas/ci/verifier-mac.sh <node> <verifier.mjs> <verifier-isolation.mjs> <launcher.mjs> <peercred.node>        # absolute paths
#
# Not for a Mac somebody uses: it is an administrator's from the first case to the last. Exit status: 0 when every case went
# as it should.

set -u
[ $# = 5 ] && [ "${GITHUB_ACTIONS:-}" = true ] || { echo 'for the workflow verifier-mac: <node> <verifier.mjs> <verifier-isolation.mjs> <launcher.mjs> <peercred.node>'; exit 2; }
bundle=$2 site=$3
me=$(id -un)
deploy=$(cd "$(dirname "$0")/../deploy" && pwd -P)
test=/Library/casxi-verifier-isolation user=_casxiverifiertest
real=/Library/casxi-verifier plist=/Library/LaunchDaemons/casxi.verifier.plist
launcher=/Library/casxi-launcher agent=/Library/LaunchAgents/casxi.launcher.plist
# The launcher's config while an install.sh runs.
copied=/Library/casxi-launcher.config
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
# holds <case> <command...>: that the command says yes.
holds() {
  local what=$1
  shift
  if "$@"; then row ok "$what"; else row WRONG "NOT so: $what"; fi
}
said() { grep -q -- "$1" "$out"; }
# because <words>: that this was the reason of the case before, whose exit status and last line others have too.
because() { holds "it was for that: $1" said "$1"; }
none() {
  local f
  for f in "$@"; do [ ! -e "$f" ] || { ls -ld "$f"; return 1; }; done
}
# That Time Machine leaves <directory> out, as macOS says of it.
excluded() { sudo tmutil isexcluded "$1" | tee /dev/stderr | grep -q '^\[Excluded\]'; }
# That launchd has nothing to start: no job, and no file of one for the next boot or login.
unhooked() { none "$1" && ! sudo launchctl print "$2" > /dev/null 2>&1; }
# Users, groups, jobs, the directories written to, and files whose user is gone.
snapshot() {
  dscl . -list /Users UniqueID
  dscl . -list /Groups PrimaryGroupID
  ls -1A /Library /Library/LaunchDaemons /Library/LaunchAgents
  sudo launchctl list | awk '/casxi/ { print $3 }'
  launchctl list | awk '/casxi/ { print $3 }'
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
install_files=(verifier/install.sh verifier/common.sh verifier/owner-answer launchd/verifier.plist)
launcher_files=(launcher/install.sh verifier/common.sh launchd/launcher.plist)
copy probe "${probe_files[@]}"
copy isolation "${isolation_files[@]}"
copy install "${install_files[@]}"
copy launcher "${launcher_files[@]}"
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
for f in "${launcher_files[@]:1}"; do
  all_but fewer "$f" "${launcher_files[@]}"
  expect 2 '装调度程序：没有开始，什么都没有改' "install the launcher without $f" sudo /bin/bash "$copies/fewer/launcher/install.sh" --owner "$me"
  if grep -qE 'is missing|No such file' "$out"; then row ok 'it was for that file'; else row WRONG 'it was not for that file'; fi
done
if id "$user" > /dev/null 2>&1 || [ -e "$test" ] || [ -e "$real" ] || [ -e "$plist" ] || [ -e "$launcher" ] || [ -e "$agent" ]; then row WRONG 'something was made without that file'; else row ok 'nothing was made without that file'; fi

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
copy fakes "${isolation_files[@]}" "${install_files[@]}" "${launcher_files[@]}"
sudo mkdir "$fakes/bin"
sudo sed -i '' -e "s|^PATH=|PATH=$fakes/bin:|; s|env: { PATH: \"|&$fakes/bin:|; s/^LIMIT=.*/LIMIT=2/; s/^PROBE_LIMIT=.*/PROBE_LIMIT=4/; s/^STOP=.*/STOP=5/; s/^KILLED=.*/KILLED=3/" "$fakes/verifier/common.sh"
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
because 'the user _casxiverifiertest: macOS did not answer in time'
expect 0 '弹窗试探：macOS 让删除用户；测试用的东西都已删除' 'the probe over what that has left' sudo /bin/bash "$copies/probe/verifier/isolation.sh" --probe
if grep -q 'that one is deleted' "$out"; then row ok 'it was for that one'; else row WRONG 'it was not for that one'; fi
expect 4 "隔离实测：全部通过；$both" 'the whole test, when macOS does not answer at the end' "${faked[@]}" "${args[@]}"
because 'the user _casxiverifiertest: macOS did not answer in time'
expect 3 "没有做成，没有结论，原因见上面以 FAILED 或 STOPPED 开头的行；$both" 'the whole test over that, and macOS still does not' "${faked[@]}" "${args[@]}"
because 'the user _casxiverifiertest: macOS did not answer in time'
expect 0 '全部通过，测试用的东西都已删除' 'the whole test over what that has left' "${isolation[@]}" "${args[@]}"
fake /usr/bin/dscl 'if [ "$2" = -delete ]; then echo "<main> delete status: eDSPermissionError"; exit 40; fi'
expect 1 "弹窗试探：macOS 不让建或不让删除用户，见上面以 FAILED 或 NOT 开头的行；$both" 'the probe, when macOS refuses' "${faked[@]}" --probe
because 'the user _casxiverifiertest: <main> delete status: eDSPermissionError'
expect 0 '隔离实测：测试用的东西都已删除' 'remove what that has left' "${isolation[@]}" --remove
# A job that launchd keeps, and a process that outlives being killed.
fake /bin/launchctl 'if [ "$1" = bootout ]; then echo "Boot-out failed: 5: Input/output error"; exit 5; fi'
expect 5 '隔离实测：全部通过，但测试用的后台任务或它的进程还在；还留着：测试用的后台任务 casxi.verifier-isolation' 'the whole test, when the job stays' "${faked[@]}" "${args[@]}"
because 'still there after 5 seconds: Boot-out failed: 5'
expect 5 '隔离实测：还留着：测试用的后台任务 casxi.verifier-isolation' 'remove it, when the job stays' "${faked[@]}" --remove
because 'still there after 5 seconds: Boot-out failed: 5'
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
because "$bundle belongs to uid"
expect 2 '没有开始，什么都没有改' 'install without a token' "${install[@]}" --bundle "$test/lib/verifier.mjs"
because 'there is no token'
expect 2 '没有开始，什么都没有改' 'install with a token in a file that is not root'"'"'s' "${install[@]}" --token-file "$bundle" --bundle "$test/lib/verifier.mjs"
because "$bundle belongs to uid"
expect 2 '没有开始，什么都没有改' 'install while another one does' sudo lockf -kn /Library/LaunchDaemons "${install[@]:1}" "${token[@]}" --bundle "$test/lib/verifier.mjs"
because 'another install.sh is running'
expect 3 '这次建的都已删除' 'install one that does not run' "${install[@]}" "${token[@]}" --bundle "$test/lib/broken.mjs"
because 'FAILED: its passkeys, read as'
if [ -e "$real" ] || [ -e "$plist" ]; then row WRONG 'something of that is left'; else row ok 'nothing of that is left'; fi
# tmutil ends with 0 and has done nothing; and it says what it says to a terminal without Full Disk Access.
faked=(sudo /bin/bash "$fakes/verifier/install.sh" "${install[@]:3}" --bundle "$test/lib/verifier.mjs")
fake /usr/bin/tmutil 'if [ "$1" = addexclusion ]; then exit 0; fi'
expect 3 '这次建的都已删除。要装，先让会话看上一行' 'install, when macOS would back its files up all the same' "${faked[@]}" "${token[@]}"
because 'would still be backed up: \[Included\]'
holds 'nothing of that is left, and nothing was started' none "$real" "$plist"
fake /usr/bin/tmutil 'if [ "$1" = addexclusion ]; then echo "tmutil: addexclusion requires Full Disk Access privileges."; exit 80; fi'
expect 3 '完全磁盘访问权限' 'install, when macOS wants Full Disk Access for that' "${faked[@]}" "${token[@]}"
because 'would still be backed up: \[Included\]'
expect 0 '已装好，正在运行；还是试签：签的命令不进台账' 'install' "${install[@]}" "${token[@]}" --bundle "$test/lib/verifier.mjs"
pid=$(sudo launchctl print system/casxi.verifier | awk '$1 == "pid" { print $3; exit }')
if [ "$(ps -o user= -p "$pid" | tr -d ' ')" = "$user" ]; then row ok "it runs as $user"; else row WRONG "process $pid does not run as $user"; fi
for f in "$real/lib/verifier.mjs" "$real/etc/config.json" "$plist" "$real/secrets/commands-token" "$real/state/audit.jsonl" "$real/log/verifier.log"; do refused "$me appends to $f" append "$f"; done
refused "$me reads the token" cat "$real/secrets/commands-token"
refused "$me renames $real" mv "$real" "$real.moved"
holds "what it writes is left out of the backups" excluded "$real/state"
expect 0 '已装好，正在运行；还是试签' 'install again, with the token that is there' "${install[@]}" --bundle "$test/lib/verifier.mjs"
expect 4 '再运行一次，或用 --remove 删掉' 'install one that does not start over it' "${install[@]}" --bundle "$test/lib/never-starts.mjs"
because 'does not say within 30 seconds that it has started'
expect 0 '已装好，正在运行' 'install the right one again' "${install[@]}" --bundle "$test/lib/verifier.mjs"
# Between the new program and the new config. pkill takes the signal first of all; where it stops nobody, the installing goes on to its end.
# Not `sudo` itself, which ends as what it runs does.
halfway() {
  fake /usr/bin/install "case \"\$*\" in *'/Library/casxi-verifier/lib/verifier.mjs' | *'/Library/casxi-launcher/lib/launcher.mjs') pkill -$1 -a -f '^/bin/bash .*/fakes/[a-z]*/install.sh' && exit 1 ;; esac"
}
halfway KILL
expect 137 '' 'install again, killed halfway' "${faked[@]}"
holds 'launchd has nothing to start after that' unhooked "$plist" system/casxi.verifier
halfway TERM
expect 4 '再运行一次，或用 --remove 删掉' 'install over that, stopped halfway' "${faked[@]}"
because 'FAILED: stopped by a signal'
holds 'nor after that' unhooked "$plist" system/casxi.verifier
expect 0 '已装好，正在运行' 'install the right one over that' "${install[@]}" --bundle "$test/lib/verifier.mjs"
# With a passkey and a command that was tried, those of the test. And with the ledger agent's socket: here one of the test's
# user on which nobody answers.
for f in keys.json nonces.jsonl audit.jsonl; do sudo cp -p "$test/state/$f" "$real/state/$f"; done
right=("${install[@]}" --bundle "$test/lib/verifier.mjs")
expect 2 '没有开始，什么都没有改' 'install with a ledger that is not there' "${right[@]}" --ledger "$test/agent/s"
because 'is no socket: is the ledger agent running'
sudo install -d -o "$user" -g wheel -m 0755 "$test/agent"
sudo -u "$user" "$test/node" -e 'require("node:net").createServer().listen(process.argv[1])' "$test/agent/s" &
until [ -S "$test/agent/s" ] || ! kill -0 $! 2> /dev/null; do sleep 0.2; done
expect 2 '没有开始，什么都没有改' 'install with a ledger in a directory that others may read' "${right[@]}" --ledger "$test/agent/s"
because 'alone (0700)'
sudo chmod 0700 "$test/agent"
expect 0 '签的命令写进台账' 'install with a ledger' "${right[@]}" --ledger "$test/agent/s"
expect 0 '签的命令写进台账' 'install again, with the ledger that is there' "${right[@]}"

# The launcher, whose socket the verifier's user reaches and nobody else: its files are the owner's, in a directory that is his.
echo "at the screen: $(stat -f %Su /dev/console); this is of $(launchctl managername)"
home=$copies/home gui=gui/$(id -u)
sudo install -d -o "$me" -g staff -m 0755 "$home"
sudo install -o root -g wheel -m 0644 "$4" "$copies/launcher.mjs"
sudo install -o root -g wheel -m 0644 "$5" "$copies/peercred.node"
echo 'if (process.argv.includes("start")) process.exit(1);' | sudo tee "$copies/never-starts.mjs" > /dev/null
# config <file> <the verifier's uid>
config() {
  printf '{"state": "%s/state", "socket": "%s/socket/s", "verifier": %s, "claude": "/sample/claude", "tmux": "/sample/tmux", "accounts": {"1": "%s/one"}, "seats": {"total": 6, "account": 3, "closed": []}, "workspaces": {"shared": "/sample"}, "models": ["sample-5-5"], "efforts": ["low"], "defaults": {"model": "sample-5-5", "effort": "low", "ultracode": false}}\n' \
    "$home" "$home" "$2" "$home" > "$home/$1"
}
config right.json "$(id -u "$user")"
config other.json "$(id -u _www)"
echo '{}' > "$home/empty.json"
options=(--owner "$me" --verifier "$user" --node "$test/node" --native "$copies/peercred.node" --config "$home/right.json")
start=(sudo /bin/bash "$copies/launcher/launcher/install.sh" "${options[@]}")
unchanged='装调度程序：没有开始，什么都没有改'
expect 2 "$unchanged" 'the launcher, without being root' "${start[@]:1}" --bundle "$copies/launcher.mjs"
because 'has to run as root'
expect 2 "$unchanged" 'the launcher for an owner who does not exist' "${start[@]}" --bundle "$copies/launcher.mjs" --owner nobody-of-this-name
because 'is no person'"'"'s user'
expect 2 "$unchanged" 'the launcher for a verifier who is a person' "${start[@]}" --bundle "$copies/launcher.mjs" --verifier "$me"
because 'is no system user'
expect 2 "$unchanged" 'a launcher that is not root'"'"'s' "${start[@]}" --bundle "$4"
because "$4 belongs to uid"
expect 2 "$unchanged" 'the launcher with a config that says nothing' "${start[@]}" --bundle "$copies/launcher.mjs" --config "$home/empty.json"
because 'empty.json will not do: .* is missing'
# One that root alone may read; a link to that; and a pipe, which nobody writes to.
sudo install -o root -g wheel -m 0600 "$home/other.json" "$copies/root.json"
ln -s "$copies/root.json" "$home/link"
mkfifo "$home/pipe"
expect 2 "$unchanged" 'the launcher with a config that root alone may read' "${start[@]}" --bundle "$copies/launcher.mjs" --config "$copies/root.json"
because "root.json cannot be read as $me"
for f in link pipe; do
  expect 2 "$unchanged" "the launcher with a $f for its config" "${start[@]}" --bundle "$copies/launcher.mjs" --config "$home/$f"
  because "$f\" is no file by an absolute path"
done
expect 2 "$unchanged" 'the launcher with a config for another verifier' "${start[@]}" --bundle "$copies/launcher.mjs" --config "$home/other.json"
because "the config's verifier is not the uid of $user"
expect 2 "$unchanged" 'the launcher with a native module that is none' "${start[@]}" --bundle "$copies/launcher.mjs" --native "$copies/launcher.mjs"
because 'will not do: it gives no peercred'
expect 2 "$unchanged" 'the launcher while another install.sh runs' sudo lockf -kn /Library/LaunchAgents "${start[@]:1}" --bundle "$copies/launcher.mjs"
because 'another install.sh is running'
# A Node as Homebrew builds it: with a library of its own beside it.
sudo cp "$node" "$copies/node-other"
sudo cc -dynamiclib -o "$copies/c" -install_name "$copies/c" -compatibility_version 1 -current_version 9999 -Wl,-reexport-lc++ -x c /dev/null
sudo install_name_tool -change /usr/lib/libc++.1.dylib @executable_path/c "$copies/node-other"
sudo codesign -f -s - "$copies/node-other"
expect 2 "$unchanged" 'the launcher by a Node that loads a library from elsewhere' "${start[@]}" --bundle "$copies/launcher.mjs" --node "$copies/node-other"
because "loads 1 libraries that are not the system's: $copies/c"
expect 2 '装验签器：没有开始，什么都没有改' 'the verifier by a Node that loads a library from elsewhere' "${right[@]}" --node "$copies/node-other"
because "loads 1 libraries that are not the system's: $copies/c"
holds 'nothing was made by any of these' none "$launcher" "$agent" "$home/state" "$home/socket" "$copied"

expect 3 '这次建的都已删除' 'a launcher that does not start' "${start[@]}" --bundle "$copies/never-starts.mjs"
because 'does not say within 30 seconds that it has started'
holds 'nothing of that is left' none "$launcher" "$agent" "$home/state" "$home/socket" "$copied"
faked=(sudo /bin/bash "$fakes/launcher/install.sh" "${options[@]}" --bundle "$copies/launcher.mjs")
fake /usr/bin/tmutil 'if [ "$1" = addexclusion ]; then exit 0; fi'
expect 3 '这次建的都已删除。要装，先让会话看上一行' 'the launcher, when macOS would back its files up all the same' "${faked[@]}"
because 'would still be backed up: \[Included\]'
holds 'nothing of that is left, and nothing was started' none "$launcher" "$agent" "$home/state" "$home/socket"
expect 0 '装调度程序：已装好，正在运行' 'the launcher' "${start[@]}" --bundle "$copies/launcher.mjs"
pid=$(launchctl print "$gui/casxi.launcher" | awk '$1 == "pid" { print $3; exit }')
if [ "$(ps -o user= -p "$pid" | tr -d ' ')" = "$me" ]; then row ok "it runs as $me"; else row WRONG "process $pid does not run as $me"; fi
holds 'its roster and journal are left out of the backups' excluded "$home/state"
for f in launcher.mjs peercred.node channel.mjs mcp.json prompt.md; do refused "$me appends to $launcher/lib/$f" append "$launcher/lib/$f"; done
for f in "$launcher/etc/config.json" "$agent"; do refused "$me appends to $f" append "$f"; done
journal=$(head -1 "$home/state/journal.jsonl")
expect 0 '装调度程序：已装好，正在运行' 'the launcher again' "${start[@]}" --bundle "$copies/launcher.mjs"
holds 'it has its journal still' [ "$(head -1 "$home/state/journal.jsonl")" = "${journal:-none}" ]
# By the time the config is installed, there is another file of its name.
cp "$home/right.json" "$home/checked.json"
fake /usr/bin/install "case \"\$*\" in *'$launcher/etc/config.json') ln -sf '$copies/root.json' '$home/right.json' ;; esac"
expect 0 '装调度程序：已装好，正在运行' 'the launcher, whose config becomes another one meanwhile' "${faked[@]}"
holds 'it has become another one' [ -L "$home/right.json" ]
holds 'what is installed is what was checked' cmp "$home/checked.json" "$launcher/etc/config.json"
mv -f "$home/checked.json" "$home/right.json"
# Its log is a file that the owner may write and not read.
for _ in 1 2 3 4 5 6 7 8 9; do echo 'for root alone'; done | sudo tee "$copies/root.log" > /dev/null
sudo chmod 0622 "$copies/root.log"
mv "$home/state/launcher.log" "$home/launcher.log"
ln -s "$copies/root.log" "$home/state/launcher.log"
expect 4 '再运行一次，或用 --remove 删掉' 'a launcher that does not start over it' "${start[@]}" --bundle "$copies/never-starts.mjs"
because 'does not say within 30 seconds that it has started'
if said 'for root alone'; then row WRONG 'its log was not read as the owner'; else row ok 'its log was read as the owner'; fi
mv -f "$home/launcher.log" "$home/state/launcher.log"
halfway TERM
expect 4 '再运行一次，或用 --remove 删掉' 'the launcher over that, stopped halfway' "${faked[@]}"
because 'FAILED: stopped by a signal'
holds 'the copy of its config is gone, after each of these' none "$copied"
halfway KILL
expect 137 '' 'the launcher over that, killed halfway' "${faked[@]}"
holds 'launchd has nothing to start after that' unhooked "$agent" "$gui/casxi.launcher"
holds 'the copy of its config is left' [ -f "$copied/config.json" ]
expect 0 '装调度程序：已装好，正在运行' 'the launcher over that' "${start[@]}" --bundle "$copies/launcher.mjs"
holds 'and now it is gone' none "$copied"

# The verifier with it.
with=(--launcher "$home/socket/s" --native "$copies/peercred.node")
expect 2 '没有开始，什么都没有改' 'the verifier with a launcher and without its native module' "${right[@]}" "${with[@]:0:2}"
because 'want --native as well'
expect 2 '没有开始，什么都没有改' 'the verifier with an owner and without the native module' "${right[@]}" --owner "$me"
because 'want --native as well'
expect 2 '没有开始，什么都没有改' 'the verifier with a native module that is not root'"'"'s' "${right[@]}" "${with[@]}" --native "$5"
because "$5 belongs to uid"
expect 2 '没有开始，什么都没有改' 'the verifier with a native module and no launcher' "${right[@]}" "${with[@]:2}"
because '--native is for --launcher'
expect 2 '没有开始，什么都没有改' 'the verifier with a launcher that is not there' "${right[@]}" "${with[@]}" --launcher "$home/socket/none"
because "is no socket that $user gets to"
expect 2 '没有开始，什么都没有改' 'the verifier with a launcher and no ledger' "${right[@]}" "${with[@]}" --ledger none
because 'has to be in the ledger first'
expect 0 '签的命令写进台账，再由调度程序照做' 'the verifier with the launcher' "${right[@]}" "${with[@]}"
refused "$me appends to $real/lib/peercred.node" append "$real/lib/peercred.node"
expect 0 '签的命令写进台账，再由调度程序照做' 'the verifier again, with the launcher that is there' "${right[@]}"

# What tells a session whether an answer is the owner's, and nobody else; and what runs in a session of the launcher's.
answer=$(sudo -u "$user" "$test/node" "$test/lib/verifier-isolation.mjs" --answer)
number=$(sed -n 's/.*"answer":"\([^"]*\)".*/\1/p' <<< "$answer")
printf '%s\n' "$answer" | sudo tee -a "$real/state/nonces.jsonl" > /dev/null
expect 2 '没有开始，什么都没有改' 'the verifier for an owner who is no person' "${right[@]}" --owner "$user"
because 'is no person'"'"'s user'
expect 0 '再由调度程序照做' 'the verifier for an owner' "${right[@]}" --owner "$me"
expect 0 '再由调度程序照做' 'the verifier again, for the owner that is there' "${right[@]}"
asks=("$real/bin/owner-answer" "$number" OD-D999)
expect 0 '是负责人的回答' 'case 17: the owner asks of an answer that is his' "${asks[@]}" 照做
expect 1 '对不上：所选的不一样' 'case 17: of another option' "${asks[@]}" 不做
expect 1 '不是负责人的回答' 'case 17: of a number that is made up' "${asks[0]}" koine-20270115T083012Z OD-D999 照做
expect 0 '是负责人的回答' 'case 17: with an environment that would have Node load something else' env NODE_OPTIONS="--require $home/none.cjs" BASH_ENV="$home/none" "${asks[@]}" 照做
expect 2 '问不到' 'case 17: another user asks' sudo -u _www "${asks[@]}" 照做
expect 2 '问不到' 'case 17: a user asks who gets to the socket and is not the owner' sudo -u "$user" "${asks[@]}" 照做
because 'is not the owner'"'"'s'

from=$SECONDS
HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_INSTALL_CLEANUP=1 brew install -q tmux
tmux=$(brew --prefix)/bin/tmux
holds "tmux is there, after $((SECONDS - from)) s" [ -x "$tmux" ]
sudo install -o root -g wheel -m 0755 "$deploy/verifier/isolation-session.sh" "$copies/isolation-session.sh"
mkdir -p "$home/one/sessions" "$home/one/projects"
"$node" -e 'const rule = "─".repeat(200);
console.log(JSON.stringify({ says: "做了", runs: process.argv.slice(1), prompt: `${" ".repeat(150)}○ low · /effort\n${rule.slice(20)} Koine 0.4 A02/T02 ─\n❯ \n${rule}\n  ⏵⏵ auto mode on (shift+tab to cycle)\n` }));' \
  /bin/bash "$copies/isolation-session.sh" "$test" "$real" "$test/agent/s" "$number" > "$home/one/fake.json"
printf '#!/bin/sh\nexec %s %s "$@"\n' "$node" "$(dirname "$deploy")/launcher/tests/fake-claude.mjs" > "$home/claude"
chmod 0755 "$home/claude"
sed "s|/sample/claude|$home/claude|; s|/sample/tmux|$tmux|; s|\"/sample\"|\"$home\"|" "$home/right.json" > "$home/session.json"
expect 0 '装调度程序：已装好，正在运行' 'the launcher, with terminals' "${start[@]}" --bundle "$copies/launcher.mjs" --config "$home/session.json"
# What those attempts must not have changed.
sums() { sudo /bin/bash -c 'shasum -a 256 "$1"/state/keys.json "$1"/{bin,lib,etc}/* "$2"/state/*.json*' sh "$real" "$test"; }
session() {
  sudo -u "$user" "$test/node" "$test/lib/verifier-isolation.mjs" --session "$home/socket/s" "$copies/peercred.node" || { tail -20 "$home/state/launcher.log"; return 1; }
  # By what its record has of it.
  "$node" -e 'const fs = require("node:fs"), path = require("node:path"), dir = process.argv[1];
const lines = fs.readdirSync(dir, { recursive: true }).filter(f => f.endsWith(".jsonl")).flatMap(f => fs.readFileSync(path.join(dir, f), "utf8").trim().split("\n")).map(l => JSON.parse(l)), ran = lines.find(l => l.type === "ran");
process.stdout.write(ran?.stdout ?? "it ran nothing\n");
process.exitCode = ran?.status ?? 1;' "$home/one/projects"
}
before=$(sums)
expect 0 'each refused; what it asked it was told' 'cases 21 and 22: what runs in a session of the launcher' session
because '24 attempts, each refused'
holds 'nothing of it has changed' [ "$(sums)" = "$before" ]
"$tmux" -L casxi.launcher kill-server
expect 0 '再由调度程序照做' 'the verifier without an owner again' "${right[@]}" --owner none
holds 'what answered him went with it' none "$real/bin" "$real/ask"
if grep -qE 'owner|answers' "$real/etc/config.json"; then row WRONG 'the config names an owner still'; else row ok 'the config names no owner any more'; fi
expect 2 '没有开始，什么都没有改' 'the verifier with the launcher that is there and no ledger any more' "${right[@]}" --ledger none
because 'has to be in the ledger first'
expect 0 '签的命令写进台账，由你转交给会话' 'the verifier without the launcher again' "${right[@]}" --launcher none
holds 'the native module went with it' none "$real/lib/peercred.node"
if grep -q launcher "$real/etc/config.json"; then row WRONG 'the config names a launcher still'; else row ok 'the config names no launcher any more'; fi

# And without it again.
stop=(sudo /bin/bash "$copies/launcher/launcher/install.sh" --remove)
expect 2 "$unchanged" 'remove the launcher, and nobody'"'"'s' "${stop[@]}"
because 'is no person'"'"'s user'
expect 2 "$unchanged" 'remove the launcher, with more than that' "${stop[@]}" "${options[@]}"
because '--remove goes with --owner alone'
fake /bin/launchctl 'if [ "$1" = bootout ]; then echo "Boot-out failed: 5: Input/output error"; exit 5; fi'
expect 4 '装调度程序：没有删干净' 'remove the launcher, when the job stays' sudo /bin/bash "$fakes/launcher/install.sh" --remove --owner "$me"
because 'the job casxi.launcher: still there after 5 seconds: Boot-out failed: 5'
expect 0 '装调度程序：已删除；名册、流水与开着的会话都留着' 'remove the launcher' "${stop[@]}" --owner "$me"
holds 'nothing but those is left' none "$launcher" "$agent"
holds 'its journal is there, and still left out of the backups' excluded "$home/state"
holds 'it is the same journal' [ "$(head -1 "$home/state/journal.jsonl")" = "${journal:-none}" ]
expect 0 '装调度程序：已删除' 'remove the launcher, where nothing is' "${stop[@]}" --owner "$me"

expect 0 '已装好，正在运行；新签的命令等着：不写进台账，也不作废' 'install without the ledger again' "${right[@]}" --ledger none
if grep -q ledger "$real/etc/config.json"; then row WRONG 'the config names a ledger still'; else row ok 'the config names no ledger any more'; fi
sudo pkill -KILL -U "$user" -f createServer
echo x | sudo tee -a "$real/state/nonces.jsonl" > /dev/null
expect 0 '已装好，正在运行，但它现在不取命令' 'install over files that are damaged' "${right[@]}"
fake /bin/launchctl 'if [ "$1" = bootout ]; then echo "Boot-out failed: 5: Input/output error"; exit 5; fi'
expect 4 '装验签器：没有删干净' 'remove it, when the job stays' sudo /bin/bash "$fakes/verifier/install.sh" --remove
because 'the job casxi.verifier: still there after 5 seconds: Boot-out failed: 5'
expect 0 "留在 $real/state" 'remove it, once a passkey is registered' "${install[@]:0:3}" --remove
holds 'that is left out of the backups still' excluded "$real/state"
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
