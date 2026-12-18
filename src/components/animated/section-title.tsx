import type { ReactNode } from 'react';

export function SectionTitle({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 md:mb-8">
      <h2 className="text-[clamp(1.4rem,3vw,2rem)] font-extrabold tracking-tight">
        {title}
      </h2>
      {action}
    </div>
  );
}
