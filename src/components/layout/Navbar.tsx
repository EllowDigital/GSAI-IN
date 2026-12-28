import { useNavbar } from '@/hooks/useNavbar';
import { DesktopNavbar } from './navigation/DesktopNavbar';
import { MobileNavbar } from './navigation/MobileNavbar';

export default function Navbar() {
  const { mobileOpen, setMobileOpen } = useNavbar();
  return (
    <nav
      className="academy-nav fixed inset-x-0 top-0 z-[70] border-b border-bone/10 bg-ink-deep/95 backdrop-blur-md"
      aria-label="Main navigation"
    >
      <div className="public-page-container">
        <DesktopNavbar />
        <MobileNavbar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
      </div>
    </nav>
  );
}
