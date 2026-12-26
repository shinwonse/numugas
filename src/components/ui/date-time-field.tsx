'use client';

import { normalizeTime } from '@/lib/calendar-utils';
import { cn } from '@/lib/cn';
import { Clock3 } from 'lucide-react';
import { lazy, Suspense, useState, useSyncExternalStore } from 'react';

const Picker = lazy(async () => import('./date-picker'));
const desktop = '(min-width: 768px) and (pointer: fine)';

function subscribe(notify: () => void) {
  const media = window.matchMedia(desktop);
  media.addEventListener('change', notify);
  return () => {
    media.removeEventListener('change', notify);
  };
}

export interface DateTimeFieldProps {
  id: string;
  type: 'date' | 'time';
  name?: string;
  value: string;
  onValueChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

function TimeInput({
  type: _type,
  onValueChange,
  className,
  ...input
}: DateTimeFieldProps) {
  const [focused, setFocused] = useState(false);
  const time = normalizeTime(input.value);
  const invalid = !input.disabled && !focused && !!input.value && !time;
  function change(event: React.ChangeEvent<HTMLInputElement>) {
    const raw = event.currentTarget.value;
    if (!/^\d{0,4}$|^\d{1,2}:\d{0,2}$/.test(raw)) return;
    onValueChange(
      /^\d{4}$/.test(raw) ? raw.slice(0, 2) + ':' + raw.slice(2) : raw,
    );
  }
  function focus(event: React.FocusEvent<HTMLInputElement>) {
    setFocused(true);
    event.currentTarget.select();
  }
  function blur() {
    setFocused(false);
    if (time && time !== input.value) onValueChange(time);
  }
  return (
    <div>
      <div className="relative">
        <input
          {...input}
          type="text"
          autoComplete="off"
          inputMode="numeric"
          placeholder="00:00"
          onChange={change}
          onFocus={focus}
          onBlur={blur}
          aria-invalid={invalid}
          aria-describedby={invalid ? input.id + '-error' : undefined}
          className={cn(
            'h-11 w-full min-w-0 rounded-md border px-3 md:h-[42px]',
            className,
            'pl-9 text-base font-medium tabular-nums tracking-wide placeholder:text-zinc-500 aria-invalid:border-red-400 md:text-sm max-[360px]:pl-8',
          )}
        />
        <Clock3
          aria-hidden
          size={16}
          className={cn(
            'pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 max-[360px]:left-2',
            input.disabled && 'opacity-40',
          )}
        />
      </div>
      {invalid && (
        <p id={input.id + '-error'} className="mt-1 text-xs text-red-400">
          00:00~23:59로 입력해 주세요.
        </p>
      )}
    </div>
  );
}

export function DateTimeField(props: DateTimeFieldProps) {
  const isDesktop = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(desktop).matches,
    () => false,
  );

  if (props.type === 'time') return <TimeInput {...props} />;
  return (
    <Suspense
      fallback={
        <button
          type="button"
          disabled
          aria-busy="true"
          className={cn(
            'h-[42px] w-full rounded-md border px-3 text-left text-sm text-zinc-400',
            props.className,
          )}
        >
          {props.value || '불러오는 중…'}
        </button>
      }
    >
      <Picker {...props} mobile={!isDesktop} />
    </Suspense>
  );
}
