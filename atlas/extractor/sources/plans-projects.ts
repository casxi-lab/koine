// Projects and versions: the version tables of plans/<p>.md (krepi 阶段; kalyx, kosmo, kyto 版本),
// the project header sentence of each plan, progress/README.md (启动状态, current pages, frozen
// predecessors) and docs/governance/repositories.md (product names, repositories, frozen commits).

import type {
  Diagnostic, Edge, EdgeKind, EntityId, Md, Project, ProjectId, RepoInfo, Version,
} from '../../shared/model.ts';
import { scanRefs } from '../../shared/ids.ts';
import { diag, type ParseCtx } from '../lib/context.ts';
import { parseMd } from '../../parse/md.ts';
import { alternation, projectNames } from '../lib/projects.ts';
import { cellAt, headerText, typedTables } from '../lib/spec.ts';
import { vocab } from '../lib/vocab.ts';
import { cell, NONE, plain, resolvePath, splitTop, stageFile, stripTicks } from './plans-util.ts';

/** A version with the fields the model does not have yet (see model_requests). */
export interface PlanVersion extends Version {
  /** 阶段门 of the krepi 阶段 table. */
  gate?: Md;
  /** 计划与状态 cell as written; "同上" is replaced by the cell of the row above. */
  planCell?: Md;
  /** Whether the order of the version is not fixed (kosmo 编程与证明版, 结构化数学版). */
  floating?: boolean;
}

export interface ProjectPlan {
  project: ProjectId;
  displayName?: string;
  repo?: { owner: string; name: string };
  versions: PlanVersion[];
  edges: Edge[];
  diagnostics: Diagnostic[];
}

/** A project named in a version table cell or a sentence of progress/README.md: a staged project (lib/projects.ts), as group 1. */
const projectGroup = () => `(${alternation(projectNames().staged)})`;

/** Version id and label of a version-table cell: "0.1", "0.2 起", "1.0 之后", "编程与证明版（暂记 0.6，次序浮动）". */
export function versionLabel(project: string, cellPlain: string): { id: EntityId; version: string; floating: boolean } | undefined {
  const s = cellPlain.trim();
  const plainVer = /^(\d+\.\d+)$/.exec(s);
  if (plainVer) return { id: `${project}@${plainVer[1]}`, version: plainVer[1], floating: false };
  const open = /^(\d+\.\d+)\s*(起|之后)$/.exec(s);
  if (open) return { id: `${project}@${open[1]}+`, version: s, floating: false };
  const named = /^(.+?)（暂记 (\d+\.\d+)(.*)）$/.exec(s);
  if (named) return { id: `${project}@${named[2]}`, version: named[1].trim(), floating: /浮动/.test(named[3]) };
  return undefined;
}

