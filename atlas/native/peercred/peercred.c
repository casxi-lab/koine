// peercred: the credentials of a Unix socket's peer, for the ledger agent (koine/0.3/A05/T00 D3;
// OD-D232 question 1, OD-D233), and, on macOS, what the agent and its working-directory helper read
// of a process by its pid (koine/0.3/A05/T03 D3; OD-D388):
// - peercred(fd) -> { uid, gid, pid }, read with getsockopt on the connected socket:
//   - macOS: LOCAL_PEERCRED gives a struct xucred; cr_version must be XUCRED_VERSION and the length
//     the struct's, else it throws. LOCAL_PEERPID gives the pid (-1 when it fails; the agent then
//     refuses, for it recognises the project from that process's working directory).
//   - Linux (CI only): SO_PEERCRED gives a struct ucred.
// - macOS only, procinfo(pid) -> { uid, ruid, start, zombie }: sysctl KERN_PROC_PID, which needs no
//   right over the process: its effective and real uid, its start time (p_starttime, as
//   "<seconds>.<microseconds>", an opaque value compared for equality: the same pid with another start
//   is another process) and whether it has exited unreaped. No such process throws ESRCH.
// - macOS only, pidcwd(pid) -> string: proc_pidinfo PROC_PIDVNODEPATHINFO, the path of the process's
//   current directory; only the process's own user (or root) may read it (EPERM otherwise).
// - macOS only, footprint(pid) -> number: proc_pid_rusage, the bytes that count against the process
//   (ri_phys_footprint, what Activity Monitor calls its memory; not its resident size); only the
//   process's own user (or root) may read it. For the launcher (koine/0.4/A02/T01).
// Linux reads the same from /proc in JS (ledger/agent/proc.ts), so the Linux branch here stays as it
// was. Any failure throws; the caller refuses.
#define _GNU_SOURCE
#include <errno.h>
#include <stdio.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/types.h>
#include <node_api.h>
#if defined(__APPLE__)
#include <libproc.h>
#include <sys/proc_info.h>
#include <sys/sysctl.h>
#include <sys/ucred.h>
#include <sys/un.h>
#endif

static napi_value fail(napi_env env, const char *code, const char *what, int err) {
  char msg[160];
  if (err) snprintf(msg, sizeof msg, "%s: %s", what, strerror(err));
  else snprintf(msg, sizeof msg, "%s", what);
  napi_throw_error(env, code, msg);
  return NULL;
}

static int set_int(napi_env env, napi_value obj, const char *name, double v) {
  napi_value n;
  return napi_create_double(env, v, &n) == napi_ok && napi_set_named_property(env, obj, name, n) == napi_ok;
}

static napi_value peercred(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value argv[1];
  int32_t fd = -1;
  if (napi_get_cb_info(env, info, &argc, argv, NULL, NULL) != napi_ok || argc < 1 ||
      napi_get_value_int32(env, argv[0], &fd) != napi_ok || fd < 0) {
    return fail(env, "EINVAL", "peercred: the argument is not a file descriptor", 0);
  }
  double uid, gid, pid;
#if defined(__APPLE__)
  struct xucred cred;
  socklen_t len = sizeof cred;
  memset(&cred, 0, sizeof cred);
  if (getsockopt(fd, SOL_LOCAL, LOCAL_PEERCRED, &cred, &len) != 0) return fail(env, "EPEERCRED", "peercred: LOCAL_PEERCRED", errno);
  if (len != sizeof cred || cred.cr_version != XUCRED_VERSION) return fail(env, "EVERSION", "peercred: LOCAL_PEERCRED gave an unexpected xucred", 0);
  uid = cred.cr_uid;
  gid = cred.cr_ngroups > 0 ? cred.cr_groups[0] : -1;
  pid_t p = -1;
  socklen_t plen = sizeof p;
  pid = getsockopt(fd, SOL_LOCAL, LOCAL_PEERPID, &p, &plen) == 0 && plen == sizeof p ? p : -1;
#elif defined(__linux__)
  struct ucred cred;
  socklen_t len = sizeof cred;
  memset(&cred, 0, sizeof cred);
  if (getsockopt(fd, SOL_SOCKET, SO_PEERCRED, &cred, &len) != 0) return fail(env, "EPEERCRED", "peercred: SO_PEERCRED", errno);
  if (len != sizeof cred) return fail(env, "EVERSION", "peercred: SO_PEERCRED gave an unexpected length", 0);
  uid = cred.uid;
  gid = cred.gid;
  pid = cred.pid;
#else
  return fail(env, "ENOTSUP", "peercred: no peer credentials on this platform", 0);
#endif
  napi_value out;
  if (napi_create_object(env, &out) != napi_ok || !set_int(env, out, "uid", uid) || !set_int(env, out, "gid", gid) || !set_int(env, out, "pid", pid)) {
    return fail(env, "ENOMEM", "peercred: cannot build the result", 0);
  }
  return out;
}

