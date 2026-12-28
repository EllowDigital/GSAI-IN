import PublicPageIntro from '@/components/public/PublicPageIntro';
import React from 'react';

import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Seo from '@/components/seo/Seo';
import { ACADEMY_CONTACT_EMAIL } from '@/config/contact';

const privacySections = [
  {
    title: '1. Introduction',
    content: `At Ghatak Sports Academy India, we respect your privacy and are committed to protecting your personal information. This Privacy Policy outlines how we collect, use, and safeguard your data.`,
  },
  {
    title: '2. Information We Collect',
    content: (
      <>
        <p>We may collect the following types of information:</p>
        <ul className="list-disc pl-4 mt-2 space-y-1 text-bone/75">
          <li>
            <strong className="text-bone">Personal Data:</strong> Name, email
            address, phone number (submitted voluntarily).
          </li>
          <li>
            <strong className="text-bone">Usage Data:</strong> IP address,
            browser type, device info, pages visited.
          </li>
          <li>
            <strong className="text-bone">Cookies:</strong> Small files stored
            in your browser to enhance your experience.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: '3. How We Use Your Information',
    content: (
      <>
        <p>We use your information to:</p>
        <ul className="list-disc pl-4 mt-2 space-y-1 text-bone/75">
          <li>Provide and maintain our website</li>
          <li>Improve site performance and functionality</li>
          <li>Communicate with users</li>
          <li>Ensure security and prevent fraud</li>
        </ul>
      </>
    ),
  },
  {
    title: '4. Disclosure of Information',
    content: (
      <>
        <p>We may share your data with:</p>
        <ul className="list-disc pl-4 mt-2 space-y-1 text-bone/75">
          <li>
            <strong className="text-bone">Service Providers:</strong> To
            facilitate services and enhance user experience.
          </li>
          <li>
            <strong className="text-bone">Legal Obligations:</strong> When
            required by law or to protect our legal rights.
          </li>
        </ul>
      </>
    ),
  },
  {
    title: '5. Security Measures',
    content: `We employ administrative and technical safeguards to protect your information from unauthorized access or disclosure.`,
  },
  {
    title: '6. Your Rights',
    content: `You may request access to, update, or delete your personal data by contacting us.`,
  },
  {
    title: '7. Changes to This Policy',
    content: `We may update this Privacy Policy periodically. Changes will be posted on this page with the updated date.`,
  },
  {
    title: '8. Contact Us',
    content: (
      <>
        <p>If you have any questions about this Privacy Policy, contact us:</p>
        <div className="mt-2 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-bone/60">Email:</span>
            <a
              href={`mailto:${ACADEMY_CONTACT_EMAIL}`}
              className="text-ember hover:text-ember transition-colors"
            >
              {ACADEMY_CONTACT_EMAIL}
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-bone/60">Phone:</span>
            <div className="flex gap-2">
              <a
                href="tel:+916394135988"
                className="text-ember hover:text-ember transition-colors"
              >
                +91 63941 35988
              </a>
              <span className="text-bone/65">|</span>
              <a
                href="tel:+918355062424"
                className="text-ember hover:text-ember transition-colors"
              >
                +91 83550 62424
              </a>
            </div>
          </div>
        </div>
      </>
    ),
  },
];

const PrivacyPage: React.FC = () => (
  <div className="min-h-dvh bg-ink-deep text-bone font-body relative overflow-hidden">
    <Seo
      title="Privacy Policy | Ghatak Sports Academy India"
      description="Read the official privacy policy of Ghatak Sports Academy India, including data collection, usage, cookies, and your rights."
      canonical="/privacy"
    />

    <PublicPageIntro
      ctaTo="/contact" ctaLabel="Ask the academy" eyebrow="Academy policies"
      title="Privacy"
      accent="Policy"
      description="How we collect, use and safeguard your information."
    />
    <div className="public-page-container pb-20">
      <div
        
        
        className="gs-card mx-auto max-w-4xl p-5 sm:p-8 md:p-12"
      >
        <p className="mb-8 border-b border-ink-line/50 pb-6 text-sm text-bone/60">
          Last updated: 12 February 2025
        </p>

        <div className="divide-y divide-bone/10 [&>section+section]:mt-7 [&>section+section]:pt-7">
          {privacySections.map((s) => (
            <section key={s.title} className="group">
              <h2 className="text-xl md:text-2xl font-semibold text-ember mb-4 group-hover:text-ember transition-colors">
                {s.title}
              </h2>
              <div className="text-bone/80 leading-7">{s.content}</div>
            </section>
          ))}
        </div>
      </div>

      <div className="mt-12 text-center text-bone/65 text-sm">
        &copy; 2025 Ghatak Sports Academy India. All rights reserved.
      </div>
    </div>
  </div>
);

export default PrivacyPage;
