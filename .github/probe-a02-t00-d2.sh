#!/usr/bin/env bash
# koine/0.3/A02/T00 D2, no 78–81: the time of parse, extract and join after one plan page is edited,
# and after one record is added. Run in atlas/ (the extractor measured), on a koine working tree that
# this run owns (detached at the commit measured, clean; the script edits it and puts it back):
#
#   measure-d2.sh <koine working tree> <new work dir>
#
# Parse: `npm run -s parse -- --measure` (cold, then warm with the one change held in memory). Extract
# and join: `tsx extractor/main.ts --worktree` three times with one ATLAS_CACHE: cold (fills the
# cache), after the plan page is edited (a line appended on disk), and after that edit is undone and a
# record is added (staged: --worktree reads the index). The stage timings of each run are in its log;
# summary.tsv gives the readings. CASXI_REPOS, if set, names the other repositories (the runner's
# clones); else they are read as `npm run sync` reads them.
set -euo pipefail
tree=$1 work=$2
plan=plans/koine-0.3.md
rec=progress/history/koine/2026-12-09-d2-measure.md
[ -z "$(git -C "$tree" status --porcelain)" ] || { echo "measure-d2: $tree is not clean" >&2; exit 2; }
mkdir "$work"
export ATLAS_CACHE="$work/cache"
echo "head $(git -C "$tree" rev-parse HEAD)" > "$work/env.txt"
echo "node $(node --version)" >> "$work/env.txt"
echo "nproc $(getconf _NPROCESSORS_ONLN)" >> "$work/env.txt"
echo "load-before $(uptime)" >> "$work/env.txt"

npm run -s parse -- --measure --worktree "$tree" --cache "$work/parse-edit" --edit "$plan" > "$work/parse-edit.json"
npm run -s parse -- --measure --worktree "$tree" --cache "$work/parse-add" --add "$rec" > "$work/parse-add.json"

run() { # name: one extraction of the tree into $work/<name>; its exit code (1 = error diagnostics) is logged
  local rc=0
  npx tsx extractor/main.ts --worktree "$tree" --out "$work/$1/data" > "$work/$1.log" 2>&1 || rc=$?
  echo "$1 exit $rc" >> "$work/env.txt"
  [ "$rc" -le 1 ] || { echo "measure-d2: the $1 run exited $rc" >&2; tail -20 "$work/$1.log" >&2; exit 1; }
}
run cold
printf '\n本行为 D2 用时测量所加，不入库。\n' >> "$tree/$plan"
run edit
git -C "$tree" checkout -- "$plan"
cat > "$tree/$rec" <<'EOF'
---
kind: batch
date: 2026-12-09
task: koine/0.3/A02/T00
batch: 4
---

# 批次记录：koine/0.3/A02/T00 批 4（D2 用时测量所加，不入库）

- 日期：2026-12-09。
EOF
git -C "$tree" add "$rec"
run add
git -C "$tree" rm -q --cached "$rec"
rm "$tree/$rec"
[ -z "$(git -C "$tree" status --porcelain)" ] || { echo "measure-d2: $tree not put back" >&2; exit 1; }
echo "load-after $(uptime)" >> "$work/env.txt"

# summary.tsv: per run, the parse layer's warm ms, the extraction (stages before join + search), join +
# search, the checks after the join (task artifacts, gates, write), and total, in seconds.
{
  printf 'run\tparse_ms\tparse_files\textract_s\tjoin_s\tafter_join_s\ttotal_s\n'
  for name in cold edit add; do
    case $name in edit) pj=parse-edit.json ;; add) pj=parse-add.json ;; *) pj= ;; esac
    if [ -n "$pj" ]; then
      pm=$(node -e 'const m=require(process.argv[1]); console.log(m.warm.ms + "\t" + m.warm.parsed)' "$work/$pj")
    else
      pm=$(node -e 'const m=require(process.argv[1]); console.log(m.cold.ms + "\t" + m.cold.parsed)' "$work/parse-edit.json")
    fi
    awk -v name="$name" -v pm="$pm" '
      /^timings:/ { on = 1; next }
      on && /^  [^ ]/ {
        s = $NF == "s" ? $(NF - 1) : $NF; label = $0; sub(/^  /, "", label); sub(/ +[0-9.]+ s$/, "", label)
        if (label == "total") total = s
        else if (label == "join + search") { join = s; after = 1 }
        else if (label == "open repositories" || label == "ADR numbers of the ledger") ;
        else if (after) post += s
        else extract += s
      }
      END { printf "%s\t%s\t%.2f\t%.2f\t%.2f\t%.2f\n", name, pm, extract, join, post, total }
    ' "$work/$name.log"
  done
} > "$work/summary.tsv"
cat "$work/env.txt" "$work/summary.tsv"
for name in cold edit add; do echo "== $name"; sed -n '/^timings:/,$p' "$work/$name.log"; done
cat "$work/parse-edit.json" "$work/parse-add.json"
