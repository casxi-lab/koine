// The refresh button in the top bar, as in Claude usage: the bundle is read once per page load, and
// the Mac pusher uploads a new one when casxi-build changes (checked every 10 minutes). It reads
// the server's status: newer data reloads the page, an expired login goes to the login page,
// otherwise it says the data is current. A dot marks newer data, seen by the live channel or the
// banner's polling, and a newer version of the site itself (the server's version has changed since the
// page was loaded), which reloads too; so does a page whose channel stopped at an expired login, once
// the login is valid again.

import { RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { loginHref, useAtlasState, useLive } from '@/data';
import { newerData, onStatus, readStatus, refreshAction } from '@/data/pusher';
import { formatTime } from '@/lib/format';
import { cn } from '@/lib/cn';

const TITLE = '检查新数据（Mac 每 10 分钟检查一次 casxi-build 的更新）';

export function RefreshButton({ compact }: { compact?: boolean }) {
  const s = useAtlasState();
  const loaded = s.status === 'ready' ? s.value.core.generatedAt : undefined;
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [newer, setNewer] = useState(false);
  const { phase, stale } = useLive();
  useEffect(() => onStatus(status => setNewer(newerData(loaded, status) && loaded !== undefined)), [loaded]);
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 4000);
    return () => window.clearTimeout(t);
  }, [note]);

  const refresh = async () => {
    if (busy) return;
    setBusy(true);
    const action = refreshAction(loaded, await readStatus(), stale || phase === 'expired');
    if (action.kind === 'reload') return window.location.reload();
    if (action.kind === 'login') return window.location.assign(loginHref());
    setBusy(false);
    setNote(action.kind === 'latest' ? `已是最新数据（生成于 ${formatTime(action.generatedAt)}）` : '刷新失败：无法读取服务器状态');
  };

  const icon = <RefreshCw className={cn(busy && 'motion-safe:animate-spin')} />;
  const dot = (newer || stale) && (
    <span
      aria-hidden
      className={cn('absolute size-2 rounded-full bg-ink-1', compact ? 'right-2 top-2' : '-right-1 -top-1 ring-2 ring-plane')}
    />
  );
  const label = stale ? '刷新（有新版本）' : newer ? '刷新（有新数据）' : '刷新';
  return (
    <>
      {compact ? (
        <Button variant="ghost" size="touch" className="relative" aria-label={label} title={TITLE} onClick={refresh} disabled={busy} data-testid="refresh-button">
          {icon}
          {dot}
        </Button>
      ) : (
        <Button variant="secondary" size="sm" className="relative" aria-label={label} title={TITLE} onClick={refresh} disabled={busy} data-testid="refresh-button">
          {icon}
          <span className="max-lg:hidden">刷新</span>
          {dot}
        </Button>
      )}
      {note &&
        createPortal(
          <div
            role="status"
            data-testid="refresh-note"
            className="fixed inset-x-0 bottom-[calc(var(--bottom-nav-h)+env(safe-area-inset-bottom)+0.75rem)] z-50 mx-auto w-fit max-w-[90vw] rounded-lg bg-ink-1 px-3 py-2 text-[13px] text-surface shadow-lg md:bottom-6"
          >
            {note}
          </div>,
          document.body,
        )}
    </>
  );
}
