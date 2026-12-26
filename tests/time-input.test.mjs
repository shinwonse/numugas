import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { createJiti } from 'jiti';

const load = createJiti(import.meta.url, {
  alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) },
});
const { normalizeTime } = await load.import('../src/lib/calendar-utils.ts');
const { clubEventFormToPayload, emptyClubEventForm } = await load.import(
  '../src/lib/club-events-client.ts',
);

test('숫자 입력과 콜론 입력을 같은 24시간제 시각으로 바꾼다', () => {
  for (const raw of ['930', '0930', '9:30', '09:30']) {
    assert.equal(normalizeTime(raw), '09:30');
  }
  assert.equal(normalizeTime('0000'), '00:00');
  assert.equal(normalizeTime('1937'), '19:37');
  assert.equal(normalizeTime('2359'), '23:59');
});

const form = {
  ...emptyClubEventForm('2026-12-26'),
  title: '정기 훈련',
  startTime: '930',
  endTime: '10:07',
};

test('시간 순서는 변환 후 비교하고 저장 시 한국 시간대를 유지한다', () => {
  const { payload } = clubEventFormToPayload(form);
  assert.equal(payload.starts_at, '2026-12-26T09:30:00+09:00');
  assert.equal(payload.ends_at, '2026-12-26T10:07:00+09:00');
  assert.ok(clubEventFormToPayload({ ...form, endTime: '929' }).error);
});

test('유효하지 않은 시각은 저장하지 않고 선택 항목과 종일 처리를 유지한다', () => {
  for (const raw of ['9', '19:', '19:6', '2400', '12:60', '00:00:00']) {
    assert.equal(normalizeTime(raw), '');
    assert.ok(clubEventFormToPayload({ ...form, startTime: raw }).error);
    assert.ok(clubEventFormToPayload({ ...form, endTime: raw }).error);
  }
  assert.equal(
    clubEventFormToPayload({ ...form, endTime: '' }).payload.ends_at,
    null,
  );
  const { payload } = clubEventFormToPayload({
    ...form,
    allDay: true,
    startTime: '19:',
  });
  assert.equal(payload.starts_at, '2026-12-26T00:00:00+09:00');
  assert.equal(payload.ends_at, null);
});
