import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { SectionHeader } from '@/components/home/SectionHeader';
import AcademyPhoto from '@/components/public/AcademyPhoto';
import TrainingStory from './TrainingStory';

const stats = [
  { number: '50+', label: 'Active Students' },
  { number: '5.0', label: 'Google Rating' },
  { number: '12+', label: 'Professional Programs' },
  { number: '2025', label: 'Established, March' },
];

export default function AboutSection({
  standalone = false,
}: {
  standalone?: boolean;
}) {
  return (
    <section
      id="about"
      role="region"
      aria-label="About Ghatak Sports Academy India"
      data-standalone={standalone || undefined}
      className="section-shell gs-section"
    >
      <div className="section-stack">
        <SectionHeader
          compact={standalone}
          eyebrow="About Us"
          title="Where Tradition Meets"
          accent="Excellence"
          description="Empowering champions since inception through the transformative power of martial arts, personal development, and unwavering dedication to excellence."
        />

        <div className="grid gap-10 lg:grid-cols-12 lg:items-center lg:gap-14">
          <div className="lg:col-span-6">
            <h3 className="gs-display text-2xl leading-tight text-bone sm:text-3xl">
              Building Confident, Disciplined &amp; Skilled Individuals
            </h3>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-bone/65 sm:text-lg">
              At Ghatak Sports Academy India, we don't just teach martial arts –
              we transform lives. Our comprehensive approach combines ancient
              wisdom with modern training methods to create champions both
              inside and outside the dojo.
            </p>

            <div className="photo-panel mt-8 aspect-[3/2]">
              <AcademyPhoto scene="team" priority={standalone} />
            </div>
            <p className="mt-7 text-sm text-bone/70">
              <span lang="hi" className="mr-2 text-ember">
                शक्ति, साहस और अनुशासन।
              </span>{' '}
              Strength is born from discipline.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:col-span-6">
            {stats.map((stat, index) => (
              <div
                key={stat.label}
                className={
                  index === 0
                    ? 'rounded-2xl bg-ember p-4 text-ember-foreground sm:p-7'
                    : 'gs-card p-4 sm:p-7'
                }
              >
                <div className="gs-display text-4xl leading-none sm:text-5xl">
                  {stat.number}
                </div>
                <div
                  className={
                    index === 0
                      ? 'mt-2 text-sm font-medium'
                      : 'mt-2 text-sm font-medium text-bone/60'
                  }
                >
                  {stat.label}
                </div>
              </div>
            ))}
            <div className="gs-card col-span-2 flex flex-col gap-4 p-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-7">
              <div>
                <h3 className="gs-display text-2xl leading-none text-bone sm:text-3xl">
                  Ready to Begin Your Journey?
                </h3>
                <p className="mt-2 text-sm text-bone/60">
                  Find the discipline that fits you.
                </p>
              </div>
              <Link to="/programs" className="gs-btn shrink-0">
                Explore Programs <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
        <TrainingStory standalone={standalone} />
      </div>
    </section>
  );
}
