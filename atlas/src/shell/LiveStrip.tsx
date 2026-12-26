// How fresh the page is, in the top bar (AppShell): the ledger's seq the page holds, when that event
// happened, and the commit of main its bundle was made from. The seq and the time follow the live channel
// (src/data/live.ts); a server without a ledger, or one not yet reached, leaves the seq the bundle was read
// at. A filled dot: up to date now. A hollow dot and 已中断: the last that was read, the channel is being
// tried again. 登录过期: nothing more comes until the page is loaded after a new login.
//
// The strip takes the width the bar has left and shows all three at every width of the window from 320 px,
// also beside a phone's cutout (e2e/live.spec.ts): on one line or two, on a phone on one while the channel is
// up. By its own width it gives up only what stands around them: the date of the time, then the words main and
// 台账. The whole is its title and accessible name. It is not a live region: a seq read out at every event would
// only be noise.

import { useAtlasState, useLive, type LivePhase } from '@/data';
import { cn } from '@/lib/cn';
import { formatTime, shortSha } from '@/lib/format';

const WORD: Partial<Record<LivePhase, string>> = { retrying: '已中断', expired: '登录过期' };

/** From which width of the strip a part is shown: with it, two lines at 11 px (one, for the date and on a phone) still hold everything. */
const FROM = {
  plain: { main: 'md:@[6rem]:inline max-md:@[12rem]:inline', ledger: 'md:@[8rem]:inline max-md:@[10.5rem]:inline', day: '@[17rem]:inline' },
  /** With one of the words above between the seq and the time. */
  word: { main: '@[8.5rem]:inline', ledger: '@[8.5rem]:inline', day: '@[21.5rem]:inline' },
};

export function LiveStrip({ className }: { className?: string }) {
  const bundle = useAtlasState();
  const live = useLive();
  const seq = live.seq ?? bundle.value?.core.ledger?.seq;
  const head = bundle.value?.repos.get('casxi-build')?.head;
  const word = WORD[live.phase];
  const current = live.phase === 'live' && live.seq !== null;
  const [day, time] = (live.at ? formatTime(live.at) : '').split(' ');
  const whole = [
    seq !== undefined && (live.seq === null ? `台账 ${seq}（数据包所读）` : `台账 ${seq}`),
    live.at && `该条事件 ${formatTime(live.at)}`,
    head && `main ${shortSha(head)}`,
    current && '实时',
    live.phase === 'retrying' && `已中断${live.since === null ? '' : `（自 ${formatTime(new Date(live.since).toISOString())}）`}，正在重连`,
    live.phase === 'expired' && '登录已过期，点“刷新”重新登录',
  ].filter(Boolean).join(' · ');
  const from = word ? FROM.word : FROM.plain;
  return (
    <div
      className={cn('@container min-w-0', className)}
      role={whole ? 'group' : undefined}
      aria-label={whole || undefined}
      title={whole || undefined}
      data-testid="live-strip"
      data-phase={live.phase}
    >
      {/* Two lines at most: the bar's row holds no more. */}
      <div className="flex max-h-8 min-h-4 flex-wrap items-center gap-x-1.5 overflow-hidden whitespace-nowrap text-[11px] leading-4 text-ink-3 md:justify-end md:gap-x-2">
        {(seq !== undefined || current || word) && (
          <span className="flex items-center gap-1">
            {(current || word) && (
              <span
                aria-hidden
                className={cn('shrink-0 rounded-full', current ? 'size-1.5 bg-ink-2' : 'size-2 border border-ink-2')}
                data-testid="live-strip-dot"
              />
            )}
            {seq !== undefined && (
              <>
                <span className={cn('hidden', from.ledger)}>台账</span>
                <span className="tabular text-ink-2" data-testid="live-strip-seq">
                  {seq}
                </span>
              </>
            )}
          </span>
        )}
        {word && <span className="font-medium text-ink-1">{word}</span>}
        {time && (
          <span className="tabular text-ink-2" data-testid="live-strip-time">
            <span className={cn('hidden', from.day)}>{day} </span>
            {time}
          </span>
        )}
        {head && (
          <span data-testid="live-strip-main">
            <span className={cn('hidden', from.main)}>main </span>
            {/* leading-none: beside the text font, the mono font would make its line higher than 16 px. */}
            <span className="font-mono leading-none text-ink-2">{shortSha(head)}</span>
          </span>
        )}
      </div>
    </div>
  );
}
