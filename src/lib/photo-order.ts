type RosterPhoto = { number: number; name: string; photo_url: string | null };

// 같은 구도를 첫 사진, 다음 사진 미리 읽기와 실제 슬라이드에 사용한다.
export function galleryFraming(number: number) {
  if ([2, 5, 7, 21, 26, 52, 61, 77].includes(number)) return 'close';
  if ([3, 8, 18, 41, 47, 51, 95].includes(number)) return 'medium';
  return 'wide';
}

export function galleryPhotos(players: readonly RosterPhoto[]) {
  return players.flatMap(({ number, name, photo_url }) => {
    const src = photo_url?.trim();
    if (!src || src === '/logo.webp' || src === '/placeholder-user.jpg')
      return [];
    return [{ number, name, src }];
  });
}

export function shufflePhotos<T>(photos: readonly T[], last?: T) {
  const order = [...photos];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  // 직전 바퀴의 마지막 사진은 첫 자리에서만 제외한다.
  if (order.length > 1 && order[0] === last) {
    const j = 1 + Math.floor(Math.random() * (order.length - 1));
    [order[0], order[j]] = [order[j], order[0]];
  }
  return order;
}
