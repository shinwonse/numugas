import assert from 'node:assert/strict';
import test from 'node:test';

import { createJiti } from 'jiti';

const { trackHeader } = await createJiti(import.meta.url).import(
  '../src/lib/header-scroll.ts',
);

test('첫 화면에서는 헤더가 고정되고 충분히 내리면 숨는다', () => {
  const update = trackHeader(0);
  assert.equal(update(0), 'top');
  assert.equal(update(110), 'top');
  assert.equal(update(112), 'hidden');
});

test('방향이 조금 흔들려도 깜빡이지 않고 느린 스크롤은 누적한다', () => {
  const update = trackHeader(0);
  assert.equal(update(400), 'hidden');
  for (const y of [398, 396, 397, 393, 391]) assert.equal(update(y), 'hidden');
  assert.equal(update(390), 'pinned');
  for (const y of [392, 391, 400, 410, 421]) assert.equal(update(y), 'pinned');
  assert.equal(update(422), 'hidden');
  assert.equal(update(0), 'top');
});

test('스크롤을 복원해 진입하면 메뉴가 보이고 맨 위에서는 원래 크기로 돌아온다', () => {
  const update = trackHeader(800);
  assert.equal(update(800), 'pinned');
  assert.equal(update(817), 'pinned');
  assert.equal(update(15), 'top');
});

test('맨 아래에서는 하단 메뉴가 먼저 돌아오고 위로 10px 올리면 상단도 돌아온다', () => {
  const update = trackHeader(0);
  assert.equal(update(470, 500), 'hidden');
  assert.equal(update(499.5, 500), 'end');
  assert.equal(update(540, 500), 'end');
  assert.equal(update(495, 500), 'end');
  assert.equal(update(490, 500), 'pinned');
  assert.equal(update(330, 500), 'pinned');
  assert.equal(update(362, 500), 'hidden');
});

test('짧은 페이지에서는 메뉴가 사라지지 않고 화면 크기 변화도 반영한다', () => {
  const update = trackHeader(0);
  assert.equal(update(80, 80), 'top');
  assert.equal(update(350, 350), 'end');
  assert.equal(update(350, 700), 'hidden');
  assert.equal(update(350, 0), 'top');
});
