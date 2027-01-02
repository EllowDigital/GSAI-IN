import '@/styles/preloader.css';

export default function Preloader({ inline = false }: { inline?: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading academy"
      className={
        'academy-preloader' + (inline ? ' academy-preloader-inline' : '')
      }
    >
      <div className="preloader-emblem" aria-hidden="true">
        <svg className="preloader-orbit" viewBox="0 0 120 120" fill="none">
          <circle className="preloader-ring" cx="60" cy="60" r="54" />
          <path className="preloader-sweep" d="M60 6A54 54 0 0 1 114 60" />
          <path className="preloader-counter" d="M60 114A54 54 0 0 1 6 60" />
        </svg>
        <img alt="" src="/assets/images/crest.webp" width="72" height="72" />
      </div>
      <div className="preloader-copy">
        <span className="preloader-kicker">Ghatak Sports Academy India</span>
        <span className="preloader-title">Preparing your next chapter.</span>
        <span className="preloader-label">Loading academy</span>
      </div>
      <div className="preloader-rail" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}
