// What the site shows of the ledger (koine/0.3/A05/T02 D3; ADR-0076 decision 15: the site in 0.3 only changes its
// source: the switched projects' pages read the export, criteria have two more states, 待证 and 驳回, every fact names
// its source, `台账#seq` or a commit, and /quality has the ledger's diagnostics). Pure functions of the bundle.
//
// - sourceMark: the source of an entity's facts: `台账#<seq>` (the last ledger event its row rests on, linked to its
//   line in the events file of the `ledger` branch) for a switched project's fact with a seq; else the commit its
//   source was read at, `main@<commit>` (koine's main) or `<repository>@<commit>` (another repository; the `ledger`
//   branch's commit for a switched fact without a seq, `ledger@<commit>`).
// - ledgerRefHref: where a `台账#<seq>` or a pinned line reference of the export points.
// - findingRelink: a link whose text names a finding and whose target is the 发现登记 or 已处置 section of a switched
//   project's pointer page points at the finding's entry instead (OD-D250 question 1; ADR-0082 decision 19).
// - inLedgerMark: a row of a closed koine stage's page whose finding the ledger imported (OD-D248 question 6; ADR-0082
//   decisions 15–17) is marked 在台账, linked to the finding's entry.
// - cellSrc, statusPageAt, sourcePageAt: where the row of a finding or a decision is on koine's main, for the links of its
//   cells and of its history: a row read from the ledger names the rendered page or an event's line in `src`
//   (koine/0.4/A05/T04 D1). A task or a milestone is read from its plan, but its history is that of its row on the status
//   page (koine/0.4/A01/T02 D2).

import type { Criterion, Doc, Entity, Finding, LedgerInfo, Milestone, OwnerDecision, RepoInfo, SourceRef, Task, Time } from '@shared/model';
import { refLine, refSeq, seqLine } from '@shared/ledger-refs';
import type { Atlas } from '@/data/atlas';
import { commitUrl, repoBaseUrl, sourceUrl } from './github';

const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/');

/** The URL of an exported seq's line on the `ledger` branch, or undefined when the bundle holds no such seq. */
export function seqHref(info: LedgerInfo | undefined, seq: number, repos?: Map<string, RepoInfo>): string | undefined {
  if (!info) return undefined;
  const at = seqLine(info.files, seq);
  return at ? `${repoBaseUrl('casxi-build', repos)}/blob/${info.sha}/${encodePath(at.file)}#L${at.line}` : undefined;
}

/** The URL a ledger reference (`台账#<seq>`, or `<repo>@<commit>:<path>:<line>` of the export) points at. */
export function ledgerRefHref(id: string, info: LedgerInfo | undefined, repos?: Map<string, RepoInfo>): string | undefined {
  const seq = refSeq(id);
  if (seq !== undefined) return seqHref(info, seq, repos);
  const l = refLine(id);
  return l ? `${repoBaseUrl(l.repo, repos)}/blob/${l.commit}/${encodePath(l.path)}${l.path.endsWith('.md') ? '?plain=1' : ''}#L${l.line}` : undefined;
}

export interface SourceMarkInfo {
  /** `台账#<seq>`, or the commit as `<repository>@<short commit>`. */
  text: string;
  href: string;
  title: string;
  ledger: boolean;
}

/** The source of an entity's facts (see the head of this module); undefined without a source. */
export function sourceMark(e: { src?: SourceRef; ledger?: { seq?: number } }, info: LedgerInfo | undefined, repos?: Map<string, RepoInfo>): SourceMarkInfo | undefined {
  const seq = e.ledger?.seq;
  const href = seq !== undefined ? seqHref(info, seq, repos) : undefined;
  if (seq !== undefined && href) return { text: `台账#${seq}`, href, title: `台账的第 ${seq} 个事件（ledger 分支 ${info!.sha.slice(0, 7)}）`, ledger: true };
  const src = e.src;
  if (!src?.sha) return undefined;
  const onLedger = !!e.ledger || (!!info && src.sha === info.sha);
  const repo = onLedger ? 'ledger' : src.repo === 'casxi-build' ? 'main' : src.repo;
  return {
    text: `${repo}@${src.sha.slice(0, 7)}`, href: onLedger ? sourceUrl(src, repos) : commitUrl(src.repo, src.sha, repos),
    title: `读自 ${onLedger ? 'ledger 分支' : `${src.repo} `}的提交 ${src.sha.slice(0, 7)}`, ledger: onLedger,
  };
}

/** The label of a criterion's ledger state (待证, 驳回), or undefined. */
export function criterionLedgerLabel(c: Pick<Criterion, 'ledger'>): '待证' | '驳回' | undefined {
  return c.ledger?.state === 'pending' ? '待证' : c.ledger?.state === 'rejected' ? '驳回' : undefined;
}

/** `progress/projects/<project>-<stage>.md` → [project, stage]. */
const pageStage = (path: string) => /^progress\/projects\/([a-z]+)-(\d+\.\d+)\.md$/.exec(path)?.slice(1, 3) as [string, string] | undefined;

/** Order of two stages `x.y` by their numbers. */
const byStage = (a: string, b: string) => {
  const [x, y] = [a.split('.').map(Number), b.split('.').map(Number)];
  return x[0] - y[0] || x[1] - y[1];
};

