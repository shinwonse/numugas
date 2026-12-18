'use client';

import { SectionTitle } from '@/components/animated/section-title';
import { LeaderBoard } from '@/components/leader-board';
import type { Stat } from '@/types/stats';
import { useCallback, useState } from 'react';
import StatsTabs from './stats-tabs';

type StatsTabKey = 'batting' | 'pitching';

const TABS = [
  { key: 'batting', label: '타자' },
  { key: 'pitching', label: '투수' },
];

interface PlayerStatsSectionProps {
  /** 표시할 시즌 ("2026") */
  season?: string;
  battingStats: Stat[];
  pitchingStats: Stat[];
}

function isStatsEmpty(stats: Stat[]): boolean {
  if (stats.length === 0) return true;
  return stats.every((stat) =>
    stat.players.every((player) => player.name === '-' || player.value === 0),
  );
}

function SeasonComingSoon({ season }: { season: string }) {
  return (
    <p className="rounded-lg border border-white/10 bg-white/[0.03] px-6 py-16 text-center text-sm text-white/60">
      {season} 시즌 기록이 아직 없습니다.
    </p>
  );
}

export function PlayerStatsSection({
  season,
  battingStats,
  pitchingStats,
}: PlayerStatsSectionProps) {
  const [currentTab, setCurrentTab] = useState<StatsTabKey>('batting');
  const handleTabClick = useCallback((key: string) => {
    setCurrentTab(key as StatsTabKey);
  }, []);

  const stats = currentTab === 'batting' ? battingStats : pitchingStats;

  return (
    <section
      id={season ? '선수기록' : '통산기록'}
      className="relative pt-12 md:pt-16 last-of-type:pb-14"
    >
      <div className="page-container relative z-10">
        <SectionTitle
          title={season ? `${season} 시즌 순위` : '통산 선수 순위'}
          action={
            <StatsTabs
              tabs={TABS}
              current={currentTab}
              onTabClick={handleTabClick}
              className="mx-0 w-28 md:w-40"
            />
          }
        />
        {season && isStatsEmpty(stats) ? (
          <SeasonComingSoon season={season} />
        ) : (
          <LeaderBoard
            key={currentTab}
            stats={stats}
            view={currentTab === 'batting' ? 'batter' : 'pitcher'}
          />
        )}
      </div>
    </section>
  );
}
