// The charts of 用量统计. `Reader` is what the pointer, a tap and the arrow keys read of any of them: a slider for a screen reader, whose
// value is the whole reading. The reading floats beside the column; after a tap, and on a phone, it stands where the page puts it
// (`Readout`), for a finger would cover it. `Plot` is one chart of columns along the time, drawn as SVG (their places are
// src/board/usage-chart.ts).

import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import type { Unit } from '@shared/usage/tally';
import { barOf, capsOf, cellAt, leftFor, middleOf, pitchOf, roomy, stairsOf, ticksOf, tickText, type Frame, type Label } from '@/board/usage-chart';
import { spoken, type Reading } from '@/board/usage-page';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';
import { projectColor } from '@/lib/tokens';
import { useWidth } from '@/views/overview/chart';

/** The main sessions and their agents are two steps of the ink, the stronger one the main sessions', for the hues are the projects'. */
export const MAIN = 'var(--ink-2)', AGENTS = 'color-mix(in oklab, var(--ink-1) 36%, var(--surface))';
/** Of one project alone they are two steps of its hue. */
export const shadeOf = (project: string | undefined, tone: 'main' | 'agents'): string =>
  (!project ? (tone === 'main' ? MAIN : AGENTS) : tone === 'main' ? `color-mix(in oklab, ${projectColor(project)} 50%, var(--ink-1))` : projectColor(project));
/** A colour as it is before a project had a session for a task. */
export const paled = (color: string): string => `color-mix(in oklab, ${color} 36%, var(--surface))`;

/** The column that is read, and by what; `y`: how far down the pointer is, `left`: where the chart begins in the window, `room`: how high it is. */
export interface Cursor { cell: number; by: 'mouse' | 'touch' | 'key'; y: number; left: number; room: number }

