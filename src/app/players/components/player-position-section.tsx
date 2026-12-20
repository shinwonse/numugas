'use client';

import { PlayerSearch } from '@/components/player-search';
import { matchesPlayer } from '@/lib/player-directory';
import { PageHeader } from '@/components/page-header';
import { useState } from 'react';
import type { Player } from './player-card';
import PlayerList from './player-list';
import PlayerPositionTabs from './player-position-tabs';

interface PlayerPositionSectionProps {
  positions: string[];
  players: Player[];
}

export default function PlayerPositionSection({
  positions,
  players,
}: PlayerPositionSectionProps) {
  const [selectedPosition, setSelectedPosition] = useState(positions[0]);

  const [search, setSearch] = useState('');
  const filteredPlayers = players.filter(p =>
    (selectedPosition === '전체' || p.position === selectedPosition) &&
    matchesPlayer(p.name,p.number,search)
  );

  return (
    <div>
      <div className="mb-6 grid grid-cols-[1fr_auto] items-center gap-3 lg:grid-cols-[1fr_24rem_17rem] lg:gap-6">
        <div className="flex items-baseline gap-2">
          <PageHeader title="선수단" className="mb-0" />
          <span aria-live="polite" className="text-sm font-semibold text-zinc-400">{filteredPlayers.length}명</span>
        </div>
        <div className="col-span-2 lg:order-last lg:col-span-1">
          <PlayerSearch value={search} onChange={setSearch} />
        </div>
        <PlayerPositionTabs
          positions={positions}
          selectedPosition={selectedPosition}
          onSelect={setSelectedPosition}
          className="col-span-2 max-w-none lg:col-span-1"
        />
      </div>

      {/* Player List */}
      <div key={selectedPosition}>
        {search && !filteredPlayers.length ? <p role="status" className="py-12 text-center text-zinc-400">조건에 맞는 선수가 없습니다.</p> : <PlayerList players={filteredPlayers} />}
      </div>
    </div>
  );
}
