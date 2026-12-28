import React from 'react';
import { useNavbar } from '@/hooks/useNavbar';
import { DesktopNavbar } from '@/components/layout/navigation/DesktopNavbar';
import { MobileNavbar } from '@/components/layout/navigation/MobileNavbar';

export default function Navbar() {
  const { mobileOpen, setMobileOpen, scrolled } = useNavbar();

  const containerClasses = scrolled ? 'bg-ink/95 shadow-xl' : 'bg-ink/90';
  const navSafePadding = {
    paddingLeft: 'max(0.75rem, env(safe-area-inset-left, 0px))',
    paddingRight: 'max(0.75rem, env(safe-area-inset-right, 0px))',
  } as React.CSSProperties;

  return (
    <nav
      className="fixed inset-x-0 top-0 z-[70] pt-2 sm:pt-4 pb-2 pointer-events-none"
      role="navigation"
      aria-label="Main navigation"
      style={navSafePadding}
    >
      <div className="mx-auto flex w-full max-w-[1240px] justify-center">
        <div
          className={`pointer-events-auto w-full rounded-2xl border border-ink-line backdrop-blur-xl transition-colors md:max-xl:max-w-2xl ${containerClasses}`}
        >
          <div className="flex flex-col rounded-2xl">
            <DesktopNavbar />
            <MobileNavbar
              mobileOpen={mobileOpen}
              setMobileOpen={setMobileOpen}
            />
          </div>
        </div>
      </div>
    </nav>
  );
}
