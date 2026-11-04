#!/bin/bash
# Added latency of heavy.sh v2 per acquisition, with the real probes
# (sysctl, vm_stat, ps, taskpolicy) and a private lock root under
# tests/run/bench/. The job is a perl one-liner that prints its start time.
#
# Phases per run (from the caller's clock, the job's clock and the event log):
#   startup  = enqueue event - invocation     (perl start, config)
#   decide   = admit event - enqueue event    (census, memory probes, slot directories)
#   launch   = job start - admit event        (guardian and job fork/exec, v1 stderr line)
#   release  = wrapper exit - job end         (reap, guardian stop, slot removal)
#   added    = wall time - job run time       (everything heavy.sh adds)
# A baseline of the same job run directly is printed for comparison.
#
# usage: bench_latency.sh [RUNS]        (default 20 per scenario)
# Run under the live lock (heavy.sh --short /bin/bash tests/bench_latency.sh);
# as in test_heavy.sh, the HEAVY_ variables of the outer lease are cleared.
set -u
for v in $(compgen -e | grep '^HEAVY_'); do unset "$v"; done
HERE=$(cd "$(dirname "$0")" && pwd)
TOP=$(cd "$HERE/.." && pwd)
N=${1:-20}
T=$HERE/run/bench
if [ -d "$T" ]; then chmod -R u+w "$T" 2>/dev/null; rm -rf "$T"; fi
mkdir -p "$T/locks" "$T/out"
export TMPDIR=$HERE/run/tmp; mkdir -p "$TMPDIR"
cp "$TOP/heavy.sh" "$TOP/heavy.conf" "$T/locks/"
H=$T/locks/heavy.sh
JOB='use Time::HiRes qw(time); printf "%.6f ", time; printf "%.6f\n", time'
RUNS=$T/out/runs.tsv
: > "$RUNS"

run() {   # run SCENARIO [heavy.sh options...]
  local scen=$1; shift
  /usr/bin/perl -MTime::HiRes=time -e '
    my ($scen, @cmd) = @ARGV;
    my $t0 = time;
    open my $p, "-|", @cmd or die;
    my $out = <$p>; close $p;
    my $t1 = time;
    my ($js, $je) = split " ", $out // "0 0";
    printf "%s\t%.6f\t%.6f\t%s\t%s\n", $scen, $t0, $t1, $js, $je;' "$scen" "$H" "$@" /usr/bin/perl -e "$JOB" 2>/dev/null >> "$RUNS"
}
direct() {
  /usr/bin/perl -MTime::HiRes=time -e '
    my $t0 = time; open my $p, "-|", @ARGV or die; my $out = <$p>; close $p; my $t1 = time;
    my ($js, $je) = split " ", $out;
    printf "direct\t%.6f\t%.6f\t%s\t%s\n", $t0, $t1, $js, $je;' /usr/bin/perl -e "$JOB" >> "$RUNS"
}

conf_set() { { grep -v "^$1 *=" "$T/locks/heavy.conf"; echo "$1 = $2"; } > "$T/locks/heavy.conf.new"; mv -f "$T/locks/heavy.conf.new" "$T/locks/heavy.conf"; }
# The probes run as shipped, but with limits the machine never reaches: the bench measures
# their cost, not a memory deferral (under real pressure the beside-holder runs would wait).
conf_set pressure_max 4; conf_set swap_used_max_mib 99999999; conf_set swapout_rate_max 99999999
echo "load before: $(sysctl -n vm.loadavg)  swap: $(sysctl -n vm.swapusage)  pressure level: $(sysctl -n kern.memorystatus_vm_pressure_level)"
for i in $(seq 1 "$N"); do direct; done
for i in $(seq 1 "$N"); do run idle; done
# one long holder: every later run takes the memory probes
"$H" /bin/sleep 600 2>/dev/null & bg=$!
sleep 1.5
for i in $(seq 1 "$N"); do run beside-holder; done
for i in $(seq 1 "$N"); do run options --front --tag bench; done
for i in $(seq 1 "$N"); do run low --low; done
# the shared v1 picture never valid: every admission runs ps(1) (worst case of a cache miss)
conf_set v1_cache_seconds 0
for i in $(seq 1 "$N"); do run v1-picture-ps; done
conf_set v1_cache_seconds 10
# a dead v1 directory left to a (fake) v1 waiter: every census runs ps(1); the
# waiter is older than every run, so v1_defer_seconds = 0 makes the deferral
# expire at once (the bench measures cost, not the deliberate wait)
conf_set v1_defer_seconds 0
printf '#!/bin/bash\nsleep 600\n' > "$T/locks/heavy-v1.sh"; chmod +x "$T/locks/heavy-v1.sh"
/bin/bash "$T/locks/heavy-v1.sh" & v1=$!
sh -c 'exit 0' & d=$!; wait $d
mkdir "$T/locks/slot-3"; echo "$d" > "$T/locks/slot-3/pid"
for i in $(seq 1 "$N"); do run v1-waiter-ps; done
kill $v1 $(pgrep -P $v1) 2>/dev/null; wait $v1 2>/dev/null
rm -rf "$T/locks/slot-3"
conf_set v1_defer_seconds 25
for i in $(seq 1 5); do rm -f "$T/locks/state/mem"; run no-baseline; done
kill $(pgrep -P $bg) 2>/dev/null; wait $bg 2>/dev/null
echo "load after:  $(sysctl -n vm.loadavg)"

cat "$T"/locks/log/*.jsonl > "$T/out/events.jsonl"
python3 -I - "$RUNS" "$T/out/events.jsonl" <<'EOF'
import datetime as dt, json, statistics, sys
runs = [l.rstrip('\n').split('\t') for l in open(sys.argv[1])]
ev = [json.loads(l) for l in open(sys.argv[2])]
def ts(s): return dt.datetime.fromisoformat(s.replace('Z', '+00:00')).timestamp()
leases = {}
for e in ev:
    leases.setdefault(e.get('lease'), {})[e['event']] = ts(e['ts'])
# match runs to leases in order (runs are sequential; the holder is the first enqueue after 'idle')
order = [e['lease'] for e in ev if e['event'] == 'enqueue' and not e['cmd'].endswith('/bin/sleep 600')]
rows, i = {}, 0
for scen, t0, t1, js, je in runs:
    t0, t1, js, je = map(float, (t0, t1, js, je))
    r = {'wall': t1 - t0, 'job': je - js, 'added': (t1 - t0) - (je - js)}
    if scen != 'direct':
        L = leases[order[i]]; i += 1
        r.update(startup=L['enqueue'] - t0, decide=L['admit'] - L['enqueue'],
                 launch=js - L['admit'], release=t1 - je)
    else:
        r.update(startup=js - t0)
    rows.setdefault(scen, []).append(r)
cols = ['added', 'startup', 'decide', 'launch', 'release']
print(f"{'scenario':16} {'n':>3}  " + '  '.join(f'{c:>15}' for c in cols) + '   (median / max, ms)')
for scen, rs in rows.items():
    cells = []
    for c in cols:
        v = [r[c] * 1000 for r in rs if c in r]
        cells.append(f'{statistics.median(v):6.0f} /{max(v):6.0f}' if v else f"{'-':>15}")
    print(f'{scen:16} {len(rs):3}  ' + '  '.join(f'{x:>15}' for x in cells))
EOF
