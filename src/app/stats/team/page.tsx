import { fetchOpponentRecords } from '@/lib/fetchers/opponents';
import { fetchTeamCareerStats } from '@/lib/fetchers/team-career-stats';
import { fetchTeamGameRecords } from '@/lib/fetchers/team-game-records';
import { fetchTeamSeasonRecords } from '@/lib/fetchers/team-stats';
import { formatWinLoss, formatWinRate } from '@/lib/opponents';
import type { Metadata } from 'next/types';
import { Suspense, type ReactNode } from 'react';
import { OpponentList, OpponentListFromParams } from './opponent-list';

function barStyle(delay: number) {
  return {
    animation: `scale-in-x 0.9s cubic-bezier(0.16, 1, 0.3, 1) ${String(delay + 0.2)}s both`,
  };
}
function proportion(value: number, total: number) {
  return { width: `${String((value / total) * 100)}%` };
}
function seasonStyle(i: number) {
  return { animation: `row-in 0.4s ease-out ${String(i * 0.05)}s both` };
}

export const revalidate = 300;

export const metadata: Metadata = {
  title: '팀 기록',
  description:
    '담장NUMUGAS의 통산·시즌별 팀 성적과 상대팀별 승패, 득실점, 맞대결 기록을 확인하세요.',
};

const CARD = 'border-t border-white/15 bg-[#111114]';
const LABEL = 'text-xs font-medium text-zinc-400';

function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-4 space-y-3">
      <h2 className="flex items-center gap-3 px-1 text-sm font-bold text-white">
        <span aria-hidden className="h-3.5 w-1 bg-red-500" />
        {title}
      </h2>
      {children}
    </section>
  );
}

function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string | null }) {
  return (
    <div>
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-1 text-[clamp(15px,4.5vw,20px)] font-bold tabular-nums tracking-tight text-white md:text-2xl">
        {value}
      </dd>
      {sub && <dd className="text-[11px] tabular-nums text-zinc-400">{sub}</dd>}
    </div>
  );
}

const SUB_TITLE = 'px-4 pt-4 text-xs font-semibold text-zinc-400 md:px-5';

/** 한 줄에 4개씩 놓는 기록 묶음 */
function StatGroup({
  title,
  stats,
}: {
  title: string;
  stats: Array<{ label: string; value: ReactNode }>;
}) {
  return (
    <div className={CARD}>
      <h3 className={SUB_TITLE}>{title}</h3>
      <dl
        className={`grid ${stats.length < 4 ? 'grid-cols-2' : 'grid-cols-4'} gap-x-1 gap-y-4 px-1 py-4 text-center md:p-5`}
      >
        {stats.map((stat) => (
          <Stat key={stat.label} label={stat.label} value={stat.value} />
        ))}
      </dl>
    </div>
  );
}

/** 시즌 승·무·패 비율 막대 (CSS 애니메이션으로 왼쪽부터 차오른다) */
function SeasonBar({
  win,
  draw,
  lose,
  delay,
}: {
  win: number;
  draw: number;
  lose: number;
  delay: number;
}) {
  const total = win + draw + lose || 1;
  return (
    <div
      aria-hidden
      className="flex h-1.5 w-full origin-left gap-px overflow-hidden bg-white/[0.06]"
      style={barStyle(delay)}
    >
      <span className="bg-red-500" style={proportion(win, total)} />
      <span className="bg-white/40" style={proportion(draw, total)} />
    </div>
  );
}

const perGame = (runs: number, games: number) => (games ? (runs / games).toFixed(1) : '-');

