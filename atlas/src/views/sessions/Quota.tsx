// The weekly quotas on 会话与用量 (koine/0.4/A01/T03 D4): the accounts in three groups, what each has used, when its week is
// given anew and when it is used up at the pace it has. On a wide screen each stands on one time axis, the last 2 days and
// the next 7, which the pointer or the arrow keys read hour by hour; beside it what comes in the next days and how many Claude
// accounts can be used until when. On a phone that comes first, and an account's course is there when the reader opens it.
// The rules and the sentences are src/board/usage.ts, the places src/board/quota-lanes.ts.

import {
  ChartColumn, Check, ChevronDown, ChevronUp, Circle, CircleQuestionMark, OctagonAlert, RotateCw, TriangleAlert, Unplug, type LucideIcon,
} from 'lucide-react';
import { Fragment, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { Link } from 'react-router';
import type { State } from '@shared/usage/forecast';
import { daysOf, plotOf, roomLabel, xOf, type Plot } from '@/board/quota-lanes';
import { accountName, type SessionsView } from '@/board/sessions';
import {
  courseText, fewText, FIRST, freshText, groupText, hourAt, isOld, LAST, lineName, nextOf, percent, readoutOf, resetText, ROOM_NOTE, roomNotes, roomsOf, roomText, STATE, stepAt, unreadText, when,
  type Group, type Line, type Readout,
} from '@/board/usage';
import { Section } from '@/components/Layout';
import { Names } from '@/components/Names';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/cn';
import { useMediaQuery } from '@/lib/media';
import { Lane, Legend } from './Lane';

/** What the reader has opened, by name; see SessionsView. */
export interface Opened { has: (name: string) => boolean; toggle: (name: string) => void }

const LEVEL = { good: 'text-good', warn: 'text-warning', bad: 'text-critical', none: 'text-ink-3' };
const FILL = { good: 'var(--ink-2)', none: 'var(--ink-2)', warn: 'var(--st-warning)', bad: 'var(--st-critical)' };
const ICON: Record<State, LucideIcon> = {
  'signed-out': Unplug, unread: TriangleAlert, reset: RotateCw, plain: Circle, unused: Circle, gone: OctagonAlert, new: CircleQuestionMark, 'runs-out': TriangleAlert, near: TriangleAlert, lasts: Check,
};
/** Whether there is more to say of its course than the state does, and so something to open on a phone. */
const goes = ({ f }: Line): boolean => ['gone', 'new', 'runs-out', 'near', 'lasts'].includes(f.state);

/** `now`: the time itself, by which a reading gets old whatever keeps new ones away; `groups`: the quotas as they are then. */
export function Quota({ view, groups, now, opened }: { view: SessionsView; groups: Group[]; now: number; opened: Opened }) {
  const wide = useMediaQuery('(min-width: 1100px)');
  const old = isOld(view), fresh = freshText(groups, now);
  const says = [old ? '本周已用、何时重置' : '本周已用、何时重置、照现在的速度何时用完', ...(fresh ? [fresh] : []), ...(old ? ['采集程序还是旧的一版，不推算'] : [])];
  const props = { groups, now, old, opened };
  return (
    <Section
      title="额度" id="quota" description={<span data-testid="quota-note">{says.join(' · ')}</span>}
      actions={<Link to="/usage" aria-label="用量统计：每个任务用了多少" className={cn(buttonVariants({ size: 'sm' }), 'no-underline max-md:h-11')} data-testid="quota-usage"><ChartColumn aria-hidden />用量统计</Link>}
    >
      <Card className="px-3.5 py-3 md:px-5 md:py-3.5">{wide ? <Wide {...props} /> : <Narrow {...props} />}</Card>
    </Section>
  );
}
interface Props { groups: Group[]; now: number; old: boolean; opened: Opened }

/** One account beside its lane, or above it on a phone: what is used, what state that is, and what there is to know of it. */
function Account({ line: l, now }: { line: Line; now: number }) {
  const { state, used, even } = l.f, { word, level } = STATE[state], Icon = ICON[state];
  const shown = even !== undefined && state !== 'plain' ? even : undefined;
  const said = [['why', unreadText(l.f, now)], ['reset', resetText(l.f, now)], ['few', fewText(l.f)], ['five', l.five], ['work', l.work]] as const;
  return (
    <div className="min-w-0 py-2.5 text-[12px] leading-relaxed text-ink-2">
      {/* What has no room beside the name is the state, which then stands under it: how much is used stays where it is. */}
      <div className="flex min-w-0 items-baseline justify-between gap-x-2">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <h4 className="text-[13px] font-semibold text-ink-1" data-cell="name">
            {/* The two parts look different here; they break as Names has them. */}
            <span className="whitespace-nowrap">{accountName({ name: l.name })}{l.short && <span className="font-normal text-ink-2"> ·</span>}</span>{l.short && <> <span className="inline-block max-w-full font-normal text-ink-2">{l.short}</span></>}
          </h4>
          {word && <span className={cn('inline-flex items-center gap-1 text-[11px]', level === 'warn' || level === 'bad' ? 'text-ink-1' : 'text-ink-2')} data-cell="state" data-state={state}><Icon aria-hidden className={cn('size-3 shrink-0', LEVEL[level])} strokeWidth={2.5} />{word}</span>}
        </div>
        {used !== undefined && <span className="shrink-0 text-[11px] text-ink-3" data-cell="week">已用 <b className="tabular text-[18px] font-semibold leading-6 text-ink-1">{percent(used)}</b></span>}
      </div>
      {used !== undefined && (
        <div
          role="img" className="relative my-1.5 h-1.5 rounded-full bg-track" data-cell="meter"
          aria-label={`已用 ${percent(used)}${shown === undefined ? '' : `；照均匀用法，现在该到 ${percent(shown)}`}`} title={shown === undefined ? undefined : `照均匀用法，现在该到 ${percent(shown)}`}
        >
          <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(100, used)}%`, background: FILL[level] }} />
          {shown !== undefined && <i className="absolute -inset-y-1 -ml-px w-0.5 rounded-full bg-ink-1 shadow-[0_0_0_2px_var(--surface)]" style={{ left: `${shown}%` }} data-cell="even" />}
        </div>
      )}
      {said.map(([cell, text]) => text && <p key={cell} className="[overflow-wrap:anywhere]" data-cell={cell}>{text}</p>)}
    </div>
  );
}

/** Its name and what there is to say of all in it. */
function GroupHead({ group, now, className }: { group: Group; now: number; className?: string }) {
  return (
    <div className={cn('relative z-[3] flex flex-wrap items-baseline gap-x-2.5 rounded-lg bg-wash px-2 py-1.5 text-[12px] text-ink-2', className)}>
      <h3 className="text-[13px] font-semibold text-ink-1">{group.name}</h3><span data-cell="sum">{groupText(group, now)}</span>
    </div>
  );
}

/** The width of what stands on the axis, in whole pixels; 0 before it is known. */
function useWidth(ref: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const e = ref.current;
    if (!e) return;
    const measure = () => setWidth(e.clientWidth);
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(e);
    return () => seen.disconnect();
  }, [ref]);
  return width;
}

/** The names, and beside them the lanes. */
const ROW = 'relative grid grid-cols-[var(--names)_minmax(0,1fr)] gap-x-[18px]';
const NAMES = { '--names': '19rem' } as CSSProperties;

function Wide({ groups, now, old, opened }: Props) {
  const axis = useRef<HTMLDivElement>(null), width = useWidth(axis);
  /** The hour that is read, and where the pointer is. */
  const [cursor, setCursor] = useState<{ step: number; y: number } | undefined>(undefined);
  const plot = plotOf(now, width, false), here = xOf(plot, now);
  const readout = old ? undefined : readoutOf(groups, cursor?.step ?? 0, now);
  const point = (ev: PointerEvent<HTMLDivElement>) => {
    const at = axis.current!.getBoundingClientRect(), x = ev.clientX - at.left;
    if (x < 0 || x > at.width) return setCursor(undefined);
    setCursor({ step: stepAt(plot.from + (x / at.width) * (plot.to - plot.from), now), y: ev.clientY - at.top });
  };
  const press = (ev: KeyboardEvent) => {
    if (ev.key === 'Escape') return setCursor(undefined);
    const way = ev.key === 'ArrowLeft' ? -1 : ev.key === 'ArrowRight' ? 1 : 0, end = ev.key === 'Home' ? FIRST : ev.key === 'End' ? LAST : undefined;
    if (!way && end === undefined) return;
    ev.preventDefault();
    setCursor(c => ({ step: end ?? Math.min(LAST, Math.max(FIRST, (c?.step ?? 0) + way * (ev.shiftKey ? 24 : 1))), y: 0 }));
  };
  return (
    <div className="grid gap-x-7 gap-y-5 min-[1400px]:grid-cols-[minmax(0,1fr)_13.75rem]">
      <div className="min-w-0">
        <div className="relative isolate" style={NAMES} onPointerMove={old ? undefined : point} onPointerLeave={() => setCursor(undefined)} data-testid="quota-chart">
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 left-[calc(var(--names)_+_18px)]">
            {width > 0 && daysOf(plot).map(d => d.begins !== undefined && <i key={d.begins} className="absolute bottom-0 top-5 w-px bg-grid" style={{ left: d.begins }} />)}
            {width > 0 && <i className="absolute bottom-0 top-3.5 z-[2] w-[1.25px] bg-ink-1" style={{ left: here - 0.6 }} />}
          </div>
          <div className={ROW}>
            <div />
            <div
              ref={axis} className="relative h-9 min-w-0 rounded-md" data-testid="quota-axis"
              {...(readout ? {
                role: 'slider', tabIndex: 0, 'aria-label': '额度读数线：左右键一小时一小时地移，按住 Shift 一天一天地移，Home 与 End 到两头', 'aria-valuemin': FIRST, 'aria-valuemax': LAST, 'aria-valuenow': cursor?.step ?? 0,
                'aria-valuetext': spoken(readout), onKeyDown: press, onFocus: () => setCursor(c => c ?? { step: 0, y: 0 }), onBlur: () => setCursor(undefined),
              } : {})}
            >
              {width > 0 && <Axis plot={plot} />}
            </div>
          </div>
          {!old && <Strip groups={groups} plot={plot} now={now} />}
          {groups.map(g => (
            <Fragment key={g.id}>
              <GroupHead group={g} now={now} className="-mx-2 mt-2" />
              {g.lines.map((l, i) => (
                <div key={l.key} data-account={l.key} className={ROW}>
                  <div className={cn('min-w-0', i > 0 && 'border-t border-line')}><Account line={l} now={now} /></div>
                  <div className="min-h-[78px] min-w-0 self-center">{width > 0 && <Lane line={l} now={now} width={width} narrow={false} />}</div>
                </div>
              ))}
            </Fragment>
          ))}
          {readout && cursor && <Reader readout={readout} x={xOf(plot, hourAt(cursor.step, now))} y={cursor.y} width={width} />}
        </div>
        <Legend old={old} />
      </div>
      <aside className="grid content-start gap-5 max-[1400px]:grid-cols-2 max-[1400px]:border-t max-[1400px]:border-line max-[1400px]:pt-4 min-[1400px]:border-l min-[1400px]:border-line min-[1400px]:pl-5">
        <Coming groups={groups} now={now} old={old} opened={opened} />
        {!old && <Rooms groups={groups} now={now} />}
      </aside>
    </div>
  );
}

const spoken = ({ time, rows }: Readout): string => `${time}：${rows.map(r => `${r.name} ${r.value}`).join('；')}`;

function Axis({ plot }: { plot: Plot }) {
  const here = xOf(plot, plot.now);
  return (
    <div aria-hidden className="text-[11px] leading-4 text-ink-3">
      <span className="absolute top-0 whitespace-nowrap font-medium text-ink-1" style={{ left: here + 7 }}>现在 {when(plot.now, plot.now).split(' ')[1]}</span>
      <span className="absolute top-0.5 border-x-[4.5px] border-t-[6px] border-x-transparent border-t-ink-1" style={{ left: here - 4.5 }} />
      {daysOf(plot).map(d => d.text && <span key={d.middle} className={cn('absolute top-[18px] -translate-x-1/2 whitespace-nowrap', d.today && 'font-medium text-ink-1')} style={{ left: d.middle }}>{d.text}</span>)}
    </div>
  );
}

/** The line at the hour that is read, and what each account had used then or will have. The slider says the same. */
function Reader({ readout: { time, rows }, x, y, width }: { readout: Readout; x: number; y: number; width: number }) {
  // A long name takes a second line.
  const high = rows.reduce((n, r) => n + (r.name.length > 30 ? 40 : 20), 40), right = x + 14 + 288 <= width;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 z-10" style={{ width }}>
      <i className="absolute bottom-0 top-5 w-px bg-ink-3" style={{ left: x }} />
      <div
        className="absolute w-72 rounded-[10px] border border-line bg-surface px-3 py-2 text-[12px] leading-5 text-ink-2 shadow-pop" data-testid="quota-readout"
        style={{ top: `clamp(0px, ${Math.round(y - high / 2)}px, calc(100% - ${high}px))`, ...(right ? { left: x + 14 } : { right: width - x + 14 }) }}
      >
        <p className="font-semibold text-ink-1">{time}</p>
        {rows.map(r => <p key={r.key} className="flex justify-between gap-3" data-read={r.key}><span className="min-w-0"><Names text={r.name} /></span><b className="tabular shrink-0 font-semibold text-ink-1">{r.value}</b></p>)}
      </div>
    </div>
  );
}

/** Which Claude accounts can be used, along the axis; the list beside the chart says the same in words. */
function Strip({ groups, plot, now }: { groups: Group[]; plot: Plot; now: number }) {
  const claude = groups[0].lines, blind = claude.every(l => l.f.state === 'unread');
  return (
    <div className={ROW} data-testid="quota-rooms">
      <div className="min-w-0 pb-2 pt-0.5"><h3 className="text-[13px] font-semibold text-ink-1">还能用的 Claude 账号</h3><p className="text-[12px] leading-snug text-ink-2">{ROOM_NOTE}</p></div>
      <div aria-hidden className="relative z-[1] h-9 min-w-0 self-center text-[11px] font-medium text-ink-1">
        {plot.width > 0 && (blind ? <span className="absolute top-2.5" style={{ left: xOf(plot, now) + 10 }}>没有读数</span> : roomsOf(groups, now).map((r, i) => {
          const from = xOf(plot, r.from) + (i === 0 ? 3 : 1), wide = Math.max(0, xOf(plot, r.to) - from - 1);
          return (
            <span
              key={r.from} title={`${r.time}：${r.count} 个${r.names && `，${r.names}`}`} className="absolute inset-y-1 grid place-items-center overflow-hidden whitespace-nowrap rounded-[5px]"
              style={{ left: from, width: wide, background: r.count > 0 ? `color-mix(in oklab, var(--ink-1) ${5 + Math.min(6, r.count) * 3.5}%, transparent)` : 'color-mix(in oklab, var(--st-critical) 16%, transparent)' }}
            >
              {roomLabel(r, claude.length, wide)}
            </span>
          );
        }))}
      </div>
    </div>
  );
}

const Item = ({ time, children }: { time: string; children: ReactNode }) => (
  <li className="grid grid-cols-[6.6rem_minmax(0,1fr)] gap-x-2.5 border-t border-line py-2 text-[12px] leading-snug text-ink-1 min-[1400px]:grid-cols-1">
    <span className="tabular text-ink-3">{time}</span><span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
  </li>
);

/** On a phone the first three, and the others when the reader opens them. */
function Coming({ groups, now, old, opened, first }: { groups: Group[]; now: number; old: boolean; opened: Opened; first?: number }) {
  const all = nextOf(groups, now), few = first !== undefined && !opened.has('next');
  const more = first === undefined ? 0 : all.length - first, Chevron = few ? ChevronDown : ChevronUp;
  return (
    <div className="min-w-0" data-testid="quota-next">
      <h3 className="text-[13px] font-semibold text-ink-1">接下来几天</h3>
      <p className="mb-1.5 text-[11px] text-ink-3">{old ? '每周额度何时重置' : '每周额度；写“约”的是推算'}</p>
      {all.length > 0 ? <ol>{(few ? all.slice(0, first) : all).map(e => <Item key={e.key} time={e.time}><b className="font-semibold"><Names text={e.what} /></b>{e.more && <span className="block text-ink-2"><Names text={e.more} lines /></span>}</Item>)}</ol>
        : <p className="text-[12px] text-ink-2">{freshText(groups, now) ? '没有读到重置的时刻' : '没有读数，说不出来'}</p>}
      {more > 0 && <Button size="sm" className="mt-1 max-md:h-11" aria-expanded={!few} onClick={() => opened.toggle('next')}>{few ? `另有 ${more} 条` : '收起'}<Chevron /></Button>}
    </div>
  );
}

function Rooms({ groups, now }: { groups: Group[]; now: number }) {
  const blind = groups[0].lines.every(l => l.f.state === 'unread');
  return (
    <div className="min-w-0" data-testid="quota-many">
      <h3 className="mb-1.5 text-[13px] font-semibold text-ink-1">还能用几个 Claude 账号</h3>
      {blind ? <p className="text-[12px] text-ink-2">{roomText(groups, now)}</p> : (
        <>
          <ol>{roomsOf(groups, now).map(r => <Item key={r.from} time={r.time}><b className="font-semibold">{r.count} 个</b>{r.names && <>，<Names text={r.names} lines /></>}</Item>)}</ol>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink-3"><Names text={roomNotes(groups).join('')} /></p>
        </>
      )}
    </div>
  );
}

/** How many of the things to come a phone shows at once; what can be used until when stands behind the button for the others, and without one is there. */
const FEW = 3;
function Narrow({ groups, now, old, opened }: Props) {
  const any = groups.some(g => g.lines.some(l => goes(l) && opened.has(`lane ${l.key}`)));
  const [usable, ...which] = roomText(groups, now).split('：'), few = nextOf(groups, now).length <= FEW;
  const reckoned = !old && groups[0].lines.some(l => l.f.state !== 'unread');
  return (
    <>
      <div className="mb-3 grid gap-4 border-b border-line pb-3">
        {!old && (
          <div>
            <p className="text-[13px] leading-relaxed text-ink-1" data-testid="quota-usable"><b className="font-semibold">{usable}</b>{which.map(w => <Fragment key={w}>：<Names text={w} whole /></Fragment>)}</p>
            {reckoned && <p className="text-[11px] leading-relaxed text-ink-3" data-testid="quota-reckoned">{ROOM_NOTE}</p>}
          </div>
        )}
        <Coming groups={groups} now={now} old={old} opened={opened} first={FEW} />
        {reckoned && (few || opened.has('next')) && <Rooms groups={groups} now={now} />}
      </div>
      {groups.map(g => (
        <Fragment key={g.id}>
          <GroupHead group={g} now={now} className="-mx-1.5 mt-2.5" />
          {g.lines.map((l, i) => <Course key={l.key} line={l} now={now} opened={opened} className={cn(i > 0 && 'border-t border-line')} />)}
        </Fragment>
      ))}
      {any && <Legend old={old} />}
    </>
  );
}

function Course({ line: l, now, opened, className }: { line: Line; now: number; opened: Opened; className?: string }) {
  const name = `lane ${l.key}`, open = opened.has(name), Chevron = open ? ChevronUp : ChevronDown;
  return (
    <div data-account={l.key} className={cn('min-w-0', className)}>
      <Account line={l} now={now} />
      {goes(l) && (
        <div className="-mt-1 flex items-start gap-2 pb-2.5">
          <p className="min-w-0 flex-1 text-[12px] leading-relaxed text-ink-1" data-cell="course">{courseText(l.f, now)}</p>
          <Button size="sm" className="max-md:h-11" aria-expanded={open} aria-label={`走势：${lineName(l)}`} onClick={() => opened.toggle(name)}>走势<Chevron /></Button>
        </div>
      )}
      {goes(l) && open && <Measured line={l} now={now} />}
    </div>
  );
}

function Measured({ line, now }: { line: Line; now: number }) {
  const ref = useRef<HTMLDivElement>(null), width = useWidth(ref);
  return <div ref={ref} className="min-h-14 min-w-0 pb-2.5">{width > 0 && <Lane line={line} now={now} width={width} narrow />}</div>;
}
