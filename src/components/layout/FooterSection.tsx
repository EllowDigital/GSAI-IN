import { InstallApp } from '@/components/common/InstallApp';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Youtube,
  Mail,
  MapPin,
  Instagram,
  Twitter,
  Phone,
  Clock,
  Heart,
  ChevronUp,
  ArrowRight,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { ACADEMY_CONTACT_EMAIL } from '@/config/contact';

const quickLinks = [
  { name: 'Home', href: '/' },
  { name: 'Programs', href: '/programs' },
  { name: 'Members', href: '/members' },
  { name: 'Gallery', href: '/gallery' },
  { name: 'Contact', href: '/contact' },
  { name: 'Location', href: '/locations/lucknow' },
  { name: 'Student Portal', href: '/student' },
  { name: 'FAQ', href: '/faq' },
];

const legalLinks = [
  { name: 'Privacy Policy', href: '/privacy' },
  { name: 'Terms of Service', href: '/terms' },
];

const programs = [
  { name: 'Karate', href: '#programs' },
  { name: 'Taekwondo', href: '#programs' },
  { name: 'Kickboxing', href: '#programs' },
  { name: 'MMA', href: '#programs' },
  { name: 'Boxing', href: '#programs' },
  { name: 'Cricket', href: '#programs' },
];

const containerVariants = {
  hidden: {},
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
    },
  },
};

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

