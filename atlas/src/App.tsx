// Routes (docs/design.md §4). Every page module is lazy, so route-level libraries (React Flow, ELK,
// Recharts, KaTeX) load with the route that uses them. Browser history by default; hash history
// when built with VITE_HASH_ROUTER=1 (static hosting without an SPA fallback).

import { lazy } from 'react';
import { createBrowserRouter, createHashRouter, RouterProvider, type RouteObject } from 'react-router';
import { AppShell, type RouteHandle } from './shell/AppShell';
import { RouteError } from './shell/DataGate';

const OverviewPage = lazy(() => import('./pages/OverviewPage'));
const BoardPage = lazy(() => import('./pages/BoardPage'));
const RoadmapPage = lazy(() => import('./pages/RoadmapPage'));
const GraphPage = lazy(() => import('./pages/GraphPage'));
const TimelinePage = lazy(() => import('./pages/TimelinePage'));
const TasksPage = lazy(() => import('./pages/TasksPage'));
const AdrsPage = lazy(() => import('./pages/AdrsPage'));
const FindingsPage = lazy(() => import('./pages/FindingsPage'));
const DecisionsPage = lazy(() => import('./pages/DecisionsPage'));
const DecisionListPage = lazy(() => import('./pages/DecisionListPage'));
const DocsPage = lazy(() => import('./pages/DocsPage'));
const PrsPage = lazy(() => import('./pages/PrsPage'));
const SessionsPage = lazy(() => import('./pages/SessionsPage'));
const UsagePage = lazy(() => import('./pages/UsagePage'));
const CommandsPage = lazy(() => import('./pages/CommandsPage'));
const QualityPage = lazy(() => import('./pages/QualityPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const EntityPage = lazy(() => import('./entities/EntityPage'));

const full: RouteHandle = { layout: 'full' };

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    errorElement: <RouteError />,
    children: [
      {
        // Page errors render inside the shell (navigation stays usable).
        errorElement: <RouteError />,
        children: [
          { index: true, element: <OverviewPage /> },
          { path: 'board', element: <BoardPage /> },
          { path: 'roadmap', element: <RoadmapPage />, handle: full },
          { path: 'graph', element: <GraphPage />, handle: full },
          { path: 'timeline', element: <TimelinePage /> },
          { path: 'tasks', element: <TasksPage /> },
          { path: 'adrs', element: <AdrsPage /> },
          { path: 'findings', element: <FindingsPage /> },
          { path: 'decisions', element: <DecisionsPage /> },
          { path: 'decisions/list', element: <DecisionListPage /> },
          { path: 'docs', element: <DocsPage /> },
          { path: 'prs', element: <PrsPage /> },
          { path: 'sessions', element: <SessionsPage /> },
          { path: 'usage', element: <UsagePage /> },
          { path: 'commands', element: <CommandsPage /> },
          { path: 'quality', element: <QualityPage /> },
          { path: 'e/*', element: <EntityPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

const hash = import.meta.env.VITE_HASH_ROUTER === '1';
// Browser history needs an absolute basename ("/atlas/" behind a proxy); "./" builds use hash history.
const base = import.meta.env.BASE_URL;
const basename = !hash && base.startsWith('/') && base !== '/' ? base.replace(/\/$/, '') : undefined;

const router = hash ? createHashRouter(routes) : createBrowserRouter(routes, { basename });

export function App() {
  return <RouterProvider router={router} />;
}
