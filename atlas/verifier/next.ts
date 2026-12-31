// What the owner is to type next, as a whole line for his shell (koine/0.4/A02/T01): with the Node, the bundle, the config and the user of
// the very program that says it. Which job of launchd's runs it, that is not told: it is the one whose file starts this bundle with this
// config. `sudo -k`: no password that was given before counts, nor does this one for what comes after. `cd /`: his own directory
// may be none that the verifier's user can search.

import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export interface Next {
  /** This program once more, with another command. */
  run(...argv: string[]): string;
  stop(): string;
  start(): string;
}

export interface Installed {
  node: string;
  bundle: string;
  config: string;
  user: string;
  /** For tests: where the files of launchd's jobs are, and what is asked in the place of launchctl. */
  jobs?: string;
  launchctl?: string;
}

const NO_JOB = '（它的后台任务没有装好，或者不止一个：告诉会话）';

const line = (...words: string[]): string => words.map(w => (/^[\w/.:@,+-]+$/.test(w) ? w : `'${w.replaceAll('\'', '\'\\\'\'')}'`)).join(' ');

export function nextOf({ node, bundle, config, user, jobs = '/Library/LaunchDaemons', launchctl = '/bin/launchctl' }: Installed): Next {
  const job = (): { file: string; label: string } | undefined => {
    const found = filesOf(jobs).flatMap(file => {
      const text = textOf(file), label = /<key>Label<\/key>\s*<string>([^<]+)<\/string>/.exec(text)?.[1];
      return label !== undefined && [bundle, config].every(p => text.includes(`<string>${p}</string>`)) ? [{ file, label }] : [];
    });
    return found.length === 1 ? found[0] : undefined;
  };
  return {
    run: (...argv) => `cd / && ${line('sudo', '-k', '-u', user, node, bundle, '--config', config, ...argv)}`,
    stop() {
      const j = job();
      return j ? line('sudo', '-k', 'launchctl', 'bootout', `system/${j.label}`) : NO_JOB;
    },
    start() {
      const j = job();
      if (!j) return NO_JOB;
      // One that has stopped taking commands runs all the same, and lets go of its files: it has to begin anew.
      const runs = spawnSync(launchctl, ['print', `system/${j.label}`], { stdio: 'ignore', timeout: 5000 }).status === 0;
      return runs ? line('sudo', '-k', 'launchctl', 'kickstart', '-k', `system/${j.label}`) : line('sudo', '-k', 'launchctl', 'bootstrap', 'system', j.file);
    },
  };
}

function filesOf(dir: string): string[] {
  try {
    return readdirSync(dir).filter(f => f.endsWith('.plist')).map(f => path.join(dir, f));
  } catch {
    return [];
  }
}
function textOf(file: string): string {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}
