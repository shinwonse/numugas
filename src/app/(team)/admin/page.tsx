'use client';

import { MeshGradientBackground } from '@/components/mesh-gradient-background';
import { PageHeader } from '@/components/page-header';
import { cn } from '@/lib/cn';
import {
  KeyRound,
  Loader2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Shield,
} from 'lucide-react';
import { useState } from 'react';

type CrawlTarget = 'batter' | 'pitcher' | 'team' | 'schedule';

interface CrawlResult {
  success: boolean;
  message: string;
}

interface RefreshResponse {
  success: boolean;
  results: Record<string, CrawlResult>;
  revalidated: string[];
}

const TARGETS: { key: CrawlTarget; label: string }[] = [
  { key: 'batter', label: '타자 기록' },
  { key: 'pitcher', label: '투수 기록' },
  { key: 'team', label: '팀 기록' },
  { key: 'schedule', label: '경기 일정' },
];

export default function AdminPage() {
  const [secret, setSecret] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingTargets, setLoadingTargets] = useState<Set<CrawlTarget>>(
    new Set(),
  );
  const [results, setResults] = useState<Record<string, CrawlResult> | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const handleAuth = (e: React.SubmitEvent) => {
    e.preventDefault();
    if (secret.trim()) {
      setIsAuthenticated(true);
      setError(null);
    }
  };

  const handleRefresh = async (targets?: CrawlTarget[]) => {
    setIsLoading(true);
    setResults(null);
    setError(null);
    setLoadingTargets(new Set(targets ?? TARGETS.map((t) => t.key)));

    try {
      const res = await fetch('/api/admin/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, targets }),
      });

      const data: RefreshResponse | { error: string } = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          setIsAuthenticated(false);
          setError('인증에 실패했습니다. 키를 다시 확인해주세요.');
        } else {
          setError('error' in data ? data.error : '알 수 없는 오류');
        }
        return;
      }

      if ('results' in data) {
        setResults(data.results);
      }
    } catch {
      setError('서버 연결에 실패했습니다.');
    } finally {
      setIsLoading(false);
      setLoadingTargets(new Set());
    }
  };

  function changeSecret(e: React.ChangeEvent<HTMLInputElement>) {
    setSecret(e.target.value);
  }

  function refreshAll() {
    void handleRefresh();
  }

  if (!isAuthenticated) {
    return (
      // 회계 장부 잠금 화면과 같은 구성: 제목 + 안내 + 입력
      <div className="bg-under-nav relative min-h-screen overflow-hidden bg-[#050508]">
        <MeshGradientBackground />
        <main className="page-container relative z-10 pb-16 pt-[calc(5.5rem+env(safe-area-inset-top))] text-white">
          <PageHeader title="데이터 관리" />
          <div className="max-w-md rounded-lg border border-white/10 bg-white/[0.03] p-5 backdrop-blur-xl">
            <p className="mb-4 flex items-center gap-2 text-sm text-white/70">
              <Shield aria-hidden className="h-4 w-4 text-red-400" />
              관리자 키를 입력하면 기록·일정을 다시 불러올 수 있어요.
            </p>
            <form onSubmit={handleAuth}>
              <div className="relative mb-4">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="password"
                  value={secret}
                  onChange={changeSecret}
                  placeholder="관리자 키"
                  autoComplete="off"
                  className={cn(
                    'w-full pl-10 pr-4 py-3 rounded-md',
                    'bg-white/5 border border-white/10',
                    'text-white placeholder:text-gray-600',
                    'focus:outline-none focus:border-red-500/50 focus:ring-1 focus:ring-red-500/20',
                    'transition-all',
                  )}
                />
              </div>
              {error && (
                <p className="text-red-400 text-sm mb-4 text-center">{error}</p>
              )}
              <button
                type="submit"
                className={cn(
                  'w-full py-3 rounded-md font-medium',
                  'bg-red-500 hover:bg-red-600',
                  'transition-colors',
                )}
              >
                인증
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="bg-under-nav relative min-h-screen overflow-hidden bg-[#050508]">
      <MeshGradientBackground />
      <main className="relative z-10 pb-16 pt-[calc(5.5rem+env(safe-area-inset-top))] text-white">
        <div className="page-container">
          {/* Header */}
          <PageHeader title="데이터 관리" className="mb-12" />

          {/* 전체 갱신 */}
          <button
            onClick={refreshAll}
            disabled={isLoading}
            className={cn(
              'w-full mb-6 p-5 rounded-lg font-medium',
              'bg-gradient-to-r from-red-500 to-red-600',
              'hover:from-red-600 hover:to-red-700',
              'disabled:opacity-50 disabled:cursor-not-allowed',
              'transition-all duration-200',
              'flex items-center justify-center gap-3',
            )}
          >
            {isLoading && loadingTargets.size === TARGETS.length ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                전체 갱신 중...
              </>
            ) : (
              <>
                <RefreshCw className="w-5 h-5" />
                전체 데이터 갱신
              </>
            )}
          </button>

          {/* 개별 타겟 */}
          <div className="grid grid-cols-2 gap-3 mb-8">
            {TARGETS.map((target) => {
              const result = results?.[target.key];
              const isTargetLoading = loadingTargets.has(target.key);

              function refreshTarget() {
                void handleRefresh([target.key]);
              }

              return (
                <button
                  key={target.key}
                  onClick={refreshTarget}
                  disabled={isLoading}
                  className={cn(
                    'p-4 rounded-md text-left',
                    'bg-white/5 border border-white/10',
                    'hover:bg-white/10 hover:border-white/20',
                    'disabled:opacity-50 disabled:cursor-not-allowed',
                    'transition-all duration-200',
                    result?.success && 'border-green-500/30 bg-green-500/5',
                    result &&
                      !result.success &&
                      'border-red-500/30 bg-red-500/5',
                  )}
                >
                  <div className="flex items-center justify-end mb-2">
                    {isTargetLoading && (
                      <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                    )}
                    {result?.success && (
                      <CheckCircle2 className="w-4 h-4 text-green-400" />
                    )}
                    {result && !result.success && (
                      <XCircle className="w-4 h-4 text-red-400" />
                    )}
                  </div>
                  <p className="text-sm font-medium">{target.label}</p>
                  {result && (
                    <p
                      className={cn(
                        'text-xs mt-1',
                        result.success ? 'text-green-400' : 'text-red-400',
                      )}
                    >
                      {result.message}
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* 결과 */}
          {results && (
            <div
              className={cn(
                'rounded-md p-4',
                'bg-white/5 border border-white/10',
              )}
            >
              <h3 className="text-sm font-medium text-gray-400 mb-3">
                갱신 결과
              </h3>
              <div className="space-y-2">
                {Object.entries(results).map(([key, result]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-gray-300">
                      {TARGETS.find((t) => t.key === key)?.label ?? key}
                    </span>
                    <span
                      className={
                        result.success ? 'text-green-400' : 'text-red-400'
                      }
                    >
                      {result.success ? '성공' : '실패'}
                    </span>
                  </div>
                ))}
                <div className="border-t border-white/10 pt-2 mt-2 flex items-center justify-between text-sm">
                  <span className="text-gray-400">캐시 갱신</span>
                  <span className="text-green-400">/, /players, /calendar</span>
                </div>
              </div>
            </div>
          )}

          {error && !results && (
            <div className="rounded-md p-4 bg-red-500/10 border border-red-500/20 text-center">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
