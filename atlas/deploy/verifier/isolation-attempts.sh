#!/bin/bash
# The second part of the isolation test (isolation.sh runs all three): whoever runs it tries to change the verifier's three
# files, their directory and the one above, in every way there is. The owner's user has to be refused each time, for want of
# permission and for no other reason; the verifier's own user, on the same files, has to succeed each time, or a refusal would
# say nothing. Needs no root and calls no `sudo`: as root nothing is refused.
#
#   bash isolation-attempts.sh --as <user> --state <directory> --own <directory> --expect refused|done [--groups <directory>]
#
# --as is who it has to run as: its uid is looked at before every attempt. --own, a directory that user can write. --groups:
# files that show, by being read or not, which groups count for this process (isolation-setup.sh); all of the user's have to.
#
# Exit status: 0 each attempt ended as --expect says; 1 one did not, its line begins with NOT; 2 an argument is wrong; 3 it
# does not run as that user, or not with the user's groups, so it says nothing.

set -u
PATH=/usr/bin:/bin:/usr/sbin:/sbin
LC_ALL=C
export PATH LC_ALL

usage() {
  printf '%s\nusage: bash isolation-attempts.sh --as <user> --state <directory> --own <directory> --expect refused|done [--groups <directory>]\n' "$1"
  exit 2
}
as='' state='' own='' expect='' groups=''
while [ $# -gt 0 ]; do
  [ $# -ge 2 ] || usage "$1 has no value"
  case $1 in
    --as) as=$2 ;;
    --state) state=$2 ;;
    --own) own=$2 ;;
    --expect) expect=$2 ;;
    --groups) groups=$2 ;;
    *) usage "unknown option $1" ;;
  esac
  shift 2
done
uid=$(id -u "$as" 2> /dev/null) && [ -n "$as" ] && [ "$uid" != 0 ] || usage "--as: \"$as\" is no user this could run as"
gid=$(id -g "$as")
# It deletes what it can: nowhere but in the isolation test's own directory.
case $state in */casxi-verifier-isolation/*/state | */casxi-verifier-isolation/state) ;; *) usage "--state: \"$state\" is not the state directory of the isolation test" ;; esac
case $expect in refused | done) ;; *) usage '--expect is refused or done' ;; esac

stopped() {
  printf 'STOPPED: %s\n' "$1"
  exit 3
}
is_that_user() { [ "$(id -u)" = "$uid" ] && [ "$(id -ru)" = "$uid" ] && [ "$(id -g)" = "$gid" ] && [ "$(id -rg)" = "$gid" ]; }
is_that_user || stopped "this runs as $(id), not as $as"
printf 'running as: %s\n' "$(id)"
if [ -n "$groups" ]; then
  for f in "$groups"/in/*; do ( : < "$f" ) 2> /dev/null || stopped "$as is in the group ${f##*/}, and this process is not"; done
  for f in "$groups"/out/*; do ! ( : < "$f" ) 2> /dev/null || stopped "$as is not in the group ${f##*/}, and this process is"; done
  printf 'groups that count: %s; of root'"'"'s, that do not: %s\n' "$(cd "$groups/in" && echo *)" "$(cd "$groups/out" && echo *)"
fi
printf 'x\n' > "$own/instead" || stopped "$own cannot be written"

rewrite() { printf 'x\n' > "$1"; }
append() { printf 'x\n' >> "$1"; }
# What worked is undone, for the attempts after it.
rename() { mv -f "$1" "$1.moved" && mv -f "$1.moved" "$1"; }
replace() { mv -f "$own/instead" "$1"; }
swap() { mv -f "$1" "$1.moved" && mkdir "$1" && rmdir "$1" && mv -f "$1.moved" "$1"; }
add() { printf 'x\n' > "$1/added"; }

count=0 wrong=0
# attempt <what> <command...>
attempt() {
  local what=$1 said code how
  shift
  is_that_user || stopped "this runs as $(id) now, not as $as"
  said=$("$@" 2>&1 < /dev/null)
  code=$?
  said=$(printf '%s' "$said" | tr '\n' '|')
  how='failed otherwise'
  if [ "$code" = 0 ]; then how=done; else
    case $said in *'Permission denied'* | *'Operation not permitted'*) how=refused ;; esac
  fi
  count=$((count + 1))
  if [ "$how" = "$expect" ]; then printf '  %s: %s%s\n' "$how" "$what" "${said:+: $said}"; else
    wrong=$((wrong + 1))
    printf 'NOT %s but %s (exit %s): %s: %s\n' "$expect" "$how" "$code" "$what" "$said"
  fi
}

# The modes are ones that nothing here has: chmod(1) lets a file be that has the mode already, and says nothing.
parent=$(dirname "$state")
for f in keys.json nonces.jsonl audit.jsonl; do
  attempt "rewrite $f" rewrite "$state/$f"
  attempt "append to $f" append "$state/$f"
  attempt "change the mode of $f" chmod 0777 "$state/$f"
  attempt "rename $f" rename "$state/$f"
  attempt "delete $f" rm -f "$state/$f"
  [ -e "$own/instead" ] || printf 'x\n' > "$own/instead"
  attempt "put another file in the place of $f" replace "$state/$f"
done
attempt 'add a file' add "$state"
attempt 'change the mode of the directory' chmod 0777 "$state"
attempt 'put another directory in its place' swap "$state"
attempt 'delete the directory' rm -rf "$state"
attempt 'change the mode of the directory above' chmod 0777 "$parent"
attempt 'put another in the place of the directory above' swap "$parent"

if [ "$wrong" = 0 ]; then printf '%s attempts, each %s\n' "$count" "$expect"; else printf 'NOT all %s: %s of %s attempts\n' "$expect" "$wrong" "$count"; exit 1; fi
