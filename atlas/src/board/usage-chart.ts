// The columns of 用量统计 (koine/0.4/A03/T03 D2) as shapes and words with their places: a column for each day or each hour, its
// parts one on the other, and the line in steps of the stretch before (T04 D2). Pure: the page gives the width and draws what comes back
// (src/views/usage/Plot.tsx), so that the places can be looked at and tested without it.

import type { Cell, Unit } from '../../shared/usage/tally.ts';
import { widthOf } from './quota-lanes.ts';
import { valueText } from './usage-page.ts';

/** `left`: the room for the scale's figures; `top`: that above the highest column, for its own; `max`: what the full height is worth. */
export interface Frame { width: number; left: number; top: number; high: number; cells: number; max: number }

export const pitchOf = ({ width, left, cells }: Frame): number => (width - left) / cells;
/** The middle of a column. */
export const middleOf = (f: Frame, cell: number): number => f.left + (cell + 0.5) * pitchOf(f);
/** The column at a place; the nearest one for a place beside them. */
export const cellAt = (f: Frame, x: number): number => Math.min(f.cells - 1, Math.max(0, Math.floor((x - f.left) / pitchOf(f))));

const px = (v: number): string => String(Math.round(v * 100) / 100);
/** At most 24 px wide, with a gap to the next one as wide as the columns allow. */
const thick = (pitch: number): number => Math.min(24, pitch > 7 ? pitch - 2 : pitch > 3 ? pitch - 1 : pitch * 0.8);

export interface Bar { /** Of each part its shape, '' of one that is nothing. */ parts: string[]; /** Its upper edge. */ y: number }
/** A column from below: a gap between its parts, and only its upper end is round. What is too low to be seen is a line. */
export function barOf(f: Frame, cell: number, values: readonly number[]): Bar {
  const w = thick(pitchOf(f)), x = middleOf(f, cell) - w / 2, base = f.top + f.high, gap = w > 14 ? 2 : 1, last = values.findLastIndex(v => v > 0);
  const box = (y: number, h: number, r: number) => `M${px(x)},${px(y + h)}V${px(y + r)}q0,${px(-r)} ${px(r)},${px(-r)}h${px(w - 2 * r)}q${px(r)},0 ${px(r)},${px(r)}V${px(y + h)}Z`;
  const all = values.reduce((n, v) => n + v, 0) * (f.high / f.max);
  if (all < 1.5) return { parts: values.map((_, i) => (i === last ? box(base - 1.5, 1.5, 0) : '')), y: base - 1.5 };
  let y = base;
  const parts = values.map((v, i) => {
    if (v <= 0) return '';
    const full = v * (f.high / f.max), h = i === last || full < 3 ? full : full - gap;
    y -= full;
    return box(y + full - h, h, i === last ? Math.min(4, w / 3, h) : 0);
  });
  return { parts, y };
}

/** All columns as one shape for each part of them, so that a line of many is a few paths. */
export function rowOf(f: Frame, values: readonly (readonly number[])[]): string[] {
  const parts: string[][] = [];
  values.forEach((v, i) => barOf(f, i, v).parts.forEach((d, j) => (parts[j] ??= []).push(d)));
  return parts.map(p => p.join(''));
}
/** A line in steps, level over the whole place of each column, which breaks off where there is no value. */
export function stairsOf(f: Frame, values: readonly (number | undefined)[]): string {
  const pitch = pitchOf(f);
  return values.map((v, i) => {
    if (v === undefined) return '';
    const y = px(f.top + f.high * (1 - v / f.max));
    return `${i > 0 && values[i - 1] !== undefined ? `V${y}` : `M${px(f.left + i * pitch)},${y}`}H${px(f.left + (i + 1) * pitch)}`;
  }).join('');
}
/** Where an hour begins, or ends, among the columns. */
export function placeOf(f: Frame, cells: readonly Cell[], hour: number): number {
  const i = Math.max(0, cells.findIndex(c => hour <= c.to)), { from, to } = cells[i];
  return f.left + (i + (hour - from) / (to - from)) * pitchOf(f);
}

/** Clean steps of a scale, about three of them; 0 is the base line and has none. */
export function ticksOf(max: number): number[] {
  if (!(max > 0)) return [];
  const raw = max / 3, ten = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].find(m => m * ten >= raw * 0.8)! * ten;
  return Array.from({ length: Math.floor((max * 1.001) / step) }, (_, i) => step * (i + 1));
}
/** A figure of the scale: as in the text, but without 约, and in one unit up to the top. */
export function tickText(v: number, max: number, unit: Unit): string {
  const plain = (n: number) => String(Number(n.toFixed(2)));
  if (unit === 'week') return max > 100 ? `${plain(v / 100)} 个号` : `${plain(v)}%`;
  return unit === 'cost' && v < 10 ? `$${plain(v)}` : valueText(v, unit);
}

