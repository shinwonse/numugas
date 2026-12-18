import { getCachedPlayersData } from '@/lib/fetchers/players';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { PlayerGallery } from './player-gallery';

// 왼쪽을 향한 타자, 와인드업, 송구, 타격 준비 순으로 선별한 사진과 초점.
const shots = [
  { number: 96, focus: 'object-[50%_12%]' },
  { number: 11, focus: 'object-[50%_90%] md:object-[50%_48%]' },
  { number: 95, focus: 'object-[50%_45%] md:object-[50%_21%]' },
  { number: 2, focus: 'object-[50%_65%] md:object-[50%_47%]' },
];

export async function HeroSection() {
  const players = await getCachedPlayersData().catch(() => []);
  const photos = shots.flatMap(({ number, focus }) => {
    const player = players.find((p) => p.number === number);
    return player?.photo_url?.trim()
      ? [{ number, focus, name: player.name, src: player.photo_url }]
      : [];
  });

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
