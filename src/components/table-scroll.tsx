'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';

// 터치와 트랙패드는 브라우저의 스크롤을 그대로 쓰고, 마우스로도 표를 끌 수 있게 한다.
export function TableScroll({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const start = useRef<{ x: number; left: number } | null>(null);

  function begin(event: PointerEvent<HTMLDivElement>) {
    const el = event.currentTarget;
    if (
      event.pointerType !== 'mouse' ||
      event.button !== 0 ||
      el.scrollWidth <= el.clientWidth ||
      event.clientY >= el.getBoundingClientRect().top + el.clientHeight
    ) {
      return;
    }
    start.current = { x: event.clientX, left: el.scrollLeft };
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    if (!start.current || event.pointerType !== 'mouse') return;
    if (!(event.buttons & 1)) {
      start.current = null;
      return;
    }
    const el = event.currentTarget;
    const delta = event.clientX - start.current.x;
    // 클릭은 정렬 버튼이나 선수 링크에 보내고, 드래그만 스크롤 영역이 받는다.
    if (!el.hasPointerCapture(event.pointerId)) {
      if (Math.abs(delta) < 5) return;
      el.setPointerCapture(event.pointerId);
    }
    el.scrollLeft = start.current.left - delta;
  }

  function end() {
    start.current = null;
  }

  return (
    <div
      role="region"
      aria-label={label}
      className="relative w-full overflow-x-auto overscroll-x-contain"
      onPointerDown={begin}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      {children}
    </div>
  );
}
