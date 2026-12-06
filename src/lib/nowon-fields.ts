// 노원구 통합예약시스템 야구장 순수 유틸리티 (외부 import 없음 — tests/nowon-fields.test.mjs에서 직접 로드)

export const NOWON_RESERVATION_ORIGIN = 'https://reservation.nowonsc.kr';

export interface NowonField {
  /** 예약 사이트의 구장 번호 (URL의 cate2, API의 cseq) */
  cseq: number;
  name: string;
  /** 구장을 고를 때 참고할 시설 정보 */
  note: string;
  /** 조명 사용료가 따로 붙는 구장 */
  lightingFee: boolean;
}

/** 예약 사이트 야구장 목록과 같은 순서 */
export const NOWON_FIELDS: readonly NowonField[] = [
  { cseq: 105, name: '불암산', note: '중앙 75m · 조명탑', lightingFee: true },
  { cseq: 106, name: '육사', note: '조명 없음 · 일조시간에 따라 운영', lightingFee: false },
  { cseq: 116, name: '수락산', note: '조명탑 · 관중석', lightingFee: true },
];

/** 구장별 예약 신청 페이지 (로그인 필요) */
export function reserveUrl(cseq: number): string {
  return `${NOWON_RESERVATION_ORIGIN}/sports/reserve_date?cate1=8&cate2=${String(cseq)}`;
}

/** 다음 달 신청이 열리는 날 */
export const NEXT_MONTH_OPEN_DAY = 19;
/** 당일 예약은 지금부터 이 시간 뒤에 시작하는 시간대만 가능하다 */
export const SAME_DAY_LEAD_HOURS = 4;
/** 이 시각(시) 이후에는 당일 예약을 받지 않는다 */
export const SAME_DAY_CLOSE_HOUR = 18;

export interface KstClock {
  /** "2026-12-06" */
  dateKey: string;
  hour: number;
}

export function kstClock(now: Date): KstClock {
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return { dateKey: kst.toISOString().slice(0, 10), hour: kst.getUTCHours() };
}

function addDays(dateKey: string, days: number): string {
  const date = new Date(`${dateKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function lastDayOfMonth(year: number, month: number): string {
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

/**
 * 지금 신청할 수 있는 날짜 목록.
 * 이번 달 남은 날 + (19일부터는) 다음 달 전체. 18시가 지나면 오늘은 뺀다.
 */
export function bookableDates(clock: KstClock): string[] {
  const year = Number(clock.dateKey.slice(0, 4));
  const month = Number(clock.dateKey.slice(5, 7));
  const day = Number(clock.dateKey.slice(8, 10));

  const end = day >= NEXT_MONTH_OPEN_DAY ? lastDayOfMonth(year, month + 1) : lastDayOfMonth(year, month);
  const start = clock.hour >= SAME_DAY_CLOSE_HOUR ? addDays(clock.dateKey, 1) : clock.dateKey;

  const dates: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) dates.push(d);
  return dates;
}

/** "2026-12-12" → 요일 인덱스 (일요일 0) */
export function weekdayOf(dateKey: string): number {
  return new Date(`${dateKey}T00:00:00Z`).getUTCDay();
}

/** 처음 열었을 때 보여줄 날짜: 가장 가까운 토·일, 없으면 첫 날짜 */
export function defaultDate(dates: readonly string[]): string | null {
  return dates.find((d) => weekdayOf(d) === 0 || weekdayOf(d) === 6) ?? (dates.length > 0 ? dates[0] : null);
}

/** 예약 사이트 시간표(시작 시각·단위·칸 수)를 시간대 목록으로 */
export function slotRanges(beginHour: number, hourUnit: number, count: number): { start: number; end: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const start = beginHour + i * hourUnit;
    return { start, end: start + hourUnit };
  });
}

/** 당일 예약 마감으로 신청할 수 없는 시간대인지 */
export function isPastSameDayCutoff(dateKey: string, start: number, clock: KstClock): boolean {
  return dateKey === clock.dateKey && start < clock.hour + SAME_DAY_LEAD_HOURS;
}

export type FieldDayStatus = 'open' | 'full' | 'closed' | 'unavailable';

/** day_reserve_state 응답(po_ret) → 날짜 상태 */
export function parseDayStatus(poRet: unknown): FieldDayStatus {
  switch (String(poRet)) {
    case '0':
      return 'open';
    case '1':
      return 'full';
    case '2':
      return 'closed';
    default:
      return 'unavailable';
  }
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}
