'use client';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/cn';
import type { AccessRole } from '@/lib/access-guard';
import type { LedgerData } from '@/types/ledger';
import { KeyRound, Loader2, Pencil } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { verifyLedgerAdmin } from './actions';
import { LedgerDues } from './ledger-dues';
import { LedgerTransactions } from './ledger-transactions';

export interface LedgerSession {
  /** 관리자 키 (열람만 할 때는 빈 문자열) */
  secret: string;
  role: AccessRole;
  ledger: LedgerData;
}

type Tab = 'transactions' | 'dues';

const dialogClass =
  'max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-lg border-white/10 bg-[#0c0c10] text-white sm:rounded-lg [&>button]:text-white/60';

/**
 * 회계 장부. 팀 메뉴에 들어온 사람은 바로 볼 수 있고,
 * 수정은 관리자 키를 입력해야 열린다. 관리자 키는 저장하지 않아 페이지를 떠나면 다시 묻는다.
 */
export function LedgerApp({ initialLedger }: { initialLedger: LedgerData }) {
  const [ledger, setLedger] = useState(initialLedger);
  const [adminSecret, setAdminSecret] = useState<string | null>(null);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('transactions');

  const isAdmin = adminSecret !== null;
  const session = useMemo<LedgerSession>(
    () => ({ secret: adminSecret ?? '', role: adminSecret ? 'admin' : 'team', ledger }),
    [adminSecret, ledger],
  );

  /** 수정 결과(최신 장부)를 반영. 권한 오류면 수정 권한을 거두고 키를 다시 묻는다 */
  const applyResult = useCallback(
    (result: { ok: true; data: LedgerData } | { ok: false; status: number; error: string }) => {
      if (result.ok) {
        setLedger(result.data);
        return null;
      }
      if (result.status === 401) {
        setAdminSecret(null);
        setUnlockError(result.error);
        setUnlockOpen(true);
      }
      return result.error;
    },
    [],
  );

  function requestAccess() {
    setUnlockError(null);
    setUnlockOpen(true);
  }

  function unlock(key: string) {
    setAdminSecret(key);
    setUnlockOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex gap-1 rounded-lg border border-white/[0.08] bg-white/[0.04] p-1">
          {(
            [
              ['transactions', '거래내역'],
              ['dues', '회비'],
            ] as const
          ).map(([key, label]) => {
            function selectTab() {
              setTab(key);
            }
            return (
              <button
                key={key}
                type="button"
                aria-pressed={tab === key}
                onClick={selectTab}
                className={cn(
                  'cursor-pointer rounded-md px-5 py-2 text-sm font-semibold transition-colors',
                  tab === key ? 'bg-white/[0.12] text-white' : 'text-white/40 hover:text-white/80',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        {!isAdmin && (
          <button
            type="button"
            onClick={requestAccess}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-3 py-2 text-sm text-white/50 transition-colors hover:bg-white/5 hover:text-white"
          >
            <Pencil className="h-3.5 w-3.5" />
            수정
          </button>
        )}
      </div>

      {tab === 'transactions' ? (
        <LedgerTransactions session={session} isAdmin={isAdmin} onResult={applyResult} />
      ) : (
        <LedgerDues session={session} isAdmin={isAdmin} onResult={applyResult} />
      )}

      <AdminKeyDialog
        open={unlockOpen}
        initialError={unlockError}
        onOpenChange={setUnlockOpen}
        onUnlocked={unlock}
      />
    </div>
  );
}

function AdminKeyDialog({
  open,
  initialError,
  onOpenChange,
  onUnlocked,
}: {
  open: boolean;
  initialError: string | null;
  onOpenChange: (open: boolean) => void;
  onUnlocked: (secret: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={dialogClass}>
        <DialogHeader>
          <DialogTitle>관리자 확인</DialogTitle>
          <DialogDescription className="text-white/50">
            장부를 수정하려면 관리자 키를 입력하세요.
          </DialogDescription>
        </DialogHeader>
        {/* 열 때마다 새로 그려 입력값과 오류를 초기화한다 */}
        {open && <AdminKeyForm initialError={initialError} onUnlocked={onUnlocked} />}
      </DialogContent>
    </Dialog>
  );
}

function AdminKeyForm({
  initialError,
  onUnlocked,
}: {
  initialError: string | null;
  onUnlocked: (secret: string) => void;
}) {
  const [value, setValue] = useState('');
  const [error, setError] = useState(initialError);
  const [checking, setChecking] = useState(false);

  const submit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const key = value.trim();
    if (!key) return;
    setChecking(true);
    setError(null);
    try {
      const result = await verifyLedgerAdmin(key);
      if (result.ok) onUnlocked(key);
      else setError(result.error);
    } catch {
      setError('서버 연결에 실패했습니다.');
    } finally {
      setChecking(false);
    }
  };

  function verify(e: React.SubmitEvent<HTMLFormElement>) {
    void submit(e);
  }

  function changeKey(e: React.ChangeEvent<HTMLInputElement>) {
    setValue(e.target.value);
  }

  return (
    <form onSubmit={verify} className="space-y-4">
      <div className="relative">
        <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
        <input
          type="password"
          value={value}
          onChange={changeKey}
          placeholder="관리자 키"
          aria-label="관리자 키"
          autoComplete="off"
          className="w-full rounded-md border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-gray-600 focus:border-red-500/50 focus:outline-none focus:ring-1 focus:ring-red-500/20"
        />
      </div>
      {error && (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={checking || !value.trim()}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-red-500 py-2.5 text-sm font-medium transition-colors hover:bg-red-600 disabled:opacity-50"
      >
        {checking && <Loader2 className="h-4 w-4 animate-spin" />}
        확인
      </button>
    </form>
  );
}
