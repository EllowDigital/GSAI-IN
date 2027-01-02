import { useRef, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function TrainingFilm({
  story,
  poster,
}: {
  story: string;
  poster: string;
}) {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  function syncCaptions() {
    const track = player.current?.textTracks[0];
    if (track) track.mode = 'showing';
  }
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
                  setPlaying(false);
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
                controls={false}
                playsInline
                muted
                aria-describedby="training-film-description"
                className="h-full w-full object-contain"
                aria-label="AI training story with animated titles"
                onError={() => setFailed(true)}
                onLoadedMetadata={() => syncCaptions()}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onEnded={() => setPlaying(false)}
              >
                <track
                  kind="captions"
                  src="/assets/videos/training-story.en.vtt"
                  srcLang="en"
                  label="English descriptive captions"
                  default
                  onLoad={() => syncCaptions()}
                />
              </video>
              <button
                type="button"
                aria-label={
                  playing ? 'Pause training story' : 'Play training story'
                }
                className="training-film-control"
                data-playing={playing}
                onClick={togglePlayback}
              >
                {playing ? (
                  <Pause aria-hidden="true" />
                ) : (
                  <Play aria-hidden="true" />
                )}
                <span>{playing ? 'Pause' : 'Play film'}</span>
              </button>
            </>
          )}
        </div>
        <div className="training-film-caption flex flex-wrap justify-between items-center gap-3">
          <p id="training-film-description" className="text-xs text-bone/60">
            Silent film · AI-generated scenes · Animated academy titles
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
