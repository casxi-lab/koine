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
