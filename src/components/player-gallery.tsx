'use client';

import { useIntersectionObserver } from '@/hooks/use-intersection-observer';
import { galleryFraming, shufflePhotos } from '@/lib/photo-order';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import Image, { getImageProps } from 'next/image';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type SyntheticEvent,
} from 'react';

type Photo = {
  number: number;
  name: string;
  src: string;
  gallery?: { src: string; srcSet: string; sizes: string };
};
type Frame = { id: number; photo: Photo };
const SLIDE_MS = 3000;
const SIZES = '(min-width: 768px) min(66vw, 1200px), 100vw';

// 정적 HTML을 읽을 때 첫 장을 뽑아 React 실행 전부터 요청한다.
// 데이터는 React가 이스케이프한 속성으로만 전달한다.
const startPhoto = `
  (() => {
    const script = document.currentScript;
    const sources = JSON.parse(script.dataset.sources);
    const first = sources[Math.floor(Math.random() * sources.length)];
    if (!first) return;
    script.firstPlayer = first[0];
    const gallery = first[1];
    if (!gallery) return;
    const image = script.previousElementSibling.firstElementChild;
    image.dataset.number = first[0];
    image.className = first[2];
    image.sizes = gallery.sizes;
    image.srcset = gallery.srcSet;
    image.src = gallery.src;
  })();
`;
const photoScript = { __html: startPhoto };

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
  29: 'object-[50%_34%] md:object-[50%_21%]',
  32: 'object-[50%_56%] md:object-[50%_42%]',
  41: 'object-[50%_95%] md:object-[50%_68%]',
  47: 'object-[50%_52%] md:object-[50%_30%]',
  50: 'object-[50%_45%] md:object-[50%_54%]',
  51: 'object-[50%_55%] md:object-[50%_26%]',
  52: 'object-[50%_8%]',
  54: 'object-[50%_70%] md:object-[50%_37%]',
  61: 'object-[50%_5%] md:object-top',
  95: 'object-[50%_45%] md:object-[50%_21%]',
  96: 'object-[50%_12%]',
};

function photoClass(number: number) {
  return (
    'object-cover club-' +
    galleryFraming(number) +
    ' ' +
    (focus[number] ?? 'object-[50%_22%]')
  );
}

