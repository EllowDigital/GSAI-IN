import { useState, useEffect } from 'react';

export function useNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu when screen size changes to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1280 && mobileOpen) {
        setMobileOpen(false);
      }
    };

    if (!mobileOpen) return;
    const close = () => setMobileOpen(false);
    window.addEventListener('resize', handleResize);
    window.addEventListener('popstate', close);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('popstate', close);
    };
  }, [mobileOpen]);

  return { mobileOpen, setMobileOpen, scrolled };
}
