#!/bin/bash
# Tests for heavy.sh v2, with fake jobs only (sleep, sh, ps one-liners).
#
# Every test builds a fresh lock root under tests/run/<test>/locks holding a
# copy of ../heavy.sh and its own heavy.conf (fast polls, stubbed sysctl and
# vm_stat). The v1 script is tests/v1-heavy.sh, a byte copy of the bash
# locks/heavy.sh that v2 replaced (SHA-256 checked below); a test copies it
# with only the LOCK line redirected to its private root (and, where it says
# so, the 20 s poll shortened). tests/heavy-2.0.0.sh and tests/heavy-2.0.1.sh
# are byte copies of heavy.sh 2.0.0 and 2.0.1 as installed (SHA-256 checked
# below), which the upgrade tests run beside this version (t_upgrade and
# t_backfill_upgrade). tests/sample-load.sh is a copy of a load sampler written
# for v1 that reads the slot directories; a test runs it on a v2 slot. Nothing
# here writes to the live lock directory or to /tmp, and every signal goes to a
# process this suite started.
#
# The suite is a heavy job and runs under the live lock like any other
# (heavy.sh --short /bin/bash tests/test_heavy.sh). The outer wrapper hands its
# job its lease (HEAVY_LEASE, HEAVY_LEASE_DIR, HEAVY_SLOTS_HELD; a nested call
# also gets HEAVY_NESTED), and the caller's shell may carry the option variables
# (HEAVY_CLASS, HEAVY_FRONT, HEAVY_NEED, HEAVY_TAG, HEAVY_PRIO) or HEAVY_SLOTS.
# Every HEAVY_ variable but HEAVY_TEST_SRC is cleared first, so that no call
# here joins or grows the outer lease or takes an option from the environment.
#
# usage: test_heavy.sh [t_name ...]        (default: all tests)
# HEAVY_TEST_SRC=<file> tests another copy of the script (e.g. a reviewed one).
set -u
for v in $(compgen -e | grep '^HEAVY_' | grep -vx HEAVY_TEST_SRC); do unset "$v"; done
HERE=$(cd "$(dirname "$0")" && pwd)
TOP=$(cd "$HERE/.." && pwd)
SRC=${HEAVY_TEST_SRC:-$TOP/heavy.sh}
V1=$HERE/v1-heavy.sh
V1_SHA=4c5a07a90b040926855f9b366090809d82265c2adc41937160041eec61876549
V200=$HERE/heavy-2.0.0.sh
V200_SHA=bec6986d5535c8ca985e909abe396590a0a3e913178d80621c3b62fef98495b7
V201=$HERE/heavy-2.0.1.sh
V201_SHA=3bf86af7a92a3ed31a149c75b2647ad48e889b11c8f93d0031d1ac650b9cc833
BASE=$HERE/run
FJ=$HERE/fakejob.sh
mkdir -p "$BASE/tmp"
export TMPDIR=$BASE/tmp
PASS=0; FAIL=0; FAILED=""; FAILED_GROUPS=""; GROUP=""

now() { /usr/bin/perl -MTime::HiRes=time -e 'printf "%.3f\n", time'; }

[ "$(shasum -a 256 "$V1" | cut -d' ' -f1)" = "$V1_SHA" ] || { echo "v1-heavy.sh is not the v1 script"; exit 2; }
[ "$(shasum -a 256 "$V200" | cut -d' ' -f1)" = "$V200_SHA" ] || { echo "heavy-2.0.0.sh is not heavy.sh 2.0.0"; exit 2; }
[ "$(shasum -a 256 "$V201" | cut -d' ' -f1)" = "$V201_SHA" ] || { echo "heavy-2.0.1.sh is not heavy.sh 2.0.1"; exit 2; }
# the version of the script under test, as its log lines carry it in "v"
VTEST=$(/usr/bin/perl "$SRC" --version | sed 's/^heavy\.sh //')

setup() {   # setup NAME [conf lines...]
  T=$BASE/$1; shift
  if [ -d "$T" ]; then chmod -R u+w "$T" 2>/dev/null; rm -rf "$T"; fi
  mkdir -p "$T/locks" "$T/out" "$T/stub" "$T/bin"
  export FJ_OUT=$T/out/intervals; : > "$FJ_OUT"; : > "$FJ_OUT.pids"
  cp "$SRC" "$T/locks/heavy.sh"; chmod +x "$T/locks/heavy.sh"
  H=$T/locks/heavy.sh
  mem 1 100 0
  cat > "$T/stub/sysctl" <<EOF
#!/bin/sh
. "$T/mem.env"
echo "\$*" >> "$T/out/sysctl.calls"
[ "\$PRESSURE" = none ] && exit 1
echo "\$PRESSURE"
echo "total = 5120.00M  used = \${SWAP_USED}.00M  free = 100.00M  (encrypted)"
EOF
  cat > "$T/stub/vm_stat" <<EOF
#!/bin/sh
. "$T/mem.env"
echo "Mach Virtual Memory Statistics: (page size of 16384 bytes)"
echo "Pages free:                               1000."
/usr/bin/perl -MTime::HiRes=time -e 'printf "Swapouts:                          %d.\n", 1000000 + time() * \$ARGV[0]' "\$SWAPOUT_RATE"
EOF
  chmod +x "$T/stub/sysctl" "$T/stub/vm_stat"
  {
    echo "slots = 3"; echo "poll_seconds = 0.2"; echo "lease_poll_seconds = 0.2"; echo "sample_seconds = 1"
    echo "stalled_polls = 10"     # 3 s: scheduling jitter on a loaded machine never looks like a stall
    echo "sysctl = $T/stub/sysctl"; echo "vm_stat = $T/stub/vm_stat"
    for line in "$@"; do echo "$line"; done
  } > "$T/locks/heavy.conf"
}
setconf() { grep -v "^$1 *=" "$T/locks/heavy.conf" > "$T/locks/heavy.conf.new"; echo "$1 = $2" >> "$T/locks/heavy.conf.new"; mv -f "$T/locks/heavy.conf.new" "$T/locks/heavy.conf"; }
mem() { printf 'PRESSURE=%s\nSWAP_USED=%s\nSWAPOUT_RATE=%s\n' "$1" "$2" "$3" > "$T/mem.env.new"; mv -f "$T/mem.env.new" "$T/mem.env"; }

# v1copy DEST [POLL]: the v1 script with LOCK redirected to $T/locks (and the
# 20 s poll replaced by POLL seconds when given); nothing else changes.
v1copy() {
  local dest=$1 poll=${2:-}
  if [ -n "$poll" ]; then
    sed -e "s#^LOCK=.*#LOCK=$T/locks#" -e "s#^  sleep 20\$#  sleep $poll#" "$V1" > "$dest"
    grep -qx "  sleep $poll" "$dest" || { echo "v1copy: poll not replaced" >&2; exit 2; }
  else
    sed -e "s#^LOCK=.*#LOCK=$T/locks#" "$V1" > "$dest"
  fi
  chmod +x "$dest"
  grep -qx "LOCK=$T/locks" "$dest" || { echo "v1copy: LOCK not redirected" >&2; exit 2; }
  [ "$(diff "$V1" "$dest" | grep -c '^>')" -le 2 ] || { echo "v1copy: unexpected changes" >&2; exit 2; }
}

