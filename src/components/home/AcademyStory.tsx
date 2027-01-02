import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import TrainingStory from './TrainingStory';

export default function AcademyStory() {
  return (
    <section
      id="about"
      aria-labelledby="story-title"
      className="section-shell gs-section gs-section-alt"
    >
      <div className="section-stack">
        <div className="grid items-end gap-5 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="gs-eyebrow mb-4">How we train</p>
            <h2 id="story-title" className="gs-title">
              From the first bow{' '}
              <span className="block text-ember">to the black belt.</span>
            </h2>
          </div>
          <div>
            <p className="max-w-lg text-base leading-relaxed text-bone/75 sm:text-lg">
              In our Lucknow classes, students learn a new movement, practice it
              with a partner and build the confidence to use it on their own.
            </p>
            <div className="mt-3 flex flex-wrap gap-x-6">
              <Link to="/about" className="gs-link">
                Our academy <ArrowRight aria-hidden className="size-4" />
              </Link>
              <Link to="/coaches" className="gs-link">
                Meet the coaches <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
          </div>
        </div>
        <TrainingStory home />
      </div>
    </section>
  );
}
