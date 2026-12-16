// A YAML file read whole into data (koine/0.3/A04/T04 D2: the CI workflow, `.github/workflows/check.yml`, which
// `ci/workflow.ts` checks). The `yaml` package, YAML 1.2 core schema as for front matter (`frontmatter.ts`): `on`
// and `yes` stay strings, `0755` is decimal. A duplicate key, an alias, or any other parse error throws with the
// file's name and line, so a file that does not read fails the check rather than being judged by part of it.

import { parseDocument } from 'yaml';

/** The data of the YAML text `text` (`name` is for the messages); throws on a parse error, a duplicate key or an alias. */
export function readYaml(text: string, name: string): unknown {
  const doc = parseDocument(text, { version: '1.2', schema: 'core', uniqueKeys: true, prettyErrors: false });
  if (doc.errors.length > 0) {
    const e = doc.errors[0];
    const line = text.slice(0, e.pos[0]).split('\n').length;
    throw new Error(`${name}:${line}: ${e.message.split('\n')[0]}`);
  }
  try {
    return doc.toJS({ maxAliasCount: 0 });
  } catch (e) {
    throw new Error(`${name}: ${(e as Error).message.split('\n')[0]}`);
  }
}
