// The export's view the ledger agent wires (ledger/agent/main.ts), apart so that a test reads the same
// wiring (koine/0.3/A03/T01 batch 3, review 1 M-2): the columns and stages of main's pages, the plan's
// tasks and the active slots of main's plan on the exported projection (koine/0.3/A03/T01), the stage's
// plan for T56's batch (next.ts currentBatch; 0.3's DD-277, koine/0.3/A05/T03 D2), the
// numbers handed out, T57's recorded_in (DD-222, OD-D284), T61 from the findings projection
// (atlas/shared/ledger/findings.ts's findingRows; DD-213) and the status page the renderer gives
// (koine/0.3/A05/T02; ledger/import/render.ts with main's table spec, its 记入 T57's recorded_in, DD-240, its
// milestones' names those of main's plan, DD-418).
// `main` is read at each call: the agent follows main.

import type { ExportView } from '../export/snapshot.ts';
import { exportRenderer } from '../import/render.ts';
import { viewOn } from '../plan.ts';
import { findingRows } from '../../shared/ledger/findings.ts';
import type { MainPages } from './koine-main.ts';

export interface AgentExportViewDeps {
  /** Main's pages as the agent read them last. */
  main(): Pick<MainPages, 'spec' | 'columns' | 'stages' | 'plan' | 'table'>;
  /** The numbers of a prefix the agent handed to sessions and no event names yet. */
  taken(prefix: string): readonly number[];
  /** Where a decision is recorded, from the reconciler; undefined when it runs none or does not know. */
  recordedIn(decision: string): string | undefined;
}

export function agentExportView(d: AgentExportViewDeps): ExportView {
  const stageOf = (p: string, stage: string) => d.main().plan.stages.find(x => x.project === p && x.stage === stage);
  return {
    columns: t => d.main().columns[t],
    stages: d.main().stages,
    planTasks: (p, stage) => stageOf(p, stage)?.tasks.filter(t => !t.cancelled).map(t => t.id),
    inActiveSlot: () => false,
    slots: (p, stage, input) => viewOn(d.main().spec, d.main().plan, input.group, input.events).slots(p, stage),
    plan: stageOf,
    taken: prefix => d.taken(prefix),
    recordedIn: decision => d.recordedIn(decision),
    findings: (p, input) => findingRows(d.main().spec, input.group, p),
    render: exportRenderer(() => ({
      spec: d.main().spec, names: t => d.main().table.names(t), recordedIn: decision => d.recordedIn(decision),
      milestone: id => {
        const [p, stage] = id.split('/');
        return stageOf(p, stage)?.milestones?.[id];
      },
    })),
  };
}
