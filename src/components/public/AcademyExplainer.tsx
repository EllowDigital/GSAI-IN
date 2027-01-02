import { useId, useRef, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import '@/styles/academy-explainer.css';
import explainerPoster from '@/assets/videos/academy-explainer-poster.webp.asset.json';
import explainerVideo from '@/assets/videos/academy-explainer.mp4.asset.json';

const steps = [
  ['01', 'Choose your program'],
  ['02', 'Speak with the academy'],
  ['03', 'Begin your practice'],
];

export default function AcademyExplainer({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  function togglePlayback() {
    const video = player.current;
    if (!video) return;
    if (!video.paused) video.pause();
    else {
      if (video.ended) video.currentTime = 0;
      void video.play().catch(() => setPlaying(false));
    }
  }

  return (
    <section
      className={
        embedded
          ? 'academy-explainer academy-explainer-embedded'
          : 'academy-explainer gs-section gs-section-alt'
      }
      aria-labelledby={titleId}
    >
      <div
        className={
          embedded
            ? 'academy-explainer-inner'
            : 'section-stack academy-explainer-inner'
        }
      >
        <div className="academy-explainer-copy">
          <p className="gs-eyebrow">Your next step, explained</p>
          <h2 id={titleId} className="gs-title">
            From first question
            <span className="block text-ember">to first class.</span>
          </h2>
          <p id={descriptionId} className="academy-explainer-description">
            A 30-second guide to life at the academy, choosing a suitable
            program and completing your enrolment.
          </p>
          <ol className="academy-explainer-steps">
            {steps.map(([number, label]) => (
              <li key={number}>
                <span aria-hidden="true">{number}</span>
                {label}
              </li>
            ))}
          </ol>
        </div>

        <div className="academy-explainer-player">
          <div className="academy-explainer-screen">
            {failed ? (
              <div role="alert" className="academy-explainer-error">
                <p>The academy explainer could not load.</p>
                <button
                  type="button"
                  className="academy-explainer-retry"
                  onClick={() => {
                    setFailed(false);
                    setPlaying(false);
                  }}
                >
                  Try again
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={player}
                  src={explainerVideo.url}
                  poster={explainerPoster.url}
                  preload="none"
                  controls={false}
                  playsInline
                  aria-label="Narrated guide to academy programs and enrolment"
                  aria-describedby={descriptionId}
                  onError={() => setFailed(true)}
                  onPlay={() => setPlaying(true)}
                  onPause={() => setPlaying(false)}
                  onEnded={() => setPlaying(false)}
                />
                <button
                  type="button"
                  aria-label={
                    playing ? 'Pause academy explainer' : 'Play academy explainer'
                  }
                  className="academy-explainer-control"
                  data-playing={playing}
                  onClick={togglePlayback}
                >
                  {playing ? (
                    <Pause aria-hidden="true" />
                  ) : (
                    <Play aria-hidden="true" />
                  )}
                  <span>{playing ? 'Pause' : 'Play guide'}</span>
                </button>
              </>
            )}
          </div>
          <div className="academy-explainer-meta">
            <span>English narration · 30 seconds</span>
            <Link className="gs-link" to="/programs">
              Explore programs <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
