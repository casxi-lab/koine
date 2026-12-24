// The unit tests' file times (`npx vitest run --reporter=verbose --reporter=./ci/test-times.ts`, the shards of the
// workflow check; README, Unit test shards): when a test file ends, one line `test-time<TAB><file><TAB><ms>`, the path
// relative to atlas/ and the milliseconds vitest itself measured for the file, as a row of ci/test-shards.tsv. They are
// all its phases: preparing the worker, the environment, the setup files, loading the module, and the tests with every
// hook. The worker measures them, so a file's time is its own whichever files run beside it, in however many workers;
// the lines of the verbose reporter do not give it, since those of files that run at once are mixed.
import type { Reporter, TestModule, Vitest } from 'vitest/node';
import { testPath } from './test-sequencer.ts';

export default class TestTimes implements Reporter {
  private vitest?: Vitest;

  onInit(vitest: Vitest): void {
    this.vitest = vitest;
  }

  onTestModuleEnd(file: TestModule): void {
    const { vitest } = this;
    if (!vitest) return;
    const d = file.diagnostic();
    const ms = d.prepareDuration + d.environmentSetupDuration + d.setupDuration + d.collectDuration + d.duration;
    vitest.logger.log(`test-time\t${testPath(vitest.config.root, file.moduleId)}\t${Math.round(ms)}`);
  }
}
