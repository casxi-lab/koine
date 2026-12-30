// The accounts a sentence names, found in it by how `accountName` (./sessions.ts) writes them: Claude Code 3 · north-2,
// Antigravity 1 · alpha, in a list 、4 · delta, and Claude Code 3 without a short name. The component Names
// (src/components/Names.tsx) lays them out. Pure.

/** A piece of a sentence, or a name in it: `Claude Code 3 ·`, `north-2`, and the mark that follows, which is not to begin a line. Without a short name: `Claude Code 3`. */
export type Piece = string | { head: string; short?: string; end: string };

/** A short name is what the server takes for one (SHORT of deploy/atlas_server/sessions.py), its spaces no-break: a plain one ends it. */
const NAME = /((?:Claude Code|Antigravity) \d+ ·|(?<=、)\d+ ·) ([A-Za-z0-9](?:[A-Za-z0-9_\u00a0-]*[A-Za-z0-9])?)([、，；。：）]?)|((?:Claude Code|Antigravity) \d+)([、，；。：）]?)/g;

export function piecesOf(text: string): Piece[] {
  const out: Piece[] = [];
  let from = 0;
  for (const m of text.matchAll(NAME)) {
    if (m.index > from) out.push(text.slice(from, m.index));
    out.push(m[1] ? { head: m[1], short: m[2], end: m[3] } : { head: m[4], end: m[5] });
    from = m.index + m[0].length;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}