interface Reads {
  name: string;
  read: (cell: number) => Reading;
  cursor: Cursor | undefined;
  onCursor: (next: Cursor | undefined) => void;
  /** What a click, or Enter, does with a column. */
  onPick?: (cell: number) => void;
}
interface ReaderProps extends Reads {
  box: RefObject<HTMLDivElement | null>;
  /** How many columns there are, which one is at a place, and where each has its middle. */
  cells: number;
  cellAt: (x: number) => number;
  middle: (cell: number) => number;
  /** What a key goes on by. */
  each?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export function Reader({ box, name, cells, cellAt, middle, each = '一格一格', read, cursor, onCursor, onPick, className, style, children }: ReaderProps) {
  const desktop = useIsDesktop(), pointer = useRef('mouse');
  const last = cells - 1, at = Math.min(cursor?.cell ?? last, last), reading = read(at);
  const placeOf = (ev: { clientX: number; clientY: number }) => {
    const { left, top, height } = box.current!.getBoundingClientRect();
    return { cell: cellAt(ev.clientX - left), y: ev.clientY - top, left, room: height };
  };
  const press = (ev: KeyboardEvent) => {
    const to = ({ ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: last } as Record<string, number | undefined>)[ev.key];
    if (ev.key === 'Escape') return onCursor(undefined);
    if (ev.key === 'Enter' && onPick) return onPick(at);
    if (to === undefined) return;
    ev.preventDefault();
    // The first key reads the last column, or the end it asks for.
    const { left, height } = box.current!.getBoundingClientRect();
    onCursor({ cell: cursor ? Math.min(last, Math.max(0, to)) : ev.key === 'Home' ? 0 : last, by: 'key', y: 0, left, room: height });
  };
  return (
    <div
      ref={box} role="slider" tabIndex={0} aria-label={`${name}：左右键${each}地读，Home 与 End 到两头${onPick ? '，回车只看这一天' : ''}`} aria-valuemin={0} aria-valuemax={last} aria-valuenow={at} aria-valuetext={spoken(reading)}
      className={cn('min-w-0 rounded-md', className ?? 'relative')} style={style} data-plot={name}
      onPointerDown={ev => (pointer.current = ev.pointerType)} onPointerMove={ev => ev.pointerType === 'mouse' && onCursor({ ...placeOf(ev), by: 'mouse' })}
      onPointerLeave={ev => ev.pointerType === 'mouse' && cursor?.by === 'mouse' && onCursor(undefined)}
      onClick={ev => (pointer.current === 'mouse' ? onPick?.(placeOf(ev).cell) : onCursor({ ...placeOf(ev), by: 'touch' }))}
      onKeyDown={press} onBlur={() => cursor?.by === 'key' && onCursor(undefined)}
    >
      {children}
      {cursor && desktop && cursor.by !== 'touch' && <Floating reading={reading} x={middle(at)} cursor={cursor} pick={onPick && '点一下，或按回车，只看这一天'} />}
    </div>
  );
}

interface Props extends Reads {
  /** Of each column its parts from below, and the colour of each part. */
  values: readonly (readonly number[])[];
  fills: readonly string[];
  /** The columns of every chart with the same scale; without it of this one. */
  all?: readonly number[];
  unit: Unit;
  high: number;
  /** What stands under the columns, and where a line goes up. */
  along: (f: Frame) => { labels: Label[]; lines?: number[] };
  /** The stretch before, over each column: undefined where nothing is known of it. */
  line?: readonly (number | undefined)[];
}

const TOP = 20, FOOT = 22;

export function Plot({ values, fills, all, unit, high, along, line, ...reads }: Props) {
  const [ref, width] = useWidth<HTMLDivElement>(), { cursor } = reads;
  const totals = values.map(v => v.reduce((a, b) => a + b, 0)), cells = values.length, at = Math.min(cursor?.cell ?? 0, cells - 1);
  const f = frameOf({ width, top: TOP, high, cells }, all ?? totals, unit, line !== undefined), ticks = scaleOf(f, unit);
  const base = f.top + high, { labels, lines = [] }: ReturnType<Props['along']> = width > 0 ? along(f) : { labels: [] };
  return (
    <Reader {...reads} box={ref} cells={cells} cellAt={x => cellAt(f, x)} middle={cell => middleOf(f, cell)} style={{ height: base + FOOT }}>
      {width > 0 && (
        <svg aria-hidden width={width} height={base + FOOT} className="block overflow-visible">
          <Scale f={f} ticks={ticks} />
          {lines.map(x => <path key={x} d={`M${x},0V${base}`} stroke="var(--grid)" />)}
          {cursor && <rect x={middleOf(f, at) - pitchOf(f) / 2} y={0} width={pitchOf(f)} height={base} fill="var(--ink-1)" fillOpacity={0.07} data-read-cell={at} />}
          {values.map((v, i) => barOf(f, i, v).parts.map((d, j) => d && <path key={`${i} ${j}`} d={d} style={{ fill: fills[j] }} />))}
          <path d={`M${f.left},${base + 0.5}H${width}`} stroke="var(--axis)" />
          {line && <Stairs f={f} line={line} />}
          {!line && capsOf(f, totals, unit).map(l => <Text key={l.x} label={l} y={l.y} strong />)}
          {labels.map(l => <Text key={`${l.x} ${l.text}`} label={l} y={base + 16} />)}
        </svg>
      )}
    </Reader>
  );
}

/** The line of the stretch before: in the ink, which is no project's, and in steps, so that it is no column. Its edge keeps it apart from what it goes over. */
export function Stairs({ f, line }: { f: Frame; line: readonly (number | undefined)[] }) {
  const d = stairsOf(f, line);
  return d && <g fill="none" strokeLinejoin="round"><path d={d} stroke="var(--surface)" strokeWidth={5} /><path d={d} stroke="var(--ink-1)" strokeWidth={2} data-line /></g>;
}
/** What that line is, under a chart. */
export const LineKey = ({ when, notes, drawn, children }: { when: string; notes: readonly string[]; drawn: boolean; children?: ReactNode }) => (
  <p className="mt-2 text-[12px] leading-relaxed text-ink-2" data-testid="usage-line-key">
    {drawn && <i aria-hidden className="mr-1.5 inline-block h-0.5 w-4 bg-ink-1 align-middle" />}<span className="text-ink-1">上一时段</span> <span className="tabular">{when}</span>{notes.map(n => <span key={n}>；{n}</span>)}。{children}
  </p>
);

/** Where the columns of a scale have no room for a figure each, there is one beside them; what its figures take is the frame's `left`. `ruled`:
 * always, for a line goes where the figures would stand. */
export function frameOf(bare: Omit<Frame, 'left' | 'max'>, scale: readonly number[], unit: Unit, ruled = false): Frame {
  const f: Frame = { ...bare, left: 0, max: Math.max(...scale) * 1.02 || 1 };
  return !(ruled && scale.some(v => v > 0)) && roomy(f, scale, unit) ? f : { ...f, left: leftFor(ticksOf(f.max).map(v => ({ text: tickText(v, f.max, unit) }))) };
}
/** Its steps, none where there is no room for them. */
export const scaleOf = (f: Frame, unit: Unit) => (f.left > 0 ? ticksOf(f.max).map(v => ({ v, text: tickText(v, f.max, unit) })) : []);
export const Scale = ({ f, ticks }: { f: Frame; ticks: ReturnType<typeof scaleOf> }) => ticks.map(({ v, text }) => {
  const y = f.top + f.high - (v / f.max) * f.high;
  return <g key={v}><path d={`M${f.left},${y}H${f.width}`} stroke="var(--grid)" /><Text label={{ x: f.left - 6, text, at: 'end' }} y={y + 4} /></g>;
});

export const Text = ({ label: { x, text, at }, y, strong }: { label: Label; y: number; strong?: boolean }) => (
  <text x={x} y={y} textAnchor={at} fontSize={11} className="tabular" fill={strong ? 'var(--ink-1)' : 'var(--ink-3)'} fontWeight={strong ? 500 : undefined}>{text}</text>
);

const Lines = ({ lines, wide }: { lines: Reading['lines']; wide?: boolean }) => lines.map(l => (
  <p key={l.key} className={wide ? 'inline-flex items-center gap-1.5' : 'flex items-center justify-between gap-3'} data-read={l.key}>
    <span className="inline-flex min-w-0 items-center gap-1.5">
      {(l.project || l.tone) && <i aria-hidden className="h-[3px] w-2.5 shrink-0 rounded-full" style={{ background: l.tone ? shadeOf(l.project, l.tone) : projectColor(l.project) }} />}{l.label}
    </span>
    <b className="tabular shrink-0 font-semibold text-ink-1">{l.value}</b>
  </p>
));

const WIDE = 224;
/** To the right of the column where the window has room for it. The slider says the same. */
function Floating({ reading: { title, lines }, x, cursor: { y, left, room }, pick }: { reading: Reading; x: number; cursor: Cursor; pick?: string }) {
  // Beside the pointer, but not below the chart where that has the room.
  const right = left + x + 14 + WIDE + 16 <= window.innerWidth, high = lines.length * 20 + (pick ? 60 : 36);
  return (
    <div
      aria-hidden data-testid="usage-readout" className="pointer-events-none absolute z-10 rounded-[10px] border border-line bg-surface px-3 py-2 text-[12px] leading-5 text-ink-2 shadow-pop"
      style={{ width: WIDE, top: Math.max(0, Math.min(Math.round(y) - 40, Math.round(room) - high)), left: right ? x + 14 : x - 14 - WIDE }}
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