/**
 * The finding a link points at instead of the target: when the link's text names a finding (`finding`: the first
 * finding ID in the text that is an entity) and the target is the 发现登记 or 已处置 section of a switched project's
 * status page from the stage it switched at (`since`) to the current one: its pointer pages (review 1 L5).
 */
export function findingRelink(target: string, anchor: string | undefined, finding: string | undefined, info: LedgerInfo | undefined): string | undefined {
  if (!finding || !info || (anchor !== '发现登记' && anchor !== '已处置')) return undefined;
  const at = pageStage(target);
  return at && info.switched.some(s => s.project === at[0] && byStage(at[1], s.since ?? s.stage) >= 0 && byStage(at[1], s.stage) <= 0) ? finding : undefined;
}

/** The finding to mark 在台账 on a row of a closed koine stage's page `docPath` whose first cell is `id`. */
export function inLedgerMark(docPath: string | undefined, id: string, info: LedgerInfo | undefined): string | undefined {
  const at = docPath ? pageStage(docPath) : undefined;
  if (!at || at[0] !== 'koine' || !info?.closedStageFindings) return undefined;
  return info.closedStageFindings[id] === `koine/${at[1]}` ? id : undefined;
}

/** What of a finding or a decision says where its row is. */
type RegisterRow = Pick<Finding, 'kind' | 'project' | 'src' | 'version'> | Pick<OwnerDecision, 'kind' | 'project' | 'src' | 'ledger'>;

/**
 * Where the links in the cells of a finding or a decision start from (MarkdownView's `docPath` and `sha`): its source, but
 * for a row read from the ledger the status page of its stage, from whose place the extractor writes the cells
 * (extractor/sources/ledger-registers.ts). That one has no commit: its links to files are main's, not the `ledger` branch's.
 * A decision of a bundle that does not say its stage yet keeps its source.
 */
export function cellSrc(e: RegisterRow): Pick<SourceRef, 'path'> & Partial<SourceRef> | undefined {
  if (!e.src || !/^(?:snapshot|events)\//.test(e.src.path)) return e.src;
  const stage = e.kind === 'finding' ? e.version?.slice(e.version.indexOf('@') + 1) : e.ledger?.stage;
  return stage ? { path: `progress/projects/${e.project}-${stage}.md` } : e.src;
}

/**
 * The status page the row of a finding or a decision was on at `t`: its source when that is one, else (a row read from the
 * ledger, a decision a data file or a record states) the one of its project's stage pages that was added last by then (of
 * two added at once, the later stage's).
 */
export function statusPageAt(e: Pick<RegisterRow, 'project' | 'src'>, t: Time | undefined, docs: Iterable<Pick<Doc, 'path' | 'created'>>): string | undefined {
  if (e.src && /(?:^|\/)progress\/projects\//.test(e.src.path)) return e.src.path;
  const at = Date.parse(t ?? '');
  const pages = [...docs].flatMap(d => {
    const since = Date.parse(d.created?.t ?? ''), [project, stage] = pageStage(d.path) ?? [];
    return project === e.project && stage !== undefined && since <= at ? [{ path: d.path, since, stage }] : [];
  });
  return pages.sort((a, b) => b.since - a.since || b.stage.localeCompare(a.stage, 'en', { numeric: true }))[0]?.path;
}

/**
 * The status page of a task or a milestone at `t`, which held its row until its project was switched to the ledger: its
 * stage's, or for a task its milestone's own page from when there was one (`krepi-0.1-f03.md`). A page that is archived now stood among the others until the pull request
 * that archived it. A version that does not link its stage's page: the page of that name. A stage without one: the
 * entity's source.
 */
function rowPageAt(e: Task | Milestone, t: Time | undefined, atlas: Pages): string | undefined {
  const named = `progress/projects/${e.version.replace('@', '-')}.md`;
  const page = atlas.getAs(e.version, 'version')?.statusPage ?? (atlas.docs.has(named) ? named : undefined);
  if (!page) return e.src?.path;
  const at = Date.parse(t ?? '');
  const own = e.kind === 'task' ? page.replace(/\.md$/, `-${e.milestone.split('/').at(-1)!.toLowerCase()}.md`) : '';
  if (Date.parse(atlas.docs.get(own)?.created?.t ?? '') <= at) return own;
  if (!page.startsWith('progress/archive/')) return page;
  const archived = Math.min(...atlas.ofKind('pr').filter(p => p.mergedAt && p.files?.includes(page)).map(p => Date.parse(p.mergedAt!)));
  return at < archived ? page.replace('/archive/', '/projects/') : page;
}

/** What of the site sourcePageAt reads. */
type Pages = Pick<Atlas, 'docs' | 'getAs' | 'ofKind'>;

/** The page of koine that an entity's history is of, as it was at `t`: the status page with its row, else its source. */
export function sourcePageAt(e: Entity, t: Time | undefined, atlas: Pages): string | undefined {
  if (e.kind === 'finding' || e.kind === 'owner-decision') return statusPageAt(e, t, atlas.docs.values());
  return e.kind === 'task' || e.kind === 'milestone' ? rowPageAt(e, t, atlas) : e.src?.path;
}
