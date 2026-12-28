import { useState, useEffect } from 'react';

export function useNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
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

  return { mobileOpen, setMobileOpen };
}
