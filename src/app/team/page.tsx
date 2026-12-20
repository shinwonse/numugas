import { MeshGradientBackground } from '@/components/mesh-gradient-background';
import { PageHeader } from '@/components/page-header';
import { TEAM_ITEMS } from '@/lib/team-menu';
import { ChevronRight, Lock } from 'lucide-react';
import Link from 'next/link';
import type { Metadata } from 'next/types';

const menuStyles = TEAM_ITEMS.map((_, i) => ({
  animationDelay: String(i * 40) + 'ms',
}));

export const metadata: Metadata = {
  title: '팀 메뉴',
  robots: { index: false, follow: false },
};

export default function TeamHubPage() {
  return (
    <div className="bg-under-nav relative min-h-screen bg-[#050508] overflow-hidden">
      <MeshGradientBackground />
      <main className="relative z-10 mx-auto w-full max-w-3xl px-5 pt-8 md:pt-12 pb-16 text-white">
        <PageHeader eyebrow="팀원 전용" title="팀 메뉴" />
        <ul className="divide-y divide-white/15 border-y border-white/15">
          {TEAM_ITEMS.map((item, i) => (
            <li
              key={item.href}
              className="motion-safe:animate-[row-in_.25s_backwards]"
              style={menuStyles[i]}
            >
              <Link
                href={item.href}
                className="group relative flex h-full items-center gap-3 py-5 px-2 transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/60"
              >
                {/* 호버하면 왼쪽 붉은 선이 위에서 아래로 그어진다 */}
                <span
                  aria-hidden
                  className="absolute inset-y-0 left-0 w-[3px] origin-top scale-y-0 bg-red-500 transition-transform duration-300 group-hover:scale-y-100"
                />
                <span className="flex h-10 w-10 shrink-0 items-center justify-center text-zinc-300 transition-colors group-hover:text-red-400">
                  <item.icon className="h-6 w-6" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-lg font-bold">
                    {item.title}
                    {item.locked && (
                      <>
                        <Lock
                          aria-hidden
                          className="h-3.5 w-3.5 text-white/40"
                        />
                        <span className="sr-only">(관리자 키 필요)</span>
                      </>
                    )}
                  </span>
                  <span className="mt-0.5 block text-sm text-zinc-400">
                    {item.description}
                  </span>
                </span>
                <ChevronRight
                  aria-hidden
                  className="h-5 w-5 shrink-0 text-zinc-400 transition-[color,transform] duration-300 group-hover:translate-x-1 group-hover:text-white/70"
                />
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
