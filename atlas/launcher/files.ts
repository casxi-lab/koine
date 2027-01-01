// The fixed files of a session (koine/0.4/A02/T01, design rows 4, 17 and 20): its channel server, the program with which that writes
// into the ledger, the config that names it to Claude Code, and the two texts for the system prompt. The launcher's bundle has them all in it. The installer has it write
// them into its own directory, which is root's, and before each opening they are compared with it, byte by byte.
//
// Every session gets the same files. What is its own, the socket of its channel server and the file for its status line, is in its
// environment (host.ts), which Claude Code passes on to both.

import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { sha256 } from '../ledger/hash.ts';
import { PLAIN, ULTRACODE } from './prompts.ts';

export interface Installed {
  /** The directory of the launcher's bundle, where the others are too. */
  lib: string;
  /** The Node that runs the channel servers. */
  node: string;
  /** The launchd job whose process alone they listen to. */
  label: string;
  /** The bundle of the channel server (channel.ts). */
  channel: string;
  /** The bundle that it starts for each event of the ledger (writer-main.ts). */
  writer: string;
  /** For tests: what is asked in the place of launchctl. */
  launchctl?: string;
}

export const MCP = 'mcp.json', prompt = (ultracode: boolean): string => (ultracode ? 'prompt-ultracode.md' : 'prompt.md');

/** The files by name, as they have to be. */
export function fixedFiles({ lib, node, label, channel, writer, launchctl }: Installed): Record<string, string> {
  const args = [path.join(lib, 'channel.mjs'), label, ...(launchctl === undefined ? [] : [launchctl])];
  return {
    'channel.mjs': channel, 'ledger-writer.mjs': writer,
    [MCP]: `${JSON.stringify({ mcpServers: { atlas: { type: 'stdio', command: node, args } } })}\n`,
    [prompt(false)]: PLAIN,
    [prompt(true)]: ULTRACODE,
  };
}

export function writeFixed(o: Installed): void {
  for (const [name, text] of Object.entries(fixedFiles(o))) writeFileSync(path.join(o.lib, name), text);
}

/** The first of them that is not as it has to be. */
export function notAsPackaged(o: Installed): string | undefined {
  return Object.entries(fixedFiles(o)).find(([name, text]) => {
    try {
      return !readFileSync(path.join(o.lib, name)).equals(Buffer.from(text));
    } catch {
      return true;
    }
  })?.[0];
}

/** What a channel server says it is: of the bundle it was started from. */
export const versionOf = (channel: string): string => sha256(channel).slice(0, 12);
