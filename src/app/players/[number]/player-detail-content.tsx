'use client';

import { cn } from '@/lib/cn';
import Image from 'next/image';
import StatsTabs from '@/components/stats-tabs';
import {
  PlayerKeyStats,
  SeasonTable,
  type SeasonLine,
  type StatLine,
} from './player-key-stats';
import { PlayerPhotoGallery } from './player-photo-gallery';
import { useCallback, useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { ChevronDown, Expand } from 'lucide-react';
import dynamic from 'next/dynamic';

// 차트(Recharts)는 접힌 '연도별 기록' 안에서만 보이므로 필요할 때 불러온다
const chartLoading = () => (
  <div className="h-64 animate-pulse rounded-md bg-white/[0.03]" />
);
const BatterStatsChart = dynamic(
  async () => import('./player-stats-chart').then((m) => m.BatterStatsChart),
  { ssr: false, loading: chartLoading },
);
const PitcherStatsChart = dynamic(
  async () => import('./player-stats-chart').then((m) => m.PitcherStatsChart),
  { ssr: false, loading: chartLoading },
);

const PLACEHOLDER_PHOTO = '/logo.webp';

const PLAYER_TABS = [
  { key: 'batter', label: '타자' },
  { key: 'pitcher', label: '투수' },
];

interface Player {
  id: number;
  name: string;
  position: string;
  number: number;
  photo: string;
  driveFolderId?: string | null;
  stats: Record<string, number>;
}

interface CareerData {
  seasonStats: SeasonLine[];
  careerStats: StatLine | null;
}

interface PlayerDetailContentProps {
  player: Player;
  portrait?: string;
  batterCareer: CareerData;
  pitcherCareer: CareerData;
}

export function PlayerDetailContent({
  player,
  portrait,
  batterCareer,
  pitcherCareer,
}: PlayerDetailContentProps) {
  const defaultTab =
    pitcherCareer.careerStats &&
    (player.position === '투수' || !batterCareer.careerStats)
      ? 'pitcher'
      : 'batter';
  const [activeTab, setActiveTab] = useState<'batter' | 'pitcher'>(defaultTab);

  useEffect(() => {
    const readTab = () => {
      const tab = window.location.hash.slice(1);
      setActiveTab(tab === 'pitcher' || tab === 'batter' ? tab : defaultTab);
    };
    readTab();
    window.addEventListener('hashchange', readTab);
    return () => {
      window.removeEventListener('hashchange', readTab);
    };
  }, [defaultTab]);

  const { careerStats, seasonStats } =
    activeTab === 'pitcher' ? pitcherCareer : batterCareer;
  const [expanded, setExpanded] = useState(false);
  const toggleDetails = useCallback(() => {
    setExpanded((prev) => !prev);
  }, []);
  const handleTabClick = useCallback((key: string) => {
    if (key !== 'batter' && key !== 'pitcher') return;
    setActiveTab(key);
    window.history.replaceState(null, '', '#' + key);
  }, []);

  const isPlaceholderPhoto = player.photo === PLACEHOLDER_PHOTO;

  return (
    <main className="bg-under-nav relative min-h-screen bg-[#050508] text-white overflow-x-clip">
      <div>
        {/* 사진: 모바일은 상단 히어로, 데스크톱은 좌측 고정 */}
        <div className="relative lg:fixed lg:bottom-0 club-portrait lg:left-0 lg:w-[36%]">
          <Dialog>
            <DialogTrigger asChild>
              <button
                type="button"
                aria-label={`${player.name} 프로필 사진 확대`}
                className="group relative block h-[clamp(310px,51svh,580px)] w-full cursor-zoom-in overflow-hidden lg:h-full"
              >
                <Image
                  src={portrait ?? player.photo}
                  unoptimized={!!portrait}
                  fetchPriority="high"
                  alt={player.name}
                  fill
                  priority
                  sizes="(min-width: 1024px) 36vw, 100vw"
                  className={cn(
                    'transition-transform duration-700 ease-out group-hover:scale-[1.02]',
                    isPlaceholderPhoto
                      ? 'object-contain p-20 opacity-40'
                      : 'object-cover object-[center_32%]',
                  )}
                />
                <span
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-t from-[#050508] via-[#050508]/15 via-40% to-transparent lg:bg-gradient-to-l lg:from-[#050508]/40 lg:via-transparent"
                />
                <span
                  aria-hidden
                  className="absolute right-4 top-4 bg-black/60 p-2 lg:bottom-6 lg:top-auto"
                >
                  <Expand size={17} />
                </span>
              </button>
            </DialogTrigger>
            <DialogContent
              aria-describedby={undefined}
              className="h-[88dvh] w-[94vw] max-w-4xl border-0 bg-transparent p-0 shadow-none [&>button:last-child]:bg-black/80 [&>button:last-child]:p-3"
            >
              <DialogTitle className="sr-only">
                {player.name} 프로필 사진
              </DialogTitle>
              <DialogClose
                className="relative cursor-zoom-out"
                aria-label="사진 닫기"
              >
                <Image
                  src={player.photo}
                  alt={player.name}
                  fill
                  className="object-contain"
                  sizes="94vw"
                />
              </DialogClose>
            </DialogContent>
          </Dialog>
        </div>

        <div className="-mt-24 px-5 pb-16 sm:px-8 md:px-10 lg:ml-[36%] lg:mt-0 lg:px-12 lg:pt-20 xl:px-16">
          <section className="relative">
            <p className="flex items-center gap-3 text-sm font-bold text-zinc-200">
              <span className="font-score text-2xl tracking-wide text-red-400">
                #{player.number}
              </span>
              {player.position}
            </p>
            <h1 className="mt-1 text-[2.75rem] leading-tight font-black tracking-tight motion-safe:animate-[rise-in_.45s_both] md:text-6xl">
              {player.name}
            </h1>
          </section>
          <section aria-label="선수 기록" className="relative mb-6">
            <div className="mt-5 mb-4 flex items-center justify-between">
              <h2 className="font-bold">통산 기록</h2>
              <StatsTabs
                tabs={PLAYER_TABS}
                current={activeTab}
                onTabClick={handleTabClick}
                className="mx-0 w-40"
              />
            </div>
            {careerStats ? (
              <PlayerKeyStats
                key={activeTab}
                type={activeTab}
                stats={careerStats}
              />
            ) : (
              <p className="border-t border-white/15 py-8 text-sm text-zinc-400">
                {activeTab === 'batter' ? '타자' : '투수'} 기록이 없습니다.
              </p>
            )}
            {seasonStats.length > 0 && (
              <>
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-controls="season-details"
                  onClick={toggleDetails}
                  className="flex w-full items-center justify-between border-t border-white/20 py-4 text-sm font-semibold"
                >
                  {seasonStats.length > 1
                    ? '연도별 기록과 추이'
                    : '연도별 기록'}
                  <ChevronDown
                    size={17}
                    className={cn(
                      'transition-transform',
                      expanded && 'rotate-180',
                    )}
                  />
                </button>
                <div id="season-details" hidden={!expanded}>
                  {expanded && (
                    <>
                      <SeasonTable type={activeTab} rows={seasonStats} />
                      {seasonStats.length > 1 &&
                        (activeTab === 'batter' ? (
                          <BatterStatsChart seasonStats={seasonStats} />
                        ) : (
                          <PitcherStatsChart seasonStats={seasonStats} />
                        ))}
                    </>
                  )}
                </div>
              </>
            )}
          </section>
          <PlayerPhotoGallery
            key={player.id}
            folderId={player.driveFolderId || undefined}
            playerName={player.name}
          />
        </div>
      </div>
    </main>
  );
}
