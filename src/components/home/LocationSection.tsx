import { Link } from 'react-router-dom';
import { SectionHeader } from '@/components/home/SectionHeader';
import React, { useState } from 'react';
import { MapPin, Navigation, Clock, Sparkles, ArrowRight } from 'lucide-react';

const mainCampus =
  'Badshah kheda, Takrohi Rd, nearby Balaji Chauraha, Indira Nagar, Lucknow, Uttar Pradesh 226028';
const branchCampus = 'Hardasi Kheda, Deva Road, Matiyari, Lucknow';

const campusInfo = [
  {
    title: 'Main Campus',
    address: mainCampus,
    timing: 'Mon-Sat: 6:00 AM - 9:00 PM',
    features: [
      'Full Training Facilities',
      'Equipment Available',
      'Parking Available',
    ],
    color: 'bg-ember/10',
    mapLink: 'https://maps.app.goo.gl/JQRsU9jEfZZY4TVL8',
  },
  {
    title: 'Branch Campus',
    address: branchCampus,
    timing: 'Mon-Sat: 6:00 AM - 9:00 PM',
    features: ['Training Facilities', 'Easy Access', 'Community Programs'],
    color: 'bg-ember/10',
    mapLink: 'https://maps.app.goo.gl/za115VoiZEWWJcZa6',
  },
];

export default function LocationSection() {
  const [showMap, setShowMap] = useState(false);
  return (
    <section
      id="location"
      className="section-shell gs-section"
      aria-labelledby="location-heading"
    >
      {/* Background Elements */}

      <div className="section-stack relative z-10">
        {/* Section Header */}
        <SectionHeader
          eyebrow="Find Us"
          title="Our"
          accent="Locations"
          headingId="location-heading"
          description="Visit us at our main and branch campuses in Lucknow. Find directions and plan your visit to start your martial arts journey."
        />

        {/* Campus Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5 mb-12 md:mb-16">
          {campusInfo.map((campus, index) => (
            <div
              key={campus.title}
              className="group bg-ink-elevated/60 rounded-2xl p-6 sm:p-8 transition-all duration-300 border border-ink-line/50 hover:border-ember/50 flex flex-col h-full"
            >
              <div className="flex items-start gap-4 sm:gap-6 mb-6">
                <div
                  className={`w-14 h-14 sm:w-16 sm:h-16 ${campus.color} rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-[1.035] transition-transform duration-300 flex-shrink-0`}
                >
                  <MapPin className="w-7 h-7 sm:w-8 sm:h-8 text-bone" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xl sm:text-2xl md:text-3xl gs-display text-bone mb-2 group-hover:text-ember transition-colors">
                    {campus.title}
                  </h3>
                  <div className="flex items-center gap-2 text-bone/60">
                    <Clock className="w-4 h-4 text-ember" />
                    <span className="text-sm font-medium">{campus.timing}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-6 flex-grow">
                <div className="flex items-start gap-3 bg-ink-elevated/60 p-4 rounded-sm border border-ink-line/50">
                  <Navigation className="w-5 h-5 text-ember mt-0.5 flex-shrink-0" />
                  <p className="text-bone/80 text-sm sm:text-base leading-relaxed font-medium">
                    {campus.address}
                  </p>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-bone uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-ember" />
                    Features
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {campus.features.map((feature, featureIndex) => (
                      <div
                        key={featureIndex}
                        className="flex items-center gap-2 text-bone/60 text-sm"
                      >
                        <div className="w-1.5 h-1.5 bg-ember rounded-full"></div>
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-ink-line/50">
                <a
                  href={campus.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={'Get directions to ' + campus.title}
                  className="gs-btn w-full justify-center gap-2 py-3"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Get Directions</span>
                </a>
              </div>
            </div>
          ))}
        </div>

        {/* Interactive Map Section */}
        <div className="bg-ink-elevated/60 rounded-2xl p-4 sm:p-6 md:p-8 border border-ink-line/50">
          <div className="text-center mb-6 md:mb-8">
            <h3 className="text-2xl md:text-3xl gs-display text-bone mb-3">
              Interactive Map
            </h3>
            <p className="text-bone/60 text-base sm:text-lg max-w-2xl mx-auto">
              Explore our locations and plan your visit with our interactive map
            </p>
          </div>

          <div className="relative w-full rounded-md overflow-hidden h-[300px] sm:h-[360px] border border-ink-line/50 bg-ink-deep/20 group">
            {showMap ? (
              <iframe
                title="Ghatak Sports Academy Locations Map"
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3558.268!2d81.035803!3d26.8949872!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3999596def6ea9c7%3A0x23d2ceb539bff92!2sGhatak%20Sports%20Academy%20India!5e0!3m2!1sen!2sin!4v1734875064321!5m2!1sen!2sin"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen={true}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="absolute inset-0 w-full h-full grayscale-[20%] group-hover:grayscale-0 transition-all duration-500"
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-ink-deep p-5 text-center">
                <MapPin className="size-9 text-ember" aria-hidden />
                <span className="text-lg font-semibold">
                  Indira Nagar, Lucknow
                </span>
                <button
                  type="button"
                  className="gs-btn-ghost"
                  onClick={() => setShowMap(true)}
                >
                  Load Google Maps
                </button>
              </div>
            )}
            <div className="absolute inset-0 bg-ink-deep/5 pointer-events-none group-hover:bg-transparent transition-colors duration-300" />
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
            <a
              href="https://www.google.com/maps/search/Ghatak+Sports+Academy+India/@26.8949872,81.035803,17z"
              target="_blank"
              rel="noopener noreferrer"
              className="gs-btn w-full sm:w-auto justify-center gap-2 px-8"
            >
              <MapPin className="w-4 h-4" />
              <span>View on Google Maps</span>
            </a>

            <Link
              to="/contact"
              className="gs-btn-ghost w-full sm:w-auto justify-center gap-2 px-8"
            >
              <Sparkles className="w-4 h-4" />
              <span>Contact Us</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
