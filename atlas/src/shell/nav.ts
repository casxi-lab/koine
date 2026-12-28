// Site navigation: one list drives the desktop sidebar, the phone bottom bar and its "更多" sheet.

import {
  Activity, ChartColumn, FileText, Gauge, GitPullRequest, Inbox, LayoutDashboard, Lightbulb, ListChecks, Network, Route,
  Scale, ShieldAlert, Signature, SquareKanban, type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  /** What the phone's bottom bar calls it, where the name is too long for a cell. */
  short?: string;
  icon: LucideIcon;
  /** Its place in the phone's bottom bar (the rest go to the "更多" sheet). */
  primary?: number;
  /** Sidebar group. */
  group: 'views' | 'lists' | 'meta';
}

export const NAV: NavItem[] = [
  { to: '/', label: '总览', icon: LayoutDashboard, primary: 1, group: 'views' },
  { to: '/board', label: '进度看板', short: '看板', icon: SquareKanban, primary: 3, group: 'views' },
  { to: '/roadmap', label: '路线图', icon: Route, group: 'views' },
  { to: '/graph', label: '依赖图', icon: Network, group: 'views' },
  { to: '/timeline', label: '时间线', icon: Activity, group: 'views' },
  { to: '/tasks', label: '任务', icon: ListChecks, group: 'lists' },
  { to: '/decisions', label: '待你决定', icon: Inbox, primary: 2, group: 'lists' },
  { to: '/prs', label: 'PR', icon: GitPullRequest, group: 'lists' },
  { to: '/adrs', label: 'ADR', icon: Scale, group: 'lists' },
  { to: '/findings', label: '发现', icon: Lightbulb, group: 'lists' },
  { to: '/docs', label: '文档', icon: FileText, group: 'lists' },
  { to: '/sessions', label: '会话与用量', icon: Gauge, group: 'meta' },
  { to: '/usage', label: '用量统计', icon: ChartColumn, group: 'meta' },
  { to: '/commands', label: '命令', icon: Signature, group: 'meta' },
  { to: '/quality', label: '数据质量', icon: ShieldAlert, group: 'meta' },
];

export const NAV_GROUP_LABEL: Record<NavItem['group'], string> = {
  views: '视图',
  lists: '列表',
  meta: '数据',
};

/** Nav item that owns a pathname ("/" only matches exactly). */
export function navItemFor(pathname: string): NavItem | undefined {
  if (pathname === '/' || pathname === '') return NAV[0];
  return NAV.find(n => n.to !== '/' && (pathname === n.to || pathname.startsWith(`${n.to}/`)));
}
