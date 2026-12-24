#!/bin/bash
# The eight one-file changes of koine/0.4/A00/T02 as commits on top of a base, under refs/cases/.
# usage: cases.sh <koine clone> <base> <work dir> [<krepi clone> <krepi base>]
set -euo pipefail
K=$1 base=$2 dir=$3
mkdir -p "$dir"
export GIT_AUTHOR_NAME=probe GIT_AUTHOR_EMAIL=probe@invalid GIT_COMMITTER_NAME=probe GIT_COMMITTER_EMAIL=probe@invalid
echo "base $base" > "$dir/cases.txt"
t=$(git -C "$K" show -s --format=%ct "$base")
n=0
# case <name> <title>: commits the index in $GIT_INDEX_FILE as a merge of a pull request on top of the base.
commit_case() {
  n=$((n+1))
  local tree side c d=$((t + 60))
  tree=$(git -C "$K" write-tree)
  side=$(GIT_AUTHOR_DATE="$d +0000" GIT_COMMITTER_DATE="$d +0000" git -C "$K" commit-tree "$tree" -p "$base" -m "docs(koine): $2")
  c=$(GIT_AUTHOR_DATE="$d +0000" GIT_COMMITTER_DATE="$d +0000" git -C "$K" commit-tree "$tree" -p "$base" -p "$side" -m "Merge pull request #$((90000+n)) from casxi-lab/docs/measure-$1" -m "docs(koine): $2")
  git -C "$K" update-ref "refs/cases/$1" "$c"
  echo "$1 $c" >> "$dir/cases.txt"
}
export GIT_INDEX_FILE=$dir/index
fresh() { git -C "$K" read-tree "$base"; }
put() { # put <path> <file>
  local b; b=$(git -C "$K" hash-object -w --stdin < "$2")
  git -C "$K" update-index --add --cacheinfo "100644,$b,$1"
}
edit() { # edit <path> <python expression on text `s`>
  git -C "$K" show "$base:$1" > "$dir/edit.txt"
  python3 -I - "$dir/edit.txt" "$2" <<'PY'
import sys
p, e = sys.argv[1:]
s = open(p, encoding='utf-8', newline='').read()
t = eval(e)
assert t != s, 'no change'
open(p, 'w', encoding='utf-8', newline='').write(t)
PY
  put "$1" "$dir/edit.txt"
}
rec=progress/history/koine/2026-12-23-0.4-instantiation.md
fresh; edit plans/koine-0.4.md "s.replace('最难的一项，早做早知道能不能达标', '最难的一项，早做早知道能不能达标（用时）', 1)"; commit_case plan "edit a stage plan"
fresh; git -C "$K" show "$base:$rec" | sed 's/^# .*/# 用时测量用的记录/' > "$dir/edit.txt"; put progress/history/koine/2026-12-24-measure-added.md "$dir/edit.txt"; commit_case record "add a record"
fresh; edit docs/governance/metadata.md "s.replace('\n## 表类型\n', '\n本段只为测量用时而加，不改规格。\n\n## 表类型\n', 1)"; commit_case spec "add a paragraph to the spec page"
fresh; git -C "$K" update-index --force-remove "$rec"; commit_case delete "delete a record"
adr=$(git -C "$K" ls-tree --name-only "$base" docs/decisions/ | grep '/0098-'); fresh; edit "$adr" "s + '\n本段只为测量用时而加。\n'"; commit_case adr "edit an ADR"
fresh; edit progress/README.md "s + '\n本段只为测量用时而加。\n'"; commit_case overview "edit the progress overview"
tsv=progress/data/koine-0.4/instantiation-findings.tsv; fresh; edit "$tsv" "s.rstrip('\n').rsplit('\n', 1)[0] + '\n'"; commit_case data "remove a row of a data file"
unset GIT_INDEX_FILE
# The eighth changes a contract page of krepi; the clone is the extractor's own (ci-extract), so it is built when that exists.
if [ $# -ge 5 ]; then
  K=$4 base=$5; n=7; t=$(git -C "$K" show -s --format=%ct "$base")
  export GIT_INDEX_FILE=$dir/index
  page=$(git -C "$K" ls-tree -r --name-only "$base" | grep '/contract.md$' | head -1)
  fresh; edit "$page" "s + '\nThis paragraph was added to measure times only.\n'"; commit_case contract "edit a contract page"
  unset GIT_INDEX_FILE
fi
cat "$dir/cases.txt"
