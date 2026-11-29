import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function ProductPagination({ page = 1, totalPages = 1, onPageChange }) {
  if (totalPages <= 1) return null;

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <nav aria-label="Products pagination" className="mt-12 flex items-center justify-center gap-2 flex-wrap">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="Previous page"
        className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-[#3B66D4] disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-all"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {pages.map((p) => {
        const active = p === page;
        return (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={active ? 'page' : undefined}
            className={`w-10 h-10 rounded-xl text-sm font-bold transition-all ${
              active
                ? 'bg-gradient-to-r from-[#4F46E5] to-[#3B66D4] text-white shadow-md shadow-blue-600/20'
                : 'bg-white border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-[#3B66D4]'
            }`}
          >
            {p}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="Next page"
        className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-[#3B66D4] disabled:opacity-40 disabled:pointer-events-none flex items-center justify-center transition-all"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </nav>
  );
}
