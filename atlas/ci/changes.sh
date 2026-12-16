#!/usr/bin/env bash
# The scope of a run of the workflow check (.github/workflows/check.yml, job changes; ADR-0101 decision 13): records
# when every path the change touches is under progress/ or plans/, else full. Run from the checkout's top level,
# with HEAD the commit the run reads. Only git and POSIX tools, bash 3.2 or later (macOS's /bin/bash too).
#
#   EVENT_NAME=<event> [PR_BASE=<sha>] [GITHUB_OUTPUT=<file>] [CHANGES_REPORT=<file>] bash atlas/ci/changes.sh
#
# The change is the range of the job's git diff --check: for pull_request, the merge base of PR_BASE and the PR's
# head (HEAD^2 of the test merge commit) to that head; for merge_group, HEAD^1 to HEAD (only this entry of the
# queue). push and every other event are full. The paths are those of git diff --name-only --no-renames -z, so a
# rename lists its old and its new path and both must be in the white list; a deletion lists its path. An empty
# change, a missing commit or a git that fails is full. scope=<value> goes to $GITHUB_OUTPUT (to standard output
# when it is not set); the event, the range, the number of paths and the scope are printed (and appended to
# $CHANGES_REPORT when it is set), with the first path outside the white list or the reason when full. It always
# exits 0: a run whose scope cannot be read runs in full.

event=${EVENT_NAME:-}
pr_base=${PR_BASE:-}
scope=full
reason=
base=
head=
count=0
first=

# Reads NUL-terminated paths on standard input; prints their number, a space, the first one outside the white list
# (nothing when there is none) and a closing /. A space, not a newline, and the closing /: $( ) drops trailing
# newlines, so a newline after the number would be lost when no path is outside (the number would be read as the
# path), and a path made only of newlines would be lost; the caller removes the /.
classify() {
  local n=0 outside= p
  while IFS= read -r -d '' p; do
    n=$((n + 1))
    case $p in
      progress/* | plans/*) ;;
      *) if [ -z "$outside" ]; then outside=$p; fi ;;
    esac
  done
  printf '%s %s/' "$n" "$outside"
}

commit() {
  git rev-parse --verify --quiet "$1^{commit}" 2>/dev/null
}

case $event in
  pull_request)
    if ! head=$(commit HEAD^2); then
      head=
      reason='HEAD is not a merge commit with a second parent'
    elif [ -z "$pr_base" ] || ! commit "$pr_base" >/dev/null; then
      reason="the pull request's base ${pr_base:-(empty)} is not in the repository"
    elif ! base=$(git merge-base "$pr_base" "$head" 2>/dev/null); then
      base=
      reason="no merge base of $pr_base and $head"
    fi
    ;;
  merge_group)
    if ! base=$(commit HEAD^1) || ! head=$(commit HEAD); then
      base=
      head=
      reason='HEAD or its first parent is missing'
    fi
    ;;
  *)
    reason="the event ${event:-(none)} always runs in full"
    ;;
esac

if [ -z "$reason" ]; then
  if summary=$(set -o pipefail; git diff --name-only --no-renames -z "$base" "$head" | classify); then
    summary=${summary%/}
    count=${summary%% *}
    first=${summary#* }
    if [ "$count" -eq 0 ]; then
      reason='the change is empty'
    elif [ -n "$first" ]; then
      reason="a path outside progress/ and plans/: $first"
    else
      scope=records
    fi
  else
    reason="git diff of $base..$head failed"
  fi
fi

report() {
  echo "$1"
  if [ -n "${CHANGES_REPORT:-}" ]; then echo "$1" >> "$CHANGES_REPORT"; fi
}

report "changes: event ${event:-(none)}"
report "changes: range ${base:-?}..${head:-?}"
report "changes: paths $count"
report "changes: scope $scope"
if [ "$scope" = full ]; then report "changes: why full: $reason"; fi

if [ -n "${GITHUB_OUTPUT:-}" ]; then
  echo "scope=$scope" >> "$GITHUB_OUTPUT"
else
  echo "scope=$scope"
fi
exit 0
