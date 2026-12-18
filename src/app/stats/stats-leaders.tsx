'use client';

import { leadersFor } from '@/lib/stat-rankings';
import Link from 'next/link';
import type { StatsType } from './stats-columns';

type Row = Record<string, unknown>;

/** 1위를 보여주는 부문 (누적 기록만: 비율 기록은 규정 타석 없이 1위를 뽑으면 왜곡된다) */
const LEADER_CATEGORIES: Record<
  StatsType,
  Array<{ key: string; label: string }>
> = {
  batter: [
    { key: 'hits', label: '안타' },
    { key: 'homeruns', label: '홈런' },
    { key: 'rbi', label: '타점' },
    { key: 'stolenbases', label: '도루' },
  ],
  pitcher: [
    { key: 'wins', label: '승리' },
    { key: 'strikeouts', label: '탈삼진' },
    { key: 'innings', label: '이닝' },
    { key: 'saves', label: '세이브' },
  ],
};

/** 값이 바뀌면(시즌·리그 전환) 아래에서 다시 밀려 올라온다 */
function LeaderValue({ value }: { value: string }) {
  return (
    <span className="block overflow-hidden">
      <span
        key={value}
        className="font-score block py-0.5 text-3xl leading-none text-white motion-safe:animate-[rise-in_.4s_ease-out_both] md:text-5xl"
      >
        {value}
      </span>
    </span>
  );
}

/** 기록 표 위의 부문별 1위 */
export function StatsLeaders({ type, rows }: { type: StatsType; rows: Row[] }) {
  const leaders = LEADER_CATEGORIES[type].flatMap((category) => {
    const players = leadersFor(rows, category.key);
    return players.length
      ? [{ ...category, players, value: String(players[0][category.key]) }]
      : [];
  });

  if (leaders.length === 0) return null;

  return (
    // 상자 배경 없이 페이지 위에 바로 놓고, 부문 사이는 왼쪽 세로선으로만 나눈다
    <div className="grid grid-flow-col auto-cols-fr divide-x divide-white/15 py-2">
      {leaders.map((leader) => (
        <div
          key={leader.key}
          className="relative flex flex-col gap-1.5 pl-2 first:pl-0 min-[380px]:pl-3 md:pl-6"
        >
          <span className="text-[11px] sm:text-xs font-semibold text-red-400">
            {leader.label} {leader.players.length > 1 ? '공동 ' : ''}1위
          </span>
          <LeaderValue value={leader.value} />
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm font-semibold text-white/80">
            {leader.players.map((player, i) => {
              const name = String(player.name);
              const key = name + String(i);
              return typeof player.profileNumber === 'number' ? (
                <Link
                  key={key}
                  href={'/players/' + String(player.profileNumber) + '#' + type}
                  prefetch={false}
                  className={
                    leader.players.length === 1
                      ? 'after:absolute after:inset-0 hover:underline'
                      : 'hover:underline'
                  }
                >
                  {name}
                </Link>
              ) : (
                <span key={key}>{name}</span>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
