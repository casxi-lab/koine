// Filter controls of the list pages. One description of the filters (facets = multi-select value
// sets, flags = on/off toggles, choices = single-select menus such as sort and group) renders as
// a single row of compact popovers on desktop and as a search field + "筛选" bottom sheet with
// touch-sized chips on phones. The state itself lives in the URL (see url.ts); these components
// only render it.

import { Check, ChevronDown, Search, SlidersHorizontal, X, type LucideIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Kbd } from '@/components/ui/kbd';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Sheet } from '@/components/ui/sheet';
import { cn } from '@/lib/cn';
import { useIsDesktop } from '@/lib/media';

export interface FacetOption {
  value: string;
  label: ReactNode;
  /** Plain text of the label (search inside the menu, active chips). */
  text?: string;
  count?: number;
  icon?: ReactNode;
}

export interface Facet {
  key: string;
  label: string;
  options: FacetOption[];
  value: string[];
  onChange: (v: string[]) => void;
  /** Show a search box inside the menu (long option lists). */
  searchable?: boolean;
  /** Only one value at a time (radio semantics). */
  single?: boolean;
  icon?: LucideIcon;
}

export interface Flag {
  key: string;
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  icon?: LucideIcon;
  count?: number;
  title?: string;
}

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  icon?: ReactNode;
}

export interface Choice<T extends string = string> {
  key: string;
  label: string;
  value: T;
  options: ChoiceOption<T>[];
  onChange: (v: T) => void;
  icon?: LucideIcon;
}

// ------------------------------------------------------------------------------------------------
// Search field: local text, written to the URL after a short pause (IME composition stays smooth);
// "/" focuses it from anywhere on the page.