export default function FooterSection() {
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    fetch('/last-updated.json', { cache: 'no-cache' })
      .then((res) => res.json())
      .then((data) => {
        if (!mounted) return;
        if (data?.lastUpdated) {
          try {
            const d = new Date(data.lastUpdated);
            const formatted = new Intl.DateTimeFormat('en-GB', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            }).format(d);
            setLastUpdated(formatted);
          } catch (e) {
            setLastUpdated(null);
          }
        }
      })
      .catch(() => {
        /* ignore */
      });
    return () => {
      mounted = false;
    };
  }, []);
  return (
    <footer className="relative bg-ink-deep font-body text-bone overflow-hidden border-t border-ink-line/40">
      {/* Back to Top Button */}
      <div className="relative z-20 flex justify-center">
        <button
          onClick={scrollToTop}
          className="absolute -top-6 bg-ember text-bone p-3 rounded-full   transition-all duration-300 transform hover:scale-110 focus:outline-none focus:ring-4 focus:ring-ember/30 border-2 border-ink-deep"
          aria-label="Back to top"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
      </div>

      <div className="relative z-10 container mx-auto px-6 sm:px-8 lg:px-16">
        {/* Main Footer Content */}
        <motion.div
          className="pt-16 pb-8"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={containerVariants}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12">
            {/* Brand Column */}
            <motion.div className="lg:col-span-1" variants={itemVariants}>
              <div className="mb-6">
                <h3 className="gs-display text-3xl md:text-4xl text-ember mb-4">
                  Ghatak Sports Academy India™
                </h3>
                <p className="text-bone/60 text-sm leading-relaxed mb-6">
                  Empowering youth and athletes through structured training,
                  discipline, and innovation. Join our thriving community to
                  unlock your strength and potential.
                </p>

                {/* Contact Info */}
                <div className="space-y-4">
                  <div className="flex items-center gap-3 group">
                    <div className="w-8 h-8 bg-ink-elevated/60 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-ember/20 transition-colors">
                      <Phone className="w-4 h-4 text-ember" />
                    </div>
                    <div>
                      <a
                        href="tel:+916394135988"
                        className="text-bone/60 hover:text-ember transition-colors duration-300 text-sm font-medium"
                      >
                        +91 63941 35988
                      </a>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 group">
                    <div className="w-8 h-8 bg-ink-elevated/60 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-ember/20 transition-colors">
                      <Mail className="w-4 h-4 text-ember" />
                    </div>
                    <div>
                      <a
                        href={`mailto:${ACADEMY_CONTACT_EMAIL}`}
                        className="text-bone/60 hover:text-ember transition-colors duration-300 text-sm font-medium"
                      >
                        {ACADEMY_CONTACT_EMAIL}
                      </a>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 group">
                    <div className="w-8 h-8 bg-ink-elevated/60 rounded-lg flex items-center justify-center flex-shrink-0 mt-1 group-hover:bg-ember/20 transition-colors">
                      <MapPin className="w-4 h-4 text-ember" />
                    </div>
                    <div>
                      <p className="text-bone/60 text-sm leading-relaxed">
                        Badshah kheda, Takrohi Rd, nearby Balaji Chauraha,
                        Indira Nagar, Lucknow, Uttar Pradesh 226028
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 group">
                    <div className="w-8 h-8 bg-ink-elevated/60 rounded-lg flex items-center justify-center flex-shrink-0 group-hover:bg-ember/20 transition-colors">
                      <Clock className="w-4 h-4 text-ember" />
                    </div>
                    <div>
                      <p className="text-bone/60 text-sm">
                        Mon-Sat: 4:00 PM - 8:00 PM
                        <br />
                        Sun: 7:00 AM - 11:00 AM
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Quick Links Column */}
            <motion.div className="lg:col-span-1" variants={itemVariants}>
              <h4 className="gs-display text-xl text-bone mb-6 relative inline-block">
                Quick Links
                <div className="absolute -bottom-2 left-0 w-12 h-1 bg-ember rounded-full"></div>
              </h4>
              <ul className="space-y-3">
                {quickLinks.map((link) => (
                  <li key={link.name}>
                    <Link
                      to={link.href}
                      className="group text-bone/60 hover:text-ember transition-colors duration-300 text-sm flex items-center gap-2"
                    >
                      <ArrowRight className="w-3 h-3 text-bone/60 group-hover:text-ember transition-colors" />
                      <span>{link.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Programs Column */}
            <motion.div className="lg:col-span-1" variants={itemVariants}>
              <h4 className="gs-display text-xl text-bone mb-6 relative inline-block">
                Our Programs
                <div className="absolute -bottom-2 left-0 w-12 h-1 bg-ember rounded-full"></div>
              </h4>
              <ul className="space-y-3">
                {programs.map((program) => (
                  <li key={program.name}>
                    <a
                      href={program.href}
                      className="group text-bone/60 hover:text-ember transition-colors duration-300 text-sm flex items-center gap-2"
                    >
                      <ArrowRight className="w-3 h-3 text-bone/60 group-hover:text-ember transition-colors" />
                      <span>{program.name}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Social & Newsletter Column */}
            <motion.div className="lg:col-span-1" variants={itemVariants}>
              <h4 className="gs-display text-xl text-bone mb-6 relative inline-block">
                Connect With Us
                <div className="absolute -bottom-2 left-0 w-12 h-1 bg-ember rounded-full"></div>
              </h4>

              {/* Social Links */}
              <div className="flex gap-4 mb-8">
                <a
                  href="https://www.youtube.com/@ghatakgsai"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="group w-10 h-10 bg-ink-elevated/60 rounded-lg flex items-center justify-center hover:bg-ember transition-all duration-300 transform hover:-translate-y-1"
                >
                  <Youtube className="w-5 h-5 text-bone/60 group-hover:text-bone transition-colors duration-300" />
                </a>
                <a
                  href="https://www.instagram.com/ghataksportsacademy"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="group w-10 h-10 bg-ink-elevated/60 rounded-lg flex items-center justify-center hover:bg-ember transition-all duration-300 transform hover:-translate-y-1"
                >
                  <Instagram className="w-5 h-5 text-bone/60 group-hover:text-bone transition-colors duration-300" />
                </a>
                <a
                  href="https://x.com/ghataksportsacademy"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X (Twitter)"
                  className="group w-10 h-10 bg-ink-elevated/60 rounded-lg flex items-center justify-center hover:bg-ember transition-all duration-300 transform hover:-translate-y-1"
                >
                  <Twitter className="w-5 h-5 text-bone/60 group-hover:text-bone transition-colors duration-300" />
                </a>
              </div>

              {/* Call to Action */}
              <div className="bg-ink-elevated/60 rounded-md p-6  border border-ink-line/40">
                <h5 className="gs-display text-xl text-bone mb-2">
                  Ready to Start?
                </h5>
                <p className="text-bone/60 text-xs mb-4 leading-relaxed">
                  Join our academy and begin your martial arts journey today.
                </p>
                <div className="flex flex-col gap-3">
                  <a
                    href="tel:+916394135988"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-ember text-bone font-semibold rounded-sm   transition-all duration-300 text-sm hover:-translate-y-0.5"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Call Now</span>
                  </a>
                  <a
                    href="#contact"
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-ink-elevated text-bone font-semibold rounded-sm  hover:bg-ink-elevated transition-all duration-300 text-sm hover:-translate-y-0.5"
                  >
                    <span>Contact Us</span>
                  </a>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Footer Bottom */}
        <motion.div
          className="border-t border-ink-line/40 py-8"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          variants={itemVariants}
        >
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            {/* Copyright */}
            <div className="text-center md:text-left order-2 md:order-1">
              <p className="text-bone/60 text-xs sm:text-sm">
                &copy; {new Date().getFullYear()} Ghatak Sports Academy India™.
                All rights reserved.
              </p>
            </div>

            {/* Last updated badge */}
            {lastUpdated && (
              <div className="order-3 md:order-2 ml-0 md:ml-4">
                <span className="inline-flex items-center gap-2 bg-ember text-ember-foreground px-3 py-1 rounded-full text-xs font-semibold">
                  <svg
                    className="w-3 h-3"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M12 8v5l3 3" />
                  </svg>
                  <span>Last updated</span>
                  <span className="ml-1 text-[11px] text-ember-foreground opacity-90">
                    {lastUpdated}
                  </span>
                </span>
              </div>
            )}

            {/* Legal Links */}
            <div className="flex items-center gap-6 order-1 md:order-2">
              {legalLinks.map((link, index) => (
                <React.Fragment key={link.name}>
                  <a
                    href={link.href}
                    className="text-bone/60 hover:text-ember transition-colors duration-300 text-xs sm:text-sm"
                  >
                    {link.name}
                  </a>
                  {index < legalLinks.length - 1 && (
                    <div className="w-1 h-1 bg-bone/60 rounded-full"></div>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Credits */}
          <div className="text-center mt-6 pt-6 border-t border-ink-line/40">
            <div className="inline-flex items-center gap-1.5 text-bone/60 text-xs">
              <span>Crafted with</span>
              <Heart className="w-3 h-3 text-ember animate-pulse fill-ember" />
              <span>by</span>
              <a
                href="https://ellowdigital.space"
                target="_blank"
                rel="noopener noreferrer"
                className="text-ember hover:text-ember transition-colors duration-300 font-medium"
              >
                EllowDigital
              </a>
            </div>
          </div>
          <InstallApp />
        </motion.div>
      </div>
    </footer>
  );
}
