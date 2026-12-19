import { getCachedPlayersData } from '@/lib/fetchers/players';
import { galleryPhotos } from '@/lib/photo-order';
import { ArrowRight } from 'lucide-react';
import { readFile } from 'node:fs/promises';
import Link from 'next/link';
import { PlayerGallery } from './player-gallery';

export async function HeroSection() {
  const [players, manifest] = await Promise.all([
    getCachedPlayersData().catch(() => []),
    readFile(process.cwd() + '/.roster-images.json', 'utf8').catch(() => '{}'),
  ]);
  const variants = JSON.parse(manifest) as Record<string, [string, string]>;
  const photos = galleryPhotos(players).map((photo) => ({
    ...photo,
    variants: variants[photo.src],
  }));

  return (
    <section className="club-hero" aria-label="구단 소개">
      <PlayerGallery photos={photos} />
      <div className="page-container relative pointer-events-none">
        <div className="club-copy">
          <p className="flex items-center gap-3 text-xs font-bold tracking-[.19em] md:text-sm">
            <span className="uniform-stripes" aria-hidden />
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
