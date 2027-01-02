// What a Claude session works on, read from its name alone (koine/0.4/A03/T00 D1). The sessions name themselves
// `Koine 0.4 A03/T00` for a task and `Koine 0.4` for the session that leads a project's stage; a few words may follow.
// Nothing else says it: a session's directory is the same for all, and what it talks about is not read.

export interface SessionName {
  /** The project's key, of those given. */
  project: string;
  /** `0.4` */
  stage?: string;
  /** `koine/0.4/A03/T00`, whether or not there is such a task. */
  task?: string;
  /** The words after the task's number: 证明. */
  note?: string;
  /** The session that leads the project's stage: its name is the project and the stage, and nothing more. */
  leads: boolean;
}

const NAME = /^([a-z]+)(?:\s+(\d+\.\d+)(?:\s+([a-z]\d{2})\/(t\d{2}))?)?(?=\s|$)(.*)$/i;

/** What `name` says, or undefined when it does not begin with one of `projects`. */
export function readSessionName(name: string, projects: readonly string[]): SessionName | undefined {
  const m = NAME.exec(name.trim());
  const project = m?.[1].toLowerCase();
  if (!m || !project || !projects.includes(project)) return undefined;
  const [, , stage, milestone, task, rest] = m;
  return {
    project,
    ...(stage ? { stage } : {}),
    ...(task ? { task: `${project}/${stage}/${milestone.toUpperCase()}/${task.toUpperCase()}` } : {}),
    ...(task && rest.trim() ? { note: rest.trim() } : {}),
    leads: !!stage && !task && rest.trim() === '',
  };
}

/** What the launcher calls the session of a task, `Koine 0.4 A03/T00`, and the one that leads a stage, `Koine 0.4`, by which it is found in the app. */
export const sessionNameOf = (of: string): string =>
  of.replace(/^([a-z])([^/]*)\/([^/]*)(\/?)/, (_, a: string, b: string, stage: string, more: string) => `${a.toUpperCase()}${b} ${stage}${more && ' '}`);

/** Whether it reviews its task, 审查 and what follows, and is not the session that works on it (DD-617). One of 证明 works on it. */
export const isReview = ({ note }: Pick<SessionName, 'note'>): boolean => note?.startsWith('审查') ?? false;

const saidIn = (name: string): SessionName | undefined => readSessionName(name, [/^[a-z]+/i.exec(name.trim())?.[0].toLowerCase() ?? '']);

/** The task that a session of this name works on, for who has no list of the projects: whatever word it begins with is taken for one. */
export function taskIn(name: string): string | undefined {
  const said = saidIn(name);
  return said && !isReview(said) ? said.task : undefined;
}
/**
 * The stage that a session of this name leads, `koine/0.4`, for the same. `prefix`: what the launcher that asks puts before its own titles
 * (`titlePrefix` in launcher/config.ts), so that it knows its own again; a name without it is read all the same.
 */
export function stageIn(name: string, prefix = ''): string | undefined {
  const said = saidIn(name.startsWith(prefix) ? name.slice(prefix.length) : name);
  return said?.leads ? `${said.project}/${said.stage}` : undefined;
}
