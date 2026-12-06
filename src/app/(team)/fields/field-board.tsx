import { Skeleton } from '@/components/ui/skeleton';
import { toKstTime, WEEKDAY_LABELS } from '@/lib/calendar-utils';
import { cn } from '@/lib/cn';
import {
  formatHour,
  isPastSameDayCutoff,
  type KstClock,
  NOWON_FIELDS,
  type NowonField,
  reserveUrl,
  weekdayOf,
} from '@/lib/nowon-fields';
import { type FieldDayResult, type FieldFees, getFieldsForDate } from '@/lib/nowon-reservation';
import { ExternalLink } from 'lucide-react';

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** 고른 날짜의 세 구장 시간표 */
export async function FieldBoard({ date, clock }: { date: string; clock: KstClock }) {
  const { holiday, fields } = await getFieldsForDate(date);
  const weekday = weekdayOf(date);
  const weekend = weekday === 0 || weekday === 6 || holiday;
  // 캐시된 구장 중 가장 오래된 조회 시각을 기준으로 보여준다
  const fetchedAt = fields
    .flatMap((f) => (f.ok ? [f.day.fetchedAt] : []))
    .sort()[0];

  return (
    <section aria-labelledby="field-board-title" className="mt-6">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h2 id="field-board-title" className="text-xl font-bold">
          {Number(date.slice(5, 7))}월 {Number(date.slice(8))}일 {WEEKDAY_LABELS[weekday]}요일
          {holiday && <span className="ml-2 text-sm font-semibold text-rose-400">공휴일</span>}
        </h2>
        {fetchedAt && (
          <p className="shrink-0 text-xs tabular-nums text-white/40">{toKstTime(fetchedAt)} 기준</p>
        )}
      </div>
      <ul className="grid gap-3 md:grid-cols-3">
        {NOWON_FIELDS.map((field, i) => (
          <FieldCard
            key={field.cseq}
            field={field}
            result={fields[i]}
            date={date}
            clock={clock}
            weekend={weekend}
          />
        ))}
      </ul>
    </section>
  );
}

function FieldCard({
  field,
  result,
  date,
  clock,
  weekend,
}: {
  field: NowonField;
  result: FieldDayResult;
  date: string;
  clock: KstClock;
  weekend: boolean;
}) {
  const day = result.ok ? result.day : null;
  const slots = (day?.slots ?? []).map((slot) => ({
    ...slot,
    cutoff: !slot.booked && isPastSameDayCutoff(date, slot.start, clock),
  }));
  const freeCount = slots.filter((s) => !s.booked && !s.cutoff).length;

  let emptyMessage: string | null = null;
  if (!result.ok) emptyMessage = result.error;
  else if (day?.status === 'closed') emptyMessage = '휴관일입니다.';
  else if (day?.status === 'full') emptyMessage = '모든 시간대가 예약됐습니다.';
  else if (day?.status === 'unavailable') emptyMessage = day.message ?? '이 날짜는 예약을 받지 않습니다.';

  return (
    <li className="flex flex-col rounded-lg border border-white/10 bg-white/[0.03] backdrop-blur-xl">
      <div className="px-4 pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-lg font-bold">{field.name}</h3>
          <p className="text-sm text-white/60">
            {day?.status === 'open' ? (
              freeCount > 0 ? (
                <>
                  빈 시간 <strong className="font-bold tabular-nums text-red-400">{freeCount}</strong>
                </>
              ) : (
                '빈 시간 없음'
              )
            ) : day?.status === 'closed' ? (
              '휴관'
            ) : null}
          </p>
        </div>
        <p className="mt-0.5 text-xs text-white/45">{field.note}</p>
      </div>

      {emptyMessage ? (
        <p className="flex-1 px-4 py-8 text-center text-sm text-white/45">{emptyMessage}</p>
      ) : (
        <ul className="grid flex-1 grid-cols-2 content-start gap-1.5 p-4">
          {slots.map((slot) => {
            const free = !slot.booked && !slot.cutoff;
            return (
              <li
                key={slot.start}
                className={cn(
                  'flex items-center justify-between rounded-sm border px-2.5 py-2 text-sm',
                  free
                    ? 'border-red-500/50 bg-red-500/10 text-white'
                    : 'border-white/[0.06] text-white/30',
                )}
              >
                <span className="tabular-nums">
                  {formatHour(slot.start)}–{formatHour(slot.end)}
                </span>
                <span className={cn('text-xs', free ? 'font-semibold text-red-300' : '')}>
                  {free ? '가능' : slot.booked ? '예약됨' : '마감'}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] px-4 py-3">
        <p className="min-w-0 text-xs leading-relaxed text-white/50">
          {day?.status === 'open' && feeLabel(day.fees, weekend, field.lightingFee)}
        </p>
        <a
          href={reserveUrl(field.cseq)}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            'inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md px-3 text-xs font-semibold transition-colors duration-200',
            freeCount > 0
              ? 'bg-red-500 text-white hover:bg-red-400'
              : 'bg-white/[0.06] text-white/70 hover:bg-white/10 hover:text-white',
          )}
        >
          예약 페이지
          <ExternalLink aria-hidden className="h-3.5 w-3.5" />
          <span className="sr-only">(새 창)</span>
        </a>
      </div>
    </li>
  );
}

/** 고른 날짜에 적용되는 2시간 사용료 */
function feeLabel(fees: FieldFees, weekend: boolean, lightingFee: boolean) {
  const base = weekend
    ? `주말·공휴일 ${won(fees.weekend)}`
    : fees.night && fees.night !== fees.weekday
      ? `평일 ${won(fees.weekday)} · 18시 이후 ${won(fees.night)}`
      : `평일 ${won(fees.weekday)}`;
  return lightingFee ? `${base} · 조명료 별도` : base;
}

export function FieldBoardSkeleton() {
  return (
    <div className="mt-6" aria-busy="true" aria-label="빈 시간을 불러오는 중">
      <Skeleton className="mb-3 h-7 w-44 bg-white/10" />
      <div className="grid gap-3 md:grid-cols-3">
        {NOWON_FIELDS.map((field) => (
          <div key={field.cseq} className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
            <Skeleton className="h-6 w-20 bg-white/10" />
            <Skeleton className="mt-2 h-3 w-32 bg-white/5" />
            <div className="mt-4 grid grid-cols-2 gap-1.5">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-9 rounded-sm bg-white/5" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
