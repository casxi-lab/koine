#!/bin/bash
# Shows that another user's programs cannot change what the verifier of the owner's commands keeps (koine/0.4/A02/T00 D5,
# case 54): a verifier that runs as a system user made for this, laid out as install.sh lays out the real one, and the
# owner's user, who tries to rewrite, append to, delete, rename, replace and open up its three files and their directory,
# once as they are and once with the directory at 0755. Whatever it makes, it deletes. It touches nothing of the ledger agent.
#
#   sudo bash isolation.sh --owner <user> --node <node> --bundle <verifier.mjs> --site <verifier-isolation.mjs>
#   sudo bash isolation.sh --remove        # what a test that was killed has left
#
# All paths absolute. It runs, in turn: isolation-setup.sh; isolation-attempts.sh as the owner's user, twice;
# isolation-finish.sh. Each can be run by itself. It asks nobody anything, and can be run again whatever happened.
#
# Exit status, with the last line (the owner reads it):
#   0  all refused, and everything of the test is deleted
#   1  something was not refused, or the test does not show that it was: lines that begin with NOT
#   2  nothing was done: not root, or an argument is wrong
#   3  the test could not be made; it says nothing either way
#   4  all refused, but something of the test is still there
# With 1 and 3 the last line says too whether something is still there.

. "$(dirname "${BASH_SOURCE[0]}")/common.sh"

log=
last() {
  trap - EXIT
  rm -f "$log"
  printf '隔离实测：%s\n' "$2"
  exit "$1"
}
[ "$(id -u)" = 0 ] || last 2 '没有开始，什么都没有建：要以管理员权限运行'

log=$(mktemp -t casxi-isolation) || last 2 '没有开始，什么都没有建：没有地方记结果'
# part <name> <command...>: run it, show what it says, and how long it took.
part() {
  local name=$1 from=$SECONDS code
  shift
  say "== $name"
  "$@" 2>&1 | tee -a "$log"
  code=${PIPESTATUS[0]}
  say "== $name: exit $code, $((SECONDS - from)) seconds"
  return "$code"
}
# The last part, alone in the log: what it could not delete goes into the last line.
finish() {
  : > "$log"
  part "$1" bash "$HERE/isolation-finish.sh" ${2:+"$2"}
}
left() {
  local what
  what=$(sed -n 's/^NOT removed: \([^:]*\):.*/\1/p' "$log" | paste -s -d , -)
  if [ -n "$what" ]; then printf '还留着：%s' "$what"; else printf '测试用的东西都已删除'; fi
}

if [ "$*" = --remove ]; then
  finish remove --remove
  code=$?
  last "$code" "$(left)"
fi

broken_off() {
  trap '' INT TERM HUP
  finish remove --remove
  last 3 "没有做成，没有结论；$(left)"
}
trap broken_off EXIT
trap 'exit 3' INT TERM HUP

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
case $? in
  0) ;;
  4) [ "$bad" = 1 ] || last 4 "全部通过；$(left)" ;;
  *) bad=1 ;;
esac
[ "$bad" = 0 ] || last 1 "没有挡住，或者没有测出来，见上面以 NOT 开头的行；$(left)"
last 0 "全部通过，$(left)"
