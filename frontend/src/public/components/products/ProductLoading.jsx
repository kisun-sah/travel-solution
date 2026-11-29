import React from 'react';

export function ProductGridSkeleton({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8" aria-label="Loading products">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden animate-pulse"
        >
          <div className="aspect-[16/10] bg-slate-200" />
          <div className="p-6 space-y-3">
            <div className="h-5 w-28 bg-slate-200 rounded-full" />
            <div className="h-6 w-3/4 bg-slate-200 rounded-lg" />
            <div className="h-4 w-full bg-slate-100 rounded-lg" />
            <div className="h-4 w-5/6 bg-slate-100 rounded-lg" />
            <div className="flex gap-2 pt-2">
              <div className="h-6 w-16 bg-slate-100 rounded-lg" />
              <div className="h-6 w-16 bg-slate-100 rounded-lg" />
            </div>
            <div className="pt-4 border-t border-slate-100 flex gap-2.5">
              <div className="h-10 flex-1 bg-slate-200 rounded-xl" />
              <div className="h-10 w-28 bg-slate-100 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] animate-pulse" aria-label="Loading product details">
      <div className="bg-gradient-to-br from-[#0B1739] via-[#172554] to-[#1E3A8A] py-12 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 aspect-[16/10] rounded-3xl bg-white/10" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-6 w-24 bg-white/15 rounded-full" />
            <div className="h-10 w-4/5 bg-white/20 rounded-xl" />
            <div className="h-5 w-full bg-white/10 rounded-lg" />
            <div className="h-5 w-3/4 bg-white/10 rounded-lg" />
            <div className="flex gap-3 pt-4">
              <div className="h-11 w-36 bg-white/20 rounded-xl" />
              <div className="h-11 w-36 bg-white/10 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 h-64 bg-white rounded-3xl border border-slate-200" />
        <div className="lg:col-span-4 h-64 bg-white rounded-3xl border border-slate-200" />
      </div>
    </div>
  );
}
