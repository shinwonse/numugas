'use client';

import { useIntersectionObserver } from '@/hooks/use-intersection-observer';
import { shufflePhotos } from '@/lib/photo-order';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import Image, { getImageProps } from 'next/image';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type SyntheticEvent,
} from 'react';

type Photo = { number: number; name: string; src: string };
const SLIDE_MS = 3000;
const SIZES = '(min-width: 768px) 65vw, 100vw';

// 사진 구도에 따른 초점 보정만 적용한다. 새 선수도 기본 구도로 바로 표시된다.
const focus: Partial<Record<number, string>> = {
  1: 'object-[50%_85%] md:object-[50%_53%]',
  2: 'object-[50%_65%] md:object-[50%_47%]',
  3: 'object-[50%_90%] md:object-[50%_57%]',
  7: 'object-[50%_45%] md:object-[50%_54%]',
  8: 'object-[50%_65%] md:object-[50%_45%]',
  11: 'object-[50%_90%] md:object-[50%_48%]',
  12: 'object-[46%_center] md:object-[50%_15%]',
  17: 'object-[47%_center] md:object-[50%_15%]',
  18: 'object-[50%_80%] md:object-[50%_48%]',
  21: 'object-[50%_8%]',
  25: 'object-[46%_center] md:object-[50%_12%]',
  29: 'object-[50%_90%] md:object-[50%_56%]',
  32: 'object-[50%_56%] md:object-[50%_42%]',
  41: 'object-[50%_95%] md:object-[50%_68%]',
  47: 'object-[50%_52%] md:object-[50%_30%]',
  50: 'object-[50%_45%] md:object-[50%_54%]',
  51: 'object-[50%_55%] md:object-[50%_32%]',
  52: 'object-[50%_8%]',
  54: 'object-[50%_70%] md:object-[50%_37%]',
  61: 'object-[50%_5%]',
  95: 'object-[50%_45%] md:object-[50%_21%]',
  96: 'object-[50%_12%]',
};

