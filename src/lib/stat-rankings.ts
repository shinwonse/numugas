type Row = Record<string, unknown>;

function valueOfStat(value: unknown) {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

// 검색 전 순위를 계산한다. 예를 들어 1위가 두 명이라면 다음 순위는 3위다.
export function rankRows<T extends Row>(
  rows: readonly T[],
  key: string,
  order: 'asc' | 'desc',
) {
  const direction = order === 'asc' ? 1 : -1;
  const sorted = rows.map((row) => ({ row, value: valueOfStat(row[key]) }));
  sorted.sort((a, b) => {
    if (key === 'name')
      return (
        direction * String(a.row.name).localeCompare(String(b.row.name), 'ko')
      );
    if (a.value == null) return b.value == null ? 0 : 1;
    if (b.value == null) return -1;
    return direction * (a.value - b.value);
  });
  let rank = 0;
  return sorted.map(({ row, value }, i) => {
    if (i === 0 || sorted[i - 1].value !== value) rank = i + 1;
    return { row, rank: key === 'name' || value == null ? null : rank };
  });
}

export function leadersFor<T extends Row>(rows: readonly T[], key: string) {
  const best = Math.max(0, ...rows.map((row) => valueOfStat(row[key]) ?? 0));
  return best > 0 ? rows.filter((row) => valueOfStat(row[key]) === best) : [];
}
