// Page body with section navigation: a sticky strip under the top bar on narrow screens and a
// sticky rail on the right from lg, both following the scroll position. Shared by the project and
// version pages (same pattern as the milestone and task pages).

import type { ReactNode } from 'react';
import { BacklinksSection } from '@/entities/GenericEntityView';
import { SectionRail, SectionStrip, useInitialHashScroll, useJump, useScrollSpy, type NavSection } from '@/views/task/SectionNav';

export function RailLayout({ sections, header, children, mentionsOf }: { sections: NavSection[]; header: ReactNode; children: ReactNode; mentionsOf?: string }) {
  const jump = useJump();
  useInitialHashScroll(true);
  const all = mentionsOf ? [...sections, { id: 'mentions', label: '被提及' }] : sections;
  const active = useScrollSpy(all.map(s => s.id));
  return (
    <div className="flex min-w-0 flex-col gap-5">
      {header}
      <SectionStrip sections={all} active={active} onJump={jump} className="lg:hidden" />
      <div className="grid min-w-0 gap-10 lg:grid-cols-[minmax(0,1fr)_11.5rem] xl:gap-12">
        <div className="flex min-w-0 flex-col gap-12">
          {children}
          {mentionsOf && (
            <div id="mentions" className="scroll-mt-[calc(var(--nav-h)+4rem)] lg:scroll-mt-[calc(var(--nav-h)+1.25rem)]">
              <BacklinksSection id={mentionsOf} />
            </div>
          )}
        </div>
        <aside className="max-lg:hidden" aria-label="本页导航">
          <div className="sticky top-[calc(var(--nav-h)+1.5rem)]">
            <SectionRail sections={all} active={active} onJump={jump} />
          </div>
        </aside>
      </div>
    </div>
  );
}
