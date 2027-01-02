import { ADDRESS } from '@/seo/identity';
import { Link } from 'react-router-dom';
import { SectionHeader } from '@/components/home/SectionHeader';
import React, { useState } from 'react';

import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  MessageCircle,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { ACADEMY_CONTACT_EMAIL, ADMIN_CC_EMAIL } from '@/config/contact';

const contactInfo = [
  {
    icon: Phone,
    title: 'Call Us',
    details: ['+91 63941 35988'],
    action: 'tel:+916394135988',
    color: 'bg-ember/10',
    btnText: 'Call Now',
  },
  {
    icon: Mail,
    title: 'Email Us',
    details: [ACADEMY_CONTACT_EMAIL],
    action: `mailto:${ACADEMY_CONTACT_EMAIL}`,
    color: 'bg-ember/10',
    btnText: 'Send Email',
  },
  {
    icon: MapPin,
    title: 'Visit Us',
    details: [ADDRESS],
    action: '/contact#location',
    color: 'bg-ember/10',
    btnText: 'Get Directions',
  },
  {
    icon: Clock,
    title: 'Training Hours',
    details: ['Call to confirm the next class for your program.'],
    action: 'tel:+916394135988',
    color: 'bg-ember/10',
    btnText: 'Confirm your batch',
  },
];

