import { ClubBrand, SocialLinks } from './club-brand';

export function Footer() {
  return (
    <footer className="relative border-t border-white/15">
      <div className="page-container flex flex-wrap items-center justify-between gap-4 py-8">
        <ClubBrand />
        <p className="order-last w-full text-xs text-zinc-400 md:order-none md:w-auto">
          © {new Date().getFullYear()} 담장NUMUGAS. All rights reserved.
        </p>
        <SocialLinks />
      </div>
    </footer>
  );
}