export function PlayerGallery({ photos }: { photos: Photo[] }) {
  // 정적 홈을 방문할 때마다 브라우저에서 첫 사진부터 새로 뽑는다.
  const [order, setOrder] = useState<Photo[] | null>(null);
  const [requested, setRequested] = useState(0);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [paused, setPaused] = useState(true);
  const [visible, setVisible] = useState(false);
  const bootstrap = useRef<HTMLScriptElement & { firstPlayer?: number }>(null);
  const { ref, isInView } = useIntersectionObserver({
    once: false,
    threshold: 0,
  });

  useEffect(() => {
    const first = shufflePhotos(photos);
    const selected = bootstrap.current?.firstPlayer;
    const index = first.findIndex((photo) => photo.number === selected);
    if (index > 0) [first[0], first[index]] = [first[index], first[0]];
    // 첫 화면에서 '이전'을 누른 뒤 '다음'을 누르면 같은 사진으로 돌아온다.
    setOrder([...first, ...first]);
    setRequested(first.length);
    setFrames([]);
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
  const latest = frames.at(-1);
  const shown = latest?.photo.number;
  const current = latest?.photo ?? target;
  // 같은 선수로 빠르게 되돌아와도 아직 전환 중인 사진과 구분한다.
  const pending = useMemo(
    () =>
      target && target.number !== latest?.photo.number
        ? { id: (latest?.id ?? 0) + 1, photo: target }
        : null,
    [latest, target],
  );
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
      const preload = new window.Image();
      preload.fetchPriority = 'low';
      if (upcoming.gallery) {
        preload.sizes = upcoming.gallery.sizes;
        preload.srcset = upcoming.gallery.srcSet;
        preload.src = upcoming.gallery.src;
      } else {
        const { props } = getImageProps({
          src: upcoming.src,
          alt: '',
          fill: true,
          sizes: SIZES,
        });
        preload.sizes = SIZES;
        preload.srcset = props.srcSet ?? '';
        preload.src = props.src;
      }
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

  const onLoad = useCallback(
    (e: SyntheticEvent<HTMLImageElement>) => {
      const img = e.currentTarget;
      if (
        !img.isConnected ||
        pending?.photo.number !== Number(img.dataset.number)
      )
        return;
      setFrames((items) => [...items, pending]);
    },
    [pending],
  );
  const finishFade = useCallback((e: SyntheticEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const id = Number(e.currentTarget.dataset.frame);
    setFrames((items) => items.filter((item) => item.id >= id));
  }, []);
  const onError = useCallback(
    (e: SyntheticEvent<HTMLImageElement>) => {
      const number = Number(e.currentTarget.dataset.number);
      if (!order || !count) return;
      const keep = (p: Photo) => p.number !== number;
      const remaining = order.filter(keep);
      const index = order.slice(0, requested).filter(keep).length;
      setOrder(remaining);
      setRequested(index === remaining.length ? 0 : index);
      setFrames((items) =>
        items.filter((item) => item.photo.number !== number),
      );
    },
    [count, order, requested],
  );

  return (
    <>
      <div
        ref={ref as React.RefObject<HTMLDivElement>}
        className="club-shot"
        data-number={current?.number}
        aria-busy={!!pending}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        {shown == null && photos.length > 0 && (
          <>
            {/* 초기 HTML 전용 사진. 인라인 스크립트가 이 한 요소의 src와 구도를
                먼저 채우고, 동일한 갤러리 사진이 준비되면 교체한다. */}
            <div className="club-photo club-preview" aria-hidden>
              <img alt="" fetchPriority="high" suppressHydrationWarning />
            </div>
            <script
              ref={bootstrap}
              data-sources={JSON.stringify(
                photos.map((p) => [p.number, p.gallery, photoClass(p.number)]),
              )}
              dangerouslySetInnerHTML={photoScript}
            />
          </>
        )}
        {/* 새 사진이 완전히 불투명해질 때까지 아래 사진을 유지해 밝기가 꺼지지 않게 한다. */}
        {(pending ? [...frames, pending] : frames).map((frame) => {
          const { id, photo } = frame;
          return (
            <div
              key={String(id) + '-' + String(photo.number)}
              className="club-frame"
              data-frame={id}
              data-ready={frame !== pending}
              aria-hidden={frame !== latest}
              onAnimationEnd={finishFade}
            >
              <picture className="club-photo" data-number={photo.number}>
                {photo.gallery && (
                  <source
                    sizes={photo.gallery.sizes}
                    srcSet={photo.gallery.srcSet}
                  />
                )}
                <Image
                  data-number={photo.number}
                  src={photo.gallery?.src ?? photo.src}
                  unoptimized={!!photo.gallery}
                  alt={photo.name + ' 경기 사진'}
                  fill
                  sizes={SIZES}
                  fetchPriority={id === 1 ? 'high' : 'auto'}
                  loading="eager"
                  className={photoClass(photo.number)}
                  onLoad={onLoad}
                  onError={onError}
                />
              </picture>
            </div>
          );
        })}
        {!current && (order || !photos.length) && (
          <div className="club-photo">
            <Image
              src="/stadium.jpg"
              alt=""
              fill
              priority
              className="object-cover"
            />
          </div>
        )}
      </div>
      {current && (
        <div className="club-controls page-container">
          <Link
            href={'/players/' + String(current.number)}
            aria-live={paused ? 'polite' : 'off'}
            className="mr-3 flex items-center gap-2 py-2 text-sm font-bold hover:underline"
          >
            <span
              key={current.number}
              className="club-caption flex items-center gap-2"
            >
              <span className="font-score text-lg tracking-wide">
                #{current.number}
              </span>{' '}
              {current.name}
            </span>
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
