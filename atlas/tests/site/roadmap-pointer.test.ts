// Roadmap canvas pointer details (verify ux regressions of the ux-mobile-1 fix):
// - the tap dot of an edge without a number badge (touch screens) is sized to the free run of the
//   route around its label point, so it never covers the cards it joins (geometry labelRoom);
// - a card's blur clears the hover only while it is still the card's: pressing an edge badge right
//   after a card had focus used to hide the badge's label under the pointer and lose the click.

import { describe, expect, it } from 'vitest';

const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
interface Pt { x: number; y: number }
const geometry = () =>
  import(/* @vite-ignore */ site('views/roadmap/geometry.ts')) as Promise<{
    labelRoom(route: { points: Pt[]; label: Pt }, margin?: number): number | undefined;
  }>;
type Hover = { kind: 'card' | 'edge'; id: string } | undefined;
interface StoreLike {
  getState(): { hover: Hover; setHover(h: Hover): void; releaseHover(h: NonNullable<Hover>): void };
}
const state = () => import(/* @vite-ignore */ site('views/roadmap/state.ts')) as Promise<{ useFocusStore: StoreLike }>;

describe('tap dot room (labelRoom)', () => {
  it('is the vertical run around the label, less a margin at each end', async () => {
    const { labelRoom } = await geometry();
    // A version sequence between two cards of a lane: a 34 px gap, the label in its middle.
    expect(labelRoom({ points: [{ x: 100, y: 200 }, { x: 100, y: 234 }], label: { x: 100, y: 217 } })).toBe(28);
    // Off-centre on a longer run: symmetric around the label, bounded by the nearer end.
    expect(labelRoom({ points: [{ x: 50, y: 0 }, { x: 50, y: 300 }], label: { x: 50, y: 40 } }, 0)).toBe(80);
    // The label on the second, vertical leg of an L-shaped route.
    expect(labelRoom({ points: [{ x: 0, y: 0 }, { x: 80, y: 0 }, { x: 80, y: 60 }], label: { x: 80, y: 30 } })).toBe(54);
  });

  it('is undefined when the label sits on no vertical run', async () => {
    const { labelRoom } = await geometry();
    expect(labelRoom({ points: [{ x: 0, y: 10 }, { x: 90, y: 10 }], label: { x: 45, y: 10 } })).toBeUndefined();
    expect(labelRoom({ points: [{ x: 0, y: 0 }, { x: 0, y: 50 }], label: { x: 30, y: 25 } })).toBeUndefined();
  });
});

describe('hover release', () => {
  it('a blur clears only its own hover', async () => {
    const { useFocusStore } = await state();
    const s = () => useFocusStore.getState();
    s().setHover({ kind: 'card', id: 'krepi@0.1' });
    // The pointer reaches a badge (it takes the hover), then the press blurs the card.
    s().setHover({ kind: 'edge', id: 'e1' });
    s().releaseHover({ kind: 'card', id: 'krepi@0.1' });
    expect(s().hover).toEqual({ kind: 'edge', id: 'e1' });
    // Its own hover is cleared.
    s().setHover({ kind: 'card', id: 'krepi@0.1' });
    s().releaseHover({ kind: 'card', id: 'krepi@0.1' });
    expect(s().hover).toBeUndefined();
  });
});
