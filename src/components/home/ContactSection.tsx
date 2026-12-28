import { Link } from 'react-router-dom';
import { SectionHeader } from '@/components/home/SectionHeader';
import React, { useState } from 'react';
import { motion } from 'framer-motion';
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

const containerVariants = {
  hidden: {},
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
      delayChildren: 0.3,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
    },
  },
};

const quickContactVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
    },
  },
};

const formVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
    },
  },
};

const ctaVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
    },
  },
};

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
    details: [
      'Badshah kheda, Takrohi Rd, nearby Balaji Chauraha, Indira Nagar, Lucknow, Uttar Pradesh 226028',
    ],
    action: '#location',
    color: 'bg-ember/10',
    btnText: 'Get Directions',
  },
  {
    icon: Clock,
    title: 'Training Hours',
    details: ['Mon-Sat: 6:00 AM - 9:00 PM', 'Sunday: Closed'],
    action: null,
    color: 'bg-ember/10',
    btnText: null,
  },
];

export default function ContactSection() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    message: '',
  });

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  return (
    <section
      id="contact"
      className="section-shell gs-section"
      aria-labelledby="contact-heading"
    >
      {/* Background Effects */}

      <div className="section-stack relative z-10">
        {/* Header */}
        <SectionHeader
          eyebrow="Get In Touch"
          title="Contact"
          accent="Us Today"
          headingId="contact-heading"
          description="Ready to start your martial arts journey? Get in touch with us for enrollment, trial classes, or any questions about our programs."
        />

        {/* Info Cards */}
        <motion.div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12 md:mb-16"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          variants={containerVariants}
        >
          {contactInfo.map((info, index) => (
            <motion.div
              key={index}
              className="group relative bg-ink-elevated/60 rounded-md p-6 transition-all duration-300 border border-ink-line/50 hover:border-ember/60 flex flex-col h-full"
              variants={quickContactVariants}
              whileHover={{ y: -3 }}
            >
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 ${info.color} rounded-xl flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300`}
              >
                <info.icon className="w-6 h-6 sm:w-7 sm:h-7 text-bone" />
              </div>
              <h3 className="text-lg sm:text-xl gs-display text-bone mb-2 group-hover:text-ember transition-colors">
                {info.title}
              </h3>
              <div className="space-y-1 mb-4 flex-grow">
                {info.details.map((detail, idx) => (
                  <p key={idx} className="text-bone/60 text-sm leading-relaxed">
                    {detail}
                  </p>
                ))}
              </div>
              {info.action && (
                <div className="mt-auto pt-4 border-t border-ink-line/50">
                  <a
                    href={info.action}
                    className="inline-flex items-center gap-2 text-ember font-semibold hover:text-ember transition-colors text-sm"
                  >
                    <span>{info.btnText}</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </a>
                </div>
              )}
            </motion.div>
          ))}
        </motion.div>

        {/* Contact Form & CTA Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Form */}
          <motion.div
            className="bg-ink-elevated/60 rounded-md p-6 sm:p-8 lg:p-10 border border-ink-line/50 relative overflow-hidden"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            variants={formVariants}
          >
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
                action={`https://formsubmit.co/${ACADEMY_CONTACT_EMAIL}`}
                method="POST"
                className="space-y-5"
                onSubmit={(e) => {
                  const formData = new FormData(e.currentTarget);
                  const name = formData.get('name') as string;
                  const email = formData.get('email') as string;
                  const message = formData.get('message') as string;

                  if (!name?.trim() || !email?.trim() || !message?.trim()) {
                    e.preventDefault();
                    alert(
                      'Please fill in all required fields before submitting.'
                    );
                    return;
                  }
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
                  value="New Contact Form Submission - Ghatak Sports Academy"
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
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-3 bg-ink-elevated/60 border border-ink-line/50 rounded-sm focus:ring-2 focus:ring-ember focus:border-transparent transition-all outline-none text-bone placeholder-bone/60"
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
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      className="w-full px-4 py-3 bg-ink-elevated/60 border border-ink-line/50 rounded-sm focus:ring-2 focus:ring-ember focus:border-transparent transition-all outline-none text-bone placeholder-bone/60"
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
                    value={formData.phone}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 bg-ink-elevated/60 border border-ink-line/50 rounded-sm focus:ring-2 focus:ring-ember focus:border-transparent transition-all outline-none text-bone placeholder-bone/60"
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
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    required
                    rows={5}
                    className="w-full px-4 py-3 bg-ink-elevated/60 border border-ink-line/50 rounded-sm resize-none focus:ring-2 focus:ring-ember focus:border-transparent transition-all outline-none text-bone placeholder-bone/60"
                    placeholder="Tell us about your interest in our programs..."
                  />
                </div>

                <button
                  type="submit"
                  className="gs-btn w-full justify-center gap-2 py-3.5"
                >
                  <Send className="w-5 h-5" />
                  Send Message
                </button>
              </form>
            </div>
          </motion.div>

          {/* CTA Section */}
          <motion.div
            className="space-y-6 sm:space-y-8 flex flex-col justify-center"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.05 }}
            variants={ctaVariants}
          >
            {/* Trial Class CTA */}
            <div className="rounded-md p-8 border border-ink-line/50 relative overflow-hidden group bg-ink-elevated">
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                  <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-ember" />
                  <h3 className="text-2xl gs-display text-bone">
                    Book a Free Trial
                  </h3>
                </div>
                <p className="text-bone/60 text-base sm:text-lg mb-6 leading-relaxed">
                  Experience our world-class training firsthand. Book your free
                  trial class today and discover the perfect martial arts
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
            <div className="bg-ink-elevated/60 rounded-md p-8 border border-ink-line/50 hover:border-ember/60 transition-colors duration-300">
              <h3 className="text-xl gs-display text-bone mb-3">
                Have Questions?
              </h3>
              <p className="text-bone/60 mb-4 leading-relaxed text-sm sm:text-base">
                Check out our comprehensive FAQ section for answers to common
                questions about programs, fees, facilities, and more.
              </p>
              <Link
                to="/faq"
                className="inline-flex items-center gap-2 text-ember font-bold hover:text-ember transition-colors"
              >
                <span>View FAQ</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {/* Location CTA */}
            <div className="bg-ink-elevated/60 rounded-md p-8 border border-ink-line/50 hover:border-ember/60 transition-colors duration-300">
              <h3 className="text-xl gs-display text-bone mb-3">
                Find Our Locations
              </h3>
              <p className="text-bone/60 mb-4 leading-relaxed text-sm sm:text-base">
                We have two convenient locations in Lucknow. Find the one
                nearest to you and get directions.
              </p>
              <Link
                to="/locations/lucknow"
                className="inline-flex items-center gap-2 text-ember font-bold hover:text-ember transition-colors"
              >
                <span>View Locations</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
