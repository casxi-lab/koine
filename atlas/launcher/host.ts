// The Mac as the launcher uses it (koine/0.4/A02/T01, design rows 15, 16, 21, 26 and 27): the sessions' terminals, on a tmux
// server of their own, and their processes. Every program is run with its arguments one by one, never through a shell, and
// `openingOf` is the one place that makes a command line: nothing of a command's text can be in it.

import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { type NativeProc, type Proc, ProcGone, startOf } from '../ledger/agent/proc.ts';
import type { Config, Tuned } from './config.ts';
import { MCP, prompt } from './files.ts';
import type { Readings } from './memory.ts';

export interface Opening extends Tuned {
  id: string;
  title: string;
  /** Whether it goes on with a session that was there. */
  resume: boolean;
  cwd: string;
  /** The account's directory. */
  account: string;
  /** Where its channel server listens, and where its status line's command writes. */
  channel: string;
  status: string;
}

export interface Host extends Readings {
  /** Start a program in a new terminal of this name; its pid. */
  open(name: string, cwd: string, argv: string[]): number;
  /** The pid of the program in that terminal. */
  pane(name: string): number | undefined;
  screen(name: string): string;
  press(name: string, key: 'Enter' | 'Escape'): void;
  /** End the terminal, and so what runs in it. */
  close(name: string): void;
  /** When a process was started, or that it is not there. */
  start(pid: number): string | undefined;
  parent(pid: number): number | undefined;
  terminate(pid: number): void;
}

/** The status line shows nothing and keeps what Claude Code tells it. This runs in a shell of Claude Code's; it is the same for every session. */
const KEEP = 'cat > "$ATLAS_STATUS.new" && mv "$ATLAS_STATUS.new" "$ATLAS_STATUS"';

/** The program of a session with its arguments, from an empty environment. */
export function openingOf(o: Opening, config: Pick<Config, 'claude'>, lib: string): string[] {
  const { username, homedir } = os.userInfo();
  const env = {
    HOME: homedir, USER: username, LOGNAME: username, SHELL: '/bin/zsh', LANG: 'en_US.UTF-8', TERM: 'xterm-256color', TMPDIR: os.tmpdir(),
    PATH: [path.join(homedir, '.local/bin'), '/opt/homebrew/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(':'),
    // For the account in the usual place it has to be unset: with it Claude Code looks for the login and its state elsewhere.
    ...(o.account === path.join(homedir, '.claude') ? {} : { CLAUDE_CONFIG_DIR: o.account }),
    ATLAS_CHANNEL: o.channel, ATLAS_STATUS: o.status,
  };
  return [
    '/usr/bin/env', '-i', ...Object.entries(env).map(([k, v]) => `${k}=${v}`), config.claude,
    ...(o.resume ? ['--resume', o.id] : ['--session-id', o.id]),
    '--mcp-config', path.join(lib, MCP), '--dangerously-load-development-channels', 'server:atlas',
    '--remote-control', o.title, '-n', o.title,
    '--model', o.model, '--effort', o.effort, '--permission-mode', 'auto', '--no-chrome',
    '--settings', JSON.stringify({ ultracode: o.ultracode, statusLine: { type: 'command', command: KEEP } }),
    '--append-system-prompt-file', path.join(lib, prompt(o.ultracode)),
  ];
}

const run = (file: string, args: string[]): string =>
  execFileSync(file, args, { encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'pipe'], env: { PATH: '/usr/bin:/bin', HOME: os.homedir(), LANG: 'en_US.UTF-8', TERM: 'xterm-256color' } });
/** The same, where a failure says that what is asked about is not there. */
function ask(file: string, args: string[]): string | undefined {
  try {
    return run(file, args);
  } catch {
    return undefined;
  }
}
const number = (text: string | undefined): number | undefined => (/^\s*[0-9]+\s*$/.test(text ?? '') ? Number(text) : undefined);

export class Mac implements Host {
  private readonly config: Pick<Config, 'tmux' | 'label'>;
  private readonly proc: Proc;
  private readonly native: NativeProc;

  constructor(config: Pick<Config, 'tmux' | 'label'>, proc: Proc, native: NativeProc) {
    this.config = config;
    this.proc = proc;
    this.native = native;
  }

  private args = (...args: string[]) => ['-L', this.config.label, '-f', '/dev/null', ...args];

  open(name: string, cwd: string, argv: string[]): number {
    // tmux and all in it take over the umask: the launcher's own, 077, would make what the sessions write nobody else's to read.
    const own = process.umask(0o022);
    try {
      const pid = number(run(this.config.tmux, this.args('new-session', '-d', '-P', '-F', '#{pane_pid}', '-s', name, '-x', '200', '-y', '50', '-c', cwd, ...argv)));
      if (pid === undefined) throw new Error('tmux gives no pid');
      return pid;
    } finally {
      process.umask(own);
    }
  }
  pane(name: string): number | undefined {
    try {
      return number(run(this.config.tmux, this.args('list-panes', '-t', `=${name}:`, '-F', '#{pane_pid}')));
    } catch (e) {
      // That tmux did not answer says nothing of the terminal.
      if (typeof (e as { status?: unknown }).status !== 'number') throw e;
      return undefined;
    }
  }
  screen = (name: string): string => ask(this.config.tmux, this.args('capture-pane', '-p', '-t', `=${name}:`)) ?? '';
  press(name: string, key: 'Enter' | 'Escape'): void {
    ask(this.config.tmux, this.args('send-keys', '-t', `=${name}:`, key));
  }
  close(name: string): void {
    ask(this.config.tmux, this.args('kill-session', '-t', `=${name}`));
  }

  start(pid: number): string | undefined {
    try {
      return startOf(this.proc, pid);
    } catch (e) {
      if (e instanceof ProcGone) return undefined;
      throw e;
    }
  }
  parent = (pid: number): number | undefined => number(ask('/bin/ps', ['-o', 'ppid=', '-p', String(pid)]));
  terminate(pid: number): void {
    try {
      process.kill(pid, 'SIGTERM');
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ESRCH') throw e;
    }
  }

  swapped(): number {
    const mb = /\bused = ([0-9.]+)M\b/.exec(run('/usr/sbin/sysctl', ['-n', 'vm.swapusage']))?.[1];
    if (mb === undefined) throw new Error('vm.swapusage does not say how much is used');
    return Number(mb) * 2 ** 20;
  }
  footprints(): { name: string; bytes: number }[] {
    // `ucomm` is the name of the file that runs, as the system keeps it, to 16 bytes; what a process calls itself (`comm`) can have its arguments in it.
    const all = run('/bin/ps', ['-U', String(process.getuid!()), '-o', 'pid=,ucomm=']).split('\n').flatMap(l => {
      const [, pid, name] = /^\s*([0-9]+)\s+(.*?)\s*$/.exec(l) ?? [];
      try {
        return pid ? [{ name, bytes: this.native.footprint!(Number(pid)) }] : [];
      } catch {
        return []; // it has ended, or is one of the few that the system tells only to root
      }
    });
    if (all.length === 0) throw new Error('of no process it can be read what it has');
    return all;
  }
}
