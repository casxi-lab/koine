// Presentation configuration. This is the only hand-written configuration in atlas: it says
// how projects are drawn, never what they contain. Facts (versions, tasks, states, dependencies)
// all come from the extracted bundle.
//
// The projects the site draws (PROJECTS, PROJECT, ACTIVE_PROJECTS) are configured from the bundle
// (`configureProjects`, called by src/data/atlas.ts buildAtlas): the founded projects of the project key
// table (Core.ids.founded) and the project entities' roles, repositories and states. STYLES keeps the
// styles written here; a founded project without a style of its own takes one by the rule of
// `projectStyles` (lane; its key as label, as the five of STYLES, OD-D429; its logo's colour where
// LOGO_COLORS has one, else a categorical slot; and ink; atlas/README.md "Project styles").

import type { Project, ProjectId, ProjectState, Work } from './model.ts';

export interface ProjectStyle {
  id: ProjectId;
  label: string;
  role: string;
  /** Lane order in roadmap views; frozen predecessors share their successor's lane. */
  lane: number;
  /** Categorical slot colour, light and dark steps (validated adjacent in lane order). */
  color: { light: string; dark: string };
  /** Text label inside a filled mark of this colour. */
  ink: { light: string; dark: string };
  repo?: { owner: string; name: string };
  successorOf?: ProjectId;
}

// Lane order krepi, kosmo, kalyx, kyto, koine takes categorical slots 1–5 (blue, orange, aqua, yellow,
// magenta) of the reference palette; the adjacent-pair validator passes in both modes. Identity is never
// colour-only: lanes and text labels always accompany the hue (three slots are below 3:1 on light).
// The styles of the lanes from NEW_LANE on (the repository-only projects and the coordination repository)
// are relative: they move down by one lane for each founded project `projectStyles` adds, and a
// repository-only project's style is used only while it is not founded.
const STYLES: readonly ProjectStyle[] = [
  { id: 'krepi', label: 'krepi', role: '内核与系统', lane: 0,
    color: { light: '#2a78d6', dark: '#3987e5' }, ink: { light: '#ffffff', dark: '#ffffff' },
    repo: { owner: 'casxi-lab', name: 'krepi' } },
  { id: 'kosmo', label: 'kosmo', role: '桌面环境与 GUI 框架', lane: 1,
    color: { light: '#eb6834', dark: '#d95926' }, ink: { light: '#ffffff', dark: '#ffffff' },
    repo: { owner: 'casxi-lab', name: 'kosmo' } },
  { id: 'kalyx', label: 'kalyx', role: 'CAS 库', lane: 2,
    color: { light: '#1baf7a', dark: '#199e70' }, ink: { light: '#ffffff', dark: '#ffffff' },
    repo: { owner: 'casxi-lab', name: 'kalyx' } },
  { id: 'kyto', label: 'kyto', role: '硬件：电气、结构与 HIL', lane: 3,
    color: { light: '#eda100', dark: '#c98500' }, ink: { light: '#0b0b0b', dark: '#ffffff' },
    repo: { owner: 'casxi-lab', name: 'kyto' } },
  { id: 'koine', label: 'koine', role: '文档治理与 atlas', lane: 4,
    color: { light: '#e87ba4', dark: '#d55181' }, ink: { light: '#0b0b0b', dark: '#ffffff' },
    repo: { owner: 'casxi-lab', name: 'koine' } },
  { id: 'system', label: 'casxi-system', role: '旧内核仓库（冻结）', lane: 0, successorOf: undefined,
    color: { light: '#898781', dark: '#898781' }, ink: { light: '#ffffff', dark: '#ffffff' },
    repo: { owner: 'erthoaers', name: 'casxi-system' } },
  { id: 'cas', label: 'casxi-cas', role: '旧 CAS 仓库（冻结）', lane: 2,
    color: { light: '#898781', dark: '#898781' }, ink: { light: '#ffffff', dark: '#ffffff' },
    repo: { owner: 'erthoaers', name: 'casxi-cas' } },
  { id: 'kyma', label: 'kyma', role: '电气硬件（已并入 kyto）', lane: 3,
    color: { light: '#898781', dark: '#898781' }, ink: { light: '#ffffff', dark: '#ffffff' },
    repo: { owner: 'casxi-lab', name: 'kyma' } },
  { id: 'kamp', label: 'kamp', role: '图形组件仓库', lane: 5,
    color: { light: '#898781', dark: '#898781' }, ink: { light: '#ffffff', dark: '#ffffff' },
    repo: { owner: 'casxi-lab', name: 'kamp' } },
  { id: 'krino', label: 'krino', role: '仓库（未立项）', lane: 5,
    color: { light: '#898781', dark: '#898781' }, ink: { light: '#ffffff', dark: '#ffffff' },
    repo: { owner: 'casxi-lab', name: 'krino' } },
  { id: 'kyklo', label: 'kyklo', role: '几何组件仓库', lane: 5,
    color: { light: '#898781', dark: '#898781' }, ink: { light: '#ffffff', dark: '#ffffff' },
    repo: { owner: 'casxi-lab', name: 'kyklo' } },
  { id: 'build', label: 'casxi-build', role: '协调仓库', lane: 6,
    color: { light: '#52514e', dark: '#c3c2b7' }, ink: { light: '#ffffff', dark: '#0b0b0b' },
    repo: { owner: 'erthoaers', name: 'casxi-build' } },
];

