import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

type Variants = {
  portrait: string;
  card: string;
  gallery: { src: string; srcSet: string; ratio: number };
};

// 빌드마다 한 번 생성되는 파일이다. 변환되지 않은 사진은 원본 URL을 사용한다.
const file = process.cwd() + '/.roster-images.json';
export const rosterImages = (existsSync(file)
  ? JSON.parse(readFileSync(file, 'utf8'))
  : {}) as Partial<Record<string, Variants>>;

// 빌드 캐시가 복원돼도 이전 대표 사진 주소를 새 이미지 목록과 섞지 않는다.
export const rosterPhotoKey = createHash('sha256')
  .update(JSON.stringify(Object.keys(rosterImages).sort()))
  .digest('hex');
