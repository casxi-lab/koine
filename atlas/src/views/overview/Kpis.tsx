// Headline figures of the project and version pages (dataviz stat tiles: label, value in proportional figures,
// optional note and meter). Each tile is a link into the list or view that holds the items.

import { ArrowUpRight, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { CountUp, Reveal } from './motion';

export interface Kpi {
  key: string;
  label: string;
  value: number;
  /** Text after the value ("/174"). */
  suffix?: string;
  note?: ReactNode;
  icon: LucideIcon;
  /** In-site link of the tile (the items behind the number); without it the tile is static. */
  to?: string;
  /** A meter or other small figure under the value. */
  figure?: ReactNode;
  /** Draws attention (blocked tasks): the icon takes the critical colour, the label says why. */
  critical?: boolean;
}

const TILE = 'group relative flex h-full min-h-[5.5rem] min-w-0 flex-col gap-1 rounded-xl border border-line bg-surface px-3.5 py-3 no-underline';

function TileFrame({ to, kpi, children }: { to?: string; kpi: string; children: ReactNode }) {
  if (!to) return <div className={TILE} data-kpi={kpi}>{children}</div>;
  return (
    <Link to={to} className={cn(TILE, 'transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-pop')} data-kpi={kpi}>
      {children}
    </Link>
  );
}

export function KpiRow({ items, className }: { items: Kpi[]; className?: string }) {
  return (
    <ul className={cn('grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6', className)} aria-label="要点" data-testid="kpis">
      {items.map((k, i) => (
        <Reveal key={k.key} as="li" index={i}>
          <TileFrame to={k.to} kpi={k.key}>
            <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-ink-3">
              <k.icon className={cn('size-3.5 shrink-0', k.critical && k.value > 0 && 'text-critical')} aria-hidden />
              <span className="truncate">{k.label}</span>
              {k.to && (
                <ArrowUpRight className="ml-auto size-3.5 shrink-0 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden />
              )}
            </span>
            <span className="flex items-baseline gap-0.5 leading-none">
              <CountUp value={k.value} className="text-[26px] font-semibold tracking-[-0.02em] text-ink-1" />
              {k.suffix && <span className="text-[14px] font-normal text-ink-3">{k.suffix}</span>}
            </span>
            {k.figure}
            {k.note && <span className="min-w-0 truncate text-[11.5px] text-ink-3">{k.note}</span>}
          </TileFrame>
        </Reveal>
      ))}
    </ul>
  );
}
