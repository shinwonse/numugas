import { TEAM_HISTORY } from '@/data/history';

export function HistoryTimeline() {
  return (
    <section aria-label="팀 연혁" className="pb-14">
      {TEAM_HISTORY.map(({ year, events }) => (
        <div
          key={year}
          className="grid gap-5 border-t border-white/25 py-7 md:grid-cols-[30%_1fr] md:py-10"
        >
          <h2 className="font-score text-4xl text-[#ff424e] md:text-6xl">
            {year}
          </h2>
          <ul className="divide-y divide-white/10">
            {events.map(({ month, title, description }) => (
              <li
                key={title}
                className="grid grid-cols-[3rem_1fr] py-4 first:pt-0 last:pb-0 md:grid-cols-[6rem_1fr]"
              >
                <span className="pt-1 text-sm font-semibold tabular-nums text-zinc-400">
                  {month && String(month) + '월'}
                </span>
                <div>
                  <h3 className="text-lg font-bold md:text-xl">{title}</h3>
                  {description && (
                    <p className="mt-1 text-sm leading-relaxed text-zinc-400 md:text-base">
                      {description}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
