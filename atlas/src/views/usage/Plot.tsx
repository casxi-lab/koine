// One chart of 用量统计: columns along the time, drawn as SVG (their places are src/board/usage-chart.ts), that the pointer, a tap
// and the arrow keys read. It is a slider for a screen reader, whose value is the whole reading. The reading floats beside the
// column; after a tap, and on a phone, it stands where the page puts it (`Readout`), for a finger would cover it.

import { useRef, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import type { Unit } from '@shared/usage/tally';
import { barOf, capsOf, cellAt, leftFor, middleOf, pitchOf, roomy, ticksOf, tickText, type Frame, type Label } from '@/board/usage-chart';
import { spoken, type Reading } from '@/board/usage-page';
import { useIsDesktop } from '@/lib/media';
import { projectColor } from '@/lib/tokens';
import { useWidth } from '@/views/overview/chart';

/** The main sessions and their agents are two steps of the ink, the stronger one the main sessions', for the hues are the projects'. */
export const MAIN = 'var(--ink-2)', AGENTS = 'color-mix(in oklab, var(--ink-1) 36%, var(--surface))';
/** A project's hue, and the same before it had a session for a task. */
export const paleOf = (project: string): string => `color-mix(in oklab, ${projectColor(project)} 36%, var(--surface))`;

/** The column that is read, and by what; `y`: how far down the pointer is, `left`: where the chart begins in the window. */
export interface Cursor { cell: number; by: 'mouse' | 'touch' | 'key'; y: number; left: number }

interface Props {
  name: string;
  /** Of each column its parts from below, and the colour of each part. */
  values: readonly (readonly number[])[];
  fills: readonly string[];
  /** The columns of every chart with the same scale; without it of this one. */
  all?: readonly number[];
  unit: Unit;
  high: number;
  /** What stands under the columns, and where a line goes up. */
  along: (f: Frame) => { labels: Label[]; lines?: number[] };
  read: (cell: number) => Reading;
  cursor: Cursor | undefined;
  onCursor: (next: Cursor | undefined) => void;
  /** What a click, or Enter, does with a column. */
  onPick?: (cell: number) => void;
}

const TOP = 20, FOOT = 22;

export function Plot({ name, values, fills, all, unit, high, along, read, cursor, onCursor, onPick }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>(), desktop = useIsDesktop(), pointer = useRef('mouse');
  const totals = values.map(v => v.reduce((a, b) => a + b, 0)), cells = values.length;
  const scale = all ?? totals, max = Math.max(...scale) * 1.02 || 1;
  const bare: Frame = { width, left: 0, top: TOP, high, cells, max };
  const ticks = roomy(bare, scale, unit) ? [] : ticksOf(max).map(v => ({ v, text: tickText(v, max, unit) }));
  const f: Frame = { ...bare, left: leftFor(ticks) };
  const base = f.top + high, { labels, lines = [] }: ReturnType<Props['along']> = width > 0 ? along(f) : { labels: [] };

  const last = cells - 1, at = Math.min(cursor?.cell ?? last, last), reading = read(at);
  const placeOf = (ev: { clientX: number; clientY: number }) => {
    const box = ref.current!.getBoundingClientRect();
    return { cell: cellAt(f, ev.clientX - box.left), y: ev.clientY - box.top, left: box.left };
  };
  const move = (ev: PointerEvent) => {
    if (ev.pointerType === 'mouse') onCursor({ ...placeOf(ev), by: 'mouse' });
  };
  const press = (ev: KeyboardEvent) => {
    const to = ({ ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: last } as Record<string, number | undefined>)[ev.key];
    if (ev.key === 'Escape') return onCursor(undefined);
    if (ev.key === 'Enter' && onPick) return onPick(at);
    if (to === undefined) return;
    ev.preventDefault();
    // The first key reads the last column, or the end it asks for.
    onCursor({ cell: cursor ? Math.min(last, Math.max(0, to)) : ev.key === 'Home' ? 0 : last, by: 'key', y: 0, left: ref.current!.getBoundingClientRect().left });
  };
  return (
    <div
      ref={ref} role="slider" tabIndex={0} aria-label={`${name}：左右键一格一格地读，Home 与 End 到两头${onPick ? '，回车只看这一天' : ''}`} aria-valuemin={0} aria-valuemax={last} aria-valuenow={at} aria-valuetext={spoken(reading)}
      className="relative min-w-0 rounded-md" style={{ height: base + FOOT }} data-plot={name}
      onPointerDown={ev => (pointer.current = ev.pointerType)} onPointerMove={move}
      onPointerLeave={ev => ev.pointerType === 'mouse' && cursor?.by === 'mouse' && onCursor(undefined)}
      onClick={ev => (pointer.current === 'mouse' ? onPick?.(placeOf(ev).cell) : onCursor({ ...placeOf(ev), by: 'touch' }))}
      onKeyDown={press} onBlur={() => cursor?.by === 'key' && onCursor(undefined)}
    >
      {width > 0 && (
        <svg aria-hidden width={width} height={base + FOOT} className="block overflow-visible">
          {ticks.map(t => <path key={t.v} d={`M${f.left},${base - (t.v / max) * high}H${width}`} stroke="var(--grid)" />)}
          {lines.map(x => <path key={x} d={`M${x},0V${base}`} stroke="var(--grid)" />)}
          {cursor && <rect x={middleOf(f, at) - pitchOf(f) / 2} y={0} width={pitchOf(f)} height={base} fill="var(--ink-1)" fillOpacity={0.07} data-read-cell={at} />}
          {values.map((v, i) => barOf(f, i, v).parts.map((d, j) => d && <path key={`${i} ${j}`} d={d} style={{ fill: fills[j] }} />))}
          <path d={`M${f.left},${base + 0.5}H${width}`} stroke="var(--axis)" />
          {ticks.map(t => <Text key={t.text} label={{ x: f.left - 6, text: t.text, at: 'end' }} y={base - (t.v / max) * high + 4} />)}
          {capsOf(f, totals, unit).map(l => <Text key={l.x} label={l} y={l.y} strong />)}
          {labels.map(l => <Text key={`${l.x} ${l.text}`} label={l} y={base + 16} />)}
        </svg>
      )}
      {cursor && desktop && cursor.by !== 'touch' && <Floating reading={reading} x={middleOf(f, at)} cursor={cursor} pick={onPick && '点一下，或按回车，只看这一天'} />}
    </div>
  );
}

const Text = ({ label: { x, text, at }, y, strong }: { label: Label; y: number; strong?: boolean }) => (
  <text x={x} y={y} textAnchor={at} fontSize={11} className="tabular" fill={strong ? 'var(--ink-1)' : 'var(--ink-3)'} fontWeight={strong ? 500 : undefined}>{text}</text>
);

const Lines = ({ lines, wide }: { lines: Reading['lines']; wide?: boolean }) => lines.map(l => (
  <p key={l.key} className={wide ? 'inline-flex items-center gap-1.5' : 'flex items-center justify-between gap-3'} data-read={l.key}>
    <span className="inline-flex min-w-0 items-center gap-1.5">
      {(l.project || l.tone) && <i aria-hidden className="h-[3px] w-2.5 shrink-0 rounded-full" style={{ background: l.project ? projectColor(l.project) : l.tone === 'main' ? MAIN : AGENTS }} />}{l.label}
    </span>
    <b className="tabular shrink-0 font-semibold text-ink-1">{l.value}</b>
  </p>
));

const WIDE = 224;
/** To the right of the column where the window has room for it. The slider says the same. */
function Floating({ reading: { title, lines }, x, cursor: { y, left }, pick }: { reading: Reading; x: number; cursor: Cursor; pick?: string }) {
  const right = left + x + 14 + WIDE + 16 <= window.innerWidth;
  return (
    <div
      aria-hidden data-testid="usage-readout" className="pointer-events-none absolute z-10 rounded-[10px] border border-line bg-surface px-3 py-2 text-[12px] leading-5 text-ink-2 shadow-pop"
      style={{ width: WIDE, top: Math.max(0, Math.round(y) - 40), left: right ? x + 14 : x - 14 - WIDE }}
    >
      <p className="font-semibold text-ink-1">{title}</p>
      <Lines lines={lines} />
      {pick && <p className="mt-1 border-t border-line pt-1 text-[11px] text-ink-3">{pick}</p>}
    </div>
  );
}

/** The reading where a finger has asked for it; before that `hint`. Nothing where there is a mouse and nobody has tapped. */
export function Readout({ cursor, read, hint, children }: { cursor: Cursor | undefined; read: (cell: number) => Reading; hint: string; children?: ReactNode }) {
  const phone = !useIsDesktop();
  if (!phone && cursor?.by !== 'touch') return null;
  if (!cursor) return <p className="mt-2 text-[12px] text-ink-3">{hint}</p>;
  const { title, lines } = read(cursor.cell);
  return (
    <div className="mt-2 grid gap-1 rounded-lg bg-wash px-3 py-2 text-[12px] leading-5 text-ink-2" data-testid="usage-readout">
      <p className="font-semibold text-ink-1">{title}</p>
      <div className="flex flex-wrap gap-x-4"><Lines lines={lines} wide /></div>
      {children}
    </div>
  );
}
