import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { createJiti } from 'jiti';

const load = createJiti(import.meta.url, {
  alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) },
});
const { indexRoster, resolveNumber, matchesPlayer, parseJersey } =
  await load.import('../src/lib/player-directory.ts');
const { leadersFor, rankRows } = await load.import(
  '../src/lib/stat-rankings.ts',
);
const { extractTopPlayers } = await load.import('../src/lib/stats-utils.ts');
const { formatStat } = await load.import('../src/app/stats/stats-columns.ts');

test('프로필은 이름과 기록의 등번호가 일치하는 경우에 연결한다', () => {
  const roster = indexRoster([
    { name: '김선수 ', number: 11 },
    { name: '박선수', number: 0 },
  ]);
  assert.equal(resolveNumber(roster, '김선수', '011'), 11);
  assert.equal(resolveNumber(roster, '김선수'), 11);
  assert.equal(resolveNumber(roster, '김선수', 1), undefined);
  assert.equal(resolveNumber(roster, '이선수', 11), undefined);
  assert.equal(resolveNumber(roster, '박선수', '0'), 0);
  assert.equal(resolveNumber(roster, '박선수', false), undefined);
});

test('동명이인은 추측해서 연결하지 않는다', () => {
  const roster = indexRoster([
    { name: '강선수', number: 11 },
    { name: ' 강선수', number: 31 },
  ]);
  assert.equal(resolveNumber(roster, '강선수'), undefined);
  assert.equal(resolveNumber(roster, '강선수', 11), undefined);
});

test('검색어는 이름 일부 또는 정확한 등번호로 해석한다', () => {
  assert.ok(matchesPlayer('양선수', 11, '  양선 '));
  assert.ok(matchesPlayer('양선수', 11, '#011'));
  assert.ok(!matchesPlayer('양선수', 11, '1'));
  assert.ok(matchesPlayer('양선수', 0, '0'));
  assert.ok(!matchesPlayer('양선수', parseJersey(''), '0'));
  assert.equal(parseJersey('03'), 3);
});

test('기록이 없을 때 홈과 기록 페이지 모두 1위를 비운다', () => {
  const rows = [0, null, undefined, '', Infinity, 'NaN'].map((saves) => ({
    name: '가',
    saves,
  }));
  const categories = [{ category: '세이브', key: 'saves' }];
  assert.deepEqual(leadersFor(rows, 'saves'), []);
  assert.deepEqual(extractTopPlayers(rows, categories)[0].players, []);
});

test('공동 1위 다음은 3위이며 검색해도 원래 순위를 유지한다', () => {
  const rows = [
    { name: '가', hits: 3 },
    { name: '나', hits: '7' },
    { name: '다', hits: 7 },
    { name: '라', hits: 0 },
  ];
  const ranked = rankRows(rows, 'hits', 'desc');
  assert.deepEqual(
    ranked.map((r) => r.rank),
    [1, 1, 3, 4],
  );
  assert.equal(
    ranked.filter((r) => matchesPlayer(r.row.name, undefined, '가'))[0].rank,
    3,
  );
  assert.deepEqual(
    leadersFor(rows, 'hits').map((r) => r.name),
    ['나', '다'],
  );
  const leaders = extractTopPlayers(rows, [
    { key: 'hits', category: '안타' },
  ])[0].players;
  assert.deepEqual(
    leaders.map((r) => r.rank),
    [1, 1, 3],
  );
  assert.equal(rows[0].name, '가');
});

test('평균자책 오름차순에서는 0과 결측치를 구별한다', () => {
  const rows = [{ era: null }, { era: '1.20' }, { era: 0 }];
  const ranked = rankRows(rows, 'era', 'asc');
  assert.deepEqual(
    ranked.map((r) => r.row.era),
    [0, '1.20', null],
  );
  assert.deepEqual(
    ranked.map((r) => r.rank),
    [1, 2, null],
  );
  assert.equal(formatStat('era', 0), '0.00');
  assert.equal(formatStat('era', null), '–');
  assert.equal(formatStat('avg', 0.3), '0.300');
  assert.equal(formatStat('innings', '37.0'), '37.0');
});
