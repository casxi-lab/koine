// The ledger agent runs as its own system user, and only that user reads its secrets: the signing
// key, the ledger token and (batch 3) the export key (inventory row 48). At start the agent refuses:
// - a secret that is not a regular file of its own user with no rights for group or others (0600 or
//   narrower); the file is opened without following a link and checked on the open descriptor, so
//   it cannot be swapped between the check and the read;
// - a socket directory that is not its own, or that group or others may write (the start record, D3:
//   the directory belongs to the agent's user, its group holds only the owner's user, mode 0750, so
//   the owner's user may connect but not replace the socket);
// - a TMPDIR that is not its own directory with mode 0700 (defence in depth: nothing the agent or a
//   library puts there is open to the owner's user), and a state directory likewise (its mirror and
//   queues are not keyed: whoever writes them steers the guards);
// - a config file or a native module (`peercred.node`) that is not a regular file of root or the
//   agent, or that group or others may write: the config names the module the agent loads, the
//   owner's uid and where the token goes, so its integrity is the code's (review N1).
// The working-directory helper (ledger/cwd-helper/, koine/0.3/A05/T03) checks its own socket directory
// and native module the same way, as the owner's user, and its directory also against the agent's
// primary group and others' rights (cwd-helper/helper.ts checkHelperSocketDir).

import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, type Stats } from 'node:fs';

export class SecretError extends Error {}

type StatOf = Pick<Stats, 'isFile' | 'isDirectory' | 'uid' | 'mode'>;
type Stat = (p: string) => StatOf;

/** Check an open file by its `fstat`: a regular file of `uid`, with no right for group or others. */
export function checkOwnFile(file: string, s: StatOf, uid = process.getuid!()): void {
  if (!s.isFile()) throw new SecretError(`${file} is not a regular file`);
  if (s.uid !== uid) throw new SecretError(`${file} belongs to uid ${s.uid}, not to the agent's uid ${uid}`);
  if ((s.mode & 0o077) !== 0) throw new SecretError(`${file} has mode ${(s.mode & 0o777).toString(8)}, wider than 600`);
}

/** The text of a secret file, after the checks above (`fstat` and `uid` injectable for tests). */
export function readSecret(file: string, uid = process.getuid!(), fstat: (fd: number) => StatOf = fstatSync): string {
  let fd: number;
  try {
    fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW);
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code === 'ELOOP' || code === 'EMLINK') throw new SecretError(`${file} is not a regular file (a symbolic link)`);
    throw e;
  }
  try {
    checkOwnFile(file, fstat(fd), uid);
    return readFileSync(fd, 'utf8').trim();
  } finally {
    closeSync(fd);
  }
}

/** Check the directory the socket lives in: the agent's (or the working-directory helper's: `who`), and neither group nor others may write it. */
export function checkSocketDir(dir: string, uid = process.getuid!(), stat: Stat = lstatSync, who = 'the agent\'s'): void {
  const s = stat(dir);
  if (!s.isDirectory()) throw new SecretError(`${dir} is not a directory`);
  if (s.uid !== uid) throw new SecretError(`${dir} belongs to uid ${s.uid}, not to ${who} uid ${uid}`);
  if ((s.mode & 0o022) !== 0) throw new SecretError(`${dir} has mode ${(s.mode & 0o777).toString(8)}: group or others may write it`);
}

/** Check an installed file (the config, `peercred.node`): a regular file, not a link, of root or the agent (or the helper: `who`), written by no one else. */
export function checkInstalledFile(file: string, uid = process.getuid!(), stat: Stat = lstatSync, who = 'the agent\'s'): void {
  const s = stat(file);
  if (!s.isFile()) throw new SecretError(`${file} is not a regular file`);
  if (s.uid !== 0 && s.uid !== uid) throw new SecretError(`${file} belongs to uid ${s.uid}, neither root nor ${who} uid ${uid}`);
  if ((s.mode & 0o022) !== 0) throw new SecretError(`${file} has mode ${(s.mode & 0o777).toString(8)}: group or others may write it`);
}

/** Check a private directory of the agent (`what` names it in the message): its own, mode 0700 (no right for group or others). */
export function checkPrivateDir(dir: string, what: string, uid = process.getuid!(), stat: Stat = lstatSync): void {
  const s = stat(dir);
  if (!s.isDirectory()) throw new SecretError(`${what} ${dir} is not a directory`);
  if (s.uid !== uid) throw new SecretError(`${what} ${dir} belongs to uid ${s.uid}, not to the agent's uid ${uid}`);
  if ((s.mode & 0o077) !== 0) throw new SecretError(`${what} ${dir} has mode ${(s.mode & 0o777).toString(8)}, not 700`);
}

/** Check the agent's TMPDIR: set, a directory of its own, mode 0700 (no right for group or others). */
export function checkTmpDir(dir: string | undefined, uid = process.getuid!(), stat: Stat = lstatSync): void {
  if (!dir) throw new SecretError('TMPDIR is not set (the plist sets it to the agent\'s own 0700 directory)');
  checkPrivateDir(dir, 'TMPDIR', uid, stat);
}
