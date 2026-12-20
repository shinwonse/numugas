import assert from 'node:assert/strict';
import test from 'node:test';

import { createJiti } from 'jiti';

const { galleryFraming, galleryPhotos, shufflePhotos } = await createJiti(
  import.meta.url,
).import('../src/lib/photo-order.ts');

test('사진을 등록한 새 선수와 등번호 0도 자동으로 표시한다', () => {
  const photos = galleryPhotos([
    { number: 0, name: '가', photo_url: ' /zero.jpg ' },
    { number: 99, name: '나', photo_url: '/new.jpg' },
    { number: 1, name: '다', photo_url: null },
    { number: 2, name: '라', photo_url: '  ' },
    { number: 3, name: '마', photo_url: '/logo.webp' },
    { number: 4, name: '바', photo_url: '/placeholder-user.jpg' },
  ]);
  assert.deepEqual(photos, [
    { number: 0, name: '가', src: '/zero.jpg' },
    { number: 99, name: '나', src: '/new.jpg' },
  ]);
});

test('매 바퀴에 전원이 한 번씩 나오고 바퀴가 바뀔 때 같은 선수가 연속으로 나오지 않는다', () => {
  const players = Object.freeze(Array.from({ length: 27 }, (_, i) => i));
  let last;
  for (let round = 0; round < 100; round++) {
    const order = shufflePhotos(players, last);
    assert.equal(order.length, players.length);
    assert.deepEqual(new Set(order), new Set(players));
    assert.notEqual(order[0], last);
    last = order.at(-1);
  }
});

test('사진이 두 장 이하면 가능한 순서로만 재생한다', () => {
  assert.deepEqual(shufflePhotos([]), []);
  assert.deepEqual(shufflePhotos([0], 0), [0]);
  assert.deepEqual(shufflePhotos([0, 1], 0), [1, 0]);
  assert.deepEqual(shufflePhotos([0, 1], 1), [0, 1]);
});

test('홈 사진의 PC 구도는 근접 사진만 좁히고 새로운 선수는 기본 폭을 쓴다', () => {
  assert.equal(galleryFraming(2), 'close');
  assert.equal(galleryFraming(8), 'medium');
  assert.equal(galleryFraming(29), 'wide');
  assert.equal(galleryFraming(999), 'wide');
});
