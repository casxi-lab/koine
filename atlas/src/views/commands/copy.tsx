// For a session that is not the launcher's the owner takes the full text there himself: the text to copy, and the way to the session.

import { ArrowUpRight, Copy } from 'lucide-react';
import { useRef, useState } from 'react';
import { ANTIGRAVITY } from '@/board/sessions';
import { Button, buttonVariants } from '@/components/ui/button';

/** Copies a text, by itself the one that would be signed; where the browser does not let it, the text is there and selected. */
export function CopyText({ text, disabled, label = '复制说明' }: { text: () => string; disabled?: boolean; label?: string }) {
  const [state, setState] = useState<{ done: true } | { by: string }>();
  const pre = useRef<HTMLPreElement>(null);
  const copy = () => {
    const now = text();
    Promise.resolve().then(() => navigator.clipboard.writeText(now)).then(() => setState({ done: true }), () => {
      setState({ by: now });
      requestAnimationFrame(() => pre.current && window.getSelection()?.selectAllChildren(pre.current));
    });
  };
  return (
    <>
      <Button size="lg" disabled={disabled} onClick={copy}><Copy aria-hidden />{label}</Button>
      {state && <span role="status" className="min-w-0 text-[12px] text-ink-2">{'done' in state ? '已复制' : '没能复制，全文已经选中，请自己复制'}</span>}
      {state && 'by' in state && <pre ref={pre} className="max-h-72 basis-full overflow-auto whitespace-pre-wrap rounded-md bg-wash px-3 py-2 font-sans text-[12px] leading-relaxed text-ink-1 [overflow-wrap:anywhere]">{state.by}</pre>}
    </>
  );
}

/** The way to a session of the app: the one of the task, or the one that leads the stage. To one in the Antigravity App there is none, only to its front page. */
export function AppLink({ to, lead }: { to?: { name: string; href?: string }; lead?: boolean }) {
  if (!to?.href) return null;
  return <a href={to.href} target="_blank" rel="noreferrer" title={`会话 ${to.name}`} className={buttonVariants({ size: 'lg' })} data-cell="app">{to.href === ANTIGRAVITY ? '打开 Antigravity' : lead ? '去项目会话' : '在 App 打开'}<ArrowUpRight aria-hidden /></a>;
}
