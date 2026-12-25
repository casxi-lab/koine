#!/bin/sh
# ask-hook.sh <directory>: Claude Code's PreToolUse hook for the tool AskUserQuestion (deploy/README.md, Session states).
# It leaves the hook's input, as it comes, in a new file of <directory>, where the collector finds the question. It must
# never stand in the session's way: it prints nothing (what a hook prints may decide about the call), ends with 0 whatever
# happens (2 would block the question), opens no connection and holds no token. The directory is the collector's; without
# it there is nobody to read the question, and nothing is written.
{
  umask 077
  if [ -d "$1" ] && file=$(mktemp "$1/.asked.XXXXXXXX"); then
    # A question is a few kB. One larger than this is cut, which leaves no JSON, and the collector drops it.
    if head -c 65536 >"$file"; then mv "$file" "$1/${file##*/.}.json"; else rm -f "$file"; fi
  fi
  cat # the rest, so that the writer is not cut off
} >/dev/null 2>&1
exit 0
