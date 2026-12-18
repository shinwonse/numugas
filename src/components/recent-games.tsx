import { toKstDateKey } from '@/lib/calendar-utils';
import { fetchTeamGameRecords } from '@/lib/fetchers/team-game-records';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

export async function RecentGames() {
  const { recent } = await fetchTeamGameRecords();
  if (!recent.length) return null;
  return (
    <section
      className="border-y border-white/10 bg-[#17171a]"
      aria-label="최근 경기 결과"
    >
      <div className="page-container flex flex-col py-4 md:flex-row md:items-center md:py-7">
        <div className="mb-2 flex items-center justify-between md:mb-0 md:block md:pr-7 lg:pr-12">
          <h2 className="text-base font-bold md:text-xl">최근 경기</h2>
          <Link
            href="/calendar"
            className="inline-flex items-center gap-1 py-1 text-xs font-medium text-zinc-400 hover:text-white md:mt-1"
          >
            전체 일정 <ArrowUpRight size={14} aria-hidden />
          </Link>
        </div>
        <ol className="flex min-w-0 flex-1 divide-x divide-white/15">
          {recent.map(({ id, startsAt, score, result, opponent }) => (
            <li
              key={id}
              className="min-w-0 flex-1 px-2 first:pl-0 last:pr-0 min-[380px]:px-3 md:border-l md:px-5 md:first:pl-5 lg:px-9 lg:first:pl-9"
            >
              <Link
                href={'/calendar/event/' + id}
                className="group block py-1 focus-visible:-outline-offset-2"
              >
                <div className="flex flex-col gap-1 text-xs lg:flex-row lg:items-center lg:gap-2 font-semibold text-zinc-400">
                  <time className="shrink-0" dateTime={startsAt}>
                    {toKstDateKey(startsAt).slice(5).replace('-', '.')}
                  </time>
                  <span className="truncate text-zinc-200 group-hover:underline">
                    vs {opponent.replace(/\s*\([^()]+\)$/, '') || opponent}
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-1.5 sm:gap-3">
                  <span className="font-score whitespace-nowrap text-[clamp(1.15rem,6.1vw,1.75rem)] leading-none md:text-4xl">
                    {score.ours} <span className="text-zinc-500">:</span>{' '}
                    {score.theirs}
                  </span>
                  <span
                    className={
                      result === '승'
                        ? 'text-sm font-bold text-[#ff585e]'
                        : 'text-sm font-bold text-zinc-400'
                    }
                  >
                    {result}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
