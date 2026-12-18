import { Footer } from '@/components/footer';
import { HistoryTimeline } from '@/components/history-timeline';
import type { Metadata } from 'next/types';
import Image from 'next/image';

export const metadata: Metadata = {
  title: '팀 소개',
  description: '담장NUMUGAS 야구팀의 연혁과 역사를 확인하세요.',
};

export default function AboutPage() {
  return (
    <main className="bg-[#09090b] text-white">
      <div className="page-container">
        <header className="grid grid-cols-[1fr_auto] items-center py-7 md:py-16">
          <h1 className="self-end whitespace-nowrap text-[clamp(1.5rem,7.6vw,3.75rem)] leading-tight font-black tracking-tight">
            담장NUMUGAS
          </h1>
          <p className="self-start mt-2 text-[clamp(12px,3.6vw,20px)] text-zinc-300">
            나는 내가 생각한 것보다 훨씬 강하다
          </p>
          <Image
            src="/logo.webp"
            loading="eager"
            alt=""
            width={180}
            height={180}
            className="col-start-2 row-start-1 row-span-2 -mr-3 w-[clamp(78px,24vw,176px)]"
          />
        </header>
        <HistoryTimeline />
      </div>
      <Footer />
    </main>
  );
}
