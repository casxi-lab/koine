// 手机通知 (koine/0.4/A02/T03): one line while this phone is told of new questions, a button where one helps, and folded away the phones that are
// registered. It is there once a verifier asks the site for phones, which the topic `push` of the live channel says; `topic` is another one
// whenever something has changed.

import { ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { HERE, type Here, OPENS, phoneSaid, type Phones, phonesSaid } from '@/board/phones';
import { Section } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { formatTime } from '@/lib/format';
import { SaidLine } from './parts';
import { ask, look, open, ownId, remove } from './phone';

export function Notify({ topic }: { topic: unknown }) {
  const [now, setNow] = useState<Phones & { here: Here }>(), last = useRef(now);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [unfolded, setUnfolded] = useState(false);
  const show = (value: typeof now) => setNow((last.current = value));
  async function step(work: () => Promise<Phones>, failed = '没有做成') {
    setBusy(true);
    setError(undefined);
    try {
      const value = await work();
      show({ ...value, here: await look(value) });
    } catch (e) {
      setError(`${failed}：${(e as Error).message}`);
      // It may stand otherwise by now, as where he was asked and refused. What another step has shown meanwhile stays.
      const shown = last.current, here = shown && (await look(shown).catch(() => undefined));
      if (here && shown === last.current) show({ ...shown, here });
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => void step(() => ask(), '没有读到'), [topic]);

  const { key, phones = [], here } = now ?? {}, all = phonesSaid(phones, formatTime), opens = here && OPENS[here];
  return (
    <Section title="手机通知" description="有新的题要你答时响一下，只写项目、任务与“有一道题”。" className="lg:col-start-1" id="phones">
      <div className="flex min-w-0 flex-col items-start gap-3" aria-busy={busy}>
        {here && <div data-cell="here" data-here={here}><SaidLine said={HERE[here]} /></div>}
        {key === null && <SaidLine said={{ tone: 'wait', word: 'Mac 上的验签器没有来问，现在发不出通知' }} />}
        {key && opens && <Button size="lg" disabled={busy} onClick={() => void step(() => open(key, here === 'lost'))}>{opens}</Button>}
        {error && <SaidLine said={{ tone: 'bad', word: error }} />}
        {all && <div data-cell="all"><SaidLine said={all} /></div>}
        {phones.length > 0 && (
          <details className="group w-full min-w-0 text-[13px]" open={unfolded || phones.some(p => p.state ?? p.failed)} onToggle={e => setUnfolded(e.currentTarget.open)}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-ink-2 hover:text-ink-1 md:min-h-8 [&::-webkit-details-marker]:hidden">
              登记了 {phones.length} 台<ChevronRight className="size-4 shrink-0 text-ink-3 transition-transform group-open:rotate-90" aria-hidden />
            </summary>
            <ol className="mt-1 grid min-w-0 gap-3">
              {phones.map((p, i) => {
                const wrong = phoneSaid(p, formatTime);
                return (
                  <li key={p.id} className="flex min-w-0 flex-wrap items-center gap-2 border-t border-line pt-3" data-phone={p.id}>
                    <div className="min-w-0 flex-1 basis-56">
                      <p className="text-ink-1">第 {i + 1} 台{p.id === ownId() && '（这台）'}</p>
                      <p className="text-[12px] text-ink-3">{p.service} · {formatTime(p.opened)} 从 {new URL(p.origin).host} 打开 · 上次确认 {formatTime(p.seen)}</p>
                      {wrong && <SaidLine said={wrong} />}
                    </div>
                    {!p.state && <Button disabled={busy || p.testing} onClick={() => void step(() => ask({ test: p.id }))}>{p.testing ? '正在发测试' : '发一条测试'}</Button>}
                    <Button variant="ghost" disabled={busy} onClick={() => void step(() => remove(p.id))}>去掉</Button>
                  </li>
                );
              })}
            </ol>
          </details>
        )}
      </div>
    </Section>
  );
}
