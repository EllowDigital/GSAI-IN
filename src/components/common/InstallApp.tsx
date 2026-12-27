import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router-dom';
import { Download, Check } from 'lucide-react';
import { getPortalPwaScope } from '@/utils/pwa';

interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
const InstallContext = createContext<{
  installed: boolean;
  prompt: InstallPrompt | null;
  clear: () => void;
} | null>(null);

function standalone() {
  return (
    !!window.matchMedia?.('(display-mode: standalone)').matches ||
    !!(navigator as Navigator & { standalone?: boolean }).standalone
  );
}

export function InstallProvider({ children }: { children: ReactNode }) {
  const scope = getPortalPwaScope(useLocation().pathname);
  const [installed, setInstalled] = useState(standalone);
  const [offer, setOffer] = useState<{
    scope: string;
    prompt: InstallPrompt;
  } | null>(null);
  useEffect(() => {
    setInstalled(standalone());
    setOffer(null);
    const capture = (event: Event) => {
      if (scope !== getPortalPwaScope(location.pathname)) return;
      event.preventDefault();
      setOffer({ scope, prompt: event as InstallPrompt });
    };
    const complete = () => {
      setInstalled(true);
      setOffer(null);
    };
    window.addEventListener('beforeinstallprompt', capture);
    window.addEventListener('appinstalled', complete);
    return () => {
      window.removeEventListener('beforeinstallprompt', capture);
      window.removeEventListener('appinstalled', complete);
    };
  }, [scope]);
  return (
    <InstallContext.Provider
      value={{
        installed,
        prompt: offer?.scope === scope ? offer.prompt : null,
        clear: () => setOffer(null),
      }}
    >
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
  const [busy, setBusy] = useState(false);
  const [accepted, setAccepted] = useState(false);
  if (!app || app.installed || !window.isSecureContext) return null;
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  async function install() {
    if (!app?.prompt) {
      setHelp((value) => !value);
      return;
    }
    const prompt = app.prompt;
    app.clear();
    setBusy(true);
    try {
      await prompt.prompt();
      const result = await prompt.userChoice;
      setAccepted(result.outcome === 'accepted');
      setHelp(result.outcome === 'dismissed');
    } catch {
      setHelp(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-4 text-sm">
      {accepted ? (
        <span role="status" className="inline-flex items-center gap-2">
          <Check className="size-4" />
          Installation requested
        </span>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={install}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-current/20 px-3 font-medium hover:underline disabled:opacity-60"
        >
          <Download className="size-4" />
          {busy ? 'Waiting for browser…' : 'Install ' + labels[scope]}
        </button>
      )}
      {help && !accepted && (
        <p role="status" className="mt-2 max-w-sm text-xs leading-relaxed">
          {ios
            ? 'Open this page in Safari, tap Share, then choose Add to Home Screen.'
            : 'Open the browser menu and choose Install app or Add to Home screen. If neither appears, check whether the app is already installed or try another browser.'}
        </p>
      )}
    </div>
  );
}
