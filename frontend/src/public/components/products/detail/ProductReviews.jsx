import React from 'react';
import { Star, Quote } from 'lucide-react';
import { resolveMediaUrl } from '../../../lib/api';
import { computeReviewStats } from '../../../utils/productHelpers';

export default function ProductReviews({ reviews = [], ratingSummary = null }) {
  const validReviews = Array.isArray(reviews)
    ? reviews.filter((r) => r && (r.reviewerName || r.reviewDescription || r.reviewTitle))
    : [];

  if (validReviews.length === 0) return null;

  const stats = computeReviewStats(validReviews, ratingSummary);

  return (
    <section
      id="product-section-reviews"
      className="scroll-mt-36 bg-white rounded-3xl p-5 sm:p-8 border border-slate-200/80 shadow-xs"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Customer Reviews
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Verified feedback submitted through the CMS
          </p>
        </div>

        {stats && (
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-amber-50/70 border border-amber-200/70 self-start sm:self-auto">
            <span className="text-2xl font-black text-slate-900">{stats.average}</span>
            <div>
              <div className="flex items-center gap-0.5">
                {[...Array(5)].map((_, idx) => (
                  <Star
                    key={idx}
                    className={`w-3.5 h-3.5 ${
                      idx < Math.round(stats.average)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-300'
                    }`}
                  />
                ))}
              </div>
              <span className="text-[11px] font-semibold text-slate-600">
                Based on {stats.count} {stats.count === 1 ? 'review' : 'reviews'}
              </span>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {validReviews.map((review, idx) => {
          const rating = Math.min(5, Math.max(1, Number(review.rating) || 5));
          return (
            <div
              key={review._id || `${review.reviewerName}-${idx}`}
              className="p-5 rounded-2xl bg-slate-50 border border-slate-200/70 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, sIdx) => (
                      <Star
                        key={sIdx}
                        className={`w-3.5 h-3.5 ${
                          sIdx < rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    ))}
                  </div>
                  <Quote className="w-5 h-5 text-blue-200 shrink-0" />
                </div>

                {review.reviewTitle && (
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1.5">
                    {review.reviewTitle}
                  </h3>
                )}

                {review.reviewDescription && (
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed italic">
                    &ldquo;{review.reviewDescription}&rdquo;
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-slate-200/60">
                {review.reviewerPhoto ? (
                  <img
                    src={resolveMediaUrl(review.reviewerPhoto)}
                    alt={review.reviewerName || 'Reviewer'}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#3B66D4] text-white font-bold text-sm flex items-center justify-center shrink-0">
                    {(review.reviewerName || 'C').charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {review.reviewerName || 'Client'}
                  </div>
                  {(review.reviewerDesignation || review.companyName) && (
                    <div className="text-xs text-slate-500 truncate">
                      {[review.reviewerDesignation, review.companyName].filter(Boolean).join(' · ')}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
