'use client';

import { ClubBrand, SocialLinks } from './club-brand';
import { trackHeader, type HeaderMode } from '@/lib/header-scroll';
import { cn } from '@/lib/cn';
import { getCurrentSeason } from '@/lib/seasons';
import { TEAM_HUB_HREF, TEAM_ITEMS } from '@/lib/team-menu';
import {
  BarChart3,
  CalendarDays,
  Home,
  LayoutGrid,
  type LucideProps,
  Shirt,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useLayoutEffect, type MouseEvent, useState } from 'react';

function Baseball({ size, className, strokeWidth }: LucideProps) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9.75" />
      <path d="M2.7 9.2a9.7 9.7 0 0 1 12.1 12.1M9.2 2.7a9.7 9.7 0 0 0 12.1 12.1" />
    </svg>
  );
}

const NAV_ITEMS = [
  { label: '홈', href: '/', icon: Home, match: ['/'] },
  { label: '소개', href: '/about', icon: Baseball, match: ['/about'] },
  {
    label: '기록',
    href: '/stats/batter/' + getCurrentSeason(),
    icon: BarChart3,
    match: ['/stats'],
  },
  { label: '선수단', href: '/players', icon: Shirt, match: ['/players'] },
  {
    label: '일정',
    href: '/calendar',
    icon: CalendarDays,
    match: ['/calendar'],
  },
  {
    label: '팀',
    href: TEAM_HUB_HREF,
    icon: LayoutGrid,
    match: [TEAM_HUB_HREF, ...TEAM_ITEMS.map((item) => item.href)],
  },
] as const;

const markers = NAV_ITEMS.map((_, index) => ({
  width: String(100 / NAV_ITEMS.length) + '%',
  transform: 'translateX(' + String(index * 100) + '%)',
}));

function itemAt(container: Element, clientX: number) {
  const { left, width } = container.getBoundingClientRect();
  const index = Math.floor(((clientX - left) * NAV_ITEMS.length) / width);
  return index >= 0 && index < NAV_ITEMS.length ? index : null;
}

const isMatch = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname.startsWith(href);

function useHeaderMode(pathname: string) {
  const [mode, setMode] = useState<HeaderMode>('top');

  useLayoutEffect(() => {
    // iOS에서 페이지 끝을 당겼다가 놓는 동작은 방향 전환에서 제외한다.
    const position = () =>
      Math.max(
        0,
        Math.min(
          window.scrollY,
          document.documentElement.scrollHeight - window.innerHeight,
        ),
      );
    const start = position();
    const update = trackHeader(start);
    let current = update(start);
    setMode(current);
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const next = update(position());
        if (current !== next) {
          current = next;
          setMode(next);
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [pathname]);

  return mode;
}

export function FloatingNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  // 이동을 시작했지만 주소가 아직 안 바뀐 탭. 이게 없으면 손을 떼는 순간 표시가
  // 이전 탭으로 되돌아갔다가 페이지가 바뀐 뒤 다시 날아간다.
  const [pending, setPending] = useState<{
    index: number;
    from: string;
  } | null>(null);

  const activeIndex = NAV_ITEMS.findIndex((item) =>
    item.match.some((href) => isMatch(pathname, href)),
  );

  // 메뉴로 이동할 때만 새 페이지의 시작을 보여주고, 뒤로 가기는 브라우저에 맡긴다.
  useLayoutEffect(() => {
    if (pending && pending.from !== pathname) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      setPending(null);
    }
  }, [pathname, pending]);
  const mode = useHeaderMode(pathname);

  const displayIndex = hoverIndex ?? pending?.index ?? activeIndex;
  const prepareNavigation = useCallback(
    (index: number) => {
      if (NAV_ITEMS[index].href === pathname) {
        window.scrollTo({ top: 0, behavior: 'instant' });
        setPending(null);
      } else {
        setPending({ index, from: pathname });
      }
    },
    [pathname],
  );

  const handleClick = useCallback(
    (e: MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const index = Number(e.currentTarget.dataset.index);
      prepareNavigation(index);
    },
    [prepareNavigation],
  );

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    setIsDragging(true);
    const idx = itemAt(e.currentTarget, e.touches[0].clientX);
    if (idx !== null) setHoverIndex(idx);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    const idx = itemAt(e.currentTarget, e.touches[0].clientX);
    if (idx !== null) setHoverIndex(idx);
  }, []);

  // 손을 뗀 위치의 탭으로 이동. 드래그하면 브라우저가 클릭을 취소하므로 직접 이동하고,
  // 탭(클릭)과 중복 이동하지 않도록 기본 동작을 막는다.
  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (hoverIndex !== null && hoverIndex !== activeIndex) {
        e.preventDefault();
        prepareNavigation(hoverIndex);
        router.push(NAV_ITEMS[hoverIndex].href, { scroll: false });
      }
      setIsDragging(false);
      setHoverIndex(null);
    },
    [hoverIndex, activeIndex, prepareNavigation, router],
  );

  const handleTouchCancel = useCallback(() => {
    setIsDragging(false);
    setHoverIndex(null);
  }, []);

  // 실제 마우스만 호버로 친다. 터치 뒤 브라우저가 흉내 내는 마우스 이벤트까지 받으면
  // mouseleave가 오지 않아 표시가 마지막으로 누른 탭에 붙어 버린다.
  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const idx = itemAt(e.currentTarget, e.clientX);
    if (idx !== null) setHoverIndex(idx);
  }, []);

  const handlePointerLeave = useCallback((e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    setHoverIndex(null);
  }, []);

  return (
    <header className="club-header" data-mode={mode}>
      <div className="club-header-row page-container">
        <ClubBrand />
        <nav aria-label="주 메뉴" className="club-nav">
          <div
            className="club-nav-items"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchCancel}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
          >
            {displayIndex >= 0 && (
              <span
                aria-hidden
                className={cn('club-marker', isDragging && 'is-dragging')}
                style={markers[displayIndex]}
              />
            )}

            {NAV_ITEMS.map((item, i) => {
              const isActive = i === activeIndex;
              // 이동 중에는 손가락이나 마우스가 가리키는 탭을 강조한다.
              const isHighlighted = i === displayIndex;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  scroll={false}
                  data-index={i}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={handleClick}
                  aria-label={item.label}
                  title={item.label}
                  className={cn(
                    'relative z-10 flex items-center justify-center',
                    'flex-col gap-1 h-16 text-[11px] font-semibold md:text-[15px] md:h-[72px] md:font-bold',
                    'transition-colors duration-200',
                    isHighlighted
                      ? 'text-white'
                      : 'text-zinc-400 hover:text-white md:text-zinc-300',
                  )}
                >
                  <span className="grid h-6 place-items-center md:hidden">
                    <item.icon
                      size={22}
                      strokeWidth={isHighlighted ? 2 : 1.5}
                      aria-hidden
                      className="transition-[stroke-width] duration-200"
                    />
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </div>
        </nav>
        <SocialLinks />
      </div>
    </header>
  );
}
