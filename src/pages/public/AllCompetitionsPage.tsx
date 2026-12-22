import PublicPageIntro from '@/components/public/PublicPageIntro';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Trophy,
  Calendar,
  MapPin,
  Users,
  ArrowLeft,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import FooterSection from '@/components/layout/FooterSection';
import Seo from '@/components/seo/Seo';
import { useEnhancedQuery } from '@/hooks/useEnhancedQuery';
import { supabase } from '@/services/supabase/client';
import Spinner from '@/components/ui/spinner';

const variants = {
  container: {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1, delayChildren: 0.2 },
    },
  },
  card: {
    hidden: { opacity: 0, y: 30 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  },
};

const AllCompetitionsPage: React.FC = () => {
  const navigate = useNavigate();

  const {
    data: competitions = [],
    isLoading,
    error,
  } = useEnhancedQuery({
    queryKey: ['competitions', 'all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('competitions')
        .select(
          'id, name, date, end_date, location_text, description, image_url, status, max_participants'
        )
        .order('date', { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enableRealtime: true,
    realtimeTable: 'competitions',
    staleTime: 1000 * 60 * 2,
    retryAttempts: 3,
  });

  const upcoming = competitions.filter(
    (c: any) => c.status === 'upcoming' || c.status === 'ongoing'
  );
  const past = competitions.filter((c: any) => c.status === 'completed');

  const renderCard = (comp: any) => (
    <motion.div
      key={comp.id}
      variants={variants.card}
      className="group relative rounded-2xl border border-bone/10 bg-bone/5 backdrop-blur-sm overflow-hidden hover:border-ember/30 transition-all duration-500 hover:shadow-[0_8px_32px_rgba(234,179,8,0.15)] flex flex-col"
    >
      {comp.image_url && (
        <div className="h-44 sm:h-52 overflow-hidden relative">
          <img
            src={comp.image_url}
            alt={comp.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/80 via-transparent to-transparent" />
          <div className="absolute top-3 right-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md ${
                comp.status === 'ongoing'
                  ? 'bg-ember/20 text-ember border border-ember/30'
                  : comp.status === 'completed'
                    ? 'bg-ink-elevated/20 text-bone/60 border border-ink-line/30'
                    : 'bg-ember/20 text-ember border border-ember/30'
              }`}
            >
              {comp.status === 'ongoing' ? (
                <>
                  <span className="w-1.5 h-1.5 bg-ember rounded-full animate-pulse" />{' '}
                  Live Now
                </>
              ) : comp.status === 'completed' ? (
                'Completed'
              ) : (
                'Upcoming'
              )}
            </span>
          </div>
        </div>
      )}

      <div
        className={`p-5 sm:p-6 flex flex-col flex-grow ${!comp.image_url ? 'pt-6' : ''}`}
      >
        {!comp.image_url && (
          <div className="mb-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                comp.status === 'ongoing'
                  ? 'bg-ember/20 text-ember border border-ember/30'
                  : comp.status === 'completed'
                    ? 'bg-ink-elevated/20 text-bone/60 border border-ink-line/30'
                    : 'bg-ember/20 text-ember border border-ember/30'
              }`}
            >
              {comp.status === 'ongoing'
                ? '🔴 Live'
                : comp.status === 'completed'
                  ? 'Completed'
                  : 'Upcoming'}
            </span>
          </div>
        )}

        <h3 className="font-bold text-bone text-lg sm:text-xl line-clamp-2 group-hover:text-ember transition-colors duration-300 mb-2">
          {comp.name}
        </h3>

        {comp.description && (
          <p className="text-sm text-bone/60 line-clamp-3 leading-relaxed mb-4 flex-grow">
            {comp.description}
          </p>
        )}

        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-bone/45 pt-2 border-t border-bone/10 mt-auto">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-ember" />
            {format(new Date(comp.date), 'MMM d, yyyy')}
            {comp.end_date && ` – ${format(new Date(comp.end_date), 'MMM d')}`}
          </span>
          {comp.location_text && (
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-ember" /> {comp.location_text}
            </span>
          )}
          {comp.max_participants && (
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-ember" /> Max{' '}
              {comp.max_participants}
            </span>
          )}
        </div>
      </div>

      <div className="h-0.5 w-full bg-gradient-to-r from-ember via-ember to-ember opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
    </motion.div>
  );

  return (
    <>
      <Seo
        title="All Competitions - Ghatak Sports Academy India"
        description="Browse all competitions, tournaments and championships at Ghatak Sports Academy India. Register via Student Portal to participate."
        canonical="/competitions"
        keywords={[
          'martial arts competitions',
          'karate tournament',
          'taekwondo championship',
          'MMA competition',
          'sports tournament lucknow',
        ]}
      />

      <Navbar />

      <main className="min-h-dvh bg-ink-deep relative overflow-hidden font-body text-bone">
        {/* Decorative Background */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-ember/20 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-ember/20 rounded-full blur-[100px]" />
        </div>

        <Sparkles className="absolute top-32 right-12 w-8 h-8 text-ember opacity-20 animate-float" />
        <Trophy
          className="absolute bottom-40 left-10 w-10 h-10 text-ember opacity-15 animate-float"
          style={{ animationDelay: '2s' }}
        />

        {/* Header */}
        <section className="relative pt-28 pb-8 px-4 sm:px-6 lg:px-8">
          <div className="relative z-10 max-w-7xl mx-auto">
            <motion.button
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 mb-8 px-4 py-2 text-bone/60 hover:text-ember transition-colors rounded-full hover:bg-bone/5"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </motion.button>

            <PublicPageIntro
              embedded
              eyebrow="The competitive spirit"
              title="Competitions &"
              accent="Championships"
              description="Explore academy competitions and championships. Current students can register through the Student Portal."
            />
          </div>
        </section>

        {/* Content */}
        <section className="px-4 sm:px-6 lg:px-8 pb-20 relative z-10">
          <div className="max-w-7xl mx-auto">
            {isLoading && (
              <div className="flex justify-center py-16">
                <div className="flex flex-col items-center gap-4">
                  <Spinner className="text-ember" />
                  <span className="text-bone/60 font-medium">
                    Loading competitions...
                  </span>
                </div>
              </div>
            )}

            {error && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-16"
              >
                <div className="w-20 h-20 bg-ember/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-ember/20">
                  <Trophy className="w-10 h-10 text-ember" />
                </div>
                <h3 className="text-2xl font-bold text-bone mb-3">
                  Unable to Load Competitions
                </h3>
                <button
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-ember text-bone rounded-xl font-semibold hover:bg-ember transition-all"
                >
                  Try Again <ArrowRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}

            {!error && !isLoading && competitions.length === 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-16"
              >
                <div className="w-24 h-24 bg-ember/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Trophy className="w-12 h-12 text-ember" />
                </div>
                <h3 className="text-2xl font-bold text-bone mb-3">
                  No Competitions Yet
                </h3>
                <p className="text-bone/60 max-w-md mx-auto">
                  Stay tuned for upcoming tournaments and championships!
                </p>
              </motion.div>
            )}

            {/* Upcoming / Ongoing */}
            {upcoming.length > 0 && (
              <div className="mb-16">
                <motion.h2
                  className="text-2xl sm:text-3xl font-bold text-bone mb-8 flex items-center gap-3"
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                >
                  <span className="w-1.5 h-8 bg-gradient-to-b from-ember to-ember rounded-full" />
                  Upcoming & Ongoing
                </motion.h2>
                <motion.div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
                  variants={variants.container}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.1 }}
                >
                  {upcoming.map(renderCard)}
                </motion.div>
              </div>
            )}

            {/* Past */}
            {past.length > 0 && (
              <div>
                <motion.h2
                  className="text-2xl sm:text-3xl font-bold text-bone mb-8 flex items-center gap-3"
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                >
                  <span className="w-1.5 h-8 bg-gradient-to-b from-gray-400 to-gray-600 rounded-full" />
                  Past Competitions
                </motion.h2>
                <motion.div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
                  variants={variants.container}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.1 }}
                >
                  {past.map(renderCard)}
                </motion.div>
              </div>
            )}

            {/* Register CTA */}
            {upcoming.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: 0.3 }}
                className="text-center mt-16"
              >
                <div className="inline-flex flex-col sm:flex-row items-center gap-4 bg-bone/5 backdrop-blur-sm p-6 rounded-2xl border border-bone/10">
                  <Link to="/student">
                    <button className="btn-primary w-full sm:w-auto justify-center px-8 py-3 text-base sm:text-lg shadow-lg shadow-none bg-ember border-0 text-bone gap-2">
                      Register via Student Portal{' '}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </Link>
                  <span className="text-bone/60 text-sm sm:text-base font-medium">
                    Login to register for competitions
                  </span>
                </div>
              </motion.div>
            )}
          </div>
        </section>
      </main>

      <FooterSection />
    </>
  );
};

export default AllCompetitionsPage;
