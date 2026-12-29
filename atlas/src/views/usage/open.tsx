// What stands in the address, and the steps of the history it is changed by: a filter is a step of its own, so that the browser's Back takes it back,
// and what is chosen in the panel of a phone is one step together. The way to a task's figures and back: they stand in the address, and one that was opened
// on this page is a step too, so that Back closes it and leaves the filters as they were.

import { useMemo, useRef, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import type { EntityId } from '@shared/model';
import type { Stepped } from '@shared/usage/range';
import type { Tally } from '@shared/usage/tally';
import { plainAddress, viewOf, withView, type View } from '@/board/usage-page';

/** The address as it stands. What a component was rendered with may be one choice behind: React renders a step of the router when it has the
 * time, and a filter that is changed right after another would undo that, or a second step be the first once more. */
export const address = (): URLSearchParams => new URLSearchParams(window.location.search);

/** What a step of the history knows besides its address. */
interface Step extends Pick<Stepped, 'was'> {
  /** It leaves the page where it is: without it the shell would scroll to where the page stood when it had that address before. */
  stay?: true;
  /** It opened a task here; a link from another page has none, and closing then goes nowhere else. */
  usageTask?: true;
  /** The panel of the filters is open, and was opened at this address. */
  panel?: string;
}
const STAY: Step = { stay: true };
const HERE: Step = { ...STAY, usageTask: true };
const withWas = (was: Step['was']): Step => (was === undefined ? {} : { was });
const useStep = (): Step => (useLocation().state as Step | null) ?? {};

/** Some of the view; `was`: what its time was stepped back from. */
export type Some = Partial<View> & Pick<Stepped, 'was'>;
/** That, or what becomes of what is chosen now. `replace`: no step of its own. */
export type Change = (next: Some | ((view: View, was: Step['was']) => Some), how?: { replace?: boolean }) => void;
/** An order is no step of the history. */
const QUIET: readonly (keyof View)[] = ['sort', 'state', 'by', 'step'];

/** What is chosen, and how it is changed. `panel`: that of a phone, in which all the filters are; what is chosen in it is one step, which Back takes
 * back with the panel, and which is none where nothing was changed in the end. */
export function useView(tally: Tally, known: (task: EntityId) => boolean): { view: View; was: Step['was']; change: Change; panel: { open: boolean; show: () => void; close: () => void } } {
  const [params, setParams] = useSearchParams(), { was, panel } = useStep(), navigate = useNavigate(), closing = useRef(false), last = useRef<{ at: string; was: Step['was'] }>(undefined);
  const view = useMemo(() => viewOf(params, tally, known), [params, tally, known]);
  const plain = () => { const now = address(); return plainAddress(now, viewOf(now, tally, known)).toString(); };
  // Of the step that the address is at, which may not be on the page yet.
  const wasNow = () => (last.current?.at === address().toString() ? last.current.was : was);
  if (panel === undefined) closing.current = false;
  return {
    view, was,
    change(next, how = {}) {
      const now = address(), before = viewOf(now, tally, known), { was: stepped, ...more } = typeof next === 'function' ? next(before, wasNow()) : next;
      const from = 'range' in more ? stepped : wasNow(), quiet = Object.keys(more).some(key => QUIET.includes(key as keyof View)), to = plainAddress(now, { ...before, ...more });
      // What is chosen already, chosen once more.
      if (to.toString() === plainAddress(now, before).toString()) return;
      last.current = { at: to.toString(), was: from };
      setParams(to, {
        preventScrollReset: true, replace: how.replace || quiet || panel !== undefined, state: { ...STAY, ...withWas(from), ...(panel === undefined ? {} : { panel }) } satisfies Step,
      });
    },
    panel: {
      open: panel !== undefined,
      show: () => setParams(address(), { preventScrollReset: true, state: { ...STAY, ...withWas(wasNow()), panel: plain() } satisfies Step }),
      close() {
        // Once: the way back is taken a moment later.
        if (closing.current) return;
        closing.current = true;
        if (plain() === panel) void navigate(-1);
        else setParams(address(), { preventScrollReset: true, replace: true, state: { ...STAY, ...withWas(wasNow()) } satisfies Step });
      },
    },
  };
}

export function TaskLink({ task, className, children }: { task: EntityId; className?: string; children: ReactNode }) {
  const [params] = useSearchParams();
  return <Link to={{ search: `?${withView(params, { task })}` }} state={HERE} preventScrollReset className={className} data-open={task}>{children}</Link>;
}

export function useTask(): { /** It was opened on this page, not by a link from another. */ here: boolean; /** Another one in its place, with no step in the history. */ go: (task: EntityId) => void; close: () => void } {
  const [, setParams] = useSearchParams(), navigate = useNavigate(), here = useStep().usageTask === true;
  return {
    here,
    go: task => setParams(withView(address(), { task }), { replace: true, preventScrollReset: true, state: here ? HERE : STAY }),
    close: () => (here ? navigate(-1) : setParams(withView(address(), { task: undefined }), { replace: true, preventScrollReset: true, state: STAY })),
  };
}
