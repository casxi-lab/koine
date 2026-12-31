// Whether the Mac's memory runs short (koine/0.4/A02/T01, design rows 78 and 79). It is said beside what the owner signs, and keeps
// nothing from being opened (OD-D684). What is over no line is not told: a report that has another number each minute would have every
// page draw itself anew.

import { type Memory, PROGRAM } from './protocol.ts';

/** In MB. Swapped out in all: krepi and kalyx begin no further build above either. Of one process: kalyx ends a build of its own above it. */
const TIGHT = 8192, VERY_TIGHT = 10_240, LARGE = 6144;
/** A size is told to this, in MB, and of so many programs at most, the largest first. */
const STEP = 512, NAMED = 10;

/** What the system says, in bytes: each throws where it cannot be read. */
export interface Readings {
  swapped(): number;
  /** Of each process of this user that can be read, its program's file name and what counts against it (`phys_footprint`, not its resident size). */
  footprints(): { name: string; bytes: number }[];
}

export function memoryOf(host: Readings): Memory {
  const read = <T>(what: () => T): T | 'unread' => {
    try {
      return what();
    } catch {
      return 'unread';
    }
  };
  return {
    swap: read(() => {
      const mb = host.swapped() / 2 ** 20;
      return mb > VERY_TIGHT ? 'very-tight' : mb > TIGHT ? 'tight' : null;
    }),
    programs: read(() => host.footprints().map(({ name, bytes }) => ({ name, mb: bytes / 2 ** 20 })).filter(p => p.mb > LARGE && PROGRAM.test(p.name))
      .sort((a, b) => b.mb - a.mb).slice(0, NAMED).map(({ name, mb }) => ({ name, mb: Math.round(mb / STEP) * STEP }))),
  };
}
