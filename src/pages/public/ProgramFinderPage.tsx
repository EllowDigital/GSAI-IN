import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Target,
  ChevronRight,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import FooterSection from '@/components/layout/FooterSection';
import Seo from '@/components/seo/Seo';
import { ProgramIcon } from '@/components/icons/ProgramIcons';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';

const interestsList = [
  'Fitness & stamina',
  'Self-defence',
  'Confidence & discipline',
  'Competition',
  'Traditional martial arts',
  'Striking & boxing',
  'Grappling',
];
const Advice = z.object({
  summary: z.string(),
  recommendations: z.array(
    z.object({
      slug: z.string(),
      title: z.string(),
      reason: z.string(),
      firstFocus: z.string(),
      ageGroup: z.string(),
      level: z.string(),
    })
  ),
});
const inputStyle =
  'w-full rounded-lg border border-ink-line/60 bg-ink-deep px-4 py-3 text-bone outline-none focus:border-ember focus:ring-2 focus:ring-ember/20';

export default function ProgramFinderPage() {
  const [age, setAge] = useState('');
  const [experience, setExperience] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [validation, setValidation] = useState('');
  const [advice, setAdvice] = useState<z.infer<typeof Advice> | null>(null);
  const busy = useRef(false);
  const mutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke(
        'recommend-programs',
        { body: { age: Number(age), interests, experience, consent } }
      );
      if (error) {
        let message =
          'We could not complete your guidance. Your choices are preserved. Please try again or browse programs.';
        if ('context' in error && error.context instanceof Response) {
          const result = await error.context.json().catch(() => null);
          if (typeof result?.error === 'string') message = result.error;
        }
        throw new Error(message);
      }
      return Advice.parse(data);
    },
    retry: false,
    onSuccess: (data) => setAdvice(data),
    onSettled: () => {
      busy.current = false;
    },
  });
  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy.current) return;
    if (
      !age ||
      !Number.isInteger(Number(age)) ||
      Number(age) < 4 ||
      Number(age) > 100 ||
      !experience ||
      !interests.length ||
      !consent
    ) {
      setValidation(
        'Please enter an age from 4 to 100, choose your experience and at least one interest, and agree to AI guidance.'
      );
      return;
    }
    setValidation('');
    setAdvice(null);
    busy.current = true;
    mutation.mutate();
  }
  return (
    <>
      <Seo
        title="Find Your Martial Arts Program | GSAI Lucknow"
        description="Get personalised AI program guidance at Ghatak Sports Academy. Share your age, goals and experience to find a suitable starting point."
        canonical="/program-finder"
      />
      <Navbar />
      <main className="min-h-dvh bg-ink-deep px-4 pb-20 pt-28 font-body text-bone sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Link to="/programs" className="gs-link text-sm">
            Programs <ChevronRight className="h-3 w-3" /> Program finder
          </Link>
          <header className="mb-10 mt-8 max-w-3xl">
            <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-ember">
              <Sparkles className="h-4 w-4" /> Your journey, your discipline
            </div>
            <h1 className="font-display text-5xl leading-none sm:text-7xl">
              FIND YOUR <span className="text-ember">FIGHTING FORM.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-bone/65 sm:text-lg">
              New to martial arts or ready for your next challenge? Share a
              little about yourself and let our AI guide suggest an academy
              program that fits.
            </p>
          </header>
          <div className="grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <form
              onSubmit={submit}
              className="rounded-xl border border-ink-line/50 bg-ink p-5 sm:p-7"
            >
              <div className="mb-6 flex items-center justify-between">
                <h2 className="font-display text-3xl">YOUR STARTING POINT</h2>
                <span className="text-xs text-bone/45">3 quick questions</span>
              </div>
              <fieldset
                disabled={mutation.isPending}
                className="space-y-6 disabled:opacity-65"
              >
                <div>
                  <label
                    htmlFor="finder-age"
                    className="mb-2 block text-sm font-semibold"
                  >
                    01 / Student's age
                  </label>
                  <input
                    id="finder-age"
                    type="number"
                    inputMode="numeric"
                    min={4}
                    max={100}
                    step={1}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="Age in years"
                    className={inputStyle}
                  />
                  <p className="mt-2 text-xs text-bone/45">
                    Parents and guardians can complete this for their child.
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="finder-experience"
                    className="mb-2 block text-sm font-semibold"
                  >
                    02 / Martial arts experience
                  </label>
                  <Select
                    value={experience}
                    onValueChange={setExperience}
                    disabled={mutation.isPending}
                  >
                    <SelectTrigger
                      id="finder-experience"
                      className="h-12 border-ink-line/60 bg-ink-deep text-bone"
                    >
                      <SelectValue placeholder="Choose your experience" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="beginner">
                        New to martial arts
                      </SelectItem>
                      <SelectItem value="some">
                        Some training experience
                      </SelectItem>
                      <SelectItem value="experienced">
                        Experienced martial artist
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <fieldset>
                  <legend className="mb-3 text-sm font-semibold">
                    03 / What interests you?
                  </legend>
                  <div className="flex flex-wrap gap-2">
                    {interestsList.map((interest) => (
                      <label
                        key={interest}
                        className={`cursor-pointer rounded-lg border px-3 py-2.5 text-sm transition-colors ${interests.includes(interest) ? 'border-ember bg-ember/10 text-bone' : 'border-ink-line/50 text-bone/60 hover:border-bone/40'}`}
                      >
                        <input
                          type="checkbox"
                          checked={interests.includes(interest)}
                          onChange={(e) =>
                            setInterests((prev) =>
                              e.target.checked
                                ? [...prev, interest]
                                : prev.filter((i) => i !== interest)
                            )
                          }
                          className="mr-2 accent-ember"
                        />
                        {interest}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-bone/60">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-ember"
                  />
                  <span>
                    I agree to send the student's age, selected interests and
                    experience to AI Gateway for program guidance. Please do not
                    provide names, contact details or medical information.
                  </span>
                </label>
                <button
                  type="submit"
                  className="gs-btn w-full justify-center disabled:cursor-wait disabled:opacity-60"
                  disabled={mutation.isPending}
                >
                  <Sparkles className="h-4 w-4" />
                  {mutation.isPending
                    ? 'Finding your programs…'
                    : 'Find my programs'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </fieldset>
              {validation && (
                <p role="alert" className="mt-4 text-sm text-ember">
                  {validation}
                </p>
              )}
              <p className="mt-4 text-center text-xs text-bone/40">
                No account needed · No application submitted
              </p>
            </form>
            <section
              aria-label="Your program guidance"
              aria-live="polite"
              aria-busy={mutation.isPending}
            >
              {mutation.isPending ? (
                <div className="rounded-xl border border-ink-line/50 bg-ink p-6">
                  <p
                    role="status"
                    className="mb-6 flex items-center gap-3 text-sm text-bone/70"
                  >
                    <Sparkles className="h-4 w-4 animate-pulse text-ember" />
                    Matching your goals and preparing your guidance…
                  </p>
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      aria-hidden="true"
                      className="mb-4 animate-pulse rounded-lg bg-ink-elevated p-5"
                    >
                      <div className="mb-3 h-6 w-1/2 rounded bg-ink-line/50" />
                      <div className="h-14 rounded bg-ink-line/30" />
                    </div>
                  ))}
                </div>
              ) : mutation.isError ? (
                <div
                  role="alert"
                  className="rounded-xl border border-ember/40 bg-ink p-6"
                >
                  <h2 className="font-display text-3xl">
                    GUIDANCE UNAVAILABLE
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-bone/65">
                    {mutation.error.message}
                  </p>
                  <p className="mt-4 text-sm text-bone/60">
                    Your choices are still in the form. Use “Find my programs”
                    to try again.
                  </p>
                  <Link to="/programs" className="gs-link mt-5">
                    Browse all programs <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : advice ? (
                <>
                  <div className="mb-5">
                    <span className="text-xs font-semibold uppercase tracking-widest text-ember">
                      AI program guidance
                    </span>
                    <h2 className="mt-2 font-display text-3xl">
                      YOUR RECOMMENDED PROGRAMS
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-bone/65">
                      {advice.summary}
                    </p>
                  </div>
                  <div className="space-y-4">
                    {advice.recommendations.map((p, i) => (
                      <article
                        key={p.slug}
                        className="rounded-xl border border-ink-line/50 bg-ink p-5 sm:p-6"
                      >
                        <div className="flex items-center gap-4">
                          <ProgramIcon
                            slug={p.slug}
                            className="h-12 w-12 shrink-0 text-ember"
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] font-semibold uppercase tracking-widest text-ember">
                              {i === 0
                                ? 'Suggested starting point'
                                : 'Also worth exploring'}
                            </span>
                            <h3 className="font-display text-3xl">{p.title}</h3>
                          </div>
                        </div>
                        <div className="my-4 flex flex-wrap gap-2">
                          <span className="gs-tag">{p.ageGroup}</span>
                          <span className="gs-tag">{p.level}</span>
                        </div>
                        <p className="text-sm leading-relaxed text-bone/70">
                          {p.reason}
                        </p>
                        <p className="mt-3 border-l-2 border-ember pl-3 text-sm leading-relaxed text-bone/55">
                          <strong className="text-bone/80">Start with: </strong>
                          {p.firstFocus}
                        </p>
                        <div className="mt-5 flex flex-wrap items-center gap-4">
                          <Link
                            to={`/enroll?program=${encodeURIComponent(p.title)}`}
                            className="gs-link"
                          >
                            Apply for {p.title}{' '}
                            <ArrowRight className="h-4 w-4" />
                          </Link>
                          <Link
                            to={`/programs/${p.slug}`}
                            className="text-xs text-bone/55 underline underline-offset-4"
                          >
                            Explore program
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                  <div className="mt-5 rounded-xl border border-ink-line/40 p-5">
                    <h3 className="font-display text-2xl">
                      WHAT HAPPENS NEXT?
                    </h3>
                    <ol className="mt-3 space-y-3 text-sm text-bone/65">
                      <li>
                        1. Explore the suggested programs and choose a starting
                        point.
                      </li>
                      <li>
                        2. Complete the enrolment form with student and parent
                        details, program choice and Aadhaar.
                      </li>
                      <li>
                        3. The academy reviews your request. Wait for
                        confirmation; applying does not guarantee admission.
                      </li>
                      <li>
                        4. After approval, the academy provides student portal
                        access.
                      </li>
                    </ol>
                    <p className="mt-4 text-xs leading-relaxed text-bone/45">
                      AI guidance is a starting point, not a coach's assessment
                      or medical advice. Confirm suitability, fees and current
                      schedules with the academy. For under-18s, involve a
                      parent or guardian.
                    </p>
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-dashed border-ink-line/60 bg-ink/50 p-8 sm:p-10">
                  <Target className="mb-6 h-12 w-12 text-ember" />
                  <h2 className="font-display text-4xl">
                    ONE GOAL. MANY PATHS.
                  </h2>
                  <p className="mt-4 text-sm leading-relaxed text-bone/60">
                    Your guidance will appear here, with reasons for each
                    recommendation and a clear path to enrolment.
                  </p>
                  <div className="mt-7 space-y-4 border-t border-ink-line/40 pt-6">
                    {[
                      'Programs matched to your age and experience',
                      'Reasons tailored to your training interests',
                      'Explore a program or go straight to the application',
                    ].map((text) => (
                      <p
                        key={text}
                        className="flex items-start gap-3 text-sm text-bone/60"
                      >
                        <ShieldCheck className="h-4 w-4 shrink-0 text-ember" />
                        {text}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
      <FooterSection />
    </>
  );
}
