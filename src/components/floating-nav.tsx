'use client';

import { ClubBrand, SocialLinks } from './club-brand';
import { cn } from '@/lib/cn';
import { TEAM_HUB_HREF, TEAM_ITEMS } from '@/lib/team-menu';
import {
  BarChart3,
  CalendarDays,
  Home,
  LayoutGrid,
  type LucideProps,
  Shirt,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

// ABOUT 탭은 팀 엠블럼을 쓴다. 선 아이콘이 아니라서 비활성일 땐 흑백·반투명으로 다른 탭과 톤을 맞춘다
function TeamEmblem({
  size,
  className,
  highlighted,
}: LucideProps & { highlighted?: boolean }) {
  return (
    <Image
      src="/logo.webp"
      alt=""
      width={Number(size)}
      height={Number(size)}
      className={cn(className, !highlighted && 'grayscale opacity-50')}
    />
  );
}

const NAV_ITEMS = [
  { label: '홈', href: '/', icon: Home, match: ['/'] },
  { label: '소개', href: '/about', icon: TeamEmblem, match: ['/about'] },
  { label: '기록', href: '/stats', icon: BarChart3, match: ['/stats'] },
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

const isMatch = (pathname: string, href: string) =>
  href === '/' ? pathname === '/' : pathname.startsWith(href);

export function FloatingNav() {
  const pathname = usePathname();
  const router = useRouter();
  const navRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  // 이동을 시작했지만 주소가 아직 안 바뀐 탭. 이게 없으면 손을 떼는 순간 표시가
  // 이전 탭으로 되돌아갔다가 페이지가 바뀐 뒤 다시 날아간다.
  const [pendingIndex, setPendingIndex] = useState<number | null>(null);

  const activeIndex = NAV_ITEMS.findIndex((item) =>
    item.match.some((href) => isMatch(pathname, href)),
  );

  useEffect(() => {
    setPendingIndex(null);
  }, [pathname]);

  const displayIndex = hoverIndex ?? pendingIndex ?? activeIndex;

  // null이면 아직 측정 전 → blob을 그리지 않고, 첫 측정 위치에 애니메이션 없이 놓는다
  const [blobPos, setBlobPos] = useState<{ x: number; width: number } | null>(
    null,
  );
  // 첫 위치를 그린 다음 프레임부터 transition을 켠다 (처음엔 날아오지 않게)
  const [blobAnimated, setBlobAnimated] = useState(false);
  const hasBlob = blobPos !== null;
  useEffect(() => {
    if (!hasBlob) {
      setBlobAnimated(false);
      return;
    }
    const frame = requestAnimationFrame(() => {
      setBlobAnimated(true);
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [hasBlob]);

  const updateBlobPos = useCallback((index: number) => {
    const el = itemRefs.current[index];
    const nav = navRef.current;
    if (!el || !nav) return;
    const navRect = nav.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    setBlobPos({ x: elRect.left - navRect.left, width: elRect.width });
  }, []);

  useLayoutEffect(() => {
    if (displayIndex < 0) {
      setBlobPos(null);
      return;
    }
    updateBlobPos(displayIndex);

    // 창 크기나 기기 방향이 바뀌면 탭의 위치를 다시 측정
    const nav = navRef.current;
    if (!nav) return;
    const observer = new ResizeObserver(() => {
      updateBlobPos(displayIndex);
    });
    observer.observe(nav);
    return () => {
      observer.disconnect();
    };
  }, [displayIndex, updateBlobPos]);

  const getIndexFromPosition = useCallback((clientX: number) => {
    for (let i = 0; i < itemRefs.current.length; i++) {
      const el = itemRefs.current[i];
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right) {
        return i;
      }
    }
    return null;
  }, []);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      setIsDragging(true);
      const idx = getIndexFromPosition(e.touches[0].clientX);
      if (idx !== null) setHoverIndex(idx);
    },
    [getIndexFromPosition],
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      const idx = getIndexFromPosition(e.touches[0].clientX);
      if (idx !== null) setHoverIndex(idx);
    },
    [getIndexFromPosition],
  );

  // 손을 뗀 위치의 탭으로 이동. 드래그하면 브라우저가 클릭을 취소하므로 직접 이동하고,
  // 탭(클릭)과 중복 이동하지 않도록 기본 동작을 막는다.
  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (hoverIndex !== null && hoverIndex !== activeIndex) {
        e.preventDefault();
        setPendingIndex(hoverIndex);
        router.push(NAV_ITEMS[hoverIndex].href);
      }
      setIsDragging(false);
      setHoverIndex(null);
    },
    [hoverIndex, activeIndex, router],
  );

  const handleTouchCancel = useCallback(() => {
    setIsDragging(false);
    setHoverIndex(null);
  }, []);

  // 실제 마우스만 호버로 친다. 터치 뒤 브라우저가 흉내 내는 마우스 이벤트까지 받으면
  // mouseleave가 오지 않아 표시가 마지막으로 누른 탭에 붙어 버린다.
  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const idx = getIndexFromPosition(e.clientX);
      if (idx !== null) setHoverIndex(idx);
    },
    [getIndexFromPosition],
  );

  const handlePointerLeave = useCallback((e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    setHoverIndex(null);
  }, []);

  return (
    <header className="club-header view-transition-header">
      <div className="page-container flex items-center justify-between">
        <ClubBrand />
        <nav aria-label="주 메뉴" className="club-nav">
          <div
            ref={navRef}
            className="relative flex items-center justify-between"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchCancel}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
          >
            {/* 선택한 메뉴를 따라가는 밑줄 */}
            {displayIndex >= 0 && blobPos && (
              <div
                className={cn(
                  'absolute top-0 left-0 h-[3px] bg-red-500 pointer-events-none md:top-auto md:bottom-0',
                  blobAnimated &&
                    'transition-[transform,width] duration-200 motion-reduce:transition-none',
                )}
                style={{
                  width: blobPos.width,
                  transform: `translateX(${String(blobPos.x)}px) scaleX(${isDragging ? '0.8' : '0.54'})`,
                }}
              />
            )}

            {NAV_ITEMS.map((item, i) => {
              const isActive = i === activeIndex;
              // 아이콘 강조는 표시(blob)가 놓인 탭 하나만: 이동 중에 두 탭이 함께 밝아지지 않게 한다
              const isHighlighted = i === displayIndex;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  ref={(el) => {
                    itemRefs.current[i] = el;
                  }}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    // 새 탭 열기(⌘/Ctrl 클릭 등)는 이 화면을 떠나지 않는다
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
                      return;
                    if (i !== activeIndex) setPendingIndex(i);
                  }}
                  aria-label={item.label}
                  title={item.label}
                  className={cn(
                    'relative z-10 flex items-center justify-center',
                    'flex-col gap-1 flex-1 h-16 text-[11px] font-semibold md:text-[15px] md:h-[72px] md:w-[clamp(60px,6vw,88px)] md:flex-none',
                    'transition-colors duration-200',
                    isHighlighted
                      ? 'text-white'
                      : 'text-zinc-400 hover:text-white',
                  )}
                >
                  <span className="grid h-6 place-items-center md:hidden">
                    {item.icon === TeamEmblem ? (
                      <TeamEmblem
                        size={26}
                        highlighted={isHighlighted}
                        className="transition-all duration-200"
                      />
                    ) : (
                      <item.icon
                        size={22}
                        strokeWidth={isHighlighted ? 2 : 1.5}
                        aria-hidden
                        className="transition-all duration-200"
                      />
                    )}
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