/** The first lane after those of the five projects in progress; the lanes from it on are relative (above). */
export const NEW_LANE = 5;

/**
 * The categorical slots of the founded projects without a style below NEW_LANE or a colour in LOGO_COLORS, in the key
 * table's order, after the five of STYLES: slot 6 green and slot 8 red of the reference palette, and slot 7 teal, not
 * the reference palette's violet, which is krino's logo colour (OD-D413). With the five and krino's colour wherever its
 * key table row falls among slots 6–8, they pass the adjacent-pair checks in lane order in both modes (light on #fcfcfb,
 * dark on #1a1a19); the ink is white where it reaches 3:1 on the fill, else near-black, as STYLES chose. Green and red
 * share their hue families with the status colours `good` and `critical`; status is never drawn in a project's hue
 * (WORK_STYLE), so the two never stand for each other. Past the last slot a founded project takes NEUTRAL.
 */
export const NEW_SLOTS: readonly Pick<ProjectStyle, 'color' | 'ink'>[] = [
  { color: { light: '#008a17', dark: '#0aac23' }, ink: { light: '#ffffff', dark: '#ffffff' } },
  { color: { light: '#1f9bba', dark: '#0a819d' }, ink: { light: '#ffffff', dark: '#ffffff' } },
  { color: { light: '#ec4647', dark: '#eb6263' }, ink: { light: '#ffffff', dark: '#ffffff' } },
];
/**
 * The founded projects without a style below NEW_LANE that take their logo's colour instead of a slot of NEW_SLOTS
 * (OD-D413), with its ink; an entry is added only by an owner's decision, the others follow OD-D358. They take their
 * lane, label and role as the others do (`projectStyles`). krino: light is the tile of its logo (krino
 * .github/assets/logo.svg, #6250D6), as the light steps of the five of STYLES are their logos'; dark is the reference
 * palette's dark step of the same hue (slot 7, violet), as the five's are; white reaches 3:1 on both.
 */
export const LOGO_COLORS: ReadonlyMap<ProjectId, Pick<ProjectStyle, 'color' | 'ink'>> = new Map([
  ['krino', { color: { light: '#6250d6', dark: '#9085e9' }, ink: { light: '#ffffff', dark: '#ffffff' } }],
]);
/** The neutral grey of the repository-only and frozen projects, with their ink. */
export const NEUTRAL: Pick<ProjectStyle, 'color' | 'ink'> = { color: { light: '#898781', dark: '#898781' }, ink: { light: '#ffffff', dark: '#ffffff' } };

/** What the site reads of a project entity of the bundle (not its `displayName`: a label is the project's key, OD-D429). */
export type ProjectFacts = Pick<Project, 'id' | 'role' | 'state'> & { repo?: Project['repo'] };

/** Whether a style written here is that of a founded project: below NEW_LANE, with a colour of its own. */
const ownStyle = (id: ProjectId) => STYLES.some(s => s.id === id && s.lane < NEW_LANE && s.color.light !== NEUTRAL.color.light);
/**
 * The founded projects that take a new style: those without a style below NEW_LANE. A frozen or archived predecessor
 * founded again keeps its grey style on its successor's lane, so no project is styled twice.
 */
const addedOf = (founded: readonly ProjectId[]) => founded.filter(id => !STYLES.some(s => s.id === id && s.lane < NEW_LANE));

/**
 * The styles of the projects, for `founded` (the founded projects of the key table, in its order) and the project
 * entities `facts`. Each style of STYLES stays as it is, but that a repository-only project's (from NEW_LANE on) is
 * dropped once the project is founded. Each founded project without a style below NEW_LANE (`addedOf`) takes, in the
 * order of `founded`: the next lane from NEW_LANE, its colour in LOGO_COLORS or else the next slot of NEW_SLOTS
 * (NEUTRAL past the last; a project of LOGO_COLORS takes no slot), its key as label, as the five of STYLES are
 * labelled (OD-D429; not its entity's `displayName`, such as `casξ · krino`), its entity's `role` (empty when the
 * entity states none or there is no entity: the site then shows none) and its repository; the styles from NEW_LANE on
 * move down by as many lanes, and the added styles come before the first of them.
 */
