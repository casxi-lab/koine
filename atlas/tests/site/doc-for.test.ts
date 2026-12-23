// The document an entity page shows (src/data/atlas.ts docFor): a document entity is its own; any
// other entity takes the document at its source path in its source repository. The documents are
// koine's files (repository key casxi-build), so a component or section of an implementation
// repository whose file has the same path as a koine document gets none: each page shows its own.
//
// The site module is loaded by a computed path: it is type-checked by the app config (its imports
// use the site's path aliases), not by this one.

import { describe, expect, it } from 'vitest';
import type { Core, Doc, Entity, SourceRef } from '../../shared/model.ts';

interface AtlasLike { docFor(id: string): Doc | undefined }
const SITE_ATLAS = new URL('../../src/data/atlas.ts', import.meta.url).pathname;
const { buildAtlas } = (await import(/* @vite-ignore */ SITE_ATLAS)) as { buildAtlas(core: Core): AtlasLike };

const SHA = '0123456789abcdef0123456789abcdef01234567';
const KRSHA = 'fedcba9876543210fedcba9876543210fedcba98';
/** The same path in koine and in krepi. */
const PATH = 'docs/architecture.md';
const PLAN = 'plans/krepi-0.1.md';

const doc = (path: string, title: string): Entity =>
  ({ id: path, kind: 'doc', title, path, docKind: 'architecture', headings: [], bytes: 1, contentShard: 'd000', src: { repo: 'casxi-build', path, sha: SHA } }) as unknown as Entity;

const core = {
  schema: 1, generatedAt: '2026-11-30T00:00:00-08:00', repos: [], edges: [], diagnostics: [],
  entities: [
    doc(PATH, 'koine 的架构页'),
    doc(PLAN, 'krepi 0.1 阶段计划'),
    { id: 'component:krepi/architecture', kind: 'component', title: 'architecture', project: 'krepi', repo: 'krepi', name: 'architecture', path: PATH,
      documents: [], sections: ['section:krepi:docs/architecture.md#scheduler'], src: { repo: 'krepi', path: PATH, sha: KRSHA } },
    { id: 'section:krepi:docs/architecture.md#scheduler', kind: 'section', title: '调度', project: 'krepi', component: 'component:krepi/architecture', doc: 'architecture',
      depth: 2, anchor: 'scheduler', line: 12, endLine: 30, bytes: 400, src: { repo: 'krepi', path: PATH, sha: KRSHA, line: 12, endLine: 30, anchor: 'scheduler' } },
    { id: 'krepi/0.1/F00/T00', kind: 'task', title: '固定工具链', project: 'krepi', src: { repo: 'casxi-build', path: PLAN, sha: SHA, line: 20 } },
  ] as unknown as Entity[],
} as unknown as Core;

describe('the document of an entity page', () => {
  const atlas = buildAtlas(core);

  it('gives an implementation repository\'s component and section no koine document of the same path', () => {
    expect(atlas.docFor('component:krepi/architecture')).toBeUndefined();
    expect(atlas.docFor('section:krepi:docs/architecture.md#scheduler')).toBeUndefined();
  });

  it('gives koine\'s document to itself and to the entities read from it', () => {
    expect(atlas.docFor(PATH)?.title).toBe('koine 的架构页');
    expect(atlas.docFor('krepi/0.1/F00/T00')?.id).toBe(PLAN);
    expect(atlas.docFor('no/such/entity')).toBeUndefined();
  });
});

describe('the page the links of a decision\'s question start from', () => {
  it('its last open row where the question was read from one, else its source', async () => {
    const { askedSrc } = (await import(/* @vite-ignore */ new URL('../../src/lib/entity.ts', import.meta.url).pathname)) as { askedSrc(od: { src?: SourceRef; fromRow?: SourceRef }): SourceRef | undefined };
    const src = { repo: 'casxi-build', path: 'docs/decisions/0020-krepi-threat-model-integrity.md', sha: SHA, line: 1 };
    const fromRow = { repo: 'casxi-build', path: 'progress/projects/krepi-0.1.md', sha: KRSHA, line: 40 };
    expect([askedSrc({ src, fromRow }), askedSrc({ src }), askedSrc({})]).toEqual([fromRow, src, undefined]);
  });
});
