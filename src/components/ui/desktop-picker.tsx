'use client';

import { todayKstKey, WEEKDAY_LABELS } from '@/lib/calendar-utils';
import { cn } from '@/lib/cn';
import * as Popover from '@radix-ui/react-popover';
import { CalendarDays, ChevronDown, Clock3 } from 'lucide-react';
import { useRef, useState } from 'react';
import { DayPicker } from 'react-day-picker';
import { ko } from 'react-day-picker/locale';
import type { DateTimeFieldProps } from './date-time-field';

const pad = (n: number) => String(n).padStart(2, '0');
const hours = Array.from({ length: 24 }, (_, i) => pad(i));
const minutes = Array.from({ length: 12 }, (_, i) => pad(i * 5));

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

const labels = {
  date: '날짜 선택',
  time: '시간 선택',
  'datetime-local': '날짜와 시간 선택',
};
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

function TimePart({
  unit,
  value,
  onChange,
  apply,
  next,
  ref,
}: {
  unit: '시' | '분';
  value: string;
  onChange: (part: string) => void;
  ref?: React.RefObject<HTMLInputElement | null>;
  apply: () => void;
  next?: React.RefObject<HTMLInputElement | null>;
}) {
  const max = unit === '시' ? 23 : 59;
  function typePart(event: React.ChangeEvent<HTMLInputElement>) {
    const raw = event.currentTarget.value;
    if (!/^\d{0,2}$/.test(raw)) return;
    onChange(raw);
    if (raw.length === 2 && Number(raw) <= max) next?.current?.select();
  }
  function normalize(event: React.FocusEvent<HTMLInputElement>) {
    const raw = event.currentTarget.value;
    if (raw.length === 1) onChange(pad(Number(raw)));
  }
  function select(event: React.FocusEvent<HTMLInputElement>) {
    event.currentTarget.select();
  }
  function step(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault();
      apply();
      return;
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const delta = event.key === 'ArrowUp' ? 1 : -1;
    onChange(pad((Number(value) + delta + max + 1) % (max + 1)));
  }
  return (
    <input
      ref={ref}
      aria-label={unit}
      aria-invalid={Number(value) > max}
      inputMode="numeric"
      maxLength={2}
      placeholder="--"
      value={value}
      onChange={typePart}
      onBlur={normalize}
      onFocus={select}
      onKeyDown={step}
      className="h-9 w-14 rounded-lg border border-white/10 bg-white/5 text-center text-lg font-semibold selection:bg-red-400/30 focus:border-red-400 focus-visible:outline-none aria-invalid:text-red-300"
    />
  );
}

