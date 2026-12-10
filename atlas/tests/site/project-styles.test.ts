// The projects the site draws (shared/config.ts; koine/0.3/A02/T02 D5, OD-D358, OD-D359, OD-D413, OD-D429): configured
// from the bundle's founded projects (Core.ids.founded) and project entities. The twelve styles config.ts wrote at
// koine@49372248 (the start of koine/0.3/A02/T02) stay as they were; a founded project without a style of its own takes
// the next lane from 5, its key as label, as the five's (OD-D429, not its entity's displayName), its entity's role, and
// its colour: krino its logo's (OD-D413), every other one the next categorical slot from 6 (atlas/README.md, Project
// styles). The site modules that derive from the projects
// (src/views/timeline/events.ts) are loaded by a computed path, as tests/site does.

import { afterEach, describe, expect, it } from 'vitest';
import {
  ACTIVE_PROJECTS, configureProjects, LOGO_COLORS, NEUTRAL, NEW_SLOTS, PROJECT, PROJECTS, projectStyles, repositoryLane,
  type ProjectFacts,
} from '../../shared/config.ts';
import type { Core, Entity, Project } from '../../shared/model.ts';

const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
interface EventsModule {
  GROUPS: string[];
  STACK: string[];
  GROUP_LABEL: Record<string, string>;
  GROUP_HINT: Record<string, string>;
  GROUP_COLOR: Record<string, string>;
  zeroGroups(): Record<string, number>;
  sumGroups(r: Record<string, number>): number;
  dailyCounts(events: { day: string; group: string }[], days: string[], groups: Set<string>): Map<string, Record<string, number>>;
}
const events = () => import(/* @vite-ignore */ site('views/timeline/events.ts')) as Promise<EventsModule>;
const atlasModule = () => import(/* @vite-ignore */ site('data/atlas.ts')) as Promise<{ buildAtlas(core: Core): unknown }>;

/**
 * id, lane, colour (light, dark) and ink (light, dark) of the twelve styles of koine@49372248:atlas/shared/config.ts:24–61,
 * the styles STYLES still writes: OD-D413 gives krino its logo's colour once founded (LOGO_COLORS), and its grey here
 * stays its style while it is not.
 */
const AT_START: [string, number, string, string, string, string][] = [
  ['krepi', 0, '#2a78d6', '#3987e5', '#ffffff', '#ffffff'],
  ['kosmo', 1, '#eb6834', '#d95926', '#ffffff', '#ffffff'],
  ['kalyx', 2, '#1baf7a', '#199e70', '#ffffff', '#ffffff'],
  ['kyto', 3, '#eda100', '#c98500', '#0b0b0b', '#ffffff'],
  ['koine', 4, '#e87ba4', '#d55181', '#0b0b0b', '#ffffff'],
  ['system', 0, '#898781', '#898781', '#ffffff', '#ffffff'],
  ['cas', 2, '#898781', '#898781', '#ffffff', '#ffffff'],
  ['kyma', 3, '#898781', '#898781', '#ffffff', '#ffffff'],
  ['kamp', 5, '#898781', '#898781', '#ffffff', '#ffffff'],
  ['krino', 5, '#898781', '#898781', '#ffffff', '#ffffff'],
  ['kyklo', 5, '#898781', '#898781', '#ffffff', '#ffffff'],
  ['build', 6, '#52514e', '#c3c2b7', '#ffffff', '#0b0b0b'],
];
const row = (s: (typeof PROJECTS)[number]) => [s.id, s.lane, s.color.light, s.color.dark, s.ink.light, s.ink.dark];
/** The founded projects of the key table at the start, in its order (krepi, kalyx, kosmo, kyto, koine). */
const FOUNDED = ['krepi', 'kalyx', 'kosmo', 'kyto', 'koine'];
/** krino's colour and ink, light and dark (OD-D413): its logo's tile #6250D6 and the reference palette's dark violet. */
const KRINO = { color: { light: '#6250d6', dark: '#9085e9' }, ink: { light: '#ffffff', dark: '#ffffff' } };
/** The categorical slots 6–8 after OD-D413: green, teal (no longer violet) and red, with their inks. */
const SLOTS = [
  { color: { light: '#008a17', dark: '#0aac23' }, ink: { light: '#ffffff', dark: '#ffffff' } },
  { color: { light: '#1f9bba', dark: '#0a819d' }, ink: { light: '#ffffff', dark: '#ffffff' } },
  { color: { light: '#ec4647', dark: '#eb6263' }, ink: { light: '#ffffff', dark: '#ffffff' } },
];
/** A project entity as the bundle gives it: its displayName is the `casξ · <key>` of its plan and the progress overview. */
type Facts = ProjectFacts & Pick<Project, 'displayName'>;
const facts = (id: string, more: Partial<Facts> = {}): Facts => ({ id, displayName: `casξ · ${id}`, role: `${id} 的角色`, state: 'active', ...more });

