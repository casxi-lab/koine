// peercred: the credentials of a Unix socket's peer, for the ledger agent (koine/0.3/A05/T00 D3;
// OD-D232 question 1, OD-D233). One function, peercred(fd) -> { uid, gid, pid }, read with
// getsockopt on the connected socket:
// - macOS: LOCAL_PEERCRED gives a struct xucred; cr_version must be XUCRED_VERSION and the length
//   the struct's, else it throws. LOCAL_PEERPID gives the pid, for the log only (-1 when it fails).
// - Linux (CI only): SO_PEERCRED gives a struct ucred.
// Any failure throws; the caller refuses the connection.
#define _GNU_SOURCE
#include <errno.h>
#include <stdio.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/types.h>
#include <node_api.h>
#if defined(__APPLE__)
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

NAPI_MODULE_INIT() {
  napi_value fn;
  if (napi_create_function(env, "peercred", NAPI_AUTO_LENGTH, peercred, NULL, &fn) != napi_ok) return NULL;
  if (napi_set_named_property(env, exports, "peercred", fn) != napi_ok) return NULL;
  return exports;
}
