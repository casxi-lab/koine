// Sheet: a bottom drawer on phones (vaul, swipe to dismiss) and a side panel on desktop (radix
// Dialog). Use it for details that open from a list or graph instead of navigating away. The desktop
// panel is modal by default (overlay, focus trap); `modal={false}` keeps the page usable beside it.
// Canvas drawers (`snap`) open at a low snap point without an overlay, so the canvas above stays
// visible and usable (the selected node and its neighbours), and can be dragged up to read more.

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Drawer } from 'vaul';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  /** Force the presentation (default: drawer below 768 px, side panel above). */
  mode?: 'auto' | 'drawer' | 'panel';
  /**
   * Side panel only. `false`: no overlay and no focus trap; the panel sits under the top bar and
   * the page beside it (a canvas, a list) stays usable. Clicks outside do not close it and opening
   * it does not move focus; Escape and the close button do close it. The phone drawer is always
   * modal. Default true.
   */
  modal?: boolean;
  /**
   * Phone drawer only: snap points SHEET_SNAP (40 % and 88 % of the screen). It opens at the low
   * point with no overlay and stays non-modal, so the page above (a canvas) can still be panned and
   * tapped; dragging the handle (or the content at the low point) moves it between the points, and a
   * close button is shown. Swipe down from the low point or the close button dismisses it.
   */
  snap?: boolean;
  /** Phone drawer without `snap` only: what stands under the content, always in sight. */
  footer?: ReactNode;
  /** Phone drawer without `snap` only: move the focus once it is open (into it), and once it is closed (to what opened it). */
  onOpenFocus?: () => void;
  onCloseFocus?: () => void;
  /** Accessible label and test id of the snap drawer's close button. */
  closeLabel?: string;
  closeTestId?: string;
  className?: string;
}

/** Snap points of canvas drawers (fractions of the window height), low first. */
export const SHEET_SNAP = [0.4, 0.88] as const;

