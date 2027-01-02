import {
  createContext,
  useContext,
  useSyncExternalStore,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import { Download } from 'lucide-react';
import { getManifestHrefForPath, getPortalPwaScope } from '@/utils/pwa';

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
declare global {
  interface Window {
    gsaiInstall?: {
      offers: Map<string, InstallPrompt>;
      installed: Set<string>;
      pending?: string | null;
    };
  }
}
const InstallContext = createContext<{
  status: 'installed' | 'ready' | 'waiting' | 'manual';
  install: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
} | null>(null);

function subscribe(refresh: () => void) {
  const standalone = window.matchMedia?.('(display-mode: standalone)');
  window.addEventListener('gsai-install-change', refresh);
  standalone?.addEventListener?.('change', refresh);
  return () => {
    window.removeEventListener('gsai-install-change', refresh);
    standalone?.removeEventListener?.('change', refresh);
  };
}
function refresh() {
  window.dispatchEvent(new Event('gsai-install-change'));
}

export function InstallProvider({ children }: { children: ReactNode }) {
  const manifest = getManifestHrefForPath(useLocation().pathname);
  const state = window.gsaiInstall;
  const status = useSyncExternalStore(subscribe, () => {
    if (
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone ||
      state?.installed.has(manifest)
    )
      return 'installed' as const;
    if (state?.pending) return 'waiting' as const;
    return state?.offers.has(manifest)
      ? ('ready' as const)
      : ('manual' as const);
  });
  async function install() {
    const offer = state?.offers.get(manifest);
    if (
      !state ||
      state.pending ||
      !offer ||
      manifest !== getManifestHrefForPath(location.pathname)
    )
      return 'unavailable' as const;
    // prompt() must run on the original click stack, at most once per event.
    state.offers.delete(manifest);
    state.pending = manifest;
    try {
      const pending = offer.prompt();
      refresh();
      await pending;
      const choice = await offer.userChoice;
      if (choice.outcome === 'accepted') state.installed.add(manifest);
      return choice.outcome;
    } catch {
      return 'unavailable' as const;
    } finally {
      if (state.pending === manifest) state.pending = null;
      refresh();
    }
  }
  return (
    <InstallContext.Provider value={{ status, install }}>
      {children}
    </InstallContext.Provider>
  );
}

const labels = {
  public: 'academy app',
  admin: 'admin app',
  student: 'student app',
  cms: 'website editor',
};
export function InstallApp() {
  const app = useContext(InstallContext);
  const scope = getPortalPwaScope(useLocation().pathname);
  const [help, setHelp] = useState(false);
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (
    !app ||
    app.status === 'installed' ||
    !window.isSecureContext ||
    (app.status === 'manual' && !ios)
  )
    return null;
  const busy = app.status === 'waiting';
  async function install() {
    if (!app || app.status === 'manual') {
      setHelp((value) => !value);
      return;
    }
    setHelp(false);
    if ((await app.install()) === 'unavailable') setHelp(true);
  }
  return (
    <div className="mt-4 text-sm">
      <button
        type="button"
        disabled={busy}
        onClick={install}
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-current/20 px-3 font-medium hover:underline disabled:opacity-60"
      >
        <Download className="size-4" />
        {busy ? 'Waiting for browser…' : 'Install ' + labels[scope]}
      </button>
      {help && app.status === 'manual' && (
        <p role="status" className="mt-2 max-w-sm text-xs leading-relaxed">
          {ios
            ? 'Open this page in Safari, tap Share, then choose Add to Home Screen.'
            : 'Open the browser menu and choose Install app or Add to Home screen. If neither appears, check whether the app is already installed or try another browser.'}
        </p>
      )}
    </div>
  );
}
