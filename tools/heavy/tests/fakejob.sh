#!/bin/sh
# fakejob.sh NAME SECONDS: appends "start NAME t" and "end NAME t" to $FJ_OUT
# and "NAME pid" to $FJ_OUT.pids (the pid is the job's: heavy.sh execs this).
t() { /usr/bin/perl -MTime::HiRes=time -e 'printf "%.3f", time'; }
echo "$1 $$" >> "$FJ_OUT.pids"
echo "start $1 $(t)" >> "$FJ_OUT"
sleep "$2"
echo "end $1 $(t)" >> "$FJ_OUT"
