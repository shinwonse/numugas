import { TEAM_SESSION_COOKIE, TEAM_UNLOCK_PATH, verifyTeamToken } from '@/lib/team-session';
import { type NextRequest, NextResponse } from 'next/server';

/**
 * 팀 메뉴(허브와 하위 페이지)는 팀 비밀번호를 맞힌 쿠키가 있어야 열린다.
 * 없으면 비밀번호 입력 화면으로 보내고, 맞히면 원래 가려던 곳으로 돌아온다.
 * (Server Action·API는 여기를 거치지 않으므로 각자 다시 확인한다)
 */
export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === TEAM_UNLOCK_PATH) return NextResponse.next();

  if (await verifyTeamToken(request.cookies.get(TEAM_SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }

  const params = new URLSearchParams(searchParams);
  params.delete('_rsc');
  const query = params.toString();

  const url = request.nextUrl.clone();
  url.pathname = TEAM_UNLOCK_PATH;
  url.search = '';
  url.searchParams.set('next', query ? `${pathname}?${query}` : pathname);
  return NextResponse.redirect(url);
}

// TEAM_PATHS(src/lib/team-session.ts)와 맞춘다. matcher는 리터럴이어야 해서 따로 적는다
export const config = {
  matcher: ['/team/:path*', '/lineup/:path*', '/fields/:path*', '/ledger/:path*', '/admin/:path*'],
};
