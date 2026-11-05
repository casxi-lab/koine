#!/usr/bin/perl
# jobctl.pl PIDFILE CMD...: run CMD as a job in a process group of its own
# inside a new session (its parent, this process, is in another group of the
# same session), so that TSTP/TTIN/TTOU act on it as terminal job control
# would; without a terminal they are discarded for an orphaned group.
use strict; use warnings; use POSIX ();
my $pidfile = shift;
POSIX::setsid();
my $c = fork // die "fork: $!";
if ($c == 0) { setpgrp(0, 0); exec { $ARGV[0] } @ARGV; die "exec: $!" }
open my $f, '>', "$pidfile.tmp" or die; print {$f} "$c\n"; close $f; rename "$pidfile.tmp", $pidfile;
waitpid($c, 0);
exit($? & 127 ? 128 + ($? & 127) : $? >> 8);
