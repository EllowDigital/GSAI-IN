export default function Preloader({ inline = false }: { inline?: boolean }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        'grid place-content-center justify-items-center gap-4 bg-ink-deep text-bone ' +
        (inline ? 'min-h-[85svh]' : 'min-h-dvh')
      }
    >
      <img
        alt=""
        src="/assets/images/crest.webp"
        width="72"
        height="72"
        className="h-16 w-16 object-contain"
      />
      <span className="text-xs font-semibold uppercase tracking-[0.2em]">
        Loading
      </span>
      <div
        aria-hidden="true"
        className="h-0.5 w-24 overflow-hidden rounded-full bg-white/15"
      >
        <div className="h-full w-full bg-ember motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
