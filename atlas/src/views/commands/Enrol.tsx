// 登记通行密钥: the page's part of the Mac's `enrol` (atlas/verifier/enrol.ts). It makes a passkey, has it sign once on the
// spot, and gives one line of text to paste into the terminal. The fingerprint is not to be copied: the owner reads it here
// and types it there, and the terminal compares, so that a program that put its own answer into the clipboard cannot have
// put the fingerprint of that beside it. Nothing goes to the site.

import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { enrolChallenge } from '@shared/command/digest';
import { SaidLine } from './parts';
import { create, sign, whyNot, type Made } from './passkey';

type Challenges = Record<'create' | 'try', Uint8Array>;

export function Enrol({ keys }: { keys: readonly string[] }) {
  const [random, setRandom] = useState('');
  const [challenges, setChallenges] = useState<Challenges>();
  const [made, setMade] = useState<Made>();
  const [text, setText] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);
  const given = random.trim(), whole = /^[\w-]{43}$/.test(given);

  // The passkey belongs to the text it was made for: another one begins again.
  function change(value: string) {
    setRandom(value);
    setChallenges(undefined);
    setMade(undefined);
    setText(undefined);
    setError(undefined);
    setCopied(false);
  }
  useEffect(() => {
    if (!whole) return;
    let on = true;
    void Promise.all([enrolChallenge('create', given), enrolChallenge('try', given)]).then(([c, t]) => on && setChallenges({ create: c, try: t }));
    return () => {
      on = false;
    };
  }, [given, whole]);

  function step<T>(work: Promise<T>, done: (value: T) => void) {
    setBusy(true);
    setError(undefined);
    work.then(done, (e: unknown) => setError(whyNot(e))).finally(() => setBusy(false));
  }

  return (
    <div className="flex max-w-xl min-w-0 flex-col gap-3" data-testid="enrol">
      <p className="text-[12px] text-ink-2">登记命令直接在 Mac 的终端窗口里运行，不要在 tmux 或 screen 里。这一页的网址自己输入，不要照终端里显示的打开。</p>
      <label className="min-w-0 text-[13px] text-ink-1">
        Mac 上的登记命令给的随机串
        <Input value={random} onChange={e => change(e.target.value)} autoComplete="off" autoCapitalize="off" spellCheck={false} className="mt-1 font-mono" />
      </label>
      {given !== '' && !whole && <p className="text-[12px] text-critical-ink">随机串是 43 个字符，再粘贴一次。</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="lg" disabled={!challenges || busy || made !== undefined} onClick={() => step(create(challenges!.create, keys), setMade)}>1. 创建</Button>
        <Button
          size="lg" disabled={!made || busy || text !== undefined}
          onClick={() => step(sign(challenges!.try, [made!.id]), tried => setText(JSON.stringify({ format: 'atlas-enrol/1', id: made!.id, clientDataJSON: made!.clientDataJSON, attestationObject: made!.attestationObject, tried })))}
        >
          2. 试签一次
        </Button>
      </div>
      {error && <SaidLine said={{ tone: 'bad', word: error }} />}
      {made && text && (
        <>
          <label className="min-w-0 text-[13px] text-ink-1">
            3. 把这一行粘贴到 Mac 的终端
            <textarea readOnly rows={3} value={text} onFocus={e => e.target.select()} data-testid="enrol-text" className="mt-1 block w-full min-w-0 resize-none break-all rounded-md border border-line bg-wash px-3 py-2 font-mono text-[12px] text-ink-2" />
          </label>
          <Button className="self-start max-md:h-11" onClick={() => void navigator.clipboard?.writeText(text).then(() => setCopied(true), () => undefined)}>
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}{copied ? '已复制' : '复制'}
          </Button>
          <div className="min-w-0 text-[13px] text-ink-1">
            4. 照终端的提示，把这 16 位指纹手打进去，中间不空格
            {/* The gaps are not characters, and none of it can be selected. */}
            <p className="mt-1.5 flex select-none flex-wrap gap-x-4 gap-y-1 font-mono text-2xl font-semibold tracking-wider" data-testid="enrol-fingerprint">
              {made.fingerprint.match(/.{4}/g)!.map((four, i) => <span key={i}>{four}</span>)}
            </p>
            <p className="mt-1.5 text-[12px] text-ink-2">照这里手打，不要复制；终端里出现的指纹不要照着打。</p>
          </div>
        </>
      )}
    </div>
  );
}
