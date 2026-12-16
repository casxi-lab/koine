// A temporary negative case of koine/0.3/A04/T04 D3 (design row 16): by the hash rule (the file is not in the time
// table) it runs in shard 2 of 4; that shard ends non-zero, the summary job check fails and the other jobs run to
// their end (fail-fast false). The next commit removes it; it is never merged.
import { expect, it } from 'vitest';

it('fails on purpose (koine/0.3/A04/T04 D3)', () => {
  expect(1).toBe(2);
});
