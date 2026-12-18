'use client';

import { Search, X } from 'lucide-react';
import { useCallback, useRef, type ChangeEvent } from 'react';

export function PlayerSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const change = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      onChange(event.target.value);
    },
    [onChange],
  );
  const clear = useCallback(() => {
    onChange('');
    input.current?.focus();
  }, [onChange]);

  return (
    <div className="relative">
      <Search
        aria-hidden
        size={16}
        className="absolute left-3 top-3.5 text-zinc-400"
      />
      <input
        ref={input}
        aria-label="선수명 또는 등번호 검색"
        type="search"
        value={value}
        onChange={change}
        placeholder="선수명 또는 등번호 검색"
        className="h-11 w-full rounded border border-white/15 bg-white/[.035] pl-9 pr-10 text-base placeholder:text-zinc-400 md:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label="검색어 지우기"
          onClick={clear}
          className="absolute right-0 top-0 grid size-11 place-items-center text-zinc-300 hover:text-white"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
