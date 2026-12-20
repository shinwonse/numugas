'use client';

import { PlayerSearch } from '@/components/player-search';
import { rankRows } from '@/lib/stat-rankings';
import { matchesPlayer, parseJersey } from '@/lib/player-directory';
import Link from 'next/link';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/cn';
import {
  LEAGUES,
  LEAGUE_LABELS,
  getLeaguesForSeason,
  type League,
} from '@/lib/leagues';
import { CAREER_SEASON, getStatsSeasons } from '@/lib/seasons';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { STATS_TABLES, type StatsType } from './stats-columns';
import { StatsLeaders } from './stats-leaders';
import { StatsTableRowsSkeleton } from './stats-skeleton';
import { useStatsNavigation } from './use-stats-navigation';

const SEASONS = getStatsSeasons();
const rowStyles = Array.from({ length: 9 }, (_, i) => ({
  animation: `row-in 0.22s ease-out ${String(i * 0.016)}s backwards`,
}));

const selectTriggerClass = cn(
  'flex-1 sm:flex-none sm:w-36 h-11 text-sm',
  'bg-white/[.035]',
  'border-white/15 hover:border-white/30',
  'rounded-md transition-all duration-200',
  'cursor-pointer',
);

type Row = Record<string, unknown>;

/** 타자/투수 기록 표 (시즌·리그 선택, 이름 검색, 열 정렬) */
export function StatsTable({
  type,
  season,
  league,
  initialData,
}: {
  type: StatsType;
  season: string;
  league: League | undefined;
  initialData: Row[];
}) {
  const {
    columns: allColumns,
    summary,
    defaultSort,
    highlight,
    format,
  } = STATS_TABLES[type];
  const [expanded, setExpanded] = useState(true);
  // 요약과 전체 보기의 첫 열 순서를 맞춰, 펼친 상태에서도 주요 기록을 먼저 보여 준다.
  const columns = useMemo(() => {
    const first = summary.flatMap((key) => allColumns.filter((c) => c.value === key));
    return expanded
      ? [...first, ...allColumns.filter((c) => !summary.includes(c.value))]
      : first;
  }, [allColumns, expanded, summary]);
  const availableLeagues: League[] =
    season === CAREER_SEASON ? [...LEAGUES] : getLeaguesForSeason(season);
  const {
    isPending,
    showSkeleton,
    shownSeason,
    shownLeague,
    changeSeason,
    changeLeague,
  } = useStatsNavigation(type, season, league);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState(defaultSort);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const ranked = useMemo(
    () => rankRows(initialData, sortBy, sortOrder),
    [initialData, sortBy, sortOrder],
  );
  const filtered = ranked.filter(({ row }) =>
    matchesPlayer(
      typeof row.name === 'string' ? row.name : '',
      parseJersey(row.back_number) ?? parseJersey(row.profileNumber),
      search,
    ),
  );

  function handleSort(event: React.MouseEvent<HTMLButtonElement>) {
    const colValue = event.currentTarget.value;
    if (sortBy === colValue) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(colValue);
      setSortOrder(
        ['name', 'era', 'whip', 'opponent_avg'].includes(colValue)
          ? 'asc'
          : 'desc',
      );
    }
  }

  const toggleColumns = useCallback(() => {
    if (expanded && !summary.includes(sortBy)) {
      setSortBy(defaultSort);
      setSortOrder('desc');
    }
    setExpanded((prev) => !prev);
  }, [defaultSort, expanded, sortBy, summary]);

  // 숫자 열을 내림차순으로 볼 때만 상위 3명을 순위 색으로 강조한다
  const showPodium =
    sortBy !== 'name' && sortOrder === 'desc' && !search.trim();

  return (
    <div className="w-full space-y-4">
      {!showSkeleton && <StatsLeaders type={type} rows={initialData} />}

      {/* 모바일: 검색이 한 줄을 차지하고 아래에 시즌·리그 / sm 이상: 한 줄 */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Select value={shownSeason} onValueChange={changeSeason}>
          <SelectTrigger className={selectTriggerClass} aria-label="시즌">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SEASONS.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {availableLeagues.length > 0 && (
          <Select value={shownLeague} onValueChange={changeLeague}>
            <SelectTrigger className={selectTriggerClass} aria-label="리그">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">전체 리그</SelectItem>
              {availableLeagues.map((l) => (
                <SelectItem key={l} value={l}>
                  {LEAGUE_LABELS[l]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <div className="order-first w-full sm:mr-auto sm:w-64">
          <PlayerSearch value={search} onChange={setSearch} />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <p role="status" className="text-[13px] font-medium text-zinc-400">
          {showSkeleton
            ? '불러오는 중'
            : '총 ' + String(filtered.length) + '명'}
        </p>
        <button
          type="button"
          onClick={toggleColumns}
          aria-expanded={expanded}
          aria-controls="record-table"
          className="flex items-center gap-1 py-2 text-[13px] font-semibold text-zinc-200 hover:text-white"
        >
          {expanded ? '주요 기록만 보기' : '전체 항목 보기'}
          {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </button>
      </div>
      <div
        className={cn(
          '-mx-5 sm:mx-0 border-y border-white/15 bg-[#101013] transition-opacity',
          isPending && !showSkeleton && 'opacity-60',
        )}
      >
        <Table
          id="record-table"
          aria-label={type === 'batter' ? '타자 기록' : '투수 기록'}
          className={cn(
            'w-full tabular-nums',
            expanded && 'min-w-max cursor-grab select-none active:cursor-grabbing',
          )}
        >
          <TableHeader>
            <TableRow className="border-b border-white/10 bg-[#19191d] hover:bg-[#19191d]">
              {columns.map((col, idx) => {
                const active = sortBy === col.value;
                return (
                  <TableHead
                    key={col.value}
                    aria-sort={
                      active
                        ? sortOrder === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : 'none'
                    }
                    className={cn(
                      'h-11 p-0 transition-colors duration-300',
                      idx !== 0 && 'relative',
                      expanded && idx !== 0 && 'min-w-16',
                      active && 'bg-red-500/[0.08]',
                      idx === 0 && 'sticky left-0 z-10 bg-[#0a0a0f]',
                    )}
                  >
                    <button
                      type="button"
                      value={col.value}
                      onClick={handleSort}
                      className={cn(
                        'flex h-full w-full cursor-pointer items-center justify-center gap-0.5 whitespace-nowrap px-1 sm:px-3',
                        'text-[11px] sm:text-xs font-semibold',
                        active
                          ? 'text-red-300'
                          : 'text-zinc-300 hover:text-white',
                        'transition-colors duration-200',
                      )}
                    >
                      {col.value === 'era'
                        ? season === CAREER_SEASON
                          ? 'ERA/9'
                          : 'ERA'
                        : col.label}
                      {active && (
                        <span
                          aria-hidden
                          className="absolute inset-x-2 bottom-0 h-0.5 bg-red-500 motion-safe:animate-[scale-in-x_.4s_cubic-bezier(.16,1,.3,1)_both]"
                        />
                      )}
                      {active &&
                        (sortOrder === 'asc' ? (
                          <ChevronUp className="w-3.5 h-3.5 text-red-400" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-red-400" />
                        ))}
                    </button>
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          {/* 정렬이 바뀌면 본문을 다시 그려 행 등장 애니메이션을 재생한다 */}
          <TableBody key={`${sortBy}-${sortOrder}`} aria-busy={isPending}>
            {showSkeleton ? (
              <StatsTableRowsSkeleton columns={columns.length} />
            ) : filtered.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="p-0 text-sm text-zinc-400"
                >
                  <span className="sticky left-0 block w-fit px-5 py-12">
                    {search ? '검색 결과가 없습니다.' : '기록이 없습니다.'}
                  </span>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map(({ row, rank }, i) => (
                <TableRow
                  key={`${String(row.name)}-${String(row.season)}-${String(i)}`}
                  className={cn(
                    'group border-b border-white/[0.03]',
                    'transition-colors duration-150',
                    'hover:bg-red-500/[0.05]',
                    i % 2 === 0 ? 'bg-transparent' : 'bg-white/[0.015]',
                  )}
                  style={
                    search.trim()
                      ? undefined
                      : rowStyles[Math.min(i, rowStyles.length - 1)]
                  }
                >
                  {columns.map((col, idx) => {
                    const isName = col.value === 'name';
                    const value = row[col.value];
                    const display = format
                      ? format(col.value, value)
                      : (value as string | number);
                    return (
                      <TableCell
                        key={col.value}
                        className={cn(
                          'whitespace-nowrap text-center py-3 text-[13px] sm:text-sm',
                          expanded ? 'px-3' : 'px-1 sm:px-3',
                          isName
                            ? 'text-white font-semibold'
                            : highlight.includes(col.value)
                              ? 'text-gray-200 font-medium'
                              : 'text-gray-400',
                          sortBy === col.value &&
                            'bg-red-500/[0.06] font-bold text-white',
                          idx === 0 &&
                            'sticky left-0 z-10 bg-[#0a0a0f] text-left group-hover:bg-[#140a0c]',
                        )}
                      >
                        {isName ? (
                          <span className="flex items-center gap-1 sm:gap-2">
                            <span
                              className={cn(
                                'w-4 text-right text-[11px] font-medium',
                                showPodium &&
                                  rank != null &&
                                  rank <= 3 &&
                                  Number(row[sortBy]) > 0
                                  ? 'text-red-400'
                                  : 'text-zinc-400',
                              )}
                            >
                              {rank}
                            </span>
                            {typeof row.profileNumber === 'number' ? (
                              <Link
                                draggable={false}
                                prefetch={false}
                                href={
                                  '/players/' +
                                  String(row.profileNumber) +
                                  '#' +
                                  type
                                }
                                className="after:absolute after:inset-0 hover:underline underline-offset-4"
                              >
                                {display}
                              </Link>
                            ) : (
                              display
                            )}
                          </span>
                        ) : (
                          display
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
