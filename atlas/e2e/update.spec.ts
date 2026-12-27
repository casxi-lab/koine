// New data in a page that is open (src/data/update.ts; koine/0.4/A00/T03 D6): the page goes over to it by itself, by the
// patches of the files it holds, and what the reader sees stays where it is. The case is the server: it gives the files with
// their digests and the patches that deploy/atlas_server/patch.py makes of them, and says in the live channel what it has.
// The rules are tested in tests/site/{update,patch,search-release}.test.ts.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';
import { boardFile } from '../extractor/board-file.ts';
import type { Adr, Core, Doc, Task } from '../shared/model.ts';
import { after, BUILD, Channel, mark } from './channel.ts';
import { expect, quiet, test } from './quiet.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

const DATA = new URL('../public/data/', import.meta.url), DEPLOY = fileURLToPath(new URL('../deploy', import.meta.url));
const LONG = 'plans/krepi-target-scope.md'; // the longest document of the fixture bundle, in the shard d000
const PLACE = '## 网络'; // about its middle
const TASK = 'krepi/0.1/F00/T03';
const PLAN = 'plans/krepi-0.1.md', SECTION = '## F00 工具链与检查门'; // the plan with that task's row, and the heading above it
const sha256 = (data: Buffer | string) => createHash('sha256').update(data).digest('hex');

/** The patches of files, as the pusher makes them; members of more than 2,000 bytes count as large, for the bundle is small. */
function patches(files: [file: string, old: string, now: string][], commits: [string, string]): (Buffer | null)[] {
  const out = execFileSync('python3', ['-I', '-c', `
import base64, json, sys
sys.path.insert(0, sys.argv[1])
from atlas_server import patch
patch.BIG = 2000
given = json.load(sys.stdin)
made = [patch.make(file, old.encode(), new.encode(), [given["commits"]]) for file, old, new in given["files"]]
print(json.dumps([m and base64.b64encode(m).decode() for m in made]))
`, DEPLOY], { input: JSON.stringify({ files, commits }), encoding: 'utf8', maxBuffer: 2 ** 26 });
  return (JSON.parse(out) as (string | null)[]).map(m => (m === null ? null : Buffer.from(m, 'base64')));
}

/** Puts lines into a document behind its line `place`; whatever is behind them moves. */
type Insert = (id: string, place: string, lines: string[]) => void;

/** The server of one page. */
class Server {
  /** Every content it has had, by file and digest: the volume keeps the last bundles. */
  private kept = new Map<string, string>();
  private patches = new Map<string, Buffer>();
  private now = new Map<string, string>();
  private channel = new Channel();
  private marks = 1;
  /** What was asked for since the last call of `since`: the paths, a digest left out. */
  private asked: string[] = [];
  head: string;
  constructor(private page: Page) {
    for (const file of [...readdirSync(DATA), ...readdirSync(new URL('docs/', DATA)).map(f => `docs/${f}`)]) {
      if (file.endsWith('.json') && file !== 'manifest.json') this.have(file, readFileSync(new URL(file, DATA), 'utf8'));
    }
    this.head = this.core().repos.find(r => r.key === 'casxi-build')!.head;
    this.describe();
  }
  core = () => JSON.parse(this.now.get('core.json')!) as Core;
  private have(file: string, text: string) {
    this.now.set(file, text);
    this.kept.set(`${file} ${sha256(text)}`, text);
  }
  private describe() {
    this.have('manifest.json', JSON.stringify({ files: [...this.now].filter(([file]) => file !== 'manifest.json').map(([file, text]) => ({ file, bytes: Buffer.byteLength(text), sha256: sha256(text) })) }));
  }
  status = () => ({ pusher: null, current: { id: 'b', uploadedAt: '2026-12-26T08:00:00Z', generatedAt: this.core().generatedAt, manifest: sha256(this.now.get('manifest.json')!) } });

