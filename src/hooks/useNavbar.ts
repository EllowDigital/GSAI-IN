import { useLayoutEffect, useRef, useState } from 'react';

export function useNavbar() {
  const panel = useRef<HTMLDialogElement>(null);
  // Defer the contents until first use. Keep them for closing transitions and repeat visits.
  const [state, setState] = useState<'initial' | 'open' | 'closed'>('initial');
  const mobileOpen = state === 'open';
  useLayoutEffect(() => {
    const dialog = panel.current;
    if (!dialog) return;
    if (!mobileOpen) {
      dialog.close();
      return;
    }
    dialog.showModal();
    dialog.scrollTop = 0;
    const desktop = window.matchMedia('(min-width: 1280px)');
    const close = () => setState('closed');
    desktop.addEventListener('change', close);
    window.addEventListener('popstate', close);
    return () => {
      desktop.removeEventListener('change', close);
      window.removeEventListener('popstate', close);
    };
  }, [mobileOpen]);
  return {
    panel,
    mounted: state !== 'initial',
    mobileOpen,
    openMenu: () => setState('open'),
    closeMenu: () => setState('closed'),
  };
}
