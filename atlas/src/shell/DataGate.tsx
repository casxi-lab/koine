// DataGate renders its children once the bundle is loaded and indexed; until then a skeleton, and
// on failure an explanation (the usual cause: the bundle was never generated). On a phone that began with
// little (SMALL in src/data/bundle.ts) the page it opened with is drawn once, with the first answer of the live
// channel, and every other one when the whole bundle is in, with the ledger when the whole of that is.

import { DatabaseZap, RefreshCw, TriangleAlert } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { isRouteErrorResponse, useLocation, useRouteError } from 'react-router';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Skeleton } from '@/components/ui/skeleton';
import { BundleGoneError, BundleMissingError, DATA_BASE, isSmallPage, loginHref, SessionExpiredError, useAtlasState, useLive, useWhole, WithoutPart } from '@/data';

/** Milliseconds a phone's first page waits for the live channel beside its bundle. */
const PATIENCE = 4000;

/** `whole`: the page needs more than a phone begins with. */
export function DataGate({ whole, children }: { whole: boolean; children: ReactNode }) {
  const first = useAtlasState(), all = useWhole();
  const { phase } = useLive();
  const { pathname } = useLocation();
  const [late, setLate] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setLate(true), PATIENCE);
    return () => window.clearTimeout(timer);
  }, []);
  const s = whole ? all : first;
  // The first screen, drawn before the ledger's answer, would change a moment later.
  const waits = !whole && all.status !== 'ready' && phase === 'connecting' && !late;
  if (s.status === 'error') return <BundleError error={s.error} />;
  if (s.status !== 'ready' || waits) return <PageSkeleton />;
  // Of the board's part of the ledger every other page would tell that there are no findings and no notices.
  return <WithoutPart value={!isSmallPage(pathname)}>{children}</WithoutPart>;
}

export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="正在加载">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-7 w-64 max-w-full" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map(i => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
}

function BundleError({ error }: { error: Error }) {
  if (error instanceof SessionExpiredError) return <SessionExpired error={error} />;
  const missing = error instanceof BundleMissingError, gone = error instanceof BundleGoneError;
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 py-10" role="alert">
      <div className="flex size-11 items-center justify-center rounded-full bg-wash text-ink-2">
        {missing ? <DatabaseZap className="size-5" /> : <TriangleAlert className="size-5" />}
      </div>
      <div>
        <h1 className="text-xl font-semibold text-ink-1">{missing ? '还没有数据包' : gone ? '数据已经更新' : '数据包无法读取'}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">
          {missing ? (
            <>
              站点从 <code className="rounded bg-wash-strong px-1 font-mono text-[0.9em]">{DATA_BASE}</code>{' '}
              读取生成的数据，但没有找到 <code className="rounded bg-wash-strong px-1 font-mono text-[0.9em]">core.json</code>。
              在 koine 仓库的 atlas/ 目录中运行下面的命令，从 koine 和各组件仓库生成数据包，然后刷新页面。
            </>
          ) : gone ? (
            <>服务器上已经没有这一页所用的那份数据，余下的部分取不到了。刷新页面，从现在的一份接着看。</>
          ) : (
            <>数据包存在，但读取或解析失败。重新生成数据包通常可以解决；如果问题仍在，请查看下面的错误信息。</>
          )}
        </p>
      </div>
      {!gone && <pre className="overflow-x-auto rounded-lg border border-line bg-wash px-3 py-2.5 font-mono text-[13px] text-ink-1">npm run sync</pre>}
      <details className="text-xs text-ink-3">
        <summary className="cursor-pointer select-none py-1">错误详情</summary>
        <pre className="mt-1 whitespace-pre-wrap break-all font-mono">{error.message}</pre>
      </details>
      <div>
        <Button onClick={() => window.location.reload()}>
          <RefreshCw />
          刷新
        </Button>
      </div>
    </div>
  );
}

/** Route-level error element (a page threw while rendering or loading its module). */
export function RouteError() {
  const err = useRouteError();
  const notFound = isRouteErrorResponse(err) && err.status === 404;
  const message = isRouteErrorResponse(err)
    ? `${err.status} ${err.statusText}`
    : err instanceof Error
      ? err.message
      : String(err);
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-3 px-4 py-16" role="alert">
      <div className="flex size-11 items-center justify-center rounded-full bg-wash text-ink-2">
        <TriangleAlert className="size-5" />
      </div>
      <h1 className="text-xl font-semibold text-ink-1">{notFound ? '页面不存在' : '页面出错了'}</h1>
      <p className="text-sm text-ink-2">
        {notFound ? '这个地址没有对应的页面。' : '渲染这个页面时发生错误。可以刷新重试，或用'} {!notFound && <Kbd>⌘K</Kbd>}{' '}
        {!notFound && '搜索其他内容。'}
      </p>
      <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-line bg-wash px-3 py-2.5 font-mono text-xs text-ink-2">
        {message}
      </pre>
      <div className="flex gap-2">
        <Button onClick={() => window.location.reload()}>
          <RefreshCw />
          刷新
        </Button>
        <a href={import.meta.env.BASE_URL} className="inline-flex h-9 items-center rounded-md px-3 text-sm text-ink-2 hover:bg-wash">
          回到总览
        </a>
      </div>
    </div>
  );
}

/** The login in front of the site expired; the login page is already loading, or the user goes there. */
function SessionExpired({ error }: { error: SessionExpiredError }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 py-10" role="alert">
      <div className="flex size-11 items-center justify-center rounded-full bg-wash text-ink-2">
        <TriangleAlert className="size-5" />
      </div>
      <div>
        <h1 className="text-xl font-semibold text-ink-1">{error.reloading ? '登录已过期，正在打开登录页…' : '登录已过期'}</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">
          读取数据时被转到了登录。在登录页重新登录后会回到这一页；如果一直回到这里，请检查登录状态后再试。
        </p>
      </div>
      <details className="text-xs text-ink-3">
        <summary className="cursor-pointer select-none py-1">错误详情</summary>
        <pre className="mt-1 whitespace-pre-wrap break-all font-mono">{error.message}</pre>
      </details>
      {!error.reloading && (
        <div>
          <Button onClick={() => window.location.assign(loginHref())}>
            <RefreshCw />
            重新登录
          </Button>
        </div>
      )}
    </div>
  );
}