function Options({
  unit,
  value,
  choose,
}: {
  unit: '시' | '분';
  value: string;
  choose: (part: string) => void;
}) {
  const options = unit === '시' ? hours : minutes;
  return (
    <fieldset className="mt-3 [@media(max-height:850px)]:mt-1.5">
      <legend className="mb-1 text-xs font-medium text-zinc-400">{unit}</legend>
      <div className="grid grid-cols-6 gap-1 [@media(max-height:850px)]:gap-y-0.5">
        {options.map((part) => {
          function select() {
            choose(part);
          }
          return (
            <button
              key={part}
              type="button"
              aria-label={part + unit}
              aria-pressed={value !== '' && Number(value) === Number(part)}
              onClick={select}
              className="h-8 [@media(max-height:850px)]:h-7 rounded-lg text-sm hover:bg-white/10 aria-pressed:bg-red-600 aria-pressed:font-bold"
            >
              {part}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function PickerPanel({
  type,
  value,
  required,
  commit,
}: Pick<DateTimeFieldProps, 'type' | 'value' | 'required'> & {
  commit: (value: string) => void;
}) {
  const hasDate = type !== 'time';
  const hasTime = type !== 'date';
  const today = todayKstKey();
  const [day, setDay] = useState(hasDate ? value.slice(0, 10) : '');
  const [month, setMonth] = useState(() => new Date((day || today) + 'T12:00'));
  const time = type === 'time' ? value : value.slice(11);
  const [hour, setHour] = useState(time.slice(0, 2));
  const [minute, setMinute] = useState(time.slice(3, 5) || '00');
  const minuteField = useRef<HTMLInputElement>(null);
  const invalid = Number(hour) > 23 || Number(minute) > 59;
  const ready = (!hasDate || !!day) && hour !== '' && minute !== '' && !invalid;

  function clear() {
    commit('');
  }
  function chooseDate(date: Date) {
    if (!hasTime) commit(dateKey(date));
    else setDay(dateKey(date));
  }
  function chooseToday() {
    const now = new Date(today + 'T12:00');
    setMonth(now);
    chooseDate(now);
  }
  function apply() {
    if (ready)
      commit(
        (hasDate ? day + 'T' : '') +
          pad(Number(hour)) +
          ':' +
          pad(Number(minute)),
      );
  }

  return (
    <>
      <div className="flex divide-x divide-white/10 [@media(max-height:850px)]:[&>div]:py-2">
        {hasDate && (
          <div className="p-4">
            <DayPicker
              mode="single"
              required
              locale={ko}
              month={month}
              onMonthChange={setMonth}
              today={new Date(today + 'T12:00')}
              selected={day ? new Date(day + 'T12:00') : undefined}
              onSelect={chooseDate}
              classNames={dayClasses}
              showOutsideDays
              fixedWeeks
            />
          </div>
        )}
        {hasTime && (
          <div className="w-[298px] p-4">
            <div className="flex items-center justify-center gap-2">
              <TimePart
                apply={apply}
                unit="시"
                value={hour}
                onChange={setHour}
                next={minuteField}
              />
              <span className="text-lg font-semibold text-zinc-400">:</span>
              <TimePart
                apply={apply}
                unit="분"
                value={minute}
                onChange={setMinute}
                ref={minuteField}
              />
            </div>
            {invalid && (
              <p role="alert" className="mt-2 text-center text-xs text-red-300">
                시는 00~23, 분은 00~59로 입력해 주세요.
              </p>
            )}
            <Options unit="시" value={hour} choose={setHour} />
            <Options unit="분" value={minute} choose={setMinute} />
          </div>
        )}
      </div>
      <div className="sticky bottom-0 flex items-center gap-2 border-t border-white/10 bg-[#17171c] px-4 py-2">
        {!required && (
          <button
            type="button"
            onClick={clear}
            className="py-1.5 text-zinc-400 hover:text-white"
          >
            지우기
          </button>
        )}
        <div className="flex-1" />
        {hasDate && (
          <button
            type="button"
            onClick={chooseToday}
            className="rounded-md px-3 py-1.5 font-medium text-red-400 hover:bg-red-400/10"
          >
            오늘
          </button>
        )}
        {hasTime && (
          <button
            type="button"
            onClick={apply}
            disabled={!ready}
            className="rounded-md bg-red-600 px-5 py-1.5 font-semibold hover:bg-red-500 disabled:opacity-40"
          >
            적용
          </button>
        )}
      </div>
    </>
  );
}

function focusSelection(event: Event) {
  if (!(event.target instanceof HTMLElement)) return;
  const target = event.target.querySelector<HTMLElement>(
    'button[tabindex="0"], input',
  );
  if (target) {
    event.preventDefault();
    target.focus({ preventScroll: true });
  }
}

export default function DesktopPicker({
  id,
  type,
  name,
  value,
  required,
  disabled,
  className,
  onValueChange,
}: DateTimeFieldProps) {
  const [open, setOpen] = useState(false);
  const Icon = type === 'time' ? Clock3 : CalendarDays;
  const label =
    type === 'time'
      ? value
      : value &&
        formatDate(value.slice(0, 10)) +
          (type === 'datetime-local' ? '  ' + value.slice(11, 16) : '');
  function commit(next: string) {
    onValueChange(next);
    setOpen(false);
  }
  return (
    <Popover.Root modal open={open && !disabled} onOpenChange={setOpen}>
      {name && (
        <input type="hidden" name={name} value={value} disabled={disabled} />
      )}
      <Popover.Trigger
        id={id}
        disabled={disabled}
        className={cn(
          'flex h-[42px] w-full items-center gap-2 rounded-md border px-3 text-left text-sm tabular-nums',
          className,
          'cursor-pointer transition-colors hover:border-white/25 disabled:cursor-not-allowed data-[state=open]:border-red-400/70',
        )}
      >
        <Icon aria-hidden size={16} className="shrink-0 text-zinc-400" />
        <span className={cn('whitespace-nowrap', !value && 'text-zinc-400')}>
          {label || labels[type]}
        </span>
        <ChevronDown
          aria-hidden
          size={14}
          className="ml-auto shrink-0 text-zinc-500"
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          aria-label={labels[type]}
          onOpenAutoFocus={focusSelection}
          className="z-[70] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto scroll-pb-14 overscroll-contain rounded-2xl border border-white/15 bg-[#17171c] text-sm tabular-nums text-white shadow-2xl outline-none [&_button]:cursor-pointer [&_:focus-visible]:outline-red-400 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
        >
          <PickerPanel
            type={type}
            value={value}
            required={required}
            commit={commit}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
