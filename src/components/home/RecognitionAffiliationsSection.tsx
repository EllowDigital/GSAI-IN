import { SectionHeader } from '@/components/home/SectionHeader';
import React from 'react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from '@/components/ui/carousel';
import { Award, Shield, Trophy, Star } from 'lucide-react';
import { motion, Variants } from 'framer-motion';

const logos = [
  {
    name: 'Government of India',
    url: '/assets/affiliations/india.png',
    category: 'government',
  },
  {
    name: 'Ministry of Youth Affairs & Sports',
    url: '/assets/affiliations/ministry.png',
    category: 'government',
  },
  {
    name: 'Fit India',
    url: '/assets/affiliations/fit-india.png',
    category: 'fitness',
  },
  {
    name: 'Khelo India',
    url: '/assets/affiliations/khelo-india.png',
    category: 'sports',
  },
  {
    name: 'MSME',
    url: '/assets/affiliations/MSME.png',
    category: 'certification',
  },
  {
    name: 'ISO Certified',
    url: '/assets/affiliations/iso.png',
    category: 'certification',
  },
  { name: 'SGFI', url: '/assets/affiliations/SGF.png', category: 'federation' },
  {
    name: 'UP Olympic Association',
    url: '/assets/affiliations/up-olympic.png',
    category: 'sports',
  },
  {
    name: 'UP Kalaripayattu Federation',
    url: '/assets/affiliations/up-kalarippayattu.png',
    category: 'federation',
  },
  {
    name: 'Taekwondo Federation',
    url: '/assets/affiliations/takewondo.png',
    category: 'federation',
  },
  {
    name: 'Indian Kalaripayattu Federation',
    url: '/assets/affiliations/in-kalarippayattufed.png',
    category: 'federation',
  },
];

const containerVariants: Variants = {
  hidden: {},
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: 'easeOut',
    },
  },
};

const highlights = [
  {
    icon: Shield,
    title: 'Government Recognized',
    description:
      'Officially recognized by Government of India and Ministry of Youth Affairs & Sports',
    color: 'bg-ember/10',
  },
  {
    icon: Trophy,
    title: 'Sports Federations',
    description:
      'Affiliated with multiple national and state sports federations',
    color: 'bg-ember/10',
  },
  {
    icon: Star,
    title: 'Quality Certified',
    description:
      'ISO certified academy with MSME registration for quality assurance',
    color: 'bg-ember/10',
  },
];

export default function RecognitionAffiliationsSection() {
  return (
    <section
      id="recognitions"
      className="section-shell gs-section"
      aria-labelledby="recognitions-heading"
    >
      {/* Background Elements */}

      <div className="section-stack relative z-10">
        {/* Section Header */}
        <SectionHeader
          eyebrow="Trust & Excellence"
          title="Recognitions &"
          accent="Affiliations"
          headingId="recognitions-heading"
          description="Proudly recognized and affiliated with premier national and state organizations driving excellence in sports, fitness, and martial arts."
        />

        {/* Highlights Section */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 mb-16 md:mb-20"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          variants={containerVariants}
        >
          {highlights.map((highlight, index) => (
            <motion.div
              key={highlight.title}
              className="group bg-ink-elevated/60 rounded-md p-6 sm:p-8 transition-all duration-300 border border-ink-line/50 hover:border-ember/50 flex flex-col items-center text-center h-full"
              variants={itemVariants}
              whileHover={{ y: -3 }}
            >
              <div
                className={`w-14 h-14 sm:w-16 sm:h-16 ${highlight.color} rounded-2xl flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300`}
              >
                <highlight.icon className="w-7 h-7 sm:w-8 sm:h-8 text-bone" />
              </div>

              <h3 className="text-xl sm:text-2xl gs-display text-bone mb-3 group-hover:text-ember transition-colors">
                {highlight.title}
              </h3>
              <p className="text-bone/60 leading-relaxed text-sm sm:text-base">
                {highlight.description}
              </p>
            </motion.div>
          ))}
        </motion.div>

        {/* Logo Carousel Section */}
        <motion.div
          className="bg-ink-elevated/60 rounded-md p-8 md:p-12 border border-ink-line/50 relative overflow-hidden"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          variants={itemVariants}
        >

          <div className="relative z-10 text-center mb-10 md:mb-12">
            <h3 className="text-2xl md:text-3xl gs-display text-bone mb-4">
              Our Prestigious Affiliations
            </h3>
            <p className="text-bone/60 text-base sm:text-lg max-w-2xl mx-auto">
              These recognitions validate our commitment to excellence and
              ensure the highest standards in training and education.
            </p>
          </div>

          <div className="relative flex items-center w-full justify-center z-10">
            <Carousel
              opts={{
                align: 'center',
                loop: true,
                slidesToScroll: 1,
                dragFree: true,
              }}
              className="w-full max-w-6xl px-8 sm:px-12"
            >
              <CarouselPrevious
                aria-label="Scroll left"
                className="left-0 sm:-left-4 bg-ink-elevated hover:bg-ember/20 border-ink-line/50 hover:border-ember/50 text-bone hover:text-ember h-10 w-10 sm:h-12 sm:w-12"
              />
              <CarouselContent className="-ml-4 py-4">
                {logos.map((logo, index) => (
                  <CarouselItem
                    key={logo.name}
                    className="pl-4 basis-1/2 sm:basis-1/3 md:basis-1/4 lg:basis-1/5 flex justify-center"
                  >
                    <motion.div
                      className="group flex flex-col items-center w-full max-w-[140px]"
                      title={logo.name}
                      whileHover={{ scale: 1.05 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="relative w-full aspect-square bg-bone rounded-md p-4 transition-all duration-300 border border-ink-line/50 group-hover:border-ember/50 flex items-center justify-center mb-3">
                        <img
                          src={logo.url}
                          alt={logo.name}
                          loading="lazy"
                          className="max-w-full max-h-full object-contain filter grayscale group-hover:grayscale-0 transition-all duration-500 opacity-80 group-hover:opacity-100"
                        />
                      </div>
                      <span className="text-xs sm:text-sm text-center text-bone/60 group-hover:text-ember transition-colors font-medium leading-tight line-clamp-2">
                        {logo.name}
                      </span>
                    </motion.div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselNext
                aria-label="Scroll right"
                className="right-0 sm:-right-4 bg-ink-elevated hover:bg-ember/20 border-ink-line/50 hover:border-ember/50 text-bone hover:text-ember h-10 w-10 sm:h-12 sm:w-12"
              />
            </Carousel>
          </div>

          <div className="text-center mt-10 md:mt-12 pt-8 border-t border-ink-line/50 relative z-10">
            <p className="text-bone/60 text-sm mb-6">
              These affiliations ensure our training programs meet the highest
              national and international standards.
            </p>

            <div className="flex flex-wrap gap-3 justify-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-ember/10 text-ember rounded-full text-sm font-medium border border-ember/20">
                <Trophy className="w-4 h-4" />
                <span>Excellence Recognized</span>
              </div>

              <div className="inline-flex items-center gap-2 px-4 py-2 bg-ember/10 text-ember rounded-full text-sm font-medium border border-ember/20">
                <Shield className="w-4 h-4" />
                <span>Quality Assured</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
