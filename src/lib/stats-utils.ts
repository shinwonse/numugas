import { calculateRankingsWithTies } from '@/lib/calculate-rankings-with-ties';
import type { Stat } from '@/types/stats';

interface CategoryConfig {
  category: string;
  key: string;
}

export function groupByField<T extends Record<string, any>>(
  data: T[],
  field: keyof T & string,
): Record<string, T[]> {
  return data.reduce<Record<string, T[]>>((acc, row) => {
    const key = row[field] as string;
    (acc[key] ??= []).push(row);
    return acc;
  }, {});
}

export function sumNumericFields(
  records: Record<string, any>[],
  fields: readonly string[],
): Record<string, number> {
  return Object.fromEntries(
    fields.map((field) => [
      field,
      records.reduce((sum, cur) => sum + Number(cur[field] ?? 0), 0),
    ]),
  );
}

export function extractTopPlayers(
  data: Record<string, any>[],
  categories: CategoryConfig[],
  getTeam?: (p: Record<string, any>) => string,
): Stat[] {
  return categories.map(({ category, key }) => {
    const getValue = (p: Record<string, any>) => Number(p[key]);
    const sort = (a: Record<string, any>, b: Record<string, any>) =>
      getValue(b) - getValue(a);

    const topPlayers = [...data]
      .filter(
        (p) =>
          Number.isFinite(getValue(p)) &&
          getValue(p) > 0 &&
          typeof p.name === 'string' &&
          p.name.trim(),
      )
      .sort(sort);

    const playersWithValue = topPlayers.map((p) => ({
      name: p.name as string,
      number:
        p.back_number == null || p.back_number === ''
          ? undefined
          : Number(p.back_number),
      team: getTeam?.(p) ?? '',
      value: getValue(p),
    }));

    const players = calculateRankingsWithTies(playersWithValue);
    return { category, players };
  });
}
