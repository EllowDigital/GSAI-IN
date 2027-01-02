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
    mobilePosition: '75% 12%',
  },
  {
    src: '/assets/hero/karate-kick-1904.webp',
    srcSet:
      '/assets/hero/karate-kick-960.webp 960w, /assets/hero/karate-kick-1904.webp 1904w',
    alt: 'AI-generated karate athlete performing a high side kick',
    label: 'Practice',
    position: '75% center',
    mobilePosition: '66% 18%',
  },
  {
    src: '/assets/hero/taekwondo-kick-1904.webp',
    srcSet:
      '/assets/hero/taekwondo-kick-960.webp 960w, /assets/hero/taekwondo-kick-1904.webp 1904w',
    alt: 'AI-generated taekwondo athlete practicing a high kick',
    label: 'Focus',
    position: '78% center',
    mobilePosition: '74% 18%',
  },
  {
    src: '/assets/hero/boxing-guard-1904.webp',
    srcSet:
      '/assets/hero/boxing-guard-960.webp 960w, /assets/hero/boxing-guard-1904.webp 1904w',
    alt: 'AI-generated boxer in an ember-lit guard stance',
    label: 'Progress',
    position: '78% center',
    mobilePosition: '74% 14%',
  },
];

// Keep photo changes local: the homepage and its copy never rerender on a tick.
export default function HeroPhotos() {
  const surface = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [requested, setRequested] = useState([0]);
  const [ready, setReady] = useState<number[]>([]);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);
  const inViewport = useRef(true);
  const player = useRef<HTMLVideoElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const videoMode = active === 3 && !reduced && !videoFailed;
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    if (!videoMode || !player.current) return;
    if (paused || reduced || !visible) player.current.pause();
    else void player.current.play().catch(() => setVideoFailed(true));
  }, [videoMode, paused, reduced, visible]);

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
  const requestPhoto = (index: number) => {
    setRequested((previous) =>
      previous.includes(index) ? previous : [...previous, index]
    );
  };

  useEffect(() => {
    if (paused || reduced || !visible || !ready.includes(next)) return;
    const timer = window.setTimeout(() => {
      setActive(next);
      requestPhoto((next + 1) % photos.length);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [active, next, paused, reduced, visible, ready, videoMode]);

  return (
    <div
      ref={surface}
      className="hero-photos"
      data-testid="hero-photos"
      data-active={active}
    >
      <span className="hero-visual-note">AI-generated training artwork</span>
      {videoMode && (
        <video
          ref={player}
          className="hero-background-video"
          data-ready={videoReady}
          src={'/assets/videos/boxing-loop.mp4'}
          poster="/assets/hero/boxing-guard-1904.webp"
          muted
          loop
          playsInline
          preload="none"
          aria-label="Silent AI-generated boxing background"
          onPlaying={() => setVideoReady(true)}
          onError={() => {
            setVideoFailed(true);
            setVideoReady(false);
          }}
        />
      )}
      {requested.map((index) => (
        <img
          key={index}
          className={index === 0 ? 'hero-photo' : 'hero-photo hero-pose'}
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
              '--photo-position-mobile': photos[index].mobilePosition,
            } as React.CSSProperties
          }
          onLoad={() => {
            setReady((previous) =>
              previous.includes(index) ? previous : [...previous, index]
            );
            if (index === active) requestPhoto((index + 1) % photos.length);
          }}
        />
      ))}
      <div className="hero-media-bar">
        <div className="hero-slide-dots" role="group" aria-label="Hero slides">
          {photos.map((photo, index) => (
            <button
              key={photo.label}
              type="button"
              className="hero-slide-dot"
              data-active={index === active}
              aria-label={`Show slide ${index + 1}: ${photo.label}`}
              aria-current={index === active ? 'true' : undefined}
              onClick={() => {
                requestPhoto(index);
                setActive(index);
              }}
            >
              <span className="sr-only">{photo.label}</span>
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
