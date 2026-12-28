#!/bin/bash
# Shows that another user's programs cannot change what the verifier of the owner's commands keeps (koine/0.4/A02/T00 D5,
# case 54): a verifier that runs as a system user made for this, laid out as install.sh lays out the real one, and the
# owner's user, who tries to rewrite, append to, delete, rename, replace and open up its three files and their directory,
# once as they are and once with the directory at 0755. Whatever it makes, it deletes. It touches nothing of the ledger agent.
#
#   sudo bash isolation.sh --probe         # first: does macOS let a user be deleted?
#   sudo bash isolation.sh --owner <user> --node <node> --bundle <verifier.mjs> --site <verifier-isolation.mjs>
#   sudo bash isolation.sh --remove        # what a test that was killed has left
#
# The test runs, in turn: isolation-setup.sh; isolation-attempts.sh as the owner's user, twice; isolation-finish.sh. Each can
# be run by itself. It asks nobody anything, and can be run again whatever happened. All paths absolute.
#
# The probe needs common.sh beside this script and no other file; --remove also isolation-finish.sh; the test also
# isolation-setup.sh, isolation-attempts.sh and ../launchd/verifier.plist.
#
# Recent versions of macOS may have a person allow, in a window, that the terminal administers the computer before it lets a
# user be deleted. The probe makes the test's user and deletes it, or deletes the one an earlier run has left, so that this
# window comes while the person is there. It waits for the answer for three minutes in all.
#
# Exit status, with the last line (the owner reads it):
#   0  all refused, and everything of the test is deleted; the probe: the user was deleted
#   1  something was not refused, or the test does not show that it was: lines that begin with NOT; the probe: macOS refused
#   2  nothing was done: not root, an argument is wrong, or a file that belongs to this one is missing
#   3  the test could not be made, it says nothing either way; the probe: macOS did not answer in time
#   4  all refused, but the test's user, its group or files are still there
#   5  all refused, but the test's job is still there, or a process of its user, whatever else is
# --remove ends with 0, 4 or 5. With 1 and 3 the last line says too what is still there.

NAME=隔离实测
[ "${1:-}" != --probe ] || NAME=弹窗试探
. "$(dirname "${BASH_SOURCE[0]}")/common.sh" || { echo "${NAME}：没有开始，什么都没有建：缺文件，见上面"; exit 2; }

log=
last() {
  trap - EXIT
  rm -f "$log"
  printf '%s：%s\n' "$NAME" "$2"
  exit "$1"
}
[ "$(id -u)" = 0 ] || last 2 '没有开始，什么都没有建：要以管理员权限运行'
case ${1:-} in
  --probe | --remove) [ $# = 1 ] || last 2 "没有开始，什么都没有建：参数不对，$1 之后不带别的" ;;
esac
case ${1:-} in
  --probe) missing= ;;
  --remove) missing=$(needs isolation-finish.sh) ;;
  *) missing=$(needs isolation-setup.sh isolation-attempts.sh isolation-finish.sh ../launchd/verifier.plist) ;;
esac
[ -z "$missing" ] || { say "$missing is missing"; last 2 '没有开始，什么都没有建：缺文件，见上一行'; }

log=$(mktemp -t casxi-isolation) || last 2 '没有开始，什么都没有建：没有地方记结果'
# part <name> <command...>: run it, show what it says, and how long it took.
part() {
  local name=$1 from=$SECONDS code
  shift
  say "== $name"
  "$@" 2>&1 | tee -ai "$log" # which Control-C does not end
  code=${PIPESTATUS[0]}
  say "== $name: exit $code, $((SECONDS - from)) seconds"
  return "$code"
}
# The last part, alone in the log.
finish() {
  : > "$log"
  part "$1" bash "$HERE/isolation-finish.sh" ${2:+"$2"}
}
# What could not be deleted, for the last line: what is said from the last "deleting" on.
left() {
  local what
  what=$(awk '/^deleting /{ said = "" } { said = said $0 "\n" } END { printf "%s", said }' "$log" \
    | sed -nE 's/^NOT (removed|stopped): ([^:]*):.*/\2/p' \
    | sed 's/^the user /测试用户 /; s/^the group /测试用户组 /; s/^the job /测试用的后台任务 /; s/^the processes /测试用户的进程 /; s/^its folders /系统给测试用户建的临时目录 /; s/^\//测试目录 \//' \
    | awk '{ printf "%s%s", sep, $0; sep = "，" }')
  if [ -n "$what" ]; then printf '还留着：%s' "$what"; else printf '测试用的东西都已删除'; fi
}

