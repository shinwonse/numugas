'use client';

import {
  buildMonthGrid,
  formatMonthParam,
  parseMonthParam,
  shiftMonth,
  toKstDateKey,
  todayKstKey,
  WEEKDAY_LABELS,
} from '@/lib/calendar-utils';
import { itemColors, itemLabel, RESULT_STYLES } from '@/lib/calendar-styles';
import { cn } from '@/lib/cn';
import type { CalendarItem } from '@/types/calendar';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarAgenda } from './calendar-agenda';
import { useCalendarAdmin } from './calendar-admin';

const navButton = cn(
  'flex h-11 w-11 items-center justify-center rounded-sm',
  'bg-white/5 border border-white/10 text-white/70',
  'hover:bg-white/10 hover:text-white transition-colors',
);

const NO_ITEMS: CalendarItem[] = [];

/**
 * 마지막으로 누른 월 이동 방향. 새 달은 key로 다시 마운트되므로 컴포넌트 밖에 두어
 * 새 달력이 어느 쪽에서 밀려 들어올지 알 수 있게 한다.
 */
let lastDirection: -1 | 0 | 1 = 0;

/** 이 달 경기 결과 합계 */
function monthRecord(items: CalendarItem[]) {
  const record = { games: 0, win: 0, lose: 0, draw: 0 };
  for (const item of items) {
    if (item.kind !== 'game') continue;
    record.games += 1;
    if (item.result === '승') record.win += 1;
    else if (item.result === '패') record.lose += 1;
    else if (item.result === '무') record.draw += 1;
  }
  return record;
}

/**
 * 월간 캘린더.
 * - 날짜를 누르면 그 날짜로 일정 추가(관리자 키를 그때 묻는다)
 * - 칸 안의 일정을 누르면 상세(PC 모달 / 모바일 페이지)
 * - 월 이동은 누르는 즉시 새 달의 달력을 그리고, 일정은 서버 응답이 오면 채운다
 */