describe('the styles of the projects before a bundle is read (D5)', () => {
  it('are the twelve styles of config.ts at the start, with the five projects in progress founded', () => {
    expect(PROJECTS.map(row)).toEqual(AT_START);
    expect(ACTIVE_PROJECTS).toEqual(['krepi', 'kosmo', 'kalyx', 'kyto', 'koine']);
  });
});

describe('the styles of the projects at the start (D5)', () => {
  afterEach(() => configureProjects(undefined));

  it('keeps the twelve styles of config.ts, lanes, colours and inks in both modes, with the five founded', () => {
    configureProjects(FOUNDED, FOUNDED.map(id => facts(id)));
    expect(PROJECTS.map(row)).toEqual(AT_START);
    // Lane order, not the key table's; labels and roles of these styles are config.ts's, not the entities'.
    expect(ACTIVE_PROJECTS).toEqual(['krepi', 'kosmo', 'kalyx', 'kyto', 'koine']);
    expect([PROJECT.krepi.label, PROJECT.krepi.role, PROJECT.build.label]).toEqual(['krepi', '内核与系统', 'casxi-build']);
    expect(repositoryLane()).toBe(5);
  });

  it('draws the same for a bundle without Core.ids.founded', () => {
    configureProjects(undefined, FOUNDED.map(id => facts(id)));
    expect(PROJECTS.map(row)).toEqual(AT_START);
    expect(ACTIVE_PROJECTS).toEqual(['krepi', 'kosmo', 'kalyx', 'kyto', 'koine']);
  });
});

