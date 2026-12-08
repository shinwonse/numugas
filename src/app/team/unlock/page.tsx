import { MeshGradientBackground } from '@/components/mesh-gradient-background';
import { PageHeader } from '@/components/page-header';
import { hasTeamSession } from '@/lib/access-guard';
import { safeNextPath } from '@/lib/team-session';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next/types';
import { UnlockForm } from './unlock-form';

export const metadata: Metadata = {
  title: '팀 메뉴',
  robots: { index: false, follow: false },
};

export default async function TeamUnlockPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = safeNextPath((await searchParams).next);
  // 이미 비밀번호를 맞힌 기기면 바로 보낸다
  if (await hasTeamSession()) redirect(next);

  return (
    <div className="bg-under-nav relative min-h-screen bg-[#050508] overflow-hidden">
      <MeshGradientBackground />
      <main className="relative z-10 page-container pt-[calc(5.5rem+env(safe-area-inset-top))] pb-16 text-white">
        <PageHeader eyebrow="팀원 전용" title="팀 메뉴" />
        <UnlockForm next={next} />
      </main>
    </div>
  );
}
