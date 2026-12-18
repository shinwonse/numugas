interface RosterEntry {
  name: string;
  number: number;
}

// 통산 기록에는 등번호가 없을 수 있다. 동명이인이나 등번호가 바뀐 선수는 잘못 연결하지 않는다.
export function indexRoster(players: readonly RosterEntry[]) {
  const byName = new Map<string, number | null>();
  for (const player of players) {
    const name = player.name.trim();
    byName.set(name, byName.has(name) ? null : player.number);
  }
  return byName;
}

export function resolveNumber(
  index: ReadonlyMap<string, number | null>,
  name: string,
  recordedNumber?: unknown,
) {
  const number = index.get(name.trim());
  if (number == null || !Number.isInteger(number)) return undefined;
  if (
    recordedNumber != null &&
    !(typeof recordedNumber === 'string' && !recordedNumber.trim()) &&
    parseJersey(recordedNumber) !== number
  )
    return undefined;
  return number;
}

export function parseJersey(value: unknown) {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0)
    return value;
  if (typeof value === 'string' && /^\d+$/.test(value.trim()))
    return Number(value);
  return undefined;
}

export function matchesPlayer(
  name: string,
  number: number | undefined,
  query: string,
) {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return true;
  if (/^#?\d+$/.test(keyword)) {
    return number !== undefined && number === Number(keyword.replace('#', ''));
  }
  return name.toLowerCase().includes(keyword);
}
