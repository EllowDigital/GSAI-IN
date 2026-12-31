import { Link } from 'react-router-dom';
import { SectionHeader } from '@/components/home/SectionHeader';
import React, { useEffect, useMemo } from 'react';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from '@/components/ui/carousel';
import { Star, Quote, User, Award, Pause, Play } from 'lucide-react';

import Autoplay from 'embla-carousel-autoplay';

const testimonials = [
  {
    name: 'Shriti Yadav',
    quote:
      'Joining Ghatak Sports Academy India has been a life-changing experience. The coaches are highly skilled and motivating. Proud to be part of the Ghatak Sports Academy India family!',
    role: 'Taekwondo Student',
    program: 'Taekwondo',
    experience: '2+ years',
    rating: 5,
    avatar: 'S',
  },
  {
    name: 'Sandeep Yadav',
    quote:
      'As a parent, I appreciate the focus on discipline, fitness, and resilience. My child has grown so much since joining. Highly recommended for all ages.',
    role: 'Parent of Young Athlete',
    program: 'Youth Program',
    experience: '1+ years',
    rating: 5,
    avatar: 'S',
  },
  {
    name: 'Sarwan Yadav',
    quote:
      "The range of programs and the supportive environment make every session enjoyable. I've gained new skills and lifelong friends!",
    role: 'Kalarippayattu Practitioner',
    program: 'Kalarippayattu',
    experience: '3+ years',
    rating: 5,
    avatar: 'S',
  },
  {
    name: 'Shivansh Yadav',
    quote:
      'The training, events, and community spirit at Ghatak Sports Academy India are unmatched. I feel stronger and more confident every day.',
    role: 'Martial Arts Enthusiast',
    program: 'Mixed Martial Arts',
    experience: '2+ years',
    rating: 5,
    avatar: 'S',
  },
  {
    name: 'Dr. Priya Sharma',
    quote:
      "The holistic approach to fitness and mental well-being at Ghatak Sports Academy India is remarkable. It's not just about physical training but overall personality development.",
    role: 'Fitness Enthusiast & Doctor',
    program: 'Fitness Training',
    experience: '1+ years',
    rating: 5,
    avatar: 'P',
  },
  {
    name: 'Rahul Kumar',
    quote:
      'From being a complete beginner to competing at state level - Ghatak Sports Academy India has transformed my journey. The personal attention and world-class training make all the difference.',
    role: 'Competitive Athlete',
    program: 'Competition Training',
    experience: '4+ years',
    rating: 5,
    avatar: 'R',
  },
];

const StarRating = ({ rating }: { rating: number }) => (
  <div
    role="img"
    aria-label={rating + ' out of 5 stars'}
    className="flex gap-1"
  >
    {[...Array(5)].map((_, i) => (
      <Star
        key={i}
        size={16}
        className={
          i < rating ? 'text-ember fill-ember' : 'text-bone/80 fill-bone/80'
        }
      />
    ))}
  </div>
);

