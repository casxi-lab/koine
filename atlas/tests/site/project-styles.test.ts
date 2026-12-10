// The projects the site draws (shared/config.ts; koine/0.3/A02/T02 D5, OD-D358, OD-D359): configured from the bundle's
// founded projects (Core.ids.founded) and project entities. The twelve styles config.ts wrote at koine@49372248 (the
// start of koine/0.3/A02/T02) stay as they were; a founded project without a style of its own takes the next lane from 5,
// the next categorical slot from 6 and its entity's label and role (atlas/README.md, Project styles). The site modules
// that derive from the projects (src/views/timeline/events.ts) are loaded by a computed path, as tests/site does.

import { afterEach, describe, expect, it } from 'vitest';
import {
  ACTIVE_PROJECTS, configureProjects, NEUTRAL, NEW_SLOTS, PROJECT, PROJECTS, projectStyles, repositoryLane, type ProjectFacts,
} from '../../shared/config.ts';
import type { Core, Entity } from '../../shared/model.ts';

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

/** id, lane, colour (light, dark) and ink (light, dark) of the twelve styles of koine@49372248:atlas/shared/config.ts:24–61. */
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
const facts = (id: string, more: Partial<ProjectFacts> = {}): ProjectFacts => ({ id, displayName: `casξ · ${id}`, role: `${id} 的角色`, state: 'active', ...more });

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

  it('a repository-only project founded later drops its grey style and takes lane 5, slot 6 and its entity\'s label and role', () => {
    // kamp founded by its key table row: after kyto in the table's order.
    const founded = ['krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'koine'];
    configureProjects(founded, [...FOUNDED.map(id => facts(id)), facts('kamp', { displayName: 'casξ · kamp', role: '绘图', repo: { owner: 'casxi-lab', name: 'kamp' } })]);
    expect(PROJECT.kamp).toEqual({
      id: 'kamp', label: 'casξ · kamp', role: '绘图', lane: 5, ...NEW_SLOTS[0], repo: { owner: 'casxi-lab', name: 'kamp' },
    });
    expect(NEW_SLOTS[0]).toEqual({ color: { light: '#008a17', dark: '#0aac23' }, ink: { light: '#ffffff', dark: '#ffffff' } });
    expect(ACTIVE_PROJECTS).toEqual(['krepi', 'kosmo', 'kalyx', 'kyto', 'koine', 'kamp']);
    // The other styles as they were, the repository-only and coordination lanes one lane down.
    const moved = AT_START.filter(([id]) => id !== 'kamp').map(([id, lane, ...rest]) => [id, lane >= 5 ? lane + 1 : lane, ...rest]);
    expect(PROJECTS.filter(s => s.id !== 'kamp').map(row)).toEqual(moved);
    expect(PROJECTS.map(s => s.id).indexOf('kamp')).toBe(PROJECTS.map(s => s.id).indexOf('krino') - 1);
    expect(repositoryLane()).toBe(6);
  });

  it('takes slots 6–8 in the key table\'s order, then neutral grey; a role the entity does not state is none', () => {
    const founded = ['krepi', 'kalyx', 'kosmo', 'kyto', 'kamp', 'krino', 'kyklo', 'koine', 'kzeta'];
    const styles = projectStyles(founded, [facts('krino', { role: '' }), facts('kzeta')]);
    const added = styles.filter(s => s.lane >= 5 && founded.includes(s.id));
    expect(added.map(s => [s.id, s.lane, s.label, s.role, s.color, s.ink])).toEqual([
      ['kamp', 5, 'kamp', '', NEW_SLOTS[0].color, NEW_SLOTS[0].ink],
      ['krino', 6, 'casξ · krino', '', NEW_SLOTS[1].color, NEW_SLOTS[1].ink],
      ['kyklo', 7, 'kyklo', '', NEW_SLOTS[2].color, NEW_SLOTS[2].ink],
      ['kzeta', 8, 'casξ · kzeta', 'kzeta 的角色', NEUTRAL.color, NEUTRAL.ink],
    ]);
    // Violet's ink is near-black on dark: white is below 3:1 on #9887ef.
    expect(NEW_SLOTS[1].ink).toEqual({ light: '#ffffff', dark: '#0b0b0b' });
    expect(styles.find(s => s.id === 'build')?.lane).toBe(10);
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
    expect([PROJECT.kzeta.label, PROJECT.kzeta.role, PROJECT.kzeta.lane]).toEqual(['casξ · kzeta', '虚构的项目', 5]);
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
    expect([ev.GROUP_LABEL.kzeta, ev.GROUP_HINT.kzeta, ev.GROUP_COLOR.kzeta]).toEqual(['casξ · kzeta', '虚构的项目', 'var(--p-kzeta)']);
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
