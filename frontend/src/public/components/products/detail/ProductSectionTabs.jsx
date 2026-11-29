import React from 'react';

export default function ProductSectionTabs({ sections = [] }) {
  if (!Array.isArray(sections) || sections.length === 0) return null;

  const handleJump = (sectionId) => {
    const target = document.getElementById(`product-section-${sectionId}`);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="bg-white border-b border-slate-200 sticky top-16 sm:top-20 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Product sections"
          className="flex items-center gap-2 sm:gap-6 overflow-x-auto no-scrollbar py-3"
        >
          {sections.map((section, idx) => (
            <button
              key={section.id}
              type="button"
              onClick={() => handleJump(section.id)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                idx === 0
                  ? 'text-[#3B66D4] bg-blue-50'
                  : 'text-slate-600 hover:text-[#3B66D4] hover:bg-slate-50'
              }`}
            >
              {section.label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
