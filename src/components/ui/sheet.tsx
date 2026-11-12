// Sheet: a bottom drawer on phones (vaul, swipe to dismiss) and a side panel on desktop (radix
// Dialog). Use it for details that open from a list or graph instead of navigating away. The desktop
// panel is modal by default (overlay, focus trap); `modal={false}` keeps the page usable beside it.

import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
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
  className?: string;
}

export function Sheet({ open, onOpenChange, title, description, children, mode = 'auto', modal = true, className }: SheetProps) {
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
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/30 dark:bg-black/55" />
        <Drawer.Content
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] flex-col rounded-t-2xl border-t border-line bg-surface outline-none',
            className,
          )}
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
          <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
