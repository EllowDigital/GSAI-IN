import { SectionHeader } from '@/components/home/SectionHeader';
import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Long-form SEO content block for the homepage.
 * Adds 800+ words of keyword-rich copy with descriptive internal links
 * to /enroll, /student/login, /programs, and /locations/lucknow.
 */
export default function SeoContentSection() {
  return (
    <section
      id="about-academy"
      aria-labelledby="seo-content-heading"
      className="section-shell gs-section gs-section-alt"
    >
      <div className="section-stack">
        <SectionHeader
          eyebrow="India's Premier Martial Arts Academy"
          title="Martial Arts Training"
          accent="in Lucknow"
          headingId="seo-content-heading"
          description="Karate, Taekwondo, MMA, Boxing & Self-Defense. Explore our approach to training, progression and lifelong development."
        />

        <div className="grid gap-x-12 gap-y-6 text-base leading-relaxed text-bone/65 lg:grid-cols-2 [&>h3]:mt-3 [&>h3]:border-t [&>h3]:border-ink-line/40 [&>h3]:pt-6">
          <p>
            <strong>Ghatak Sports Academy India™ (GSAI)</strong> is a
            government-recognised martial arts and combat sports institute
            headquartered in <strong>Lucknow, Uttar Pradesh</strong>. For more
            than a decade we have trained children, teenagers, women, working
            professionals and law-enforcement officers in disciplined,
            world-class martial arts. From beginners stepping onto the mat for
            the very first time to national-level athletes preparing for
            championships, our certified coaches deliver structured curricula in{' '}
            <Link to="/programs" className="text-ember hover:underline">
              Karate
            </Link>
            ,{' '}
            <Link to="/programs" className="text-ember hover:underline">
              Taekwondo
            </Link>
            ,{' '}
            <Link to="/programs" className="text-ember hover:underline">
              Mixed Martial Arts (MMA)
            </Link>
            ,{' '}
            <Link to="/programs" className="text-ember hover:underline">
              Boxing
            </Link>
            ,{' '}
            <Link to="/programs" className="text-ember hover:underline">
              Kickboxing
            </Link>
            ,{' '}
            <Link to="/programs" className="text-ember hover:underline">
              Brazilian Jiu-Jitsu (BJJ)
            </Link>
            , Kalaripayattu and modern Self-Defense.
          </p>

          <div className="border-t border-ink-line/40 pt-6 [&_h3]:border-0 [&_h3]:pt-0 [&_p]:mt-4">
            <h3 className="gs-display text-3xl leading-none text-bone">
              Why GSAI is the Best Martial Arts Academy in Lucknow
            </h3>
            <p>
              Choosing the right academy shapes a student's confidence, fitness
              and long-term success in combat sports. GSAI combines traditional
              martial arts values — respect, discipline and perseverance — with
              modern sports science. Every program is led by{' '}
              <strong>certified black-belt instructors</strong> with national
              and international competition experience. Our purpose-built
              training halls in <strong>Indira Nagar</strong> and{' '}
              <strong>Naubasta Kala, Jankipuram</strong> feature professional
              mats, focus pads, heavy bags, MMA cages and dedicated areas for
              grappling and conditioning. Visit our{' '}
              <Link
                to="/locations/lucknow"
                className="text-ember hover:underline"
              >
                Lucknow training centre page
              </Link>{' '}
              for directions, hours and a full facility tour.
            </p>
          </div>

          <div className="border-t border-ink-line/40 pt-6 [&_h3]:border-0 [&_h3]:pt-0 [&_p]:mt-4">
            <h3 className="gs-display text-3xl leading-none text-bone">
              Karate Classes in Lucknow for Kids and Adults
            </h3>
            <p>
              Karate at GSAI follows the{' '}
              <strong>Shotokan and World Karate Federation (WKF)</strong>{' '}
              syllabus, with a transparent belt-grading system from White Belt
              through Black Belt Dan ranks. Children as young as four learn
              coordination, balance and self-control through playful, structured
              drills. Teen and adult karateka develop kihon (basics), kata
              (forms) and kumite (sparring) under coaches who have represented
              India at international tournaments. Each promotion is tracked
              through our digital{' '}
              <Link to="/student/login" className="text-ember hover:underline">
                student portal
              </Link>{' '}
              so parents and athletes can review fees and belt history at any
              time.
            </p>
          </div>

          <div className="border-t border-ink-line/40 pt-6 [&_h3]:border-0 [&_h3]:pt-0 [&_p]:mt-4">
            <h3 className="gs-display text-3xl leading-none text-bone">
              Taekwondo Coaching with Olympic-Style Sparring
            </h3>
            <p>
              Our Taekwondo program is affiliated with the World Taekwondo (WT)
              framework. Students train Olympic-style sparring, breaking
              techniques and Poomsae forms. Dynamic kicking drills, plyometrics
              and flexibility work make Taekwondo one of the most popular
              disciplines for young athletes in{' '}
              <strong>Lucknow and Uttar Pradesh</strong>. We regularly send
              students to district, state and national selections, with multiple
              medallists every season.
            </p>
          </div>

          <div className="border-t border-ink-line/40 pt-6 [&_h3]:border-0 [&_h3]:pt-0 [&_p]:mt-4">
            <h3 className="gs-display text-3xl leading-none text-bone">
              MMA, Boxing and Kickboxing for Real-World Combat Fitness
            </h3>
            <p>
              For older teens and adults seeking high-intensity combat training,
              our <strong>MMA, Boxing and Kickboxing</strong> programs blend
              striking, clinch work and ground fighting. Sessions are programmed
              in periodised blocks — fundamentals, technical sparring, strength
              and conditioning, and competition prep. Whether your goal is to
              compete in amateur boxing, train for fitness, or simply learn to
              defend yourself, GSAI offers a clear, measurable progression path.
              Browse the full{' '}
              <Link to="/programs" className="text-ember hover:underline">
                list of programs and fees
              </Link>{' '}
              to compare disciplines.
            </p>
          </div>

          <div className="border-t border-ink-line/40 pt-6 [&_h3]:border-0 [&_h3]:pt-0 [&_p]:mt-4">
            <h3 className="gs-display text-3xl leading-none text-bone">
              Women's Self-Defense Training in Lucknow
            </h3>
            <p>
              Personal safety is a fundamental right. Our{' '}
              <strong>self-defense classes for women and girls</strong> in
              Lucknow focus on situational awareness, verbal de-escalation, and
              practical techniques against the most common threats. We also run
              corporate workshops for IT companies, schools and colleges across
              Uttar Pradesh, building safer communities one cohort at a time.
              Schools, NGOs and corporates can request a tailored proposal
              through our{' '}
              <Link to="/enroll" className="text-ember hover:underline">
                enrolment page
              </Link>
              .
            </p>
          </div>

          <div className="border-t border-ink-line/40 pt-6 [&_h3]:border-0 [&_h3]:pt-0 [&_p]:mt-4">
            <h3 className="gs-display text-3xl leading-none text-bone">
              Kalaripayattu — India's Oldest Martial Art
            </h3>
            <p>
              Few academies in North India teach <strong>Kalaripayattu</strong>,
              the ancient Keralite martial art often called the mother of all
              combat systems. GSAI proudly preserves this heritage with weekend
              sessions covering Meipayattu (body conditioning), Kolthari (stick
              fighting) and Angathari (weapon forms). It is a unique opportunity
              for students in <strong>Lucknow</strong> to connect with a
              3,000-year-old Indian tradition.
            </p>
          </div>

          <div className="border-t border-ink-line/40 pt-6 [&_h3]:border-0 [&_h3]:pt-0 [&_p]:mt-4">
            <h3 className="gs-display text-3xl leading-none text-bone">
              How to Join — Easy Online Enrolment
            </h3>
            <p>
              Joining GSAI is simple. Visit our{' '}
              <Link to="/enroll" className="text-ember hover:underline">
                online enrolment page
              </Link>
              , choose your discipline, pick a batch, and complete the form. You
              will receive WhatsApp and email confirmation within hours, along
              with a <strong>free trial class</strong> invitation. Existing
              students can log in to the{' '}
              <Link to="/student/login" className="text-ember hover:underline">
                GSAI student portal
              </Link>{' '}
              to view fee history, belt promotions, upcoming events and
              certificates.
            </p>
          </div>

          <div className="border-t border-ink-line/40 pt-6 [&_h3]:border-0 [&_h3]:pt-0 [&_p]:mt-4">
            <h3 className="gs-display text-3xl leading-none text-bone">
              Recognition, Affiliations and Certifications
            </h3>
            <p>
              GSAI is registered under the Government of India's MSME initiative
              and affiliated with multiple state and national federations
              including Karate, Taekwondo, MMA and Boxing associations. Our
              certificates are recognised for school sports quotas, government
              job applications and university admissions across India. To
              request a press kit, certificate copies or testimonials for
              partnerships, please contact us via the{' '}
              <Link to="/contact" className="text-ember hover:underline">
                contact section
              </Link>
              .
            </p>
          </div>

          <div className="border-t border-ink-line/40 pt-6 [&_h3]:border-0 [&_h3]:pt-0 [&_p]:mt-4">
            <h3 className="gs-display text-3xl leading-none text-bone">
              Train in Lucknow, Compete Across India
            </h3>
            <p>
              Our students have won medals at district, state and national
              championships in Karate, Taekwondo, MMA and Boxing. We provide
              athlete welfare support, nutrition guidance and mental
              conditioning so every student can perform at their peak. Whether
              you are a parent in <strong>Indira Nagar</strong>, a college
              student in <strong>Gomti Nagar</strong>, or a working professional
              in <strong>Hazratganj</strong>, GSAI is the trusted name for
              martial arts training in <strong>Lucknow, Uttar Pradesh</strong>.
              Come train with India's most awarded coaches and discover the
              warrior within.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
