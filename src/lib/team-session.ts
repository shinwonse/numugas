/**
 * 팀 메뉴 접근 쿠키. 팀 비밀번호(또는 관리자 키)를 한 번 맞히면 서명한 토큰을 쿠키로 남기고,
 * proxy와 서버 코드가 그 서명을 확인한다. next/* 를 import하지 않아 proxy에서도 쓸 수 있다.
 *
 * 서명 키는 TEAM_SECRET에 서비스 키를 섞어 만든다.
 * - TEAM_SECRET을 바꾸면 기존 쿠키가 모두 무효가 된다 (다들 새 비밀번호를 다시 입력)
 * - 추측할 수 없는 서비스 키가 섞여 있어, 쿠키를 손에 넣어도 비밀번호를 역산할 수 없다
 */

export const TEAM_SESSION_COOKIE = 'numugas_team';
/** 한 번 입력하면 이 기간 동안 다시 묻지 않는다 */
export const TEAM_SESSION_DAYS = 90;
export const TEAM_SESSION_MAX_AGE = TEAM_SESSION_DAYS * 24 * 60 * 60;

export const TEAM_UNLOCK_PATH = '/team/unlock';
const DEFAULT_NEXT = '/team';

/** 비밀번호로 막는 경로. src/proxy.ts의 matcher, TEAM_ITEMS의 href와 맞춘다 */
export const TEAM_PATHS = ['/team', '/lineup', '/fields', '/ledger', '/admin'] as const;

const encoder = new TextEncoder();

async function signingKey(): Promise<CryptoKey | null> {
  const team = process.env.TEAM_SECRET;
  const pepper = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!team || !pepper) return null;
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(`${team}\n${pepper}`),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

const payloadFor = (exp: string) => encoder.encode(`team.${exp}`);

function toHex(buffer: ArrayBuffer) {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/.test(hex)) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

/** `만료시각(초).서명` 형태의 토큰. 키가 설정되지 않았으면 null */
export async function createTeamToken(now = Date.now()): Promise<string | null> {
  const key = await signingKey();
  if (!key) return null;
  const exp = String(Math.floor(now / 1000) + TEAM_SESSION_MAX_AGE);
  const signature = await crypto.subtle.sign('HMAC', key, payloadFor(exp));
  return `${exp}.${toHex(signature)}`;
}

export async function verifyTeamToken(token: string | undefined, now = Date.now()): Promise<boolean> {
  if (!token) return false;
  const [exp, signature, ...rest] = token.split('.');
  if (!exp || !signature || rest.length > 0 || !/^\d+$/.test(exp)) return false;
  if (Number(exp) * 1000 <= now) return false;
  const bytes = fromHex(signature);
  if (!bytes) return false;
  const key = await signingKey();
  if (!key) return false;
  return crypto.subtle.verify('HMAC', key, bytes, payloadFor(exp));
}

export function isTeamPath(pathname: string) {
  return TEAM_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/** 비밀번호를 맞힌 뒤 돌아갈 주소. 팀 메뉴 안쪽 주소만 허용한다 (외부로 보내는 주소 차단) */
export function safeNextPath(raw: string | null | undefined) {
  if (!raw) return DEFAULT_NEXT;
  try {
    const base = 'http://numugas.local';
    const url = new URL(raw, base);
    if (url.origin !== base) return DEFAULT_NEXT;
    if (!isTeamPath(url.pathname) || url.pathname.startsWith(TEAM_UNLOCK_PATH)) return DEFAULT_NEXT;
    return url.pathname + url.search;
  } catch {
    return DEFAULT_NEXT;
  }
}

export function teamUnlockHref(next: string) {
  return `${TEAM_UNLOCK_PATH}?next=${encodeURIComponent(next)}`;
}
