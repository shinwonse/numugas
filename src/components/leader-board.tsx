import Link from 'next/link';
import type { Stat } from '@/types/stats';

const delays = [
  '[animation-delay:0ms]',
  '[animation-delay:45ms]',
  '[animation-delay:90ms]',
  '[animation-delay:135ms]',
];

export function LeaderBoard({
  stats,
  view,
}: {
  stats: Stat[];
  view: 'batter' | 'pitcher';
}) {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-7 md:grid-cols-4 md:gap-x-8">
      {stats.map(({ category, players }, index) => {
        return (
          <section
            key={category}
            className={
              'border-t border-white/30 pt-3 motion-safe:animate-[row-in_.32s_both] ' +
              delays[index % 4]
            }
          >
            <h3 className="text-sm font-bold text-zinc-400">{category}</h3>
            {players.length === 0 && (
              <p className="py-4 text-sm text-zinc-400">기록 없음</p>
            )}
            <ol>
              {players.map(({ name, rank, value, number }) => (
                <li
                  key={String(rank) + name}
                  className="relative flex min-h-11 items-center gap-2 border-b border-white/10 py-2 text-sm md:gap-3 md:py-3"
                >
                  <span
                    className={
                      rank !== 1
                        ? 'text-xs text-zinc-400'
                        : 'font-score text-lg text-red-500'
                    }
                  >
                    {rank}
                  </span>
                  <span
                    className={
                      rank !== 1
                        ? 'flex-1 text-zinc-300'
                        : 'flex-1 text-base font-bold md:text-xl'
                    }
                  >
                    {number == null ? (
                      name
                    ) : (
                      <Link
                        href={'/players/' + String(number) + '#' + view}
                        prefetch={false}
                        className="hover:underline underline-offset-4 after:absolute after:inset-0"
                      >
                        {name}
                      </Link>
                    )}
                  </span>
                  <span
                    className={
                      rank !== 1
                        ? 'font-semibold tabular-nums'
                        : 'font-score text-3xl lg:text-4xl'
                    }
                  >
                    {category === '이닝' ? value.toFixed(1) : value}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
