import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MessageCircle, Rocket } from 'lucide-react';
import { useCms } from '../../../context/CmsContext';

export default function ProductCTA({ productTitle = '', sidebar = false }) {
  const { settings } = useCms();

  const rawPhone = settings?.contactPhone || '';
  const cleanPhone = rawPhone.replace(/[^0-9]/g, '');

  if (sidebar) {
    return (
      <div className="rounded-3xl p-6 bg-gradient-to-br from-[#4F46E5] via-[#3B66D4] to-[#1E3A8A] text-white shadow-xl">
        <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center mb-4">
          <Rocket className="w-5 h-5 text-cyan-300" />
        </div>
        <h3 className="text-lg font-extrabold mb-2">Have a Project in Mind?</h3>
        <p className="text-xs sm:text-sm text-blue-100 leading-relaxed mb-5">
          {productTitle
            ? `Interested in customizing or deploying ${productTitle} for your business? Let's discuss your requirements.`
            : 'Let’s discuss how our digital products can accelerate your business operations.'}
        </p>

        <div className="flex flex-col gap-2.5">
          <Link
            to="/contact"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#172554] hover:bg-blue-50 text-xs sm:text-sm font-bold shadow-sm transition-all"
          >
            <span>Contact Us</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          {cleanPhone && (
            <a
              href={`https://wa.me/${cleanPhone}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs sm:text-sm font-bold transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Chat on WhatsApp</span>
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 sm:mt-16">
      <div className="relative rounded-3xl p-6 sm:p-10 lg:p-12 overflow-hidden bg-gradient-to-r from-[#0B1739] via-[#1D3B8B] to-[#4F46E5] text-white shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="max-w-2xl">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight mb-2">
            Ready to Launch with {settings?.siteName || 'Us'}?
          </h2>
          <p className="text-sm sm:text-base text-blue-100/90 leading-relaxed">
            Get a personalized walkthrough, custom enterprise licensing, or tailored integration support from our engineering team.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#172554] hover:bg-blue-50 text-sm font-bold shadow-lg transition-all"
          >
            <span>Request Consultation</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          {cleanPhone && (
            <a
              href={`https://wa.me/${cleanPhone}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-sm font-bold transition-all"
            >
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
