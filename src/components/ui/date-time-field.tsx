'use client';

import { cn } from '@/lib/cn';
import { lazy, Suspense, useSyncExternalStore } from 'react';

const DesktopPicker = lazy(async () => import('./desktop-picker'));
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
  type: 'date' | 'time' | 'datetime-local';
  name?: string;
  value: string;
  onValueChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export function DateTimeField(props: DateTimeFieldProps) {
  const isDesktop = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(desktop).matches,
    () => false,
  );
  const { onValueChange, className, ...inputProps } = props;

  function changeValue(event: React.ChangeEvent<HTMLInputElement>) {
    onValueChange(event.currentTarget.value);
  }

  const native = (
    <input
      {...inputProps}
      onChange={changeValue}
      className={cn(
        'h-10 w-full min-w-0 rounded-md border px-3 text-sm [color-scheme:dark]',
        className,
      )}
    />
  );

  return isDesktop ? (
    <Suspense fallback={native}>
      <DesktopPicker {...props} />
    </Suspense>
  ) : (
    native
  );
}
