// The temporary directories of the tests: those of tempDirs are gone once the suite that made them has ended, and no
// test makes one with mkdtempSync that nothing removes (0.3's DD-304).

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { tempDirs } from './temp-dirs.ts';

const TESTS = fileURLToPath(new URL('../', import.meta.url));

describe('tempDirs', () => {
  const made: string[] = [];

  describe('a suite that makes two', () => {
    const temp = tempDirs();
    it('gives a new directory at each call, there while the suite runs', () => {
      made.push(temp('temp-dirs'), temp('temp-dirs'));
      expect(new Set(made).size).toBe(2);
      for (const d of made) writeFileSync(path.join(d, 'a.txt'), 'a\n');
    });
    it('keeps them from one case to the next', () => {
      expect(made.map(d => existsSync(path.join(d, 'a.txt')))).toEqual([true, true]);
    });
  });

  it('they are gone after it, with what they hold', () => {
    expect(made.map(d => existsSync(d))).toEqual([false, false]);
  });
});

describe('the directories the tests make with mkdtempSync', () => {
  /**
   * The calls of mkdtempSync, and of mkdtemp awaited, under the system's temporary directory whose result has no name, or
   * a name the file neither removes nor puts in a list. A call put in a list at once passes; whether the list is removed
   * is not read. The directory is read in two forms only, `join(tmpdir(), …)` and a template that starts with
   * `${tmpdir()}`; a call written otherwise is not seen (`tmpdir() + '/x-'`, `fs.promises.mkdtemp`), and one reported
   * though removed (`d ??= …`) is written with tempDirs instead.
   */
  const left = (text: string) => [...text.matchAll(/(?:([\w.]+)(?:\s*:\s*\w+)?\s*=\s*|(\bpush\(\s*))?(?:await\s+)?(?:(?:fs\.)?realpathSync\(\s*)?\b(?:fs\.|fsp\.)?(?:mkdtempSync|(?<=await\s+(?:fs\.|fsp\.)?)mkdtemp)\(\s*(?:(?:path\.)?join\(\s*|`\$\{)(?:(?:fs\.)?realpathSync\()?(?:os\.)?tmpdir\(\)/g)]
    .filter(m => !m[2] && (!m[1] || !new RegExp(`\\b(?:rm|rmSync|push)\\(${m[1].replaceAll('.', '\\.')}\\b`).test(text)))
    .map(m => text.slice(0, m.index).split('\n').length);

  it('are removed by the file that makes them, or are tempDirs\'s', () => {
    const files = readdirSync(TESTS, { recursive: true, encoding: 'utf8' }).filter(f => f.endsWith('.ts')).sort();
    expect(files.length).toBeGreaterThan(100);
    expect(files.flatMap(f => left(readFileSync(path.join(TESTS, f), 'utf8')).map(line => `${f}:${line}`))).toEqual([]);
  });

  it('the reading: a name removed or listed passes; a name that is neither, and a call without a name, do not', () => {
    const call = 'mkdtempSync(' + "path.join(tmpdir(), 'x-'))"; // in two parts: the case above reads this file too
    expect(left(`const d = ${call};\nrmSync(d, { recursive: true });\n`)).toEqual([]);
    expect(left(`const d = realpathSync(${call});\ndirs.push(d);\n`)).toEqual([]);
    expect(left(`const d = ${call};\nconst e = path.join(d, 'e');\nrmSync(e);\n`)).toEqual([1]);
    expect(left(`\nconst out = path.join(${call}, 'data');\nrmSync(out);\n`)).toEqual([2]);
    // Other ways to write the call, left and removed.
    const ways = [
      'fs.mkdtempSync(' + "path.join(os.tmpdir(), 'x-'))", 'mkdtempSync(\n  ' + "join(tmpdir(), 'x-'))", 'mkdtempSync(' + "join(realpathSync(tmpdir()), 'x-'))",
      'mkdtempSync(' + '`${tmpdir()}/x-`)', 'await mkdtemp(' + "join(tmpdir(), 'x-'))",
    ];
    for (const way of ways) {
      expect(left(`const d: string = ${way};\n`), way).toEqual([1]);
      expect(left(`const d: string = ${way};\nawait rm(d, { recursive: true });\n`), way).toEqual([]);
      expect(left(`dirs.push(${way});\n`), way).toEqual([]);
    }
  });
});
