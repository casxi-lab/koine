// The version track of a project page (src/views/overview/VersionTrack.tsx): where the order of two versions is not fixed is
// read from the versions' `floating`, not from the words of the edge between them (koine/0.3/A02/T01 batch 4; the plan's
// reader and the spec's 值类型 “版本” give `floating` to “名称（暂记 x.y，次序浮动）”).

import { describe, expect, it } from 'vitest';

interface NodeLike { key: string; version?: { version: { id: string; floating?: boolean } }; edgeIn?: { label?: string } }
const track = () => import(/* @vite-ignore */ new URL('../../src/views/overview/VersionTrack.tsx', import.meta.url).pathname) as
  Promise<{ edgeFloats(nodes: readonly NodeLike[], i: number): boolean }>;

describe('the edges of the version track', () => {
  it('float when a version at either end does, whatever the edge is labelled', async () => {
    const { edgeFloats } = await track();
    const node = (id: string, floating: boolean, edgeIn?: { label?: string }): NodeLike => ({ key: id, version: { version: { id, ...(floating ? { floating } : {}) } }, ...(edgeIn ? { edgeIn } : {}) });
    const nodes = [node('kosmo@0.4', false), node('kosmo@0.6', true, {}), node('kosmo@0.7', true, { label: '后继' }), node('kosmo@0.8', false, {}), node('kosmo@1.0', false, { label: '次序浮动' })];
    expect(nodes.map((_, i) => edgeFloats(nodes, i))).toEqual([false, true, true, true, false]);
    // Without an edge, and after a frozen predecessor.
    expect(edgeFloats([node('a@0.1', true), node('a@0.2', true)], 1)).toBe(false);
    expect(edgeFloats([{ key: 'system' }, node('krepi@0.1', false, {})], 1)).toBe(false);
  });
});
