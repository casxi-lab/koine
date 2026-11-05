#!/usr/bin/perl
eval 'exec /usr/bin/perl -x -S "$0" ${1+"$@"}'
    if 0;
# heavy.sh v2: run one heavy command while holding machine-wide slots, so that
# at most `slots` heavy jobs (plus `short_slots` short ones) run at once.
#
#   heavy.sh [--short] [--front] [--low|--normal] [--need K] [--tag TEXT] [--] <command> [args...]
#   heavy.sh --status [--json]    read-only view of slots, queue, v1 processes, memory
#   heavy.sh --reclaim            like --status, but first removes slots and tickets of dead holders
#   heavy.sh --check              parse heavy.conf and print the effective policy
#   heavy.sh --want N [--wait S]  inside a lease: ask for N extra slots, print the grant
#   heavy.sh --version
#
# Environment equivalents of the options: HEAVY_CLASS=short, HEAVY_FRONT=1,
# HEAVY_PRIO=low|normal, HEAVY_NEED=K, HEAVY_TAG=TEXT. HEAVY_SLOTS is ignored:
# heavy.conf next to this file is the only source of the slot count and policy.
#
# Layout next to this file (README.md has the details and the log format):
#   heavy.conf               policy (re-read on every decision)
#   state.lock               flock(2) held briefly around every state change
#   seq                      ticket counter
#   queue/<seq>              one ticket per waiter, flocked by the waiter (FIFO);
#                            its mtime is the waiter's last poll
#   leases/L<seq>.lock       flocked by the wrapper and inherited by the job
#   leases/L<seq>/           want / granted files of the per-phase lease API;
#                            nested, unit.*, inline.* locks of nested calls
#   slot-<i>/, slot-s<i>/    one directory per held slot: lease, pid, cmd, since;
#                            the same view v1 and its readers use (mode 0555)
#   state/mem                recent memory samples (swap-out rate baseline)
#   state/v1                 recent v1 process picture (one ps(1) per period)
#   log/heavy-YYYY-MM.jsonl  one JSON object per event
#
# Compatibility with v1 (the bash script this replaces): v1 instances that are
# still running or waiting keep working. A slot-<i> directory without a lease
# file is a v1 holder and counts as occupied while its pid is a live v1
# process; every normal slot v2 holds is a slot-<i> directory with pid, cmd and
# since written as v1 writes them, so v1 waiters see it as taken; v2
# directories are mode 0555, so a v1 waiter's `rm -rf` can never remove one; a
# dead directory is left to v1 while any v1 waiter exists (v1 deletes after a
# check, so v2 never reuses an index a v1 waiter may be about to delete); a v1
# waiter that arrived before the head of the v2 queue keeps its place for up
# to v1_defer_seconds per freed slot (it polls only every 20 s).
BEGIN {
    # The modules are loaded (the `use` lines, spelled out) inside one eval, so
    # that a module that cannot load (a broken PERL5LIB, a damaged install)
    # exits 125 like every other internal error, not with perl's 255, while a
    # die that a module catches itself (a probe for an optional dependency)
    # stays caught. Runtime errors are handled by internal_error.
    my $ok = eval {
        require strict;         strict->import;
        require warnings;       warnings->import;
        require Fcntl;          Fcntl->import(qw(:flock O_RDONLY O_RDWR O_WRONLY O_APPEND O_CREAT O_EXCL F_GETFD F_SETFD FD_CLOEXEC));
        require POSIX;          POSIX->import(qw(:sys_wait_h strftime));
        require Time::HiRes;    Time::HiRes->import(qw(time sleep stat));
        require File::Basename; File::Basename->import(qw(dirname basename));
        require Cwd;            Cwd->import(qw(abs_path getcwd));
        require JSON::PP;
        1;
    };
    unless ($ok) {
        my $e = $@ || 'unknown error';
        $e =~ s/\s+$//;
        print STDERR "heavy.sh: internal error: cannot start: $e\n",
                     "heavy.sh: the command was NOT run and no slot is held (exit 125)\n";
        exit 125;
    }
}

my $VERSION = '2.0.0';
# Lock at open(2) where the system offers it (darwin), so that no other process
# can probe a new ticket or lease between its creation and its lock.
my $O_EXLOCK = eval { Fcntl::O_EXLOCK() } || 0;
my ($ROOT, $GUARD);
if (@ARGV == 5 && $0 =~ m{^/dev/fd/\d+$} && $ARGV[0] eq '--guard' && $ARGV[2] =~ /^L\d+$/ && $ARGV[3] =~ /^\d+$/ && $ARGV[4] =~ /^\d+$/) {
    # Guardian mode (see start_guardian): the code comes from the wrapper's own
    # open script file (/dev/fd/N), so the lock directory is passed in.
    $ROOT = $ARGV[1];
    $GUARD = [@ARGV[2 .. 4]];
} else {
    my $self = abs_path($0);
    unless (defined $self) {
        print STDERR "heavy.sh: internal error: cannot resolve the script path $0; the command was not run\n";
        exit 125;
    }
    $ROOT = dirname($self);
}
my $CONF_PATH = "$ROOT/heavy.conf";
my $JSON = JSON::PP->new->canonical;
my %DEFAULT = (
    slots => undef, short_slots => 0, poll_seconds => 5, lease_poll_seconds => 2,
    sample_seconds => 60, pressure_max => 1, swapout_rate_max => 2000,
    swap_used_max_mib => 40960, short_max_seconds => 900, v1_starting_grace_seconds => 60,
    v1_defer_seconds => 25, v1_cache_seconds => 10, stalled_polls => 3,
    sysctl => '/usr/sbin/sysctl', vm_stat => '/usr/bin/vm_stat',
    taskpolicy => '/usr/sbin/taskpolicy', ps => '/bin/ps',
);
my $LAST_CONF;
# Per-process state, used by the error paths to undo exactly what this process holds.
my %S = (ticket => undef, ticket_fh => undef, lease => undef, lease_fh => undef,
         slots => [], extra => [], job => undef, guard => undef, phase => 'start');
my $V1_NAME = qr/^heavy(?:[-.][\w.-]*)?\.sh$/;

# ---------------------------------------------------------------- utilities

