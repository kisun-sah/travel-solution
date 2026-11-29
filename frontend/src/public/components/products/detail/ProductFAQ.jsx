import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { getActiveProductFaqs } from '../../../utils/productHelpers';

export default function ProductFAQ({ faqs = [] }) {
  const [openIndex, setOpenIndex] = useState(0);
  const activeFaqs = getActiveProductFaqs(faqs);

  if (activeFaqs.length === 0) return null;

  return (
    <section
      id="product-section-faq"
      className="scroll-mt-36 bg-white rounded-3xl p-5 sm:p-8 border border-slate-200/80 shadow-xs"
    >
      <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-slate-100">
        <HelpCircle className="w-5 h-5 text-[#3B66D4]" />
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          Frequently Asked Questions
        </h2>
      </div>

      <div className="space-y-3">
        {activeFaqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={faq._id || `${faq.question}-${idx}`}
              className="rounded-2xl border border-slate-200/90 overflow-hidden bg-slate-50/50"
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-4 text-left font-bold text-sm sm:text-base text-slate-900 hover:text-[#3B66D4] transition-colors"
              >
                <span>{faq.question}</span>
                <ChevronDown
                  className={`w-4 h-4 shrink-0 text-slate-500 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[#3B66D4]' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-4 sm:px-5 pb-4 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line border-t border-slate-100 bg-white">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
