import { RecentGames } from '@/components/recent-games';
import { Footer } from '@/components/footer';
import { HeroSection } from '@/components/hero-section';
import { InstallPrompt } from '@/components/install-prompt';
import { PlayerStatsSection } from '@/components/player-stats-section';
import {
  PlayerStatsSectionSkeleton,
  StatsSectionSkeleton,
} from '@/components/section-skeleton';
import { StatsSection } from '@/components/stats-section';
import { getRosterIndex } from '@/lib/fetchers/players';
import { resolveNumber } from '@/lib/player-directory';
import type { Stat } from '@/types/stats';
import { YoutubeSection } from '@/components/youtube-section';
import {
  fetchBattingCareerStats,
  fetchSeasonBattingLeaders,
  fetchPitchingCareerStats,
  fetchSeasonPitchingLeaders,
  fetchTeamCareerStats,
  fetchTeamTotalStats,
} from '@/lib/fetchers';
import { fetchTeamGameRecords } from '@/lib/fetchers/team-game-records';
import { fetchLatestYouTubeVideo } from '@/lib/fetchers/youtube';
import { getCurrentSeason } from '@/lib/seasons';
import { Suspense } from 'react';

function formatRecord(teamTotalStats: Awaited<ReturnType<typeof fetchTeamTotalStats>>) {
  return {
    win: teamTotalStats.win,
    lose: teamTotalStats.lose,
    draw: teamTotalStats.draw,
    // 야구식 승률 표기 (".583")
    win_rate: teamTotalStats.win_rate.toFixed(3).replace(/^0/, ''),
  };
}

// On-demand revalidation only — triggered from /admin page
export const revalidate = false;

async function StatsSectionData() {
  const [teamTotalStats, teamCareerStats, teamGameRecords] = await Promise.all([
    fetchTeamTotalStats(),
    fetchTeamCareerStats(),
    fetchTeamGameRecords(),
  ]);

  return (
    <StatsSection
      teamTotalStats={formatRecord(teamTotalStats)}
      teamCareerStats={teamCareerStats}
      longestWinStreak={teamGameRecords.longestWinStreak}
      runsFor={teamGameRecords.runsFor}
    />
  );
}

async function PlayerStatsSectionData({ season }: { season?: string }) {
  const [batting, pitching, roster] = await Promise.all([
    season ? fetchSeasonBattingLeaders(season) : fetchBattingCareerStats(),
    season ? fetchSeasonPitchingLeaders(season) : fetchPitchingCareerStats(),
    getRosterIndex(),
  ]);

  function withProfiles(stats: Stat[]) {
    return stats.map((stat) => ({
      ...stat,
      players: stat.players.map((player) => ({
        ...player,
        number: resolveNumber(roster, player.name, player.number),
      })),
    }));
  }

  return (
    <PlayerStatsSection
      season={season}
      battingStats={withProfiles(batting)}
      pitchingStats={withProfiles(pitching)}
    />
  );
}

async function YoutubeSectionData() {
  const video = await fetchLatestYouTubeVideo();
  // 영상을 못 가져오면 섹션을 통째로 숨긴다
  if (!video) return null;

  return <YoutubeSection video={video} />;
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#09090b] text-white overflow-clip">
      <HeroSection />
      <Suspense fallback={<div className="h-32 bg-zinc-900" />}>
        <RecentGames />
      </Suspense>

      <Suspense fallback={<StatsSectionSkeleton />}>
        <StatsSectionData />
      </Suspense>

      <Suspense fallback={<PlayerStatsSectionSkeleton />}>
        <PlayerStatsSectionData season={getCurrentSeason()} />
      </Suspense>

      <Suspense fallback={<PlayerStatsSectionSkeleton />}>
        <PlayerStatsSectionData />
      </Suspense>

      <Suspense>
        <YoutubeSectionData />
      </Suspense>

      <Footer />
      <InstallPrompt />
    </main>
  );
}
