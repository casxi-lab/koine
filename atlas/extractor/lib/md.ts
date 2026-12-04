// Moved to parse/md.ts, in the parse layer (the one place that reads Markdown and YAML syntax).
// This module only re-exports it, so that the path stays valid where earlier records name it; code
// imports parse/md.ts.

export * from '../../parse/md.ts';
