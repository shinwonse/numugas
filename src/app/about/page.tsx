import { MeshGradientBackground } from '@/components/mesh-gradient-background';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { HistoryTimeline } from '@/components/history-timeline';
import { fetchTeamTotalStats } from '@/lib/fetchers';
import type { Metadata } from 'next/types';

export const metadata: Metadata = {
  title: '팀 소개',
  description: '담장NUMUGAS 야구팀의 연혁과 역사를 확인하세요.',
};

// 창단 연도 (로고의 SINCE 2011)
const FOUNDED_YEAR = 2011;

export default async function AboutPage() {
  const total = await fetchTeamTotalStats();

  const facts = [
    { label: '창단', value: String(FOUNDED_YEAR) },
    { label: '통산 경기', value: total.total_games.toLocaleString() },
    { label: '통산 전적', value: `${String(total.win)}승 ${String(total.draw)}무 ${String(total.lose)}패` },
  ];

  return (
    <main className="relative min-h-screen bg-black text-white overflow-hidden">
      <MeshGradientBackground />

      <section className="relative z-10 page-container pt-20 pb-16 md:pb-24">
        <PageHeader title="팀 소개" />

        {/* 팀 구호 */}
        <blockquote className="mt-10 overflow-hidden md:mt-14">
          <p
            className="text-3xl font-black leading-tight tracking-tight md:text-5xl"
            style={{ animation: 'rise-in 1s cubic-bezier(0.16, 1, 0.3, 1) 0.25s both' }}
          >
            나는 내가 생각한 것보다
            <br />
            <span className="text-red-500">훨씬 강하다</span>
          </p>
        </blockquote>

        <dl className="mt-10 grid grid-cols-2 gap-px md:grid-cols-3 overflow-hidden rounded-lg border border-white/10 bg-white/10 md:mt-14 md:max-w-2xl">
          {facts.map((fact, i) => (
            <div
              key={fact.label}
              // 모바일에선 전적이 길어 한 줄을 통째로 쓴다
              className="bg-black/70 px-4 py-5 backdrop-blur-xl last:col-span-2 md:px-6 md:last:col-span-1"
              style={{ animation: `fade-in-up 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${String(0.45 + i * 0.08)}s both` }}
            >
              <dt className="text-xs text-white/50">{fact.label}</dt>
              <dd className="mt-1.5 text-lg font-black tabular-nums tracking-tight md:text-2xl">
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="history-title" className="relative z-10 page-container pb-32">
        <h2 id="history-title" className="mb-10 flex items-center gap-3 text-sm font-bold text-white md:mb-14">
          <span aria-hidden className="h-3.5 w-1 bg-red-500" />
          연혁
        </h2>
        <HistoryTimeline />
      </section>

      <Footer />
    </main>
  );
}
