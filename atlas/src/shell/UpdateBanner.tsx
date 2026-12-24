// A banner above every page while the Mac pusher fails to update the data, so stale data is
// never shown silently. The live channel brings each new status (its topic `status`); GET /api/status is
// read as well, on load, when the page is shown again and every 10 minutes (the pusher's interval), so
// that the banner does not depend on the channel. The overview says it in a line of its own (AlertStrip in
// src/views/overview), from the channel: there the banner stays away, once the channel has told it.

import { TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { useAsOf, useLive } from '@/data';
import { type AtlasStatus, failingUpdates, fetchStatus, onStatus } from '@/data/pusher';
import { formatTime } from '@/lib/format';

const INTERVAL_MS = 10 * 60_000;

export function UpdateBanner() {
  const [status, setStatus] = useState<AtlasStatus | null>(null);
  const { topics } = useLive();
  const { asOf } = useAsOf();
  const overview = useLocation().pathname === '/' && !asOf;
  useEffect(() => {
    let alive = true;
    const load = () => void fetchStatus().then(s => alive && setStatus(s));
    const onVisible = () => !document.hidden && load();
    load();
    const off = onStatus(s => alive && setStatus(s));
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(load, INTERVAL_MS);
    return () => {
      alive = false;
      off();
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, []);
  const alert = failingUpdates(status);
  if (!alert || (overview && failingUpdates(topics.status as AtlasStatus | undefined))) return null;
  return (
    <div role="status" className="mb-5 flex gap-3 rounded-lg border border-line bg-wash px-4 py-3 text-sm text-ink-2">
      <TriangleAlert className="mt-0.5 size-4 shrink-0 text-ink-1" aria-hidden />
      <div className="min-w-0">
        <p className="font-medium text-ink-1">数据更新连续失败 {alert.failures} 次</p>
        <p className="mt-0.5 leading-relaxed">
          自 {formatTime(alert.since ?? undefined)} 起，Mac 上的推送程序没能生成新的数据
          {alert.dataTime && `；这里显示的是 ${formatTime(alert.dataTime)} 生成的数据`}。
        </p>
        {alert.error && <p className="mt-1 break-all font-mono text-xs text-ink-3">{alert.error}</p>}
      </div>
    </div>
  );
}