/** Parse plans/<p>.md: header sentence and version table. `known` holds the paths that exist. */
export function parseProjectPlan(text: string, path: string, ctx: ParseCtx, known?: ReadonlySet<string>): ProjectPlan | undefined {
  const pm = /^plans\/([a-z]+)\.md$/.exec(path);
  if (!pm || !projectNames().staged.includes(pm[1])) return undefined;
  const project = pm[1];
  const doc = parseMd(text);
  const out: ProjectPlan = { project, versions: [], edges: [], diagnostics: [] };
  const d = (level: Diagnostic['level'], code: string, message: string, line?: number) =>
    out.diagnostics.push(diag(level, code, `${path}: ${message}`, ctx.src(path, line)));

  const head = /项目键 `([a-z]+)`，显示名 `([^`]+)`，实现仓库 `([^`/]+)\/([^`]+)`/.exec(text);
  if (head) {
    if (head[1] !== project) d('warning', 'plan-project-key', `project key ${head[1]} in plans/${project}.md`);
    out.displayName = head[2];
    out.repo = { owner: head[3], name: head[4] };
  } else d('info', 'plan-project-header', 'no "项目键 …，显示名 …，实现仓库 …" sentence');

  // T18: 版本 (krepi: 阶段), 主题, 内容 (or 要点), 对应跨项目阶段, 阶段门, 配对与外部前提, 计划与状态; one of its variants.
  const found = typedTables(doc.tables(), 'T18')[0];
  if (!found) {
    d('error', 'plan-no-version-table', `no version table (${headerText('T18')}, or a variant)`);
    return out;
  }
  const { t, b } = found;
  const c = {
    v: 0, theme: b.col(1), contents: b.col(2), stages: b.col(3), gate: b.col(4), rel: b.col(5), plan: b.col(6),
  };
  let prevPlan: { plan?: string; status?: string; cell: string } | undefined;
  t.rows.forEach((row, order) => {
    const label = row.plain[0] ?? '';
    const v = versionLabel(project, label);
    if (!v) {
      d('warning', 'plan-version-label', `version cell ${JSON.stringify(label)} is not a version`, row.line);
      return;
    }
    let planCell = cell(row, c.plan);
    let planPath: string | undefined, statusPath: string | undefined;
    if (plain(planCell) === '同上' && prevPlan) {
      planPath = prevPlan.plan;
      statusPath = prevPlan.status;
      planCell = prevPlan.cell;
    } else {
      for (const l of row.links.filter(x => x.cell === c.plan)) {
        const p = resolvePath(path, l.url);
        if (!p) continue;
        if (stageFile().test(p)) planPath = p;
        else if (/^progress\/projects\/[a-z]+-\d+\.\d+\.md$/.test(p)) statusPath = p;
      }
      prevPlan = { plan: planPath, status: statusPath, cell: planCell };
    }
    if (planPath && known && !known.has(planPath)) d('warning', 'plan-version-missing-plan', `${v.id}: links ${planPath}, which does not exist`, row.line);
    const instantiated = planPath !== undefined && !/未实例化/.test(plain(planCell));
    if (planPath && !instantiated) d('warning', 'plan-version-state', `${v.id}: plan linked but marked 未实例化`, row.line);
    const theme = cell(row, c.theme), contents = cell(row, c.contents), gate = cell(row, c.gate);
    const stageCell = cell(row, c.stages);
    const stageText = c.stages >= 0 ? stageCell : `${theme} ${contents}`;
    const stages = [...new Set(scanRefs(stageText, { bareNumbers: false }).filter(r => r.kind === 'stage').map(r => r.id))];
    const relations = cell(row, c.rel);
    const version: PlanVersion = {
      id: v.id, kind: 'version', title: `${project} ${v.version}`, project, version: v.version, order,
      ...(theme ? { theme, summary: theme } : {}), ...(contents ? { contents } : {}),
      phase: instantiated ? 'planned' : 'future', instantiated,
      ...(instantiated ? { plan: planPath } : {}), ...(instantiated && statusPath ? { statusPage: statusPath } : {}),
      checkpoints: [], milestones: [], scopeItems: [], stages,
      ...(relations && !NONE.test(relations) ? { relationsCell: relations } : {}),
      ...(gate ? { gate } : {}), planCell, ...(v.floating ? { floating: true } : {}),
      src: ctx.src(path, row.line),
    };
    out.versions.push(version);
    if (relations && !NONE.test(relations)) out.edges.push(...parseRelations(relations, v.id, project, path, row.line, ctx, out.diagnostics));
  });
  return out;
}

/**
 * The 配对与外部前提 grammar (docs/governance/metadata.md#计划与状态页的表): clauses separated by "；", each naming one
 * other-project version (`kosmo 0.4`), tag (kalyx `v0.3.0`) or target-scope item (kyto「…」),
 * introduced by 与 … 配对 (pairs), 锁定 … (locks), 前提：…, 门在 … 之后 (version-prereq). Timing
 * clauses — `X 期间`, `X 后段`, `X 门前后` — are version-prereq edges with `timing` set: they place the
 * version in time against X and are not prerequisites. Negated clauses ("不以 … 为前提") are not
 * relations. Tags point at `<p>@<tag>` (the caller maps a tag without a checkpoint to its version).
 */
export function parseRelations(raw: Md, from: EntityId, project: ProjectId, path: string, line: number, ctx: ParseCtx, diags: Diagnostic[]): Edge[] {
  const out: Edge[] = [];
  for (const clause of splitTop(raw, '；')) {
    const text = plain(clause);
    if (/^不|不以|不等|不依赖/.test(text)) continue;
    const P = projectGroup();
    const when = new RegExp(`${P} \\d+\\.\\d+\\s*(期间|后段|门前后)`).exec(text)?.[2];
    const timing = when === '期间' ? 'during' as const : when === '后段' ? 'late' as const : when === '门前后' ? 'around' as const : undefined;
    const add = (to: EntityId, kind: EdgeKind) => out.push({
      from, to, kind, structured: true, label: text, ...(timing && kind === 'version-prereq' ? { timing } : {}), src: ctx.src(path, line),
    });
    const kindOf = (fallback: EdgeKind): EdgeKind => (/^锁定/.test(text) ? 'locks' : fallback);
    const pair = new RegExp(`与 ${P} (\\d+\\.\\d+) 配对`).exec(text);
    const tag = new RegExp(`${P} \`?(v\\d+\\.\\d+\\.\\d+(?:-dev\\.\\d+)?)\`?`).exec(text);
    const item = new RegExp(`${P}(?: (\\d+\\.\\d+))?(?: 目标全集)?「([^」]+)」`).exec(text);
    const ver = new RegExp(`(?<![0-9A-Za-z_/])${P} (\\d+\\.\\d+)(?![0-9.])`).exec(text);
    const work = scanRefs(clause, { bareNumbers: false }).filter(r => r.kind === 'work');
    if (pair && pair[1] !== project) add(`${pair[1]}@${pair[2]}`, 'pairs');
    else if (tag && tag[1] !== project) add(`${tag[1]}@${tag[2]}`, kindOf('version-prereq'));
    else if (item && item[1] !== project) add(`scope:${item[1]}:${item[3]}`, kindOf('version-prereq'));
    else if (work.length > 0) for (const w of work) add(w.id, kindOf('version-prereq'));
    else if (ver && ver[1] !== project) add(`${ver[1]}@${ver[2]}`, kindOf('version-prereq'));
    else diags.push(diag('info', 'plan-relation-unparsed', `${path}: ${from}: relation clause ${JSON.stringify(text)} names no version, tag or item`, ctx.src(path, line)));
  }
  return out;
}

