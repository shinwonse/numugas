import { Skeleton } from '@/components/ui/skeleton';

export function StatsSectionSkeleton() {
  return (
    <section className="page-container pt-12 md:pt-16" aria-busy>
      <Skeleton className="mb-6 h-10 w-36 bg-white/10" />
      <Skeleton className="h-80 bg-white/5 md:h-52" />
    </section>
  );
}

export function PlayerStatsSectionSkeleton() {
  return (
    <section className="page-container pt-12 md:pt-16" aria-busy>
      <Skeleton className="mb-6 h-10 w-44 bg-white/10" />
      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-44 bg-white/5" />
        ))}
      </div>
    </section>
  );
}
