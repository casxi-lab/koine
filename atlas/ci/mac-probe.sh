#!/bin/bash
# What a Mac of GitHub's has, and what macOS says there, asked once before the installers go by it (koine/0.4/A02/T01): is somebody logged
# in at its screen; how a directory is left out of the backups, by which of tmutil's two ways, and whether that wants Full Disk
# Access; whether Node's fsync is F_FULLFSYNC; and whether a Node can be had here that loads a library which is not the system's.
# It judges nothing, and goes once its answers are in ../deploy/README.md and in ../ci/verifier-mac.sh.
#
#   /bin/bash atlas/ci/mac-probe.sh <node>

set -u
[ $# = 1 ] && [ "${GITHUB_ACTIONS:-}" = true ] || { echo 'for the workflow verifier-mac: <node>'; exit 2; }
node=$1 me=$(id -un) uid=$(id -u) gid=$(id -g)
top=$(sudo mktemp -d /Library/casxi-probe.XXXXXX)
sudo chmod 0755 "$top"
mine=$(mktemp -d "$HOME/casxi-probe.XXXXXX")
# show <command...>: it, what it says and what it ends with.
show() {
  local said code
  said=$("$@" 2>&1)
  code=$?
  printf '$ %s\n' "$*"
  [ -z "$said" ] || printf '%s\n' "$said" | sed -n '1,25s/^/    /p'
  printf '    => %s\n' "$code"
}
part() { printf '\n== %s\n' "$1"; }

part 'who is logged in at the screen'
show stat -f '%Su' /dev/console
show launchctl managername
show launchctl manageruid
show launchctl print "gui/$uid"
show sudo launchctl print "gui/$uid"
show sudo launchctl print "user/$uid"
show ls -lde /Users "$HOME" "$HOME/Library/LaunchAgents" /Library/LaunchAgents

part 'who has Full Disk Access here'
show sudo sqlite3 '/Library/Application Support/com.apple.TCC/TCC.db' "select service, client, auth_value from access where service = 'kTCCServiceSystemPolicyAllFiles'"

part 'tmutil, from this step'
show tmutil destinationinfo
show sudo defaults read /Library/Preferences/com.apple.TimeMachine
sudo install -d -o _www -g _www -m 0700 "$top/system"
install -d -m 0700 "$mine/owner"
echo x > "$mine/owner/file"
show sudo tmutil isexcluded "$top/system"
show sudo tmutil addexclusion "$top/system"
show sudo tmutil isexcluded "$top/system"
show sudo tmutil isexcluded -X "$top/system"
show sudo xattr -l "$top/system"
show tmutil isexcluded "$top/system"
show tmutil isexcluded "$mine/owner"
show tmutil addexclusion "$mine/owner"
show tmutil isexcluded "$mine/owner"
show tmutil isexcluded "$mine/owner/file"
show xattr -l "$mine/owner"
show sudo tmutil isexcluded "$mine/owner"
show mv "$mine/owner" "$mine/moved"
show tmutil isexcluded "$mine/moved"
show tmutil isexcluded "$mine/owner"
show tmutil removeexclusion "$mine/moved"
show tmutil isexcluded "$mine/moved"
show tmutil addexclusion "$mine/nothing"
show ln -s "$mine/moved" "$mine/link"
show tmutil addexclusion "$mine/link"
show tmutil isexcluded "$mine/link" "$mine/moved"
show sudo tmutil removeexclusion "$top/system"
show sudo tmutil addexclusion -p "$top/system"
show sudo tmutil isexcluded "$top/system"
show sudo defaults read /Library/Preferences/com.apple.TimeMachine SkipPaths
show sudo tmutil removeexclusion -p "$top/system"
show sudo tmutil isexcluded "$top/system"
show tmutil addexclusion -p "$mine/moved"
show tmutil isexcluded "$mine/moved"

# By a program that nobody has given anything, started by launchd and so answerable for itself: as when the terminal of the
# owner's has no Full Disk Access. The first command shows whether macOS holds that against it here at all.
part 'the same by a program without Full Disk Access'
printf '#include <stdlib.h>\nint main(int c, char **v) { return system(v[1]) ? 1 : 0; }\n' > "$mine/run.c"
show cc -o "$mine/run" "$mine/run.c"
sudo install -o root -g wheel -m 0755 "$mine/run" "$top/run"
# job <domain> <where its file goes> <directory>
job() {
  local label=casxi.probe file=$2/casxi.probe.plist log=$3.log i
  cat > "$mine/job.sh" <<END
echo "it runs as \$(id -un)"
for c in 'head -c 16 "/Library/Application Support/com.apple.TCC/TCC.db"' 'ls "$HOME/Library/Safari"' 'tmutil addexclusion "$3"' 'tmutil isexcluded "$3"' 'xattr "$3"' 'tmutil removeexclusion "$3"' 'tmutil addexclusion -p "$3"' 'tmutil isexcluded "$3"' 'tmutil removeexclusion -p "$3"'; do
  echo "\$ \$c"; eval "\$c" 2>&1 | head -5 | cat -v; echo "    => \${PIPESTATUS[0]}"
done
echo THE END
END
  chmod 0755 "$mine/job.sh"
  sudo install -o root -g wheel -m 0644 "$mine/job.sh" "$top/job.sh"
  printf '<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>Label</key><string>%s</string><key>ProgramArguments</key><array><string>%s</string><string>/bin/bash %s</string></array><key>RunAtLoad</key><true/><key>StandardOutPath</key><string>%s</string><key>StandardErrorPath</key><string>%s</string></dict></plist>\n' \
    "$label" "$top/run" "$top/job.sh" "$log" "$log" | sudo tee "$file" > /dev/null
  show sudo launchctl bootstrap "$1" "$file"
  for i in $(seq 40); do sudo grep -q 'THE END' "$log" 2> /dev/null && break; sleep 0.5; done
  show sudo cat "$log"
  show sudo launchctl bootout "$1/$label"
  sudo rm -f "$file"
}
chmod 0755 "$mine"
job system /Library/LaunchDaemons "$top/system"
job "gui/$uid" /Library/LaunchAgents "$mine/moved"

part 'fsync'
cat > "$mine/fsync.js" <<'END'
const fs = require('node:fs'), fd = fs.openSync(process.argv[2], 'w');
setTimeout(() => {
  const at = process.hrtime.bigint();
  for (let i = 0; i < 20; i++) { fs.writeSync(fd, 'x'); fs.fsyncSync(fd); }
  console.log(process.pid, process.version, 'libuv', process.versions.uv, 'ms each:', Number(process.hrtime.bigint() - at) / 2e7);
}, Number(process.argv[3]));
END
show diskutil info /
show "$node" "$mine/fsync.js" "$mine/f" 0
show python3 -c 'import fcntl, os, sys, time
fd = os.open(sys.argv[1], os.O_CREAT | os.O_WRONLY)
for name, sync in (("fsync", lambda: os.fsync(fd)), ("F_FULLFSYNC", lambda: fcntl.fcntl(fd, fcntl.F_FULLFSYNC))):
    at = time.monotonic()
    for _ in range(20): os.write(fd, b"x"); sync()
    print(name, "ms each:", (time.monotonic() - at) * 50)' "$mine/f"
"$node" "$mine/fsync.js" "$mine/f" 6000 > /dev/null &
pid=$!
sudo fs_usage -w -t 9 -f filesys "$pid" > "$mine/usage" 2>&1
printf '$ sudo fs_usage -w -t 9 -f filesys <its process>\n'
grep -iE 'sync|fcntl' "$mine/usage" | head -6
printf '    => %s lines in all\n' "$(wc -l < "$mine/usage")"

part 'a Node that loads what is not the system'\''s'
show ls -l /opt/homebrew/bin/node
sudo cp "$node" "$top/node"
show otool -L "$top/node"
show codesign -dv --entitlements - "$top/node"
show sudo cc -dynamiclib -o "$top/c" -install_name "$top/c" -compatibility_version 1 -current_version 9999 -Wl,-reexport-lc++ -x c /dev/null
show sudo install_name_tool -change /usr/lib/libc++.1.dylib @executable_path/c "$top/node"
show sudo codesign -f -s - "$top/node"
show "$top/node" -p 'process.report.excludeNetwork = true; process.report.getReport().sharedObjects.filter(p => !/^.(usr.lib|System)./.test(p)).join(" ")'

sudo rm -rf "$top" "$mine"
echo
show ls -d /Library/casxi* "$HOME"/casxi*