export function Sheet({
  open, onOpenChange, title, description, children, mode = 'auto', modal = true, snap = false, footer, onOpenFocus, onCloseFocus, closeLabel = '关闭', closeTestId, className,
}: SheetProps) {
  const desktop = useIsDesktop();
  const panel = mode === 'panel' || (mode === 'auto' && desktop);
  if (panel) {
    const keep = (e: Event) => e.preventDefault();
    return (
      <DialogPrimitive.Root open={open} onOpenChange={onOpenChange} modal={modal}>
        <DialogPrimitive.Portal>
          {modal && <DialogPrimitive.Overlay className="fixed inset-0 z-50 animate-fade-in bg-black/20 dark:bg-black/50" />}
          <DialogPrimitive.Content
            onInteractOutside={modal ? undefined : keep}
            onOpenAutoFocus={modal ? undefined : keep}
            onCloseAutoFocus={modal ? undefined : keep}
            data-modal={modal ? undefined : 'false'}
            className={cn(
              'fixed right-0 flex w-[min(30rem,100vw)] flex-col border-l border-line bg-surface shadow-pop outline-none',
              modal ? 'inset-y-0 z-50' : 'bottom-0 top-[calc(var(--nav-h)+env(safe-area-inset-top))] z-30',
              'animate-slide-in',
              className,
            )}
          >
            <div className="flex items-start gap-3 border-b border-line px-5 py-4">
              <div className="min-w-0 flex-1">
                <DialogPrimitive.Title className="text-base font-semibold leading-snug">{title}</DialogPrimitive.Title>
                {description ? (
                  <DialogPrimitive.Description className="mt-0.5 text-[13px] text-ink-2">{description}</DialogPrimitive.Description>
                ) : (
                  <DialogPrimitive.Description className="sr-only">详情</DialogPrimitive.Description>
                )}
              </div>
              <DialogPrimitive.Close className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-ink-3 hover:bg-wash hover:text-ink-1">
                <X className="size-4" />
                <span className="sr-only">关闭</span>
              </DialogPrimitive.Close>
            </div>
            <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    );
  }
  return snap ? (
    <SnapDrawer open={open} onOpenChange={onOpenChange} title={title} description={description} closeLabel={closeLabel} closeTestId={closeTestId} className={className}>
      {children}
    </SnapDrawer>
  ) : (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/30 dark:bg-black/55" />
        <Drawer.Content
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col rounded-t-2xl border-t border-line bg-surface outline-none',
            className,
          )}
          onOpenAutoFocus={onOpenFocus && (() => onOpenFocus())}
          onCloseAutoFocus={onCloseFocus && (ev => { ev.preventDefault(); onCloseFocus(); })}
        >
          <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line-strong" aria-hidden />
          <div className="px-5 pb-2 pt-3">
            <Drawer.Title className="text-base font-semibold leading-snug">{title}</Drawer.Title>
            {description ? (
              <Drawer.Description className="mt-0.5 text-[13px] text-ink-2">{description}</Drawer.Description>
            ) : (
              <Drawer.Description className="sr-only">详情</Drawer.Description>
            )}
          </div>
          <div className={cn('scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5', footer ? 'pb-4' : 'pb-[max(1.25rem,env(safe-area-inset-bottom))]')}>{children}</div>
          {footer && <div className="shrink-0 border-t border-line px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">{footer}</div>}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function SnapDrawer({
  open, onOpenChange, title, description, children, closeLabel, closeTestId, className,
}: Pick<SheetProps, 'open' | 'onOpenChange' | 'title' | 'description' | 'children' | 'closeLabel' | 'closeTestId' | 'className'>) {
  const [active, setActive] = useState<number | string | null>(SHEET_SNAP[0]);
  // Every opening starts at the low point.
  useEffect(() => {
    if (open) setActive(SHEET_SNAP[0]);
  }, [open]);
  const high = active === SHEET_SNAP[1];
  return (
    <Drawer.Root
      open={open}
      onOpenChange={onOpenChange}
      snapPoints={[...SHEET_SNAP]}
      activeSnapPoint={active}
      setActiveSnapPoint={setActive}
      modal={false}
    >
      <Drawer.Portal>
        {/* Full window height, moved down by vaul to the active snap point; the part below the
            screen at the high point is padded out of the scroll area. */}
        <Drawer.Content
          className={cn('fixed inset-x-0 bottom-0 z-50 flex h-dvh flex-col rounded-t-2xl border-t border-line bg-surface shadow-pop outline-none', className)}
          data-snap={high ? 'high' : 'low'}
          data-testid="sheet-snap"
        >
          <button
            type="button"
            className="mx-auto flex h-6 w-16 shrink-0 items-center justify-center"
            aria-label={high ? '收低' : '展开'}
            onClick={() => setActive(high ? SHEET_SNAP[0] : SHEET_SNAP[1])}
            data-testid="sheet-snap-handle"
          >
            <span className="mt-1 h-1.5 w-10 rounded-full bg-line-strong" aria-hidden />
          </button>
          <div className="flex items-start gap-2 pb-2 pl-5 pr-2 pt-1">
            <div className="min-w-0 flex-1 pt-1.5">
              <Drawer.Title className="text-base font-semibold leading-snug">{title}</Drawer.Title>
              {description ? (
                <Drawer.Description className="mt-0.5 text-[13px] text-ink-2">{description}</Drawer.Description>
              ) : (
                <Drawer.Description className="sr-only">详情</Drawer.Description>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-ink-2 hover:bg-wash hover:text-ink-1"
              aria-label={closeLabel}
              data-testid={closeTestId ?? 'sheet-close'}
            >
              <X className="size-5" />
            </button>
          </div>
          <div
            className={cn(
              'scrollbar-thin min-h-0 flex-1 px-5 pb-[calc(12dvh+max(1.25rem,env(safe-area-inset-bottom)))]',
              high ? 'overflow-y-auto' : 'overflow-hidden',
            )}
          >
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