// ---- projects ----

/** Repositories whose name is not their project's key (the spec's key tables do not pair them). */
const REPO_PROJECT: Record<string, ProjectId> = { 'casxi-build': 'build', 'casxi-system': 'system', 'casxi-cas': 'cas' };

/**
 * The project a product name, a repository name or a project key names, in any case (the overview writes
 * `casxi · System`, `casxi · CAS`; 0.3's DD-239): a key of the spec's project key table (lib/vocab.ts).
 */
function projectOfName(name: string): ProjectId | undefined {
  const lower = name.toLowerCase();
  return REPO_PROJECT[lower] ?? vocab().projects.find(p => p === lower);
}

export interface ProjectFacts {
  projects: Project[];
  /** Frozen predecessor → successor (from 接替/并入 statements and the overview's 继任 column). */
  successors: { from: ProjectId; to: ProjectId; src?: ReturnType<ParseCtx['src']>; label: string }[];
  diagnostics: Diagnostic[];
}

/**
 * A commit after `main@` or a repository key and `@` (the commit maybe in backticks), not followed
 * by `:`: `<repository>@<commit>:<path>` is a pinned citation, not the freeze commit.
 */
const FROZEN_COMMIT = /(?<![0-9A-Za-z_-])(?:main|[a-z][a-z0-9-]*)@`?([0-9a-f]{7,40})(?![0-9A-Za-z_])(?!`?:)/;

/**
 * Project entities from progress/README.md and docs/governance/repositories.md, completed with the
 * plan headers. `repos` (RepoInfo of the run) fills in owners the documents leave out (casxi-build).
 */
