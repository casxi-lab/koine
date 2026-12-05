// The templates of this repository against its rules page (sources/front-matter.ts): the tests of
// scripts/test_check_metadata.py that koine/0.3/A01/T00 batch 3 moved here. A template carries the front matter of
// its kind with placeholders; the checker read the committed template, as this does.

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DOCUMENT_RULES, messages, REAL_PAGE, record } from './front-matter-harness.ts';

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
    const placeholder = 'kind: batch\ndate: "待填写"\ntask: "待填写"\nbatch: "待填写"\ncriteria_checked: ["待填写"]\ncriteria_unchecked: "待填写"\nprs: []\n';
    expect(messages({ 'templates/cas-proposal-record.md': '# CAS 提案记录模板\n', 'templates/step-record.md': record(placeholder, '本批勾选：待填写', '# 批次记录') })).toEqual([]);
    for (const [front, fragment] of [[placeholder.replace('task: "待填写"\n', ''), 'front-matter-required templates/step-record.md:1: missing keys for kind batch: task'],
      [placeholder.replace('kind: batch', 'kind: memo'), "front-matter-kind templates/step-record.md:1: kind 'memo' is not used here"]]) {
      rejected({ 'templates/step-record.md': record(front, '本批勾选：待填写', '# 批次记录') }, fragment);
    }
    rejected({ 'templates/step-record.md': record(placeholder, '判据：待填写', '# 批次记录') }, 'record-criteria-line templates/step-record.md:11: the criteria line starts with 本批勾选： or 本批未勾选');
  });

  it('template', () => {
    // The four-kind template of this repository (FourKindChecks.test_template).
    expect(messages({ 'templates/document.md': committed('templates/document.md'), 'docs/governance/documents.md': DOCUMENT_RULES }, { page: REAL_PAGE })).toEqual([]);
    const placeholder = 'kind: research\ndate: "待填写"\nbaseline: ["待填写"]\ncodes: ["待填写"]\n';
    rejected({ 'templates/document.md': `---\n${placeholder}status: "待填写"\n---\n\n# 待填写\n\n本页写甲。\n` }, 'unknown keys for kind research: status');
  });
});
