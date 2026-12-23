import React from 'react';
import { useNavbar } from '@/hooks/useNavbar';
import { DesktopNavbar } from '@/components/layout/navigation/DesktopNavbar';
import { MobileNavbar } from '@/components/layout/navigation/MobileNavbar';

export default function Navbar() {
  const { mobileOpen, setMobileOpen, scrolled } = useNavbar();

  const containerClasses = scrolled
    ? 'bg-black/40 backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.36)] border border-white/10 supports-[backdrop-filter]:bg-black/20'
    : 'bg-black/20 backdrop-blur-xl border border-white/5 supports-[backdrop-filter]:bg-white/5';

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
      <div className="nav-shell w-full flex justify-center">
        <div
          className={`pointer-events-auto rounded-2xl xl:rounded-full border transition-all duration-500 ease-out ${containerClasses} w-full md:max-xl:max-w-2xl xl:w-auto xl:min-w-[500px] max-xl:!bg-ink/95 max-xl:!border-ink-line`}
        >
          <div className="flex flex-col rounded-2xl xl:rounded-full">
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
