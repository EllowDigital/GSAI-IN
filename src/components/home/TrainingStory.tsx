import { AcademyMark } from '@/components/icons/AcademyMarks';
import AcademyPhoto from '@/components/public/AcademyPhoto';
import { Fragment, useRef, useEffect, useState } from 'react';

const chapters = [
  {
    scene: 'ritual',
    mark: 'belt',
    title: 'Holistic Training',
    step: 'Learn the basics.',
    detail:
      'Tie your belt, find your stance and learn to balance. Your first classes combine traditional techniques with strength and mobility work.',
    description:
      'Merging traditional martial arts with modern fitness for total self-improvement and mastery.',
  },
  {
    scene: 'class',
    mark: 'study',
    title: 'Values-Driven Growth',
    step: 'Practice with a partner.',
    detail:
      'A coach demonstrates each movement. You take turns practicing it with a partner, learning when to move and when to hold back.',
    description:
      'Fostering respect, confidence, and personal excellence in every student who walks through our doors.',
  },
  {
    scene: 'kick',
    mark: 'aim',
    title: 'Empowerment for All',
    step: 'Make it your own.',
    detail:
      'See your progress in a steadier stance, a cleaner kick or the confidence to step onto the competition mat.',
    description:
      'Programs tailored for every age and skill level, guiding you on a journey of self-mastery.',
  },
] as const;

export default function TrainingStory({ home = false }: { home?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  useEffect(() => {
    if (near || !host.current) return;
    // Some browsers preload every overlapping sticky frame before the first paint.
    // The CSS frames reserve space while the initial hero gets network priority.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: '800px 0px' }
    );
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [near]);
  const Title = home ? 'h3' : 'h4';
  return (
    <div ref={host} className="training-story">
      {chapters.map(({ scene, mark, title, description, step, detail }, i) => (
        <Fragment key={scene}>
          <div
            className={'story-frame frame-' + scene + ' border border-bone/10'}
          >
            {near && <AcademyPhoto scene={scene} />}
          </div>
          <div className="story-chapter">
            <div className="flex items-center gap-4 text-ember">
              <AcademyMark kind={mark} className="story-mark size-12" />
              <span
                aria-hidden="true"
                className="story-counter rounded-full border border-ember/25 bg-ember/10 px-3 py-1"
              >
                0{i + 1} <span className="text-bone/60"> / 03</span>
              </span>
            </div>
            <Title className="gs-display mt-5 text-2xl text-bone sm:text-4xl">
              {home ? step : title}
            </Title>
            <p className="mt-4 max-w-md leading-relaxed text-bone/75 sm:text-lg">
              {home ? detail : description}
            </p>
          </div>
        </Fragment>
      ))}
    </div>
  );
}
