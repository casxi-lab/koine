#!/bin/bash
# Samples load and occupied heavy slots once a minute.
L=/Volumes/Repository/projects/calculator/artifacts/casxi-cas/locks
while :; do
  slots=""; n=0
  for d in "$L"/slot-*; do
    [ -d "$d" ] || continue
    n=$((n+1)); slots="$slots $(basename $d)=[$(cat $d/cmd 2>/dev/null | tr '\t' ' ')]"
  done
  printf '%s\t%s\t%s\t%s\n' "$(date -u +%FT%TZ)" "$(sysctl -n vm.loadavg)" "$n" "$slots"
  sleep 60
done
