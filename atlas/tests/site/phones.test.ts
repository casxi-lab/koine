// What the page says of the owner's phones, without a browser (koine/0.4/A02/T03). The rows are those of progress/data/koine-0.4/a02-t03-states.tsv; the page itself is
// e2e/push.spec.ts's.

import { describe, expect, it } from 'vitest';
import { HERE, type Here, OPENS, type PhoneRow, phoneSaid, phonesSaid } from '../../src/board/phones.ts';

const AT = '2027-01-15T08:30:12Z', when = (t: string) => `<${t}>`;
const phone = (more: Partial<PhoneRow> = {}): PhoneRow => ({ id: '0'.repeat(16), service: 'Apple', origin: 'https://atlas.example', opened: AT, seen: AT, ...more });

describe('the words of a phone', () => {
  it('A02/T03, row 14: to how many the last notification went, each with a second of its own, and that this is not that they showed it', () => {
    expect(phonesSaid([phone(), phone()], when)).toBeUndefined();
    const two = [phone({ sent: '2027-01-15T08:30:59Z' }), phone({ sent: '2027-01-15T08:31:01Z' }), phone({ sent: '2027-01-14T08:31:01Z' }), phone()];
    expect(phonesSaid(two, when)).toEqual({ tone: 'good', word: '通知已经发给 2 台', next: '<2027-01-15T08:31:01Z>，推送服务收下了；手机显示了没有，它不说。' });
  });

  it('A02/T03, rows 15 and 16: one that gets nothing any more, and all of them because of the key', () => {
    for (const state of ['reopen', 'refused'] as const) expect(phoneSaid(phone({ state, failed: { at: AT, why: '500' } }), when)?.word).toBe('这台要重新打开通知');
    expect(phonesSaid([phone({ state: 'refused' }), phone({ state: 'refused', sent: AT })], when)?.word).toBe('通知停了：推送的钥匙不对');
    for (const other of [phone(), phone({ state: 'reopen' })]) expect(phonesSaid([phone({ state: 'refused' }), other], when)).toBeUndefined();
  });

  it('A02/T03, row 17: what was not sent, and why', () => {
    const said = (why: string) => phoneSaid(phone({ failed: { at: AT, why } }), when);
    expect(['503', 'a-day', 'no-answer', 'unfit'].map(why => said(why)?.word)).toEqual([
      '通知没有发成：推送服务答 503', '通知没有发成：满 24 小时还没有发出去', '通知没有发成：推送服务连不上，或没有答', '通知没有发成：登记的地址或钥匙不对，去掉以后再打开一次',
    ]);
    expect(phoneSaid(phone({ sent: AT }), when)).toBeUndefined();
  });

  it('A02/T03, case 53: what this one lacks has a sentence each, and a button is there only where it helps', () => {
    const lacks: Here[] = ['home-screen', 'no-push', 'denied'];
    expect(new Set(Object.values(HERE).map(s => s.word)).size).toBe(Object.keys(HERE).length);
    for (const h of lacks) expect([HERE[h].next, OPENS[h]], h).toEqual([expect.any(String), undefined]);
    expect(Object.keys(OPENS)).toEqual(['off', 'lost']);
  });
});
