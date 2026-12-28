import { useEffect, useRef } from 'react';
import { useNavbar } from '@/hooks/useNavbar';
import { DesktopNavbar } from './navigation/DesktopNavbar';
import { MobileNavbar } from './navigation/MobileNavbar';
import '@/styles/academy-nav.css';

export default function Navbar() {
  const { mobileOpen, setMobileOpen } = useNavbar();
  const nav = useRef<HTMLElement>(null);
  const start = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!start.current || typeof IntersectionObserver === 'undefined') return;
    // Only change the glass when crossing the top of the page.
    const observer = new IntersectionObserver(([entry]) => {
      nav.current?.toggleAttribute('data-scrolled', !entry.isIntersecting);
    });
    observer.observe(start.current);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        ref={start}
        className="pointer-events-none absolute left-0 top-0 h-9 w-px"
        aria-hidden
      />
      <nav ref={nav} className="academy-nav" aria-label="Main navigation">
        <DesktopNavbar />
        <MobileNavbar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      </nav>
    </>
  );
}