max_overlap() { python3 -I - "$FJ_OUT" <<'EOF'
import sys
ev = []
for line in open(sys.argv[1]):
    kind, name, t = line.split()
    ev.append((float(t), 0 if kind == 'end' else 1))
cur = best = 0
for t, d in sorted(ev):
    cur += 1 if d else -1
    best = max(best, cur)
print(best)
EOF
}
t_of() { awk -v k="$1" -v n="$2" '$1 == k && $2 == n { print $3 }' "$FJ_OUT" | head -1; }   # t_of start|end NAME
job_pid() { awk -v n="$1" '$1 == n { print $2 }' "$FJ_OUT.pids" | head -1; }
events() { cat "$T"/locks/log/*.jsonl 2>/dev/null; }
count_event() { events | grep -c "\"event\":\"$1\""; }
# has_event EVENT KEY VALUE: an EVENT line whose KEY equals VALUE (string or number)
has_event() { events | python3 -I -c '
import json, sys
ev, key, val = sys.argv[1:4]
for line in sys.stdin:
    e = json.loads(line)
    if e["event"] == ev and str(e.get(key)) == val:
        sys.exit(0)
sys.exit(1)' "$1" "$2" "$3"; }
admit_field() { events | python3 -I -c '
import json, sys
name, key = sys.argv[1:3]
for line in sys.stdin:
    e = json.loads(line)
    if e["event"] == "admit" and e["cmd"].split()[-2] == name:
        print(json.dumps(e.get(key)))' "$1" "$2"; }
admit_order() { events | python3 -I -c '
import json, sys
for line in sys.stdin:
    e = json.loads(line)
    if e["event"] == "admit":
        print(e["cmd"].split()[-2])'; }
check() { # check NAME DESCRIPTION COMMAND...
  local name=$1 what=$2; shift 2
  if "$@"; then PASS=$((PASS+1)); echo "ok   $name: $what"
  else FAIL=$((FAIL+1)); FAILED="$FAILED $name"; echo "FAIL $name: $what"
    case " $FAILED_GROUPS " in *" $GROUP "*) ;; *) FAILED_GROUPS="$FAILED_GROUPS $GROUP" ;; esac
  fi
}
eq() { [ "$1" = "$2" ] || { echo "     expected [$2] got [$1]"; return 1; }; }
le() { [ "$1" -le "$2" ] || { echo "     expected <= $2 got $1"; return 1; }; }
fle() { /usr/bin/perl -e 'exit !($ARGV[0] <= $ARGV[1])' "$1" "$2" || { echo "     expected $1 <= $2"; return 1; }; }
no_slots_left() { [ -z "$(ls -d "$T"/locks/slot-* 2>/dev/null)" ] || { ls -ld "$T"/locks/slot-*; return 1; }; }
no_tickets_left() { [ -z "$(ls "$T"/locks/queue 2>/dev/null)" ]; }
wait_until() { # wait_until SECONDS COMMAND...: poll until COMMAND succeeds
  local limit=$1; shift
  local end; end=$(/usr/bin/perl -MTime::HiRes=time -e "print time + $limit")
  until "$@"; do
    /usr/bin/perl -MTime::HiRes=time -e "exit(time < $end ? 0 : 1)" || return 1
    sleep 0.05
  done
}
all_ended() { [ "$(grep -c ^start "$FJ_OUT")" = "$(grep -c ^end "$FJ_OUT")" ]; }
slot_exists() { [ -d "$T/locks/slot-$1" ]; }
enq_ge() { [ "$(count_event enqueue)" -ge "$1" ]; }
started() { grep -c "^start $1 " "$FJ_OUT"; }
# overlaps A B: the intervals of jobs A and B intersect
overlaps() { python3 -I -c "
import sys
iv = {}
for l in open('$FJ_OUT'):
    k, n, t = l.split(); iv.setdefault(n, {})[k] = float(t)
a, b = iv['$1'], iv['$2']
sys.exit(not (a['start'] < b['end'] and b['start'] < a['end']))"; }
# event_field EVENT LEASE KEY: KEY of the first EVENT of LEASE (JSON)
event_field() { events | python3 -I -c '
import json, sys
ev, lease, key = sys.argv[1:4]
for line in sys.stdin:
    e = json.loads(line)
    if e["event"] == ev and e.get("lease") == lease:
        print(json.dumps(e.get(key))); break' "$1" "$2" "$3"; }
# event_time EVENT LEASE: the ts of the first EVENT of LEASE, in epoch seconds
event_time() { events | python3 -I -c '
import json, sys, datetime
ev, lease = sys.argv[1:3]
for line in sys.stdin:
    e = json.loads(line)
    if e["event"] == ev and e.get("lease") == lease:
        t = datetime.datetime.strptime(e["ts"], "%Y-%m-%dT%H:%M:%S.%fZ").replace(tzinfo=datetime.timezone.utc)
        print("%.3f" % t.timestamp()); break' "$1" "$2"; }
lease_of() { events | python3 -I -c '
import json, sys
for line in sys.stdin:
    e = json.loads(line)
    if e["event"] == "enqueue" and e["cmd"].split()[-2] == sys.argv[1]:
        print(e["lease"]); break' "$1"; }
guard_pid() { pgrep -f "^heavy-guard /dev/fd/[0-9]+ --guard $T/locks $1 " | head -1; }   # guard_pid LEASE
# hold_state SECONDS: a helper process holds state.lock for that long ($HP is its pid)
hold_state() {
  /usr/bin/perl -e 'use Fcntl ":flock"; open my $f, ">>", $ARGV[0] or die; flock $f, LOCK_EX or die;
    open my $r, ">", $ARGV[1]; close $r; sleep $ARGV[2]' "$T/locks/state.lock" "$T/out/held" "$1" & HP=$!
  wait_until 5 test -e "$T/out/held"; rm -f "$T/out/held"
}
state() { ps -o state= -p "$1" 2>/dev/null | cut -c1; }   # state PID: R, S, T, ... (empty once gone)
secs() { /usr/bin/perl -e "printf '%.2f', $2 - $1"; }   # secs T0 T1
# gatejob: $G is a job like fakejob.sh (start and end lines in $FJ_OUT, its pid in
# $FJ_OUT.pids) that runs until `gate_open NAME`; call it as "$G" NAME - so that NAME is
# the second-last word of its command line, as for fakejob.sh (lease_of, admit_field)
gatejob() {
  G=$T/gate.sh
  cat > "$G" <<EOF
#!/bin/sh
t() { /usr/bin/perl -MTime::HiRes=time -e 'printf "%.3f", time'; }
echo "\$1 \$\$" >> "\$FJ_OUT.pids"
echo "start \$1 \$(t)" >> "\$FJ_OUT"
while [ ! -e "$T/out/go-\$1" ]; do sleep 0.05; done
echo "end \$1 \$(t)" >> "\$FJ_OUT"
EOF
  chmod +x "$G"
}
gate_open() { for n in "$@"; do touch "$T/out/go-$n"; done; }

# ------------------------------------------------------------------ basics

t_exit_codes() {
  setup exit_codes
  "$H" /bin/sh -c 'exit 3' 2> "$T/out/err"; rc=$?
  check exit_codes "exit status passes through (3)" eq "$rc" 3
  check exit_codes "stderr is exactly the v1 line 'heavy.sh: slot N acquired TS'" \
    grep -Eqx 'heavy\.sh: slot 1 acquired [0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z' "$T/out/err"
  check exit_codes "nothing else on stderr" eq "$(wc -l < "$T/out/err" | tr -d ' ')" 1
  "$H" /bin/sh -c 'kill -TERM $$' 2>/dev/null; rc=$?
  check exit_codes "signal death maps to 128+n (143)" eq "$rc" 143
  "$H" /nonexistent/tool 2> "$T/out/err3"; rc=$?
  check exit_codes "missing command is 127, before queueing" eq "$rc:$(count_event enqueue)" "127:2"
  "$H" --need 2 /usr/bin/true 2> "$T/out/err2"
  check exit_codes "--need 2 prints the v1 line once per slot" eq "$(grep -Ec '^heavy\.sh: slot [12] acquired ' "$T/out/err2")" 2
  check exit_codes "nothing left behind" no_slots_left
  check exit_codes "one release per run (3)" eq "$(count_event release)" 3
}

t_bound() {
  setup bound; setconf slots 2
  for i in $(seq 1 8); do "$H" "$FJ" j$i 0.4 2>/dev/null & done; wait
  check bound "never more than 2 jobs at once (8 jobs, slots = 2)" le "$(max_overlap)" 2
  check bound "all 8 jobs ran" eq "$(grep -c ^end "$FJ_OUT")" 8
  check bound "nothing left behind" no_slots_left
}

t_fifo_multislot() {
  setup fifo
  "$H" "$FJ" A 1.5 2>/dev/null & sleep 0.5
  "$H" --need 3 "$FJ" B 0.3 2>/dev/null & sleep 0.3
  for i in 1 2 3 4; do "$H" "$FJ" C$i 0.3 2>/dev/null & sleep 0.1; done
  wait
  check fifo "admission order is arrival order (A, B, C1-4)" eq "$(admit_order | tr '\n' ' ')" "A B C1 C2 C3 C4 "
  check fifo "the 3-slot job ran alone" python3 -I -c "
import sys
iv = {}
for l in open('$FJ_OUT'):
    k, n, t = l.split(); iv.setdefault(n, {})[k] = float(t)
b = iv['B']
sys.exit(any(n != 'B' and v['start'] < b['end'] and b['start'] < v['end'] for n, v in iv.items()))"
}

t_front() {
  setup front; setconf slots 1
  # arrival = enqueue: wait for each ticket before starting the next caller
  enq_ge() { [ "$(count_event enqueue)" -ge "$1" ]; }
  "$H" "$FJ" H 4 2>/dev/null & wait_until 5 enq_ge 1
  n=1; for x in A B C; do "$H" "$FJ" $x 0.1 2>/dev/null & n=$((n+1)); wait_until 5 enq_ge $n; done
  "$H" --front "$FJ" F 0.1 2>/dev/null & wait_until 5 enq_ge 5
  HEAVY_FRONT=1 "$H" "$FJ" G 0.1 2>/dev/null &
  wait
  check front "--front jumps the queue; FIFO among front tickets; strict FIFO otherwise" \
    eq "$(admit_order | tr '\n' ' ')" "H F G A B C "
  check front "front flag recorded in the enqueue events" eq "$(events | grep -c '"event":"enqueue".*"front":true')" 2
}

t_short_lane() {
  setup short "short_slots = 1" "short_max_seconds = 1"; setconf slots 1
  v1copy "$T/locks/heavy-v1.sh" 0.2
  "$H" "$FJ" long 3.5 2>/dev/null & sleep 0.3
  "$H" "$FJ" normal2 0.1 2>/dev/null & sleep 0.2
  HEAVY_SLOTS=1 "$T/locks/heavy-v1.sh" "$FJ" v1job 0.1 2> "$T/out/v1.err" &
  "$H" --short "$FJ" short1 2 2>/dev/null &
  wait_until 5 slot_exists s1
  ino1=$(stat -f %i "$T/locks/slot-s1" 2>/dev/null); lease1=$(cat "$T/locks/slot-s1/lease" 2>/dev/null)
  sleep 1
  ino2=$(stat -f %i "$T/locks/slot-s1" 2>/dev/null); lease2=$(cat "$T/locks/slot-s1/lease" 2>/dev/null)
  wait
  check short "short job ran in the short lane while the long job held the only normal slot" python3 -I -c "
import sys
iv = {}
for l in open('$FJ_OUT'):
    k, n, t = l.split(); iv.setdefault(n, {})[k] = float(t)
sys.exit(not (iv['short1']['start'] < iv['long']['end'] and iv['normal2']['start'] >= iv['long']['end'] - 0.05))"
  check short "short lane directory is slot-s1 (lane short)" eq "$(admit_field short1 slots) $(admit_field short1 lane)" '["s1"] "short"'
  check short "a polling v1 waiter left slot-s1 alone" eq "$ino1:$lease1" "$ino2:$lease2"
  check short "v1 waiter ran in slot 1 after the long job" grep -q '^heavy.sh: slot 1 acquired' "$T/out/v1.err"
  check short "short overrun logged, the job was not stopped" eq "$(count_event short-overrun):$(grep -c '^end short1' "$FJ_OUT")" "1:1"
  check short "nothing left behind" no_slots_left
}

t_conf_live() {
  setup conf_live; setconf slots 1
  "$H" "$FJ" holder 2 2>/dev/null & sleep 0.4
  "$H" "$FJ" waiter 0.1 2>/dev/null & sleep 0.4
  setconf slots 2
  wait
  check conf_live "a queued waiter is admitted after slots 1 -> 2 in heavy.conf" eq "$(max_overlap)" 2
}

t_env_ignored() {
  setup env_ignored; setconf slots 1
  for i in 1 2; do HEAVY_SLOTS=9 "$H" "$FJ" e$i 0.4 2>> "$T/out/err" & done; wait
  check env_ignored "HEAVY_SLOTS=9 does not raise the bound" eq "$(max_overlap)" 1
  check env_ignored "warning printed" grep -q 'HEAVY_SLOTS=9 ignored' "$T/out/err"
}

t_nested() {
  setup nested; setconf slots 1
  "$H" /bin/sh -c "\"$H\" /bin/echo inner" > "$T/out/o" 2>/dev/null & p=$!
  ( sleep 5; kill $p 2>/dev/null ) & k=$!
  wait $p; rc=$?; kill $k 2>/dev/null; wait $k 2>/dev/null
  check nested "nested call runs inline (no self-deadlock)" eq "$rc:$(cat "$T/out/o")" "0:inner"
  check nested "logged as nested" eq "$(count_event nested)" 1

  # a nested call left running in the background keeps the lease, and its slot, until it ends
  setup nested_bg; setconf slots 1
  "$H" /bin/sh -c "\"$H\" \"$FJ\" inner 1.5 > /dev/null 2>&1 & sleep 0.3" 2>/dev/null; rc=$?
  t1=$(now)
  "$H" "$FJ" next 0.3 2>/dev/null
  check nested "a background nested call that outlives its job keeps the slot (slots = 1: never 2 jobs)" le "$(max_overlap)" 1
  check nested "the wrapper waited for it (logged leftover) and returned its own job's status" eq "$rc:$(count_event leftover)" "0:1"
  check nested "... returning only after the nested command ended" fle "$(t_of end inner)" "$t1"
  check nested "the outer lease's release records leftover_seconds (about 1.2 s)" fle 0.8 "$(event_field release L000000001 leftover_seconds)"
  "$H" /bin/sh -c "\"$H\" \"$FJ\" inner2 4 > /dev/null 2>&1 & sleep 0.3" 2>/dev/null & w=$!
  wait_until 5 eval '[ "$(count_event leftover)" -ge 2 ]'
  kill -TERM $w; wait $w; rc=$?
  check nested "TERM to a wrapper waiting for a leftover nested call is forwarded to it (it ends, the slot is freed)" \
    eq "$rc:$(grep -c '^end inner2' "$FJ_OUT"):$(ls -d "$T"/locks/slot-* 2>/dev/null | wc -l | tr -d ' ')" "0:0:0"

  # kill -9 of an inline nested wrapper: its command keeps running in the lease (it holds
  # the inherited lease lock), so the outer wrapper keeps the slot until it ends
  setup nested_kill9; setconf slots 1
  cat > "$T/job.sh" <<EOF
#!/bin/sh
"$H" "$FJ" inner 2.5 2>/dev/null &
w=\$!
sleep 0.6
kill -9 \$w
exit 0
EOF
  chmod +x "$T/job.sh"
  "$H" "$T/job.sh" 2>/dev/null & p=$!
  wait_until 5 grep -q '^start inner' "$FJ_OUT"
  "$H" "$FJ" next 0.2 2>/dev/null & q=$!
  wait $p; rc=$?; wait $q
  wait_until 5 grep -q '^end inner' "$FJ_OUT"
  check nested "kill -9 of an inline nested wrapper: its orphaned command keeps the outer slot (slots = 1: never 2 jobs)" \
    le "$(max_overlap)" 1
  check nested "... the outer wrapper logged nested-lost and returned its own job's status" \
    eq "$rc:$(count_event nested-lost)" "0:1"
  check nested "... and released only after the orphaned command ended" \
    fle "$(t_of end inner)" "$(event_time release L000000001)"
  check nested "... the release records nested_lost_seconds (about 1.9 s)" fle 1 "$(event_field release L000000001 nested_lost_seconds)"
  check nested "... nothing left behind" no_slots_left
  # the same, and the outer wrapper killed while it waits: its guardian takes over as usual
  setup nested_kill9_wrapper; setconf slots 1
  cp "$BASE/nested_kill9/job.sh" "$T/job.sh"
  sed -i '' -e "s#$BASE/nested_kill9/#$T/#g" "$T/job.sh"
  "$H" "$T/job.sh" 2>/dev/null & p=$!
  wait_until 5 eval '[ "$(count_event nested-lost)" -ge 1 ]'
  { kill -9 $p; wait $p; } 2>/dev/null
  wait_until 5 eval '[ "$(count_event wrapper-lost)" -ge 1 ]'
  gp=$(cat "$T/locks/slot-1/pid" 2>/dev/null); gcmd=$(ps -o command= -p "$gp" 2>/dev/null)
  wait_until 5 grep -q '^end inner' "$FJ_OUT"
  wait_until 3 eval "no_slots_left > /dev/null"
  check nested "... outer wrapper killed while waiting: the guardian took over (slot pid now ${gcmd%% *}) and removed the slot after the command" \
    eq "${gcmd%% *}:$(no_slots_left && echo clean):$(events | grep '"event":"reclaim"' | grep -c '"reason":"wrapper-lost"')" "heavy-guard:clean:1"
  # the same, with the outer wrapper stopped (SIGSTOP) when the orphaned command ends and
  # killed afterwards: the guardian saw the lease lock free but its wrapper alive, so it
  # stayed (the release was the wrapper's); once the wrapper is gone it removes the slot
  setup nested_kill9_stopped; setconf slots 1
  cp "$BASE/nested_kill9/job.sh" "$T/job.sh"
  sed -i "" -e "s#$BASE/nested_kill9/#$T/#g" "$T/job.sh"
  "$H" "$T/job.sh" 2>/dev/null & p=$!
  wait_until 5 eval '[ "$(count_event nested-lost)" -ge 1 ]'
  kill -STOP $p
  wait_until 5 grep -q '^end inner' "$FJ_OUT"; sleep 1     # the lease lock is free; the guardian has seen it
  g=$(guard_pid L000000001)
  { kill -9 $p; wait $p; } 2>/dev/null
  wait_until 3 eval "no_slots_left > /dev/null"
  check nested "... outer wrapper stopped when the orphaned command ended, then killed: its guardian stayed (${g:-gone}) and removed the slot" \
    eq "${g:+alive}:$(no_slots_left && echo clean):$(events | grep '"event":"reclaim"' | grep '"by":"guardian"' | grep -c '"reason":"lease-ended"')" "alive:clean:1"
  # the same with a second nested call queued for a slot of its own (it holds the inherited
  # lease lock too): it must still get to run inline, or both would wait for each other
  setup nested_kill9_queued; setconf slots 1; setconf poll_seconds 3     # the queued call looks for the unit only every 3 s
  cat > "$T/job.sh" <<EOF
#!/bin/sh
"$H" "$FJ" inner 2 2>/dev/null &
w=\$!
sleep 0.4
"$H" "$FJ" queued 0.3 2>/dev/null &
sleep 0.4
kill -9 \$w
exit 0
EOF
  chmod +x "$T/job.sh"
  /usr/bin/perl -e 'alarm shift; exec @ARGV' 15 "$H" "$T/job.sh" 2>/dev/null; rc=$?
  wait_until 5 grep -q '^end inner' "$FJ_OUT"
  check nested "... and a queued nested call: no deadlock (exit $rc), both commands ran and ended before the release" \
    eq "$rc:$(grep -c '^end ' "$FJ_OUT"):$(count_event nested-lost)" "0:2:1"
  check nested "... the release came after both ended" \
    fle "$(t_of end inner | awk -v q="$(t_of end queued)" '{ print ($1 > q ? $1 : q) }')" "$(event_time release L000000001)"
  wait_until 5 eval "no_slots_left > /dev/null"; pkill -f "$T/locks/heavy.sh" 2>/dev/null

  # sequential nesting two levels deep: an inline call lends its unit to its own nested calls
  setup nested_chain; setconf slots 1
  cat > "$T/chain.sh" <<EOF
#!/bin/sh
exec "$H" /bin/sh -c '"\$0" /bin/echo deep' "$H"
EOF
  chmod +x "$T/chain.sh"
  "$H" "$T/chain.sh" > "$T/out/chain" 2>/dev/null & p=$!
  ( sleep 10; pkill -f "$T/locks/heavy.sh" ) 2>/dev/null & k=$!
  wait $p; rc=$?; kill $k 2>/dev/null; wait $k 2>/dev/null
  check nested "two levels of nested calls run inline (slots = 1, no deadlock)" eq "$rc:$(cat "$T/out/chain"):$(count_event nested)" "0:deep:2"

  # parallel nested calls: one inline, the other needs a slot of its own or the unit
  for n in 1 2; do
    setup nested_par$n; setconf slots $n
    d=$([ $n = 1 ] && echo 1 || echo 2.5)     # 2.5 s: the second call's memory check needs a 1 s swap-out baseline
    printf '#!/bin/sh\n"%s" "%s" pa %s 2>/dev/null &\n"%s" "%s" pb %s 2>/dev/null &\nwait\n' "$H" "$FJ" $d "$H" "$FJ" $d > "$T/par.sh"
    chmod +x "$T/par.sh"
    "$H" "$T/par.sh" 2>/dev/null & p=$!
    ( sleep 12; pkill -f "$T/locks/heavy.sh" ) 2>/dev/null & k=$!
    wait $p; rc=$?; kill $k 2>/dev/null; wait $k 2>/dev/null
    eval "rc$n=\$rc; ended$n=\$(grep -c ^end \"\$FJ_OUT\"); ov$n=\$(overlaps pa pb && echo yes || echo no)"
    eval "nested$n=\$(count_event nested); admits$n=\$(count_event admit); waited$n=\$(events | grep '\"event\":\"nested\"' | grep -c '\"waited\"')"
  done
  check nested "slots = 1: two parallel nested calls both ran, one after the other (no deadlock, no overlap)" \
    eq "$rc1:$ended1:$ov1" "0:2:no"
  check nested "... both inline in the outer lease, the second after waiting for the unit" eq "$nested1:$admits1:$waited1" "2:1:1"
  check nested "slots = 2: the second parallel nested call got a slot of its own and ran beside the first" \
    eq "$rc2:$ended2:$ov2" "0:2:yes"
  check nested "... one inline call; two leases (the outer job and the second call)" eq "$nested2:$admits2" "1:2"
}

t_short_rules() {
  # a --short ticket the short lane cannot serve (--need 2, short_slots = 1) does not block later short jobs
  setup short_need "short_slots = 1"; setconf slots 2
  "$H" "$FJ" h1 3 2>/dev/null & "$H" "$FJ" h2 3 2>/dev/null &
  wait_until 5 eval '[ "$(count_event admit)" -ge 2 ]'
  "$H" --short --need 2 "$FJ" sneed2 0.1 2>/dev/null & wait_until 5 enq_ge 3
  "$H" --short "$FJ" small 0.1 2>/dev/null &
  wait
  check short_rules "a later --short job used slot-s1 while '--short --need 2' waited for normal slots" overlaps small h1
  check short_rules "... in the short lane" eq "$(admit_field small lane)" '"short"'
  check short_rules "'--short --need 2' ran afterwards in two normal slots" eq "$(admit_field sneed2 slots)" '["1", "2"]'
  # a --short head takes the short slot first and leaves the normal one to the queue
  setup short_pref "short_slots = 1"; setconf slots 1
  "$H" --short "$FJ" s 2.5 2>/dev/null & wait_until 5 slot_exists s1
  "$H" "$FJ" long 0.2 2>/dev/null &
  wait
  check short_rules "a --short job at the head prefers slot-s1 (lane short)" eq "$(admit_field s lane)" '"short"'
  check short_rules "the long job behind it ran in slot-1 beside it" overlaps s long
}

t_backfill() {
  # Backfill (2.1.0): the head waits for 2 normal slots, only slot-2 is free and slot-s1
  # is taken; a --short job behind it takes slot-2 instead of leaving it empty
  setup backfill "short_slots = 1"; setconf slots 2; gatejob
  "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  "$H" --need 2 "$FJ" H 0.2 2>/dev/null & wait_until 5 enq_ge 3
  "$H" --short "$G" S1 - 2>/dev/null & wait_until 8 eval 'grep -q "^start S1 " "$FJ_OUT"'
  lh=$(lease_of H); l1=$(lease_of S1)
  "$H" --status > "$T/out/status"; "$H" --status --json > "$T/out/status.json"
  nh=$(started H)
  gate_open S1; wait_until 5 eval '[ ! -d "$T/locks/slot-2" ]'
  gate_open A; wait_until 5 grep -q '^end H ' "$FJ_OUT"; gate_open S0; wait
  check backfill "a --short job took the free normal slot the --need 2 head could not use (slot-2, lane normal, backfill = the head's lease)" \
    eq "$(admit_field S1 slots) $(admit_field S1 lane) $(admit_field S1 backfill) $(admit_field S1 head_need)" "[\"2\"] \"normal\" \"$lh\" 2"
  check backfill "... while the head still waited; the head ran once slot-1 and slot-2 were both free" \
    eq "$nh:$(/usr/bin/perl -e "print $(t_of start H) >= $(t_of end S1) && $(t_of start H) >= $(t_of end A) ? 'after' : 'before'")" "0:after"
  check backfill "--status marks the backfilled slot" grep -Eq "^  slot-2 +v2 live +$l1 .*\[backfill behind $lh\]" "$T/out/status"
  check backfill "... --status --json too" python3 -I -c "
import json, sys
s = json.load(open('$T/out/status.json')); sys.exit(not [h for h in s['holders'] if h['slot'] == '2' and h.get('backfill') == '$lh'])"
  check backfill "the release of the backfilled job names the head; nothing left behind" \
    eq "$(event_field release "$l1" backfill):$(no_slots_left && echo clean)" "\"$lh\":clean"

  # the head could take all the free slots (memory admission defers it): a short job
  # behind it leaves them to it (it does not even try: no defer of its own)
  setup backfill_fits "short_slots = 1"; setconf slots 2; gatejob
  "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  mem 2 100 0
  "$H" --need 2 "$FJ" H 0.2 2>/dev/null & wait_until 5 has_event defer reason pressure
  "$H" --short "$FJ" S1 0.2 2>/dev/null & wait_until 5 enq_ge 3; sleep 1
  l1=$(lease_of S1); n1=$(started S1); d1=$(events | grep '"event":"defer"' | grep -c "\"lease\":\"$l1\"")
  mem 1 100 0
  wait_until 8 grep -q '^end S1 ' "$FJ_OUT"; gate_open S0; wait
  check backfill "a head that can get all the free slots keeps them: the short job behind it did not backfill (started $n1, defers $d1)" \
    eq "$n1:$d1:$(admit_order | tr '\n' ' '):$(admit_field S1 backfill)" "0:0:S0 H S1 :null"

  # the head is a --front ticket: no backfill
  setup backfill_front "short_slots = 1"; setconf slots 2; gatejob
  "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  "$H" --front --need 2 "$FJ" F 0.2 2>/dev/null & wait_until 5 enq_ge 3
  "$H" --short "$FJ" S1 0.2 2>/dev/null & wait_until 5 enq_ge 4
  lf=$(lease_of F); l1=$(lease_of S1)
  wait_until 5 eval '[ -n "$(event_field defer "$l1" reason)" ]'; sleep 0.5
  n1=$(started S1)
  gate_open A; wait_until 8 grep -q '^end S1 ' "$FJ_OUT"; gate_open S0; wait
  check backfill "the head is a --front ticket: the short job behind it left slot-2 free (logged defer backfill-head-front, head named)" \
    eq "$n1:$(event_field defer "$l1" reason):$(event_field defer "$l1" head)" "0:\"backfill-head-front\":\"$lf\""
  check backfill "... it ran after the --front head, not by backfill" eq "$(admit_order | tr '\n' ' '):$(admit_field S1 backfill)" "A S0 F S1 :null"

  # order among short tickets: only the first short ticket behind the head backfills; a
  # '--short --need 2' one that cannot use the one free slot keeps the later ones back
  setup backfill_order "short_slots = 1"; setconf slots 2; gatejob
  "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  "$H" --need 2 "$FJ" H 0.2 2>/dev/null & wait_until 5 enq_ge 3
  "$H" --short --need 2 "$FJ" N2 0.2 2>/dev/null & wait_until 5 enq_ge 4
  "$H" --short "$FJ" S2 0.2 2>/dev/null & wait_until 5 enq_ge 5; sleep 1.2
  n2=$(started S2)
  gate_open A; wait_until 8 grep -q '^end S2 ' "$FJ_OUT"; gate_open S0; wait
  check backfill "a 1-slot short job does not backfill past an earlier '--short --need 2' ticket (FIFO among short tickets)" \
    eq "$n2:$(admit_order | tr '\n' ' ')" "0:A S0 H N2 S2 "
  # two 1-slot short jobs: the earlier one backfills first, also when the later one polls
  # while it is stopped (Ctrl-Z for less than the stall limit of 3 s: it keeps its place)
  setup backfill_fifo "short_slots = 1"; setconf slots 2; gatejob
  "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  "$H" "$G" B - 2>/dev/null & wait_until 5 slot_exists 2
  "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  "$H" --need 2 "$FJ" H 0.2 2>/dev/null & wait_until 5 enq_ge 4
  "$HERE/jobctl.pl" "$T/out/s1.pid" "$H" --short "$G" S1 - 2>/dev/null & wait_until 5 enq_ge 5
  "$H" --short "$G" S2 - 2>/dev/null & wait_until 5 enq_ge 6
  p1=$(cat "$T/out/s1.pid"); kill -TSTP "$p1"; wait_until 3 eval '[ "$(state "$p1")" = T ]'
  gate_open B; wait_until 5 eval '[ ! -d "$T/locks/slot-2" ]'; sleep 1
  n2=$(started S2); st=$(state "$p1")
  kill -CONT "$p1"; wait_until 5 eval 'grep -q "^start S1 " "$FJ_OUT"'
  lh=$(lease_of H)
  gate_open S1; wait_until 5 eval 'grep -q "^start S2 " "$FJ_OUT"'
  gate_open S2 A; wait_until 8 grep -q '^end H ' "$FJ_OUT"; gate_open S0; wait
  check backfill "the later of two 1-slot short jobs did not take the freed slot while the earlier one was stopped (state $st)" \
    eq "$n2:$st" "0:T"
  check backfill "... the earlier one backfilled after SIGCONT, the later one after it; the head after both" \
    eq "$(admit_order | tr '\n' ' '):$(admit_field S1 backfill):$(admit_field S2 backfill)" "A B S0 S1 S2 H :\"$lh\":\"$lh\""
  check backfill "... never more than 2 jobs in normal slots plus 1 in the short slot; nothing left behind" \
    eq "$(le "$(max_overlap)" 3 && echo bound):$(no_slots_left && echo clean)" "bound:clean"
}

t_backfill_guard() {
  # The protection: once the head has waited short_max_seconds (4 s here), no new backfill
  # starts; the job already backfilled is not stopped, and its overrun is logged
  setup backfill_waited "short_slots = 1" "short_max_seconds = 4"; setconf slots 2; gatejob
  "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  "$H" --need 2 "$FJ" H 0.2 2>/dev/null & wait_until 5 enq_ge 3
  "$H" --short "$G" S1 - 2>/dev/null & wait_until 5 slot_exists 2
  "$H" --short "$G" S2 - 2>/dev/null & wait_until 5 enq_ge 5
  lh=$(lease_of H); l1=$(lease_of S1); l2=$(lease_of S2)
  wait_until 8 eval '[ -n "$(event_field short-overrun "$l1" lane)" ]'
  gate_open S1; wait_until 5 eval '[ ! -d "$T/locks/slot-2" ]'
  wait_until 5 eval '[ -n "$(event_field defer "$l2" reason)" ]'; sleep 0.6
  n2=$(started S2)
  gate_open A S2; wait_until 8 grep -q '^end S2 ' "$FJ_OUT"; gate_open S0; wait
  w1=$(admit_field S1 head_waited)
  check backfill_guard "the first short job backfilled while the head had waited less than short_max_seconds (${w1} s)" \
    eq "$(admit_field S1 backfill):$([[ "$w1" =~ ^[0-9.]+$ ]] && /usr/bin/perl -e "exit !($w1 < 4)" && echo under)" "\"$lh\":under"
  check backfill_guard "... it ran past short_max_seconds and was not stopped (exit 0 after $(secs "$(t_of start S1)" "$(t_of end S1)") s); short-overrun logged with lane and backfill" \
    eq "$(event_field release "$l1" status):$(/usr/bin/perl -e "print $(t_of end S1) - $(t_of start S1) >= 4 ? 'ran' : 'short'"):$(event_field short-overrun "$l1" lane):$(event_field short-overrun "$l1" backfill)" \
    "0:ran:\"normal\":\"$lh\""
  check backfill_guard "once the head had waited short_max_seconds, the next short job left the freed slot to it (defer backfill-head-waited, head named)" \
    eq "$n2:$(event_field defer "$l2" reason):$(event_field defer "$l2" head)" "0:\"backfill-head-waited\":\"$lh\""
  check backfill_guard "... the head ran before it; nothing left behind" \
    eq "$(admit_order | tr '\n' ' '):$(admit_field S2 backfill):$(no_slots_left && echo clean)" "A S0 S1 H S2 :null:clean"

  # memory admission applies to a backfill as to any second concurrent slot
  setup backfill_mem "short_slots = 1"; setconf slots 2; gatejob
  "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  "$H" --need 2 "$FJ" H 0.2 2>/dev/null & wait_until 5 enq_ge 3
  mem 2 100 0
  "$H" --short "$G" S1 - 2>/dev/null & wait_until 5 enq_ge 4
  lh=$(lease_of H); l1=$(lease_of S1)
  wait_until 5 eval '[ -n "$(event_field defer "$l1" reason)" ]'; sleep 0.5
  n1=$(started S1)
  mem 1 100 0; wait_until 8 eval 'grep -q "^start S1 " "$FJ_OUT"'
  gate_open S1 A; wait_until 8 grep -q '^end H ' "$FJ_OUT"; gate_open S0; wait
  check backfill_guard "under memory pressure the backfill was deferred (defer pressure), then admitted once memory recovered" \
    eq "$n1:$(event_field defer "$l1" reason):$(admit_field S1 backfill)" "0:\"pressure\":\"$lh\""

  # short-overrun is logged for every --short job, also one that holds a normal slot as
  # the head (2.0.1 logged it only in a short slot)
  setup short_overrun_normal "short_slots = 1" "short_max_seconds = 1"; setconf slots 1; gatejob
  "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  "$H" --short "$FJ" S1 2.5 2>/dev/null & wait_until 8 grep -q '^end S1 ' "$FJ_OUT"
  gate_open S0; wait
  l1=$(lease_of S1)
  check backfill_guard "a --short head in a normal slot that runs past short_max_seconds is logged (lane normal, no backfill)" \
    eq "$(admit_field S1 lane):$(event_field short-overrun "$l1" lane):$(event_field short-overrun "$l1" backfill)" "\"normal\":\"normal\":null"
}

t_backfill_chain() {
  # Normal slots that backfills hold count as the head's: once the head could have
  # started without them, no new backfill takes the slots freed meanwhile, so the head
  # waits only for the backfills already running, not for a relay of them (which could
  # hold it up to about 2 x short_max_seconds). short_max_seconds is set far out of
  # reach here, so that only this rule keeps the later short job back.
  setup backfill_chain "short_slots = 1" "short_max_seconds = 60"; setconf slots 3; gatejob
  "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  "$H" "$G" B - 2>/dev/null & wait_until 5 slot_exists 2
  "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  "$H" --need 3 "$FJ" H 0.2 2>/dev/null & wait_until 5 enq_ge 4
  "$H" --short "$G" S1 - 2>/dev/null & wait_until 5 eval 'grep -q "^start S1 " "$FJ_OUT"'
  "$H" --short "$FJ" S2 0.2 2>/dev/null & wait_until 5 enq_ge 6
  lh=$(lease_of H)
  gate_open A B; wait_until 5 eval '[ ! -d "$T/locks/slot-1" ] && [ ! -d "$T/locks/slot-2" ]'; sleep 1
  n2=$(started S2); nh=$(started H)
  gate_open S1; wait_until 8 grep -q '^end H ' "$FJ_OUT"; wait_until 8 grep -q '^end S2 ' "$FJ_OUT"; gate_open S0; wait
  check backfill_chain "the first short job backfilled the third slot behind the --need 3 head" \
    eq "$(admit_field S1 slots):$(admit_field S1 backfill)" "[\"3\"]:\"$lh\""
  check backfill_chain "slots freed while a backfill held the rest were left to the head: no relay of backfills (S2 started early: $n2)" \
    eq "$n2:$nh:$(admit_order | tr '\n' ' '):$(admit_field S2 backfill):$(no_slots_left && echo clean)" "0:0:A B S0 S1 H S2 :null:clean"

  # a backfill that began behind an earlier head counts for the next head too
  setup backfill_chain_next "short_slots = 1" "short_max_seconds = 60"; setconf slots 3; gatejob
  "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  "$H" "$G" B - 2>/dev/null & wait_until 5 slot_exists 2
  "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  "$H" --need 2 "$FJ" H1 0.3 2>/dev/null & wait_until 5 enq_ge 4
  "$H" --need 3 "$FJ" H2 0.2 2>/dev/null & wait_until 5 enq_ge 5
  "$H" --short "$G" S1 - 2>/dev/null & wait_until 5 eval 'grep -q "^start S1 " "$FJ_OUT"'
  "$H" --short "$FJ" S2 0.2 2>/dev/null & wait_until 5 enq_ge 7
  lh1=$(lease_of H1)
  gate_open A B; wait_until 8 grep -q '^end H1 ' "$FJ_OUT"; sleep 1
  n2=$(started S2); nh2=$(started H2)
  gate_open S1; wait_until 8 grep -q '^end S2 ' "$FJ_OUT"; gate_open S0; wait
  check backfill_chain "a backfill behind the first head (slot-3) still counted for the next, --need 3, head: the slots the first head freed were left to it (S2 started early: $n2)" \
    eq "$n2:$nh2:$(admit_field S1 backfill):$(admit_order | tr '\n' ' '):$(admit_field S2 backfill):$(no_slots_left && echo clean)" \
    "0:0:\"$lh1\":A B S0 S1 H1 H2 S2 :null:clean"
}

# rewrite_since TICKET VALUE: under state.lock, rewrite in place (its waiter keeps the
# flock on the file) the `since` of a waiting ticket; VALUE - removes the field
rewrite_since() {
  /usr/bin/perl -MFcntl=:flock -MJSON::PP -e '
    my ($lockf, $f, $v) = @ARGV;
    open my $l, ">>", $lockf or die; flock $l, LOCK_EX or die;
    open my $t, "+<", $f or die; my $j = JSON::PP->new->decode(do { local $/; <$t> });
    if ($v eq "-") { delete $j->{since} } else { $j->{since} = $v }
    seek $t, 0, 0; truncate $t, 0; print {$t} JSON::PP->new->canonical->encode($j); close $t or die' \
    "$T/locks/state.lock" "$1" "$2"
}

# stop_v1_poll PID: hold the v1 waiter PID between two polls by stopping its sleep(1)
# child, a process this suite started too ($SP; `kill -CONT $SP` lets it go on). A
# non-interactive bash keeps waiting for a stopped child, so the waiter cannot poll,
# while it stays in state S and so still counts as a running v1 waiter.
stop_v1_poll() {
  local i
  for i in 1 2 3; do
    SP=""
    wait_until 5 eval 'SP=$(pgrep -P '"$1"' -x sleep | head -1); [ -n "$SP" ] && kill -STOP "$SP" 2>/dev/null' || return 1
    wait_until 1 eval '[ "$(state "$SP")" = T ]' && return 0
  done
  return 1
}

t_backfill_edges() {
  # an older v1 waiter keeps its place against a backfill as against any normal slot. W is
  # held between two polls from before B frees its slot until S1 has logged its defer:
  # else W's own poll may take the slot before S1 sees it free, and S1 has nothing to defer
  setup backfill_v1 "short_slots = 1" "v1_defer_seconds = 15" "v1_cache_seconds = 0"; setconf slots 2; gatejob
  v1copy "$T/locks/heavy-v1.sh" 1.5
  "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  "$H" "$G" B - 2>/dev/null & wait_until 5 slot_exists 2
  "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  "$H" --need 2 "$FJ" H 0.2 2>/dev/null & wait_until 5 enq_ge 4
  HEAVY_SLOTS=2 "$T/locks/heavy-v1.sh" "$G" W - 2>/dev/null & wv=$!
  sleep 1.2                                  # W is older than S1 (ps start times are whole seconds)
  "$H" --short "$G" S1 - 2>/dev/null & wait_until 5 enq_ge 5
  lh=$(lease_of H); l1=$(lease_of S1)
  stop_v1_poll "$wv" && hold=held || hold=not-held
  gate_open B; wait_until 8 eval '[ -n "$(event_field defer "$l1" reason)" ]'
  kill -CONT "$SP" 2>/dev/null
  wait_until 8 eval 'grep -q "^start W " "$FJ_OUT"'
  n1=$(started S1)
  gate_open W; wait_until 8 eval 'grep -q "^start S1 " "$FJ_OUT"'
  gate_open S1 A; wait_until 8 grep -q '^end H ' "$FJ_OUT"; gate_open S0; wait
  check backfill_edges "a short job about to backfill left the freed slot to an older v1 waiter: it did not start before the v1 job, which ran" \
    eq "$n1:$(started W)" "0:1"
  check backfill_edges "... it logged defer v1-waiter (the v1 waiter held between two polls until then, so that its own poll could not take the slot first)" \
    eq "$hold:$(event_field defer "$l1" reason)" "held:\"v1-waiter\""
  check backfill_edges "... and backfilled once the v1 job had ended; the head ran after it; nothing left behind" \
    eq "$(admit_field S1 backfill):$(admit_order | tr '\n' ' '):$(no_slots_left && echo clean)" "\"$lh\":A B S0 S1 H :clean"

  # the head's `since` lies ahead of the clock (a clock set back) or is missing: the head
  # counts as having waited short_max_seconds, so no backfill
  for v in 2099-01-01T00:00:00Z -; do
    case $v in -) vn=missing ;; *) vn=future ;; esac
    setup "backfill_since_$vn" "short_slots = 1"; setconf slots 2; gatejob
    "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
    "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
    "$H" --need 2 "$FJ" H 0.2 2>/dev/null & wait_until 5 enq_ge 3
    lh=$(lease_of H); rewrite_since "$T/locks/queue/${lh#L}" "$v"
    "$H" --short "$FJ" S1 0.2 2>/dev/null & wait_until 5 enq_ge 4
    l1=$(lease_of S1)
    wait_until 5 eval '[ -n "$(event_field defer "$l1" reason)" ]'; sleep 0.5
    n1=$(started S1)
    gate_open A; wait_until 8 grep -q '^end S1 ' "$FJ_OUT"; gate_open S0; wait
    check backfill_edges "the head's since is $vn: taken as waited, no backfill (defer backfill-head-waited, no head_waited); it ran after the head" \
      eq "$n1:$(event_field defer "$l1" reason):$(event_field defer "$l1" head):$(event_field defer "$l1" head_waited):$(admit_order | tr '\n' ' '):$(admit_field S1 backfill)" \
      "0:\"backfill-head-waited\":\"$lh\":null:A S0 H S1 :null"
  done

  # kill -9 of a backfilled job's wrapper: the guardian keeps the slot (still marked) while
  # the job runs, then the slot goes with the lease directory and its `backfill` file
  setup backfill_kill "short_slots = 0"; setconf slots 2; gatejob
  "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  "$H" --need 2 "$FJ" H 0.2 2>/dev/null & wait_until 5 enq_ge 2
  "$H" --short "$G" S1 - 2>/dev/null & w1=$!; wait_until 5 eval 'grep -q "^start S1 " "$FJ_OUT"'
  lh=$(lease_of H); l1=$(lease_of S1); bf=$(cat "$T/locks/leases/$l1/backfill" 2>/dev/null)
  kill -9 $w1; wait $w1 2>/dev/null
  wait_until 5 eval '[ "$(count_event wrapper-lost)" -ge 1 ]'
  "$H" --status > "$T/out/status"
  gate_open S1; wait_until 8 eval '[ ! -d "$T/locks/slot-2" ]'
  gate_open A; wait_until 8 grep -q '^end H ' "$FJ_OUT"; wait
  check backfill_edges "kill -9 of a backfilled job's wrapper: the guardian kept the slot, --status still marks it" \
    eq "$bf:$(event_field wrapper-lost "$l1" event):$(grep -Ec "^  slot-2 +v2 live +$l1 .*\[backfill behind $lh\]" "$T/out/status")" "$lh:\"wrapper-lost\":1"
  check backfill_edges "... once the job ended, the slot was reclaimed once with the lease directory; the head ran; nothing left behind" \
    eq "$(events | grep '"event":"reclaim"' | grep -c "\"lease\":\"$l1\""):$(ls "$T/locks/leases" | grep -c "^$l1"):$(started H):$(no_slots_left && echo clean)" "1:0:1:clean"

  # a '--short --need 2' job backfills when the free normal slots are enough for it
  setup backfill_need2 "short_slots = 1"; setconf slots 3; gatejob
  "$H" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  "$H" --need 3 "$FJ" H 0.2 2>/dev/null & wait_until 5 enq_ge 3
  "$H" --short --need 2 "$G" N2 - 2>/dev/null & wait_until 5 eval 'grep -q "^start N2 " "$FJ_OUT"'
  lh=$(lease_of H); ln=$(lease_of N2)
  "$H" --status > "$T/out/status"
  gate_open N2 A; wait_until 8 grep -q '^end H ' "$FJ_OUT"; gate_open S0; wait
  check backfill_edges "a '--short --need 2' job backfilled both free normal slots behind a --need 3 head; --status marks both" \
    eq "$(admit_field N2 slots):$(admit_field N2 backfill):$(admit_field N2 head_need):$(grep -Ec "^  slot-[23] +v2 live +$ln .*\[backfill behind $lh\]" "$T/out/status")" \
    "[\"2\", \"3\"]:\"$lh\":3:2"
  check backfill_edges "... the head ran after it; nothing left behind" \
    eq "$(admit_order | tr '\n' ' '):$(no_slots_left && echo clean)" "S0 A N2 H :clean"

  # short_max_seconds = 0 (a live change of heavy.conf) turns backfilling off, and every
  # --short job that runs past its first sample (about 1 s) logs short-overrun
  setup backfill_off "short_slots = 0"; setconf slots 2; gatejob
  "$H" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  setconf short_max_seconds 0
  "$H" --need 2 "$FJ" H 0.2 2>/dev/null & wait_until 5 enq_ge 2
  "$H" --short "$FJ" S1 1.5 2>/dev/null & wait_until 5 enq_ge 3
  l1=$(lease_of S1)
  wait_until 5 eval '[ -n "$(event_field defer "$l1" reason)" ]'; sleep 0.5
  n1=$(started S1)
  gate_open A; wait_until 8 grep -q '^end S1 ' "$FJ_OUT"; wait
  check backfill_edges "short_max_seconds = 0: no backfill (defer backfill-head-waited); the short job ran after the head" \
    eq "$n1:$(event_field defer "$l1" reason):$(admit_order | tr '\n' ' '):$(admit_field S1 backfill)" "0:\"backfill-head-waited\":A H S1 :null"
  check backfill_edges "... and its 1.5 s run logged short-overrun with limit 0" eq "$(event_field short-overrun "$l1" limit)" 0
}

t_need_shrink() {
  setup need_shrink
  "$H" "$FJ" h 1 2>/dev/null & wait_until 5 enq_ge 1
  "$H" --need 3 "$FJ" big 0.1 2> "$T/out/big.err" & b=$!; wait_until 5 enq_ge 2
  "$H" "$FJ" small 0.1 2>/dev/null & s=$!; wait_until 5 enq_ge 3
  setconf slots 2
  wait $b; rb=$?; wait $s; rs=$?; wait
  check need_shrink "a --need 3 waiter exits 125 once heavy.conf lowers slots to 2" eq "$rb:$(started big)" "125:0"
  check need_shrink "its message says why and that the command was not run" \
    eq "$(grep -c -e 'exceeds the 2 slots now set' -e 'NOT run' "$T/out/big.err")" 2
  check need_shrink "logged need-exceeds-slots" eq "$(count_event need-exceeds-slots)" 1
  check need_shrink "the queue moved on: the job behind it ran" eq "$rs:$(started small)" "0:1"
  check need_shrink "nothing left behind" no_slots_left
}

t_stalled() {
  setup stalled "stalled_polls = 3"; setconf slots 1       # limit 3 x 0.2 + 1 = 1.6 s
  "$H" "$FJ" h 0.5 2>/dev/null & wait_until 5 enq_ge 1
  "$H" "$FJ" w1 0.1 2>/dev/null & w1=$!; wait_until 5 enq_ge 2
  "$H" "$FJ" w2 0.1 2>/dev/null & w2=$!; wait_until 5 enq_ge 3
  kill -STOP $w1
  wait_until 8 grep -q '^end w2' "$FJ_OUT"
  n2=$(started w2); n1=$(started w1)
  "$H" --status > "$T/out/status"
  kill -CONT $w1; wait $w1; r1=$?; wait
  check stalled "a stopped head waiter is passed over: w2 ran while w1 was stopped" eq "$n2:$n1" "1:0"
  check stalled "head-stalled logged once, naming w1's ticket" \
    eq "$(count_event head-stalled):$(event_field head-stalled "$(lease_of w2)" stalled)" "1:2"
  check stalled "--status marks the stopped waiter as stalled" grep -Eq '^  queue #2 .* stalled [0-9]+s ' "$T/out/status"
  check stalled "w1 got its turn after SIGCONT" eq "$r1:$(started w1)" "0:1"

  # every waiter stopped together for longer than the limit while the holder ended (what
  # a system sleep or a stopped process group looks like): nobody is passed over
  setup stalled_group "stalled_polls = 3"; setconf slots 1
  "$H" "$FJ" h 2 2>/dev/null & wait_until 5 enq_ge 1
  ws=""
  for k in 1 2 3 4; do "$H" "$FJ" q$k 0.1 2>/dev/null & ws="$ws $!"; wait_until 5 enq_ge $((k + 1)); done
  sleep 0.3
  kill -STOP $ws
  wait_until 5 grep -q '^end h' "$FJ_OUT"; sleep 2.5      # stopped for about 3.5 s > the 1.6 s limit
  kill -CONT $ws
  wait
  check stalled "waiters stopped and continued together keep their FIFO order (no head-stalled)" \
    eq "$(admit_order | tr '\n' ' '):$(count_event head-stalled)" "h q1 q2 q3 q4 :0"
}

t_dead_wrapper() {
  setup dead_wrapper; setconf slots 1
  "$H" "$FJ" first 3 2>/dev/null & w=$!
  sleep 0.6; wp=$(cat "$T/locks/slot-1/pid"); kill -9 $w
  sleep 0.3; rp=$(cat "$T/locks/slot-1/pid" 2>/dev/null); ralive=no; kill -0 "$rp" 2>/dev/null && ralive=yes
  rcmd=$(ps -o command= -p "$rp" 2>/dev/null)
  "$H" "$FJ" second 0.2 2>/dev/null
  wait 2>/dev/null
  check dead_wrapper "slot-1/pid held the wrapper's pid" eq "$wp" "$w"
  check dead_wrapper "after kill -9 of the wrapper the guardian wrote its own live pid" eq "$ralive:${rcmd%% *}" "yes:heavy-guard"
  check dead_wrapper "the job kept its slot after its wrapper was killed" le "$(max_overlap)" 1
  check dead_wrapper "wrapper-lost logged; the slot reclaimed once when the job ended (guardian or a waiter's census)" \
    eq "$(count_event wrapper-lost):$(count_event reclaim)" "1:1"
  check dead_wrapper "next job started within 1.5 s of the orphaned job's end" \
    fle "$(/usr/bin/perl -e "print $(t_of start second) - $(t_of end first)")" 1.5
  check dead_wrapper "nothing left behind" no_slots_left
}

t_kill_job() {
  # kill -9 of the job by pid: its own sleep, orphaned by the kill, inherited the lease
  # lock, so the wrapper keeps the slot until that sleep has ended too
  setup kill_job; setconf slots 1
  "$H" "$FJ" victim 30 2> "$T/out/err" & w=$!
  wait_until 5 grep -q '^start victim' "$FJ_OUT"; sleep 0.2
  jp=$(job_pid victim); kids=$(pgrep -P "$jp")
  kill -9 "$jp"
  wait_until 5 eval '[ "$(count_event orphans)" -ge 1 ]'
  "$H" "$FJ" next 0.1 2>/dev/null & q=$!
  sleep 1
  "$H" --status > "$T/out/status"
  held=$(slot_exists 1 && kill -0 $w 2>/dev/null && echo held):$(started next)
  t0=$(now); kill $kids; wait $w; rc=$?; t1=$(now)
  wait $q
  check kill_job "kill -9 of the job: while its orphaned child runs, the wrapper lives and keeps the slot; the next job waits" \
    eq "$held" "held:0"
  check kill_job "... logged orphans (status 137); --status marks the lease" \
    eq "$(event_field orphans "$(lease_of victim)" status):$(grep -c '^  slot-1 .*\[job ended; kept by processes it left running since ' "$T/out/status")" "137:1"
  check kill_job "... the wrapper said so on stderr, after the slot line" \
    eq "$(sed -n 2p "$T/out/err" | grep -c '^heavy.sh: the command has ended, but processes it left running still hold lease L000000001;')" 1
  check kill_job "once the orphan ended: wrapper exits 137 at once ($(secs $t0 $t1) s)" \
    eq "$rc:$(/usr/bin/perl -e "print $t1 - $t0 < 0.8 ? 'prompt' : 'late'")" "137:prompt"
  check kill_job "release logged with status 137 and orphans_seconds (about 1 s or more)" \
    eq "$(event_field release L000000001 status):$(/usr/bin/perl -e "print $(event_field release L000000001 orphans_seconds) >= 0.9 ? 'ok' : 'short'")" "137:ok"
  check kill_job "the next job ran only after the orphan ended; nothing left behind" \
    eq "$(started next):$(no_slots_left && echo clean)" "1:clean"
}

t_orphans() {
  # a job that exits leaving a child that inherited the lease lock: its slot stays
  # held until the child ends, and the wrapper returns the job's own status then
  setup orphans; setconf slots 1
  "$H" /bin/sh -c "\"$FJ\" child 1.5 & sleep 0.2; exit 3" 2>/dev/null & w=$!
  wait_until 5 eval '[ "$(count_event orphans)" -ge 1 ]'
  "$H" "$FJ" next 0.1 2>/dev/null & q=$!
  wait $w; rc=$?; t1=$(now); wait $q
  check orphans "a child left running keeps the slot (slots = 1: never 2 jobs); the wrapper returns the job's status (3)" \
    eq "$(max_overlap):$rc:$(event_field orphans L000000001 status)" "1:3:3"
  check orphans "... and only after the child ended" fle "$(t_of end child)" "$t1"
  check orphans "... the release came after it (orphans_seconds about 1.3 s)" \
    eq "$(/usr/bin/perl -e "print $(event_time release L000000001) >= $(t_of end child) && $(event_field release L000000001 orphans_seconds) >= 1 ? 'ok' : 'early'")" "ok"
  check orphans "... nothing left behind" no_slots_left
  # a child started without the inherited lease lock does not keep the slot
  setup orphans_detached; setconf slots 1
  "$H" /bin/sh -c "\"$HERE/detach.pl\" \"$FJ\" child 1.5 & sleep 0.2; exit 0" 2>/dev/null; rc=$?; t1=$(now)
  check orphans "a child that closed the inherited lease lock does not keep the slot (released before it ended, no orphans)" \
    eq "$rc:$(/usr/bin/perl -e "print $t1 < $(t_of start child) + 1.2 ? 'early' : 'late'"):$(count_event orphans):$(no_slots_left && echo clean)" "0:early:0:clean"
  wait_until 3 grep -q '^end child' "$FJ_OUT"
  # kill -9 of the wrapper while it waits for the orphans: the guardian keeps the slot
  # (its pid in slot-1/pid) and removes it once they have ended
  setup orphans_wrapper; setconf slots 1
  "$H" /bin/sh -c "\"$FJ\" child 2.5 & exit 0" 2>/dev/null & w=$!
  wait_until 5 eval '[ "$(count_event orphans)" -ge 1 ]'
  { kill -9 $w; wait $w; } 2>/dev/null
  wait_until 5 eval '[ "$(count_event wrapper-lost)" -ge 1 ]'
  gp=$(cat "$T/locks/slot-1/pid" 2>/dev/null); gcmd=$(ps -o command= -p "$gp" 2>/dev/null)
  "$H" "$FJ" next 0.1 2>/dev/null
  check orphans "wrapper killed while waiting for the orphans: the guardian took over (${gcmd%% *}); the next job ran after them" \
    eq "${gcmd%% *}:$(max_overlap)" "heavy-guard:1"
  check orphans "... the slot was reclaimed once when they ended (by the guardian or the waiter's census)" eq "$(count_event reclaim)" 1
  check orphans "... nothing left behind" no_slots_left
  # a nested call that the job left in the background, started after the job ended,
  # runs inline in the lease (its parent holds the inherited lock): no deadlock with slots = 1
  setup orphans_nested; setconf slots 1
  cat > "$T/job.sh" <<EOF
#!/bin/sh
( sleep 0.5; exec "$H" "$FJ" bg 0.3 2>/dev/null ) &
exit 0
EOF
  chmod +x "$T/job.sh"
  /usr/bin/perl -e 'alarm shift; exec @ARGV' 10 "$H" "$T/job.sh" 2>/dev/null; rc=$?
  check orphans "a nested call started by the job's leftover after the job ended ran inline (exit $rc, one admission)" \
    eq "$rc:$(started bg):$(count_event nested):$(count_event admit):$(count_event orphans)" "0:1:1:1:1"
  check orphans "... and the release came after it ended" fle "$(t_of end bg)" "$(event_time release L000000001)"
  check orphans "... nothing left behind" no_slots_left
}

t_upgrade() {
  # heavy.sh 2.0.0 and this version on one lock directory, as during an upgrade by
  # rename. A 2.0.0 lease has no `nested` file until its first nested call, and its lock
  # file is empty: a nested call of this version made inside it still runs inline.
  setup upgrade; setconf slots 1
  cp "$V200" "$T/locks/heavy-2.0.0.sh"; chmod +x "$T/locks/heavy-2.0.0.sh"
  /usr/bin/perl -e 'alarm shift; exec @ARGV' 10 "$T/locks/heavy-2.0.0.sh" /bin/sh -c "\"$H\" \"$FJ\" inner 0.3" 2>/dev/null; rc=$?
  check upgrade "a nested call of this version inside a 2.0.0 lease runs inline (exit $rc, slots = 1, no deadlock)" \
    eq "$rc:$(started inner):$(events | grep '"event":"nested"' | grep -c "\"v\":\"$VTEST\"")" "0:1:1"
  # the switch itself: a 2.0.0 holder and a 2.0.0 waiter running when heavy.sh is
  # replaced; then new calls run this version, and the bound holds across versions
  setup upgrade_switch; setconf slots 1
  cp "$T/locks/heavy.sh" "$T/locks/.heavy.sh.new"
  cp "$V200" "$T/locks/heavy.sh"; chmod +x "$T/locks/heavy.sh"            # 2.0.0 is "live"
  "$T/locks/heavy.sh" "$FJ" old1 1.5 2>/dev/null & o1=$!
  wait_until 5 slot_exists 1
  "$T/locks/heavy.sh" /bin/sh -c "\"$H\" \"$FJ\" old2 0.3" 2>/dev/null & o2=$!     # its nested call runs the new version
  wait_until 5 enq_ge 2
  ln "$T/locks/heavy.sh" "$T/locks/heavy-2.0.0.sh"                          # rollback copy, same inode
  mv -f "$T/locks/.heavy.sh.new" "$T/locks/heavy.sh"                        # atomic switch
  v=$("$H" --version)
  for n in a b; do "$H" "$FJ" new$n 0.3 2>/dev/null & done
  wait $o1; r1=$?; wait $o2; r2=$?; wait
  check upgrade "after the switch new calls run $v; the 2.0.0 holder and waiter finished normally" eq "$v:$r1:$r2" "heavy.sh $VTEST:0:0"
  check upgrade "2.0.0 and this version together: never more than 1 job at once; all four ran" \
    eq "$(max_overlap):$(grep -c ^end "$FJ_OUT")" "1:4"
  check upgrade "the 2.0.0 waiter's nested call ran inline in its lease" \
    eq "$(count_event nested):$(event_field nested "$(lease_of old2)" level)" "1:0"
  n0=$(events | grep -c '"v":"2.0.0"'); n1=$(events | grep -c "\"v\":\"$VTEST\"")
  check upgrade "... the log has lines of both versions ($n0, $n1); nothing left behind" \
    eq "$([ "$n0" -gt 0 ] && [ "$n1" -gt 0 ] && echo both):$(no_slots_left && echo clean)" "both:clean"
}

t_backfill_upgrade() {
  # heavy.sh 2.0.1 and this version on one lock directory, as during an upgrade by rename:
  # a 2.0.1 head, a 2.0.1 short ticket (it never backfills) and short tickets of this
  # version behind it
  setup backfill_upgrade "short_slots = 1"; setconf slots 2; gatejob
  O=$T/locks/heavy-2.0.1.sh; cp "$V201" "$O"; chmod +x "$O"
  "$O" "$G" A - 2>/dev/null & wait_until 5 slot_exists 1
  "$O" --short "$G" S0 - 2>/dev/null & wait_until 5 slot_exists s1
  "$O" --need 2 "$FJ" H 0.2 2>/dev/null & wait_until 5 enq_ge 3
  "$O" --short "$G" Sold - 2>/dev/null & so=$!; wait_until 5 enq_ge 4
  "$H" --short "$G" Snew - 2>/dev/null & wait_until 5 enq_ge 5; sleep 1.2
  n1=$(started Sold):$(started Snew)
  kill -TERM $so; wait $so; rso=$?
  wait_until 5 eval 'grep -q "^start Snew " "$FJ_OUT"'
  lh=$(lease_of H); ln=$(lease_of Snew)
  "$H" --status > "$T/out/status-new"; "$O" --status > "$T/out/status-old"
  setconf short_max_seconds 1                                  # the 2.0.1 head has now waited longer
  "$H" --short "$FJ" S3 0.2 2>/dev/null & wait_until 5 enq_ge 6
  l3=$(lease_of S3)
  gate_open Snew; wait_until 5 eval '[ -n "$(event_field defer "$l3" reason)" ]'; sleep 0.5
  n3=$(started S3)
  gate_open A; wait_until 8 grep -q '^end S3 ' "$FJ_OUT"; gate_open S0; wait
  check backfill_upgrade "a 2.0.1 short ticket first behind a 2.0.1 head: neither it nor the short ticket of this version behind it backfills" \
    eq "$n1" "0:0"
  check backfill_upgrade "... once it left (exit $rso), the short job of this version backfilled behind the 2.0.1 head (its ticket read for need, rank, since)" \
    eq "$(admit_field Snew slots):$(admit_field Snew backfill):$(admit_field Snew head_need)" "[\"2\"]:\"$lh\":2"
  check backfill_upgrade "... --status of this version marks the slot, that of 2.0.1 shows it as an ordinary live holder" \
    eq "$(grep -Ec "^  slot-2 +v2 live +$ln .*\[backfill behind $lh\]" "$T/out/status-new"):$(grep -Ec "^  slot-2 +v2 live +$ln " "$T/out/status-old"):$(grep -Fc '[backfill behind' "$T/out/status-old")" "1:1:0"
  check backfill_upgrade "the protection holds for a 2.0.1 head: after it had waited short_max_seconds, no new backfill (defer backfill-head-waited)" \
    eq "$n3:$(event_field defer "$l3" reason):$(event_field defer "$l3" head)" "0:\"backfill-head-waited\":\"$lh\""
  check backfill_upgrade "... the 2.0.1 head (its own log lines say 2.0.1) ran once both slots were free; bound held; nothing left behind" \
    eq "$(admit_order | tr '\n' ' '):$(event_field admit "$lh" v):$(le "$(max_overlap)" 3 && echo bound):$(no_slots_left && echo clean)" \
    "A S0 Snew H S3 :\"2.0.1\":bound:clean"
  # nested calls across the two versions run inline (slots = 1: no deadlock)
  setup backfill_upgrade_nested; setconf slots 1
  O=$T/locks/heavy-2.0.1.sh; cp "$V201" "$O"; chmod +x "$O"
  /usr/bin/perl -e 'alarm shift; exec @ARGV' 10 "$H" /bin/sh -c "\"$O\" \"$FJ\" in1 0.2" 2>/dev/null; r1=$?
  /usr/bin/perl -e 'alarm shift; exec @ARGV' 10 "$O" /bin/sh -c "\"$H\" \"$FJ\" in2 0.2" 2>/dev/null; r2=$?
  check backfill_upgrade "a 2.0.1 nested call inside a lease of this version, and the reverse, both run inline (exit $r1, $r2)" \
    eq "$r1:$r2:$(started in1):$(started in2):$(events | grep '"event":"nested"' | grep -c '"v":"2.0.1"'):$(events | grep '"event":"nested"' | grep -c "\"v\":\"$VTEST\"")" \
    "0:0:1:1:1:1"
}

t_dead_waiter() {
  setup dead_waiter; setconf slots 1
  "$H" "$FJ" holder 1 2>/dev/null & sleep 0.3
  "$H" "$FJ" ghost 0.1 2>/dev/null & g=$!; sleep 0.3; kill -9 $g
  "$H" "$FJ" next 0.1 2>/dev/null
  wait 2>/dev/null
  check dead_waiter "killed waiter's ticket reclaimed" eq "$(count_event reclaim-ticket)" 1
  check dead_waiter "next waiter ran, the killed one did not" eq "$(grep -c '^end next' "$FJ_OUT"):$(grep -c 'ghost' "$FJ_OUT")" "1:0"
}

t_signals() {
  setup signals; setconf slots 1
  "$H" /bin/sh -c "trap 'echo got-term > $T/out/sig; kill \$!; exit 7' TERM; sleep 5 & wait" 2>/dev/null & w=$!
  sleep 0.5; kill -TERM $w; wait $w; rc=$?
  check signals "TERM to a running wrapper reaches the job (job's own exit 7)" eq "$rc:$(cat "$T/out/sig" 2>/dev/null)" "7:got-term"
  check signals "release logged the forwarded signal" has_event release signal TERM
  "$H" "$FJ" holder 1.5 2>/dev/null & h=$!
  sleep 0.3; "$H" "$FJ" waiter 0.1 2>/dev/null & q=$!
  sleep 0.5; kill -TERM $q; wait $q; rc=$?
  check signals "TERM while waiting: exit 143, ticket removed" eq "$rc:$(ls "$T/locks/queue" | wc -l | tr -d ' ')" "143:0"
  wait $h
  check signals "abandon logged; the abandoned waiter never ran" eq "$(count_event abandon):$(grep -c waiter "$FJ_OUT")" "1:0"
  nohup "$H" "$FJ" nohupjob 1 > "$T/out/nohup.out" 2>&1 & n=$!
  sleep 0.4; kill -HUP $n; wait $n; rc=$?
  check signals "under nohup, HUP stays ignored and the job completes" eq "$rc:$(grep -c '^end nohupjob' "$FJ_OUT")" "0:1"
  check signals "nothing left behind" no_slots_left
}

t_eintr() {
  setup eintr; setconf slots 1
  "$H" /usr/bin/true 2>/dev/null       # creates state.lock
  hold_state 2
  "$H" "$FJ" x 0.1 2> "$T/out/e1" & w=$!
  sleep 0.5; kill -TERM $w; wait $w; rc=$?; wait $HP
  check eintr "TERM while blocked on state.lock (enqueue): exit 143 (abandon), not 125" \
    eq "$rc:$(grep -c 'internal error' "$T/out/e1"):$(started x)" "143:0:0"
  "$H" "$FJ" y 1 2>/dev/null & w=$!
  wait_until 5 slot_exists 1; sleep 0.3
  hold_state 2.5
  sleep 1.2          # y has ended; its wrapper now blocks on state.lock in the release
  kill -HUP $w; wait $w; rc=$?; wait $HP
  check eintr "HUP while the release is blocked on state.lock: it completes (exit 0, slot removed, no internal error)" \
    eq "$rc:$(ls -d "$T"/locks/slot-* 2>/dev/null | wc -l | tr -d ' '):$(count_event internal-error)" "0:0:0"
}

t_lockwait() {
  # A wait for state.lock queues in flock(2) through a child on the same open file: it
  # keeps its place in the queue, and the waiting process stays free to act on signals,
  # on Ctrl-Z and on its deadline (here the lock is held by a helper, as by a process
  # stopped inside it).
  lockfree() { /usr/bin/perl -MFcntl=:flock -e 'open my $f, ">>", $ARGV[0] or exit 2; print flock($f, LOCK_EX | LOCK_NB) ? "free" : "held"' "$T/locks/state.lock"; }
  setup lockwait; setconf slots 1
  "$H" "$FJ" h 30 2>/dev/null & h=$!
  wait_until 5 slot_exists 1
  "$H" "$FJ" w 0.1 2>/dev/null & w=$!
  wait_until 5 eval '[ -n "$(ls "$T/locks/queue" 2>/dev/null)" ]'
  hold_state 9
  sleep 0.6                                   # w now waits for the lock (its next poll)
  t0=$(now); kill -TERM $w; wait $w; rw=$?; t1=$(now)
  check lockwait "a waiter TERMed while it waits for a stuck state.lock leaves after the 5 s bound (exit $rw after $(secs $t0 $t1) s)" \
    eq "$rw:$(/usr/bin/perl -e "print $t1 - $t0 < 7 ? 'bounded' : 'late'"):$(ls "$T/locks/queue" | wc -l | tr -d ' ')" "143:bounded:0"
  check lockwait "... logging state-lock-stuck (phase waiting) and abandon" \
    eq "$(has_event state-lock-stuck phase waiting && echo stuck):$(count_event abandon)" "stuck:1"
  "$H" "$FJ" late 0.1 2>/dev/null & l=$!
  sleep 0.6                                   # late waits for the lock to enqueue
  lk=$(lockfree); t0=$(now); kill -TERM $l; wait $l; rl=$?; t1=$(now)
  check lockwait "a new call TERMed while it waits for the lock ($lk) to enqueue leaves at once (exit $rl after $(secs $t0 $t1) s), no ticket" \
    eq "$lk:$rl:$(/usr/bin/perl -e "print $t1 - $t0 < 1 ? 'prompt' : 'late'"):$(ls "$T/locks/queue" | wc -l | tr -d ' '):$(started late)" "held:143:prompt:0:0"
  wait $HP
  hold_state 6
  "$HERE/jobctl.pl" "$T/out/z.pid" "$H" "$FJ" z 0.1 2>/dev/null & zj=$!
  wait_until 5 test -s "$T/out/z.pid"; zp=$(cat "$T/out/z.pid")
  sleep 0.6                                   # z waits for the lock to enqueue
  kill -TSTP "$zp"
  wait_until 2 eval '[ "$(state "$zp")" = T ]'
  st=$(state "$zp"); lk=$(lockfree)
  kill -CONT "$zp"
  check lockwait "Ctrl-Z (TSTP) of a call waiting for the lock stops it at once (state $st) while the lock stays held ($lk)" eq "$st:$lk" "T:held"
  wait $HP
  wait_until 5 eval '[ -n "$(ls "$T/locks/queue" 2>/dev/null)" ]'
  kill $(pgrep -P "$(job_pid h)") "$(job_pid h)" 2>/dev/null; wait $h
  wait $zj; rz=$?
  check lockwait "... after SIGCONT it waited again, queued and ran its job (exit $rz)" eq "$rz:$(started z)" "0:1"
  wait_until 5 eval '[ -z "$(pgrep -f "heavy-lock $T/locks")" ]'
  check lockwait "... nothing left behind, no lock-wait child left" \
    eq "$(no_slots_left && echo clean):$(ls "$T/locks/queue" | wc -l | tr -d ' '):$(pgrep -f "heavy-lock $T/locks" | wc -l | tr -d ' ')" "clean:0:0"

  # kill -9 of a waiter while it waits for the lock: its lock-wait child holds nothing
  # else (the ticket is no longer held), and ends once it gets the lock
  setup lockwait_kill; setconf slots 1
  "$H" "$FJ" h 30 2>/dev/null & h=$!
  wait_until 5 slot_exists 1
  "$H" "$FJ" k 0.1 2>/dev/null & k=$!
  wait_until 5 eval '[ -n "$(ls "$T/locks/queue" 2>/dev/null)" ]'
  tk=$(ls "$T"/locks/queue/*)
  hold_state 3
  sleep 0.6; kc=$(pgrep -f "heavy-lock $T/locks" | wc -l | tr -d ' ')
  { kill -9 $k; wait $k; } 2>/dev/null
  th=$(/usr/bin/perl -MFcntl=:flock -e 'open my $f, "<", $ARGV[0] or exit 2; print flock($f, LOCK_EX | LOCK_NB) ? "free" : "held"' "$tk")
  wait $HP
  wait_until 3 eval '[ -z "$(pgrep -f "heavy-lock $T/locks")" ]'
  check lockwait "kill -9 of a waiter waiting for the lock ($kc lock-wait child): its ticket is free at once ($th); the child ends once the lock is free" \
    eq "$kc:$th:$(pgrep -f "heavy-lock $T/locks" | wc -l | tr -d ' ')" "1:free:0"
  kill $(pgrep -P "$(job_pid h)") "$(job_pid h)" 2>/dev/null; wait $h

  # flock(2) hands a released lock to the first waiter in its queue only: a lock-wait
  # child stopped there (kill -STOP) must not hold up the calls behind it
  setup lockwait_stopped_child; setconf slots 2
  "$H" /usr/bin/true 2>/dev/null
  hold_state 3
  "$H" "$FJ" x 0.1 2>/dev/null & x=$!
  wait_until 3 eval '[ -n "$(pgrep -f "heavy-lock $T/locks")" ]'
  xc=$(pgrep -f "heavy-lock $T/locks"); kill -STOP $xc
  "$H" "$FJ" y 0.1 2>/dev/null & y=$!
  wait $HP; t0=$(now)
  wait_until 3 eval '[ "$(started x)$(started y)" = 11 ]'; t1=$(now)
  kill -CONT $xc 2>/dev/null; wait $x $y
  check lockwait "a lock-wait child stopped at the head of the queue does not hold up the others (both calls ran $(secs $t0 $t1) s after the lock was free)" \
    eq "$(started x):$(started y):$(/usr/bin/perl -e "print $t1 - $t0 < 2 ? 'prompt' : 'late'")" "1:1:prompt"

  # A release keeps its place in the queue: three processes take turns on state.lock
  # (each holds it 0.2 s), and the wrapper of a job that ends gets it in its turn
  # (a LOCK_NB poll lost to them: state-lock-stuck after 5 s, or seconds late).
  setup lockwait_fair; setconf slots 1
  "$H" /usr/bin/true 2>/dev/null
  hp=""
  for i in 1 2 3; do
    /usr/bin/perl -MFcntl=:flock -MTime::HiRes=time,sleep -e 'my $end = time + $ARGV[1]; open my $f, ">>", $ARGV[0] or die;
      while (time < $end) { flock($f, LOCK_EX) or die; sleep 0.2; flock($f, LOCK_UN); sleep 0.05 }' "$T/locks/state.lock" 7 & hp="$hp $!"
  done
  sleep 0.3
  "$H" /usr/bin/perl -MTime::HiRes=time,sleep -e 'sleep 0.5; open my $f, ">", $ARGV[0]; printf {$f} "%.3f", time' "$T/out/jobend" 2>/dev/null; rc=$?; t1=$(now)
  wait $hp
  check lockwait "under steady contention (3 processes, 0.2 s each) the release took the lock in its turn ($(secs "$(cat "$T/out/jobend")" $t1) s after the job)" \
    eq "$rc:$(/usr/bin/perl -e "print $t1 - $(cat "$T/out/jobend") < 2 ? 'turn' : 'late'"):$(count_event state-lock-stuck)" "0:turn:0"

  # A lease-API job (want 1, no slot free to grow) whose wrapper waits for the lock in a
  # lease poll when the job ends: it leaves that wait at once, and releases within 5 s
  setup lockwait_lease; setconf slots 1
  "$H" /bin/sh -c 'echo 1 > "$HEAVY_LEASE_DIR/want.t"; mv "$HEAVY_LEASE_DIR/want.t" "$HEAVY_LEASE_DIR/want"; sleep 1.5
    /usr/bin/perl -MTime::HiRes=time -e "printf q{%.3f}, time" > "$0"' "$T/out/jobend" 2>/dev/null & p=$!
  wait_until 5 slot_exists 1; sleep 0.3
  hold_state 9
  wait $p; rp=$?; t1=$(now); wait $HP
  check lockwait "a lease-API job that ends while state.lock is stuck: its wrapper returned $(secs "$(cat "$T/out/jobend")" $t1) s after (5 s bound)" \
    eq "$rp:$(/usr/bin/perl -e "my \$d = $t1 - $(cat "$T/out/jobend"); print \$d < 6.5 ? 'bounded' : 'late'"):$(has_event state-lock-stuck phase release && echo stuck)" "0:bounded:stuck"
  check lockwait "... nothing left behind" eq "$(no_slots_left && echo clean):$(ls "$T/locks/leases" | wc -l | tr -d ' ')" "clean:0"

  # kill -9 of a wrapper during its release (waiting for the lock): the guardian finishes
  # the release (the release began: `nested` is gone), and a nested call that the job's
  # background started meanwhile does not run inline in that lease but queues and gets
  # the freed slot as a lease of its own. (That background process closed the inherited
  # lease lock, so it does not keep the slot: one that kept it would hold the release
  # back until it ended, and its nested call would run inline, see t_orphans.)
  setup lockwait_release_killed; setconf slots 1
  cat > "$T/job.sh" <<EOF
#!/bin/sh
"$HERE/detach.pl" /bin/sh -c 'sleep 1.2; exec "$H" "$FJ" late 0.3 2>/dev/null' &
sleep 0.6
exit 0
EOF
  chmod +x "$T/job.sh"
  "$H" "$T/job.sh" 2>/dev/null & p=$!
  wait_until 5 slot_exists 1
  hold_state 6
  wait_until 5 eval '[ ! -e "$T/locks/leases/L000000001/nested" ]'     # the job ended; the release began
  sleep 1.2                                                             # late queued meanwhile
  { kill -9 $p; wait $p; } 2>/dev/null
  wait $HP
  wait_until 8 grep -q '^end late' "$FJ_OUT"
  check lockwait "kill -9 of a wrapper in its release: the guardian finished it (reclaim, reason release-interrupted)" \
    eq "$(events | grep '"event":"reclaim"' | grep -c '"reason":"release-interrupted"')" "1"
  check lockwait "... the nested call started during the release ran as a lease of its own, not inline" \
    eq "$(grep -c '^end late' "$FJ_OUT"):$(count_event nested):$(lease_of late)" "1:0:L000000002"
  wait_until 3 eval "no_slots_left > /dev/null"
  check lockwait "... nothing left behind" eq "$(no_slots_left && echo clean):$(ls "$T/locks/leases" | wc -l | tr -d ' ')" "clean:0"
}

t_failsafe() {
  setup failsafe
  M=$T/out/marker
  run_m() { "$H" "$@" /bin/sh -c "touch $M" 2> "$T/out/fs.err"; echo $?; }
  mv "$T/locks/heavy.conf" "$T/locks/heavy.conf.off"
  check failsafe "no heavy.conf: exit 125" eq "$(run_m)" 125
  check failsafe "message says the command was not run" grep -q 'the command was NOT run' "$T/out/fs.err"
  mv "$T/locks/heavy.conf.off" "$T/locks/heavy.conf"; cp "$T/locks/heavy.conf" "$T/out/good.conf"
  setconf slots x
  check failsafe "heavy.conf that does not parse: exit 125" eq "$(run_m)" 125
  cp "$T/out/good.conf" "$T/locks/heavy.conf"
  rm -rf "$T/locks/queue"; : > "$T/locks/queue"
  check failsafe "queue directory cannot be created: exit 125" eq "$(run_m)" 125
  rm -f "$T/locks/queue"; rm -f "$T/locks/state.lock"; mkdir "$T/locks/state.lock"
  check failsafe "state.lock unusable: exit 125" eq "$(run_m)" 125
  rmdir "$T/locks/state.lock"
  check failsafe "--need above the configured slots: exit 125" eq "$(run_m --need 4)" 125
  check failsafe "unknown option: exit 125" eq "$(run_m --bogus)" 125
  # an internal error while waiting: the ticket disappears under the waiter
  "$H" "$FJ" holder 1.5 2>/dev/null & h=$!
  sleep 0.3; setconf slots 1
  "$H" /bin/sh -c "touch $M" 2> "$T/out/fs2.err" & q=$!
  sleep 0.5; rm -f "$T"/locks/queue/*
  wait $q; rc=$?; wait $h
  check failsafe "ticket lost while waiting: exit 125 with a clear message" eq "$rc:$(grep -c 'NOT run' "$T/out/fs2.err")" "125:1"
  mkdir -p "$T/badlib/Time"; echo 'die "broken HiRes\n";' > "$T/badlib/Time/HiRes.pm"
  PERL5LIB=$T/badlib "$H" /bin/sh -c "touch $M" 2> "$T/out/fs3.err"; rc=$?
  check failsafe "perl cannot load a module (broken PERL5LIB): exit 125 with the same message, not perl's 255" \
    eq "$rc:$(grep -c 'NOT run' "$T/out/fs3.err")" "125:1"
  mkdir -p "$T/badlib2"; echo 'die "broken strict\n";' > "$T/badlib2/strict.pm"
  PERL5LIB=$T/badlib2 "$H" /bin/sh -c "touch $M" 2> "$T/out/fs5.err"; rc=$?
  check failsafe "... also when strict.pm itself is broken" eq "$rc:$(grep -c 'NOT run' "$T/out/fs5.err")" "125:1"
  check failsafe "the command never ran in any of these cases" test ! -e "$M"
  check failsafe "nothing left behind" no_slots_left
  check failsafe "internal errors logged" le 1 "$(count_event internal-error)"
  "$H" /bin/sh -c "touch $M" 2>/dev/null
  check failsafe "control: the same command runs once the setup is sound" test -e "$M"
  # a module that probes an optional dependency and catches the failure itself (at load time)
  mkdir -p "$T/probelib/File"
  { echo 'BEGIN { eval { require Optional::Missing::Probe; 1 } }'
    cat "$(/usr/bin/perl -MFile::Basename -e 'print $INC{"File/Basename.pm"}')"; } > "$T/probelib/File/Basename.pm"
  PERL5LIB=$T/probelib "$H" /bin/sh -c "touch $M.probe" 2> "$T/out/fs4.err"; rc=$?
  check failsafe "a module that catches its own failed probe while loading does not stop heavy.sh (exit 0, command ran)" \
    eq "$rc:$(test -e "$M.probe" && echo ran)" "0:ran"
}

# ------------------------------------------------------------------ v1 / v2 interoperation

t_interop_v1_holds() {
  setup ia_v1_holds; setconf slots 1
  v1copy "$T/locks/heavy-v1.sh"              # exact v1 apart from LOCK
  HEAVY_SLOTS=1 "$T/locks/heavy-v1.sh" "$FJ" v1job 2 2> "$T/out/v1.err" & v=$!
  sleep 0.5
  "$H" --status > "$T/out/status"
  "$H" "$FJ" v2job 0.2 2>/dev/null
  wait $v; rc=$?
  check ia_v1_holds "v2 waited for the live v1 holder" fle "$(t_of end v1job)" "$(t_of start v2job)"
  check ia_v1_holds "--status shows the v1 holder and the v1 process" \
    eq "$(grep -Ec '^  slot-1 +v1 live|^  v1 processes: ' "$T/out/status")" 2
  check ia_v1_holds "v1 exited 0 and cleaned its own slot; v2 reclaimed nothing" eq "$rc:$(count_event reclaim)" "0:0"
  check ia_v1_holds "nothing left behind" no_slots_left
}

t_interop_v2_holds() {
  setup ia_v2_holds; setconf slots 1
  v1copy "$T/locks/heavy-v1.sh"              # exact v1, 20 s poll
  sed -e "s#^L=.*#L=$T/locks#" "$HERE/sample-load.sh" > "$T/sample-load.sh"
  chmod +x "$T/sample-load.sh"
  cd "$T/out" || return; "$H" "$FJ" v2job 3 2> "$T/out/v2.err" & w=$!; cd - > /dev/null
  sleep 0.5
  pid=$(cat "$T/locks/slot-1/pid"); cmd=$(cat "$T/locks/slot-1/cmd"); since=$(cat "$T/locks/slot-1/since")
  mode=$(stat -f %Lp "$T/locks/slot-1")
  "$T/sample-load.sh" > "$T/out/sample" & s=$!
  sleep 0.5; kill $(pgrep -P $s) $s 2>/dev/null; wait $s 2>/dev/null
  HEAVY_SLOTS=1 "$T/locks/heavy-v1.sh" "$FJ" v1job 0.2 2> "$T/out/v1.err" & v=$!
  wait $w; wait $v; rc=$?
  check ia_v2_holds "slot-1/pid is the live v2 wrapper's pid" eq "$pid" "$w"
  check ia_v2_holds "slot-1/cmd is '\$PWD: argv' as v1 writes it" eq "$cmd" "$T/out: $FJ v2job 3"
  check ia_v2_holds "slot-1/since is v1's date -u +%FT%TZ" python3 -I -c "import re,sys; sys.exit(not re.fullmatch(r'\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ', '$since'))"
  check ia_v2_holds "slot-1 is mode 0555 (v1's rm -rf cannot remove it)" eq "$mode" 555
  check ia_v2_holds "sample-load.sh reads the v2 slot" grep -qF "$(printf '\t1\t slot-1=[%s]' "$T/out: $FJ v2job 3")" "$T/out/sample"
  check ia_v2_holds "unmodified v1 waiter (20 s poll) waited for the v2 job" fle "$(t_of end v2job)" "$(t_of start v1job)"
  check ia_v2_holds "v1 waiter then ran (exit 0, its own acquired line)" eq "$rc:$(grep -c '^heavy.sh: slot 1 acquired' "$T/out/v1.err")" "0:1"
  check ia_v2_holds "v1 never tried to delete the live v2 directory" eq "$(grep -c '^rm:' "$T/out/v1.err")" 0
  check ia_v2_holds "nothing left behind" no_slots_left
}

t_interop_mixed() {
  setup ia_mixed; setconf slots 2
  v1copy "$T/locks/heavy-v1.sh" 0.2
  for i in $(seq 1 12); do
    d=$(awk -v i=$i 'BEGIN { srand(i); printf "%.2f", 0.2 + rand() * 0.3 }')
    HEAVY_SLOTS=2 "$T/locks/heavy-v1.sh" "$FJ" a$i $d 2>> "$T/out/v1.err" &
    "$H" "$FJ" b$i $d 2>/dev/null &
    sleep 0.05
  done
  # kill -9 the v2 wrappers holding slots, three times (their jobs keep running)
  killed=0
  for round in 1 2 3; do
    sleep 0.7
    for d in "$T"/locks/slot-*; do
      [ -f "$d/lease" ] || continue
      p=$(cat "$d/pid" 2>/dev/null)
      case "$(ps -o command= -p "$p" 2>/dev/null)" in *"heavy.sh $FJ"*) kill -9 "$p" 2>/dev/null && killed=$((killed+1));; esac
    done
  done
  wait 2>/dev/null
  wait_until 20 all_ended; sleep 1.5
  check ia_mixed "v1 and v2 together never exceed 2 jobs ($killed v2 wrappers killed)" le "$(max_overlap)" 2
  check ia_mixed "all 24 jobs ran to the end" eq "$(grep -c ^end "$FJ_OUT")" 24
  check ia_mixed "nothing left behind (guardians cleaned up)" no_slots_left
  echo "     note: v1 waiters printed $(grep -c '^rm:' "$T/out/v1.err") rm errors on 0555 v2 directories"
}

t_interop_kill_wrapper() {
  setup ia_kill; setconf slots 1
  v1copy "$T/locks/heavy-v1.sh" 0.2
  "$H" "$FJ" v2long 3 2>/dev/null & w=$!
  sleep 0.3
  HEAVY_SLOTS=1 "$T/locks/heavy-v1.sh" "$FJ" v1job 0.2 2> "$T/out/v1.err" & v=$!
  sleep 0.5; kill -9 $w
  sleep 1; rp=$(cat "$T/locks/slot-1/pid" 2>/dev/null); rcmd=$(ps -o command= -p "$rp" 2>/dev/null)
  wait $v; rc=$?
  check ia_kill "polling v1 waiter did not take the slot of the orphaned v2 job" fle "$(t_of end v2long)" "$(t_of start v1job)"
  check ia_kill "v1 waiter ran within 1.5 s after the job ended" fle "$(/usr/bin/perl -e "print $(t_of start v1job) - $(t_of end v2long)")" 1.5
  check ia_kill "slot-1/pid was repaired to the guardian's pid" eq "${rcmd%% *}" "heavy-guard"
  check ia_kill "with no other v2 process around, the guardian itself removed the slot" \
    eq "$(events | grep -c '"by":"guardian".*"event":"reclaim"')" 1
  check ia_kill "v1 exit 0" eq "$rc" 0
  check ia_kill "nothing left behind" no_slots_left
  check ia_kill "no v1 rm attempt on the 0555 directory (the guardian saw the wrapper die at once)" eq "$(grep -c '^rm:' "$T/out/v1.err")" 0
}

t_interop_dead_v1_left() {
  setup ia_left; setconf slots 2
  v1copy "$T/locks/heavy-v1.sh" 1
  "$H" "$FJ" holder 3 2>/dev/null & sleep 0.3
  HEAVY_SLOTS=1 "$T/locks/heavy-v1.sh" "$FJ" v1job 0.5 2> "$T/out/v1.err" & v=$!
  sleep 0.3
  sh -c 'exit 0' & d=$!; wait $d
  mkdir "$T/locks/slot-2"; echo $d > "$T/locks/slot-2/pid"; echo "dead v1 holder" > "$T/locks/slot-2/cmd"
  "$H" "$FJ" w 0.5 2>/dev/null
  wait
  check ia_left "dead v1 slot-2 left to v1 while a v1 waiter existed (w did not run beside the holder)" \
    fle "$(t_of end holder)" "$(/usr/bin/perl -e "print $(t_of start w) + 0.05")"
  check ia_left "no slot-2 reclaim by v2 while the v1 waiter waited" python3 -I -c "
import json, glob, sys
iv = {}
for l in open('$FJ_OUT'):
    k, n, t = l.split(); iv.setdefault(n, {})[k] = float(t)
import datetime as dt
bad = []
for f in glob.glob('$T/locks/log/*.jsonl'):
    for l in open(f):
        e = json.loads(l)
        if e['event'] == 'reclaim' and e.get('slot') == '2':
            t = dt.datetime.fromisoformat(e['ts'].replace('Z', '+00:00')).timestamp()
            if t < iv['v1job']['start'] - 0.5: bad.append(e)
sys.exit(1 if bad else 0)"
  "$H" --reclaim > /dev/null
  check ia_left "once no v1 waiter remains, --reclaim removes the dead v1 directory" no_slots_left
}

t_interop_dead_v1_reclaimed() {
  setup ia_reclaim; setconf slots 1
  sh -c 'exit 0' & d=$!; wait $d
  mkdir "$T/locks/slot-1"; echo $d > "$T/locks/slot-1/pid"; echo "dead v1 holder" > "$T/locks/slot-1/cmd"
  t0=$(now); "$H" "$FJ" after 0.1 2>/dev/null; t1=$(now)
  check ia_reclaim "dead v1 directory without v1 processes is reclaimed at once" fle "$(/usr/bin/perl -e "print $t1 - $t0")" 1
  check ia_reclaim "reclaim logged with kind v1 and the dead holder's cmd" has_event reclaim cmd "dead v1 holder"
}

t_interop_starting() {
  setup ia_starting "v1_starting_grace_seconds = 1"; setconf slots 1
  v1copy "$T/locks/heavy-v1.sh" 0.2
  mkdir "$T/locks/slot-1"                         # v1 between mkdir and writing its pid
  HEAVY_SLOTS=1 "$T/locks/heavy-v1.sh" "$FJ" never 0.1 2>/dev/null & v=$!
  "$H" "$FJ" after 0.1 2>/dev/null & a=$!
  sleep 2
  n1=$(grep -c '^start after' "$FJ_OUT")
  kill $v; wait $v 2>/dev/null
  wait $a
  check ia_starting "pid-less slot directory kept while a v1 process exists" eq "$n1" 0
  check ia_starting "reclaimed once no v1 process is left (after the grace)" eq "$(grep -c '^end after' "$FJ_OUT")" 1
}

t_deploy() {
  setup deploy; setconf slots 1
  v1copy "$T/locks/.heavy.sh.v1" 0.3
  cp "$T/locks/heavy.sh" "$T/locks/.heavy.sh.v2"
  mv -f "$T/locks/.heavy.sh.v1" "$T/locks/heavy.sh"                # v1 is "live"
  HEAVY_SLOTS=1 "$T/locks/heavy.sh" "$FJ" v1hold 2 2>/dev/null & v1=$!
  sleep 0.3
  HEAVY_SLOTS=1 "$T/locks/heavy.sh" "$FJ" v1wait 0.3 2>/dev/null & v2=$!
  sleep 0.3
  check deploy "v1 holds slot-1 before the switch" test -f "$T/locks/slot-1/pid"
  ln "$T/locks/heavy.sh" "$T/locks/heavy-v1.sh"                   # rollback copy, same inode
  mv -f "$T/locks/.heavy.sh.v2" "$T/locks/heavy.sh"              # atomic switch
  "$H" --status > "$T/out/status"
  for n in c d; do "$T/locks/heavy.sh" "$FJ" v2$n 0.3 2>/dev/null & done
  wait $v1; r1=$?; wait $v2; r2=$?; wait
  check deploy "running v1 holder and v1 waiter finished normally after the switch" eq "$r1:$r2" "0:0"
  check deploy "v2 recognised both v1 instances (same path, old inode)" grep -q "^  v1 processes: .*(waiting: $v2)" "$T/out/status"
  check deploy "v1 holder, v1 waiter and two v2 jobs: never more than 1 at once" le "$(max_overlap)" 1
  check deploy "all four ran" eq "$(grep -c ^end "$FJ_OUT")" 4
  check deploy "nothing left behind" no_slots_left
}

t_interop_v1_fair() {
  # Time scaled 1:10 with the real 4:1 poll ratio (v1 20 s -> 2 s, v2 5 s -> 0.5 s), slots = 1:
  # holder H, then an unmodified v1 waiter W, then 6 v2 jobs. FIFO across versions: W first.
  setup ia_fair "poll_seconds = 0.5"; setconf slots 1
  v1copy "$T/locks/heavy-v1.sh" 2
  "$H" "$FJ" H 1 2>/dev/null & wait_until 5 enq_ge 1
  sleep 0.2
  HEAVY_SLOTS=1 "$T/locks/heavy-v1.sh" "$FJ" W 0.3 2>/dev/null &
  sleep 0.3
  for i in 1 2 3 4 5 6; do "$H" "$FJ" b$i 0.2 2>/dev/null & sleep 0.1; done
  wait
  before=$(awk -v w="$(t_of start W)" '$1 == "start" && $2 ~ /^b/ && $3 < w' "$FJ_OUT" | wc -l | tr -d ' ')
  check ia_fair "a v1 waiter that arrived before 6 v2 jobs ran before all of them (was 6-8 of 8 in review)" eq "$before" 0
  check ia_fair "the v2 head logged its deferral to the v1 waiter" has_event defer reason v1-waiter
  check ia_fair "never more than 1 job at once" le "$(max_overlap)" 1
  # The deferral is bounded, skips stopped v1 waiters and never applies to --front.
  # A v1 waiter with HEAVY_SLOTS=1 waits for slot-1 (held); slot-2 is free but useless to it.
  setup ia_fair2 "v1_defer_seconds = 1.5" "v1_cache_seconds = 0"; setconf slots 2
  v1copy "$T/locks/heavy-v1.sh" 0.3
  "$H" "$FJ" hold 30 2>/dev/null & wait_until 5 slot_exists 1
  HEAVY_SLOTS=1 "$T/locks/heavy-v1.sh" "$FJ" v1w 0.1 2>/dev/null & v=$!
  sleep 0.5
  "$H" --front "$FJ" f 0.1 2>/dev/null
  "$H" "$FJ" x 0.1 2>/dev/null
  kill -STOP $v
  "$H" "$FJ" y 0.1 2>/dev/null
  kill -CONT $v
  jp=$(job_pid hold); kill $(pgrep -P "$jp") "$jp" 2>/dev/null
  wait
  lf=$(lease_of f); lx=$(lease_of x); ly=$(lease_of y)
  check ia_fair "--front does not wait for v1 waiters" eq "$(events | grep "\"lease\":\"$lf\"" | grep -c '"reason":"v1-waiter"')" 0
  wx=$(event_field admit "$lx" waited)
  check ia_fair "a later v2 job left the free slot to the older v1 waiter for v1_defer_seconds (1.5 s), not longer" \
    bash -c "/usr/bin/perl -e 'exit !(\$ARGV[0] >= 1.5 && \$ARGV[0] < 3.5)' '$wx'"
  check ia_fair "... logged v1-defer-expired with the waiter's pid" eq "$(event_field v1-defer-expired "$lx" v1_waiters)" "[$v]"
  check ia_fair "a stopped v1 waiter is not waited for" eq "$(events | grep "\"lease\":\"$ly\"" | grep -c '"reason":"v1-waiter"')" 0
  check ia_fair "the v1 waiter ran once slot-1 was free; nothing left behind" eq "$(started v1w):$(ls -d "$T"/locks/slot-* 2>/dev/null | wc -l | tr -d ' ')" "1:0"
}

t_v1_detect() {
  setup v1_detect; setconf slots 1
  v1copy "$T/locks/heavy-v1.sh" 0.2
  /bin/bash -ec "$H $FJ ph 2; true" 2>/dev/null & p=$!
  wait_until 5 slot_exists 1; sleep 0.2
  HEAVY_SLOTS=1 /bin/bash -x "$T/locks/heavy-v1.sh" "$FJ" v1x 0.1 2>/dev/null & v=$!
  sleep 0.5
  "$H" --status --json > "$T/out/status.json"
  wait
  check v1_detect "a 'bash -ec \"<locks>/heavy.sh ...; ...\"' parent of a v2 call is not taken for a v1 instance" python3 -I -c "
import json, sys
s = json.load(open('$T/out/status.json')); sys.exit($p in s['v1_processes'])"
  check v1_detect "'bash -x <locks>/heavy-v1.sh ...' is a v1 waiter" python3 -I -c "
import json, sys
s = json.load(open('$T/out/status.json')); sys.exit(not ($v in s['v1_waiters']))"
}

t_reboot() {
  setup reboot "v1_cache_seconds = 0"
  L=$T/locks; mkdir -p "$L/queue" "$L/leases/L000000005" "$L/state"
  sh -c 'exit 0' & d=$!; wait $d
  mkdir "$L/slot-1"; for f in lease:L000000005 pid:99999 cmd:x since:2026-10-27T00:00:00Z; do echo "${f#*:}" > "$L/slot-1/${f%%:*}"; done
  chmod 0555 "$L/slot-1"; : > "$L/leases/L000000005.lock"
  mkdir "$L/slot-s1"; echo L000000006 > "$L/slot-s1/lease"; echo 99998 > "$L/slot-s1/pid"; chmod 0555 "$L/slot-s1"
  mkdir "$L/slot-2"; echo $d > "$L/slot-2/pid"; echo "v1 dead" > "$L/slot-2/cmd"
  mkdir "$L/slot-3"; touch -t 202610270000 "$L/slot-3"
  echo '{"seq":7,"rank":1}' > "$L/queue/000000007"; echo 7 > "$L/seq"
  "$H" --need 3 "$FJ" after 0.1 2>/dev/null; rc=$?
  check reboot "stale state of every kind (dead v2 leases, dead v1 pid, old pid-less dir, ticket) reclaimed by one call" \
    eq "$rc:$(started after):$(count_event reclaim):$(count_event reclaim-ticket)" "0:1:4:1"
  check reboot "nothing left (slots, tickets, leases)" bash -c "[ -z \"\$(ls -d $L/slot-* $L/queue/* $L/leases/* 2>/dev/null)\" ]"
  mkdir "$L/slot-1"; echo 1 > "$L/slot-1/pid"; echo "v1 before reboot" > "$L/slot-1/cmd"
  sleep 30 & s=$!
  mkdir "$L/slot-2"; echo $s > "$L/slot-2/pid"; echo "v1 before reboot, pid reused" > "$L/slot-2/cmd"; touch -t 202610270000 "$L/slot-2"
  "$H" --status > "$T/out/status"
  check reboot "a v1 directory whose pid is another user's process (pid 1) is dead, as v1's kill -0 judges it" \
    grep -Eq '^  slot-1 +v1 dead ' "$T/out/status"
  check reboot "a v1 directory whose live pid is no v1 process (pid reused) is dead" grep -Eq '^  slot-2 +v1 dead \(pid-not-v1\)' "$T/out/status"
  "$H" --need 3 "$FJ" again 0.1 2>/dev/null; rc=$?
  kill $s; wait $s 2>/dev/null
  check reboot "both reclaimed at once and a --need 3 job ran" eq "$rc:$(started again)" "0:1"
  check reboot "the reclaim says why (pid-not-v1)" has_event reclaim why pid-not-v1
}

# ------------------------------------------------------------------ paths, priority, memory, lease API

t_paths() {
  setup paths; setconf slots 1
  ln -s "$T/locks" "$T/alias"                     # like ~/Documents/Repository -> /Volumes/Repository
  "$T/alias/heavy.sh" "$FJ" viaalias 2 2>/dev/null & a=$!
  sleep 0.3
  "$T/locks/heavy.sh" "$FJ" viareal 0.3 2>/dev/null & b=$!
  "$T/locks/heavy.sh" --front --low --tag t1 "$FJ" withopts 0.3 2>/dev/null & c=$!
  # pgrep may not list a process until it has finished starting: wait for its ticket
  wait_until 10 eval "events | grep -q '\"tag\":\"t1\"'"
  pg1=$(pgrep -f "heavy.sh $FJ viaalias 2" | tr '\n' ' ')
  pg2=$(pgrep -f "heavy.sh --front --low --tag t1 $FJ withopts 0.3" | tr '\n' ' ')
  argv_c=$(ps -o command= -p $c)
  wait
  check paths "both path spellings share the same slots" le "$(max_overlap)" 1
  check paths "pgrep -f 'heavy.sh <command>' finds exactly the wrapper" eq "$pg1" "$a "
  check paths "with options, pgrep -f 'heavy.sh <what was typed>' finds exactly the wrapper" eq "$pg2" "$c "
  check paths "the wrapper's argv is '/usr/bin/perl .../heavy.sh <args as typed>'" eq "$argv_c" "/usr/bin/perl $T/locks/heavy.sh --front --low --tag t1 $FJ withopts 0.3"
  check paths "options still took effect (front, low, tag)" eq "$(events | grep '"event":"enqueue"' | grep -c '"front":true,.*"prio":"low","tag":"t1"')" 1
  cd "$T/alias" || return; "$T/alias/heavy.sh" /bin/sh -c "cat $T/locks/slot-1/cmd" > "$T/out/cmd" 2>/dev/null; cd - > /dev/null
  check paths "slot cmd keeps the caller's logical \$PWD (the symlinked spelling)" grep -q "^$T/alias: /bin/sh -c cat" "$T/out/cmd"
  /bin/bash "$H" /bin/sh -c 'exit 4' 2>/dev/null; r1=$?
  /bin/sh "$T/alias/heavy.sh" --tag viash /bin/sh -c 'exit 5' 2>/dev/null; r2=$?
  check paths "'bash heavy.sh' and 'sh heavy.sh' also work (the eval line execs perl)" eq "$r1:$r2" "4:5"
  v1copy "$T/locks/heavy-v1.sh" 0.2
  "$T/alias/heavy.sh" "$FJ" hold 1 2>/dev/null & sleep 0.3
  HEAVY_SLOTS=1 "$T/alias/heavy-v1.sh" "$FJ" v1alias 0.1 2>/dev/null & v=$!
  sleep 0.3
  "$H" --status --json > "$T/out/status.json"
  wait
  check paths "v1 started through the symlinked path is recognised as a v1 waiter" python3 -I -c "
import json, sys
s = json.load(open('$T/out/status.json')); sys.exit(not ($v in s['v1_waiters']))"
}

t_low() {
  setup low
  cat > "$T/stub/taskpolicy" <<EOF
#!/bin/sh
echo "\$*" >> "$T/out/taskpolicy.calls"
exec /usr/sbin/taskpolicy "\$@"
EOF
  chmod +x "$T/stub/taskpolicy"; setconf taskpolicy "$T/stub/taskpolicy"
  grep '^auto_low' "$TOP/heavy.conf" >> "$T/locks/heavy.conf"     # the shipped regexes
  for n in cargo charon aeneas; do printf '#!/bin/sh\nps -o pri= -p $$\n' > "$T/bin/$n"; chmod +x "$T/bin/$n"; done
  : > "$T/out/taskpolicy.calls"
  run() { "$H" "$@" 2>/dev/null | tr -d ' '; }
  p_norm=$(run /bin/sh -c 'ps -o pri= -p $$')
  p_low=$(run --low /bin/sh -c 'ps -o pri= -p $$')
  run "$T/bin/cargo" xtask formal run --target interval-arithmetic > /dev/null
  run "$T/bin/cargo" run -p xtask -- formal run --target=prime-field > /dev/null
  run "$T/bin/cargo" xtask formal run > /dev/null
  run "$T/bin/cargo" xtask check --slow > /dev/null
  run "$T/bin/charon" --dest-file x.llbc > /dev/null
  run "$T/bin/aeneas" -backend lean x.llbc > /dev/null
  HEAVY_PRIO=normal "$H" "$T/bin/cargo" xtask formal run --target x > /dev/null 2>&1
  run --normal "$T/bin/charon" > /dev/null
  run "$T/bin/cargo" build -p charon > /dev/null           # a build that names charon: not an extraction
  run /usr/bin/env RUST_LOG=info "$T/bin/charon" x.rs > /dev/null
  printf '%s\n' "-c utility -- /bin/sh -c ps -o pri= -p \$\$" \
    "-c utility -- $T/bin/cargo xtask formal run --target interval-arithmetic" \
    "-c utility -- $T/bin/cargo run -p xtask -- formal run --target=prime-field" \
    "-c utility -- $T/bin/charon --dest-file x.llbc" \
    "-c utility -- $T/bin/aeneas -backend lean x.llbc" \
    "-c utility -- /usr/bin/env RUST_LOG=info $T/bin/charon x.rs" > "$T/out/expected"
  check low "taskpolicy invoked exactly as '-c utility -- <argv>' for --low and auto_low matches only (charon/aeneas as the command)" \
    diff "$T/out/expected" "$T/out/taskpolicy.calls"
  check low "the clamped job really runs at a lower priority (pri $p_low < $p_norm)" test "$p_low" -lt "$p_norm"
  check low "prio recorded in admit events (6 low, 6 normal)" \
    eq "$(events | grep '"event":"admit"' | grep -c '"prio":"low"'):$(events | grep '"event":"admit"' | grep -c '"prio":"normal"')" "6:6"
  setconf taskpolicy /usr/sbin/taskpolicy
  p_real=$(run --low /bin/sh -c 'ps -o pri= -p $$')
  check low "real /usr/sbin/taskpolicy from heavy.conf: same lower priority" eq "$p_real" "$p_low"
}

t_memory() {
  setup memory
  mem 2 100 0
  "$H" "$FJ" first 6 2>/dev/null & sleep 0.5
  check memory "first lease admitted under pressure 2 (nothing else held)" grep -q '^start first' "$FJ_OUT"
  "$H" "$FJ" second 0.1 2>/dev/null & sleep 1
  check memory "second deferred while pressure = 2" eq "$(grep -c '^start second' "$FJ_OUT")" 0
  check memory "deferral logged with reason pressure" has_event defer reason pressure
  mem 1 50000 0; sleep 1
  check memory "still deferred while swap used is 50000 MiB (> 40960)" eq "$(grep -c '^start second' "$FJ_OUT")" 0
  check memory "deferral logged with reason swap-used" has_event defer reason swap-used
  mem 1 100 5000; sleep 1.5
  check memory "still deferred while swap-outs run at 5000 pages/s (> 2000)" eq "$(grep -c '^start second' "$FJ_OUT")" 0
  check memory "deferral logged with reason swap-rate" has_event defer reason swap-rate
  mem 1 100 0
  wait_until 3 grep -q '^start second' "$FJ_OUT"
  check memory "second admitted once memory recovered, while the first still ran" eq "$(max_overlap)" 2
  check memory "admit event carries reason ok and the sample" eq "$(admit_field second memory)" '"ok"'
  check memory "sysctl stub called as '-n kern.memorystatus_vm_pressure_level vm.swapusage'" \
    eq "$(sort -u "$T/out/sysctl.calls")" "-n kern.memorystatus_vm_pressure_level vm.swapusage"
  wait
  mem none 0 0
  "$H" "$FJ" p1 1 2>/dev/null & sleep 0.3
  "$H" "$FJ" p2 0.2 2>/dev/null; wait
  check memory "failed probe admits (v1 behaviour, logged as probe-failed)" eq "$(admit_field p2 memory)" '"probe-failed"'
}

t_lease_api() {
  setup lease
  "$H" /bin/sh -c 'echo "$HEAVY_LEASE $HEAVY_SLOTS_HELD"; [ -d "$HEAVY_LEASE_DIR" ] && echo dir' > "$T/out/env" 2>/dev/null
  check lease "job sees HEAVY_LEASE, HEAVY_SLOTS_HELD=1 and HEAVY_LEASE_DIR" eq "$(tr '\n' ' ' < "$T/out/env")" "L000000001 1 dir "
  "$H" --want 1 > /dev/null 2>&1; rc=$?
  check lease "--want outside a lease exits 125" eq "$rc" 125
  cat > "$T/worker.sh" <<WEOF
#!/bin/sh
g=\$("$H" --want 2 --wait 8); echo "granted \$g" > "$T/out/g1"
ls -d "$T"/locks/slot-* | wc -l | tr -d ' ' > "$T/out/n1"
ls "$T"/locks/slot-*/extra 2>/dev/null | wc -l | tr -d ' ' > "$T/out/x1"
while [ ! -s "$T/out/queued" ]; do sleep 0.1; done; sleep 1
cat "\$HEAVY_LEASE_DIR/granted" > "$T/out/g2"
grep -c . "$FJ_OUT" > "$T/out/before-shrink"
"$H" --want 0 > /dev/null; sleep 1.5
grep -c '^end waiter' "$FJ_OUT" > "$T/out/after-shrink"
WEOF
  chmod +x "$T/worker.sh"
  "$H" "$T/worker.sh" 2>/dev/null & w=$!
  wait_until 10 test -s "$T/out/g1"
  "$H" "$FJ" waiter 0.1 2>/dev/null & q=$!
  sleep 0.5; echo yes > "$T/out/queued"
  wait $w; wait $q
  check lease "two extra slots granted while nobody waits" eq "$(cat "$T/out/g1")" "granted 2"
  check lease "three slot directories while grown" eq "$(cat "$T/out/n1")" 3
  check lease "the two extra ones (only they) are marked by an extra file" eq "$(cat "$T/out/x1")" 2
  check lease "offer withdrawn while another job waits" eq "$(cat "$T/out/g2")" 0
  check lease "the waiter stayed blocked while the extras were held" eq "$(cat "$T/out/before-shrink")" 0
  check lease "the waiter ran once the extras were returned" eq "$(cat "$T/out/after-shrink")" 1
  mem 2 100 0
  "$H" /bin/sh -c "\"$H\" --want 1 --wait 1.5 > $T/out/g3" 2>/dev/null
  check lease "grow refused under memory pressure (granted 0)" eq "$(cat "$T/out/g3")" 0
  check lease "nothing left behind" no_slots_left
  # kill -9 of the wrapper while extras are held: the guardian withdraws the
  # offer and returns the extras as the job lowers want
  setup lease_orphan
  cat > "$T/job.sh" <<EOF
#!/bin/sh
"$H" --want 2 --wait 6 > "$T/out/g1"
echo ready > "$T/out/ready"
while [ ! -e "$T/out/go" ]; do sleep 0.1; done
cat "\$HEAVY_LEASE_DIR/granted" > "$T/out/g2"
"$H" --want 0 > /dev/null; sleep 1.5
grep -lx "\$HEAVY_LEASE" "$T"/locks/slot-*/lease | wc -l | tr -d ' ' > "$T/out/n2"
EOF
  chmod +x "$T/job.sh"
  "$H" "$T/job.sh" 2>/dev/null & w=$!
  wait_until 10 test -e "$T/out/ready"
  { kill -9 $w; wait $w; } 2>/dev/null
  "$H" "$FJ" waiter 0.1 2>/dev/null & q=$!
  sleep 1; touch "$T/out/go"
  wait $q
  wait_until 10 test -s "$T/out/n2"
  check lease "after kill -9 of the wrapper (granted was $(cat "$T/out/g1")), the guardian withdrew the offer: the job reads granted 0" \
    eq "$(cat "$T/out/g2")" 0
  check lease "the guardian returned the extras when the job lowered want (1 slot left to the lease while it ran)" eq "$(cat "$T/out/n2")" 1
  check lease "the waiter ran beside the orphaned job; shrink logged by the guardian" \
    eq "$(started waiter):$(events | grep '"event":"shrink"' | grep -c '"by":"guardian"')" "1:2"
  wait_until 10 eval "no_slots_left > /dev/null"
  check lease "nothing left behind once the orphaned job ended" no_slots_left
  # extras are marked by a file, not by the command text: a job whose argv ends in
  # "(extra)" keeps its only slot after kill -9 of its wrapper
  setup lease_suffix; setconf slots 1
  "$H" "$FJ" victim 2 '(extra)' 2>/dev/null & w=$!
  wait_until 5 grep -q '^start victim' "$FJ_OUT"
  { kill -9 $w; wait $w; } 2>/dev/null
  sleep 0.8
  "$H" "$FJ" next 0.1 2>/dev/null
  check lease "a job whose argv ends in '(extra)' keeps its slot after kill -9 of its wrapper (no overlap, no shrink)" \
    eq "$(max_overlap):$(count_event shrink)" "1:0"
}

