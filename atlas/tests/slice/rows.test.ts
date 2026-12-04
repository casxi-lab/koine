// The slice finds a task's status row among the table rows the parse layer gives (parse/md.ts).

import { describe, expect, it } from 'vitest';
import { rowOf } from '../../slice/main.ts';

const ID = 'krepi/0.1/F00/T00';
const HEAD = ['| ID | 工作状态 |', '| --- | --- |'];

describe('rowOf', () => {
  it('finds the row whose first cell is the id, backticked or not', () => {
    expect(rowOf([...HEAD, `| ${ID} | PLANNED |`], ID)).toBe(3);
    expect(rowOf([...HEAD, '| krepi/0.1/F00/T01 | PLANNED |', `| \`${ID}\` | PLANNED |`], ID)).toBe(4);
    expect(rowOf([...HEAD, `| x | ${ID} |`], ID)).toBeUndefined();
  });

  it('takes a row only inside a table: not without a header, not in a code block; in a list item it counts', () => {
    expect(rowOf([`| ${ID} | PLANNED |`], ID)).toBeUndefined();
    expect(rowOf(['```', ...HEAD, `| ${ID} | PLANNED |`, '```'], ID)).toBeUndefined();
    expect(rowOf(['- 任务', '', ...HEAD.map(l => `  ${l}`), `  | ${ID} | PLANNED |`], ID)).toBe(5);
  });
});
