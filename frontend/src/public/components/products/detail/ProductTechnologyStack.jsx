import React from 'react';
import { Cpu } from 'lucide-react';
import { getGroupedTechStack } from '../../../utils/productHelpers';

export default function ProductTechnologyStack({ technicalDetails }) {
  const groups = getGroupedTechStack(technicalDetails);
  if (groups.length === 0) return null;

  return (
    <section
      id="product-section-technical"
      className="scroll-mt-36 bg-white rounded-3xl p-5 sm:p-8 border border-slate-200/80 shadow-xs"
    >
      <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-slate-100">
        <Cpu className="w-5 h-5 text-[#3B66D4]" />
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          Technology Stack &amp; Architecture
        </h2>
      </div>

      <div className="space-y-5">
        {groups.map((group) => (
          <div key={group.key}>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
              {group.label}
            </h3>
            <div className="flex flex-wrap gap-2">
              {group.items.map((tech) => (
                <span
                  key={tech}
                  className="inline-flex items-center px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-800 bg-slate-50 border border-slate-200/80 hover:border-blue-300 transition-colors"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
