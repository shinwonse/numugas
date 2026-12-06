import { toKstDateKey, toKstTime, WEEKDAY_LABELS } from '@/lib/calendar-utils';
import { itemColors, itemLabel, RESULT_STYLES } from '@/lib/calendar-styles';
import { cn } from '@/lib/cn';
import type { CalendarItem } from '@/types/calendar';
import Link from 'next/link';

/** "2026-11-03" → 화요일 인덱스 (KST 날짜 키라 UTC로 계산해도 요일이 같다) */
function weekdayOf(dateKey: string) {
  return new Date(`${dateKey}T00:00:00Z`).getUTCDay();
}

function timeLabel(item: CalendarItem) {
  if (item.kind === 'event' && item.allDay) return '종일';
  return toKstTime(item.startsAt);
}

/**
 * 모바일용 월간 일정 목록. 달력 칸이 좁아 잘리는 제목·결과·점수를 한 줄씩 온전히 보여준다.
 */
export function CalendarAgenda({ items, todayKey }: { items: CalendarItem[]; todayKey: string | null }) {
  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-10 text-center text-sm text-white/50">
        이 달에는 일정이 없습니다.
      </p>
    );
  }

  const sorted = [...items].sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  return (
    <ol className="divide-y divide-white/[0.06] overflow-hidden rounded-lg border border-white/10 bg-white/[0.03] backdrop-blur-xl">
      {sorted.map((item, i) => {
        const dateKey = toKstDateKey(item.startsAt);
        const weekday = weekdayOf(dateKey);
        const isPast = todayKey !== null && dateKey < todayKey;
        return (
          <li
            key={item.id}
            style={{ animation: `row-in 0.35s ease-out ${String(Math.min(i, 12) * 0.03)}s both` }}
          >
            <Link
              href={`/calendar/event/${item.id}`}
              scroll={false}
              className={cn(
                'flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.04]',
                isPast && 'opacity-60',
              )}
            >
              <span className="w-11 shrink-0 text-center">
                <span className="block text-lg font-black leading-none tabular-nums">
                  {Number(dateKey.slice(8))}
                </span>
                <span
                  className={cn(
                    'mt-1 block text-[11px]',
                    weekday === 0 ? 'text-rose-400' : weekday === 6 ? 'text-sky-400' : 'text-white/45',
                  )}
                >
                  {WEEKDAY_LABELS[weekday]}
                </span>
              </span>
              <span className={cn('h-8 w-[3px] shrink-0', itemColors(item).dot)} aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-white">{item.title}</span>
                <span className="mt-0.5 block truncate text-xs text-white/50">
                  {itemLabel(item)} · {timeLabel(item)}
                  {item.location && ` · ${item.location}`}
                </span>
              </span>
              {item.kind === 'game' && item.result && (
                <span className="flex shrink-0 items-center gap-2">
                  {item.score && (
                    <span className="text-sm font-bold tabular-nums text-white/80">
                      {/* 시각(16:30)과 헷갈리지 않게 콜론 대신 대시 */}
                      {item.score.ours} - {item.score.theirs}
                    </span>
                  )}
                  <span
                    className={cn(
                      'flex h-6 w-6 items-center justify-center rounded-sm border text-xs font-bold',
                      RESULT_STYLES[item.result],
                    )}
                  >
                    {item.result}
                  </span>
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
