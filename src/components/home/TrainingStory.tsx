import { AcademyMark } from '@/components/icons/AcademyMarks';
import AcademyPhoto from '@/components/public/AcademyPhoto';
import { Fragment } from 'react';

const chapters = [
  {
    scene: 'ritual',
    mark: 'belt',
    title: 'Holistic Training', step:'Learn the basics.', detail:'Tie your belt, find your stance and learn to balance. Your first classes combine traditional techniques with strength and mobility work.',
    description:
      'Merging traditional martial arts with modern fitness for total self-improvement and mastery.',
  },
  {
    scene: 'class',
    mark: 'study',
    title: 'Values-Driven Growth', step:'Practice with a partner.', detail:'A coach demonstrates each movement. You take turns practicing it with a partner, learning when to move and when to hold back.',
    description:
      'Fostering respect, confidence, and personal excellence in every student who walks through our doors.',
  },
  {
    scene: 'kick',
    mark: 'aim',
    title: 'Empowerment for All', step:'Make it your own.', detail:'See your progress in a steadier stance, a cleaner kick or the confidence to step onto the competition mat.',
    description:
      'Programs tailored for every age and skill level, guiding you on a journey of self-mastery.',
  },
] as const;

export default function TrainingStory({ standalone=false,home=false }: { standalone?: boolean;home?:boolean }) {
  const Title=home?"h3":"h4";
  return (
    <div className="training-story">
      {chapters.map(({ scene, mark, title, description,step,detail }, i) => (
        <Fragment key={scene}>
          <div className={'story-frame frame-' + scene}>
            <AcademyPhoto scene={scene} priority={standalone && i === 0} />
          </div>
          <div className="story-chapter">
            <div className="flex items-center gap-5 text-ember">
              <AcademyMark kind={mark} className="story-mark size-12" />
              <span aria-hidden="true" className="story-counter">
                0{i + 1} <span className="text-bone/60"> / 03</span>
              </span>
            </div>
            <Title className="gs-display mt-5 text-2xl text-bone sm:text-4xl">
              {home?step:title}
            </Title>
            <p className="mt-4 max-w-md leading-relaxed text-bone/75 sm:text-lg">
              {home?detail:description}
            </p>
          </div>
        </Fragment>
      ))}
    </div>
  );
}