export function SearchField({
  value, onChange, placeholder = '搜索', className, shortcut = true, testId,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  shortcut?: boolean;
  testId?: string;
}) {
  const [text, setText] = useState(value);
  const committed = useRef(value);
  const ref = useRef<HTMLInputElement>(null);
  const composing = useRef(false);

  useEffect(() => {
    if (value !== committed.current) {
      committed.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => {
    if (text === committed.current || composing.current) return;
    const t = setTimeout(() => {
      committed.current = text;
      onChange(text);
    }, 160);
    return () => clearTimeout(t);
  }, [text, onChange]);

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      ref.current?.focus();
      ref.current?.select();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shortcut]);

  return (
    <div className={cn('relative min-w-0', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
      <Input
        ref={ref}
        value={text}
        type="search"
        enterKeyHint="search"
        onChange={e => setText(e.target.value)}
        onCompositionStart={() => (composing.current = true)}
        onCompositionEnd={e => {
          composing.current = false;
          setText((e.target as HTMLInputElement).value);
        }}
        onKeyDown={e => {
          if (e.key === 'Escape' && text) {
            e.stopPropagation();
            setText('');
          }
        }}
        placeholder={placeholder}
        aria-label={placeholder}
        className="pl-9 pr-9 [&::-webkit-search-cancel-button]:hidden"
        data-testid={testId}
      />
      {text ? (
        <button
          type="button"
          onClick={() => {
            setText('');
            ref.current?.focus();
          }}
          className="absolute right-1 top-1/2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-ink-3 hover:bg-wash hover:text-ink-1 max-md:size-10"
          aria-label="清除搜索"
        >
          <X className="size-4" />
        </button>
      ) : (
        shortcut && <Kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 max-md:hidden">/</Kbd>
      )}
    </div>
  );
}

// ------------------------------------------------------------------------------------------------
// Desktop controls

const triggerCls = (on: boolean) =>
  cn(
    'inline-flex h-8 max-w-[18rem] shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[13px] transition-colors',
    on ? 'border-ink-1/35 bg-wash-strong text-ink-1' : 'border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink-1',
    '[&_svg]:size-3.5 [&_svg]:shrink-0',
  );

function facetSummary(f: Facet): string | undefined {
  if (f.value.length === 0) return undefined;
  const first = f.options.find(o => o.value === f.value[0]);
  const text = first?.text ?? f.value[0];
  return f.value.length > 1 ? `${text} 等 ${f.value.length} 项` : text;
}

export function FacetMenu({ facet: f }: { facet: Facet }) {
  const [open, setOpen] = useState(false);
  const [needle, setNeedle] = useState('');
  const summary = facetSummary(f);
  const Icon = f.icon;
  const options = useMemo(() => {
    const n = needle.trim().toLowerCase();
    if (!n) return f.options;
    return f.options.filter(o => `${o.value} ${o.text ?? ''}`.toLowerCase().includes(n));
  }, [f.options, needle]);
  const toggle = (v: string) => {
    if (f.single) f.onChange(f.value[0] === v ? [] : [v]);
    else f.onChange(f.value.includes(v) ? f.value.filter(x => x !== v) : [...f.value, v]);
  };
  return (
    <Popover open={open} onOpenChange={o => (setOpen(o), o || setNeedle(''))}>
      <PopoverTrigger asChild>
        <button type="button" className={triggerCls(!!summary)} data-facet={f.key} aria-label={`${f.label}筛选`}>
          {Icon && <Icon />}
          <span className={cn('shrink-0', summary && 'text-ink-3')}>{f.label}</span>
          {summary && <span className="min-w-0 truncate font-medium">{summary}</span>}
          <ChevronDown className="text-ink-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-1.5">
        {f.searchable && (
          <div className="p-1 pb-1.5">
            <Input value={needle} onChange={e => setNeedle(e.target.value)} placeholder={`查找${f.label}`} className="h-8 text-[13px]" autoFocus />
          </div>
        )}
        <div className="scrollbar-thin max-h-[min(22rem,60vh)] overflow-y-auto" role="listbox" aria-multiselectable={!f.single} aria-label={f.label}>
          {options.length === 0 && <div className="px-2.5 py-3 text-center text-[13px] text-ink-3">没有匹配的选项</div>}
          {options.map(o => {
            const on = f.value.includes(o.value);
            return (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={on}
                onClick={() => toggle(o.value)}
                className="flex min-h-9 w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] text-ink-1 hover:bg-wash focus-visible:bg-wash"
              >
                <span
                  aria-hidden
                  className={cn(
                    'flex size-4 shrink-0 items-center justify-center border',
                    f.single ? 'rounded-full' : 'rounded-[4px]',
                    on ? 'border-ink-1 bg-ink-1 text-surface' : 'border-line-strong bg-surface',
                  )}
                >
                  {on && <Check className="size-3" strokeWidth={3} />}
                </span>
                {o.icon}
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
                {o.count !== undefined && <span className="tabular shrink-0 text-xs text-ink-3">{o.count}</span>}
              </button>
            );
          })}
        </div>
        {f.value.length > 0 && (
          <div className="mt-1 flex justify-end border-t border-line px-1 pt-1.5">
            <Button variant="ghost" size="sm" onClick={() => f.onChange([])}>
              清除
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export function FlagChip({ flag: f, touch }: { flag: Flag; touch?: boolean }) {
  const Icon = f.icon;
  return (
    <button
      type="button"
      aria-pressed={f.value}
      title={f.title}
      onClick={() => f.onChange(!f.value)}
      className={cn(triggerCls(f.value), touch && 'h-11 px-3.5 text-sm')}
      data-flag={f.key}
    >
      {Icon && <Icon />}
      <span>{f.label}</span>
      {f.count !== undefined && <span className="tabular text-xs text-ink-3">{f.count}</span>}
    </button>
  );
}

export function ChoiceMenu<T extends string>({ choice: c }: { choice: Choice<T> }) {
  const [open, setOpen] = useState(false);
  const cur = c.options.find(o => o.value === c.value);
  const Icon = c.icon;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" className={triggerCls(false)} data-choice={c.key} aria-label={`${c.label}：${cur?.label ?? ''}`}>
          {Icon && <Icon />}
          <span className="text-ink-3">{c.label}</span>
          <span className="font-medium text-ink-1">{cur?.label}</span>
          <ChevronDown className="text-ink-3" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 p-1.5">
        <div role="listbox" aria-label={c.label}>
          {c.options.map(o => {
            const on = o.value === c.value;
            return (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={on}
                onClick={() => {
                  c.onChange(o.value);
                  setOpen(false);
                }}
                className="flex min-h-9 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-ink-1 hover:bg-wash"
              >
                <span className="flex size-4 shrink-0 items-center justify-center">{on && <Check className="size-4" strokeWidth={2.75} />}</span>
                {o.icon}
                <span className="min-w-0 flex-1 truncate">{o.label}</span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ------------------------------------------------------------------------------------------------
// Phone controls (inside the filter sheet): touch-sized chips.

function Chip({ on, onClick, children, testId }: { on: boolean; onClick: () => void; children: ReactNode; testId?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      data-testid={testId}
      className={cn(
        'inline-flex h-11 min-w-11 max-w-full items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors',
        on ? 'border-ink-1 bg-ink-1 text-surface' : 'border-line bg-surface text-ink-1 active:bg-wash',
      )}
    >
      {children}
    </button>
  );
}

function SheetGroup({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
      <div id={id} className="text-xs font-medium text-ink-3">
        {label}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function FacetChips({ facet: f }: { facet: Facet }) {
  const [all, setAll] = useState(false);
  const many = f.options.length > 14;
  const shown = many && !all ? f.options.filter((o, i) => i < 12 || f.value.includes(o.value)) : f.options;
  const toggle = (v: string) => {
    if (f.single) f.onChange(f.value[0] === v ? [] : [v]);
    else f.onChange(f.value.includes(v) ? f.value.filter(x => x !== v) : [...f.value, v]);
  };
  return (
    <SheetGroup label={f.label}>
      {shown.map(o => (
        <Chip key={o.value} on={f.value.includes(o.value)} onClick={() => toggle(o.value)}>
          {o.icon}
          <span className="truncate">{o.text ?? o.label}</span>
          {o.count !== undefined && <span className="tabular text-xs opacity-60">{o.count}</span>}
        </Chip>
      ))}
      {many && !all && (
        <Button variant="ghost" size="lg" onClick={() => setAll(true)}>
          全部 {f.options.length} 项…
        </Button>
      )}
    </SheetGroup>
  );
}

export function ChoiceChips<T extends string>({ choice: c }: { choice: Choice<T> }) {
  return (
    <SheetGroup label={c.label}>
      {c.options.map(o => (
        <Chip key={o.value} on={o.value === c.value} onClick={() => c.onChange(o.value)}>
          {o.icon}
          {o.label}
        </Chip>
      ))}
    </SheetGroup>
  );
}

// ------------------------------------------------------------------------------------------------
// The bar

export interface ExtraChip {
  key: string;
  label: string;
  remove: () => void;
}

export interface FilterBarProps {
  search?: ReactNode;
  /** Controls right after the search field on desktop (e.g. a date range menu). */
  leading?: ReactNode;
  /** Active filters that are not facets or flags (e.g. a date range): counted, and removable chips on phones. */
  extraChips?: ExtraChip[];
  facets?: Facet[];
  flags?: Flag[];
  /** Single-select menus at the right (sort, group, layout). */
  choices?: Choice<string>[];
  /** Extra controls at the right of the desktop row (e.g. a column picker). */
  extra?: ReactNode;
  /** Extra content of the phone sheet (below the chips). */
  sheetExtra?: ReactNode;
  /** Content at the top of the phone sheet (e.g. the date range, which comes first). */
  sheetLead?: ReactNode;
  onReset?: () => void;
  /** Number of matching items (phone sheet button). */
  resultCount?: number;
  className?: string;
}

export function activeFilterCount(facets: Facet[] = [], flags: Flag[] = []) {
  return facets.reduce((n, f) => n + (f.value.length ? 1 : 0), 0) + flags.reduce((n, f) => n + (f.value ? 1 : 0), 0);
}

export function FilterBar({ search, leading, extraChips = [], facets = [], flags = [], choices = [], extra, sheetExtra, sheetLead, onReset, resultCount, className }: FilterBarProps) {
  const desktop = useIsDesktop();
  const [open, setOpen] = useState(false);
  const active = activeFilterCount(facets, flags) + extraChips.length;

  if (desktop) {
    return (
      <div className={cn('flex min-w-0 flex-wrap items-center gap-2', className)} data-testid="filter-bar">
        {search && <div className="w-64 shrink-0 lg:w-72">{search}</div>}
        {leading}
        {facets.map(f => (
          <FacetMenu key={f.key} facet={f} />
        ))}
        {flags.map(f => (
          <FlagChip key={f.key} flag={f} />
        ))}
        <AnimatePresence initial={false}>
          {active > 0 && onReset && (
            <motion.div initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }}>
              <Button variant="ghost" size="sm" onClick={onReset} data-testid="filter-reset">
                <X /> 清除筛选
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {choices.map(c => (
            <ChoiceMenu key={c.key} choice={c} />
          ))}
          {extra}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)} data-testid="filter-bar">
      <div className="flex min-w-0 items-center gap-2">
        {search && <div className="min-w-0 flex-1">{search}</div>}
        {(facets.length > 0 || flags.length > 0 || choices.length > 0 || sheetExtra || sheetLead) && (
          <Button
            variant="secondary"
            size="lg"
            className="relative shrink-0 px-3"
            onClick={() => setOpen(true)}
            aria-label={active ? `筛选（已设 ${active} 项）` : '筛选'}
            data-testid="filter-open"
          >
            <SlidersHorizontal />
            筛选
            {active > 0 && (
              <span className="tabular -mr-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ink-1 px-1 text-[11px] font-semibold text-surface">
                {active}
              </span>
            )}
          </Button>
        )}
      </div>
      {active > 0 && <ActiveChips facets={facets} flags={flags} extra={extraChips} onReset={onReset} />}
      <Sheet open={open} onOpenChange={setOpen} title="筛选与排序" mode="drawer">
        <div className="flex flex-col gap-5 pb-2">
          {sheetLead}
          {flags.length > 0 && (
            <SheetGroup label="条件">
              {flags.map(f => (
                <Chip key={f.key} on={f.value} onClick={() => f.onChange(!f.value)}>
                  {f.icon && <f.icon className="size-4" />}
                  {f.label}
                  {f.count !== undefined && <span className="tabular text-xs opacity-60">{f.count}</span>}
                </Chip>
              ))}
            </SheetGroup>
          )}
          {facets.map(f => (
            <FacetChips key={f.key} facet={f} />
          ))}
          {choices.map(c => (
            <ChoiceChips key={c.key} choice={c} />
          ))}
          {sheetExtra}
          <div className="sticky -bottom-5 -mx-5 -mb-5 flex gap-2 border-t border-line bg-surface px-5 pb-5 pt-3">
            {active > 0 && onReset && (
              <Button variant="secondary" size="lg" onClick={onReset}>
                清除
              </Button>
            )}
            <Button variant="primary" size="lg" className="flex-1" onClick={() => setOpen(false)}>
              {resultCount !== undefined ? `显示 ${resultCount} 项` : '完成'}
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  );
}

/** Removable chips of the active filters (phones, below the search field). */
export function ActiveChips({ facets = [], flags = [], extra = [], onReset }: { facets?: Facet[]; flags?: Flag[]; extra?: ExtraChip[]; onReset?: () => void }) {
  const chips: ExtraChip[] = [...extra];
  for (const f of facets) {
    for (const v of f.value) {
      const o = f.options.find(x => x.value === v);
      chips.push({ key: `${f.key}:${v}`, label: `${f.label}：${o?.text ?? v}`, remove: () => f.onChange(f.value.filter(x => x !== v)) });
    }
  }
  for (const f of flags) if (f.value) chips.push({ key: f.key, label: f.label, remove: () => f.onChange(false) });
  return (
    <div className="scrollbar-thin -mx-4 flex min-w-0 items-center gap-1.5 overflow-x-auto px-4 pb-0.5" data-testid="active-chips">
      {chips.map(c => (
        <button
          key={c.key}
          type="button"
          onClick={c.remove}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-line bg-surface pl-3 pr-2 text-[13px] text-ink-1"
          aria-label={`移除筛选 ${c.label}`}
        >
          <span className="max-w-[14rem] truncate">{c.label}</span>
          <X className="size-3.5 text-ink-3" />
        </button>
      ))}
      {onReset && chips.length > 1 && (
        <button type="button" onClick={onReset} className="h-9 shrink-0 px-2 text-[13px] text-ink-2 underline decoration-line-strong underline-offset-2">
          全部清除
        </button>
      )}
    </div>
  );
}
