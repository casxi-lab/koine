// What a session asks of the owner in the app, to be read (待你决定); it is answered there.

import type { Asked } from '@/board/sessions';

export function Questions({ asks }: { asks: Asked[] }) {
  return (
    <div className="mt-1 grid gap-3 border-t border-line pt-2" data-cell="asks">
      {asks.map((q, i) => (
        <div key={i} className="min-w-0 text-[13px] leading-snug [overflow-wrap:anywhere]">
          <p className="whitespace-pre-wrap text-ink-1">{q.question}</p>
          <ul className="mt-1.5 grid gap-1">
            {q.options.map((o, j) => (
              <li key={j} className="rounded-md bg-wash px-2 py-1">
                <span className="font-medium text-ink-1">{o.label}</span>
                {o.description && <span className="block whitespace-pre-wrap text-[12px] text-ink-2">{o.description}</span>}
              </li>
            ))}
          </ul>
          {q.multi && <p className="mt-1 text-[11px] text-ink-3">可以多选</p>}
        </div>
      ))}
    </div>
  );
}
