// Nothing under the edges of a canvas makes a compositing layer. An endless transform or opacity
// animation (the in-progress pulse ring did both), an opacity transition while cards dim, or a
// static trigger (will-change, a 3D transform, backdrop-filter) gives its element a compositing
// layer, and WebKit then gives every element painted above it that overlaps it a layer of its own:
// on the roadmap canvas the long cross-project edges, each at its full extent × zoom × pixel ratio².
// That took the GPU memory of a pan or pinch past 2 GB in WebKit and crashed Safari on an iPhone.
// Browser-side code is passed as strings: the e2e TypeScript project has no DOM types.

import { expect, test, type Page } from '@playwright/test';

test.use({ reducedMotion: 'no-preference' });

const COMPOSITED = ['transform', 'opacity', 'translate', 'scale', 'rotate', 'filter', 'backdropFilter'];

/** Endless animations inside `.react-flow`, with the compositing properties they animate. */
const endless = (page: Page) =>
  page.evaluate(`
    document.getAnimations()
      .filter(a => a.effect && a.effect.getTiming().iterations === Infinity)
      .filter(a => a.effect.target && a.effect.target.closest && a.effect.target.closest('.react-flow'))
      .map(a => ({
        name: a.animationName || '',
        props: [...new Set(a.effect.getKeyframes().flatMap(k => Object.keys(k)))].filter(p => ${JSON.stringify(COMPOSITED)}.includes(p)),
      }))
  `) as Promise<{ name: string; props: string[] }[]>;

/**
 * Elements matching `selector` (and their descendants) that can make a compositing layer: a
 * transition of a compositing property (durations paired with properties as CSS cycles them), or a
 * static trigger. `checked` counts the elements looked at; `shadow` whether a box-shadow transition
 * (the card frames' paint-only one) was seen, so a renamed selector or broken parsing cannot pass.
 */
const triggers = (page: Page, selector: string) =>
  page.evaluate(`(() => {
    const els = [...document.querySelectorAll(${JSON.stringify(`${selector}, ${selector} *`)})];
    const found = [];
    let shadow = false;
    for (const el of els) {
      const cs = getComputedStyle(el);
      const props = cs.transitionProperty.split(', ');
      const durs = cs.transitionDuration.split(', ');
      props.forEach((p, i) => {
        if (parseFloat(durs[i % durs.length]) <= 0) return;
        if (p === 'box-shadow') shadow = true;
        if (/^(all|opacity|transform|translate|scale|rotate|filter|backdrop-filter|-webkit-backdrop-filter)$/.test(p)) found.push('transition ' + p);
      });
      if (cs.willChange !== 'auto') found.push('will-change ' + cs.willChange);
      if (cs.transform.startsWith('matrix3d')) found.push('3d transform');
      if ((cs.backdropFilter || cs.webkitBackdropFilter || 'none') !== 'none') found.push('backdrop-filter');
      if (cs.position === 'fixed') found.push('position fixed');
      if (/^(VIDEO|CANVAS|IFRAME)$/.test(el.tagName)) found.push(el.tagName);
    }
    return { checked: els.length, shadow, found: [...new Set(found)] };
  })()`) as Promise<{ checked: number; shadow: boolean; found: string[] }>;

/** Compositing properties animated right now (transitions, CSS and script animations) under `selector`. */
const running = (page: Page, selector: string) =>
  page.evaluate(`
    document.getAnimations()
      .filter(a => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest(${JSON.stringify(selector)}))
      .flatMap(a => a.effect.getKeyframes().flatMap(k => Object.keys(k)))
      .filter(p => ${JSON.stringify(COMPOSITED)}.includes(p))
  `) as Promise<string[]>;

for (const path of ['/roadmap?view=graph', '/graph']) {
  test(`canvas ${path}: endless animations are paint-only`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('.react-flow__node').first()).toBeVisible();
    await page.waitForTimeout(500);
    const found = await endless(page);
    expect(found.some(a => a.name === 'pulse-ring'), 'the in-progress pulse runs').toBe(true);
    expect(found.filter(a => a.props.length > 0)).toEqual([]);
  });
}

test('roadmap canvas: no compositing trigger under the edges, at rest and while a card is lit', async ({ page, isMobile }) => {
  await page.goto('/roadmap?view=graph');
  const card = page.locator('.rm-flow [data-testid="roadmap-card"]').first();
  await expect(card).toBeVisible();
  const nodes = '.rm-flow .react-flow__node';
  const rest = await triggers(page, nodes);
  expect(rest.checked, 'card elements checked').toBeGreaterThan(50);
  expect(rest.shadow, 'the card frames’ box-shadow transition is seen').toBe(true);
  expect(rest.found).toEqual([]);
  // Hovering (desktop) or tapping (phone) a card lights it and dims the others.
  if (isMobile) await card.tap();
  else await card.hover();
  await page.waitForTimeout(30);
  expect(await running(page, nodes)).toEqual([]);
  expect((await triggers(page, nodes)).found).toEqual([]);
});

test('graph canvas: milestone frames under the edges dim without a transition', async ({ page }) => {
  // The task level draws compound milestone frames; the edges lie above them.
  await page.goto('/graph?level=task');
  const frames = '.react-flow [data-testid="graph-group"]';
  await expect(page.locator(frames).first()).toBeVisible();
  const found = await triggers(page, frames);
  expect(found.checked).toBeGreaterThan(10);
  expect(found.found).toEqual([]);
});
