import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import karateWide from '@/assets/hero/karate-kick-1904.webp.asset.json';
import karateSmall from '@/assets/hero/karate-kick-960.webp.asset.json';
import taekwondoWide from '@/assets/hero/taekwondo-kick-1904.webp.asset.json';
import taekwondoSmall from '@/assets/hero/taekwondo-kick-960.webp.asset.json';
import boxingWide from '@/assets/hero/boxing-guard-1904.webp.asset.json';
import boxingSmall from '@/assets/hero/boxing-guard-960.webp.asset.json';
import boxingLoop from '@/assets/hero/boxing-loop.mp4.asset.json';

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
    src: karateWide.url,
    srcSet: `${karateSmall.url} 960w, ${karateWide.url} 1904w`,
    alt: 'AI-generated karate athlete performing a high side kick',
    label: 'Practice',
    position: '75% center',
  },
  {
    src: taekwondoWide.url,
    srcSet: `${taekwondoSmall.url} 960w, ${taekwondoWide.url} 1904w`,
    alt: 'AI-generated taekwondo athlete practicing a high kick',
    label: 'Focus',
    position: '78% center',
  },
  {
    src: boxingWide.url,
    srcSet: `${boxingSmall.url} 960w, ${boxingWide.url} 1904w`,
    alt: 'AI-generated boxer in an ember-lit guard stance',
    label: 'Progress',
    position: '78% center',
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
  useEffect(() => {
    // The first photograph finishes before the next one starts downloading.
    if (ready.includes(active) && !requested.includes(next)) {
      setRequested((previous) => [...previous, next]);
    }
  }, [active, next, ready, requested]);

  useEffect(() => {
    if (paused || reduced || !visible || !ready.includes(next)) return;
    const timer = window.setTimeout(() => setActive(next), 6000);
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
          src={boxingLoop.url}
          poster={boxingWide.url}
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
            } as React.CSSProperties
          }
          onLoad={() => {
            setReady((previous) =>
              previous.includes(index) ? previous : [...previous, index]
            );
          }}
        />
      ))}
      {!reduced && (
        <button
          type="button"
          className="hero-photo-toggle"
          aria-label={paused ? 'Resume hero slideshow' : 'Pause hero slideshow'}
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
  );
}
