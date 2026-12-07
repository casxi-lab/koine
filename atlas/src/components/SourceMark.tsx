// The source of an entity's facts (koine/0.3/A05/T02 D3; ADR-0076 decision 15): `台账#<seq>` for a switched project's
// fact the ledger gives, else the commit it was read at (`main@<commit>`; src/lib/ledger.ts sourceMark).

import type { SourceRef } from '@shared/model';
import { useAtlas } from '@/data';
import { cn } from '@/lib/cn';
import { sourceMark } from '@/lib/ledger';

export function SourceMark({ entity, className }: { entity: { src?: SourceRef; ledger?: { seq?: number } }; className?: string }) {
  const atlas = useAtlas();
  const m = sourceMark(entity, atlas.core.ledger, atlas.repos);
  if (!m) return null;
  return (
    <a
      href={m.href}
      target="_blank"
      rel="noreferrer"
      title={m.title}
      data-testid="source-mark"
      data-ledger={m.ledger ? '1' : '0'}
      className={cn('inline-flex items-center rounded-md border border-line px-1.5 py-0.5 font-mono text-[11px] text-ink-2 no-underline hover:text-ink-1', className)}
    >
      {m.text}
    </a>
  );
}
