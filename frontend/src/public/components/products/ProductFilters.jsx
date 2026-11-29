import React from 'react';

export default function ProductFilters({
  categories = [],
  activeCategory = 'All',
  onCategoryChange,
  sort = 'order',
  onSortChange,
  total = 0,
}) {
  const allCategories = ['All', ...categories.filter((c) => c && c !== 'All')];

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 sm:mb-10">
      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {allCategories.map((cat) => {
          const isSelected = activeCategory.toLowerCase() === cat.toLowerCase();
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all ${
                isSelected
                  ? 'bg-gradient-to-r from-[#4F46E5] to-[#3B66D4] text-white shadow-md shadow-blue-600/20'
                  : 'bg-white text-slate-600 border border-slate-200 hover:border-blue-300 hover:text-[#3B66D4]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Count & Sort */}
      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
        <span className="text-xs font-semibold text-slate-500">
          {total} {total === 1 ? 'product' : 'products'}
        </span>

        {onSortChange && (
          <select
            value={sort}
            onChange={(e) => onSortChange(e.target.value)}
            aria-label="Sort products"
            className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-200 focus:outline-none focus:border-[#4F46E5]"
          >
            <option value="order">Featured &amp; Default</option>
            <option value="newest">Newest First</option>
            <option value="title">Title (A–Z)</option>
          </select>
        )}
      </div>
    </div>
  );
}
