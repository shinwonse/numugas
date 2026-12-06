'use client';

import { cn } from '@/lib/cn';
import { TEAM_HISTORY } from '@/data/history';
import { useIntersectionObserver } from '@/hooks/use-intersection-observer';
import { useEffect, useRef } from 'react';

function TimelineYear({
  item,
  yearIndex,
}: {
  item: (typeof TEAM_HISTORY)[number];
  yearIndex: number;
}) {
  const isLeft = yearIndex % 2 === 0;
  const { ref, isInView } = useIntersectionObserver({
    threshold: 0,
    rootMargin: '-50px',
  });

  return (
    <div ref={ref as React.RefObject<HTMLDivElement>} className="relative">
      {/* Year marker */}
      <div
        className="relative mb-8"
        style={{
          opacity: isInView ? 1 : 0,
          transform: isInView ? 'scale(1)' : 'scale(0.5)',
          transition: 'opacity 0.5s, transform 0.5s',
        }}
      >
        <div
          className={cn(
            'absolute left-6 md:left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2',
            'z-10 w-4 h-4 rounded-full',
            'border-2 border-red-500 transition-[background-color,box-shadow] duration-500',
            // 스크롤해서 지나온 해는 붉게 채워진다
            isInView ? 'bg-red-500 shadow-[0_0_20px_rgba(239,68,68,0.6)]' : 'bg-black',
          )}
        />
        <div
          className={cn(
            'pl-14 md:pl-[calc(50%+1.5rem)]',
            'text-4xl md:text-5xl font-black tabular-nums tracking-tight text-white',
          )}
        >
          {item.year}
        </div>
      </div>

      {/* Event cards */}
      <div className="space-y-4">
        {item.events.map((event, eventIndex) => (
          <div key={`${item.year}-${eventIndex}`} className="relative">
            <div
              className={cn(
                'absolute left-6 md:left-1/2 -translate-x-1/2',
                'top-5 w-1.5 h-1.5 rounded-full bg-red-500/60',
              )}
            />
            <div
              className={cn(
                'ml-14 md:ml-0',
                'md:w-[calc(50%-2rem)]',
                isLeft ? 'md:mr-auto md:pr-4' : 'md:ml-auto md:pl-4',
              )}
              style={{
                opacity: isInView ? 1 : 0,
                transform: isInView
                  ? 'translateX(0)'
                  : `translateX(${isLeft ? '-50px' : '50px'})`,
                transition: `opacity 0.6s ease-out ${String(eventIndex * 0.1)}s, transform 0.6s ease-out ${String(eventIndex * 0.1)}s`,
              }}
            >
              <div
                className={cn(
                  'bg-black/40 backdrop-blur-xl',
                  'border border-white/10 rounded-lg',
                  'p-5 md:p-6',
                  'transition-all duration-300',
                  'hover:border-red-500/30 hover:bg-black/50',
                  'hover:shadow-[0_0_30px_rgba(239,68,68,0.1)]',
                )}
              >
                {event.month && (
                  <span className="text-xs font-semibold text-red-400">
                    {event.month}월
                  </span>
                )}
                <h3 className="text-lg font-semibold text-white mt-1">
                  {event.title}
                </h3>
                {event.description && (
                  <p className="text-sm text-gray-400 mt-2 leading-relaxed">
                    {event.description}
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * 화면 가운데가 연혁의 어디까지 내려왔는지(0~1). 상태 대신 스타일을 직접 바꿔
 * 스크롤마다 다시 그리지 않는다.
 */
function useScrollProgress(target: React.RefObject<HTMLDivElement | null>, fill: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = target.current;
    const bar = fill.current;
    if (!el || !bar) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      bar.style.transform = 'scaleY(1)';
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const progress = (window.innerHeight / 2 - rect.top) / rect.height;
      bar.style.transform = `scaleY(${String(Math.min(Math.max(progress, 0), 1))})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [target, fill]);
}

export function HistoryTimeline() {
  const containerRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  useScrollProgress(containerRef, fillRef);

  return (
    <div ref={containerRef} className="relative">
      {/* 바탕 선 + 스크롤한 만큼 위에서부터 붉게 차오르는 선 */}
      <div aria-hidden className="absolute top-0 bottom-0 left-6 w-px bg-white/10 md:left-1/2" />
      <div
        ref={fillRef}
        aria-hidden
        className="absolute top-0 bottom-0 left-6 w-px origin-top bg-red-500 md:left-1/2"
        style={{ transform: 'scaleY(0)' }}
      />

      <div className="space-y-16 md:space-y-20">
        {TEAM_HISTORY.map((item, yearIndex) => (
          <TimelineYear
            key={item.year}
            item={item}
            yearIndex={yearIndex}
          />
        ))}
      </div>
    </div>
  );
}
