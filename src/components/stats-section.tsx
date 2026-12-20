'use client';

import { SectionTitle } from '@/components/animated/section-title';
import { useIntersectionObserver } from '@/hooks/use-intersection-observer';
import { cn } from '@/lib/cn';
import { TEAM_STATS_HREF } from '@/lib/opponents';
import type { TeamCareerStats } from '@/types/stats';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';

function segmentStyle(
  segment: { value: number },
  total: number,
  isInView: boolean,
  i: number,
) {
  return {
    width: `${String((segment.value / total) * 100)}%`,
    transform: isInView ? 'scaleX(1)' : 'scaleX(0)',
    transition: `transform 0.65s cubic-bezier(0.16, 1, 0.3, 1) ${String(i * 0.12)}s`,
  };
}

interface StatsSectionProps {
  teamTotalStats: {
    win_rate: string;
    win: number;
    lose: number;
    draw: number;
  };
  teamCareerStats: TeamCareerStats;
  longestWinStreak: number;
  /** 경기 점수 합계 */
  runsFor: number;
}

/** 승·무·패 비율 막대: 화면에 들어오면 각 구간이 차례로 차오른다 */
function RecordBar({
  win,
  draw,
  lose,
  isInView,
}: {
  win: number;
  draw: number;
  lose: number;
  isInView: boolean;
}) {
  const total = win + draw + lose || 1;
  const segments = [
    { key: 'win', value: win, className: 'bg-red-500' },
    { key: 'draw', value: draw, className: 'bg-white/40' },
    { key: 'lose', value: lose, className: 'bg-white/10' },
  ];

  return (
    <div
      className="flex h-2 w-full gap-0.5 overflow-hidden"
      role="img"
      aria-label={`${String(win)}승 ${String(draw)}무 ${String(lose)}패`}
    >
      {segments.map((segment, i) => (
        <span
          key={segment.key}
          className={cn('h-full origin-left', segment.className)}
          style={segmentStyle(segment, total, isInView, i)}
        />
      ))}
    </div>
  );
}

export function StatsSection({
  teamTotalStats,
  teamCareerStats,
  longestWinStreak,
  runsFor,
}: StatsSectionProps) {
  const { ref, isInView } = useIntersectionObserver({ threshold: 0.15 });
  const records = [
    { name: '승', value: teamTotalStats.win, accent: true },
    { name: '무', value: teamTotalStats.draw, accent: false },
    { name: '패', value: teamTotalStats.lose, accent: false },
  ];

  const teamStats = [
    { name: '팀 타율', value: teamCareerStats.avg },
    { name: '팀 OPS', value: teamCareerStats.ops },
    { name: '안타', value: teamCareerStats.hits },
    { name: '홈런', value: teamCareerStats.homeruns },
    { name: '득점', value: runsFor },
    { name: '탈삼진', value: teamCareerStats.strikeouts },
    { name: '도루', value: teamCareerStats.stolenbases },
    { name: '최다 연승', value: longestWinStreak },
  ];

  return (
    <section
      id="통계"
      ref={ref as React.RefObject<HTMLElement>}
      className="page-container pt-12 md:pt-16"
    >
      <SectionTitle
        title="팀 통산 기록"
        action={
          <Link
            href={TEAM_STATS_HREF}
            className="inline-flex items-center gap-1 py-2 text-[13px] font-semibold text-zinc-300 hover:text-white md:text-sm"
          >
            시즌별 성적·상대 전적
            <ChevronRight aria-hidden size={16} />
          </Link>
        }
      />
      <div className="grid items-center gap-8 border-y border-white/15 py-7 md:grid-cols-[.85fr_1fr] md:gap-12 md:py-9">
        <div>
          <dl className="flex items-end justify-between gap-2">
            <div>
              <dt className="text-sm font-medium text-zinc-400">승률</dt>
              <dd className="font-score mt-2 text-6xl leading-none md:text-7xl">
                {teamTotalStats.win_rate}
              </dd>
            </div>
            {records.map((record) => (
              <div key={record.name}>
                <dt className="text-sm font-medium text-zinc-400">
                  {record.name}
                </dt>
                <dd
                  className={cn(
                    'font-score mt-2 text-4xl md:text-5xl',
                    record.accent && 'text-[#ff414c]',
                  )}
                >
                  {record.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-6">
            <RecordBar {...teamTotalStats} isInView={isInView} />
          </div>
        </div>
        <dl className="grid grid-cols-4 gap-y-6 md:border-l md:border-white/15 md:pl-8 lg:pl-12">
          {teamStats.map(({ name, value }) => (
            <div key={name}>
              <dt className="text-xs font-medium text-zinc-400 md:text-sm">
                {name}
              </dt>
              <dd className="mt-1 text-xl font-bold tabular-nums tracking-tight lg:text-2xl">
                {String(value).replace(/^0\./, '.')}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
