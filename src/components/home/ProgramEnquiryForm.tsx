import React, { useState } from 'react';

import { Send, MessageCircle, CheckCircle2 } from 'lucide-react';
import { createWhatsAppUrl } from '@/utils/whatsapp';

interface ProgramEnquiryFormProps {
  programTitle: string;
}

export default function ProgramEnquiryForm({
  programTitle,
}: ProgramEnquiryFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState('');

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setSubmitted('');
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nameVal = formData.name.trim();
    const phoneVal = formData.phone.trim();
    const msgVal = formData.message.trim();
    const message = `Hi, I'm interested in the *${programTitle}* program.\n\nName: ${nameVal}\nPhone: ${phoneVal}${msgVal ? `\nMessage: ${msgVal}` : ''}`;

    const whatsappUrl = createWhatsAppUrl('916394135988', message);
    if (whatsappUrl) {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    }

    setSubmitted(whatsappUrl || '');
  };

  return (
    <section
      id="contact"
      className="py-12 md:py-20 border-t border-white/5"
      
      
      
      
    >
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="gs-card max-w-2xl mx-auto p-5 sm:p-9">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-ember/10 rounded-xl flex items-center justify-center text-ember">
              <MessageCircle className="w-5 h-5" />
            </div>
            <h2 className="text-2xl font-bold text-white">
              Enquire About{' '}
              <span className="text-ember">
                {programTitle}
              </span>
            </h2>
          </div>
          <p className="text-bone/75 mb-8">
            Interested in joining? Fill in your details and we'll get back to
            you via WhatsApp with batch timings and trial class information.
          </p>

          {submitted && (
            <div
              
              
              role="status" className="mb-6 flex items-center gap-3 rounded-2xl bg-ember/10 p-4 text-bone"
            >
              <CheckCircle2 className="w-6 h-6 flex-shrink-0" />
              <span className="font-medium">
                Your enquiry is ready. <a href={submitted} className="text-ember underline" target="_blank" rel="noopener noreferrer">Open WhatsApp</a> to send it.
              </span>
            </div>
          )}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="enq-name"
                  className="block text-sm text-bone/75 mb-1.5"
                >
                  Your Name *
                </label>
                <input
                  id="enq-name" autoComplete="name" pattern=".*\S.*"
                  name="name"
                  type="text"
                  required
                  maxLength={100}
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-ember/50 focus:ring-1 focus:ring-ember/30 transition-all"
                />
              </div>
              <div>
                <label
                  htmlFor="enq-phone"
                  className="block text-sm text-bone/75 mb-1.5"
                >
                  Phone / WhatsApp *
                </label>
                <input
                  id="enq-phone" autoComplete="tel" inputMode="tel" title="Enter 10 to 15 digits without spaces"
                  name="phone"
                  type="tel"
                  required
                  maxLength={15}
                  pattern="[0-9]{10,15}"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="e.g. 9876543210"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-ember/50 focus:ring-1 focus:ring-ember/30 transition-all"
                />
              </div>
              <div>
                <label
                  htmlFor="enq-message"
                  className="block text-sm text-bone/75 mb-1.5"
                >
                  Message (optional)
                </label>
                <textarea
                  id="enq-message"
                  name="message"
                  rows={3}
                  maxLength={500}
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Any questions about this program?"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:border-ember/50 focus:ring-1 focus:ring-ember/30 transition-all resize-none"
                />
              </div>
              <button
                type="submit"
                className="gs-btn w-full"
              >
                <Send className="w-4 h-4" />
                Continue to WhatsApp
              </button>
            </form>
        </div>
      </div>
    </section>
  );
}