# In a process of its own (part), so that make_user can stop it.
probe() {
  local code=0
  UNTIL=$((SECONDS + PROBE_LIMIT))
  trap 'say "STOPPED: by a signal"; say "deleting what the probe made:"; UNTIL=$((SECONDS + 5)); remove_user; exit 9' INT TERM HUP
  say '如果 macOS 弹出窗口，问“终端”能不能管理这台电脑，请点“好”。'
  if exists Users; then
    say "the user $TEST is there from an earlier run: that one is deleted"
  else
    (make_user) || code=1
  fi
  say 'deleting what the probe made:'
  stop_job "$TEST_JOB" # of an earlier run, or that would start its process again
  remove_user || code=1
  # What macOS refuses, it refuses at once: the time is only over when it did not answer.
  [ "$code" = 0 ] || [ "$SECONDS" -lt "$UNTIL" ] || code=3
  return $code
}
if [ "${1:-}" = --probe ]; then
  trap : INT TERM HUP
  part probe probe
  case $? in
    0) last 0 "macOS 让删除用户；$(left)" ;;
    3) last 3 "等了 $PROBE_LIMIT 秒，macOS 没有答复，可能有窗口还在等人点“好”；$(left)" ;;
    9) last 3 "没有试完，中途被停下；$(left)" ;;
    *) last 1 "macOS 不让建或不让删除用户，见上面以 FAILED 或 NOT 开头的行；$(left)" ;;
  esac
fi

if [ "${1:-}" = --remove ]; then
  finish remove --remove
  code=$?
  last "$code" "$(left)"
fi

broken_off() {
  trap '' INT TERM HUP
  finish remove --remove
  last 3 "没有做成，没有结论，原因见上面以 FAILED 或 STOPPED 开头的行；$(left)"
}
trap broken_off EXIT
trap 'say "STOPPED: by a signal"; exit 3' INT TERM HUP

part setup bash "$HERE/isolation-setup.sh" "$@"
case $? in
  0) ;;
  2) last 2 '没有开始，什么都没有建：参数不对，见上面' ;;
  *) exit 3 ;;
esac
while [ "$1" != --owner ]; do shift 2; done
owner=$2 NODE=$TEST_BASE/node bad=0
attempts() { as "$owner" /bin/bash "$TEST_BASE/lib/isolation-attempts.sh" --as "$owner" --state "$TEST_BASE/state" --own "$TEST_BASE/own" --expect refused --groups "$TEST_BASE/groups"; }
for mode in 0700 0755; do
  chmod "$mode" "$TEST_BASE/state"
  part "attempts by $owner, the directory at $mode" attempts
  case $? in 0) ;; 1) bad=1 ;; *) exit 3 ;; esac
done
chmod 0700 "$TEST_BASE/state"
finish finish
code=$?
case $code in 0 | 4 | 5) ;; *) bad=1 ;; esac
[ "$bad" = 0 ] || last 1 "没有挡住，或者没有测出来，见上面以 NOT 开头的行；$(left)"
case $code in
  0) last 0 "全部通过，$(left)" ;;
  4) last 4 "全部通过；$(left)" ;;
  5) last 5 "全部通过，但测试用的后台任务或它的进程还在；$(left)" ;;
esac
