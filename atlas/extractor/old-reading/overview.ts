// The old reading of the progress overview (old-reading/index.ts says when it may run): the sentences after the project
// table that said which project is frozen, merged into another or a repository alone, before the table had the columns
// 状态 and 继任 (T16). Moved from sources/status.ts and sources/plans-projects.ts by koine/0.3/A02/T01 with the loops
// unchanged; no rule is added here.

import type { Nodes } from 'mdast';
import type { Project, ProjectId, SourceRef } from '../../shared/model.ts';
import { plainOf, type MdDoc } from '../../parse/md.ts';
import { diag } from '../lib/context.ts';
import { plain } from '../sources/plans-util.ts';
import { projectGroup, projectOfName, type ProjectFacts } from '../sources/plans-projects.ts';
import { isProjectKey, linkTargets, projectKey, uniq, type PageCtx, type ProjectOverview } from '../sources/status.ts';

/** The status reader's: the state, the freeze and the links of the projects the sentences name, into `projects`. */
export function projectSentences(pctx: PageCtx, projects: Map<ProjectId, ProjectOverview>): void {
  const { doc, at, diagnostics } = pctx;
  // Paragraphs: "casxi · System 于 2026-11-03 冻结，重新立项为 krepi（[ADR-0017](…)）…",
  // "casξ · kyma 于 2026-11-10 并入 kyto 并归档（[ADR-0036](…)）…", "kamp、krino 与 kyklo 按 [ADR-0029](…) 建仓，三者没有计划与进度页".
  for (const n of doc.root.children) {
    if (n.type !== 'paragraph' || !n.position) continue;
    const plain = plainOf(n as Nodes).replace(/\s+/g, ' ').trim();
    const line = n.position.start.line, endLine = n.position.end.line;
    const psrc = at(line, endLine, doc.sectionAt(line)?.anchor);
    const links = linkTargets(pctx, doc.links({ line, endLine }));
    const fm = /^(?:casξ|casxi) · (\S+) 于 (\d{4}-\d{2}-\d{2}) (冻结|并入 ([a-z]+) 并归档)/.exec(plain);
    if (fm) {
      const key = projectKey(fm[1]);
      if (!key) {
        diagnostics.push(diag('warning', 'readme-unknown-project', `project "${fm[1]}" is not a known project key`, psrc));
        continue;
      }
      const archived = fm[3] !== '冻结';
      const successorText = archived ? fm[4] : (/重新立项为 ([a-z]+)/.exec(plain)?.[1] ?? /在 ([a-z]+) 从地基重建/.exec(plain)?.[1]);
      const successor = isProjectKey(successorText) ? successorText : undefined;
      const adr = /ADR-(\d{4})/.exec(plain)?.[1];
      const frozen = { day: fm[2], ...(adr ? { adr: `ADR-${adr}` } : {}), ...(successor ? { successor } : {}) };
      const prev = projects.get(key);
      const displayName = `${plain.startsWith('casξ') ? 'casξ' : 'casxi'} · ${fm[1]}`;
      projects.set(key, {
        ...(prev ?? { project: key, displayName, links: [], src: psrc }),
        state: archived ? 'archived' : 'frozen',
        frozen,
        links: uniq([...(prev?.links ?? []), ...links]),
      });
      continue;
    }
    const ro = /((?:[a-z]+、)*[a-z]+(?: 与 [a-z]+)?) 按 ADR-(\d{4}) 建仓[^。]*没有计划与进度页/.exec(plain);
    if (ro) {
      for (const name of ro[1].split(/、| 与 /)) {
        const key = projectKey(name);
        if (!key || projects.has(key)) continue;
        projects.set(key, { project: key, displayName: name, state: 'repo-only', links: [`ADR-${ro[2]}`], src: psrc });
      }
    }
  }
}

/** The plan reader's: the freeze, the successor and the state of the frozen predecessors, into its accumulators. */
export function frozenSentences(
  doc: MdDoc,
  acc: { get(project: ProjectId): Partial<Project>; successors: ProjectFacts['successors']; src(line: number): SourceRef },
): void {
  const { get, successors } = acc;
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
      if (!successors.some(s => s.from === key)) successors.push({ from: key, to: succ[1] as ProjectId, label: plain(sentence).slice(0, 160), src: acc.src(i + 1) });
    }
    p.state ??= m[4] === '冻结' ? 'frozen' : 'archived';
  });
}
