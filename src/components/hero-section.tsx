import { getCachedPlayersData } from '@/lib/fetchers/players';
import { galleryFraming, galleryPhotos } from '@/lib/photo-order';
import { ArrowRight } from 'lucide-react';
import { rosterImages } from '@/lib/roster-images';
import Link from 'next/link';
import { PlayerGallery } from './player-gallery';

const desktopWidths = {
  wide: 'min(66vw, 1200px)',
  medium: 'min(54vw, 860px)',
  close: 'min(43vw, 670px)',
};

// 세로로 긴 모바일 영역을 채우는 가로 사진은 실제로 보이는 폭보다 큰 이미지가 필요하다.
function gallerySizes(number: number, ratio: number) {
  const desktop = '(min-width: 768px) ' + desktopWidths[galleryFraming(number)];
  if (ratio <= 0.75) return desktop + ', 100vw';
  const width = (height: number) => Math.ceil(height * ratio);
  const mobile = `max(100vw, clamp(${String(width(395))}px, ${String(width(54))}svh, ${String(width(513))}px))`;
  return desktop + ', ' + mobile;
}

export async function HeroSection() {
  const players = await getCachedPlayersData().catch(() => []);
  const photos = galleryPhotos(players).map((photo) => {
    const gallery = rosterImages[photo.src]?.gallery;
    if (!gallery) return photo;
    const { src, srcSet, ratio } = gallery;
    return {
      ...photo,
      gallery: { src, srcSet, sizes: gallerySizes(photo.number, ratio) },
    };
  });

  return (
    <section className="club-hero" aria-label="구단 소개">
      <PlayerGallery photos={photos} />
      <div className="page-container relative pointer-events-none">
        <div className="club-copy">
          <p className="text-xs font-bold tracking-[.19em] md:text-sm">
            DAMJANG BASEBALL CLUB
          </p>
          <h1 aria-label="담장NUMUGAS" className="club-name">
            NUMUGAS
          </h1>
          <p className="text-base font-medium tracking-tight text-white/90 md:text-xl">
            나는 내가 생각한 것보다 훨씬 강하다
          </p>
          <div className="pointer-events-auto mt-6 flex w-fit items-center gap-6 text-sm font-bold md:mt-9 md:text-base">
            <Link href="/players" className="roster-link group">
              선수단 보기{' '}
              <ArrowRight
                aria-hidden
                size={19}
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
            <Link
              href="/about"
              className="py-3 hover:underline underline-offset-4"
            >
              팀 소개
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