#if defined(__APPLE__)
/** The pid argument: a positive integer, else throws EINVAL (returns 0). */
static int pid_arg(napi_env env, napi_callback_info info, pid_t *pid) {
  size_t argc = 1;
  napi_value argv[1];
  int32_t p = -1;
  if (napi_get_cb_info(env, info, &argc, argv, NULL, NULL) != napi_ok || argc < 1 ||
      napi_get_value_int32(env, argv[0], &p) != napi_ok || p <= 0) {
    fail(env, "EINVAL", "the argument is not a pid", 0);
    return 0;
  }
  *pid = p;
  return 1;
}

static napi_value procinfo(napi_env env, napi_callback_info info) {
  pid_t pid;
  if (!pid_arg(env, info, &pid)) return NULL;
  int mib[4] = { CTL_KERN, KERN_PROC, KERN_PROC_PID, pid };
  struct kinfo_proc kp;
  size_t len = sizeof kp;
  memset(&kp, 0, sizeof kp);
  if (sysctl(mib, 4, &kp, &len, NULL, 0) != 0) return fail(env, "EPROCINFO", "procinfo: sysctl KERN_PROC_PID", errno);
  if (len == 0 || kp.kp_proc.p_pid != pid) return fail(env, "ESRCH", "procinfo: no such process", 0);
  if (len != sizeof kp) return fail(env, "EVERSION", "procinfo: sysctl KERN_PROC_PID gave an unexpected length", 0);
  char start[48];
  snprintf(start, sizeof start, "%lld.%06d", (long long)kp.kp_proc.p_starttime.tv_sec, (int)kp.kp_proc.p_starttime.tv_usec);
  napi_value out, s, z;
  if (napi_create_object(env, &out) != napi_ok || !set_int(env, out, "uid", kp.kp_eproc.e_ucred.cr_uid) ||
      !set_int(env, out, "ruid", kp.kp_eproc.e_pcred.p_ruid) ||
      napi_create_string_utf8(env, start, NAPI_AUTO_LENGTH, &s) != napi_ok || napi_set_named_property(env, out, "start", s) != napi_ok ||
      napi_get_boolean(env, kp.kp_proc.p_stat == SZOMB, &z) != napi_ok || napi_set_named_property(env, out, "zombie", z) != napi_ok) {
    return fail(env, "ENOMEM", "procinfo: cannot build the result", 0);
  }
  return out;
}

static napi_value pidcwd(napi_env env, napi_callback_info info) {
  pid_t pid;
  if (!pid_arg(env, info, &pid)) return NULL;
  struct proc_vnodepathinfo vpi;
  memset(&vpi, 0, sizeof vpi);
  int n = proc_pidinfo(pid, PROC_PIDVNODEPATHINFO, 0, &vpi, sizeof vpi);
  if (n <= 0) {
    int err = errno;
    return fail(env, err == ESRCH ? "ESRCH" : err == EPERM ? "EPERM" : "EPIDCWD", "pidcwd: proc_pidinfo PROC_PIDVNODEPATHINFO", err);
  }
  if ((size_t)n != sizeof vpi) return fail(env, "EVERSION", "pidcwd: proc_pidinfo gave an unexpected length", 0);
  vpi.pvi_cdir.vip_path[sizeof vpi.pvi_cdir.vip_path - 1] = '\0';
  if (vpi.pvi_cdir.vip_path[0] != '/') return fail(env, "ENOENT", "pidcwd: the process has no current directory", 0);
  napi_value out;
  if (napi_create_string_utf8(env, vpi.pvi_cdir.vip_path, NAPI_AUTO_LENGTH, &out) != napi_ok) return fail(env, "ENOMEM", "pidcwd: cannot build the result", 0);
  return out;
}

static napi_value footprint(napi_env env, napi_callback_info info) {
  pid_t pid;
  if (!pid_arg(env, info, &pid)) return NULL;
  struct rusage_info_v0 ri;
  memset(&ri, 0, sizeof ri);
  if (proc_pid_rusage(pid, RUSAGE_INFO_V0, (rusage_info_t *)&ri) != 0) {
    int err = errno;
    return fail(env, err == ESRCH ? "ESRCH" : err == EPERM ? "EPERM" : "EFOOTPRINT", "footprint: proc_pid_rusage", err);
  }
  napi_value out;
  if (napi_create_double(env, (double)ri.ri_phys_footprint, &out) != napi_ok) return fail(env, "ENOMEM", "footprint: cannot build the result", 0);
  return out;
}
#endif

static int export_fn(napi_env env, napi_value exports, const char *name, napi_callback cb) {
  napi_value fn;
  return napi_create_function(env, name, NAPI_AUTO_LENGTH, cb, NULL, &fn) == napi_ok && napi_set_named_property(env, exports, name, fn) == napi_ok;
}

NAPI_MODULE_INIT() {
  if (!export_fn(env, exports, "peercred", peercred)) return NULL;
#if defined(__APPLE__)
  if (!export_fn(env, exports, "procinfo", procinfo) || !export_fn(env, exports, "pidcwd", pidcwd) ||
      !export_fn(env, exports, "footprint", footprint)) return NULL;
#endif
  return exports;
}
