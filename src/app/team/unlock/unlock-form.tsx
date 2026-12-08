'use client';

import { TEAM_SESSION_DAYS } from '@/lib/team-session';
import { KeyRound, Loader2 } from 'lucide-react';
import { useActionState } from 'react';
import { unlockTeam, type UnlockState } from './actions';

const INITIAL: UnlockState = { error: null };

export function UnlockForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(unlockTeam, INITIAL);

  return (
    <form
      action={action}
      className="max-w-sm space-y-4 rounded-lg border border-white/10 bg-white/[0.03] p-5 backdrop-blur-xl"
    >
      <p className="text-sm leading-relaxed text-white/60">
        팀 비밀번호를 입력하세요. 이 기기에서는 {TEAM_SESSION_DAYS}일 동안 다시 묻지 않습니다.
      </p>
      <input type="hidden" name="next" value={next} />
      <div className="relative">
        <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
        <input
          type="password"
          name="secret"
          placeholder="비밀번호"
          aria-label="팀 비밀번호"
          autoComplete="current-password"
          autoFocus
          required
          className="w-full rounded-md border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-gray-600 focus:border-red-500/50 focus:outline-none focus:ring-1 focus:ring-red-500/20"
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
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-red-500 py-2.5 text-sm font-medium transition-colors hover:bg-red-600 disabled:opacity-50"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        열기
      </button>
    </form>
  );
}
