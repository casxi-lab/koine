// 异常条: what is wrong now, a line for each kind (several of one kind fold into one), the first two shown, then in small
// print what this page cannot see. With nothing wrong it is that one small line. The facts are src/board/alerts.ts's.

import { useState } from 'react';
import { ChevronRight, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { SourceMark } from '@/components/SourceMark';
import { Button } from '@/components/ui/button';
import { entityHref } from '@/data';
import type { AlertItem, Alerts } from '@/board/alerts';

const FIRST = 2;
const link = 'text-ink-1 underline decoration-line-strong underline-offset-2 hover:decoration-ink-1 max-md:inline-block max-md:py-1.5';

function Item({ item }: { item: AlertItem }) {
  const to = item.entity ? entityHref(item.entity) : item.to;
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
      <span className="min-w-0 [overflow-wrap:anywhere]">
        {to ? <Link to={to} className={link}>{item.text}</Link>
          : item.href ? <a href={item.href} target="_blank" rel="noreferrer" className={link}>{item.text}</a>
            : item.text}
      </span>
      {item.source && <SourceMark entity={item.source} />}
      {item.detail && <span className="line-clamp-2 min-w-0 basis-full font-mono text-[11px] text-ink-3 [overflow-wrap:anywhere]">{item.detail}</span>}
    </div>
  );
}

export function AlertStrip({ alerts, unseen }: Alerts) {
  const [all, setAll] = useState(false);
  const none = alerts.length > 0 ? '' : unseen.length > 0 ? '没有发现异常' : '没有异常';
  return (
    <section data-testid="alerts" className="flex min-w-0 flex-col gap-2">
      <h2 className="sr-only">异常</h2>
      {alerts.length > 0 && (
        <ul className="divide-y divide-line rounded-lg border border-line-strong bg-surface">
          {(all ? alerts : alerts.slice(0, FIRST)).map(a => (
            <li key={a.kind} data-alert={a.kind} className="flex min-w-0 gap-2.5 px-3 py-2.5 text-[13px] leading-relaxed text-ink-1">
              <TriangleAlert className="mt-0.5 size-4 shrink-0 text-critical" aria-hidden />
              {a.items.length === 1 ? <Item item={a.items[0]} /> : (
                <details className="group min-w-0 flex-1">
                  <summary className="flex cursor-pointer list-none items-center gap-1 font-medium max-md:-my-2.5 max-md:min-h-11 [&::-webkit-details-marker]:hidden">
                    {a.title}
                    <ChevronRight className="size-4 text-ink-3 transition-transform group-open:rotate-90" aria-hidden />
                  </summary>
                  <ul className="mt-1.5 flex flex-col gap-1.5">
                    {a.items.map((item, i) => <li key={i} className="flex min-w-0"><Item item={item} /></li>)}
                  </ul>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}
      {alerts.length > FIRST && (
        <Button variant="ghost" className="-ml-3 self-start max-md:h-11" aria-expanded={all} onClick={() => setAll(v => !v)}>
          {all ? '收起' : `另有 ${alerts.length - FIRST} 条`}
        </Button>
      )}
      {(none || unseen.length > 0) && <p className="text-[12px] text-ink-3">{[none, ...unseen].filter(Boolean).join(' · ')}</p>}
    </section>
  );
}