export default async function TeamStatsPage() {
  // 실패는 throw → error.tsx. 빈 결과가 ISR 캐시에 남지 않는다.
  const [seasons, career, games, opponents] = await Promise.all([
    fetchTeamSeasonRecords(),
    fetchTeamCareerStats(),
    fetchTeamGameRecords(),
    fetchOpponentRecords(),
  ]);

  const total = seasons.reduce(
    (acc, r) => ({ win: acc.win + r.win, lose: acc.lose + r.lose, draw: acc.draw + r.draw }),
    { win: 0, lose: 0, draw: 0 },
  );
  const winRate = formatWinRate(total);

  const { battingStats, pitchingStats } = careerMetrics(career);

  return (
    <div className="w-full space-y-8">
      <nav className="flex gap-6 text-sm font-semibold text-zinc-300" aria-label="팀 기록 바로가기">
        {seasons.length > 0 && (
          <a href="#시즌별" className="py-2 hover:text-white">
            시즌별 성적 ↓
          </a>
        )}
        <a href="#상대" className="py-2 hover:text-white">
          상대 전적 ↓
        </a>
      </nav>
      <Section title="통산 기록">
        <dl className={`${CARD} grid grid-cols-[1fr_auto_1fr] gap-2 px-1 py-5 text-center md:p-6`}>
          <Stat label="경기" value={total.win + total.lose + total.draw} />
          <Stat label="전적" value={formatWinLoss(total)} sub={winRate && `승률 ${winRate}`} />
          <Stat label="상대 팀" value={opponents.length} />
        </dl>
        {games.games > 0 && (
          <div className={CARD}>
            <h3 className={SUB_TITLE}>경기</h3>
            <dl className="grid grid-cols-4 gap-x-1 gap-y-4 px-1 py-4 text-center md:p-5">
              <Stat
                label="득점"
                value={games.runsFor.toLocaleString()}
                sub={`경기당 ${perGame(games.runsFor, games.games)}`}
              />
              <Stat
                label="실점"
                value={games.runsAgainst.toLocaleString()}
                sub={`경기당 ${perGame(games.runsAgainst, games.games)}`}
              />
              <Stat
                label="득실차"
                value={`${games.runsFor >= games.runsAgainst ? '+' : ''}${String(games.runsFor - games.runsAgainst)}`}
              />
              <Stat label="최다 연승" value={games.longestWinStreak} />
            </dl>
          </div>
        )}
        <StatGroup title="타격" stats={battingStats} />
        <StatGroup title="투구" stats={pitchingStats} />
      </Section>

      {seasons.length > 0 && (
        <Section id="시즌별" title="시즌별 성적">
          <div className={`${CARD} overflow-hidden`}>
            <table className="w-full text-sm tabular-nums">
              <thead>
                <tr className="border-b border-white/[0.06] text-zinc-400">
                  <th scope="col" className="px-4 py-3 text-left font-medium md:px-5">
                    시즌
                  </th>
                  <th scope="col" className="px-2 py-3 text-right font-medium">
                    경기
                  </th>
                  <th scope="col" className="px-2 py-3 text-right font-medium">
                    승
                  </th>
                  <th scope="col" className="px-2 py-3 text-right font-medium">
                    패
                  </th>
                  <th scope="col" className="px-2 py-3 text-right font-medium">
                    무
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium md:px-5">
                    승률
                  </th>
                  <th scope="col" className="hidden w-1/4 px-4 py-3 md:table-cell md:px-5">
                    <span className="sr-only">승률 막대</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {seasons.map((r, i) => (
                  <tr
                    key={r.season}
                    className="text-white/80 transition-colors hover:bg-red-500/[0.05]"
                    style={seasonStyle(i)}
                  >
                    <th
                      scope="row"
                      className="px-4 py-3 text-left font-semibold text-white md:px-5"
                    >
                      {r.season}
                    </th>
                    <td className="px-2 py-3 text-right">{r.win + r.lose + r.draw}</td>
                    <td className="px-2 py-3 text-right">{r.win}</td>
                    <td className="px-2 py-3 text-right">{r.lose}</td>
                    <td className="px-2 py-3 text-right">{r.draw}</td>
                    <td className="px-4 py-3 text-right font-semibold text-white md:px-5">
                      {formatWinRate(r) ?? '-'}
                    </td>
                    <td className="hidden px-4 py-3 md:table-cell md:px-5">
                      <SeasonBar win={r.win} draw={r.draw} lose={r.lose} delay={i * 0.05} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      <Section id="상대" title="상대 전적">
        {/* ?team= 은 클라이언트에서 읽어 페이지는 정적으로 캐시한다 */}
        <Suspense fallback={<OpponentList records={opponents} />}>
          <OpponentListFromParams records={opponents} />
        </Suspense>
      </Section>
    </div>
  );
}

function careerMetrics(career: Awaited<ReturnType<typeof fetchTeamCareerStats>>) {
  const battingStats = [
    { label: '타율', value: career.avg },
    { label: '출루율', value: career.obp },
    { label: '장타율', value: career.slg },
    { label: 'OPS', value: career.ops },
    { label: '안타', value: career.hits.toLocaleString() },
    { label: '2루타', value: career.doubles.toLocaleString() },
    { label: '3루타', value: career.triples.toLocaleString() },
    { label: '홈런', value: career.homeruns.toLocaleString() },
    { label: '타점', value: career.rbi.toLocaleString() },
    { label: '루타', value: career.totalbases.toLocaleString() },
    { label: '도루', value: career.stolenbases.toLocaleString() },
    { label: '볼넷', value: career.walks.toLocaleString() },
  ];
  const pitchingStats = [
    { label: '승리', value: career.wins.toLocaleString() },
    { label: '세이브', value: career.saves.toLocaleString() },
    { label: '이닝', value: career.innings },
    { label: '탈삼진', value: career.strikeouts.toLocaleString() },
  ];

  return { battingStats, pitchingStats };
}
