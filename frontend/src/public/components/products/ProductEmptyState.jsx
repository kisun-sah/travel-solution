import React from 'react';
import { PackageSearch, RotateCcw } from 'lucide-react';

export default function ProductEmptyState({ hasFilters = false, onResetFilters }) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-14 text-center max-w-xl mx-auto shadow-xs">
      <div className="w-16 h-16 rounded-2xl bg-blue-50 text-[#3B66D4] mx-auto flex items-center justify-center mb-4">
        <PackageSearch className="w-8 h-8" />
      </div>

      <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900 mb-2">
        {hasFilters ? 'No matching products found' : 'No published products yet'}
      </h3>

      <p className="text-sm text-slate-600 leading-relaxed mb-6">
        {hasFilters
          ? 'Try adjusting your search keywords or selecting a different category to view available digital products.'
          : 'Our digital products catalog is being updated. Check back shortly for newly released solutions.'}
      </p>

      {hasFilters && onResetFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#4F46E5] to-[#3B66D4] hover:brightness-110 transition-all shadow-sm"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Filters</span>
        </button>
      )}
    </div>
  );
}
