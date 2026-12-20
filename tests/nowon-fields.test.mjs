import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import ts from 'typescript';

const source = ts.transpileModule(
  readFileSync(new URL('../src/lib/nowon-fields.ts', import.meta.url), 'utf8'),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  },
).outputText;

const module = { exports: {} };
new Function('module', 'exports', source)(module, module.exports);
const utils = module.exports;

test('kstClock converts UTC to KST date and hour', () => {
  assert.deepEqual(utils.kstClock(new Date('2026-12-06T12:15:00Z')), {
    dateKey: '2026-12-06',
    hour: 21,
  });
  // UTC로는 전날이어도 KST로는 다음 날
  assert.deepEqual(utils.kstClock(new Date('2026-12-06T16:00:00Z')), {
    dateKey: '2026-12-07',
    hour: 1,
  });
});

test('bookableDates covers the rest of this month before the 19th', () => {
  const dates = utils.bookableDates({ dateKey: '2026-12-06', hour: 9 });
  assert.equal(dates[0], '2026-12-06');
  assert.equal(dates.at(-1), '2026-12-31');
  assert.equal(dates.length, 26);
});

test('bookableDates skips today after 18:00', () => {
  const dates = utils.bookableDates({ dateKey: '2026-12-06', hour: 18 });
  assert.equal(dates[0], '2026-12-07');
});

test('bookableDates opens next month from the 19th, across the year boundary', () => {
  const dates = utils.bookableDates({ dateKey: '2026-12-19', hour: 9 });
  assert.equal(dates[0], '2026-12-19');
  assert.equal(dates.at(-1), '2027-01-31');

  const feb = utils.bookableDates({ dateKey: '2027-01-20', hour: 9 });
  assert.equal(feb.at(-1), '2027-02-28');
});

test('defaultDate picks the nearest weekend day', () => {
  // 2026-12-07은 월요일, 12-12는 토요일
  assert.equal(utils.defaultDate(['2026-12-07', '2026-12-08', '2026-12-12', '2026-12-13']), '2026-12-12');
  assert.equal(utils.defaultDate(['2026-12-07', '2026-12-08']), '2026-12-07');
  assert.equal(utils.defaultDate([]), null);
});

test('slotRanges builds 2-hour slots from the site timetable', () => {
  assert.deepEqual(utils.slotRanges(8, 2, 5), [
    { start: 8, end: 10 },
    { start: 10, end: 12 },
    { start: 12, end: 14 },
    { start: 14, end: 16 },
    { start: 16, end: 18 },
  ]);
  assert.deepEqual(utils.slotRanges(6, 2, 0), []);
});

test('isPastSameDayCutoff only blocks today slots starting within 4 hours', () => {
  const clock = { dateKey: '2026-12-06', hour: 10 };
  assert.equal(utils.isPastSameDayCutoff('2026-12-06', 12, clock), true);
  assert.equal(utils.isPastSameDayCutoff('2026-12-06', 14, clock), false);
  assert.equal(utils.isPastSameDayCutoff('2026-12-07', 6, clock), false);
});

test('parseDayStatus maps the site day state codes', () => {
  assert.equal(utils.parseDayStatus('0'), 'open');
  assert.equal(utils.parseDayStatus('1'), 'full');
  assert.equal(utils.parseDayStatus('2'), 'closed');
  assert.equal(utils.parseDayStatus('3'), 'unavailable');
  assert.equal(utils.parseDayStatus(undefined), 'unavailable');
});

test('reserveUrl points to the field reservation page', () => {
  assert.equal(
    utils.reserveUrl(116),
    'https://reservation.nowonsc.kr/sports/reserve_date?cate1=8&cate2=116',
  );
});
