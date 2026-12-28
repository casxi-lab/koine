// The way to a task's figures and back: they stand in the address, and one that was opened on this page is a step of its own in the history, so that
// the browser's Back closes it and leaves the filters as they were.

import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import type { ReactNode } from 'react';
import type { EntityId } from '@shared/model';
import { withView } from '@/board/usage-page';

/** The address as it stands. What a component was rendered with may be one choice behind: React renders a step of the router when it has the
 * time, and a filter that is changed right after another would undo that, or a second step be the first once more. */
export const address = (): URLSearchParams => new URLSearchParams(window.location.search);

/** The state of a step that leaves the page where it is: without it the shell would scroll to where the page stood when it had that address before. */
export const STAY = { stay: true };
/** The state of a step that opened a task here; a link from another page has none, and closing then goes nowhere else. */
const HERE = { ...STAY, usageTask: true };

export function TaskLink({ task, className, children }: { task: EntityId; className?: string; children: ReactNode }) {
  const [params] = useSearchParams();
  return <Link to={{ search: `?${withView(params, { task })}` }} state={HERE} preventScrollReset className={className} data-open={task}>{children}</Link>;
}

export function useTask(): { /** It was opened on this page, not by a link from another. */ here: boolean; /** Another one in its place, with no step in the history. */ go: (task: EntityId) => void; close: () => void } {
  const [, setParams] = useSearchParams(), { state } = useLocation(), navigate = useNavigate(), here = (state as typeof HERE | null)?.usageTask === true;
  return {
    here,
    go: task => setParams(withView(address(), { task }), { replace: true, preventScrollReset: true, state: here ? HERE : STAY }),
    close: () => (here ? navigate(-1) : setParams(withView(address(), { task: undefined }), { replace: true, preventScrollReset: true, state: STAY })),
  };
}
