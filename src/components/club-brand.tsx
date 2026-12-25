import Image from 'next/image';
import Link from 'next/link';
import clubMark from './club-mark.webp';

export function ClubBrand({
  variant = 'default',
}: {
  variant?: 'default' | 'plain';
}) {
  return (
    <Link
      href="/"
      className="club-brand flex w-fit items-center gap-1.5 text-white"
      aria-label="담장NUMUGAS 홈"
    >
      <Image
        alt=""
        src={clubMark}
        unoptimized
        preload
        fetchPriority="high"
        width={64}
        height={64}
        className="-ml-2 size-14 md:size-16"
      />
      {variant === 'plain' ? (
        <span className="whitespace-nowrap text-[17px] font-bold leading-none tracking-tight md:text-lg lg:text-xl">
          담장NUMUGAS
        </span>
      ) : (
        <span className="club-wordmark">
          <span>담장</span>
          <span className="font-score">NUMUGAS</span>
        </span>
      )}
    </Link>
  );
}

export function SocialLinks() {
  return (
    <div className="club-social flex text-zinc-300 -mr-2">
      <a
        href="https://www.instagram.com/numugas/"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Instagram"
        className="grid size-11 place-items-center hover:text-white"
      >
        <svg
          aria-hidden
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="2" y="2" width="20" height="20" rx="6" />
          <circle cx="12" cy="12" r="4.5" />
          <circle cx="18" cy="6" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      </a>
      <a
        href="https://www.youtube.com/@NUMUGAS-rk3rn"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="YouTube"
        className="grid size-11 place-items-center hover:text-white"
      >
        <svg
          aria-hidden
          width="23"
          height="23"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <rect x="1.5" y="4.5" width="21" height="15" rx="4" />
          <path fill="currentColor" stroke="none" d="M10 8.4 16 12 10 15.6Z" />
        </svg>
      </a>
    </div>
  );
}