  /**
   * The next merge, `n`: every element names its commit, `change` is what it did besides, and LONG has two lines more, at
   * PLACE; from then on it is in the shard `shard`.
   */
  merge(n: number, change: (core: Core, insert: Insert) => void = () => {}, shard = 'd000') {
    const before = new Map(this.now), old = this.head, core = this.core();
    const find = (id: string) => {
      const doc = core.entities.find((e): e is Doc => e.id === id)!, file = `docs/${doc.contentShard}.json`;
      return { doc, file, texts: JSON.parse(this.now.get(file)!) as Record<string, string> };
    };
    const insert: Insert = (id, place, more) => {
      const { doc, file, texts } = find(id), lines = texts[id].split('\n'), at = lines.indexOf(place) + 1;
      lines.splice(at, 0, ...more);
      this.have(file, JSON.stringify({ ...texts, [id]: lines.join('\n') }));
      for (const h of doc.headings ?? []) if (h.line > at) h.line += more.length;
      for (const { src } of core.entities) if (src?.path === doc.path && src.line && src.line > at) src.line += more.length;
    };
    this.head = `${n}`.repeat(40);
    change(core, insert);
    insert(LONG, PLACE, ['', `第 ${n} 次合并加的一段。`]);
    const { doc, file, texts: { [LONG]: text, ...others } } = find(LONG);
    doc.contentShard = shard;
    this.have(file, JSON.stringify(others));
    this.have(`docs/${shard}.json`, JSON.stringify({ ...JSON.parse(this.now.get(`docs/${shard}.json`) ?? '{}') as object, [LONG]: text }));
    core.generatedAt = `2099-01-0${n}T00:00:00-08:00`;
    const made = JSON.parse(JSON.stringify(core).replaceAll(old, this.head)) as Core;
    this.have('core.json', JSON.stringify(made));
    this.have('docs/board.json', JSON.stringify(boardFile(made)));
    const changed = [...this.now].filter(([file, text]) => file !== 'manifest.json' && before.has(file) && before.get(file) !== text);
    patches(changed.map(([file, text]) => [file, before.get(file)!, text]), [old, this.head]).forEach((patch, i) => {
      if (patch) this.patches.set(`${changed[i][0]} ${sha256(before.get(changed[i][0])!)}`, patch);
    });
    this.describe();
  }

  /** Open the page and tell it that the server has what it has loaded. */
  async open(path: string) {
    // Not `**/data/**`: the dev server has the site's modules under src/data/.
    await this.page.route(url => url.pathname.startsWith('/data/'), route => {
      const url = new URL(route.request().url()), file = url.pathname.slice('/data/'.length), [query, sha] = [...url.searchParams][0] ?? [];
      this.asked.push(`${file}${query ? `?${query}` : ''}`);
      if (query === 'from') {
        const body = this.patches.get(`${file} ${sha}`);
        return route.fulfill(body ? { body, contentType: 'application/octet-stream' } : { status: 404 });
      }
      const text = query === 'v' ? this.kept.get(`${file} ${sha}`) : this.now.get(file);
      return route.fulfill(text === undefined ? { status: 404 } : { body: text, contentType: 'application/json', headers: { etag: `W/"${sha256(text)}"` } });
    });
    await this.page.route('**/api/status', route => route.fulfill({ json: this.status() }));
    await this.channel.open(this.page);
    await this.page.goto(path);
    await (await this.channel.asked('')).fulfill({ json: { build: BUILD, mark: mark(1), topics: { status: this.status() } } });
    await expect(this.page.locator('main h1').first()).toBeVisible();
    await quiet(this.page);
    await this.page.evaluate('window.sameDocument = true');
  }
  /** Say in the channel what the server has now. */
  async say() {
    const route = await this.channel.asked(after(0, this.marks++));
    await route.fulfill({ json: { build: BUILD, mark: mark(this.marks), topics: { status: this.status() }, events: [] } });
  }
  /** As `say`, from an image of the server that came meanwhile. */
  async sayAsAnother() {
    const top = { build: 'b'.repeat(40), mark: mark(1), topics: { status: this.status() } };
    await (await this.channel.asked(after(0, this.marks))).fulfill({ json: { ...top, reload: true } });
    await (await this.channel.asked('')).fulfill({ json: top });
  }
  since = () => this.asked.splice(0);
  /** The commit in the top bar. */
  main = () => this.page.getByTestId('live-strip').filter({ visible: true }).getByTestId('live-strip-main');
  /** Until the top bar names the last merge; the page is still the same document. */
  async shown() {
    await expect(this.main()).toContainText(this.head.slice(0, 7));
    expect(await this.page.evaluate('window.sameDocument')).toBe(true);
    await expect(this.page.getByTestId('refresh-button').filter({ visible: true })).toHaveAttribute('aria-label', '刷新');
  }
}

