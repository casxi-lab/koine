// The site's heading ids (src/components/markdown/plugins.ts) fall back to the anchors the parse
// layer gives when the extracted document gives none: the same plain text (inline HTML dropped,
// math kept with its dollars) and the same slugger. The plugin is loaded by a computed path, as
// the other site modules in these tests are.

import type { Nodes, Root } from 'mdast';
import { describe, expect, it } from 'vitest';
import { parseMd } from '../../parse/md.ts';

type Plugins = { remarkHeadingIds(opts: { lineOffset: number; anchors?: Map<number, string> }): (tree: Root) => void };
const plugins = () =>
  import(/* @vite-ignore */ new URL('../../src/components/markdown/plugins.ts', import.meta.url).pathname) as Promise<Plugins>;

describe('remarkHeadingIds', () => {
  it('gives each heading the anchor the parse layer gives it, inline HTML and repeats included', async () => {
    const text = ['# A <b>bold</b> title', '', '## x $y$ z', '', '## A <b>bold</b> title', '', '## a &amp; b<br>c'].join('\n');
    const doc = parseMd(text);
    const { remarkHeadingIds } = await plugins();
    remarkHeadingIds({ lineOffset: 0 })(doc.root);
    const ids: unknown[] = [];
    const walk = (n: Nodes) => {
      if (n.type === 'heading') ids.push((n.data as { hProperties?: { id?: string } } | undefined)?.hProperties?.id);
      if ('children' in n) for (const c of n.children as Nodes[]) walk(c);
    };
    walk(doc.root);
    expect(ids).toEqual(doc.headings.map(h => h.anchor));
    expect(ids).toEqual(['a-bold-title', 'x-y-z', 'a-bold-title-1', 'a--bc']);
  });
});