sub iso { my ($t) = @_; $t //= time; strftime('%Y-%m-%dT%H:%M:%S', gmtime $t) . sprintf('.%03dZ', ($t - int $t) * 1000) }
sub iso_s { strftime('%Y-%m-%dT%H:%M:%SZ', gmtime($_[0] // time)) }

sub slurp {
    my ($p) = @_;
    open my $fh, '<', $p or return undef;
    local $/;
    my $t = <$fh>;
    close $fh;
    $t =~ s/\s+$// if defined $t;
    return $t;
}

# Atomic replace: readers see the old or the new content, never a mix.
sub spit {
    my ($p, $t) = @_;
    my $tmp = "$p.tmp.$$";
    open my $fh, '>', $tmp or return 0;
    print {$fh} $t or do { close $fh; unlink $tmp; return 0 };
    close $fh or do { unlink $tmp; return 0 };
    rename $tmp, $p or do { unlink $tmp; return 0 };
    return 1;
}

sub log_event {
    my ($event, %f) = @_;
    eval {
        mkdir "$ROOT/log";
        my $file = "$ROOT/log/heavy-" . strftime('%Y-%m', gmtime) . '.jsonl';
        my $line = $JSON->encode({ ts => iso(), event => $event, pid => $$, v => $VERSION, %f }) . "\n";
        if (sysopen my $fh, $file, O_WRONLY | O_APPEND | O_CREAT, 0644) { syswrite $fh, $line; close $fh }
    };
}

sub pid_alive {
    my ($pid) = @_;
    return 0 unless defined $pid && $pid =~ /^\d+$/ && $pid > 0;
    return 1 if kill 0, $pid;
    return $!{EPERM} ? 1 : 0;
}

# True when some other open file description holds a flock on $path.
sub held {
    my ($path) = @_;
    open my $fh, '<', $path or return 0;
    my $free = flock($fh, LOCK_EX | LOCK_NB);
    close $fh;
    return !$free;
}

# Perl's signal handlers do not restart system calls: a blocking flock(2)
# returns EINTR when TERM, INT, HUP or CHLD arrives. Retry; the signal is
# acted on by the caller once the lock is taken.
sub flock_wait {
    my ($fh, $how) = @_;
    until (flock($fh, $how)) { return 0 unless $!{EINTR} }
    return 1;
}

# Terminal job control must not stop a process inside the state lock: every v2
# instance, also the release of a finished job, waits for that lock. TSTP
# (Ctrl-Z), TTIN and TTOU are blocked from before the lock is taken until it is
# released, and then act (the children run meanwhile, ps and rm, inherit the
# mask). SIGSTOP cannot be blocked (README, "Stopped waiters"). The lock is an
# object: release() or its destruction (also on die) unlocks and unblocks.
my $JOBCTL = POSIX::SigSet->new(POSIX::SIGTSTP(), POSIX::SIGTTIN(), POSIX::SIGTTOU());
my $MASK0 = POSIX::SigSet->new;    # the mask heavy.sh started with, for the command
POSIX::sigprocmask(POSIX::SIG_BLOCK(), POSIX::SigSet->new, $MASK0);

sub lock_state {
    my (%o) = @_;
    my $old = POSIX::SigSet->new;
    POSIX::sigprocmask(POSIX::SIG_BLOCK(), $JOBCTL, $old) or die "cannot block job-control signals: $!\n";
    my $lock = bless { mask => $old }, 'HeavyStateLock';
    open $lock->{fh}, '>>', "$ROOT/state.lock" or die "cannot open $ROOT/state.lock: $!\n";
    if (defined $o{within}) {
        # Bounded wait (release and abandon only): undef if the lock stayed
        # held that long (the object is destroyed: the mask is restored).
        my $until = time + $o{within};
        until (flock($lock->{fh}, LOCK_EX | LOCK_NB)) {
            die "cannot lock state.lock: $!\n" unless $!{EWOULDBLOCK} || $!{EAGAIN} || $!{EINTR};
            return undef if time >= $until;
            sleep 0.02;
        }
        return $lock;
    }
    flock_wait($lock->{fh}, LOCK_EX) or die "cannot lock state.lock: $!\n";
    return $lock;
}

# A process stopped with kill -STOP (which cannot be blocked) while it holds
# state.lock stops every v2 decision until kill -CONT. A wrapper whose job has
# ended (or a waiter that gives up) waits this long for the lock, then removes
# its own directories without it (logged `state-lock-stuck`), so its caller
# goes on and v1 waiters get the slots. This is safe: only the owner removes a
# directory whose lease lock it holds; a census that saw it as held never gives
# its index away; and one that resumes having judged it dead (its lease lock
# file is gone) leaves an index that a v1 process took meanwhile to that
# process, which is not in its holder list and so counts as a v1 waiter.
my $RELEASE_LOCK_SECONDS = 5;

sub HeavyStateLock::release {
    my ($l) = @_;
    close $l->{fh} if $l->{fh};
    $l->{fh} = undef;
    POSIX::sigprocmask(POSIX::SIG_SETMASK(), $l->{mask}) if $l->{mask};
    $l->{mask} = undef;
}
sub HeavyStateLock::DESTROY { $_[0]->release }

# Create a file that nobody else holds and lock it, atomically where possible.
sub create_locked {
    my ($path) = @_;
    sysopen(my $fh, $path, O_RDWR | O_CREAT | O_EXCL | $O_EXLOCK, 0644) or return undef;
    unless ($O_EXLOCK) { flock_wait($fh, LOCK_EX) or do { close $fh; unlink $path; return undef } }
    return $fh;
}

sub remove_flat_dir {
    my ($dir) = @_;
    return unless $dir =~ m{^\Q$ROOT\E/(?:slot-[^/]+|leases/L\d+)$};
    chmod 0755, $dir;
    opendir my $dh, $dir or return;
    my @e = grep { $_ ne '.' && $_ ne '..' } readdir $dh;
    closedir $dh;
    for my $e (@e) {
        my $p = "$dir/$e";
        if (-d $p && !-l $p) { system('/bin/rm', '-rf', '--', $p) } else { unlink $p }
    }
    rmdir $dir;
}

sub mode_of { my @s = stat $_[0]; return @s ? $s[2] & 07777 : undef }

# ---------------------------------------------------------------- config

sub read_conf {
    open my $fh, '<', $CONF_PATH or die "cannot read $CONF_PATH: $!\n";
    my %c = %DEFAULT;
    my @low;
    while (my $line = <$fh>) {
        $line =~ s/^\s+|\s+$//g;
        next if $line eq '' || $line =~ /^#/;
        my ($k, $v) = $line =~ /^([a-z_0-9]+)\s*=\s*(.*?)$/ or die "heavy.conf:$.: cannot parse: $line\n";
        if ($k eq 'auto_low') {
            my $re = eval { qr/$v/ } or die "heavy.conf:$.: bad auto_low regex: $@";
            push @low, $re;
            next;
        }
        $v =~ s/\s+#.*$//;    # trailing comment (regexes above may contain #)
        die "heavy.conf:$.: unknown key $k\n" unless exists $DEFAULT{$k};
        $c{$k} = $v;
    }
    close $fh;
    die "heavy.conf: slots must be a positive integer\n" unless defined $c{slots} && $c{slots} =~ /^[1-9]\d*$/;
    for my $k (qw(short_slots pressure_max swapout_rate_max swap_used_max_mib short_max_seconds v1_starting_grace_seconds stalled_polls)) {
        die "heavy.conf: $k must be a non-negative integer\n" unless $c{$k} =~ /^\d+$/;
    }
    for my $k (qw(poll_seconds lease_poll_seconds sample_seconds)) {
        die "heavy.conf: $k must be a positive number\n" unless $c{$k} =~ /^\d+(\.\d+)?$/ && $c{$k} > 0;
    }
    for my $k (qw(v1_defer_seconds v1_cache_seconds)) {
        die "heavy.conf: $k must be a non-negative number\n" unless $c{$k} =~ /^\d+(\.\d+)?$/;
    }
    for my $k (qw(sysctl vm_stat taskpolicy ps)) {
        die "heavy.conf: $k must be an absolute path to an executable\n" unless $c{$k} =~ m{^/} && -x $c{$k};
    }
    $c{auto_low} = \@low;
    return \%c;
}

# Re-read on every decision so that a changed file applies to running waiters;
# a broken file keeps the last good values (logged). No good values: fail.
sub conf {
    my $c = eval { read_conf() };
    if ($c) { $LAST_CONF = $c; return $c }
    my $error = $@ || 'unknown error';
    chomp $error;
    log_event('conf-error', error => $error);
    return $LAST_CONF if $LAST_CONF;
    die "$error\n";
}

# A waiter whose ticket was not touched for this long (it missed stalled_polls
# polls: stopped with Ctrl-Z or SIGSTOP) is passed over until it polls again.
# The extra second absorbs scheduling delays. The waiter that judges measures
# the gap up to its own previous poll, not up to now (see the wait loop).
sub stall_limit { my ($c) = @_; return $c->{stalled_polls} * $c->{poll_seconds} + 1 }

# ---------------------------------------------------------------- v1 processes

sub etime_seconds {
    my ($e) = @_;
    my ($d, $h, $m, $s) = ($e // '') =~ /^(?:(\d+)-)?(?:(\d+):)?(\d+):(\d+)$/ or return 0;
    return (($d // 0) * 24 + ($h // 0)) * 3600 + $m * 60 + $s;
}

# One ps(1): every bash/sh process whose argv names a heavy*.sh script, as
# { pid => { start, state, strict } }. strict marks a v1 instance of this lock
# directory: `bash [options] <ROOT>/heavy*.sh ...`, the form the kernel gives a
# script with `#!/bin/bash` (after deployment its running instances still show
# the old path). Option clusters containing `c` are not skipped, so a
# `bash -lc '.../heavy.sh ...'` parent is not taken for a v1 instance. A
# relative script path cannot be resolved here and is counted, to stay
# conservative. The non-strict entries only confirm that a live pid in a v1
# slot directory still belongs to a v1 holder.
sub ps_v1 {
    my ($conf) = @_;
    my %p;
    my $now = time;
    open my $ps, '-|', $conf->{ps}, '-Ao', 'pid=,state=,etime=,command=' or return undef;
    while (my $l = <$ps>) {
        my ($pid, $state, $etime, $cmd) = $l =~ /^\s*(\d+)\s+(\S+)\s+(\S+)\s+(.*?)\s*$/ or next;
        next if $pid == $$;
        next unless $cmd =~ m{^(?:\S*/)?(?:ba)?sh\s} && $cmd =~ m{(?:^|[\s/])heavy(?:[-.][\w.-]*)?\.sh(?:\s|$)};
        my $strict = 0;
        if ($cmd =~ m{^(?:\S*/)?(?:ba)?sh\s+(?:-[^\sc-]+\s+)*(\S+)(?:\s|$)}) {
            my $path = $1;
            if (basename($path) =~ $V1_NAME) {
                if ($path =~ m{^/}) {
                    my $real = abs_path($path);
                    $strict = defined $real && dirname($real) eq $ROOT ? 1 : 0;
                } else {
                    $strict = 1;
                }
            }
        }
        $p{$pid} = { start => int($now - etime_seconds($etime)), state => $state, strict => $strict };
    }
    close $ps or return undef;
    return \%p;
}

# ---------------------------------------------------------------- census

# Under state.lock (unless readonly): judge every slot directory, dispose of
# dead ones, drop dead tickets and leases, and return the live picture.
sub census {
    my ($conf, %o) = @_;
    my $ro = $o{readonly};
    my (@entries, %v1_holder_pid);
    for my $dir (sort glob("$ROOT/slot-*")) {
        next unless -d $dir;
        my ($name) = $dir =~ m{/slot-(\d+|s\d+)$} or next;
        my $e = { slot => $name, dir => $dir, lease => slurp("$dir/lease"), pid => slurp("$dir/pid"),
                  cmd => slurp("$dir/cmd"), since => slurp("$dir/since") };
        if (defined $e->{lease} && $e->{lease} =~ /^L\d+$/) {
            $e->{kind} = 'v2';
            $e->{state} = held("$ROOT/leases/$e->{lease}.lock") ? 'live' : 'dead';
        } elsif (defined $e->{pid} && $e->{pid} =~ /^\d+$/) {
            $e->{kind} = 'v1';
            # As v1 judges it (bash `kill -0`): a pid of another user (EPERM)
            # is not a holder, e.g. after a reboot.
            $e->{state} = $e->{pid} > 0 && kill(0, $e->{pid}) ? 'live' : 'dead';
            $v1_holder_pid{$e->{pid}} = 1;
        } else {
            $e->{kind} = 'v1';
            $e->{state} = 'starting';    # v1 between mkdir and `echo $$ > pid`
        }
        push @entries, $e;
    }
    my %holder_pid = map { ($_->{pid} // '') => 1 } @entries;
    # The v1 picture costs one ps(1). `fresh` runs it (once per census) and
    # shares it through state/v1; `recent` accepts that file while it is at
    # most v1_cache_seconds old. Reclaim decisions use only `fresh`.
    my ($fresh_pic, $fresh_failed, $cached_pic);
    my $fresh = sub {
        return $fresh_pic if $fresh_pic;
        return undef if $fresh_failed;
        my $p = ps_v1($conf);
        unless ($p) { $fresh_failed = 1; return undef }
        $fresh_pic = { t => time, all => $p };
        unless ($ro) { mkdir "$ROOT/state"; spit("$ROOT/state/v1", $JSON->encode({ t => $fresh_pic->{t}, procs => $p })) }
        return $fresh_pic;
    };
    my $recent = sub {
        return $fresh_pic if $fresh_pic;
        unless ($cached_pic) {
            my $c = eval { $JSON->decode(slurp("$ROOT/state/v1") // 'null') };
            my $now = time;
            $cached_pic = { t => $c->{t}, all => $c->{procs} }
                if ref $c eq 'HASH' && ref $c->{procs} eq 'HASH' && defined $c->{t} && $c->{t} =~ /^[\d.]+$/
                   && $c->{t} <= $now + 1 && $now - $c->{t} <= $conf->{v1_cache_seconds};
        }
        return $cached_pic || $fresh->();
    };
    my $v1_info = sub {    # fresh: v1 processes of this lock directory and the waiters among them
        my $f = $fresh->() or return undef;
        my %procs = map { $_ => 1 } grep { $f->{all}{$_}{strict} } keys %{$f->{all}};
        return { procs => \%procs, waiters => [grep { !$v1_holder_pid{$_} } sort { $a <=> $b } keys %procs] };
    };
    my $waiters = sub {    # [ [pid, start, state], ... ] of v1 waiters; fresh if asked, else possibly cached
        my $r = ($_[0] ? $fresh : $recent)->() or return undef;
        return [map { [$_, $r->{all}{$_}{start} // 0, $r->{all}{$_}{state} // ''] }
                grep { $r->{all}{$_}{strict} && !$holder_pid{$_} } sort { $a <=> $b } keys %{$r->{all}}];
    };
    # A live pid in a v1 directory must still belong to a v1 process: after a
    # reboot or a wrap of the pid counter it may name an unrelated one. Only a
    # picture taken after the directory was filled can tell.
    for my $e (grep { $_->{kind} eq 'v1' && $_->{state} eq 'live' } @entries) {
        my $mtime = (stat $e->{dir})[9] // next;
        my $r = $recent->() or last;
        next if $r->{t} < $mtime + 2 || $r->{all}{$e->{pid}};
        $e->{state} = 'dead';
        $e->{why} = 'pid-not-v1';
    }
    for my $e (@entries) {
        my $dead = $e->{state} eq 'dead';
        if ($e->{state} eq 'starting') {
            my $age = time - ((stat $e->{dir})[9] // time);
            my $info = $v1_info->();
            $dead = $info && !%{$info->{procs}} && $age > $conf->{v1_starting_grace_seconds};
        }
        next unless $dead;
        $e->{state} = 'dead';
        next if $ro;
        my $info = $v1_info->();
        if (!$info || @{$info->{waiters}}) {
            # A v1 waiter may be between its liveness check and its rm -rf for this
            # index: leave the directory to v1 (it reclaims within its 20 s poll).
            if ($e->{kind} eq 'v2' && (mode_of($e->{dir}) // 0) == 0555) {
                chmod 0755, $e->{dir};
                log_event('left-to-v1', slot => $e->{slot}, lease => $e->{lease}, holder_pid => $e->{pid},
                          v1_waiters => $info ? $info->{waiters} : 'unknown');
            }
            $e->{state} = 'dead-left-to-v1';
            next;
        }
        log_event('reclaim', slot => $e->{slot}, kind => $e->{kind}, lease => $e->{lease}, holder_pid => $e->{pid},
                  since => $e->{since}, cmd => $e->{cmd}, by => 'census', $e->{why} ? (why => $e->{why}) : ());
        remove_flat_dir($e->{dir});
        $e->{removed} = 1;
    }
    unless ($ro) {
        for my $lock (glob("$ROOT/leases/L*.lock")) {
            next if held($lock);
            my $id = basename($lock, '.lock');
            remove_flat_dir("$ROOT/leases/$id");
            unlink $lock;
        }
        # a lease directory whose lock is gone (a nested call created a file in it during the release)
        for my $dir (glob("$ROOT/leases/L*")) {
            remove_flat_dir($dir) if -d $dir && !-e "$dir.lock";
        }
    }
    my @tickets;
    for my $file (glob("$ROOT/queue/*")) {
        next unless basename($file) =~ /^\d+$/;
        if (held($file)) {
            my $t = eval { $JSON->decode(slurp($file) // '{}') } || {};
            $t->{file} = $file;
            $t->{touched} = (stat $file)[9] // time;
            $t->{idle} = time - $t->{touched};
            push @tickets, $t;
        } elsif (!$ro) {
            log_event('reclaim-ticket', ticket => basename($file));
            unlink $file;
        }
    }
    @tickets = sort { ($a->{rank} // 1) <=> ($b->{rank} // 1) || ($a->{seq} // 0) <=> ($b->{seq} // 0) } @tickets;
    my @kept = grep { !$_->{removed} } @entries;
    my %normal = map { $_->{slot} => 1 } grep { $_->{slot} =~ /^\d+$/ } @kept;
    my %short = map { $_->{slot} => 1 } grep { $_->{slot} =~ /^s(\d+)$/ } @kept;
    my $cap_n = $conf->{slots} - scalar(keys %normal);
    my $cap_s = $conf->{short_slots} - scalar(keys %short);
    my @free_n = grep { !$normal{$_} } 1 .. $conf->{slots};
    my @free_s = grep { !$short{"s$_"} } 1 .. $conf->{short_slots};
    splice @free_n, ($cap_n > 0 ? $cap_n : 0);
    splice @free_s, ($cap_s > 0 ? $cap_s : 0);
    return {
        holders => \@kept, tickets => \@tickets, free_normal => \@free_n, free_short => \@free_s,
        occupied => scalar @kept, v1_info => $v1_info, v1_waiters => $waiters,
    };
}

# v1 waiters that arrived before $since (a ticket's enqueue time), still
# running and not stopped. A head that has already waited takes a fresh
# picture; a first poll accepts the shared one (at most v1_cache_seconds old).
sub older_v1_waiters {
    my ($c, $since, $fresh) = @_;
    my $w = $c->{v1_waiters}->($fresh) or return [];
    return [map { 0 + $_->[0] } grep { $_->[1] < $since + 1 && $_->[2] !~ /^[TZ]/ && kill(0, $_->[0]) } @$w];
}

# ---------------------------------------------------------------- slots

# Under state.lock. mkdir is the exclusive step (it also excludes v1 holders).
# An extra slot of the lease API is marked by an `extra` file, written before
# `lease`, so a main slot is never taken for an extra one (whatever its cmd).
sub take_slot {
    my ($name, $id, $cmdline, $extra) = @_;
    my $dir = "$ROOT/slot-$name";
    mkdir $dir, 0755 or return 0;
    my $ok = (!$extra || spit("$dir/extra", "1\n"))
          && spit("$dir/lease", "$id\n") && spit("$dir/pid", "$$\n")
          && spit("$dir/cmd", "$cmdline\n") && spit("$dir/since", iso_s() . "\n");
    chmod 0555, $dir;
    return 1 if $ok && (slurp("$dir/lease") // '') eq $id && (mode_of($dir) // 0) == 0555;
    drop_slot($name, $id);
    return 0;
}

# Remove a slot directory only if it belongs to lease $id.
sub drop_slot {
    my ($name, $id) = @_;
    my $dir = "$ROOT/slot-$name";
    return 0 unless (slurp("$dir/lease") // '') eq $id;
    remove_flat_dir($dir);
    return 1;
}

sub lease_slot_names {
    my ($id) = @_;
    my @n;
    for my $dir (glob("$ROOT/slot-*")) {
        my ($name) = $dir =~ m{/slot-(\d+|s\d+)$} or next;
        push @n, $name if (slurp("$dir/lease") // '') eq $id;
    }
    return @n;
}

# ---------------------------------------------------------------- memory

sub run_lines {
    my (@cmd) = @_;
    open my $p, '-|', @cmd or return undef;
    local $/;
    my $out = <$p>;
    close $p;
    return $out;
}

sub mem_sample {
    my ($conf) = @_;
    my %m = (t => time);
    my $s = run_lines($conf->{sysctl}, '-n', 'kern.memorystatus_vm_pressure_level', 'vm.swapusage') // '';
    ($m{pressure}) = $s =~ /^\s*(\d+)\s*$/m;
    if ($s =~ /used\s*=\s*([\d.]+)([MG])/) { $m{swap_used_mib} = int($1 * ($2 eq 'G' ? 1024 : 1)) }
    my $v = run_lines($conf->{vm_stat}) // '';
    ($m{swapouts}) = $v =~ /Swapouts:\s+(\d+)/;
    return \%m;
}

# A shared ring of recent samples gives a swap-out rate over the last 1-120 s.
sub mem_record {
    my ($m) = @_;
    my $ring = eval { $JSON->decode(slurp("$ROOT/state/mem") // '[]') };
    $ring = [] unless ref $ring eq 'ARRAY';
    @$ring = grep { ref $_ eq 'HASH' && defined $_->{t} && $m->{t} - $_->{t} <= 120 && $_->{t} <= $m->{t} } @$ring;
    my $base;
    for my $p (@$ring) { $base = $p if defined $p->{swapouts} && $m->{t} - $p->{t} >= 1 && (!$base || $p->{t} > $base->{t}) }
    if (!@$ring || $m->{t} - $ring->[-1]{t} >= 1) {
        push @$ring, { t => $m->{t}, swapouts => $m->{swapouts} };
        splice @$ring, 0, @$ring - 8 if @$ring > 8;
        mkdir "$ROOT/state";
        spit("$ROOT/state/mem", $JSON->encode($ring));
    }
    return undef unless $base && defined $m->{swapouts};
    return ($m->{swapouts} - $base->{swapouts}) / ($m->{t} - $base->{t});
}

# Admission for a second or later concurrent slot (occupied > 0).
sub mem_ok {
    my ($conf, $occupied) = @_;
    return (1, 'idle', undef) if $occupied == 0;
    my $m = mem_sample($conf);
    my $rate = mem_record($m);
    $m->{swapout_rate} = defined $rate ? 0 + sprintf('%.1f', $rate) : undef;
    return (1, 'probe-failed', $m) unless defined $m->{pressure};    # v1 behaviour: slots only
    return (0, 'pressure', $m) if $m->{pressure} > $conf->{pressure_max};
    return (0, 'swap-used', $m) if ($m->{swap_used_mib} // 0) > $conf->{swap_used_max_mib};
    return (0, 'swap-rate-unknown', $m) if !defined $rate && defined $m->{swapouts};
    return (0, 'swap-rate', $m) if defined $rate && $rate > $conf->{swapout_rate_max};
    return (1, 'ok', $m);
}

# ---------------------------------------------------------------- status

sub status {
    my ($json, $reclaim) = @_;
    my $conf = conf();
    my $c;
    if ($reclaim) { my $lock = lock_state(); $c = census($conf); $lock->release }
    else { $c = census($conf, readonly => 1) }
    my $v1 = $c->{v1_info}->();
    my $m = mem_sample($conf);
    my $limit = stall_limit($conf);
    my @holders = map { my %h = %$_; delete @h{qw(dir removed)}; \%h } @{$c->{holders}};
    for my $h (grep { $_->{kind} eq 'v2' && $_->{lease} } @holders) {
        my @in = map { /inline\.(\d+)$/ ? 0 + $1 : () } grep { held($_) } glob("$ROOT/leases/$h->{lease}/inline.*");
        $h->{inline} = \@in if @in;
    }
    my @queue = map { my %t = %$_; delete $t{file}; $t{idle} = 0 + sprintf('%.1f', $t{idle} // 0);
                      $t{stalled} = $t{idle} > $limit ? \1 : \0; \%t } @{$c->{tickets}};
    if ($json) {
        print $JSON->pretty->encode({ version => $VERSION, slots => 0 + $conf->{slots}, short_slots => 0 + $conf->{short_slots},
            holders => \@holders, queue => \@queue, v1_processes => $v1 ? [sort { $a <=> $b } keys %{$v1->{procs}}] : undef,
            v1_waiters => $v1 ? $v1->{waiters} : undef, memory => $m });
        return 0;
    }
    printf "heavy.sh %s: slots %d (+%d short), occupied %d, queued %d; pressure %s, swap used %s MiB\n",
        $VERSION, $conf->{slots}, $conf->{short_slots}, $c->{occupied}, scalar @queue,
        $m->{pressure} // '?', $m->{swap_used_mib} // '?';
    for my $h (@holders) {
        printf "  slot-%-3s %-2s %-16s %-11s since %s  %s%s\n", $h->{slot}, $h->{kind},
            $h->{state} . ($h->{why} ? " ($h->{why})" : ''),
            $h->{kind} eq 'v2' ? $h->{lease} : 'pid ' . ($h->{pid} // '?'), $h->{since} // '?', $h->{cmd} // '',
            $h->{inline} ? '  [nested: ' . join(' ', @{$h->{inline}}) . ']' : '';
    }
    for my $t (@queue) {
        printf "  queue #%-6s need %d %-6s %-6s%s%s since %s  %s\n", $t->{seq} // '?', $t->{need} // 1, $t->{class} // '?',
            $t->{prio} // '?', $t->{rank} ? '' : ' front', ${$t->{stalled}} ? " stalled ${\ int $t->{idle}}s" : '',
            $t->{since} // '?', $t->{cmd} // '';
    }
    if ($v1 && %{$v1->{procs}}) {
        printf "  v1 processes: %s (waiting: %s)\n", join(' ', sort { $a <=> $b } keys %{$v1->{procs}}),
            @{$v1->{waiters}} ? join(' ', @{$v1->{waiters}}) : 'none';
    }
    return 0;
}

sub check_conf {
    my $c = conf();
    print $JSON->pretty->encode({ %$c, version => $VERSION, root => $ROOT, auto_low => [map {"$_"} @{$c->{auto_low}}] });
    return 0;
}

# ---------------------------------------------------------------- lease API

# Inside a lease: ask for N extra slots; print the number granted.
sub want {
    my ($n, $wait) = @_;
    die "--want needs a non-negative integer\n" unless defined $n && $n =~ /^\d+$/;
    my $dir = $ENV{HEAVY_LEASE_DIR};
    unless (defined $dir && -d $dir) {
        print STDERR "heavy.sh: --want must run inside heavy.sh (HEAVY_LEASE_DIR is not set)\n";
        return 125;
    }
    spit("$dir/want", "$n\n") or die "cannot write $dir/want: $!\n";
    my $end = time + ($wait // 0);
    while (1) {
        my $g = slurp("$dir/granted") // 0;
        $g = 0 unless $g =~ /^\d+$/;
        if ($g >= $n || time >= $end) { print "$g\n"; return 0 }
        sleep 0.2;
    }
}

# ---------------------------------------------------------------- guardian

# After the wrapper is gone nobody grows the lease: return extra slots as the
# job lowers `want` (the wrapper's own rule).
sub guardian_shrink {
    my ($id) = @_;
    my $w = slurp("$ROOT/leases/$id/want");
    $w = 0 unless defined $w && $w =~ /^\d+$/;
    my @extra = sort { $b cmp $a } grep { -e "$ROOT/slot-$_/extra" } lease_slot_names($id);
    return unless @extra > $w;
    my $lock = lock_state();
    while (@extra > $w) {
        my $name = shift @extra;
        log_event('shrink', lease => $id, slot => $name, by => 'guardian') if drop_slot($name, $id);
    }
    $lock->release;
}

# A small child that outlives a killed wrapper. While the lease lives (the job
# inherited the lease lock) it keeps the v1 view honest: if the wrapper dies,
# it writes its own pid into the slot directories, so v1 waiters still see a
# live holder, withdraws the offer of extra slots and returns extras as the
# job lowers `want`. When the lease ends it removes the directories at once.
sub guardian {
    my ($id, $wpid, $rfd) = @_;
    my $path = "$ROOT/leases/$id.lock";
    open my $fh, '<', $path or return;
    # Only the wrapper holds the write end of this pipe: end of file means the
    # wrapper is gone (killed), even before its parent reaps it.
    my $life;
    open($life, '<&=', $rfd) or $life = undef;
    my $repaired = 0;
    until (flock($fh, LOCK_EX | LOCK_NB)) {
        my $gone = 0;
        if (!$repaired && $life) {
            my $rin = '';
            vec($rin, fileno($life), 1) = 1;
            if (select(my $rout = $rin, undef, undef, 0.5) > 0) { my $buf; $gone = !sysread($life, $buf, 1) }
        } else {
            sleep 0.5;
        }
        $gone ||= !$repaired && !pid_alive($wpid);
        if ($gone) {
            my $lock = lock_state();
            my @names;
            for my $name (lease_slot_names($id)) {
                my $p = "$ROOT/slot-$name/pid";
                next unless (slurp($p) // '') eq $wpid;
                if (open my $pf, '+<', $p) { truncate $pf, 0; seek $pf, 0, 0; print {$pf} "$$\n"; close $pf; push @names, $name }
            }
            spit("$ROOT/leases/$id/granted", "0\n") if -d "$ROOT/leases/$id";
            $lock->release;
            log_event('wrapper-lost', lease => $id, wrapper_pid => 0 + $wpid, slots => \@names);
            $repaired = 1;
        }
        guardian_shrink($id) if $repaired;
    }
    # The lease lock is free while the wrapper still lives only when the
    # wrapper gave up its own hold (nested-lost): the release is then its own.
    # (A dying wrapper may drop the lock just before its pipe: allow 0.2 s.)
    unless ($repaired) {
        my $alive;
        if ($life) {
            my $rin = '';
            vec($rin, fileno($life), 1) = 1;
            $alive = select(my $rout = $rin, undef, undef, 0.2) > 0 ? sysread($life, my $buf, 1) : 1;
        } else {
            $alive = pid_alive($wpid);
        }
        return if $alive;
    }
    my $conf = eval { conf() } || { %DEFAULT };    # only the ps path is needed here
    my $lock = lock_state();
    my (@removed, @left);
    my ($v1_waiting, $v1_known);
    for my $name (lease_slot_names($id)) {
        my $pid = slurp("$ROOT/slot-$name/pid") // '';
        # Our own pid is in the file: v1 has seen a live holder, removal is safe.
        # Otherwise the v1 rule applies (see census).
        if ($pid ne $$) {
            unless ($v1_known) {
                $v1_known = 1;
                my $p = ps_v1($conf);
                my %holder = map { (slurp("$_/pid") // '') => 1 } glob("$ROOT/slot-*");
                $v1_waiting = !$p || grep { $p->{$_}{strict} && !$holder{$_} } keys %$p;
            }
            if ($v1_waiting) {
                chmod 0755, "$ROOT/slot-$name";
                push @left, $name;
                next;
            }
        }
        drop_slot($name, $id);
        push @removed, $name;
    }
    remove_flat_dir("$ROOT/leases/$id");
    unlink $path;
    $lock->release;
    log_event('reclaim', lease => $id, by => 'guardian', reason => $repaired ? 'wrapper-lost' : 'lease-ended',
              slots => \@removed, left_to_v1 => \@left) if @removed || @left;
}

# The guardian runs the code of this very file (the wrapper's open script
# file, through the DATA handle that __END__ keeps open: the same inode even
# if heavy.sh has been replaced since), under its own name so that
# `pgrep -f 'heavy.sh <command>'` and `pkill -f heavy.sh` match only the
# wrapper. It ignores INT and HUP and leaves the terminal's process group.
sub start_guardian {
    my ($id) = @_;
    my $wpid = $$;
    my $fd = fileno(DATA);
    return undef unless defined $fd;
    pipe(my $life_r, my $life_w) or return undef;    # both close-on-exec
    my $g = fork;
    unless (defined $g) { close $life_r; close $life_w; return undef }
    if ($g) { close $life_r; $S{life_w} = $life_w; return $g }
    eval {
        $SIG{$_} = 'IGNORE' for qw(INT HUP);    # stays ignored across exec
        $SIG{$_} = 'DEFAULT' for qw(TERM CHLD);
        close $S{lease_fh};    # must not share the lease's lock
        close $S{nested_fh} if $S{nested_fh};
        close $life_w;
        POSIX::setsid();
        open STDIN, '<', '/dev/null';
        open STDOUT, '>', '/dev/null';
        open STDERR, '>', '/dev/null';
        my $rfd = fileno($life_r);
        my $max = POSIX::sysconf(POSIX::_SC_OPEN_MAX()) || 256;
        POSIX::close($_) for grep { $_ != $fd && $_ != $rfd } 3 .. ($max > 4096 ? 4096 : $max);
        seek(DATA, 0, 0) or die "seek: $!";
        for my $h (\*DATA, $life_r) { my $flags = fcntl($h, F_GETFD, 0); fcntl($h, F_SETFD, $flags & ~FD_CLOEXEC) }
        exec { $^X } 'heavy-guard', "/dev/fd/$fd", '--guard', $ROOT, $id, $wpid, $rfd;
        die "exec: $!";
    };
    log_event('guardian-missing', lease => $id, error => "$@");
    POSIX::_exit(0);
}

# Before the wrapper releases. The guardian is waiting for the lease lock (held
# by the wrapper), or after nested-lost leaves the release to the live wrapper,
# so TERM never ends it in the middle of a removal.
sub stop_guardian {
    my $g = $S{guard} or return;
    kill 'TERM', $g;
    for (1 .. 50) { last if waitpid($g, WNOHANG) != 0; sleep 0.02 }
    $S{guard} = undef;
}

# ---------------------------------------------------------------- nested calls

# A heavy.sh call made by a job inside a live lease. Each "level" of a lease
# has one unit: the job's own level is 0; an inline call lends its unit to its
# own descendants (HEAVY_NESTED=<lease>:<its pid>). A call that gets the unit
# of its level runs inline: it holds the unit and a shared hold on the lease's
# `nested` lock (both close-on-exec, so its command does not inherit them).
# The wrapper takes `nested` exclusively before it releases: it waits for
# every inline call, also one left running in the background, and a call that
# starts during the release cannot run inline any more.
sub inline_try {
    my ($parent) = @_;
    my $ldir = "$ROOT/leases/$parent";
    my $level = 0;
    if (($ENV{HEAVY_NESTED} // '') =~ /^(L\d+):(\d+)$/ && $1 eq $parent) { $level = $2 }
    sysopen(my $u, "$ldir/unit.$level", O_RDWR | O_CREAT, 0644) or return undef;
    flock($u, LOCK_EX | LOCK_NB) or return undef;
    sysopen(my $n, "$ldir/nested", O_RDWR | O_CREAT, 0644) or return undef;
    flock($n, LOCK_SH | LOCK_NB) or return undef;
    return { unit => $u, nested => $n, level => $level };
}

# Run @cmd as an inline call (see inline_try); never returns.
sub run_inline {
    my ($parent, $hold, $prio, $conf, $cmdlog, $waited, @cmd) = @_;
    my $mark = "$ROOT/leases/$parent/inline.$$";
    unlink $mark unless held($mark);
    # Held while we live: the wrapper forwards signals to us, and a marker
    # that is no longer held tells it that we were killed (kill -9) while our
    # command may still run in its lease (see nested_lost).
    my $mfh = create_locked($mark) or die "cannot create $mark: $!\n";
    print {$mfh} "$cmdlog\n";
    $mfh->flush;
    log_event('nested', lease => $parent, level => 0 + $hold->{level}, prio => $prio, cmd => $cmdlog,
              defined $waited ? (waited => 0 + sprintf('%.1f', $waited)) : ());
    delete @ENV{qw(HEAVY_FRONT HEAVY_CLASS HEAVY_NEED HEAVY_TAG HEAVY_PRIO)};
    $ENV{HEAVY_NESTED} = "$parent:$$";
    my @run = $prio eq 'low' ? ($conf->{taskpolicy}, '-c', 'utility', '--', @cmd) : @cmd;
    my ($child, @early);
    my $fwd = sub { if ($child) { kill $_[0], $child } else { push @early, $_[0] } };
    $SIG{$_} = $fwd for qw(TERM INT);
    $SIG{HUP} = $fwd unless ($SIG{HUP} // '') eq 'IGNORE';
    $child = fork;
    die "cannot fork: $!\n" unless defined $child;
    if ($child == 0) {
        POSIX::sigprocmask(POSIX::SIG_SETMASK(), $MASK0);    # the mask heavy.sh started with
        { no warnings 'exec'; exec { $run[0] } @run; }
        print STDERR "heavy.sh: cannot run $run[0]: $!\n";
        POSIX::_exit($!{ENOENT} ? 127 : 126);
    }
    $S{phase} = 'running';
    kill $_, $child for @early;
    waitpid($child, 0);
    my $st = $?;
    unlink $mark;
    exit(WIFEXITED($st) ? WEXITSTATUS($st) : 128 + WTERMSIG($st));
}

sub inline_pids {
    my ($id) = @_;
    return map { /inline\.(\d+)$/ ? 0 + $1 : () } grep { held($_) } glob("$ROOT/leases/$id/inline.*");
}

# Inline calls of lease $id that died without removing their marker (kill -9):
# their command inherited the lease lock and may still run.
sub nested_lost {
    my ($id) = @_;
    return map { /inline\.(\d+)$/ ? 0 + $1 : () } grep { !held($_) } glob("$ROOT/leases/$id/inline.*");
}

# ---------------------------------------------------------------- run

sub usage {
    return "usage: heavy.sh [--short] [--front] [--low|--normal] [--need K] [--tag TEXT] [--] <command> [args...]\n"
         . "       heavy.sh --status [--json] | --reclaim | --check | --want N [--wait S] | --version\n";
}

sub usage_error { print STDERR "heavy.sh: $_[0]\n", usage(); exit 125 }

# Undo everything this process holds before the job started.
sub abandon_all {
    if ($S{guard}) { kill 'TERM', $S{guard}; waitpid($S{guard}, 0); $S{guard} = undef }
    my $lock = eval { lock_state(within => $RELEASE_LOCK_SECONDS) };
    log_event('state-lock-stuck', phase => $S{phase}, seconds => $RELEASE_LOCK_SECONDS,
              $S{lease} ? (lease => $S{lease}) : ()) if !$lock && !$@ && ($S{lease} || $S{ticket});
    if ($S{lease}) {
        drop_slot($_, $S{lease}) for @{$S{slots}}, @{$S{extra}};
        remove_flat_dir("$ROOT/leases/$S{lease}");
        unlink "$ROOT/leases/$S{lease}.lock";
        close $S{lease_fh} if $S{lease_fh};
        $S{lease} = undef;
    }
    if ($S{ticket}) { unlink $S{ticket}; close $S{ticket_fh} if $S{ticket_fh}; $S{ticket} = undef }
    $lock->release if $lock;
}

sub internal_error {
    my ($e) = @_;
    $e //= 'unknown error';
    $e =~ s/\s+$//;
    if ($S{phase} eq 'running') {
        # Never reached for errors while the job runs (they are logged and the
        # wrapper keeps waiting); kept as a last resort.
        print STDERR "heavy.sh: internal error while the command ran: $e\n";
        log_event('internal-error', error => $e, phase => $S{phase});
        exit 125;
    }
    eval { abandon_all() };
    log_event('internal-error', error => $e, phase => $S{phase});
    print STDERR "heavy.sh: internal error: $e\n";
    print STDERR "heavy.sh: the command was NOT run and no slot is held (exit 125)\n" unless $S{phase} eq 'start';
    exit 125;
}

sub command_found {
    my ($c) = @_;
    return -f $c && -x _ if $c =~ m{/};
    for my $d (split /:/, $ENV{PATH} // '') {
        my $p = ($d eq '' ? '.' : $d) . "/$c";
        return 1 if -f $p && -x _;
    }
    return 0;
}

sub logical_cwd {
    my $phys = getcwd() // '?';
    my $pwd = $ENV{PWD};
    if (defined $pwd && $pwd =~ m{^/}) {
        my $r = abs_path($pwd);
        return $pwd if defined $r && $r eq $phys;
    }
    return $phys;
}

sub run_command {
    my @cmd = @_;
    $S{phase} = 'command';
    my %o = (need => $ENV{HEAVY_NEED} // 1, prio => $ENV{HEAVY_PRIO}, class => $ENV{HEAVY_CLASS} // 'normal',
             front => ($ENV{HEAVY_FRONT} // '') =~ /^(1|yes|true)$/i ? 1 : 0, tag => $ENV{HEAVY_TAG});
    usage_error("--need/HEAVY_NEED must be a positive integer") unless $o{need} =~ /^[1-9]\d*$/;
    usage_error("HEAVY_CLASS must be short or normal") unless $o{class} =~ /^(short|normal)$/;
    usage_error("HEAVY_PRIO must be low or normal") if defined $o{prio} && $o{prio} !~ /^(low|normal)$/;
    # Fail now rather than after hours in the queue (v1 failed only after the wait).
    unless (command_found($cmd[0])) { print STDERR "heavy.sh: $cmd[0]: command not found\n"; exit 127 }
    my $cmdline = logical_cwd() . ': ' . join(' ', @cmd);
    my $cmdlog = length($cmdline) > 2000 ? substr($cmdline, 0, 2000) . '...' : $cmdline;
    $S{phase} = 'config';
    my $conf = conf();

    if (defined $ENV{HEAVY_SLOTS} && $ENV{HEAVY_SLOTS} ne $conf->{slots}) {
        print STDERR "heavy.sh: HEAVY_SLOTS=$ENV{HEAVY_SLOTS} ignored; heavy.conf sets $conf->{slots}\n";
        log_event('ignored-env', heavy_slots => $ENV{HEAVY_SLOTS}, cmd => $cmdlog);
    }
    my $prio = $o{prio} // ((grep { join(' ', @cmd) =~ $_ } @{$conf->{auto_low}}) ? 'low' : 'normal');

    # Nested call inside a live lease: run inline in the caller's unit instead
    # of waiting for a slot the caller already holds (which would deadlock when
    # slots are full). When the unit is busy (a parallel nested call), queue
    # for a slot of our own and keep trying the unit while waiting.
    my $parent;
    if (defined $ENV{HEAVY_LEASE} && $ENV{HEAVY_LEASE} =~ /^L\d+$/ && held("$ROOT/leases/$ENV{HEAVY_LEASE}.lock")) {
        $parent = $ENV{HEAVY_LEASE};
        if (my $hold = inline_try($parent)) { run_inline($parent, $hold, $prio, $conf, $cmdlog, undef, @cmd) }
    }

    my $fits = sub { my ($c) = @_; $o{need} <= $c->{slots} || ($o{class} eq 'short' && $o{need} <= $c->{short_slots}) };
    usage_error("--need $o{need} exceeds the $conf->{slots} slots set in heavy.conf") unless $fits->($conf);

    # ---- signals: before the job runs, TERM/INT/HUP abandon the request
    my $hup_ignored = ($SIG{HUP} // '') eq 'IGNORE';    # nohup: stays ignored
    my @pending;
    my $on_signal = sub {
        my ($sig) = @_;
        if ($S{job}) { kill $sig, $S{job}; push @pending, "fwd-$sig" } else { push @pending, $sig }
    };
    $SIG{$_} = $on_signal for qw(TERM INT);
    $SIG{HUP} = $on_signal unless $hup_ignored;
    my $sigexit = sub { my %n = (HUP => 1, INT => 2, TERM => 15); 128 + ($n{$_[0]} // 15) };

    # ---- enqueue
    $S{phase} = 'enqueue';
    my $enqueued = time;
    my $seq;
    {
        my $lock = lock_state();
        mkdir "$ROOT/queue";
        -d "$ROOT/queue" or die "cannot create $ROOT/queue: $!\n";
        my $n = slurp("$ROOT/seq") // 0;
        $n = 0 unless $n =~ /^\d+$/;
        for (glob("$ROOT/queue/*"), glob("$ROOT/leases/L*.lock")) {
            my ($k) = basename($_) =~ /^L?(\d+)(?:\.lock)?$/ or next;
            $n = $k if $k > $n;
        }
        for my $try (1 .. 50) {
            $seq = $n + $try;
            my $file = sprintf('%s/queue/%09d', $ROOT, $seq);
            if (my $fh = create_locked($file)) { $S{ticket} = $file; $S{ticket_fh} = $fh; last }
        }
        die "cannot create a queue ticket in $ROOT/queue: $!\n" unless $S{ticket};
        spit("$ROOT/seq", "$seq\n") or die "cannot write $ROOT/seq: $!\n";
        my $fh = $S{ticket_fh};
        print {$fh} $JSON->encode({ seq => $seq, rank => $o{front} ? 0 : 1, need => 0 + $o{need}, class => $o{class},
            prio => $prio, pid => $$, since => iso_s($enqueued), cmd => $cmdlog, tag => $o{tag} }) or die "cannot write ticket: $!\n";
        $fh->flush;
        $lock->release;
    }
    my $id = sprintf('L%09d', $seq);
    log_event('enqueue', lease => $id, need => 0 + $o{need}, class => $o{class}, prio => $prio,
              front => $o{front} ? \1 : \0, tag => $o{tag}, cmd => $cmdlog, $parent ? (nested_in => $parent) : ());

    # ---- wait for admission: strict FIFO per lane (front tickets first)
    $S{phase} = 'waiting';
    my ($lane, $last_reason, $v1_defer_since, $v1_expired_logged, $prev_poll, %stall_logged);
    my $polls = 0;
    while (1) {
        $polls++;
        if (@pending) {
            my $sig = $pending[0];
            abandon_all();
            log_event('abandon', lease => $id, signal => $sig, waited => 0 + sprintf('%.1f', time - $enqueued));
            exit $sigexit->($sig);
        }
        $conf = conf();
        my $nap = $conf->{poll_seconds};
        if ($parent) {
            # the unit of our level became free: run inline after all
            if (!held("$ROOT/leases/$parent.lock")) {
                $parent = undef;
            } elsif (my $hold = inline_try($parent)) {
                my $lock = lock_state();
                unlink $S{ticket};
                close $S{ticket_fh};
                $S{ticket} = undef;
                $lock->release;
                run_inline($parent, $hold, $prio, $conf, $cmdlog, time - $enqueued, @cmd);
            }
        }
        unless ($fits->($conf)) {
            # heavy.conf was changed under a waiting ticket: it can never be admitted
            abandon_all();
            log_event('need-exceeds-slots', lease => $id, need => 0 + $o{need}, slots => 0 + $conf->{slots},
                      short_slots => 0 + $conf->{short_slots}, waited => 0 + sprintf('%.1f', time - $enqueued));
            print STDERR "heavy.sh: --need $o{need} exceeds the $conf->{slots} slots now set in heavy.conf\n",
                         "heavy.sh: the command was NOT run and no slot is held (exit 125)\n";
            exit 125;
        }
        my $lock = lock_state();
        my $this_poll = time;
        utime undef, undef, $S{ticket};    # "still polling" for stall_limit
        my $c = census($conf);
        my $limit = stall_limit($conf);
        my @all = @{$c->{tickets}};
        # Another waiter is passed over only if it missed `limit` seconds of
        # polls while this one kept polling: its last touch is older than our
        # own previous poll minus the limit. A pause of every waiter at once (a
        # system sleep, a stopped process group, a long wait for state.lock)
        # moves our previous poll back too, so it never reorders the queue; a
        # first poll passes nobody.
        my @q = grep { ($_->{seq} // 0) == $seq || !defined $prev_poll || ($_->{touched} // 0) >= $prev_poll - $limit } @all;
        $prev_poll = $this_poll;
        my ($pos) = grep { ($q[$_]{seq} // 0) == $seq } 0 .. $#q;
        die "own ticket vanished from the queue\n" unless defined $pos;
        if ($pos == 0) {
            for my $t (@all) {
                last if ($t->{seq} // 0) == $seq;
                next if $stall_logged{$t->{seq} // '?'}++;
                log_event('head-stalled', lease => $id, stalled => $t->{seq}, stalled_pid => $t->{pid},
                          idle => 0 + sprintf('%.1f', $t->{idle} // 0));
            }
        }
        # Short lane: the first short ticket that the lane can serve; a short
        # job prefers the short slot and leaves the normal one to the queue.
        my @qs = grep { ($_->{class} // '') eq 'short' && ($_->{need} // 1) <= $conf->{short_slots} } @q;
        my $short_head = $o{class} eq 'short' && @qs && $qs[0]{seq} == $seq;
        my @pick;
        if ($short_head && @{$c->{free_short}} >= $o{need}) {
            ($lane, @pick) = ('short', map { "s$_" } @{$c->{free_short}}[0 .. $o{need} - 1]);
        } elsif ($pos == 0 && @{$c->{free_normal}} >= $o{need}) {
            ($lane, @pick) = ('normal', map { "$_" } @{$c->{free_normal}}[0 .. $o{need} - 1]);
        }
        # A v1 waiter that arrived before this ticket keeps its place: leave it
        # enough free normal slots for up to v1_defer_seconds (v1 polls every 20 s).
        my $deferring = 0;
        if (@pick && $lane eq 'normal' && !$o{front}) {
            my $older = older_v1_waiters($c, $enqueued, $polls > 1);
            if (@$older && @{$c->{free_normal}} - $o{need} < @$older) {
                $v1_defer_since //= time;
                if (time - $v1_defer_since < $conf->{v1_defer_seconds}) {
                    $deferring = 1;
                    @pick = ();
                    if (($last_reason // '') ne 'v1-waiter') {
                        log_event('defer', lease => $id, reason => 'v1-waiter', v1_waiters => $older, occupied => $c->{occupied});
                        $last_reason = 'v1-waiter';
                    }
                } elsif (!$v1_expired_logged++) {
                    log_event('v1-defer-expired', lease => $id, v1_waiters => $older,
                              seconds => 0 + sprintf('%.1f', time - $v1_defer_since));
                }
            }
        }
        unless ($deferring || @pick) { $v1_defer_since = undef; $v1_expired_logged = 0 }
        if (@pick) {
            my ($ok, $reason, $m) = mem_ok($conf, $c->{occupied});
            if ($ok) {
                mkdir "$ROOT/leases";
                my $lfh = create_locked("$ROOT/leases/$id.lock") or die "cannot create lease lock $id: $!\n";
                $S{lease} = $id;
                $S{lease_fh} = $lfh;
                mkdir "$ROOT/leases/$id";
                spit("$ROOT/leases/$id/granted", "0\n");
                for my $name (@pick) { take_slot($name, $id, $cmdline) ? push(@{$S{slots}}, $name) : last }
                if (@{$S{slots}} == @pick) {
                    unlink $S{ticket};
                    close $S{ticket_fh};
                    $S{ticket} = undef;
                    $lock->release;
                    log_event('admit', lease => $id, slots => [@{$S{slots}}], lane => $lane, prio => $prio,
                              waited => 0 + sprintf('%.1f', time - $enqueued), memory => $reason, mem => $m,
                              occupied_before => $c->{occupied}, cmd => $cmdlog);
                    last;
                }
                # A v1 waiter took one of the indices since the census: undo, retry.
                drop_slot($_, $id) for @{$S{slots}};
                $S{slots} = [];
                remove_flat_dir("$ROOT/leases/$id");
                unlink "$ROOT/leases/$id.lock";
                close $S{lease_fh};
                $S{lease} = $S{lease_fh} = undef;
                log_event('admit-retry', lease => $id, wanted => \@pick);
                $nap = 0.2;
            } else {
                if (($last_reason // '') ne $reason) {
                    log_event('defer', lease => $id, reason => $reason, mem => $m, occupied => $c->{occupied});
                    $last_reason = $reason;
                }
                # No rate yet: one more sample a second later gives one.
                $nap = 1 if $reason eq 'swap-rate-unknown';
            }
        }
        $lock->release;
        sleep $nap unless @pending;
    }

    # Same line as v1 (one per slot), so existing logs and greps keep working.
    my $now_s = iso_s();
    print STDERR "heavy.sh: slot $_ acquired $now_s\n" for @{$S{slots}};
    if (@pending) {
        my $sig = $pending[0];
        abandon_all();
        log_event('abandon', lease => $id, signal => $sig, after => 'admit');
        exit $sigexit->($sig);
    }

    # ---- run
    $S{phase} = 'starting';
    my $guard = start_guardian($id);
    $S{guard} = $guard;
    log_event('guardian-missing', lease => $id, error => "$!") unless defined $guard;
    $SIG{CHLD} = sub { };    # wakes the wait loop when the job ends
    my $started = time;
    my $job = fork;
    die "cannot fork: $!\n" unless defined $job;
    if ($job == 0) {
        eval {
            # The job inherits the lease lock: if the wrapper is killed, the slots
            # stay held until the job (and anything it leaves running) ends.
            my $flags = fcntl($S{lease_fh}, F_GETFD, 0);
            fcntl($S{lease_fh}, F_SETFD, $flags & ~FD_CLOEXEC);
            $ENV{HEAVY_LEASE} = $id;
            $ENV{HEAVY_LEASE_DIR} = "$ROOT/leases/$id";
            $ENV{HEAVY_SLOTS_HELD} = scalar @{$S{slots}};
            delete @ENV{qw(HEAVY_FRONT HEAVY_CLASS HEAVY_NEED HEAVY_TAG HEAVY_PRIO HEAVY_NESTED)};
            my @run = $prio eq 'low' ? ($conf->{taskpolicy}, '-c', 'utility', '--', @cmd) : @cmd;
            POSIX::sigprocmask(POSIX::SIG_SETMASK(), $MASK0);    # the mask heavy.sh started with
            { no warnings 'exec'; exec { $run[0] } @run; }
            print STDERR "heavy.sh: cannot run $run[0]: $!\n";
            POSIX::_exit($!{ENOENT} ? 127 : 126);
        };
        POSIX::_exit(125);
    }
    $S{job} = $job;
    $S{phase} = 'running';
    kill $_, $job for grep { !/^fwd-/ } @pending;    # arrived between admission and fork

    my ($status, $peak_rss, $over_short) = (undef, 0, 0);
    my ($ended, $leftover_since, $lost_since, $fwd_from);
    my $granted_written = 0;    # `granted` was written as 0 at admission
    my $next_poll = 0;
    my $next_sample = time + 1;    # early first sample: a swap-out baseline for the next waiter
    while (1) {
        unless (defined $status) {
            my $r = waitpid($job, WNOHANG);
            if ($r == $job) { $status = $?; $S{job} = undef; $ended = time }
            elsif ($r == -1) { $status = 255 << 8; $S{job} = undef; $ended = time; log_event('internal-error', lease => $id, error => "waitpid: $!") }
        }
        if (defined $status) {
            # Every heavy.sh call made inside this lease must have ended too: one
            # left running in the background still uses this lease's slots.
            unless ($S{nested_fh}) { sysopen($S{nested_fh}, "$ROOT/leases/$id/nested", O_RDWR | O_CREAT, 0644) or $S{nested_fh} = undef }
            last unless $S{nested_fh};
            if (flock($S{nested_fh}, LOCK_EX | LOCK_NB)) {
                # No inline call is left, and none can start. One killed with
                # kill -9 left its marker unheld: its command holds the
                # inherited lease lock and may still run in this lease. Then
                # give up our own hold on the lease lock and keep the slots
                # until nobody else holds it. The guardian stays: it leaves
                # the release to us while we live, and takes over (as after
                # any kill of the wrapper) if we are killed meanwhile.
                unless ($lost_since) {
                    my @lost = nested_lost($id);
                    last unless @lost;
                    $lost_since = time;
                    log_event('nested-lost', lease => $id, inline => \@lost,
                              status => WIFEXITED($status) ? WEXITSTATUS($status) : 128 + WTERMSIG($status));
                    close $S{lease_fh};
                    $S{lease_fh} = undef;
                }
                last unless held("$ROOT/leases/$id.lock");
                # Still held. A nested call queued for a slot of its own holds
                # the inherited lock too: let it run inline (the unit of the
                # killed call is free), or it would wait for our slot forever.
                flock($S{nested_fh}, LOCK_UN);
            } else {
                unless ($leftover_since) {
                    $leftover_since = time;
                    $fwd_from = @pending;
                    log_event('leftover', lease => $id, inline => [inline_pids($id)],
                              status => WIFEXITED($status) ? WEXITSTATUS($status) : 128 + WTERMSIG($status));
                }
                while ($fwd_from < @pending) {
                    my $sig = $pending[$fwd_from++];
                    next if $sig =~ /^fwd-/;
                    kill $sig, $_ for inline_pids($id);
                }
            }
        }
        if ($guard && waitpid($guard, WNOHANG) == $guard) {
            # Reaped: forget the pid (it may be reused) and say so (after
            # nested-lost it ends by itself once the lease lock is free).
            log_event('guardian-lost', lease => $id, guardian_pid => $guard, status => $?) unless $lost_since;
            $guard = $S{guard} = undef;
        }
        my $now = time;
        if ($now >= $next_poll) {
            $next_poll = $now + $conf->{lease_poll_seconds};
            eval {
                my $w = slurp("$ROOT/leases/$id/want");
                $w = 0 unless defined $w && $w =~ /^\d+$/;
                if ($w != @{$S{extra}} || @{$S{extra}}) {
                    $conf = conf();
                    my $lock = lock_state();
                    my $c = census($conf);
                    while (@{$S{extra}} > $w) {
                        my $name = pop @{$S{extra}};
                        drop_slot($name, $id);
                        log_event('shrink', lease => $id, slot => $name, held => @{$S{slots}} + @{$S{extra}});
                    }
                    # Anyone waiting (a ticket, or a v1 waiter, which cannot queue)
                    # withdraws the offer of extra slots.
                    my $others = @{$c->{tickets}} ? 1 : 0;
                    if (!$others && ($w > @{$S{extra}} || @{$S{extra}})) {
                        my $v1w = $c->{v1_waiters}->(0);
                        $others = (!$v1w || @$v1w) ? 1 : 0;
                    }
                    if ($w > @{$S{extra}} && !$others && @{$c->{free_normal}}) {
                        my ($ok, $reason) = mem_ok($conf, $c->{occupied});
                        my $name = "$c->{free_normal}[0]";
                        if ($ok && take_slot($name, $id, "$cmdline (extra)", 1)) {
                            push @{$S{extra}}, $name;
                            log_event('grow', lease => $id, slot => $name, held => @{$S{slots}} + @{$S{extra}}, memory => $reason);
                        }
                    }
                    my $g = $others ? 0 : scalar @{$S{extra}};
                    if ($g != $granted_written) {
                        spit("$ROOT/leases/$id/granted", "$g\n");
                        $granted_written = $g;
                    }
                    $lock->release;
                }
                1;
            } or log_event('internal-error', lease => $id, phase => 'lease-poll', error => "$@");
        }
        if ($now >= $next_sample) {
            $next_sample = $now + $conf->{sample_seconds};
            eval {
                unless (defined $status) {
                    my $rss = tree_rss($conf, $job);
                    $peak_rss = $rss if $rss > $peak_rss;
                }
                mem_record(mem_sample($conf));    # keeps the swap-out baseline fresh
                if ($lane eq 'short' && !$over_short && $now - $started > $conf->{short_max_seconds}) {
                    $over_short = 1;
                    log_event('short-overrun', lease => $id, seconds => int($now - $started), limit => 0 + $conf->{short_max_seconds});
                }
                1;
            } or log_event('internal-error', lease => $id, phase => 'sample', error => "$@");
        }
        # SIGCHLD cuts the nap short, but it may have arrived during the work
        # above: look again first, and never nap longer than 0.25 s.
        unless (defined $status) {
            my $r = waitpid($job, WNOHANG);
            if ($r == $job) { $status = $?; $S{job} = undef; $ended = time; next }
        }
        my $until = $next_poll < $next_sample ? $next_poll : $next_sample;
        my $nap = $until - time;
        sleep($nap > 0.25 ? 0.25 : $nap > 0.01 ? $nap : 0.01);
    }

    # ---- release
    $S{phase} = 'release';
    stop_guardian();
    eval {
        my $lock = lock_state(within => $RELEASE_LOCK_SECONDS);
        log_event('state-lock-stuck', lease => $id, phase => 'release', seconds => $RELEASE_LOCK_SECONDS) unless $lock;
        drop_slot($_, $id) for @{$S{slots}}, @{$S{extra}};
        remove_flat_dir("$ROOT/leases/$id");
        unlink "$ROOT/leases/$id.lock";
        close $S{lease_fh} if $S{lease_fh};
        $lock->release if $lock;
        1;
    } or do {
        # The lease lock closes when this process exits; the next census reclaims.
        log_event('internal-error', lease => $id, phase => 'release', error => "$@");
    };
    my $code = WIFEXITED($status) ? WEXITSTATUS($status) : 128 + WTERMSIG($status);
    my @fwd = map { /^fwd-(.*)/ ? $1 : () } @pending;
    log_event('release', lease => $id, slots => [@{$S{slots}}], status => $code, signal => $fwd[0],
              seconds => 0 + sprintf('%.1f', ($ended // time) - $started), peak_tree_rss_kib => $peak_rss, prio => $prio, lane => $lane,
              $leftover_since ? (leftover_seconds => 0 + sprintf('%.1f', time - $leftover_since)) : (),
              $lost_since ? (nested_lost_seconds => 0 + sprintf('%.1f', time - $lost_since)) : ());
    exit $code;
}

sub tree_rss {
    my ($conf, $root) = @_;
    my (%kids, %rss);
    open my $ps, '-|', $conf->{ps}, '-Ao', 'pid=,ppid=,rss=' or return 0;
    while (<$ps>) { my ($p, $pp, $r) = split; next unless defined $r; push @{$kids{$pp}}, $p; $rss{$p} = $r }
    close $ps;
    my ($sum, @todo) = (0, $root);
    while (defined(my $p = shift @todo)) { $sum += $rss{$p} // 0; push @todo, @{$kids{$p} // []} }
    return $sum;    # KiB
}

# ---------------------------------------------------------------- main

# Options only before the command. The wrapper's process arguments stay
# exactly what the caller typed, so `pgrep -f 'heavy.sh <what you typed>'`
# matches it (v1 calls have no options).
sub main {
    my @args = @_;
    while (@args && $args[0] =~ /^--/) {
        my $a = shift @args;
        last if $a eq '--';
        if ($a eq '--status')  { return status(@args && $args[0] eq '--json', 0) }
        if ($a eq '--reclaim') { return status(@args && $args[0] eq '--json', 1) }
        if ($a eq '--check')   { return check_conf() }
        if ($a eq '--version') { print "heavy.sh $VERSION\n"; return 0 }
        if ($a eq '--help')    { print usage(); return 0 }
        if ($a eq '--want') {
            my $n = shift @args;
            my $w;
            if (@args && $args[0] eq '--wait') { shift @args; $w = shift @args }
            return want($n, $w);
        }
        if    ($a eq '--short')  { $ENV{HEAVY_CLASS} = 'short' }
        elsif ($a eq '--front')  { $ENV{HEAVY_FRONT} = 1 }
        elsif ($a eq '--low')    { $ENV{HEAVY_PRIO} = 'low' }
        elsif ($a eq '--normal') { $ENV{HEAVY_PRIO} = 'normal' }
        elsif ($a eq '--need')   { $ENV{HEAVY_NEED} = shift(@args) // '' }
        elsif ($a =~ /^--need=(.*)$/) { $ENV{HEAVY_NEED} = $1 }
        elsif ($a eq '--tag')    { $ENV{HEAVY_TAG} = shift(@args) // '' }
        elsif ($a =~ /^--tag=(.*)$/)  { $ENV{HEAVY_TAG} = $1 }
        else { usage_error("unknown option $a") }
    }
    usage_error('no command given') unless @args;
    return run_command(@args);
}

if ($GUARD) {
    eval { guardian(@$GUARD); 1 } or log_event('internal-error', phase => 'guardian', lease => $GUARD->[0], error => "$@");
    exit 0;
}
my $rc = eval { main(@ARGV) };
internal_error($@) unless defined $rc;
exit $rc;

__END__