export function parseProjects(
  readme: string | undefined, repositories: string | undefined, plans: ProjectPlan[], ctx: ParseCtx, repos: readonly RepoInfo[] = [],
): ProjectFacts {
  const diags: Diagnostic[] = [];
  const README = 'progress/README.md', REPOS = 'docs/governance/repositories.md';
  const acc = new Map<ProjectId, Partial<Project> & { id: ProjectId; duty?: string }>();
  const get = (p: ProjectId) => {
    let x = acc.get(p);
    if (!x) acc.set(p, (x = { id: p }));
    return x;
  };
  const successors: ProjectFacts['successors'] = [];

  // Product names and repositories.
  if (repositories) {
    const doc = parseMd(repositories);
    // T31: 产品名, 是什么, 仓库, 登记方式.
    const nameTable = typedTables(doc.tables(), 'T31')[0];
    if (!nameTable) diags.push(diag('warning', 'table-header-drift', `${REPOS}: no 产品名 table (${headerText('T31')})`, ctx.src(REPOS)));
    for (const row of nameTable?.t.rows ?? []) {
      const nb = nameTable!.b;
      const key = projectOfName(plain(cellAt(nb, row, 0) ?? ''));
      if (!key) continue;
      const p = get(key);
      const what = cellAt(nb, row, 1) ?? '';
      p.role = roleOf(plain(what).replace(/（[^）]*）/g, ''));
      p.summary = what;
      p.src ??= ctx.src(REPOS, row.line);
      const reg = plain(cellAt(nb, row, 3) ?? '');
      const succ = /接替冻结的 ([\w/-]+)/.exec(reg);
      if (succ) {
        const from = projectOfName(succ[1].split('/').pop()!);
        if (from) successors.push({ from, to: key, label: `接替冻结的 ${succ[1]}`, src: ctx.src(REPOS, row.line) });
      }
    }
    // T32: 仓库, 职责, 本仓测试/验证, 创建触发点, 创建状态.
    const repoTyped = typedTables(doc.tables(), 'T32')[0];
    if (!repoTyped) diags.push(diag('warning', 'table-header-drift', `${REPOS}: no 仓库 table (${headerText('T32')})`, ctx.src(REPOS)));
    for (const row of repoTyped?.t.rows ?? []) {
      const rb = repoTyped!.b;
      // The repository is the cell's first code span; a former name after it (`casxi-lab/koine`（原
      // `casxi-build`）) that is a project's names the project of the row: the coordination project
      // `build` keeps the repository it was renamed to (koine's own comes from its plan).
      const cell = cellAt(rb, row, 0) ?? '';
      const full = /`([^`]+)`/.exec(cell)?.[1].trim() ?? stripTicks(cell);
      const former = /（原\s*`([^`]+)`）/.exec(cell)?.[1].trim();
      const [owner, name] = full.includes('/') ? full.split('/') : ['', full];
      const key = (former ? projectOfName(former.split('/').pop()!) : undefined) ?? projectOfName(name);
      if (!key) continue;
      const p = get(key);
      const state = plain(cellAt(rb, row, 4) ?? '');
      const duty = cellAt(rb, row, 1) ?? '';
      // "private（MIT），转公开须负责人授权": the first clause decides; private before public.
      const head = state.split(/[；，]转公开/)[0];
      const visibility = /私有|private/.test(head) ? 'private' : /公开|public/.test(head) ? 'public' : undefined;
      const archived = /^已归档/.test(state);
      p.repo = { owner, name, ...(visibility ? { visibility } : {}), ...(archived ? { archived: true } : {}) };
      p.duty = plain(duty);
      if (/^已冻结/.test(state)) p.state = 'frozen';
      else if (archived) p.state = 'archived';
      else if (/没有产品代码、计划/.test(state)) p.state ??= 'repo-only';
      if (p.state === 'frozen' || p.state === 'archived') {
        // The freeze commit: `<repository key>@<commit>` (T32 of docs/governance/metadata.md), or
        // `main@<commit>` as the rows written before it have it, else a full SHA in backticks.
        const sha = FROZEN_COMMIT.exec(`${duty} ${cellAt(rb, row, 4)}`)?.[1]
          ?? /`([0-9a-f]{40})`/.exec(duty)?.[1];
        if (sha) p.frozenAt = { ...(p.frozenAt ?? { day: '' }), ref: sha.slice(0, 7) };
      }
      p.src ??= ctx.src(REPOS, row.line);
    }
  }

  // Launch states, current pages and frozen predecessors.
  if (readme) {
    const doc = parseMd(readme);
    // T16: Project, 状态, 工作状态, 日期, 继任, 仓库, 当前权威记录 (or its variant before the migration, without 状态).
    const projectTyped = typedTables(doc.tables(), 'T16')[0];
    if (!projectTyped) diags.push(diag('warning', 'table-header-drift', `${README}: no 已启动项目 table (${headerText('T16')})`, ctx.src(README)));
    const states = vocab().projectStates;
    for (const row of projectTyped?.t.rows ?? []) {
      const pb = projectTyped!.b;
      const name = plain(cellAt(pb, row, 0) ?? '');
      const key = projectOfName(name.split(/\s+/).pop() ?? '');
      if (!key) continue;
      const p = get(key);
      p.displayName = name;
      // After the migration a row's 状态 is the project state; only a row in 进行 takes it from its 工作状态 (T16;
      // 0.3's DD-225). A 状态 outside the vocabulary (the status reader's error) leaves it to the other sources.
      const written = pb.col(1) === -1 ? undefined : plain(cellAt(pb, row, 1) ?? '').trim();
      const fixed = written === undefined ? undefined : states.get(written);
      // The migration's header (T16, ADR-0079 decision 12): every row's 日期, the day the project entered the state of its
      // row, and its 仓库, the repository keys; read as written, whatever the state (the facts above are not read from them).
      if (written !== undefined) {
        const stateDay = plain(cellAt(pb, row, 3) ?? '').trim();
        if (/^\d{4}-\d{2}-\d{2}$/.test(stateDay)) p.stateDay = stateDay;
        const repos = splitTop(plain(cellAt(pb, row, 5) ?? ''), '、').map(x => x.trim()).filter(x => x !== '' && !NONE.test(x));
        if (repos.length > 0) p.repos = repos;
      }
      if (written === undefined || (states.has(written) && fixed === undefined)) {
        const work = plain(cellAt(pb, row, 2) ?? '');
        p.state = work === 'PLANNED' ? 'planned' : 'active';
      } else if (fixed) {
        p.state = fixed;
        // A row not in 进行 gives its successor (继任); a frozen or archived one also its freeze day (T16; 0.3's DD-239):
        // a frozen or archived project's 日期 is its freeze day (冻结, 并入归档), 继任 a project key or "—", and the first
        // link of its 当前权威记录 to an ADR (written after the archive page) the decision that froze or merged it (the
        // owner's OD-D310); a cell without one gives none. The header before the migration has none of these: the
        // paragraphs after the table give them (below).
        const day = plain(cellAt(pb, row, 3) ?? '').trim();
        const dated = /^\d{4}-\d{2}-\d{2}$/.test(day);
        if (fixed === 'frozen' || fixed === 'archived') {
          const adr = row.links.filter(l => l.cell === pb.col(6))
            .map(l => /^docs\/decisions\/(\d{4})-[^/]*\.md$/.exec(resolvePath(README, l.url) ?? '')?.[1]).find(n => n !== undefined);
          if (dated || adr) p.frozenAt = { ...(p.frozenAt ?? { day: '' }), ...(dated ? { day } : {}), ...(adr ? { adr: `ADR-${adr}` } : {}) };
        }
        const next = projectOfName(plain(cellAt(pb, row, 4) ?? '').trim());
        if (next) {
          p.successor = next;
          const label = `${name}${dated ? ` 于 ${day}` : ''} ${written}，继任 ${next}`;
          if (!successors.some(s => s.from === key)) successors.push({ from: key, to: next, label, src: ctx.src(README, row.line) });
        }
      }
      const rec = row.links.find(l => l.cell === pb.col(6));
      const page = rec ? resolvePath(README, rec.url) : undefined;
      const m = page ? /^progress\/projects\/([a-z]+)-(\d+\.\d+)\.md$/.exec(page) : null;
      if (m) p.currentVersion = `${m[1]}@${m[2]}`;
      p.src = ctx.src(README, row.line);
    }
    doc.lines.forEach((line, i) => {
      const m = /^(casxi|casξ) · (\S+) 于 (\d{4}-\d{2}-\d{2}) (冻结|并入)/.exec(line);
      if (!m) return;
      const key = projectOfName(m[2].toLowerCase());
      if (!key) return;
      const p = get(key);
      const sentence = line.slice(0, line.indexOf('。') === -1 ? undefined : line.indexOf('。'));
      const adr = /ADR-(\d{4})/.exec(sentence);
      p.displayName ??= `${m[1]} · ${m[2]}`;
      p.frozenAt = { ...(p.frozenAt ?? {}), day: m[3], ...(adr ? { adr: `ADR-${adr[1]}` } : {}) };
      const succ = new RegExp(`(?<![0-9A-Za-z_/])${projectGroup()}(?![0-9A-Za-z_/])`).exec(sentence.slice(m[0].length - m[4].length));
      if (succ) {
        p.successor = succ[1] as ProjectId;
        if (!successors.some(s => s.from === key)) successors.push({ from: key, to: succ[1] as ProjectId, label: plain(sentence).slice(0, 160), src: ctx.src(README, i + 1) });
      }
      p.state ??= m[4] === '冻结' ? 'frozen' : 'archived';
    });
    const build = /build 是(协调仓库)/.exec(readme);
    if (build) get('build').role ??= build[1];
  }
  for (const s of successors) get(s.from).successor ??= s.to;

  // Plans: display names, implementation repositories, versions.
  for (const plan of plans) {
    const p = get(plan.project);
    if (plan.displayName) p.displayName = plan.displayName;
    if (plan.repo && !p.repo) p.repo = plan.repo;
    p.versions = plan.versions.map(v => v.id);
    p.state ??= 'planned';
  }

  const projects: Project[] = [];
  for (const id of vocab().projects) {
    const x = acc.get(id);
    if (!x) continue;
    const info = repos.find(r => r.key === (x.repo?.name ?? '') || (id === 'build' && r.key === 'casxi-build'));
    const repo = x.repo ? { ...x.repo, owner: x.repo.owner || info?.owner || '' } : undefined;
    const displayName = x.displayName ?? (id === 'build' ? 'casxi-build' : x.repo?.name ?? id);
    const state = x.state ?? (id === 'build' ? 'active' : 'repo-only');
    // Frozen trees have no product-name row: their role is the 职责 cell of the repository table.
    if (!x.role && x.duty) x.role = roleOf(x.duty.replace(/（[^）]*）/g, ''));
    if (!x.role) diags.push(diag('info', 'project-no-role', `project ${id}: no role stated`, x.src));
    if ((state === 'frozen' || state === 'archived') && !x.frozenAt?.day) diags.push(diag('warning', 'project-frozen-day', `project ${id}: frozen without a date`, x.src));
    projects.push({
      id, kind: 'project', title: displayName, project: id, displayName, role: x.role ?? '', state,
      ...(x.summary ? { summary: x.summary } : {}), ...(repo ? { repo } : {}),
      ...(x.currentVersion ? { currentVersion: x.currentVersion } : {}),
      versions: x.versions ?? [],
      ...(x.frozenAt?.day ? { frozenAt: x.frozenAt as Project['frozenAt'] } : {}),
      ...(x.successor ? { successor: x.successor } : {}),
      ...(x.stateDay ? { stateDay: x.stateDay } : {}), ...(x.repos ? { repos: x.repos } : {}),
      ...(x.src ? { src: x.src } : {}),
    });
  }
  return { projects, successors, diagnostics: diags };
}

/** Short role from a 是什么 cell: the part before "，取自", "：" or "；". */
function roleOf(what: string): string {
  const cut = what.search(/，取自|：|；/);
  return (cut === -1 ? what : what.slice(0, cut)).trim();
}