export default function ContactSection({
  standalone = false,
}: {
  standalone?: boolean;
}) {
  const [sending, setSending] = useState(false);
  React.useEffect(() => {
    if (!sending) return;
    // The external form returns via a redirect. Re-enable it on back/forward restoration.
    const restore = () => setSending(false);
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, [sending]);
  return (
    <section
      id="contact"
      data-standalone={standalone || undefined}
      className="section-shell gs-section"
      aria-labelledby="contact-heading"
    >
      <div className="section-stack relative z-10">
        {standalone && (
          <SectionHeader
            compact
            eyebrow="Get In Touch"
            title="Contact"
            accent="Us Today"
            headingId="contact-heading"
            description="Ready to start your martial arts journey? Get in touch with us for enrollment, trial classes, or any questions about our programs."
          />
        )}

        {/* Info Cards */}
        {standalone && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mb-6 sm:grid-cols-2">
            {contactInfo.map((info, index) => (
              <div
                key={index}
                className="group relative gs-card p-6 transition-all duration-300 flex flex-col h-full"
              >
                <div
                  className={`w-12 h-12 sm:w-14 sm:h-14 ${info.color} rounded-xl flex items-center justify-center mb-4 shadow-lg group-hover:scale-[1.035] transition-transform duration-300`}
                >
                  <info.icon className="w-6 h-6 sm:w-7 sm:h-7 text-bone" />
                </div>
                <h3 className="text-lg sm:text-xl gs-display text-bone mb-2 group-hover:text-ember transition-colors">
                  {info.title}
                </h3>
                <div className="space-y-1 mb-4 flex-grow">
                  {info.details.map((detail, idx) => (
                    <p
                      key={idx}
                      className="text-bone/60 text-sm leading-relaxed"
                    >
                      {detail}
                    </p>
                  ))}
                </div>
                {info.action && (
                  <div className="mt-auto pt-4 border-t border-ink-line/50">
                    <a href={info.action} className="gs-link">
                      <span>{info.btnText}</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Contact Form & CTA Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Form */}
          <div className="gs-card p-5 sm:p-8">
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 rounded-sm flex items-center justify-center bg-ink-elevated">
                  <Send className="w-5 h-5 text-bone" />
                </div>
                <h3 className="text-2xl gs-display text-bone">
                  Send us a Message
                </h3>
              </div>

              <form
                id="message-form"
                aria-label="Message the academy"
                action={`https://formsubmit.co/${ACADEMY_CONTACT_EMAIL}`}
                method="POST"
                className="space-y-5"
                onSubmit={(e) => {
                  if (sending) {
                    e.preventDefault();
                    return;
                  }
                  const formData = new FormData(e.currentTarget);
                  const name = formData.get('name') as string;
                  const email = formData.get('email') as string;
                  const message = formData.get('message') as string;

                  if (!name?.trim() || !email?.trim() || !message?.trim()) {
                    e.preventDefault();
                    const missing =
                      e.currentTarget.querySelector<HTMLTextAreaElement>(
                        '#message'
                      );
                    if (missing) {
                      missing.setCustomValidity('Please enter your message.');
                      missing.reportValidity();
                    }
                    return;
                  }
                  setSending(true);
                }}
              >
                <input
                  type="hidden"
                  name="_next"
                  value={`${window.location.origin}/?success=1`}
                />
                <input type="hidden" name="_captcha" value="false" />
                <input type="hidden" name="_template" value="table" />
                <input
                  type="hidden"
                  name="_subject"
                  value="New Contact Form Submission - Ghatak Sports Academy India"
                />
                <input type="hidden" name="_cc" value={ADMIN_CC_EMAIL} />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label
                      htmlFor="name"
                      className="text-sm font-semibold text-bone/80 ml-1"
                    >
                      Full Name <span className="text-ember">*</span>
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      autoComplete="name"
                      pattern=".*\S.*"
                      required
                      className="w-full px-4 py-3 rounded-sm focus:ring-2 focus:ring-ember focus:border-transparent transition-all outline-none text-bone placeholder-bone/60"
                      placeholder="John Doe"
                    />
                  </div>
                  <div className="space-y-2">
                    <label
                      htmlFor="email"
                      className="text-sm font-semibold text-bone/80 ml-1"
                    >
                      Email Address <span className="text-ember">*</span>
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      autoComplete="email"
                      required
                      className="w-full px-4 py-3 rounded-sm focus:ring-2 focus:ring-ember focus:border-transparent transition-all outline-none text-bone placeholder-bone/60"
                      placeholder="john@example.com"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="phone"
                    className="text-sm font-semibold text-bone/80 ml-1"
                  >
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    autoComplete="tel"
                    className="w-full px-4 py-3 rounded-sm focus:ring-2 focus:ring-ember focus:border-transparent transition-all outline-none text-bone placeholder-bone/60"
                    placeholder="+91 98765 43210"
                  />
                </div>

                <div className="space-y-2">
                  <label
                    htmlFor="message"
                    className="text-sm font-semibold text-bone/80 ml-1"
                  >
                    Message <span className="text-ember">*</span>
                  </label>
                  <textarea
                    id="message"
                    onInput={(e) => e.currentTarget.setCustomValidity('')}
                    name="message"
                    required
                    rows={5}
                    className="w-full px-4 py-3 rounded-sm resize-y focus:ring-2 focus:ring-ember focus:border-transparent transition-all outline-none text-bone placeholder-bone/60"
                    placeholder="Tell us about your interest in our programs..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  aria-busy={sending}
                  className="gs-btn w-full justify-center gap-2 py-3.5"
                >
                  <Send className="w-5 h-5" />
                  {sending ? 'Sending…' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>

          {/* CTA Section */}
          {standalone ? (
            <div className="space-y-6 sm:space-y-8 flex flex-col justify-center">
              {/* Trial Class CTA */}
              <div className="gs-card p-6 sm:p-8 overflow-hidden group">
                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-4">
                    <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-ember" />
                    <h3 className="text-2xl gs-display text-bone">
                      Book a Free Trial
                    </h3>
                  </div>
                  <p className="text-bone/60 text-base sm:text-lg mb-6 leading-relaxed">
                    Experience our world-class training firsthand. Book your
                    free trial class today and discover the perfect martial arts
                    program for you.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <a
                      href="tel:+916394135988"
                      className="gs-btn justify-center gap-2"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Call Now</span>
                    </a>
                    <Link
                      to="/programs"
                      className="gs-btn-ghost justify-center gap-2"
                    >
                      <span>View Programs</span>
                    </Link>
                  </div>
                </div>
              </div>

              {/* FAQ CTA */}
              <div className="gs-card p-6 sm:p-8 transition-colors duration-300">
                <h3 className="text-xl gs-display text-bone mb-3">
                  Have Questions?
                </h3>
                <p className="text-bone/60 mb-4 leading-relaxed text-sm sm:text-base">
                  Check out our comprehensive FAQ section for answers to common
                  questions about programs, fees, facilities, and more.
                </p>
                <Link to="/faq" className="gs-link">
                  <span>View FAQ</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>

              {/* Location CTA */}
              <div className="gs-card p-6 sm:p-8 transition-colors duration-300">
                <h3 className="text-xl gs-display text-bone mb-3">
                  Find Our Locations
                </h3>
                <p className="text-bone/60 mb-4 leading-relaxed text-sm sm:text-base">
                  We have two convenient locations in Lucknow. Find the one
                  nearest to you and get directions.
                </p>
                <Link to="/locations/lucknow" className="gs-link">
                  <span>View Locations</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="order-first self-center">
              <p className="gs-eyebrow mb-5">Admissions & enquiries</p>
              <h2 id="contact-heading" className="gs-title">
                Your first class{' '}
                <span className="block text-ember">starts here.</span>
              </h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-bone/75">
                Tell us what you want to learn. We’ll help you choose a class,
                find a batch or arrange a free trial in Lucknow.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/enroll" className="gs-btn">
                  Apply for admission{' '}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
                <a className="gs-btn-ghost" href="tel:+916394135988">
                  <Phone aria-hidden className="size-4" />
                  Call us
                </a>
              </div>
              <div className="mt-7 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-ink-line/60 bg-ink/70 p-4">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ember">
                    <MapPin aria-hidden className="size-3.5" /> Indira Nagar
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-bone/75">
                    {ADDRESS}
                  </p>
                </div>
                <div className="rounded-xl border border-ink-line/60 bg-ink/70 p-4">
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ember">
                    <Clock aria-hidden className="size-3.5" /> Matiyari &amp;
                    Batches
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-bone/75">
                    Hardasi Kheda, Deva Road · Call to confirm trial class
                    timings.
                  </p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-x-6">
                <Link to="/contact#location" className="gs-link">
                  Directions <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link to="/faq" className="gs-link">
                  Fees &amp; FAQs <ArrowRight className="size-4" aria-hidden />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
