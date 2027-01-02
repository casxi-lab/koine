// A task's session that has asked the owner, in chain.ts: what the two programs then do with his answers (koine/0.4/A02/T03).

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Claude } from '../../launcher/tests/world.ts';
import { TAKES } from '../../launcher/wire.ts';
import { type Ask, askedOf } from '../../shared/ask.ts';
import type { Command } from '../../shared/command/command.ts';
import { type Question, questionDigest } from '../../shared/command/digest.ts';
import { ANSWERS } from '../answers-out.ts';
import { Chain, TASK } from './chain.ts';

export const ONE: Ask = { question: '先做哪一半？', options: [{ label: '服务端' }, { label: '页面' }], multiple: false }, TWO: Ask = { question: '哪几页？', options: [{ label: '甲' }, { label: '乙' }, { label: '丙' }], multiple: true };

export class Asking extends Chain {
  c!: Claude;
  async begin(): Promise<this> {
    await this.opened();
    this.c = this.mac.world.last;
    return this;
  }
  /** Its session has asked these, and the ledger has them. */
  async asked(...questions: Ask[]): Promise<Question[]> {
    const numbers = questions.map((_, i) => `OD-D${901 + i}`);
    this.c.ask(...questions);
    for (let i = 0; i <= questions.length; i++) {
      await this.wait(1);
      const d = this.c.drafts.at(-1)!;
      this.c.writes(d.type === TAKES ? { is: 'stored' } : { is: 'stored', seq: 7 }, d.type === TAKES ? { numbers } : {});
    }
    await this.wait(1);
    return questions.map((q, i) => this.registers(numbers[i], askedOf(q, TASK)));
  }
  registers(decision: string, { question, options }: Pick<Question, 'question' | 'options'>): Question {
    const q = { decision, question, options, earlier: [] };
    this.v.ledger.questions.set(decision, { project: 'koine', ...q });
    return q;
  }
  answer = async (q: Question, body: Command['body'] = { chosen: [q.options[0]] }) => this.sign('answer', { target: { decision: q.decision }, body, object: await questionDigest(q) });
  count = () => this.messages().length;
  lines = (): Record<string, unknown>[] => (existsSync(this.file) ? readFileSync(this.file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []);
  get file(): string {
    return path.join(this.v.dir, ANSWERS);
  }
  messages = () => this.mac.world.claudes.flatMap(x => x.got).filter(m => m.kind === 'owner-answer');
}
