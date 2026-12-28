import { Link } from 'react-router-dom';
import { Briefcase, Users, Award } from 'lucide-react';

export default function CorporateSection({
  standalone = false,
}: {
  standalone?: boolean;
}) {
  return (
    <section
      id="corporate"
      data-standalone={standalone || undefined}
      className="section-shell gs-section"
      aria-labelledby="corporate-heading"
    >
      <div className="section-stack">
        <div
          className={
            standalone ? 'sr-only' : 'max-w-4xl mx-auto text-center mb-10'
          }
        >
          <h2
            id="corporate-heading"
            className="text-3xl sm:text-4xl font-bold text-bone mb-4"
          >
            Corporate & MNC Training Programs
          </h2>
          <p className="text-bone/70 max-w-3xl mx-auto">
            Tailored self-defense, team-building and workplace wellness programs
            for organisations across Lucknow and Uttar Pradesh. We partner with
            HR and L&D teams to deliver measurable outcomes — safety training,
            confidence building, leadership under pressure, and resilience
            programs designed for corporate settings.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="gs-card p-6 text-center sm:p-8">
            <div className="mx-auto w-12 h-12 bg-ember/10 rounded-full flex items-center justify-center mb-4">
              <Briefcase className="w-5 h-5 text-ember" />
            </div>
            <h3 className="text-bone font-semibold mb-2">
              Corporate Self‑Defense
            </h3>
            <p className="text-bone/70 text-sm">
              Practical workshops for employees covering personal safety,
              situational awareness and de-escalation techniques.
            </p>
          </div>

          <div className="gs-card p-6 text-center sm:p-8">
            <div className="mx-auto w-12 h-12 bg-ember/10 rounded-full flex items-center justify-center mb-4">
              <Users className="w-5 h-5 text-ember" />
            </div>
            <h3 className="text-bone font-semibold mb-2">
              Team Building & Leadership
            </h3>
            <p className="text-bone/70 text-sm">
              Bespoke experiences focusing on communication, trust, crisis
              response and leadership in high-pressure situations.
            </p>
          </div>

          <div className="gs-card p-6 text-center sm:p-8">
            <div className="mx-auto w-12 h-12 bg-ember/10 rounded-full flex items-center justify-center mb-4">
              <Award className="w-5 h-5 text-ember" />
            </div>
            <h3 className="text-bone font-semibold mb-2">Executive Coaching</h3>
            <p className="text-bone/70 text-sm">
              One-on-one coaching for executives to improve confidence, presence
              and physical wellness as part of leadership development.
            </p>
          </div>
        </div>

        <div className="mt-10 text-center">
          <Link to="/contact" className="gs-btn">
            Request a Corporate Proposal
          </Link>
        </div>
      </div>
    </section>
  );
}
