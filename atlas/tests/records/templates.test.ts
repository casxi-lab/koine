// The templates of this repository against its rules page (sources/front-matter.ts): the tests of
// scripts/test_check_metadata.py that koine/0.3/A01/T00 batch 3 moved here. A template carries the front matter of
// its kind with placeholders; the checker read the committed template, as this does.

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { withoutLinksOut } from '../lib/spec-setup.ts';
import { ctx, DOCUMENT_RULES, messages, REAL_PAGE, record } from './front-matter-harness.ts';

const committed = (path: string) => readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');
const rejected = (files: Record<string, string>, fragment: string, opts = {}) => {
  const found = messages(files, opts);
  expect(found.some(m => m.includes(fragment)), `${fragment}\n${found.join('\n')}`).toBe(true);
};

describe('templates', () => {
  it('the start template of this repository is valid', () => {
    // The committed template carries the context placeholder (ADR-0056 decision 20). Every other template of this
    // repository passes too, the three ADR-0081 changed among them (task-start, batch-record, plan-change-record).
    const all = readdirSync(new URL('../../../templates/', import.meta.url)).filter(n => n.endsWith('.md')).map(n => `templates/${n}`);
    expect(all).toEqual(expect.arrayContaining(['templates/task-start.md', 'templates/batch-record.md', 'templates/plan-change-record.md']));
    for (const path of all) {
      expect(messages({ [path]: committed(path), 'docs/governance/documents.md': DOCUMENT_RULES }, { page: REAL_PAGE }), path).toEqual([]);
    }
  });

  it('templates', () => {
    // A batch template where the kind table links it, with the keys the fixture page gives kind batch (template-keys, template-layout).
    const placeholder = 'kind: batch\ndate: "待填写"\ntask: "待填写"\nbatch: "待填写"\ncriteria_checked: ["待填写"]\ncriteria_unchecked: "待填写"\ncriteria_progress: {Dk: "待填写"}\nprs: []\n';
    expect(messages({ 'templates/cas-proposal-record.md': '# CAS 提案记录模板\n', 'templates/batch-record.md': record(placeholder, '本批勾选：待填写', '# 批次记录') })).toEqual([]);
    for (const [front, fragment] of [[placeholder.replace('task: "待填写"\n', ''), 'front-matter-required templates/batch-record.md:1: missing keys for kind batch: task'],
      [placeholder.replace('kind: batch', 'kind: memo'), "front-matter-kind templates/batch-record.md:1: kind 'memo' is not used here"]]) {
      rejected({ 'templates/batch-record.md': record(front, '本批勾选：待填写', '# 批次记录') }, fragment);
    }
    rejected({ 'templates/batch-record.md': record(placeholder, '判据：待填写', '# 批次记录') }, 'record-criteria-line templates/batch-record.md:12: the criteria line starts with 本批勾选： or 本批未勾选');
  });

  it('template', () => {
    // The four-kind template of this repository (FourKindChecks.test_template).
    expect(messages({ 'templates/document.md': committed('templates/document.md'), 'docs/governance/documents.md': DOCUMENT_RULES }, { page: REAL_PAGE })).toEqual([]);
    const placeholder = 'kind: research\ndate: "待填写"\nbaseline: ["待填写"]\ncodes: ["待填写"]\n';
    rejected({ 'templates/document.md': `---\n${placeholder}status: "待填写"\n---\n\n# 待填写\n\n本页写甲。\n` }, 'unknown keys for kind research: status');
  });
});

