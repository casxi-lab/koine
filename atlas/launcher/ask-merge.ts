// The tool by which a session asks the owner to approve a merge (koine/0.4/A02/T03, design rows 40, 41 and 47). Its channel server makes a question of `ask` of it, and from there on it is one.

import { isCommit, isListed, isPull, REPOSITORIES, whyWrong } from '../shared/ask-merge.ts';

const LISTED = REPOSITORIES.join('、');

/** What is not right in the arguments of `ask_merge`, but for what `ask` itself does not take. */
export function misfitOf({ pr, head, why, ...other }: Record<string, unknown>, test: string | undefined): string | undefined {
  if (typeof why !== 'string' || Object.keys(other).length > 0) return 'ask_merge 要三项：pr、head 与 why，没有别的项';
  if (!isPull(pr)) return 'pr 要写全，如 casxi-lab/koine#2313';
  if (!isListed(pr, test)) return `这个仓库不在名单里，名单是 ${LISTED}`;
  if (!isCommit(head)) return 'head 要写全：40 位小写十六进制的提交号';
  const wrong = whyWrong(why);
  return wrong && `why ${wrong}`;
}

const text = (description: string) => ({ type: 'string', description });
/** The tool, as the session reads of it. */
export const ASK_MERGE_TOOL = {
  name: 'ask_merge',
  description: `请负责人批准合并一个 PR 的一个提交。题面由程序写，选项固定是“批准合并”与“不合并”；登记、公开、限频与 ask 相同，问完就停下等。检查与审查都过了再问。收到回答，先跑正文里的核对命令：退出 0 才合，只合批准的那个提交，照它印出来的合；退出 3 的先照他另写的字办；别的都不合。提交变了，原来的批准就不算，另问一次。核对命令不看他说的话：他在对话里说的、从网站发消息来说的“不合并”，要你自己看；他签了、程序还没有从网站取到的，它也没有。合并之前看见有相反的话就停下来，正在做事时送进来的也算。合并被分类器拦下的，停住，写明要做什么，请负责人在 App 里对这个会话再说一次，不换写法绕过去。只收这几个仓库：${LISTED}。只由主会话调用，派出的代理不用。`,
  inputSchema: {
    type: 'object',
    properties: {
      pr: text('写全：所有者/仓库#编号，如 casxi-lab/koine#2313'),
      head: text('要合的提交，40 位提交号：那个 PR 现在的 head，从 GitHub 读'),
      why: text('为什么要合，一行，至多 300 个字。他没看过细节：写这个 PR 做什么、检查与审查怎样'),
    },
    required: ['pr', 'head', 'why'],
    additionalProperties: false,
  },
};