test('case 28: three times new data under a graph with a task selected and moved out of sight: its panel, the selection and the view stay', async ({ page, isMobile }) => {
  const server = new Server(page);
  await server.open(`/graph?level=task&sel=${TASK}`);
  const canvas = page.locator('[data-testid="graph-canvas"][data-ready="1"]').first();
  await expect(canvas).toBeVisible({ timeout: 20_000 });
  const panel = isMobile ? page.getByRole('dialog') : page.getByTestId('graph-detail');
  await expect(panel.getByTestId('graph-detail-task')).toBeVisible();
  await expect(panel.getByTestId('graph-open-entity')).toHaveAttribute('href', `/e/${TASK}`);
  await page.evaluate(`document.querySelector('[data-testid="graph-detail-task"]').kept = true`);
  const view = () => page.locator('.react-flow__viewport').first().getAttribute('style');
  // Under the panel, or above the canvas on a phone, whose panel is at the bottom.
  const opened = await view(), box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + 100, box.y + 100);
  await (isMobile ? page.mouse.wheel(0, 600) : page.mouse.wheel(-600, 0));
  await expect.poll(view).not.toBe(opened);
  await quiet(page);
  const before = await view();
  server.since();
  for (const n of [1, 2, 3]) {
    server.merge(n, core => {
      const task = core.entities.find((e): e is Task => e.id === TASK)!;
      task.title = `第 ${n} 次合并改的题目`;
      // The last one brings a task too, so that the graph is laid out anew.
      if (n === 3) core.entities.push({ ...task, id: `${TASK.slice(0, -1)}9`, title: '新来的任务' } as Task);
    });
    await server.say();
    await server.shown();
    await expect(panel.getByText(`第 ${n} 次合并改的题目`).first()).toBeVisible();
    expect(server.since()).toEqual(['manifest.json?v', 'core.json?from']);
  }
  await expect(page.locator(`[data-testid="graph-task"][data-entity="${TASK.slice(0, -1)}9"]`)).toBeAttached({ timeout: 20_000 });
  await expect(page.getByTestId('graph-layout-busy')).toHaveCount(0, { timeout: 20_000 });
  await quiet(page);
  expect(await view()).toBe(before);
  expect(new URL(page.url()).searchParams.get('sel')).toBe(TASK);
  expect(await page.evaluate(`document.querySelector('[data-testid="graph-detail-task"]').kept`)).toBe(true);
});

test('case 28: another ADR in the network of them: the view stays', async ({ page }) => {
  const server = new Server(page);
  await server.open('/adrs?view=graph');
  const view = () => page.locator('.react-flow__viewport').first().getAttribute('style');
  await expect(page.locator('.react-flow__node').first()).toBeVisible();
  await quiet(page);
  const before = await view(), count = await page.locator('.react-flow__node').count();
  server.merge(1, core => {
    const adr = core.entities.find((e): e is Adr => e.kind === 'adr')!;
    core.entities.push({ ...adr, id: 'ADR-0999', number: 999, title: '新来的决定' });
  });
  await server.say();
  await server.shown();
  await expect(page.locator('.react-flow__node')).toHaveCount(count + 1);
  await quiet(page);
  expect(await view()).toBe(before);
});

test('case 28: new data under the search: the hit the reader has gone to stays chosen', async ({ page, isMobile }) => {
  test.skip(isMobile, 'by the keyboard');
  const server = new Server(page);
  await server.open('/tasks');
  await page.keyboard.press('ControlOrMeta+k');
  await page.getByTestId('palette-input').fill('F01/T00');
  const hits = page.getByTestId('palette-item'), chosen = page.locator('[cmdk-item][data-selected="true"]');
  await expect(hits.nth(1)).toBeVisible();
  await expect(page.getByTestId('palette-text')).toHaveCount(0); // every text shard is in
  await expect(chosen).toHaveAttribute('data-value', (await hits.first().getAttribute('data-value'))!);
  const second = (await hits.nth(1).getAttribute('data-value'))!;
  await page.keyboard.press('ArrowDown');
  await expect(chosen).toHaveAttribute('data-value', second);
  // A hit that comes before them, by which the new index is known.
  server.merge(1, core => {
    const task = core.entities.find((e): e is Task => e.id === TASK)!;
    core.entities.unshift({ ...task, id: 'krepi/0.0/F01/T00', title: '新来的任务' } as Task);
  });
  await server.say();
  await server.shown();
  await expect(page.locator('[data-testid="palette-item"][data-value="krepi/0.0/F01/T00"]')).toBeVisible();
  await expect(page.getByTestId('palette-text')).toHaveCount(0);
  await quiet(page);
  await expect(chosen).toHaveAttribute('data-value', second);
  // Another query: the first one again.
  await page.keyboard.press('Backspace');
  await expect.poll(async () => await chosen.getAttribute('data-value') === await hits.first().getAttribute('data-value')).toBe(true);
});

test('case 28: new data under a form that is half filled in: what was typed stays', async ({ page }) => {
  const server = new Server(page);
  await server.open('/timeline');
  await page.getByTestId('custom-trigger').click();
  await page.getByTestId('custom-from').fill('2026-11-04');
  await page.getByTestId('pr-from').fill('7');
  server.merge(1);
  await server.say();
  await server.shown();
  await quiet(page);
  await expect(page.getByTestId('custom-from')).toHaveValue('2026-11-04');
  await expect(page.getByTestId('pr-from')).toHaveValue('7');
});

