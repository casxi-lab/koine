// What of its budget a task has used, in the words of every page (koine/0.4/A01/T03 D3): the cell of its plan and the figure
// of its records, both read by shared/ledger/next.ts. What the plan or the records do not say is left out.

import type { EntityId } from '../../shared/model.ts';
import { budgetUsed, readBudget } from '../../shared/ledger/next.ts';
import type { StageSteps } from './steps.ts';

export interface Budget { unit: 'PR' | '批'; used?: number; limit?: number }

/** The most is counted in batches where the plan says so (koine's own documents), else in pull requests. */
const BATCHES = /^(?:XL|[SML])，\s*≤?\s*[0-9]+\s*(?:个\s*)?批/;

/** undefined: neither the plan nor a record gives a figure. */
export function budgetOf({ plan, facts }: Pick<StageSteps, 'plan' | 'facts'>, task: EntityId): Budget | undefined {
  const cell = readBudget(plan.tasks.find(t => t.id === task)?.budget);
  const limit = cell?.limit, { used } = budgetUsed(plan, task, facts);
  if (limit === undefined && !used) return undefined;
  return { unit: BATCHES.test(cell?.first ?? '') ? '批' : 'PR', ...(used === undefined ? {} : { used }), ...(limit === undefined ? {} : { limit }) };
}

/** `PR 2/≤3`, `批 1/≤4`; of the two figures the one that is known: `PR 2`, `≤3 PR`. */
export const budgetText = ({ unit, used, limit }: Budget): string => (used === undefined ? `≤${limit} ${unit}` : `${unit} ${used}${limit === undefined ? '' : `/≤${limit}`}`);
