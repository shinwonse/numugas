import { cache } from 'react';
import { indexRoster } from '@/lib/player-directory';
import { rosterPhotoKey } from '@/lib/roster-images';
import { supabase } from '@/lib/supabase';
import { unstable_cache } from 'next/cache';

// 선수 목록 데이터 캐싱 함수
export const getCachedPlayersData = cache(
  unstable_cache(
    async () => {
      const { data, error } = await supabase
        .from('players')
        .select('id, name, number, position, photo_url')
        .order('number', { ascending: true }); // DB 레벨에서 정렬

      // 실패를 캐시하지 않도록 던진다 (unstable_cache는 throw한 결과를 저장하지 않음)
      if (error) throw new Error(error.message);
      return data;
    },
    ['players-list', rosterPhotoKey], // 캐시 키
    {
      revalidate: false, // on-demand revalidation only
      tags: ['players'],
    },
  ),
);

export const getRosterIndex = cache(async () => {
  const players = await getCachedPlayersData().catch(() => []);
  return indexRoster(players);
});
