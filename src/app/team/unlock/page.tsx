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
    <main className="mx-auto w-full max-w-md px-5 pt-10 pb-16 text-white md:pt-[12vh]">
      <PageHeader eyebrow="팀원 전용" title="팀 메뉴" className="mb-4" />
      <UnlockForm next={next} />
    </main>
  );
}
