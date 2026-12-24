// The source of an entity's facts (koine/0.3/A05/T02 D3; ADR-0076 decision 15): `台账#<seq>` for a switched project's
// fact the ledger gives, else the commit it was read at (`main@<commit>`; src/lib/ledger.ts sourceMark). An event the
// live channel brought and the bundle's export does not have yet is named without a link.

import type { SourceRef } from '@shared/model';
import { useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { sourceMark } from '@/lib/ledger';

export function SourceMark({ entity, className }: { entity: { src?: SourceRef; ledger?: { seq?: number } }; className?: string }) {
  const atlas = useAtlas();
  const m = sourceMark(entity, atlas.core.ledger, atlas.repos);
  const look = 'inline-flex items-center rounded-md border border-line px-1.5 py-0.5 font-mono text-[11px] text-ink-2';
  if (!m) {
    const seq = entity.ledger?.seq;
    return seq === undefined ? null : <span data-testid="source-mark" data-ledger="1" title="这条事件还没有导出，暂时没有链接" className={cn(look, className)}>台账#{seq}</span>;
  }
  return (
    <a
      href={m.href}
      target="_blank"
      rel="noreferrer"
      title={m.title}
      data-testid="source-mark"
      data-ledger={m.ledger ? '1' : '0'}
      className={cn(look, 'no-underline hover:text-ink-1', className)}
    >
      {m.text}
    </a>
  );
}
