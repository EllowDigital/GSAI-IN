import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

const photos = [
  {
    src: '/assets/hero/karate-1902.webp',
    srcSet:
      '/assets/hero/karate-960.webp 960w, /assets/hero/karate-1902.webp 1902w',
    alt: 'A karate practitioner extending a straight punch',
    label: 'Purpose',
    position: '62% 14%',
  },
  {
    src: '/assets/hero/slider5.webp',
    alt: 'Students practicing outdoors on the training field',
    label: 'Practice',
    position: 'center 40%',
  },
  {
    src: '/assets/hero/slider1.webp',
    alt: 'Academy students and instructors with medals and awards',
    label: 'Community',
    position: 'center 35%',
  },
  {
    src: '/assets/hero/slider10.webp',
    alt: 'Two competitors and a referee on the tournament mat',
    label: 'Progress',
    position: 'center 40%',
  },
];

// Keep photo changes local: the homepage and its copy never rerender on a tick.
export default function HeroPhotos() {
  const surface = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [requested, setRequested] = useState([0]);
  const [ready, setReady] = useState<number[]>([]);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const inViewport = useRef(true);
  const pending = useRef<number | null>(null);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const motion = () => setReduced(preference.matches);
    const visibility = () => setVisible(inViewport.current && !document.hidden);
    motion();
    preference.addEventListener('change', motion);
    document.addEventListener('visibilitychange', visibility);
    const observer = new IntersectionObserver(([entry]) => {
      inViewport.current = entry.isIntersecting;
      visibility();
    });
    if (surface.current) observer.observe(surface.current);
    return () => {
      preference.removeEventListener('change', motion);
      document.removeEventListener('visibilitychange', visibility);
      observer.disconnect();
    };
  }, []);

  const next = (active + 1) % photos.length;
  useEffect(() => {
    // The first photograph finishes before the next one starts downloading.
    if (ready.includes(active) && !requested.includes(next)) {
      setRequested((previous) => [...previous, next]);
    }
  }, [active, next, ready, requested]);

  useEffect(() => {
    if (paused || interacting || reduced || !visible || !ready.includes(next))
      return;
    const timer = window.setTimeout(() => setActive(next), 6000);
    return () => window.clearTimeout(timer);
  }, [active, next, paused, interacting, reduced, visible, ready]);

  function choose(index: number) {
    setPaused(true);
    pending.current = null;
    if (!requested.includes(index))
      setRequested((previous) => [...previous, index]);
    // Leave the current image visible until a requested image has loaded.
    if (ready.includes(index)) setActive(index);
    else pending.current = index;
  }

  return (
    <div
      ref={surface}
      className="hero-photos"
      data-testid="hero-photos"
      data-active={active}
    >
      {requested.map((index) => (
        <img
          key={index}
          className="hero-photo"
          data-active={index === active}
          aria-hidden={index !== active}
          src={photos[index].src}
          srcSet={photos[index].srcSet}
          sizes="(max-width: 760px) 100vw, 100vw"
          width={1902}
          height={827}
          alt={photos[index].alt}
          decoding="async"
          {...{ fetchpriority: index === 0 ? 'high' : 'low' }}
          style={
            {
              '--photo-position': photos[index].position,
            } as React.CSSProperties
          }
          onLoad={() => {
            setReady((previous) =>
              previous.includes(index) ? previous : [...previous, index]
            );
            if (pending.current === index) {
              pending.current = null;
              setActive(index);
            }
          }}
        />
      ))}
      <div
        className="hero-photo-controls"
        role="group"
        aria-label="Hero photographs"
        onMouseEnter={() => setInteracting(true)}
        onMouseLeave={() => setInteracting(false)}
        onFocus={() => setInteracting(true)}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget))
            setInteracting(false);
        }}
      >
        <span className="hero-photo-caption">
          {String(active + 1).padStart(2, '0')} / {photos[active].label}
        </span>
        <div className="hero-photo-dots">
          {photos.map((photo, index) => (
            <button
              type="button"
              key={photo.label}
              aria-label={'Show ' + photo.label.toLowerCase() + ' photograph'}
              aria-pressed={active === index}
              onClick={() => choose(index)}
            >
              <span />
            </button>
          ))}
        </div>
        {!reduced && (
          <button
            type="button"
            className="hero-photo-toggle"
            aria-label={
              paused ? 'Resume hero slideshow' : 'Pause hero slideshow'
            }
            onClick={() => setPaused(!paused)}
          >
            {paused ? (
              <Play size={15} aria-hidden />
            ) : (
              <Pause size={15} aria-hidden />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
