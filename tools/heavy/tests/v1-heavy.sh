#!/bin/bash
# Run one heavy command (cargo xtask formal run/qualify, lake build, trial extraction)
# while holding one of N machine-wide slots, so that at most N run at once.
# usage: heavy.sh <command> [args...]      (slots: HEAVY_SLOTS, default 3)
LOCK=/Volumes/Repository/projects/calculator/artifacts/casxi-cas/locks
N=${HEAVY_SLOTS:-3}
while :; do
  for i in $(seq 1 "$N"); do
    d="$LOCK/slot-$i"
    if [ -d "$d" ]; then
      pid=$(cat "$d/pid" 2>/dev/null)
      if [ -n "$pid" ] && ! kill -0 "$pid" 2>/dev/null; then rm -rf "$d"; fi
    fi
    if mkdir "$d" 2>/dev/null; then
      echo $$ > "$d/pid"; echo "$PWD: $*" > "$d/cmd"; date -u +%FT%TZ > "$d/since"
      trap 'rm -rf "$d"' EXIT INT TERM
      echo "heavy.sh: slot $i acquired $(date -u +%FT%TZ)" >&2
      "$@"; rc=$?
      exit $rc
    fi
  done
  sleep 20
done
