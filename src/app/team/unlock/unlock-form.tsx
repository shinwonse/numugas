'use client';

import { TEAM_SESSION_DAYS } from '@/lib/team-session';
import { KeyRound, Loader2 } from 'lucide-react';
import { useActionState } from 'react';
import { unlockTeam, type UnlockState } from './actions';

const INITIAL: UnlockState = { error: null };

export function UnlockForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(unlockTeam, INITIAL);

  return (
    <form action={action} className="space-y-4 border-t border-white/15 pt-5">
      <p className="text-sm leading-relaxed text-zinc-300">
        팀 비밀번호를 입력하면 이 기기에서 {TEAM_SESSION_DAYS}일 동안 팀 메뉴를
        이용할 수 있습니다.
      </p>
      <input type="hidden" name="next" value={next} />
      <div className="relative">
        <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        {/* 일부 브라우저가 초기 렌더링 전에 비밀번호 필드의 자동완성 설정을 덮어쓴다. */}
        <input
          suppressHydrationWarning
          type="password"
          name="secret"
          placeholder="비밀번호"
          aria-label="팀 비밀번호"
          autoComplete="current-password"
          autoFocus
          required
          className="h-12 w-full rounded-sm border border-white/20 bg-white/5 pl-10 pr-4 text-base text-white placeholder:text-zinc-400 focus:border-red-500/50 focus:outline-none focus:ring-1 focus:ring-red-500/20"
        />
      </div>
      {state.error && (
        <p className="text-sm text-red-400" role="alert">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="flex w-full cursor-pointer items-center justify-center gap-2 h-12 rounded-sm bg-[#c61e2c] text-sm font-bold transition-colors hover:bg-red-600 disabled:opacity-50"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}팀 메뉴 열기
      </button>
    </form>
  );
}
