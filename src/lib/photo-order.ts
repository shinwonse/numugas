type RosterPhoto = { number: number; name: string; photo_url: string | null };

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
