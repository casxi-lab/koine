// Site navigation: one list drives the desktop sidebar, the phone bottom bar and its "更多" sheet.

import {
  Activity, FileText, Gauge, GitPullRequest, LayoutDashboard, Lightbulb, ListChecks, MessageCircleQuestionMark, Network,
  Route, Scale, ShieldAlert, SquareKanban, type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Shown in the phone bottom bar (the rest go to the "更多" sheet). */
  primary?: boolean;
  /** Sidebar group. */
  group: 'views' | 'lists' | 'meta';
}

export const NAV: NavItem[] = [
  { to: '/', label: '总览', icon: LayoutDashboard, primary: true, group: 'views' },
  { to: '/board', label: '看板', icon: SquareKanban, group: 'views' },
  { to: '/roadmap', label: '路线图', icon: Route, primary: true, group: 'views' },
  { to: '/graph', label: '依赖图', icon: Network, primary: true, group: 'views' },
  { to: '/timeline', label: '时间线', icon: Activity, primary: true, group: 'views' },
  { to: '/tasks', label: '任务', icon: ListChecks, group: 'lists' },
  { to: '/adrs', label: 'ADR', icon: Scale, group: 'lists' },
  { to: '/findings', label: '发现', icon: Lightbulb, group: 'lists' },
  { to: '/decisions', label: '待你决定', icon: MessageCircleQuestionMark, group: 'lists' },
  { to: '/docs', label: '文档', icon: FileText, group: 'lists' },
  { to: '/prs', label: 'PR', icon: GitPullRequest, group: 'lists' },
  { to: '/sessions', label: '会话与用量', icon: Gauge, group: 'meta' },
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
