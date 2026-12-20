import { TableScroll } from '@/components/table-scroll';
import {
  formatStat,
  STATS_TABLES,
  type StatsType,
} from '@/app/stats/stats-columns';

export type StatLine = Record<string, string | number | null>;
export type SeasonLine = StatLine & { season: number };

const fields = {
  batter: {
    primary: ['avg', 'hits', 'homeruns', 'rbi'],
    detail: [
      'games',
      'plateappearances',
      'atbats',
      'runs',
      'onbasepercentage',
      'sluggingpercentage',
      'stolenbases',
      'walks',
      'strikeouts',
    ],
  },
  pitcher: {
    primary: ['era', 'wins', 'strikeouts', 'innings'],
    detail: [
      'games',
      'losses',
      'saves',
      'holds',
      'winrate',
      'hits',
      'walks',
      'whip',
    ],
  },
};

function columnsFor(type: StatsType) {
  const columns = STATS_TABLES[type].columns.filter(
    (col) => col.value !== 'name',
  );
  return type === 'pitcher'
    ? [...columns, { value: 'pitches', label: '투구수' }]
    : columns;
}

export function PlayerKeyStats({
  type,
  stats,
}: {
  type: StatsType;
  stats: StatLine;
}) {
  const labels = new Map(columnsFor(type).map((c) => [c.value, c.label]));
  if (type === 'pitcher') labels.set('wins', '승리');
  if (type === 'pitcher') labels.set('era', 'ERA (9이닝)');
  const { primary, detail } = fields[type];
  return (
    <>
      <dl className="grid grid-cols-4 divide-x divide-white/15 border-y border-white/20 py-4">
        {primary.map((key) => (
          <div key={key} className="pl-2 first:pl-0 sm:pl-6">
            <dt className="text-xs font-semibold text-zinc-300">
              {labels.get(key)}
            </dt>
            <dd className="font-score mt-2 text-[clamp(1.5rem,7.2vw,2.75rem)] leading-tight motion-safe:animate-[row-in_.32s_both]">
              {stats[key] ?? '–'}
            </dd>
          </div>
        ))}
      </dl>
      <dl className="grid grid-cols-3 gap-x-3 gap-y-4 py-5 sm:grid-cols-4 md:gap-x-6">
        {detail.map((key) => (
          <div
            key={key}
            className="flex flex-col gap-1 min-[440px]:flex-row min-[440px]:items-baseline min-[440px]:justify-between"
          >
            <dt className="text-xs text-zinc-400">{labels.get(key)}</dt>
            <dd className="text-sm font-bold tabular-nums">
              {stats[key] ?? '–'}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

export function SeasonTable({
  type,
  rows,
}: {
  type: StatsType;
  rows: SeasonLine[];
}) {
  const columns = columnsFor(type);
  return (
    <TableScroll label="연도별 기록">
      <table className="w-full cursor-grab select-none whitespace-nowrap text-center text-sm tabular-nums active:cursor-grabbing">
        <thead className="text-xs text-zinc-300">
          <tr>
            <th scope="col" className="sticky left-0 bg-zinc-900 px-3 py-3">
              연도
            </th>
            {columns.map((col) => (
              <th key={col.value} scope="col" className="bg-zinc-900 px-3">
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...rows].reverse().map((row) => (
            <tr key={row.season} className="border-b border-white/10">
              <th scope="row" className="sticky left-0 bg-[#111114] px-3 py-3">
                {row.season}
              </th>
              {columns.map((col) => (
                <td key={col.value} className="px-3">
                  {formatStat(col.value, row[col.value])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </TableScroll>
  );
}
