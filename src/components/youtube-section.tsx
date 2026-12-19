'use client';

import { SectionTitle } from '@/components/animated/section-title';
import type { YouTubeVideo } from '@/lib/fetchers/youtube';
import { Play } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

/**
 * 썸네일을 먼저 보여주고, 재생을 누를 때 YouTube 플레이어를 불러온다.
 * (플레이어 iframe은 수백 KB의 스크립트를 받아서 처음부터 넣지 않는다)
 */
function YoutubeVideoContent({ video }: { video: YouTubeVideo }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="grid items-center gap-5 md:grid-cols-[1.5fr_1fr] md:gap-10">
      <div className="relative aspect-video bg-black">
        {playing ? (
          <iframe
            className="absolute inset-0 w-full h-full"
            src={`https://www.youtube.com/embed/${video.id}?autoplay=1`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setPlaying(true);
            }}
            aria-label={`${video.title} 재생`}
            className="group absolute inset-0 cursor-pointer"
          >
            <Image
              src={`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`}
              alt=""
              fill
              sizes="(min-width: 1280px) 696px, (min-width: 768px) 56vw, 100vw"
              className="object-cover transition-opacity group-hover:opacity-80"
            />
            <span className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-red-600 shadow-lg transition-transform group-hover:scale-110 motion-reduce:transition-none">
              <Play className="ml-1 h-7 w-7 fill-white text-white" />
            </span>
          </button>
        )}
      </div>
      <div className="md:pr-6">
        <h3 className="text-xl font-semibold text-white mb-2">{video.title}</h3>
        <p className="text-sm text-zinc-400">
          {new Date(video.publishedAt).toLocaleDateString('ko-KR', {
            timeZone: 'Asia/Seoul',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>
      </div>
    </div>
  );
}

export function YoutubeSection({ video }: { video: YouTubeVideo }) {
  return (
    <section className="relative pt-12 md:pt-16 last-of-type:pb-14">
      <div className="page-container relative z-10">
        <SectionTitle title="경기 영상" />
        <YoutubeVideoContent video={video} />
      </div>
    </section>
  );
}