export function projectStyles(founded: readonly ProjectId[], facts: readonly ProjectFacts[] = []): ProjectStyle[] {
  const added = addedOf(founded);
  const byId = new Map(facts.map(f => [f.id, f]));
  let slot = 0;
  const extra = added.map((id, i): ProjectStyle => {
    const f = byId.get(id);
    return {
      id, label: id, role: f?.role ?? '', lane: NEW_LANE + i, ...(LOGO_COLORS.get(id) ?? NEW_SLOTS[slot++] ?? NEUTRAL),
      ...(f?.repo ? { repo: { owner: f.repo.owner, name: f.repo.name } } : {}),
    };
  });
  const kept = STYLES.filter(s => !(s.lane >= NEW_LANE && founded.includes(s.id)));
  const at = kept.findIndex(s => s.lane >= NEW_LANE);
  const moved = kept.map(s => (s.lane >= NEW_LANE ? { ...s, lane: s.lane + added.length } : { ...s }));
  return at < 0 ? [...moved, ...extra] : [...moved.slice(0, at), ...extra, ...moved.slice(at)];
}

/**
 * The projects the site draws, configured from the bundle (configureProjects; the arrays and the record are updated in
 * place, so every importer sees the bundle's): PROJECTS in their order, PROJECT by id, ACTIVE_PROJECTS the founded ones
 * in lane order. Before a bundle is read, and for a bundle that does not name its founded projects (an atlas/ before
 * koine/0.3/A02/T02 wrote Core.ids.founded), the founded projects are those with a style of their own (the five in
 * progress), as the site drew them before.
 */
export const PROJECTS: ProjectStyle[] = [];
export const PROJECT: Record<string, ProjectStyle> = {};
export const ACTIVE_PROJECTS: ProjectId[] = [];
const STATES = new Map<ProjectId, ProjectState>();
let repoLane = NEW_LANE;
const listeners: (() => void)[] = [];

/** Configure the projects from a bundle: its founded projects (Core.ids.founded) and its project entities. */
export function configureProjects(founded: readonly ProjectId[] | undefined, facts: readonly ProjectFacts[] = []): void {
  const f = founded ?? STYLES.filter(s => ownStyle(s.id)).map(s => s.id);
  const styles = projectStyles(f, facts);
  PROJECTS.splice(0, PROJECTS.length, ...styles);
  for (const k of Object.keys(PROJECT)) delete PROJECT[k];
  for (const s of styles) PROJECT[s.id] = s;
  ACTIVE_PROJECTS.splice(0, ACTIVE_PROJECTS.length, ...f.filter(id => PROJECT[id]).sort((a, b) => PROJECT[a].lane - PROJECT[b].lane));
  STATES.clear();
  for (const x of facts) STATES.set(x.id, x.state);
  repoLane = NEW_LANE + addedOf(f).length;
  for (const fn of listeners) fn();
}

/** Run `fn` now and each time the projects are configured (the tables other modules derive from them). */
export function onProjectsConfigured(fn: () => void): void {
  listeners.push(fn);
  fn();
}

/** A project's state in the bundle (Project.state); undefined before a bundle is read or for a project it lacks. */
export const projectState = (id: ProjectId | undefined): ProjectState | undefined => (id === undefined ? undefined : STATES.get(id));

/** Whether a project is frozen or archived in the bundle (a predecessor). */
export const isFrozen = (id: ProjectId | undefined): boolean => ['frozen', 'archived'].includes(projectState(id) ?? '');

/** The lane of the repository-only projects that are not founded (the roadmap's 只建仓 lane). */
export const repositoryLane = (): number => repoLane;

configureProjects(undefined);

/** Status presentation: state is carried by icon + border style + label, never by project hue. */
export const WORK_STYLE: Record<Work, { label: string; icon: string; tone: 'good' | 'active' | 'critical' | 'muted' | 'none' }> = {
  'COMPLETE': { label: '已完成', icon: 'check', tone: 'good' },
  'IN PROGRESS': { label: '进行中', icon: 'circle-dot', tone: 'active' },
  'BLOCKED': { label: '阻塞', icon: 'octagon-pause', tone: 'critical' },
  'PLANNED': { label: '未开工', icon: 'circle', tone: 'muted' },
  'CANCELLED': { label: '已取消', icon: 'circle-slash', tone: 'none' },
};

/** Reserved status colours (reference palette), mode-invariant; always paired with icon + label. */
export const STATUS_COLORS = { good: '#0ca30c', warning: '#fab219', serious: '#ec835a', critical: '#d03b3b' };

/** Chart chrome tokens (reference palette). */
export const INK = {
  light: { surface: '#fcfcfb', plane: '#f9f9f7', primary: '#0b0b0b', secondary: '#52514e', muted: '#898781', grid: '#e1e0d9', axis: '#c3c2b7' },
  dark: { surface: '#1a1a19', plane: '#0d0d0d', primary: '#f0efec', secondary: '#c3c2b7', muted: '#898781', grid: '#2c2c2a', axis: '#383835' },
};
