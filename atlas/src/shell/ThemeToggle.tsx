// Theme controls: a three-way segmented control (sidebar, top bar, "更多" sheet) and a compact
// cycling button for the phone top bar. State and persistence live in src/lib/theme.ts.

import { Monitor, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { useTheme, type ThemePref } from '@/lib/theme';

const LABEL: Record<ThemePref, string> = { system: '跟随系统', light: '浅色', dark: '深色' };
const ICON = { system: Monitor, light: Sun, dark: Moon } as const;
const ORDER: ThemePref[] = ['system', 'light', 'dark'];

export function ThemeSegmented({ size = 'sm', withText }: { size?: 'sm' | 'md'; withText?: boolean }) {
  const pref = useTheme(s => s.pref);
  const setPref = useTheme(s => s.setPref);
  return (
    <SegmentedControl<ThemePref>
      aria-label="主题"
      size={size}
      value={pref}
      onChange={setPref}
      options={ORDER.map(p => {
        const Icon = ICON[p];
        return {
          value: p,
          title: LABEL[p],
          label: withText ? (
            <>
              <Icon />
              <span>{LABEL[p]}</span>
            </>
          ) : (
            <Icon />
          ),
        };
      })}
    />
  );
}

/** One button that cycles system → light → dark (phone top bar). */
export function ThemeCycleButton({ className }: { className?: string }) {
  const pref = useTheme(s => s.pref);
  const setPref = useTheme(s => s.setPref);
  const Icon = ICON[pref];
  const next = ORDER[(ORDER.indexOf(pref) + 1) % ORDER.length];
  return (
    <Button
      variant="ghost"
      size="touch"
      className={className}
      onClick={() => setPref(next)}
      aria-label={`主题：${LABEL[pref]}（切换为${LABEL[next]}）`}
      title={`主题：${LABEL[pref]}`}
    >
      <Icon />
    </Button>
  );
}
