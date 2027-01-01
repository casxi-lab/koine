import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

/** A word and what is chosen, as one control; the system's own list opens on it. */
export function Choice({ name, value, options, onChange, className }: {
  name: string; value: string; options: readonly { value: string; label: string }[]; onChange: (value: string) => void; className?: string;
}) {
  return (
    <label className={cn('relative flex h-8 min-w-0 items-center gap-1.5 rounded-md border border-line bg-surface pl-2.5 text-[13px] hover:bg-wash focus-within:outline-2 focus-within:outline-ring md:pointer-coarse:h-11 max-md:h-12 max-md:flex-col max-md:items-start max-md:gap-0 max-md:pt-1', className)}>
      <span className="shrink-0 text-ink-3 max-md:text-[11px] max-md:leading-4">{name}</span>
      <select aria-label={name} value={value} onChange={ev => onChange(ev.target.value)} className="h-full min-w-0 max-w-full cursor-pointer appearance-none truncate bg-transparent pr-7 font-medium text-ink-1 outline-none max-md:absolute max-md:inset-0 max-md:w-full max-md:pl-2.5 max-md:pt-4">
        {options.map(o => <option key={o.value} value={o.value} className="bg-surface">{o.label}</option>)}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-2 size-3.5 text-ink-3 max-md:bottom-2" />
    </label>
  );
}