export function PlayerGallery({ photos }: { photos: Photo[] }) {
  // 정적 홈을 방문할 때마다 브라우저에서 첫 사진부터 새로 뽑는다.
  const [order, setOrder] = useState<Photo[] | null>(null);
  const [requested, setRequested] = useState(0);
  const [shown, setShown] = useState<number>();
  const [paused, setPaused] = useState(true);
  const [visible, setVisible] = useState(false);
  const { ref, isInView } = useIntersectionObserver({
    once: false,
    threshold: 0,
  });

  useEffect(() => {
    const first = shufflePhotos(photos);
    // 첫 화면에서 '이전'을 누른 뒤 '다음'을 누르면 같은 사진으로 돌아온다.
    setOrder([...first, ...first]);
    setRequested(first.length);
    setShown(undefined);
  }, [photos]);

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => {
      setPaused(motion.matches);
    };
    const updateVisibility = () => {
      setVisible(!document.hidden);
    };
    updateMotion();
    updateVisibility();
    motion.addEventListener('change', updateMotion);
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      motion.removeEventListener('change', updateMotion);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, []);

  const count = (order?.length ?? 0) / 2;
  const target = order?.[requested];
  const current = photos.find((p) => p.number === shown) ?? target;
  const previous = useCallback(() => {
    if (count > 1) setRequested((i) => (i === 0 ? count - 1 : i - 1));
  }, [count]);
  const next = useCallback(() => {
    if (!order || count < 2) return;
    if (requested < order.length - 2) {
      setRequested(requested + 1);
      return;
    }
    // 마지막 사진으로 이동할 때 다음 바퀴의 첫 사진도 미리 받을 수 있도록 섞는다.
    const round = order.slice(-count);
    setOrder([...round, ...shufflePhotos(round, round.at(-1))]);
    setRequested(requested + 1 - count);
  }, [count, order, requested]);

  useEffect(() => {
    if (
      paused ||
      !visible ||
      !isInView ||
      count < 2 ||
      target?.number !== shown
    )
      return;
    // 현재 사진이 보이는 동안 다음 한 장만 같은 해상도로 미리 받는다.
    const upcoming = order?.[requested + 1];
    if (upcoming) {
      const { props } = getImageProps({
        src: upcoming.src,
        alt: '',
        fill: true,
        sizes: SIZES,
      });
      const preload = new window.Image();
      preload.sizes = SIZES;
      preload.srcset = props.srcSet ?? '';
      preload.src = props.src;
    }
    const timer = window.setTimeout(next, SLIDE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [count, isInView, next, order, paused, requested, shown, target, visible]);

  const toggle = useCallback(() => {
    setPaused((value) => !value);
  }, []);

  const start = useRef<{ id: number; x: number; y: number } | null>(null);
  const onPointerDown = useCallback((e: PointerEvent) => {
    start.current =
      e.isPrimary && e.pointerType === 'touch'
        ? { id: e.pointerId, x: e.clientX, y: e.clientY }
        : null;
  }, []);
  const onPointerUp = useCallback(
    (e: PointerEvent) => {
      const origin = start.current;
      start.current = null;
      if (!origin || e.pointerId !== origin.id) return;
      const dx = e.clientX - origin.x;
      if (Math.abs(dx) < Math.max(44, Math.abs(e.clientY - origin.y) * 1.4))
        return;
      if (dx < 0) next();
      else previous();
    },
    [next, previous],
  );

  const onError = useCallback(
    (e: SyntheticEvent<HTMLImageElement>) => {
      const number = Number(e.currentTarget.dataset.number);
      if (!order || !count) return;
      const keep = (p: Photo) => p.number !== number;
      const remaining = order.filter(keep);
      const index = order.slice(0, requested).filter(keep).length;
      setOrder(remaining);
      setRequested(index === remaining.length ? 0 : index);
      if (shown === number) setShown(undefined);
    },
    [count, order, requested, shown],
  );
  const onLoad = useCallback((e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.isConnected) setShown(Number(img.dataset.number));
  }, []);

  return (
    <>
      <div
        ref={ref as React.RefObject<HTMLDivElement>}
        className="club-shot"
        data-number={current?.number}
        aria-busy={target !== current}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        {/* 새 사진이 디코딩되기 전에는 기존 사진과 선수 링크를 함께 유지한다. */}
        {photos
          .filter((p) => p === current || p === target)
          .map((photo) => (
            <Image
              key={photo.number}
              data-number={photo.number}
              src={photo.src}
              alt={photo.name + ' 경기 사진'}
              fill
              sizes={SIZES}
              priority={shown == null}
              loading="eager"
              className={
                photo === current
                  ? 'object-cover ' +
                    (focus[photo.number] ?? 'object-[50%_22%]')
                  : 'hidden'
              }
              onLoad={onLoad}
              onError={onError}
            />
          ))}
        {!current && (order || !photos.length) && (
          <Image
            src="/stadium.jpg"
            alt=""
            fill
            priority
            className="object-cover"
          />
        )}
        {shown != null && <span aria-hidden key={shown} className="sweep" />}
      </div>
      {current && (
        <div className="club-controls page-container">
          <Link
            href={'/players/' + String(current.number)}
            aria-live={paused ? 'polite' : 'off'}
            className="mr-3 flex items-center gap-2 py-2 text-sm font-bold hover:underline"
          >
            <span className="font-score text-lg tracking-wide">
              #{current.number}
            </span>{' '}
            {current.name}
          </Link>
          {count > 1 && (
            <>
              <button type="button" aria-label="이전 선수" onClick={previous}>
                <ChevronLeft size={19} />
              </button>
              <button type="button" aria-label="다음 선수" onClick={next}>
                <ChevronRight size={19} />
              </button>
              <button
                type="button"
                className="club-playback"
                aria-label={
                  paused ? '선수 사진 자동 재생' : '선수 사진 일시정지'
                }
                onClick={toggle}
              >
                {paused ? (
                  <Play size={16} fill="currentColor" />
                ) : (
                  <Pause size={16} fill="currentColor" />
                )}
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
