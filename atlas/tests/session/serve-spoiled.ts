// The resident generator (extractor/serve.ts) with a session that compares all it gives again with a new reading, and that
// spoils a result it keeps when the file SPOIL names is there (resident.test.ts): what a memory gone wrong would hold.

import { existsSync, rmSync } from 'node:fs';
import { serve } from '../../extractor/serve.ts';
import { Session, type RunOptions, type RunResult } from '../../extractor/session.ts';

class Spoiled extends Session {
  constructor() {
    super({ checkMs: Infinity });
  }

  override run(opts: RunOptions): Promise<RunResult> {
    const mark = process.env.SPOIL!;
    if (existsSync(mark)) {
      rmSync(mark);
      const { stored } = this.results.results().find(k => k.stored.includes('koine'))!;
      stored.write('KOINE', stored.indexOf('koine'), 'latin1');
    }
    return super.run(opts);
  }
}

console.log = console.error;
process.stdin.on('end', () => process.exit());
await serve(process.stdin, process.stdout, new Spoiled());
