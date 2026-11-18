// Presentation configuration. This is the only hand-written configuration in casxi-atlas: it says
// how projects are drawn, never what they contain. Facts (versions, tasks, states, dependencies)
// all come from the extracted bundle.

import type { ProjectId, Work } from './model.ts';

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
export const PROJECTS: ProjectStyle[] = [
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
    repo: { owner: 'erthoaers', name: 'casxi-atlas' } },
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

export const PROJECT: Record<string, ProjectStyle> = Object.fromEntries(PROJECTS.map(p => [p.id, p]));
export const ACTIVE_PROJECTS: ProjectId[] = ['krepi', 'kosmo', 'kalyx', 'kyto', 'koine'];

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