export function CalendarView({
  year,
  month,
  items,
}: {
  year: number;
  month: number;
  items: CalendarItem[];
}) {
  const admin = useCalendarAdmin();

  // 이동 중인 달. 새 페이지가 도착하면 이 컴포넌트가 key로 새로 마운트되며 초기화된다.
  const [pendingMonth, setPendingMonth] = useState<{
    year: number;
    month: number;
  } | null>(null);
  const shown = pendingMonth ?? { year, month };
  const shownItems = pendingMonth ? NO_ITEMS : items;
  const prev = shiftMonth(shown.year, shown.month, -1);
  const next = shiftMonth(shown.year, shown.month, 1);

  const weeks = useMemo(
    () => buildMonthGrid(shown.year, shown.month),
    [shown.year, shown.month],
  );

  const itemsByDate = useMemo(() => {
    const map = new Map<string, CalendarItem[]>();
    for (const item of shownItems) {
      const key = toKstDateKey(item.startsAt);
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return map;
  }, [shownItems]);

  // ISR HTML과 어긋나지 않도록 '오늘'은 마운트 후에 계산
  const [todayKey, setTodayKey] = useState<string | null>(null);
  useEffect(() => {
    setTodayKey(todayKstKey());
  }, []);

  // 마운트 시점의 방향으로 한 번만 밀려 들어오고, 다음 마운트(첫 진입 등)는 그냥 나타난다
  const [direction] = useState(() => lastDirection);
  useEffect(() => {
    lastDirection = 0;
  }, []);

  const record = monthRecord(shownItems);
  const thisMonth = todayKey
    ? {
        year: Number(todayKey.slice(0, 4)),
        month: Number(todayKey.slice(5, 7)),
      }
    : null;
  const isThisMonth =
    thisMonth !== null &&
    thisMonth.year === shown.year &&
    thisMonth.month === shown.month;

  const changeMonth = useCallback(
    (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      const target = parseMonthParam(event.currentTarget.pathname.split('/').pop());
      if (!target) return;
      const ahead = target.year * 12 + target.month > shown.year * 12 + shown.month;
      lastDirection = ahead ? 1 : -1;
      setPendingMonth(target);
    },
    [shown.year, shown.month],
  );
  const createEvent = (event: React.MouseEvent<HTMLButtonElement>) => {
    admin.openCreate(event.currentTarget.value);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-1">
        <div>
          <h2 className="flex items-center gap-1 whitespace-nowrap text-lg min-[370px]:text-xl font-extrabold tabular-nums md:text-2xl">
            {shown.year}년 {shown.month}월
            {pendingMonth && (
              <Loader2
                className="h-4 w-4 animate-spin text-white/40"
                aria-label="일정을 불러오는 중"
              />
            )}
          </h2>
          {/* 이 달 경기 전적: 결과가 들어온 경기만 승·무·패로 센다 */}
          <p className="mt-0.5 text-xs tabular-nums text-zinc-400 sm:text-sm">
            {!pendingMonth && record.games === 0 && (
              <span>일정 {shownItems.length}건</span>
            )}
            {!pendingMonth && record.games > 0 && (
              <>
                {record.games}경기
                {record.win + record.lose + record.draw > 0 && (
                  <>
                    {' · '}
                    <span className="font-semibold text-red-400">
                      {record.win}승
                    </span>{' '}
                    {record.draw}무 {record.lose}패
                  </>
                )}
              </>
            )}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {thisMonth && !isThisMonth && (
            <Link
              href={`/calendar/${formatMonthParam(thisMonth.year, thisMonth.month)}`}
              scroll={false}
              onClick={changeMonth}
              className="flex h-11 items-center rounded-sm border border-white/10 bg-white/5 px-2 sm:px-4 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              오늘
            </Link>
          )}
          <Link
            href={`/calendar/${formatMonthParam(prev.year, prev.month)}`}
            scroll={false}
            onClick={changeMonth}
            className={navButton}
            aria-label="이전 달"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <Link
            href={`/calendar/${formatMonthParam(next.year, next.month)}`}
            scroll={false}
            onClick={changeMonth}
            className={navButton}
            aria-label="다음 달"
          >
            <ChevronRight className="h-5 w-5" />
          </Link>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(310px,32%)] lg:gap-8">
        <div
          className="overflow-hidden border-y border-white/15"
          style={
            direction === 0
              ? undefined
              : ({
                  '--slide-from': `${String(direction * 32)}px`,
                  animation:
                    'month-slide-in 0.45s cubic-bezier(0.16, 1, 0.3, 1) both',
                } as React.CSSProperties)
          }
        >
          <div className="grid grid-cols-7 border-b border-white/10">
            {WEEKDAY_LABELS.map((day, i) => (
              <div
                key={day}
                className={cn(
                  'py-2 text-center text-xs font-medium',
                  i === 0
                    ? 'text-rose-400'
                    : i === 6
                      ? 'text-sky-400'
                      : 'text-white/50',
                )}
              >
                {day}
              </div>
            ))}
          </div>

          {weeks.map((week, wi) => (
            <div key={wi} className="grid grid-cols-7">
              {week.map((dateKey, di) => {
                if (!dateKey) {
                  return (
                    <div
                      key={`empty-${String(wi)}-${String(di)}`}
                      className="min-h-[52px] md:min-h-24 border-b border-r border-white/5 last:border-r-0"
                    />
                  );
                }
                const dayItems = itemsByDate.get(dateKey) ?? [];
                const isToday = dateKey === todayKey;
                const day = Number(dateKey.slice(8));

                return (
                  <div
                    key={dateKey}
                    className="relative min-h-[52px] md:min-h-24 min-w-0 border-b border-r border-white/5 last:border-r-0"
                  >
                    {/* 일정이 있으면 날짜 부분만 추가 버튼으로 남겨 상세 링크와 분리한다. */}
                    <button
                      type="button"
                      value={dateKey}
                      onClick={createEvent}
                      aria-label={`${String(shown.month)}월 ${String(day)}일에 일정 추가`}
                      className={cn(
                        'absolute inset-x-0 top-0 cursor-pointer transition-colors hover:bg-white/[0.06] focus-visible:bg-white/[0.08] focus-visible:outline-none',
                        dayItems.length ? 'h-7 md:h-9' : 'bottom-0',
                      )}
                    />

                    {/* 칸 위의 내용. 일정 칩만 클릭을 받고 나머지는 아래 버튼으로 통과시킨다 */}
                    <div className="pointer-events-none relative flex flex-col items-stretch gap-0.5 p-0.5 md:p-2">
                      <span
                        className={cn(
                          'mx-auto md:mx-0 flex h-6 w-6 md:h-7 md:w-7 items-center justify-center rounded-full text-xs md:text-sm tabular-nums',
                          di === 0
                            ? 'text-rose-400'
                            : di === 6
                              ? 'text-sky-400'
                              : 'text-white/80',
                          isToday && 'bg-red-600 text-white font-semibold',
                        )}
                      >
                        {day}
                      </span>

                      {dayItems.map((item) => (
                        <Link
                          key={item.id}
                          href={`/calendar/event/${item.id}`}
                          scroll={false}
                          aria-label={
                            dateKey +
                            ' ' +
                            item.title +
                            (item.kind === 'game' && item.result
                              ? ' ' + item.result
                              : '')
                          }
                          title={item.title}
                          className={cn(
                            'pointer-events-auto block rounded-sm text-center md:text-left',
                            'md:px-1.5 py-1.5 text-[11px] md:text-xs font-semibold leading-4',
                            'transition-opacity hover:opacity-80',
                            item.kind === 'game' && item.result
                              ? RESULT_STYLES[item.result]
                              : itemColors(item).chip,
                          )}
                        >
                          {/* 좁은 칸에는 일정 종류나 결과만, 상대와 시간은 목록에 표시 */}
                          <span className="md:hidden">
                            {item.kind === 'game'
                              ? (item.result ?? '경기')
                              : itemLabel(item)}
                          </span>
                          <span className="hidden md:inline">
                            {item.kind === 'game' && item.result
                              ? `${item.result} ${item.opponent}`
                              : item.title}
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        <section
          aria-label="이 달 일정"
          aria-busy={!!pendingMonth}
          className="min-w-0"
        >
          <h3 className="mb-2 text-base font-bold">이달의 일정</h3>
          {!pendingMonth && (
            <CalendarAgenda items={shownItems} todayKey={todayKey} />
          )}
        </section>
      </div>
    </div>
  );
}