t_jobctl() {
  # Ctrl-Z (TSTP) of a waiter while it holds state.lock: the signal waits until the lock
  # is released, so the other instances (here --reclaim) are not frozen. jobctl.pl puts
  # the waiter in a process group of its own inside a session, as a shell with job
  # control would (without a terminal, TSTP to an orphaned group is discarded).
  slow_probe() {   # the first memory probe of the job "slowjob" takes 2 s (inside state.lock)
    cat > "$T/stub/sysctl" <<EOF
#!/bin/sh
. "$T/mem.env"
case "\$(ps -o command= -p \$PPID)" in
  *slowjob*) [ -e "$T/out/in-sysctl" ] || { touch "$T/out/in-sysctl"; sleep 2; } ;;
esac
echo "\$PRESSURE"
echo "total = 5120.00M  used = \${SWAP_USED}.00M  free = 100.00M  (encrypted)"
EOF
  }
  setup jobctl; setconf slots 2; slow_probe
  "$H" "$FJ" h1 30 2>/dev/null & h=$!
  wait_until 5 slot_exists 1
  "$HERE/jobctl.pl" "$T/out/w.pid" "$H" "$FJ" slowjob 0.1 2>/dev/null & l=$!
  wait_until 5 test -e "$T/out/in-sysctl"      # the waiter is in its memory probe, inside state.lock
  wp=$(cat "$T/out/w.pid")
  kill -TSTP "$wp"
  wait_until 6 eval '[ "$(ps -o state= -p "$wp" | cut -c1)" = T ]'
  st=$(ps -o state= -p "$wp" | cut -c1)
  lk=$(/usr/bin/perl -MFcntl=:flock -e 'open my $f, ">>", $ARGV[0] or exit 2; print flock($f, LOCK_EX | LOCK_NB) ? "free" : "held"' "$T/locks/state.lock")
  t0=$(now); /usr/bin/perl -e 'alarm shift; exec @ARGV' 8 "$H" --reclaim > /dev/null; rr=$?; t1=$(now)
  kill -CONT "$wp"; wait $l; rc=$?
  kill $(pgrep -P "$(job_pid h1)") "$(job_pid h1)" 2>/dev/null; wait $h 2>/dev/null
  check jobctl "TSTP to a waiter inside state.lock: it stops (state $st) only after releasing the lock ($lk)" eq "$st:$lk" "T:free"
  check jobctl "... so other instances go on: --reclaim took the lock while it was stopped (rc $rr)" \
    fle "$(/usr/bin/perl -e "print $rr == 0 ? $t1 - $t0 : 99")" 2
  check jobctl "after SIGCONT the stopped waiter ran its job (exit 0)" eq "$rc:$(started slowjob)" "0:1"

  # kill -STOP (cannot be blocked) of a waiter inside state.lock: the wrapper of a job that
  # ends meanwhile waits at most 5 s for the lock, then removes its own slot without it and
  # returns; a v1 waiter takes that slot; the stopped waiter runs after SIGCONT
  setup jobctl_stop; setconf slots 2; slow_probe
  v1copy "$T/locks/heavy-v1.sh" 0.3
  "$H" "$FJ" h1 30 2>/dev/null & h=$!
  wait_until 5 slot_exists 1
  "$H" "$FJ" slowjob 0.1 2>/dev/null & l=$!
  wait_until 5 test -e "$T/out/in-sysctl"      # the waiter is in its memory probe, inside state.lock
  kill -STOP $l
  lk=$(/usr/bin/perl -MFcntl=:flock -e 'open my $f, ">>", $ARGV[0] or exit 2; print flock($f, LOCK_EX | LOCK_NB) ? "free" : "held"' "$T/locks/state.lock")
  HEAVY_SLOTS=2 "$T/locks/heavy-v1.sh" "$FJ" v1h 30 2>/dev/null & vh=$!     # v1 needs no state.lock
  wait_until 5 slot_exists 2
  HEAVY_SLOTS=2 "$T/locks/heavy-v1.sh" "$FJ" v1w 0.1 2>/dev/null & vw=$!
  sleep 0.5
  j=$(job_pid h1); c=$(pgrep -P "$j")
  t0=$(now); kill -TERM "$j" $c; echo "end h1 $t0" >> "$FJ_OUT"
  wait_until 9 eval "! kill -0 $h 2>/dev/null"; t1=$(now)
  if kill -0 $h 2>/dev/null; then rh=still-waiting; else wait $h; rh=$?; fi
  wait_until 3 grep -q '^end v1w' "$FJ_OUT"
  check jobctl "kill -STOP inside state.lock ($lk): the ended job's wrapper returned its status ($rh) after the 5 s bound" \
    eq "$lk:$rh:$(/usr/bin/perl -e "print $t1 - $t0 >= 4.9 && $t1 - $t0 < 7 ? 'bounded' : $t1 - $t0")" "held:143:bounded"
  check jobctl "... it logged state-lock-stuck; the v1 waiter took the freed slot while the waiter was still stopped" \
    eq "$(count_event state-lock-stuck):$(started v1w):$(ps -o state= -p $l | cut -c1)" "1:1:T"
  kill -CONT $l
  j=$(job_pid v1h); c=$(pgrep -P "$j")
  kill -TERM "$j" $c; echo "end v1h $(now)" >> "$FJ_OUT"; wait $vh $vw
  wait $l; rc=$?
  check jobctl "... after SIGCONT the stopped waiter ran its job; never more than 2 jobs at once" \
    eq "$rc:$(started slowjob):$(max_overlap)" "0:1:2"
  wait_until 3 eval "no_slots_left > /dev/null"
  check jobctl "... nothing left behind" eq "$(no_slots_left && echo clean):$(ls "$T/locks/queue" "$T/locks/leases" 2>/dev/null | grep -c L)" "clean:0"
}

