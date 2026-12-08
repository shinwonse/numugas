import { MeshGradientBackground } from '@/components/mesh-gradient-background';
import { PageHeader } from '@/components/page-header';
import { hasTeamSession } from '@/lib/access-guard';
import { loadLedger } from '@/lib/fetchers/ledger';
import { teamUnlockHref } from '@/lib/team-session';
import type { LedgerData } from '@/types/ledger';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next/types';
import { LedgerApp } from './ledger-app';

export const metadata: Metadata = {
  title: '회계 장부',
  robots: { index: false, follow: false },
};

export default async function LedgerPage() {
  // proxy가 먼저 막지만, 장부는 민감한 데이터라 읽기 직전에 한 번 더 확인한다
  if (!(await hasTeamSession())) redirect(teamUnlockHref('/ledger'));

  let ledger: LedgerData | null = null;
  try {
    ledger = await loadLedger();
  } catch (err) {
    console.error('[ledger]', err);
  }

  return (
    <div className="bg-under-nav relative min-h-screen bg-[#050508] overflow-hidden">
      <MeshGradientBackground />
      <main className="relative z-10 page-container pt-[calc(5.5rem+env(safe-area-inset-top))] pb-16 text-white">
        <PageHeader title="회계 장부" />
        {ledger ? (
          <LedgerApp initialLedger={ledger} />
        ) : (
          <p className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-10 text-center text-sm text-white/50">
            장부를 불러오지 못했습니다. 잠시 뒤 다시 시도하세요.
          </p>
        )}
      </main>
    </div>
  );
}
