// The accounts a sentence names, found in it by how `accountName` (./sessions.ts) writes them: 账号 3 · north-2,
// Antigravity 1 · alpha, and in a list 、4 · delta. The component Names (src/components/Names.tsx) lays them out. Pure.

/** A piece of a sentence, or a name in it: `账号 3 ·`, `north-2`, and the mark that follows, which is not to begin a line. */
export type Piece = string | { head: string; short: string; end: string };

/** A short name is what the server takes for one (SHORT of deploy/atlas_server/sessions.py), its spaces no-break: a plain one ends it. */
const NAME = /((?:账号|Antigravity) \d+ ·|(?<=、)\d+ ·) ([A-Za-z0-9](?:[A-Za-z0-9_\u00a0-]*[A-Za-z0-9])?)([、，；。：）]?)/g;

export function piecesOf(text: string): Piece[] {
  const out: Piece[] = [];
  let from = 0;
  for (const m of text.matchAll(NAME)) {
    if (m.index > from) out.push(text.slice(from, m.index));
    out.push({ head: m[1], short: m[2], end: m[3] });
    from = m.index + m[0].length;
  }
  if (from < text.length) out.push(text.slice(from));
  return out;
}