t_status() {
  setup status
  "$H" "$FJ" doomed 30 2>/dev/null & w=$!
  sleep 0.6
  jp=$(job_pid doomed); kids=$(pgrep -P "$jp"); g=$(guard_pid L000000001)
  kill -9 $w $g $jp $kids 2>/dev/null; wait $w 2>/dev/null
  sleep 0.3
  "$H" --status > "$T/out/s1"
  check status "--status shows the dead holder" grep -Eq '^  slot-1 +v2 dead +L000000001' "$T/out/s1"
  check status "--status is read-only (directory still there, nothing logged as reclaim)" \
    eq "$(test -d "$T/locks/slot-1" && echo yes):$(count_event reclaim)" "yes:0"
  check status "--status --json is valid JSON" bash -c "\"$H\" --status --json | python3 -I -c 'import json, sys; json.load(sys.stdin)'"
  "$H" --reclaim > /dev/null
  check status "--reclaim removes it and logs the reclaim" eq "$(test -d "$T/locks/slot-1" && echo yes):$(count_event reclaim)" ":1"
  check status "--check prints the parsed policy" bash -c "\"$H\" --check | python3 -I -c 'import json, sys; c = json.load(sys.stdin); sys.exit(c[\"slots\"] != \"3\")'"
}

t_latency() {
  # the real probes (their cost is part of the latency), with limits this machine never
  # reaches: the test measures the decision, not the memory policy (t_memory does that)
  setup latency; setconf sysctl /usr/sbin/sysctl; setconf vm_stat /usr/bin/vm_stat
  setconf pressure_max 4; setconf swap_used_max_mib 99999999; setconf swapout_rate_max 99999999
  lat() { /usr/bin/perl -MTime::HiRes=time -e '$t = time; system(@ARGV); printf "%.3f\n", time - $t' "$@" 2>/dev/null; }
  worst() { sort -n | tail -1; }
  a=$(for i in 1 2 3 4 5 6 7 8; do lat "$H" /usr/bin/true; done | worst)
  "$H" "$FJ" bg 30 2>/dev/null & b=$!
  sleep 2.5     # the holder's first memory sample (at +1 s) is then >= 1 s old: a swap-out baseline
  c=$(for i in 1 2 3 4 5 6 7 8; do lat "$H" /usr/bin/true; done | worst)
  d=$(for i in 1 2 3 4 5 6 7 8; do lat "$H" --front --tag x /usr/bin/true; done | worst)
  rm -f "$T/locks/state/mem"
  e=$(lat "$H" --tag nobase /usr/bin/true)
  kill $(pgrep -P "$(job_pid bg)") $(job_pid bg) 2>/dev/null; wait $b 2>/dev/null
  echo "     wall time of 'heavy.sh true' (worst of 8; load $(sysctl -n vm.loadavg)): idle $a s; beside a holder $c s; with --front --tag $d s; no swap-out baseline $e s"
  waits=$(events | python3 -I -c '
import json, sys
ev = [json.loads(l) for l in sys.stdin]
nobase = {e["lease"] for e in ev if e["event"] == "enqueue" and e.get("tag") == "nobase"}
adm = [e for e in ev if e["event"] == "admit" and e["cmd"].endswith("/usr/bin/true")]
print(max(e["waited"] for e in adm if e["lease"] not in nobase), max(e["waited"] for e in adm if e["lease"] in nobase))')
  check latency "admission decision (enqueue -> admit) within 0.2 s for 24 runs with a free slot" fle "${waits% *}" 0.2
  check latency "without a swap-out baseline: one extra sample a second later (< 1.6 s)" fle "${waits#* }" 1.6
}

t_log_wellformed() {
  check log "every log line in every test root is JSON with ts, event, pid and v" bash -c "cat $BASE/*/locks/log/*.jsonl | python3 -I -c '
import json, sys
n = 0
for line in sys.stdin:
    e = json.loads(line); assert e[\"ts\"] and e[\"event\"] and e[\"pid\"] and e[\"v\"]; n += 1
print(\"     %d lines\" % n)'"
}

ALL="t_exit_codes t_bound t_fifo_multislot t_front t_short_lane t_short_rules t_backfill t_backfill_guard
t_backfill_chain t_backfill_edges t_conf_live t_need_shrink t_env_ignored
t_nested t_stalled t_jobctl
t_dead_wrapper t_kill_job t_orphans t_dead_waiter t_signals t_eintr t_lockwait t_failsafe
t_interop_v1_holds t_interop_v2_holds t_interop_mixed t_interop_kill_wrapper t_interop_dead_v1_left
t_interop_dead_v1_reclaimed t_interop_starting t_deploy t_upgrade t_backfill_upgrade t_interop_v1_fair t_v1_detect t_reboot
t_paths t_low t_memory t_lease_api t_status t_latency t_log_wellformed"
SUITE_T0=$(now)
for t in ${@:-$ALL}; do
  GROUP=$t; t0=$(now); $t; t1=$(now)
  printf '     (%s: %.1f s)\n' "$t" "$(/usr/bin/perl -e "print $t1 - $t0")"
done
printf 'passed %d, failed %d%s in %.0f s\n' "$PASS" "$FAIL" "${FAILED:+ ($FAILED )}" "$(/usr/bin/perl -e "print $(now) - $SUITE_T0")"
# Most checks measure timing; on a heavily loaded machine one can fail now and then.
[ -z "$FAILED_GROUPS" ] || echo "rerun the groups that failed: $0$FAILED_GROUPS"
[ "$FAIL" -eq 0 ]
