// Extractor entry point (`npm run sync`): read the repositories, parse, join, write the bundle.
//
// Skeleton: builds the ExtractCtx, prints the repository heads and the number of Markdown files in
// casxi-build at its head. Parsing, joining and writing public/data/ are added by the integrator.

import { createContext } from './lib/context.ts';

async function main(): Promise<number> {
  const started = performance.now();
  const { ctx, diagnostics, close } = await createContext();
  try {
    for (const d of diagnostics) console.warn(`${d.level}: ${d.code}: ${d.message}`);
    if (!ctx) {
      console.error('casxi-build cannot be read; nothing extracted');
      return 1;
    }
    for (const info of ctx.infos) {
      console.log(`${info.key.padEnd(13)} ${info.ref.padEnd(11)} ${info.head.slice(0, 7)} ${info.headTime ?? ''} ${info.url}`);
    }
    const markdown = await ctx.snap.listMarkdown();
    console.log(`casxi-build ${ctx.buildHead.slice(0, 7)}: ${markdown.length} Markdown files`);
    console.log(`done in ${Math.round(performance.now() - started)} ms`);
    return diagnostics.some(d => d.level === 'error') ? 1 : 0;
  } finally {
    close();
  }
}

process.exitCode = await main();
