// The ledger agent runs as its own system user, and only that user reads its secrets: the signing
// key, the ledger token and (batch 3) the export key (inventory row 48). At start the agent refuses a
// secret that is not a regular file of its own user with no rights for group or others (0600 or
// narrower), and a socket directory that is not its own, or that group or others may write (the
// start record, D3: the directory belongs to the agent's user, its group holds only the owner's user,
// mode 0750, so the owner's user may connect but not replace the socket).

import { lstatSync, readFileSync, type Stats } from 'node:fs';

export class SecretError extends Error {}

type Stat = (p: string) => Pick<Stats, 'isFile' | 'isDirectory' | 'uid' | 'mode'>;

/** The text of a secret file, after the checks above (`stat` and `uid` injectable for tests). */
export function readSecret(file: string, uid = process.getuid!(), stat: Stat = lstatSync): string {
  const s = stat(file);
  if (!s.isFile()) throw new SecretError(`${file} is not a regular file`);
  if (s.uid !== uid) throw new SecretError(`${file} belongs to uid ${s.uid}, not to the agent's uid ${uid}`);
  if ((s.mode & 0o077) !== 0) throw new SecretError(`${file} has mode ${(s.mode & 0o777).toString(8)}, wider than 600`);
  return readFileSync(file, 'utf8').trim();
}

/** Check the directory the socket lives in: the agent's, and neither group nor others may write it. */
export function checkSocketDir(dir: string, uid = process.getuid!(), stat: Stat = lstatSync): void {
  const s = stat(dir);
  if (!s.isDirectory()) throw new SecretError(`${dir} is not a directory`);
  if (s.uid !== uid) throw new SecretError(`${dir} belongs to uid ${s.uid}, not to the agent's uid ${uid}`);
  if ((s.mode & 0o022) !== 0) throw new SecretError(`${dir} has mode ${(s.mode & 0o777).toString(8)}: group or others may write it`);
}
