import { useRef, useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function TrainingFilm({
  scenes,
  story,
  poster,
}: {
  scenes: string;
  story?: string;
  poster: string;
}) {
  const [version, setVersion] = useState<'story' | 'scenes'>(
    story ? 'story' : 'scenes'
  );
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  function choose(next: 'story' | 'scenes') {
    player.current?.pause();
    setVersion(next);
    setStarted(false);
    setFailed(false);
  }
  return (
    <section
      className="section-shell gs-section gs-section-alt training-film"
      aria-labelledby="training-film-title"
    >
      <div className="section-stack training-film-layout">
        <div className="training-film-intro flex flex-wrap justify-between items-end gap-6">
          <div>
            <p className="gs-eyebrow mb-4">A training story</p>
            <h2 id="training-film-title" className="gs-title">
              Find your stance.
              <br />
              <span className="text-ember">Build your practice.</span>
            </h2>
          </div>
          <p className="max-w-md leading-relaxed text-bone/70">
            A short visual story about beginning, practicing and finding your
            next step. AI-generated training illustration, not footage of
            academy members.
          </p>
        </div>
        {story && (
          <div
            role="group"
            aria-label="Choose a training film version"
            className="training-film-versions flex flex-wrap gap-3"
          >
            <Button
              variant="outline"
              className="min-h-11 border-ink-line bg-ink text-bone hover:bg-ink-elevated hover:text-bone aria-pressed:border-ember aria-pressed:text-ember"
              aria-pressed={version === 'story'}
              onClick={() => choose('story')}
            >
              With animated titles
            </Button>
            <Button
              variant="outline"
              className="min-h-11 border-ink-line bg-ink text-bone hover:bg-ink-elevated hover:text-bone aria-pressed:border-ember aria-pressed:text-ember"
              aria-pressed={version === 'scenes'}
              onClick={() => choose('scenes')}
            >
              Training scenes only
            </Button>
          </div>
        )}
        <div className="training-film-screen relative overflow-hidden rounded-xl border border-ink-line bg-ink-deep aspect-video">
          {failed ? (
            <div
              role="alert"
              className="grid h-full place-content-center p-6 text-center"
            >
              <p>The training film could not load.</p>
              <Button
                variant="outline"
                className="mt-4 bg-ink text-bone border-ink-line"
                onClick={() => {
                  setFailed(false);
                  setStarted(false);
                }}
              >
                Try again
              </Button>
            </div>
          ) : (
            <>
              <video
                key={version}
                ref={player}
                src={version === 'story' ? story : scenes}
                poster={poster}
                preload="none"
                controls={started}
                playsInline
                muted
                className="h-full w-full object-contain"
                aria-label={
                  version === 'story'
                    ? 'AI training story with animated titles'
                    : 'AI training scenes without titles'
                }
                onError={() => setFailed(true)}
              />
              {!started && (
                <button
                  type="button"
                  aria-label="Play training story"
                  className="absolute inset-0 grid place-content-center bg-ink-deep/20 text-bone"
                  onClick={() => {
                    setStarted(true);
                    void player.current?.play().catch(() => {
                      /* Native controls permit another attempt. */
                    });
                  }}
                >
                  <span className="grid size-16 place-items-center rounded-full border border-bone/70 bg-ink/70">
                    <Play className="size-6 fill-current" aria-hidden="true" />
                  </span>
                </button>
              )}
            </>
          )}
        </div>
        <div className="training-film-caption flex flex-wrap justify-between items-center gap-3">
          <p className="text-xs text-bone/60">
            Silent film · AI-generated scenes
            {story ? ' · Animated academy titles' : ''}
          </p>
          <Link className="gs-link" to="/enroll">
            Start your own journey{' '}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