describe('a founded project without a style of its own (OD-D358, OD-D359)', () => {
  afterEach(() => configureProjects(undefined));

  it('a repository-only project founded later drops its grey style and takes lane 5, slot 6, its key as label and its entity\'s role', () => {
    // kamp founded by its key table row: after kyto in the table's order.
    const founded = ['krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'koine'];
    configureProjects(founded, [...FOUNDED.map(id => facts(id)), facts('kamp', { displayName: 'casξ · kamp', role: '绘图', repo: { owner: 'casxi-lab', name: 'kamp' } })]);
    expect(PROJECT.kamp).toEqual({
      id: 'kamp', label: 'kamp', role: '绘图', lane: 5, ...NEW_SLOTS[0], repo: { owner: 'casxi-lab', name: 'kamp' },
    });
    expect(NEW_SLOTS[0]).toEqual({ color: { light: '#008a17', dark: '#0aac23' }, ink: { light: '#ffffff', dark: '#ffffff' } });
    expect(ACTIVE_PROJECTS).toEqual(['krepi', 'kosmo', 'kalyx', 'kyto', 'koine', 'kamp']);
    // The other styles as they were, the repository-only and coordination lanes one lane down.
    const moved = AT_START.filter(([id]) => id !== 'kamp').map(([id, lane, ...rest]) => [id, lane >= 5 ? lane + 1 : lane, ...rest]);
    expect(PROJECTS.filter(s => s.id !== 'kamp').map(row)).toEqual(moved);
    expect(PROJECTS.map(s => s.id).indexOf('kamp')).toBe(PROJECTS.map(s => s.id).indexOf('krino') - 1);
    expect(repositoryLane()).toBe(6);
  });

  it('takes slots 6–8 in the key table\'s order, krino taking none, then neutral grey; a role the entity does not state is none', () => {
    const founded = ['krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'koine', 'kzeta', 'kxi'];
    const styles = projectStyles(founded, [facts('krino', { role: '' }), facts('kzeta'), facts('kxi')]);
    const added = styles.filter(s => s.lane >= 5 && founded.includes(s.id));
    expect(added.map(s => [s.id, s.lane, s.label, s.role, s.color, s.ink])).toEqual([
      ['kamp', 5, 'kamp', '', NEW_SLOTS[0].color, NEW_SLOTS[0].ink],
      ['krino', 6, 'krino', '', KRINO.color, KRINO.ink],
      ['kyklo', 7, 'kyklo', '', NEW_SLOTS[1].color, NEW_SLOTS[1].ink],
      ['kzeta', 8, 'kzeta', 'kzeta 的角色', NEW_SLOTS[2].color, NEW_SLOTS[2].ink],
      ['kxi', 9, 'kxi', 'kxi 的角色', NEUTRAL.color, NEUTRAL.ink],
    ]);
    expect(styles.find(s => s.id === 'build')?.lane).toBe(11);
    expect(styles.filter(s => ['kamp', 'krino', 'kyklo'].includes(s.id))).toHaveLength(3);
  });

  it('keeps the grey style of a frozen or archived predecessor founded again: no project is styled twice', () => {
    const founded = [...FOUNDED, 'kyma'];
    expect(projectStyles(founded, [facts('kyma')]).map(row)).toEqual(AT_START);
    configureProjects(founded, [...FOUNDED.map(id => facts(id)), facts('kyma')]);
    expect(PROJECTS.map(row)).toEqual(AT_START);
    expect(ACTIVE_PROJECTS).toEqual(['krepi', 'kosmo', 'kalyx', 'kyto', 'kyma', 'koine']);
    expect(repositoryLane()).toBe(5);
  });

  it('is configured from a bundle by buildAtlas: Core.ids.founded and the project entity', async () => {
    const { buildAtlas } = await atlasModule();
    const entity = (id: string, x: Record<string, unknown> = {}) => ({ id, kind: 'project', project: id, title: id, displayName: id, role: '', state: 'active', versions: [], ...x }) as unknown as Entity;
    buildAtlas({
      schema: 1, generatedAt: '2026-12-09T00:00:00-08:00', repos: [], edges: [], diagnostics: [],
      entities: [entity('krepi'), entity('kzeta', { displayName: 'casξ · kzeta', role: '虚构的项目' }), entity('system', { state: 'frozen' })],
      ids: { repos: [], findings: [], decisions: [], staged: ['krepi', 'kzeta'], founded: ['krepi', 'kzeta'] },
    });
    expect(ACTIVE_PROJECTS).toEqual(['krepi', 'kzeta']);
    expect([PROJECT.kzeta.label, PROJECT.kzeta.role, PROJECT.kzeta.lane]).toEqual(['kzeta', '虚构的项目', 5]);
  });
});

describe('krino\'s own colour, its logo\'s, and the slots after it (OD-D413)', () => {
  afterEach(() => configureProjects(undefined));

  /** The key table's founded projects now (koine#1067, ADR-0087), in its order. */
  const NOW = ['krepi', 'kalyx', 'kosmo', 'kyto', 'krino', 'koine'];
  const krinoFacts = facts('krino', { displayName: 'casξ · krino', role: 'krino 的角色', repo: { owner: 'casxi-lab', name: 'krino' } });

  it('krino founded takes lane 5, its logo\'s colour and white ink, not a categorical slot, its key as label and its entity\'s role', () => {
    configureProjects(NOW, [...FOUNDED.map(id => facts(id)), krinoFacts]);
    expect(LOGO_COLORS.get('krino')).toEqual(KRINO);
    expect(PROJECT.krino).toEqual({
      id: 'krino', label: 'krino', role: 'krino 的角色', lane: 5, ...KRINO, repo: { owner: 'casxi-lab', name: 'krino' },
    });
    expect(ACTIVE_PROJECTS).toEqual(['krepi', 'kosmo', 'kalyx', 'kyto', 'koine', 'krino']);
    // Drawn once: its grey style is dropped; the others as they were, the repository-only and coordination lanes one down.
    expect(PROJECTS.filter(s => s.id === 'krino')).toHaveLength(1);
    const moved = AT_START.filter(([id]) => id !== 'krino').map(([id, lane, ...rest]) => [id, lane >= 5 ? lane + 1 : lane, ...rest]);
    expect(PROJECTS.filter(s => s.id !== 'krino').map(row)).toEqual(moved);
    expect(repositoryLane()).toBe(6);
    // No project takes a slot: krino's colour is none of them.
    expect(PROJECTS.filter(s => NEW_SLOTS.some(n => n.color.light === s.color.light))).toEqual([]);
  });

  it('a project founded after krino takes slot 6, the first: krino takes none', () => {
    configureProjects([...NOW, 'kzeta'], [krinoFacts, facts('kzeta')]);
    expect([PROJECT.krino.lane, PROJECT.krino.color, PROJECT.krino.ink]).toEqual([5, KRINO.color, KRINO.ink]);
    expect([PROJECT.kzeta.lane, PROJECT.kzeta.color, PROJECT.kzeta.ink]).toEqual([6, SLOTS[0].color, SLOTS[0].ink]);
    expect([PROJECT.kamp.lane, PROJECT.kyklo.lane, PROJECT.build.lane]).toEqual([7, 7, 8]);
  });

  it('krino founded with kamp and kyklo: each its lane and colour in the key table\'s order, wherever krino\'s row falls', () => {
    const lanes = (founded: string[]) => projectStyles(founded, [krinoFacts])
      .filter(s => ['kamp', 'krino', 'kyklo', 'build'].includes(s.id)).map(s => [s.id, s.lane, s.color, s.ink]);
    // krino's row before kamp's and kyklo's.
    expect(lanes(['krepi', 'kalyx', 'kosmo', 'kyto', 'krino', 'kamp', 'kyklo', 'koine'])).toEqual([
      ['krino', 5, KRINO.color, KRINO.ink], ['kamp', 6, SLOTS[0].color, SLOTS[0].ink], ['kyklo', 7, SLOTS[1].color, SLOTS[1].ink],
      ['build', 9, { light: '#52514e', dark: '#c3c2b7' }, { light: '#ffffff', dark: '#0b0b0b' }],
    ]);
    // Between them.
    expect(lanes(['krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'koine']).slice(0, 3)).toEqual([
      ['kamp', 5, SLOTS[0].color, SLOTS[0].ink], ['krino', 6, KRINO.color, KRINO.ink], ['kyklo', 7, SLOTS[1].color, SLOTS[1].ink],
    ]);
    // After them.
    expect(lanes(['krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'kyklo', 'krino', 'koine']).slice(0, 3)).toEqual([
      ['kamp', 5, SLOTS[0].color, SLOTS[0].ink], ['kyklo', 6, SLOTS[1].color, SLOTS[1].ink], ['krino', 7, KRINO.color, KRINO.ink],
    ]);
    // Each of the three drawn once, the twelve styles' count kept.
    const all = projectStyles(['krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'koine'], [krinoFacts]);
    expect(all.map(s => s.id).sort()).toEqual(AT_START.map(([id]) => id).sort());
  });

  it('slot 7 is teal, white ink in both modes; slots 6 and 8 as they were', () => {
    expect(NEW_SLOTS).toEqual(SLOTS);
    // White reaches 3:1 on teal in both modes (3.25 on #1f9bba, 4.53 on #0a819d), as on krino's (5.77, 3.13).
    expect(NEW_SLOTS[1].ink).toEqual({ light: '#ffffff', dark: '#ffffff' });
    expect(NEW_SLOTS.map(s => s.color.light)).not.toContain('#6a4ce2');
  });
});

describe('the label of a founded project without a style of its own is its key, as the five\'s (OD-D429)', () => {
  afterEach(() => configureProjects(undefined));

  it('krino: its entity\'s displayName is casξ · krino, its label krino, on the time line too', async () => {
    const now = ['krepi', 'kalyx', 'kosmo', 'kyto', 'krino', 'koine'];
    configureProjects(now, [...FOUNDED.map(id => facts(id)), facts('krino', { displayName: 'casξ · krino' })]);
    expect(PROJECT.krino.label).toBe('krino');
    // Each founded project's label is its key: the five's written in STYLES, krino's by projectStyles.
    expect(ACTIVE_PROJECTS.map(id => PROJECT[id].label)).toEqual(['krepi', 'kosmo', 'kalyx', 'kyto', 'koine', 'krino']);
    expect((await events()).GROUP_LABEL.krino).toBe('krino');
  });

  it('a fictional project: whatever its entity\'s displayName, its label is its key, configured by buildAtlas too', async () => {
    for (const displayName of ['casξ · kzeta', 'casxi · Kzeta', 'Kzeta']) {
      expect(projectStyles([...FOUNDED, 'kzeta'], [facts('kzeta', { displayName })]).find(s => s.id === 'kzeta')?.label).toBe('kzeta');
    }
    const { buildAtlas } = await atlasModule();
    const kzeta = { id: 'kzeta', kind: 'project', project: 'kzeta', title: 'casξ · kzeta', displayName: 'casξ · kzeta', role: '虚构的项目', state: 'active', versions: [] } as unknown as Entity;
    buildAtlas({
      schema: 1, generatedAt: '2026-12-10T00:00:00-08:00', repos: [], edges: [], diagnostics: [], entities: [kzeta],
      ids: { repos: [], findings: [], decisions: [], staged: [...FOUNDED, 'kzeta'], founded: [...FOUNDED, 'kzeta'] },
    });
    expect([PROJECT.kzeta.label, PROJECT.kzeta.role]).toEqual(['kzeta', '虚构的项目']);
  });
});

describe('the project groups of the time line follow the founded projects (no 90–92)', () => {
  afterEach(() => configureProjects(undefined));

  it('are the founded projects in lane order and other, rebuilt when the projects are configured', async () => {
    const ev = await events();
    expect(ev.GROUPS).toEqual(['krepi', 'kosmo', 'kalyx', 'kyto', 'koine', 'other']);
    expect(ev.STACK).toEqual(['other', 'krepi', 'kosmo', 'kalyx', 'kyto', 'koine']);
    expect(ev.GROUP_COLOR.kyto).toBe('var(--p-kyto)');
    configureProjects([...FOUNDED, 'kzeta'], [facts('kzeta', { role: '虚构的项目' })]);
    expect(ev.GROUPS).toEqual(['krepi', 'kosmo', 'kalyx', 'kyto', 'koine', 'kzeta', 'other']);
    expect([ev.GROUP_LABEL.kzeta, ev.GROUP_HINT.kzeta, ev.GROUP_COLOR.kzeta]).toEqual(['kzeta', '虚构的项目', 'var(--p-kzeta)']);
    expect(ev.zeroGroups()).toEqual({ other: 0, krepi: 0, kosmo: 0, kalyx: 0, kyto: 0, koine: 0, kzeta: 0 });
    const counts = ev.dailyCounts([{ day: '2026-12-09', group: 'kzeta' }], ['2026-12-09'], new Set(ev.GROUPS));
    expect(counts.get('2026-12-09')?.kzeta).toBe(1);
  });

  it('names the frozen predecessors of other by the bundle\'s project states', async () => {
    const ev = await events();
    configureProjects(FOUNDED, [...FOUNDED.map(id => facts(id)), facts('system', { state: 'frozen' }), facts('cas', { state: 'frozen' }), facts('kyma', { state: 'archived' })]);
    expect(ev.GROUP_HINT.other).toBe('冻结前身（casxi-system、casxi-cas、kyma）、casxi-build 与只建仓的仓库');
  });
});