test('case 28: new data under the plan row of a task: the place scrolled to and the view chosen stay', async ({ page }) => {
  const server = new Server(page);
  // Long enough to be scrolled in its box.
  server.merge(9, (_, insert) => insert(PLAN, SECTION, Array.from({ length: 40 }, (_, i) => `\n说明的第 ${i + 1} 段。`).join('\n').split('\n')));
  await server.open(`/e/${TASK}`);
  const mode = page.getByRole('radiogroup', { name: '原文视图' }).first(), box = page.locator('[aria-label$="附近的原文"]').first();
  await expect(mode.getByRole('radio', { name: '本节' })).toBeChecked(); // as for every short row
  const at = () => box.evaluate(el => el.scrollTop);
  await expect.poll(at).toBeGreaterThan(400); // its row, which is below the text put in
  await box.evaluate(el => void (el.scrollTop = 150));
  // Behind the row, and before it, by which the row is another line.
  for (const [n, place] of [[1, '## 依赖链'], [2, '## 里程碑']] as const) {
    server.merge(n, (_, insert) => insert(PLAN, place, ['', `第 ${n} 次合并加的。`]));
    await server.say();
    await server.shown();
    await quiet(page);
    expect(await at()).toBe(150);
  }
  await mode.getByRole('radio', { name: '逐列' }).click();
  server.merge(3, (_, insert) => insert(PLAN, '## 里程碑', ['', '第 3 次合并加的。']));
  await server.say();
  await server.shown();
  await quiet(page);
  await expect(mode.getByRole('radio', { name: '逐列' })).toBeChecked();
});

test('case 28: three times new data under a document: its text is the new one, and the page stays where it was scrolled to', async ({ page }) => {
  const server = new Server(page);
  // The page goes to the line it was opened at, which is behind the new ones; then the reader goes elsewhere.
  await server.open(`/e/${LONG}?lines=900`);
  const at = () => page.evaluate('window.scrollY') as Promise<number>;
  await expect.poll(at).toBeGreaterThan(5000);
  await page.evaluate('window.scrollTo(0, 1500)');
  await quiet(page);
  expect(await at()).toBe(1500);
  server.since();
  for (const [n, shard, asked] of [
    // Of its shard the document is more than half here, so that there is no patch of that one.
    [1, 'd000', ['docs/d000.json?from', 'docs/d000.json?v']],
    [2, 'd000', ['docs/d000.json?from', 'docs/d000.json?v']],
    [3, 'd001', ['docs/d000.json?from', 'docs/d001.json?v']],
  ] as const) {
    server.merge(n, undefined, shard);
    await server.say();
    await server.shown();
    await expect(page.getByText(`第 ${n} 次合并加的一段。`)).toBeAttached();
    await quiet(page);
    expect(server.since().sort()).toEqual(['core.json?from', ...asked, 'manifest.json?v']);
    expect(await at()).toBe(1500);
  }
});

test('case 29: a phone on the overview or the board loads docs/board.json alone again', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'what a phone alone has');
  for (const path of ['/', '/board']) {
    await page.unrouteAll();
    const server = new Server(page);
    await server.open(path);
    expect(server.since()).toEqual(['docs/board.json']);
    server.merge(1);
    await server.say();
    await server.shown();
    await quiet(page);
    expect(server.since()).toEqual(['manifest.json?v', 'docs/board.json?from']);
  }
});

test('case 39: the server has another version of the site too: nothing is taken, and the refresh button says so', async ({ page }) => {
  const server = new Server(page);
  await server.open('/tasks');
  const old = server.head;
  server.since();
  server.merge(1);
  await server.sayAsAnother();
  await expect(page.getByTestId('refresh-button').filter({ visible: true })).toHaveAccessibleName('刷新（有新版本）');
  await quiet(page);
  expect(server.since()).toEqual([]);
  await expect(server.main()).toContainText(old.slice(0, 7));
});

test('case 40: the first load asks for what it always did, without a name', async ({ page, isMobile }) => {
  for (const [path, files] of [['/', ['core.json', 'timeline.json']], ['/board', ['core.json']], ['/tasks', ['core.json']]] as const) {
    await page.unrouteAll();
    const server = new Server(page);
    await server.open(path);
    expect(server.since().sort(), path).toEqual(isMobile && path !== '/tasks' ? ['docs/board.json'] : files);
  }
});
