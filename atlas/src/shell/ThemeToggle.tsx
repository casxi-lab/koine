// Theme control: a three-way segmented control (top bar, "更多" sheet). State and persistence live in src/lib/theme.ts.

import { Monitor, Moon, Sun } from 'lucide-react';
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
