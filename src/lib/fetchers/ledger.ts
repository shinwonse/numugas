// 서버 전용: service role로 읽는다. 부르기 전에 팀 쿠키나 관리자 키를 확인할 것
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import type { DuesRow, LedgerData, LedgerEntry } from '@/types/ledger';

type LedgerRecord = Omit<LedgerEntry, 'id' | 'amount'> & {
  id: string | number;
  amount: string | number;
};

/** 회계 장부 전체 (잔액 기준값 + 거래내역 + 회비 현황). RLS로 공개 키 조회는 막혀 있다 */
export async function loadLedger(): Promise<LedgerData> {
  const db = getSupabaseAdmin();
  if (!db) throw new Error('SUPABASE_SERVICE_ROLE_KEY가 설정되지 않았습니다.');

  const [settings, entries, dues] = await Promise.all([
    db.from('ledger_settings').select('opening_balance, opening_date').eq('id', 1).single(),
    db
      .from('ledger_entries')
      .select('id, entry_date, kind, amount, counterparty, memo')
      .order('entry_date')
      .order('id'),
    db
      .from('dues_status')
      .select('year, member_name, quarter, status, sort_order')
      .order('year')
      .order('sort_order')
      .order('quarter'),
  ]);
  if (settings.error) throw settings.error;
  if (entries.error) throw entries.error;
  if (dues.error) throw dues.error;

  return {
    openingBalance: Number(settings.data.opening_balance),
    openingDate: settings.data.opening_date as string,
    // bigint 컬럼은 문자열로 올 수 있어 숫자로 맞춘다
    entries: (entries.data as LedgerRecord[]).map((e) => ({
      ...e,
      id: Number(e.id),
      amount: Number(e.amount),
    })),
    dues: dues.data as DuesRow[],
  };
}
