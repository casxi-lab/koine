// The way to a task's figures and back: they stand in the address, and one that was opened on this page is a step of its own in the history, so that
// the browser's Back closes it and leaves the filters as they were.

import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import type { ReactNode } from 'react';
import type { EntityId } from '@shared/model';
import { withView } from '@/board/usage-page';

/** The state of a step that opened a task here; a link from another page has none, and closing then goes nowhere else. */
const HERE = { usageTask: true };

export function TaskLink({ task, className, children }: { task: EntityId; className?: string; children: ReactNode }) {
  const [params] = useSearchParams();
  return <Link to={{ search: `?${withView(params, { task })}` }} state={HERE} preventScrollReset className={className} data-open={task}>{children}</Link>;
}

export function useTask(): { /** Another one in its place, with no step in the history. */ go: (task: EntityId) => void; close: () => void } {
  const [params, setParams] = useSearchParams(), { state } = useLocation(), navigate = useNavigate();
  return {
    go: task => setParams(withView(params, { task }), { replace: true, preventScrollReset: true, state }),
    close: () => ((state as typeof HERE | null)?.usageTask ? navigate(-1) : setParams(withView(params, { task: undefined }), { replace: true, preventScrollReset: true })),
  };
}