describe('the templates against the spec: keys and layout (koine/0.3/A03/T00 D4, inventory no 38–47)', () => {
  const ALL = readdirSync(new URL('../../../templates/', import.meta.url)).filter(n => n.endsWith('.md')).map(n => `templates/${n}`).sort();
  const NEW = /^template-(?:keys|layout) /;
  const of = (files: Record<string, string>) => messages({ ...files, 'docs/governance/documents.md': DOCUMENT_RULES }, { page: REAL_PAGE }).filter(m => NEW.test(m));

  it('the kind table\'s 模板 cells (同上 the row above\'s) and the keys of T24 by kind, as the rules read them', () => {
    const rules = parseMetadataRules(REAL_PAGE, ctx).rules;
    const t = (n: string) => `templates/${n}.md`;
    expect(Object.fromEntries([...rules.recordTemplates!].sort())).toEqual({
      batch: t('batch-record'), close: t('batch-record'), decision: t('batch-record'), integration: t('integration-record'), 'owner-pause': t('plan-change-record'),
      'plan-change': t('plan-change-record'), review: t('krepi-spec-review'), single: t('single-record'), start: t('task-start'), step: t('step-record'), stop: t('batch-record'),
    });
    expect([...rules.kindKeys!.get('plan-change')!].sort()).toEqual(['absorbs', 'baseline', 'batches', 'criteria_others', 'criteria_reopened', 'defers', 'denominators', 'review_limits', 'reviews']);
    expect([...rules.kindKeys!.get('review')!]).toEqual(['baseline']);
  });

  it('each of the ten templates holds every key the spec gives its kind, and the kind table links it for that kind', () => {
    // Before batch 3: plan-change-record lacked baseline, batches and criteria_others, krepi-spec-review baseline and
    // feature-proposal batch and criteria (the keys T24, T20 give their kinds).
    expect(ALL).toHaveLength(10);
    expect(ALL.flatMap(path => of({ [path]: committed(path) }))).toEqual([]);
  });

  it('a key the spec gives the kind, missing from the head', () => {
    const start = committed('templates/task-start.md');
    expect(of({ 'templates/task-start.md': start.replace('rejects: ["待填写"]\n', '').replace('batches: {1: ["待填写"]}\n', '') }))
      .toEqual(['template-keys templates/task-start.md:1: the head lacks batches, rejects, which docs/governance/metadata.md gives kind start: a template shows each key of its kind']);
    const proposal = committed('templates/feature-proposal.md');
    expect(of({ 'templates/feature-proposal.md': proposal.replace('status: open\n', '') }).join('\n')).toContain('the head lacks status, which docs/governance/metadata.md gives kind proposal');
    const doc = committed('templates/document.md');
    expect(of({ 'templates/document.md': doc.replace('codes: ["待填写"]\n', '') }).join('\n')).toContain('the head lacks codes, which docs/governance/metadata.md gives kind research');
  });

  it('the kind table\'s 模板 cell and the template\'s kind', () => {
    const step = committed('templates/step-record.md');
    expect(of({ 'templates/step-record.md': step.replace('kind: step', 'kind: integration').replace('task: "待填写"', 'tasks: ["待填写"]') })).toEqual([
      'template-layout templates/step-record.md:1: kind integration\'s 模板 cell in docs/governance/metadata.md\'s kind table links templates/integration-record.md, not this one',
      'template-layout templates/step-record.md:1: docs/governance/metadata.md\'s kind table links this template for step, but its head\'s kind is integration',
    ]);
    // close and stop link the batch template too (同上 and its own link): a batch head is one of them.
    expect(of({ 'templates/batch-record.md': committed('templates/batch-record.md') })).toEqual([]);
    const page = REAL_PAGE.replace('| [规格审查](../../templates/krepi-spec-review.md) |', '| — |');
    expect(messages({ 'templates/krepi-spec-review.md': committed('templates/krepi-spec-review.md') }, { page }).filter(m => NEW.test(m)))
      .toEqual(['template-layout templates/krepi-spec-review.md:1: kind review\'s 模板 cell in docs/governance/metadata.md\'s kind table links no template, not this one']);
    // A kind table that links no template at all (the page as the invented repositories of the tests commit it, its links
    // written as text) gives nothing to compare: its cells are not judged, the keys still are.
    const bare = withoutLinksOut(REAL_PAGE);
    const crossed = step.replace('kind: step', 'kind: integration').replace('task: "待填写"', 'tasks: ["待填写"]');
    expect(messages({ 'templates/step-record.md': crossed }, { page: bare }).filter(m => NEW.test(m))).toEqual([]);
    expect(messages({ 'templates/task-start.md': committed('templates/task-start.md').replace('rejects: ["待填写"]\n', '') }, { page: bare }).filter(m => NEW.test(m)))
      .toEqual(['template-keys templates/task-start.md:1: the head lacks rejects, which docs/governance/metadata.md gives kind start: a template shows each key of its kind']);
  });

  it('the single record\'s template: 冻结 once, followed by the second section', () => {
    const single = committed('templates/single-record.md');
    const at = (text: string) => single.split('\n').indexOf(text) + 1;
    expect(of({ 'templates/single-record.md': single.replace('\n## 冻结\n', '\n## 开工\n') }))
      .toEqual(['template-layout templates/single-record.md:1: the single record\'s template has the heading ## 冻结 nowhere; once, where the tools split the record (shared/single.ts)']);
    expect(of({ 'templates/single-record.md': single.replace('\n## 本批的改动\n', '\n## 改动\n') }))
      .toEqual([`template-layout templates/single-record.md:${at('## 本批的改动')}: the section 冻结 of the single record's template is followed by ## 改动, not ## 本批的改动 (the first heading of the second section, which record new --complete writes)`]);
    // Its sections of level 3 stay in 冻结; one of level 2 before 本批的改动 ends it.
    expect(of({ 'templates/single-record.md': single.replace('\n### 不含\n', '\n## 不含\n') }).join('\n')).toContain('is followed by ## 不含, not ## 本批的改动');
  });
});
