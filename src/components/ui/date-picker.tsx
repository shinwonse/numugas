'use client';

import { todayKstKey, WEEKDAY_LABELS } from '@/lib/calendar-utils';
import { cn } from '@/lib/cn';
import * as Popover from '@radix-ui/react-popover';
import { CalendarDays, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { ko } from 'react-day-picker/locale';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from './sheet';
import type { DateTimeFieldProps } from './date-time-field';

const pad = (n: number) => String(n).padStart(2, '0');

// 날짜 키는 현지 달력의 연월일 그대로 읽고 쓴다. UTC 변환 시 날짜가 바뀔 수 있다.
function dateKey(date: Date) {
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join('-');
}

function formatDate(day: string) {
  const weekday = WEEKDAY_LABELS[new Date(day + 'T12:00').getDay()];
  return day.replaceAll('-', '. ') + ' (' + weekday + ')';
}

const navButton =
  'grid size-8 place-items-center rounded-lg text-zinc-300 hover:bg-white/10';
const dayClasses = {
  root: 'relative w-[266px]',
  month_caption: 'flex h-9 items-center justify-center font-bold',
  nav: 'absolute inset-x-0 top-0.5 flex justify-between',
  button_previous: navButton,
  button_next: navButton,
  chevron: 'size-4 fill-current',
  month_grid: 'mt-2 w-full table-fixed',
  weekday:
    'h-8 text-xs font-medium text-zinc-400 first:text-red-400 last:text-blue-300',
  day: 'p-0 text-center first:text-red-300 last:text-blue-200',
  day_button:
    'mx-auto my-px grid size-9 [@media(max-height:850px)]:size-7 place-items-center rounded-lg hover:bg-white/10',
  today: '[&>button]:ring-1 [&>button]:ring-inset [&>button]:ring-red-400/70',
  outside: 'opacity-35',
  selected: '[&>button]:bg-red-600 [&>button]:text-white [&>button]:font-bold',
};

const mobileDayClasses = {
  ...dayClasses,
  root: 'relative w-full',
  month_caption: 'flex h-11 items-center justify-center text-base font-bold',
  button_previous: cn(navButton, 'size-11'),
  button_next: cn(navButton, 'size-11'),
  month_grid: 'mt-2 w-full table-fixed [@media(min-height:640px)]:mt-3',
  weekday: dayClasses.weekday + ' [@media(min-height:640px)]:h-10',
  day_button:
    'mx-auto my-px grid h-11 w-full max-w-11 place-items-center rounded-xl text-base active:bg-white/10 [@media(min-height:640px)]:my-1',
};

function CalendarPanel({
  mobile,
  value,
  required,
  commit,
}: {
  mobile: boolean;
  value: string;
  required?: boolean;
  commit: (value: string) => void;
}) {
  const today = todayKstKey();
  function selectDate(date: Date) {
    commit(dateKey(date));
  }
  function clear() {
    commit('');
  }
  function chooseToday() {
    commit(today);
  }
  return (
    <>
      <div
        className={
          mobile
            ? 'min-h-0 overflow-y-auto overscroll-contain px-4 pb-3'
            : 'p-4 [@media(max-height:850px)]:py-2'
        }
      >
        <DayPicker
          mode="single"
          required
          locale={ko}
          defaultMonth={new Date((value || today) + 'T12:00')}
          today={new Date(today + 'T12:00')}
          selected={value ? new Date(value + 'T12:00') : undefined}
          onSelect={selectDate}
          classNames={mobile ? mobileDayClasses : dayClasses}
          showOutsideDays
          fixedWeeks
        />
      </div>
      <div
        className={cn(
          'flex shrink-0 items-center gap-2 border-t border-white/10 px-4',
          mobile
            ? 'py-3 [&>button]:h-11 [&>button]:rounded-xl'
            : 'sticky bottom-0 bg-[#17171c] py-2',
        )}
      >
        {!required && (!mobile || value) && (
          <button
            type="button"
            onClick={clear}
            className="px-2 py-1.5 text-zinc-400 hover:text-white"
          >
            지우기
          </button>
        )}
        {!mobile && <div className="flex-1" />}
        <button
          type="button"
          onClick={chooseToday}
          className={cn(
            'rounded-md px-3 py-1.5 font-medium text-red-400 hover:bg-red-400/10',
            mobile && 'flex-1 bg-white/5',
          )}
        >
          오늘
        </button>
      </div>
    </>
  );
}

function focusSelection(event: Event) {
  if (!(event.target instanceof HTMLElement)) return;
  const target = event.target.querySelector<HTMLElement>(
    'button[tabindex="0"]',
  );
  if (target) {
    event.preventDefault();
    target.focus({ preventScroll: true });
  }
}

function focusSheet(event: Event) {
  if (event.target instanceof HTMLElement) {
    event.preventDefault();
    event.target.focus({ preventScroll: true });
  }
}

export default function DatePicker({
  mobile,
  id,
  name,
  value,
  required,
  disabled,
  className,
  onValueChange,
}: DateTimeFieldProps & { mobile: boolean }) {
  const [open, setOpen] = useState(false);
  function commit(next: string) {
    onValueChange(next);
    setOpen(false);
  }
  const field = (
    <button
      type="button"
      id={id}
      disabled={disabled}
      className={cn(
        'flex h-[42px] w-full min-w-0 items-center gap-2 rounded-md border px-3 text-left text-sm tabular-nums',
        className,
        'cursor-pointer transition-colors hover:border-white/25 disabled:cursor-not-allowed data-[state=open]:border-red-400/70',
        mobile && 'min-h-11 max-[360px]:gap-1 max-[360px]:px-2',
      )}
    >
      <CalendarDays aria-hidden size={16} className="shrink-0 text-zinc-400" />
      <span className={cn('whitespace-nowrap', !value && 'text-zinc-400')}>
        {value ? formatDate(value) : '날짜 선택'}
      </span>
      <ChevronDown
        aria-hidden
        size={14}
        className="ml-auto shrink-0 text-zinc-500"
      />
    </button>
  );
  const input = name && (
    <input type="hidden" name={name} value={value} disabled={disabled} />
  );
  const panel = (
    <CalendarPanel
      value={value}
      mobile={mobile}
      required={required}
      commit={commit}
    />
  );

  if (mobile) {
    return (
      <Sheet open={open && !disabled} onOpenChange={setOpen}>
        {input}
        <SheetTrigger asChild>{field}</SheetTrigger>
        <SheetContent
          side="bottom"
          aria-describedby={undefined}
          onOpenAutoFocus={focusSheet}
          className="z-[70] mx-auto flex max-h-[96dvh] max-w-md flex-col gap-0 overflow-hidden rounded-t-3xl border-white/10 bg-[#17171c] p-0 pb-[env(safe-area-inset-bottom)] text-sm tabular-nums text-white outline-none data-[state=open]:duration-200 data-[state=closed]:duration-150 [&>button]:right-2 [&>button]:top-2 [&>button]:grid [&>button]:size-11 [&>button]:place-items-center [&>button>svg]:size-5"
        >
          <SheetTitle className="flex h-[60px] shrink-0 items-center px-5 text-base">
            날짜 선택
          </SheetTitle>
          {panel}
        </SheetContent>
      </Sheet>
    );
  }
  return (
    <Popover.Root modal open={open && !disabled} onOpenChange={setOpen}>
      {input}
      <Popover.Trigger asChild>{field}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          aria-label="날짜 선택"
          onOpenAutoFocus={focusSelection}
          className="z-[70] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto scroll-pb-14 overscroll-contain rounded-2xl border border-white/15 bg-[#17171c] text-sm tabular-nums text-white shadow-2xl outline-none [&_button]:cursor-pointer [&_:focus-visible]:outline-red-400 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
        >
          {panel}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
