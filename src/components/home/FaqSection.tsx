import { Link } from 'react-router-dom';
import { SectionHeader } from '@/components/home/SectionHeader';
import React from 'react';
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import { HelpCircle, Sparkles, MessageCircle, ChevronDown } from 'lucide-react';

import { faqs } from './faqData';





export default function FaqSection() {
  return (
    <section
      id="faq"
      className="section-shell gs-section"
      aria-labelledby="faq-heading"
    >
      {/* Background Elements */}

      <div className="section-stack relative z-10">
        {/* Section Header */}
        <SectionHeader
          eyebrow="Got Questions?"
          title="Frequently Asked"
          accent="Questions"
          headingId="faq-heading"
          description="Find answers to common questions about our programs, facilities, coaching, and enrollment process."
        />

        {/* FAQ Accordion */}
        <div
          className="max-w-4xl mx-auto"
          
          
          
          
        >
          <Accordion
            type="single"
            collapsible
            className="space-y-3"
          >
            {faqs.map((item, idx) => (
              <div
                key={`${item.category}-${idx}`}
                
              >
                <AccordionItem
                  value={`faq-${item.category}-${idx}`}
                  className="group bg-ink-elevated/60 rounded-2xl border border-ink-line/50 hover:border-ember/60 transition-all duration-300 overflow-hidden"
                >
                  <AccordionTrigger className="px-4 py-5 sm:px-7 text-left hover:no-underline hover:bg-ink-elevated/60 transition-colors duration-300 [&[data-state=open]]:bg-ink-elevated/60">
                    <div className="flex items-start gap-4 w-full pr-2">
                      <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 bg-ember/10 rounded-full hidden sm:flex items-center justify-center mt-0.5 group-hover:bg-ember/20 transition-colors">
                        <HelpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-ember" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <span className="block text-base sm:text-lg md:text-xl font-semibold text-bone leading-tight group-hover:text-ember transition-colors">
                          {item.question}
                        </span>
                        <div className="flex items-center gap-2 mt-2">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-ink-elevated text-bone/60 border border-ink-line/50 capitalize">
                            {item.category.replace('-', ' ')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </AccordionTrigger>

                  <AccordionContent className="px-4 pb-6 sm:px-7 pt-2">
                    <div className="flex items-start gap-4">
                      <div className="hidden sm:block flex-shrink-0 w-8 sm:w-10" />
                      <div className="flex-1">
                        <div className="prose prose-invert max-w-none">
                          <p className="text-bone/60 text-sm sm:text-base leading-relaxed">
                            {item.answer}
                          </p>
                        </div>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </div>
            ))}
          </Accordion>
        </div>

        {/* Contact CTA */}
        <div
          className="text-center mt-16 md:mt-20"
          
          
          
          
        >
          <div className="rounded-2xl p-8 md:p-12 border border-ink-line/50 relative overflow-hidden bg-ink-elevated">
            <div className="relative z-10">
              <div className="flex items-center justify-center gap-3 mb-6">
                <Sparkles className="w-6 h-6 sm:w-8 sm:h-8 text-ember animate-pulse" />
                <h3 className="text-2xl md:text-3xl gs-display text-bone">
                  Still Have Questions?
                </h3>
                <Sparkles
                  className="w-6 h-6 sm:w-8 sm:h-8 text-ember animate-pulse"
                  style={{ animationDelay: '0.5s' }}
                />
              </div>

              <p className="text-bone/60 text-base sm:text-lg mb-8 max-w-2xl mx-auto">
                Can't find what you're looking for? Our friendly team is here to
                help you get started on your martial arts journey.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                <Link
                  to="/contact"
                  className="gs-btn w-full sm:w-auto justify-center px-8 py-3"
                >
                  <MessageCircle className="w-5 h-5 mr-2" />
                  Contact Us
                </Link>
                <a
                  href="tel:+916394135988"
                  className="gs-btn-ghost w-full sm:w-auto justify-center px-8 py-3"
                >
                  Call: +91 63941 35988
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
