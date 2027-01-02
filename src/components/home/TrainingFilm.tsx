import { useRef, useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function TrainingFilm({
  story,
  poster,
}: {
  story: string;
  poster: string;
}) {
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [captions, setCaptions] = useState(true);
  const player = useRef<HTMLVideoElement>(null);
  function syncCaptions(enabled = captions) {
    const track = player.current?.textTracks[0];
    if (track) track.mode = enabled ? 'showing' : 'hidden';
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
                ref={player}
                src={story}
                poster={poster}
                preload="none"
                controls={started}
                playsInline
                muted
                aria-describedby="training-film-description"
                className="h-full w-full object-contain"
                aria-label="AI training story with animated titles"
                onError={() => setFailed(true)}
                onLoadedMetadata={() => syncCaptions()}
              >
                <track
                  kind="captions"
                  src="/assets/videos/training-story.en.vtt"
                  srcLang="en"
                  label="English descriptive captions"
                  default={captions}
                  onLoad={() => syncCaptions()}
                />
              </video>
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
          <p id="training-film-description" className="text-xs text-bone/60">
            Silent film · AI-generated scenes · Animated academy titles
          </p>
          <Button
            type="button"
            variant="outline"
            aria-pressed={captions}
            className="min-h-11 border-ink-line bg-ink text-bone hover:bg-ink-elevated hover:text-bone"
            onClick={() => {
              setCaptions(!captions);
              syncCaptions(!captions);
            }}
          >
            English captions {captions ? 'on' : 'off'}
          </Button>
          <Link className="gs-link" to="/enroll">
            Start your own journey{' '}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
