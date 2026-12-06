'use client';

import { WEEKDAY_LABELS } from '@/lib/calendar-utils';
import { cn } from '@/lib/cn';
import { weekdayOf } from '@/lib/nowon-fields';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

/** 신청 가능한 날짜를 가로로 늘어놓은 선택 줄. 고른 날짜가 화면 가운데 오도록 스크롤한다. */
export function DateStrip({ dates, selected }: { dates: string[]; selected: string }) {
  const selectedRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [selected]);

  return (
    <nav
      aria-label="날짜 선택"
      className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] sm:-mx-8 sm:px-8 md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden"
    >
      <ol className="flex gap-1.5 pb-1">
        {dates.map((date, i) => {
          const day = Number(date.slice(8));
          const weekday = weekdayOf(date);
          const isSelected = date === selected;
          const showMonth = i === 0 || day === 1;
          return (
            <li key={date} className="flex shrink-0 items-stretch gap-1.5">
              {showMonth && (
                <span className="flex items-center px-1 text-xs font-semibold text-white/40">
                  {Number(date.slice(5, 7))}월
                </span>
              )}
              <Link
                ref={isSelected ? selectedRef : undefined}
                href={`/fields?date=${date}`}
                scroll={false}
                aria-current={isSelected ? 'date' : undefined}
                className={cn(
                  'flex w-12 flex-col items-center gap-1 rounded-md border py-2 transition-colors duration-200',
                  isSelected
                    ? 'border-red-500 bg-red-500 text-white'
                    : 'border-white/10 bg-white/[0.03] backdrop-blur-xl hover:border-white/20 hover:bg-white/[0.06]',
                )}
              >
                <span
                  className={cn(
                    'text-[11px]',
                    isSelected
                      ? 'text-white/80'
                      : weekday === 0
                        ? 'text-rose-400'
                        : weekday === 6
                          ? 'text-sky-400'
                          : 'text-white/45',
                  )}
                >
                  {WEEKDAY_LABELS[weekday]}
                </span>
                <span className="text-lg font-black leading-none tabular-nums">{day}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
