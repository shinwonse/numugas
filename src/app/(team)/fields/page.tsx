import { MeshGradientBackground } from '@/components/mesh-gradient-background';
import { PageHeader } from '@/components/page-header';
import { bookableDates, defaultDate, kstClock } from '@/lib/nowon-fields';
import type { Metadata } from 'next/types';
import { Suspense } from 'react';
import { DateStrip } from './date-strip';
import { FieldBoard, FieldBoardSkeleton } from './field-board';

export const metadata: Metadata = {
  title: '구장 예약',
  robots: { index: false, follow: false },
};

export default async function FieldsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date: requested } = await searchParams;
  const clock = kstClock(new Date());
  const dates = bookableDates(clock);
  // 범위 밖 날짜는 조회하지 않는다 (예약 사이트에 쓸데없는 요청을 보내지 않도록)
  const date = requested && dates.includes(requested) ? requested : defaultDate(dates);

  return (
    <div className="bg-under-nav relative min-h-screen bg-[#050508] overflow-hidden">
      <MeshGradientBackground />
      <main className="relative z-10 page-container pt-[calc(5.5rem+env(safe-area-inset-top))] pb-16 text-white">
        <PageHeader eyebrow="노원구 야구장" title="구장 예약" className="mb-4" />
        <p className="mb-6 max-w-2xl text-sm leading-relaxed text-white/60">
          불암산·육사·수락산 야구장의 빈 시간입니다. 신청과 결제는 노원구 통합예약시스템에서 팀
          대표자 계정으로 합니다. 다음 달 신청은 매월 19일 관내팀 10:00, 관외팀 14:00부터 열립니다.
        </p>

        {date ? (
          <>
            <DateStrip dates={dates} selected={date} />
            {/* 날짜가 바뀌면 경계를 새로 만들어 로딩 표시를 다시 띄운다 */}
            <Suspense key={date} fallback={<FieldBoardSkeleton />}>
              <FieldBoard date={date} clock={clock} />
            </Suspense>
          </>
        ) : (
          <p className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-10 text-center text-sm text-white/50">
            지금 신청할 수 있는 날짜가 없습니다.
          </p>
        )}
      </main>
    </div>
  );
}
