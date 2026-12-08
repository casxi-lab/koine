// The commit message hook of the repository, .githooks/commit-msg: Conventional Commits headers of at most 72
// characters, the special Git messages, comment lines and the scissors line of `git commit -v`, and a blank line after
// the header when the message has more than the header (0.2 DD-164, OD-D130). The cases of
// scripts/test_commit_msg_hook.py moved here (koine/0.3/A01/T03 batch 1; the describe and test names are its classes
// and tests, progress/data/koine-0.3/a01-t03-port-map.tsv maps them), with the length counted in characters (0.2
// DD-182): a header of 72 characters with non-ASCII ones is accepted and one of 73 rejected, by every shell and in the C
// locale too, where dash and bash take ${#header} as bytes.
//
// The hook is run as Git runs it (through its shebang, /bin/sh) and with dash and bash, which must both be found: dash
// is /bin/sh on the Ubuntu runners of CI, bash on macOS.

import { execFileSync, spawnSync } from 'node:child_process';
import { accessSync, chmodSync, constants, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GIT_ENV, tempDir } from '../lib/temp-repo.ts';

const HOOK = fileURLToPath(new URL('../../../.githooks/commit-msg', import.meta.url));

/** The path of a shell on PATH, or undefined. */
function which(shell: string): string | undefined {
  const r = spawnSync('/bin/sh', ['-c', `command -v ${shell}`], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : undefined;
}
const SHELLS = { dash: which('dash'), bash: which('bash') };
/** The ways the hook is run: through its shebang, and with dash and bash. */
const RUNNERS: { name: string; argv: string[] }[] = [
  { name: 'shebang', argv: [HOOK] },
  ...Object.entries(SHELLS).filter(([, path]) => path !== undefined).map(([name, path]) => ({ name, argv: [path!, HOOK] })),
];
/** The locales a run takes: the environment's, and C (where ${#header} counts bytes in bash too). */
const LOCALES: { name: string; env: NodeJS.ProcessEnv }[] = [
  { name: 'inherited locale', env: process.env },
  { name: 'C locale', env: { ...process.env, LC_ALL: 'C' } },
];

// What `git commit -v` writes below the message: comment lines, the scissors line and the diff (Git 2.50).
const TEMPLATE = [
  '# Please enter the commit message for your changes. Lines starting',
  "# with '#' will be ignored, and an empty message aborts the commit.",
  '#',
  '# On branch main',
  '# Changes to be committed:',
  '#\tmodified:   f',
  '#',
].join('\n');
const SCISSORS = [
  '# ------------------------ >8 ------------------------',
  '# Do not modify or remove the line above.',
  '# Everything below it will be ignored.',
  'diff --git a/f b/f',
  'index 7898192..422c2b7 100644',
  '--- a/f',
  '+++ b/f',
  '@@ -1 +1,2 @@',
  ' a',
  '+b',
].join('\n');
const TITLE_72 = `docs(plan): ${'x'.repeat(60)}`;
/** 72 characters, 138 bytes in UTF-8: "docs: " and 66 ξ (0.2 DD-182, krepi 0.1 KD-42). */
const WIDE_72 = `docs: ${'ξ'.repeat(66)}`;

const NOT_CONVENTIONAL = 'header does not follow Conventional Commits';
const TOO_LONG = 'keep it at most 72';
const NOT_BLANK = 'the line after the header is not blank';

/** [name, message, undefined when accepted or a part of the error when rejected] */
const CASES: [string, string, string | undefined][] = [
  ['title only', 'docs(plan): record the boundaries\n', undefined],
  ['title without a final newline', 'docs(plan): record the boundaries', undefined],
  ['title, blank line and body', 'docs(plan): record the boundaries\n\nWhy and how.\nMore of the body.\n', undefined],
  ['title with scope-less type and breaking mark', 'feat!: change the evaluation result contract\n', undefined],
  ['title of exactly 72 characters', `${TITLE_72}\n\nBody.\n`, undefined],
  ['leading blank lines', '\n  \ndocs(plan): record the boundaries\n\nBody.\n', undefined],
  ['whitespace-only line after the title', 'docs(plan): record the boundaries\n \t \nBody.\n', undefined],
  ['trailing whitespace-only lines', 'docs(plan): record the boundaries\n\n   \n\t\n', undefined],
  ['comment lines around the title', '# note\ndocs(plan): record the boundaries\n# note\n\nBody.\n', undefined],
  ['title typed on the first line of the editor template', `docs(plan): record the boundaries\n${TEMPLATE}\n`, undefined],
  ['git commit -v, title only', `docs(plan): record the boundaries\n${TEMPLATE}\n${SCISSORS}\n`, undefined],
  ['git commit -v, title and body', `docs(plan): record the boundaries\n\nBody.\n\n${TEMPLATE}\n${SCISSORS}\n`, undefined],
  ['git commit -v, body text below the scissors line', 'docs(plan): record the boundaries\n# ------------------------ >8 ------------------------\nnot kept\n', undefined],
  ['merge', "Merge branch 'topic'\n\n# Conflicts:\n#\tf\n", undefined],
  ['merge with text right after the title', 'Merge pull request #1 from casxi-lab/topic\ntext\n', undefined],
  ['revert', 'Revert "docs(plan): record the boundaries"\n\nThis reverts commit 0123456.\n', undefined],
  ['fixup', 'fixup! docs(plan): record the boundaries\n', undefined],
  ['squash with text right after the title', 'squash! docs(plan): record the boundaries\ntext\n', undefined],
  ['body right after the title', 'docs(plan): record the boundaries\nWhy and how.\n', NOT_BLANK],
  ['body right after the title, as in koine commit f3b886f0',
    'docs(krepi): start krepi/0.1/V04/T00\nFreeze the criteria of krepi/0.1/V04/T00, the specification of the\nscheduling budget ledger.\n', NOT_BLANK],
  ['body after a comment line that Git drops', 'docs(plan): record the boundaries\n# note\nWhy and how.\n', NOT_BLANK],
  ['git commit -v, body right after the title', `docs(plan): record the boundaries\nWhy and how.\n${TEMPLATE}\n${SCISSORS}\n`, NOT_BLANK],
  ['empty description', 'docs(plan): \n', NOT_CONVENTIONAL],
  ['no description', 'docs(plan):\n', NOT_CONVENTIONAL],
  ['no type', 'record the boundaries\n', NOT_CONVENTIONAL],
  ['unknown type', 'feature(plan): record the boundaries\n', NOT_CONVENTIONAL],
  ['upper-case scope', 'docs(Plan): record the boundaries\n', NOT_CONVENTIONAL],
  ['title of 73 characters', `${TITLE_72}x\n`, TOO_LONG],
  ['title of 73 characters followed by a body', `${TITLE_72}x\n\nBody.\n`, TOO_LONG],
  ['only comments', '# nothing but a comment\n\n', NOT_CONVENTIONAL],
  ['empty message', '', NOT_CONVENTIONAL],
  ['git commit -v with an empty message', `${TEMPLATE}\n${SCISSORS}\n`, NOT_CONVENTIONAL],
  // 0.2 DD-182: the length in characters.
  ['title of exactly 72 characters, non-ASCII ones among them', `${WIDE_72}\n\nBody.\n`, undefined],
  ['title of 72 characters, all but the type non-ASCII, without a body', `${WIDE_72}\n`, undefined],
  ['title of 73 characters, non-ASCII ones among them', `${WIDE_72}ξ\n`, TOO_LONG],
  ['title of 73 characters with one non-ASCII character', `${TITLE_72.slice(0, -1)}ξx\n`, TOO_LONG],
];

let tmp: ReturnType<typeof tempDir>;
beforeEach(() => {
  tmp = tempDir('commit-msg');
});
afterEach(() => tmp.remove());

/** Run the hook with `runner` on a message file that holds `message`. */
function runHook(argv: string[], message: string, env: NodeJS.ProcessEnv) {
  const path = join(tmp.dir, 'COMMIT_EDITMSG');
  writeFileSync(path, message);
  return spawnSync(argv[0], [...argv.slice(1), path], { encoding: 'utf8', env });
}

describe('Hook', () => {
  it('the hook is executable', () => {
    expect(() => accessSync(HOOK, constants.X_OK)).not.toThrow();
  });

  it('dash and bash are both found', () => {
    expect(SHELLS).toEqual({ dash: expect.any(String), bash: expect.any(String) });
  });

  for (const runner of RUNNERS) {
    for (const locale of LOCALES) {
      it(`cases (${runner.name}, ${locale.name})`, () => {
        for (const [name, message, error] of CASES) {
          const r = runHook(runner.argv, message, locale.env);
          if (error === undefined) expect([r.status, r.stderr], name).toEqual([0, '']);
          else {
            expect(r.status, `${name}: ${r.stderr}`).toBe(1);
            expect(r.stderr, name).toContain(error);
          }
        }
      });
    }
  }

  it('reports the length in characters (0.2 DD-182)', () => {
    for (const runner of RUNNERS) {
      for (const locale of LOCALES) {
        expect(runHook(runner.argv, `${WIDE_72}ξ\n`, locale.env).stderr, `${runner.name}, ${locale.name}`)
          .toBe('commit-msg: header is 73 characters; keep it at most 72.\n');
      }
    }
  });

  it('a missing file is rejected', () => {
    for (const runner of RUNNERS) {
      const r = spawnSync(runner.argv[0], [...runner.argv.slice(1), join(tmp.dir, 'missing')], { encoding: 'utf8' });
      expect(r.status, runner.name).toBe(1);
      expect(r.stderr, runner.name).toContain('expected a readable commit message file');
    }
  });
});

describe('Git', () => {
  // The hook as Git runs it, in a repository that uses it through core.hooksPath: with `git commit -v` the editor gets
  // the message file with the scissors line and the diff; every accepted message has the header as its subject.
  let repo: string, messageFile: string, env: NodeJS.ProcessEnv, count: number;
  beforeEach(() => {
    repo = join(tmp.dir, 'repo');
    messageFile = join(tmp.dir, 'message.txt');
    const editor = join(tmp.dir, 'editor.sh');
    // The editor types the message over the first line of the template, which Git leaves empty.
    writeFileSync(editor, `#!/bin/sh\n{ cat "${messageFile}"; awk 'NR > 1 || $0 != ""' "$1"; } > "$1.new" && mv "$1.new" "$1"\n`);
    chmodSync(editor, 0o755);
    env = { ...GIT_ENV, GIT_EDITOR: editor };
    execFileSync('git', ['init', '-q', '-b', 'main', repo], { env });
    execFileSync('git', ['config', 'core.hooksPath', join(HOOK, '..')], { cwd: repo, env });
    count = 0;
  });
  const git = (...args: string[]) => spawnSync('git', args, { cwd: repo, env, encoding: 'utf8' });
  const commit = (args: string[], message = '') => {
    count++;
    writeFileSync(join(repo, 'f'), `${count}\n`);
    expect(git('add', 'f').status).toBe(0);
    writeFileSync(messageFile, message);
    return git('commit', '-q', ...args);
  };
  const subject = () => git('log', '-1', '--format=%s').stdout.replace(/\n$/, '');

  it('git commit -v', () => {
    for (const [message, title] of [
      ['docs(plan): record the boundaries\n', 'docs(plan): record the boundaries'],
      ['docs(plan): record the boundaries\n\nWhy and how.\n', 'docs(plan): record the boundaries'],
      [`${WIDE_72}\n\nWhy and how.\n`, WIDE_72],
    ]) {
      const r = commit(['-v'], message);
      expect(r.status, r.stderr).toBe(0);
      expect(subject()).toBe(title);
    }
    const head = git('rev-parse', 'HEAD').stdout;
    for (const message of ['docs(plan): record the boundaries\nWhy and how.\n', `${WIDE_72}ξ\n`]) {
      const r = commit(['-v'], message);
      expect(r.status).toBe(1);
      expect(r.stderr).toContain(message.startsWith('docs(plan)') ? NOT_BLANK : TOO_LONG);
      expect(git('rev-parse', 'HEAD').stdout).toBe(head);
    }
  });

  it('git commit -m', () => {
    let r = commit(['-m', 'docs(plan): record the boundaries', '-m', 'Why and how.']);
    expect(r.status, r.stderr).toBe(0);
    expect(subject()).toBe('docs(plan): record the boundaries');
    r = commit(['-m', 'docs(plan): record the boundaries\nWhy and how.']);
    expect(r.status).toBe(1);
    expect(r.stderr).toContain(NOT_BLANK);
  });
});
