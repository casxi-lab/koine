// Which note counts for a handing over, and which does not (handoff-notes.ts; koine/0.4/A03/T01). The numbers are those of progress/data/koine-0.4/a03-t01-cases.tsv, and
// the rows those of a03-t01-design.tsv.

import { execFileSync } from 'node:child_process';
import { chmodSync, linkSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { findNote, type Kept, type Lengths, lengthsOf, notesOf, numberLine, numbersFor } from '../handoff-notes.ts';
import { removeDirs, tempDir } from './world.ts';

const THIS = 'cmd-20270115T083012Z-0a1b2c3d', BEFORE = 'cmd-20270114T100000Z-0a1b2c3e', DAY = '2027-01-15-project.md';
let dir: string;
beforeEach(() => void (dir = tempDir()));
afterEach(removeDirs);

const note = (number: string) => `# 交接\n\n续作文件：STATE.md\n\n${numberLine(number)}\n\n- 下一步：合并。\n`;
const write = (name: string, text: string | Buffer = note(THIS)) => writeFileSync(path.join(dir, name), text);
const found = (...numbers: string[]) => findNote(dir, numbers.length > 0 ? numbers : [THIS]);
const IT = { number: THIS, file: DAY }, NONE = { count: 0 };

describe('where it is looked for', () => {
  it('row 24: in the directory of the stage, and in no other', () => {
    expect(notesOf('/sample/handoffs', 'koine/0.4')).toBe('/sample/handoffs/koine-0.4');
    for (const stage of ['koine-0.4', 'koine-0.3']) mkdirSync(path.join(dir, stage));
    writeFileSync(path.join(dir, 'koine-0.3', DAY), note(THIS));
    write(DAY); // beside them
    expect(findNote(notesOf(dir, 'koine/0.4'), [THIS])).toEqual(NONE);
    writeFileSync(path.join(dir, 'koine-0.4', DAY), note(THIS));
    expect(findNote(notesOf(dir, 'koine/0.4'), [THIS])).toEqual(IT);
  });
  it('case 5: without the directory, or any note, there is none', () => {
    expect(found()).toEqual(NONE);
    rmSync(dir, { recursive: true });
    expect(found()).toEqual(NONE);
  });
});

describe('by what it is known', () => {
  it('case 5: by the number of the command alone; that of another one, also where that note was added to since, is not seen', () => {
    write(DAY, note(BEFORE));
    write('2027-01-16-project.md', `${note(BEFORE)}\n## 追记\n\n${THIS} 还没有写。\n`);
    expect(found()).toEqual(NONE);
    write('2027-01-14-project.md'); // the older day does not matter
    expect(found()).toEqual({ number: THIS, file: '2027-01-14-project.md' });
  });

  it.each([
    numberLine(THIS), `交接命令:${THIS}`, `- ${numberLine(THIS)}`, `* ${numberLine(THIS)}`, `+ ${numberLine(THIS)}`, `12. ${numberLine(THIS)}`, `3) ${numberLine(THIS)}`, `> ${numberLine(THIS)}`, `>${numberLine(THIS)}`, `  > - ${numberLine(THIS)}`, `- - ${numberLine(THIS)}`,
    `**${numberLine(THIS)}**`, `- **交接命令**：\`${THIS}\``, `\`${numberLine(THIS)}\``, `**交接命令：**${THIS}`, `\t${numberLine(THIS)}  `, `${numberLine(THIS)}\r`, `\ufeff${numberLine(THIS)}`,
  ])('row 28: %j is the line', line => {
    for (const text of [line, `一\n${line}\n二`]) {
      write(DAY, text);
      expect(found()).toEqual(IT);
    }
  });

  it.each([
    THIS, `交接命令 ${THIS}`, `交接命令：：${THIS}`, `命令：${THIS}`, `${numberLine(THIS)}。`, `${numberLine(THIS)}，已写完`, `里面单独写一行“${numberLine(THIS)}”`, `这次的${numberLine(THIS)}`, `${numberLine(THIS)} ${BEFORE}`, `交接命令：${THIS.slice(0, -1)}`, `${numberLine(THIS)}0`, `交接命令：${THIS.toUpperCase()}`,
    `交接命令：\n${THIS}`, `# ${numberLine(THIS)}`, `| ${numberLine(THIS)} |`, `<!-- ${numberLine(THIS)} -->`, `-${numberLine(THIS)}`, `1.${numberLine(THIS)}`, `交接命令: ${THIS}`, `交接 命令：${THIS}`, `_${numberLine(THIS)}_`, `~~${numberLine(THIS)}~~`, `[${numberLine(THIS)}](x)`, `${'> '.repeat(120)}${numberLine(THIS)}`, numberLine(''),
  ])('row 28: %j is not', line => {
    write(DAY, line);
    expect(found()).toEqual(NONE);
  });

  it('a file that is one long line, of whatever, takes no time to speak of', () => {
    ['> ', ' ', '1', '- ', '`'].forEach((of, i) => write(`2027-01-1${i}-project.md`, `${of.repeat((1 << 20) / of.length - 100)}${numberLine(THIS)}`));
    const began = performance.now();
    expect(found()).toEqual(NONE);
    expect(performance.now() - began).toBeLessThan(2000);
  });
});

describe('row 29: its file', () => {
  it.each([DAY, '2027-01-15-project+f08-t01.md', '2027-01-15-project+f08-t01+a01-t04.md', `2027-01-15-project${'+a01-t04'.repeat(21)}.md`])('%s', name => {
    write(name);
    expect(found()).toEqual({ number: THIS, file: name });
  });
  it.each([
    ['of a task', '2027-01-15-a03-t01.md'], ['a sentence', '负责人已经同意.md'], ['a sentence after the +', '2027-01-15-project+先合并再说.md'], ['no short name after the +', '2027-01-15-project+f08.md'], ['one in capitals', '2027-01-15-project+F08-T01.md'],
    ['a line break', '2027-01-15-project.md\n'], ['a line break before', '\n2027-01-15-project.md'], ['a line break in it', '2027-01-15-project\n.md'], ['a word before', 'x2027-01-15-project.md'], ['one after', '2027-01-15-project.md.bak'], ['another form of a date', '20270115-project.md'], ['other digits', '２０２７-01-15-project.md'],
    ['another kind', '2027-01-15-project.txt'], ['hidden', '.2027-01-15-project.md'], ['longer than 200 characters', `2027-01-15-project${'+a01-t04'.repeat(23)}.md`],
  ])('not one whose name is %s', (_, name) => {
    write(name);
    expect(found()).toEqual(NONE);
  });
  it('not a link, whatever it leads to, nor a directory, a pipe, or one that cannot be read', () => {
    const elsewhere = path.join(tempDir(), DAY), at = path.join(dir, DAY);
    writeFileSync(elsewhere, note(THIS));
    symlinkSync(elsewhere, at);
    expect(found()).toEqual(NONE);
    rmSync(at);
    mkdirSync(at);
    expect(found()).toEqual(NONE);
    rmSync(at, { recursive: true });
    execFileSync('mkfifo', [at]); // nobody writes into it, and it is not waited for
    expect(found()).toEqual(NONE);
    rmSync(at);
    write(DAY);
    chmodSync(at, 0);
    expect(process.getuid!() === 0 ? NONE : found()).toEqual(NONE);
    chmodSync(at, 0o600);
    expect(found()).toEqual(IT);
  });
  it('not one of more than 1 MiB', () => {
    const text = Buffer.alloc((1 << 20) + 1, '\n'), line = Buffer.from(numberLine(THIS));
    line.copy(text);
    write(DAY, text);
    expect(found()).toEqual(NONE);
    write(DAY, text.subarray(0, -1));
    expect(found()).toEqual(IT);
  });
});

describe('row 27: where several have a number', () => {
  it('case 5: two with the same are none, and it is said how many there are; also where one is the other by another name', () => {
    write(DAY);
    write('2027-01-16-project.md');
    expect(found()).toEqual({ count: 2 });
    linkSync(path.join(dir, DAY), path.join(dir, '2027-01-17-project.md'));
    expect(found()).toEqual({ count: 3 });
    // One whose name will not do is not counted.
    for (const name of ['2027-01-16-project.md', '2027-01-17-project.md']) rmSync(path.join(dir, name));
    write('2027-01-15-a03-t01.md');
    expect(found()).toEqual(IT);
  });
  it('the one with this command\'s number goes before one that was written before', () => {
    write('2027-01-14-project.md', note(BEFORE));
    expect(found(THIS, BEFORE)).toEqual({ number: BEFORE, file: '2027-01-14-project.md' });
    write(DAY);
    expect(found(THIS, BEFORE)).toEqual(IT);
    write('2027-01-16-project.md');
    expect(found(THIS, BEFORE)).toEqual({ count: 2 }); // and where it is not one alone, the one before is not taken in its place
    expect(found(BEFORE)).toEqual({ number: BEFORE, file: '2027-01-14-project.md' });
  });
  it('of two that were written before, neither', () => {
    for (const day of [13, 14]) write(`2027-01-${day}-project.md`, note(BEFORE));
    expect(found(THIS, BEFORE)).toEqual({ count: 2 });
  });
  it('a line twice in one file is one note', () => {
    write(DAY, `${note(THIS)}${note(THIS)}`);
    expect(found()).toEqual(IT);
  });
});

describe('rows 25 and 26: a note of before', () => {
  const ACCOUNTS = ['1', '2', '3', '4'];
  /** The lengths of the records, by the account; an account that is not named has none. */
  const at = (is: Record<string, number[] | undefined>, isAnother?: boolean) => lengthsOf(ACCOUNTS, a => (a in is ? is[a] : []), isAnother);
  const then = at({ 2: [5000] })!, kept: Kept = { number: BEFORE, file: '2027-01-14-project.md', record: then };
  const counts = (now: Lengths | undefined, of = kept) => numbersFor(THIS, of, now);

  it('case 6: counts beside this command\'s own while the session\'s record is as long as it was, as the file has kept that', () => {
    expect(then).toEqual({ 2: [5000] });
    expect(counts(at({ 2: [5000] }), JSON.parse(JSON.stringify(kept)) as Kept)).toEqual([THIS, BEFORE]);
    expect(counts(at({ 2: [5000, 70], 4: [6] }), { ...kept, record: at({ 4: [6], 2: [70, 5000] })! })).toEqual([THIS, BEFORE]); // in whatever order they are read
  });
  it('of a session that runs no other number counts than this command\'s', () => {
    expect([numbersFor(THIS), numbersFor(THIS, kept), numbersFor(THIS, undefined, then)]).toEqual([[THIS], [THIS], [THIS]]);
  });
  it.each<[string, ReturnType<typeof at>]>([
    ['it was written to since', at({ 2: [5001] })], ['it is shorter', at({ 2: [4999] })], ['it is gone', at({})], ['it was gone on with in another account', at({ 2: [5000], 3: [5200] })], ['and is there alone', at({ 3: [5000] })],
    ['it was gone on with from another workspace', at({ 2: [5000, 5200] })], ['the account cannot be read', at({ 2: undefined })], ['another account cannot be read', at({ 2: [5000], 4: undefined })], ['its length cannot be told', at({ 2: [0] })], ['another conversation was begun in it', at({ 2: [5000] }, true)],
  ])('case 6: not where %s', (_, now) => expect(counts(now)).toEqual([THIS]));
  it('nothing can be kept of what cannot be compared', () => {
    expect([at({}), at({ 1: undefined }), at({ 2: [5000], 1: undefined }), at({ 2: [5000, 0] }), at({ 2: [NaN] }), at({ 2: [5000] }, true), lengthsOf([], () => [1])]).toEqual(Array(7).fill(undefined));
  });
  it('an account that has come since and has no record of it changes nothing; one that had it and is no longer in the config does', () => {
    expect(counts(lengthsOf([...ACCOUNTS, '5'], a => (a === '2' ? [5000] : [])))).toEqual([THIS, BEFORE]);
    expect(counts(lengthsOf(['1', '3'], () => []))).toEqual([THIS]);
  });
});
