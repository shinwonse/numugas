import { MeshGradientBackground } from '@/components/mesh-gradient-background';
import { getCachedPlayersData } from '@/lib/fetchers/players';
import type { Metadata } from 'next/types';
import type { Player } from './components/player-card';
import PlayerPositionSection from './components/player-position-section';

export const metadata: Metadata = {
  title: '선수 명단',
  description:
    '담장NUMUGAS 야구팀 선수 명단입니다. 투수, 포수, 내야수, 외야수 포지션별 선수 정보를 확인하세요.',
};

export default async function PlayersPage() {
  let players: Player[] = [];
  let error: string | null = null;

  try {
    // 이미 DB에서 정렬되어 있으므로 추가 정렬 불필요
    players = (await getCachedPlayersData()).map((p) => ({
      ...p,
      photo: p.photo_url,
      stats: {},
    }));
  } catch (e) {
    error = e instanceof Error ? e.message : '선수 명단을 불러오지 못했습니다.';
  }

  const positions = ['전체', '투수', '포수', '내/외야수'];

  return (
    <main className="relative min-h-screen text-white overflow-hidden">
      <MeshGradientBackground />

      <div className="relative z-10 page-container pt-8 pb-12 md:pt-12">
        {error ? (
          <div className="text-center text-red-400 py-12 text-sm">{error}</div>
        ) : (
          <PlayerPositionSection positions={positions} players={players} />
        )}
      </div>
    </main>
  );
}
