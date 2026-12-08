'use server';

import { checkAccess } from '@/lib/access-guard';
import {
  createTeamToken,
  safeNextPath,
  TEAM_SESSION_COOKIE,
  TEAM_SESSION_MAX_AGE,
} from '@/lib/team-session';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export type UnlockState = { error: string | null };

/** 팀 비밀번호(관리자 키도 허용)를 확인하고 쿠키를 남긴 뒤 가려던 페이지로 보낸다 */
export async function unlockTeam(_prev: UnlockState, formData: FormData): Promise<UnlockState> {
  const field = (name: string) => {
    const value = formData.get(name);
    return typeof value === 'string' ? value : '';
  };
  const secret = field('secret').trim();
  const next = safeNextPath(field('next'));
  if (!secret) return { error: '비밀번호를 입력하세요.' };

  const access = await checkAccess('team', secret);
  if (!access.ok) return { error: access.error };

  const token = await createTeamToken();
  if (!token) return { error: 'TEAM_SECRET이 설정되지 않았습니다.' };

  (await cookies()).set(TEAM_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: TEAM_SESSION_MAX_AGE,
  });
  redirect(next);
}
