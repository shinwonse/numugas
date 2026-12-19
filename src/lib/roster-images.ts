import { readFile } from 'node:fs/promises';
import { cache } from 'react';

type Variants = [portrait: string, wide: string, card?: string];

// 빌드 후 추가되는 선수는 다음 변환 전까지 원본 URL을 사용한다.
export const getRosterImages = cache(async () => {
  const json = await readFile(
    process.cwd() + '/.roster-images.json',
    'utf8',
  ).catch(() => '{}');
  return JSON.parse(json) as Partial<Record<string, Variants>>;
});
