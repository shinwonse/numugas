import sharp from 'sharp';

// 모든 페이지에서 첫 화면에 표시되는 작은 엠블럼은 별도 요청 없이 그린다.
const mark = await sharp('public/logo.webp')
  .resize(128, 128)
  .webp({ quality: 85 })
  .toBuffer();

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_CLUB_MARK: 'data:image/webp;base64,' + mark.toString('base64'),
  },
  // 개발 서버(.next)를 띄운 채 검증용 빌드를 따로 돌릴 때 NEXT_DIST_DIR로 출력 폴더를 분리한다
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // 개발 도구 배지가 작은 화면에서 하단 홈 버튼을 가리지 않게 한다.
  devIndicators: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/roster/:file*.avif',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  // 리그 필터가 쿼리(?league=)에서 경로로 바뀌어, 예전 링크를 새 주소로 보낸다
  async redirects() {
    return [
      {
        source: '/stats/:type/:season',
        has: [{ type: 'query', key: 'league', value: '(?<league>[A-Z]+)' }],
        destination: '/stats/:type/:season/:league',
        permanent: true,
      },
      // 상대 전적이 팀 기록 페이지로 합쳐졌다 (?team= 은 그대로 넘어간다)
      {
        source: '/stats/opponents',
        destination: '/stats/team',
        permanent: true,
      },
    ];
  },
  experimental: {
    // 첫 사진을 고르는 인라인 스크립트가 별도의 CSS 요청을 기다리지 않게 한다.
    inlineCss: true,
    viewTransition: true,
  },
};

export default nextConfig;
