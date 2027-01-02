import { useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import '@/styles/presenter-film.css';

/** A captioned walking-presenter video with one custom play/pause control. */
export default function PresenterFilm({
  name,
  src,
  poster,
}: {
  name: string;
  src: string;
  poster: string;
}) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const player = useRef<HTMLVideoElement>(null);

  function togglePlayback() {
    const video = player.current;
    if (!video) return;
    if (!video.paused) video.pause();
    else {
      if (video.ended) video.currentTime = 0;
      void video.play().catch(() => setPlaying(false));
    }
  }

  if (failed)
    return (
      <div role="alert" className="presenter-film presenter-film-error">
        <p>This video could not load.</p>
        <button
          type="button"
          className="gs-btn-ghost"
          onClick={() => {
            setFailed(false);
            setPlaying(false);
          }}
        >
          Try again
        </button>
      </div>
    );

  return (
    <div className="presenter-film">
      <video
        ref={player}
        src={src}
        poster={poster}
        preload="none"
        controls={false}
        playsInline
        aria-label={`${name}, captioned video guide`}
        onError={() => setFailed(true)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <button
        type="button"
        aria-label={`${playing ? 'Pause' : 'Play'} video: ${name}`}
        className="presenter-film-control"
        data-playing={playing}
        onClick={togglePlayback}
      >
        {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </button>
    </div>
  );
}
