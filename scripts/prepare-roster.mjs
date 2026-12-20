import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';

import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';

// 홈에서 매번 다른 첫 사진을 쓰므로 전체 명단의 표시용 파일을 빌드 때 준비한다.
// 새 선수나 변환 실패 시에는 기존 Next 이미지 최적화 경로를 그대로 사용한다.
for (const file of [
  '.env.production.local',
  '.env.local',
  '.env.production',
  '.env',
]) {
  if (existsSync(file)) process.loadEnvFile(file);
}
const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const output = 'public/roster';
const cache = (process.env.NEXT_DIST_DIR || '.next') + '/cache/roster';
await mkdir(output, { recursive: true });
await mkdir(cache, { recursive: true });
const variants = {};
let reused = 0;

// 원본에 가까운 마지막 단계는 하나만 남기고, 작은 원본을 확대하지 않는다.
function galleryWidths(sourceWidth) {
  const largest = Math.min(sourceWidth, 2288);
  return [...[960, 1440].filter((width) => width * 1.15 < largest), largest];
}

async function prepareGallery(image, hash, save) {
  // 카메라 방향 보정 후의 실제 픽셀 폭을 srcset에 표기한다.
  const { width, height } = (await image.metadata()).autoOrient;
  const candidates = [];
  for (const size of galleryWidths(width)) {
    const name = hash + '-gallery-v1-' + size + '.avif';
    const src = await save(name, async () => {
      const resized = image
        .clone()
        .resize({ width: size, withoutEnlargement: true });
      const data = await resized.avif({ quality: 64, effort: 4 }).toBuffer();
      // 노이즈가 많은 사진만 해상도를 유지한 채 압축률을 높인다.
      if (data.length <= 300 * 1024) return data;
      return resized.avif({ quality: 54, effort: 5 }).toBuffer();
    });
    candidates.push({ src, size });
  }
  return {
    src: candidates[0].src,
    srcSet: candidates
      .map((item) => item.src + ' ' + item.size + 'w')
      .join(', '),
    ratio: width / height,
  };
}

async function prepare(src) {
  const url = new URL(src);
  if (
    url.origin !== new URL(base).origin ||
    !url.pathname.startsWith('/storage/v1/object/public/players/')
  )
    return;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    redirect: 'error',
  });
  if (!res.ok) throw new Error(String(res.status));
  const buffer = Buffer.from(await res.arrayBuffer());
  // 같은 URL의 원본이 교체되면 캐시도 갱신한다. 인코딩 설정 변경 시 버전을 올린다.
  const hash = createHash('sha256')
    .update('avif-v1')
    .update(buffer)
    .digest('hex')
    .slice(0, 20);
  const image = sharp(buffer).rotate();
  async function save(name, encode) {
    const cached = cache + '/' + name;
    if (existsSync(cached)) {
      reused++;
    } else {
      await writeFile(cached, await encode());
    }
    await copyFile(cached, output + '/' + name);
    return '/roster/' + name;
  }

  function preview(width) {
    const name = hash + (width === 720 ? '-portrait-v3' : '-360') + '.avif';
    return save(name, async () => {
      const resized = image.clone().resize({
        width,
        height: width === 360 ? 480 : undefined,
        position: 'top',
        withoutEnlargement: true,
      });
      let data = await resized.avif({ quality: 45, effort: 2 }).toBuffer();
      if (width === 720) {
        // 선수 상세 미리보기용. 세밀한 배경 때문에 큰 사진만 원본에서 다시 인코딩한다.
        // 사진 확대에는 원본을 쓰므로 미리보기의 해상도만 조절한다.
        for (const [size, quality] of [
          [720, 38],
          [640, 35],
          [540, 34],
          [520, 29],
        ]) {
          if (data.length <= 24 * 1024) break;
          data = await image
            .clone()
            .resize({ width: size, withoutEnlargement: true })
            .avif({ quality, effort: 5 })
            .toBuffer();
        }
      } else if (data.length > 155000) {
        data = await resized.avif({ quality: 35, effort: 3 }).toBuffer();
      }
      return data;
    });
  }

  variants[src] = {
    portrait: await preview(720),
    card: await preview(360),
    gallery: await prepareGallery(image, hash, save),
  };
}

if (base && key) {
  const db = createClient(base, key);
  const { data, error } = await db.from('players').select('photo_url');
  if (error) process.stderr.write('Roster unavailable. Using Next Image.\n');
  const queue = [
    ...new Set(data?.map((player) => player.photo_url?.trim()).filter(Boolean)),
  ];
  async function worker() {
    while (queue.length) {
      try {
        await prepare(queue.pop());
      } catch {
        process.stderr.write('Photo conversion failed. Using Next Image.\n');
      }
    }
  }
  await Promise.all(Array.from({ length: 3 }, worker));
}
await writeFile('.roster-images.json', JSON.stringify(variants));
process.stdout.write(
  `Optimized roster photos: ${Object.keys(variants).length} Cached variants: ${reused}\n`,
);
