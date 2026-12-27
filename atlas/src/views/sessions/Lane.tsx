// One lane of the quota chart as an SVG (its places are src/board/quota-lanes.ts), and the legend, which has the same looks.
// Each kind of mark differs from the others in shape as well as in tone, so that none rests on its colour.

import { memo, type SVGAttributes } from 'react';
import { laneOf, plotOf, type Look } from '@/board/quota-lanes';
import { courseText, type Line } from '@/board/usage';
import { accountName } from '@/board/sessions';

const LOOK: Record<Look, SVGAttributes<SVGPathElement>> = {
  band: { fill: 'var(--ink-1)', fillOpacity: 0.07 },
  next: { fill: 'none', stroke: 'var(--ink-3)', strokeOpacity: 0.55, strokeDasharray: '3 3' },
  area: { fill: 'var(--ink-2)', fillOpacity: 0.3 },
  read: { fill: 'none', stroke: 'var(--ink-2)', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round' },
  day: { fill: 'none', stroke: 'var(--ink-2)', strokeWidth: 1.75, strokeDasharray: '4 4', strokeLinecap: 'round' },
  six: { fill: 'none', stroke: 'var(--ink-3)', strokeWidth: 1.5, strokeDasharray: '1.5 3.5', strokeLinecap: 'round' },
  reset: { fill: 'none', stroke: 'var(--ink-1)', strokeWidth: 2, strokeLinecap: 'round' },
  out: { fill: 'var(--st-critical)', stroke: 'var(--surface)', strokeWidth: 1.5, strokeLinejoin: 'round', style: { paintOrder: 'stroke' } },
  maybe: { fill: 'var(--surface)', stroke: 'var(--st-critical)', strokeWidth: 1.5, strokeLinejoin: 'round' },
  now: { fill: 'none', stroke: 'var(--ink-1)', strokeWidth: 1.25 },
};

/** Drawn again when the readings or the width change, not with every move of the pointer. */
export const Lane = memo(function Lane({ line, now, width, narrow }: { line: Line; now: number; width: number; narrow: boolean }) {
  const lane = laneOf(line, plotOf(now, width, narrow));
  return (
    <svg role="img" aria-label={`${accountName(line)}：${courseText(line.f, now)}`} width={width} height={lane.height} className="relative z-[1] block overflow-visible" data-lane={line.key}>
      {lane.marks.map((m, i) => <path key={i} d={m.d} data-look={m.look} {...LOOK[m.look]} />)}
      {lane.labels.map(l => (
        <text key={l.text} x={l.x} y={l.y} textAnchor={l.at} fontSize={11} fill={l.soft ? 'var(--ink-2)' : 'var(--ink-1)'} stroke="var(--surface)" strokeWidth={3} strokeLinejoin="round" style={{ paintOrder: 'stroke' }}>{l.text}</text>
      ))}
    </svg>
  );
});

const LEGEND: readonly { word: string; width: number; marks: readonly (readonly [Look, string])[]; /** Not where nothing is worked out. */ worked?: boolean }[] = [
  { word: '这一周', width: 18, marks: [['band', 'M0,0h18v12h-18z']] },
  { word: '已用，顶边是 100%', width: 18, marks: [['area', 'M0,12V7L9,4H18V12z'], ['read', 'M1,7L9,4H17']], worked: true },
  { word: '照近 24 小时的速度', width: 18, marks: [['day', 'M1,10L17,3']], worked: true },
  { word: '照近 6 小时的速度', width: 18, marks: [['six', 'M1,10L17,3']], worked: true },
  { word: '约在这时用完', width: 12, marks: [['out', 'M1,2h10l-5,8z']], worked: true },
  { word: '约在这时用完，说不准', width: 12, marks: [['maybe', 'M1,2h10l-5,8z']], worked: true },
  { word: '重置', width: 6, marks: [['reset', 'M3,1V11']] },
  { word: '下一周', width: 18, marks: [['next', 'M0.5,0.5h17v11h-17z']] },
];
export function Legend({ old }: { old: boolean }) {
  return (
    <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line pt-3 text-[11px] text-ink-2" data-testid="quota-legend">
      {LEGEND.filter(l => !old || !l.worked).map(l => (
        <li key={l.word} className="inline-flex items-center gap-1.5">
          <svg aria-hidden width={l.width} height={12} className="shrink-0 overflow-visible">{l.marks.map(([look, d]) => <path key={look} d={d} {...LOOK[look]} />)}</svg>{l.word}
        </li>
      ))}
      {!old && (
        <li className="inline-flex items-center gap-1.5">
          <span aria-hidden className="relative inline-block h-1.5 w-5 rounded-full bg-track"><i className="absolute -inset-y-[3px] left-3 w-0.5 rounded-full bg-ink-1" /></span>照均匀用法，现在该到这里
        </li>
      )}
    </ul>
  );
}
