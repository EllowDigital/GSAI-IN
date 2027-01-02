import { useEffect, useRef, useState } from 'react';

/** Decorative artwork for the student portal. Everything here is hidden from screen readers. */

const BELTS = [
  '#f5f1ea',
  '#f2c94c',
  '#f2994a',
  '#3fbf7f',
  '#4aa3f0',
  '#9b6dd6',
  '#a9744f',
  '#111111',
];

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!query) return;
    setReduced(query.matches);
    const update = () => setReduced(query.matches);
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  return reduced;
}

/** Looping training artwork behind a panel; a still picture when motion is reduced. */
export function LoopBackdrop() {
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  // Two copies of a panel can exist for phone and desktop layouts. Only the
  // one on screen loads the clip, so a hidden copy never downloads it.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const check = () => setShown(box.current?.offsetParent != null);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);
  return (
    <div ref={box} className="student-backdrop" aria-hidden="true">
      {reduced || !shown ? (
        <img src="/assets/hero/boxing-guard-960.webp" alt="" loading="lazy" />
      ) : (
        <video
          src="/assets/videos/boxing-loop.mp4"
          poster="/assets/hero/boxing-guard-960.webp"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          tabIndex={-1}
        />
      )}
    </div>
  );
}

/** Rotating rings with one marker per belt colour. */
export function ProgressOrbit({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 240"
      className={'student-art ' + className}
      aria-hidden="true"
      focusable="false"
    >
      <circle
        cx="120"
        cy="120"
        r="112"
        fill="none"
        stroke="hsl(var(--border))"
        strokeWidth="1"
      />
      <g className="sa-spin">
        <circle
          cx="120"
          cy="120"
          r="96"
          fill="none"
          stroke="hsl(var(--primary) / 0.55)"
          strokeWidth="1.5"
          strokeDasharray="3 11"
          strokeLinecap="round"
        />
        {BELTS.map((color, i) => {
          const angle = (i / BELTS.length) * Math.PI * 2;
          return (
            <circle
              key={color}
              cx={120 + Math.cos(angle) * 96}
              cy={120 + Math.sin(angle) * 96}
              r="5"
              fill={color}
              stroke="hsl(var(--background))"
              strokeWidth="2"
            />
          );
        })}
      </g>
      <g className="sa-spin-rev">
        <circle
          cx="120"
          cy="120"
          r="72"
          fill="none"
          stroke="hsl(var(--student-gold) / 0.5)"
          strokeWidth="1"
          strokeDasharray="42 18"
        />
      </g>
      <circle
        className="sa-draw"
        cx="120"
        cy="120"
        r="50"
        fill="none"
        stroke="hsl(var(--primary))"
        strokeWidth="6"
        strokeLinecap="round"
        pathLength="100"
        strokeDasharray="100"
        transform="rotate(-90 120 120)"
      />
      <path
        className="sa-pop"
        d="M104 121l11 11 22-24"
        fill="none"
        stroke="hsl(var(--foreground))"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** A moving training-pulse line for the bottom edge of a panel. */
export function TrainingPulse({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 60"
      preserveAspectRatio="none"
      className={'student-art ' + className}
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M0 40h120l14-26 18 44 16-34 12 16h90l12-22 16 38 14-30 10 14h150l12-20 14 30 10-10h92"
        fill="none"
        stroke="hsl(var(--border))"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
      <path
        className="sa-pulse"
        d="M0 40h120l14-26 18 44 16-34 12 16h90l12-22 16 38 14-30 10 14h150l12-20 14 30 10-10h92"
        fill="none"
        stroke="hsl(var(--primary))"
        strokeWidth="2.5"
        strokeLinecap="round"
        pathLength="100"
        strokeDasharray="16 84"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Belt bars that rise one after another, lightest to darkest. */
export function BeltLadder({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 96"
      className={'student-art ' + className}
      aria-hidden="true"
      focusable="false"
    >
      {BELTS.map((color, i) => (
        <rect
          key={color}
          className="sa-rise"
          style={{ animationDelay: i * 0.14 + 's' }}
          x={4 + i * 19}
          y={80 - i * 9}
          width="14"
          height={12 + i * 9}
          rx="3"
          fill={color}
          stroke="hsl(var(--border))"
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}

/** Full-screen loading mark used while the portal opens. */
export function StudentLoader({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="student-entry student-stage grid min-h-dvh place-items-center px-5"
    >
      <div className="flex flex-col items-center gap-4 text-center">
        <ProgressOrbit className="w-24" />
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
