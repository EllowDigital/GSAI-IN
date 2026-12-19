import { SmartImage } from '@/components/ui/smart-image';
import { SectionHeader } from '@/components/home/SectionHeader';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import Spinner from '@/components/ui/spinner';
import { motion, AnimatePresence } from 'framer-motion';
import { useEventsQuery } from '@/hooks/useEventsQuery';
import { Calendar, Clock, MapPin, ArrowRight, Sparkles } from 'lucide-react';
import { EventModal } from '@/components/modals/EventModal';
import type { EventRow } from '@/hooks/useEventsQuery';
import { optimizeSupabaseImageUrl } from '@/utils/supabaseImage';

export default function EventsSection() {
  const navigate = useNavigate();
  const { data: events, isLoading, error, isFetching } = useEventsQuery();
  const eventList = events ?? [];
  const [selectedEvent, setSelectedEvent] = React.useState<EventRow | null>(
    null
  );
  const [isModalOpen, setIsModalOpen] = React.useState(false);

  const formatDateRange = (from?: string | null, to?: string | null) => {
    if (!from) return { start: '', end: null, single: true };

    const start = new Date(from);
    const end = to ? new Date(to) : null;

    const format = (date: Date, withYear = false) =>
      date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        ...(withYear && { year: 'numeric' }),
      });

    return end && start.getTime() !== end.getTime()
      ? { start: format(start), end: format(end, true), single: false }
      : { start: format(start, true), end: null, single: true };
  };

  const handleReadMore = (event: EventRow) => {
    setSelectedEvent(event);
    setIsModalOpen(true);
  };

  const handleViewFullPage = (id: string) => {
    setIsModalOpen(false);
    navigate(`/event/${id}`);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedEvent(null);
  };

  const variants = {
    container: {
      hidden: {},
      visible: {
        opacity: 1,
        transition: { staggerChildren: 0.1, delayChildren: 0.2 },
      },
    },
    card: {
      hidden: { opacity: 0, y: 30 },
      visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
    },
    header: {
      hidden: { opacity: 0, y: 30 },
      visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
    },
  };

  return (
    <section
      id="events"
      className="section-shell gs-section"
    >
      {/* Decorative Background */}

      {/* Floating Icons */}

      <div className="section-stack relative z-10">
        {/* Heading */}
        <SectionHeader
          eyebrow="Upcoming & Highlights"
          title="Events &"
          accent="Tournaments"
          description="Join us for exciting tournaments, workshops, and special events that bring our martial arts community together."
        />

        {/* States */}
        {(isLoading || isFetching) && (
          <div className="flex justify-center py-12 sm:py-16">
            <div className="flex flex-col items-center gap-4">
              <Spinner />
              <span className="text-bone/60 font-medium text-sm sm:text-base">
                Loading events...
              </span>
            </div>
          </div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12 sm:py-16"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-ember/10 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
              <Calendar className="w-8 h-8 sm:w-10 sm:h-10 text-ember" />
            </div>
            <h3 className="text-xl sm:text-2xl gs-display text-bone mb-2 sm:mb-3">
              Unable to Load Events
            </h3>
            <p className="text-bone/60 mb-4 sm:mb-6 max-w-md mx-auto text-sm sm:text-base">
              {error.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="gs-btn justify-center gap-2"
            >
              Try Again
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {!error && !isLoading && eventList.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12 sm:py-16"
          >
            <div className="w-20 h-20 sm:w-24 sm:h-24 bg-ember/10 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
              <Calendar className="w-10 h-10 sm:w-12 sm:h-12 text-ember" />
            </div>
            <h3 className="text-xl sm:text-2xl gs-display text-bone mb-2 sm:mb-3">
              No Events Scheduled
            </h3>
            <p className="text-bone/60 max-w-md mx-auto mb-4 sm:mb-6 text-sm sm:text-base">
              We're planning exciting events and tournaments. Stay tuned for
              updates!
            </p>
            <div className="inline-flex items-center gap-2 text-ember font-semibold text-sm sm:text-base">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>Coming Soon</span>
            </div>
          </motion.div>
        )}

        {/* Events Grid */}
        {eventList.length > 0 && (
          <motion.div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5"
            variants={variants.container}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
          >
            <AnimatePresence>
              {eventList.map((event, idx) => {
                const date = formatDateRange(event.from_date, event.end_date);
                return (
                  <motion.div
                    key={event.id}
                    className="group relative bg-ink-elevated/60 rounded-md border border-ink-line/50 overflow-hidden hover:border-ember/60 transition-all transform hover:-translate-y-2 flex flex-col h-full"
                    variants={variants.card}
                    whileHover={{ y: -3 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.4, delay: idx * 0.07 }}
                  >
                    {/* Image */}
                    <div className="relative h-48 sm:h-56 overflow-hidden">
                      {event.image_url ? (
                        <SmartImage
                          src={event.image_url}
                          alt={event.title}
                          telemetryContext="home-eventssection"
                          imgClassName="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-ink-elevated/60">
                          <Calendar className="w-12 h-12 text-ember/50" />
                        </div>
                      )}
                      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-ink-deep/60 border border-ink-line/50 rounded-lg px-2.5 py-1 sm:px-3 sm:py-1.5 text-xs sm:text-sm font-semibold text-bone">
                        <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 inline-block mr-1.5 text-ember" />
                        {date.single
                          ? date.start
                          : `${date.start} - ${date.end}`}
                      </div>
                      {event.tag && (
                        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 text-bone px-2.5 py-1 sm:px-3 sm:py-1 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-wide bg-ink-elevated">
                          {event.tag}
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="p-5 sm:p-6 flex flex-col flex-grow">
                      <div className="flex items-center text-xs sm:text-sm text-bone/60 mb-2 font-medium">
                        <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5 text-ember" />
                        Upcoming Event
                      </div>
                      <h3 className="text-lg sm:text-xl gs-display text-bone mb-2 line-clamp-2 group-hover:text-ember transition-colors">
                        {event.title}
                      </h3>
                      <p className="text-bone/60 text-sm leading-relaxed line-clamp-3 mb-4 flex-grow">
                        {event.description}
                      </p>
                      <div className="flex items-center justify-between text-xs sm:text-sm border-t border-ink-line/50 pt-4 text-bone/60 group-hover:text-ember/80 transition-colors mt-auto">
                        <div className="flex items-center font-medium">
                          <MapPin className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-1.5" />
                          <span className="truncate max-w-[120px] sm:max-w-none">
                            Ghatak Sports Academy
                          </span>
                        </div>
                        <button
                          onClick={() => handleReadMore(event)}
                          className="flex items-center gap-1 cursor-pointer font-bold text-ember hover:text-ember transition-colors"
                        >
                          Read More
                          <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform" />
                        </button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        )}

        {/* CTA */}
        {eventList.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-center mt-12 md:mt-16"
          >
            <div className="inline-flex flex-col sm:flex-row items-center gap-4 bg-ink-elevated/60 p-6 rounded-md border border-ink-line/50">
              <button
                onClick={() => navigate('/events')}
                className="gs-btn w-full sm:w-auto justify-center px-8 py-3"
              >
                View All Events
              </button>
              <span className="text-bone/60 text-sm sm:text-base font-medium">
                Stay updated with our latest events and tournaments
              </span>
            </div>
          </motion.div>
        )}
      </div>

      <EventModal
        event={selectedEvent}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onViewFullPage={handleViewFullPage}
      />
    </section>
  );
}