export default function TestimonialSection() {
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);

  const [paused, setPaused] = React.useState(
    () =>
      typeof window === 'undefined' ||
      !window.matchMedia ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const autoplayPlugin = useMemo(
    () => Autoplay({ delay: 6500, playOnInit: false, stopOnInteraction: true }),
    []
  );

  useEffect(() => {
    if (!api) return;

    const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const respectMotion = () => {
      if (motion?.matches) setPaused(true);
    };
    motion?.addEventListener('change', respectMotion);
    const syncCurrent = () => setCurrent(api.selectedScrollSnap());
    const frame = window.requestAnimationFrame(syncCurrent);

    api.on('select', syncCurrent);

    return () => {
      window.cancelAnimationFrame(frame);
      api.off('select', syncCurrent);
      motion?.removeEventListener('change', respectMotion);
    };
  }, [api]);

  useEffect(() => {
    if (!api || paused || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) autoplayPlugin.play();
      else autoplayPlugin.stop();
    });
    observer.observe(api.rootNode());
    return () => {
      observer.disconnect();
      autoplayPlugin.stop();
    };
  }, [api, autoplayPlugin, paused]);

  return (
    <section
      id="testimonials"
      className="section-shell gs-section"
      aria-labelledby="testimonial-heading"
    >
      {/* Decorative Background */}

      <div className="section-stack">
        {/* Header */}
        <SectionHeader
          eyebrow="Community Voices"
          title="What Our"
          accent="Ghatak Sports Academy India Community Says"
          headingId="testimonial-heading"
          description="Real voices from students, parents, and athletes who’ve grown with Ghatak Sports Academy India."
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 mb-12 md:mb-16">
          {[
            { label: 'Happy Students', value: '500+', icon: User },
            { label: 'Success Stories', value: '10+', icon: Award },
            { label: 'Average Rating', value: '5 ★', icon: Star },
            { label: 'Years Experience', value: '8+', icon: Quote },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="text-center gs-card p-4 sm:p-6 transition-all"
            >
              <Icon className="w-6 h-6 sm:w-8 sm:h-8 text-ember mx-auto mb-2" />
              <div className="text-xl sm:text-2xl font-bold text-bone mb-1">
                {value}
              </div>
              <div className="text-xs sm:text-sm text-bone/60 font-medium">
                {label}
              </div>
            </div>
          ))}
        </div>

        {/* Carousel */}
        <div className="relative">
          <Carousel
            opts={{ align: 'start', loop: true }}
            plugins={[autoplayPlugin]}
            setApi={setApi}
            className="w-full"
            onPointerDown={() => setPaused(true)}
            onFocusCapture={() => setPaused(true)}
            onMouseEnter={() => autoplayPlugin.stop()}
            onMouseLeave={() => {
              if (!paused) autoplayPlugin.play();
            }}
          >
            <CarouselContent className="-ml-4">
              {testimonials.map((t, i) => (
                <CarouselItem
                  key={`${t.name}-${i}`}
                  className="pl-4 basis-full md:basis-1/2 lg:basis-1/3"
                >
                  <div className="h-full">
                    <Card className="gs-card h-full transition-all duration-300 rounded-2xl flex flex-col">
                      <CardHeader className="pb-4">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-3 sm:gap-4">
                            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full text-bone flex items-center justify-center font-bold text-sm sm:text-base bg-ink-elevated">
                              {t.avatar}
                            </div>
                            <div>
                              <CardTitle className="text-sm sm:text-base font-semibold text-bone">
                                {t.name}
                              </CardTitle>
                              <StarRating rating={t.rating} />
                            </div>
                          </div>
                          <Quote className="w-5 h-5 sm:w-6 sm:h-6 text-ember/40" />
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          <span className="bg-ember/10 text-ember px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs rounded-full font-semibold border border-ember/20">
                            {t.program}
                          </span>
                          <span className="bg-ember/10 text-ember px-2.5 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs rounded-full font-semibold border border-ember/20">
                            {t.experience}
                          </span>
                        </div>
                      </CardHeader>
                      <CardContent className="flex-grow flex flex-col">
                        <blockquote className="relative text-bone/80 text-sm leading-relaxed flex-grow">
                          <span className="absolute -top-2 -left-1 text-2xl sm:text-3xl text-ember/50">
                            “
                          </span>
                          <span className="pl-4 block">{t.quote}</span>
                          <span className="absolute -bottom-4 right-1 text-2xl sm:text-3xl text-ember/50">
                            ”
                          </span>
                        </blockquote>
                        <CardDescription className="pt-4 border-t border-ink-line/50 mt-4 text-ember font-medium text-xs">
                          {t.role}
                        </CardDescription>
                      </CardContent>
                    </Card>
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>

            <div className="hidden md:block">
              <CarouselPrevious className="absolute -left-3 lg:-left-5 top-1/2 -translate-y-1/2 bg-ink-deep/50 border border-ink-line/50 text-ember hover:text-ember hover:bg-ink-deep/70 w-11 h-11 transition-all" />
              <CarouselNext className="absolute -right-3 lg:-right-5 top-1/2 -translate-y-1/2 bg-ink-deep/50 border border-ink-line/50 text-ember hover:text-ember hover:bg-ink-deep/70 w-11 h-11 transition-all" />
            </div>
          </Carousel>

          {/* Progress Indicators */}
          <div className="mt-6 flex flex-wrap items-center justify-center sm:mt-8">
            {testimonials.map((t, index) => (
              <button
                type="button"
                key={t.name}
                aria-label={`Read testimonial from ${t.name}`}
                aria-current={index === current ? 'true' : undefined}
                className="group flex h-11 w-8 items-center justify-center sm:w-11"
                onClick={() => {
                  setPaused(true);
                  api?.scrollTo(
                    index,
                    window.matchMedia?.('(prefers-reduced-motion: reduce)')
                      .matches
                  );
                }}
              >
                <span
                  className={
                    index === current
                      ? 'h-2 w-6 rounded-full bg-ember'
                      : 'size-2 rounded-full bg-bone/40 transition-colors group-hover:bg-bone'
                  }
                />
              </button>
            ))}
            <button
              type="button"
              aria-label={paused ? 'Play testimonials' : 'Pause testimonials'}
              onClick={() => setPaused((value) => !value)}
              className="ml-1 grid size-11 place-items-center rounded-full border border-bone/25 text-bone hover:border-ember"
            >
              {paused ? (
                <Play aria-hidden className="size-4" />
              ) : (
                <Pause aria-hidden className="size-4" />
              )}
            </button>
          </div>
        </div>

        {/* Call to Action */}
        <div className="text-center mt-12 md:mt-20">
          <div className="border border-ink-line/50 rounded-2xl p-6 sm:p-10 bg-ink-elevated">
            <h3 className="text-xl sm:text-2xl md:text-3xl gs-display text-bone mb-3 sm:mb-4">
              Ready to Start Your Journey?
            </h3>
            <p className="text-sm sm:text-base text-bone/60 max-w-xl mx-auto mb-6 sm:mb-8">
              Join hundreds who have transformed their lives through our
              world-class programs in martial arts, fitness, and character
              development.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
              <Link
                to="/contact"
                className="gs-btn w-full sm:w-auto justify-center gap-2 py-2.5 sm:py-3"
              >
                Join Our Community <Award className="w-4 h-4 sm:w-5 sm:h-5" />
              </Link>
              <a
                href="https://www.instagram.com/ghataksportsacademy/"
                target="_blank"
                rel="noopener noreferrer"
                className="gs-btn-ghost w-full sm:w-auto justify-center gap-2 py-2.5 sm:py-3"
              >
                Read More Stories <Quote className="w-4 h-4 sm:w-5 sm:h-5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
