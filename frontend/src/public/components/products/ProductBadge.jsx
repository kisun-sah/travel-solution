import React from 'react';
import { Sparkles } from 'lucide-react';

export function FeaturedProductBadge({ className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide bg-gradient-to-r from-[#4F46E5] to-[#7C3AED] text-white shadow-md ${className}`}
    >
      <Sparkles className="w-3 h-3" />
      <span>Featured</span>
    </span>
  );
}

export function CategoryBadge({ label, dark = false, className = '' }) {
  if (!label) return null;
  return (
    <span
      className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold tracking-wide ${
        dark
          ? 'bg-white/12 text-cyan-200 border border-white/20 backdrop-blur-sm'
          : 'bg-blue-50 text-[#3B66D4] border border-blue-100'
      } ${className}`}
    >
      {label}
    </span>
  );
}
