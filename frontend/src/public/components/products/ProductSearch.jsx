import React from 'react';
import { Search, X } from 'lucide-react';

export default function ProductSearch({ value = '', onChange, onSubmit, placeholder = 'Search digital products, platforms, or technologies...' }) {
  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) onSubmit(value);
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="relative w-full max-w-xl mx-auto flex items-center bg-white rounded-2xl p-1.5 shadow-xl shadow-slate-950/20 border border-white/20"
    >
      <div className="pl-3.5 pr-2 text-slate-400 flex items-center pointer-events-none">
        <Search className="w-4 h-4 sm:w-5 sm:h-5" />
      </div>

      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label="Search digital products"
        className="flex-1 min-w-0 py-2 sm:py-2.5 px-1 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
      />

      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="p-2 text-slate-400 hover:text-slate-700 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      )}

      <button
        type="submit"
        className="shrink-0 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-[#4F46E5] to-[#3B66D4] hover:brightness-110 transition-all shadow-sm"
      >
        Search
      </button>
    </form>
  );
}
