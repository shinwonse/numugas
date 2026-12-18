'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import {
  useCallback,
  useRef,
  useState,
  type PointerEvent,
  type SyntheticEvent,
} from 'react';

type Photo = { number: number; name: string; src: string; focus: string };

export function PlayerGallery({ photos }: { photos: Photo[] }) {
  const [requested, setRequested] = useState(0);
  const [shown, setShown] = useState(photos[0]?.src);
  const [missing, setMissing] = useState<string[]>([]);
  const available = photos.filter((p) => !missing.includes(p.src));
  const count = available.length;
  const target = available.at(requested % (count || 1));
  const current = available.find((p) => p.src === shown) ?? target;
  const previous = useCallback(() => {
    if (count > 1) setRequested((i) => (i + count - 1) % count);
  }, [count]);
  const next = useCallback(() => {
    if (count > 1) setRequested((i) => (i + 1) % count);
  }, [count]);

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

  const onError = useCallback((e: SyntheticEvent<HTMLImageElement>) => {
    const src = e.currentTarget.dataset.photo;
    if (src) setMissing((prev) => [...prev, src]);
  }, []);
  const onLoad = useCallback((e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.isConnected && img.dataset.photo) setShown(img.dataset.photo);
  }, []);

  return (
    <>
      <div
        className="club-shot"
        data-number={current?.number}
        aria-busy={target !== current}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        {/* 새 사진이 디코딩되기 전에는 기존 사진과 선수 링크를 함께 유지한다. */}
        {available
          .filter((p) => p === current || p === target)
          .map((photo) => (
            <Image
              key={photo.src}
              data-photo={photo.src}
              src={photo.src}
              alt={photo.name + ' 경기 사진'}
              fill
              sizes="(min-width: 768px) 65vw, 100vw"
              priority={photo === photos[0]}
              loading="eager"
              className={
                photo === current ? 'object-cover ' + photo.focus : 'hidden'
              }
              onLoad={onLoad}
              onError={onError}
            />
          ))}
        {!current && (
          <Image
            src="/stadium.jpg"
            alt=""
            fill
            priority
            className="object-cover"
          />
        )}
        <span aria-hidden key={current?.src} className="sweep" />
      </div>
      {current && (
        <div className="club-controls page-container">
          <Link
            href={'/players/' + String(current.number)}
            aria-live="polite"
            className="mr-3 flex items-center gap-2 py-2 text-sm font-bold hover:underline"
          >
            <span className="font-score text-lg tracking-wide">
              #{current.number}
            </span>{' '}
            {current.name}
          </Link>
          {available.length > 1 && (
            <>
              <button type="button" aria-label="이전 선수" onClick={previous}>
                <ChevronLeft size={19} />
              </button>
              <button type="button" aria-label="다음 선수" onClick={next}>
                <ChevronRight size={19} />
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
