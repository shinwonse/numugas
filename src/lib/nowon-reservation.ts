// 서버 전용 — 노원구 통합예약시스템에서 야구장 빈 시간을 읽어 온다.
// 예약 사이트 달력이 쓰는 조회용 엔드포인트는 로그인 없이 응답하므로 계정 정보를 쓰지 않는다.
// (예약 신청·결제는 사이트에서 대표자 계정으로 직접 한다)
import { unstable_cache } from 'next/cache';
import {
  type FieldDayStatus,
  formatHour,
  NOWON_FIELDS,
  NOWON_RESERVATION_ORIGIN,
  parseDayStatus,
  slotRanges,
} from '@/lib/nowon-fields';

const TIMEOUT_MS = 8000;
/** 예약이 몰리는 19일에도 크게 어긋나지 않도록 1분만 캐시 */
const REVALIDATE_SECONDS = 60;

export interface FieldSlot {
  start: number;
  end: number;
  booked: boolean;
}

export interface FieldFees {
  weekday: number;
  night: number;
  weekend: number;
}

export interface FieldDay {
  cseq: number;
  status: FieldDayStatus;
  /** 예약 사이트가 날짜를 막으며 내려준 안내 */
  message: string | null;
  slots: FieldSlot[];
  fees: FieldFees;
  /** 조회 시각 (ISO) */
  fetchedAt: string;
}

async function post<T>(path: string, body: Record<string, string>): Promise<T> {
  const res = await fetch(`${NOWON_RESERVATION_ORIGIN}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: new URLSearchParams(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`예약 사이트 응답 오류 (${String(res.status)})`);
  return (await res.json()) as T;
}

/** 숫자 필드가 문자열로 오는 경우가 있어 둘 다 받는다 (예: line "8.0000") */
type NumberLike = number | string;

interface TimePickResponse {
  msg?: string;
  line?: NumberLike;
  useBeginHour?: NumberLike;
  hourUnit?: NumberLike;
  feeNormal?: NumberLike;
  feeNight?: NumberLike;
  feeHoilday?: NumberLike;
}

async function fetchFieldDay(cseq: number, date: string): Promise<FieldDay> {
  const [state, info] = await Promise.all([
    post<{ po_ret?: string }>('/sports/day_reserve_state', { cseq: String(cseq), date }),
    post<TimePickResponse>('/sports/reserve_time_pick', { pickDate: date, cate2: String(cseq) }),
  ]);

  const fees: FieldFees = {
    weekday: Number(info.feeNormal ?? 0),
    night: Number(info.feeNight ?? 0),
    weekend: Number(info.feeHoilday ?? 0),
  };
  const fetchedAt = new Date().toISOString();

  if (info.msg) {
    return { cseq, status: 'unavailable', message: info.msg, slots: [], fees, fetchedAt };
  }

  const status = parseDayStatus(state.po_ret);
  const ranges = slotRanges(
    Number(info.useBeginHour ?? 0),
    Number(info.hourUnit ?? 0),
    Math.trunc(Number(info.line ?? 0)),
  );
  if (status !== 'open' || ranges.length === 0) {
    return {
      cseq,
      status: status === 'open' ? 'unavailable' : status,
      message: null,
      slots: [],
      fees,
      fetchedAt,
    };
  }

  // 사이트 화면과 같은 방식: 시간대마다 예약 여부를 묻는다 (0이면 비어 있음)
  const slots = await Promise.all(
    ranges.map(async ({ start, end }) => {
      const { result } = await post<{ result?: NumberLike }>('/sports/time_reserve_chk', {
        pickDate: date,
        startTime: formatHour(start),
        cseq: String(cseq),
      });
      return { start, end, booked: Number(result) !== 0 };
    }),
  );

  return { cseq, status, message: null, slots, fees, fetchedAt };
}

/** 실패는 던져서 캐시하지 않는다 (unstable_cache는 throw한 결과를 저장하지 않음) */
const getFieldDay = unstable_cache(fetchFieldDay, ['nowon-field-day'], {
  revalidate: REVALIDATE_SECONDS,
});

const getHoliday = unstable_cache(
  async (date: string) => {
    const { result } = await post<{ result?: NumberLike }>('/sports/checkHoliday', { useDate: date });
    return Number(result) === 1;
  },
  ['nowon-holiday'],
  { revalidate: 60 * 60 * 24 },
);

export type FieldDayResult =
  | { ok: true; day: FieldDay }
  | { ok: false; cseq: number; error: string };

/** 한 날짜의 세 구장 빈 시간. 구장 하나가 실패해도 나머지는 보여준다. */
export async function getFieldsForDate(
  date: string,
): Promise<{ holiday: boolean; fields: FieldDayResult[] }> {
  const [holiday, results] = await Promise.all([
    // 공휴일 표시는 부가 정보라 실패하면 평일로 둔다
    getHoliday(date).catch(() => false),
    Promise.allSettled(NOWON_FIELDS.map(async (field) => getFieldDay(field.cseq, date))),
  ]);

  return {
    holiday,
    fields: results.map((result, i) => {
      if (result.status === 'fulfilled') return { ok: true, day: result.value };
      console.error('[nowon-reservation]', NOWON_FIELDS[i].name, date, result.reason);
      return { ok: false, cseq: NOWON_FIELDS[i].cseq, error: '예약 사이트에서 불러오지 못했습니다.' };
    }),
  };
}
