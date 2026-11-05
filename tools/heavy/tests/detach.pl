#!/usr/bin/perl
# detach.pl CMD...: run CMD without the inherited lease lock (every descriptor
# open on $HEAVY_LEASE_DIR.lock is closed first), as a process started with its
# inherited descriptors closed would run (Python's subprocess does that).
use strict; use warnings; use POSIX ();
my @lease = stat("$ENV{HEAVY_LEASE_DIR}.lock") or die "detach.pl: no lease lock: $!\n";
for my $fd (3 .. 255) {
    my @s = POSIX::fstat($fd) or next;
    POSIX::close($fd) if $s[0] == $lease[0] && $s[1] == $lease[1];
}
exec { $ARGV[0] } @ARGV or die "detach.pl: cannot run $ARGV[0]: $!\n";
