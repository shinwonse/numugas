'use server';

import { checkAccess, type AccessRole } from '@/lib/access-guard';
import { loadLedger } from '@/lib/fetchers/ledger';
import { validateLedgerEntry } from '@/lib/ledger-utils';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import {
  DUES_STATUSES,
  type DuesStatus,
  type LedgerData,
  type LedgerEntryInput,
} from '@/types/ledger';

/**
 * 회계 장부는 공개 키로 읽을 수 없도록 RLS로 막혀 있다.
 * 열람은 팀 메뉴 쿠키를 확인한 페이지에서 서버가 읽어 내려주고,
 * 수정은 여기서 관리자 키를 확인한 뒤 service role로 처리한다.
 */
type Result<T> = { ok: true; data: T } | { ok: false; status: 401 | 400 | 500; error: string };

const SCOPE = 'ledger';

async function authorize(
  secret: string,
  need: AccessRole,
): Promise<{ ok: true; role: AccessRole } | { ok: false; status: 401; error: string }> {
  const access = await checkAccess(SCOPE, secret);
  if (!access.ok) return { ok: false, status: 401, error: access.error };
  if (need === 'admin' && access.role !== 'admin') {
    return { ok: false, status: 401, error: '관리자만 수정할 수 있습니다.' };
  }
  return access;
}

async function respond<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, data: await fn() };
  } catch (err) {
    console.error('[ledger]', err);
    return { ok: false, status: 500, error: err instanceof Error ? err.message : '서버 오류' };
  }
}

/** 수정하기 전에 관리자 키 확인 (열람은 팀 메뉴 쿠키로 이미 열려 있다) */
export async function verifyLedgerAdmin(
  secret: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const auth = await authorize(secret, 'admin');
  return auth.ok ? { ok: true } : { ok: false, error: auth.error };
}

export async function saveLedgerEntry(
  secret: string,
  id: number | null,
  input: LedgerEntryInput,
): Promise<Result<LedgerData>> {
  const auth = await authorize(secret, 'admin');
  if (!auth.ok) return auth;
  const parsed = validateLedgerEntry(input);
  if ('error' in parsed) return { ok: false, status: 400, error: parsed.error };

  return respond(async () => {
    const db = getSupabaseAdmin();
    if (!db) throw new Error('SUPABASE_SERVICE_ROLE_KEY가 설정되지 않았습니다.');
    const { error } = id
      ? await db
          .from('ledger_entries')
          .update({ ...parsed.value, updated_at: new Date().toISOString() })
          .eq('id', id)
      : await db.from('ledger_entries').insert(parsed.value);
    if (error) throw error;
    return loadLedger();
  });
}

export async function deleteLedgerEntry(
  secret: string,
  id: number,
): Promise<Result<LedgerData>> {
  const auth = await authorize(secret, 'admin');
  if (!auth.ok) return auth;
  return respond(async () => {
    const db = getSupabaseAdmin();
    if (!db) throw new Error('SUPABASE_SERVICE_ROLE_KEY가 설정되지 않았습니다.');
    const { error } = await db.from('ledger_entries').delete().eq('id', id);
    if (error) throw error;
    return loadLedger();
  });
}

export async function setDuesStatus(
  secret: string,
  year: number,
  memberName: string,
  quarter: number,
  status: DuesStatus,
): Promise<Result<LedgerData>> {
  const auth = await authorize(secret, 'admin');
  if (!auth.ok) return auth;
  if (!DUES_STATUSES.includes(status) || quarter < 1 || quarter > 4) {
    return { ok: false, status: 400, error: '잘못된 회비 상태입니다.' };
  }
  return respond(async () => {
    const db = getSupabaseAdmin();
    if (!db) throw new Error('SUPABASE_SERVICE_ROLE_KEY가 설정되지 않았습니다.');
    const { error } = await db
      .from('dues_status')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('year', year)
      .eq('member_name', memberName)
      .eq('quarter', quarter);
    if (error) throw error;
    return loadLedger();
  });
}

/** 해당 연도에 회원 추가 (4분기 모두 미납으로 시작) */
export async function addDuesMember(
  secret: string,
  year: number,
  memberName: string,
): Promise<Result<LedgerData>> {
  const auth = await authorize(secret, 'admin');
  if (!auth.ok) return auth;
  const name = memberName.trim();
  if (!name) return { ok: false, status: 400, error: '이름을 입력하세요.' };

  return respond(async () => {
    const db = getSupabaseAdmin();
    if (!db) throw new Error('SUPABASE_SERVICE_ROLE_KEY가 설정되지 않았습니다.');
    const { data: last } = await db
      .from('dues_status')
      .select('sort_order')
      .eq('year', year)
      .order('sort_order', { ascending: false })
      .limit(1);
    const sortOrder = Number(last?.[0]?.sort_order ?? 0) + 1;
    const { error } = await db.from('dues_status').insert(
      [1, 2, 3, 4].map((quarter) => ({
        year,
        member_name: name,
        quarter,
        status: 'unpaid',
        sort_order: sortOrder,
      })),
    );
    if (error) {
      if (error.code === '23505') throw new Error(`${name}은(는) 이미 ${String(year)}년 명단에 있습니다.`);
      throw error;
    }
    return loadLedger();
  });
}

/** 새 연도 시작: 직전 연도 명단을 복사해 모두 미납으로 시작 */
export async function startDuesYear(
  secret: string,
  year: number,
): Promise<Result<LedgerData>> {
  const auth = await authorize(secret, 'admin');
  if (!auth.ok) return auth;

  return respond(async () => {
    const db = getSupabaseAdmin();
    if (!db) throw new Error('SUPABASE_SERVICE_ROLE_KEY가 설정되지 않았습니다.');
    const { count } = await db
      .from('dues_status')
      .select('year', { count: 'exact', head: true })
      .eq('year', year);
    if ((count ?? 0) > 0) throw new Error(`${String(year)}년 명단이 이미 있습니다.`);

    // 직전 연도 4분기 기준: 휴면 회원은 휴면 유지, 나머지는 미납으로 시작
    const { data: prev, error: prevError } = await db
      .from('dues_status')
      .select('member_name, sort_order, status')
      .eq('year', year - 1)
      .eq('quarter', 4)
      .order('sort_order');
    if (prevError) throw prevError;

    const rows = prev.flatMap((m) =>
      [1, 2, 3, 4].map((quarter) => ({
        year,
        member_name: m.member_name,
        quarter,
        status: m.status === 'dormant' ? 'dormant' : 'unpaid',
        sort_order: m.sort_order,
      })),
    );
    if (rows.length > 0) {
      const { error } = await db.from('dues_status').insert(rows);
      if (error) throw error;
    }
    return loadLedger();
  });
}