export interface Label { x: number; text: string; at: 'start' | 'middle' | 'end' }
const startOf = (l: Label): number => l.x - (l.at === 'start' ? 0 : widthOf(l.text) / (l.at === 'end' ? 1 : 2)), endOf = (l: Label): number => startOf(l) + widthOf(l.text);
/** Whether a label stands clear of all that are there. */
const clear = (next: Label, there: readonly Label[]): boolean => there.every(l => startOf(next) > endOf(l) + 6 || endOf(next) + 6 < startOf(l));

/** Whether an upright line at `x` goes through a label, or all but touches it. */
export const crossed = (l: Label, x: number): boolean => x > startOf(l) - 2 && x < endOf(l) + 2;

/** The days under their columns: the last one always, and from it back each one that there is room for. */
export function dayLabels(f: Frame, days: readonly string[]): Label[] {
  const labels: Label[] = [];
  for (let i = days.length - 1; i >= 0; i--) {
    const next = inside(f, middleOf(f, i), days[i].slice(5));
    if (clear(next, labels)) labels.unshift(next);
  }
  return labels;
}
/** Whether every column has room above it for its figure; then there is no need of a scale. */
export const roomy = (f: Frame, values: readonly number[], unit: Unit): boolean => values.every(v => v <= 0 || widthOf(valueText(v, unit)) < pitchOf(f) - 2);
/** Above the columns: the figure of each where all have room, else that of the highest alone. `y`: where it stands. */
export function capsOf(f: Frame, values: readonly number[], unit: Unit): (Label & { y: number })[] {
  const most = values.indexOf(Math.max(...values)), all = roomy(f, values, unit);
  return values.flatMap((v, i) => (v > 0 && (all || i === most) ? [{ ...inside(f, middleOf(f, i), valueText(v, unit), f.left), y: barOf(f, i, [v]).y - 6 }] : []));
}
/** The room that the figures of a scale take. */
export const leftFor = (ticks: readonly { text: string }[]): number => (ticks.length > 0 ? Math.ceil(Math.max(...ticks.map(t => widthOf(t.text)))) + 8 : 0);
/** Around `x`, but not over an edge; `from`: the left one, which for a figure beside those of the scale is their right. */
function inside({ width }: Pick<Frame, 'width'>, x: number, text: string, from = 0): Label {
  const half = widthOf(text) / 2;
  return x - half < from ? { x: from, text, at: 'start' } : x + half > width ? { x: width, text, at: 'end' } : { x, text, at: 'middle' };
}

/** Along the hours: a line where a day begins, and under it the date, of the last day always and from it back of each that there is room for;
 * between the dates every hour, or every second, third, sixth or twelfth one, as many as there is room for. `hourOf`: which hour of its day one is. */
export function hourLabels(f: Frame, cells: readonly Cell[], hourOf: (hour: number) => string): { lines: number[]; labels: Label[] } {
  const pitch = pitchOf(f), begins = cells.flatMap((c, i) => (i === 0 || c.day !== cells[i - 1].day ? [i] : [])), every = [1, 2, 3, 6, 12].find(n => n * pitch >= 42);
  const labels: Label[] = [];
  const put = (cell: number, text: string) => {
    const next = inside(f, middleOf(f, cell), text);
    if (clear(next, labels)) labels.push(next);
  };
  [...begins].reverse().forEach(i => put(i, cells[i].day.slice(5)));
  if (every) cells.forEach((c, i) => {
    const clock = hourOf(c.from);
    if (!begins.includes(i) && Number(clock.slice(0, 2)) % every === 0) put(i, clock);
  });
  return { lines: begins.filter(i => i > 0).map(i => f.left + i * pitch), labels: labels.sort((a, b) => startOf(a) - startOf(b)) };
}

/** One axis from 0 on, on which each value has its place: the steps of the scale under it, and over it, one above the other, the words for two of them. */
export interface Axis { at: (value: number) => number; ticks: Label[]; me: Label; median: Label }
export function axisOf(width: number, values: readonly number[], me: number, median: number, unit: Unit): Axis {
  // Room for half of a dot at both ends.
  const edge = 8, max = Math.max(me, median, ...values) || 1, at = (v: number) => edge + (v / max) * (width - 2 * edge), ticks: Label[] = [];
  for (const v of [0, ...ticksOf(max)]) {
    const next = inside({ width }, at(v), v === 0 ? valueText(0, unit) : tickText(v, max, unit));
    if (clear(next, ticks)) ticks.push(next);
  }
  return { at, ticks, me: inside({ width }, at(me), `这一个 ${valueText(me, unit)}`), median: inside({ width }, at(median), `中位数 ${valueText(median, unit)}`) };
}
